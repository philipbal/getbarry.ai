// Barry Monitor, built into the Barry app.
//
// A native port of StaffMetrics.Analyzer ("Barry Monitor", workforce-intelligence repo). It records
// which apps and websites a person works in and streams one event per LogActivity call to the
// Barry hub (SignalR, /Hub/Staffmetrics), in exactly the JSON the backend already stores and
// analyses. See MONITOR.md for the mapping from the .NET Analyzer.
//
// Records: front app, window title (if the company allows it), browser address, idle, screen lock,
// sleep, meetings, apps starting and closing. Never records typing, the clipboard, the screen,
// clicked controls or form contents.

import Cocoa
import ApplicationServices
import ServiceManagement

// MARK: - Files

enum MonitorFiles {
    static var base: URL {
        // BARRY_MONITOR_DIR: tests point the monitor at a scratch folder instead of the real one.
        let d = ProcessInfo.processInfo.environment["BARRY_MONITOR_DIR"].map { URL(fileURLWithPath: $0, isDirectory: true) }
            ?? FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Barry/Monitor", isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }
    static var logs: URL {
        let d = base.appendingPathComponent("logs", isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }
    static var settings: URL { base.appendingPathComponent("settings.json") }
    static var privacy: URL { base.appendingPathComponent("org-privacy.json") }
    static var outbox: URL { base.appendingPathComponent("outbox.jsonl") }
    static var state: URL { base.appendingPathComponent("app-state.json") }
    static var profilePending: URL { base.appendingPathComponent("profile-pending.json") }
    static func activityLog(_ date: Date = Date()) -> URL {
        let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyyMMdd"
        return logs.appendingPathComponent("activity-\(f.string(from: date)).jsonl")
    }
    static func readJSON(_ u: URL) -> [String: Any]? {
        guard let d = try? Data(contentsOf: u) else { return nil }
        return try? JSONSerialization.jsonObject(with: d) as? [String: Any]
    }
    static func writeJSON(_ u: URL, _ o: Any) {
        if let d = try? JSONSerialization.data(withJSONObject: o, options: [.prettyPrinted, .withoutEscapingSlashes]) { try? d.write(to: u, options: .atomic) }
    }
}

// MARK: - Configuration (same files as the standalone Monitor)

struct MonitorConfig {
    var hubUrl: String
    var orgCode: String
    var username: String
    var source: String   // where the company code came from
    var complete: Bool { !hubUrl.isEmpty && UUID(uuidString: orgCode.trimmingCharacters(in: .whitespaces)) != nil && !username.isEmpty }

    static let defaultHub = "https://getbarry.ai"

    /// The identity macOS reports, like the Analyzer's UserPrincipalName.Resolve().
    static var runtimeUpn: String {
        if let upn = ProcessInfo.processInfo.environment["USERPRINCIPALNAME"], !upn.isEmpty { return upn }
        return NSUserName()
    }

    private static func value(_ o: [String: Any]?, _ key: String) -> String {
        guard let o else { return "" }
        for (k, v) in o where k.lowercased() == key.lowercased() { return (v as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines) }
        return ""
    }

    /// Settings file first, then the legacy Manager file, then machine provisioning (written by the
    /// company's installer), then defaults. Each value is filled from the first file that has it.
    static func load() -> MonitorConfig {
        let home = FileManager.default.homeDirectoryForCurrentUser
        let sources: [(String, URL)] = [
            ("settings", MonitorFiles.settings),
            ("legacy settings", home.appendingPathComponent("Library/Application Support/StaffMetrics/Manager/settings.json")),
            ("company install", URL(fileURLWithPath: "/Library/Application Support/Barry/provisioning.json")),
            ("company install", URL(fileURLWithPath: "/Library/Application Support/StaffMetrics/provisioning.json")),
            ("company install", URL(fileURLWithPath: "/usr/share/Barry/provisioning.json")),
        ]
        var c = MonitorConfig(hubUrl: "", orgCode: "", username: "", source: "")
        let scratch = ProcessInfo.processInfo.environment["BARRY_MONITOR_DIR"] != nil
        for (name, url) in (scratch ? Array(sources.prefix(1)) : sources) {
            guard let o = MonitorFiles.readJSON(url) else { continue }
            if c.hubUrl.isEmpty { c.hubUrl = value(o, "HubUrl") }
            if c.orgCode.isEmpty { let v = value(o, "OrganisationCode"); if !v.isEmpty { c.orgCode = v; c.source = name } }
            if c.username.isEmpty { c.username = value(o, "Username") }
        }
        if c.hubUrl.isEmpty { c.hubUrl = defaultHub }
        if c.username.isEmpty { c.username = runtimeUpn }
        return c
    }

    /// The services the company chose in onboarding (from the installer's provisioning file):
    /// {"Plan":"plus","Services":["monitor","app","voice","meetings","rl","shield"]}. The app shows only those.
    /// No file, or no "Services" key, means everything is on (a personal install).
    static var companyPlan: (plan: String, services: [String]) {
        let all = ["monitor", "app", "voice", "meetings", "rl", "shield"]
        for path in ["/Library/Application Support/Barry/provisioning.json", "/usr/share/Barry/provisioning.json"] {
            guard let o = MonitorFiles.readJSON(URL(fileURLWithPath: path)) else { continue }
            var plan = "", services: [String]? = nil
            for (k, v) in o {
                if k.lowercased() == "plan" { plan = (v as? String ?? "").lowercased() }
                if k.lowercased() == "services" { services = (v as? [Any])?.compactMap { ($0 as? String)?.lowercased() } }
            }
            if let s = services { return (plan.isEmpty ? (s.contains("app") ? "plus" : "core") : plan, Array(Set(s + ["monitor"])).sorted()) }
            if !plan.isEmpty { return (plan, plan == "core" ? ["monitor"] : all) }
        }
        return ("plus", all)
    }

    /// Company switch for voice memory (speaker voice prints) in Barry Meetings: "VoiceMemory": false in the
    /// provisioning file turns it off for everyone. Missing means on (each person still has to opt in).
    static var voiceMemory: Bool {
        for path in ["/Library/Application Support/Barry/provisioning.json", "/usr/share/Barry/provisioning.json"] {
            guard let o = MonitorFiles.readJSON(URL(fileURLWithPath: path)) else { continue }
            for (k, v) in o where k.lowercased() == "voicememory" { return (v as? Bool) ?? ((v as? String)?.lowercased() != "false") }
        }
        return true
    }

    /// Saves into the shared settings file, keeping any other keys the standalone Monitor wrote.
    static func save(hubUrl: String, orgCode: String, username: String) {
        var o = MonitorFiles.readJSON(MonitorFiles.settings) ?? [:]
        o["HubUrl"] = hubUrl.isEmpty ? defaultHub : hubUrl
        o["OrganisationCode"] = orgCode
        o["Username"] = username
        MonitorFiles.writeJSON(MonitorFiles.settings, o)
    }
}

// MARK: - Company privacy policy (port of PrivacyPolicy.cs + CategoryClassifier.cs)

struct MonitorPolicy {
    /// On this Mac only (no company linked): your own data, so window titles are kept.
    static let localOnly: MonitorPolicy = { var p = MonitorPolicy(); p.redactWindowTitles = false; return p }()

    var redactWindowTitles = true          // the server's default for a company with no saved settings
    var ssoEnabled = false
    var hostOnlyUrls = false
    var blockOffHours = false
    var startMinutes = 9 * 60, endMinutes = 17 * 60 + 30
    var includeWeekends = false
    var excludedApps: [String] = []
    var excludedWebsites: [String] = []
    var excludedCategories: [String] = []

    /// Parses the hub's PrivacySettings push (camelCase on the wire; read case-insensitively).
    init(_ raw: [String: Any]? = nil) {
        guard let raw else { return }
        var o: [String: Any] = [:]
        for (k, v) in raw { o[k.lowercased()] = v }
        func b(_ k: String, _ d: Bool) -> Bool { o[k] as? Bool ?? d }
        func i(_ k: String, _ d: Int) -> Int { (o[k] as? Int) ?? (o[k] as? Double).map { Int($0) } ?? d }
        func strings(_ k: String) -> [String] {
            (o[k] as? [Any] ?? []).compactMap { x -> String? in
                if let s = x as? String { return s }
                if let d = x as? [String: Any] { for (kk, vv) in d where kk.lowercased() == "name" { return vv as? String } }
                return nil
            }.map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
        }
        redactWindowTitles = b("redactwindowtitles", true)
        ssoEnabled = b("ssoenabled", false)
        hostOnlyUrls = b("hostonlyurls", false)
        blockOffHours = b("blockoffhoursactivity", true) && b("workinghoursenabled", false)
        startMinutes = i("workstarthour", 9) * 60 + i("workstartminute", 0)
        endMinutes = i("workendhour", 17) * 60 + i("workendminute", 30)
        includeWeekends = b("includeweekends", false)
        excludedApps = strings("untrackableapps") + strings("excludedapps")
        excludedWebsites = strings("excludedwebsites")
        excludedCategories = strings("excludedcategories")
    }

    /// Returns the event to record, or nil to drop it.
    func apply(_ e: MonitorEvent) -> MonitorEvent? {
        var e = e
        if let app = e.appName?.lowercased(), !app.isEmpty {
            for x in excludedApps { let x = x.lowercased(); if app.contains(x) || x.contains(app) { return nil } }
        }
        if blockOffHours {
            let cal = Calendar.current, now = Date()
            let m = cal.component(.hour, from: now) * 60 + cal.component(.minute, from: now)
            if !includeWeekends && cal.isDateInWeekend(now) { return nil }
            if m < startMinutes || m >= endMinutes { return nil }
        }
        if let url = e.details["url"] ?? nil, let host = URL(string: url)?.host?.lowercased() ?? Self.hostOf(url) {
            for w in excludedWebsites {
                let site = Self.hostOf(w) ?? w.lowercased()
                if host == site || host.hasSuffix("." + site) { return nil }
            }
            if Self.categoryExcluded(host, excludedCategories) { return nil }
            if hostOnlyUrls { e.details["url"] = host }
        }
        if redactWindowTitles { e.windowTitle = nil }
        return e
    }

    static func hostOf(_ s: String) -> String? {
        var t = s.trimmingCharacters(in: .whitespaces).lowercased()
        if !t.contains("://") { t = "https://" + t }
        guard var h = URL(string: t)?.host else { return nil }
        if h.hasPrefix("www.") { h.removeFirst(4) }
        return h
    }

    static let categorySignals: [String: [String]] = [
        "adult content": ["porn", "xxx", "nsfw", "xvideos", "xnxx", "xhamster", "pornhub", "redtube", "youporn", "spankbang", "eporner", "tnaflix", "motherless", "onlyfans", "fansly", "manyvids", "brazzers", "bangbros", "realitykings", "chaturbate", "stripchat", "bongacams", "livejasmin", "myfreecams", "camsoda", "cam4", "adultfriendfinder", "ashleymadison", "fetlife", "hentai", "rule34", "e-hentai", "nhentai", "literotica"],
        "banking & finance": ["bank", "chase.com", "bankofamerica", "wellsfargo", "citibank", "citi.com", "usbank", "pnc.com", "truist", "capitalone", "americanexpress", "amex", "discover.com", "hsbc", "barclays", "lloydsbank", "natwest", "santander", "halifax", "nationwide", "monzo", "revolut", "starlingbank", "n26.com", "wise.com", "transferwise", "paypal", "venmo", "cash.app", "zellepay", "stripe.com", "squareup", "robinhood", "fidelity", "schwab", "vanguard", "etrade", "tdameritrade", "sofi.com", "chime.com", "ally.com", "marcus.com", "navyfederal", "creditkarma", "mint.com", "quickbooks", "xero.com", "plaid.com", "klarna", "affirm.com", "westernunion", "moneygram", "finance"],
        "health & medical": ["webmd", "mayoclinic", "healthline", "medlineplus", "clevelandclinic", "nih.gov", "cdc.gov", "nhs.uk", "who.int", "drugs.com", "rxlist", "goodrx", "zocdoc", "betterhelp", "talkspace", "teladoc", "doctorondemand", "mychart", "patientportal", "kaiserpermanente", "cigna", "aetna", "unitedhealth", "anthem.com", "bluecross", "healthcare.gov", "medicare", "plannedparenthood", "hims.com", "forhers", "ro.co", "everlywell", "23andme", "hospital", "clinic", "pharmacy", "medical", "healthcare", "therap"],
        "social media": ["facebook", "fb.com", "instagram", "twitter", "x.com", "tiktok", "snapchat", "reddit", "linkedin", "pinterest", "tumblr", "threads.net", "mastodon", "bsky.app", "bluesky", "vk.com", "weibo", "wechat", "quora", "nextdoor", "clubhouse", "myspace", "flickr", "deviantart"],
        "shopping": ["amazon", "ebay", "etsy", "aliexpress", "alibaba", "walmart", "target.com", "bestbuy", "costco", "homedepot", "lowes", "shein", "temu", "wish.com", "wayfair", "ikea", "asos", "zalando", "zappos", "macys", "nordstrom", "kohls", "newegg", "overstock", "chewy.com", "mercadolibre", "rakuten", "flipkart", "instacart", "poshmark", "depop", "stockx", "goat.com", "craigslist", "shopify"],
        "entertainment": ["netflix", "youtube", "spotify", "twitch", "hulu", "disneyplus", "disney.com", "primevideo", "max.com", "hbomax", "peacocktv", "paramountplus", "appletv", "soundcloud", "pandora.com", "deezer", "tidal", "crunchyroll", "funimation", "steampowered", "steamcommunity", "epicgames", "roblox", "ign.com", "gamespot", "imdb", "rottentomatoes", "vimeo", "dailymotion", "9gag", "audible"],
        "gambling": ["casino", "poker", "gambl", "betting", "bet365", "draftkings", "fanduel", "pokerstars", "betway", "888casino", "888poker", "williamhill", "bovada", "betmgm", "caesars.com", "ladbrokes", "paddypower", "unibet", "bwin", "betfair", "stake.com", "pointsbet", "betrivers", "sportsbook"],
        "dating": ["tinder", "bumble", "match.com", "okcupid", "hinge.co", "grindr", "pof.com", "plentyoffish", "zoosk", "eharmony", "badoo", "happn", "ourtime", "seeking.com", "datingapp"],
        "vpn": ["nordvpn", "expressvpn", "surfshark", "protonvpn", "mullvad", "privateinternetaccess", "cyberghost", "tunnelbear", "ipvanish", "purevpn", "hotspotshield", "windscribe", "privatevpn", "atlasvpn", "vpn"],
        "crypto": ["coinbase", "binance", "kraken.com", "crypto.com", "kucoin", "bybit", "okx.com", "gemini.com", "bitstamp", "bitfinex", "blockchain.com", "etherscan", "uniswap", "pancakeswap", "opensea", "metamask", "ledger.com", "trezor", "coinmarketcap", "coingecko", "bitcoin", "ethereum"],
        "news": ["cnn.com", "bbc.co", "bbc.com", "nytimes", "washingtonpost", "theguardian", "reuters", "apnews", "foxnews", "nbcnews", "cbsnews", "abcnews", "aljazeera", "bloomberg", "wsj.com", "ft.com", "forbes", "businessinsider", "huffpost", "usatoday", "dailymail", "telegraph.co", "economist", "npr.org", "politico"],
    ]
    static func categoryExcluded(_ host: String, _ categories: [String]) -> Bool {
        for c in categories {
            for s in categorySignals[c.lowercased().replacingOccurrences(of: "&amp;", with: "&")] ?? [] where host.contains(s) { return true }
        }
        return false
    }

    var summary: [String: Any] {
        ["ssoEnabled": ssoEnabled, "titlesHidden": redactWindowTitles, "hostOnlyUrls": hostOnlyUrls, "workingHoursOnly": blockOffHours,
         "excludedApps": excludedApps.count, "excludedWebsites": excludedWebsites.count, "excludedCategories": excludedCategories]
    }
}

// MARK: - Event (exact wire shape of the Analyzer's ActivityEvent)

struct MonitorEvent {
    var timestamp = Date()
    var kind: String
    var appName: String?
    var windowTitle: String?
    var details: [String: String?] = [:]

    static let stamp: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX"); f.timeZone = TimeZone(identifier: "UTC")
        f.dateFormat = "yyyy-MM-dd'T'HH:mm:ss.SSSSSSS'+00:00'"   // .NET DateTimeOffset UTC format
        return f
    }()

    /// One PascalCase JSON object, like System.Text.Json writes it (nulls kept, slashes and non-ASCII unescaped).
    var json: String {
        var d: [String: Any] = [:]
        for (k, v) in details { d[k] = v ?? NSNull() }
        let o: [String: Any] = ["TimestampUtc": Self.stamp.string(from: timestamp), "Kind": kind,
                                "AppName": appName ?? NSNull(), "WindowTitle": windowTitle ?? NSNull(), "Details": d]
        guard let data = try? JSONSerialization.data(withJSONObject: o, options: [.withoutEscapingSlashes, .sortedKeys]) else { return "{}" }
        return String(decoding: data, as: UTF8.self)
    }
}

// MARK: - Minimal SignalR client (JSON hub protocol over WebSockets)

struct HubError: Error { let message: String }

@MainActor
final class HubConnection: NSObject {
    private let base: URL
    private var socket: URLSessionWebSocketTask?
    private var session: URLSession?
    private var buffer = ""
    private var nextId = 1
    private var pending: [String: CheckedContinuation<Any?, Error>] = [:]
    private var handshake: CheckedContinuation<Void, Error>?
    private var pingTimer: Timer?
    var handlers: [String: ([Any]) -> Void] = [:]
    var onClose: ((String?) -> Void)?
    private(set) var open = false

