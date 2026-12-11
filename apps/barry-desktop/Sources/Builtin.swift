// Company-registered connectors.
//
// Google Workspace: Google runs remote MCP servers for Gmail, Drive, Calendar, Docs, Sheets and
// Slides. Google sign-in doesn't let apps register themselves, so Barry signs in once with the
// company's own Google OAuth client and passes that token to whichever Google servers are connected.
//
// Outlook, Microsoft Teams, SharePoint and Salesforce run inside the app: Barry signs in with the
// company's own registered app (Microsoft Entra, Salesforce), keeps tokens in the Keychain, and
// exposes MCP-style tools that the chat loop hands to Claude or GPT as local function tools.

import Cocoa
import CryptoKit

struct LocalTool {
    let connector: String
    let name: String
    let description: String
    let schema: [String: Any]
    let readOnly: Bool
}

enum Builtin {
    static let port: UInt16 = 53682
    static let connectors = ["outlook", "teams", "sharepoint", "salesforce", "connectwise"]

    // MARK: Providers and sign-in

    static func provider(_ connector: String) -> String {
        switch connector {
        case "salesforce": return "salesforce"
        case "connectwise": return "connectwise"
        default: return "microsoft"
        }
    }

    static func redirect(_ provider: String) -> String {
        provider == "google" ? "http://127.0.0.1:\(port)/callback" : "http://localhost:\(port)/callback"
    }

    static func scopes(_ connector: String) -> [String] {
        switch connector {
        case "outlook": return ["offline_access", "User.Read", "Mail.ReadWrite", "Calendars.Read"]
        case "teams": return ["offline_access", "User.Read", "Chat.Read", "ChatMessage.Send", "Team.ReadBasic.All", "Channel.ReadBasic.All", "ChannelMessage.Read.All"]
        case "sharepoint": return ["offline_access", "User.Read", "Sites.Read.All", "Files.Read.All"]
        case "salesforce": return ["api", "refresh_token"]
        default: return []
        }
    }

    static func clientAccount(_ provider: String) -> String { "client:\(provider)" }
    /// The registered app to sign in with: a company's own (saved in the Keychain) first, else the
    /// one built into this copy of Barry (Google only).
    static func client(_ provider: String) -> [String: String]? {
        if let s = Keychain.get(clientAccount(provider)), let d = s.data(using: .utf8),
           let o = try? JSONSerialization.jsonObject(with: d) as? [String: String], !(o["client_id"] ?? "").isEmpty { return o }
        return bundled[provider] ?? nil
    }

