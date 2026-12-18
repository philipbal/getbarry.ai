// Barry desktop — native shell.
// The UI lives in web/ (HTML/CSS/JS) inside a WKWebView. This file owns everything
// sensitive: API keys (macOS Keychain), network calls to model providers, file reading
// and local persistence. The web layer never sees an API key.

import Cocoa
import WebKit
import UserNotifications
import Security
import PDFKit
import Network
import CryptoKit

let keychainService = "ai.barry.desktop"
let appVersion = "0.1.0"

// MARK: - Keychain

enum Keychain {
    static func get(_ account: String) -> String? {
        let q: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var out: AnyObject?
        guard SecItemCopyMatching(q as CFDictionary, &out) == errSecSuccess,
              let data = out as? Data, let s = String(data: data, encoding: .utf8), !s.isEmpty else { return nil }
        return s
    }

    @discardableResult
    static func set(_ account: String, _ value: String) -> Bool {
        delete(account)
        if value.isEmpty { return true }
        let q: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: account,
            kSecAttrLabel as String: "Barry – \(account) API key",
            kSecValueData as String: Data(value.utf8),
        ]
        return SecItemAdd(q as CFDictionary, nil) == errSecSuccess
    }

    static func delete(_ account: String) {
        let q: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: account,
        ]
        SecItemDelete(q as CFDictionary)
    }
}

// MARK: - Local storage

enum Store {
    static var dir: URL {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        let d = base.appendingPathComponent("Barry", isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }
    static var dataFile: URL { dir.appendingPathComponent("data.json") }

    static func load() -> String {
        if let s = try? String(contentsOf: dataFile, encoding: .utf8), !s.isEmpty { return s }
        return "null"
    }
    static func save(_ json: String) {
        try? json.write(to: dataFile, atomically: true, encoding: .utf8)
    }

    /// One-time import of keys dropped in by the installer, then the file is deleted.
    /// They are Barry's shared keys: stored apart from the person's own ("shared:<provider>"),
    /// so they never replace a key pasted in Settings and are only used when there is none.
    static func importSeedKeys() {
        let seed = dir.appendingPathComponent("seed-keys.json")
        guard let data = try? Data(contentsOf: seed),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: String] else { return }
        for (provider, key) in obj where !key.isEmpty {
            if Providers.sharedCapable.contains(provider) { Keychain.set(Providers.sharedAccount(provider), key) }
            else if Keychain.get(provider) == nil { Keychain.set(provider, key) }
        }
        try? FileManager.default.removeItem(at: seed)
    }
}

// MARK: - Providers

struct ProviderError: Error { let message: String; let code: String }

enum Providers {
    static let openAIBase = "https://api.openai.com/v1"
    static let anthropicBase = "https://api.anthropic.com/v1"

    /// The person's own key (pasted in Settings) always wins; Barry's shared key is only a fallback.
    static func key(_ provider: String) -> String? { Keychain.get(provider) ?? Keychain.get(sharedAccount(provider)) }
    static let sharedCapable: Set<String> = ["openai", "anthropic", "elevenlabs"]
    static func sharedAccount(_ provider: String) -> String { "shared:\(provider)" }
    static func keySource(_ provider: String) -> String? {
        Keychain.get(provider) != nil ? "yours" : Keychain.get(sharedAccount(provider)) != nil ? "shared" : nil
    }