    init(base: URL) { self.base = base }

    func start() async throws {
        // 1. negotiate
        var neg = URLRequest(url: base.appendingPathComponent("Hub/Staffmetrics/negotiate").appending(queryItems: [URLQueryItem(name: "negotiateVersion", value: "1")]))
        neg.httpMethod = "POST"; neg.timeoutInterval = 20
        let (d, r) = try await URLSession.shared.data(for: neg)
        guard (r as? HTTPURLResponse)?.statusCode == 200, let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else {
            throw HubError(message: "The Barry server didn't answer (\((r as? HTTPURLResponse)?.statusCode ?? 0)).")
        }
        let token = (o["connectionToken"] as? String) ?? (o["connectionId"] as? String) ?? ""
        // 2. websocket
        var c = URLComponents(url: base.appendingPathComponent("Hub/Staffmetrics"), resolvingAgainstBaseURL: false)!
        c.scheme = c.scheme == "http" ? "ws" : "wss"
        c.queryItems = [URLQueryItem(name: "id", value: token)]
        let s = URLSession(configuration: .default)
        let ws = s.webSocketTask(with: c.url!)
        session = s; socket = ws
        ws.resume()
        receive()
        // 3. handshake
        try await withCheckedThrowingContinuation { (k: CheckedContinuation<Void, Error>) in
            handshake = k
            send(#"{"protocol":"json","version":1}"#)
            DispatchQueue.main.asyncAfter(deadline: .now() + 15) { [weak self] in
                if let h = self?.handshake { self?.handshake = nil; h.resume(throwing: HubError(message: "The Barry server didn't finish the handshake.")) }
            }
        }
        open = true
        pingTimer = Timer.scheduledTimer(withTimeInterval: 15, repeats: true) { [weak self] _ in Task { @MainActor in self?.send(#"{"type":6}"#) } }
    }

    func stop() {
        pingTimer?.invalidate(); pingTimer = nil
        socket?.cancel(with: .normalClosure, reason: nil); socket = nil
        session?.invalidateAndCancel(); session = nil
        failAll("Disconnected.")
        open = false
    }

    func invoke(_ target: String, _ args: [Any], timeout: Double = 20) async throws -> Any? {
        guard open else { throw HubError(message: "Not connected.") }
        let id = String(nextId); nextId += 1
        let msg: [String: Any] = ["type": 1, "invocationId": id, "target": target, "arguments": args]
        guard let data = try? JSONSerialization.data(withJSONObject: msg, options: [.withoutEscapingSlashes]) else { throw HubError(message: "Bad message.") }
        return try await withCheckedThrowingContinuation { (k: CheckedContinuation<Any?, Error>) in
            pending[id] = k
            send(String(decoding: data, as: UTF8.self))
            DispatchQueue.main.asyncAfter(deadline: .now() + timeout) { [weak self] in
                if let p = self?.pending.removeValue(forKey: id) { p.resume(throwing: HubError(message: "\(target) timed out.")) }
            }
        }
    }

    private func send(_ text: String) {
        socket?.send(.string(text + "\u{1e}")) { [weak self] err in
            if let err { Task { @MainActor in self?.closed(err.localizedDescription) } }
        }
    }

    private func receive() {
        socket?.receive { [weak self] result in
            Task { @MainActor in
                guard let self else { return }
                switch result {
                case .failure(let e): self.closed(e.localizedDescription)
                case .success(let m):
                    switch m {
                    case .string(let t): self.buffer += t
                    case .data(let d): self.buffer += String(decoding: d, as: UTF8.self)
                    @unknown default: break
                    }
                    self.drainBuffer()
                    self.receive()
                }
            }
        }
    }

    private func drainBuffer() {
        while let r = buffer.range(of: "\u{1e}") {
            let frame = String(buffer[..<r.lowerBound]); buffer.removeSubrange(..<r.upperBound)
            guard let o = try? JSONSerialization.jsonObject(with: Data(frame.utf8)) as? [String: Any] else { continue }
            if let h = handshake {   // handshake reply: {} or {"error": "..."}
                handshake = nil
                if let e = o["error"] as? String { h.resume(throwing: HubError(message: e)) } else { h.resume() }
                continue
            }
            switch o["type"] as? Int ?? 0 {
            case 1: if let t = o["target"] as? String { handlers[t]?(o["arguments"] as? [Any] ?? []) }
            case 3:
                if let id = o["invocationId"] as? String, let k = pending.removeValue(forKey: id) {
                    if let e = o["error"] as? String { k.resume(throwing: HubError(message: e)) } else { k.resume(returning: o["result"]) }
                }
            case 7: closed(o["error"] as? String ?? "The server closed the connection.")
            default: break
            }
        }
    }

    private func failAll(_ why: String) {
        let ps = pending; pending = [:]
        for (_, k) in ps { k.resume(throwing: HubError(message: why)) }
        if let h = handshake { handshake = nil; h.resume(throwing: HubError(message: why)) }
    }

    private func closed(_ why: String?) {
        guard socket != nil else { return }
        stop()
        onClose?(why)
    }
}

// MARK: - The monitor

@MainActor
final class BarryMonitor {
    static let shared = BarryMonitor()

    /// local = recording on this Mac only (no company linked yet); nothing is sent anywhere.
    enum State: String { case off, needsSetup, local, connecting, recording, idle, paused, standalone, error }

    private(set) var config = MonitorConfig.load()
    private var policy = MonitorPolicy(MonitorFiles.readJSON(MonitorFiles.privacy))
    private var enabled = true
    private var pausedUntil: Date?
    private var state: State = .off
    private var message = ""
    private var orgName = ""
    /// The company logo the hub sends with the organisation (an https URL or a data:image URL), shown in the app's chat.
    private var orgLogo = ""
    private var hub: HubConnection?
    private var connected = false
    private var draining = false
    private var reconnectDelay: Double = 2
    private var reconnectWork: DispatchWorkItem?
    private var outbox: [String] = []
    private var eventsToday = 0, eventsDay = ""
    private var lastSentAt: Date?
    private var timer: Timer?
    private var observers: [NSObjectProtocol] = []
    private var started = false
    // capture state
    private var lastApp: String?, lastTitle: String?, lastUrl: String?
    private var lastUrlCheck = Date.distantPast
    private var isIdle = false, idleSince: Date?
    private var locked = false
    private var inMeeting = false
    private let scriptQueue = DispatchQueue(label: "ai.barry.monitor.applescript")
    private var urlInFlight = false
    private var notifyWork: DispatchWorkItem?
    var onChange: (() -> Void)?
    // SSO sign-in (device flow) and the person's profile
    var ssoState: [String: Any] = [:]
    var ssoTask: Task<Void, Never>?
    var ssoUser = ""
    var employeeId = ""
    var profileSaved = false
    var onboarded = false
    static let tokenAccount = "monitor-device-token"
    var deviceToken: String? { Keychain.get(Self.tokenAccount).flatMap { $0.isEmpty ? nil : $0 } }

    static let idleThreshold: Double = 60
    var isOn: Bool { enabled }
    var stateName: String { state.rawValue }
    var shortStatus: String {
        switch state {
        case .recording: return "Recording" + (orgName.isEmpty ? "" : " · \(orgName)")
        case .idle: return "Idle"
        case .paused: return "Paused" + (pausedUntil.map { " until " + DateFormatter.localizedString(from: $0, dateStyle: .none, timeStyle: .short) } ?? "")
        case .connecting: return "Connecting…"
        case .needsSetup: return "Needs your company code"
        case .local: return "Recording on this Mac"
        case .standalone: return "Standalone Monitor is running"
        case .error: return "Needs attention"
        case .off: return "Off"
        }
    }
    var todayCount: Int { eventsToday }

    // MARK: lifecycle

    func start() {
        guard !started else { return }
        started = true
        if let s = MonitorFiles.readJSON(MonitorFiles.state) {
            enabled = s["enabled"] as? Bool ?? true
            ssoUser = s["ssoUser"] as? String ?? ""
            employeeId = s["employeeId"] as? String ?? ""
            profileSaved = s["profileSaved"] as? Bool ?? false
            onboarded = s["onboarded"] as? Bool ?? false
            if let p = s["pausedUntil"] as? Double, p > Date().timeIntervalSince1970 { pausedUntil = Date(timeIntervalSince1970: p) }
        }
        outbox = (try? String(contentsOf: MonitorFiles.outbox, encoding: .utf8))?.split(separator: "\n").map(String.init).filter { !$0.isEmpty } ?? []
        countToday()
        pruneLogs()
        observe()
        timer = Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { [weak self] _ in Task { @MainActor in self?.tick() } }
        apply()
    }

    /// Applies config/enabled/pause to capture and the connection.
    private func apply() {
        if !enabled { setState(.off, ""); disconnect(); return }
        if standaloneRunning() { setState(.standalone, "The standalone Barry Monitor is running on this Mac, so Barry leaves recording to it."); disconnect(); return }
        if let p = pausedUntil, p > Date() { setState(.paused, ""); return }
        pausedUntil = nil
        if !config.complete { setState(.local, ""); disconnect(); registerLoginItemIfReady(); return }
        if hub == nil { connect() }
        setState(connected ? (isIdle || locked ? .idle : .recording) : .connecting, connected ? "" : message)
        registerLoginItemIfReady()
    }

    func saveState() {
        MonitorFiles.writeJSON(MonitorFiles.state, ["enabled": enabled, "pausedUntil": pausedUntil?.timeIntervalSince1970 ?? 0,
                                                    "ssoUser": ssoUser, "employeeId": employeeId, "profileSaved": profileSaved, "onboarded": onboarded])
    }

    func setEnabled(_ on: Bool) {
        enabled = on; pausedUntil = nil; saveState()
        if !on, #available(macOS 13.0, *) { try? SMAppService.mainApp.unregister() }
        apply()
    }

    func pause(minutes: Int) {
        pausedUntil = minutes > 0 ? Date().addingTimeInterval(Double(minutes) * 60) : nil
        saveState()
        if minutes > 0 { record(MonitorEvent(kind: "Info", details: ["message": "Paused by the user for \(minutes) min"]), force: true) }
        apply()
    }

    func configure(hubUrl: String, orgCode: String, username: String) {
        MonitorConfig.save(hubUrl: hubUrl, orgCode: orgCode.trimmingCharacters(in: .whitespaces), username: username.trimmingCharacters(in: .whitespaces))
        config = MonitorConfig.load()
        disconnect()
        enabled = true; saveState()
        apply()
    }

    private func standaloneRunning() -> Bool {
        let me = ProcessInfo.processInfo.processIdentifier
        return NSWorkspace.shared.runningApplications.contains { app in
            app.processIdentifier != me && (app.bundleIdentifier == "ai.getbarry.monitor" || app.localizedName == "Barry.Monitor")
        }
    }

    // MARK: status

    private func setState(_ s: State, _ msg: String) {
        let changed = s != state || msg != message
        state = s; message = msg
        if changed { notify(now: true) }
    }

    func notifyNow() { notify(now: true) }

    /// Open at login once setup is finished, or right away when the company installed Barry (MDM).
    func registerLoginItemIfReady() {
        guard enabled, onboarded || config.source == "company install" else { return }
        if #available(macOS 13.0, *) { if SMAppService.mainApp.status != .enabled { try? SMAppService.mainApp.register() } }
    }

    func finishOnboarding() { onboarded = true; saveState(); registerLoginItemIfReady(); notifyNow() }
    /// Drops the connection and connects again (e.g. after signing in, so ConnectSecure is used).
    func reconnectNow() { disconnect(); apply() }

    private func notify(now: Bool = false) {
        notifyWork?.cancel()
        let w = DispatchWorkItem { [weak self] in self?.onChange?() }
        notifyWork = w
        DispatchQueue.main.asyncAfter(deadline: .now() + (now ? 0 : 1.5), execute: w)
    }

    func status() -> [String: Any] {
        var loginItem = false
        if #available(macOS 13.0, *) { loginItem = SMAppService.mainApp.status == .enabled }
        let code = config.orgCode
        return [
            "enabled": enabled, "state": state.rawValue, "message": message,
            "orgName": orgName, "orgLogo": orgLogo, "orgCode": code, "orgCodeShort": code.count > 8 ? String(code.prefix(8)) + "…" : code,
            "username": config.username, "hubUrl": config.hubUrl, "configSource": config.source,
            "eventsToday": eventsToday, "queued": outbox.count,
            "lastSentAt": lastSentAt.map { ISO8601DateFormatter().string(from: $0) } ?? "",
            "lastApp": lastApp ?? "", "pausedUntil": pausedUntil.map { ISO8601DateFormatter().string(from: $0) } ?? "",
            "accessibility": AXIsProcessTrusted(), "loginItem": loginItem,
            "policy": policy.summary, "logFolder": MonitorFiles.logs.path,
            "providers": providerSignIns,
            "signedIn": deviceToken != nil, "ssoUser": ssoUser, "employeeId": employeeId, "sso": ssoState,
            "profileSaved": profileSaved, "profilePending": FileManager.default.fileExists(atPath: MonitorFiles.profilePending.path),
            "plan": MonitorConfig.companyPlan.plan, "services": MonitorConfig.companyPlan.services, "voiceMemory": MonitorConfig.voiceMemory,
        ]
    }

    func requestAccessibility() {
        let opts = [kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary
        if !AXIsProcessTrustedWithOptions(opts), let u = URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility") {
            NSWorkspace.shared.open(u)
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in self?.notify(now: true) }
    }

    // MARK: capture

    private var recording: Bool {
        enabled && ![.standalone, .off].contains(state) && !(pausedUntil.map { $0 > Date() } ?? false)
    }

    private func observe() {
        let ws = NSWorkspace.shared.notificationCenter
        observers.append(ws.addObserver(forName: NSWorkspace.didActivateApplicationNotification, object: nil, queue: .main) { [weak self] n in
            let app = n.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication
            Task { @MainActor in self?.focusChanged(app) }
        })
        observers.append(ws.addObserver(forName: NSWorkspace.didLaunchApplicationNotification, object: nil, queue: .main) { [weak self] n in
            let app = n.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication
            Task { @MainActor in
                guard let self, let app, app.activationPolicy == .regular, let name = app.localizedName else { return }
                if app.bundleIdentifier == "ai.getbarry.monitor" { self.apply() }
                self.record(MonitorEvent(kind: "AppStarted", appName: name))
            }
        })
        observers.append(ws.addObserver(forName: NSWorkspace.didTerminateApplicationNotification, object: nil, queue: .main) { [weak self] n in
            let app = n.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication
            Task { @MainActor in
                guard let self, let app, app.activationPolicy == .regular, let name = app.localizedName else { return }
                self.record(MonitorEvent(kind: "AppClosed", appName: name))
                if app.bundleIdentifier == "ai.getbarry.monitor" { self.apply() }
            }
        })
        observers.append(ws.addObserver(forName: NSWorkspace.willSleepNotification, object: nil, queue: .main) { [weak self] _ in
            Task { @MainActor in self?.setLocked(true, reason: "sleep") }
        })
        observers.append(ws.addObserver(forName: NSWorkspace.didWakeNotification, object: nil, queue: .main) { [weak self] _ in
            Task { @MainActor in self?.setLocked(false, reason: "wake") }
        })
        let dnc = DistributedNotificationCenter.default()
        observers.append(dnc.addObserver(forName: NSNotification.Name("com.apple.screenIsLocked"), object: nil, queue: .main) { [weak self] _ in
            Task { @MainActor in self?.setLocked(true, reason: "lock") }
        })
        observers.append(dnc.addObserver(forName: NSNotification.Name("com.apple.screenIsUnlocked"), object: nil, queue: .main) { [weak self] _ in
            Task { @MainActor in self?.setLocked(false, reason: "unlock") }
        })
    }

    private func setLocked(_ on: Bool, reason: String) {
        guard on != locked else { return }
        locked = on
        record(MonitorEvent(kind: on ? "ScreenLocked" : "ScreenUnlocked", appName: lastApp))
        if !on { lastApp = nil; lastTitle = nil; tick() }   // re-emit the app in front after unlock
        if connected { setState(on || isIdle ? .idle : .recording, "") }
    }

    private func tick() {
        // pause expiry
        if let p = pausedUntil, p <= Date() { pausedUntil = nil; saveState(); apply() }
        guard recording else { return }
        // idle (IOKit HIDIdleTime equivalent, no permission needed)
        let anyInput = CGEventType(rawValue: ~0)!
        let idle = CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: anyInput)
        if !isIdle && idle >= Self.idleThreshold {
            isIdle = true; idleSince = Date().addingTimeInterval(-idle)
            record(MonitorEvent(kind: "IdleEntered", appName: lastApp, details: ["idleSeconds": String(Int(idle))]))
            if connected { setState(.idle, "") }
        } else if isIdle && idle < Self.idleThreshold {
            isIdle = false
            let secs = idleSince.map { Int(Date().timeIntervalSince($0)) } ?? Int(Self.idleThreshold)
            record(MonitorEvent(kind: "IdleExited", appName: lastApp, details: ["idleSeconds": String(secs)]))
            if connected && !locked { setState(.recording, "") }
        }
        if isIdle || locked { return }
        focusChanged(NSWorkspace.shared.frontmostApplication)
    }

    private func focusChanged(_ app: NSRunningApplication?) {
        guard recording, !isIdle, !locked, let app else { return }
        let name = app.localizedName ?? app.executableURL?.lastPathComponent ?? ""
        guard !name.isEmpty else { return }
        let title = windowTitle(pid: app.processIdentifier)
        if name != lastApp {
            lastApp = name; lastTitle = title
            record(MonitorEvent(kind: "WindowFocused", appName: name, windowTitle: title))
            checkBrowser(name, title, force: true)
        } else if title != lastTitle {
            lastTitle = title
            record(MonitorEvent(kind: "WindowTitleChanged", appName: name, windowTitle: title))
            checkBrowser(name, title, force: true)
        } else {
            checkBrowser(name, title, force: false)
        }
        checkMeeting(name, title)
    }

    /// Front window title through Accessibility (nil without permission).
    private func windowTitle(pid: pid_t) -> String? {
        guard AXIsProcessTrusted() else { return nil }
        let el = AXUIElementCreateApplication(pid)
        var win: CFTypeRef?
        guard AXUIElementCopyAttributeValue(el, kAXFocusedWindowAttribute as CFString, &win) == .success, let w = win else { return nil }
        var t: CFTypeRef?
        guard AXUIElementCopyAttributeValue(w as! AXUIElement, kAXTitleAttribute as CFString, &t) == .success, let s = t as? String, !s.isEmpty else { return nil }
        return s
    }

    // MARK: browsers

    private static let browserScripts: [String: String] = [
        "Safari": "tell application \"Safari\" to return URL of front document",
        "Safari Technology Preview": "tell application \"Safari Technology Preview\" to return URL of front document",
        "Google Chrome": "tell application \"Google Chrome\" to return URL of active tab of front window",
        "Microsoft Edge": "tell application \"Microsoft Edge\" to return URL of active tab of front window",
        "Brave Browser": "tell application \"Brave Browser\" to return URL of active tab of front window",
        "Arc": "tell application \"Arc\" to return URL of active tab of front window",
        "Vivaldi": "tell application \"Vivaldi\" to return URL of active tab of front window",
        "Chromium": "tell application \"Chromium\" to return URL of active tab of front window",
    ]

    private func checkBrowser(_ app: String, _ title: String?, force: Bool) {
        guard let source = Self.browserScripts[app], !urlInFlight else { return }
        if !force && Date().timeIntervalSince(lastUrlCheck) < 5 { return }
        lastUrlCheck = Date(); urlInFlight = true
        scriptQueue.async {
            var err: NSDictionary?
            let out = NSAppleScript(source: source)?.executeAndReturnError(&err).stringValue
            DispatchQueue.main.async { [weak self] in
                guard let self else { return }
                self.urlInFlight = false
                guard self.recording, self.lastApp == app else { return }
                var url = out?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
                var via = "applescript"
                if url.isEmpty || url == "missing value", let t = title, let u = Self.urlInTitle(t) { url = u; via = "title" }
                guard !url.isEmpty, url != "missing value", url != self.lastUrl else { return }
                self.lastUrl = url
                self.record(MonitorEvent(kind: "BrowserUrl", appName: app, windowTitle: self.lastTitle, details: ["url": url, "source": via]))
                self.checkMeeting(app, self.lastTitle)
            }
        }
    }

    static func urlInTitle(_ t: String) -> String? {
        for tok in t.split(whereSeparator: { $0 == " " || $0 == "|" || $0 == "—" }) {
            let s = String(tok)
            if s.hasPrefix("http://") || s.hasPrefix("https://") { return s }
        }
        return nil
    }

    // MARK: meetings (same heuristic as the Analyzer)

    private func checkMeeting(_ app: String, _ title: String?) {
        let a = app.lowercased(), t = (title ?? "").lowercased(), u = (lastUrl ?? "").lowercased()
        var now = (a.contains("zoom") && t.contains("meeting")) || (a.contains("teams") && (t.contains("call") || t.contains("meeting")))
            || a.contains("webex") || a.contains("facetime")
        if !now, Self.browserScripts[app] != nil {
            now = ["meet.google.com/", "zoom.us/wc/", "zoom.us/j/", "teams.microsoft.com/_#/calling", "teams.live.com/meet", "whereby.com/", "around.co/"].contains { u.contains($0) }
        }
        if now != inMeeting {
            inMeeting = now
            record(MonitorEvent(kind: now ? "MeetingStarted" : "MeetingEnded", appName: app, windowTitle: title))
        }
    }

    // MARK: recording, outbox and local log

    private func record(_ raw: MonitorEvent, force: Bool = false) {
        guard force || recording else { return }
        let linked = config.complete && state != .local && state != .error
        guard let e = (linked ? policy : MonitorPolicy.localOnly).apply(raw) else { return }
        let line = e.json
        if let h = try? FileHandle(forWritingTo: MonitorFiles.activityLog()) { h.seekToEndOfFile(); h.write(Data((line + "\n").utf8)); try? h.close() }
        else { try? Data((line + "\n").utf8).write(to: MonitorFiles.activityLog()) }
        if linked {   // activity from before a company was linked is never uploaded
            outbox.append(line)
            if outbox.count > 50_000 { outbox.removeFirst(outbox.count - 50_000) }
            appendOutbox(line)
        }
        let day = Self.dayKey(); if day != eventsDay { eventsDay = day; eventsToday = 0 }
        eventsToday += 1
        notify()
        drain()
    }

    private static func dayKey() -> String { let f = DateFormatter(); f.dateFormat = "yyyyMMdd"; return f.string(from: Date()) }

    private func appendOutbox(_ line: String) {
        let u = MonitorFiles.outbox
        if let h = try? FileHandle(forWritingTo: u) { h.seekToEndOfFile(); h.write(Data((line + "\n").utf8)); try? h.close() }
        else { try? Data((line + "\n").utf8).write(to: u) }
    }

    private func rewriteOutbox() {
        try? Data((outbox.joined(separator: "\n") + (outbox.isEmpty ? "" : "\n")).utf8).write(to: MonitorFiles.outbox, options: .atomic)
    }

    private func countToday() {
        eventsDay = Self.dayKey()
        eventsToday = ((try? String(contentsOf: MonitorFiles.activityLog(), encoding: .utf8)) ?? "").split(separator: "\n").count
    }

    private func pruneLogs() {
        let cutoff = Date().addingTimeInterval(-14 * 86400)
        for f in (try? FileManager.default.contentsOfDirectory(at: MonitorFiles.logs, includingPropertiesForKeys: [.contentModificationDateKey])) ?? [] {
            if let d = (try? f.resourceValues(forKeys: [.contentModificationDateKey]))?.contentModificationDate, d < cutoff { try? FileManager.default.removeItem(at: f) }
        }
    }

    /// Sends queued events one at a time, in order; each is removed only after the hub confirms it.
    private func drain() {
        guard connected, !draining, !outbox.isEmpty, let hub else { return }
        draining = true
        Task { @MainActor in
            var sent = 0
            while self.connected, let first = self.outbox.first {
                do {
                    _ = try await hub.invoke("LogActivity", [first])
                    if self.outbox.first == first { self.outbox.removeFirst() }
                    sent += 1; self.lastSentAt = Date()
                    if sent % 25 == 0 { self.rewriteOutbox() }
                } catch { break }
            }
            self.rewriteOutbox()
            self.draining = false
            self.notify()
        }
    }

    // MARK: connection

    private func connect() {
        guard hub == nil, config.complete, let base = URL(string: config.hubUrl.trimmingCharacters(in: CharacterSet(charactersIn: " /"))) else { return }
        let h = HubConnection(base: base)
        hub = h
        h.handlers["Connected"] = { [weak self] args in
            guard let self, let o = args.first as? [String: Any] else { return }
            for (k, v) in o where k.lowercased() == "organisationname" { self.orgName = v as? String ?? "" }
            for (k, v) in o where ["organisationlogourl", "organisationlogo"].contains(k.lowercased()) {
                let s = v as? String ?? ""
                self.orgLogo = s.hasPrefix("https://") || s.hasPrefix("data:image/") ? s : ""
            }
            self.notify(now: true)
        }
        h.handlers["Error"] = { [weak self] args in
            guard let self, let o = args.first as? [String: Any] else { return }
            var type = "", msg = ""
            for (k, v) in o { if k.lowercased() == "errortype" { type = v as? String ?? "" } else if k.lowercased() == "errormessage" { msg = v as? String ?? "" } }
            if type == "invalid_device_token" { Keychain.delete(Self.tokenAccount); self.ssoUser = ""; self.saveState() }
            else if type == "invalid_organisation" { self.setState(.error, "Barry doesn't recognise this company code. Check it with your admin.") }
            else if type == "not_connected" { self.connected = false; self.reconnect(after: 1) }
            else if !msg.isEmpty { self.message = msg; self.notify(now: true) }
        }
        h.handlers["PrivacySettings"] = { [weak self] args in
            guard let self, let o = args.first as? [String: Any] else { return }
            self.policy = MonitorPolicy(o)
            MonitorFiles.writeJSON(MonitorFiles.privacy, o)
            self.notify(now: true)
        }
        h.onClose = { [weak self] why in
            guard let self else { return }
            self.connected = false; self.hub = nil
            if self.enabled && self.config.complete && self.state != .error {
                self.setState(.connecting, "Reconnecting to Barry…")
                self.reconnect(after: self.reconnectDelay)
            }
        }
        setState(.connecting, "Connecting to Barry…")
        Task { @MainActor in
            do {
                try await h.start()
                let org = self.config.orgCode.trimmingCharacters(in: .whitespaces), user = self.config.username
                var ok = false, secure = false
                if let tok = self.deviceToken {
                    ok = ((try? await h.invoke("ConnectSecure", [tok, Self.deviceInfo()])) ?? nil) as? Bool ?? false
                    secure = ok
                }
                if !ok {
                    do { ok = (try await h.invoke("ConnectRuntime", [org, user, MonitorConfig.runtimeUpn, NSNull(), NSNull()])) as? Bool ?? false }
                    catch { ok = (try await h.invoke("Connect", [org, user, NSNull(), NSNull()])) as? Bool ?? false }
                }
                guard ok else {
                    if self.state != .error { self.setState(.error, "Barry doesn't recognise this company code. Check it with your admin.") }
                    h.stop(); self.hub = nil; return
                }
                self.connected = true; self.reconnectDelay = 2
                if !secure { _ = try? await h.invoke("ReportDeviceInfo", [Self.deviceInfo()]) }
                if secure { Task { @MainActor in await self.sendPendingProfile() } }
                self.setState(self.isIdle || self.locked ? .idle : .recording, "")
                if self.lastApp == nil { self.focusChanged(NSWorkspace.shared.frontmostApplication) }
                self.drain()
            } catch {
                h.stop(); self.hub = nil; self.connected = false
                self.setState(.connecting, "Can't reach Barry right now. Activity is saved and will be sent when the connection is back.")
                self.reconnect(after: self.reconnectDelay)
            }
        }
    }

    private func reconnect(after s: Double) {
        reconnectWork?.cancel()
        let w = DispatchWorkItem { [weak self] in
            guard let self, self.hub == nil, self.enabled, self.config.complete else { return }
            self.reconnectDelay = min(60, self.reconnectDelay * 2)
            self.connect()
        }
        reconnectWork = w
        DispatchQueue.main.asyncAfter(deadline: .now() + s, execute: w)
    }

    private func disconnect() {
        reconnectWork?.cancel(); reconnectWork = nil
        hub?.onClose = nil; hub?.stop(); hub = nil; connected = false
    }

    static func deviceInfo() -> String {
        func sysctl(_ name: String) -> String? {
            var size = 0; sysctlbyname(name, nil, &size, nil, 0)
            guard size > 0 else { return nil }
            var buf = [CChar](repeating: 0, count: size); sysctlbyname(name, &buf, &size, nil, 0)
            return String(cString: buf)
        }
        #if arch(arm64)
        let arch = "Arm64"
        #else
        let arch = "X64"
        #endif
        let v = ProcessInfo.processInfo.operatingSystemVersion
        let o: [String: Any] = [
            "DeviceName": Host.current().localizedName ?? "Mac",
            "DeviceModel": sysctl("hw.model") ?? "Mac",
            "OperatingSystem": "macOS \(v.majorVersion).\(v.minorVersion).\(v.patchVersion)",
            "DeviceArchitecture": arch,
            "RadarVersion": "barry-desktop \(appVersion)",
            "DeviceTimeZone": TimeZone.current.identifier,
            "DeviceCountry": Locale.current.region?.identifier ?? NSNull(),
            "DeviceCity": NSNull(),
        ]
        guard let d = try? JSONSerialization.data(withJSONObject: o, options: [.withoutEscapingSlashes]) else { return "{}" }
        return String(decoding: d, as: UTF8.self)
    }

    // MARK: today on this Mac (from the local log)

    /// Time per app today: each focus event owns the time until the next event (capped at 5 min),
    /// minus idle and locked spells.
    func today() -> [String: Any] {
        let text = (try? String(contentsOf: MonitorFiles.activityLog(), encoding: .utf8)) ?? ""
        let iso = ISO8601DateFormatter(); iso.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let iso2 = ISO8601DateFormatter()
        var rows: [(Date, String, String?)] = []
        for line in text.split(separator: "\n") {
            guard let o = try? JSONSerialization.jsonObject(with: Data(line.utf8)) as? [String: Any],
                  let ts = o["TimestampUtc"] as? String, let kind = o["Kind"] as? String else { continue }
            let trimmed = ts.replacingOccurrences(of: #"(\.\d{3})\d+"#, with: "$1", options: .regularExpression)
            guard let d = iso.date(from: trimmed) ?? iso2.date(from: ts) else { continue }
            rows.append((d, kind, o["AppName"] as? String))
        }
        rows.sort { $0.0 < $1.0 }
        var perApp: [String: Double] = [:]
        var current: String? = nil
        for (i, r) in rows.enumerated() {
            switch r.1 {
            case "WindowFocused", "WindowTitleChanged", "BrowserUrl", "ScreenUnlocked", "IdleExited": if let a = r.2, !a.isEmpty { current = a }
            case "IdleEntered", "ScreenLocked": current = nil
            default: break
            }
            guard let app = current else { continue }
            let next = i + 1 < rows.count ? rows[i + 1].0 : (state == .recording ? Date() : r.0)
            perApp[app, default: 0] += min(300, max(0, next.timeIntervalSince(r.0)))
        }
        let apps = perApp.sorted { $0.value > $1.value }.prefix(8).map { ["name": $0.key, "minutes": Int(($0.value / 60).rounded())] as [String: Any] }
        let total = perApp.values.reduce(0, +)
        return ["minutes": Int((total / 60).rounded()), "apps": apps, "events": rows.count,
                "first": rows.first.map { iso2.string(from: $0.0) } ?? "", "last": rows.last.map { iso2.string(from: $0.0) } ?? ""]
    }
}


// MARK: - Repeated work ("Automate this")

extension BarryMonitor {
    /// Back-and-forth between two apps over the last `days` days, such as Outlook → SAP → Outlook within a
    /// few minutes, again and again: the kind of hand-off an agent can take over. Reads this Mac's activity
    /// log only. Just app names and counts come back; window titles and URLs never leave the log.
    func patterns(days: Int = 14) -> [String: Any] {
        let iso = ISO8601DateFormatter(); iso.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let iso2 = ISO8601DateFormatter()
        var rows: [(Date, String, String?)] = []
        var daysWithData = 0
        for k in 0..<days {
            guard let date = Calendar.current.date(byAdding: .day, value: -k, to: Date()),
                  let text = try? String(contentsOf: MonitorFiles.activityLog(date), encoding: .utf8), !text.isEmpty else { continue }
            daysWithData += 1
            for line in text.split(separator: "\n") {
                guard let o = try? JSONSerialization.jsonObject(with: Data(line.utf8)) as? [String: Any],
                      let ts = o["TimestampUtc"] as? String, let kind = o["Kind"] as? String else { continue }
                let trimmed = ts.replacingOccurrences(of: #"(\.\d{3})\d+"#, with: "$1", options: .regularExpression)
                guard let d = iso.date(from: trimmed) ?? iso2.date(from: ts) else { continue }
                rows.append((d, kind, o["AppName"] as? String))
            }
        }
        rows.sort { $0.0 < $1.0 }

        // Which app was in front, and from when to when (idle and locked time ends a stretch)
        var segs: [(app: String, start: Date, end: Date)] = []
        var current: String? = nil, since: Date? = nil
        func close(_ at: Date) { if let a = current, let s = since, at > s { segs.append((a, s, min(at, s.addingTimeInterval(600)))) } }
        for r in rows {
            switch r.1 {
            case "WindowFocused", "WindowTitleChanged", "BrowserUrl", "ScreenUnlocked", "IdleExited":
                if let a = r.2, !a.isEmpty, a != current { close(r.0); current = a; since = r.0 }
            case "IdleEntered", "ScreenLocked": close(r.0); current = nil; since = nil
            default: break
            }
        }

        struct Loop { var a: String; var b: String; var n = 0; var secs = 0.0; var days = Set<String>(); var last = Date.distantPast }
        let skip: Set<String> = ["Barry", "Finder", "loginwindow", "Dock", "SystemUIServer", "Control Center", "Notification Center",
                                 "Spotlight", "System Settings", "System Preferences", "WindowServer", "UserNotificationCenter"]
        let dayF = DateFormatter(); dayF.dateFormat = "yyyyMMdd"
        var loops: [String: Loop] = [:]
        var i = 0
        while i + 2 < segs.count {
            let x = segs[i], y = segs[i + 1], z = segs[i + 2]
            let quick = y.start.timeIntervalSince(x.end) < 5 && z.start.timeIntervalSince(y.end) < 5
            if x.app == z.app, x.app != y.app, !skip.contains(x.app), !skip.contains(y.app), quick,
               y.end.timeIntervalSince(x.start) <= 360, y.end.timeIntervalSince(y.start) <= 180 {
                let pair = [x.app, y.app].sorted(), key = pair.joined(separator: "\u{1F}")
                var e = loops[key] ?? Loop(a: pair[0], b: pair[1])
                e.n += 1; e.secs += y.end.timeIntervalSince(x.start); e.days.insert(dayF.string(from: x.start)); e.last = max(e.last, x.start)
                loops[key] = e
                i += 2
            } else { i += 1 }
        }
        let weeks = max(1.0, Double(daysWithData) / 5.0)   // working weeks of data
        let list = loops.values.filter { $0.n >= 6 && $0.days.count >= 2 }.sorted { $0.secs > $1.secs }.prefix(5).map { e -> [String: Any] in
            ["apps": [e.a, e.b], "count": e.n, "perWeek": Int((Double(e.n) / weeks).rounded()), "minutesPerWeek": Int((e.secs / 60 / weeks).rounded()),
             "avgSeconds": Int(e.secs / Double(e.n)), "days": e.days.count, "last": iso2.string(from: e.last)]
        }
        return ["ok": true, "daysWithData": daysWithData, "patterns": Array(list)]
    }
}


// MARK: - SSO sign-in and the person's profile

extension BarryMonitor {
    private var apiBase: String { config.hubUrl.trimmingCharacters(in: CharacterSet(charactersIn: " /")) }

    private func postJSON(_ path: String, _ body: [String: Any], token: String? = nil, method: String = "POST") async -> (Int, [String: Any]) {
        guard let u = URL(string: apiBase + path) else { return (0, [:]) }
        var r = URLRequest(url: u); r.httpMethod = method; r.timeoutInterval = 30
        r.setValue("application/json", forHTTPHeaderField: "Content-Type")
        r.setValue("application/json", forHTTPHeaderField: "Accept")
        if let token { r.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization") }
        if method != "GET" { r.httpBody = try? JSONSerialization.data(withJSONObject: body) }
        guard let (d, resp) = try? await URLSession.shared.data(for: r) else { return (0, [:]) }
        return ((resp as? HTTPURLResponse)?.statusCode ?? 0, (try? JSONSerialization.jsonObject(with: d) as? [String: Any]) ?? [:])
    }

    private static func field(_ o: [String: Any], _ k: String) -> Any? {
        for (kk, v) in o where kk.lowercased() == k.lowercased() { return v is NSNull ? nil : v }
        return nil
    }

    static func ssoMessage(_ type: String, _ fallback: String) -> String {
        switch type {
        case "sso_not_enabled": return "Your company hasn't turned on single sign-on for Barry yet, so Barry uses your Mac username instead."
        case "device_flow_unsupported": return "Your company's sign-in provider doesn't allow signing in from apps yet. Ask your admin to turn on device sign-in."
        case "domain_not_allowed": return "That account isn't from your company. Sign in with your work account."
        case "access_denied": return "Sign-in was cancelled."
        case "expired_token", "enrollment_expired": return "The sign-in code expired. Try again."
        case "idp_unreachable": return "Couldn't reach your company's sign-in page. Check your connection and try again."
        case "no_username_claim", "invalid_token": return "Your company's sign-in didn't return a usable account. Ask your admin to check the Barry SSO setup."
        default: return fallback.isEmpty ? "Sign-in didn't complete. Try again." : fallback
        }
    }

    /// Starts the device sign-in: the server asks the company's identity provider for a code and a
    /// verification page, which we open in the browser. We then poll until the person signs in.
    func ssoStart() async -> [String: Any] {
        guard config.complete else { return ["ok": false, "message": "Add your company code first."] }
        ssoTask?.cancel()
        let device = Host.current().localizedName ?? "Mac"
        let (_, o) = await postJSON("/api/Sso/device/start", ["OrganisationCode": config.orgCode.trimmingCharacters(in: .whitespaces), "DeviceName": device])
        let err = Self.field(o, "ErrorMessage") as? String ?? ""
        guard err.isEmpty, let enrollment = Self.field(o, "EnrollmentId") as? String, !enrollment.isEmpty else {
            let type = Self.field(o, "ErrorType") as? String ?? (o.isEmpty ? "idp_unreachable" : "")
            ssoState = ["state": "failed", "errorType": type, "message": Self.ssoMessage(type, err)]
            notifyNow()
            return ["ok": false, "errorType": type, "message": ssoState["message"] ?? ""]
        }
        let uri = Self.field(o, "VerificationUri") as? String ?? ""
        let complete = Self.field(o, "VerificationUriComplete") as? String ?? ""
        let interval = max(2.0, (Self.field(o, "IntervalSeconds") as? Double) ?? Double(Self.field(o, "IntervalSeconds") as? Int ?? 5))
        let expires = (Self.field(o, "ExpiresInSeconds") as? Double) ?? Double(Self.field(o, "ExpiresInSeconds") as? Int ?? 900)
        ssoState = ["state": "pending", "userCode": Self.field(o, "UserCode") as? String ?? "", "verificationUri": uri,
                    "verificationUriComplete": complete, "orgName": Self.field(o, "OrganisationName") as? String ?? ""]
        if let open = URL(string: complete.isEmpty ? uri : complete) { NSWorkspace.shared.open(open) }
        notifyNow()
        ssoTask = Task { @MainActor in await self.ssoPoll(enrollment, device: device, interval: interval, until: Date().addingTimeInterval(expires)) }
        return ["ok": true, "sso": ssoState]
    }

    private func ssoPoll(_ enrollment: String, device: String, interval: Double, until: Date) async {
        while Date() < until && !Task.isCancelled {
            try? await Task.sleep(nanoseconds: UInt64(interval * 1_000_000_000))
            if Task.isCancelled { return }
            let (_, o) = await postJSON("/api/Sso/device/poll", ["EnrollmentId": enrollment, "DeviceName": device])
            if o.isEmpty { continue }                                  // network blip: keep polling
            let status = (Self.field(o, "Status") as? String ?? "").lowercased()
            if status == "completed", completeSignIn(o) { return }
            let err = Self.field(o, "ErrorMessage") as? String ?? ""
            if !err.isEmpty {
                let type = Self.field(o, "ErrorType") as? String ?? ""
                ssoState = ["state": "failed", "errorType": type, "message": Self.ssoMessage(type, err)]
                notifyNow()
                return
            }
        }
        if !Task.isCancelled { ssoState = ["state": "failed", "errorType": "expired_token", "message": Self.ssoMessage("expired_token", "")]; notifyNow() }
    }

    func ssoCancel() { ssoTask?.cancel(); ssoTask = nil; ssoState = [:]; notifyNow() }

    func signOut() {
        ssoTask?.cancel(); ssoTask = nil
        Keychain.delete(Self.tokenAccount)
        ssoUser = ""; employeeId = ""; profileSaved = false; ssoState = [:]
        try? FileManager.default.removeItem(at: MonitorFiles.profilePending)
        saveState(); reconnectNow(); notifyNow()
    }

    /// Best guess at a name from the sign-in username (jane.doe@acme.com → Jane Doe).
    var guessedName: (String, String) {
        let local = (ssoUser.isEmpty ? config.username : ssoUser).split(separator: "@").first.map(String.init) ?? ""
        let parts = local.split(whereSeparator: { ".-_ ".contains($0) }).map { $0.prefix(1).uppercased() + $0.dropFirst().lowercased() }
        return (parts.first ?? "", parts.dropFirst().joined(separator: " "))
    }

    /// The person's employee profile and the company's departments (GET /api/Sso/device/me).
    /// If the server doesn't have that endpoint yet, returns what we know locally.
    func profileGet() async -> [String: Any] {
        let local = MonitorFiles.readJSON(MonitorFiles.profilePending) ?? [:]
        let (fn, ln) = guessedName
        var out: [String: Any] = ["ok": true, "available": false, "departments": [] as [Any],
            "profile": ["firstName": local["FirstName"] ?? fn, "lastName": local["LastName"] ?? ln, "email": ssoUser,
                        "position": local["Position"] ?? "", "departmentId": local["DepartmentId"] ?? "", "department": local["Department"] ?? "",
                        "roleDescription": local["RoleDescription"] ?? ""]]
        guard let token = deviceToken else { out["signedIn"] = false; return out }
        out["signedIn"] = true
        let (code, o) = await postJSON("/api/Sso/device/me", [:], token: token, method: "GET")
        guard code == 200, !o.isEmpty else { return out }
        let deps = (Self.field(o, "Departments") as? [[String: Any]] ?? []).map { d -> [String: Any] in
            ["id": "\(Self.field(d, "Id") ?? "")", "name": Self.field(d, "Name") as? String ?? ""]
        }
        func str(_ k: String) -> String { (Self.field(o, k)).map { "\($0)" } ?? "" }
        out["available"] = true
        out["departments"] = deps
        out["profile"] = ["firstName": str("FirstName").isEmpty ? fn : str("FirstName"), "lastName": str("LastName").isEmpty ? ln : str("LastName"),
                          "email": str("Email"), "position": str("Position"), "departmentId": str("DepartmentId"), "department": str("Department"),
                          "roleDescription": str("RoleDescription"), "orgName": str("OrganisationName")]
        return out
    }

    /// Saves the profile (PUT /api/Sso/device/me). Without that endpoint yet, keeps it on this Mac
    /// and sends it the next time Barry connects with a server that has it.
    func profileSave(_ p: [String: Any]) async -> [String: Any] {
        func s(_ k: String) -> String { (p[k] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines) }
        var body: [String: Any] = ["FirstName": s("firstName"), "LastName": s("lastName"), "Position": s("position"), "RoleDescription": s("roleDescription")]
        body["DepartmentId"] = s("departmentId").isEmpty ? NSNull() : s("departmentId")
        if !s("department").isEmpty { body["Department"] = s("department") }
        // From first-launch setup, for analytics: a fixed job-function key (e.g. "customer_success"),
        // free text when it's "other", and how familiar they are with AI ("new", "tried", "regular", "build").
        // Servers that don't know these fields ignore them.
        for (k, field) in [("jobFunction", "JobFunction"), ("jobFunctionOther", "JobFunctionOther"), ("aiExperience", "AiExperience")] where !s(k).isEmpty { body[field] = s(k) }
        if let token = deviceToken {
            let (code, _) = await postJSON("/api/Sso/device/me", body, token: token, method: "PUT")
            if (200..<300).contains(code) {
                try? FileManager.default.removeItem(at: MonitorFiles.profilePending)
                profileSaved = true; saveState(); notifyNow()
                return ["ok": true, "pending": false]
            }
        }
        MonitorFiles.writeJSON(MonitorFiles.profilePending, body)
        profileSaved = true; saveState(); notifyNow()
        return ["ok": true, "pending": true]
    }

    func sendPendingProfile() async {
        guard let body = MonitorFiles.readJSON(MonitorFiles.profilePending), let token = deviceToken else { return }
        let (code, _) = await postJSON("/api/Sso/device/me", body, token: token, method: "PUT")
        if (200..<300).contains(code) { try? FileManager.default.removeItem(at: MonitorFiles.profilePending); notifyNow() }
    }
}


// MARK: - Sign in with Microsoft or Google

extension BarryMonitor {
    /// Stores the device token from a completed sign-in (device flow or Microsoft/Google exchange).
    @discardableResult
    func completeSignIn(_ o: [String: Any], provider: String? = nil) -> Bool {
        func f(_ k: String) -> Any? { for (kk, v) in o where kk.lowercased() == k.lowercased() { return v is NSNull ? nil : v }; return nil }
        guard let token = f("DeviceToken") as? String, !token.isEmpty else { return false }
        _ = Keychain.set(Self.tokenAccount, token)
        ssoUser = f("Username") as? String ?? ""
        employeeId = f("EmployeeId") as? String ?? ""
        if !ssoUser.isEmpty { MonitorConfig.save(hubUrl: config.hubUrl, orgCode: config.orgCode, username: ssoUser); config = MonitorConfig.load() }
        saveState()
        var st: [String: Any] = ["state": "completed", "username": ssoUser, "orgName": f("OrganisationName") as? String ?? ""]
        if let provider { st["provider"] = provider }
        ssoState = st
        reconnectNow()
        notifyNow()
        return true
    }

    /// Which direct sign-ins this copy of Barry can offer (needs Barry's registered Microsoft/Google app).
    var providerSignIns: [String: Bool] { ["microsoft": Builtin.client("microsoft") != nil, "google": Builtin.client("google") != nil] }

    /// Signs in with Microsoft or Google in the browser (PKCE, loopback), then hands the ID token to
    /// the Barry server, which verifies it, matches the person to their company and returns a device token.
    func providerSignIn(_ provider: String) async -> [String: Any] {
        guard config.complete else { return ["ok": false, "message": "Add your company code first."] }
        let name = provider == "google" ? "Google" : "Microsoft"
        func fail(_ type: String, _ msg: String) -> [String: Any] {
            ssoState = ["state": "failed", "provider": provider, "errorType": type, "message": msg]
            notifyNow()
            return ["ok": false, "errorType": type, "message": msg]
        }
        guard Builtin.client(provider) != nil else {
            return fail("provider_not_configured", "\(name) sign-in isn't switched on in this copy of Barry yet. Use your company sign-in instead.")
        }
        ssoTask?.cancel()
        ssoState = ["state": "pending", "provider": provider]
        notifyNow()
        let tokens: [String: Any]
        do { (_, tokens) = try await Builtin.authorize(provider, scopes: ["openid", "email", "profile"], identityOnly: true) }
        catch let e as ProviderError { NSApp.activate(ignoringOtherApps: true); return fail(e.code, e.message) }
        catch { NSApp.activate(ignoringOtherApps: true); return fail("cancelled", "\(name) sign-in didn't complete. Try again.") }
        NSApp.activate(ignoringOtherApps: true)
        guard let idToken = tokens["id_token"] as? String, !idToken.isEmpty else {
            return fail("invalid_token", "\(name) didn't confirm who you are. Try again.")
        }
        let (code, o) = await postJSON("/api/Sso/device/exchange", ["OrganisationCode": config.orgCode.trimmingCharacters(in: .whitespaces), "Provider": provider,
                                                                   "IdToken": idToken, "DeviceName": Host.current().localizedName ?? "Mac"])
        if code == 404 || code == 405 { return fail("exchange_unavailable", "Your company's Barry server doesn't support \(name) sign-in yet. Use your company sign-in, or try again after the next Barry update.") }
        if completeSignIn(o, provider: provider) { return ["ok": true, "sso": ssoState] }
        var type = "", err = ""
        for (k, v) in o { if k.lowercased() == "errortype" { type = v as? String ?? "" } else if k.lowercased() == "errormessage" { err = v as? String ?? "" } }
        let friendly: String
        switch type {
        case "domain_not_allowed": friendly = "That \(name) account isn't from your company. Sign in with your work account."
        case "email_not_verified": friendly = "Your \(name) email isn't verified yet."
        case "provider_not_configured": friendly = "Your company's Barry server isn't set up for \(name) sign-in yet."
        case "bad_data": friendly = err.isEmpty ? "Barry doesn't recognise this company code." : err
        default: friendly = Self.ssoMessage(type, err)
        }
        return fail(type.isEmpty ? (o.isEmpty ? "idp_unreachable" : "failed") : type, o.isEmpty ? "Couldn't reach Barry. Check your connection and try again." : friendly)
    }
}


// MARK: - Sharing meetings and agents, and the colleague directory
//
// The Barry server holds the company directory (people and teams, synced from Active Directory / Entra ID)
// and delivers shared items to colleagues' apps. Contract:
//   GET  /api/Sso/device/directory?q=…   → {"People":[{"EmployeeId","Name","Email","Department","Position"}],"Teams":[{"TeamId","Name","Members"}]}
//   POST /api/Sso/device/share           ← {"Kind":"meeting|agent","ItemId","Title","Payload":{…},"Recipients":[{"EmployeeId"}|{"TeamId"}|{"Email"}],"Role":"view|edit","Message"}
//                                        → {"ShareId","Delivered":n,"Invited":["email"]}   (emails not yet on Barry get an invitation)
//   GET  /api/Sso/device/share/inbox     → {"Items":[{"ShareId","Kind","ItemId","Title","Payload","Role","Message","From":{"Name","Email"},"SharedAt"}]}
// A server without these endpoints answers 404; the app then keeps the share queued and says so.
extension BarryMonitor {
    private static let unsupported = "Your company's Barry server doesn't support sharing yet. Barry keeps this share and sends it once it does."

    func directory(_ q: String) async -> [String: Any] {
        guard let token = deviceToken else { return ["ok": false, "code": "not_signed_in", "message": "Sign in with your work account to find colleagues. You can still invite people by email."] }
        let enc = q.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? ""
        let (code, o) = await postJSON("/api/Sso/device/directory?q=\(enc)", [:], token: token, method: "GET")
        if code == 404 || code == 405 { return ["ok": false, "code": "unsupported", "message": "Your company's Barry server doesn't have the colleague directory yet. You can invite people by email."] }
        guard (200..<300).contains(code) else { return ["ok": false, "message": code == 0 ? "Couldn't reach Barry." : "Couldn't load your colleagues (HTTP \(code))."] }
        return ["ok": true, "people": Self.field(o, "People") ?? [Any](), "teams": Self.field(o, "Teams") ?? [Any]()]
    }

    func shareSend(_ body: [String: Any]) async -> [String: Any] {
        guard let token = deviceToken else { return ["ok": false, "code": "not_signed_in", "pending": true, "message": "Sign in with your work account to share. Barry keeps this share until you do."] }
        let (code, o) = await postJSON("/api/Sso/device/share", body, token: token)
        if code == 404 || code == 405 { return ["ok": false, "code": "unsupported", "pending": true, "message": Self.unsupported] }
        if code == 0 { return ["ok": false, "code": "offline", "pending": true, "message": "Couldn't reach Barry. The share is sent when you're back online."] }
        guard (200..<300).contains(code) else { return ["ok": false, "message": (Self.field(o, "ErrorMessage") as? String) ?? "Couldn't share (HTTP \(code))."] }
        return ["ok": true, "delivered": Self.field(o, "Delivered") ?? 0, "invited": Self.field(o, "Invited") ?? [Any](), "shareId": Self.field(o, "ShareId") ?? ""]
    }

    func shareInbox() async -> [String: Any] {
        guard let token = deviceToken else { return ["ok": false, "code": "not_signed_in", "items": [Any]()] }
        let (code, o) = await postJSON("/api/Sso/device/share/inbox", [:], token: token, method: "GET")
        guard (200..<300).contains(code) else { return ["ok": false, "code": code == 404 ? "unsupported" : "failed", "items": [Any]()] }
        return ["ok": true, "items": Self.field(o, "Items") ?? [Any]()]
    }
}
