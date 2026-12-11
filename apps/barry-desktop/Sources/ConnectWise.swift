// ConnectWise PSA (Manage) for MSPs.
//
// ConnectWise has no official MCP server, so Barry talks to the PSA REST API directly and hands
// the chat MCP-style tools, like the Outlook and Salesforce built-ins.
//
// Auth is an API member's key pair: HTTP Basic "<companyId>+<publicKey>:<privateKey>", plus the
// "clientId" header ConnectWise issues to integrators at developer.connectwise.com. Everything is
// kept in the Keychain (account "connectwise"); a clientId bundled with Barry is used when the
// company doesn't paste its own (Config/connectwise.json, not in git).

import Foundation

enum ConnectWise {
    static let account = "connectwise"
    static let apiPath = "/v4_6_release/apis/3.0"

    struct Creds { let site: String; let company: String; let publicKey: String; let privateKey: String; let clientId: String }

    static let bundledClientId: String? = {
        guard let u = Bundle.main.url(forResource: "connectwise", withExtension: "json"), let d = try? Data(contentsOf: u),
              let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return nil }
        let id = ((o["clientId"] ?? o["client_id"]) as? String ?? "").trimmingCharacters(in: .whitespaces)
        return id.isEmpty ? nil : id
    }()

    static func stored() -> [String: String] {
        guard let s = Keychain.get(account), let d = s.data(using: .utf8),
              let o = try? JSONSerialization.jsonObject(with: d) as? [String: String] else { return [:] }
        return o
    }
    static func creds() -> Creds? {
        let o = stored()
        let clientId = (o["client_id"] ?? "").isEmpty ? (bundledClientId ?? "") : o["client_id"]!
        guard let site = o["site"], let co = o["company"], let pub = o["public_key"], let priv = o["private_key"],
              !site.isEmpty, !co.isEmpty, !pub.isEmpty, !priv.isEmpty else { return nil }
        return Creds(site: site, company: co, publicKey: pub, privateKey: priv, clientId: clientId)
    }

    /// Saves the fields given; an empty private key keeps the saved one (the form never shows it).
    static func save(_ p: [String: String]) {
        var o = stored()
        for (k, v) in p { let t = v.trimmingCharacters(in: .whitespacesAndNewlines); if k == "private_key" && t.isEmpty { continue }; o[k] = t }
        if let d = try? JSONSerialization.data(withJSONObject: o) { Keychain.set(account, String(decoding: d, as: UTF8.self)) }
    }
    static func clear() { Keychain.delete(account) }

    /// What Settings shows: never the private key.
    static func status() -> [String: Any] {
        let o = stored()
        return ["configured": creds() != nil, "site": o["site"] ?? "", "company": o["company"] ?? "",
                "public_key": (o["public_key"] ?? "").isEmpty ? "" : "…" + String((o["public_key"] ?? "").suffix(4)),
                "private_key_saved": !(o["private_key"] ?? "").isEmpty, "client_id": o["client_id"] ?? "",
                "bundled_client_id": bundledClientId != nil]
    }

    /// "na", "eu", "au", "na.myconnectwise.net", "https://cwm.company.com" → API base URL.
    static func baseURL(_ site: String) -> String {
        var s = site.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        for pre in ["https://", "http://"] where s.hasPrefix(pre) { s = String(s.dropFirst(pre.count)) }
        if let slash = s.firstIndex(of: "/") { s = String(s[..<slash]) }
        if ["na", "eu", "au", "za", "staging"].contains(s) { s = "api-\(s).myconnectwise.net" }
        else if s.hasSuffix(".myconnectwise.net"), !s.hasPrefix("api-") { s = "api-" + s }
        return "https://" + s + apiPath
    }

    // MARK: HTTP

    static func request(_ method: String, _ path: String, query: [(String, String)] = [], json: Any? = nil, creds given: Creds? = nil) async throws -> Any {
        guard let c = given ?? creds() else { throw ProviderError(message: "ConnectWise isn't set up. Add your API keys in Settings → ConnectWise.", code: "auth_required") }
        guard !c.clientId.isEmpty else { throw ProviderError(message: "ConnectWise needs a Client ID. Add it in Settings → ConnectWise.", code: "needs_client") }
        var s = baseURL(c.site) + path
        if !query.isEmpty { s += "?" + query.map { "\(Builtin.enc($0.0))=\(Builtin.enc($0.1))" }.joined(separator: "&") }
        guard let u = URL(string: s) else { throw ProviderError(message: "Bad ConnectWise address. Check the site in Settings.", code: "bad_url") }
        var r = URLRequest(url: u); r.httpMethod = method; r.timeoutInterval = 60
        let basic = Data("\(c.company)+\(c.publicKey):\(c.privateKey)".utf8).base64EncodedString()
        r.setValue("Basic \(basic)", forHTTPHeaderField: "Authorization")
        r.setValue(c.clientId, forHTTPHeaderField: "clientId")
        r.setValue("application/json", forHTTPHeaderField: "Accept")
        if let j = json { r.setValue("application/json", forHTTPHeaderField: "Content-Type"); r.httpBody = try JSONSerialization.data(withJSONObject: j) }
        let (data, resp): (Data, URLResponse)
        do { (data, resp) = try await URLSession.shared.data(for: r) }
        catch { throw ProviderError(message: "Couldn't reach ConnectWise at \(u.host ?? c.site). Check the site in Settings.", code: "network") }
        let status = (resp as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(status) else {
            // ConnectWise answers bad credentials with a plain-text 400 ("Invalid Token",
            // "Cannot route. Codebase/company is invalid") rather than JSON or a 401.
            let text = String(decoding: data.prefix(300), as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
            let plain = !text.isEmpty && !text.hasPrefix("{") && !text.hasPrefix("[") && !text.hasPrefix("<")
            let detail = plain ? text : Builtin.apiError(data, status)
            let badKeys = status == 401 || text.localizedCaseInsensitiveContains("invalid token")
            let msg: String
            if badKeys { msg = "ConnectWise didn't accept these details. Check the site region, company ID, public key and private key." }
            else if text.localizedCaseInsensitiveContains("cannot route") { msg = "ConnectWise doesn't know that company on this site. Check the company ID and the site region." }
            else if status == 403 { msg = "The API member doesn't have permission for this (\(detail)). Check its security role in ConnectWise." }
            else { msg = "ConnectWise: \(detail)" }
            throw ProviderError(message: msg, code: badKeys ? "auth_required" : "http_\(status)")
        }
        if data.isEmpty { return [String: Any]() }
        return (try? JSONSerialization.jsonObject(with: data)) ?? [String: Any]()
    }

    /// Checks the keys and returns a label for the connected account.
    static func test(_ c: Creds? = nil) async throws -> String {
        let info = try await request("GET", "/system/info", creds: c) as? [String: Any] ?? [:]
        let who = (c ?? creds())?.company ?? ""
        let version = info["version"] as? String ?? ""
        return who + (version.isEmpty ? "" : " · PSA \(version)")
    }

    // MARK: Tools

    static func tools() -> [LocalTool] {
        func t(_ name: String, _ desc: String, _ schema: [String: Any], ro: Bool = true) -> LocalTool {
            LocalTool(connector: "connectwise", name: name, description: desc, schema: schema, readOnly: ro)
        }
        func o(_ p: [String: [String: Any]], _ r: [String] = []) -> [String: Any] { Builtin.obj(p, r) }
        func str(_ d: String) -> [String: Any] { Builtin.str(d) }
        func int(_ d: String) -> [String: Any] { Builtin.int(d) }
        func bool(_ d: String) -> [String: Any] { ["type": "boolean", "description": d] }
        return [
            t("cw_search_tickets", "Search ConnectWise PSA service tickets, newest first. Combine plain filters, or pass raw ConnectWise conditions (e.g. priority/name=\"Priority 1 - Critical\").",
              o(["text": str("Words in the ticket summary"), "company": str("Company name (partial)"), "board": str("Service board name"),
                 "status": str("Status name, e.g. New or In Progress"), "open_only": bool("Only tickets that aren't closed (default true)"),
                 "conditions": str("Optional raw ConnectWise conditions, ANDed with the filters"), "max_results": int("1-100, default 25")])),
            t("cw_get_ticket", "Read one ticket with its latest notes.", o(["ticket_id": int("Ticket number")], ["ticket_id"])),
            t("cw_add_ticket_note", "Add a note to a ticket. Internal notes are only visible to technicians. Only when the user asks.",
              o(["ticket_id": int("Ticket number"), "text": str("Note text"), "internal": bool("Internal analysis note instead of a discussion note visible to the customer (default true)")], ["ticket_id", "text"]), ro: false),
            t("cw_update_ticket_status", "Change a ticket's status to a status on its board. Only when the user asks.",
              o(["ticket_id": int("Ticket number"), "status": str("Status name on the ticket's board, e.g. Completed")], ["ticket_id", "status"]), ro: false),
            t("cw_search_companies", "Find client companies in ConnectWise PSA.", o(["text": str("Company name or identifier (partial)"), "max_results": int("1-100, default 25")])),
            t("cw_search_contacts", "Find contacts by name, optionally within a company.", o(["text": str("First or last name (partial)"), "company": str("Company name (partial)"), "max_results": int("1-100, default 25")])),
            t("cw_search_configurations", "Find configurations (devices, servers, licences) by name or company.",
              o(["text": str("Configuration name (partial)"), "company": str("Company name (partial)"), "max_results": int("1-100, default 25")])),
            t("cw_query", "Read any ConnectWise PSA REST collection or record (GET only), e.g. /project/projects, /time/entries, /finance/agreements, /service/boards.",
              o(["path": str("API path after /apis/3.0, e.g. /project/projects"), "conditions": str("Optional ConnectWise conditions"),
                 "fields": str("Optional comma-separated fields to return"), "order_by": str("Optional, e.g. id desc"), "max_results": int("1-100, default 25")], ["path"])),
        ]
    }

    /// Quotes a value for a ConnectWise condition string.
    static func q(_ v: String) -> String { "\"" + v.replacingOccurrences(of: "\\", with: "").replacingOccurrences(of: "\"", with: "\\\"") + "\"" }
    static func like(_ v: String) -> String { q("%" + v.replacingOccurrences(of: "%", with: "") + "%") }

    static func run(_ name: String, _ a: [String: Any]) async throws -> String {
        func s(_ k: String) -> String { (a[k] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines) }
        func n(_ k: String, _ def: Int, _ maxv: Int) -> Int {
            let v = (a[k] as? Int) ?? (a[k] as? Double).map { Int($0) } ?? Int(a[k] as? String ?? "") ?? def
            return max(1, min(maxv, v))
        }
        func id(_ k: String) throws -> Int {
            let v = (a[k] as? Int) ?? (a[k] as? Double).map { Int($0) } ?? Int((a[k] as? String ?? "").filter(\.isNumber)) ?? 0
            if v <= 0 { throw ProviderError(message: "Missing \(k).", code: "bad_args") }
            return v
        }
        func b(_ k: String, _ def: Bool) -> Bool { (a[k] as? Bool) ?? def }
        func list(_ path: String, _ conds: [String], fields: String, order: String = "id desc") async throws -> String {
            var query = [("pageSize", String(n("max_results", 25, 100))), ("orderBy", order)]
            if !fields.isEmpty { query.append(("fields", fields)) }
            let c = conds.filter { !$0.isEmpty }.joined(separator: " and ")
            if !c.isEmpty { query.append(("conditions", c)) }
            let r = try await request("GET", path, query: query)
            let rows = r as? [[String: Any]] ?? []
            return Builtin.out(["count": rows.count, "results": rows.map(clean)])
        }

        switch name {
        case "cw_search_tickets":
            var c: [String] = []
            if !s("text").isEmpty { c.append("summary like \(like(s("text")))") }
            if !s("company").isEmpty { c.append("company/name like \(like(s("company")))") }
            if !s("board").isEmpty { c.append("board/name like \(like(s("board")))") }
            if !s("status").isEmpty { c.append("status/name like \(like(s("status")))") }
            if b("open_only", true) { c.append("closedFlag = false") }
            if !s("conditions").isEmpty { c.append("(\(s("conditions")))") }
            return try await list("/service/tickets", c, fields: "id,summary,board/name,status/name,priority/name,company/name,contact/name,owner/identifier,resources,dateEntered,requiredDate,_info/lastUpdated")

        case "cw_get_ticket":
            let tid = try id("ticket_id")
            let t = try await request("GET", "/service/tickets/\(tid)") as? [String: Any] ?? [:]
            let notes = (try? await request("GET", "/service/tickets/\(tid)/notes", query: [("orderBy", "id desc"), ("pageSize", "25")])) as? [[String: Any]] ?? []
            let keep: Set<String> = ["id", "summary", "board", "status", "priority", "severity", "impact", "company", "contact", "contactEmailAddress", "contactPhoneNumber",
                                     "site", "type", "subType", "item", "owner", "resources", "team", "dateEntered", "requiredDate", "closedDate", "closedFlag",
                                     "budgetHours", "actualHours", "initialDescription", "_info"]
            var out = clean(t.filter { keep.contains($0.key) })
            out["notes"] = notes.map { nt -> [String: Any] in
                let by = ((nt["member"] as? [String: Any])?["name"] as? String) ?? ((nt["contact"] as? [String: Any])?["name"] as? String) ?? (nt["createdBy"] as? String) ?? ""
                return ["id": nt["id"] ?? "", "text": Builtin.clip(nt["text"] as? String ?? "", 4000), "internal": nt["internalAnalysisFlag"] ?? false,
                        "by": by, "date": nt["dateCreated"] ?? ""]
            }
            return Builtin.out(out)

        case "cw_add_ticket_note":
            let tid = try id("ticket_id"); let text = s("text")
            guard !text.isEmpty else { throw ProviderError(message: "Missing text.", code: "bad_args") }
            let isInternal = b("internal", true)
            let r = try await request("POST", "/service/tickets/\(tid)/notes",
                                      json: ["text": text, "detailDescriptionFlag": !isInternal, "internalAnalysisFlag": isInternal, "resolutionFlag": false]) as? [String: Any] ?? [:]
            return Builtin.out(["status": "Note added.", "ticket_id": tid, "note_id": r["id"] ?? "", "internal": isInternal])

        case "cw_update_ticket_status":
            let tid = try id("ticket_id"); let want = s("status")
            guard !want.isEmpty else { throw ProviderError(message: "Missing status.", code: "bad_args") }
            let t = try await request("GET", "/service/tickets/\(tid)", query: [("fields", "id,board,status")]) as? [String: Any] ?? [:]
            guard let board = (t["board"] as? [String: Any])?["id"] as? Int else { throw ProviderError(message: "Couldn't find the ticket's board.", code: "not_found") }
            let statuses = try await request("GET", "/service/boards/\(board)/statuses", query: [("pageSize", "100"), ("fields", "id,name,inactiveFlag")]) as? [[String: Any]] ?? []
            let names = statuses.compactMap { $0["name"] as? String }
            guard let match = statuses.first(where: { ($0["name"] as? String)?.caseInsensitiveCompare(want) == .orderedSame })
                    ?? statuses.first(where: { ($0["name"] as? String)?.localizedCaseInsensitiveContains(want) == true }),
                  let sid = match["id"] as? Int else {
                throw ProviderError(message: "No status called \"\(want)\" on this board. Statuses: \(names.joined(separator: ", ")).", code: "bad_args")
            }
            _ = try await request("PATCH", "/service/tickets/\(tid)", json: [["op": "replace", "path": "status", "value": ["id": sid]]])
            return Builtin.out(["status": "Updated.", "ticket_id": tid, "from": (t["status"] as? [String: Any])?["name"] ?? "", "to": match["name"] ?? want])

        case "cw_search_companies":
            let tx = s("text")
            return try await list("/company/companies", ["deletedFlag = false", tx.isEmpty ? "" : "(name like \(like(tx)) or identifier like \(like(tx)))"],
                                  fields: "id,identifier,name,status/name,types,phoneNumber,website,city,state,country/name,territory/name", order: "name asc")

        case "cw_search_contacts":
            let tx = s("text")
            return try await list("/company/contacts", [tx.isEmpty ? "" : "(firstName like \(like(tx)) or lastName like \(like(tx)))",
                                                         s("company").isEmpty ? "" : "company/name like \(like(s("company")))"],
                                  fields: "id,firstName,lastName,title,company/name,site/name,defaultPhoneNbr,communicationItems,inactiveFlag", order: "lastName asc")

        case "cw_search_configurations":
            return try await list("/company/configurations", [s("text").isEmpty ? "" : "name like \(like(s("text")))",
                                                               s("company").isEmpty ? "" : "company/name like \(like(s("company")))"],
                                  fields: "id,name,type/name,status/name,company/name,contact/name,serialNumber,modelNumber,osType,osInfo,ipAddress,lastLoginName,warrantyExpirationDate,activeFlag", order: "name asc")

        case "cw_query":
            var path = s("path")
            if path.hasPrefix(apiPath) { path = String(path.dropFirst(apiPath.count)) }
            guard path.hasPrefix("/"), !path.contains(".."), !path.contains("?") else { throw ProviderError(message: "path must look like /project/projects (no query string).", code: "bad_args") }
            var query = [("pageSize", String(n("max_results", 25, 100)))]
            if !s("conditions").isEmpty { query.append(("conditions", s("conditions"))) }
            if !s("fields").isEmpty { query.append(("fields", s("fields"))) }
            if !s("order_by").isEmpty { query.append(("orderBy", s("order_by"))) }
            let r = try await request("GET", path, query: query)
            if let rows = r as? [[String: Any]] { return Builtin.out(["count": rows.count, "results": rows.map(clean)]) }
            return Builtin.out(clean(r as? [String: Any] ?? [:]))

        default:
            throw ProviderError(message: "Unknown tool \(name).", code: "bad_tool")
        }
    }

    /// Shrinks ConnectWise's reference objects ({"id", "name", "_info": {hrefs}}) to the useful bits.
    static func clean(_ o: [String: Any]) -> [String: Any] {
        var r: [String: Any] = [:]
        for (k, v) in o {
            if k == "_info" { if let i = v as? [String: Any], let u = i["lastUpdated"] { r["lastUpdated"] = u }; continue }
            if let d = v as? [String: Any] {
                if let name = d["name"] ?? d["identifier"] { r[k] = d["id"].map { ["id": $0, "name": name] as [String: Any] } ?? name } else { r[k] = clean(d) }
            } else { r[k] = v }
        }
        return r
    }
}