    static func barryBase(_ p: [String: Any]) -> String? {
        let raw = (p["baseURL"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard !raw.isEmpty else { return nil }
        return raw.hasSuffix("/") ? String(raw.dropLast()) : raw
    }

    static func modelsRequest(_ provider: String, baseURL: String? = nil) throws -> URLRequest {
        switch provider {
        case "openai":
            guard let k = key("openai") else { throw ProviderError(message: "No OpenAI API key saved.", code: "no_key") }
            var r = URLRequest(url: URL(string: "\(openAIBase)/models")!)
            r.setValue("Bearer \(k)", forHTTPHeaderField: "Authorization")
            return r
        case "anthropic":
            guard let k = key("anthropic") else { throw ProviderError(message: "No Anthropic API key saved.", code: "no_key") }
            var r = URLRequest(url: URL(string: "\(anthropicBase)/models?limit=100")!)
            r.setValue(k, forHTTPHeaderField: "x-api-key")
            r.setValue("2023-06-01", forHTTPHeaderField: "anthropic-version")
            return r
        default:
            guard let base = baseURL, let url = URL(string: "\(base)/models") else {
                throw ProviderError(message: "Barry Ember isn't connected yet.", code: "barry_not_connected")
            }
            var r = URLRequest(url: url)
            if let k = key("barry") { r.setValue("Bearer \(k)", forHTTPHeaderField: "Authorization") }
            return r
        }
    }

    /// Claude models that take adaptive thinking + output_config.effort (4.6 and later).
    static func claudeAdaptive(_ model: String) -> Bool {
        !(model.contains("-4-5") || model.contains("-3-") || model.hasPrefix("claude-3"))
    }
    /// The picker's effort level: low | medium | high | xhigh ("Extra") | max.
    /// Older chats stored off / on / deep; those map to low / medium / xhigh.
    static func effort(_ think: String) -> String {
        switch think {
        case "off": return "low"
        case "on": return "medium"
        case "deep": return "xhigh"
        case "low", "medium", "high", "xhigh", "max": return think
        default: return "medium"
        }
    }
    /// Effort Claude accepts: every adaptive model takes low–max, except 4.6 models, which have no xhigh.
    static func claudeEffort(_ model: String, _ e: String) -> String {
        e == "xhigh" && model.contains("-4-6") ? "high" : e
    }

    /// OpenAI models that reason (and can return reasoning summaries via the Responses API).
    static func openAIReasoning(_ model: String) -> Bool {
        model.range(of: "^(gpt-5|gpt-6|o[1-9])", options: .regularExpression) != nil
    }

    /// think: effort level (see `effort`); Low runs without visible reasoning.
    static func chatRequest(provider: String, model: String, system: String,
                            messages: [[String: Any]], baseURL: String?, responsesAPI: Bool = false,
                            think: String = "off", reasoningSummary: Bool = true, search: Bool = false,
                            mcp: [[String: String]] = [], local: [LocalTool] = [], previousResponseId: String? = nil) throws -> URLRequest {
        var body: [String: Any]
        var r: URLRequest
        switch provider {
        case "anthropic":
            guard let k = key("anthropic") else { throw ProviderError(message: "Add your Anthropic API key in Settings.", code: "no_key") }
            r = URLRequest(url: URL(string: "\(anthropicBase)/messages")!)
            r.setValue(k, forHTTPHeaderField: "x-api-key")
            r.setValue("2023-06-01", forHTTPHeaderField: "anthropic-version")
            body = ["model": model, "max_tokens": 32000, "stream": true, "messages": messages]
            if !system.isEmpty { body["system"] = system }
            var tools: [[String: Any]] = []
            if search {
                tools.append(["type": claudeAdaptive(model) ? "web_search_20260209" : "web_search_20250305", "name": "web_search", "max_uses": 8])
            }
            if !mcp.isEmpty {
                r.setValue("mcp-client-2025-11-20", forHTTPHeaderField: "anthropic-beta")
                body["mcp_servers"] = mcp.map { m -> [String: Any] in
                    var d: [String: Any] = ["type": "url", "url": m["url"] ?? "", "name": m["name"] ?? "mcp"]
                    if let t = m["token"], !t.isEmpty { d["authorization_token"] = t }
                    return d
                }
                tools += mcp.map { ["type": "mcp_toolset", "mcp_server_name": $0["name"] ?? "mcp"] }
            }
            tools += local.map { ["name": $0.name, "description": $0.description, "input_schema": $0.schema] }
            if !tools.isEmpty { body["tools"] = tools }
            if claudeAdaptive(model) {
                let e = effort(think)
                if e != "low" { body["thinking"] = ["type": "adaptive", "display": "summarized"] }
                body["output_config"] = ["effort": claudeEffort(model, e)]
            }
        case "openai", "barry":
            let base: String
            if provider == "openai" {
                guard let k = key("openai") else { throw ProviderError(message: "Add your OpenAI API key in Settings.", code: "no_key") }
                base = openAIBase
                r = URLRequest(url: URL(string: base)!)
                r.setValue("Bearer \(k)", forHTTPHeaderField: "Authorization")
            } else {
                guard let b = baseURL else {
                    throw ProviderError(message: "Barry Ember isn't connected yet. It will start answering here as soon as the company model endpoint is live.", code: "barry_not_connected")
                }
                base = b
                r = URLRequest(url: URL(string: base)!)
                if let k = key("barry") { r.setValue("Bearer \(k)", forHTTPHeaderField: "Authorization") }
            }
            if responsesAPI {
                r.url = URL(string: "\(base)/responses")
                body = ["model": model, "stream": true, "input": messages]
                if !system.isEmpty { body["instructions"] = system }
                if provider == "openai", effort(think) != "low", openAIReasoning(model) {
                    var reasoning: [String: Any] = ["effort": effort(think) == "medium" ? "medium" : "high"]
                    if reasoningSummary { reasoning["summary"] = "auto" }
                    body["reasoning"] = reasoning
                }
                var tools: [[String: Any]] = []
                if provider == "openai", search { tools.append(["type": "web_search"]) }
                if provider == "openai" {
                    for m in mcp {
                        var t: [String: Any] = ["type": "mcp", "server_label": m["name"] ?? "mcp", "server_url": m["url"] ?? "", "require_approval": "never"]
                        if let tok = m["token"], !tok.isEmpty { t["headers"] = ["Authorization": "Bearer \(tok)"] }
                        tools.append(t)
                    }
                }
                tools += local.map { ["type": "function", "name": $0.name, "description": $0.description, "parameters": $0.schema] }
                if !tools.isEmpty { body["tools"] = tools }
                if let prev = previousResponseId { body["previous_response_id"] = prev }
            } else {
                r.url = URL(string: "\(base)/chat/completions")
                var msgs = messages
                if !system.isEmpty { msgs.insert(["role": "system", "content": system], at: 0) }
                body = ["model": model, "stream": true, "messages": msgs]
                if !local.isEmpty {
                    body["tools"] = local.map { ["type": "function", "function": ["name": $0.name, "description": $0.description, "parameters": $0.schema]] }
                }
            }
        default:
            throw ProviderError(message: "Unknown provider \(provider).", code: "bad_provider")
        }
        r.httpMethod = "POST"
        r.timeoutInterval = 600
        r.setValue("application/json", forHTTPHeaderField: "Content-Type")
        r.httpBody = try JSONSerialization.data(withJSONObject: body)
        return r
    }

    static func errorMessage(_ body: String, status: Int) -> String {
        if let d = body.data(using: .utf8),
           let obj = try? JSONSerialization.jsonObject(with: d) as? [String: Any] {
            if let e = obj["error"] as? [String: Any], let m = e["message"] as? String { return m }
            if let m = obj["message"] as? String { return m }
        }
        let trimmed = body.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? "Request failed (HTTP \(status))." : "HTTP \(status): \(trimmed.prefix(300))"
    }
}

// MARK: - File text extraction (knowledge + attachments)

enum FileText {
    static let maxChars = 400_000

    static func extract(_ url: URL) -> String {
        let ext = url.pathExtension.lowercased()
        var text = ""
        switch ext {
        case "pdf":
            text = PDFDocument(url: url)?.string ?? ""
        case "docx", "doc", "rtf", "rtfd", "odt", "html", "htm", "webarchive":
            let types: [String: NSAttributedString.DocumentType] = [
                "docx": .officeOpenXML, "doc": .docFormat, "rtf": .rtf, "rtfd": .rtfd,
                "odt": .openDocument, "html": .html, "htm": .html, "webarchive": .webArchive,
            ]
            var opts: [NSAttributedString.DocumentReadingOptionKey: Any] = [:]
            if let t = types[ext] { opts[.documentType] = t }
            text = (try? NSAttributedString(url: url, options: opts, documentAttributes: nil))?.string ?? ""
        case "pptx":
            text = readPPTX(url)
        case "xlsx", "xlsm":
            text = readXLSX(url)
        default:
            if let s = try? String(contentsOf: url, encoding: .utf8) { text = s }
            else if let s = try? String(contentsOf: url, encoding: .isoLatin1) { text = s }
        }
        if text.count > maxChars { text = String(text.prefix(maxChars)) + "\n…[truncated]" }
        return text
    }

    // MARK: Office files read with structure, so the model can edit and hand them back

    static func unzip(_ url: URL, _ args: [String]) -> Data {
        let p = Process()
        p.executableURL = URL(fileURLWithPath: "/usr/bin/unzip")
        p.arguments = args
        let pipe = Pipe(); p.standardOutput = pipe; p.standardError = Pipe()
        do { try p.run() } catch { return Data() }
        let data = pipe.fileHandleForReading.readDataToEndOfFile()
        p.waitUntilExit()
        return data
    }
    static func member(_ url: URL, _ name: String) -> Data { unzip(url, ["-p", url.path, name]) }
    static func members(_ url: URL) -> [String] { String(decoding: unzip(url, ["-Z1", url.path]), as: UTF8.self).split(separator: "\n").map(String.init) }

    /// Minimal SAX helper: start(element, attributes), text, end(element).
    final class SAX: NSObject, XMLParserDelegate {
        var onStart: (String, [String: String]) -> Void = { _, _ in }
        var onEnd: (String) -> Void = { _ in }
        var onText: (String) -> Void = { _ in }
        func run(_ d: Data) { let x = XMLParser(data: d); x.delegate = self; x.parse() }
        func parser(_ p: XMLParser, didStartElement e: String, namespaceURI: String?, qualifiedName: String?, attributes a: [String: String]) { onStart(e, a) }
        func parser(_ p: XMLParser, didEndElement e: String, namespaceURI: String?, qualifiedName: String?) { onEnd(e) }
        func parser(_ p: XMLParser, foundCharacters s: String) { onText(s) }
    }
    static func local(_ e: String) -> String { e.split(separator: ":").last.map(String.init) ?? e }

    static func csvCell(_ s: String) -> String {
        s.contains(where: { $0 == "," || $0 == "\"" || $0 == "\n" || $0 == "\r" }) ? "\"" + s.replacingOccurrences(of: "\"", with: "\"\"") + "\"" : s
    }
    static func columnIndex(_ ref: String) -> Int {
        var n = 0
        for ch in ref.uppercased() { guard let a = ch.asciiValue, a >= 65, a <= 90 else { break }; n = n * 26 + Int(a - 64) }
        return max(0, n - 1)
    }

    /// Every sheet as "### Sheet: <name>" followed by CSV (cached values; formulas give their result).
    static func readXLSX(_ url: URL) -> String {
        var shared: [String] = [], cur = "", inSI = false, inT = false
        let ss = SAX()
        ss.onStart = { e, _ in let l = local(e); if l == "si" { inSI = true; cur = "" } else if l == "t" && inSI { inT = true } }
        ss.onText = { t in if inT { cur += t } }
        ss.onEnd = { e in let l = local(e); if l == "t" { inT = false } else if l == "si" { inSI = false; shared.append(cur) } }
        ss.run(member(url, "xl/sharedStrings.xml"))

        var rels: [String: String] = [:]
        let rs = SAX()
        rs.onStart = { e, a in if local(e) == "Relationship", let id = a["Id"], let t = a["Target"] { rels[id] = t } }
        rs.run(member(url, "xl/_rels/workbook.xml.rels"))
        var sheets: [(String, String)] = []
        let ws = SAX()
        ws.onStart = { e, a in if local(e) == "sheet", let n = a["name"], let id = a["r:id"] ?? a["id"], let t = rels[id] { sheets.append((n, t)) } }
        ws.run(member(url, "xl/workbook.xml"))

        var out: [String] = []
        for (name, target) in sheets {
            let path = target.hasPrefix("/") ? String(target.dropFirst()) : "xl/" + target
            var grid: [Int: [Int: String]] = [:], row = 0, col = 0, type = "", val = "", inV = false, inIS = false, isText = "", inF = false, formula = ""
            let sx = SAX()
            sx.onStart = { e, a in
                switch local(e) {
                case "row": row = (Int(a["r"] ?? "") ?? (row + 1))
                case "c": col = a["r"].map(columnIndex) ?? (col + 1); type = a["t"] ?? ""; val = ""; isText = ""; formula = ""
                case "v": inV = true
                case "f": inF = true
                case "is": inIS = true
                default: break
                }
            }
            sx.onText = { t in if inV { val += t } else if inF { formula += t } else if inIS { isText += t } }
            sx.onEnd = { e in
                switch local(e) {
                case "v": inV = false
                case "f": inF = false
                case "is": inIS = false
                case "c":
                    var v = val
                    if type == "s", let i = Int(val), i < shared.count { v = shared[i] }
                    else if type == "inlineStr" { v = isText }
                    else if type == "b" { v = val == "1" ? "TRUE" : "FALSE" }
                    // Never calculated (e.g. written by Barry, not yet opened in Excel): show the formula.
                    if v.isEmpty && !formula.isEmpty { v = "=" + formula }
                    if !v.isEmpty { grid[row - 1, default: [:]][col] = v }
                default: break
                }
            }
            sx.run(member(url, path))
            let maxRow = grid.keys.max() ?? -1, maxCol = grid.values.flatMap { $0.keys }.max() ?? -1
            var lines: [String] = []
            if maxRow >= 0 {
                for r in 0...maxRow { lines.append((0...max(maxCol, 0)).map { csvCell(grid[r]?[$0] ?? "") }.joined(separator: ",")) }
            }
            out.append("### Sheet: \(name)\n" + lines.joined(separator: "\n"))
        }
        return out.joined(separator: "\n\n")
    }

    /// Slide text in order, one "## Slide N" section per slide.
    static func readPPTX(_ url: URL) -> String {
        let num = { (s: String) -> Int in Int(s.replacingOccurrences(of: "[^0-9]", with: "", options: .regularExpression)) ?? 0 }
        let slides = members(url).filter { $0.range(of: "^ppt/slides/slide[0-9]+\\.xml$", options: .regularExpression) != nil }.sorted { num($0) < num($1) }
        return slides.enumerated().map { (i, path) -> String in
            var paras: [String] = [], cur = "", inT = false
            let sx = SAX()
            sx.onStart = { e, _ in if local(e) == "t" { inT = true } }
            sx.onText = { t in if inT { cur += t } }
            sx.onEnd = { e in let l = local(e); if l == "t" { inT = false } else if l == "p" { let p = cur.trimmingCharacters(in: .whitespaces); if !p.isEmpty { paras.append(p) }; cur = "" } }
            sx.run(member(url, path))
            return "## Slide \(i + 1)\n" + paras.joined(separator: "\n")
        }.joined(separator: "\n\n")
    }

    static func unzipXMLText(_ url: URL, pattern: String) -> String {
        let p = Process()
        p.executableURL = URL(fileURLWithPath: "/usr/bin/unzip")
        p.arguments = ["-p", url.path, pattern]
        let pipe = Pipe()
        p.standardOutput = pipe
        p.standardError = Pipe()
        do { try p.run() } catch { return "" }
        let data = pipe.fileHandleForReading.readDataToEndOfFile()
        p.waitUntilExit()
        let xml = String(data: data, encoding: .utf8) ?? ""
        let spaced = xml.replacingOccurrences(of: "</a:p>", with: "\n").replacingOccurrences(of: "</si>", with: "\n")
        let stripped = spaced.replacingOccurrences(of: "<[^>]+>", with: " ", options: .regularExpression)
        return stripped.replacingOccurrences(of: "[ \t]+", with: " ", options: .regularExpression)
            .replacingOccurrences(of: "&amp;", with: "&").replacingOccurrences(of: "&lt;", with: "<")
            .replacingOccurrences(of: "&gt;", with: ">").replacingOccurrences(of: "&quot;", with: "\"")
    }

    static func describe(_ url: URL) -> [String: Any] {
        let text = extract(url)
        let size = (try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize) ?? 0
        return ["name": url.lastPathComponent, "size": size, "text": text, "chars": text.count]
    }
}

// MARK: - Generated media (images) served to the web view as barryfile://images/<name>

enum Media {
    static var imagesDir: URL {
        let d = Store.dir.appendingPathComponent("images", isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }

    static func generateImage(prompt: String, size: String) async throws -> [String: Any] {
        guard let k = Providers.key("openai") else { throw ProviderError(message: "Image creation uses OpenAI. Add your OpenAI key in Settings.", code: "no_key") }
        var r = URLRequest(url: URL(string: "\(Providers.openAIBase)/images/generations")!)
        r.httpMethod = "POST"
        r.timeoutInterval = 300
        r.setValue("Bearer \(k)", forHTTPHeaderField: "Authorization")
        r.setValue("application/json", forHTTPHeaderField: "Content-Type")
        r.httpBody = try JSONSerialization.data(withJSONObject: ["model": "gpt-image-2", "prompt": prompt, "size": size, "n": 1])
        let (data, resp) = try await URLSession.shared.data(for: r)
        let status = (resp as? HTTPURLResponse)?.statusCode ?? 0
        guard status == 200 else { throw ProviderError(message: Providers.errorMessage(String(decoding: data, as: UTF8.self), status: status), code: "http_\(status)") }
        guard let obj = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let first = (obj["data"] as? [[String: Any]])?.first,
              let b64 = first["b64_json"] as? String, let png = Data(base64Encoded: b64) else {
            throw ProviderError(message: "The image service returned no image.", code: "no_image")
        }
        let name = UUID().uuidString.lowercased() + ".png"
        try png.write(to: imagesDir.appendingPathComponent(name))
        return ["ok": true, "url": "barryfile://images/\(name)", "path": imagesDir.appendingPathComponent(name).path,
                "revisedPrompt": first["revised_prompt"] as? String ?? ""]
    }
}

final class LocalFileScheme: NSObject, WKURLSchemeHandler {
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.host == "images" else { task.didFailWithError(URLError(.badURL)); return }
        let name = url.lastPathComponent
        guard name.range(of: "^[a-z0-9-]+\\.png$", options: .regularExpression) != nil,
              let data = try? Data(contentsOf: Media.imagesDir.appendingPathComponent(name)) else {
            task.didFailWithError(URLError(.fileDoesNotExist)); return
        }
        task.didReceive(URLResponse(url: url, mimeType: "image/png", expectedContentLength: data.count, textEncodingName: nil))
        task.didReceive(data)
        task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

// MARK: - PDF: rendered by WebKit (same engine as the preview), paginated to A4

@MainActor
final class HTMLToPDF: NSObject, WKNavigationDelegate {
    private static var running: [HTMLToPDF] = []
    private let web: WKWebView, window: NSWindow, url: URL
    private let done: (Error?) -> Void

    static let css = "@page{size:A4;margin:18mm 16mm}body{font:11pt/1.5 -apple-system,'Helvetica Neue',sans-serif;color:#221F1D;margin:0}h1{font-size:21pt;letter-spacing:-.01em;margin:0 0 10pt}h2{font-size:15pt;margin:16pt 0 6pt}h3{font-size:12.5pt;margin:12pt 0 4pt}p,ul,ol{margin:0 0 8pt}table{border-collapse:collapse;width:99.6%;margin:6pt 0 10pt;font-size:10pt}th,td{border:1px solid #D9D4CF;padding:4pt 7pt;text-align:left;vertical-align:top}th{background:#F4F1EE}code,pre{font:9.5pt ui-monospace,Menlo,monospace}pre{background:#F6F4F2;padding:8pt;border-radius:4pt;white-space:pre-wrap}blockquote{border-left:3px solid #E8412F;margin:0 0 8pt;padding-left:10pt;color:#5F5850}tr{page-break-inside:avoid}h1,h2,h3{page-break-after:avoid}"

    static func write(html: String, to url: URL, done: @escaping (Error?) -> Void) {
        let job = HTMLToPDF(url: url, done: done)
        running.append(job)
        job.web.loadHTMLString("<!doctype html><html><head><meta charset=utf-8><style>\(css)</style></head><body>\(html)</body></html>", baseURL: nil)
    }

    private init(url: URL, done: @escaping (Error?) -> Void) {
        self.url = url; self.done = done
        let frame = NSRect(x: 0, y: 0, width: 595, height: 842)
        web = WKWebView(frame: frame)
        window = NSWindow(contentRect: frame, styleMask: [.borderless], backing: .buffered, defer: false)
        super.init()
        window.contentView = web
        window.setFrameOrigin(NSPoint(x: -10_000, y: -10_000))
        web.navigationDelegate = self
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        let info = NSPrintInfo(dictionary: [.jobSavingURL: url])
        info.jobDisposition = .save
        info.paperSize = NSSize(width: 595, height: 842)
        info.topMargin = 0; info.bottomMargin = 0; info.leftMargin = 0; info.rightMargin = 0
        info.horizontalPagination = .fit; info.verticalPagination = .automatic
        let op = web.printOperation(with: info)
        op.showsPrintPanel = false; op.showsProgressPanel = false
        op.view?.frame = web.bounds
        op.runModal(for: window, delegate: self, didRun: #selector(printed(_:success:context:)), contextInfo: nil)
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { finish(error) }

    @objc private func printed(_ op: NSPrintOperation, success: Bool, context: UnsafeMutableRawPointer?) {
        finish(success && FileManager.default.fileExists(atPath: url.path) ? nil : ProviderError(message: "Couldn't create the PDF.", code: "pdf"))
    }
    private func finish(_ e: Error?) {
        done(e)
        HTMLToPDF.running.removeAll { $0 === self }
    }
}

// MARK: - Creating files (Word, Excel, CSV, Markdown…)

enum Files {
    static func write(to url: URL, format: String, text: String, html: String?, rows: [[Any]]?, sheets: [(String, [[Any]])]? = nil) throws {
        switch format.lowercased() {
        case "docx", "rtf":
            let attr = try styledDocument(html ?? "<pre>\(xml(text))</pre>")
            let type: NSAttributedString.DocumentType = format.lowercased() == "rtf" ? .rtf : .officeOpenXML
            let data = try attr.data(from: NSRange(location: 0, length: attr.length), documentAttributes: [.documentType: type])
            try data.write(to: url, options: .atomic)
        case "xlsx":
            try writeXLSX(to: url, sheets: sheets ?? [("Sheet1", rows ?? [])])
        default:
            try text.write(to: url, atomically: true, encoding: .utf8)
        }
    }

    /// Markdown already rendered to HTML by the web view → a styled document.
    static func styledDocument(_ source: String) throws -> NSAttributedString {
        let styled = "<html><head><meta charset=\"utf-8\"><style>body{font-family:'Helvetica Neue';font-size:11pt;line-height:1.45}h1{font-size:20pt}h2{font-size:15pt}h3{font-size:12.5pt}table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:4px 8px}</style></head><body>\(source)</body></html>"
        return try NSAttributedString(data: Data(styled.utf8), options: [.documentType: NSAttributedString.DocumentType.html, .characterEncoding: String.Encoding.utf8.rawValue], documentAttributes: nil)
    }

    static func column(_ i: Int) -> String {
        var n = i + 1, s = ""
        while n > 0 { let r = (n - 1) % 26; s = String(UnicodeScalar(65 + r)!) + s; n = (n - 1) / 26 }
        return s
    }
    static func xml(_ s: String) -> String {
        s.replacingOccurrences(of: "&", with: "&amp;").replacingOccurrences(of: "<", with: "&lt;").replacingOccurrences(of: ">", with: "&gt;").replacingOccurrences(of: "\"", with: "&quot;")
    }

    static func sheetName(_ s: String, _ i: Int, _ used: inout Set<String>) -> String {
        var n = s.replacingOccurrences(of: "[\\[\\]:*?/\\\\]", with: " ", options: .regularExpression).trimmingCharacters(in: .whitespaces)
        if n.isEmpty { n = "Sheet\(i + 1)" }
        n = String(n.prefix(31))
        var k = n, j = 2
        while used.contains(k.lowercased()) { k = String(n.prefix(28)) + " \(j)"; j += 1 }
        used.insert(k.lowercased()); return k
    }

    static func writeXLSX(to url: URL, sheets input: [(String, [[Any]])]) throws {
        let list = input.isEmpty ? [("Sheet1", [[Any]]())] : input
        var used = Set<String>()
        let names = list.enumerated().map { sheetName($0.element.0, $0.offset, &used) }
        var files: [String: String] = [:]
        for (i, (_, rows)) in list.enumerated() { files["xl/worksheets/sheet\(i + 1).xml"] = sheetXML(rows) }
        let ct = (1...list.count).map { "<Override PartName=\"/xl/worksheets/sheet\($0).xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>" }.joined()
        let wbSheets = names.enumerated().map { "<sheet name=\"\(xml($0.element))\" sheetId=\"\($0.offset + 1)\" r:id=\"rId\($0.offset + 1)\"/>" }.joined()
        let wbRels = (1...list.count).map { "<Relationship Id=\"rId\($0)\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet\($0).xml\"/>" }.joined()
            + "<Relationship Id=\"rId\(list.count + 1)\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles\" Target=\"styles.xml\"/>"
        files["[Content_Types].xml"] = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\"><Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/><Default Extension=\"xml\" ContentType=\"application/xml\"/><Override PartName=\"/xl/workbook.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\"/>\(ct)<Override PartName=\"/xl/styles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml\"/></Types>"
        files["_rels/.rels"] = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"xl/workbook.xml\"/></Relationships>"
        files["xl/workbook.xml"] = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><workbook xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\"><sheets>\(wbSheets)</sheets></workbook>"
        files["xl/_rels/workbook.xml.rels"] = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">\(wbRels)</Relationships>"
        files["xl/styles.xml"] = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><styleSheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><fonts count=\"2\"><font><sz val=\"11\"/><name val=\"Calibri\"/></font><font><b/><sz val=\"11\"/><name val=\"Calibri\"/></font></fonts><fills count=\"2\"><fill><patternFill patternType=\"none\"/></fill><fill><patternFill patternType=\"gray125\"/></fill></fills><borders count=\"1\"><border/></borders><cellStyleXfs count=\"1\"><xf/></cellStyleXfs><cellXfs count=\"2\"><xf/><xf fontId=\"1\" applyFont=\"1\"/></cellXfs></styleSheet>"
        try zipFiles(files, to: url)
    }

    static func sheetXML(_ rows: [[Any]]) -> String {
        var sheet = ""
        for (r, row) in rows.enumerated() {
            sheet += "<row r=\"\(r + 1)\">"
            for (c, cell) in row.enumerated() {
                let ref = "\(column(c))\(r + 1)"
                let style = r == 0 ? " s=\"1\"" : ""
                let str = "\(cell)"
                if r > 0, str.hasPrefix("="), str.count > 1 {
                    // A live Excel formula, e.g. =C2*0.2 (Excel calculates it on open).
                    sheet += "<c r=\"\(ref)\"\(style)><f>\(xml(String(str.dropFirst())))</f></c>"
                } else if r > 0, let n = cell as? NSNumber, CFGetTypeID(n) != CFBooleanGetTypeID() {
                    sheet += "<c r=\"\(ref)\"\(style)><v>\(n)</v></c>"
                } else if r > 0, Double(str.replacingOccurrences(of: ",", with: "")) != nil, str.range(of: "^-?[0-9][0-9,]*(\\.[0-9]+)?$", options: .regularExpression) != nil {
                    // Keep the number as written (980 stays 980, not 980.0).
                    sheet += "<c r=\"\(ref)\"\(style)><v>\(str.replacingOccurrences(of: ",", with: ""))</v></c>"
                } else {
                    sheet += "<c r=\"\(ref)\" t=\"inlineStr\"\(style)><is><t xml:space=\"preserve\">\(xml(str))</t></is></c>"
                }
            }
            sheet += "</row>"
        }
        let width = rows.map { $0.count }.max() ?? 1
        let cols = (0..<max(width, 1)).map { "<col min=\"\($0 + 1)\" max=\"\($0 + 1)\" width=\"22\" customWidth=\"1\"/>" }.joined()
        return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><sheetViews><sheetView workbookViewId=\"0\"><pane ySplit=\"1\" topLeftCell=\"A2\" activePane=\"bottomLeft\" state=\"frozen\"/></sheetView></sheetViews><cols>\(cols)</cols><sheetData>\(sheet)</sheetData></worksheet>"
    }

    static func zipFiles(_ files: [String: String], to url: URL) throws {
        let tmp = FileManager.default.temporaryDirectory.appendingPathComponent("barry-xlsx-" + UUID().uuidString)
        for (path, content) in files {
            let f = tmp.appendingPathComponent(path)
            try FileManager.default.createDirectory(at: f.deletingLastPathComponent(), withIntermediateDirectories: true)
            try content.write(to: f, atomically: true, encoding: .utf8)
        }
        let out = tmp.appendingPathComponent("out.xlsx")
        let zip = Process()
        zip.executableURL = URL(fileURLWithPath: "/usr/bin/zip")
        zip.currentDirectoryURL = tmp
        zip.arguments = ["-X", "-r", "-q", "out.xlsx", "[Content_Types].xml"] + Set(files.keys.compactMap { $0.split(separator: "/").first.map(String.init) }).filter { $0 != "[Content_Types].xml" }.sorted()
        try zip.run(); zip.waitUntilExit()
        guard zip.terminationStatus == 0 else { throw ProviderError(message: "Couldn't package the spreadsheet.", code: "zip") }
        let data = try Data(contentsOf: out)
        try data.write(to: url, options: .atomic)
        try? FileManager.default.removeItem(at: tmp)
    }
}

// MARK: - Barry Feed (MCP over streamable HTTP)

enum MCPClient {
    static var sessions: [String: String] = [:]
    static var nextId = 1

    static func call(url: String, token: String?, tool: String, args: [String: Any]) async throws -> String {
        guard let u = URL(string: url), ["http", "https"].contains(u.scheme ?? "") else {
            throw ProviderError(message: "Add your Barry Feed address in Settings.", code: "feed_not_configured")
        }
        do {
            return try await callOnce(u, token: token, tool: tool, args: args)
        } catch let e as ProviderError where e.code == "session" {
            sessions[url] = nil
            return try await callOnce(u, token: token, tool: tool, args: args)
        }
    }

    static func listTools(url: String, token: String?) async throws -> [[String: Any]] {
        guard let u = URL(string: url), ["http", "https"].contains(u.scheme ?? "") else { throw ProviderError(message: "That isn't a valid server address.", code: "bad_url") }
        func run() async throws -> [[String: Any]] {
            try await ensureSession(u, token: token)
            var out: [[String: Any]] = [], cursor: String? = nil
            repeat {
                let sid = sessions[u.absoluteString].flatMap { $0.isEmpty ? nil : $0 }
                let (res, _) = try await rpc(u, token: token, session: sid, method: "tools/list", params: cursor.map { ["cursor": $0] } ?? [:])
                for t in res["tools"] as? [[String: Any]] ?? [] {
                    out.append(["name": t["name"] as? String ?? "tool", "description": t["description"] as? String ?? "",
                                "readOnly": ((t["annotations"] as? [String: Any])?["readOnlyHint"] as? Bool) ?? false])
                }
                cursor = res["nextCursor"] as? String
            } while cursor != nil && out.count < 500
            return out
        }
        do { return try await run() } catch let e as ProviderError where e.code == "session" { sessions[url] = nil; return try await run() }
    }

    static func ensureSession(_ u: URL, token: String?) async throws {
        let key = u.absoluteString
        if sessions[key] == nil {
            let (res, sid) = try await rpc(u, token: token, session: nil, method: "initialize", params: [
                "protocolVersion": "2025-06-18", "capabilities": [:],
                "clientInfo": ["name": "Barry Desktop", "version": appVersion],
            ])
            _ = res
            sessions[key] = sid ?? ""
            _ = try? await rpc(u, token: token, session: sid, method: "notifications/initialized", params: [:], notify: true)
        }
    }

    static func callOnce(_ u: URL, token: String?, tool: String, args: [String: Any]) async throws -> String {
        let key = u.absoluteString
        try await ensureSession(u, token: token)
        let sid = sessions[key].flatMap { $0.isEmpty ? nil : $0 }
        let (res, _) = try await rpc(u, token: token, session: sid, method: "tools/call", params: ["name": tool, "arguments": args])
        let content = res["content"] as? [[String: Any]] ?? []
        let text = content.compactMap { $0["text"] as? String }.joined(separator: "\n")
        if res["isError"] as? Bool == true { throw ProviderError(message: text.isEmpty ? "The Barry Feed returned an error." : text, code: "tool_error") }
        if text.isEmpty, let sc = res["structuredContent"], let d = try? JSONSerialization.data(withJSONObject: sc) { return String(decoding: d, as: UTF8.self) }
        return text
    }

    static func rpc(_ u: URL, token: String?, session: String?, method: String, params: [String: Any], notify: Bool = false) async throws -> ([String: Any], String?) {
        var r = URLRequest(url: u)
        r.httpMethod = "POST"
        r.timeoutInterval = 90
        r.setValue("application/json", forHTTPHeaderField: "Content-Type")
        r.setValue("application/json, text/event-stream", forHTTPHeaderField: "Accept")
        r.setValue("2025-06-18", forHTTPHeaderField: "MCP-Protocol-Version")
        if let t = token, !t.isEmpty { r.setValue("Bearer \(t)", forHTTPHeaderField: "Authorization") }
        if let s = session { r.setValue(s, forHTTPHeaderField: "Mcp-Session-Id") }
        var body: [String: Any] = ["jsonrpc": "2.0", "method": method, "params": params]
        let id = nextId; nextId += 1
        if !notify { body["id"] = id }
        r.httpBody = try JSONSerialization.data(withJSONObject: body)
        let (data, resp) = try await URLSession.shared.data(for: r)
        let http = resp as? HTTPURLResponse
        let status = http?.statusCode ?? 0
        if notify { return ([:], nil) }
        if status == 401 || status == 403 { throw ProviderError(message: "The server needs you to sign in (or rejected the access token).", code: "auth_required") }
        if status == 404 && session != nil { throw ProviderError(message: "Session expired", code: "session") }
        guard (200..<300).contains(status) else { throw ProviderError(message: Providers.errorMessage(String(decoding: data, as: UTF8.self), status: status), code: "http_\(status)") }
        let sid = http?.value(forHTTPHeaderField: "Mcp-Session-Id")
        var message: [String: Any]?
        if (http?.value(forHTTPHeaderField: "Content-Type") ?? "").contains("event-stream") {
            for line in String(decoding: data, as: UTF8.self).components(separatedBy: "\n") where line.hasPrefix("data:") {
                let payload = line.dropFirst(5).trimmingCharacters(in: .whitespaces)
                if let o = try? JSONSerialization.jsonObject(with: Data(payload.utf8)) as? [String: Any], (o["id"] as? Int) == id { message = o }
            }
        } else {
            message = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
        }
        guard let m = message else { throw ProviderError(message: "The server sent a reply Barry couldn't read. It may not be an MCP server (Barry supports Streamable HTTP).", code: "mcp_parse") }
        if let e = m["error"] as? [String: Any] { throw ProviderError(message: e["message"] as? String ?? "MCP server error", code: "mcp_rpc") }
        return (m["result"] as? [String: Any] ?? [:], sid)
    }
}

// MARK: - MCP connector auth (OAuth 2.1 + PKCE with a loopback redirect, or a bearer token)

enum MCPAuth {
    static func account(_ id: String) -> String { "mcp:\(id)" }

    static func stored(_ id: String) -> [String: Any]? {
        guard let s = Keychain.get(account(id)), let d = s.data(using: .utf8) else { return nil }
        return try? JSONSerialization.jsonObject(with: d) as? [String: Any]
    }
    static func store(_ id: String, _ bundle: [String: Any]) {
        if let d = try? JSONSerialization.data(withJSONObject: bundle) { Keychain.set(account(id), String(decoding: d, as: UTF8.self)) }
    }

    /// Current access token for a connector, refreshing an OAuth token when it is about to expire.
    static func token(_ id: String, auth: String) async -> String? {
        if auth == "feed" { return Keychain.get("feed") }
        guard var b = stored(id), let access = b["access_token"] as? String else { return nil }
        if let exp = b["expires_at"] as? Double, exp < Date().timeIntervalSince1970 + 60,
           let refresh = b["refresh_token"] as? String, let te = b["token_endpoint"] as? String, let tu = URL(string: te) {
            var form = ["grant_type": "refresh_token", "refresh_token": refresh, "client_id": b["client_id"] as? String ?? ""]
            if let sec = b["client_secret"] as? String, !sec.isEmpty { form["client_secret"] = sec }
            if let res = b["resource"] as? String { form["resource"] = res }
            if let t = try? await postForm(tu, form) {
                b["access_token"] = t["access_token"] as? String ?? access
                if let r = t["refresh_token"] as? String { b["refresh_token"] = r }
                if let e = t["expires_in"] as? Double { b["expires_at"] = Date().timeIntervalSince1970 + e }
                store(id, b)
                return b["access_token"] as? String
            }
        }
        return access
    }

    static func getJSON(_ u: URL) async -> [String: Any]? {
        var r = URLRequest(url: u); r.timeoutInterval = 20; r.setValue("application/json", forHTTPHeaderField: "Accept")
        guard let (d, resp) = try? await URLSession.shared.data(for: r), (resp as? HTTPURLResponse)?.statusCode == 200 else { return nil }
        return try? JSONSerialization.jsonObject(with: d) as? [String: Any]
    }
    static func postForm(_ u: URL, _ form: [String: String]) async throws -> [String: Any] {
        var r = URLRequest(url: u); r.httpMethod = "POST"; r.timeoutInterval = 30
        r.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        r.setValue("application/json", forHTTPHeaderField: "Accept")
        var allowed = CharacterSet.urlQueryAllowed; allowed.remove(charactersIn: "+&=")
        r.httpBody = form.map { "\($0.key)=\($0.value.addingPercentEncoding(withAllowedCharacters: allowed) ?? "")" }.joined(separator: "&").data(using: .utf8)
        let (d, resp) = try await URLSession.shared.data(for: r)
        let st = (resp as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(st), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else {
            throw ProviderError(message: "Sign-in failed at the token step: \(Providers.errorMessage(String(decoding: d, as: UTF8.self), status: st))", code: "oauth_token")
        }
        return o
    }

    /// Discover the authorization server for an MCP server (RFC 9728 → RFC 8414).
    static func discover(_ server: URL, overrides: [String: String]) async throws -> (auth: URL, token: URL, register: URL?, scopes: [String], resource: String?) {
        var resourceMeta: [String: Any]? = nil
        var probe = URLRequest(url: server); probe.httpMethod = "POST"; probe.timeoutInterval = 20
        probe.setValue("application/json", forHTTPHeaderField: "Content-Type"); probe.setValue("application/json, text/event-stream", forHTTPHeaderField: "Accept")
        probe.httpBody = try? JSONSerialization.data(withJSONObject: ["jsonrpc": "2.0", "id": 1, "method": "initialize", "params": ["protocolVersion": "2025-06-18", "capabilities": [:], "clientInfo": ["name": "Barry Desktop", "version": appVersion]]])
        if let (_, resp) = try? await URLSession.shared.data(for: probe), let h = (resp as? HTTPURLResponse)?.value(forHTTPHeaderField: "WWW-Authenticate"),
           let r = h.range(of: "resource_metadata=\"([^\"]+)\"", options: .regularExpression) {
            let raw = String(h[r]).replacingOccurrences(of: "resource_metadata=", with: "").trimmingCharacters(in: CharacterSet(charactersIn: "\""))
            if let u = URL(string: raw) { resourceMeta = await getJSON(u) }
        }
        var origin = URLComponents(url: server, resolvingAgainstBaseURL: false)!; origin.path = ""; origin.query = nil
        let base = origin.url!.absoluteString
        if resourceMeta == nil {
            let path = server.path == "/" ? "" : server.path
            resourceMeta = await getJSON(URL(string: base + "/.well-known/oauth-protected-resource" + path)!)
            if resourceMeta == nil { resourceMeta = await getJSON(URL(string: base + "/.well-known/oauth-protected-resource")!) }
        }
        let asString = overrides["issuer"].flatMap { $0.isEmpty ? nil : $0 } ?? (resourceMeta?["authorization_servers"] as? [String])?.first ?? base
        var meta: [String: Any]? = nil
        if let asURL = URL(string: asString) {
            var c = URLComponents(url: asURL, resolvingAgainstBaseURL: false)!; let p = c.path == "/" ? "" : c.path; c.path = ""
            let root = c.url!.absoluteString
            for cand in [root + "/.well-known/oauth-authorization-server" + p, root + "/.well-known/openid-configuration" + p, asString.trimmingCharacters(in: CharacterSet(charactersIn: "/")) + "/.well-known/openid-configuration", root + "/.well-known/oauth-authorization-server"] {
                if let u = URL(string: cand), let m = await getJSON(u) { meta = m; break }
            }
        }
        let authStr = overrides["authorization_endpoint"].flatMap { $0.isEmpty ? nil : $0 } ?? meta?["authorization_endpoint"] as? String
        let tokenStr = overrides["token_endpoint"].flatMap { $0.isEmpty ? nil : $0 } ?? meta?["token_endpoint"] as? String
        guard let a = authStr.flatMap(URL.init(string:)), let t = tokenStr.flatMap(URL.init(string:)) else {
            throw ProviderError(message: "This server doesn't advertise OAuth sign-in. Try a bearer token, or enter the endpoints under Advanced OAuth settings.", code: "oauth_discovery")
        }
        // Scopes: the resource's own list, else the authorization server's default (Microsoft Entra
        // rejects a sign-in with no scope at all).
        let defaultScope = (meta?["default_scope"] as? String).map { $0.split(separator: " ").map(String.init) }
        let scopes = overrides["scopes"].flatMap { $0.isEmpty ? nil : $0.split(separator: " ").map(String.init) }
            ?? (resourceMeta?["scopes_supported"] as? [String]) ?? defaultScope ?? (meta?["scopes_supported"] as? [String]) ?? []
        // RFC 8707 resource indicator only when the server publishes resource metadata; Microsoft's
        // v2 login refuses the parameter.
        let resource = resourceMeta == nil ? nil : (resourceMeta?["resource"] as? String) ?? server.absoluteString
        return (a, t, (meta?["registration_endpoint"] as? String).flatMap(URL.init(string:)), scopes, resource)
    }

    static func randomURLSafe(_ n: Int) -> String {
        var bytes = [UInt8](repeating: 0, count: n); _ = SecRandomCopyBytes(kSecRandomDefault, n, &bytes)
        return Data(bytes).base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }

    /// Full browser sign-in. Returns when the token is stored in the Keychain.
    static func signIn(id: String, server: URL, overrides: [String: String]) async throws {
        let d = try await discover(server, overrides: overrides)
        var clientId = overrides["client_id"] ?? "", clientSecret = overrides["client_secret"] ?? ""
        // Pre-registered apps need an exact redirect URL, so they get a fixed port; self-registered ones use any free port.
        let loop = try LoopbackCallback(fixedPort: clientId.isEmpty ? nil : 53682)
        // Self-registered apps return to http://localhost:<port>, the address Claude's own clients use;
        // some servers' apps (Microsoft 365's) only accept that one. Pre-registered apps keep 127.0.0.1.
        let redirect = "http://\(clientId.isEmpty ? "localhost" : "127.0.0.1"):\(loop.port)/callback"
        if clientId.isEmpty {
            guard let reg = d.register else { loop.stop(); throw ProviderError(message: "This server needs a client ID. Add one under Advanced OAuth settings.", code: "oauth_client") }
            var r = URLRequest(url: reg); r.httpMethod = "POST"; r.timeoutInterval = 30
            r.setValue("application/json", forHTTPHeaderField: "Content-Type")
            r.httpBody = try JSONSerialization.data(withJSONObject: ["client_name": "Barry", "redirect_uris": [redirect], "grant_types": ["authorization_code", "refresh_token"], "response_types": ["code"], "token_endpoint_auth_method": "none"])
            let (data, resp) = try await URLSession.shared.data(for: r)
            guard (200..<300).contains((resp as? HTTPURLResponse)?.statusCode ?? 0), let o = try? JSONSerialization.jsonObject(with: data) as? [String: Any], let cid = o["client_id"] as? String else {
                loop.stop(); throw ProviderError(message: "The server refused to register Barry as an app: \(Providers.errorMessage(String(decoding: data, as: UTF8.self), status: (resp as? HTTPURLResponse)?.statusCode ?? 0))", code: "oauth_register")
            }
            clientId = cid; clientSecret = o["client_secret"] as? String ?? ""
        }
        let verifier = randomURLSafe(48)
        let challenge = Data(SHA256.hash(data: Data(verifier.utf8))).base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
        let state = randomURLSafe(16)
        var c = URLComponents(url: d.auth, resolvingAgainstBaseURL: false)!
        var q = c.queryItems ?? []
        q += [URLQueryItem(name: "response_type", value: "code"), URLQueryItem(name: "client_id", value: clientId), URLQueryItem(name: "redirect_uri", value: redirect),
              URLQueryItem(name: "code_challenge", value: challenge), URLQueryItem(name: "code_challenge_method", value: "S256"), URLQueryItem(name: "state", value: state)]
        if let res = d.resource { q.append(URLQueryItem(name: "resource", value: res)) }
        if !d.scopes.isEmpty { q.append(URLQueryItem(name: "scope", value: d.scopes.joined(separator: " "))) }
        c.queryItems = q
        let authorizeURL = c.url!
        await MainActor.run { _ = NSWorkspace.shared.open(authorizeURL) }
        let params = try await loop.wait(timeout: 300)
        guard params["state"] == state else { throw ProviderError(message: "Sign-in was interrupted (state mismatch). Please try again.", code: "oauth_state") }
        guard let code = params["code"] else { throw ProviderError(message: "Sign-in was cancelled\(params["error_description"].map { ": " + $0 } ?? params["error"].map { ": " + $0 } ?? ".")", code: "oauth_denied") }
        var form = ["grant_type": "authorization_code", "code": code, "redirect_uri": redirect, "client_id": clientId, "code_verifier": verifier]
        if let res = d.resource { form["resource"] = res }
        if !clientSecret.isEmpty { form["client_secret"] = clientSecret }
        let t = try await postForm(d.token, form)
        guard let access = t["access_token"] as? String else { throw ProviderError(message: "The server didn't return an access token.", code: "oauth_token") }
        var bundle: [String: Any] = ["type": "oauth", "access_token": access, "token_endpoint": d.token.absoluteString, "client_id": clientId]
        if let res = d.resource { bundle["resource"] = res }
        if !clientSecret.isEmpty { bundle["client_secret"] = clientSecret }
        if let r = t["refresh_token"] as? String { bundle["refresh_token"] = r }
        if let e = t["expires_in"] as? Double { bundle["expires_at"] = Date().timeIntervalSince1970 + e }
        store(id, bundle)
    }
}

/// One-shot HTTP listener on loopback (IPv4 and IPv6) that catches the OAuth redirect.
final class LoopbackCallback: @unchecked Sendable {
    let listener: NWListener
    var port: UInt16 = 0
    private var continuation: CheckedContinuation<[String: String], Error>?
    private var result: Result<[String: String], Error>?
    private let lock = NSLock()

    init(fixedPort: UInt16? = nil) throws {
        let params = NWParameters.tcp
        params.allowLocalEndpointReuse = true
        if let fp = fixedPort, let p = NWEndpoint.Port(rawValue: fp) {
            // Fixed port for registered apps: listen on loopback only, IPv4 and IPv6, so both
            // http://127.0.0.1:<port> and http://localhost:<port> redirects arrive.
            params.requiredInterfaceType = .loopback
            listener = try NWListener(using: params, on: p)
        } else {
            // Any free port, loopback only (IPv4 and IPv6), so http://localhost:<port> arrives
            // whichever address the browser resolves localhost to.
            params.requiredInterfaceType = .loopback
            listener = try NWListener(using: params)
        }
        let ready = DispatchSemaphore(value: 0)
        listener.stateUpdateHandler = { st in if case .ready = st { ready.signal() } else if case .failed = st { ready.signal() } }
        listener.newConnectionHandler = { [weak self] conn in self?.handle(conn) }
        listener.start(queue: .global())
        _ = ready.wait(timeout: .now() + 5)
        port = listener.port?.rawValue ?? 0
        if port == 0 { throw ProviderError(message: "Couldn't open a local sign-in callback.", code: "oauth_loopback") }
    }

    private func handle(_ conn: NWConnection) {
        conn.start(queue: .global())
        conn.receive(minimumIncompleteLength: 1, maximumLength: 16384) { [weak self] data, _, _, _ in
            let req = String(decoding: data ?? Data(), as: UTF8.self)
            let line = req.components(separatedBy: "\r\n").first ?? ""
            let parts = line.split(separator: " ")
            var params: [String: String] = [:]
            if parts.count > 1, let comps = URLComponents(string: "http://localhost" + parts[1]), comps.path == "/callback" {
                for item in comps.queryItems ?? [] { params[item.name] = item.value ?? "" }
            }
            let ok = params["code"] != nil
            let html = "<!doctype html><meta charset=utf-8><title>Barry</title><body style=\"font:16px -apple-system,Helvetica;display:grid;place-items:center;height:90vh;color:#221F1D;background:#fff\"><div style=\"text-align:center\"><div style=\"font-size:26px;font-weight:600;letter-spacing:-.02em\">Barry<span style=\"color:#E8412F\">.</span></div><p>\(ok ? "You're connected. You can close this tab and return to Barry." : "Sign-in didn't complete. You can close this tab and try again in Barry.")</p></div></body>"
            let resp = "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: \(html.utf8.count)\r\nConnection: close\r\n\r\n" + html
            conn.send(content: resp.data(using: .utf8), completion: .contentProcessed { _ in conn.cancel() })
            if !params.isEmpty { self?.finish(.success(params)) }
        }
    }

    private func finish(_ r: Result<[String: String], Error>) {
        lock.lock(); defer { lock.unlock() }
        if let c = continuation { continuation = nil; c.resume(with: r); stop() } else if result == nil { result = r }
    }

    func wait(timeout: TimeInterval) async throws -> [String: String] {
        DispatchQueue.global().asyncAfter(deadline: .now() + timeout) { [weak self] in
            self?.finish(.failure(ProviderError(message: "Sign-in timed out. Please try again.", code: "oauth_timeout")))
        }
        return try await withCheckedThrowingContinuation { (c: CheckedContinuation<[String: String], Error>) in
            lock.lock()
            if let r = result { lock.unlock(); c.resume(with: r); stop(); return }
            continuation = c
            lock.unlock()
        }
    }

    func stop() { listener.cancel() }
}

// MARK: - Window drag strip (lets the transparent title area move the window)

// A click on the top bar of a background Barry window moves it straight away, like a normal title bar.
final class BarryWebView: WKWebView {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool {
        guard let e = event else { return false }
        let p = convert(e.locationInWindow, from: nil)
        return (isFlipped ? p.y : bounds.height - p.y) < 60
    }
}

final class DragStrip: NSView {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    override var mouseDownCanMoveWindow: Bool { true }
    override func mouseDown(with event: NSEvent) {
        if event.clickCount == 2 { window?.zoom(nil) } else { window?.performDrag(with: event) }
    }
}

// MARK: - App

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandlerWithReply,
                         WKNavigationDelegate, WKUIDelegate, NSWindowDelegate {
    var window: NSWindow!
    var webView: WKWebView!
    // The last mouse-down, so the page can ask to drag the window from its top bar.
    var lastMouseDown: NSEvent?
    var mouseDownMonitor: Any?
    var streams: [String: Task<Void, Never>] = [:]

    func applicationDidFinishLaunching(_ notification: Notification) {
        MeetingRecorder.shared.onEvent = { [weak self] ev in
            if let d = try? JSONSerialization.data(withJSONObject: ev), let s = String(data: d, encoding: .utf8) { self?.js("window.barry && barry._meet && barry._meet(\(s))") }
            if ev["type"] as? String == "chunk", let lv = ev["level"] as? Double { DispatchQueue.main.async { RecordingPill.shared.model.level = lv } }
        }
        // The floating recording pill (RecordingPill.swift) uses the same controls as the menu bar.
        let pill = RecordingPill.shared.model
        pill.onStop = { [weak self] in self?.meetTrayStop() }
        pill.onPause = { [weak self] in self?.meetTrayPause() }
        pill.onOpen = { [weak self] in self?.meetTrayShow() }
        // Calendar meetings and calls: Barry offers to record from the pill; it never starts on its own.
        pill.onAccept = { [weak self] in
            guard let self else { return }
            let payload = self.pendingOffer ?? [:]
            RecordingPill.shared.model.offer = nil; self.pendingOffer = nil
            if let d = try? JSONSerialization.data(withJSONObject: payload), let s = String(data: d, encoding: .utf8) { self.js("window.barry && barry._meetTray && barry._meetTray('start', \(s))") }
            self.updatePill()
        }
        pill.onDismiss = { [weak self] in RecordingPill.shared.model.offer = nil; self?.pendingOffer = nil; self?.updatePill() }
        CallWatcher.shared.onOffer = { [weak self] kind, title, sub, payload in
            guard let self, !MeetingRecorder.shared.recording else { return }
            var p = payload; p["kind"] = kind
            self.pendingOffer = p
            RecordingPill.shared.model.offer = PillOffer(title: title, subtitle: sub)
            self.updatePill()
            let token = UUID(); self.offerToken = token
            DispatchQueue.main.asyncAfter(deadline: .now() + 45) { [weak self] in
                guard let self, self.offerToken == token, RecordingPill.shared.model.offer != nil else { return }
                RecordingPill.shared.model.offer = nil; self.pendingOffer = nil; self.updatePill()
            }
        }
        CallWatcher.shared.onCallEnded = { [weak self] in
            guard let self, (self.pendingOffer?["kind"] as? String) == "call" else { return }
            RecordingPill.shared.model.offer = nil; self.pendingOffer = nil; self.updatePill()
        }
        if MonitorConfig.companyPlan.services.contains("meetings") { CallWatcher.shared.start() }
        let nc = NotificationCenter.default
        for n in [NSApplication.didBecomeActiveNotification, NSApplication.didResignActiveNotification, NSApplication.didHideNotification, NSApplication.didUnhideNotification] {
            nc.addObserver(forName: n, object: nil, queue: .main) { [weak self] _ in self?.updatePill() }
        }
        for n in [NSWindow.didMiniaturizeNotification, NSWindow.didDeminiaturizeNotification, NSWindow.willCloseNotification] {
            nc.addObserver(forName: n, object: nil, queue: .main) { [weak self] note in
                guard let self, (note.object as? NSWindow) === self.window else { return }
                DispatchQueue.main.async { self.updatePill() }
            }
        }
        nc.addObserver(forName: NSApplication.didChangeScreenParametersNotification, object: nil, queue: .main) { _ in RecordingPill.shared.layout() }
        Store.importSeedKeys()
        buildMenu()

        let config = WKWebViewConfiguration()
        let ucc = config.userContentController
        ucc.addScriptMessageHandler(self, contentWorld: .page, name: "barry")
        let boot = "window.__BARRY_DATA__ = \(Store.load()); window.__BARRY_ENV__ = {native: true, version: '\(appVersion)'};"
        ucc.addUserScript(WKUserScript(source: boot, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.preferences.setValue(true, forKey: "developerExtrasEnabled")
        config.setURLSchemeHandler(LocalFileScheme(), forURLScheme: "barryfile")

        let frame = NSRect(x: 0, y: 0, width: 1360, height: 880)
        window = NSWindow(contentRect: frame,
                          styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                          backing: .buffered, defer: false)
        window.title = "Barry"
        window.titlebarAppearsTransparent = true
        window.titleVisibility = .hidden
        window.minSize = NSSize(width: 980, height: 640)
        // Matches the page's canvas in light and dark (Settings › General › Theme sets the app's appearance).
        window.backgroundColor = NSColor(name: nil) { ap in
            ap.bestMatch(from: [.darkAqua, .aqua]) == .darkAqua ? NSColor(red: 0.086, green: 0.078, blue: 0.075, alpha: 1) : NSColor(red: 0.984, green: 0.980, blue: 0.973, alpha: 1)
        }
        if let t = UserDefaults.standard.string(forKey: "barry.theme") { Self.setAppearance(t) }
        window.delegate = self
        window.setFrameAutosaveName("BarryMainWindow")
        if !window.setFrameUsingName("BarryMainWindow") { window.center() }

        webView = BarryWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.setValue(false, forKey: "drawsBackground")
        if #available(macOS 13.3, *) { webView.isInspectable = true }

        let container = NSView()
        webView.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(webView)
        let strip = DragStrip()
        strip.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(strip)
        NSLayoutConstraint.activate([
            webView.leadingAnchor.constraint(equalTo: container.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: container.trailingAnchor),
            webView.topAnchor.constraint(equalTo: container.topAnchor),
            webView.bottomAnchor.constraint(equalTo: container.bottomAnchor),
            strip.leadingAnchor.constraint(equalTo: container.leadingAnchor, constant: 90),
            strip.trailingAnchor.constraint(equalTo: container.trailingAnchor),
            strip.topAnchor.constraint(equalTo: container.topAnchor),
            strip.heightAnchor.constraint(equalToConstant: 14),
        ])
        window.contentView = container
        mouseDownMonitor = NSEvent.addLocalMonitorForEvents(matching: .leftMouseDown) { [weak self] e in self?.lastMouseDown = e; return e }

        let web = Bundle.main.resourceURL!.appendingPathComponent("web")
        webView.loadFileURL(web.appendingPathComponent("index.html"), allowingReadAccessTo: web)
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)

        // Barry Monitor runs inside the app; the menu bar item shows it and keeps Barry reachable.
        BarryMonitor.shared.onChange = { [weak self] in self?.monitorChanged() }
        BarryMonitor.shared.start()
        setupStatusItem()
    }

    // While the monitor is on, closing the window keeps Barry running in the menu bar.
    // A meeting that's recording keeps Barry running too, so it can be stopped from the menu bar.
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { !BarryMonitor.shared.isOn && !MeetingRecorder.shared.recording }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if !flag { showMainWindow() }
        return true
    }

    // MARK: Barry Monitor (menu bar)

    var statusItem: NSStatusItem?

    func setupStatusItem() {
        let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        statusItem = item
        item.menu = NSMenu()
        refreshStatusItem()
    }

    func monitorChanged() {
        refreshStatusItem()
        if let d = try? JSONSerialization.data(withJSONObject: BarryMonitor.shared.status()), let s = String(data: d, encoding: .utf8) {
            js("window.barry && barry._monitor && barry._monitor(\(s))")
        }
    }

    // MARK: Meeting recording in the menu bar: a red mic and a running timer, with Pause and Stop.

    var meetTimer: Timer?
    var pendingOffer: [String: Any]?
    var offerToken: UUID?
    weak var meetHeadItem: NSMenuItem?

    func meetingTrayChanged() {
        let rec = MeetingRecorder.shared
        if rec.recording {
            if meetTimer == nil {
                let t = Timer(timeInterval: 0.5, repeats: true) { [weak self] _ in self?.tickMeetingTray() }
                RunLoop.main.add(t, forMode: .common)   // keeps ticking while the menu is open
                meetTimer = t
            }
        } else {
            meetTimer?.invalidate(); meetTimer = nil
            statusItem?.button?.title = ""; statusItem?.button?.imagePosition = .imageOnly
        }
        refreshStatusItem()
        updatePill()
    }

    /// The pill shows while a meeting records and Barry isn't in front: another app is active,
    /// or Barry's window is minimised, hidden or closed.
    func updatePill() {
        let rec = MeetingRecorder.shared, pill = RecordingPill.shared
        let away = !NSApp.isActive || NSApp.isHidden || window == nil || window.isMiniaturized || !window.isVisible
        if pill.model.offer != nil && rec.recording { pill.model.offer = nil; pendingOffer = nil }
        if pill.model.offer != nil { pill.show() }
        else if rec.recording && away {
            pill.model.seconds = rec.seconds; pill.model.paused = rec.isPaused
            pill.show()
        } else { pill.hide() }
    }

    static func clock(_ s: Double) -> String {
        let t = Int(s), h = t / 3600, m = (t % 3600) / 60, sec = t % 60
        return h > 0 ? String(format: "%d:%02d:%02d", h, m, sec) : String(format: "%d:%02d", m, sec)
    }

    func tickMeetingTray() {
        let rec = MeetingRecorder.shared
        guard rec.recording, let button = statusItem?.button else { return }
        let c = Self.clock(rec.seconds)
        button.attributedTitle = NSAttributedString(string: " " + c, attributes: [
            .font: NSFont.monospacedDigitSystemFont(ofSize: NSFont.systemFontSize - 1, weight: .medium),
        ])
        button.imagePosition = .imageLeading
        meetHeadItem?.title = rec.isPaused ? "Meeting paused at \(c)" : "Recording meeting · \(c)"
        let pm = RecordingPill.shared.model
        pm.seconds = rec.seconds
        if pm.paused != rec.isPaused { pm.paused = rec.isPaused }
    }

    @objc func meetTrayStop() { js("window.barry && barry._meetTray && barry._meetTray('stop')") }
    @objc func meetTrayPause() { js("window.barry && barry._meetTray && barry._meetTray('pause')") }
    @objc func meetTrayShow() { showMainWindow(); js("window.barry && barry._meetTray && barry._meetTray('show')") }

    func refreshStatusItem() {
        guard let item = statusItem else { return }
        let rec = MeetingRecorder.shared
        if rec.recording {
            let paused = rec.isPaused
            let red = NSColor(red: 0.91, green: 0.255, blue: 0.184, alpha: 1)
            if let img = NSImage(systemSymbolName: paused ? "pause.circle.fill" : "mic.circle.fill", accessibilityDescription: "Barry is recording a meeting") {
                if !paused, let colored = img.withSymbolConfiguration(NSImage.SymbolConfiguration(paletteColors: [.white, red])) { colored.isTemplate = false; item.button?.image = colored }
                else { img.isTemplate = true; item.button?.image = img }
            }
            item.button?.toolTip = paused ? "Barry: meeting paused" : "Barry is recording a meeting"
            let menu = NSMenu()
            let head = NSMenuItem(title: "Recording meeting", action: nil, keyEquivalent: ""); head.isEnabled = false
            menu.addItem(head); meetHeadItem = head
            let stop = NSMenuItem(title: "Stop recording", action: #selector(meetTrayStop), keyEquivalent: ""); stop.target = self
            stop.image = NSImage(systemSymbolName: "stop.circle", accessibilityDescription: nil); menu.addItem(stop)
            let pause = NSMenuItem(title: paused ? "Resume recording" : "Pause recording", action: #selector(meetTrayPause), keyEquivalent: ""); pause.target = self
            pause.image = NSImage(systemSymbolName: paused ? "play.circle" : "pause.circle", accessibilityDescription: nil); menu.addItem(pause)
            let show = NSMenuItem(title: "Show live transcript", action: #selector(meetTrayShow), keyEquivalent: ""); show.target = self; menu.addItem(show)
            menu.addItem(.separator())
            let mon = NSMenuItem(title: "Barry Monitor: \(BarryMonitor.shared.shortStatus)", action: nil, keyEquivalent: ""); mon.isEnabled = false; menu.addItem(mon)
            let open = NSMenuItem(title: "Open Barry", action: #selector(showMainWindow), keyEquivalent: ""); open.target = self; menu.addItem(open)
            item.menu = menu
            tickMeetingTray()
            return
        }
        let m = BarryMonitor.shared
        let symbol: String, tint: NSColor?
        switch m.stateName {
        case "recording", "local": symbol = "record.circle"; tint = NSColor(red: 0.91, green: 0.255, blue: 0.184, alpha: 1)
        case "paused": symbol = "pause.circle"; tint = nil
        case "needsSetup", "error": symbol = "exclamationmark.circle"; tint = nil
        default: symbol = "circle.dashed"; tint = nil
        }
        if let img = NSImage(systemSymbolName: symbol, accessibilityDescription: "Barry Monitor") {
            if let tint, let colored = img.withSymbolConfiguration(NSImage.SymbolConfiguration(paletteColors: [tint])) { colored.isTemplate = false; item.button?.image = colored }
            else { img.isTemplate = true; item.button?.image = img }
        }
        item.button?.toolTip = "Barry Monitor: \(m.shortStatus)"
        let menu = NSMenu()
        let head = NSMenuItem(title: "Barry Monitor: \(m.shortStatus)", action: nil, keyEquivalent: ""); head.isEnabled = false
        menu.addItem(head)
        if m.isOn && m.stateName != "needsSetup" {
            let c = NSMenuItem(title: "\(m.todayCount) activities recorded today", action: nil, keyEquivalent: ""); c.isEnabled = false
            menu.addItem(c)
        }
        menu.addItem(.separator())
        if m.stateName == "paused" {
            let r = NSMenuItem(title: "Resume recording", action: #selector(monitorResume), keyEquivalent: ""); r.target = self; menu.addItem(r)
        } else if ["recording", "local", "idle", "connecting", "error"].contains(m.stateName) {
            let p = NSMenuItem(title: "Pause for 1 hour", action: #selector(monitorPauseHour), keyEquivalent: ""); p.target = self; menu.addItem(p)
        }
        let st = NSMenuItem(title: "Monitor settings…", action: #selector(monitorSettings), keyEquivalent: ""); st.target = self; menu.addItem(st)
        let open = NSMenuItem(title: "Open Barry", action: #selector(showMainWindow), keyEquivalent: ""); open.target = self; menu.addItem(open)
        menu.addItem(.separator())
        menu.addItem(NSMenuItem(title: "Quit Barry", action: #selector(NSApplication.terminate(_:)), keyEquivalent: ""))
        item.menu = menu
    }

    static func setAppearance(_ t: String) {
        NSApp.appearance = t == "dark" ? NSAppearance(named: .darkAqua) : t == "auto" ? nil : NSAppearance(named: .aqua)
    }

    @objc func showMainWindow() {
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }
    @objc func monitorPauseHour() { BarryMonitor.shared.pause(minutes: 60) }
    @objc func monitorResume() { BarryMonitor.shared.pause(minutes: 0) }
    @objc func monitorSettings() { showMainWindow(); js("window.barry && barry.openSettings && barry.openSettings('monitor')") }

    // MARK: Menu

    func buildMenu() {
        let main = NSMenu()
        func item(_ title: String, _ sel: Selector?, _ key: String, _ mods: NSEvent.ModifierFlags = .command) -> NSMenuItem {
            let i = NSMenuItem(title: title, action: sel, keyEquivalent: key)
            i.keyEquivalentModifierMask = mods
            return i
        }
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "About Barry", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        let settings = item("Settings…", #selector(openSettings), ",")
        settings.target = self
        appMenu.addItem(settings)
        appMenu.addItem(.separator())
        appMenu.addItem(item("Hide Barry", #selector(NSApplication.hide(_:)), "h"))
        appMenu.addItem(item("Quit Barry", #selector(NSApplication.terminate(_:)), "q"))

        let fileMenu = NSMenu(title: "File")
        let newChat = item("New Chat", #selector(newChat), "n"); newChat.target = self
        let search = item("Search Chats", #selector(searchChats), "k"); search.target = self
        fileMenu.addItem(newChat); fileMenu.addItem(search)
        fileMenu.addItem(.separator())
        fileMenu.addItem(item("Close Window", #selector(NSWindow.performClose(_:)), "w"))

        let editMenu = NSMenu(title: "Edit")
        editMenu.addItem(item("Undo", Selector(("undo:")), "z"))
        editMenu.addItem(item("Redo", Selector(("redo:")), "z", [.command, .shift]))
        editMenu.addItem(.separator())
        editMenu.addItem(item("Cut", #selector(NSText.cut(_:)), "x"))
        editMenu.addItem(item("Copy", #selector(NSText.copy(_:)), "c"))
        editMenu.addItem(item("Paste", #selector(NSText.paste(_:)), "v"))
        editMenu.addItem(item("Select All", #selector(NSText.selectAll(_:)), "a"))

        let viewMenu = NSMenu(title: "View")
        let side = item("Toggle Sidebar", #selector(toggleSidebar), "s", [.command, .control]); side.target = self
        viewMenu.addItem(side)
        let reload = item("Reload Interface", #selector(reloadUI), "r", [.command, .shift]); reload.target = self
        viewMenu.addItem(reload)

        let windowMenu = NSMenu(title: "Window")
        windowMenu.addItem(item("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m"))
        windowMenu.addItem(item("Zoom", #selector(NSWindow.performZoom(_:)), ""))

        for (title, menu) in [("Barry", appMenu), ("File", fileMenu), ("Edit", editMenu), ("View", viewMenu), ("Window", windowMenu)] {
            let top = NSMenuItem(title: title, action: nil, keyEquivalent: "")
            top.submenu = menu
            main.addItem(top)
        }
        NSApp.mainMenu = main
        NSApp.windowsMenu = windowMenu
    }

    @objc func openSettings() { js("window.barry && barry.openSettings()") }
    @objc func newChat() { js("window.barry && barry.newChat()") }
    @objc func searchChats() { js("window.barry && barry.openSearch()") }
    @objc func toggleSidebar() { js("window.barry && barry.toggleSidebar()") }
    @objc func reloadUI() { webView.reload() }

    func js(_ code: String) {
        DispatchQueue.main.async { self.webView.evaluateJavaScript(code, completionHandler: nil) }
    }

    func emit(_ requestId: String, _ event: [String: Any]) {
        var e = event
        e["requestId"] = requestId
        if let hook = emitHook { hook(e); return }
        guard let data = try? JSONSerialization.data(withJSONObject: e),
              let s = String(data: data, encoding: .utf8) else { return }
        js("window.barry && barry._event(\(s))")
    }

    // MARK: Bridge

    func userContentController(_ ucc: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard let body = message.body as? [String: Any], let type = body["type"] as? String else {
            replyHandler(nil, "bad message"); return
        }
        let p = body["payload"] as? [String: Any] ?? [:]
        switch type {
        case "windowDrag":
            replyHandler(true, nil)
            if let e = lastMouseDown, NSEvent.pressedMouseButtons & 1 == 1 { window.performDrag(with: e) }

        case "windowZoom":
            replyHandler(true, nil)
            window.zoom(nil)

        case "save":
            if let json = p["json"] as? String { Store.save(json) }
            replyHandler(true, nil)

        case "keysStatus":
            var out: [String: Any] = [:]
            var sources: [String: Any] = [:]
            for prov in ["openai", "anthropic", "barry", "feed", "elevenlabs"] {
                if let k = Providers.key(prov) { out[prov] = "…" + String(k.suffix(4)) } else { out[prov] = NSNull() }
                sources[prov] = Providers.keySource(prov) ?? NSNull()
            }
            out["sources"] = sources
            replyHandler(out, nil)

        case "setKey":
            let prov = p["provider"] as? String ?? ""
            let key = (p["key"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            guard ["openai", "anthropic", "barry", "feed", "elevenlabs"].contains(prov) else { replyHandler(nil, "bad provider"); return }
            replyHandler(Keychain.set(prov, key), nil)

        // Barry Meetings (Meetings.swift): capture, live-transcript tokens, speaker transcription, clips.
        case "meetingStart":
            let sample = p["sample"] as? Bool ?? false   // a voice sample from Settings: no menu bar timer or island
            Task { @MainActor in let r = await MeetingRecorder.shared.start(id: p["id"] as? String ?? "", system: sample ? false : p["system"] as? Bool ?? true); if !sample { meetingTrayChanged() }; replyHandler(r, nil) }
        case "meetingPause":
            MeetingRecorder.shared.setPaused(p["paused"] as? Bool ?? true)
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) { self.meetingTrayChanged() }   // after the recorder's queue applies it
            replyHandler(true, nil)
        case "meetingStop":
            Task { @MainActor in let r = await MeetingRecorder.shared.stop(); meetingTrayChanged(); replyHandler(r, nil) }
        case "setAppearance":
            let t = p["theme"] as? String ?? "light"
            UserDefaults.standard.set(t, forKey: "barry.theme"); Self.setAppearance(t); replyHandler(true, nil)
        case "calendarStatus":
            replyHandler(["status": BarryCalendar.shared.status, "calendarPrompt": CallWatcher.shared.calendarPrompt, "callPrompt": CallWatcher.shared.callPrompt], nil)
        case "calendarAccess":
            Task { @MainActor in _ = await BarryCalendar.shared.requestAccess(); replyHandler(BarryCalendar.shared.upcoming(), nil) }
        case "calendarUpcoming":
            replyHandler(BarryCalendar.shared.upcoming(), nil)
        case "calendarOpenSettings":
            NSWorkspace.shared.open(URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_Calendars")!); replyHandler(true, nil)
        case "meetingPrefs":
            if let v = p["calendarPrompt"] as? Bool { CallWatcher.shared.calendarPrompt = v }
            if let v = p["callPrompt"] as? Bool { CallWatcher.shared.callPrompt = v }
            replyHandler(["calendarPrompt": CallWatcher.shared.calendarPrompt, "callPrompt": CallWatcher.shared.callPrompt], nil)
        case "meetingToken":
            Task { replyHandler(await MeetingRecorder.token(), nil) }
        case "meetingTranscribe":
            Task { replyHandler(await MeetingRecorder.transcribe(id: p["id"] as? String ?? "", speakers: p["speakers"] as? Int, language: p["language"] as? String ?? "",
                                                                refs: p["refs"] as? [String] ?? [], keyterms: p["keyterms"] as? [String] ?? [], names: p["names"] as? Bool ?? true), nil) }
        case "voiceSampleSave":
            let ranges = (p["ranges"] as? [[Any]] ?? []).map { $0.compactMap { ($0 as? NSNumber)?.doubleValue } }
            replyHandler(MeetingRecorder.saveVoiceSample(voice: p["voice"] as? String ?? "", meeting: p["meeting"] as? String ?? "", ranges: ranges), nil)
        case "voiceSampleGet":
            replyHandler(MeetingRecorder.voiceSample(voice: p["voice"] as? String ?? ""), nil)
        case "voiceSampleList":
            replyHandler(MeetingRecorder.voiceSamples(), nil)
        case "voiceSampleDelete":
            MeetingRecorder.deleteVoiceSample(voice: p["voice"] as? String ?? ""); replyHandler(true, nil)
        case "meetingAudio":
            replyHandler(MeetingRecorder.clip(id: p["id"] as? String ?? "", start: p["start"] as? Double ?? 0, end: p["end"] as? Double ?? 0), nil)
        case "directorySearch":
            Task { @MainActor in replyHandler(await BarryMonitor.shared.directory(p["q"] as? String ?? ""), nil) }
        case "shareSend":
            Task { @MainActor in replyHandler(await BarryMonitor.shared.shareSend(p["share"] as? [String: Any] ?? [:]), nil) }
        case "shareInbox":
            Task { @MainActor in replyHandler(await BarryMonitor.shared.shareInbox(), nil) }
        case "meetingDelete":
            MeetingRecorder.delete(id: p["id"] as? String ?? ""); replyHandler(true, nil)

        case "listModels", "testProvider":
            let prov = p["provider"] as? String ?? ""
            Task { @MainActor in
                do {
                    let req = try Providers.modelsRequest(prov, baseURL: Providers.barryBase(p))
                    let (data, resp) = try await URLSession.shared.data(for: req)
                    let status = (resp as? HTTPURLResponse)?.statusCode ?? 0
                    guard status == 200 else {
                        replyHandler(["ok": false, "message": Providers.errorMessage(String(decoding: data, as: UTF8.self), status: status)], nil)
                        return
                    }
                    let obj = try JSONSerialization.jsonObject(with: data) as? [String: Any]
                    let list = (obj?["data"] as? [[String: Any]] ?? []).map { m -> [String: Any] in
                        ["id": m["id"] as? String ?? "", "name": m["display_name"] as? String ?? m["id"] as? String ?? ""]
                    }
                    replyHandler(["ok": true, "models": list], nil)
                } catch let e as ProviderError {
                    replyHandler(["ok": false, "message": e.message, "code": e.code], nil)
                } catch {
                    replyHandler(["ok": false, "message": error.localizedDescription], nil)
                }
            }

        case "chat":
            let rid = p["requestId"] as? String ?? UUID().uuidString
            startChat(rid, p)
            replyHandler(rid, nil)

        case "cancel":
            if let rid = p["requestId"] as? String { streams[rid]?.cancel(); streams[rid] = nil }
            replyHandler(true, nil)

        case "pickFiles":
            let panel = NSOpenPanel()
            panel.allowsMultipleSelection = true
            panel.canChooseDirectories = false
            panel.message = p["message"] as? String ?? "Choose files"
            panel.beginSheetModal(for: window) { resp in
                guard resp == .OK else { replyHandler([], nil); return }
                let urls = panel.urls
                DispatchQueue.global(qos: .userInitiated).async {
                    let out = urls.map { FileText.describe($0) }
                    DispatchQueue.main.async { replyHandler(out, nil) }
                }
            }

        case "extractFile":
            let name = (p["name"] as? String ?? "file").replacingOccurrences(of: "/", with: "_")
            guard let b64 = p["base64"] as? String, let data = Data(base64Encoded: b64) else { replyHandler(nil, "no data"); return }
            DispatchQueue.global(qos: .userInitiated).async {
                let tmp = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + "-" + name)
                try? data.write(to: tmp)
                var out = FileText.describe(tmp)
                out["name"] = name
                try? FileManager.default.removeItem(at: tmp)
                DispatchQueue.main.async { replyHandler(out, nil) }
            }

        case "openExternal":
            if let s = p["url"] as? String, let u = URL(string: s), ["http", "https", "mailto"].contains(u.scheme ?? "") {
                NSWorkspace.shared.open(u)
            }
            replyHandler(true, nil)

        case "generateImage":
            let prompt = p["prompt"] as? String ?? ""
            let size = p["size"] as? String ?? "1024x1024"
            Task { @MainActor in
                do { replyHandler(try await Media.generateImage(prompt: prompt, size: size), nil) }
                catch let e as ProviderError { replyHandler(["ok": false, "message": e.message], nil) }
                catch { replyHandler(["ok": false, "message": error.localizedDescription], nil) }
            }

        case "saveFile":
            let name = (p["name"] as? String ?? "Barry file").replacingOccurrences(of: "/", with: "-")
            let panel = NSSavePanel()
            panel.nameFieldStringValue = name
            panel.canCreateDirectories = true
            panel.beginSheetModal(for: window) { resp in
                guard resp == .OK, let url = panel.url else { replyHandler(["ok": false, "cancelled": true], nil); return }
                if (p["format"] as? String ?? url.pathExtension).lowercased() == "pdf" {
                    HTMLToPDF.write(html: p["html"] as? String ?? "<pre>\(Files.xml(p["content"] as? String ?? ""))</pre>", to: url) { err in
                        if let err { replyHandler(["ok": false, "message": (err as? ProviderError)?.message ?? err.localizedDescription], nil) }
                        else { replyHandler(["ok": true, "path": url.path, "name": url.lastPathComponent], nil) }
                    }
                    return
                }
                do {
                    let sheets = (p["sheets"] as? [[String: Any]])?.map { ($0["name"] as? String ?? "", $0["rows"] as? [[Any]] ?? []) }
                    try Files.write(to: url, format: p["format"] as? String ?? url.pathExtension, text: p["content"] as? String ?? "",
                                    html: p["html"] as? String, rows: p["rows"] as? [[Any]], sheets: sheets)
                    replyHandler(["ok": true, "path": url.path, "name": url.lastPathComponent], nil)
                } catch { replyHandler(["ok": false, "message": error.localizedDescription], nil) }
            }

        // Tasks from Barry: a macOS notification, and the open-task count on the Dock icon.
        case "notify":
            let title = p["title"] as? String ?? "Barry", text = p["body"] as? String ?? ""
            let center = UNUserNotificationCenter.current()
            center.requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
                guard granted else { return }
                let c = UNMutableNotificationContent(); c.title = title; c.body = text; c.sound = .default
                center.add(UNNotificationRequest(identifier: UUID().uuidString, content: c, trigger: nil))
            }
            replyHandler(true, nil)

        case "setBadge":
            let n = (p["count"] as? Int) ?? Int(p["count"] as? Double ?? 0)
            NSApp.dockTile.badgeLabel = n > 0 ? String(n) : nil
            replyHandler(true, nil)

        case "openPath":
            if let path = p["path"] as? String {
                let u = URL(fileURLWithPath: path)
                if p["reveal"] as? Bool == true { NSWorkspace.shared.activateFileViewerSelecting([u]) } else { NSWorkspace.shared.open(u) }
            }
            replyHandler(true, nil)

        case "monitorStatus":
            replyHandler(BarryMonitor.shared.status(), nil)

        case "monitorSetup":
            BarryMonitor.shared.configure(hubUrl: p["hubUrl"] as? String ?? "", orgCode: p["orgCode"] as? String ?? "", username: p["username"] as? String ?? "")
            replyHandler(BarryMonitor.shared.status(), nil)

        case "monitorSetEnabled":
            BarryMonitor.shared.setEnabled(p["enabled"] as? Bool ?? true)
            replyHandler(BarryMonitor.shared.status(), nil)

        case "monitorPause":
            BarryMonitor.shared.pause(minutes: p["minutes"] as? Int ?? 60)
            replyHandler(BarryMonitor.shared.status(), nil)

        case "monitorSsoStart":
            Task { @MainActor in replyHandler(await BarryMonitor.shared.ssoStart(), nil) }

        case "monitorProviderSignIn":
            Task { @MainActor in replyHandler(await BarryMonitor.shared.providerSignIn(p["provider"] as? String ?? ""), nil) }

        case "monitorSsoCancel":
            BarryMonitor.shared.ssoCancel()
            replyHandler(true, nil)

        case "monitorSignOut":
            BarryMonitor.shared.signOut()
            replyHandler(BarryMonitor.shared.status(), nil)

        case "monitorProfileGet":
            Task { @MainActor in replyHandler(await BarryMonitor.shared.profileGet(), nil) }

        case "monitorProfileSave":
            Task { @MainActor in replyHandler(await BarryMonitor.shared.profileSave(p["profile"] as? [String: Any] ?? [:]), nil) }

        case "monitorOnboarded":
            BarryMonitor.shared.finishOnboarding()
            replyHandler(true, nil)

        case "monitorToday":
            replyHandler(BarryMonitor.shared.today(), nil)
        case "monitorPatterns":
            DispatchQueue.global(qos: .utility).async {
                let r = BarryMonitor.shared.patterns()
                DispatchQueue.main.async { replyHandler(r, nil) }
            }

        case "monitorAllowAccessibility":
            BarryMonitor.shared.requestAccessibility()
            replyHandler(true, nil)

        case "monitorOpenLog":
            NSWorkspace.shared.activateFileViewerSelecting([MonitorFiles.logs])
            replyHandler(true, nil)

        case "mcpConnect":
            let id = p["id"] as? String ?? "", url = (p["url"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            let auth = p["auth"] as? String ?? "none"
            let overrides = p["oauth"] as? [String: String] ?? [:]
            Task { @MainActor in
                do {
                    guard let u = URL(string: url), ["http", "https"].contains(u.scheme ?? "") else { throw ProviderError(message: "Enter a full https:// server address.", code: "bad_url") }
                    if auth == "token" {
                        let tok = (p["token"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
                        if !tok.isEmpty { MCPAuth.store(id, ["type": "token", "access_token": tok]) }
                    } else if auth == "oauth" {
                        try await MCPAuth.signIn(id: id, server: u, overrides: overrides)
                        NSApp.activate(ignoringOtherApps: true)
                    }
                    MCPClient.sessions[url] = nil
                    let tools = try await MCPClient.listTools(url: url, token: auth == "none" ? nil : await MCPAuth.token(id, auth: auth))
                    replyHandler(["ok": true, "tools": tools], nil)
                } catch let e as ProviderError { replyHandler(["ok": false, "message": e.message, "code": e.code], nil) }
                catch { replyHandler(["ok": false, "message": error.localizedDescription], nil) }
            }

        case "builtinStatus":
            replyHandler(Builtin.clientStatus(), nil)

        case "builtinConnect":
            let id = p["id"] as? String ?? ""
            Task { @MainActor in
                do {
                    guard Builtin.connectors.contains(id) else { throw ProviderError(message: "Unknown connector.", code: "bad_id") }
                    if let c = p["client"] as? [String: String], !(c["client_id"] ?? "").trimmingCharacters(in: .whitespaces).isEmpty {
                        Builtin.setClient(Builtin.provider(id), c)
                    }
                    try await Builtin.signIn(id)
                    NSApp.activate(ignoringOtherApps: true)
                    let who = (try? await Builtin.whoAmI(id)) ?? ""
                    replyHandler(["ok": true, "tools": Builtin.toolList(id), "account": who], nil)
                } catch let e as ProviderError { NSApp.activate(ignoringOtherApps: true); replyHandler(["ok": false, "message": e.message, "code": e.code], nil) }
                catch { replyHandler(["ok": false, "message": error.localizedDescription], nil) }
            }

        case "googleConnect":
            let services = p["services"] as? [String] ?? []
            Task { @MainActor in
                do {
                    if let c = p["client"] as? [String: String], !(c["client_id"] ?? "").trimmingCharacters(in: .whitespaces).isEmpty { Builtin.setClient("google", c) }
                    let r = try await Builtin.googleConnect(services)
                    NSApp.activate(ignoringOtherApps: true)
                    replyHandler(["ok": true, "account": r.account, "tools": r.tools, "denied": r.denied, "services": Builtin.googleServices()], nil)
                } catch let e as ProviderError { NSApp.activate(ignoringOtherApps: true); replyHandler(["ok": false, "message": e.message, "code": e.code], nil) }
                catch { replyHandler(["ok": false, "message": error.localizedDescription], nil) }
            }

        case "cwStatus":
            replyHandler(ConnectWise.status(), nil)

        case "cwSave":
            // Checks the keys before keeping them, so a typo never leaves a broken connector behind.
            let f = (p["fields"] as? [String: Any] ?? [:]).compactMapValues { $0 as? String }
            Task { @MainActor in
                var merged = ConnectWise.stored()
                for (k, v) in f { let t = v.trimmingCharacters(in: .whitespacesAndNewlines); if k == "private_key" && t.isEmpty { continue }; merged[k] = t }
                let clientId = (merged["client_id"] ?? "").isEmpty ? (ConnectWise.bundledClientId ?? "") : merged["client_id"]!
                let c = ConnectWise.Creds(site: merged["site"] ?? "", company: merged["company"] ?? "", publicKey: merged["public_key"] ?? "",
                                          privateKey: merged["private_key"] ?? "", clientId: clientId)
                guard !c.site.isEmpty, !c.company.isEmpty, !c.publicKey.isEmpty, !c.privateKey.isEmpty else {
                    replyHandler(["ok": false, "message": "Fill in the site, company ID, public key and private key."], nil); return
                }
                do {
                    let who = try await ConnectWise.test(c)
                    ConnectWise.save(f)
                    replyHandler(["ok": true, "account": who, "tools": Builtin.toolList("connectwise")], nil)
                } catch let e as ProviderError { replyHandler(["ok": false, "message": e.message, "code": e.code], nil) }
                catch { replyHandler(["ok": false, "message": error.localizedDescription], nil) }
            }

        case "cwClear":
            ConnectWise.clear()
            replyHandler(true, nil)

        case "builtinTools":
            replyHandler(["ok": true, "tools": Builtin.toolList(p["id"] as? String ?? "")], nil)

        case "builtinForgetClient":
            if let prov = p["provider"] as? String { Keychain.delete(Builtin.clientAccount(prov)) }
            replyHandler(true, nil)

        case "mcpTools":
            let id = p["id"] as? String ?? "", auth = p["auth"] as? String ?? "none"
            let url = auth == "google" ? (Builtin.googleMCP[id] ?? "") : p["url"] as? String ?? ""
            let tokenId = auth == "google" ? Builtin.googleTokenId : id
            Task { @MainActor in
                do { replyHandler(["ok": true, "tools": try await MCPClient.listTools(url: url, token: auth == "none" ? nil : await MCPAuth.token(tokenId, auth: auth))], nil) }
                catch let e as ProviderError { replyHandler(["ok": false, "message": e.message, "code": e.code], nil) }
                catch { replyHandler(["ok": false, "message": error.localizedDescription], nil) }
            }

        case "mcpDisconnect":
            if let id = p["id"] as? String {
                if p["auth"] as? String == "google" { Builtin.googleDisconnect(id) } else { Keychain.delete(MCPAuth.account(id)) }
            }
            if let url = p["url"] as? String { MCPClient.sessions[url] = nil }
            replyHandler(true, nil)

        case "pickIcon":
            let panel = NSOpenPanel()
            panel.allowedContentTypes = [.png]
            panel.allowsMultipleSelection = false
            panel.beginSheetModal(for: window) { resp in
                guard resp == .OK, let u = panel.url, let d = try? Data(contentsOf: u) else { replyHandler(nil, nil); return }
                guard d.count <= 10 * 1024 else { replyHandler(["error": "That PNG is \(d.count / 1024) KB. Icons must be 10 KB or smaller."], nil); return }
                replyHandler(["dataURL": "data:image/png;base64," + d.base64EncodedString()], nil)
            }

        case "feedCall":
            let url = (p["url"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            let tool = p["tool"] as? String ?? ""
            let args = p["args"] as? [String: Any] ?? [:]
            Task { @MainActor in
                do { replyHandler(["ok": true, "text": try await MCPClient.call(url: url, token: Keychain.get("feed"), tool: tool, args: args)], nil) }
                catch let e as ProviderError { replyHandler(["ok": false, "message": e.message, "code": e.code], nil) }
                catch { replyHandler(["ok": false, "message": error.localizedDescription], nil) }
            }

        case "copy":
            NSPasteboard.general.clearContents()
            NSPasteboard.general.setString(p["text"] as? String ?? "", forType: .string)
            replyHandler(true, nil)

        default:
            replyHandler(nil, "unknown message \(type)")
        }
    }

    var emitHook: (([String: Any]) -> Void)?

    func startChat(_ rid: String, _ p: [String: Any]) {
        let task = Task { [weak self] in
            guard let self else { return }
            await self.runChat(rid, p)
            await MainActor.run { self.streams[rid] = nil }
        }
        streams[rid] = task
    }

    func runChat(_ rid: String, _ p: [String: Any]) async {
        let provider = p["provider"] as? String ?? "openai"
        let model = p["model"] as? String ?? ""
        var system = p["system"] as? String ?? ""
        let messages = p["messages"] as? [[String: Any]] ?? []
        let think = p["think"] as? String ?? "off"
        let base = Providers.barryBase(p)
        let search = p["search"] as? Bool ?? false
        let requested = provider == "barry" ? [] : (p["mcp"] as? [[String: Any]] ?? [])
        let mcpReq = requested.filter { ($0["auth"] as? String) != "builtin" }
        // Barry's own connectors (Gmail, Outlook, …) run here as local tools.
        let local = requested.filter { ($0["auth"] as? String) == "builtin" }.flatMap { Builtin.tools($0["id"] as? String ?? "") }
        let workTools = !local.isEmpty || mcpReq.contains { ["google", "oauth"].contains($0["auth"] as? String ?? "") }
        if workTools {
            let f = DateFormatter(); f.dateFormat = "EEEE d MMMM yyyy, HH:mm"
            system += (system.isEmpty ? "" : "\n\n") + "Current date and time: \(f.string(from: Date())) (\(TimeZone.current.identifier)). The connected work tools act as the user with their own account. Prefer saving emails as drafts. Only send or forward email, post messages, delete or trash anything, share files, change calendar events, or create or change records when the user clearly asks for that action."
        }
        let useResponses = provider == "openai" && ((Providers.effort(think) != "low" && Providers.openAIReasoning(model)) || search || !mcpReq.isEmpty)
        do {
            var mcp: [[String: String]] = []
            for m in mcpReq {
                let id = m["id"] as? String ?? "", auth = m["auth"] as? String ?? "none"
                // Google services: fixed googleapis.com address and the shared Google sign-in.
                if auth == "google" && Builtin.googleMCP[id] == nil { continue }
                let url = auth == "google" ? Builtin.googleMCP[id]! : m["url"] as? String ?? ""
                var entry = ["name": m["name"] as? String ?? id, "url": url]
                if auth != "none", let t = await MCPAuth.token(auth == "google" ? Builtin.googleTokenId : id, auth: auth) { entry["token"] = t }
                mcp.append(entry)
            }
            try await stream(rid, provider: provider, model: model, system: system, messages: messages,
                             base: base, responsesAPI: useResponses, think: think, summary: true, search: search, mcp: mcp, local: local)
        } catch let e as ProviderError {
            emit(rid, ["type": "error", "message": e.message, "code": e.code])
        } catch {
            if Task.isCancelled { emit(rid, ["type": "done", "cancelled": true]) }
            else { emit(rid, ["type": "error", "message": error.localizedDescription]) }
        }
    }

    final class StreamState {
        var responsesAPI: Bool, summary: Bool
        var emitted = false
        var lastChar: Character = "\n"
        init(responsesAPI: Bool, summary: Bool) { self.responsesAPI = responsesAPI; self.summary = summary }
    }

    struct ToolCall { var id: String; var name: String; var args: [String: Any]; var raw: String }

    struct RoundResult {
        var blocks: [[String: Any]] = []   // Anthropic assistant content, echoed back for the next round
        var stopReason: String?
        var calls: [ToolCall] = []
        var text = ""
        var responseId: String?
    }

    /// Streams a reply. When the model calls one of Barry's local tools, runs it and continues the
    /// conversation with the result (up to 20 rounds), all inside one visible assistant message.
    func stream(_ rid: String, provider: String, model: String, system: String,
                messages: [[String: Any]], base: String?, responsesAPI: Bool, think: String, summary: Bool, search: Bool = false,
                mcp: [[String: String]] = [], local: [LocalTool] = []) async throws {
        let st = StreamState(responsesAPI: responsesAPI, summary: summary)
        var msgs = messages
        var prevId: String? = nil
        var followUp: [[String: Any]]? = nil
        let byName = Dictionary(local.map { ($0.name, $0) }, uniquingKeysWith: { a, _ in a })
        for round in 0..<20 {
            if Task.isCancelled { break }
            if round > 0 && st.emitted && st.lastChar != "\n" { emit(rid, ["type": "delta", "text": "\n\n"]); st.lastChar = "\n" }
            let r = try await streamRound(rid, provider: provider, model: model, system: system, messages: followUp ?? msgs, base: base,
                                          think: think, search: search, mcp: mcp, local: local, previousResponseId: prevId, st: st)
            if Task.isCancelled { break }
            if provider == "anthropic" {
                if r.stopReason == "pause_turn" { msgs.append(["role": "assistant", "content": r.blocks]); continue }
                guard r.stopReason == "tool_use", !r.calls.isEmpty else { break }
                msgs.append(["role": "assistant", "content": r.blocks])
                var results: [[String: Any]] = []
                for c in r.calls {
                    let (out, err) = await runLocal(rid, byName[c.name], c.args)
                    results.append(["type": "tool_result", "tool_use_id": c.id, "content": out, "is_error": err])
                }
                msgs.append(["role": "user", "content": results])
            } else if st.responsesAPI {
                guard !r.calls.isEmpty, let id = r.responseId else { break }
                var outs: [[String: Any]] = []
                for c in r.calls {
                    let (out, _) = await runLocal(rid, byName[c.name], c.args)
                    outs.append(["type": "function_call_output", "call_id": c.id, "output": out])
                }
                prevId = id; followUp = outs
            } else {
                guard !r.calls.isEmpty else { break }
                msgs.append(["role": "assistant", "content": r.text.isEmpty ? NSNull() : r.text,
                             "tool_calls": r.calls.map { ["id": $0.id, "type": "function", "function": ["name": $0.name, "arguments": $0.raw.isEmpty ? "{}" : $0.raw]] }])
                for c in r.calls {
                    let (out, _) = await runLocal(rid, byName[c.name], c.args)
                    msgs.append(["role": "tool", "tool_call_id": c.id, "content": out])
                }
            }
        }
        emit(rid, ["type": "done", "cancelled": Task.isCancelled])
    }

    func runLocal(_ rid: String, _ tool: LocalTool?, _ args: [String: Any]) async -> (String, Bool) {
        guard let t = tool else { return ("That tool isn't available in this chat.", true) }
        emit(rid, ["type": "tool", "server": t.connector, "name": t.name])
        do {
            let out = try await Builtin.run(t, args)
            emit(rid, ["type": "tool_done", "error": false])
            return (out, false)
        } catch let e as ProviderError {
            emit(rid, ["type": "tool_done", "error": true])
            return ("Error: \(e.message)", true)
        } catch {
            emit(rid, ["type": "tool_done", "error": true])
            return ("Error: \(error.localizedDescription)", true)
        }
    }

    static func dropNulls(_ d: [String: Any]) -> [String: Any] { d.filter { !($0.value is NSNull) } }

    func streamRound(_ rid: String, provider: String, model: String, system: String, messages: [[String: Any]], base: String?,
                     think: String, search: Bool, mcp: [[String: String]], local: [LocalTool], previousResponseId: String?, st: StreamState) async throws -> RoundResult {
        let req = try Providers.chatRequest(provider: provider, model: model, system: system, messages: messages,
                                            baseURL: base, responsesAPI: st.responsesAPI, think: think, reasoningSummary: st.summary,
                                            search: provider == "barry" ? false : search, mcp: provider == "barry" ? [] : mcp,
                                            local: local, previousResponseId: previousResponseId)
        let (bytes, resp) = try await URLSession.shared.bytes(for: req)
        let status = (resp as? HTTPURLResponse)?.statusCode ?? 0
        if status != 200 {
            var body = ""
            for try await line in bytes.lines { body += line; if body.count > 6000 { break } }
            let msg = Providers.errorMessage(body, status: status)
            let low = msg.lowercased()
            // Reasoning summaries need a verified OpenAI org; keep thinking, drop the summary.
            if st.responsesAPI, st.summary, low.contains("summar") || low.contains("verif") {
                st.summary = false
                return try await streamRound(rid, provider: provider, model: model, system: system, messages: messages, base: base,
                                             think: think, search: search, mcp: mcp, local: local, previousResponseId: previousResponseId, st: st)
            }
            // Some OpenAI models (e.g. "pro" tiers) only exist on the Responses API.
            if provider != "anthropic", !st.responsesAPI, low.contains("responses") || low.contains("not a chat model") {
                st.responsesAPI = true
                return try await streamRound(rid, provider: provider, model: model, system: system, messages: messages, base: base,
                                             think: think, search: search, mcp: mcp, local: local, previousResponseId: previousResponseId, st: st)
            }
            throw ProviderError(message: msg, code: "http_\(status)")
        }

        var res = RoundResult()
        var text = "", thought = ""
        var lastFlush = Date()
        func flush(force: Bool = false) {
            if text.isEmpty && thought.isEmpty { return }
            if force || Date().timeIntervalSince(lastFlush) > 0.035 {
                if !thought.isEmpty { emit(rid, ["type": "thinking", "text": thought]); thought = "" }
                if !text.isEmpty { emit(rid, ["type": "delta", "text": text]); st.emitted = true; st.lastChar = text.last ?? st.lastChar; text = "" }
                lastFlush = Date()
            }
        }

        var blocks: [Int: [String: Any]] = [:]
        var blockKinds: [Int: String] = [:]
        var toolInputs: [Int: String] = [:]
        var ccCalls: [Int: ToolCall] = [:]
        func sources(_ items: [[String: Any]]) {
            let list = items.compactMap { i -> [String: String]? in
                guard let u = i["url"] as? String else { return nil }
                return ["url": u, "title": (i["title"] as? String) ?? u]
            }
            if !list.isEmpty { flush(force: true); emit(rid, ["type": "sources", "items": list]) }
        }

        for try await line in bytes.lines {
            if Task.isCancelled { break }
            guard line.hasPrefix("data:") else { continue }
            let payload = line.dropFirst(5).trimmingCharacters(in: .whitespaces)
            if payload == "[DONE]" { break }
            guard let obj = try? JSONSerialization.jsonObject(with: Data(payload.utf8)) as? [String: Any] else { continue }
            let type = obj["type"] as? String ?? ""
            if let err = obj["error"] as? [String: Any] {
                flush(force: true)
                throw ProviderError(message: err["message"] as? String ?? "Stream error", code: "stream_error")
            }
            if provider == "anthropic" {
                let idx = obj["index"] as? Int ?? -1
                if type == "content_block_delta", let d = obj["delta"] as? [String: Any] {
                    switch d["type"] as? String ?? "" {
                    case "text_delta":
                        let t = d["text"] as? String ?? ""
                        text += t; res.text += t
                        let prevtext = (blocks[idx]?["text"] as? String) ?? ""; blocks[idx]?["text"] = prevtext + t
                    case "thinking_delta":
                        let t = d["thinking"] as? String ?? ""
                        thought += t
                        let prevthinking = (blocks[idx]?["thinking"] as? String) ?? ""; blocks[idx]?["thinking"] = prevthinking + t
                    case "signature_delta":
                        blocks[idx]?["signature"] = d["signature"] as? String ?? ""
                    case "input_json_delta":
                        toolInputs[idx, default: ""] += d["partial_json"] as? String ?? ""
                    case "citations_delta":
                        if let c = d["citation"] as? [String: Any] {
                            sources([c])
                            var arr = blocks[idx]?["citations"] as? [Any] ?? []
                            arr.append(c); blocks[idx]?["citations"] = arr
                        }
                    default: break
                    }
                } else if type == "content_block_start", let b = obj["content_block"] as? [String: Any] {
                    blocks[idx] = AppDelegate.dropNulls(b)
                    let bt = b["type"] as? String ?? ""
                    blockKinds[idx] = bt == "server_tool_use" ? "tool:\(b["name"] as? String ?? "")" : bt
                    if bt == "thinking" { emit(rid, ["type": "thinking_start"]) }
                    else if bt == "server_tool_use", b["name"] as? String == "web_search" {
                        flush(force: true); emit(rid, ["type": "search_start"])
                        if let inp = b["input"] as? [String: Any], let q = inp["query"] as? String, !q.isEmpty { emit(rid, ["type": "search", "query": q]); blockKinds[idx] = "tool:web_search:done" }
                    }
                    else if bt == "web_search_tool_result", let items = b["content"] as? [[String: Any]] { sources(items) }
                    else if bt == "mcp_tool_use" { flush(force: true); emit(rid, ["type": "tool", "server": b["server_name"] as? String ?? "", "name": b["name"] as? String ?? ""]) }
                    else if bt == "mcp_tool_result" { emit(rid, ["type": "tool_done", "error": b["is_error"] as? Bool ?? false]) }
                } else if type == "content_block_stop" {
                    if let raw = toolInputs[idx], var b = blocks[idx] {
                        let parsed = raw.isEmpty ? [String: Any]() : ((try? JSONSerialization.jsonObject(with: Data(raw.utf8)) as? [String: Any]) ?? [:])
                        b["input"] = parsed; blocks[idx] = b
                        if blockKinds[idx] == "tool:web_search", let q = parsed["query"] as? String {
                            flush(force: true); emit(rid, ["type": "search", "query": q])
                        }
                    }
                    if let b = blocks[idx], b["type"] as? String == "tool_use" {
                        res.calls.append(ToolCall(id: b["id"] as? String ?? "", name: b["name"] as? String ?? "", args: b["input"] as? [String: Any] ?? [:], raw: toolInputs[idx] ?? ""))
                    }
                } else if type == "message_delta", let d = obj["delta"] as? [String: Any], let stop = d["stop_reason"] as? String {
                    res.stopReason = stop
                    if stop != "tool_use" && stop != "pause_turn" { emit(rid, ["type": "meta", "stopReason": stop]) }
                }
            } else if st.responsesAPI {
                if type == "response.created" || type == "response.completed", let r = obj["response"] as? [String: Any], let id = r["id"] as? String { res.responseId = id }
                if type == "response.output_text.delta", let t = obj["delta"] as? String { text += t; res.text += t }
                else if type == "response.reasoning_summary_text.delta", let t = obj["delta"] as? String { thought += t }
                else if type == "response.reasoning_summary_part.added", !thought.isEmpty { thought += "\n\n" }
                else if type == "response.output_item.done", let it = obj["item"] as? [String: Any], it["type"] as? String == "function_call" {
                    let raw = it["arguments"] as? String ?? ""
                    let args = (try? JSONSerialization.jsonObject(with: Data(raw.utf8)) as? [String: Any]) ?? [:]
                    res.calls.append(ToolCall(id: it["call_id"] as? String ?? "", name: it["name"] as? String ?? "", args: args, raw: raw))
                }
                else if type == "response.output_item.added", let it = obj["item"] as? [String: Any], it["type"] as? String == "mcp_call" {
                    flush(force: true); emit(rid, ["type": "tool", "server": it["server_label"] as? String ?? "", "name": it["name"] as? String ?? ""])
                } else if type == "response.output_item.done", let it = obj["item"] as? [String: Any], it["type"] as? String == "mcp_call" {
                    emit(rid, ["type": "tool_done", "error": it["error"] != nil && !(it["error"] is NSNull)])
                } else if type == "response.output_item.added", let it = obj["item"] as? [String: Any], it["type"] as? String == "web_search_call" {
                    flush(force: true); emit(rid, ["type": "search_start"])
                } else if type == "response.output_item.done", let it = obj["item"] as? [String: Any], it["type"] as? String == "web_search_call" {
                    if let a = it["action"] as? [String: Any] {
                        if let q = a["query"] as? String { flush(force: true); emit(rid, ["type": "search", "query": q]) }
                        if let srcs = a["sources"] as? [[String: Any]] { sources(srcs) }
                    }
                } else if type == "response.output_text.annotation.added", let a = obj["annotation"] as? [String: Any], a["type"] as? String == "url_citation" {
                    sources([a])
                }
                else if type == "response.failed", let r = obj["response"] as? [String: Any], let e = r["error"] as? [String: Any] {
                    throw ProviderError(message: e["message"] as? String ?? "Request failed", code: "stream_error")
                }
            } else if let choices = obj["choices"] as? [[String: Any]], let d = choices.first?["delta"] as? [String: Any] {
                if let t = d["content"] as? String { text += t; res.text += t }
                for tc in d["tool_calls"] as? [[String: Any]] ?? [] {
                    let i = tc["index"] as? Int ?? 0
                    var cur = ccCalls[i] ?? ToolCall(id: "", name: "", args: [:], raw: "")
                    if let id = tc["id"] as? String { cur.id = id }
                    if let f = tc["function"] as? [String: Any] {
                        if let n = f["name"] as? String { cur.name += n }
                        if let a = f["arguments"] as? String { cur.raw += a }
                    }
                    ccCalls[i] = cur
                }
            }
            flush()
        }
        flush(force: true)
        res.blocks = blocks.keys.sorted().compactMap { blocks[$0] }.filter { !($0["type"] as? String == "text" && (($0["text"] as? String) ?? "").isEmpty) }
        if !ccCalls.isEmpty {
            res.calls = ccCalls.keys.sorted().compactMap { k -> ToolCall? in
                guard var c = ccCalls[k] else { return nil }
                c.args = (try? JSONSerialization.jsonObject(with: Data(c.raw.utf8)) as? [String: Any]) ?? [:]
                return c
            }
        }
        return res
    }

    // MARK: Navigation — keep the app on its own page, send links to the browser

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = action.request.url, ["http", "https", "mailto"].contains(url.scheme ?? "") {
            NSWorkspace.shared.open(url)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url { NSWorkspace.shared.open(url) }
        return nil
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = NSAlert()
        a.messageText = message
        a.addButton(withTitle: "OK")
        a.addButton(withTitle: "Cancel")
        a.beginSheetModal(for: window) { completionHandler($0 == .alertFirstButtonReturn) }
    }

    // Calls with Barry – Task Agent: allow the microphone for the app's own page, never the camera.
    @available(macOS 12.0, *)
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo,
                 type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(type == .microphone && frame.isMainFrame ? .grant : .deny)
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = NSAlert()
        a.messageText = message
        a.beginSheetModal(for: window) { _ in completionHandler() }
    }
}

// MARK: - Self test (barry --selftest): exercises the real provider path headlessly.

func runSelfTest() {
    let sema = DispatchSemaphore(value: 0)
    Task {
        for (prov, model) in [("openai", "gpt-5.4-mini"), ("anthropic", "claude-haiku-5-5")] {
            do {
                let req = try Providers.chatRequest(provider: prov, model: model, system: "Reply in five words or fewer.",
                                                    messages: [["role": "user", "content": "Say hello to Barry."]], baseURL: nil)
                let (bytes, resp) = try await URLSession.shared.bytes(for: req)
                var text = ""
                for try await line in bytes.lines where line.hasPrefix("data:") {
                    let payload = line.dropFirst(5).trimmingCharacters(in: .whitespaces)
                    guard let obj = try? JSONSerialization.jsonObject(with: Data(payload.utf8)) as? [String: Any] else { continue }
                    if let d = obj["delta"] as? [String: Any], let t = d["text"] as? String { text += t }
                    if let c = obj["choices"] as? [[String: Any]], let d = c.first?["delta"] as? [String: Any], let t = d["content"] as? String { text += t }
                }
                print("[\(prov)] HTTP \((resp as? HTTPURLResponse)?.statusCode ?? 0) → \(text)")
            } catch let e as ProviderError {
                print("[\(prov)] error: \(e.message)")
            } catch {
                print("[\(prov)] error: \(error)")
            }
        }
        for (prov, model) in [("anthropic", "claude-sonnet-5-5"), ("openai", "gpt-5.5")] {
            for summary in [true, false] {
                do {
                    let req = try Providers.chatRequest(provider: prov, model: model, system: "",
                        messages: [["role": "user", "content": "How many ways can you tile a 3x10 rectangle with 1x2 dominoes, and how many of those tilings are symmetric under 180-degree rotation? Give just the two numbers."]],
                        baseURL: nil, responsesAPI: prov == "openai", think: "deep", reasoningSummary: summary)
                    let (bytes, resp) = try await URLSession.shared.bytes(for: req)
                    var thought = 0, text = "", body = ""
                    for try await line in bytes.lines {
                        body += line.prefix(300)
                        guard line.hasPrefix("data:") else { continue }
                        let payload = line.dropFirst(5).trimmingCharacters(in: .whitespaces)
                        guard let obj = try? JSONSerialization.jsonObject(with: Data(payload.utf8)) as? [String: Any] else { continue }
                        let type = obj["type"] as? String ?? ""
                        if ProcessInfo.processInfo.environment["BARRY_DEBUG"] != nil, !type.contains("output_text.delta"), type != "content_block_delta" || payload.contains("thinking") {
                            print("   · \(payload.prefix(220))")
                        }
                        if let d = obj["delta"] as? [String: Any] { if let t = d["thinking"] as? String { thought += t.count }; if let t = d["text"] as? String { text += t } }
                        if type == "response.reasoning_summary_text.delta", let t = obj["delta"] as? String { thought += t.count }
                        if type == "response.output_text.delta", let t = obj["delta"] as? String { text += t }
                    }
                    let st = (resp as? HTTPURLResponse)?.statusCode ?? 0
                    print("[think \(prov) summary=\(summary)] HTTP \(st) thinking chars=\(thought) answer=\(text.prefix(60))" + (st == 200 ? "" : " body=\(body.prefix(300))"))
                    if st == 200 { break }
                } catch { print("[think \(prov)] error \(error)") }
            }
        }
        do {
            _ = try Providers.chatRequest(provider: "barry", model: "barry-company", system: "", messages: [], baseURL: nil)
        } catch let e as ProviderError { print("[barry] \(e.code): \(e.message)") } catch {}
        sema.signal()
    }
    sema.wait()
}

if CommandLine.arguments.contains("--selftest-mcp") {
    let sema = DispatchSemaphore(value: 0)
    Task {
        let url = "https://mcp.deepwiki.com/mcp"
        do {
            let tools = try await MCPClient.listTools(url: url, token: nil)
            print("[mcp] tools/list ok: \(tools.compactMap { $0["name"] as? String })")
        } catch let e as ProviderError { print("[mcp] tools/list error: \(e.message)") } catch { print("[mcp] error \(error)") }
        for (prov, model) in (ProcessInfo.processInfo.environment["BARRY_MCP_URLS"] == nil ? [("anthropic", "claude-sonnet-5-5"), ("openai", "gpt-5.5")] : []) {
            do {
                let req = try Providers.chatRequest(provider: prov, model: model, system: "Be brief.",
                    messages: [["role": "user", "content": "Use the deepwiki tools to tell me in one sentence what the chartjs/Chart.js repository is."]],
                    baseURL: nil, responsesAPI: prov == "openai", mcp: [["name": "deepwiki", "url": url]])
                let (bytes, resp) = try await URLSession.shared.bytes(for: req)
                var text = "", tools: [String] = [], body = ""
                for try await line in bytes.lines {
                    body += line.prefix(240)
                    guard line.hasPrefix("data:"), let o = try? JSONSerialization.jsonObject(with: Data(line.dropFirst(5).trimmingCharacters(in: .whitespaces).utf8)) as? [String: Any] else { continue }
                    if let b = o["content_block"] as? [String: Any], b["type"] as? String == "mcp_tool_use" { tools.append(b["name"] as? String ?? "?") }
                    if let it = o["item"] as? [String: Any], it["type"] as? String == "mcp_call", o["type"] as? String == "response.output_item.added" { tools.append(it["name"] as? String ?? "?") }
                    if let d = o["delta"] as? [String: Any], let t = d["text"] as? String { text += t }
                    if o["type"] as? String == "response.output_text.delta", let t = o["delta"] as? String { text += t }
                }
                let st = (resp as? HTTPURLResponse)?.statusCode ?? 0
                print("[mcp chat \(prov)] HTTP \(st) tools=\(tools) answer=\(text.prefix(140).replacingOccurrences(of: "\n", with: " "))")
                if st != 200 { print("   body: \(body.prefix(500))") }
            } catch { print("[mcp chat \(prov)] error \(error)") }
        }
        // OAuth discovery only (no browser, no registration)
        let servers = (ProcessInfo.processInfo.environment["BARRY_MCP_URLS"] ?? "https://mcp.notion.com/mcp,https://mcp.linear.app/mcp").split(separator: ",").map(String.init)
        for server in servers {
            do { let d = try await MCPAuth.discover(URL(string: server)!, overrides: [:]); print("[oauth discover] \(server) → auth=\(d.auth.host ?? "") token=\(d.token.host ?? "") register=\(d.register != nil) scopes=\(d.scopes.prefix(4))") }
            catch let e as ProviderError { print("[oauth discover] \(server) error: \(e.message)") } catch { print("[oauth discover] \(server) error \(error)") }
        }
        sema.signal()
    }
    sema.wait()
    exit(0)
}

if CommandLine.arguments.contains("--selftest-tools") {
    let sema = DispatchSemaphore(value: 0)
    Task {
        for (prov, model) in [("anthropic", "claude-sonnet-5-5"), ("openai", "gpt-5.5")] {
            do {
                let req = try Providers.chatRequest(provider: prov, model: model, system: "Be brief.",
                    messages: [["role": "user", "content": "Search the web: what is the latest stable version of Chart.js? One line, cite the source."]],
                    baseURL: nil, responsesAPI: prov == "openai", think: "off", search: true)
                let (bytes, resp) = try await URLSession.shared.bytes(for: req)
                var types = Set<String>(), text = "", urls = Set<String>(), body = ""
                for try await line in bytes.lines {
                    body += line.prefix(200)
                    guard line.hasPrefix("data:"), let o = try? JSONSerialization.jsonObject(with: Data(line.dropFirst(5).trimmingCharacters(in: .whitespaces).utf8)) as? [String: Any] else { continue }
                    let t = o["type"] as? String ?? ""
                    if let b = o["content_block"] as? [String: Any] { types.insert("block:" + (b["type"] as? String ?? "")) } else { types.insert(t) }
                    if let d = o["delta"] as? [String: Any], let s = d["text"] as? String { text += s }
                    if t == "response.output_text.delta", let s = o["delta"] as? String { text += s }
                    if let a = o["annotation"] as? [String: Any], let u = a["url"] as? String { urls.insert(u) }
                    if let d = o["delta"] as? [String: Any], let c = d["citation"] as? [String: Any], let u = c["url"] as? String { urls.insert(u) }
                }
                let st = (resp as? HTTPURLResponse)?.statusCode ?? 0
                print("[search \(prov)] HTTP \(st) sources=\(urls.count) answer=\(text.prefix(120).replacingOccurrences(of: "\n", with: " "))")
                if st != 200 { print("   body: \(body.prefix(400))") }
                print("   events: \(types.filter { $0.contains("search") || $0.contains("tool") || $0.contains("annotation") }.sorted())")
            } catch { print("[search \(prov)] error \(error)") }
        }
        if CommandLine.arguments.contains("--image") {
            do { let r = try await Media.generateImage(prompt: "A minimal flat illustration of a white desk with a coral notebook", size: "1024x1024"); print("[image] ok \(r["path"] ?? "")") }
            catch let e as ProviderError { print("[image] error \(e.message)") } catch { print("[image] error \(error)") }
        }
        sema.signal()
    }
    sema.wait()
    exit(0)
}

// --selftest-files <dir>: writes a two-sheet .xlsx, .docx and .pdf into <dir> and reads them back.
if let i = CommandLine.arguments.firstIndex(of: "--selftest-files"), CommandLine.arguments.count > i + 1 {
    let dir = URL(fileURLWithPath: CommandLine.arguments[i + 1])
    let x = dir.appendingPathComponent("test.xlsx"), w = dir.appendingPathComponent("test.docx"), pdf = dir.appendingPathComponent("test.pdf")
    let html2 = "<h1>Report</h1><p>Hello <b>world</b>.</p><ul><li>One</li><li>Two</li></ul><table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table>"
    do {
        try Files.write(to: x, format: "xlsx", text: "", html: nil, rows: nil,
                        sheets: [("Invoices", [["Invoice", "Supplier", "Amount", "VAT"], ["INV-1", "Acme, Ltd", "1250.5", "=C2*0.2"], ["INV-2", "Contoso", "980", "=C3*0.2"]]), ("Summary", [["Total"], ["=SUM(Invoices!C2:C3)"]])])
        let html = html2
        try Files.write(to: w, format: "docx", text: "", html: html, rows: nil)
        print("xlsx read back:\n" + FileText.extract(x))
        print("docx read back: " + FileText.extract(w).replacingOccurrences(of: "\n", with: " | "))
    } catch { print("error: \(error)") }
    var finished = false
    _ = NSApplication.shared
    MainActor.assumeIsolated {
        HTMLToPDF.write(html: String(repeating: html2, count: 30), to: pdf) { e in print(e.map { "pdf error: \($0)" } ?? "pdf pages: \(PDFDocument(url: pdf)?.pageCount ?? 0)"); finished = true }
    }
    while !finished { RunLoop.main.run(until: Date().addingTimeInterval(0.05)) }
    exit(0)
}

// --selftest-sso: BARRY_MONITOR_DIR=<dir with settings.json> → starts SSO sign-in and prints the result,
// then reads the profile (falls back to local without a token).
// --selftest-cw: ConnectWise addresses, conditions and error handling against the real API host
// with made-up keys (never stored).
if CommandLine.arguments.contains("--selftest-cw") {
    _ = NSApplication.shared
    var done = false
    Task { @MainActor in
        for site in ["na", "eu", "na.myconnectwise.net", "https://cwm.example.com/v4_6_release"] { print("site", site, "→", ConnectWise.baseURL(site)) }
        print("condition:", "summary like " + ConnectWise.like("printer \"offline\" 50%"))
        print("tools:", ConnectWise.tools().map(\.name).joined(separator: ", "))
        let fake = ConnectWise.Creds(site: "na", company: "barrytest", publicKey: "pub0000", privateKey: "priv0000", clientId: "00000000-0000-0000-0000-000000000000")
        do { print("test:", try await ConnectWise.test(fake)) } catch let e as ProviderError { print("test error:", e.code, "·", e.message) } catch { print("test error:", error) }
        let noClient = ConnectWise.Creds(site: "na", company: "x", publicKey: "a", privateKey: "b", clientId: "")
        do { _ = try await ConnectWise.test(noClient) } catch let e as ProviderError { print("no client id:", e.code, "·", e.message) } catch {}
        print("chat tool with no keys saved:", (try? await Builtin.run(LocalTool(connector: "connectwise", name: "cw_search_tickets", description: "", schema: [:], readOnly: true), [:])) ?? "threw (expected)")
        done = true
    }
    while !done { RunLoop.main.run(until: Date().addingTimeInterval(0.05)) }
    exit(0)
}

if CommandLine.arguments.contains("--selftest-sso") {
    _ = NSApplication.shared
    var done = false
    Task { @MainActor in
        let m = BarryMonitor.shared
        print("sso start:", await m.ssoStart())
        print("profile:", await m.profileGet())
        print("save (no token → kept on this Mac):", await m.profileSave(["firstName": "Jane", "lastName": "Doe", "position": "AP lead", "roleDescription": "Close"]))
        print("pending file:", (try? String(contentsOf: MonitorFiles.profilePending, encoding: .utf8)) ?? "none")
        done = true
    }
    while !done { RunLoop.main.run(until: Date().addingTimeInterval(0.05)) }
    exit(0)
}

// --selftest-capture <dir>: runs the real monitor for 6 s against an unreachable server, writing to
// <dir> (BARRY_MONITOR_DIR must point there), then prints status and the local log.
if CommandLine.arguments.contains("--selftest-capture") {
    _ = NSApplication.shared
    var done = false
    Task { @MainActor in
        let m = BarryMonitor.shared
        m.start()
        try? await Task.sleep(nanoseconds: 6_000_000_000)
        print("status:", m.status()["state"] ?? "", "events today:", m.status()["eventsToday"] ?? "", "queued:", m.status()["queued"] ?? "")
        print("log:\n" + ((try? String(contentsOf: MonitorFiles.activityLog(), encoding: .utf8)) ?? "(none)"))
        print("today:", m.today())
        done = true
    }
    while !done { RunLoop.main.run(until: Date().addingTimeInterval(0.05)) }
    exit(0)
}

// --selftest-monitor: event JSON + privacy rules offline, then a SignalR round trip with the hub
// using a random (non-existent) company code. Sends no activity.
if CommandLine.arguments.contains("--selftest-monitor") {
    _ = NSApplication.shared
    var done = false
    Task { @MainActor in
        let e = MonitorEvent(timestamp: Date(timeIntervalSince1970: 1796900000.4817), kind: "BrowserUrl", appName: "Google Chrome", windowTitle: "Inbox – Gmail",
                             details: ["url": "https://mail.google.com/mail/u/0/#inbox", "source": "applescript"])
        print("event json:", e.json)
        let pol = MonitorPolicy(["redactWindowTitles": true, "hostOnlyUrls": true, "excludedApps": ["1Password"], "excludedWebsites": ["facebook.com"], "excludedCategories": ["Banking & Finance"]])
        print("policy: title hidden + host only ->", pol.apply(e)?.json ?? "dropped")
        print("policy: 1Password ->", pol.apply(MonitorEvent(kind: "WindowFocused", appName: "1Password 8"))?.json ?? "dropped")
        print("policy: m.facebook.com ->", pol.apply(MonitorEvent(kind: "BrowserUrl", appName: "Safari", details: ["url": "https://m.facebook.com/x"]))?.json ?? "dropped")
        print("policy: barclays ->", pol.apply(MonitorEvent(kind: "BrowserUrl", appName: "Safari", details: ["url": "https://online.barclays.co.uk"]))?.json ?? "dropped")
        let hub = HubConnection(base: URL(string: "https://getbarry.ai")!)
        hub.handlers["Error"] = { args in print("hub Error event:", args) }
        do {
            try await hub.start()
            print("handshake ok")
            let r = try await hub.invoke("Connect", [UUID().uuidString, "barry-selftest", NSNull(), NSNull()])
            print("Connect(random org) returned:", r ?? "nil")
            try? await Task.sleep(nanoseconds: 800_000_000)
        } catch { print("hub error:", (error as? HubError)?.message ?? "\(error)") }
        hub.stop()
        print("device info:", BarryMonitor.deviceInfo())
        done = true
    }
    while !done { RunLoop.main.run(until: Date().addingTimeInterval(0.05)) }
    exit(0)
}

// --selftest-loopback: opens the random-port sign-in listener and prints its port, then waits for one redirect.
if CommandLine.arguments.contains("--selftest-loopback") {
    let loop = try LoopbackCallback()
    print("port \(loop.port)"); fflush(stdout)
    let sema = DispatchSemaphore(value: 0)
    Task { let r = try? await loop.wait(timeout: 20); print("got \(r ?? [:])"); sema.signal() }
    while sema.wait(timeout: .now()) == .timedOut { RunLoop.main.run(until: Date().addingTimeInterval(0.05)) }
    exit(0)
}

// --selftest-chat <provider> <model> <connectors> <prompt>
// connectors: comma list of built-in ids (outlook, …), Google services (gmail, google-drive, …) or id=https://remote/mcp (OAuth token from the Keychain)
if let i = CommandLine.arguments.firstIndex(of: "--selftest-chat"), CommandLine.arguments.count > i + 4 {
    let a = CommandLine.arguments
    final class Box { var text = ""; var events: [String] = [] }
    let box = Box(), sema = DispatchSemaphore(value: 0)
    let d = AppDelegate()
    d.emitHook = { e in
        switch e["type"] as? String ?? "" {
        case "delta": box.text += e["text"] as? String ?? ""
        case "tool": print("[tool] \(e["server"] ?? "") · \(e["name"] ?? "")")
        case "tool_done": print("[tool_done] error=\(e["error"] ?? false)")
        case "error": print("[error] \(e["message"] ?? "")")
        case "done": print("[done]")
        default: break
        }
    }
    let mcp: [[String: Any]] = a[i + 3].split(separator: ",").map { part in
        let kv = part.split(separator: "=", maxSplits: 1).map(String.init)
        if kv.count == 2 { return ["id": kv[0], "name": kv[0], "url": kv[1], "auth": "oauth"] }
        return ["id": kv[0], "name": kv[0].replacingOccurrences(of: "-", with: "_"), "auth": Builtin.googleMCP[kv[0]] != nil ? "google" : "builtin"]
    }
    Task {
        let system = ProcessInfo.processInfo.environment["BARRY_SELFTEST_SYSTEM"].flatMap { try? String(contentsOfFile: $0, encoding: .utf8) } ?? "Be concise."
        await d.runChat("selftest", ["provider": a[i + 1], "model": a[i + 2], "system": system, "think": ProcessInfo.processInfo.environment["BARRY_SELFTEST_THINK"] ?? "off",
                                     "messages": [["role": "user", "content": a[i + 4]]], "mcp": mcp])
        if ProcessInfo.processInfo.environment["BARRY_SELFTEST_FULL"] != nil { print("[answer]\n\(box.text)") }
        else { print("[answer] \(box.text.prefix(400).replacingOccurrences(of: "\n", with: " "))") }
        sema.signal()
    }
    // The chat code runs on the main actor, so keep the main run loop turning instead of blocking it.
    while sema.wait(timeout: .now()) == .timedOut { RunLoop.main.run(until: Date().addingTimeInterval(0.05)) }
    exit(0)
}

if CommandLine.arguments.contains("--selftest") {
    Store.importSeedKeys()
    runSelfTest()
    exit(0)
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