    /// Barry's own registered apps, copied into the app at build time from the untracked
    /// Config/google-oauth.json and Config/microsoft-oauth.json (see Config/README.md).
    /// Google's file is accepted exactly as Google Cloud downloads it ({"installed": {...}});
    /// otherwise a flat {"client_id", "client_secret"?, "tenant"?}.
    static let bundled: [String: [String: String]?] = Dictionary(uniqueKeysWithValues: ["google", "microsoft"].map { p in
        (p, { () -> [String: String]? in
            guard let u = Bundle.main.url(forResource: "\(p)-oauth", withExtension: "json"), let d = try? Data(contentsOf: u),
                  let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return nil }
            let c = (o["installed"] as? [String: Any]) ?? o
            guard let id = c["client_id"] as? String, !id.isEmpty else { return nil }
            var r = ["client_id": id]
            for k in ["client_secret", "tenant"] { if let v = c[k] as? String, !v.isEmpty { r[k] = v } }
            return r
        }())
    })
    static func setClient(_ provider: String, _ c: [String: String]) {
        let clean = c.mapValues { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.filter { !$0.value.isEmpty }
        if let d = try? JSONSerialization.data(withJSONObject: clean) { _ = Keychain.set(clientAccount(provider), String(decoding: d, as: UTF8.self)) }
    }
    static func clientStatus() -> [String: Bool] {
        ["google": client("google") != nil, "microsoft": client("microsoft") != nil, "salesforce": client("salesforce") != nil]
    }

    static func salesforceLogin(_ c: [String: String]) -> String {
        var s = (c["login_url"] ?? "").trimmingCharacters(in: CharacterSet(charactersIn: " /"))
        if s.isEmpty { s = "https://login.salesforce.com" }
        if !s.hasPrefix("http") { s = "https://" + s }
        return s
    }

    static func endpoints(_ provider: String, _ c: [String: String]) -> (auth: String, token: String, extra: [String: String]) {
        switch provider {
        case "google":
            return ("https://accounts.google.com/o/oauth2/v2/auth", "https://oauth2.googleapis.com/token",
                    ["access_type": "offline", "prompt": "consent", "include_granted_scopes": "true"])
        case "salesforce":
            let l = salesforceLogin(c)
            return ("\(l)/services/oauth2/authorize", "\(l)/services/oauth2/token", [:])
        default:
            let tenant = (c["tenant"] ?? "").isEmpty ? "organizations" : c["tenant"]!
            return ("https://login.microsoftonline.com/\(tenant)/oauth2/v2.0/authorize",
                    "https://login.microsoftonline.com/\(tenant)/oauth2/v2.0/token", ["prompt": "select_account"])
        }
    }

    static func providerName(_ p: String) -> String { ["google": "Google", "microsoft": "Microsoft", "salesforce": "Salesforce"][p] ?? p }

    /// Browser sign-in with PKCE. Stores the token bundle under mcp:<connector>.
    static func signIn(_ connector: String) async throws {
        if connector == "connectwise" { _ = try await ConnectWise.test(); return }   // API keys, no browser sign-in
        let (bundle, _) = try await authorize(provider(connector), scopes: scopes(connector))
        MCPAuth.store(connector, bundle)
    }

    /// Browser sign-in with PKCE against the company's registered app. Returns the token bundle
    /// to store and the raw token response.
    /// identityOnly: a sign-in for who the person is (no offline access, account picker instead of a consent screen).
    static func authorize(_ prov: String, scopes wanted: [String], identityOnly: Bool = false) async throws -> ([String: Any], [String: Any]) {
        guard let c = client(prov), let clientId = c["client_id"] else {
            throw ProviderError(message: "An admin needs to register Barry with \(providerName(prov)) first.", code: "needs_client")
        }
        let ep = endpoints(prov, c)
        let loop = try LoopbackCallback(fixedPort: port)
        let redirectURI = redirect(prov)
        let verifier = MCPAuth.randomURLSafe(48)
        let challenge = Data(SHA256.hash(data: Data(verifier.utf8))).base64EncodedString()
            .replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
        let state = MCPAuth.randomURLSafe(16)
        var comps = URLComponents(string: ep.auth)!
        var q = [URLQueryItem(name: "response_type", value: "code"), URLQueryItem(name: "client_id", value: clientId),
                 URLQueryItem(name: "redirect_uri", value: redirectURI), URLQueryItem(name: "scope", value: wanted.joined(separator: " ")),
                 URLQueryItem(name: "code_challenge", value: challenge), URLQueryItem(name: "code_challenge_method", value: "S256"),
                 URLQueryItem(name: "state", value: state)]
        for (k, v) in (identityOnly ? ["prompt": "select_account"] : ep.extra) { q.append(URLQueryItem(name: k, value: v)) }
        comps.queryItems = q
        let authorizeURL = comps.url!
        await MainActor.run { _ = NSWorkspace.shared.open(authorizeURL) }
        let params = try await loop.wait(timeout: 300)
        guard params["state"] == state else { throw ProviderError(message: "Sign-in was interrupted (state mismatch). Please try again.", code: "oauth_state") }
        guard let code = params["code"] else {
            throw ProviderError(message: "Sign-in was cancelled\(params["error_description"].map { ": " + $0 } ?? params["error"].map { ": " + $0 } ?? ".")", code: "oauth_denied")
        }
        var form = ["grant_type": "authorization_code", "code": code, "redirect_uri": redirectURI, "client_id": clientId, "code_verifier": verifier]
        if let s = c["client_secret"], !s.isEmpty { form["client_secret"] = s }
        if prov == "microsoft" { form["scope"] = wanted.joined(separator: " ") }
        let t = try await MCPAuth.postForm(URL(string: ep.token)!, form)
        guard let access = t["access_token"] as? String else { throw ProviderError(message: "\(providerName(prov)) didn't return an access token.", code: "oauth_token") }
        var bundle: [String: Any] = ["type": "oauth", "access_token": access, "token_endpoint": ep.token, "client_id": clientId]
        if let s = c["client_secret"], !s.isEmpty { bundle["client_secret"] = s }
        if let r = t["refresh_token"] as? String { bundle["refresh_token"] = r }
        // Salesforce doesn't say when its token expires; refresh it roughly hourly.
        let expiresIn = (t["expires_in"] as? Double) ?? Double(t["expires_in"] as? String ?? "") ?? 3300
        bundle["expires_at"] = Date().timeIntervalSince1970 + expiresIn
        if let inst = t["instance_url"] as? String { bundle["instance_url"] = inst }
        return (bundle, t)
    }

    // MARK: Google Workspace (Google's remote MCP servers)

    /// The only addresses the Google token is ever sent to.
    static let googleMCP: [String: String] = [
        "gmail": "https://gmailmcp.googleapis.com/mcp/v1",
        "google-drive": "https://drivemcp.googleapis.com/mcp/v1",
        "google-calendar": "https://calendarmcp.googleapis.com/mcp/v1",
        "google-docs": "https://docsmcp.googleapis.com/mcp/v1",
        "google-sheets": "https://sheetsmcp.googleapis.com/mcp/v1",
        "google-slides": "https://slidesmcp.googleapis.com/mcp/v1",
    ]
    /// One Google sign-in covers every connected Google service: mcp:google in the Keychain.
    static let googleTokenId = "google"

    static func googleScopes(_ service: String) -> [String] {
        let g = "https://www.googleapis.com/auth/"
        switch service {
        case "gmail": return [g + "gmail.modify", g + "gmail.compose", g + "gmail.labels", g + "gmail.settings.basic"]
        case "google-drive": return [g + "drive"]
        case "google-calendar": return [g + "calendar"]
        case "google-docs": return [g + "documents", g + "drive.readonly"]
        case "google-sheets": return [g + "spreadsheets", g + "drive.readonly"]
        case "google-slides": return [g + "presentations", g + "drive.readonly"]
        default: return []
        }
    }

    static func googleServices() -> [String] { (MCPAuth.stored(googleTokenId)?["services"] as? [String]) ?? [] }

    /// Signs in to Google for the given services (keeping ones already connected) and lists each
    /// service's tools. Services whose permission the person unticked on Google's consent screen
    /// come back in `denied`.
    static func googleConnect(_ services: [String]) async throws -> (account: String, tools: [String: [[String: Any]]], denied: [String]) {
        let wanted = services.filter { googleMCP[$0] != nil }
        guard !wanted.isEmpty else { throw ProviderError(message: "Unknown Google service.", code: "bad_id") }
        let all = Array(Set(googleServices() + wanted)).sorted()
        var scopeList = ["openid", "email"]
        for s in all { for x in googleScopes(s) where !scopeList.contains(x) { scopeList.append(x) } }
        var (bundle, t) = try await authorize("google", scopes: scopeList)
        let granted = Set((t["scope"] as? String ?? scopeList.joined(separator: " ")).split(separator: " ").map(String.init))
        let ok = all.filter { googleScopes($0).first.map(granted.contains) ?? false }
        bundle["services"] = ok
        bundle["scope"] = granted.sorted().joined(separator: " ")
        MCPAuth.store(googleTokenId, bundle)
        let token = await MCPAuth.token(googleTokenId, auth: "oauth")
        var tools: [String: [[String: Any]]] = [:]
        for s in wanted where ok.contains(s) {
            MCPClient.sessions[googleMCP[s]!] = nil
            tools[s] = try await MCPClient.listTools(url: googleMCP[s]!, token: token)
        }
        let who = (try? await getJSON(googleTokenId, "https://openidconnect.googleapis.com/v1/userinfo"))?["email"] as? String ?? ""
        return (who, tools, wanted.filter { !ok.contains($0) })
    }

    /// Forget one Google service; the sign-in is deleted when none is left.
    static func googleDisconnect(_ service: String) {
        guard var b = MCPAuth.stored(googleTokenId) else { return }
        let left = ((b["services"] as? [String]) ?? []).filter { $0 != service }
        if left.isEmpty { Keychain.delete(MCPAuth.account(googleTokenId)) } else { b["services"] = left; MCPAuth.store(googleTokenId, b) }
        if let u = googleMCP[service] { MCPClient.sessions[u] = nil }
    }

    /// Who is signed in, to show on the connector page.
    static func whoAmI(_ connector: String) async throws -> String {
        switch provider(connector) {
        case "connectwise":
            return try await ConnectWise.test()
        case "salesforce":
            let o = try await getJSON(connector, try sfInstance() + "/services/oauth2/userinfo")
            return (o["email"] as? String) ?? (o["preferred_username"] as? String) ?? ""
        default:
            let o = try await getJSON(connector, graph + "/me", query: [("$select", "displayName,mail,userPrincipalName")])
            return (o["mail"] as? String).flatMap { $0.isEmpty ? nil : $0 } ?? (o["userPrincipalName"] as? String) ?? ""
        }
    }

    // MARK: HTTP

    static let graph = "https://graph.microsoft.com/v1.0"

    static func enc(_ s: String) -> String {
        var allowed = CharacterSet.alphanumerics; allowed.insert(charactersIn: "-._~")
        return s.addingPercentEncoding(withAllowedCharacters: allowed) ?? s
    }

    static func request(_ connector: String, _ method: String, _ url: String, query: [(String, String)] = [], json: Any? = nil,
                        headers: [String: String] = [:], retried: Bool = false) async throws -> (Data, HTTPURLResponse) {
        guard let token = await MCPAuth.token(connector, auth: "oauth") else {
            throw ProviderError(message: "\(displayName(connector)) isn't signed in. Reconnect it in Connectors.", code: "auth_required")
        }
        var s = url
        if !query.isEmpty { s += (s.contains("?") ? "&" : "?") + query.map { "\(enc($0.0))=\(enc($0.1))" }.joined(separator: "&") }
        guard let u = URL(string: s) else { throw ProviderError(message: "Bad request address.", code: "bad_url") }
        var r = URLRequest(url: u); r.httpMethod = method; r.timeoutInterval = 60
        r.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        r.setValue("application/json", forHTTPHeaderField: "Accept")
        for (k, v) in headers { r.setValue(v, forHTTPHeaderField: k) }
        if let j = json { r.setValue("application/json", forHTTPHeaderField: "Content-Type"); r.httpBody = try JSONSerialization.data(withJSONObject: j) }
        let (data, resp) = try await URLSession.shared.data(for: r)
        let status = (resp as? HTTPURLResponse)?.statusCode ?? 0
        if status == 401 && !retried, var b = MCPAuth.stored(connector), b["refresh_token"] != nil {
            b["expires_at"] = 0.0; MCPAuth.store(connector, b)
            return try await request(connector, method, url, query: query, json: json, headers: headers, retried: true)
        }
        guard (200..<300).contains(status), let http = resp as? HTTPURLResponse else {
            throw ProviderError(message: "\(displayName(connector)): \(apiError(data, status))", code: status == 401 ? "auth_required" : "http_\(status)")
        }
        return (data, http)
    }

    static func apiError(_ data: Data, _ status: Int) -> String {
        let o = try? JSONSerialization.jsonObject(with: data)
        if let d = o as? [String: Any] {
            if let e = d["error"] as? [String: Any], let m = e["message"] as? String { return m }
            if let m = d["error_description"] as? String { return m }
            if let m = d["message"] as? String { return m }
        }
        if let a = o as? [[String: Any]], let m = a.first?["message"] as? String { return m }
        if status == 401 { return "Sign-in expired. Reconnect it in Connectors." }
        if status == 403 { return "Access denied. The account or the registered app may be missing a permission." }
        if status == 404 { return "Not found." }
        return "Request failed (HTTP \(status))."
    }

    static func getJSON(_ connector: String, _ url: String, query: [(String, String)] = [], headers: [String: String] = [:]) async throws -> [String: Any] {
        let (d, _) = try await request(connector, "GET", url, query: query, headers: headers)
        return (try? JSONSerialization.jsonObject(with: d) as? [String: Any]) ?? [:]
    }
    static func sendJSON(_ connector: String, _ method: String, _ url: String, _ body: Any, headers: [String: String] = [:]) async throws -> [String: Any] {
        let (d, _) = try await request(connector, method, url, json: body, headers: headers)
        return (try? JSONSerialization.jsonObject(with: d) as? [String: Any]) ?? [:]
    }

    static func out(_ o: Any) -> String {
        guard let d = try? JSONSerialization.data(withJSONObject: o, options: [.sortedKeys, .withoutEscapingSlashes]) else { return "\(o)" }
        return clip(String(decoding: d, as: UTF8.self), 60_000)
    }

    static func clip(_ s: String, _ n: Int) -> String { s.count > n ? String(s.prefix(n)) + "…[truncated]" : s }

    static func stripHTML(_ html: String) -> String {
        var s = html.replacingOccurrences(of: "(?is)<(script|style|head)[^>]*>.*?</\\1>", with: "", options: .regularExpression)
        s = s.replacingOccurrences(of: "(?i)<br\\s*/?>|</p>|</div>|</li>|</tr>|</h[1-6]>", with: "\n", options: .regularExpression)
        s = s.replacingOccurrences(of: "<[^>]+>", with: "", options: .regularExpression)
        for (k, v) in ["&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": "\"", "&#39;": "'", "&rsquo;": "’", "&lsquo;": "‘", "&ldquo;": "“", "&rdquo;": "”"] {
            s = s.replacingOccurrences(of: k, with: v)
        }
        s = s.replacingOccurrences(of: "[ \t]+", with: " ", options: .regularExpression)
        return s.replacingOccurrences(of: "\n\\s*\n+", with: "\n\n", options: .regularExpression).trimmingCharacters(in: .whitespacesAndNewlines)
    }

    /// Pull text from a downloaded file with the same reader Barry uses for attachments.
    static func fileText(_ data: Data, name: String) -> String {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("barry-connector-\(UUID().uuidString)")
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: dir) }
        let safe = name.replacingOccurrences(of: "/", with: "_")
        let u = dir.appendingPathComponent(safe.isEmpty ? "file.txt" : safe)
        guard (try? data.write(to: u)) != nil else { return "" }
        return FileText.extract(u)
    }

    static func displayName(_ c: String) -> String {
        ["google": "Google", "outlook": "Outlook", "teams": "Microsoft Teams", "sharepoint": "SharePoint", "salesforce": "Salesforce"][c] ?? c
    }

    // MARK: Tool catalogue

    static func obj(_ props: [String: [String: Any]], _ required: [String] = []) -> [String: Any] {
        ["type": "object", "properties": props, "required": required]
    }
    static func str(_ d: String) -> [String: Any] { ["type": "string", "description": d] }
    static func int(_ d: String) -> [String: Any] { ["type": "integer", "description": d] }

    static func tools(_ connector: String) -> [LocalTool] {
        func t(_ name: String, _ desc: String, _ schema: [String: Any], ro: Bool = true) -> LocalTool {
            LocalTool(connector: connector, name: name, description: desc, schema: schema, readOnly: ro)
        }
        switch connector {
        case "outlook": return [
            t("outlook_search_mail", "Search the user's Outlook mailbox (sender, subject, body). An empty query lists the latest inbox mail.",
              obj(["query": str("Search words, e.g. 'invoice Contoso'"), "max_results": int("1-25, default 10")])),
            t("outlook_read_mail", "Read one Outlook email as plain text.", obj(["message_id": str("id from outlook_search_mail")], ["message_id"])),
            t("outlook_create_draft", "Create a draft in the user's Outlook Drafts folder. It is NOT sent. Pass reply_to_message_id to draft a reply (reply_all to include everyone).",
              obj(["to": str("Recipient addresses, comma separated (not needed when replying)"), "cc": str("Optional CC addresses"), "subject": str("Subject (not needed when replying)"),
                   "body": str("Plain-text body"), "reply_to_message_id": str("Optional message id to reply to"), "reply_all": ["type": "boolean", "description": "Reply to all recipients"]], ["body"]), ro: false),
            t("outlook_list_events", "List calendar events between two dates or times in the user's time zone. Defaults to the next 7 days.",
              obj(["start": str("ISO date or date-time, e.g. 2026-12-09 or 2026-12-09T09:00"), "end": str("ISO date or date-time")])),
        ]
        case "teams": return [
            t("teams_list_chats", "List the user's recent Teams chats with the latest message in each.", obj(["max_results": int("1-50, default 20")])),
            t("teams_read_chat", "Read recent messages in a Teams chat, oldest first.", obj(["chat_id": str("id from teams_list_chats"), "max_results": int("1-50, default 30")], ["chat_id"])),
            t("teams_list_channels", "List the teams the user belongs to and their channels.", obj([:])),
            t("teams_read_channel", "Read recent messages in a Teams channel.", obj(["team_id": str("Team id"), "channel_id": str("Channel id"), "max_results": int("1-50, default 20")], ["team_id", "channel_id"])),
            t("teams_search_messages", "Search the user's Teams chat and channel messages.", obj(["query": str("Search words"), "max_results": int("1-25, default 15")], ["query"])),
            t("teams_send_message", "Send a message to a Teams chat as the user. Only use this when the user explicitly asks to send.",
              obj(["chat_id": str("id from teams_list_chats"), "text": str("Message text")], ["chat_id", "text"]), ro: false),
        ]
        case "sharepoint": return [
            t("sharepoint_search", "Search files across SharePoint sites and OneDrive that the user can access.", obj(["query": str("Search words"), "max_results": int("1-25, default 10")], ["query"])),
            t("sharepoint_list_sites", "Find SharePoint sites by name.", obj(["query": str("Site name words; empty lists sites the user can see")])),
            t("sharepoint_list_files", "List files and folders in a site's document library.", obj(["site_id": str("site_id from sharepoint_list_sites"), "folder_path": str("Optional folder path, e.g. Policies/HR")], ["site_id"])),
            t("sharepoint_read_file", "Read a SharePoint or OneDrive file as text (Word, Excel, PowerPoint, PDF, text).", obj(["drive_id": str("drive_id"), "item_id": str("item_id")], ["drive_id", "item_id"])),
        ]
        case "salesforce": return [
            t("salesforce_search", "Search Salesforce accounts, contacts, opportunities and leads by any text.", obj(["text": str("Name, email, company…"), "max_results": int("1-50, default 20")], ["text"])),
            t("salesforce_query", "Run a SOQL query, e.g. SELECT Name, StageName, Amount, CloseDate FROM Opportunity WHERE IsClosed = false ORDER BY CloseDate LIMIT 20.", obj(["soql": str("SOQL query")], ["soql"])),
            t("salesforce_get_record", "Get one Salesforce record by object and id.", obj(["object": str("e.g. Account, Opportunity"), "id": str("Record id"), "fields": str("Optional comma-separated field names")], ["object", "id"])),
            t("salesforce_describe", "List an object's fields (names, labels, types, picklist values) before querying or updating.", obj(["object": str("e.g. Opportunity")], ["object"])),
            t("salesforce_create_record", "Create a Salesforce record (e.g. a Task). Only when the user asks.", obj(["object": str("Object API name"), "fields": ["type": "object", "description": "Field API names and values"]], ["object", "fields"]), ro: false),
            t("salesforce_update_record", "Update fields on a Salesforce record. Only when the user asks.", obj(["object": str("Object API name"), "id": str("Record id"), "fields": ["type": "object", "description": "Field API names and new values"]], ["object", "id", "fields"]), ro: false),
        ]
        case "connectwise": return ConnectWise.tools()
        default: return []
        }
    }

    static func toolList(_ connector: String) -> [[String: Any]] {
        tools(connector).map { ["name": $0.name, "description": $0.description, "readOnly": $0.readOnly] }
    }

    // MARK: Tool execution

    static func run(_ tool: LocalTool, _ a: [String: Any]) async throws -> String {
        let c = tool.connector
        if c == "connectwise" { return try await ConnectWise.run(tool.name, a) }
        func s(_ k: String) -> String { (a[k] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines) }
        func n(_ k: String, _ def: Int, _ maxv: Int) -> Int {
            let v = (a[k] as? Int) ?? (a[k] as? Double).map { Int($0) } ?? Int(a[k] as? String ?? "") ?? def
            return max(1, min(maxv, v))
        }
        func need(_ k: String) throws -> String { let v = s(k); if v.isEmpty { throw ProviderError(message: "Missing \(k).", code: "bad_args") }; return v }

        switch tool.name {
        // ── Outlook
        case "outlook_search_mail":
            let sel = "id,subject,from,toRecipients,receivedDateTime,bodyPreview,isRead,hasAttachments,webLink"
            let top = String(n("max_results", 10, 25))
            let o: [String: Any]
            if s("query").isEmpty {
                o = try await getJSON(c, graph + "/me/mailFolders/inbox/messages", query: [("$top", top), ("$orderby", "receivedDateTime desc"), ("$select", sel)])
            } else {
                o = try await getJSON(c, graph + "/me/messages", query: [("$search", "\"\(s("query").replacingOccurrences(of: "\"", with: ""))\""), ("$top", top), ("$select", sel)])
            }
            let msgs = (o["value"] as? [[String: Any]] ?? []).map { m -> [String: Any] in
                ["id": m["id"] ?? "", "subject": m["subject"] ?? "", "from": graphAddress(m["from"]), "to": (m["toRecipients"] as? [Any] ?? []).map(graphAddress).joined(separator: ", "),
                 "received": m["receivedDateTime"] ?? "", "preview": m["bodyPreview"] ?? "", "unread": !((m["isRead"] as? Bool) ?? true), "attachments": m["hasAttachments"] ?? false, "link": m["webLink"] ?? ""]
            }
            return out(["messages": msgs])

        case "outlook_read_mail":
            let m = try await getJSON(c, graph + "/me/messages/\(enc(try need("message_id")))", query: [("$select", "subject,from,toRecipients,ccRecipients,receivedDateTime,body,webLink")],
                                      headers: ["Prefer": "outlook.body-content-type=\"text\""])
            return out(["subject": m["subject"] ?? "", "from": graphAddress(m["from"]), "to": (m["toRecipients"] as? [Any] ?? []).map(graphAddress).joined(separator: ", "),
                        "cc": (m["ccRecipients"] as? [Any] ?? []).map(graphAddress).joined(separator: ", "), "received": m["receivedDateTime"] ?? "", "link": m["webLink"] ?? "",
                        "body": clip(((m["body"] as? [String: Any])?["content"] as? String) ?? "", 20_000)])

        case "outlook_create_draft":
            let d: [String: Any]
            if !s("reply_to_message_id").isEmpty {
                let action = (a["reply_all"] as? Bool) == true ? "createReplyAll" : "createReply"
                d = try await sendJSON(c, "POST", graph + "/me/messages/\(enc(s("reply_to_message_id")))/\(action)", ["comment": s("body")])
            } else {
                let to = s("to"); guard !to.isEmpty else { throw ProviderError(message: "Missing to.", code: "bad_args") }
                func recips(_ v: String) -> [[String: Any]] { v.split(separator: ",").map { ["emailAddress": ["address": $0.trimmingCharacters(in: .whitespaces)]] } }
                var body: [String: Any] = ["subject": s("subject"), "body": ["contentType": "Text", "content": s("body")], "toRecipients": recips(to)]
                if !s("cc").isEmpty { body["ccRecipients"] = recips(s("cc")) }
                d = try await sendJSON(c, "POST", graph + "/me/messages", body)
            }
            return out(["status": "Draft saved in Outlook Drafts. It has not been sent.", "draft_id": d["id"] ?? "", "subject": d["subject"] ?? "", "link": d["webLink"] ?? ""])

        case "outlook_list_events":
            let start = graphTime(s("start")) ?? graphTime(nil, offsetDays: 0)!
            let end = graphTime(s("end"), endOfDay: true) ?? graphTime(nil, offsetDays: 7)!
            let o = try await getJSON(c, graph + "/me/calendarView", query: [("startDateTime", start), ("endDateTime", end), ("$top", "60"), ("$orderby", "start/dateTime"),
                                       ("$select", "subject,start,end,location,organizer,attendees,isOnlineMeeting,isAllDay,showAs,webLink")],
                                      headers: ["Prefer": "outlook.timezone=\"\(TimeZone.current.identifier)\""])
            let events = (o["value"] as? [[String: Any]] ?? []).map { e -> [String: Any] in
                ["subject": e["subject"] ?? "", "start": (e["start"] as? [String: Any])?["dateTime"] ?? "", "end": (e["end"] as? [String: Any])?["dateTime"] ?? "",
                 "all_day": e["isAllDay"] ?? false, "location": (e["location"] as? [String: Any])?["displayName"] ?? "", "organizer": graphAddress(e["organizer"]),
                 "attendees": (e["attendees"] as? [Any] ?? []).prefix(15).map(graphAddress), "online": e["isOnlineMeeting"] ?? false, "show_as": e["showAs"] ?? ""]
            }
            return out(["time_zone": TimeZone.current.identifier, "from": start, "to": end, "events": events])

        // ── Teams
        case "teams_list_chats":
            let o = try await getJSON(c, graph + "/me/chats", query: [("$expand", "lastMessagePreview"), ("$top", String(n("max_results", 20, 50))), ("$orderby", "lastMessagePreview/createdDateTime desc")])
            let chats = (o["value"] as? [[String: Any]] ?? []).map { ch -> [String: Any] in
                let last = ch["lastMessagePreview"] as? [String: Any]
                return ["id": ch["id"] ?? "", "topic": ch["topic"] as? String ?? "", "type": ch["chatType"] ?? "",
                        "last_from": (((last?["from"] as? [String: Any])?["user"] as? [String: Any])?["displayName"] as? String) ?? "",
                        "last_message": clip(stripHTML(((last?["body"] as? [String: Any])?["content"] as? String) ?? ""), 300), "last_at": last?["createdDateTime"] ?? ""]
            }
            return out(["chats": chats])

        case "teams_read_chat":
            let o = try await getJSON(c, graph + "/me/chats/\(enc(try need("chat_id")))/messages", query: [("$top", String(n("max_results", 30, 50)))])
            return out(["messages": Array(teamsMessages(o).reversed())])

        case "teams_list_channels":
            let teams = (try await getJSON(c, graph + "/me/joinedTeams", query: [("$select", "id,displayName")]))["value"] as? [[String: Any]] ?? []
            var res: [[String: Any]] = []
            for t in teams.prefix(20) {
                let tid = t["id"] as? String ?? ""
                let ch = (try? await getJSON(c, graph + "/teams/\(enc(tid))/channels", query: [("$select", "id,displayName,description")]))?["value"] as? [[String: Any]] ?? []
                res.append(["team_id": tid, "team": t["displayName"] ?? "", "channels": ch.map { ["channel_id": $0["id"] ?? "", "name": $0["displayName"] ?? ""] }])
            }
            return out(["teams": res])

        case "teams_read_channel":
            let o = try await getJSON(c, graph + "/teams/\(enc(try need("team_id")))/channels/\(enc(try need("channel_id")))/messages", query: [("$top", String(n("max_results", 20, 50)))])
            return out(["messages": teamsMessages(o)])

        case "teams_search_messages":
            let o = try await sendJSON(c, "POST", graph + "/search/query", ["requests": [["entityTypes": ["chatMessage"], "query": ["queryString": try need("query")], "from": 0, "size": n("max_results", 15, 25)]]])
            let hits = searchHits(o).map { h -> [String: Any] in
                let r = h["resource"] as? [String: Any] ?? [:]
                return ["summary": stripHTML(h["summary"] as? String ?? ""), "from": graphAddress(r["from"]), "at": r["createdDateTime"] ?? "", "chat_id": r["chatId"] ?? "",
                        "channel": r["channelIdentity"] ?? [:], "link": r["webLink"] ?? ""]
            }
            return out(["results": hits])

        case "teams_send_message":
            let d = try await sendJSON(c, "POST", graph + "/chats/\(enc(try need("chat_id")))/messages", ["body": ["contentType": "text", "content": try need("text")]])
            return out(["status": "Sent.", "message_id": d["id"] ?? ""])

        // ── SharePoint
        case "sharepoint_search":
            let o = try await sendJSON(c, "POST", graph + "/search/query", ["requests": [["entityTypes": ["driveItem"], "query": ["queryString": try need("query")], "from": 0, "size": n("max_results", 10, 25)]]])
            let files = searchHits(o).map { h -> [String: Any] in
                let r = h["resource"] as? [String: Any] ?? [:], p = r["parentReference"] as? [String: Any] ?? [:]
                return ["name": r["name"] ?? "", "summary": stripHTML(h["summary"] as? String ?? ""), "link": r["webUrl"] ?? "", "modified": r["lastModifiedDateTime"] ?? "",
                        "drive_id": p["driveId"] ?? "", "item_id": r["id"] ?? "", "site_id": p["siteId"] ?? ""]
            }
            return out(["files": files])

        case "sharepoint_list_sites":
            let o = try await getJSON(c, graph + "/sites", query: [("search", s("query").isEmpty ? "*" : s("query")), ("$select", "id,displayName,webUrl,description")])
            let sites = (o["value"] as? [[String: Any]] ?? []).prefix(30).map { x -> [String: Any] in
                ["site_id": x["id"] ?? "", "name": x["displayName"] ?? "", "link": x["webUrl"] ?? "", "description": x["description"] ?? ""]
            }
            return out(["sites": Array(sites)])

        case "sharepoint_list_files":
            let site = enc(try need("site_id")), path = s("folder_path").trimmingCharacters(in: CharacterSet(charactersIn: "/"))
            let url = path.isEmpty ? graph + "/sites/\(site)/drive/root/children"
                : graph + "/sites/\(site)/drive/root:/\(path.split(separator: "/").map { enc(String($0)) }.joined(separator: "/")):/children"
            let o = try await getJSON(c, url, query: [("$top", "100"), ("$select", "id,name,webUrl,size,lastModifiedDateTime,folder,file,parentReference")])
            let items = (o["value"] as? [[String: Any]] ?? []).map { i -> [String: Any] in
                ["name": i["name"] ?? "", "kind": i["folder"] != nil ? "folder" : "file", "item_id": i["id"] ?? "", "drive_id": (i["parentReference"] as? [String: Any])?["driveId"] ?? "",
                 "modified": i["lastModifiedDateTime"] ?? "", "size": i["size"] ?? 0, "link": i["webUrl"] ?? ""]
            }
            return out(["items": items])

        case "sharepoint_read_file":
            let base = graph + "/drives/\(enc(try need("drive_id")))/items/\(enc(try need("item_id")))"
            let meta = try await getJSON(c, base, query: [("$select", "name,size,webUrl,folder")])
            if meta["folder"] != nil { throw ProviderError(message: "That's a folder. Use sharepoint_list_files.", code: "bad_args") }
            if (meta["size"] as? Int ?? 0) > 30_000_000 { throw ProviderError(message: "That file is too large to read (over 30 MB).", code: "too_large") }
            let (d, _) = try await request(c, "GET", base + "/content")
            let name = meta["name"] as? String ?? "file"
            return out(["name": name, "link": meta["webUrl"] ?? "", "text": clip(fileText(d, name: name), 50_000)])

        // ── Salesforce
        case "salesforce_search":
            var esc = ""
            for ch in try need("text") { if "?&|!{}[]()^~*:\\\"'+-".contains(ch) { esc.append("\\") }; esc.append(ch) }
            let sosl = "FIND {\(esc)} IN ALL FIELDS RETURNING Account(Id, Name, Industry, Owner.Name), Contact(Id, Name, Email, Title, Account.Name), Opportunity(Id, Name, StageName, Amount, CloseDate, Account.Name), Lead(Id, Name, Company, Email, Status) LIMIT \(n("max_results", 20, 50))"
            let o = try await getJSON(c, try sfBase() + "/search", query: [("q", sosl)])
            return out(["records": (o["searchRecords"] as? [[String: Any]] ?? []).map(sfClean)])

        case "salesforce_query":
            let o = try await getJSON(c, try sfBase() + "/query", query: [("q", try need("soql"))])
            return out(["total": o["totalSize"] ?? 0, "complete": o["done"] ?? true, "records": (o["records"] as? [[String: Any]] ?? []).map(sfClean)])

        case "salesforce_get_record":
            let ob = try sfName(try need("object")), id = try sfId(try need("id"))
            var q: [(String, String)] = []
            if !s("fields").isEmpty { q.append(("fields", s("fields").replacingOccurrences(of: " ", with: ""))) }
            return out(sfClean(try await getJSON(c, try sfBase() + "/sobjects/\(ob)/\(id)", query: q)))

        case "salesforce_describe":
            let o = try await getJSON(c, try sfBase() + "/sobjects/\(try sfName(try need("object")))/describe")
            let fields = (o["fields"] as? [[String: Any]] ?? []).prefix(250).map { f -> [String: Any] in
                var r: [String: Any] = ["name": f["name"] ?? "", "label": f["label"] ?? "", "type": f["type"] ?? "", "updateable": f["updateable"] ?? false]
                if let p = f["picklistValues"] as? [[String: Any]], !p.isEmpty { r["values"] = p.prefix(30).compactMap { $0["value"] as? String } }
                return r
            }
            return out(["object": o["name"] ?? "", "label": o["label"] ?? "", "fields": Array(fields)])

        case "salesforce_create_record":
            guard let fields = a["fields"] as? [String: Any], !fields.isEmpty else { throw ProviderError(message: "Missing fields.", code: "bad_args") }
            let o = try await sendJSON(c, "POST", try sfBase() + "/sobjects/\(try sfName(try need("object")))", fields)
            return out(["status": "Created.", "id": o["id"] ?? ""])

        case "salesforce_update_record":
            guard let fields = a["fields"] as? [String: Any], !fields.isEmpty else { throw ProviderError(message: "Missing fields.", code: "bad_args") }
            _ = try await request(c, "PATCH", try sfBase() + "/sobjects/\(try sfName(try need("object")))/\(try sfId(try need("id")))", json: fields)
            return out(["status": "Updated.", "fields": Array(fields.keys)])

        default:
            throw ProviderError(message: "Unknown tool \(tool.name).", code: "bad_tool")
        }
    }

    // MARK: Helpers per service

    static func graphAddress(_ v: Any?) -> String {
        guard let e = (v as? [String: Any])?["emailAddress"] as? [String: Any] else { return "" }
        let n = e["name"] as? String ?? "", a = e["address"] as? String ?? ""
        return n.isEmpty || n == a ? a : "\(n) <\(a)>"
    }

    static func teamsMessages(_ o: [String: Any]) -> [[String: Any]] {
        let all = o["value"] as? [[String: Any]] ?? []
        return all.filter { m in
            let kind = m["messageType"] as? String ?? "message"
            let deleted = m["deletedDateTime"].map { !($0 is NSNull) } ?? false
            return kind == "message" && !deleted
        }.map { m -> [String: Any] in
            let body = m["body"] as? [String: Any] ?? [:]
            let content = body["content"] as? String ?? ""
            return ["from": (((m["from"] as? [String: Any])?["user"] as? [String: Any])?["displayName"] as? String) ?? "",
                    "at": m["createdDateTime"] ?? "", "text": clip((body["contentType"] as? String) == "html" ? stripHTML(content) : content, 4000),
                    "attachments": (m["attachments"] as? [[String: Any]] ?? []).compactMap { $0["name"] as? String }]
        }
    }

    static func searchHits(_ o: [String: Any]) -> [[String: Any]] {
        let containers = ((o["value"] as? [[String: Any]])?.first?["hitsContainers"] as? [[String: Any]]) ?? []
        return containers.flatMap { $0["hits"] as? [[String: Any]] ?? [] }
    }

    /// Accepts "2026-12-09", "2026-12-09T09:00" (local time) or a full ISO 8601 string.
    static func graphTime(_ input: String?, endOfDay: Bool = false, offsetDays: Int? = nil) -> String? {
        let iso = ISO8601DateFormatter(); iso.formatOptions = [.withInternetDateTime]; iso.timeZone = .current
        if let d = offsetDays { return iso.string(from: Calendar.current.date(byAdding: .day, value: d, to: Date())!) }
        guard let s = input?.trimmingCharacters(in: .whitespaces), !s.isEmpty else { return nil }
        if iso.date(from: s) != nil { return s }
        let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.timeZone = .current
        for fmt in ["yyyy-MM-dd'T'HH:mm:ss", "yyyy-MM-dd'T'HH:mm", "yyyy-MM-dd HH:mm"] {
            f.dateFormat = fmt; if let d = f.date(from: s) { return iso.string(from: d) }
        }
        f.dateFormat = "yyyy-MM-dd"
        if let d = f.date(from: s) { return iso.string(from: endOfDay ? Calendar.current.date(byAdding: .second, value: 86399, to: d)! : d) }
        return nil
    }

    static func sfInstance() throws -> String {
        guard let i = MCPAuth.stored("salesforce")?["instance_url"] as? String else {
            throw ProviderError(message: "Salesforce isn't signed in. Reconnect it in Connectors.", code: "auth_required")
        }
        return i
    }
    static func sfBase() throws -> String { try sfInstance() + "/services/data/v62.0" }
    static func sfName(_ s: String) throws -> String {
        guard s.range(of: "^[A-Za-z][A-Za-z0-9_]{0,79}$", options: .regularExpression) != nil else { throw ProviderError(message: "That isn't a Salesforce object name.", code: "bad_args") }
        return s
    }
    static func sfId(_ s: String) throws -> String {
        guard s.range(of: "^[A-Za-z0-9]{15,18}$", options: .regularExpression) != nil else { throw ProviderError(message: "That isn't a Salesforce record id.", code: "bad_args") }
        return s
    }
    static func sfClean(_ r: [String: Any]) -> [String: Any] {
        var o: [String: Any] = [:]
        for (k, v) in r where k != "attributes" {
            if let nested = v as? [String: Any] { o[k] = sfClean(nested) } else if !(v is NSNull) { o[k] = v }
        }
        if let t = (r["attributes"] as? [String: Any])?["type"] { o["_type"] = t }
        return o
    }
}
