/* Barry desktop UI — Chat, Agents, Integrations. Vanilla JS, no build step.
   All provider calls go through the native bridge (keys never reach this layer). */
(() => {
  "use strict";
  const D = window.BARRY_DATA;
  const NATIVE = !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.barry);

  // ───────────────────────── utils
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const nowISO = () => new Date().toISOString();
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const trunc = (s, n) => (s = String(s || "")).length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
  const firstEmoji = s => (String(s || "").match(/\p{Extended_Pictographic}(‍\p{Extended_Pictographic})*️?/u) || [])[0];
  const fmtChars = n => n >= 1e6 ? (n / 1e6).toFixed(1) + "M chars" : n >= 1e3 ? Math.round(n / 1e3) + "k chars" : n + " chars";

  const I = {
    newChat: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    agents: '<rect x="3" y="8" width="18" height="12" rx="3"/><path d="M12 8V4"/><circle cx="12" cy="3" r="1"/><path d="M9 13v2M15 13v2"/>',
    integrations: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M17.5 14v7M14 17.5h7"/>',
    settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrowUp: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    stop: '<rect x="5" y="5" width="14" height="14" rx="2.5"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    share: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    building: '<path d="M3 21h18M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M15 9h4a2 2 0 0 1 2 2v10M9 7h2M9 11h2M9 15h2"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    brain: '<path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/><path d="M12 5v13"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 9"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    plug: '<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4"/>',
    link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    trendUp: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    alert: '<path d="M12 3 2 21h20z"/><path d="M12 10v4M12 18h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    phone: '<path d="M5 4h3.5l1.8 4.4-2.2 1.5a11 11 0 0 0 6 6l1.5-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16 16 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    tasks: '<path d="m8.5 12 2.5 2.5 5-5"/><rect x="3.5" y="3.5" width="17" height="17" rx="4"/>',
    upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4M12 17h.01"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  };
  const icon = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n] || ""}</svg>`;

  // ───────────────────────── bridge (native, or a mock for browser previews)
  const handlers = {};
  const bridge = {
    call(type, payload = {}) {
      if (NATIVE) return window.webkit.messageHandlers.barry.postMessage({ type, payload });
      return Promise.resolve(mock(type, payload));
    }
  };

  const mockCancelled = {};
  function mock(type, p) {
    switch (type) {
      case "save": localStorage.setItem("barry-data", p.json); return true;
      case "notify": case "setBadge": return true;
      case "keysStatus": { const k = JSON.parse(localStorage.getItem("barry-mock-keys") || '{"openai":"…s48A","anthropic":"…gxAA","barry":null,"feed":null}'); k.sources = {}; for (const x of ["openai", "anthropic", "barry", "feed"]) k.sources[x] = k[x] ? "yours" : null; return k; }
      case "cwStatus": return JSON.parse(localStorage.getItem("barry-mock-cw") || '{"configured":false,"bundled_client_id":false}');
      case "cwSave": return new Promise(r => setTimeout(() => r(p.fields.client_id ? { ok: false, message: "ConnectWise rejected the API keys. Check the company ID, public key and private key." } : { ok: false, code: "needs_client", message: "ConnectWise needs a Client ID. Add it in Settings → ConnectWise." }), 500));
      case "cwClear": localStorage.removeItem("barry-mock-cw"); return true;
      case "setKey": { const k = mock("keysStatus"); k[p.provider] = p.key ? "…" + p.key.slice(-4) : null; localStorage.setItem("barry-mock-keys", JSON.stringify(k)); return true; }
      case "listModels": case "testProvider":
        if (p.provider === "barry") return p.baseURL ? { ok: false, message: "Could not reach endpoint (preview mode)." } : { ok: false, code: "barry_not_connected", message: "Barry Ember isn't connected yet." };
        return { ok: true, models: p.provider === "openai" ? ["gpt-6.2-sol", "gpt-6.2-astra", "gpt-6.1-sol", "gpt-5.5", "gpt-5.5-pro", "gpt-5.4-mini", "gpt-5.4-nano", "gpt-4.1", "gpt-4o", "o3", "gpt-realtime", "gpt-4o-2024-08-06"].map(id => ({ id, name: id })) : D.FALLBACK_MODELS.anthropic };
      case "chat": setTimeout(() => mockStream(p), 250); return p.requestId;
      case "cancel": mockCancelled[p.requestId] = true; return true;
      case "pickFiles": return [{ name: "Help desk guidelines.docx", size: 24812, text: "Help desk guidelines (sample). Always verify identity before resetting accounts.", chars: 78 }];
      case "extractFile": return { name: p.name, size: 0, text: atob(p.base64 || "").slice(0, 4000), chars: 0 };
      case "openExternal": window.open(p.url, "_blank"); return true;
      case "copy": navigator.clipboard && navigator.clipboard.writeText(p.text); return true;
      case "generateImage": return new Promise(r => setTimeout(() => r({ ok: true, url: "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBE6E1"/><stop offset="1" stop-color="#E4E3F6"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#g)"/><circle cx="512" cy="470" r="150" fill="#E8412F" opacity=".85"/><text x="512" y="760" font-family="Helvetica" font-size="44" text-anchor="middle" fill="#443E39">Preview image</text></svg>'), path: "" }), 1500));
      case "saveFile": return { ok: true, path: "/Users/you/Documents/" + p.name, name: p.name };
      case "openPath": return true;
      case "feedCall": return { ok: false, code: "feed_not_configured", message: "Barry Feed isn't available in the browser preview." };
      case "mcpConnect": return new Promise(r => setTimeout(() => r(/deepwiki|cloudflare|hugging|example/.test(p.url) || p.auth !== "oauth" ? { ok: true, tools: [{ name: "ask_wiki_question", description: "Ask any question about a GitHub repository and get an AI-powered, context-grounded response.", readOnly: true }, { name: "read_wiki_structure", description: "Get a list of documentation topics for a GitHub repository.", readOnly: true }] } : { ok: false, message: "OAuth sign-in only works in the Mac app." }), 900));
      case "mcpTools": return { ok: true, tools: [] };
      case "builtinConnect": return new Promise(r => setTimeout(() => r({ ok: false, message: "Google, Microsoft and Salesforce sign-in only works in the Mac app." }), 700));
      case "builtinTools": return { ok: true, tools: [] };
      case "builtinStatus": return { google: false, microsoft: false, salesforce: false };
      case "monitorStatus": case "monitorSetup": case "monitorSetEnabled": case "monitorPause": return { enabled: true, state: "local", message: "", orgName: "", orgCode: "", username: "you", hubUrl: "https://getbarry.ai", eventsToday: 0, queued: 0, lastSentAt: "", accessibility: false, loginItem: false, policy: { titlesHidden: true, hostOnlyUrls: false, workingHoursOnly: false, excludedApps: 0, excludedWebsites: 0, excludedCategories: [] } };
      case "monitorToday": return { minutes: 214, events: 388, apps: [{ name: "Google Chrome", minutes: 96 }, { name: "Microsoft Excel", minutes: 52 }, { name: "Slack", minutes: 31 }, { name: "Barry", minutes: 22 }, { name: "Zoom", minutes: 13 }] };
      case "monitorAllowAccessibility": case "monitorOpenLog": case "monitorSsoCancel": case "monitorOnboarded": return true;
      case "monitorSsoStart": setTimeout(() => window.barry._monitor(Object.assign({}, ui.monitor, { signedIn: true, ssoUser: "jane.doe@acme.com", sso: { state: "completed", username: "jane.doe@acme.com" } })), 3000);
        return { ok: true, sso: { state: "pending", userCode: "KQ7M-XW2P", verificationUri: "https://microsoft.com/devicelogin" } };
      case "monitorProviderSignIn": return new Promise(r => setTimeout(() => { const sso = { state: "completed", provider: p.provider, username: "jane.doe@acme.com" }; ui.monitor = Object.assign({}, ui.monitor, { signedIn: true, ssoUser: "jane.doe@acme.com", sso }); r({ ok: true, sso }); }, 1500));
      case "monitorSignOut": return Object.assign({}, ui.monitor, { signedIn: false, ssoUser: "", sso: {} });
      case "monitorProfileGet": return { ok: true, available: true, signedIn: true, departments: [{ id: "d1", name: "Finance" }, { id: "d2", name: "Operations" }, { id: "d3", name: "Sales" }], profile: { firstName: "Jane", lastName: "Doe", email: "jane.doe@acme.com", position: "", departmentId: "", roleDescription: "" } };
      case "monitorProfileSave": return { ok: true, pending: false };
      case "googleConnect": return new Promise(r => setTimeout(() => r({ ok: false, message: "Google sign-in only works in the Mac app." }), 700));
      case "mcpDisconnect": return true;
      case "pickIcon": return null;
    }
    return null;
  }
  function mockStream(p) {
    const ev = e => window.barry._event(Object.assign({ requestId: p.requestId }, e));
    if (p.provider === "barry") return ev({ type: "error", code: "barry_not_connected", message: "Barry Ember isn't connected yet. It will start answering here as soon as the company model endpoint is live." });
    const last = p.messages[p.messages.length - 1] || { content: "" };
    const wantsAgent = /\bagent\b/i.test(last.content) && p.system.includes("barry-agent") && !/workflow|chart/i.test(last.content);
    const wantsChart = /chart|graph|plot/i.test(last.content);
    const wantsFlow = /workflow|process|flow/i.test(last.content);
    const wantsImage = /image|picture|illustration/i.test(last.content);
    const wantsFile = /spreadsheet|excel|word doc|file/i.test(last.content);
    const text = wantsImage
      ? "Here's a first take.\n\n```barry-image\n" + JSON.stringify({ prompt: "A clean flat illustration of a white desk with a coral notebook and a small plant, soft daylight", size: "1024x1024" }) + "\n```"
      : wantsFile
      ? "Here's the tracker.\n\n```barry-file name=\"Invoice tracker.xlsx\"\nInvoice,Supplier,Amount,Status\nINV-1041,Acme Ltd,1250.00,Approved\nINV-1042,\"Northwind, Inc\",980.50,Pending\nINV-1043,Contoso,4310.00,Over limit\n```\n\nIt has one row per invoice with status."
      : wantsChart
      ? "Here's the monthly picture.\n\n```barry-chart\n" + JSON.stringify({ type: "area", title: "Invoices processed per month", labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"], datasets: [{ label: "Manual", data: [820, 790, 760, 700, 610, 480, 390, 300] }, { label: "Agent", data: [0, 60, 140, 260, 420, 610, 760, 880] }], unit: "invoices" }) + "\n```\n\nThe agent overtook manual processing in June."
      : wantsFlow
      ? "Here's how invoice approval would run with an agent.\n\n```barry-workflow\n" + JSON.stringify({ title: "Invoice approval with an AI agent", nodes: [{ id: "1", label: "Invoice arrives", kind: "trigger", detail: "Email to ap@ inbox", tool: "Outlook" }, { id: "2", label: "Extract & match to PO", kind: "agent", detail: "Reads PDF, finds PO and receipt", tool: "SAP" }, { id: "3", label: "Within tolerance?", kind: "decision", detail: "±2% price, exact quantity" }, { id: "4", label: "Auto-approve", kind: "action", detail: "Post for payment run" }, { id: "5", label: "Over approval limit?", kind: "decision" }, { id: "6", label: "AP lead approves", kind: "human", detail: "Reviews agent summary" }, { id: "7", label: "Flag mismatch", kind: "agent", detail: "Drafts query to supplier" }, { id: "8", label: "Paid & archived", kind: "end" }], edges: [{ from: "1", to: "2" }, { from: "2", to: "3" }, { from: "3", to: "5", label: "Yes" }, { from: "3", to: "7", label: "No" }, { from: "5", to: "6", label: "Yes" }, { from: "5", to: "4", label: "No" }, { from: "6", to: "4" }, { from: "4", to: "8" }, { from: "7", to: "6" }] }) + "\n```\n\n- The agent handles matching and supplier queries\n- People only approve payments over the limit"
      : wantsAgent
      ? "I built **Invoice Triage** for you — it reads incoming invoices and routes them for approval.\n\n```barry-agent\n" + JSON.stringify({ name: "Invoice Triage", icon: "🧾", category: "Finance", description: "Reads incoming invoices, checks them against POs and routes anything over your approval limit to a person.", instructions: "Persona: You are an accounts-payable assistant.\n\nTask: Check each invoice against the PO, flag mismatches, and route approvals.\n\nGuardrails: Payments over the approval limit always go to a person.", inputType: "prompt", starters: ["Check this invoice against PO 4471", "Which invoices need approval today?"], integrations: ["outlook", "sap", "excel"] }, null, 2) + "\n```\n\nOpen it to add your AP policy as knowledge, or run it straight away."
      : `This is a **preview reply** (browser preview, model \`${p.model}\`). In the Mac app this comes from the real provider.\n\n- Streams token by token\n- Renders Markdown, tables and code\n\n| Feature | Status |\n|---|---|\n| Chat | ✅ |\n| Agents | ✅ |\n\n\`\`\`js\nconsole.log("Hello from Barry");\n\`\`\``;
    let i = 0;
    const thought = p.think && !["off", "low"].includes(p.think) ? "**Understanding the request.** The user wants a clear answer, so I'll check what they asked and plan the structure.\n\n**Planning.** Lead with the answer, then a short table and an example." : "";
    let j = 0, searched = !p.search, tooled = !(p.mcp && p.mcp.length);
    const tick = () => {
      if (!tooled) { tooled = true; ev({ type: "tool", server: p.mcp[0].name, name: "ask_wiki_question" }); setTimeout(() => { ev({ type: "tool_done", error: false }); tick(); }, 900); return; }
      if (!searched) { searched = true; ev({ type: "search_start" }); setTimeout(() => { ev({ type: "search", query: last.content.slice(0, 60) }); ev({ type: "sources", items: [{ url: "https://www.example.com/report", title: "Example report" }, { url: "https://news.example.org/a", title: "Example news" }] }); tick(); }, 900); return; }
      if (j < thought.length) { ev({ type: "thinking", text: thought.slice(j, j + 6) }); j += 6; return setTimeout(tick, 22); }
      if (mockCancelled[p.requestId]) return ev({ type: "done", cancelled: true });
      if (i >= text.length) return ev({ type: "done" });
      ev({ type: "delta", text: text.slice(i, i + 7) }); i += 7; setTimeout(tick, 14);
    };
    tick();
  }

  // ───────────────────────── state
  const DEFAULT_MODEL = { provider: "anthropic", id: "claude-sonnet-5-5" };
  function load() {
    let d = window.__BARRY_DATA__;
    if (!NATIVE) { try { d = JSON.parse(localStorage.getItem("barry-data") || "null"); } catch { d = null; } }
    d = d && typeof d === "object" ? d : {};
    const st = {
      version: 1,
      chats: Array.isArray(d.chats) ? d.chats : [],
      agents: Array.isArray(d.agents) ? d.agents : [],
      requested: d.requested || {},
      customIntegrations: d.customIntegrations || [],
      recentAgents: d.recentAgents || [],
      prompts: Array.isArray(d.prompts) ? d.prompts : [],
      connectors: d.connectors && typeof d.connectors === "object" ? d.connectors : {},
      customConnectors: Array.isArray(d.customConnectors) ? d.customConnectors : [],
      connectorClients: d.connectorClients && typeof d.connectorClients === "object" ? d.connectorClients : {},
      builtinClients: d.builtinClients && typeof d.builtinClients === "object" ? d.builtinClients : {},
      paneW: typeof d.paneW === "string" ? d.paneW : "",
      bcSplit: typeof d.bcSplit === "number" ? d.bcSplit : 0,
      monitorIntroSeen: !!d.monitorIntroSeen,
      onboarded: !!d.onboarded,
      picks: d.picks && Array.isArray(d.picks.items) ? d.picks : null,
      feed: Object.assign({ url: "", orgId: null, employeeId: null, employeeName: "", snapshot: null, briefing: null }, d.feed || {}),
      settings: Object.assign({ defaultModel: DEFAULT_MODEL, barryBaseUrl: "", barryModel: "barry-company", think: "on" }, d.settings || {}),
    };
    for (const c of st.chats) for (const m of c.messages || []) if (m.streaming) { m.streaming = false; if (!m.content && !m.error) m.error = "Interrupted."; }
    return st;
  }
  const S = load();
  const persist = debounce(() => bridge.call("save", { json: JSON.stringify(S) }), 350);
  const save = () => persist();

  const ui = {
    view: "chat", chatId: null, agentId: null, draftAgentId: null, draftModel: null, draftText: "", draftThink: null, openThoughts: new Set(), draftSearch: false, draftFeed: false, connectorId: null, connectorsTab: "directory", connectorQuery: "", connecting: {}, promptsTab: "mine", promptQuery: "", slash: null, feedBusy: false, imageJobs: new Set(),
    attachments: [], previewAttachments: [], previewText: "",
    pane: null, paneAuto: new Set(), paneSheet: 0,
    agentsTab: "mine", agentCats: new Set(), agentQuery: "", intCat: "All",
    streams: {}, keys: {}, models: { openai: [], anthropic: [], barry: D.FALLBACK_MODELS.barry }, barryLive: false,
    preview: { agentId: null, messages: [], requestId: null },
  };

  const PROV = {
    openai: { name: "OpenAI", logo: "assets/logos/openai.svg" },
    anthropic: { name: "Anthropic", logo: "assets/logos/anthropic.svg" },
    barry: { name: "Barry", logo: null },
  };
  const logoHTML = (p, cls = "") => p === "barry"
    ? `<span class="logo barry ${cls}">B</span>`
    : `<span class="logo ${cls}"><img src="${PROV[p] ? PROV[p].logo : ""}" alt="${esc(PROV[p] ? PROV[p].name : p)}"></span>`;

  // ───────────────────────── models
  function prettyOpenAI(id) {
    if (/^gpt-/i.test(id)) { const parts = id.slice(4).split("-"); return "GPT-" + parts[0] + (parts.length > 1 ? " " + parts.slice(1).map(cap).join(" ") : ""); }
    if (/^chatgpt/i.test(id)) return "ChatGPT " + id.split("-").slice(1).map(cap).join(" ");
    return id;
  }
  function filterOpenAI(list) {
    const ver = id => { const m = id.match(/(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };
    const rank = id => /-pro\b/.test(id) ? 1 : /mini/.test(id) ? 2 : /nano/.test(id) ? 3 : 0;
    return list.map(m => m.id)
      .filter(id => /^(gpt-|o\d|chatgpt)/.test(id))
      .filter(id => !/(audio|realtime|tts|transcribe|image|search|live|whisper|translate|codex|healthcare|embedding|instruct|moderation|diarize)/.test(id))
      .filter(id => !/-\d{4}-\d{2}-\d{2}$/.test(id))
      .sort((a, b) => (b.startsWith("gpt") - a.startsWith("gpt")) || ver(b) - ver(a) || rank(a) - rank(b) || a.localeCompare(b))
      .map(id => ({ id, name: prettyOpenAI(id) }));
  }
  function modelName(m) {
    if (!m) return "Choose a model";
    if (m.provider === "barry") return "Barry Ember";
    const f = (ui.models[m.provider] || []).find(x => x.id === m.id);
    if (f) return f.name;
    if (m.provider === "openai") return prettyOpenAI(m.id);
    const fb = D.FALLBACK_MODELS.anthropic.find(x => x.id === m.id);
    return fb ? fb.name : m.id;
  }
  async function loadModels() {
    try { ui.keys = (await bridge.call("keysStatus")) || {}; } catch { ui.keys = {}; }
    await Promise.all(["openai", "anthropic"].map(async p => {
      const fallback = p === "openai" ? D.FALLBACK_MODELS.openai.map(m => ({ id: m.id, name: prettyOpenAI(m.id) })) : D.FALLBACK_MODELS.anthropic;
      if (!ui.keys[p]) { ui.models[p] = fallback; return; }
      try {
        const r = await bridge.call("listModels", { provider: p });
        ui.models[p] = r && r.ok && r.models.length ? (p === "openai" ? filterOpenAI(r.models) : r.models.map(m => ({ id: m.id, name: m.name || m.id }))) : fallback;
      } catch { ui.models[p] = fallback; }
    }));
    await checkBarry();
    // Suggestions need a model with a key; the start screen may have drawn before keys loaded.
    if ($("#picks")) refreshPicksIfStale();
    try { ui.providerReady = (await bridge.call("builtinStatus", {})) || {}; } catch { ui.providerReady = {}; }
    renderSide();
    $$(".mp-btn > span:not(.logo)").forEach(el => { const mp = el.closest(".mp"); if (mp) el.textContent = modelName(currentModelFor(mp.dataset.mp)); });
    if (ui.view === "integrations") renderMain();
  }
  // A provider can sign in when this copy of Barry has a registered app for it (built in, or the company's own).
  const providerReady = p => !!((ui.providerReady || {})[p] || (S.builtinClients || {})[p]);
  async function checkBarry() {
    ui.barryLive = false;
    if (!S.settings.barryBaseUrl) return;
    try { const r = await bridge.call("listModels", { provider: "barry", baseURL: S.settings.barryBaseUrl }); ui.barryLive = !!(r && r.ok); } catch {}
  }

  // ───────────────────────── markdown (small, safe: everything is escaped first)
  function inline(s) {
    const codes = [];
    s = esc(s).replace(/`([^`\n]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a data-href="$2">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a data-href="$2">$2</a>')
      .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
      .replace(/__([^_\n]+)__/g, "<strong>$1</strong>")
      .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, "$1<em>$2</em>")
      .replace(/(^|[^_\w])_([^_\n]+)_(?!\w)/g, "$1<em>$2</em>")
      .replace(/~~([^~\n]+)~~/g, "<del>$1</del>");
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
  }
  function codeBlock(code, lang) {
    return `<div class="code"><div class="code-head"><span>${esc(lang || "text")}</span><button data-action="copy-code">${icon("copy")}Copy</button></div><pre><code>${esc(code)}</code></pre></div>`;
  }
  const RE = {
    fence: /^\s*```\s*([\w+#.-]*)\s*(.*)$/, close: /^\s*```\s*$/, heading: /^(#{1,6})\s+(.*)$/, hr: /^\s*([-*_])(\s*\1){2,}\s*$/,
    quote: /^\s*>\s?/, list: /^(\s*)([-*+]|\d+[.)])\s+(.*)$/, tableSep: /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/,
  };
  function md(src, opts = {}) {
    const lines = String(src || "").replace(/\r\n/g, "\n").split("\n");
    const out = []; let i = 0, agentIdx = 0, vizIdx = 0, imgIdx = 0, fileIdx = 0;
    const isBlockStart = l => RE.fence.test(l) || RE.heading.test(l) || RE.hr.test(l) || RE.quote.test(l) || RE.list.test(l);
    const cells = l => l.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim());
    while (i < lines.length) {
      const line = lines[i];
      const f = line.match(RE.fence);
      if (f) {
        const lang = f[1]; const attrs = f[2] || ""; const buf = []; let closed = false; i++;
        while (i < lines.length) { if (RE.close.test(lines[i])) { closed = true; i++; break; } buf.push(lines[i]); i++; }
        if (lang === "barry-agent" && opts.agentCard) out.push(opts.agentCard(agentIdx++, buf.join("\n"), closed));
        else if ((lang === "barry-chart" || lang === "barry-workflow") && opts.viz) out.push(opts.viz(lang, buf.join("\n"), closed, vizIdx++));
        else if (lang === "barry-image" && opts.image) out.push(opts.image(imgIdx++, buf.join("\n"), closed));
        else if (lang === "barry-file" && opts.file) out.push(opts.file(fileIdx++, buf.join("\n"), closed, attrs));
        else out.push(codeBlock(buf.join("\n"), lang));
        continue;
      }
      if (!line.trim()) { i++; continue; }
      let m;
      if ((m = line.match(RE.heading))) { const n = Math.min(m[1].length + 1, 4); out.push(`<h${n}>${inline(m[2])}</h${n}>`); i++; continue; }
      if (RE.hr.test(line)) { out.push("<hr>"); i++; continue; }
      if (RE.quote.test(line)) { const buf = []; while (i < lines.length && RE.quote.test(lines[i])) buf.push(lines[i++].replace(RE.quote, "")); out.push(`<blockquote>${md(buf.join("\n"), opts)}</blockquote>`); continue; }
      if (line.includes("|") && i + 1 < lines.length && RE.tableSep.test(lines[i + 1])) {
        const head = cells(line); i += 2; const rows = [];
        while (i < lines.length && lines[i].includes("|") && lines[i].trim()) rows.push(cells(lines[i++]));
        out.push(`<table><thead><tr>${head.map(h => `<th>${inline(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
        continue;
      }
      if (RE.list.test(line)) {
        const items = [];
        while (i < lines.length) {
          const l = lines[i]; const lm = l.match(RE.list);
          if (lm) { items.push({ indent: lm[1].replace(/\t/g, "    ").length, tag: /\d/.test(lm[2]) ? "ol" : "ul", text: lm[3] }); i++; continue; }
          if (!l.trim()) { if (i + 1 < lines.length && RE.list.test(lines[i + 1])) { i++; continue; } break; }
          if (/^\s{2,}/.test(l) && items.length && !isBlockStart(l)) { items[items.length - 1].text += "\n" + l.trim(); i++; continue; }
          break;
        }
        let html = ""; const stack = [];
        for (const it of items) {
          while (stack.length && it.indent < stack[stack.length - 1].indent) html += `</li></${stack.pop().tag}>`;
          const top = stack[stack.length - 1];
          const body = inline(it.text).replace(/\n/g, "<br>");
          if (!top || it.indent > top.indent) { html += `<${it.tag}><li>${body}`; stack.push({ indent: it.indent, tag: it.tag }); }
          else html += `</li><li>${body}`;
        }
        while (stack.length) html += `</li></${stack.pop().tag}>`;
        out.push(html); continue;
      }
      const buf = [];
      while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i]) && !(lines[i].includes("|") && i + 1 < lines.length && RE.tableSep.test(lines[i + 1]))) buf.push(lines[i++]);
      out.push(`<p>${buf.map(inline).join("<br>")}</p>`);
    }
    return out.join("");
  }

  // ───────────────────────── agents model
  const bankById = id => D.COMPANY_AGENTS.find(a => a.id === id);
  const isBuiltinBank = a => !!(a && a.id.startsWith("bank-"));
  function agentById(id) {
    if (!id) return null;
    const own = S.agents.find(a => a.id === id);
    if (own) return own;
    const b = bankById(id);
    return b ? Object.assign({ model: null, knowledge: [], formFields: [], bank: true }, b) : null;
  }
  const bankAgents = () => [...D.COMPANY_AGENTS.map(a => agentById(a.id)), ...S.agents.filter(a => a.inBank)];
  function normalizeSpec(spec) {
    return {
      name: trunc(String(spec.name || "New agent").trim(), 80),
      icon: firstEmoji(spec.icon) || "🤖",
      description: String(spec.description || "").trim(),
      category: D.CATEGORIES.includes(spec.category) ? spec.category : "Productivity",
      instructions: String(spec.instructions || "").trim(),
      inputType: spec.inputType === "form" ? "form" : "prompt",
      formFields: Array.isArray(spec.formFields) ? spec.formFields.slice(0, 8).map(f => ({ id: uid(), label: String(f.label || "Field"), placeholder: String(f.placeholder || ""), multiline: !!f.multiline })) : [],
      starters: Array.isArray(spec.starters) ? spec.starters.map(String).filter(Boolean).slice(0, 6) : [],
      integrations: Array.isArray(spec.integrations) ? spec.integrations.filter(id => D.INTEGRATIONS.some(x => x.id === id)) : [],
    };
  }
  const newAgent = (spec, extra = {}) => Object.assign({ id: "ag-" + uid(), model: null, knowledge: [], inBank: false, source: "user", createdAt: nowISO(), updatedAt: nowISO() }, normalizeSpec(spec), extra);
  function parseAgentJSON(raw) {
    const tries = [raw, raw.replace(/,\s*([}\]])/g, "$1"), (raw.match(/\{[\s\S]*\}/) || [""])[0]];
    for (const t of tries) { try { const o = JSON.parse(t); if (o && typeof o === "object" && o.name) return o; } catch {} }
    return null;
  }
  const extractAgentBlocks = text => { const re = /```barry-agent[^\n]*\n([\s\S]*?)\n\s*```/g; const out = []; let m; while ((m = re.exec(text))) out.push(m[1]); return out; };
  function processAgentBlocks(chat, m) {
    const blocks = extractAgentBlocks(m.content);
    if (!blocks.length) return false;
    m.agentIds = m.agentIds || []; m.agentUpdated = m.agentUpdated || [];
    let changed = false;
    blocks.forEach((raw, i) => {
      if (m.agentIds[i]) return;
      const spec = parseAgentJSON(raw);
      if (!spec) return;
      const name = String(spec.name || "").toLowerCase();
      const existing = chat && S.agents.find(a => a.builtInChat === chat.id && a.name.toLowerCase() === name);
      if (existing) { Object.assign(existing, normalizeSpec(spec), { updatedAt: nowISO() }); m.agentIds[i] = existing.id; m.agentUpdated[i] = true; toast(`${existing.icon} ${existing.name} updated`); }
      else { const a = newAgent(spec, { source: "chat", builtInChat: chat ? chat.id : null }); S.agents.unshift(a); m.agentIds[i] = a.id; toast(`${a.icon} ${a.name} added to your agents`); }
      changed = true;
    });
    if (changed) { save(); renderSide(); }
    return changed;
  }
  function touchRecentAgent(id) { S.recentAgents = [id, ...S.recentAgents.filter(x => x !== id)].slice(0, 5); save(); }

  // ───────────────────────── system prompts
  const today = () => new Date().toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  function barrySystem() {
    const mine = S.agents.map(a => a.name).slice(0, 40);
    return `You are Barry, the AI assistant in the Barry desktop app for companies. Today is ${today()}. Be clear, practical and concise, and use Markdown (headings, lists, tables, code blocks) when it helps.

The app has three areas: Chat (here); Agents — custom AI assistants with their own instructions, knowledge files and capabilities, plus a Company bank of shared agents; and Integrations — connections to company tools (Google Drive, SharePoint, Outlook, Slack, Jira, Salesforce…). Integrations are still being built and are not live, so never claim you took an action in an external tool.

## Building agents
When the user asks you to build, create, make or set up an agent (or assistant, bot, copilot or GPT), design it and add it to their Agents by writing ONE fenced code block with the language tag \`barry-agent\` that contains a single JSON object:
{
  "name": "Short Title Case name",
  "icon": "one emoji",
  "description": "One or two sentences for the agent card.",
  "category": one of ${JSON.stringify(D.CATEGORIES)},
  "instructions": "Detailed system instructions written to the agent in the second person, with sections: Persona, Task, Steps, Format, Guardrails.",
  "inputType": "prompt" or "form",
  "formFields": [{"label": "...", "placeholder": "...", "multiline": false}],
  "starters": ["3–4 example requests a user might send"],
  "integrations": ids from ${JSON.stringify(D.INTEGRATIONS.map(x => x.id))} that would help (can be empty)
}
Only include formFields when inputType is "form" (use a form when the agent always needs the same structured inputs). Write one short sentence before the block saying what you built, and one or two after it on how to use it or what to refine. The app adds the agent to the user's Agents automatically and shows a card, so never ask the user to copy the JSON. If the user asks to change an agent you built earlier in this conversation, write a new barry-agent block with the same name containing the complete updated agent. If the request is vague, make sensible assumptions instead of asking lots of questions.

The user's current agents: ${mine.length ? mine.join(", ") : "none yet"}.

## Charts
When the user asks for a chart or graph, asks to visualise, plot or compare numbers, or when a chart would clearly make data easier to read, write ONE fenced code block with the language tag \`barry-chart\` containing a JSON object:
{"type": "bar" | "line" | "area" | "pie" | "doughnut" | "radar" | "scatter", "title": "Short title", "labels": ["x-axis labels"], "datasets": [{"label": "Series name", "data": [numbers]}], "unit": "optional: %, $, hrs, tons…", "stacked": false, "horizontal": false, "xLabel": "", "yLabel": ""}
Use numbers from the conversation or attached files; if you estimate, say so in the text. Keep labels short. Follow the block with one or two sentences of insight. The app draws it as an animated chart, so never explain the JSON.

## Images
When the user asks you to create, draw, design or generate an image, picture, illustration, logo idea, icon or photo, write ONE fenced code block with the language tag \`barry-image\` containing JSON: {"prompt": "a detailed visual description: subject, style, composition, colours, lighting", "size": "1024x1024" | "1536x1024" | "1024x1536"}. The app creates the image with an image model and shows it. Say one short line before it. Never claim you can't make images.

## Files
Files: when the user asks you to create a file (document, report, letter, spreadsheet, CSV, table export, template, web page, image, data) or to change a file they attached, write a fenced code block whose info string is \`barry-file name="File name.ext"\` with the file's complete content inside. The app opens it in a preview panel beside the chat, where the user can download it.
- .docx for Word documents and .pdf for PDFs: write the content as Markdown (headings, lists, tables, bold); it becomes a formatted document.
- .xlsx or .csv for spreadsheets: CSV with a header row; quote cells containing commas or quotes; plain numbers without currency symbols or thousands separators. Cells may hold Excel formulas starting with = (e.g. =C2*0.2 or =SUM(C2:C9)); quote a formula that contains a comma. For a workbook with several sheets, start each sheet with a line \`### Sheet: Sheet name\`.
- .html for web pages (one self-contained file with inline CSS/JS), .svg for vector images, .md, .txt, .json or source-code extensions otherwise.
- Attached files arrive inside <attached_file name="…"> tags as text; spreadsheets use the same "### Sheet:" + CSV layout, slides use "## Slide N" sections.
- To edit a file, return the WHOLE updated file in a new barry-file block with the SAME file name (keep the extension unless asked to convert), so it shows as a new version. Never return only the changed part.
After the block, add one or two sentences on what's in it or what changed. Don't repeat the file's content outside the block.

## Workflows
When the user asks for a workflow, process, automation, pipeline, flowchart, approval flow or "how would this work step by step", write ONE fenced code block with the language tag \`barry-workflow\` containing a JSON object:
{"title": "Short title", "nodes": [{"id": "1", "label": "Short step name", "kind": "trigger" | "action" | "agent" | "decision" | "human" | "tool" | "end", "detail": "One short line", "tool": "optional system, e.g. Outlook"}], "edges": [{"from": "1", "to": "2", "label": "optional; label decision branches, e.g. Yes / No"}]}
Use 4–14 nodes. Start with a trigger and finish with an end node. Use decision nodes with labelled branches, "agent" for steps an AI agent does and "human" where a person reviews or approves. After the block, summarise in a few bullets. The app draws it as an interactive diagram, so never explain the JSON.
`;
  }
  function agentSystem(a) {
    let s = `You are "${a.name}", an AI agent running inside Barry, a company AI workspace. Today is ${today()}.\n\n${a.instructions || a.description || "Be helpful, accurate and concise."}`;
    s += `\n\nYou can show visuals: for charts write a \`barry-chart\` JSON block ({"type","title","labels","datasets":[{"label","data"}],"unit"}); for processes write a \`barry-workflow\` JSON block ({"title","nodes":[{"id","label","kind":"trigger|action|agent|decision|human|tool|end","detail"}],"edges":[{"from","to","label"}]}). The app renders them.`;
    if (a.integrations && a.integrations.length) {
      const names = a.integrations.map(id => (D.INTEGRATIONS.find(x => x.id === id) || {}).name).filter(Boolean).join(", ");
      s += `\n\nIntegrations configured for you (${names}) are not connected yet. If a task needs one, say so briefly and give the user output they can paste into that tool. Never claim you performed an action in an external system.`;
    }
    if (a.knowledge && a.knowledge.length) {
      let budget = 240000;
      s += "\n\n# Knowledge\nThe following documents are your source of truth. Prefer them over general knowledge and cite the file name when you use them.\n";
      for (const k of a.knowledge) {
        if (budget <= 0) break;
        const t = String(k.text || "").slice(0, budget); budget -= t.length;
        s += `\n<document name="${k.name}">\n${t}\n</document>\n`;
      }
    }
    return s;
  }

  // ───────────────────────── streaming
  // Effort levels (Claude's Low → Max). Older chats stored off / on / deep.
  const EFFORTS = [["low", "Low"], ["medium", "Medium"], ["high", "High"], ["xhigh", "Extra"], ["max", "Max"]];
  const normEffort = t => ({ off: "low", on: "medium", deep: "xhigh" })[t] || (EFFORTS.some(e => e[0] === t) ? t : "medium");
  const effortLabel = t => EFFORTS.find(e => e[0] === normEffort(t))[1];
  const reasons = t => normEffort(t) !== "low";
  const thinkCapable = m => !!m && (m.provider === "anthropic" ? !/-4-5|claude-3/.test(m.id) : m.provider === "openai" ? /^(gpt-5|gpt-6|o[1-9])/.test(m.id) : false);
  function stream({ model, system, messages, think = "off", search = false, mcp = [], onDelta, onThinking, onSearch, onTool, onDone, onError }) {
    const requestId = "r-" + uid();
    handlers[requestId] = { onDelta, onThinking, onSearch, onTool, onDone, onError };
    const modelId = model.provider === "barry" ? (S.settings.barryModel || "barry-company") : model.id;
    Promise.resolve(bridge.call("chat", { requestId, provider: model.provider, model: modelId, system, messages, think: thinkCapable(model) ? normEffort(think) : "low", search: model.provider !== "barry" && !!search, mcp: model.provider === "barry" ? [] : mcp, baseURL: S.settings.barryBaseUrl || "" }))
      .catch(err => { const h = handlers[requestId]; delete handlers[requestId]; if (h) h.onError({ message: String(err && err.message || err) }); });
    return requestId;
  }
  function onEvent(e) {
    const h = handlers[e.requestId];
    if (!h) return;
    if (e.type === "delta") h.onDelta(e.text || "");
    else if (e.type === "thinking" || e.type === "thinking_start") { if (h.onThinking) h.onThinking(e.text || ""); }
    else if (e.type === "search_start" || e.type === "search" || e.type === "sources") { if (h.onSearch) h.onSearch(e); }
    else if (e.type === "tool" || e.type === "tool_done") { if (h.onTool) h.onTool(e); }
    else if (e.type === "done") { delete handlers[e.requestId]; h.onDone(e); }
    else if (e.type === "error") { delete handlers[e.requestId]; h.onError(e); }
  }
  function apiMessages(messages, uptoId) {
    const out = [];
    for (const m of messages) {
      if (m.id === uptoId) break;
      if (m.role === "assistant" && (m.error || !String(m.content || "").trim())) continue;
      let content = String(m.content || "");
      if (m.role === "user" && m.attachments && m.attachments.length) content += m.attachments.map(a => `\n\n<attached_file name="${a.name}">\n${a.text || "(no text could be extracted)"}\n</attached_file>`).join("");
      if (out.length && out[out.length - 1].role === m.role) out[out.length - 1].content += "\n\n" + content;
      else out.push({ role: m.role, content });
    }
    while (out.length && out[0].role !== "user") out.shift();
    return out;
  }
  // Follow the reply only while the reader is at the bottom; scrolling up pauses it.
  const follow = { thread: true, pthread: true };
  const distBottom = t => t.scrollHeight - t.scrollTop - t.clientHeight;
  function pinBottom(t) { if (!t) return; t._prog = true; t.scrollTop = t.scrollHeight; setTimeout(() => { t._prog = false; }, 80); }
  function updateJump() {
    const btn = $(".jump-latest"), t = $("#thread");
    if (!btn || !t) return;
    btn.classList.toggle("show", !follow.thread && distBottom(t) > 80);
    btn.querySelector("span").textContent = isStreaming(currentChat()) ? "New reply below" : "Jump to latest";
  }
  const rafQueue = new Map();
  function scheduleUpdate(chat, m) {
    if (rafQueue.has(m.id)) return;
    rafQueue.set(m.id, requestAnimationFrame(() => { rafQueue.delete(m.id); updateMsgDOM(chat, m); }));
  }
  // Patch the page in place instead of replacing it, so file cards, shimmers and their animations
  // are not rebuilt (and do not flash) on every streamed chunk. Live charts are kept as they are.
  function morph(target, html) {
    const tpl = document.createElement("template");
    tpl.innerHTML = html;
    morphChildren(target, tpl.content);
  }
  function morphChildren(from, to) {
    const a = [...from.childNodes], b = [...to.childNodes];
    b.forEach((n, i) => { if (a[i]) morphNode(from, a[i], n); else from.appendChild(n); });
    for (let i = b.length; i < a.length; i++) a[i].remove();
  }
  function morphNode(parent, o, n) {
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) { parent.replaceChild(n, o); return; }
    if (o.nodeType === 3 || o.nodeType === 8) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    if (o.nodeType !== 1) return;
    if (n.classList.contains("viz-slot") && vizCache.get(n.dataset.key) === o) return;
    if (o.tagName === "IFRAME") { if (o.getAttribute("srcdoc") !== n.getAttribute("srcdoc")) parent.replaceChild(n, o); return; }
    for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
    for (const { name, value } of [...n.attributes]) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
    morphChildren(o, n);
  }
  // While a reply streams the view stays where it is: the text grows downward past the fold and the
  // reader scrolls when they want to (the "New reply below" pill offers a jump).
  function updateMsgDOM(chat, m) {
    const el = document.getElementById("m-" + m.id);
    if (!el) return;
    const thread = el.closest(".thread");
    const st = thread ? thread.scrollTop : 0;
    const body = el.querySelector(".body");
    if (body) { morph(body, asstBody(chat, m)); mountViz(body); }
    if (ui.pane) queuePane();
    if (thread && thread.scrollTop !== st) { thread._prog = true; thread.scrollTop = st; setTimeout(() => { thread._prog = false; }, 80); }
    updateJump();
  }
  // A new turn: bring the question to the top of the view and keep room for the reply under it.
  function anchorTurn(chat) {
    const t = $("#thread");
    const msgs = chat.messages, last = msgs[msgs.length - 1];
    const user = [...msgs].reverse().find(x => x.role === "user");
    const uEl = user && document.getElementById("m-" + user.id), aEl = last && document.getElementById("m-" + last.id);
    if (!t || !uEl || !aEl) { scrollThreadBottom(); return; }
    ui.fill = { id: last.id, px: Math.max(0, t.clientHeight - uEl.offsetHeight - 72) };
    aEl.style.minHeight = ui.fill.px + "px";
    follow.thread = false;
    t._prog = true;
    t.scrollTop = Math.max(0, t.scrollTop + uEl.getBoundingClientRect().top - t.getBoundingClientRect().top - 16);
    setTimeout(() => { t._prog = false; }, 80);
    updateJump();
  }

  // ───────────────────────── chat logic
  const currentChat = () => S.chats.find(c => c.id === ui.chatId) || null;
  const isStreaming = chat => !!(chat && ui.streams[chat.id]);
  function currentModelFor(scope) {
    if (scope === "main") {
      const chat = currentChat();
      if (chat) return chat.model;
      const ag = agentById(ui.draftAgentId);
      return ui.draftModel || (ag && ag.model) || S.settings.defaultModel;
    }
    return S.settings.defaultModel;
  }
  function currentThink() {
    const chat = currentChat();
    return normEffort((chat && chat.think) || ui.draftThink || S.settings.think || "medium");
  }
  const makeTitle = t => trunc(String(t || "New chat").replace(/\s+/g, " ").replace(/^\*\*[^*]+\*\*\s*/, "").trim(), 52) || "New chat";

  function sendMain(textOverride) {
    const ta = $('[data-composer="main"]');
    const text = String(textOverride != null ? textOverride : (ta ? ta.value : "")).trim();
    if (!text && !ui.attachments.length) return;
    let chat = currentChat();
    if (chat && isStreaming(chat)) return;
    if (!chat) {
      chat = { id: "c-" + uid(), title: "", think: currentThink(), search: !!ui.draftSearch, feedContext: !!ui.draftFeed, mcpOff: (ui.draftMcpOff || []).slice(), model: Object.assign({}, currentModelFor("main")), agentId: ui.draftAgentId || null, messages: [], createdAt: nowISO(), updatedAt: nowISO() };
      S.chats.unshift(chat); ui.chatId = chat.id; ui.draftAgentId = null; ui.draftModel = null; ui.draftThink = null; ui.draftSearch = false; ui.draftFeed = false; ui.draftMcpOff = [];
    }
    chat.messages.push({ id: "m-" + uid(), role: "user", content: text || "Please review the attached files.", attachments: ui.attachments.map(a => ({ name: a.name, chars: a.chars, text: a.text })), createdAt: nowISO() });
    if (!chat.title) chat.title = makeTitle(text || (ui.attachments[0] && ui.attachments[0].name));
    ui.attachments = []; ui.draftText = "";
    if (chat.agentId) touchRecentAgent(chat.agentId);
    startAssistant(chat);
  }
  function startAssistant(chat) {
    const think = thinkCapable(chat.model) ? normEffort(chat.think || "medium") : "low";
    const am = { id: "m-" + uid(), role: "assistant", content: "", model: Object.assign({}, chat.model), createdAt: nowISO(), streaming: true, think, startedAt: Date.now() };
    chat.messages.push(am); chat.updatedAt = nowISO();
    S.chats.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    save();
    const agent = agentById(chat.agentId);
    const finish = () => {
      am.streaming = false; delete ui.streams[chat.id];
      (am.toolCalls || []).forEach(t => { t.done = true; });
      if (am.thoughtMs == null && am.startedAt) am.thoughtMs = Date.now() - am.startedAt;
      processAgentBlocks(chat, am);
      processImageBlocks(chat, am);
      chat.updatedAt = nowISO(); save();
      if (ui.view === "chat" && ui.chatId === chat.id) renderMainKeepScroll(true);
      renderSide();
    };
    ui.streams[chat.id] = stream({
      model: chat.model, system: systemForChat(chat, agent), messages: apiMessages(chat.messages, am.id), think, search: !!chat.search, mcp: activeMCP(chat),
      onTool: e => {
        am.toolCalls = am.toolCalls || [];
        if (e.type === "tool") am.toolCalls.push({ server: e.server, name: e.name, done: false });
        else { const t = [...am.toolCalls].reverse().find(x => !x.done); if (t) { t.done = true; t.error = !!e.error; } }
        scheduleUpdate(chat, am);
      },
      onThinking: t => { am.thinking = (am.thinking || "") + t; scheduleUpdate(chat, am); },
      onSearch: e => { applySearchEvent(am, e); scheduleUpdate(chat, am); },
      onDelta: t => { if (!am.content && am.startedAt) am.thoughtMs = Date.now() - am.startedAt; am.content += t; am.searching = false; if (am.content.includes("```barry-agent")) processAgentBlocks(chat, am); if (am.content.includes("```barry-image")) processImageBlocks(chat, am); scheduleUpdate(chat, am); },
      onDone: finish,
      onError: e => { am.error = e.message || "Request failed."; am.errorCode = e.code || ""; finish(); },
    });
    if (ui.view === "chat" && ui.chatId === chat.id) { ui.fill = null; render(); anchorTurn(chat); } else renderSide();
  }
  function stopStream(scope) {
    const rid = scope === "preview" ? ui.preview.requestId : ui.streams[ui.chatId];
    if (rid) bridge.call("cancel", { requestId: rid });
  }
  function regenerate(chat) {
    if (!chat || isStreaming(chat)) return;
    const last = chat.messages[chat.messages.length - 1];
    if (last && last.role === "assistant") chat.messages.pop();
    startAssistant(chat);
  }

  // ───────────────────────── preview (agent editor)
  function sendPreview(textOverride) {
    const a = agentById(ui.agentId); if (!a) return;
    const p = ui.preview;
    if (p.requestId) return;
    const ta = $('[data-composer="preview"]');
    const text = String(textOverride != null ? textOverride : (ta ? ta.value : "")).trim();
    if (!text && !ui.previewAttachments.length) return;
    p.messages.push({ id: "m-" + uid(), role: "user", content: text || "Please review the attached files.", attachments: ui.previewAttachments.map(x => ({ name: x.name, chars: x.chars, text: x.text })) });
    ui.previewAttachments = []; ui.previewText = "";
    const model = a.model || S.settings.defaultModel;
    const think = thinkCapable(model) ? normEffort(S.settings.think || "medium") : "low";
    const am = { id: "m-" + uid(), role: "assistant", content: "", model: Object.assign({}, model), streaming: true, think, startedAt: Date.now() };
    p.messages.push(am);
    const fin = () => { am.streaming = false; p.requestId = null; processImageBlocks(null, am); if (ui.view === "agent") renderPreview(); };
    p.requestId = stream({
      model, system: agentSystem(a), messages: apiMessages(p.messages, am.id), think,
      onThinking: t => { am.thinking = (am.thinking || "") + t; scheduleUpdate(null, am); },
      onDelta: t => { if (!am.content) am.thoughtMs = Date.now() - am.startedAt; am.content += t; scheduleUpdate(null, am); },
      onDone: fin, onError: e => { am.error = e.message || "Request failed."; am.errorCode = e.code || ""; fin(); },
    });
    renderPreview();
    follow.pthread = true; pinBottom($("#pthread"));
  }

  // ───────────────────────── rendering: sidebar
  function groupChats() {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const t0 = start.getTime(), day = 864e5;
    const g = { Today: [], Yesterday: [], "Previous 7 days": [], "Previous 30 days": [], Older: [] };
    for (const c of [...S.chats].sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""))) {
      const t = new Date(c.updatedAt || c.createdAt).getTime();
      (t >= t0 ? g.Today : t >= t0 - day ? g.Yesterday : t >= t0 - 7 * day ? g["Previous 7 days"] : t >= t0 - 30 * day ? g["Previous 30 days"] : g.Older).push(c);
    }
    return Object.entries(g).filter(([, v]) => v.length);
  }
  function renderSide() {
    const recent = S.recentAgents.map(agentById).filter(Boolean).slice(0, 4);
    const groups = groupChats();
    const chatItem = c => {
      const ag = agentById(c.agentId);
      return `<button class="side-item ${ui.view === "chat" && ui.chatId === c.id ? "on" : ""}" data-action="open-chat" data-id="${c.id}">
        ${ag ? `<span class="em">${esc(ag.icon)}</span>` : ""}<span class="t">${esc(c.title || "New chat")}</span>
        ${ui.streams[c.id] ? '<span class="dot"></span>' : ""}
        <span class="acts"><span data-action="chat-menu" data-id="${c.id}" title="More">${icon("more")}</span></span></button>`;
    };
    $("#side").innerHTML = `
      <div class="brand"><span class="logo-word">Barry<i>.</i></span><span class="grow"></span>
        <button class="icon-btn" data-action="toggle-side" title="Hide sidebar (⌃⌘S)">${icon("sidebar")}</button></div>
      <nav class="nav">
        <button data-action="new-chat">${icon("newChat")}New chat<kbd>⌘N</kbd></button>
        <button data-action="search">${icon("search")}Search chats<kbd>⌘K</kbd></button>
      </nav>
      <nav class="nav" style="margin-top:12px">
        <button class="${ui.view === "chat" ? "on" : ""}" data-action="go" data-view="chat">${icon("chat")}Chat</button>
        <button class="${ui.view === "mywork" ? "on" : ""}" data-action="go" data-view="mywork">${icon("pulse")}My Work${feedSnapshot() ? `<span class="count">${feedSnapshot().source === "live" ? '<i class="live-dot"></i>' : "sample"}</span>` : ""}</button>
        <button class="${ui.view === "tasks" ? "on" : ""}" data-action="go" data-view="tasks">${icon("tasks")}Tasks${tasksOpen().length ? `<span class="count task-count">${tasksOpen().length}</span>` : ""}</button>
        <button class="${ui.view === "agents" || ui.view === "agent" ? "on" : ""}" data-action="go" data-view="agents">${icon("agents")}Agents<span class="count">${S.agents.length || ""}</span></button>
        <button class="${ui.view === "prompts" ? "on" : ""}" data-action="go" data-view="prompts">${icon("bookmark")}Prompts<span class="count">${S.prompts.length || ""}</span></button>
        <button class="${ui.view === "connectors" || ui.view === "connector" || ui.view === "integrations" ? "on" : ""}" data-action="go" data-view="connectors">${icon("integrations")}Connectors<span class="count">${Object.values(S.connectors).filter(x => x.connected).length || ""}</span></button>
      </nav>
      <div class="side-scroll">
        ${recent.length ? `<div class="side-label">Agents</div>${recent.map(a => `<button class="side-item" data-action="run-agent" data-id="${a.id}"><span class="em">${esc(a.icon)}</span><span class="t">${esc(a.name)}</span></button>`).join("")}` : ""}
        ${groups.length ? groups.map(([label, list]) => `<div class="side-label">${label}</div>${list.map(chatItem).join("")}`).join("") : `<div class="side-label">Chats</div><div class="side-empty">Your conversations will appear here.</div>`}
      </div>
      <div class="side-foot">
        <nav class="nav"><button data-action="settings">${icon("settings")}Settings<kbd>⌘,</kbd></button></nav>
      </div>`;
  }

  // ───────────────────────── rendering: main
  const expandBtn = () => `<button class="icon-btn expand-side" data-action="toggle-side" title="Show sidebar">${icon("sidebar")}</button>`;
  function render() { renderSide(); renderMain(); }
  function renderMain() {
    const m = $("#main");
    if (ui.view === "agents") m.innerHTML = viewAgents();
    else if (ui.view === "agent") m.innerHTML = viewAgentEditor();
    else if (ui.view === "integrations") m.innerHTML = viewIntegrations();
    else if (ui.view === "mywork") m.innerHTML = viewMyWork();
    else if (ui.view === "prompts") m.innerHTML = viewPrompts();
    else if (ui.view === "connectors") m.innerHTML = viewConnectors();
    else if (ui.view === "connector") m.innerHTML = viewConnector();
    else if (ui.view === "tasks") m.innerHTML = viewTasks();
    else if (ui.view === "barry-call" && ag) m.innerHTML = viewBarryCall();
    else m.innerHTML = viewChat();
    $$("textarea[data-composer], textarea.autosize").forEach(autosize);
    mountViz(m);
    if (ui.view === "mywork") requestAnimationFrame(mountMyWork);
    if (ui.view === "tasks") requestAnimationFrame(mountOrbs);
    if (ui.view === "barry-call" && ag) requestAnimationFrame(() => { const o = $("#bc-orb"); if (o && !o._orb) { o._orb = makeOrb(o, "thinking"); o.dataset.on = "1"; } bcOrbLoop(); });
    const bl = $("#barry-launcher"); if (bl) bl.hidden = ui.view === "barry-call";
    renderPane();
  }
  // noPin: keep the reader exactly where they are (used when a reply finishes).
  function renderMainKeepScroll(noPin) {
    const t = $("#thread"); const st = t ? t.scrollTop : 0;
    renderMain();
    const t2 = $("#thread");
    if (t2) { if (follow.thread && !noPin) pinBottom(t2); else { t2._prog = true; t2.scrollTop = st; setTimeout(() => { t2._prog = false; }, 80); } }
    updateJump();
  }
  function scrollThreadBottom() { follow.thread = true; pinBottom($("#thread")); updateJump(); }
  function autosize(ta) { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 240) + "px"; }

  // Model picker: a short list of the main models (number keys pick them), Effort, and
  // More models for everything else. No per-row logos; the menu reads like text.
  function modelPicker(model, scope) {
    const eff = thinkCapable(model) ? `<em class="mp-eff">${effortLabel(currentThink())}</em>` : "";
    return `<div class="mp up" data-mp="${scope}"><button class="mp-btn" data-action="mp-toggle" data-scope="${scope}" title="Change model"><span>${esc(modelName(model))}</span>${eff}${icon("chevronDown")}</button></div>`;
  }
  function claudeRank(id) {
    const m = String(id).match(/^claude-(opus|sonnet|haiku|fable|mythos)-(\d+)(?:-(\d{1,2}))?(-\d{8})?$/);
    return m ? { fam: m[1], score: +m[2] * 100 + (+m[3] || 0) - (m[4] ? 0.5 : 0) } : null;
  }
  // gpt-6.2, gpt-6.2-astra → "main"; gpt-5.4-mini → "mini"; specialised variants are left out.
  function gptRank(id) {
    const m = String(id).match(/^gpt-(\d+)(?:\.(\d+))?(?:-([a-z]+))?$/);
    if (!m || /^(nano|pro|codex|chat|audio|realtime|search|image|transcribe|tts|preview|latest)$/.test(m[3] || "")) return null;
    return { fam: m[3] === "mini" ? "mini" : "main", score: +m[1] * 100 + (+m[2] || 0) + (m[3] && m[3] !== "mini" ? -0.1 : 0) };
  }
  // The newest model of each family: Barry Ember, Claude Opus / Fable / Sonnet / Haiku, GPT and GPT mini.
  function featuredModels() {
    const out = [];
    (ui.models.barry || []).slice(0, 1).forEach(m => out.push({ provider: "barry", id: m.id, name: m.name }));
    const best = (list, rank, fams) => fams.map(f => list.map(m => ({ m, r: rank(m.id) })).filter(x => x.r && x.r.fam === f).sort((a, b) => b.r.score - a.r.score)[0]).filter(Boolean).map(x => x.m);
    best(ui.models.anthropic || [], claudeRank, ["opus", "fable", "sonnet", "haiku"]).forEach(m => out.push({ provider: "anthropic", id: m.id, name: m.name }));
    best(ui.models.openai || [], gptRank, ["main", "mini"]).forEach(m => out.push({ provider: "openai", id: m.id, name: m.name }));
    return out.slice(0, 9);
  }
  const sameModel = (a, b) => !!a && !!b && a.provider === b.provider && (a.provider === "barry" || a.id === b.id);
  function openModelMenu(scope, sub) {
    closeMenus();
    const host = $(`.mp[data-mp="${scope}"]`); if (!host) return;
    const cur = currentModelFor(scope), def = S.settings.defaultModel;
    const feat = featuredModels();
    const tags = m => `${sameModel(m, def) ? `<span class="mp-tag">${icon("info")}Default</span>` : ""}${m.provider === "barry" && !ui.barryLive ? '<span class="mp-tag wait">Coming soon</span>' : ""}`;
    const ok = thinkCapable(cur);
    host.classList.add("open");
    host.insertAdjacentHTML("beforeend", `<div class="mp-menu mp2" data-menu data-scope="${scope}">
      ${feat.map((m, i) => `<button class="mp-row" data-action="pick-model" data-scope="${scope}" data-provider="${m.provider}" data-model="${esc(m.id)}" data-key="${i + 1}">${m.provider === "barry" ? '<span class="orb mp-orb" data-orb="thinking" aria-hidden="true"></span>' : ""}<span class="nm">${esc(m.name)}</span>${tags(m)}<span class="grow"></span>${sameModel(m, cur) ? icon("check", "ck") : ""}<kbd>${i + 1}</kbd></button>`).join("")}
      <div class="mp-sep"></div>
      <button class="mp-row sub ${ok ? "" : "na"}" data-action="mp-sub" data-sub="effort" data-scope="${scope}" ${ok ? "" : 'title="This model has no effort setting"'}><span class="nm">Effort</span><span class="grow"></span><span class="val">${ok ? effortLabel(currentThink()) : "—"}</span>${icon("chevronDown", "rot-90")}</button>
      <div class="mp-sep"></div>
      <button class="mp-row sub" data-action="mp-sub" data-sub="more" data-scope="${scope}"><span class="nm">More models</span><span class="grow"></span>${icon("chevronDown", "rot-90")}</button>
    </div>`);
    placeModelMenu($(".mp-menu", host), host); mountOrbs();
    if (sub) openModelSub(scope, sub);
  }
  // Open toward the side with room (the composer's picker prefers upward), and scroll if neither fits.
  function placeModelMenu(menu, host) {
    if (!menu) return;
    const r = host.getBoundingClientRect(), gap = 8, margin = 12, need = menu.offsetHeight;
    const above = r.top - gap - margin, below = window.innerHeight - r.bottom - gap - margin;
    const up = host.classList.contains("up") ? (above >= need || above >= below) : !(below >= need || below >= above);
    menu.classList.toggle("drop-up", up); menu.classList.toggle("drop-down", !up);
    const room = up ? above : below;
    if (need > room) { menu.style.maxHeight = Math.max(160, room) + "px"; menu.style.overflowY = "auto"; }
  }
  function openModelSub(scope, sub) {
    const host = $(`.mp[data-mp="${scope}"]`), menu = host && $(".mp-menu", host); if (!menu) return;
    const row = $(`.mp-row.sub[data-sub="${sub}"]`, menu);
    if (!row || row.classList.contains("na")) return;
    const old = $(".mp-fly", host);
    if (old && old.dataset.sub === sub) return;
    if (old) old.remove();
    $$(".mp-row.sub", menu).forEach(r => r.classList.toggle("open", r === row));
    const cur = currentModelFor(scope);
    let html;
    if (sub === "effort") {
      const t = currentThink();
      html = `<p class="mp-fly-note">Higher effort means more thorough answers, but they take longer and use more of your API credits.</p>
        ${EFFORTS.map(([id, label]) => `<button class="mp-row" data-action="set-think" data-level="${id}" data-scope="${scope}"><span class="nm">${label}</span>${id === "medium" ? '<span class="mp-tag">Recommended</span>' : ""}${id === "max" ? `<span class="mp-tag warn">${icon("alert")}Most credits</span>` : ""}<span class="grow"></span>${t === id ? icon("check", "ck") : ""}</button>`).join("")}`;
    } else {
      const group = p => {
        const list = ui.models[p] || [];
        if (!list.length) return "";
        return `<div class="mp-group">${PROV[p].name}<small>${p === "barry" ? (ui.barryLive ? "Live" : "Coming soon") : `${list.length}`}</small></div>` + list.map(m => {
          const mm = { provider: p, id: m.id };
          return `<button class="mp-row mp-item" data-action="pick-model" data-scope="${scope}" data-provider="${p}" data-model="${esc(m.id)}" data-search="${esc((m.name + " " + m.id + " " + PROV[p].name).toLowerCase())}">${p === "barry" ? '<span class="orb mp-orb" data-orb="thinking" aria-hidden="true"></span>' : ""}<span class="nm">${esc(m.name)}</span><span class="grow"></span>${p === "barry" ? "" : `<small class="id">${esc(m.id)}</small>`}${sameModel(mm, cur) ? icon("check", "ck") : ""}</button>`;
        }).join("");
      };
      const empty = !ui.keys.anthropic && !ui.keys.openai ? `<p class="mp-fly-note">Add an OpenAI or Anthropic API key in Settings to load more models.</p>` : "";
      html = `<div class="mp-search">${icon("search")}<input data-input="mp-search" placeholder="Search models"></div>
        <div class="mp-list">${group("barry")}${group("anthropic")}${group("openai")}${empty}</div>`;
    }
    host.insertAdjacentHTML("beforeend", `<div class="mp-fly ${sub}" data-menu data-sub="${sub}">${html}</div>`);
    const fly = $(".mp-fly", host); mountOrbs();
    // Beside the main menu, level with its row; flip to the left if there's no room on the right.
    let left = menu.offsetLeft + menu.offsetWidth + 6;
    const hostX = host.getBoundingClientRect().left;
    if (hostX + left + fly.offsetWidth > window.innerWidth - 8) left = menu.offsetLeft - fly.offsetWidth - 6;
    // Level with its row, then kept inside the window (top and bottom).
    const hostY = host.getBoundingClientRect().top;
    let top = menu.offsetTop + row.offsetTop - (sub === "more" ? 8 : 52);
    top = Math.min(top, window.innerHeight - 12 - hostY - fly.offsetHeight);
    top = Math.max(top, 8 - hostY);
    fly.style.left = left + "px"; fly.style.top = top + "px";
    const inp = $("input", fly); if (inp) inp.focus();
  }
  function closeMenus() {
    if (typeof closeSlash === "function" && ui.slash) closeSlash();
    $$(".mp.open").forEach(el => el.classList.remove("open"));
    $$("[data-menu]").forEach(el => el.remove());
  }

  const SUGGESTIONS = [
    { t: "Build me an agent", s: "that triages IT support tickets", text: "Build me an agent that triages incoming IT support tickets, asks clarifying questions and drafts a Jira ticket when it can't solve the issue." },
    { t: "Map a process", s: "and find what an AI agent could take over", text: "Help me map our invoice approval process and score which steps are ready for an AI agent." },
    { t: "Draft an email", s: "following up after a discovery call", text: "Draft a short follow-up email after a discovery call with a prospect who is interested in a 30-day pilot." },
    { t: "Explain simply", s: "what an RL environment is for AI agents", text: "Explain what a reinforcement-learning environment is for training AI agents, in plain business language, with one concrete example." },
  ];
  // ───────────────────────── "Picked for you": suggestions built from your own recent work
  const PICK_ICON = { file: "file", chart: "trendUp", research: "globe", email: "edit", agent: "agents", tool: "plug", other: "sparkles" };
  function pickCard(p, emoji) {
    const conns = (p.uses || []).map(id => connectorById(id)).filter(Boolean).slice(0, 3);
    const art = conns.length ? `<span class="pick-logos">${conns.map(c => connLogo(c, "xs")).join("")}</span>`
      : emoji ? `<span class="pick-ic em">${esc(emoji)}</span>` : `<span class="pick-ic">${icon(PICK_ICON[p.kind] || "sparkles")}</span>`;
    return `<button class="pick" data-action="suggest" data-text="${esc(p.prompt)}" title="${esc(p.prompt)}"><span class="pick-top">${art}<span class="try">Try</span></span><b>${esc(p.title)}</b>${p.subtitle ? `<span class="pick-sub">${esc(p.subtitle)}</span>` : ""}</button>`;
  }
  function fallbackPicks() {
    const conn = allConnectors().find(c => !c.soon && isConnected(c.id) && (c.prompts || []).length);
    const base = SUGGESTIONS.map(x => ({ title: x.t, subtitle: x.s, prompt: x.text, kind: /agent/i.test(x.t) ? "agent" : /process/i.test(x.t) ? "chart" : /email/i.test(x.t) ? "email" : "other" }));
    return (conn ? [{ title: `Catch up in ${conn.name}`, subtitle: trunc(conn.prompts[0], 60), prompt: conn.prompts[0], uses: [conn.id], kind: "tool" }] : []).concat(base).slice(0, 3);
  }
  function picksHTML() {
    const have = S.picks && Array.isArray(S.picks.items) && S.picks.items.length;
    const items = have ? S.picks.items : (ui.picksLoading ? null : fallbackPicks());
    const head = `<div class="picks-h">${icon("sparkles")}<b>${have ? "Picked for you" : "Try Barry"}</b>${have ? `<span>Based on your recent chats</span>` : ""}<span class="grow"></span>${picksBasis().chats.length ? `<button class="icon-btn sm ${ui.picksLoading ? "spin" : ""}" data-action="picks-refresh" title="New suggestions">${icon("refresh")}</button>` : ""}</div>`;
    const grid = items ? items.map(p => pickCard(p)).join("") : '<div class="pick skel"></div><div class="pick skel"></div><div class="pick skel"></div>';
    return head + `<div class="picks-grid">${grid}</div>`;
  }
  function picksBasis() {
    const chats = [...S.chats].filter(c => c.messages && c.messages.some(m => m.role === "user"))
      .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || "")).slice(0, 15)
      .map(c => ({ title: c.title || "", asked: trunc((c.messages.find(m => m.role === "user") || {}).content || "", 160) }));
    const tools = allConnectors().filter(c => !c.soon && isConnected(c.id) && S.connectors[c.id].enabled !== false).map(c => ({ id: c.id, name: c.name }));
    const agents = S.agents.filter(a => a.source !== "bank").slice(0, 8).map(a => a.name);
    const f = feedSnapshot(); const work = f && f.source !== "sample" ? (f.opportunities || []).slice(0, 5).map(o => o.title) : [];
    return { chats, tools, agents, work };
  }
  const hashStr = t => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return String(h); };
  // A quick model for suggestions: the newest Haiku, else GPT mini, else the default model.
  function picksModel() {
    const f = featuredModels();
    const haiku = f.find(m => m.provider === "anthropic" && /haiku/.test(m.id)), mini = f.find(m => m.provider === "openai" && /mini/.test(m.id));
    if (haiku && ui.keys.anthropic) return haiku;
    if (mini && ui.keys.openai) return mini;
    const d = S.settings.defaultModel;
    return d && d.provider !== "barry" && ui.keys[d.provider] ? d : null;
  }
  function refreshPicksIfStale() {
    const basis = picksBasis(); if (!basis.chats.length) return;
    const h = hashStr(JSON.stringify(basis)), p = S.picks || {}, age = Date.now() - (p.at || 0);
    if ((p.hash !== h && age > 5 * 60e3) || age > 12 * 3600e3) refreshPicks(basis, h);
  }
  function refreshPicks(basis, h) {
    if (ui.picksLoading) return;
    basis = basis || picksBasis(); h = h || hashStr(JSON.stringify(basis));
    const model = picksModel(); if (!model || !basis.chats.length) return;
    ui.picksLoading = true; const box = $("#picks"); if (box) box.innerHTML = picksHTML();
    let text = "";
    const done = ok => {
      ui.picksLoading = false;
      if (ok) {
        try {
          const arr = JSON.parse(text.slice(text.indexOf("["), text.lastIndexOf("]") + 1));
          const ids = new Set(basis.tools.map(t => t.id));
          const items = arr.filter(x => x && typeof x.title === "string" && typeof x.prompt === "string").slice(0, 3)
            .map(x => ({ title: trunc(x.title, 48), subtitle: trunc(String(x.subtitle || ""), 90), prompt: x.prompt, kind: PICK_ICON[x.kind] ? x.kind : "other", uses: (x.uses || []).filter(id => ids.has(id)) }));
          if (items.length) { S.picks = { hash: h, at: Date.now(), items }; save(); }
        } catch {}
      }
      const b = $("#picks"); if (b) b.innerHTML = picksHTML();
    };
    stream({
      model, think: "low",
      system: "You suggest the next tasks for a user of Barry, a work AI app. Reply with JSON only.",
      messages: [{ role: "user", content: `Here is what this person has recently worked on in Barry, the tools they connected, and their agents:

${JSON.stringify(basis, null, 1)}

Suggest 3 specific, useful things they could ask Barry to do next that build on their real work. Don't repeat a chat they already had; take it a step further, combine topics, or use a connected tool. Each must be doable in Barry: chat, web research, creating Word / Excel / PDF files, charts, process maps, building agents, or using the connected tools.

Return ONLY a JSON array of 3 objects:
{"title": "at most 6 words", "subtitle": "at most 12 words", "prompt": "the full request, written as the user, 1-3 sentences", "uses": ["ids of connected tools it uses, from the list above, or empty"], "kind": "file|chart|research|email|agent|tool|other"}
Write in the language the person uses.` }],
      onDelta: t => { text += t; }, onDone: () => done(true), onError: () => done(false),
    });
  }
  function greeting() { const h = new Date().getHours(); return h < 12 ? "Good morning." : h < 18 ? "Good afternoon." : "Good evening."; }

  function viewChat() {
    const chat = currentChat();
    const agent = chat ? agentById(chat.agentId) : agentById(ui.draftAgentId);
    const model = currentModelFor("main");
    const top = `<div class="topbar">${expandBtn()}
      ${agent ? `<button class="chip-agent" data-action="open-agent" data-id="${agent.id}" title="Open agent settings"><span class="em">${esc(agent.icon)}</span>${esc(agent.name)}</button>` : ""}
      ${(chat ? chat.feedContext : ui.draftFeed) ? `<button class="chip-agent feed" data-action="go" data-view="mywork" title="This chat can see your Barry Feed data">${icon("pulse")}My Work data</button>` : ""}
      <span class="grow"></span>
      ${chat ? `<button class="icon-btn" data-action="chat-menu" data-id="${chat.id}" title="Chat options">${icon("more")}</button>` : ""}
      <button class="icon-btn" data-action="new-chat" title="New chat (⌘N)">${icon("newChat")}</button></div>`;
    if (!chat || !chat.messages.length) {
      const head = agent
        ? `<div class="hello"><span class="agent-em">${esc(agent.icon)}</span><h1 class="ask-h">${esc(agent.name)}</h1><p class="ask-sub">${esc(trunc(agent.description, 140))}</p></div>`
        : `<div class="hello"><h1 class="ask-h">What should we work on?</h1></div>`;
      const form = agent && agent.inputType === "form" && agent.formFields && agent.formFields.length ? formRun(agent, "main") : "";
      const search = ui.draftSearch;
      const tray = `<div class="tray">
          <button data-action="attach" data-scope="main">${icon("file")}Files</button>
          <button data-action="go" data-view="connectors">${icon("plug")}Connectors</button>
          <button data-action="go" data-view="agents">${icon("agents")}Agents</button>
          <button data-action="open-slash">${icon("bookmark")}Prompts</button>
          <span class="grow"></span>
          <button class="${search ? "on" : ""}" data-action="toggle-search">${icon("globe")}Web search${search ? icon("check", "mk") : ""}</button></div>`;
      const cards = agent
        ? (agent.starters && agent.starters.length ? `<div class="picks"><div class="picks-grid">${agent.starters.slice(0, 3).map(t => pickCard({ title: t, subtitle: "", prompt: t, kind: "agent" }, agent.icon)).join("")}</div></div>` : "")
        : `<div class="picks" id="picks">${picksHTML()}</div>`;
      if (!agent) setTimeout(refreshPicksIfStale, 50);
      return top + `<div class="welcome"><div class="welcome-inner">${head}${form ? form + '<div style="height:14px"></div>' : ""}<div class="composer-stack">${composer("main", agent, true)}${agent ? "" : tray}</div>${cards}</div></div>`;
    }
    return top + `<div class="thread" id="thread"><div class="thread-inner">${chat.messages.map((m, i) => msgHTML(chat, m, i === chat.messages.length - 1)).join("")}</div></div>${composer("main", agent, false)}`;
  }

  function attHTML(a, scope, i, key) {
    const ext = (a.name.split(".").pop() || "").toLowerCase();
    if (!key && scope && i != null) key = `catt:${scope}:${i}`;
    const t = /docx?|rtf|odt/.test(ext) ? ["w", "W"] : ext === "pdf" ? ["p", "PDF"] : /xlsx?|csv/.test(ext) ? ["x", "X"] : /pptx?/.test(ext) ? ["s", "P"] : ["", (ext || "TXT").slice(0, 3).toUpperCase()];
    return `<span class="att ${key ? "clickable" : ""}" ${key ? `data-action="att-preview" data-key="${esc(key)}" data-scope="${scope || ""}" data-i="${i ?? ""}" title="Preview"` : ""}><span class="ft ${t[0]}">${t[1]}</span><span class="n">${esc(a.name)}</span>${a.chars != null ? `<small>${fmtChars(a.chars)}</small>` : ""}${scope ? `<button data-action="remove-att" data-scope="${scope}" data-i="${i}" title="Remove">${icon("x")}</button>` : ""}</span>`;
  }
  function composer(scope, agent, inWelcome) {
    const atts = scope === "main" ? ui.attachments : ui.previewAttachments;
    const streaming = scope === "main" ? isStreaming(currentChat()) : !!ui.preview.requestId;
    const ph = agent ? `Ask ${agent.name}` : "Ask Barry anything. Type / for prompts";
    return `<div class="composer-wrap"><div class="composer" data-drop="composer" data-scope="${scope}">
      ${atts.length ? `<div class="att-row">${atts.map((a, i) => attHTML(a, scope, i)).join("")}</div>` : ""}
      <textarea rows="1" data-composer="${scope}" placeholder="${esc(ph)}">${esc(scope === "main" ? ui.draftText : ui.previewText)}</textarea>
      <div class="composer-foot">
        <button class="plus-btn" data-action="${scope === "main" ? "plus-menu" : "attach"}" data-scope="${scope}" title="${scope === "main" ? "Add files, web search, prompts, agents…" : "Attach files"}">${icon("plus")}</button>
        ${scope === "main" ? composerChips() : ""}
        <span class="grow"></span>
        ${scope === "main" ? modelPicker(currentModelFor("main"), "main") : ""}
        ${streaming ? `<button class="send stop" data-action="stop" data-scope="${scope}" title="Stop generating">${icon("stop")}</button>`
                    : `<button class="send" data-action="send" data-scope="${scope}" title="Send (Enter)">${icon("arrowUp")}</button>`}
      </div></div>
      ${scope === "main" && !inWelcome ? `<button class="jump-latest" data-action="jump-latest">${icon("arrowUp")}<span>Jump to latest</span></button><div class="fine">Barry can make mistakes. Check important information.</div>` : ""}</div>`;
  }
  const isFresh = m => { const t = m.startedAt || Date.parse(m.createdAt || 0); return t && Date.now() - t < 1200; };
  function msgHTML(chat, m, last, scope = "main") {
    if (m.role === "user") {
      return `<div class="msg user ${isFresh(m) ? "fresh" : ""}" id="m-${m.id}">${m.attachments && m.attachments.length ? `<div class="att-row">${m.attachments.map((a, i) => { const key = `att:${m.id}:${i}`; fileStore.set(key, { name: a.name, ext: (a.name.split(".").pop() || "txt").toLowerCase(), raw: a.text || "", attachment: true, chatId: chat && chat.id }); return attHTML(a, null, i, key); }).join("")}</div>` : ""}<div class="bubble">${esc(m.content)}</div>${scope === "main" ? `<div class="msg-acts user-acts"><button data-action="save-prompt-from" data-id="${m.id}" title="Save as prompt">${icon("bookmark")}</button><button data-action="copy-user" data-id="${m.id}" title="Copy">${icon("copy")}</button></div>` : ""}</div>`;
    }
    const p = (m.model && m.model.provider) || "openai";
    const acts = m.streaming ? "" : `<div class="msg-acts">
      <button data-action="copy-msg" data-id="${m.id}" data-scope="${scope}" title="Copy">${icon("copy")}</button>
      ${scope === "main" && last ? `<button data-action="regen" title="Regenerate">${icon("refresh")}</button>` : ""}</div>`;
    return `<div class="msg assistant ${last ? "last" : ""} ${m.streaming && isFresh(m) ? "fresh" : ""}" id="m-${m.id}"${ui.fill && ui.fill.id === m.id && scope === "main" ? ` style="min-height:${ui.fill.px}px"` : ""}><div class="av">${logoHTML(p, "lg")}</div>
      <div style="min-width:0"><div class="msg-meta"><b>${esc(modelName(m.model))}</b></div><div class="body">${asstBody(chat, m)}</div>${acts}</div></div>`;
  }
  function thoughtHTML(m) {
    const live = m.streaming && !m.content;
    const has = !!(m.thinking && m.thinking.trim());
    if (!live && !has) return "";
    const secs = Math.max(1, Math.round((m.thoughtMs || 0) / 1000));
    const thinking = m.think && reasons(m.think);
    const label = live ? (thinking ? (["deep", "xhigh", "max"].includes(m.think) ? "Thinking deeply" : "Thinking") : "Working") : `Thought for ${secs}s`;
    const open = live ? has : ui.openThoughts.has(m.id);
    return `<div class="thought ${live ? "live" : ""} ${open ? "open" : ""} ${has ? "has" : ""}">
      <button class="thought-h" ${has && !live ? `data-action="toggle-thought" data-id="${m.id}"` : ""}>
        <span class="orb"><i></i><i></i><i></i></span><span class="${live ? "shimmer" : ""}">${label}</span>${has && !live ? icon("chevronDown", "chev") : ""}</button>
      ${has ? `<div class="thought-b"><div class="md">${md(live ? m.thinking.slice(-1800) : m.thinking)}</div></div>` : ""}</div>`;
  }
  function asstBody(chat, m) {
    const search = toolsHTML(m) + searchHTML(m);
    if (m.streaming && !m.content) return search + (m.searching ? "" : thoughtHTML(m));
    const thought = thoughtHTML(m);
    const html = m.content ? `<div class="md">${md(m.content, {
      agentCard: (idx, json, closed) => agentCardHTML(m, idx, closed),
      viz: (lang, raw, closed, idx) => vizSlot(m, lang, raw, closed, idx),
      image: (idx, raw, closed) => imageCardHTML(m, idx, raw, closed),
      file: (idx, raw, closed, attrs) => fileCardHTML(m, idx, raw, closed, attrs, chat),
    })}${m.streaming ? '<span class="cursor"></span>' : ""}</div>` : "";
    return search + thought + (m.error ? errorCard(m) : "") + html + sourcesHTML(m);
  }
  // ───────────────────────── charts (Chart.js) + workflows (React Flow)
  const vizSpecs = new Map();   // key -> { lang, spec }
  const vizCache = new Map();   // key -> mounted card element (kept alive across re-renders)
  function vizSlot(m, lang, raw, closed, idx) {
    const isChart = lang === "barry-chart";
    if (!closed) return `<div class="viz-card building"><div class="viz-skel ${isChart ? "chart" : "flow"}"><i></i><i></i><i></i><i></i><i></i></div><span class="shimmer">${isChart ? "Drawing chart…" : "Mapping workflow…"}</span></div>`;
    const spec = parseAgentJSON(raw) || (() => { try { return JSON.parse(raw); } catch { return null; } })();
    if (!spec || (isChart ? !Array.isArray(spec.datasets) : !Array.isArray(spec.nodes))) return codeBlock(raw, lang);
    const key = `${m.id}:${lang}:${idx}`;
    vizSpecs.set(key, { lang, spec });
    return `<div class="viz-slot" data-key="${esc(key)}"></div>`;
  }
  function vizCardEl(key) {
    const { lang, spec } = vizSpecs.get(key);
    const isChart = lang === "barry-chart";
    const el = document.createElement("div");
    el.className = `viz-card ${isChart ? "is-chart" : "is-flow"}`;
    el.dataset.key = key;
    const n = isChart ? (spec.labels || []).length : (spec.nodes || []).length;
    const sub = isChart ? `${cap(String(spec.type || "bar"))} chart · ${n} points` : `Workflow · ${n} steps`;
    let h = 300;
    if (!isChart) {
      const box = window.BarryViz && window.BarryViz.measure ? window.BarryViz.measure(spec) : { width: 600, height: 150 + n * 70 };
      const avail = Math.min(760, ($("#thread .thread-inner") || $("#pthread .thread-inner") || { clientWidth: 760 }).clientWidth - 70);
      // Maps read left to right. If the whole map fits at a readable zoom, fit it;
      // otherwise open at the start, readable, and let people drag or swipe sideways.
      const fit = Math.min(1, avail / box.width);
      if (fit >= 0.8) {
        h = Math.round(Math.max(230, Math.min(520, box.height * fit + 30)));
      } else {
        const z = 0.86;
        h = Math.round(Math.max(230, Math.min(520, box.height * z + 36)));
        el._viewport = { x: 4, y: Math.max(6, (h - box.height * z) / 2), zoom: z };
      }
    }
    el.innerHTML = `<div class="viz-head"><div><b>${esc(spec.title || (isChart ? "Chart" : "Workflow"))}</b><small>${esc(sub)}</small></div>
      <div class="viz-acts">
        ${isChart ? `<button class="btn sm ghost" data-action="viz-copy" data-key="${esc(key)}">Copy data</button>` : ""}
        <button class="btn sm ghost" data-action="viz-expand" data-key="${esc(key)}">Expand</button>
        ${isChart ? "" : `<button class="btn primary viz-cta" data-action="viz-agent" data-key="${esc(key)}">Build as agent</button>`}</div></div>
      <div class="viz-body" style="height:${h}px">${isChart ? "<canvas></canvas>" : '<div class="viz-flow"></div>'}${!isChart && el._viewport ? '<span class="viz-hint">Drag or swipe sideways to follow the flow →</span>' : ""}</div>
      ${isChart ? "" : `<div class="viz-legend">${["trigger", "agent", "human", "decision", "tool"].filter(k => spec.nodes.some(x => String(x.kind).toLowerCase() === k || (k === "tool" && String(x.kind).toLowerCase() === "integration"))).map(k => `<span class="lg-${k}"><i></i>${{ trigger: "Trigger", agent: "AI agent", human: "Human approval", decision: "Decision", tool: "Integration" }[k]}</span>`).join("")}</div>`}`;
    return el;
  }
  function startViz(el, interactive) {
    const { lang, spec } = vizSpecs.get(el.dataset.key);
    const body = el.querySelector(".viz-body");
    if (!window.BarryViz) { body.innerHTML = '<div class="err-card soft">Visualiser failed to load.</div>'; return null; }
    try {
      return lang === "barry-chart" ? window.BarryViz.chart(body.querySelector("canvas"), spec) : window.BarryViz.flow(body.querySelector(".viz-flow") || body, spec, { interactive, viewport: interactive ? null : el._viewport });
    } catch (err) { body.innerHTML = `<div class="err-card soft">Couldn't draw this: ${esc(err.message)}</div>`; return null; }
  }
  function mountViz(root = document) {
    $$(".viz-slot", root).forEach(slot => {
      const key = slot.dataset.key;
      if (!vizSpecs.has(key)) return;
      let el = vizCache.get(key);
      if (el && el.isConnected) { slot.remove(); return; }
      const fresh = !el;
      if (fresh) { el = vizCardEl(key); vizCache.set(key, el); }
      slot.replaceWith(el);
      if (fresh) requestAnimationFrame(() => { el._viz = startViz(el, false); el.classList.add("in"); });
    });
  }
  function expandViz(key) {
    const { lang, spec } = vizSpecs.get(key);
    modal(`<div class="modal-head"><h2>${esc(spec.title || (lang === "barry-chart" ? "Chart" : "Workflow"))}</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body" style="flex:1;grid-template-rows:1fr;padding-bottom:22px"><div class="viz-card is-${lang === "barry-chart" ? "chart" : "flow"} in big" data-key="${esc(key)}"><div class="viz-body" style="height:100%">${lang === "barry-chart" ? "<canvas></canvas>" : '<div class="viz-flow"></div>'}</div></div></div>`, lang === "barry-chart" ? "wide" : "wide flow-x");
    const card = $("#layer .viz-card");
    requestAnimationFrame(() => { card._viz = startViz(card, true); });
  }

  function agentCardHTML(m, idx, closed) {
    const id = m.agentIds && m.agentIds[idx];
    const a = id && agentById(id);
    if (!a) {
      if (!closed || m.streaming) return `<div class="agent-inline building"><span class="em"><span class="spinner"></span></span><div><b>Building your agent…</b><p>Writing instructions, starters and capabilities.</p></div></div>`;
      return `<div class="err-card soft">I couldn't read that agent definition. Ask me to “try building it again”.</div>`;
    }
    return `<div class="agent-inline"><span class="em">${esc(a.icon)}</span>
      <div><b>${esc(a.name)}</b><p>${esc(a.description)}</p><span class="ok">${icon("check")} ${m.agentUpdated && m.agentUpdated[idx] ? "Updated in" : "Added to"} My agents</span></div>
      <div class="acts"><button class="btn sm" data-action="open-agent" data-id="${a.id}">Open</button><button class="btn sm primary" data-action="run-agent" data-id="${a.id}">${icon("play")}Run</button></div></div>`;
  }
  function errorCard(m) {
    if (m.errorCode === "barry_not_connected") return `<div class="err-card soft"><div><b style="color:var(--ink-900)">Barry Ember isn't connected yet</b></div>
      <div>Your company model will answer here as soon as its endpoint is live. Until then, pick another model to keep going.</div>
      <div class="row"><button class="btn sm primary" data-action="switch-model" data-provider="anthropic" data-model="claude-sonnet-5-5">Retry with Claude Sonnet 5.5</button>
      <button class="btn sm" data-action="switch-model" data-provider="openai" data-model="${esc((ui.models.openai[0] || { id: "gpt-5.5" }).id)}">Retry with ${esc((ui.models.openai[0] || { name: "GPT-5.5" }).name)}</button>
      <button class="btn sm ghost" data-action="settings">Set endpoint</button></div></div>`;
    if (m.errorCode === "no_key") return `<div class="err-card"><b>No API key</b><div>${esc(m.error)}</div><div class="row"><button class="btn sm primary" data-action="settings">${icon("key")}Open Settings</button></div></div>`;
    return `<div class="err-card"><b>${m.error === "Interrupted." ? "Interrupted" : "Something went wrong"}</b><div class="sel">${esc(m.error)}</div><div class="row"><button class="btn sm" data-action="regen">${icon("refresh")}Retry</button><button class="btn sm ghost" data-action="settings">Settings</button></div></div>`;
  }
  function formRun(a, scope) {
    return `<div class="form-run" data-form-scope="${scope}"><h3>${esc(a.name)} needs a few details</h3>
      ${a.formFields.map((f, i) => `<div class="field"><label>${esc(f.label)}</label>${f.multiline
        ? `<textarea class="textarea" data-ff="${i}" rows="3" placeholder="${esc(f.placeholder)}"></textarea>`
        : `<input class="input" data-ff="${i}" placeholder="${esc(f.placeholder)}">`}</div>`).join("")}
      <div><button class="btn primary" data-action="form-submit" data-scope="${scope}">${icon("play")}Run ${esc(a.name)}</button></div></div>`;
  }

  // ───────────────────────── Agents list
  function agentCard(a) {
    const by = isBuiltinBank(a) ? `By Barry <span class="verified">${icon("check")}</span>`
      : a.inBank && ui.agentsTab === "bank" ? "Shared by you" : a.source === "chat" ? "Built in chat" : a.source === "ai" ? "Built with AI" : "By you";
    return `<div class="card" data-action="open-agent" data-id="${a.id}" role="button" tabindex="0">
      <div class="top"><span class="em">${esc(a.icon)}</span><h3>${esc(a.name || "Untitled agent")}</h3></div>
      <p>${esc(a.description || "No description yet.")}</p>
      <div class="foot">${by}<span class="badge">${esc(a.category || "General")}</span>${a.inBank && ui.agentsTab === "mine" ? `<span class="badge indigo">In company bank</span>` : ""}<span class="grow"></span>
        <button class="btn sm run" data-action="run-agent" data-id="${a.id}">${icon("play")}Run</button></div></div>`;
  }
  function agentResults() {
    const list = ui.agentsTab === "mine" ? S.agents : bankAgents();
    const q = ui.agentQuery.toLowerCase().trim();
    const filtered = list.filter(a => (!ui.agentCats.size || ui.agentCats.has(a.category)) && (!q || `${a.name} ${a.description} ${a.category}`.toLowerCase().includes(q)));
    if (!filtered.length) {
      if (ui.agentsTab === "mine" && !S.agents.length) return `<div class="empty"><span class="mark lg">B</span><h3>No agents yet</h3>
        <p>Ask Barry in chat — “Build me an agent that…” — and it will appear here. Or build one yourself, or start from the Company bank.</p>
        <div style="display:flex;gap:8px"><button class="btn primary" data-action="build-ai">${icon("sparkles")}Build with AI</button><button class="btn" data-action="create-agent">${icon("plus")}Create agent</button><button class="btn" data-action="agents-tab" data-tab="bank">${icon("building")}Browse Company bank</button></div></div>`;
      return `<div class="empty"><h3>No matching agents</h3><p>Try a different search or clear the category filters.</p></div>`;
    }
    return `<div class="grid">${filtered.map(agentCard).join("")}${ui.agentsTab === "mine" ? `<button class="card new" data-action="create-agent">${icon("plus")}Create agent</button>` : ""}</div>`;
  }
  function viewAgents() {
    const list = ui.agentsTab === "mine" ? S.agents : bankAgents();
    const counts = {}; list.forEach(a => { counts[a.category || "General"] = (counts[a.category || "General"] || 0) + 1; });
    const cats = Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0]));
    return `<div class="topbar">${expandBtn()}<span class="grow"></span>
        <button class="btn" data-action="create-agent">${icon("plus")}Create agent</button>
        <button class="btn primary" data-action="build-ai">${icon("sparkles")}Build with AI</button></div>
      <div class="page"><div class="page-inner">
        <h1 class="headline">${ui.agentsTab === "mine" ? "Your agents." : "Company bank."}<span>${ui.agentsTab === "mine" ? "Build, run and share AI agents." : "Ready-made agents for every team."}</span></h1>
        <div class="page-actions"><div class="tabs">
          <button class="${ui.agentsTab === "mine" ? "on" : ""}" data-action="agents-tab" data-tab="mine">${icon("agents")}My agents <small>${S.agents.length}</small></button>
          <button class="${ui.agentsTab === "bank" ? "on" : ""}" data-action="agents-tab" data-tab="bank">${icon("building")}Company bank <small>${bankAgents().length}</small></button></div></div>
        <div class="two-col">
          <div class="filter-col">
            <label class="search-box">${icon("search")}<input data-input="agent-query" placeholder="Search agents" value="${esc(ui.agentQuery)}"></label>
            ${cats.length ? `<div class="cats"><h4>Categories</h4>${cats.map(([c, n]) => `<button class="${ui.agentCats.has(c) ? "on" : ""}" data-action="agent-cat" data-cat="${esc(c)}"><span class="box">${icon("check")}</span>${esc(c)}<small>${n}</small></button>`).join("")}</div>` : ""}
          </div>
          <div id="agent-results">${agentResults()}</div>
        </div></div></div>`;
  }

  // ───────────────────────── Agent editor
  function modelOptions(selected, includeDefault) {
    const opt = (p, m) => { const v = `${p}|${m.id}`; return `<option value="${esc(v)}" ${selected === v ? "selected" : ""}>${esc(m.name)}</option>`; };
    return (includeDefault ? `<option value="" ${!selected ? "selected" : ""}>Default (${esc(modelName(S.settings.defaultModel))})</option>` : "")
      + ["anthropic", "openai", "barry"].map(p => `<optgroup label="${PROV[p].name}">${(ui.models[p] || []).map(m => opt(p, m)).join("")}</optgroup>`).join("");
  }
  function viewAgentEditor() {
    const a = agentById(ui.agentId);
    if (!a) { ui.view = "agents"; return viewAgents(); }
    const ro = isBuiltinBank(a);
    const dis = ro ? "readonly" : "";
    const sel = a.model ? `${a.model.provider}|${a.model.id}` : "";
    const top = `<div class="topbar">${expandBtn()}<button class="back" data-action="go" data-view="agents" title="Back to agents">${icon("chevronLeft")}</button>
      <div class="crumbs"><button data-action="go" data-view="agents">Agents</button><span>/</span><b id="crumb-name">${esc(a.name || "Untitled agent")}</b></div><span class="grow"></span>
      ${ro ? `<button class="btn" data-action="copy-agent" data-id="${a.id}">${icon("plus")}Add to my agents</button>`
           : `<span class="saved" id="saved">${icon("check")}Saved</span>
              <button class="icon-btn" data-action="delete-agent" data-id="${a.id}" title="Delete agent">${icon("trash")}</button>
              <button class="btn" data-action="toggle-bank" data-id="${a.id}">${icon("share")}${a.inBank ? "In company bank" : "Share to company bank"}</button>`}
      <button class="btn primary" data-action="run-agent" data-id="${a.id}">${icon("play")}Run agent</button></div>`;
    const sec = (title, help, body) => `<div class="ed-sec"><h3>${title}</h3>${help ? `<p class="help">${help}</p>` : '<div style="height:12px"></div>'}${body}</div>`;
    const caps = D.INTEGRATIONS.map(x => {
      const on = (a.integrations || []).includes(x.id);
      if (ro && !on) return "";
      return `<button class="cap ${on ? "on" : ""}" ${ro ? "disabled" : `data-action="toggle-cap" data-cap="${x.id}"`}>${ltHTML(x, "sm")}${esc(x.name)}</button>`;
    }).join("");
    const form = `<div class="ed-form" data-agent="${a.id}">
      ${ro ? `<div class="ro-banner">${icon("building")}<span>This agent is from the Company bank. Add it to your agents to customise it — or just run it.</span><button class="btn sm" data-action="copy-agent" data-id="${a.id}">Add to my agents</button></div>` : ""}
      ${sec("Identity", "Name, icon and the description people see on the agent card.", `
        <div class="ident"><div style="position:relative"><button class="emoji-btn" ${ro ? "disabled" : 'data-action="emoji-pick"'} title="Change icon">${esc(a.icon)}</button></div>
          <div style="display:grid;gap:10px">
            <input class="input title" data-field="name" value="${esc(a.name)}" placeholder="Agent name" ${dis}>
            <textarea class="textarea autosize" data-field="description" rows="2" placeholder="What does this agent do?" ${dis}>${esc(a.description)}</textarea>
            <select class="select" data-field="category" ${ro ? "disabled" : ""}>${D.CATEGORIES.map(c => `<option ${a.category === c ? "selected" : ""}>${c}</option>`).join("")}</select>
          </div></div>`)}
      ${sec("Instructions", "The instructions your agent will follow.", `<div class="instr-wrap"><textarea class="textarea instr" data-field="instructions" placeholder="Persona: You are…&#10;&#10;Task: …&#10;&#10;Format: …" ${dis}>${esc(a.instructions)}</textarea>
        <button class="icon-btn sm" data-action="expand-instr" title="Expand editor">${icon("expand")}</button></div>`)}
      ${sec("Model", "Which model runs this agent. Leave on default to use your default model.", `<select class="select" data-field="model" ${ro ? "disabled" : ""}>${modelOptions(sel, true)}</select>`)}
      ${sec("Input type", "Let people type freely, or collect the same structured inputs every time.", `<div class="itypes">
        <button class="itype ${a.inputType !== "form" ? "on" : ""}" ${ro ? "disabled" : 'data-action="set-input" data-type="prompt"'}><div class="ill ill-prompt"><i></i><b></b></div><span>Prompt<small>(Default)</small></span></button>
        <button class="itype ${a.inputType === "form" ? "on" : ""}" ${ro ? "disabled" : 'data-action="set-input" data-type="form"'}><div class="ill ill-form"><i></i><i></i><i></i><b></b></div><span>Form</span></button></div>
        ${a.inputType === "form" ? `<div style="margin-top:16px">${(a.formFields || []).map((f, i) => `<div class="ffield">
            <input class="input" data-ffedit="${i}" data-key="label" value="${esc(f.label)}" placeholder="Field label" ${dis}>
            <input class="input" data-ffedit="${i}" data-key="placeholder" value="${esc(f.placeholder)}" placeholder="Placeholder" ${dis}>
            <label class="toggle-line"><input type="checkbox" data-ffedit="${i}" data-key="multiline" ${f.multiline ? "checked" : ""} ${ro ? "disabled" : ""}>Long</label>
            ${ro ? "<span></span>" : `<button class="icon-btn sm" data-action="del-field" data-i="${i}" title="Remove field">${icon("x")}</button>`}</div>`).join("")}
          ${ro ? "" : `<button class="btn sm" data-action="add-field">${icon("plus")}Add field</button>`}</div>` : ""}`)}
      ${sec("Knowledge", "Attach files so the agent answers from your company's facts. Text is extracted on this Mac.", `
        ${ro ? "" : `<div class="drop" data-drop="knowledge"><div class="doc-tiles"><i><b style="background:#2B5FD9">W</b></i><i><b style="background:#E2483A">PDF</b></i><i><b style="background:#1E8A4C">X</b></i></div>
          <p>Drop files to attach — Word, PDF, PowerPoint, Excel, text, Markdown, CSV</p><button class="btn sm" data-action="attach-knowledge">${icon("plus")}Attach</button></div>`}
        ${(a.knowledge || []).length ? `<div class="kfiles">${a.knowledge.map((k, i) => `<div class="kfile">${icon("file")}<span class="n">${esc(k.name)}</span><small>${fmtChars(k.chars || 0)}</small>${ro ? "" : `<button class="icon-btn sm" data-action="del-knowledge" data-i="${i}" title="Remove">${icon("x")}</button>`}</div>`).join("")}</div>` : ro ? '<p class="help" style="margin:0">No knowledge files.</p>' : ""}`)}
      ${sec("Capabilities", "Tools this agent will use once the integrations are live.", `<div class="caps">${caps || '<span class="help">None</span>'}</div>`)}
      ${sec("Conversation starters", "Example requests shown to people when they open the agent.", `
        ${(a.starters || []).map((s, i) => `<div class="starter-row"><input class="input" data-starter="${i}" value="${esc(s)}" ${dis}>${ro ? "<span></span>" : `<button class="icon-btn sm" data-action="del-starter" data-i="${i}">${icon("x")}</button>`}</div>`).join("")}
        ${ro ? "" : `<button class="btn sm" data-action="add-starter">${icon("plus")}Add starter</button>`}`)}
    </div>`;
    return top + `<div class="editor">${form}${previewPane(a)}</div>`;
  }
  function previewPane(a) {
    if (ui.preview.agentId !== a.id) ui.preview = { agentId: a.id, messages: [], requestId: null };
    const p = ui.preview;
    const model = a.model || S.settings.defaultModel;
    const hero = `<div class="p-hero"><span class="em">${esc(a.icon)}</span><h2>${esc(a.name || "Untitled agent")}</h2><p>${esc(a.description || "Describe your agent on the left and try it here.")}</p>
      ${a.inputType === "form" && a.formFields && a.formFields.length ? `<div style="width:100%;max-width:440px;text-align:left;margin-top:10px">${formRun(a, "preview")}</div>`
        : (a.starters || []).filter(Boolean).length ? `<div class="starters">${a.starters.filter(Boolean).map(s => `<button data-action="preview-starter" data-text="${esc(s)}">${esc(s)}</button>`).join("")}</div>` : ""}</div>`;
    return `<div class="preview" id="preview"><div class="preview-head"><span id="preview-title">Preview: ${esc(a.name || "Untitled agent")}</span><span class="grow"></span>
        <span class="badge">${esc(modelName(model))}</span>${p.messages.length ? `<button class="btn sm ghost" data-action="preview-reset">${icon("refresh")}Reset</button>` : ""}</div>
      <div class="thread" id="pthread"><div class="thread-inner">${p.messages.length ? p.messages.map((m, i) => msgHTML(null, m, i === p.messages.length - 1, "preview")).join("") : hero}</div></div>
      ${composer("preview", a, true)}</div>`;
  }
  function renderPreview() {
    const a = agentById(ui.agentId); const el = $("#preview");
    if (!a || !el) return;
    const pt = $("#pthread"); const st = pt ? pt.scrollTop : 0;
    el.outerHTML = previewPane(a);
    mountViz($("#preview") || document);
    const pt2 = $("#pthread"); if (pt2) { if (follow.pthread) pinBottom(pt2); else pt2.scrollTop = st; }
    const ta = $('[data-composer="preview"]'); if (ta) autosize(ta);
  }
  function renderEditorKeep() {
    const f = $(".ed-form"); const st = f ? f.scrollTop : 0;
    renderMain();
    const f2 = $(".ed-form"); if (f2) f2.scrollTop = st;
  }
  const markSaved = debounce(() => { const s = $("#saved"); if (s) s.innerHTML = `${icon("check")}Saved`; }, 500);
  function touchAgent(a) {
    a.updatedAt = nowISO(); save();
    const s = $("#saved"); if (s) s.textContent = "Saving…";
    markSaved();
  }
  const editableAgent = () => S.agents.find(x => x.id === ui.agentId) || null;

  // ───────────────────────── Integrations
  function ltHTML(x, size = "") {
    if (x.logo) return `<span class="lt ${size}"><img src="assets/logos/${x.logo}" alt=""></span>`;
    return `<span class="lt txt ${size}" style="background:${x.color || "#837A70"}">${esc(x.letters || x.name[0])}</span>`;
  }
  function viewIntegrations() {
    const cats = ["All", ...new Set(D.INTEGRATIONS.map(x => x.cat)), "Custom"];
    const list = ui.intCat === "All" ? D.INTEGRATIONS : D.INTEGRATIONS.filter(x => x.cat === ui.intCat);
    const pcard = p => {
      const ok = !!ui.keys[p];
      if (p === "barry") return `<div class="pcard"><div class="top">${logoHTML("barry", "lg")}<b>Barry Ember</b>${ui.barryLive ? '<span class="badge ok">Live</span>' : '<span class="badge wait">Coming soon</span>'}</div>
        <p>${ui.barryLive ? `Connected to ${esc(S.settings.barryBaseUrl)}.` : "Your company's own model. It appears as Barry Ember in the model picker and switches on once its endpoint is live."}</p>
        <div class="row"><button class="btn sm" data-action="settings">${icon("settings")}Configure</button></div></div>`;
      return `<div class="pcard"><div class="top">${logoHTML(p, "lg")}<b>${PROV[p].name}</b>${ok ? '<span class="badge ok">Connected</span>' : '<span class="badge coral">No key</span>'}</div>
        <p>${ok ? `API key ${esc(ui.keys[p])} · ${(ui.models[p] || []).length} chat models available` : "Add an API key in Settings to use these models."}</p>
        <div class="row"><button class="btn sm" data-action="settings">${icon("key")}Manage key</button><button class="btn sm ghost" data-action="test-provider" data-provider="${p}">Test</button><span class="test-out" data-test-out="${p}"></span></div></div>`;
    };
    const customs = ui.intCat === "All" || ui.intCat === "Custom" ? S.customIntegrations.map(c => `<div class="icard"><div class="top"><span class="lt txt" style="background:var(--ink-700)">${icon("integrations")}</span><div><b>${esc(c.name)}</b><small>${esc(c.kind)}</small></div></div>
      <p class="sel">${esc(c.url || c.notes || "")}</p><div class="row"><span class="badge wait">Saved · not active yet</span><button class="icon-btn sm" data-action="del-custom" data-id="${c.id}" title="Remove">${icon("trash")}</button></div></div>`).join("") : "";
    const cards = ui.intCat === "Custom" ? "" : list.map(x => {
      const used = S.agents.filter(a => (a.integrations || []).includes(x.id)).length;
      return `<div class="icard" data-action="int-detail" data-id="${x.id}" role="button" tabindex="0"><div class="top">${ltHTML(x)}<div><b>${esc(x.name)}</b><small>${esc(x.cat)}${used ? ` · used by ${used} agent${used > 1 ? "s" : ""}` : ""}</small></div></div>
        <p>${esc(x.desc)}</p><div class="row"><span class="badge">Planned</span><button class="req ${S.requested[x.id] ? "on" : ""}" data-action="int-request" data-id="${x.id}">${S.requested[x.id] ? `${icon("check")}Requested` : "Request"}</button></div></div>`;
    }).join("");
    return `<div class="topbar">${expandBtn()}<span class="grow"></span><button class="btn" data-action="add-custom">${icon("plus")}Custom integration</button></div>
      <div class="page"><div class="page-inner">
        <h1 class="headline">Integrations.<span>Connect Barry to the tools your company already uses.</span></h1>
        <div class="section-h"><h2>Model providers</h2><p>Where Barry's answers come from.</p></div>
        <div class="providers">${pcard("openai")}${pcard("anthropic")}${pcard("barry")}</div>
        <div class="section-h"><h2>Company tools</h2><p>Being built for Barry. Request the ones your team needs first — agents can already list them as capabilities.</p></div>
        <div class="chips">${cats.map(c => `<button class="${ui.intCat === c ? "on" : ""}" data-action="int-cat" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div>
        <div class="igrid">${cards}${customs}
          ${ui.intCat === "All" || ui.intCat === "Custom" ? `<button class="card new" style="min-height:150px" data-action="add-custom">${icon("plus")}Add MCP server or API</button>` : ""}</div>
      </div></div>`;
  }

  // ───────────────────────── overlays
  function modal(html, cls = "") {
    $("#layer").innerHTML = `<div class="backdrop" data-backdrop><div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div></div>`;
    const f = $("#layer [autofocus]") || $("#layer input, #layer textarea"); if (f) setTimeout(() => f.focus(), 30);
  }
  const closeModal = () => {
    $$("#layer .viz-card").forEach(c => { try { c._viz && c._viz.destroy(); } catch {} });
    $("#layer").innerHTML = "";
  };
  let toastTimer;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  // ───────────────────────── Barry Monitor (runs natively inside the app)
  const MON_LABEL = { local: ["ok", "Recording on this Mac"], recording: ["ok", "Recording"], idle: ["wait", "Idle"], paused: ["wait", "Paused"], connecting: ["wait", "Connecting"], needsSetup: ["coral", "Needs setup"], error: ["coral", "Needs attention"], standalone: ["", "Standalone Monitor"], off: ["", "Off"] };
  const monState = () => (ui.monitor && ui.monitor.state) || "off";
  function monitorChip() {
    if (!ui.monitor) return "";
    const [cls, label] = MON_LABEL[monState()] || ["", monState()];
    return `<button class="mon-chip ${monState()}" data-action="monitor-open-settings" title="Barry Monitor"><i></i>Monitor · ${esc(label)}${["recording", "local"].includes(monState()) && ui.monitor.eventsToday ? ` · ${ui.monitor.eventsToday} today` : ""}</button>`;
  }
  function monitorBlock() {
    const m = ui.monitor; if (!m) return "";
    const st = monState(), [cls, label] = MON_LABEL[st] || ["", st];
    const ago = t => { if (!t) return "not yet"; const s = Math.round((Date.now() - Date.parse(t)) / 1000); return s < 60 ? "just now" : s < 3600 ? `${Math.round(s / 60)} min ago` : new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); };
    const pol = m.policy || {};
    const setup = st === "needsSetup" || st === "error";
    const local = st === "local";
    return `<div class="set-block mon-block" id="set-monitor"><div class="top"><span class="logo lg"><img src="assets/logos/barry.png" alt=""></span><b>Barry Monitor</b><span class="badge ${cls}">${esc(label)}</span></div>
      <p>Records which apps and websites you work in, so Barry can map your processes and find work agents can take over. It never records what you type, your screen or your clipboard.</p>
      ${m.message ? `<p class="mon-msg ${st === "error" ? "bad" : ""}">${esc(m.message)}</p>` : ""}
      ${setup ? `<div class="field"><label>Company code</label><input class="input mono" data-mon="org" value="${esc(m.orgCode || "")}" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" autocomplete="off"></div>
        <div class="field"><label>Your work email or username</label><input class="input" data-mon="user" value="${esc(m.username || "")}" autocomplete="off"></div>
        <div class="set-row"><button class="btn primary" data-action="monitor-save">Start monitor</button><span class="test-out" style="align-self:center">Your admin can find the company code in the Barry dashboard.</span></div>`
      : `<div class="mon-stats">
          <div><small>Company</small><b>${local ? "On this Mac only" : esc(m.orgName || m.orgCodeShort || "—")}</b></div>
          <div><small>Signed in as</small><b>${esc(m.username || "—")}</b></div>
          <div><small>Recorded today</small><b>${m.eventsToday || 0}</b></div>
          <div><small>${local ? "Sent" : "Last sent"}</small><b>${local ? "Nothing, stays here" : m.queued ? `${m.queued} waiting` : esc(ago(m.lastSentAt))}</b></div></div>
        <div class="set-row">
          ${st === "paused" ? `<button class="btn" data-action="monitor-pause" data-min="0">${icon("play")}Resume</button>` : st !== "off" && st !== "standalone" ? `<button class="btn" data-action="monitor-pause" data-min="60">Pause for 1 hour</button>` : ""}
          <button class="btn ghost" data-action="monitor-toggle">${m.enabled ? "Turn off" : "Turn on"}</button>
          <button class="btn ghost" data-action="monitor-open-log">${icon("folder")}Activity log</button></div>
        ${local ? `<div class="mon-perm" style="display:grid;gap:10px"><div><b>Send to your company's Barry</b><small>Optional. Add your company code to share your activity with your company's Barry workspace. Only activity from then on is sent.</small></div>
          <div class="prof-grid"><input class="input mono" data-mon="org" placeholder="Company code" autocomplete="off"><input class="input" data-mon="user" value="${esc(m.username || "")}" placeholder="Work email" autocomplete="off"></div>
          <div><button class="btn sm" data-action="monitor-save">Connect to company</button></div></div>` : ""}`}
      ${setup || local ? "" : m.signedIn ? `<div class="mon-perm"><div><b>Account</b><small>Signed in as ${esc(m.ssoUser || m.username || "")}${m.profilePending ? " · profile saved on this Mac, sends when your company's Barry supports it" : ""}</small></div><button class="btn sm" data-action="monitor-edit-profile">Edit profile</button><button class="btn sm ghost" data-action="monitor-signout">Sign out</button></div>`
        : `<div class="mon-perm"><div><b>Account</b><small>Not signed in. Activity is linked to this Mac's username (${esc(m.username || "")}). Sign in with your work account to link it to you.</small></div><button class="btn sm primary" data-action="mon-signin-choose">Sign in</button></div>`}
      <div class="mon-perm"><div><b>Window titles</b><small>${local ? (m.accessibility ? "Allowed. Titles are kept on this Mac." : "Needs Accessibility permission. Without it only app names are recorded.") : pol.titlesHidden ? "Your company hides window titles, so only app names are sent." : m.accessibility ? "Allowed. Titles are sent with each app." : "Needs Accessibility permission. Without it only app names are recorded."}</small></div>${m.accessibility ? `<span class="badge ok">${icon("check")}Allowed</span>` : `<button class="btn sm" data-action="monitor-allow-ax">Allow</button>`}</div>
      <div class="mon-perm"><div><b>Browser addresses</b><small>macOS asks once per browser (Safari, Chrome, Edge, Brave, Arc)${pol.hostOnlyUrls ? ". Your company keeps only the website name, not the full address." : "."}</small></div></div>
      ${(pol.excludedApps || pol.excludedWebsites || (pol.excludedCategories || []).length || pol.workingHoursOnly) ? `<div class="mon-perm"><div><b>Company privacy rules</b><small>${[pol.excludedApps ? `${pol.excludedApps} apps never recorded` : "", pol.excludedWebsites ? `${pol.excludedWebsites} websites never recorded` : "", (pol.excludedCategories || []).length ? `${pol.excludedCategories.join(", ")} never recorded` : "", pol.workingHoursOnly ? "only during working hours" : ""].filter(Boolean).join(" · ")}</small></div></div>` : ""}
      <details class="mon-adv"><summary>Advanced</summary>
        <div class="field"><label>Server</label><input class="input mono" data-mon="hub" value="${esc(m.hubUrl || "https://getbarry.ai")}"></div>
        ${setup ? "" : `<div class="field"><label>Company code</label><input class="input mono" data-mon="org" value="${esc(m.orgCode || "")}"></div><div class="field"><label>Username</label><input class="input" data-mon="user" value="${esc(m.username || "")}"></div>`}
        <div class="set-row"><button class="btn sm" data-action="monitor-save">Save</button><button class="btn sm ghost" data-action="ob-restart">Run setup again</button><span class="test-out">${m.loginItem ? "Starts automatically when you log in." : ""}${m.configSource === "company install" ? " Set up by your company." : ""}</span></div></details>
    </div>`;
  }
  async function loadMonitorToday() {
    const box = $("#mw-today"); if (!box) return;
    let t; try { t = await bridge.call("monitorToday", {}); } catch { t = null; }
    const b = $("#mw-today"); if (!b) return;
    if (!t || !(t.apps || []).length) { b.innerHTML = ui.monitor && monState() !== "off" ? `<div class="mw-today empty"><b>Today on this Mac</b><span>Barry Monitor is recording on this Mac. Your day will show up here as you work.</span></div>` : ""; return; }
    const max = Math.max(...t.apps.map(a => a.minutes), 1);
    const fm = m => m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
    b.innerHTML = `<div class="mw-today"><div class="mwt-h"><b>Today on this Mac</b><span>${fm(t.minutes)} active · ${t.events} activities · from Barry Monitor</span></div>
      ${t.apps.map(a => `<div class="mwt-row"><span>${esc(a.name)}</span><i style="--w:${Math.round(a.minutes / max * 100)}%"></i><em>${fm(a.minutes)}</em></div>`).join("")}</div>`;
  }
  function refreshMonitorUI() {
    if (ui.monFlow && ui.monFlow.step === "sso" && !ui.monFlow.starting && $("#layer .modal")) { renderMonitorSso(); }
    const blk = $("#set-monitor");
    if (blk && !blk.contains(document.activeElement)) blk.outerHTML = monitorBlock();
    const chip = $("#mon-chip"); if (chip) chip.innerHTML = monitorChip();
    if (!S.onboarded && !ui.ob && ui.monitor) startOnboarding();
    else if (ui.ob) obStatusChanged();
  }
  function showMonitorIntro() {
    const setup = monState() === "needsSetup", m = ui.monitor || {};
    ui.monFlow = { step: "intro" };
    modal(`<div class="modal-head"><span class="logo lg"><img src="assets/logos/barry.png" alt=""></span><h2>${setup ? "Set up Barry Monitor" : "Barry Monitor is on"}</h2></div>
      <div class="modal-body"><p style="margin:0;color:var(--text-3);line-height:1.55">Barry Monitor is part of the Barry app. It records how your work happens so Barry can map your processes, show you where your time goes and find work an agent could take over.</p>
        <div class="mon-two"><div><b>Records</b><ul><li>Which app is in front, and for how long</li><li>The address of the page in your browser</li><li>Window titles, if your company allows it</li><li>Idle, screen lock and meetings</li></ul></div>
          <div><b>Never records</b><ul><li>What you type</li><li>Your screen or screenshots</li><li>Your clipboard</li><li>File or page contents</li></ul></div></div>
        <p style="margin:0;font-size:13px;color:var(--text-mute)">Your company's privacy rules apply. You can pause it any time from the menu bar.${!setup && !m.signedIn ? " Sign in with your work account so your activity is linked to you, not to this Mac." : ""}</p>
        ${setup ? `<div class="field"><label>Company code</label><input class="input mono" data-mon="org" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" autocomplete="off" autofocus></div>
          <div class="field"><label>Your work email or username</label><input class="input" data-mon="user" value="${esc(m.username || "")}" autocomplete="off"></div>` : ""}</div>
      <div class="modal-foot">${setup ? `<button class="btn ghost" data-action="monitor-intro-ok">Later</button><button class="btn primary" data-action="monitor-save" data-intro="1">Continue</button>`
        : m.signedIn ? `<button class="btn ghost" data-action="monitor-open-settings">Monitor settings</button><button class="btn primary" data-action="monitor-intro-ok">Got it</button>`
        : `<button class="btn ghost" data-action="monitor-intro-ok">Later</button><button class="btn primary" data-action="mon-sso-start">Sign in with your work account</button>`}</div>`);
  }
  async function startMonitorSso() {
    ui.monFlow = { step: "sso", starting: true };
    renderMonitorSso();
    let r; try { r = await bridge.call("monitorSsoStart", {}); } catch (e) { r = { ok: false, message: String(e) }; }
    if (ui.monFlow && ui.monFlow.step === "sso") { ui.monFlow.starting = false; if (r && r.sso && ui.monitor) ui.monitor.sso = r.sso; if (r && !r.ok && ui.monitor) ui.monitor.sso = { state: "failed", errorType: r.errorType, message: r.message }; renderMonitorSso(); }
  }
  function renderMonitorSso() {
    const sso = (ui.monitor && ui.monitor.sso) || {}, starting = ui.monFlow && ui.monFlow.starting;
    if (sso.state === "completed") { openMonitorProfile(); return; }
    const failed = sso.state === "failed" && !starting;
    const uri = sso.verificationUriComplete || sso.verificationUri || "";
    const body = starting ? `<div class="sso-wait"><span class="spinner"></span><p>Connecting to your company's sign-in…</p></div>`
      : failed ? `<p class="mon-msg bad" style="font-size:14px">${esc(sso.message || "Sign-in didn't complete.")}</p>
          ${sso.errorType === "sso_not_enabled" ? `<p style="margin:0;color:var(--text-mute);font-size:13px">Barry Monitor keeps recording under your Mac username (${esc((ui.monitor && ui.monitor.username) || "")}). Your admin can turn on single sign-on in the Barry dashboard.</p>` : ""}`
      : `<p style="margin:0;color:var(--text-3);line-height:1.55">We opened your company's sign-in page in your browser. Sign in with your work account${sso.userCode ? " and enter this code if it asks for one" : ""}.</p>
          ${sso.userCode ? `<div class="sso-code">${esc(sso.userCode)}<button class="btn sm ghost" data-action="copy-text" data-text="${esc(sso.userCode)}">${icon("copy")}Copy</button></div>` : ""}
          ${uri ? `<p style="margin:0;font-size:13px;color:var(--text-mute)">Page didn't open? <button class="linkish" data-action="open-url" data-url="${esc(uri)}">Open it again</button></p>` : ""}
          <div class="sso-wait"><span class="spinner"></span><p>Waiting for you to sign in…</p></div>`;
    modal(`<div class="modal-head"><span class="logo lg"><img src="assets/logos/barry.png" alt=""></span><h2>${failed ? "Couldn't sign you in" : "Sign in with your work account"}</h2></div>
      <div class="modal-body">${body}</div>
      <div class="modal-foot">${failed ? `<button class="btn ghost" data-action="mon-sso-skip">${sso.errorType === "sso_not_enabled" ? "Continue" : "Continue without signing in"}</button>${sso.errorType === "sso_not_enabled" ? "" : `<button class="btn primary" data-action="mon-sso-start">Try again</button>`}`
        : `<button class="btn ghost" data-action="mon-sso-cancel">Cancel</button>`}</div>`);
  }
  async function openMonitorProfile() {
    ui.monFlow = { step: "profile", loading: true };
    modal(`<div class="modal-head"><span class="logo lg"><img src="assets/logos/barry.png" alt=""></span><h2>Tell us about your role</h2></div><div class="modal-body"><div class="sso-wait"><span class="spinner"></span><p>Loading your profile…</p></div></div>`);
    let r; try { r = await bridge.call("monitorProfileGet", {}); } catch { r = null; }
    if (!ui.monFlow || ui.monFlow.step !== "profile") return;
    const p = (r && r.profile) || {}, deps = (r && r.departments) || [];
    ui.monFlow = { step: "profile", available: !!(r && r.available) };
    modal(`<div class="modal-head"><span class="logo lg"><img src="assets/logos/barry.png" alt=""></span><h2>${p.firstName ? `Welcome, ${esc(p.firstName)}` : "Welcome to Barry"}</h2></div>
      <div class="modal-body"><p style="margin:0;color:var(--text-3);line-height:1.55">${ui.monitor && ui.monitor.ssoUser ? `You're signed in as <b>${esc(ui.monitor.ssoUser)}</b>. ` : ""}A few details help Barry understand your work, so your process maps and suggestions fit your role.</p>
        <div class="prof-grid"><div class="field"><label>First name</label><input class="input" data-prof="firstName" value="${esc(p.firstName || "")}" autocomplete="given-name"></div>
          <div class="field"><label>Last name</label><input class="input" data-prof="lastName" value="${esc(p.lastName || "")}" autocomplete="family-name"></div></div>
        <div class="prof-grid"><div class="field"><label>Department</label>${deps.length ? `<select class="select" data-prof="departmentId"><option value="">Choose your department</option>${deps.map(d => `<option value="${esc(d.id)}" ${String(d.id) === String(p.departmentId) ? "selected" : ""}>${esc(d.name)}</option>`).join("")}</select>`
            : `<input class="input" data-prof="department" value="${esc(p.department || "")}" placeholder="e.g. Finance">`}</div>
          <div class="field"><label>Job title</label><input class="input" data-prof="position" value="${esc(p.position || "")}" placeholder="e.g. Accounts payable lead" autocomplete="organization-title"></div></div>
        <div class="field"><label>What does your work involve?</label><textarea class="input" rows="4" data-prof="roleDescription" placeholder="e.g. I run month-end close, chase supplier invoices and prepare the weekly cash report in Excel and NetSuite.">${esc(p.roleDescription || "")}</textarea></div>
        <p style="margin:0;font-size:12.5px;color:var(--text-mute)">Shared with your company's Barry admins. You can change it any time in Monitor settings.</p></div>
      <div class="modal-foot"><button class="btn ghost" data-action="mon-profile-skip">Skip for now</button><button class="btn primary" data-action="mon-profile-save">Save</button></div>`);
  }
  function signInChoices(prefix) {
    return `<div class="sso-btns">
      <button class="sso-btn" data-action="${prefix}-provider" data-p="microsoft"><img src="assets/logos/microsoft.svg" alt="">Continue with Microsoft</button>
      <button class="sso-btn" data-action="${prefix}-provider" data-p="google"><img src="assets/logos/google.png" alt="">Continue with Google</button>
      <button class="sso-btn alt" data-action="${prefix === "ob" ? "ob-sso-start" : "mon-sso-start"}">${icon("key")}Other company sign-in (Okta and more)</button></div>`;
  }
  const providerName = p => p === "google" ? "Google" : p === "microsoft" ? "Microsoft" : "your company";
  async function runProviderSignIn(provider) {
    if (ui.monitor) ui.monitor.sso = { state: "pending", provider };
    if (ui.ob) renderOnboarding(); else renderSignInModal();
    let r; try { r = await bridge.call("monitorProviderSignIn", { provider }); } catch (e) { r = { ok: false, message: String(e) }; }
    if (ui.monitor) ui.monitor.sso = r && r.sso ? r.sso : { state: "failed", provider, errorType: r && r.errorType, message: (r && r.message) || "Sign-in didn't complete." };
    const done = ui.monitor && ui.monitor.sso.state === "completed";
    if (done && ui.monitor) { ui.monitor.signedIn = true; ui.monitor.ssoUser = ui.monitor.sso.username || ui.monitor.ssoUser; }
    if (ui.ob) { if (done) { ui.ob.signedIn = true; obGo("profile"); } else renderOnboarding(); }
    else if (done) { closeModal(); openMonitorProfile(); } else renderSignInModal();
  }
  function renderSignInModal() {
    const sso = (ui.monitor && ui.monitor.sso) || {};
    const pending = sso.state === "pending" && sso.provider;
    modal(`<div class="modal-head"><span class="logo lg"><img src="assets/logos/barry.png" alt=""></span><h2>${pending ? `Continue in your browser` : "Sign in with your work account"}</h2><button class="icon-btn" data-action="mon-signin-close">${icon("x")}</button></div>
      <div class="modal-body">${pending ? `<p style="margin:0;color:var(--text-3)">We opened ${providerName(sso.provider)} sign-in in your browser. Choose your work account, then come back here.</p><div class="sso-wait"><span class="spinner"></span><p>Waiting for ${providerName(sso.provider)}…</p></div>`
        : `${sso.state === "failed" ? `<p class="mon-msg bad" style="font-size:14px">${esc(sso.message || "")}</p>` : `<p style="margin:0;color:var(--text-3)">Links your activity and profile to you, not just to this Mac.</p>`}${signInChoices("mon")}`}</div>`);
  }

  // ───────────────────────── Onboarding (first launch; full window, one step at a time)
  const OB_STEPS = [["welcome", "Welcome"], ["monitor", "Barry Monitor"], ["company", "Your company"], ["signin", "Sign in"], ["profile", "About you"], ["permissions", "Permissions"], ["done", "Ready"]];
  function startOnboarding() { closeModal(); ui.ob = { step: "welcome" }; renderOnboarding(); }
  function obGo(step) { ui.ob = Object.assign({}, ui.ob, { step, error: "" }); renderOnboarding(); if (step === "profile") obLoadProfile(); }
  function obNext() {
    const st = ui.ob.step, m = ui.monitor || {};
    if (st === "company" && ui.ob.noCompany) return obGo("permissions");
    if (st === "signin" && !(m.signedIn || ui.ob.signedIn)) return obGo("permissions");
    const i = OB_STEPS.findIndex(x => x[0] === st);
    obGo(OB_STEPS[Math.min(i + 1, OB_STEPS.length - 1)][0]);
  }
  function obBack() {
    const i = OB_STEPS.findIndex(x => x[0] === ui.ob.step);
    let prev = OB_STEPS[Math.max(0, i - 1)][0];
    if (prev === "profile" && !((ui.monitor || {}).signedIn)) prev = "signin";
    if ((prev === "signin" || prev === "profile") && ui.ob.noCompany) prev = "company";
    obGo(prev);
  }
  function obStatusChanged() {
    if (!ui.ob) return;
    const sso = (ui.monitor && ui.monitor.sso) || {};
    if (ui.ob.step === "signin") { if (sso.state === "completed") { ui.ob.signedIn = true; obGo("profile"); } else renderOnboarding(); }
    else if (ui.ob.step === "permissions" || ui.ob.step === "done" || ui.ob.step === "company") renderOnboarding();
  }
  async function obLoadProfile() {
    ui.ob.profile = null;
    let r; try { r = await bridge.call("monitorProfileGet", {}); } catch { r = null; }
    if (ui.ob && ui.ob.step === "profile") { ui.ob.profile = (r && r.profile) || {}; ui.ob.departments = (r && r.departments) || []; renderOnboarding(); }
  }
  function obStepHTML() {
    const ob = ui.ob, m = ui.monitor || {}, sso = m.sso || {};
    const head = (eyebrow, title, sub) => `<div class="ob-eyebrow">${esc(eyebrow)}</div><h1 class="ob-title">${title}</h1>${sub ? `<p class="ob-sub">${sub}</p>` : ""}`;
    const err = ob.error ? `<p class="ob-err">${esc(ob.error)}</p>` : "";
    switch (ob.step) {
      case "welcome": return { body: head("Welcome", "Welcome to Barry<i>.</i>", "Your AI workspace for work. Setup takes about two minutes.") + `
          <div class="ob-tiles">
            <div class="ob-tile t1">${icon("sparkles")}<b>Ask the best AI models</b><span>Claude, GPT and Barry Ember in one place, with your files and tools.</span></div>
            <div class="ob-tile t2">${icon("plug")}<b>Connect your work tools</b><span>Gmail, Drive, Outlook, Notion, Salesforce and 40 more.</span></div>
            <div class="ob-tile t3">${icon("pulse")}<b>See how your work happens</b><span>Barry Monitor maps your processes and finds work an agent can take over.</span></div></div>`,
        next: "Get started", back: false };
      case "monitor": return { body: head("Barry Monitor", "Barry Monitor comes with Barry", "It records how your work happens so Barry can show where your time goes, map your processes and find work an agent could take over.") + `
          <div class="mon-two"><div><b>Records</b><ul><li>Which app is in front, and for how long</li><li>The address of the page in your browser</li><li>Window titles, if your company allows it</li><li>Idle, screen lock and meetings</li></ul></div>
            <div><b>Never records</b><ul><li>What you type</li><li>Your screen or screenshots</li><li>Your clipboard</li><li>File or page contents</li></ul></div></div>
          <p class="ob-note">It keeps your activity on this Mac. If you connect a company, its privacy rules apply and activity from then on is shared with it. You can pause it any time from the Barry icon in the menu bar.</p>`, next: "Continue" };
      case "company": {
        const provisioned = m.configSource === "company install" && m.orgCode;
        if (provisioned) return { body: head("Your company", "Your company has set up Barry", "Barry Monitor will send your activity to your company's Barry workspace.") + `
            <div class="ob-card">${icon("check")}<div><b>${esc(m.orgName || "Your company")}</b><span>Company code ${esc(m.orgCodeShort || "")} · set up by your IT team</span></div></div>`, next: "Continue" };
        return { body: head("Your company", "Connect to your company", "Enter the company code from your Barry admin. It links this Mac to your company's Barry workspace.") + `
            <div class="field"><label>Company code</label><input class="input mono" data-ob="org" value="${esc(ob.org || m.orgCode || "")}" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" autocomplete="off" autofocus></div>
            <div class="field"><label>Your work email</label><input class="input" data-ob="user" value="${esc(ob.user || (m.username && m.username.includes("@") ? m.username : ""))}" placeholder="you@company.com" autocomplete="email"></div>${err}
            <button class="linkish ob-skip" data-action="ob-no-company">I don't have a company code. Track on this Mac only</button>`, next: "Continue", nextAction: "ob-company-save" };
      }
      case "signin": {
        if (m.signedIn || ob.signedIn) return { body: head("Sign in", "You're signed in", `Your activity is linked to <b>${esc(m.ssoUser || "your work account")}</b>.`), next: "Continue" };
        if (ob.ssoStarting) return { body: head("Sign in", "Sign in with your work account", "") + `<div class="sso-wait"><span class="spinner"></span><p>Connecting to your company's sign-in…</p></div>`, next: null };
        if (sso.state === "pending" && sso.provider) {
          return { body: head("Sign in", "Continue in your browser", `We opened ${providerName(sso.provider)} sign-in in your browser. Choose your work account, then come back here.`) + `
            <div class="sso-wait"><span class="spinner"></span><p>Waiting for ${providerName(sso.provider)}…</p></div>`, next: null, extra: `<button class="btn ghost" data-action="ob-sso-cancel">Cancel</button>` };
        }
        if (sso.state === "pending") {
          const uri = sso.verificationUriComplete || sso.verificationUri || "";
          return { body: head("Sign in", "Finish signing in in your browser", `We opened your company's sign-in page. Sign in with your work account${sso.userCode ? " and enter this code if it asks for one" : ""}.`) + `
            ${sso.userCode ? `<div class="sso-code">${esc(sso.userCode)}<button class="btn sm ghost" data-action="copy-text" data-text="${esc(sso.userCode)}">${icon("copy")}Copy</button></div>` : ""}
            <div class="sso-wait"><span class="spinner"></span><p>Waiting for you to sign in…</p>${uri ? `<button class="linkish" data-action="open-url" data-url="${esc(uri)}">Open the page again</button>` : ""}</div>`,
            next: null, extra: `<button class="btn ghost" data-action="ob-sso-cancel">Cancel</button>` };
        }
        const failed = sso.state === "failed";
        return { body: head("Sign in", "Sign in with your work account", "This links your activity and profile to you, not just to this Mac, using your company's single sign-on.") + `
            ${failed ? `<p class="ob-err">${esc(sso.message || "Sign-in didn't complete.")}</p>` : ""}
            ${signInChoices("ob")}
            <p class="ob-note">Use the account you sign in to work email with.</p>`,
          next: failed && sso.errorType === "sso_not_enabled" ? "Continue" : "Skip for now", nextGhost: !(failed && sso.errorType === "sso_not_enabled") };
      }
      case "profile": {
        const p = ob.profile, deps = ob.departments || [];
        if (!p) return { body: head("About you", "Tell us about your role", "") + `<div class="sso-wait"><span class="spinner"></span><p>Loading your profile…</p></div>`, next: null };
        return { body: head("About you", p.firstName ? `Nice to meet you, ${esc(p.firstName)}` : "Tell us about your role", "A few details help Barry understand your work, so your process maps and suggestions fit your role.") + `
          <div class="prof-grid"><div class="field"><label>First name</label><input class="input" data-prof="firstName" value="${esc(p.firstName || "")}" autocomplete="given-name"></div>
            <div class="field"><label>Last name</label><input class="input" data-prof="lastName" value="${esc(p.lastName || "")}" autocomplete="family-name"></div></div>
          <div class="prof-grid"><div class="field"><label>Department</label>${deps.length ? `<select class="select" data-prof="departmentId"><option value="">Choose your department</option>${deps.map(d => `<option value="${esc(d.id)}" ${String(d.id) === String(p.departmentId) ? "selected" : ""}>${esc(d.name)}</option>`).join("")}</select>` : `<input class="input" data-prof="department" value="${esc(p.department || "")}" placeholder="e.g. Finance">`}</div>
            <div class="field"><label>Job title</label><input class="input" data-prof="position" value="${esc(p.position || "")}" placeholder="e.g. Accounts payable lead" autocomplete="organization-title"></div></div>
          <div class="field"><label>What does your work involve?</label><textarea class="input" rows="3" data-prof="roleDescription" placeholder="e.g. I run month-end close, chase supplier invoices and prepare the weekly cash report in Excel and NetSuite.">${esc(p.roleDescription || "")}</textarea></div>${err}
          <p class="ob-note">Shared with your company's Barry admins. You can change it any time in Settings.</p>`,
          next: "Save and continue", nextAction: "ob-profile-save", extra: `<button class="btn ghost" data-action="ob-next">Skip</button>` };
      }
      case "permissions": return { body: head("Permissions", "Two quick permissions", "Both are optional. Barry Monitor works without them, with a little less detail.") + `
          <div class="ob-perm"><span class="ob-pi">${icon("expand")}</span><div><b>Window titles</b><span>${(m.policy || {}).titlesHidden ? "Your company hides window titles, so this isn't needed." : "Lets Barry see which document or page you're in. macOS calls this Accessibility."}</span></div>${m.accessibility ? `<span class="badge ok">${icon("check")}Allowed</span>` : `<button class="btn sm" data-action="monitor-allow-ax">Allow</button>`}</div>
          <div class="ob-perm"><span class="ob-pi">${icon("globe")}</span><div><b>Browser addresses</b><span>The first time you use Safari, Chrome, Edge, Brave or Arc, macOS asks whether Barry may read the page address. Choose OK.</span></div></div>
          <div class="ob-perm"><span class="ob-pi">${icon("refresh")}</span><div><b>Open at login</b><span>Barry starts when you log in, so the monitor is always on. You'll see a short macOS notice about it.</span></div><span class="badge ok">${icon("check")}On</span></div>`, next: "Continue" };
      case "done": {
        const name = (ob.profile && ob.profile.firstName) || "";
        const st = m.state, [, label] = MON_LABEL[st] || ["", st || ""];
        return { body: head("Ready", `You're all set${name ? `, ${esc(name)}` : ""}`, "Barry is ready. A few things to try first:") + `
          <div class="ob-summary">${m.orgCode || m.orgName || (ob.org && !ob.noCompany) ? `<div>${icon("check")}<span>Barry Monitor · <b>${esc(label || "Starting")}</b>${m.orgName ? ` for ${esc(m.orgName)}` : ""}</span></div>` : `<div>${icon("check")}<span>Barry Monitor · <b>Recording on this Mac</b>. Nothing is sent until you connect a company in Settings.</span></div>`}
            ${m.signedIn ? `<div>${icon("check")}<span>Signed in as <b>${esc(m.ssoUser)}</b></span></div>` : ""}
            <div>${icon("check")}<span>Find Barry Monitor in the menu bar to pause or check it</span></div></div>
          <div class="ob-tries">${["Summarise what I worked on today", "Map my invoice approval process", "Draft a reply to my latest email"].map(t => `<button class="ob-try" data-action="ob-finish" data-text="${esc(t)}">${esc(t)}${icon("arrowUp")}</button>`).join("")}</div>`,
          next: "Start using Barry", nextAction: "ob-finish", back: false };
      }
    }
    return { body: "", next: "Continue" };
  }
  function renderOnboarding() {
    let el = $("#onboard");
    if (!ui.ob) { if (el) el.remove(); return; }
    if (!el) { document.body.insertAdjacentHTML("beforeend", '<div id="onboard" class="ob" role="dialog" aria-modal="true" aria-label="Set up Barry"></div>'); el = $("#onboard"); }
    const i = OB_STEPS.findIndex(x => x[0] === ui.ob.step), v = obStepHTML();
    const skipped = k => (ui.ob.noCompany && (k === "signin" || k === "profile"));
    el.innerHTML = `<aside class="ob-rail"><div class="ob-logo">Barry<i>.</i></div><ol>${OB_STEPS.map(([k, label], j) => `<li class="${j < i ? "done" : j === i ? "on" : ""} ${skipped(k) ? "skip" : ""}"><span>${j < i ? icon("check") : j + 1}</span>${esc(label)}</li>`).join("")}</ol>
        <p class="ob-rail-foot">Barry Monitor never records what you type, your screen or your clipboard.</p></aside>
      <main class="ob-main"><div class="ob-step" data-step="${ui.ob.step}">${v.body}</div>
        <div class="ob-foot">${v.back !== false && i > 0 ? `<button class="btn ghost" data-action="ob-back">${icon("chevronLeft")}Back</button>` : "<span></span>"}<span class="grow"></span>${v.extra || ""}${v.next ? `<button class="btn ${v.nextGhost ? "" : "primary"}" data-action="${v.nextAction || "ob-next"}">${esc(v.next)}</button>` : ""}</div></main>`;
    const f = el.querySelector("[autofocus]"); if (f) setTimeout(() => f.focus(), 40);
  }
  async function finishOnboarding(text) {
    S.onboarded = true; S.monitorIntroSeen = true; save();
    bridge.call("monitorOnboarded", {});
    ui.ob = null; renderOnboarding();
    if (text) { ui.view = "chat"; ui.chatId = null; render(); sendMain(text); }
  }
  // ConnectWise PSA: an API member's keys for the built-in ConnectWise connector.
  const CW_SITES = [["na", "North America (na)"], ["eu", "Europe (eu)"], ["au", "Australia (au)"], ["custom", "Self-hosted / other"]];
  function cwBlock(cw) {
    const on = isConnected("connectwise"), siteKey = ["na", "eu", "au"].includes(cw.site) ? cw.site : cw.site ? "custom" : "na";
    return `<div class="cd-setup" id="cw-setup"><div class="cd-setup-h"><b>${on ? "Change your ConnectWise keys" : "Connect ConnectWise"}</b>${cw.configured && !on ? '<span class="badge wait">Keys saved</span>' : ""}<span class="grow"></span><button class="icon-btn" data-action="cw-setup-close" title="Close">${icon("x")}</button></div>
      <p>Create an API member in ConnectWise (System → Members → API Members), give it a security role, then generate its API keys and paste them here. The private key is stored in your Mac's Keychain.</p>
      <div class="cw-grid">
        <div class="field"><label>ConnectWise site</label><select class="select" data-cw="region">${CW_SITES.map(([k, l]) => `<option value="${k}" ${k === siteKey ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="field ${siteKey === "custom" ? "" : "hidden"}" data-cw-custom><label>Server address</label><input class="input" data-cw="site" value="${esc(siteKey === "custom" ? cw.site : "")}" placeholder="cwm.yourcompany.com"></div>
        <div class="field"><label>Company ID</label><input class="input" data-cw="company" value="${esc(cw.company || "")}" placeholder="The company you log in with" autocomplete="off"></div>
        <div class="field"><label>Public key</label><input class="input" data-cw="public_key" value="" placeholder="${cw.public_key ? "Saved " + esc(cw.public_key) + " · paste to replace" : "API member public key"}" autocomplete="off"></div>
        <div class="field"><label>Private key</label><input class="input" type="password" data-cw="private_key" placeholder="${cw.private_key_saved ? "Saved in your Keychain · paste to replace" : "API member private key"}" autocomplete="off"></div>
        <div class="field"><label>Client ID ${cw.bundled_client_id ? "(optional)" : ""}</label><input class="input mono" data-cw="client_id" value="${esc(cw.client_id || "")}" placeholder="${cw.bundled_client_id ? "Barry's is used if empty" : "From developer.connectwise.com"}" autocomplete="off"></div>
      </div>
      <div class="set-row"><button class="btn primary" data-action="cw-save">${on ? "Save & re-test" : "Save & connect"}</button>${on || cw.configured ? `<button class="btn ghost" data-action="cw-forget">Disconnect</button>` : ""}<span class="test-out" data-test-out="cw" style="align-self:center"></span></div></div>`;
  }
  async function openCwSetup() {
    let cw = {}; try { cw = (await bridge.call("cwStatus")) || {}; } catch {}
    ui.cwStatus = cw; ui.cwSetup = true;
    if (ui.view !== "connector" || ui.connectorId !== "connectwise") { ui.connectorId = "connectwise"; ui.view = "connector"; closeModal(); render(); } else renderKeepPage();
    const box = $("#cw-setup"); if (box) { box.scrollIntoView({ block: "nearest", behavior: "smooth" }); const f = box.querySelector('[data-cw="company"]'); if (f) setTimeout(() => f.focus(), 60); }
  }
  async function openSettings(focus) {
    try { ui.keys = (await bridge.call("keysStatus")) || {}; } catch {}
    const src = p => ((ui.keys || {}).sources || {})[p];
    const keyBlock = p => `<div class="set-block"><div class="top">${logoHTML(p, "lg")}<b>${PROV[p].name} API key</b>${src(p) === "yours" ? `<span class="badge ok">Your key ${esc(ui.keys[p])}</span>` : src(p) === "shared" ? `<span class="badge wait">Barry's shared key</span>` : '<span class="badge coral">Not set</span>'}</div>
      <p class="key-note">${src(p) === "yours" ? `Barry calls ${PROV[p].name} directly with your key. Nothing goes through Barry's servers or Barry's shared key. <button class="linkish" data-action="remove-key" data-provider="${p}">Remove my key</button>` : src(p) === "shared" ? `Using Barry's shared key for now. Paste your own and Barry uses yours instead, calling ${PROV[p].name} directly.` : `Paste your key. Barry calls ${PROV[p].name} directly with it.`}</p>
      <div class="set-row"><input class="input" type="password" data-key-input="${p}" placeholder="${ui.keys[p] ? "Paste a new key to replace it" : p === "openai" ? "sk-proj-…" : "sk-ant-…"}" autocomplete="off">
      <button class="btn" data-action="save-key" data-provider="${p}">Save</button><button class="btn ghost" data-action="test-provider" data-provider="${p}">Test</button></div>
      <span class="test-out" data-test-out="${p}"></span></div>`;
    modal(`<div class="modal-head"><h2>Settings</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body">
        ${monitorBlock()}
        ${keyBlock("openai")}${keyBlock("anthropic")}
        <div class="set-block"><div class="top">${logoHTML("barry", "lg")}<b>Barry Ember model</b>${ui.barryLive ? '<span class="badge ok">Live</span>' : '<span class="badge wait">Coming soon</span>'}</div>
          <p>Point this at the company model's OpenAI-compatible endpoint when it's ready. Until then, Barry Ember shows in the model picker as “Coming soon”.</p>
          <div class="field"><label>Endpoint URL</label><input class="input" data-barry="url" value="${esc(S.settings.barryBaseUrl)}" placeholder="https://models.yourcompany.com/v1"></div>
          <div class="field"><label>Model name at the endpoint</label><input class="input" data-barry="model" value="${esc(S.settings.barryModel)}" placeholder="barry-company"></div>
          <div class="field"><label>API key ${ui.keys.barry ? `<span class="badge ok">Saved ${esc(ui.keys.barry)}</span>` : "(optional)"}</label><input class="input" type="password" data-key-input="barry" placeholder="Optional" autocomplete="off"></div>
          <div class="set-row"><button class="btn" data-action="save-barry">Save</button><button class="btn ghost" data-action="test-provider" data-provider="barry">Test</button><span class="test-out" data-test-out="barry" style="align-self:center"></span></div></div>
        <div class="set-block" id="set-feed"><div class="top"><span class="logo lg barry" style="background:var(--indigo);border-color:var(--indigo)">${icon("pulse")}</span><b>Barry Feed</b>${S.feed.snapshot && S.feed.snapshot.source === "live" ? '<span class="badge ok">Connected</span>' : S.feed.url ? '<span class="badge wait">Not synced</span>' : '<span class="badge">Not connected</span>'}</div>
          <p>Connects My Work to your Barry sensor data. Paste the Barry Feed (MCP) address and your personal access token.</p>
          <div class="field"><label>Feed address</label><input class="input" data-feed="url" value="${esc(S.feed.url)}" placeholder="https://feed.barry.ai/mcp"></div>
          <div class="field"><label>Access token ${ui.keys.feed ? `<span class="badge ok">Saved ${esc(ui.keys.feed)}</span>` : ""}</label><input class="input" type="password" data-key-input="feed" placeholder="${ui.keys.feed ? "Paste a new token to replace it" : "Personal access token"}" autocomplete="off"></div>
          <div class="set-row"><button class="btn" data-action="save-feed">Save & sync</button>${S.feed.employeeName ? `<span class="test-out" style="align-self:center">Showing: ${esc(S.feed.employeeName)} · <a data-action="feed-reset-person" style="cursor:pointer;text-decoration:underline">change</a></span>` : ""}</div></div>
        <div class="set-block"><div class="top"><b>Default model for new chats</b></div>
          <select class="select" data-input="default-model">${modelOptions(`${S.settings.defaultModel.provider}|${S.settings.defaultModel.id}`, false)}</select></div>
        <div class="set-block"><div class="top"><b>Your data</b></div>
          <p>Chats and agents are saved on this Mac in ~/Library/Application Support/Barry. API keys are stored in the macOS Keychain and only used by the native app to call the provider.</p>
          <div class="set-row"><button class="btn danger" data-action="delete-all-chats">${icon("trash")}Delete all chats</button></div></div>
      </div>
      <div class="modal-foot"><span class="grow" style="font-size:12px;color:var(--ink-400);align-self:center">Barry ${esc((window.__BARRY_ENV__ || {}).version || "preview")}</span><button class="btn primary" data-action="close-modal">Done</button></div>`);
    if (focus === "connectwise") setTimeout(() => { const b = $("#set-connectwise"); if (b) { b.scrollIntoView({ block: "start" }); const i = $('[data-cw="company"]'); if (i && !i.value) i.focus(); } }, 60);
    if (focus === "monitor") setTimeout(() => { const b = $("#set-monitor"); if (b) b.scrollIntoView({ block: "start" }); }, 60);
    if (focus === "feed") setTimeout(() => { const b = $("#set-feed"); if (b) { b.scrollIntoView({ block: "center" }); const i = $('[data-feed="url"]'); if (i) i.focus(); } }, 60);
  }
  async function testProvider(p) {
    const outs = $$(`[data-test-out="${p}"]`);
    outs.forEach(o => { o.className = "test-out"; o.textContent = "Testing…"; });
    const baseURL = p === "barry" ? (($('[data-barry="url"]') || {}).value || S.settings.barryBaseUrl) : undefined;
    let r; try { r = await bridge.call("testProvider", { provider: p, baseURL }); } catch (e) { r = { ok: false, message: String(e) }; }
    outs.forEach(o => {
      o.className = "test-out " + (r && r.ok ? "ok" : "bad");
      o.textContent = r && r.ok ? `✓ Connected — ${r.models.length} models visible` : `✗ ${(r && r.message) || "Failed"}`;
    });
  }

  function openSearch() {
    modal(`<div class="mp-search">${icon("search")}<input data-input="search" placeholder="Search chats and agents" autofocus></div><div class="mp-list" id="search-results" style="max-height:420px">${searchResults("")}</div>`, "search-modal");
  }
  function searchResults(q) {
    q = q.toLowerCase().trim();
    const chats = S.chats.filter(c => !q || (c.title || "").toLowerCase().includes(q) || c.messages.some(m => String(m.content || "").toLowerCase().includes(q))).slice(0, 25);
    const agents = q ? [...S.agents, ...D.COMPANY_AGENTS].filter(a => `${a.name} ${a.description}`.toLowerCase().includes(q)).slice(0, 6) : [];
    const snippet = c => {
      if (!q) return (c.messages[c.messages.length - 1] || {}).content || "";
      const m = c.messages.find(x => String(x.content || "").toLowerCase().includes(q));
      if (!m) return "";
      const i = m.content.toLowerCase().indexOf(q);
      return (i > 30 ? "…" : "") + m.content.slice(Math.max(0, i - 30), i + 90);
    };
    let html = "";
    if (agents.length) html += `<div class="mp-group">Agents</div>` + agents.map(a => `<button class="sr" data-action="search-agent" data-id="${a.id}"><b>${esc(a.icon)} ${esc(a.name)}</b><span>${esc(a.description)}</span></button>`).join("");
    html += `<div class="mp-group">Chats</div>` + (chats.length ? chats.map(c => `<button class="sr" data-action="search-open" data-id="${c.id}"><b>${esc(c.title || "New chat")}</b><span>${esc(snippet(c).replace(/\s+/g, " ").slice(0, 140))}</span></button>`).join("") : `<div class="side-empty" style="padding:10px 14px">No chats found.</div>`);
    return html;
  }
  function openMenu(anchor, items) {
    closeMenus();
    const r = anchor.getBoundingClientRect();
    document.body.insertAdjacentHTML("beforeend", `<div class="menu" data-menu style="top:${Math.min(r.bottom + 4, window.innerHeight - 120)}px;left:${Math.min(r.left, window.innerWidth - 200)}px">${items.map(it => `<button class="${it.danger ? "danger" : ""}" data-action="${it.action}" data-id="${it.id || ""}">${icon(it.icon)}${esc(it.label)}</button>`).join("")}</div>`);
  }
  function renameChat(id) {
    const c = S.chats.find(x => x.id === id); if (!c) return;
    modal(`<div class="modal-head"><h2>Rename chat</h2></div><div class="modal-body"><input class="input" data-input="rename" data-id="${id}" value="${esc(c.title)}" autofocus></div>
      <div class="modal-foot"><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" data-action="rename-save" data-id="${id}">Save</button></div>`);
  }

  function openBuildWithAI() {
    const model = S.settings.defaultModel;
    modal(`<div class="modal-head">${icon("sparkles")}<h2>Build an agent with AI</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body">
        <div class="field"><label>Describe what your agent should do</label>
          <textarea class="textarea" id="build-desc" rows="5" autofocus placeholder="e.g. An agent that reviews supplier invoices against purchase orders, flags mismatches and drafts an approval email to the budget owner."></textarea></div>
        <div style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ink-500)">${logoHTML(model.provider)}Designed by ${esc(modelName(model))}. You can edit everything afterwards.</div>
        <div id="build-status"></div>
      </div>
      <div class="modal-foot"><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" id="build-go" data-action="build-go">${icon("sparkles")}Build agent</button></div>`);
  }
  function runBuildWithAI() {
    const desc = ($("#build-desc") || {}).value || "";
    if (!desc.trim()) { toast("Describe the agent first"); return; }
    const go = $("#build-go"); if (go) go.disabled = true;
    const status = $("#build-status");
    status.innerHTML = `<div class="agent-inline building"><span class="em"><span class="spinner"></span></span><div><b>Designing your agent…</b><p id="build-live">Thinking about instructions, inputs and capabilities.</p></div></div>`;
    let text = "";
    stream({
      model: S.settings.defaultModel, system: barrySystem(),
      messages: [{ role: "user", content: `Build me an agent: ${desc.trim()}` }],
      onDelta: t => { text += t; const live = $("#build-live"); if (live) { const m = text.match(/"name"\s*:\s*"([^"]+)"/); live.textContent = m ? `Naming it “${m[1]}”, writing instructions…` : "Writing the agent definition…"; } },
      onDone: () => {
        const raw = extractAgentBlocks(text)[0] || (text.match(/\{[\s\S]*\}/) || [""])[0];
        const spec = raw && parseAgentJSON(raw);
        const st = $("#build-status");
        if (!spec) { if (st) st.innerHTML = `<div class="err-card"><b>Couldn't build that one</b><div class="sel">${esc(trunc(text, 400) || "No response.")}</div></div>`; const g = $("#build-go"); if (g) g.disabled = false; return; }
        const a = newAgent(spec, { source: "ai" });
        S.agents.unshift(a); save(); closeModal();
        toast(`${a.icon} ${a.name} added to your agents`);
        ui.view = "agent"; ui.agentId = a.id; render();
      },
      onError: e => { const st = $("#build-status"); if (st) st.innerHTML = `<div class="err-card"><b>Couldn't build the agent</b><div class="sel">${esc(e.message)}</div></div>`; const g = $("#build-go"); if (g) g.disabled = false; },
    });
  }
  function openIntegrationDetail(id) {
    const x = D.INTEGRATIONS.find(i => i.id === id); if (!x) return;
    const users = S.agents.filter(a => (a.integrations || []).includes(id));
    modal(`<div class="modal-head">${ltHTML(x)}<h2>${esc(x.name)}<div style="font-size:13px;font-weight:400;color:var(--ink-500);letter-spacing:0">${esc(x.cat)}</div></h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body"><p style="margin:0;font-size:14.5px">${esc(x.desc)}</p>
        <div class="set-block"><div class="top"><b>What Barry will be able to do</b></div><div class="caps">${x.actions.map(a => `<span class="cap">${icon("check")}${esc(a)}</span>`).join("")}</div></div>
        <div class="set-block"><div class="top"><b>Status</b></div><div style="display:flex;gap:8px;align-items:center;font-size:13px"><span class="badge wait">Planned</span><span style="color:var(--ink-400)">→</span><span class="badge">In build</span><span style="color:var(--ink-400)">→</span><span class="badge">Live</span></div>
          <p>Approvals stay with people: Barry asks before it writes anything in ${esc(x.name)}.</p></div>
        ${users.length ? `<div class="set-block"><div class="top"><b>Agents that will use it</b></div><div class="caps">${users.map(a => `<button class="cap" data-action="open-agent" data-id="${a.id}">${esc(a.icon)} ${esc(a.name)}</button>`).join("")}</div></div>` : ""}
      </div>
      <div class="modal-foot"><button class="btn ghost" data-action="close-modal">Close</button><button class="btn ${S.requested[id] ? "" : "primary"}" data-action="int-request" data-id="${id}" data-refresh-modal="1">${S.requested[id] ? `${icon("check")}Requested` : "Request this integration"}</button></div>`);
  }
  function openAddCustom() {
    modal(`<div class="modal-head"><h2>Custom integration</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body"><p style="margin:0;color:var(--ink-500)">Register an internal tool you want Barry to connect to. It's saved now and activated when the integration framework ships.</p>
        <div class="field"><label>Name</label><input class="input" id="ci-name" placeholder="e.g. Internal pricing API" autofocus></div>
        <div class="field"><label>Type</label><select class="select" id="ci-kind"><option>MCP server</option><option>REST API</option><option>Webhook</option><option>Database</option></select></div>
        <div class="field"><label>URL</label><input class="input" id="ci-url" placeholder="https://"></div>
        <div class="field"><label>Notes</label><textarea class="textarea" id="ci-notes" rows="3" placeholder="What should agents be able to do with it?"></textarea></div></div>
      <div class="modal-foot"><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" data-action="save-custom">Save</button></div>`);
  }
  function openInstructionsEditor() {
    const a = agentById(ui.agentId); if (!a) return;
    const ro = isBuiltinBank(a);
    modal(`<div class="modal-head"><h2>Instructions — ${esc(a.name)}</h2><button class="icon-btn" data-action="close-modal-rerender">${icon("x")}</button></div>
      <div class="modal-body" style="flex:1;grid-template-rows:1fr"><textarea class="textarea" data-field="instructions" style="height:100%;min-height:50vh;font-size:14.5px" ${ro ? "readonly" : ""} autofocus>${esc(a.instructions)}</textarea></div>
      <div class="modal-foot"><button class="btn primary" data-action="close-modal-rerender">Done</button></div>`, "wide");
  }
  function emojiPicker(btn) {
    closeMenus();
    btn.parentElement.insertAdjacentHTML("beforeend", `<div class="emoji-pop" data-menu>${D.EMOJIS.map(e => `<button data-action="emoji-set" data-emoji="${e}">${e}</button>`).join("")}</div>`);
  }

  // ───────────────────────── files
  async function addFiles(scope, files) {
    const target = scope === "knowledge" ? null : scope === "preview" ? ui.previewAttachments : ui.attachments;
    for (const f of files) {
      if (f.size > 40 * 1024 * 1024) { toast(`${f.name} is too large (max 40 MB)`); continue; }
      const b64 = await new Promise(res => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] || ""); r.readAsDataURL(f); });
      let out; try { out = await bridge.call("extractFile", { name: f.name, base64: b64 }); } catch { out = null; }
      if (!out) continue;
      if (!out.chars) toast(`No text found in ${out.name}`);
      if (scope === "knowledge") { const a = editableAgent(); if (a) { a.knowledge = a.knowledge || []; a.knowledge.push({ id: uid(), name: out.name, chars: out.chars, text: out.text }); touchAgent(a); } }
      else target.push(out);
    }
    if (scope === "knowledge") renderEditorKeep(); else if (scope === "preview") renderPreview(); else refreshComposer();
  }
  async function pickFiles(scope) {
    let files; try { files = await bridge.call("pickFiles", { message: scope === "knowledge" ? "Choose knowledge files for this agent" : "Attach files to your message" }); } catch { files = []; }
    if (!files || !files.length) return;
    const empty = files.filter(f => !f.chars);
    if (empty.length) toast(`No text found in ${empty.map(f => f.name).join(", ")}`);
    if (scope === "knowledge") { const a = editableAgent(); if (!a) return; a.knowledge = a.knowledge || []; files.forEach(f => a.knowledge.push({ id: uid(), name: f.name, chars: f.chars, text: f.text })); touchAgent(a); renderEditorKeep(); }
    else if (scope === "preview") { ui.previewAttachments.push(...files); renderPreview(); }
    else { ui.attachments.push(...files); refreshComposer(); }
  }
  function refreshComposer() {
    const ta = $('[data-composer="main"]'); if (ta) ui.draftText = ta.value;
    if (ui.view === "chat") renderMainKeepScroll();
    const t2 = $('[data-composer="main"]'); if (t2) { t2.focus(); t2.setSelectionRange(t2.value.length, t2.value.length); }
  }

  // ═════════════════════════ Web search, images, files
  function systemForChat(chat, agent) {
    let sys = agent ? agentSystem(agent) : barrySystem();
    const mcpOn = activeMCP(chat);
    if (mcpOn.length) sys += `\n\nConnected tools (MCP) available in this chat: ${mcpOn.map(m => m.label).join(", ")}. Use them whenever the user's request involves those tools or their data, and say which tool you used.`;
    if (chat.search) sys += "\n\nWeb search is ON for this conversation: search the web for anything current, factual or specific, and cite your sources inline.";
    if (chat.feedContext) sys += "\n\n" + feedDigest();
    return sys;
  }
  function applySearchEvent(m, e) {
    if (e.type === "search_start") { m.searching = true; m.searches = m.searches || []; }
    else if (e.type === "search") { m.searches = m.searches || []; if (e.query && !m.searches.includes(e.query)) m.searches.push(e.query); }
    else if (e.type === "sources") {
      m.sources = m.sources || [];
      for (const it of e.items || []) if (it.url && !m.sources.some(s => s.url === it.url)) m.sources.push({ url: it.url, title: it.title || it.url });
    }
  }
  const domainOf = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
  function searchHTML(m) {
    if (!m.searching && !(m.searches && m.searches.length) && !(m.sources && m.sources.length)) return "";
    const live = m.streaming && m.searching && !m.content;
    const qs = (m.searches || []).slice(-3);
    return `<div class="searched ${live ? "live" : ""}">${icon("globe")}<span class="${live ? "shimmer" : ""}">${live ? "Searching the web" : `Searched the web${m.sources && m.sources.length ? ` · ${m.sources.length} sources` : ""}`}</span>${qs.map(q => `<em>${esc(trunc(q, 48))}</em>`).join("")}</div>`;
  }
  function sourcesHTML(m) {
    if (m.streaming || !m.sources || !m.sources.length) return "";
    return `<div class="sources">${m.sources.slice(0, 8).map((s, i) => `<a class="src" data-href="${esc(s.url)}" title="${esc(s.title)}"><i>${i + 1}</i><span><b>${esc(trunc(s.title, 46))}</b><small>${esc(domainOf(s.url))}</small></span></a>`).join("")}</div>`;
  }

  // images
  function imageSpec(raw) { return parseAgentJSON(raw) || (() => { try { return JSON.parse(raw); } catch { return /\S/.test(raw) ? { prompt: raw.trim() } : null; } })(); }
  function processImageBlocks(chat, m) {
    const re = /```barry-image[^\n]*\n([\s\S]*?)\n\s*```/g; let mm, idx = 0;
    m.images = m.images || [];
    while ((mm = re.exec(m.content))) {
      const i = idx++;
      const key = `${m.id}:${i}`;
      if (m.images[i] || ui.imageJobs.has(key)) continue;
      const spec = imageSpec(mm[1]);
      if (!spec || !spec.prompt) continue;
      ui.imageJobs.add(key);
      Promise.resolve(bridge.call("generateImage", { prompt: String(spec.prompt), size: ["1024x1024", "1536x1024", "1024x1536"].includes(spec.size) ? spec.size : "1024x1024" }))
        .then(r => { m.images[i] = r && r.ok ? { url: r.url, path: r.path, prompt: spec.prompt } : { error: (r && r.message) || "Image creation failed." }; })
        .catch(err => { m.images[i] = { error: String(err) }; })
        .finally(() => { ui.imageJobs.delete(key); if (chat) save(); updateMsgDOM(chat, m); });
    }
  }
  function imageCardHTML(m, idx, raw, closed) {
    const spec = closed ? imageSpec(raw) : null;
    const res = m.images && m.images[idx];
    if (res && res.url) return `<figure class="img-card"><img src="${esc(res.url)}" alt="${esc(spec ? spec.prompt : "")}" loading="lazy"><figcaption><span>${esc(trunc(res.prompt || "", 120))}</span>
      ${res.path ? `<span class="img-acts"><button class="btn sm" data-action="open-path" data-path="${esc(res.path)}">${icon("expand")}Open</button><button class="btn sm" data-action="reveal-path" data-path="${esc(res.path)}">${icon("folder")}Show in Finder</button></span>` : ""}</figcaption></figure>`;
    if (res && res.error) return `<div class="err-card"><b>Couldn't create the image</b><div class="sel">${esc(res.error)}</div></div>`;
    return `<div class="img-card making"><div class="img-skel"><span class="shimmer">${closed ? "Creating image…" : "Writing the image brief…"}</span></div>${spec ? `<figcaption><span>${esc(trunc(spec.prompt || "", 120))}</span></figcaption>` : ""}</div>`;
  }

  // files
  function parseCSV(text) {
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += ch;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(c => c.trim() !== ""));
  }
  const fileStore = new Map();
  const FILE_KINDS = { docx: ["W", "Word document", "w"], rtf: ["W", "Rich text", "w"], pdf: ["PDF", "PDF document", "p"], xlsx: ["X", "Excel spreadsheet", "x"], csv: ["CSV", "CSV spreadsheet", "x"], md: ["MD", "Markdown", ""], txt: ["TXT", "Text file", ""], html: ["HTML", "Web page", "s"], svg: ["SVG", "Vector image", "s"], json: ["JSON", "JSON data", ""], pptx: ["P", "PowerPoint", "s"] };
  const fileKind = ext => FILE_KINDS[ext] || [ext.toUpperCase().slice(0, 4), "File", ""];
  // Spreadsheets travel as CSV; "### Sheet: Name" lines split a workbook into sheets.
  function parseSheets(raw) {
    const parts = []; let cur = { name: "Sheet1", lines: [] }, named = false;
    for (const l of String(raw).split("\n")) {
      const h = l.match(/^#{2,3}\s*Sheet:\s*(.+?)\s*$/i);
      if (h) { if (cur.lines.some(x => x.trim()) || named) parts.push(cur); cur = { name: h[1], lines: [] }; named = true; }
      else cur.lines.push(l);
    }
    if (cur.lines.some(x => x.trim()) || !parts.length) parts.push(cur);
    return parts.map(p => ({ name: p.name, rows: parseCSV(p.lines.join("\n")) }));
  }
  function fileCardHTML(m, idx, raw, closed, attrs, chat) {
    const name = ((attrs || "").match(/name\s*=\s*"([^"]+)"/) || (attrs || "").match(/name\s*=\s*(\S+)/) || [])[1] || `Barry file ${idx + 1}.md`;
    const ext = (name.split(".").pop() || "txt").toLowerCase();
    const kind = fileKind(ext);
    const key = `${m.id}:f${idx}`;
    fileStore.set(key, { name, ext, raw, mid: m.id, idx, making: !closed, chatId: chat && chat.id });
    const live = !closed && m.streaming;
    // A file being written opens beside the chat (once; closing the panel is respected).
    if (live && chat && chat.id === ui.chatId && !ui.paneAuto.has(key)) { ui.paneAuto.add(key); ui.pane = { key, view: "preview" }; queuePane(); }
    const open = ui.pane && ui.pane.key === key;
    const saved = m.files && m.files[idx];
    const lines = raw.split("\n").length;
    const meta = !closed ? `<span class="shimmer">Writing ${esc(kind[1].toLowerCase())}…</span>`
      : (ext === "csv" || ext === "xlsx") ? (() => { const sh = parseSheets(raw); const rows = sh.reduce((n, x) => n + Math.max(0, x.rows.length - 1), 0); return `${kind[1]} · ${rows} rows${sh.length > 1 ? ` · ${sh.length} sheets` : ""}`; })()
      : `${kind[1]} · ${lines} lines`;
    const vers = chat ? fileVersions(chat, name) : [];
    const vi = vers.findIndex(v => v.key === key);
    return `<div class="file-card ${closed ? "" : "making"} ${open ? "open" : ""}" data-action="pane-open" data-key="${esc(key)}" role="button" tabindex="0">
      <span class="ft-big ${kind[2]}">${kind[0]}</span><div class="file-txt"><b>${esc(name)}${vers.length > 1 && vi >= 0 ? ` <em class="ver">v${vi + 1}</em>` : ""}</b><small>${meta}</small></div>
      ${closed ? `<div class="file-acts">${saved ? `<button class="btn sm ghost" data-action="open-path" data-path="${esc(saved.path)}" title="Open in its app">Open</button>` : ""}<button class="btn sm" data-action="save-file" data-key="${esc(key)}" data-mid="${m.id}" data-idx="${idx}" title="Save or download">${icon("download")}${saved ? "Save again" : "Download"}</button></div>` : ""}</div>`;
  }
  // Every version of a file in this chat: same name, in message order (read from the messages
  // themselves, so earlier cards know about later versions).
  function fileVersions(chat, name) {
    const n = name.toLowerCase(), out = [];
    for (const m of chat.messages) {
      if (m.role !== "assistant" || !m.content || !m.content.includes("```barry-file")) continue;
      let idx = 0;
      for (const line of m.content.split("\n")) {
        const f = line.match(/^\s*```barry-file\b(.*)$/); if (!f) continue;
        const nm = (f[1].match(/name\s*=\s*"([^"]+)"/) || f[1].match(/name\s*=\s*(\S+)/) || [])[1] || `Barry file ${idx + 1}.md`;
        if (nm.toLowerCase() === n) { const key = `${m.id}:f${idx}`; out.push({ key, ...(fileStore.get(key) || { name: nm, mid: m.id, idx }) }); }
        idx++;
      }
    }
    return out;
  }

  // ───────────────────────── file preview panel (right of the chat)
  let paneQueued = false;
  function queuePane() { if (paneQueued) return; paneQueued = true; requestAnimationFrame(() => { paneQueued = false; renderPane(); }); }
  function openPane(key) { ui.pane = { key, view: "preview" }; renderPane(); refreshFileCards(); }
  function closePane() { ui.pane = null; renderPane(); refreshFileCards(); }
  function refreshFileCards() { $$(".file-card[data-key]").forEach(el => el.classList.toggle("open", !!ui.pane && ui.pane.key === el.dataset.key)); }
  function sheetTable(rows) {
    const width = Math.max(1, ...rows.map(r => r.length));
    const col = i => { let s = "", n = i + 1; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };
    const shown = rows.slice(0, 2000);
    return `<div class="sheet-wrap"><table class="sheet"><thead><tr><th class="rn"></th>${Array.from({ length: width }, (_, i) => `<th>${col(i)}</th>`).join("")}</tr></thead><tbody>
      ${shown.map((r, ri) => `<tr class="${ri === 0 ? "hdr" : ""}"><th class="rn">${ri + 1}</th>${Array.from({ length: width }, (_, i) => { const v = r[i] ?? ""; return `<td class="${/^-?[\d,]+(\.\d+)?%?$/.test(v.trim()) && ri ? "num" : ""}">${esc(v)}</td>`; }).join("")}</tr>`).join("")}</tbody></table>
      ${rows.length > shown.length ? `<p class="pane-more">Showing the first ${shown.length} of ${rows.length} rows.</p>` : ""}</div>`;
  }
  function previewBody(f, view) {
    const ext = f.ext;
    if (view === "source" || !f.raw.trim()) return `<pre class="pane-src">${esc(f.raw)}${f.making ? '<span class="cursor"></span>' : ""}</pre>`;
    if (ext === "csv" || ext === "xlsx" || ext === "xls" || ext === "xlsm") {
      const sh = parseSheets(f.raw), cur = Math.min(ui.paneSheet || 0, sh.length - 1);
      return `${sh.length > 1 ? `<div class="sheet-tabs">${sh.map((x, i) => `<button class="${i === cur ? "on" : ""}" data-action="pane-sheet" data-i="${i}">${esc(x.name)}</button>`).join("")}</div>` : ""}${sheetTable(sh[cur].rows)}`;
    }
    if (ext === "html" || ext === "htm") return f.making ? `<pre class="pane-src">${esc(f.raw)}<span class="cursor"></span></pre>` : `<iframe class="pane-frame" sandbox="allow-scripts" srcdoc="${esc(f.raw)}"></iframe>`;
    if (ext === "svg") return f.making ? `<pre class="pane-src">${esc(f.raw)}</pre>` : `<div class="pane-img"><img alt="" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(f.raw)}"></div>`;
    if (ext === "json") { let t = f.raw; try { t = JSON.stringify(JSON.parse(f.raw), null, 2); } catch {} return `<pre class="pane-src">${esc(t)}</pre>`; }
    if (["md", "docx", "rtf", "pdf", "doc", "odt"].includes(ext)) return `<div class="pane-doc"><div class="md">${md(f.raw)}${f.making ? '<span class="cursor"></span>' : ""}</div></div>`;
    if (ext === "pptx" || ext === "ppt") return `<div class="pane-doc slides"><div class="md">${md(f.raw.replace(/^## (Slide \d+)/gm, "\n---\n## $1"))}</div></div>`;
    return `<pre class="pane-src">${esc(f.raw)}${f.making ? '<span class="cursor"></span>' : ""}</pre>`;
  }
  function renderPane() {
    const host = $("#pane"), app = $("#app");
    const chat = currentChat();
    const f = ui.pane && fileStore.get(ui.pane.key);
    if (!f || ui.view !== "chat" || (f.chatId && chat && f.chatId !== chat.id) || (f.chatId && !chat)) {
      if (ui.pane && !f) ui.pane = null;
      if (ui.view !== "chat" || (f && f.chatId && (!chat || f.chatId !== chat.id))) ui.pane = null;
      app.classList.remove("pane-open"); host.innerHTML = ""; delete host.dataset.key; return;
    }
    app.classList.add("pane-open");
    const kind = fileKind(f.ext), view = ui.pane.view || "preview";
    const vers = !f.attachment && chat ? fileVersions(chat, f.name) : [];
    const vi = vers.findIndex(v => v.key === ui.pane.key);
    const canPreview = !["txt", "log"].includes(f.ext);
    const hit = f.mid ? findMessage(f.mid) : null;
    const saved = hit && hit.m.files && hit.m.files[f.idx];
    const sameFile = host.dataset.key === ui.pane.key + ":" + view;
    host.dataset.key = ui.pane.key + ":" + view;
    morph(host, `<div class="pane-resize" data-pane-resize title="Drag to resize"></div>
      <div class="pane-head"><span class="ft-big ${kind[2]}">${kind[0]}</span>
        <div class="pane-title"><b title="${esc(f.name)}">${esc(f.name)}</b><small>${f.attachment ? "Attached file · text Barry can read" : f.making ? '<span class="shimmer">Writing…</span>' : esc(kind[1])}</small></div>
        ${vers.length > 1 ? `<div class="pane-ver"><button class="icon-btn" data-action="pane-ver" data-dir="-1" ${vi <= 0 ? "disabled" : ""} title="Previous version">${icon("chevronDown", "rot90")}</button><span>v${vi + 1} of ${vers.length}</span><button class="icon-btn" data-action="pane-ver" data-dir="1" ${vi >= vers.length - 1 ? "disabled" : ""} title="Next version">${icon("chevronDown", "rot-90")}</button></div>` : ""}
        ${canPreview ? `<div class="seg pane-seg" style="--idx:${view === "source" ? 1 : 0}"><i class="seg-thumb"></i><button class="${view !== "source" ? "on" : ""}" data-action="pane-view" data-v="preview">Preview</button><button class="${view === "source" ? "on" : ""}" data-action="pane-view" data-v="source">Source</button></div>` : ""}
        <button class="icon-btn" data-action="pane-copy" title="Copy contents">${icon("copy")}</button>
        ${!f.attachment && !f.making ? `${saved ? `<button class="btn sm ghost" data-action="open-path" data-path="${esc(saved.path)}">Open</button>` : ""}<button class="btn sm primary" data-action="save-file" data-key="${esc(ui.pane.key)}" data-mid="${f.mid}" data-idx="${f.idx}">${icon("download")}Download</button>` : ""}
        <button class="icon-btn" data-action="pane-close" title="Close preview">${icon("x")}</button></div>
      <div class="pane-body ${view === "source" ? "src" : "is-" + (f.ext || "txt")}">${previewBody(f, view)}</div>
      ${saved ? `<div class="pane-foot">${icon("check")}Saved to ${esc(saved.path.replace(/^\/Users\/[^/]+/, "~"))}</div>` : ""}`);
    const b = host.querySelector(".pane-body"); if (b && !sameFile) b.scrollTop = 0;
  }
  function findMessage(id) {
    for (const c of S.chats) { const m = c.messages.find(x => x.id === id); if (m) return { chat: c, m }; }
    const pm = ui.preview.messages.find(x => x.id === id);
    return pm ? { chat: null, m: pm } : null;
  }
  async function saveFile(el) {
    const f = fileStore.get(el.dataset.key); if (!f) return;
    const payload = { name: f.name, format: f.ext, content: f.raw };
    if (f.ext === "docx" || f.ext === "rtf" || f.ext === "pdf") payload.html = md(f.raw);
    if (f.ext === "xlsx") { payload.sheets = parseSheets(f.raw); payload.rows = payload.sheets[0].rows; }
    let r; try { r = await bridge.call("saveFile", payload); } catch (e) { r = { ok: false, message: String(e) }; }
    if (!r || r.cancelled) return;
    if (!r.ok) { toast(`Couldn't save: ${r.message || "unknown error"}`); return; }
    const hit = findMessage(el.dataset.mid);
    if (hit) { hit.m.files = hit.m.files || []; hit.m.files[+el.dataset.idx] = { path: r.path }; if (hit.chat) save(); updateMsgDOM(hit.chat, hit.m); }
    if (ui.pane) renderPane();
    toast(`Saved ${r.name}`);
  }

  // ═════════════════════════ Composer: + menu, chips, "/" prompts
  function composerChips() {
    const chat = currentChat();
    const search = chat ? chat.search : ui.draftSearch;
    const feed = chat ? chat.feedContext : ui.draftFeed;
    const mcpOn = activeMCP(chat || { mcpOff: ui.draftMcpOff || [] });
    const mcpChip = mcpOn.length ? `<span class="cchip mcp" title="${esc(mcpOn.map(m => m.label).join(", "))}">${icon("plug")}${mcpOn.length === 1 ? esc(mcpOn[0].label) : `${mcpOn.length} connectors`}</span>` : "";
    return mcpChip + `${search ? `<span class="cchip">${icon("globe")}Web search<button data-action="toggle-search" title="Turn off">${icon("x")}</button></span>` : ""}${feed ? `<span class="cchip feed">${icon("pulse")}My Work data<button data-action="toggle-feed-ctx" title="Remove">${icon("x")}</button></span>` : ""}`;
  }
  function refreshChips() {
    const foot = $('[data-composer="main"]') && $('[data-composer="main"]').closest(".composer").querySelector(".composer-foot");
    if (!foot) return;
    $$(".cchip", foot).forEach(c => c.remove());
    foot.querySelector(".plus-btn").insertAdjacentHTML("afterend", composerChips());
  }
  function openPlusMenu(anchor) {
    closeMenus();
    const chat = currentChat();
    const search = chat ? chat.search : ui.draftSearch;
    const feedOn = chat ? chat.feedContext : ui.draftFeed;
    const agents = [...S.recentAgents.map(agentById).filter(Boolean), ...S.agents, ...D.COMPANY_AGENTS.map(a => agentById(a.id))].filter((a, i, arr) => a && arr.findIndex(x => x.id === a.id) === i).slice(0, 8);
    const r = anchor.getBoundingClientRect();
    const above = r.top > window.innerHeight - r.bottom;
    const pos = above ? `bottom:${window.innerHeight - r.top + 8}px;max-height:${r.top - 20}px` : `top:${r.bottom + 8}px;max-height:${window.innerHeight - r.bottom - 20}px;transform-origin:20px 0`;
    document.body.insertAdjacentHTML("beforeend", `<div class="menu plus-menu" data-menu style="left:${r.left}px;${pos}">
      <button data-action="attach" data-scope="main">${icon("file")}<span>Attach files<small>Word, PDF, Excel, PowerPoint, text</small></span></button>
      <button data-action="toggle-search">${icon("globe")}<span>Web search<small>${search ? "On for this chat" : "Search the web and cite sources"}</small></span>${search ? icon("check", "mk") : ""}</button>
      <button data-action="insert-text" data-text="Create an image of ">${icon("image")}<span>Create an image<small>Made with OpenAI's image model</small></span></button>
      <button data-action="open-slash">${icon("bookmark")}<span>Use a saved prompt<small>Or type / in the message box</small></span></button>
      ${feedSnapshot() ? `<button data-action="toggle-feed-ctx">${icon("pulse")}<span>Add My Work data<small>${feedOn ? "Included in this chat" : "Your Barry Feed as context"}</small></span>${feedOn ? icon("check", "mk") : ""}</button>` : ""}
      ${(() => { const conns = allConnectors().filter(c => !c.soon && isConnected(c.id) && S.connectors[c.id].enabled !== false); const off = (chat && chat.mcpOff) || ui.draftMcpOff || [];
        return `<div class="menu-sep">Connectors</div>` + (conns.length ? conns.map(c => `<button data-action="toggle-mcp" data-id="${c.id}">${connLogo(c, "xs")}<span>${esc(c.name)}</span>${off.includes(c.id) ? "" : icon("check", "mk")}</button>`).join("") : "") + `<button data-action="go-connectors">${icon("plug")}<span>${conns.length ? "Manage connectors" : "Connect a tool"}<small>${conns.length ? "Add or turn off connectors" : "Notion, Linear, GitHub, any MCP server"}</small></span></button>`; })()}
      <div class="menu-sep">Bring in an agent</div>
      ${agents.map(a => `<button data-action="use-agent" data-id="${a.id}"><span class="em">${esc(a.icon)}</span><span>${esc(a.name)}</span></button>`).join("")}
    </div>`);
  }
  function promptsAll() { return [...S.prompts.map(p => Object.assign({ mine: true }, p)), ...D.COMPANY_PROMPTS.map(p => Object.assign({ company: true }, p))]; }
  function updateSlash(ta) {
    const v = ta.value;
    const m = v.match(/^\/(\S*)$/) || v.match(/^\/([^\n]{0,40})$/);
    if (!m) { closeSlash(); return; }
    const q = m[1].toLowerCase();
    const list = promptsAll().filter(p => !q || `${p.title} ${p.category} ${p.text}`.toLowerCase().includes(q)).slice(0, 8);
    ui.slash = { idx: Math.min((ui.slash && ui.slash.idx) || 0, Math.max(0, list.length - 1)), list };
    let pop = $(".slash-pop");
    const box = ta.closest(".composer");
    if (!pop) { box.insertAdjacentHTML("beforeend", '<div class="slash-pop" data-menu></div>'); pop = $(".slash-pop"); }
    pop.innerHTML = list.length ? `<div class="slash-h">Prompt library</div>` + list.map((p, i) => `<button class="${i === ui.slash.idx ? "kb" : ""}" data-action="pick-prompt" data-id="${p.id}"><b>${esc(p.title)}</b><span>${esc(trunc(p.text.replace(/\s+/g, " "), 90))}</span><em>${p.mine ? "Mine" : "Company"}</em></button>`).join("")
      : `<div class="slash-empty">No saved prompts match. <button data-action="new-prompt">Create one</button></div>`;
    placeSlash(pop, box);
  }
  // Open above the composer when the list fits there, otherwise on the side with more room,
  // never taller than the space available.
  function placeSlash(pop, box) {
    const r = box.getBoundingClientRect(), gap = 8, margin = 12;
    pop.style.maxHeight = "none";
    const need = Math.min(pop.scrollHeight, 360);
    const above = r.top - gap - margin, below = window.innerHeight - r.bottom - gap - margin;
    const up = above >= need || above >= below;
    pop.classList.toggle("down", !up);
    pop.style.maxHeight = Math.max(120, Math.min(360, up ? above : below)) + "px";
    const k = pop.querySelector("button.kb"); if (k) k.scrollIntoView({ block: "nearest" });
  }
  function closeSlash() { ui.slash = null; const p = $(".slash-pop"); if (p) p.remove(); }
  function insertPrompt(id) {
    const p = promptsAll().find(x => x.id === id); if (!p) return;
    closeSlash(); closeMenus();
    if (ui.view !== "chat") { ui.view = "chat"; render(); }
    const ta = $('[data-composer="main"]'); if (!ta) return;
    ta.value = p.text; ui.draftText = p.text; autosize(ta); ta.focus();
    const ph = p.text.indexOf("["); if (ph >= 0) { const end = p.text.indexOf("]", ph); ta.setSelectionRange(ph, end > ph ? end + 1 : ph); }
  }

  // ═════════════════════════ Prompt library page
  function promptEditor(p) {
    p = p || { id: "", title: "", category: "General", text: "" };
    modal(`<div class="modal-head"><h2>${p.id ? "Edit prompt" : "New prompt"}</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body">
        <div class="field"><label>Title</label><input class="input" id="pe-title" value="${esc(p.title)}" placeholder="e.g. Board update from notes" autofocus></div>
        <div class="field"><label>Category</label><input class="input" id="pe-cat" value="${esc(p.category || "General")}" placeholder="Writing, Data, Sales…"></div>
        <div class="field"><label>Prompt</label><textarea class="textarea" id="pe-text" rows="8" placeholder="Write the prompt. Use [square brackets] for the parts you fill in each time.">${esc(p.text)}</textarea></div>
      </div>
      <div class="modal-foot">${p.id ? `<button class="btn danger" data-action="delete-prompt" data-id="${p.id}">${icon("trash")}Delete</button>` : ""}<span class="grow"></span><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" data-action="save-prompt" data-id="${esc(p.id)}">Save prompt</button></div>`);
  }
  function promptResults() {
    const list = ui.promptsTab === "mine" ? S.prompts : D.COMPANY_PROMPTS;
    const q = ui.promptQuery.toLowerCase().trim();
    const f = list.filter(p => !q || `${p.title} ${p.category} ${p.text}`.toLowerCase().includes(q));
    if (!f.length) return ui.promptsTab === "mine" && !S.prompts.length
      ? `<div class="empty"><h3>No saved prompts yet</h3><p>Save prompts you use often, then type <b>/</b> in any chat to drop them in. You can also save a message you've sent with the bookmark icon.</p><div style="display:flex;gap:8px"><button class="btn primary" data-action="new-prompt">${icon("plus")}New prompt</button><button class="btn" data-action="prompts-tab" data-tab="company">Browse company prompts</button></div></div>`
      : `<div class="empty"><h3>No matching prompts</h3></div>`;
    return `<div class="grid prompts-grid">${f.map(p => `<div class="card prompt-card"><div class="top"><span class="em">${icon("bookmark")}</span><h3>${esc(p.title)}</h3></div><p>${esc(p.text)}</p>
      <div class="foot"><span class="badge">${esc(p.category || "General")}</span><span class="grow"></span>${ui.promptsTab === "mine" ? `<button class="btn sm ghost" data-action="edit-prompt" data-id="${p.id}">${icon("edit")}</button>` : `<button class="btn sm ghost" data-action="copy-prompt" data-id="${p.id}" title="Copy to my prompts">${icon("plus")}</button>`}<button class="btn sm primary" data-action="pick-prompt" data-id="${p.id}">${icon("play")}Use</button></div></div>`).join("")}</div>`;
  }
  function viewPrompts() {
    return `<div class="topbar">${expandBtn()}<span class="grow"></span><button class="btn primary" data-action="new-prompt">${icon("plus")}New prompt</button></div>
      <div class="page"><div class="page-inner">
        <h1 class="headline">Prompt library.<span>Reuse your best prompts — type / in any chat.</span></h1>
        <div class="page-actions"><div class="tabs">
          <button class="${ui.promptsTab === "mine" ? "on" : ""}" data-action="prompts-tab" data-tab="mine">${icon("bookmark")}My prompts <small>${S.prompts.length}</small></button>
          <button class="${ui.promptsTab === "company" ? "on" : ""}" data-action="prompts-tab" data-tab="company">${icon("building")}Company <small>${D.COMPANY_PROMPTS.length}</small></button></div>
          <label class="search-box" style="margin-left:auto;width:280px">${icon("search")}<input data-input="prompt-query" placeholder="Search prompts" value="${esc(ui.promptQuery)}"></label></div>
        <div id="prompt-results">${promptResults()}</div>
      </div></div>`;
  }

  // ═════════════════════════ My Work — insights from the Barry Feed
  const feedSnapshot = () => S.feed && S.feed.snapshot;
  function sampleFeed() {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const days = []; const end = new Date(); end.setHours(12, 0, 0, 0);
    for (let i = 41; i >= 0 && days.length < 30; i--) {
      const d = new Date(end.getTime() - i * 864e5); if (d.getDay() === 0 || d.getDay() === 6) continue;
      const focus = Math.round(190 + rnd() * 140 + (30 - days.length) * -0.8), deep = Math.round(focus * (0.28 + rnd() * 0.22));
      days.push({ date: d.toISOString().slice(0, 10), focus, deep, switches: Math.round(48 + rnd() * 60), repetition: +(0.42 + rnd() * 0.25).toFixed(2), automation: +(0.38 + rnd() * 0.22).toFixed(2),
        categories: { "Email & messages": Math.round(70 + rnd() * 50), "Meetings": Math.round(60 + rnd() * 80), "Spreadsheets & finance": Math.round(55 + rnd() * 60), "Documents": Math.round(30 + rnd() * 40), "Research & browsing": Math.round(25 + rnd() * 35), "CRM": Math.round(10 + rnd() * 30) } });
    }
    return {
      source: "sample", syncedAt: nowISO(), person: { name: "Sample person", role: "Finance operations lead" }, days,
      hours: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map(h => ({ hour: h, focus: Math.round([22, 48, 55, 41, 18, 24, 39, 44, 33, 21, 9][h - 8] + rnd() * 6) })),
      tools: [["Outlook", 1180], ["Excel", 1040], ["Teams", 760], ["SAP", 610], ["Chrome", 540], ["Salesforce", 260], ["Word", 210]].map(([name, minutes]) => ({ name, minutes })),
      processes: [
        { name: "Supplier invoice approval", description: "Receive invoice email, match to PO in SAP, check tolerance, route for approval, post for payment.", steps: ["Invoice email arrives", "Match to PO in SAP", "Check price and quantity", "Route over-limit invoices to approver", "Post for payment"], hoursPerWeek: 6.5 },
        { name: "Weekly cash report", description: "Export balances from banking portal, update Excel model, write commentary, email leadership.", steps: ["Export bank balances", "Update Excel cash model", "Write commentary", "Email leadership"], hoursPerWeek: 3 },
        { name: "Vendor onboarding", description: "Collect W-9 and bank details, verify, create vendor in SAP, notify requester.", steps: ["Collect documents", "Verify bank details", "Create vendor in SAP", "Notify requester"], hoursPerWeek: 2 },
      ],
      opportunities: [
        { title: "Automate PO matching for in-tolerance invoices", hoursPerWeek: 4.5, evidence: "62% of invoice handling follows the same Outlook → SAP → Excel path." },
        { title: "Draft the weekly cash commentary", hoursPerWeek: 2, evidence: "The same 4 sections are rewritten every Monday." },
        { title: "Pre-fill vendor records from onboarding emails", hoursPerWeek: 1.5, evidence: "Fields are re-typed from PDF attachments into SAP." },
      ],
      raw: null,
    };
  }
  function parseFeedText(t) { try { return JSON.parse(t); } catch { const m = String(t || "").match(/[\[{][\s\S]*[\]}]/); try { return m ? JSON.parse(m[0]) : null; } catch { return null; } } }
  function walk(o, fn, depth = 0) { if (!o || depth > 7) return; fn(o); if (Array.isArray(o)) o.forEach(x => walk(x, fn, depth + 1)); else if (typeof o === "object") Object.values(o).forEach(v => walk(v, fn, depth + 1)); }
  const pick = (o, names) => { if (!o || typeof o !== "object") return undefined; for (const k of Object.keys(o)) if (names.some(n => k.toLowerCase() === n.toLowerCase())) return o[k]; return undefined; };
  function normalizeLive(raw) {
    const snap = { source: "live", syncedAt: nowISO(), person: { name: S.feed.employeeName || "You", role: "" }, days: [], hours: [], tools: [], processes: [], opportunities: [], raw };
    const metrics = parseFeedText(raw.metrics), flows = parseFeedText(raw.processes), opps = parseFeedText(raw.opportunities);
    walk(metrics, o => {
      if (Array.isArray(o) || typeof o !== "object") return;
      const date = pick(o, ["date", "activityDate", "day", "snapshotDate"]);
      const km = Object.assign({}, o, pick(o, ["keyMetrics", "metrics"]) || {});
      const focus = pick(km, ["focusDurationMinutes", "focusMinutes", "focus_duration_minutes"]);
      if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}/.test(date) && focus != null) {
        const cats = {}; const ac = pick(o, ["activityClassification", "categories"]);
        if (Array.isArray(ac)) ac.forEach(c => { const n = pick(c, ["category", "name"]); const v = pick(c, ["minutes", "percentage"]); if (n && v != null) cats[n] = +v; });
        snap.days.push({ date: date.slice(0, 10), focus: +focus, deep: +(pick(km, ["deepFocusMinutes"]) || 0), switches: +(pick(km, ["contextSwitches"]) || 0), repetition: +(pick(km, ["repetitionIndex"]) || 0), automation: +(pick(km, ["automationScore"]) || 0), categories: cats });
      }
      const app = pick(o, ["appName", "tool", "software", "application"]); const mins = pick(o, ["minutes", "totalMinutes", "durationMinutes", "usageMinutes"]);
      if (typeof app === "string" && mins != null && !snap.tools.some(t => t.name === app)) snap.tools.push({ name: app, minutes: +mins });
    });
    snap.days.sort((a, b) => a.date.localeCompare(b.date));
    walk(flows, o => {
      if (Array.isArray(o) || typeof o !== "object") return;
      const name = pick(o, ["name", "processName"]); const nodes = pick(o, ["nodes", "steps"]);
      if (typeof name === "string" && (Array.isArray(nodes) || pick(o, ["description"])) && !snap.processes.some(p => p.name === name))
        snap.processes.push({ name, description: String(pick(o, ["description"]) || ""), steps: Array.isArray(nodes) ? nodes.map(n => typeof n === "string" ? n : String(pick(n, ["label", "name", "title"]) || (n.data && (n.data.label || n.data.name)) || "Step")).slice(0, 14) : [] });
    });
    walk(opps, o => {
      if (Array.isArray(o) || typeof o !== "object") return;
      const title = pick(o, ["title", "name", "opportunity", "summary"]);
      const hrs = pick(o, ["hoursPerWeek", "estimatedHoursSaved", "hoursSaved", "weeklyHours", "timeSavedHours"]);
      if (typeof title === "string" && (hrs != null || pick(o, ["evidence", "description", "score"])) && !snap.opportunities.some(x => x.title === title))
        snap.opportunities.push({ title, hoursPerWeek: hrs != null ? +hrs : null, evidence: String(pick(o, ["evidence", "description", "rationale"]) || "") });
    });
    snap.tools.sort((a, b) => b.minutes - a.minutes); snap.tools = snap.tools.slice(0, 10);
    return snap;
  }
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  function feedStats(f) {
    const d = f.days || [];
    const last = d.slice(-7), prev = d.slice(-14, -7);
    const cats = {}; d.forEach(x => Object.entries(x.categories || {}).forEach(([k, v]) => { cats[k] = (cats[k] || 0) + v; }));
    return { focus: avg(d.map(x => x.focus)), deep: avg(d.map(x => x.deep)), switches: avg(d.map(x => x.switches)), automation: avg(d.map(x => x.automation)),
      focusDelta: prev.length ? avg(last.map(x => x.focus)) - avg(prev.map(x => x.focus)) : 0,
      cats: Object.entries(cats).sort((a, b) => b[1] - a[1]), from: d[0] && d[0].date, to: d.length && d[d.length - 1].date };
  }
  // ── Performance review: Barry's read of the feed, scored only against the
  //    person's own data (never against colleagues).
  const sdev = a => { const m = avg(a); return Math.sqrt(avg(a.map(x => (x - m) ** 2))); };
  const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
  const corr = (a, b) => { const ma = avg(a), mb = avg(b); let n = 0, da = 0, db = 0; a.forEach((x, i) => { n += (x - ma) * (b[i] - mb); da += (x - ma) ** 2; db += (b[i] - mb) ** 2; }); return da && db ? n / Math.sqrt(da * db) : 0; };
  const WD = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const wdOf = s => (new Date(s + "T12:00:00").getDay() + 6) % 7;
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return d; };
  const weekOf = s => ymd(addDays(s, -wdOf(s)));
  const shortDate = s => new Date(s + "T12:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" });
  const pctChange = (a, b) => b ? Math.round((a - b) / b * 100) : 0;
  const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  const fmtM = m => m >= 60 ? `${Math.floor(m / 60)}h ${Math.round(m % 60)}m` : `${Math.round(m)}m`;
  function scoreDays(days) {
    if (!days.length) return null;
    const focus = avg(days.map(x => x.focus)), deep = avg(days.map(x => x.deep || 0)), sw = avg(days.map(x => x.switches || 0));
    const perHour = focus ? sw / (focus / 60) : 0;
    const cv = focus && days.length > 1 ? sdev(days.map(x => x.focus)) / focus : 0;
    const rep = avg(days.map(x => x.repetition || 0));
    const dims = [
      { k: "volume", n: "Focus time", s: clamp(focus / 300 * 100), v: `${fmtM(focus)} a day`, how: "Focused minutes a day, against a goal of 5 hours." },
      { k: "depth", n: "Deep work", s: deep ? clamp((focus ? deep / focus : 0) / 0.5 * 100) : null, v: `${Math.round(focus ? deep / focus * 100 : 0)}% of focus`, how: "Share of focus spent in long, unbroken stretches. Half or more scores full marks." },
      { k: "flow", n: "Flow", s: sw ? clamp(100 - (perHour - 8) * 3.5) : null, v: `${perHour.toFixed(1)} switches per focused hour`, how: "How often you jump between apps while focused. Under 8 an hour scores full marks." },
      { k: "steady", n: "Consistency", s: days.length > 2 ? clamp(100 - cv * 250) : null, v: `±${Math.round(cv * 100)}% day to day`, how: "How much your focus time changes from one day to the next. Steadier scores higher." },
      { k: "leverage", n: "Leverage", s: rep ? clamp(100 - rep * 100) : null, v: `${Math.round(rep * 100)}% repeated work`, how: "How much of your activity repeats the same steps. Less repetition means more time on work only you can do." },
    ].filter(x => x.s != null).map(x => Object.assign(x, { s: Math.round(x.s) }));
    return { focus, deep, sw, perHour, cv, rep, dims, total: Math.round(avg(dims.map(x => x.s))) };
  }
  const grade = s => s >= 85 ? ["A", "Excellent"] : s >= 75 ? ["B+", "Strong"] : s >= 65 ? ["B", "Solid"] : s >= 55 ? ["C+", "Mixed"] : s >= 45 ? ["C", "Needs attention"] : ["D", "Under pressure"];
  const scoreTone = s => s >= 75 ? "good" : s >= 55 ? "mid" : "low";
  function perfAnalysis(f) {
    const d = (f.days || []).filter(x => x && x.date && x.focus != null);
    if (d.length < 4) return null;
    const n = Math.min(10, Math.floor(d.length / 2));
    const cur = scoreDays(d.slice(-n)), prev = scoreDays(d.slice(-2 * n, -n)), all = scoreDays(d);
    const catKeys = [...new Set(d.flatMap(x => Object.keys(x.categories || {})))];
    const meetKey = catKeys.find(k => /meeting/i.test(k));
    // Week by week
    const wk = {}; d.forEach(x => { (wk[weekOf(x.date)] = wk[weekOf(x.date)] || []).push(x); });
    const weeks = Object.entries(wk).sort((a, b) => a[0].localeCompare(b[0])).map(([w, days]) => {
      const sc = scoreDays(days);
      const cats = {}; catKeys.forEach(k => { cats[k] = avg(days.map(x => (x.categories || {})[k] || 0)); });
      return { w, n: days.length, focus: sc.focus, deep: sc.deep, sw: sc.sw, score: sc.total, cats, meet: meetKey ? cats[meetKey] : null };
    });
    const fullWeeks = weeks.filter(w => w.n >= 3).length ? weeks.filter(w => w.n >= 3) : weeks;
    const bestWeek = fullWeeks.reduce((a, b) => (b.score > a.score ? b : a), fullWeeks[0]);
    // Day of the week
    const byWd = [0, 1, 2, 3, 4, 5, 6].map(i => { const ds = d.filter(x => wdOf(x.date) === i); return { i, n: ds.length, focus: avg(ds.map(x => x.focus)), deep: avg(ds.map(x => x.deep || 0)), sw: avg(ds.map(x => x.switches || 0)) }; }).filter(x => x.n);
    const bestWd = byWd.reduce((a, b) => (b.focus > a.focus ? b : a), byWd[0]), worstWd = byWd.reduce((a, b) => (b.focus < a.focus ? b : a), byWd[0]);
    // Context switching
    const med = median(d.map(x => x.switches || 0));
    const calm = d.filter(x => (x.switches || 0) < med), busy = d.filter(x => (x.switches || 0) >= med);
    const frag = med ? { med, calmFocus: avg(calm.map(x => x.focus)), busyFocus: avg(busy.map(x => x.focus)), calmDeep: avg(calm.map(x => x.deep || 0)), busyDeep: avg(busy.map(x => x.deep || 0)), r: corr(d.map(x => x.switches || 0), d.map(x => x.focus)) } : null;
    // Meetings
    let meet = null;
    if (meetKey) {
      const mm = d.map(x => (x.categories || {})[meetKey] || 0), mmed = median(mm);
      const heavy = d.filter((x, i) => mm[i] >= mmed), light = d.filter((x, i) => mm[i] < mmed);
      meet = { key: meetKey, avg: avg(mm), max: Math.max(...mm), heavyDeep: avg(heavy.map(x => x.deep || 0)), lightDeep: avg(light.map(x => x.deep || 0)), heavyFocus: avg(heavy.map(x => x.focus)), lightFocus: avg(light.map(x => x.focus)), r: corr(mm, d.map(x => x.deep || 0)) };
    }
    // Hours of the day
    let peak = null; const hrs = (f.hours || []).filter(h => h && h.hour != null);
    if (hrs.length >= 3) {
      let bi = 0, wi = 0; const two = i => hrs[i].focus + hrs[i + 1].focus;
      for (let i = 0; i < hrs.length - 1; i++) { if (two(i) > two(bi)) bi = i; if (two(i) < two(wi)) wi = i; }
      const tot = hrs.reduce((a, h) => a + h.focus, 0) || 1;
      peak = { from: hrs[bi].hour, to: hrs[bi + 1].hour + 1, share: Math.round(two(bi) / tot * 100), lowFrom: hrs[wi].hour, lowTo: hrs[wi + 1].hour + 1, am: Math.round(hrs.filter(h => h.hour < 12).reduce((a, h) => a + h.focus, 0) / tot * 100) };
    }
    // Personal records
    const mean = all.focus; let run = 0, best = 0, bestEnd = null;
    d.forEach(x => { run = x.focus >= mean ? run + 1 : 0; if (run > best) { best = run; bestEnd = x.date; } });
    const top = (key, dir = 1) => d.reduce((a, b) => (dir * (b[key] || 0) > dir * (a[key] || 0) ? b : a), d[0]);
    const records = [
      ["trophy", "Best focus day", fmtM(top("focus").focus), shortDate(top("focus").date)],
      ["brain", "Most deep work", fmtM(top("deep").deep || 0), shortDate(top("deep").date)],
      ["target", "Calmest day", `${top("switches", -1).switches || 0} switches`, shortDate(top("switches", -1).date)],
      ["trendUp", "Longest strong run", `${best} day${best === 1 ? "" : "s"}`, best ? `above your average, ending ${shortDate(bestEnd)}` : ""],
    ];
    const tracked = avg(d.map(x => Object.values(x.categories || {}).reduce((a, v) => a + v, 0)));
    const procHours = (f.processes || []).reduce((a, p) => a + (+p.hoursPerWeek || 0), 0);
    const oppHours = (f.opportunities || []).reduce((a, o) => a + (+o.hoursPerWeek || 0), 0);
    return { d, n, cur, prev, all, weeks, bestWeek, byWd, bestWd, worstWd, frag, meet, peak, records, tracked, procHours, oppHours, catKeys };
  }
  function perfInsights(f, p) {
    const dims = [...p.cur.dims].sort((a, b) => b.s - a.s);
    const delta = k => { const a = p.cur.dims.find(x => x.k === k), b = p.prev && p.prev.dims.find(x => x.k === k); return a && b ? a.s - b.s : 0; };
    const say = {
      volume: `You average ${fmtM(p.cur.focus)} of focus a day`,
      depth: `${Math.round(p.cur.focus ? p.cur.deep / p.cur.focus * 100 : 0)}% of your focus is deep work (${fmtM(p.cur.deep)} a day)`,
      flow: `You switch apps ${p.cur.perHour.toFixed(1)} times per focused hour`,
      steady: `Your focus time moves by about ${Math.round(p.cur.cv * 100)}% from day to day`,
      leverage: `${Math.round(p.cur.rep * 100)}% of your activity repeats the same steps`,
    };
    const trend = k => { const v = delta(k); return v >= 4 ? ` Up ${v} points on the ${p.n} days before.` : v <= -4 ? ` Down ${-v} points on the ${p.n} days before.` : ""; };
    const strengths = dims.slice(0, 2).filter(x => x.s >= 55).map(x => ({ t: x.n, s: x.s, d: say[x.k] + "." + trend(x.k) }));
    const watch = dims.slice(-2).reverse().filter(x => x.s < 75 && !strengths.some(s => s.t === x.n)).map(x => ({ t: x.n, s: x.s, d: say[x.k] + "." + trend(x.k) }));
    if (p.prev) {
      const ch = pctChange(p.cur.focus, p.prev.focus);
      if (ch >= 8) strengths.push({ t: "Momentum", d: `Your focus is up ${ch}% on the ${p.n} working days before.` });
      if (ch <= -8) watch.push({ t: "Slipping", d: `Your focus is down ${-ch}% on the ${p.n} working days before.` });
    }
    if (p.bestWeek && p.weeks.length > 1) strengths.push({ t: "Best week", d: `The week of ${shortDate(p.bestWeek.w)} scored ${p.bestWeek.score}, with ${fmtM(p.bestWeek.focus)} of focus a day.` });
    const recs = [];
    const fr = p.frag;
    if (fr) { const gain = pctChange(fr.calmFocus, fr.busyFocus); if (gain >= 5) recs.push({ icon: "pulse", t: "Batch your messages", d: `On calmer days (under ${fr.med} app switches) you focus ${gain}% longer and get ${fmtM(Math.max(0, fr.calmDeep - fr.busyDeep))} more deep work. Check email and chat in two or three set blocks.`, gain: `+${fmtM(Math.max(0, fr.calmFocus - fr.busyFocus))} focus a day`, ask: "Which apps break my focus most, and how should I batch them?" }); }
    if (p.peak) recs.push({ icon: "clock", t: `Protect ${p.peak.from}:00–${p.peak.to}:00`, d: `These two hours hold ${p.peak.share}% of your focus. Keep them free of meetings, and use ${p.peak.lowFrom}:00–${p.peak.lowTo}:00, your quietest window, for admin.`, gain: `${p.peak.share}% of your focus`, ask: `Plan tomorrow around my best focus hours, ${p.peak.from}:00 to ${p.peak.to}:00` });
    if (p.meet && p.meet.lightDeep - p.meet.heavyDeep >= 10) recs.push({ icon: "calendar", t: "Cap meeting-heavy days", d: `On your heavier meeting days you get ${fmtM(p.meet.lightDeep - p.meet.heavyDeep)} less deep work. Swap one recurring meeting a week for a written update.`, gain: `+${fmtM(p.meet.lightDeep - p.meet.heavyDeep)} deep work`, ask: "Which of my meetings could I drop or replace with a written update?" });
    if (p.byWd.length >= 3 && p.bestWd.focus - p.worstWd.focus >= 15) recs.push({ icon: "target", t: `Save hard work for ${WD[p.bestWd.i]}s`, d: `${WD[p.bestWd.i]} is your strongest day (${fmtM(p.bestWd.focus)} of focus) and ${WD[p.worstWd.i]} your weakest (${fmtM(p.worstWd.focus)}).`, gain: `${fmtM(p.bestWd.focus - p.worstWd.focus)} gap`, ask: `Why is ${WD[p.worstWd.i]} my weakest day, and what should I move off it?` });
    const opp = (f.opportunities || []).filter(o => o.hoursPerWeek).sort((a, b) => b.hoursPerWeek - a.hoursPerWeek)[0];
    if (opp) recs.push({ icon: "agents", t: "Hand off your most repetitive task", d: opp.title + (opp.evidence ? `. ${opp.evidence}` : "."), gain: `~${opp.hoursPerWeek} h a week back`, ask: `Build an agent for: ${opp.title}` });
    const g = grade(p.cur.total);
    const verdict = dims.length > 1 ? `${dims[0].n} is your strongest area (${dims[0].s}/100). ${dims[dims.length - 1].n} has the most room to grow (${dims[dims.length - 1].s}/100).` : "";
    return { strengths, watch, recs, grade: g, verdict };
  }

  function feedDigest() {
    const f = feedSnapshot(); if (!f) return "";
    const st = feedStats(f); const totalCat = st.cats.reduce((x, [, v]) => x + v, 0) || 1;
    let s = `# The user's work data (Barry Feed${f.source === "sample" ? " — SAMPLE DATA, not real" : ""})\nPeriod: ${st.from || "?"} to ${st.to || "?"} (${(f.days || []).length} working days). Person: ${f.person.name}${f.person.role ? ", " + f.person.role : ""}.\n`;
    if ((f.days || []).length) s += `Average per day: focus ${Math.round(st.focus)} min, deep focus ${Math.round(st.deep)} min, ${Math.round(st.switches)} context switches, automation score ${st.automation.toFixed(2)}.\n`;
    if (st.cats.length) s += `Time by activity: ${st.cats.map(([k, v]) => `${k} ${Math.round(v / totalCat * 100)}%`).join(", ")}.\n`;
    if ((f.tools || []).length) s += `Tools by time: ${f.tools.map(t => `${t.name} ${Math.round(t.minutes / 60)}h`).join(", ")}.\n`;
    if ((f.hours || []).length) s += `Focus by hour of day: ${f.hours.map(h => `${h.hour}:00=${h.focus}`).join(", ")}.\n`;
    if ((f.processes || []).length) s += `Detected processes:\n${f.processes.map(p => `- ${p.name}: ${p.description}${p.steps && p.steps.length ? ` Steps: ${p.steps.join(" → ")}.` : ""}${p.hoursPerWeek ? ` ~${p.hoursPerWeek} h/week.` : ""}`).join("\n")}\n`;
    if ((f.opportunities || []).length) s += `Automation opportunities:\n${f.opportunities.map(o => `- ${o.title}${o.hoursPerWeek ? ` (~${o.hoursPerWeek} h/week)` : ""}${o.evidence ? ": " + o.evidence : ""}`).join("\n")}\n`;
    const pa = perfAnalysis(f);
    if (pa) { const pi = perfInsights(f, pa); s += `Barry performance review (last ${pa.n} working days, scored 0-100 against the person's own data only): overall ${pa.cur.total} (${pi.grade[1]}, ${pi.grade[0]})${pa.prev ? `, previous ${pa.n} days ${pa.prev.total}` : ""}. ${pa.cur.dims.map(x => `${x.n} ${x.s} (${x.v})`).join("; ")}.${pa.peak ? ` Best focus window ${pa.peak.from}:00-${pa.peak.to}:00 (${pa.peak.share}% of focus).` : ""}${pa.byWd.length > 1 ? ` Strongest weekday ${WD[pa.bestWd.i]}, weakest ${WD[pa.worstWd.i]}.` : ""}\n`; }
    if ((f.days || []).length) s += `Daily series (date, focus min, deep min, switches): ${f.days.map(x => `${x.date} ${x.focus}/${x.deep}/${x.switches}`).join("; ")}.\n`;
    if (f.raw) s += `\nRaw feed responses (JSON, truncated):\nMETRICS: ${String(f.raw.metrics || "").slice(0, 30000)}\nPROCESSES: ${String(f.raw.processes || "").slice(0, 15000)}\nOPPORTUNITIES: ${String(f.raw.opportunities || "").slice(0, 15000)}\n`;
    s += "\nUse this data to answer questions about the user's own work. Quote numbers from it, show trends with barry-chart blocks and processes with barry-workflow blocks. If the data doesn't cover something, say so.";
    return s;
  }
  async function feedCall(tool, args) {
    const r = await bridge.call("feedCall", { url: S.feed.url, tool, args });
    if (!r || !r.ok) throw new Error((r && r.message) || "Barry Feed request failed");
    return r.text || "";
  }
  async function syncFeed() {
    if (ui.feedBusy) return;
    if (!S.feed.url) { openSettings("feed"); return; }
    ui.feedBusy = true; if (ui.view === "mywork") renderMain();
    try {
      const orgs = parseFeedText(await feedCall("list_organisations", {}));
      const list = (orgs && (orgs.organisations || orgs.Organisations)) || [];
      if (!S.feed.orgId && list.length) S.feed.orgId = list[0].Id ?? list[0].id;
      if (!S.feed.employeeId) {
        const emps = parseFeedText(await feedCall("list_employees", { organisationId: S.feed.orgId, pageSize: 200, cursor: null, department: null }));
        const people = []; walk(emps, o => { if (!Array.isArray(o) && typeof o === "object") { const id = pick(o, ["id", "employeeId"]); if (typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id)) people.push({ id, name: [pick(o, ["firstName"]), pick(o, ["lastName"])].filter(Boolean).join(" ") || pick(o, ["name", "displayName"]) || "Employee", role: pick(o, ["position", "role"]) || "" }); } });
        if (people.length === 1) { S.feed.employeeId = people[0].id; S.feed.employeeName = people[0].name; }
        else if (people.length > 1) { ui.feedBusy = false; pickFeedPerson(people); return; }
        else throw new Error("No employee record found for this access token.");
      }
      const base = { organisationId: S.feed.orgId };
      const [metrics, processes, opportunities] = await Promise.all([
        feedCall("get_employee_metrics", Object.assign({ employeeId: S.feed.employeeId, days: 30 }, base)),
        feedCall("list_process_flows", Object.assign({ employeeId: S.feed.employeeId, pageSize: 25, cursor: null, department: null }, base)).catch(() => ""),
        feedCall("list_automation_opportunities", Object.assign({ days: 30, pageSize: 25, cursor: null }, base)).catch(() => ""),
      ]);
      S.feed.snapshot = normalizeLive({ metrics, processes, opportunities });
      save(); toast("Barry Feed synced");
    } catch (e) { toast(e.message); }
    ui.feedBusy = false;
    if (ui.view === "mywork") renderMain();
    renderSide();
  }
  function pickFeedPerson(people) {
    modal(`<div class="modal-head"><h2>Whose work is this?</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body"><p style="margin:0;color:var(--ink-500)">This feed covers several people. Pick yourself — My Work only shows one person's data.</p>
      <div class="mp-list" style="max-height:50vh;padding:0">${people.slice(0, 200).map(p => `<button class="sr" data-action="feed-person" data-id="${p.id}" data-name="${esc(p.name)}"><b>${esc(p.name)}</b><span>${esc(p.role)}</span></button>`).join("")}</div></div>`);
  }
  const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)}h ${Math.round(m % 60)}m` : `${Math.round(m)}m`;
  function viewMyWork() {
    const f = feedSnapshot();
    const live = f && f.source === "live";
    setTimeout(loadMonitorToday, 30);
    const top = `<div class="topbar">${expandBtn()}<span class="grow"></span>
      <span id="mon-chip">${monitorChip()}</span>
      ${f ? `<span class="badge ${live ? "ok" : "wait"}">${live ? "Live · Barry Feed" : "Sample data"}</span>` : ""}
      ${S.feed.url ? `<button class="btn" data-action="feed-sync" ${ui.feedBusy ? "disabled" : ""}>${ui.feedBusy ? '<span class="spinner" style="width:14px;height:14px"></span>Syncing…' : `${icon("refresh")}Sync`}</button>` : ""}
      <button class="btn ${S.feed.url ? "" : "primary"}" data-action="feed-settings">${icon("link")}${S.feed.url ? "Feed settings" : "Connect Barry Feed"}</button></div>`;
    if (!f) return top + `<div class="page"><div class="page-inner">
      <h1 class="headline">Your work.<span>Insights from your Barry Feed.</span></h1>
      <div id="mw-today"></div>
      <div class="mw-empty"><div class="mw-orb"><i></i><i></i><i></i></div>
        <h3>Connect your Barry Feed</h3>
        <p>The Barry sensor records how your work actually happens — focus, tools, processes and repetitive tasks. Connect it to see your patterns, ask questions about your own work, and build models that are specific to you.</p>
        <div style="display:flex;gap:8px;justify-content:center"><button class="btn primary" data-action="feed-settings">${icon("link")}Connect Barry Feed</button><button class="btn" data-action="feed-sample">Explore with sample data</button></div></div>
    </div></div>`;
    const st = feedStats(f);
    const p = perfAnalysis(f), ins = p ? perfInsights(f, p) : null;
    const tabs = [["review", "Performance review"], ["focus", "Focus"], ["time", "Time & tools"], ["work", "Processes & agents"]];
    const tab = tabs.some(t => t[0] === ui.mwTab) ? ui.mwTab : "review";
    const tiles = [
      ["Focus per day", fmtMin(st.focus), st.focusDelta ? `${st.focusDelta > 0 ? "▲" : "▼"} ${fmtMin(Math.abs(st.focusDelta))} vs prior week` : "", "focus"],
      ["Deep focus per day", fmtMin(st.deep), st.focus ? `${Math.round(st.deep / st.focus * 100)}% of focus time` : "", "deep"],
      ["Context switches", Math.round(st.switches).toString(), "per day on average", "switches"],
      ["Automation potential", `${Math.round(st.automation * 100)}%`, "of your activity looks automatable", "automation"],
    ];
    const asks = ["How am I performing compared with last month?", "When am I most focused, and what breaks it?", "What should I automate first?", "Write my weekly update from my data"];
    const myModels = S.agents.filter(a => a.source === "mywork");
    const card = (title, sub, body, cls = "") => `<div class="mw-card ${cls}"><div class="mw-h"><b>${title}</b><small>${sub}</small></div>${body}</div>`;
    const chartBox = (id, h = 250) => `<div class="mw-chart" style="height:${h}px"><canvas data-chart="${id}"></canvas></div>`;
    const delta = (a, b, fmt, good = 1) => {
      if (b == null || !isFinite(a - b) || Math.round(a - b) === 0) return `<span class="pf-d flat">no change</span>`;
      const up = a > b; return `<span class="pf-d ${(up ? 1 : -1) * good > 0 ? "up" : "down"}">${up ? "▲" : "▼"} ${fmt(Math.abs(a - b))}</span>`;
    };
    const needDays = `<div class="err-card soft">Barry needs at least 4 days of daily metrics from your feed to analyse this. You can still ask questions about your work above.</div>`;
    const briefing = `<div class="mw-card briefing"><div class="mw-h"><b>Your briefing</b><small>${S.feed.briefing ? `written ${new Date(S.feed.briefing.at).toLocaleString()}` : "an AI read of your data"}</small><span class="grow"></span><button class="btn sm" data-action="mw-briefing">${icon("sparkles")}${S.feed.briefing ? "Refresh" : "Write my briefing"}</button></div>
        <div class="md" id="mw-briefing">${S.feed.briefing ? md(S.feed.briefing.text, { viz: (lang, raw, closed, idx) => vizSlot({ id: "brief" + S.feed.briefing.at }, lang, raw, closed, idx) }) : '<p style="color:var(--ink-500)">Get a short written read of your patterns, what changed, and where you could win time back.</p>'}</div></div>`;

    // ── Performance review
    const review = !p ? needDays + briefing : (() => {
      const C = 2 * Math.PI * 52, tone = scoreTone(p.cur.total);
      const prevDim = k => p.prev ? (p.prev.dims.find(x => x.k === k) || {}).s : undefined;
      const list = (items, empty) => items.length ? items.map(s => `<li><b>${esc(s.t)}</b><span>${esc(s.d)}</span></li>`).join("") : `<li><span>${empty}</span></li>`;
      return `<div class="pf-hero">
        <div class="pf-ring ${tone}"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg" style="--len:${(p.cur.total / 100 * C).toFixed(1)};--c:${C.toFixed(1)}"/></svg><div><b>${p.cur.total}</b><small>out of 100</small></div></div>
        <div class="pf-verdict"><span class="eyebrow">Performance review · last ${p.n} working days</span>
          <h2>${ins.grade[1]}<em class="${tone}">${ins.grade[0]}</em></h2>
          <p>${esc(ins.verdict)}</p>
          ${p.prev ? `<div class="pf-deltas">
            <span><small>Score</small>${delta(p.cur.total, p.prev.total, v => `${Math.round(v)} pts`)}</span>
            <span><small>Focus</small>${delta(p.cur.focus, p.prev.focus, fmtM)}</span>
            <span><small>Deep work</small>${delta(p.cur.deep, p.prev.deep, fmtM)}</span>
            <span><small>Switches</small>${delta(p.cur.sw, p.prev.sw, v => `${Math.round(v)} a day`, -1)}</span>
          </div><small class="pf-vs">Compared with the ${p.n} working days before</small>` : ""}
        </div>
        <div class="pf-radar">${chartBox("radar", 240)}</div>
      </div>
      <div class="pf-dims">${p.cur.dims.map((x, i) => { const pv = prevDim(x.k); return `<div class="pf-dim" style="--i:${i}">
        <div class="pf-dim-h"><b>${x.n}</b><span class="pf-score ${scoreTone(x.s)}">${x.s}</span></div>
        <div class="pf-bar"><i class="${scoreTone(x.s)}" style="--w:${x.s}%"></i>${pv != null ? `<u style="left:${pv}%" title="The ${p.n} days before: ${pv}"></u>` : ""}</div>
        <div class="pf-dim-f"><span>${esc(x.v)}</span>${pv != null ? delta(x.s, pv, v => `${Math.round(v)}`) : ""}</div>
        <small>${esc(x.how)}</small></div>`; }).join("")}</div>
      <div class="mw-grid pf-sw">
        ${card(`${icon("trendUp")}What's going well`, "", `<ul class="pf-list good">${list(ins.strengths, "Nothing stands out yet. Keep the sensor running for a clearer picture.")}</ul>`)}
        ${card(`${icon("alert")}Where to look`, "", `<ul class="pf-list warn">${list(ins.watch, "No weak spots in this period.")}</ul>`)}
      </div>
      ${ins.recs.length ? `<div class="section-h" style="margin-top:30px"><h2>What to do next</h2><p>Specific changes, each backed by your own numbers.</p></div>
      <div class="mw-list">${ins.recs.map(r => `<div class="mw-row pf-rec"><span class="mw-n">${icon(r.icon)}</span><div><b>${esc(r.t)}</b><small>${esc(r.d)}</small></div><em>${esc(r.gain)}</em><button class="btn sm" data-action="mw-ask" data-text="${esc(r.ask)}">${icon("sparkles")}Ask Barry</button></div>`).join("")}</div>` : ""}
      <div class="section-h" style="margin-top:30px"><h2>Personal records</h2><p>Your best moments in this period.</p></div>
      <div class="pf-records">${p.records.map(([ic, k, v, sub], i) => `<div class="pf-record" style="--i:${i}">${icon(ic)}<small>${k}</small><b>${esc(v)}</b><span>${esc(sub)}</span></div>`).join("")}</div>
      ${briefing}
      <p class="pf-note">${icon("target")}Scores compare you only with your own data, never with colleagues. Barry works them out from your daily focus, deep work, app switching and repetition.</p>`;
    })();

    // ── Focus
    const focusTab = !p ? needDays : (() => {
      const lo = Math.min(...p.d.map(x => x.focus)), hi = Math.max(...p.d.map(x => x.focus));
      const byDate = {}; p.d.forEach(x => { byDate[x.date] = x; });
      const wkeys = p.weeks.map(w => w.w), wdays = p.byWd.map(x => x.i);
      const heat = `<div class="pf-heat" style="grid-template-columns:36px repeat(${wkeys.length}, minmax(0, 1fr))">
        <span></span>${wkeys.map(w => `<small class="col">${shortDate(w)}</small>`).join("")}
        ${wdays.map(i => `<small>${WD[i].slice(0, 3)}</small>${wkeys.map(w => { const x = byDate[ymd(addDays(w, i))]; return x ? `<i style="--a:${hi > lo ? ((x.focus - lo) / (hi - lo)).toFixed(2) : 1}" title="${shortDate(x.date)}: ${fmtM(x.focus)} focus, ${fmtM(x.deep || 0)} deep, ${x.switches || 0} switches"></i>` : `<i class="none"></i>`; }).join("")}`).join("")}
      </div><div class="pf-heat-key"><span>Less focus</span><i style="--a:0"></i><i style="--a:.33"></i><i style="--a:.66"></i><i style="--a:1"></i><span>More</span></div>`;
      const fr = p.frag;
      const fragText = !fr ? "" : fr.r <= -0.35 ? `The more you switch, the less you focus. That's a strong link in your data, so cutting interruptions is your biggest lever.` : fr.r <= -0.12 ? `Days with more switching tend to have less focus. It's a moderate link in your data.` : `Switching apps doesn't seem to cost you much focus. Your busy days hold up well.`;
      const weekTable = `<div class="pf-table-wrap"><table class="pf-table"><thead><tr><th>Week of</th><th>Days</th><th>Focus a day</th><th>Deep work a day</th><th>Deep share</th><th>Switches a day</th>${p.meet ? "<th>Meetings a day</th>" : ""}<th>Score</th></tr></thead>
        <tbody>${p.weeks.map(w => `<tr class="${w === p.bestWeek && p.weeks.length > 1 ? "best" : ""}"><td>${shortDate(w.w)}${w === p.bestWeek && p.weeks.length > 1 ? ' <span class="badge ok">Best</span>' : ""}</td><td>${w.n}</td><td>${fmtM(w.focus)}</td><td>${fmtM(w.deep)}</td><td>${w.focus ? Math.round(w.deep / w.focus * 100) : 0}%</td><td>${Math.round(w.sw)}</td>${p.meet ? `<td>${fmtM(w.meet)}</td>` : ""}<td><span class="pf-score ${scoreTone(w.score)}">${w.score}</span></td></tr>`).join("")}</tbody></table></div>`;
      return `<div class="mw-grid">
        ${card("Focus over time", "minutes per working day", chartBox("focus"), "wide")}
        ${card("Focus calendar", "each square is a working day", heat)}
        ${p.byWd.length > 1 ? card("Your week", "average focus and deep work by day", chartBox("weekday", 210) + `<p class="pf-cap">${WD[p.bestWd.i]} is your strongest day and ${WD[p.worstWd.i]} your weakest, ${fmtM(p.bestWd.focus - p.worstWd.focus)} lower.</p>`) : ""}
        ${(f.hours || []).length ? card("When you focus", "focus by hour of day", chartBox("hours", 210) + (p.peak ? `<p class="pf-cap">Your best two hours are ${p.peak.from}:00–${p.peak.to}:00, with ${p.peak.share}% of your focus. ${p.peak.am}% of your focus happens before noon.</p>` : "")) : ""}
        ${fr ? card("Context switching", "each dot is a working day", chartBox("scatter", 210) + `<div class="pf-split"><div><small>Calm days · under ${fr.med} switches</small><b>${fmtM(fr.calmFocus)}</b><span>focus, ${fmtM(fr.calmDeep)} of it deep</span></div><div><small>Busy days · ${fr.med}+ switches</small><b>${fmtM(fr.busyFocus)}</b><span>focus, ${fmtM(fr.busyDeep)} of it deep</span></div></div><p class="pf-cap">${fragText}</p>`) : ""}
      </div>
      <div class="section-h" style="margin-top:30px"><h2>Week by week</h2><p>How each week scored on the same five measures.</p></div>
      ${weekTable}`;
    })();

    // ── Time & tools
    const timeTab = (() => {
      const days = Math.max(1, (f.days || []).length), weeksN = Math.max(1, days / 5);
      const toolTotal = (f.tools || []).reduce((a, t) => a + t.minutes, 0) || 1;
      const top3 = Math.round((f.tools || []).slice(0, 3).reduce((a, t) => a + t.minutes, 0) / toolTotal * 100);
      const toolTable = `<div class="pf-rows">${(f.tools || []).map(t => `<div class="pf-r"><b>${esc(t.name)}</b><span class="pf-meter"><i style="--w:${Math.round(t.minutes / toolTotal * 100)}%"></i></span><em>${Math.round(t.minutes / toolTotal * 100)}%</em><small>${(t.minutes / 60 / weeksN).toFixed(1)} h a week</small></div>`).join("")}</div>
        ${(f.tools || []).length >= 3 ? `<p class="pf-cap">Your top three tools take ${top3}% of your tracked tool time.</p>` : ""}`;
      const catTotal = st.cats.reduce((a, [, v]) => a + v, 0) || 1;
      const full = p ? p.weeks.filter(w => w.n >= 3) : [];
      const first = full.length > 1 ? full[0] : null, last = full.length > 1 ? full[full.length - 1] : null;
      const catTable = `<div class="pf-rows">${st.cats.map(([k, v]) => { const ch = first ? Math.round(last.cats[k] - first.cats[k]) : 0; return `<div class="pf-r"><b>${esc(k)}</b><span class="pf-meter"><i style="--w:${Math.round(v / catTotal * 100)}%"></i></span><em>${fmtM(v / days)}</em><small>${first && ch ? `<span class="pf-d flat">${ch > 0 ? "▲" : "▼"} ${fmtM(Math.abs(ch))}</span> since ${shortDate(first.w)}` : `${Math.round(v / catTotal * 100)}% of tracked time`}</small></div>`; }).join("")}</div>`;
      const m = p && p.meet;
      const meetBody = !m ? "" : `<div class="pf-split three"><div><small>A day on average</small><b>${fmtM(m.avg)}</b><span>${p.tracked ? Math.round(m.avg / p.tracked * 100) : 0}% of tracked time</span></div><div><small>Heaviest day</small><b>${fmtM(m.max)}</b><span>in meetings</span></div><div><small>Deep work cost</small><b>${fmtM(Math.max(0, m.lightDeep - m.heavyDeep))}</b><span>less on heavy days</span></div></div>
        <p class="pf-cap">${m.lightDeep - m.heavyDeep >= 10 ? `On days with more meetings you get ${fmtM(m.heavyDeep)} of deep work, against ${fmtM(m.lightDeep)} on lighter days.` : "Meetings don't seem to eat into your deep work much."}</p>`;
      return `<div class="mw-grid">
        ${st.cats.length ? card("Where your time goes", "share of tracked time", chartBox("cats")) : ""}
        ${st.cats.length ? card("Activity breakdown", "minutes per working day", catTable) : ""}
        ${p && p.catKeys.length && p.weeks.length > 1 ? card("How it's shifting", "minutes a day, week by week", chartBox("catweek", 260), "wide") : ""}
        ${(f.tools || []).length ? card("Tools you use most", "hours in this period", chartBox("tools")) : ""}
        ${(f.tools || []).length ? card("Tool breakdown", "share of tool time", toolTable) : ""}
        ${m ? card(`${icon("calendar")}Meetings`, "what they cost your focus", meetBody, "wide") : ""}
      </div>${!st.cats.length && !(f.tools || []).length ? `<div class="err-card soft">Your feed doesn't include time by activity or tool yet.</div>` : ""}`;
    })();

    // ── Processes & agents
    const workTab = `${p && (p.procHours || p.oppHours) ? `<div class="pf-records">
        <div class="pf-record">${icon("refresh")}<small>Time in known processes</small><b>${p.procHours.toFixed(1)} h</b><span>a week · ${Math.round(p.procHours * 46)} h a year</span></div>
        <div class="pf-record">${icon("agents")}<small>Could go to agents</small><b>${p.oppHours.toFixed(1)} h</b><span>a week, from ${(f.opportunities || []).length} opportunities</span></div>
        <div class="pf-record">${icon("clock")}<small>That's worth</small><b>${(p.oppHours * 46 / 8).toFixed(0)} days</b><span>of your year back</span></div>
        <div class="pf-record">${icon("pulse")}<small>Share of your week</small><b>${Math.round(p.oppHours / 40 * 100)}%</b><span>of a 40-hour week is automatable</span></div>
      </div>` : ""}
      ${(f.processes || []).length ? `<div class="section-h" style="margin-top:30px"><h2>Your processes</h2><p>Detected from how you work.</p></div>
        <div class="mw-list">${f.processes.map((pr, i) => `<div class="mw-row"><span class="mw-n">${i + 1}</span><div><b>${esc(pr.name)}</b><small>${esc(trunc(pr.description, 140))}${pr.steps && pr.steps.length ? ` · ${pr.steps.length} steps` : ""}</small></div>${pr.hoursPerWeek ? `<em>${pr.hoursPerWeek} h/wk · ${Math.round(pr.hoursPerWeek * 46)} h/yr</em>` : "<span></span>"}<button class="btn sm" data-action="mw-process" data-i="${i}">${icon("integrations")}See workflow</button></div>`).join("")}</div>` : ""}
      ${(f.opportunities || []).length ? `<div class="section-h" style="margin-top:30px"><h2>Ready for an agent</h2><p>Repetitive work Barry found in your feed.</p></div>
        <div class="mw-list">${f.opportunities.map((o, i) => `<div class="mw-row opp"><span class="mw-n">${icon("sparkles")}</span><div><b>${esc(o.title)}</b><small>${esc(trunc(o.evidence, 160))}</small></div>${o.hoursPerWeek ? `<em>~${o.hoursPerWeek} h/wk</em>` : "<span></span>"}<button class="btn sm primary" data-action="mw-opp" data-i="${i}">${icon("agents")}Build agent</button></div>`).join("")}</div>` : ""}
      <div class="section-h" style="margin-top:30px"><h2>Your models</h2><p>AI models built from your own work data, specific to you.</p></div>
      <div class="mw-models">${D.MODEL_TEMPLATES.map(t => { const built = myModels.find(a => a.template === t.id); return `<div class="mw-model ${built ? "built" : ""}"><span class="em">${t.icon}</span><b>${esc(t.name)}</b><p>${esc(t.blurb)}</p>
        <div class="row">${built ? `<button class="btn sm primary" data-action="run-agent" data-id="${built.id}">${icon("play")}Run</button><button class="btn sm" data-action="mw-build" data-t="${t.id}" title="Rebuild with the latest data">${icon("refresh")}Refresh</button><span class="badge ok">Built ${new Date(built.updatedAt).toLocaleDateString()}</span>` : `<button class="btn sm" data-action="mw-build" data-t="${t.id}">${icon("sparkles")}Build my ${esc(t.name)}</button>`}</div></div>`; }).join("")}</div>`;

    const body = { review, focus: focusTab, time: timeTab, work: workTab }[tab];
    return top + `<div class="page mywork"><div class="page-inner">
      <h1 class="headline">Your work.<span>${f.source === "sample" ? "Sample insights." : `Insights from your Barry Feed · ${esc(st.from || "")} – ${esc(st.to || "")}`}</span></h1>
      <div id="mw-today"></div>
      <div class="mw-ask"><div class="mw-ask-box">${icon("pulse")}<input data-input="mw-ask" placeholder="Ask anything about your work…"><button class="send" data-action="mw-ask">${icon("arrowUp")}</button></div>
        <div class="chips">${asks.map(q => `<button data-action="mw-ask" data-text="${esc(q)}">${esc(q)}</button>`).join("")}</div></div>
      ${(f.days || []).length ? `<div class="mw-tiles">${tiles.map(([k, v, sub, field], i) => `<div class="mw-tile" style="--i:${i}"><small>${k}</small><b>${v}</b><span>${esc(sub)}</span><canvas data-spark="${field}"></canvas></div>`).join("")}</div>` : ""}
      <div class="mw-tabs" role="tablist">${tabs.map(([k, n]) => `<button role="tab" class="${k === tab ? "on" : ""}" data-action="mw-tab" data-tab="${k}">${n}</button>`).join("")}</div>
      <div class="mw-tab-body" data-tab="${tab}">${body}</div>
    </div></div>`;
  }
  const myCharts = [];
  function mountMyWork() {
    myCharts.splice(0).forEach(c => { try { c.destroy(); } catch {} });
    const f = feedSnapshot(); if (!f || !window.BarryViz) return;
    const B = window.BarryViz; const st = feedStats(f); const days = f.days || [];
    const short = d => new Date(d + "T12:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" });
    $$("canvas[data-spark]").forEach(cv => {
      const field = cv.dataset.spark; const data = days.map(x => field === "automation" ? Math.round(x.automation * 100) : x[field]);
      myCharts.push(new B.Chart(cv, { type: "line", data: { labels: days.map(x => x.date), datasets: [{ data, borderColor: field === "switches" ? "#D9902F" : field === "automation" ? "#E8412F" : "#524FC0", borderWidth: 1.8, pointRadius: 0, tension: 0.4, fill: false }] },
        options: { responsive: true, maintainAspectRatio: false, animation: { duration: 1200, easing: "easeOutQuart" }, plugins: { legend: { display: false }, tooltip: { enabled: false } }, scales: { x: { display: false }, y: { display: false } } } }));
    });
    const mk = (sel, spec) => { const cv = $(`canvas[data-chart="${sel}"]`); if (cv) myCharts.push(B.chart(cv, spec)); };
    if (days.length) mk("focus", { type: "area", labels: days.map(x => short(x.date)), datasets: [{ label: "Focus", data: days.map(x => x.focus) }, { label: "Deep focus", data: days.map(x => x.deep) }], unit: "min" });
    if (st.cats.length) mk("cats", { type: "doughnut", labels: st.cats.map(c => c[0]), datasets: [{ label: "Minutes", data: st.cats.map(c => c[1]) }], unit: "min" });
    if ((f.tools || []).length) mk("tools", { type: "bar", horizontal: true, labels: f.tools.map(t => t.name), datasets: [{ label: "Hours", data: f.tools.map(t => Math.round(t.minutes / 6) / 10) }], unit: "h" });
    if ((f.hours || []).length) mk("hours", { type: "bar", labels: f.hours.map(h => `${h.hour}:00`), datasets: [{ label: "Focus", data: f.hours.map(h => h.focus), color: "#524FC0" }], unit: "min" });
    const p = perfAnalysis(f); if (!p) return;
    const radar = $('canvas[data-chart="radar"]');
    if (radar) {
      const prevOf = k => { const x = p.prev && p.prev.dims.find(y => y.k === k); return x ? x.s : null; };
      const sets = [{ label: `Last ${p.n} days`, data: p.cur.dims.map(x => x.s), color: "#524FC0" }];
      if (p.prev) sets.push({ label: `The ${p.n} days before`, data: p.cur.dims.map(x => prevOf(x.k)), color: "#C3BBAB" });
      const c = B.chart(radar, { type: "radar", labels: p.cur.dims.map(x => x.n), datasets: sets });
      try { c.options.scales.r.min = 0; c.options.scales.r.max = 100; c.options.scales.r.ticks.stepSize = 25; c.update("none"); } catch {}
      myCharts.push(c);
    }
    const wdShort = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    mk("weekday", { type: "bar", labels: p.byWd.map(x => wdShort[x.i]), datasets: [{ label: "Focus", data: p.byWd.map(x => Math.round(x.focus)), color: "#524FC0" }, { label: "Deep work", data: p.byWd.map(x => Math.round(x.deep)), color: "#A9B69C" }], unit: "min" });
    if (p.frag) mk("scatter", { type: "scatter", datasets: [{ label: "Working days", data: p.d.map(x => ({ x: x.switches || 0, y: x.focus })), color: "#524FC0" }], xLabel: "App switches", yLabel: "Focus (min)", unit: "min", beginAtZero: false });
    if (p.catKeys.length && p.weeks.length > 1) mk("catweek", { type: "bar", stacked: true, labels: p.weeks.map(w => shortDate(w.w)), datasets: (st.cats.length ? st.cats.map(c => c[0]) : p.catKeys).map(k => ({ label: k, data: p.weeks.map(w => Math.round(w.cats[k] || 0)) })), unit: "min" });
  }
  function askMyWork(text) {
    if (!text || !text.trim()) return;
    ui.view = "chat"; ui.chatId = null; ui.draftAgentId = null; ui.draftFeed = true;
    render(); sendMain(text.trim());
  }
  function writeBriefing() {
    const box = $("#mw-briefing"); if (!box) return;
    box.innerHTML = `<div class="thought live"><button class="thought-h"><span class="orb"><i></i><i></i><i></i></span><span class="shimmer">Reading your work data</span></button></div>`;
    let text = ""; const at = Date.now();
    stream({
      model: S.settings.defaultModel, think: "on",
      system: barrySystem() + "\n\n" + feedDigest(),
      messages: [{ role: "user", content: "Write my briefing from my Barry Feed data: 3–5 short sections with headings — how my time is split (include one barry-chart), focus patterns, what changed recently, and the top 2 places I could win time back. Under 300 words. Use my numbers." }],
      onDelta: t => { text += t; const b = $("#mw-briefing"); if (b) { b.innerHTML = md(text, { viz: (lang, raw, closed, idx) => vizSlot({ id: "brief" + at }, lang, raw, closed, idx) }); mountViz(b); } },
      onDone: () => { S.feed.briefing = { text, at }; save(); },
      onError: e => { const b = $("#mw-briefing"); if (b) b.innerHTML = `<div class="err-card"><b>Couldn't write the briefing</b><div>${esc(e.message)}</div></div>`; },
    });
  }
  function buildPersonalModel(tid) {
    const t = D.MODEL_TEMPLATES.find(x => x.id === tid); const f = feedSnapshot(); if (!t || !f) return;
    const digest = feedDigest();
    const person = f.source === "sample" ? "" : (S.feed.employeeName || "My");
    const existing = S.agents.find(a => a.source === "mywork" && a.template === tid);
    const spec = { name: `${person && person !== "My" ? person.split(" ")[0] + "'s" : "My"} ${t.name}`, icon: t.icon, category: "Personal", description: t.blurb,
      instructions: t.instructions, starters: { twin: ["Draft my reply to this email the way I'd write it", "Explain my invoice process to a new colleague", "What's on my plate this week?"], focus: ["Why was my focus low last week?", "Plan tomorrow around my best focus hours", "Show my focus trend"], scout: ["What should I automate first?", "Draw the workflow for my most repetitive process", "Build an agent for my top opportunity"], reporter: ["Write this week's update", "Compare this week with last week", "Show my time split as a chart"] }[tid] || [] };
    const knowledge = [{ id: uid(), name: `Barry Feed snapshot (${new Date().toLocaleDateString()}).md`, chars: digest.length, text: digest }];
    if (existing) { Object.assign(existing, normalizeSpec(spec), { knowledge, updatedAt: nowISO() }); toast(`${existing.icon} ${existing.name} refreshed with your latest data`); }
    else { const a = newAgent(spec, { source: "mywork", template: tid, knowledge }); S.agents.unshift(a); toast(`${a.icon} ${a.name} built from your work`); }
    save(); renderMain(); renderSide();
  }

  // ═════════════════════════ Connectors (MCP)
  const apiName = id => String(id).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60);
  function soonConnector(id) {
    const x = D.INTEGRATIONS.find(i => i.id === id); if (!x) return null;
    return { id: "soon-" + id, base: id, name: x.name, desc: x.desc, section: "Built by Barry · coming soon", category: x.cat, developer: "Barry", soon: true, logo: x.logo, letters: x.letters, color: x.color, about: x.desc, prompts: [], caps: x.actions.join(", ") };
  }
  function allConnectors() {
    const list = [...D.CONNECTORS];
    if (S.feed.url) list.unshift({ id: "barry-feed", name: "Barry Feed", desc: "Your work data from the Barry sensor", section: "Barry MCPs", category: "Barry", developer: "Barry", url: S.feed.url, auth: "feed", logo: "barry.png", caps: "Read",
      about: "Gives chats access to your Barry Feed: work metrics, processes and automation opportunities.", prompts: ["What did I spend most of my time on last week?", "Which of my processes are ready for an agent?", "Show my focus trend as a chart"] });
    S.customConnectors.forEach(c => list.push(Object.assign({ section: "Custom", category: "Custom", developer: "You", caps: "Depends on the server", prompts: [], custom: true }, c)));
    D.CONNECTORS_SOON.forEach(id => { const c = soonConnector(id); if (c) list.push(c); });
    return list;
  }
  const connectorById = id => allConnectors().find(c => c.id === id);
  const connState = id => S.connectors[id] || null;
  const isConnected = id => !!(S.connectors[id] && S.connectors[id].connected);
  function activeMCP(chat) {
    const off = (chat && chat.mcpOff) || [];
    return allConnectors().filter(c => !c.soon && isConnected(c.id) && S.connectors[c.id].enabled !== false && !off.includes(c.id))
      .map(c => ({ id: c.id, name: apiName(c.id), url: c.url || "", auth: c.auth || "none", label: c.name }));
  }
  function connLogo(c, size = "") {
    if (c.icon) return `<span class="lt ${size}"><img src="${esc(c.icon)}" alt=""></span>`;
    if (c.logo) return `<span class="lt ${size} ${c.logoFill ? "fill" : ""}"><img src="assets/logos/${esc(c.logo)}" alt=""></span>`;
    return `<span class="lt txt ${size}" style="background:${esc(c.color || "#5F5850")}">${esc(c.letters || (c.name || "?")[0])}</span>`;
  }
  function toolsHTML(m) {
    if (!m.toolCalls || !m.toolCalls.length) return "";
    const live = m.streaming && m.toolCalls.some(t => !t.done);
    const byServer = {};
    m.toolCalls.forEach(t => { (byServer[t.server] = byServer[t.server] || []).push(t); });
    return Object.entries(byServer).map(([srv, calls]) => {
      const c = allConnectors().find(x => apiName(x.id) === srv) || { name: srv, letters: srv[0] };
      const names = [...new Set(calls.map(t => t.name))];
      const err = calls.some(t => t.error);
      const l = live && calls.some(t => !t.done);
      return `<div class="searched tool-used ${l ? "live" : ""} ${err ? "err" : ""}">${connLogo(c, "xs")}<span class="${l ? "shimmer" : ""}">${l ? `Using ${esc(c.name)}` : `Used ${esc(c.name)}`}</span>${names.slice(0, 3).map(n => `<em>${esc(n)}</em>`).join("")}${names.length > 3 ? `<em>+${names.length - 3}</em>` : ""}</div>`;
    }).join("");
  }

  function connRow(c) {
    const st = connState(c.id); const on = isConnected(c.id); const busy = ui.connecting[c.id];
    const action = c.soon ? `<button class="req ${S.requested[c.base] ? "on" : ""}" data-action="int-request" data-id="${c.base}">${S.requested[c.base] ? `${icon("check")}Requested` : "Request"}</button>`
      : busy ? '<span class="spinner" style="width:16px;height:16px"></span>'
      : on ? `<span class="conn-on">${st.enabled === false ? "Off" : "Connected"}</span><button class="icon-btn" data-action="conn-menu" data-id="${c.id}" title="More">${icon("more")}</button>`
      : `<button class="icon-btn conn-plus" data-action="conn-open" data-id="${c.id}" title="Open ${esc(c.name)}">${icon("plus")}</button>`;
    return `<div class="conn-row ${on ? "on" : ""} ${c.pinned ? "pinned" : ""}" data-action="conn-open" data-id="${c.id}" role="button" tabindex="0">${connLogo(c)}<div class="conn-txt"><b>${esc(c.name)}</b><span>${esc(c.desc || c.url || "")}</span></div><div class="conn-act">${action}</div></div>`;
  }
  function connResults() {
    const q = ui.connectorQuery.toLowerCase().trim();
    let list = allConnectors();
    if (ui.connectorsTab === "connected") list = list.filter(c => isConnected(c.id));
    if (q) list = list.filter(c => `${c.name} ${c.desc} ${c.category} ${c.developer}`.toLowerCase().includes(q));
    if (!list.length) return ui.connectorsTab === "connected"
      ? `<div class="empty"><h3>Nothing connected yet</h3><p>Connect a tool from the directory or add your own MCP server. Connected tools can be used by Claude and GPT in any chat.</p><div style="display:flex;gap:8px"><button class="btn primary" data-action="conn-tab" data-tab="directory">Browse connectors</button><button class="btn" data-action="conn-add-custom">Add custom MCP server</button></div></div>`
      : `<div class="empty"><h3>No connectors match “${esc(ui.connectorQuery)}”</h3><p>You can add any MCP server yourself.</p><button class="btn primary" data-action="conn-add-custom">Add custom MCP server</button></div>`;
    const order = ["Barry MCPs", "Google Workspace", "Microsoft 365", "Built by Barry", "Popular", "Work management", "Sales & support", "Meetings", "Finance & payments", "Custom", "Needs admin setup", "Developer", "Research", "Built by Barry · coming soon"];
    const groups = {}; list.forEach(c => { (groups[c.section] = groups[c.section] || []).push(c); });
    return Object.keys(groups).sort((a, b) => (order.indexOf(a) + 99) % 99 - (order.indexOf(b) + 99) % 99)
      .map(sec => `<section class="conn-sec"><h2>${esc(sec)} <span>›</span>${sec === "Barry MCPs" ? `<button class="btn sm ghost conn-sec-add" data-action="conn-add-barry">${icon("plus")}Add Barry MCP</button>` : ""}</h2><div class="conn-grid">${groups[sec].map(connRow).join("")}</div></section>`).join("");
  }
  function viewConnectors() {
    const n = allConnectors().filter(c => isConnected(c.id)).length;
    return `<div class="topbar">${expandBtn()}<span class="grow"></span></div>
      <div class="page"><div class="page-inner conn-page">
        <div class="conn-head"><h1>Connectors</h1><span class="grow"></span>
          <label class="search-box conn-search">${icon("search")}<input data-input="conn-query" placeholder="Search connectors" value="${esc(ui.connectorQuery)}"></label>
          <div class="add-wrap"><button class="btn primary add-btn" data-action="conn-add-menu">Add ${icon("chevronDown")}</button></div></div>
        <div class="conn-sub"><div class="tabs"><button class="${ui.connectorsTab === "directory" ? "on" : ""}" data-action="conn-tab" data-tab="directory">Directory</button><button class="${ui.connectorsTab === "connected" ? "on" : ""}" data-action="conn-tab" data-tab="connected">Connected <small>${n}</small></button></div>
          <p class="conn-note">Connect tools over MCP. Claude and GPT can then search, read and act in them from any chat.</p></div>
        <div id="conn-results">${connResults()}</div>
      </div></div>`;
  }
  function viewConnector() {
    const c = connectorById(ui.connectorId);
    if (!c) { ui.view = "connectors"; return viewConnectors(); }
    const st = connState(c.id) || {}; const on = isConnected(c.id); const busy = ui.connecting[c.id];
    const PROV = { google: "Google", microsoft: "Microsoft", salesforce: "Salesforce" };
    const authLabel = c.provider === "connectwise" ? `API member keys · <button class="linkish" data-action="cw-edit">Change keys</button>` : c.auth === "builtin" || c.auth === "google" ? `${PROV[c.provider]} sign-in` : { oauth: "OAuth sign-in", token: "Access token", none: "None (public)", feed: "Barry Feed token" }[c.auth] || "—";
    const tools = st.tools || [];
    const actions = c.soon ? `<button class="btn ${S.requested[c.base] ? "" : "primary"}" data-action="int-request" data-id="${c.base}">${S.requested[c.base] ? "Requested" : "Request this connector"}</button>`
      : busy ? `<button class="btn" disabled><span class="spinner" style="width:14px;height:14px"></span>${["oauth", "builtin", "google"].includes(c.auth) ? "Waiting for sign-in…" : "Connecting…"}</button>`
      : on ? `<button class="icon-btn" data-action="conn-menu" data-id="${c.id}" title="More">${icon("more")}</button><button class="btn" data-action="conn-toggle" data-id="${c.id}">${st.enabled === false ? "Turn on" : "Turn off"}</button><button class="btn primary" data-action="conn-try" data-id="${c.id}">Try in chat</button>`
      : `<button class="btn primary" data-action="conn-connect" data-id="${c.id}">Connect</button>`;
    return `<div class="topbar">${expandBtn()}<div class="crumbs"><button data-action="go" data-view="connectors">Connectors</button><span>›</span><b>${esc(c.name)}</b></div><span class="grow"></span></div>
      <div class="page"><div class="page-inner conn-detail">
        <div class="cd-head">${connLogo(c, "xl")}<div class="cd-title"><h1>${esc(c.name)}</h1><p>By ${esc(c.developer || "—")} · ${esc(c.desc || "")}</p></div><span class="grow"></span><div class="cd-acts">${actions}</div></div>
        ${st.error && !on ? `<div class="err-card" style="margin-bottom:18px"><b>Couldn't connect</b><div class="sel">${esc(st.error)}</div></div>` : ""}
        ${c.provider === "connectwise" && ui.cwSetup ? cwBlock(ui.cwStatus || {}) : ""}
        ${(c.prompts || []).length ? `<div class="cd-hero">${c.prompts.map(p => `<button class="cd-prompt" data-action="conn-prompt" data-id="${c.id}" data-text="${esc(p)}"><span class="cd-pn">${connLogo(c, "xs")}<b>${esc(c.name)}</b></span><span class="cd-pt">${esc(p)}</span><i>${icon("arrowUp")}</i></button>`).join("")}</div>` : ""}
        <p class="cd-about">${esc(c.about || c.desc || "")}</p>
        <div class="cd-sec"><h2>Tools <span>${on ? tools.length : ""}</span></h2>
          ${on ? (tools.length ? `<div class="cd-tools">${tools.map(t => `<div class="cd-tool"><code>${esc(t.name)}</code><span>${esc(trunc(t.description || "", 180))}</span>${t.readOnly ? '<em>Read-only</em>' : ""}</div>`).join("")}</div>` : '<p class="cd-muted">This server didn\'t list any tools.</p>')
               : `<p class="cd-muted">${c.soon ? "Barry is building this connector." : "Connect to see the tools this server provides."}</p>`}</div>
        <div class="cd-sec"><h2>Information</h2><dl class="cd-info">
          <dt>Capabilities</dt><dd>${esc(c.caps || "—")}</dd>
          <dt>Developer</dt><dd>${esc(c.developer || "—")}</dd>
          <dt>Category</dt><dd>${esc(c.category || "—")}</dd>
          ${c.url ? `<dt>Server</dt><dd class="sel mono">${esc(c.url)}</dd>` : c.auth === "builtin" ? `<dt>Runs</dt><dd>Inside Barry on this Mac · talks to ${{ google: "Google's APIs", microsoft: "Microsoft Graph", salesforce: "the Salesforce API", connectwise: "your ConnectWise PSA API" }[c.provider]} directly</dd>` : ""}
          ${on && st.account ? `<dt>Account</dt><dd>${esc(st.account)}</dd>` : ""}
          ${c.soon ? "" : `<dt>Authentication</dt><dd>${authLabel}${c.auth === "google" ? " · one sign-in for all Google services" : ""}${c.auth === "google" && (S.builtinClients || {}).google ? ` · using your company's Google app · <button class="linkish" data-action="builtin-setup" data-id="${c.id}">Change</button>` : ""}${c.needsClient || (c.auth === "builtin" && c.provider === "salesforce") ? ` · needs a registered app (admin setup)` : ""}${c.auth === "builtin" && (S.builtinClients || {})[c.provider] ? ` · using your company's app · <button class="linkish" data-action="builtin-setup" data-id="${c.id}">Change</button>` : ""}</dd>`}
          <dt>Status</dt><dd>${c.soon ? "Coming soon" : on ? `${st.enabled === false ? "Connected · turned off" : "Connected"} since ${new Date(st.connectedAt).toLocaleDateString()}` : "Not connected"}</dd>
        </dl></div>
      </div></div>`;
  }
  async function connectConnector(id, extra = {}) {
    const c = connectorById(id); if (!c || c.soon) return;
    if (c.auth === "builtin") return connectBuiltin(c, extra);
    if (c.auth === "google") { if (providerReady("google")) googleModal(); else providerUnavailable(c); return; }
    if (c.needsClient && !(extra.oauth && extra.oauth.client_id) && !((S.connectorClients || {})[id] || {}).client_id && !isConnected(id)) { clientSetupPrompt(c); return; }
    if (c.auth === "token" && !extra.token && c.importToken) extra.token = c.importToken;
    if (c.auth === "token" && !extra.token && !isConnected(id)) { tokenPrompt(c); return; }
    ui.connecting[id] = true; delete (S.connectors[id] || {}).error;
    if (ui.view === "connector" || ui.view === "connectors") renderKeepPage();
    if (c.auth === "oauth") toast(`Sign in to ${c.name} in your browser…`);
    let r;
    const oauth = Object.assign({}, c.oauth || {}, (S.connectorClients || {})[id] || {}, extra.oauth || {});
    try { r = await bridge.call("mcpConnect", { id, url: c.url, auth: c.auth || "none", token: extra.token || "", oauth }); } catch (e) { r = { ok: false, message: String(e) }; }
    delete ui.connecting[id];
    if (r && r.ok) { S.connectors[id] = { connected: true, enabled: true, tools: r.tools || [], connectedAt: nowISO() }; toast(`${c.name} connected · ${(r.tools || []).length} tools`); }
    else { S.connectors[id] = Object.assign({}, S.connectors[id], { connected: false, error: (r && r.message) || "Connection failed." }); toast(`Couldn't connect ${c.name}`); }
    save(); renderSide(); if (ui.view === "connector" || ui.view === "connectors") renderKeepPage();
    return r && r.ok;
  }
  async function connectBuiltin(c, extra = {}) {
    const id = c.id;
    if (c.provider === "connectwise") {
      let st = {}; try { st = (await bridge.call("cwStatus")) || {}; } catch {}
      if (!st.configured) { openCwSetup(); return; }
    }
    if (c.auth === "google") { googleModal(); return connectGoogle([id], extra.client); }
    if (!extra.client && !providerReady(c.provider)) { if (c.provider === "salesforce") builtinSetupPrompt(c); else providerUnavailable(c); return; }
    ui.connecting[id] = true; delete (S.connectors[id] || {}).error;
    if (ui.view === "connector" || ui.view === "connectors") renderKeepPage();
    toast(`Sign in to ${c.name} in your browser…`);
    let r;
    try { r = await bridge.call("builtinConnect", { id, client: extra.client || null }); } catch (e) { r = { ok: false, message: String(e) }; }
    delete ui.connecting[id];
    if (r && r.ok) {
      S.connectors[id] = { connected: true, enabled: true, tools: r.tools || [], account: r.account || "", connectedAt: nowISO() };
      toast(`${c.name} connected${r.account ? " · " + r.account : ""}`);
    } else if (r && r.code === "needs_client") {
      delete S.builtinClients[c.provider]; (ui.providerReady || {})[c.provider] = false; save(); if (c.provider === "salesforce") builtinSetupPrompt(c); else providerUnavailable(c); renderKeepPage(); return false;
    } else {
      S.connectors[id] = Object.assign({}, S.connectors[id], { connected: false, error: (r && r.message) || "Connection failed." }); toast(`Couldn't connect ${c.name}`);
    }
    save(); renderSide(); if (ui.view === "connector" || ui.view === "connectors") renderKeepPage();
    return r && r.ok;
  }
  // Google Workspace: one Google sign-in, shared by Google's six MCP servers.
  const GW_SUITE = ["google-drive", "google-docs", "google-sheets", "google-slides"], GW_SOLO = ["gmail", "google-calendar"];
  function googleModalBody() {
    const st = id => ui.connecting[id] ? '<span class="spinner" style="width:16px;height:16px"></span>'
      : isConnected(id) ? `<span class="gw-check" title="Connected">${icon("check")}</span>`
      : `<button class="btn sm" data-action="gw-connect" data-ids="${id}">Connect</button>`;
    const err = id => (S.connectors[id] || {}).error && !isConnected(id) ? `<small class="gw-err">${esc(S.connectors[id].error)}</small>` : "";
    const left = GW_SUITE.filter(id => !isConnected(id));
    const anyBusy = [...GW_SUITE, ...GW_SOLO].some(id => ui.connecting[id]);
    const account = [...GW_SUITE, ...GW_SOLO].map(id => (S.connectors[id] || {}).account).find(Boolean);
    return `<div class="gw-card"><div class="gw-suite-h"><b>Google Drive suite</b>${left.length ? `<button class="btn primary sm" data-action="gw-connect" data-ids="${left.join(",")}" ${anyBusy ? "disabled" : ""}>Connect all</button>` : '<span class="badge ok">All connected</span>'}</div>
        ${GW_SUITE.map(id => { const c = connectorById(id); return `<div class="gw-row">${connLogo(c, "xs")}<span class="gw-name">${esc(c.name)}${err(id)}</span>${st(id)}</div>`; }).join("")}</div>
      ${GW_SOLO.map(id => { const c = connectorById(id); return `<div class="gw-card gw-solo">${connLogo(c)}<div class="gw-txt"><b>${esc(c.name)}</b><span>${esc(c.desc)}</span>${err(id)}</div>${isConnected(id) ? `<span class="gw-pill">${icon("check")}Connected</span>` : st(id)}</div>`; }).join("")}
      ${account ? `<p class="gw-acct">Signed in as ${esc(account)}</p>` : ""}`;
  }
  function googleModal() {
    if ($("#gw-body")) { $("#gw-body").innerHTML = googleModalBody(); return; }
    modal(`<div class="modal-head gw-head"><div><h2>Connect Google Workspace</h2><p>Sign in to use your Google files, email and calendar from Barry.</p></div><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body gw-body" id="gw-body">${googleModalBody()}</div>
      <div class="modal-foot"><span class="grow gw-note">Sign-in opens in your browser.</span><button class="btn" data-action="close-modal">Done</button></div>`, "gw-modal");
  }
  async function connectGoogle(ids, client) {
    ids = ids.filter(id => !ui.connecting[id]); if (!ids.length) return;
    ids.forEach(id => { ui.connecting[id] = true; if (S.connectors[id]) delete S.connectors[id].error; });
    if ($("#gw-body")) googleModal();
    if (ui.view === "connector" || ui.view === "connectors") renderKeepPage();
    toast("Sign in to Google in your browser…");
    let r;
    try { r = await bridge.call("googleConnect", { services: ids, client: client || null }); } catch (e) { r = { ok: false, message: String(e) }; }
    ids.forEach(id => delete ui.connecting[id]);
    if (r && r.ok) {
      Object.entries(r.tools || {}).forEach(([id, tools]) => { S.connectors[id] = { connected: true, enabled: true, tools: tools || [], account: r.account || "", connectedAt: nowISO() }; });
      (r.denied || []).forEach(id => { S.connectors[id] = { connected: false, error: `You didn't allow ${connectorById(id).name} on Google's permission screen. Connect it again and tick its box.` }; });
      const n = Object.keys(r.tools || {}).length;
      toast(n ? `Google connected${r.account ? " · " + r.account : ""} · ${n} service${n > 1 ? "s" : ""}` : "Google sign-in finished, but no service was allowed");
    } else if (r && r.code === "needs_client") {
      delete S.builtinClients.google; (ui.providerReady || {}).google = false; save(); providerUnavailable(connectorById(ids[0])); renderKeepPage(); return false;
    } else {
      ids.forEach(id => { S.connectors[id] = Object.assign({}, S.connectors[id], { connected: false, error: (r && r.message) || "Connection failed." }); });
      toast("Couldn't connect Google");
    }
    save(); renderSide(); if ($("#gw-body")) googleModal(); if (ui.view === "connector" || ui.view === "connectors") renderKeepPage();
    return r && r.ok;
  }
  function providerUnavailable(c) {
    const ms = c.provider === "microsoft", name = ms ? "Microsoft" : "Google";
    const what = ms ? "Outlook, Teams and SharePoint" : "Gmail, Drive, Calendar, Docs, Sheets and Slides";
    modal(`<div class="modal-head">${connLogo(c)}<h2>${name} sign-in isn't switched on yet</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body"><p style="margin:0;color:var(--ink-600);line-height:1.55">This copy of Barry doesn't include Barry's ${name} sign-in yet. Once it's added, connecting ${what} is just signing in with your ${ms ? "work" : "Google"} account. No setup on your side.</p></div>
      <div class="modal-foot"><button class="btn ghost" data-action="close-modal">Later</button><span class="grow"></span><button class="btn primary" data-action="builtin-setup" data-id="${c.id}">Set up ${name} (about 2 min)</button><button class="btn hidden" data-action="close-modal">OK</button></div>`);
  }
  const BUILTIN_REDIRECT = { google: "", microsoft: "http://localhost:53682/callback", salesforce: "http://localhost:53682/callback" };
  // Google's own one-page setup for personal use: project, Gmail + Workspace MCP services and a
  // Desktop OAuth client marked for AI agents (developers.google.com/workspace/gmail/api/guides/configure-mcp-server).
  const GOOGLE_QUICK_SETUP = "https://console.cloud.google.com/auth/overview/personal?apis=ws,wsmcp,tasksmcp&clientType=desktop&isAgent=true";
  function googleSetupPrompt(c) {
    const saved = (S.builtinClients || {}).google || {};
    modal(`<div class="modal-head">${connLogo(c)}<h2>Connect your Google account</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body"><p style="margin:0;color:var(--text-3);line-height:1.55">Google asks every app to be registered once. Google's quick setup does it in one page, for your own account, in about two minutes.</p>
        <ol class="gs-steps">
          <li><b>Open Google's quick setup</b><span>Choose or create a project, keep <em>Desktop app</em>, name it <em>Barry</em>, leave <em>Use this client for an AI-powered agent</em> ticked, then Continue.</span><button class="btn sm" data-action="open-url" data-url="${GOOGLE_QUICK_SETUP}">${icon("link")}Open quick setup</button></li>
          <li><b>Paste the Client ID and Client secret it shows</b>
            <div class="field"><input class="input mono" id="bc-id" autocomplete="off" value="${esc(saved.client_id || "")}" placeholder="Client ID · ….apps.googleusercontent.com"></div>
            <div class="field"><input class="input" type="password" id="bc-secret" autocomplete="off" placeholder="Client secret · stored in your Keychain"></div></li>
          <li><b>Sign in with Google</b><span>Barry opens Google sign-in. If Google says it hasn't verified the app, choose Continue: it's your own app.</span></li></ol>
        <p style="margin:0;font-size:12.5px;color:var(--text-mute)">The same setup covers Gmail, Drive, Calendar, Docs, Sheets and Slides.</p></div>
      <div class="modal-foot"><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" data-action="builtin-save" data-id="${c.id}">Save & sign in with Google</button></div>`);
  }
  function builtinSetupPrompt(c) {
    if (c.provider === "google") return googleSetupPrompt(c);
    const p = c.provider, saved = (S.builtinClients || {})[p] || {};
    const names = { google: "Google", microsoft: "Microsoft 365", salesforce: "Salesforce" };
    const shared = { google: "Gmail, Drive, Calendar, Docs, Sheets and Slides", microsoft: "Outlook, Teams and SharePoint", salesforce: "Salesforce" }[p];
    const red = BUILTIN_REDIRECT[p];
    modal(`<div class="modal-head">${connLogo(c)}<h2>${p === "salesforce" ? "Register Barry with Salesforce" : `Use your company's ${p === "google" ? "Google" : "Microsoft"} app`}</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body"><p style="margin:0;color:var(--ink-600);line-height:1.55">${esc(c.clientHelp)}</p>
        ${red ? `<div class="field"><label>Redirect URL</label><div class="set-row"><input class="input mono" readonly value="${red}"><button class="btn" data-action="copy-text" data-text="${red}">Copy</button></div></div>` : ""}
        <div class="field"><label>${p === "salesforce" ? "Consumer key" : p === "microsoft" ? "Application (client) ID" : "Client ID"}</label><input class="input" id="bc-id" autocomplete="off" value="${esc(saved.client_id || "")}" autofocus></div>
        ${p === "microsoft" ? `<div class="field"><label>Directory (tenant) ID</label><input class="input" id="bc-tenant" autocomplete="off" value="${esc(saved.tenant || "")}" placeholder="Leave empty to allow any work account"></div>`
          : `<div class="field"><label>${p === "salesforce" ? "Consumer secret (if required)" : "Client secret"}</label><input class="input" type="password" id="bc-secret" autocomplete="off" placeholder="Stored in your Keychain"></div>`}
        ${p === "salesforce" ? `<div class="field"><label>Login URL</label><input class="input" id="bc-login" autocomplete="off" value="${esc(saved.login_url || "")}" placeholder="https://login.salesforce.com or https://yourcompany.my.salesforce.com"></div>` : ""}
        <p style="margin:0;font-size:12.5px;color:var(--ink-500)">Done once per Mac. The same registration is used for ${shared}; after this, people connect with a normal ${names[p]} sign-in.</p></div>
      <div class="modal-foot"><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" data-action="builtin-save" data-id="${c.id}">Save & sign in</button></div>`);
  }
  function renderKeepPage() { const p = $(".page"); const st = p ? p.scrollTop : 0; renderMain(); const p2 = $(".page"); if (p2) p2.scrollTop = st; }
  const FIXED_REDIRECT = "http://127.0.0.1:53682/callback";
  function clientSetupPrompt(c) {
    modal(`<div class="modal-head">${connLogo(c)}<h2>Set up ${esc(c.name)}</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body"><p style="margin:0;color:var(--ink-600);line-height:1.55">${esc(c.clientHelp || "This service only accepts registered apps. Create an OAuth app in its developer console, add the redirect URL below, then paste the client ID and secret.")}</p>
        <div class="field"><label>Redirect URL</label><div class="set-row"><input class="input mono" readonly value="${FIXED_REDIRECT}"><button class="btn" data-action="copy-text" data-text="${FIXED_REDIRECT}">Copy</button></div></div>
        <div class="field"><label>Client ID</label><input class="input" id="cs-id" autocomplete="off" autofocus></div>
        <div class="field"><label>Client secret</label><input class="input" type="password" id="cs-secret" autocomplete="off" placeholder="Stored in your Keychain after sign-in"></div>
        <p style="margin:0;font-size:12.5px;color:var(--ink-500)">One-time setup by an admin. After this, anyone on this Mac connects with a normal ${esc(c.name)} sign-in.</p></div>
      <div class="modal-foot"><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" data-action="conn-client-save" data-id="${c.id}">Save & sign in</button></div>`);
  }
  function tokenPrompt(c) {
    modal(`<div class="modal-head">${connLogo(c)}<h2>Connect ${esc(c.name)}</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body"><p style="margin:0;color:var(--ink-500)">${esc(c.tokenHelp || "Paste an access token for this server. It's stored in your Mac's Keychain and only sent to this server.")}</p>
        <div class="field"><label>Access token</label><input class="input" type="password" id="conn-token" autocomplete="off" autofocus></div></div>
      <div class="modal-foot"><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" data-action="conn-token-save" data-id="${c.id}">Connect</button></div>`);
  }
  function openAddCustom2() {
    modal(`<div class="modal-head"><h2>Add custom MCP server</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body mcp-form">
        <div class="mcp-icon"><button class="mcp-icon-btn" data-action="mcp-pick-icon" id="mcp-icon-btn">${icon("plus")}</button><div><b>Icon (optional)</b><small>PNG only. Best at 256 × 256 px or larger. Max 10 KB.</small></div></div>
        <div class="field"><label>Name</label><input class="input" id="mcp-name" placeholder="Custom tool" autofocus></div>
        <div class="field"><label>Description (optional)</label><input class="input" id="mcp-desc" placeholder="Explain what it does in a few words"></div>
        <div class="field"><div class="mcp-lrow"><label>Connection</label><div class="seg mcp-seg" style="--idx:0"><i class="seg-thumb"></i><button class="on" disabled>Server URL</button><button disabled title="Connect servers running on your Mac — coming soon">Tunnel</button></div></div>
          <input class="input" id="mcp-url" placeholder="https://example.com/mcp"></div>
        <div class="field"><label>Authentication</label><select class="select" id="mcp-auth" data-input="mcp-auth"><option value="oauth">OAuth</option><option value="token">Bearer token</option><option value="none">None</option></select></div>
        <div class="field hidden" id="mcp-token-field"><label>Bearer token</label><input class="input" type="password" id="mcp-token" autocomplete="off" placeholder="Stored in your Keychain"></div>
        <details class="mcp-adv" id="mcp-adv"><summary><div><b>Advanced OAuth settings</b><small>Barry discovers these automatically. Enter them only if the server needs a pre-registered app or specific scopes.</small></div>${icon("chevronDown")}</summary>
          <div class="mcp-adv-body"><div class="field"><label>Client ID</label><input class="input" id="mcp-cid" placeholder="Leave empty to register automatically"></div>
          <div class="field"><label>Client secret</label><input class="input" type="password" id="mcp-csec" placeholder="Optional"></div>
          <div class="field"><label>Scopes</label><input class="input" id="mcp-scopes" placeholder="e.g. read write"></div>
          <div class="field"><label>Authorization endpoint</label><input class="input" id="mcp-aep" placeholder="Discovered automatically"></div>
          <div class="field"><label>Token endpoint</label><input class="input" id="mcp-tep" placeholder="Discovered automatically"></div></div></details>
        <div class="mcp-warn">${icon("x")}<span>Custom MCP servers introduce risk.</span></div>
        <label class="mcp-ack"><input type="checkbox" id="mcp-ack" data-input="mcp-ack"><span><b>I understand and want to continue</b><small>Only connect to MCP servers you trust. An untrusted server may access or steal information shared in your chats, or trick Barry's models into using tools in unintended ways, including changing or deleting data.</small></span></label>
      </div>
      <div class="modal-foot"><span class="grow" style="font-size:12.5px;color:var(--ink-500);align-self:center">Barry supports remote servers (Streamable HTTP)</span><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" data-action="mcp-create" id="mcp-create" disabled>Add connector</button></div>`);
  }
  function openImportMCP() {
    modal(`<div class="modal-head"><h2>Import MCP config</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body"><p style="margin:0;color:var(--ink-500)">Paste an <code>mcpServers</code> JSON config (the format Claude and Cursor use). Remote servers with a <code>url</code> are added; local command servers aren't supported yet.</p>
        <textarea class="textarea" id="mcp-json" rows="10" style="font:12.5px/1.5 var(--mono)" placeholder='{ "mcpServers": { "deepwiki": { "url": "https://mcp.deepwiki.com/mcp" } } }' autofocus></textarea></div>
      <div class="modal-foot"><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" data-action="mcp-import">Import</button></div>`);
  }

  // ───────────────────────── navigation helpers
  function go(view) {
    if (ag && view !== "barry-call") closeBarryCall(true);
    ui.view = view; closeMenus();
    render();
    if (view === "chat") { scrollThreadBottom(); focusComposer(); }
  }
  function newChat() { ui.view = "chat"; ui.chatId = null; ui.draftAgentId = null; ui.draftModel = null; ui.draftThink = null; ui.attachments = []; ui.draftText = ""; closeModal(); render(); focusComposer(); }
  function openChat(id) { ui.fill = null; ui.view = "chat"; ui.chatId = id; ui.draftAgentId = null; closeModal(); render(); scrollThreadBottom(); focusComposer(); }
  function runAgent(id) {
    const a = agentById(id); if (!a) return;
    ui.view = "chat"; ui.chatId = null; ui.draftAgentId = a.id; ui.draftModel = a.model || null; ui.draftText = "";
    touchRecentAgent(a.id); closeModal(); render(); focusComposer();
  }
  function openAgent(id) { ui.view = "agent"; ui.agentId = id; closeModal(); render(); }
  function focusComposer() { setTimeout(() => { const t = $('[data-composer="main"]'); if (t) t.focus(); }, 20); }
  function toggleSidebar() { $("#app").classList.toggle("collapsed"); }

  // ───────────────────────── events: clicks
  const A = {
    "toggle-side": toggleSidebar,
    "new-chat": newChat,
    "search": openSearch,
    "settings": () => { closeMenus(); openSettings(); },
    "go": el => { closeSlash(); go(el.dataset.view); },
    "open-chat": el => openChat(el.dataset.id),
    "chat-menu": el => openMenu(el, [{ action: "rename-chat", id: el.dataset.id, icon: "edit", label: "Rename" }, { action: "delete-chat", id: el.dataset.id, icon: "trash", label: "Delete", danger: true }]),
    "rename-chat": el => { closeMenus(); renameChat(el.dataset.id); },
    "rename-save": el => { const c = S.chats.find(x => x.id === el.dataset.id); const v = ($('[data-input="rename"]') || {}).value; if (c && v && v.trim()) { c.title = v.trim(); save(); } closeModal(); render(); },
    "delete-chat": el => {
      closeMenus();
      if (!confirm("Delete this chat? This can't be undone.")) return;
      const id = el.dataset.id;
      if (ui.streams[id]) bridge.call("cancel", { requestId: ui.streams[id] });
      S.chats = S.chats.filter(c => c.id !== id); save();
      if (ui.chatId === id) ui.chatId = null;
      render();
    },
    "mp-toggle": el => { const host = el.closest(".mp"); if (host.classList.contains("open")) closeMenus(); else openModelMenu(el.dataset.scope); },
    "mp-sub": el => openModelSub(el.dataset.scope, el.dataset.sub),
    "pick-model": el => {
      const m = { provider: el.dataset.provider, id: el.dataset.model };
      const chat = currentChat();
      if (chat) chat.model = m; else ui.draftModel = m;
      save(); closeMenus();
      const host = $('.mp[data-mp="main"]');
      if (host) host.outerHTML = modelPicker(currentModelFor("main"), "main");
      if (m.provider === "barry" && !ui.barryLive) toast("Barry Ember is coming soon — it will answer once its endpoint is live");
    },
    "set-think": el => {
      const lvl = normEffort(el.dataset.level), scope = el.dataset.scope || "main"; const chat = scope === "main" ? currentChat() : null;
      if (chat) chat.think = lvl; else if (scope === "main") ui.draftThink = lvl;
      S.settings.think = lvl; save();
      const host = $(`.mp[data-mp="${scope}"]`);
      if (host) host.outerHTML = modelPicker(currentModelFor(scope), scope);
      openModelMenu(scope, "effort");
    },
    "go-connectors": () => { closeMenus(); closeModal(); ui.view = "connectors"; render(); },
    "conn-tab": el => { ui.connectorsTab = el.dataset.tab; ui.view = "connectors"; render(); },
    "conn-open": el => { closeMenus(); ui.connectorId = el.dataset.id; ui.view = "connector"; ui.cwSetup = false; render(); const p = $(".page"); if (p) p.scrollTop = 0; },
    "conn-connect": el => connectConnector(el.dataset.id),
    "gw-connect": el => connectGoogle(el.dataset.ids.split(",")),
    "conn-add-barry": () => { closeMenus(); ui.addSection = "Barry MCPs"; openAddCustom2(); const h = $("#layer .modal-head h2"); if (h) h.textContent = "Add Barry MCP server"; const u = $("#mcp-url"); if (u) u.placeholder = "https://beta.getbarry.ai/…"; },
    "builtin-setup": el => { const c = connectorById(el.dataset.id); if (c) builtinSetupPrompt(c); },
    "builtin-save": el => {
      const c = connectorById(el.dataset.id); if (!c) return;
      const v = sel => (($(sel) || {}).value || "").trim();
      const client = { client_id: v("#bc-id"), client_secret: v("#bc-secret"), tenant: v("#bc-tenant"), login_url: v("#bc-login") };
      if (!client.client_id) { toast("Paste the client ID"); return; }
      if (c.provider === "google" && !/\.apps\.googleusercontent\.com$/.test(client.client_id)) { toast("A Google client ID ends in .apps.googleusercontent.com"); return; }
      if (c.provider === "google" && !client.client_secret) { toast("Paste the client secret too"); return; }
      S.builtinClients[c.provider] = { client_id: client.client_id, tenant: client.tenant, login_url: client.login_url };
      save(); closeModal(); connectBuiltin(c, { client });
    },
    "conn-client-save": el => {
      const cid = ($("#cs-id") || {}).value || "", sec = ($("#cs-secret") || {}).value || "";
      if (!cid.trim()) { toast("Paste the client ID"); return; }
      S.connectorClients = S.connectorClients || {}; S.connectorClients[el.dataset.id] = { client_id: cid.trim() };
      save(); closeModal(); connectConnector(el.dataset.id, { oauth: { client_id: cid.trim(), client_secret: sec.trim() } });
    },
    "copy-text": el => { bridge.call("copy", { text: el.dataset.text }); toast("Copied"); },
    "open-url": el => bridge.call("openExternal", { url: el.dataset.url }),
    "conn-token-save": el => { const tok = ($("#conn-token") || {}).value || ""; if (!tok.trim()) { toast("Paste a token first"); return; } closeModal(); connectConnector(el.dataset.id, { token: tok.trim() }); },
    "conn-try": el => {
      const c = connectorById(el.dataset.id); if (!c) return;
      ui.view = "chat"; ui.chatId = null; ui.draftAgentId = null;
      ui.draftMcpOff = allConnectors().filter(x => x.id !== c.id && isConnected(x.id)).map(x => x.id);
      render(); const ta = $('[data-composer="main"]'); if (ta) { ta.placeholder = `Ask ${c.name} …`; ta.focus(); }
    },
    "conn-prompt": async el => {
      const id = el.dataset.id, text = el.dataset.text;
      if (!isConnected(id)) { const ok = await connectConnector(id); if (!ok) return; }
      ui.view = "chat"; ui.chatId = null; ui.draftAgentId = null;
      ui.draftMcpOff = allConnectors().filter(x => x.id !== id && isConnected(x.id)).map(x => x.id);
      render(); sendMain(text);
    },
    "conn-toggle": el => { const st = S.connectors[el.dataset.id]; if (!st) return; st.enabled = st.enabled === false; save(); renderKeepPage(); toast(st.enabled ? "Turned on" : "Turned off — chats won't use it"); },
    "conn-menu": el => {
      const id = el.dataset.id; const st = S.connectors[id] || {};
      openMenu(el, [{ action: "conn-try", id, icon: "chat", label: "Try in chat" }, ...(id === "connectwise" ? [{ action: "cw-edit", id, icon: "settings", label: "Change keys" }] : []), { action: "conn-refresh", id, icon: "refresh", label: "Refresh tools" }, { action: "conn-toggle", id, icon: "plug", label: st.enabled === false ? "Turn on" : "Turn off" }, { action: "conn-disconnect", id, icon: "x", label: "Disconnect", danger: true }]);
    },
    "conn-refresh": async el => {
      closeMenus(); const c = connectorById(el.dataset.id); if (!c) return;
      const r = await bridge.call(c.auth === "builtin" ? "builtinTools" : "mcpTools", { id: c.id, url: c.url, auth: c.auth || "none" });
      if (r && r.ok) { S.connectors[c.id].tools = r.tools; save(); toast(`${r.tools.length} tools`); } else toast((r && r.message) || "Couldn't refresh");
      renderKeepPage();
    },
    "conn-disconnect": async el => {
      closeMenus(); const c = connectorById(el.dataset.id); if (!c || !confirm(`Disconnect ${c.name}? Barry will forget its sign-in.`)) return;
      await bridge.call("mcpDisconnect", { id: c.id, url: c.url, auth: c.auth || "none" });
      if (c.id === "connectwise") await bridge.call("cwClear", {});
      delete S.connectors[c.id];
      if (c.custom && confirm(`Also remove ${c.name} from your connectors?`)) { S.customConnectors = S.customConnectors.filter(x => x.id !== c.id); if (ui.view === "connector") ui.view = "connectors"; }
      save(); render(); toast(`${c.name} disconnected`);
    },
    "toggle-mcp": el => {
      const id = el.dataset.id; const chat = currentChat();
      const list = chat ? (chat.mcpOff = chat.mcpOff || []) : (ui.draftMcpOff = ui.draftMcpOff || []);
      const i = list.indexOf(id); if (i >= 0) list.splice(i, 1); else list.push(id);
      save(); closeMenus(); refreshChips();
    },
    "conn-add-menu": el => {
      if ($(".add-menu")) { closeMenus(); return; }
      closeMenus();
      const r = el.getBoundingClientRect();
      document.body.insertAdjacentHTML("beforeend", `<div class="menu add-menu" data-menu style="top:${r.bottom + 8}px;right:${window.innerWidth - r.right}px">
        <button data-action="conn-add-custom">${icon("plug")}<span>Add custom MCP server</span></button>
        <button data-action="conn-import">${icon("file")}<span>Import MCP config</span></button>
        <button data-action="create-agent">${icon("agents")}<span>Create an agent</span></button></div>`);
    },
    "conn-add-custom": () => { closeMenus(); ui.addSection = ""; openAddCustom2(); },
    "conn-import": () => { closeMenus(); openImportMCP(); },
    "mcp-pick-icon": async () => {
      const r = await bridge.call("pickIcon", {}); if (!r) return;
      if (r.error) { toast(r.error); return; }
      ui.mcpIcon = r.dataURL; const b = $("#mcp-icon-btn"); if (b) b.innerHTML = `<img src="${r.dataURL}" alt="">`;
    },
    "mcp-create": async () => {
      const name = ($("#mcp-name").value || "").trim(), url = ($("#mcp-url").value || "").trim(), auth = $("#mcp-auth").value;
      if (!name || !/^https?:\/\//.test(url)) { toast("Add a name and a full https:// address"); return; }
      const id = "custom-" + uid();
      const oauth = { client_id: $("#mcp-cid").value.trim(), client_secret: $("#mcp-csec").value.trim(), scopes: $("#mcp-scopes").value.trim(), authorization_endpoint: $("#mcp-aep").value.trim(), token_endpoint: $("#mcp-tep").value.trim() };
      Object.keys(oauth).forEach(k => { if (!oauth[k]) delete oauth[k]; });
      const barrySec = ui.addSection === "Barry MCPs"; ui.addSection = "";
      S.customConnectors.push(Object.assign({ id, name, desc: ($("#mcp-desc").value || "").trim() || url, url, auth, icon: ui.mcpIcon || "", oauth, letters: name.slice(0, 2).toUpperCase(), color: "#443E39", about: ($("#mcp-desc").value || "").trim() || `Custom MCP server at ${url}.` },
        barrySec ? { section: "Barry MCPs", category: "Barry", developer: "Barry", logo: "barry.png" } : {}));
      const token = auth === "token" ? ($("#mcp-token").value || "").trim() : "";
      ui.mcpIcon = ""; save(); closeModal();
      ui.connectorId = id; ui.view = "connector"; render();
      connectConnector(id, token ? { token } : {});
    },
    "mcp-import": () => {
      let cfg; try { cfg = JSON.parse(($("#mcp-json") || {}).value || ""); } catch { toast("That isn't valid JSON"); return; }
      const servers = cfg.mcpServers || cfg.servers || cfg; let added = 0, skipped = 0;
      Object.entries(servers || {}).forEach(([key, v]) => {
        if (!v || typeof v !== "object") return;
        const url = v.url || v.serverUrl || v.server_url;
        if (!url) { skipped++; return; }
        const authHeader = v.headers && (v.headers.Authorization || v.headers.authorization);
        const id = "custom-" + uid();
        S.customConnectors.push({ id, name: key, desc: url, url, auth: authHeader ? "token" : (v.auth === "none" ? "none" : "oauth"), letters: key.slice(0, 2).toUpperCase(), color: "#443E39", about: `Imported MCP server at ${url}.`, importToken: authHeader ? String(authHeader).replace(/^Bearer\s+/i, "") : "" });
        added++;
      });
      save(); closeModal(); ui.view = "connectors"; render();
      toast(`${added} connector${added === 1 ? "" : "s"} imported${skipped ? ` · ${skipped} local server${skipped === 1 ? "" : "s"} skipped` : ""} — open each to connect`);
    },
    "jump-latest": () => {
      const t = $("#thread"); if (!t) return;
      follow.thread = true; t._prog = true;
      $(".jump-latest").classList.remove("show");
      t.scrollTo({ top: t.scrollHeight, behavior: "smooth" });
      setTimeout(() => { const t2 = $("#thread"); if (t2) { t2._prog = false; if (follow.thread) pinBottom(t2); } updateJump(); }, 600);
    },
    "plus-menu": el => { if ($(".plus-menu")) closeMenus(); else openPlusMenu(el); },
    "toggle-search": () => { closeMenus(); const chat = currentChat(); if (chat) chat.search = !chat.search; else ui.draftSearch = !ui.draftSearch; save(); refreshChips();
      { const on = chat ? chat.search : ui.draftSearch, tb = $('.tray [data-action="toggle-search"]'); if (tb) tb.outerHTML = `<button class="${on ? "on" : ""}" data-action="toggle-search">${icon("globe")}Web search${on ? icon("check", "mk") : ""}</button>`; } toast((chat ? chat.search : ui.draftSearch) ? "Web search on" : "Web search off"); },
    "toggle-feed-ctx": () => { closeMenus(); const chat = currentChat(); if (chat) chat.feedContext = !chat.feedContext; else ui.draftFeed = !ui.draftFeed; save(); renderMainKeepScroll(); },
    "insert-text": el => { closeMenus(); const ta = $('[data-composer="main"]'); if (!ta) return; ta.value = el.dataset.text + ta.value; ui.draftText = ta.value; autosize(ta); ta.focus(); ta.setSelectionRange(el.dataset.text.length, el.dataset.text.length); },
    "open-slash": () => { closeMenus(); const ta = $('[data-composer="main"]'); if (!ta) return; ta.value = "/"; ui.draftText = "/"; ta.focus(); updateSlash(ta); },
    "pick-prompt": el => insertPrompt(el.dataset.id),
    "use-agent": el => {
      closeMenus(); const a = agentById(el.dataset.id); if (!a) return;
      const chat = currentChat();
      if (chat) { chat.agentId = a.id; touchRecentAgent(a.id); save(); renderMainKeepScroll(); toast(`${a.icon} ${a.name} joined this chat`); }
      else { const keep = ui.draftText; runAgent(a.id); ui.draftText = keep; const ta = $('[data-composer="main"]'); if (ta) { ta.value = keep; autosize(ta); } }
    },
    "new-prompt": () => { closeSlash(); promptEditor(); },
    "edit-prompt": el => promptEditor(S.prompts.find(p => p.id === el.dataset.id)),
    "copy-prompt": el => { const p = D.COMPANY_PROMPTS.find(x => x.id === el.dataset.id); if (!p) return; S.prompts.unshift({ id: "p-" + uid(), title: p.title, category: p.category, text: p.text }); save(); toast("Added to My prompts"); renderSide(); },
    "save-prompt": el => {
      const title = ($("#pe-title") || {}).value || "", text = ($("#pe-text") || {}).value || "";
      if (!title.trim() || !text.trim()) { toast("Give it a title and a prompt"); return; }
      const cat = (($("#pe-cat") || {}).value || "General").trim();
      const ex = S.prompts.find(p => p.id === el.dataset.id);
      if (ex) Object.assign(ex, { title: title.trim(), text: text.trim(), category: cat });
      else S.prompts.unshift({ id: "p-" + uid(), title: title.trim(), text: text.trim(), category: cat, createdAt: nowISO() });
      save(); closeModal(); toast("Prompt saved — type / in any chat to use it"); ui.promptsTab = "mine"; render();
    },
    "delete-prompt": el => { if (!confirm("Delete this prompt?")) return; S.prompts = S.prompts.filter(p => p.id !== el.dataset.id); save(); closeModal(); render(); },
    "prompts-tab": el => { ui.promptsTab = el.dataset.tab; ui.view = "prompts"; render(); },
    "save-prompt-from": el => { const hit = findMessage(el.dataset.id); if (hit) promptEditor({ id: "", title: trunc(hit.m.content.replace(/\s+/g, " "), 48), category: "General", text: hit.m.content }); },
    "copy-user": el => { const hit = findMessage(el.dataset.id); if (hit) { bridge.call("copy", { text: hit.m.content }); toast("Copied"); } },
    "save-file": el => saveFile(el),
    "monitor-open-settings": () => { S.monitorIntroSeen = true; save(); closeModal(); openSettings("monitor"); },
    "ob-next": () => obNext(),
    "ob-provider": el => runProviderSignIn(el.dataset.p),
    "mon-provider": el => runProviderSignIn(el.dataset.p),
    "mon-signin-choose": () => { if (ui.monitor) ui.monitor.sso = {}; renderSignInModal(); },
    "mon-signin-close": () => { bridge.call("monitorSsoCancel", {}); closeModal(); },
    "ob-back": () => obBack(),
    "ob-no-company": () => { ui.ob.noCompany = true; obGo("permissions"); },
    "ob-company-save": async () => {
      const org = ($('[data-ob="org"]') || {}).value.trim(), user = ($('[data-ob="user"]') || {}).value.trim();
      ui.ob.org = org; ui.ob.user = user; ui.ob.noCompany = false;
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(org)) { ui.ob.error = "The company code looks like xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx."; renderOnboarding(); return; }
      if (!user) { ui.ob.error = "Add your work email."; renderOnboarding(); return; }
      try { ui.monitor = await bridge.call("monitorSetup", { orgCode: org, username: user, hubUrl: (ui.monitor && ui.monitor.hubUrl) || "" }); } catch {}
      obNext();
    },
    "ob-sso-start": async () => {
      ui.ob.ssoStarting = true; renderOnboarding();
      let r; try { r = await bridge.call("monitorSsoStart", {}); } catch (e) { r = { ok: false, message: String(e) }; }
      if (!ui.ob) return;
      ui.ob.ssoStarting = false;
      if (ui.monitor) ui.monitor.sso = r && r.sso ? r.sso : { state: "failed", errorType: r && r.errorType, message: r && r.message };
      if (ui.monitor && ui.monitor.sso && ui.monitor.sso.state === "completed") { ui.ob.signedIn = true; obGo("profile"); } else renderOnboarding();
    },
    "ob-sso-cancel": () => { bridge.call("monitorSsoCancel", {}); if (ui.monitor) ui.monitor.sso = {}; renderOnboarding(); },
    "ob-profile-save": async () => {
      const v = k => { const i = $(`#onboard [data-prof="${k}"]`); return i ? i.value.trim() : ""; };
      const profile = { firstName: v("firstName"), lastName: v("lastName"), departmentId: v("departmentId"), department: v("department"), position: v("position"), roleDescription: v("roleDescription") };
      if (!profile.firstName) { ui.ob.error = "Add your first name."; ui.ob.profile = Object.assign({}, ui.ob.profile, profile); renderOnboarding(); return; }
      ui.ob.profile = Object.assign({}, ui.ob.profile, profile);
      try { await bridge.call("monitorProfileSave", { profile }); } catch {}
      obNext();
    },
    "ob-finish": el => finishOnboarding(el.dataset.text || ""),
    "ob-restart": () => { closeModal(); startOnboarding(); },
    "monitor-intro-ok": () => { S.monitorIntroSeen = true; ui.monFlow = null; save(); closeModal(); },
    "mon-sso-start": () => startMonitorSso(),
    "mon-sso-cancel": () => { bridge.call("monitorSsoCancel", {}); ui.monFlow = null; S.monitorIntroSeen = true; save(); closeModal(); },
    "mon-sso-skip": () => { ui.monFlow = null; S.monitorIntroSeen = true; save(); closeModal(); },
    "mon-profile-skip": () => { ui.monFlow = null; S.monitorIntroSeen = true; save(); closeModal(); toast("You can add your details any time in Monitor settings"); },
    "mon-profile-save": async () => {
      const v = k => { const i = $(`[data-prof="${k}"]`); return i ? i.value.trim() : ""; };
      const profile = { firstName: v("firstName"), lastName: v("lastName"), departmentId: v("departmentId"), department: v("department"), position: v("position"), roleDescription: v("roleDescription") };
      if (!profile.firstName) { toast("Add your first name"); return; }
      let r; try { r = await bridge.call("monitorProfileSave", { profile }); } catch { r = { ok: false }; }
      ui.monFlow = null; S.monitorIntroSeen = true; save(); closeModal();
      toast(r && r.ok ? (r.pending ? `Thanks, ${profile.firstName}. Saved on this Mac, sends when ready` : `Thanks, ${profile.firstName}`) : "Couldn't save your profile");
    },
    "monitor-edit-profile": () => openMonitorProfile(),
    "monitor-signout": async () => { if (!confirm("Sign out of Barry Monitor? Activity will be linked to this Mac's username until you sign in again.")) return; ui.monitor = await bridge.call("monitorSignOut", {}); refreshMonitorUI(); },
    "monitor-save": async el => {
      const v = k => { const i = $(`[data-mon="${k}"]`); return i ? i.value.trim() : null; };
      const org = v("org") ?? (ui.monitor && ui.monitor.orgCode) ?? "", user = v("user") ?? (ui.monitor && ui.monitor.username) ?? "", hub = v("hub") ?? (ui.monitor && ui.monitor.hubUrl) ?? "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(org)) { toast("The company code looks like xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"); return; }
      if (!user) { toast("Add your work email or username"); return; }
      ui.monitor = await bridge.call("monitorSetup", { orgCode: org, username: user, hubUrl: hub });
      if (el.dataset.intro) { startMonitorSso(); } else refreshMonitorUI();
    },
    "monitor-toggle": async () => { ui.monitor = await bridge.call("monitorSetEnabled", { enabled: !(ui.monitor && ui.monitor.enabled) }); refreshMonitorUI(); },
    "monitor-pause": async el => { ui.monitor = await bridge.call("monitorPause", { minutes: +el.dataset.min }); refreshMonitorUI(); toast(+el.dataset.min ? "Paused for 1 hour" : "Recording again"); },
    "monitor-allow-ax": () => bridge.call("monitorAllowAccessibility", {}),
    "monitor-open-log": () => bridge.call("monitorOpenLog", {}),
    "pane-open": el => { if (ui.pane && ui.pane.key === el.dataset.key) closePane(); else { ui.paneSheet = 0; openPane(el.dataset.key); } },
    "pane-close": () => closePane(),
    "pane-view": el => { if (ui.pane) { ui.pane.view = el.dataset.v; renderPane(); } },
    "pane-sheet": el => { ui.paneSheet = +el.dataset.i; renderPane(); },
    "pane-copy": () => { const f = ui.pane && fileStore.get(ui.pane.key); if (f) { bridge.call("copy", { text: f.raw }); toast("Copied"); } },
    "pane-ver": el => {
      const f = ui.pane && fileStore.get(ui.pane.key), chat = currentChat(); if (!f || !chat) return;
      const vers = fileVersions(chat, f.name), i = vers.findIndex(v => v.key === ui.pane.key) + +el.dataset.dir;
      if (vers[i]) { ui.pane.key = vers[i].key; renderPane(); refreshFileCards(); }
    },
    "att-preview": el => {
      let key = el.dataset.key;
      if (key.startsWith("catt:")) {
        const list = el.dataset.scope === "preview" ? ui.previewAttachments : ui.attachments, a = list[+el.dataset.i]; if (!a) return;
        fileStore.set(key, { name: a.name, ext: (a.name.split(".").pop() || "txt").toLowerCase(), raw: a.text || "", attachment: true, chatId: ui.chatId });
      }
      if (ui.pane && ui.pane.key === key) closePane(); else { ui.paneSheet = 0; openPane(key); }
    },
    "open-path": el => bridge.call("openPath", { path: el.dataset.path }),
    "reveal-path": el => bridge.call("openPath", { path: el.dataset.path, reveal: true }),
    "feed-settings": () => openSettings("feed"),
    "feed-sample": () => { S.feed.snapshot = sampleFeed(); S.feed.briefing = null; save(); render(); toast("Showing sample data"); },
    "feed-sync": () => syncFeed(),
    "save-feed": async () => {
      S.feed.url = ($('[data-feed="url"]').value || "").trim();
      const tok = ($('[data-key-input="feed"]').value || "").trim();
      if (tok) await bridge.call("setKey", { provider: "feed", key: tok });
      if (S.feed.snapshot && S.feed.snapshot.source === "sample") S.feed.snapshot = null;
      save(); closeModal(); ui.view = "mywork"; render(); syncFeed();
    },
    "feed-person": el => { S.feed.employeeId = el.dataset.id; S.feed.employeeName = el.dataset.name; save(); closeModal(); syncFeed(); },
    "feed-reset-person": () => { S.feed.employeeId = null; S.feed.employeeName = ""; save(); closeModal(); syncFeed(); },
    "mw-ask": el => askMyWork(el.dataset.text || ($('[data-input="mw-ask"]') || {}).value),
    "mw-briefing": () => writeBriefing(),
    "mw-tab": el => { ui.mwTab = el.dataset.tab; renderMain(); const m = $("#main .page"); if (m) { const t = $(".mw-tabs"); if (t && t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: "start" }); } },
    "mw-build": el => buildPersonalModel(el.dataset.t),
    "mw-process": el => {
      const p = (feedSnapshot().processes || [])[+el.dataset.i]; if (!p) return;
      const steps = p.steps && p.steps.length ? p.steps : [p.name];
      const spec = { title: p.name, nodes: steps.map((st, i) => ({ id: String(i + 1), label: st, kind: i === 0 ? "trigger" : i === steps.length - 1 ? "end" : "action" })), edges: steps.slice(1).map((_, i) => ({ from: String(i + 1), to: String(i + 2) })) };
      const key = `mw-proc:${el.dataset.i}`; vizSpecs.set(key, { lang: "barry-workflow", spec }); expandViz(key);
    },
    "mw-opp": el => { const o = (feedSnapshot().opportunities || [])[+el.dataset.i]; if (!o) return; ui.view = "chat"; ui.chatId = null; ui.draftFeed = true; render(); sendMain(`Build me an agent that takes over this work I do: ${o.title}.${o.evidence ? " Evidence from my Barry Feed: " + o.evidence : ""}`); },
    "viz-expand": el => expandViz(el.dataset.key),
    "viz-copy": el => { const v = vizSpecs.get(el.dataset.key); if (v) { bridge.call("copy", { text: JSON.stringify(v.spec, null, 2) }); toast("Data copied"); } },
    "viz-agent": el => {
      const v = vizSpecs.get(el.dataset.key); if (!v) return;
      const steps = v.spec.nodes.map((n, i) => `${i + 1}. ${n.label}${n.detail ? " — " + n.detail : ""}`).join("\n");
      sendMain(`Build me an agent that runs this workflow: ${v.spec.title || "the workflow above"}.\n\n${steps}`);
    },
    "toggle-thought": el => {
      const id = el.dataset.id; ui.openThoughts.has(id) ? ui.openThoughts.delete(id) : ui.openThoughts.add(id);
      el.closest(".thought").classList.toggle("open");
    },
    "send": el => el.dataset.scope === "preview" ? sendPreview() : sendMain(),
    "stop": el => stopStream(el.dataset.scope),
    "suggest": el => sendMain(el.dataset.text),
    "picks-refresh": () => { if (S.picks) S.picks.at = 0; refreshPicks(); },
    "preview-starter": el => sendPreview(el.dataset.text),
    "preview-reset": () => { if (ui.preview.requestId) bridge.call("cancel", { requestId: ui.preview.requestId }); ui.preview = { agentId: ui.agentId, messages: [], requestId: null }; renderPreview(); },
    "attach": el => pickFiles(el.dataset.scope),
    "remove-att": el => { const list = el.dataset.scope === "preview" ? ui.previewAttachments : ui.attachments; list.splice(+el.dataset.i, 1); el.dataset.scope === "preview" ? renderPreview() : refreshComposer(); },
    "copy-code": el => { const code = el.closest(".code").querySelector("pre").innerText; bridge.call("copy", { text: code }); el.innerHTML = `${icon("check")}Copied`; setTimeout(() => { el.innerHTML = `${icon("copy")}Copy`; }, 1400); },
    "copy-msg": el => {
      const list = el.dataset.scope === "preview" ? ui.preview.messages : (currentChat() || { messages: [] }).messages;
      const m = list.find(x => x.id === el.dataset.id); if (m) { bridge.call("copy", { text: m.content }); toast("Copied to clipboard"); }
    },
    "regen": () => regenerate(currentChat()),
    "switch-model": el => {
      const chat = currentChat(); if (!chat) return;
      chat.model = { provider: el.dataset.provider, id: el.dataset.model };
      regenerate(chat);
    },
    "form-submit": el => {
      const scope = el.dataset.scope; const box = el.closest(".form-run");
      const a = scope === "preview" ? agentById(ui.agentId) : agentById(currentChat() ? currentChat().agentId : ui.draftAgentId);
      if (!a) return;
      const parts = a.formFields.map((f, i) => { const v = ($(`[data-ff="${i}"]`, box) || {}).value || ""; return v.trim() ? `**${f.label}**\n${v.trim()}` : ""; }).filter(Boolean);
      if (!parts.length) { toast("Fill in at least one field"); return; }
      scope === "preview" ? sendPreview(parts.join("\n\n")) : sendMain(parts.join("\n\n"));
    },
    "open-agent": el => openAgent(el.dataset.id),
    "run-agent": el => runAgent(el.dataset.id),
    "agents-tab": el => { ui.agentsTab = el.dataset.tab; ui.agentCats.clear(); ui.view = "agents"; render(); },
    "agent-cat": el => { const c = el.dataset.cat; ui.agentCats.has(c) ? ui.agentCats.delete(c) : ui.agentCats.add(c); renderMain(); },
    "create-agent": () => {
      const a = newAgent({ name: "Untitled agent", icon: "🤖", description: "", instructions: "Persona: You are …\n\nTask: …\n\nSteps:\n1. …\n\nFormat: …\n\nGuardrails: …", category: "Productivity" }, { source: "user" });
      S.agents.unshift(a); save(); openAgent(a.id);
      setTimeout(() => { const n = $('[data-field="name"]'); if (n) { n.focus(); n.select(); } }, 30);
    },
    "build-ai": openBuildWithAI,
    "build-go": runBuildWithAI,
    "copy-agent": el => {
      const src = agentById(el.dataset.id); if (!src) return;
      const a = newAgent(src, { source: "bank-copy", knowledge: (src.knowledge || []).slice(), model: src.model || null });
      S.agents.unshift(a); save(); toast(`${a.icon} ${a.name} added to your agents`); openAgent(a.id);
    },
    "delete-agent": () => {
      const a = editableAgent(); if (!a || !confirm(`Delete “${a.name}”? This can't be undone.`)) return;
      S.agents = S.agents.filter(x => x.id !== a.id); S.recentAgents = S.recentAgents.filter(x => x !== a.id); save();
      ui.view = "agents"; render(); toast("Agent deleted");
    },
    "toggle-bank": () => { const a = editableAgent(); if (!a) return; a.inBank = !a.inBank; touchAgent(a); renderEditorKeep(); toast(a.inBank ? "Shared to the Company bank" : "Removed from the Company bank"); },
    "emoji-pick": el => { if ($(".emoji-pop")) closeMenus(); else emojiPicker(el); },
    "emoji-set": el => { const a = editableAgent(); if (!a) return; a.icon = el.dataset.emoji; touchAgent(a); closeMenus(); renderEditorKeep(); },
    "expand-instr": openInstructionsEditor,
    "close-modal-rerender": () => { closeModal(); if (ui.view === "agent") renderEditorKeep(); },
    "set-input": el => { const a = editableAgent(); if (!a) return; a.inputType = el.dataset.type; if (a.inputType === "form" && !(a.formFields || []).length) a.formFields = [{ id: uid(), label: "Details", placeholder: "", multiline: true }]; touchAgent(a); renderEditorKeep(); },
    "add-field": () => { const a = editableAgent(); if (!a) return; a.formFields = a.formFields || []; a.formFields.push({ id: uid(), label: "New field", placeholder: "", multiline: false }); touchAgent(a); renderEditorKeep(); },
    "del-field": el => { const a = editableAgent(); if (!a) return; a.formFields.splice(+el.dataset.i, 1); touchAgent(a); renderEditorKeep(); },
    "attach-knowledge": () => pickFiles("knowledge"),
    "del-knowledge": el => { const a = editableAgent(); if (!a) return; a.knowledge.splice(+el.dataset.i, 1); touchAgent(a); renderEditorKeep(); },
    "toggle-cap": el => { const a = editableAgent(); if (!a) return; a.integrations = a.integrations || []; const id = el.dataset.cap; a.integrations = a.integrations.includes(id) ? a.integrations.filter(x => x !== id) : [...a.integrations, id]; touchAgent(a); el.classList.toggle("on"); },
    "add-starter": () => { const a = editableAgent(); if (!a) return; a.starters = a.starters || []; a.starters.push(""); touchAgent(a); renderEditorKeep(); const ins = $$("[data-starter]"); if (ins.length) ins[ins.length - 1].focus(); },
    "del-starter": el => { const a = editableAgent(); if (!a) return; a.starters.splice(+el.dataset.i, 1); touchAgent(a); renderEditorKeep(); },
    "int-cat": el => { ui.intCat = el.dataset.cat; renderMain(); },
    "int-detail": el => openIntegrationDetail(el.dataset.id),
    "int-request": el => {
      const id = el.dataset.id; S.requested[id] = !S.requested[id]; save();
      toast(S.requested[id] ? "Requested — thanks, this helps us prioritise" : "Request removed");
      if (el.dataset.refreshModal) openIntegrationDetail(id);
      if (ui.view === "integrations") { const p = $(".page"); const st = p ? p.scrollTop : 0; renderMain(); const p2 = $(".page"); if (p2) p2.scrollTop = st; }
    },
    "add-custom": openAddCustom,
    "save-custom": () => {
      const name = ($("#ci-name") || {}).value || "";
      if (!name.trim()) { toast("Give it a name"); return; }
      S.customIntegrations.push({ id: uid(), name: name.trim(), kind: $("#ci-kind").value, url: $("#ci-url").value.trim(), notes: $("#ci-notes").value.trim(), createdAt: nowISO() });
      save(); closeModal(); ui.intCat = "All"; renderMain(); toast("Custom integration saved");
    },
    "del-custom": el => { S.customIntegrations = S.customIntegrations.filter(c => c.id !== el.dataset.id); save(); renderMain(); },
    "close-modal": () => { closeModal(); if (ui.view === "integrations") renderMain(); },
    "remove-key": async el => {
      const p = el.dataset.provider; if (!confirm(`Remove your ${PROV[p].name} key from this Mac's Keychain?`)) return;
      await bridge.call("setKey", { provider: p, key: "" }); toast(`${PROV[p].name} key removed`); await loadModels(); openSettings();
    },
    "cw-edit": () => { closeMenus(); openCwSetup(); },
    "cw-setup-close": () => { ui.cwSetup = false; renderKeepPage(); },
    "cw-save": async () => {
      const v = k => (($(`[data-cw="${k}"]`) || {}).value || "").trim();
      const region = v("region"), site = region === "custom" ? v("site") : region;
      if (!site) { toast("Enter your ConnectWise server address"); return; }
      const fields = { site, company: v("company"), client_id: v("client_id") };
      if (v("public_key")) fields.public_key = v("public_key");
      if (v("private_key")) fields.private_key = v("private_key");
      const out = $('[data-test-out="cw"]'); if (out) { out.className = "test-out"; out.textContent = "Checking with ConnectWise…"; }
      let r; try { r = await bridge.call("cwSave", { fields }); } catch (e) { r = { ok: false, message: String(e) }; }
      if (r && r.ok) {
        S.connectors.connectwise = { connected: true, enabled: true, tools: r.tools || [], account: r.account || "", connectedAt: nowISO() };
        ui.cwSetup = false; save(); renderSide(); toast(`ConnectWise connected · ${r.account || ""}`); renderKeepPage();
      } else if (out) { out.className = "test-out bad"; out.textContent = "✗ " + ((r && r.message) || "Couldn't connect"); }
    },
    "cw-forget": async () => {
      if (!confirm("Disconnect ConnectWise? Barry will remove its API keys from this Mac.")) return;
      await bridge.call("cwClear", {}); delete S.connectors.connectwise; ui.cwSetup = false; save(); renderSide(); toast("ConnectWise disconnected"); renderKeepPage();
    },
    "save-key": async el => {
      const p = el.dataset.provider; const inp = $(`[data-key-input="${p}"]`); const key = (inp.value || "").trim();
      if (!key) { toast("Paste a key first"); return; }
      await bridge.call("setKey", { provider: p, key }); inp.value = "";
      toast(`${PROV[p].name} key saved to Keychain`);
      await loadModels(); openSettings();
    },
    "save-barry": async () => {
      S.settings.barryBaseUrl = ($('[data-barry="url"]').value || "").trim();
      S.settings.barryModel = ($('[data-barry="model"]').value || "").trim() || "barry-company";
      const k = ($('[data-key-input="barry"]').value || "").trim();
      if (k) await bridge.call("setKey", { provider: "barry", key: k });
      save(); await checkBarry(); renderSide(); openSettings();
      toast(ui.barryLive ? "Barry Ember is live" : S.settings.barryBaseUrl ? "Saved — endpoint not reachable yet" : "Saved");
    },
    "test-provider": el => testProvider(el.dataset.provider),
    "delete-all-chats": () => {
      if (!confirm(`Delete all ${S.chats.length} chats? This can't be undone.`)) return;
      S.chats = []; ui.chatId = null; save(); closeModal(); render(); toast("All chats deleted");
    },
    "search-open": el => openChat(el.dataset.id),
    "search-agent": el => openAgent(el.dataset.id),
  };

  // Drag the line between the task details and the task list in a call.
  const bcSplitClamp = (info, h) => { const col = info.parentElement.clientHeight; return Math.round(Math.max(120, Math.min(col - 140, h))); };
  document.addEventListener("mousedown", e => {
    const bar = e.target.closest("[data-bc-split]"); if (!bar) return;
    e.preventDefault();
    const info = $("#bc-info"), y0 = e.clientY, h0 = info.getBoundingClientRect().height;
    document.body.classList.add("row-resizing");
    const move = ev => { info.style.flexBasis = bcSplitClamp(info, h0 + ev.clientY - y0) + "px"; };
    const up = () => { document.body.classList.remove("row-resizing"); document.removeEventListener("mousemove", move); document.removeEventListener("mouseup", up); S.bcSplit = parseInt(info.style.flexBasis) || 0; save(); };
    document.addEventListener("mousemove", move); document.addEventListener("mouseup", up);
  });
  document.addEventListener("keydown", e => {
    const bar = e.target.closest && e.target.closest("[data-bc-split]"); if (!bar || !["ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault(); const info = $("#bc-info");
    info.style.flexBasis = bcSplitClamp(info, info.getBoundingClientRect().height + (e.key === "ArrowUp" ? -24 : 24)) + "px";
    S.bcSplit = parseInt(info.style.flexBasis) || 0; save();
  });
  document.addEventListener("dblclick", e => { if (!e.target.closest("[data-bc-split]")) return; const info = $("#bc-info"); info.style.flexBasis = ""; S.bcSplit = 0; save(); });

  // Drag the preview panel's left edge to resize it.
  document.addEventListener("mousedown", e => {
    if (!e.target.closest("[data-pane-resize]")) return;
    e.preventDefault();
    const app = $("#app"); app.classList.add("resizing");
    const move = ev => { const w = Math.max(340, Math.min(window.innerWidth - 480, window.innerWidth - ev.clientX)); app.style.setProperty("--pane-w", w + "px"); };
    const up = () => { app.classList.remove("resizing"); document.removeEventListener("mousemove", move); document.removeEventListener("mouseup", up); S.paneW = app.style.getPropertyValue("--pane-w"); save(); };
    document.addEventListener("mousemove", move); document.addEventListener("mouseup", up);
  });
  document.addEventListener("click", e => {
    const link = e.target.closest("a[data-href]");
    if (link) { e.preventDefault(); bridge.call("openExternal", { url: link.dataset.href }); return; }
    if (e.target.matches("[data-backdrop]")) { closeModal(); if (ui.view === "agent") renderEditorKeep(); return; }
    const el = e.target.closest("[data-action]");
    if (!el) { if (!e.target.closest("[data-menu]")) closeMenus(); return; }
    if (!el.closest("[data-menu]") && !["mp-toggle", "emoji-pick", "chat-menu"].includes(el.dataset.action)) closeMenus();
    const fn = A[el.dataset.action];
    if (fn) { e.preventDefault(); e.stopPropagation(); fn(el, e); }
  });

  // ───────────────────────── events: input
  document.addEventListener("input", e => {
    const t = e.target;
    if (t.dataset.composer) { autosize(t); if (t.dataset.composer === "main") { ui.draftText = t.value; updateSlash(t); } else ui.previewText = t.value; return; }
    if (t.dataset.input === "conn-query") { ui.connectorQuery = t.value; const r = $("#conn-results"); if (r) r.innerHTML = connResults(); return; }
    if (t.dataset.input === "prompt-query") { ui.promptQuery = t.value; const r = $("#prompt-results"); if (r) r.innerHTML = promptResults(); return; }
    if (t.classList.contains("autosize")) autosize(t);
    const inp = t.dataset.input;
    if (inp === "agent-query") { ui.agentQuery = t.value; const r = $("#agent-results"); if (r) r.innerHTML = agentResults(); return; }
    if (inp === "search") { $("#search-results").innerHTML = searchResults(t.value); return; }
    if (inp === "mp-search") {
      const q = t.value.toLowerCase().trim();
      $$(".mp-fly .mp-item").forEach(it => it.classList.toggle("hidden", !!q && !it.dataset.search.includes(q)));
      $$(".mp-fly .mp-group").forEach(g => { let n = g.nextElementSibling, any = false; while (n && !n.classList.contains("mp-group")) { if (!n.classList.contains("hidden")) any = true; n = n.nextElementSibling; } g.classList.toggle("hidden", !any); });
      return;
    }
    const a = editableAgent();
    if (!a || ui.view !== "agent") return;
    if (t.dataset.field && t.dataset.field !== "model" && t.dataset.field !== "category") {
      a[t.dataset.field] = t.value; touchAgent(a);
      if (t.dataset.field === "name") {
        const label = t.value || "Untitled agent";
        const c = $("#crumb-name"); if (c) c.textContent = label;
        const h = $(".p-hero h2"); if (h) h.textContent = label;
        const pt = $("#preview-title"); if (pt) pt.textContent = `Preview: ${label}`;
      }
      if (t.dataset.field === "description") { const p = $(".p-hero p"); if (p) p.textContent = t.value || "Describe your agent on the left and try it here."; }
      if (t.closest(".modal")) { const main = $('.ed-form [data-field="instructions"]'); if (main) main.value = t.value; }
    } else if (t.dataset.ffedit != null && t.type !== "checkbox") {
      a.formFields[+t.dataset.ffedit][t.dataset.key] = t.value; touchAgent(a);
    } else if (t.dataset.starter != null) {
      a.starters[+t.dataset.starter] = t.value; touchAgent(a);
    }
  });
  document.addEventListener("change", e => {
    if (e.target.matches('[data-cw="region"]')) { const f = $("[data-cw-custom]"); if (f) f.classList.toggle("hidden", e.target.value !== "custom"); }
    const t = e.target;
    if (t.dataset.input === "mcp-auth") { const f = $("#mcp-token-field"); if (f) f.classList.toggle("hidden", t.value !== "token"); const adv = $("#mcp-adv"); if (adv) adv.classList.toggle("hidden", t.value !== "oauth"); return; }
    if (t.dataset.input === "mcp-ack") { const b = $("#mcp-create"); if (b) b.disabled = !t.checked; return; }
    if (t.dataset.input === "conn-enabled") { const st = S.connectors[t.dataset.id]; if (st) { st.enabled = t.checked; save(); } return; }
    if (t.dataset.input === "default-model") { const [p, ...rest] = t.value.split("|"); S.settings.defaultModel = { provider: p, id: rest.join("|") }; save(); toast("Default model updated"); return; }
    const a = editableAgent(); if (!a || ui.view !== "agent") return;
    if (t.dataset.field === "model") { if (!t.value) a.model = null; else { const [p, ...rest] = t.value.split("|"); a.model = { provider: p, id: rest.join("|") }; } touchAgent(a); renderPreview(); }
    else if (t.dataset.field === "category") { a.category = t.value; touchAgent(a); }
    else if (t.dataset.ffedit != null && t.type === "checkbox") { a.formFields[+t.dataset.ffedit].multiline = t.checked; touchAgent(a); renderPreview(); }
    else if (t.dataset.starter != null || t.dataset.ffedit != null) renderPreview();
  });

  // ───────────────────────── events: keyboard
  // Model menu: hovering a ›-row opens its submenu, hovering a plain row closes it; 1–9 pick models.
  document.addEventListener("mouseover", e => {
    const menu = e.target.closest && e.target.closest(".mp-menu.mp2"); if (!menu) return;
    const row = e.target.closest(".mp-row"); if (!row) return;
    if (row.classList.contains("sub")) openModelSub(menu.dataset.scope, row.dataset.sub);
    else { const host = menu.closest(".mp"); const f = host && $(".mp-fly", host); if (f) { f.remove(); $$(".mp-row.sub", menu).forEach(r => r.classList.remove("open")); } }
  });
  document.addEventListener("keydown", e => {
    const menu = $(".mp-menu.mp2");
    if (menu && /^[1-9]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.dataset.input === "mp-search")) {
      const r = $(`.mp-row[data-key="${e.key}"]`, menu); if (r) { e.preventDefault(); r.click(); return; }
    }
  });
  document.addEventListener("keydown", e => {
    const t = e.target;
    if (t.dataset && t.dataset.composer === "main" && ui.slash && ui.slash.list.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); ui.slash.idx = (ui.slash.idx + (e.key === "ArrowDown" ? 1 : -1) + ui.slash.list.length) % ui.slash.list.length; updateSlash(t); return; }
      if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); insertPrompt(ui.slash.list[ui.slash.idx].id); return; }
      if (e.key === "Escape") { e.preventDefault(); closeSlash(); return; }
    }
    if (e.key === "Enter" && t.dataset && t.dataset.input === "mw-ask") { askMyWork(t.value); return; }
    if (t.dataset && t.dataset.composer && e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault(); t.dataset.composer === "preview" ? sendPreview() : sendMain(); return;
    }
    if (e.key === "Enter" && t.dataset && t.dataset.input === "rename") { A["rename-save"]({ dataset: { id: t.dataset.id } }); return; }
    if (e.key === "Enter" && t.dataset && t.dataset.input === "search") { const first = $("#search-results .sr"); if (first) first.click(); return; }
    if (e.key === "Enter" && t.dataset && t.dataset.input === "mp-search") { const first = $(".mp-fly .mp-item:not(.hidden)"); if (first) first.click(); return; }
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && t.id === "build-desc") { runBuildWithAI(); return; }
    if (e.key === "Escape") {
      if ($("[data-menu]")) { closeMenus(); return; }
      if ($("#layer").innerHTML) { closeModal(); if (ui.view === "agent") renderEditorKeep(); return; }
      if (isStreaming(currentChat())) stopStream("main");
      return;
    }
    if (!NATIVE && (e.metaKey || e.ctrlKey)) {
      if (e.key === "k") { e.preventDefault(); openSearch(); }
      else if (e.key === "n") { e.preventDefault(); newChat(); }
      else if (e.key === ",") { e.preventDefault(); openSettings(); }
    }
    if ((e.key === "Enter" || e.key === " ") && t.getAttribute && t.getAttribute("role") === "button" && t.dataset.action) { e.preventDefault(); t.click(); }
  });

  // ───────────────────────── drag & drop (files never navigate the window)
  document.addEventListener("dragover", e => {
    e.preventDefault();
    $$("[data-drop]").forEach(z => z.classList.toggle(z.dataset.drop === "knowledge" ? "over" : "drag", z.contains(e.target)));
  });
  document.addEventListener("dragleave", e => { if (!e.relatedTarget) $$("[data-drop]").forEach(z => z.classList.remove("over", "drag")); });
  document.addEventListener("drop", e => {
    e.preventDefault();
    $$("[data-drop]").forEach(z => z.classList.remove("over", "drag"));
    const files = [...((e.dataTransfer && e.dataTransfer.files) || [])];
    if (!files.length) return;
    const zone = e.target.closest && e.target.closest("[data-drop]");
    if (ui.view === "barry-call" && ag) {
      const card = e.target.closest && e.target.closest(".bm-card[id^='up-']");
      if (card && files[0]) bcFileFor(card.id.slice(3), { name: files[0].name, size: files[0].size });
      return;
    }
    if (ui.view === "tasks") { // a file dropped on a task's upload box
      const box = e.target.closest && e.target.closest("[data-task-drop]");
      if (box) { ui.taskFiles[box.dataset.taskDrop] = files.slice(0, 1).map(f => ({ name: f.name, size: f.size })); delete ui.taskSaveAs[box.dataset.taskDrop]; renderMain(); }
      return;
    }
    if (zone && zone.dataset.drop === "knowledge") addFiles("knowledge", files);
    else if (zone && zone.dataset.scope === "preview") addFiles("preview", files);
    else if (ui.view === "agent" && editableAgent()) addFiles("knowledge", files);
    else if (ui.view === "chat") addFiles("main", files);
  });

  // ───────────────────────── scroll intent: scrolling up stops following the reply
  document.addEventListener("wheel", e => {
    const t = e.target.closest && e.target.closest("#thread, #pthread");
    if (t && e.deltaY < -1) { follow[t.id] = false; t._prog = false; updateJump(); }
  }, { passive: true });
  document.addEventListener("scroll", e => {
    const t = e.target;
    if (!t || (t.id !== "thread" && t.id !== "pthread") || t._prog) return;
    const d = distBottom(t);
    if (d < 6) follow[t.id] = true; else if (d > 48) follow[t.id] = false;
    updateJump();
  }, true);

  // ═════════════════════════ Tasks — when Barry needs your help
  // Barry raises a task when it can't learn something from observed work alone: upload a document it saw
  // you fill in, answer a few questions, or explain a step. Answers go to your company's knowledge base,
  // the process's knowledge map and its simulation. In this demo tasks are shared with the dashboard
  // through localStorage "barry.tasks.v1"; in production they come from the Barry API.
  const TASK_KEY = "barry.tasks.v1";
  const TKIND = { upload: ["Upload a document", "upload"], question: ["Answer a few questions", "help"], context: ["Explain how you work", "file"], call: ["Call with Barry", "phone"] };
  const taskStore = () => {
    let t; try { t = JSON.parse(localStorage.getItem(TASK_KEY)); } catch { t = null; }
    if (!t || !Array.isArray(t.tasks)) t = { tasks: [], seen: [], auto: true };
    const have = new Set(t.tasks.map(x => x.id).concat(t.removed || [])), add = (D.TASKS || []).filter(x => !have.has(x.id));
    let fill = false; (D.TASKS || []).forEach(seed => { const x = t.tasks.find(y => y.id === seed.id); if (x && !x.tools && seed.tools) { x.tools = seed.tools; fill = true; } });
    if (add.length || fill || !localStorage.getItem(TASK_KEY)) { t.tasks = JSON.parse(JSON.stringify(add)).concat(t.tasks); localStorage.setItem(TASK_KEY, JSON.stringify(t)); }
    return t;
  };
  const taskSave = (t) => { try { localStorage.setItem(TASK_KEY, JSON.stringify(t)); } catch { /* private mode */ } };
  const tasksOpen = () => taskStore().tasks.filter(t => t.status === "open");
  ui.tasksTab = "todo"; ui.taskFiles = {}; ui.taskSaveAs = {};
  const nowLabel = () => { const d = new Date(); return `today ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
  const kb = n => (n ? `${Math.max(1, Math.round(n / 1024))} KB` : "");
  const extOf = n => (String(n).match(/\.[a-z0-9]+$/i) || [""])[0];

  function callCard(t) {
    return `<article class="tk-card call-special" id="task-${t.id}">
      <div class="cs-stage"><div class="orb cs-orb" data-orb="thinking" aria-hidden="true"></div>
        <button class="cs-play" data-action="task-call" data-id="${t.id}" aria-label="Start the call with Barry">${icon("play")}</button>
        <span class="cs-hint">${t.scheduled ? `Booked for ${esc(t.scheduled)}` : "Select to talk to Barry"}</span></div>
      <div class="cs-body">
        <div class="cs-eyebrow"><span>${icon("phone")}Call with Barry · ${t.duration || 15} min</span><span class="tk-due">${icon("clock")}Due ${esc(t.due)}</span></div>
        <h3>${esc(t.title)}</h3>
        <p class="tk-why">${esc(t.why)}</p>${t.source === "You" || t.cadence ? `<span class="tk-from">${t.source === "You" ? "Sent by your admin" : ""}${t.source === "You" && t.cadence ? " · " : ""}${t.cadence ? `Repeats ${esc(t.cadence)}` : ""}</span>` : ""}
        <div class="cs-agenda"><small>Barry will ask</small>${(t.questions || []).map((q, i) => `<div class="cs-q"><i>${i + 1}</i><span>${esc(q)}</span></div>`).join("")}</div>
        <div class="cs-foot">
          <button class="btn primary cs-go" data-action="task-call" data-id="${t.id}">${icon("phone")}Start call now</button>
          ${t.scheduled ? "" : `<span class="cs-or">or</span>${(t.slots || []).filter(x => x !== "Now").map(x => `<button class="cs-slot" data-action="task-slot" data-id="${t.id}" data-slot="${esc(x)}">${esc(x)}</button>`).join("")}`}
          <span class="grow"></span><button class="btn ghost" data-action="task-decline" data-id="${t.id}">Not something I do</button></div>
        <p class="cs-note">${icon("info")}A Barry agent asks the questions out loud and you answer in your own words. ${esc(t.procName)} · goes to ${(t.feeds || []).map(esc).join(" · ")}.</p>
      </div></article>`;
  }
  function taskCard(t) {
    if (t.kind === "call" && t.status === "open") return callCard(t);
    const [label, ic] = TKIND[t.kind] || TKIND.question, done = t.status !== "open", a = t.answer || {};
    const file = (ui.taskFiles[t.id] || [])[0];
    const body = done ? `<div class="tk-done">${icon("check")}<div><b>${t.status === "done" ? `Sent ${esc(a.at || "")}${a.via ? ` · with ${esc(a.via)}` : ""}` : "You said this isn't for you"}</b><span>${t.status === "done" ? esc(t.result || `Going to: ${(t.feeds || []).join(", ")}`) : esc(a.reason || "")}</span>
        ${a.transcript ? `<span class="tk-filechip">${icon("phone")}${esc(a.text || "Call")} · ${a.transcript.filter(x => x[0] === "you").length} answers</span>` : ""}
        ${a.files && a.files.length ? `<span class="tk-filechip">${icon("file")}${esc(a.files[0].name)}</span>` : ""}</div></div>`
      : t.kind === "upload" ? `<div class="tk-up">
          <div class="tk-want">${icon("file")}<div><small>Barry is asking for</small><b>${esc(t.doc)}</b></div></div>
          ${file ? `<div class="tk-picked"><span class="tk-filechip">${icon("check")}${esc(file.name)}${file.size ? ` · ${kb(file.size)}` : ""}</span><button class="btn ghost" data-action="task-pick" data-id="${t.id}">Choose another</button></div>
            <label class="tk-saveas"><span>Save as</span><input class="input" data-input="task-saveas" data-id="${t.id}" value="${esc(ui.taskSaveAs[t.id] || (t.doc ? t.doc.replace(/\.[a-z0-9]+$/i, "") + extOf(file.name) : file.name))}"></label>`
          : `<button class="tk-drop" data-action="task-pick" data-id="${t.id}" data-task-drop="${t.id}">${icon("upload")}<b>Choose the file</b><span>or drop it here · Word, Excel, PDF</span></button>`}</div>`
      : t.kind === "call" ? `<div class="tk-call">
          <div class="tk-agenda"><small>Barry will ask about</small><ol>${(t.questions || []).map(q => `<li>${esc(q)}</li>`).join("")}</ol></div>
          <div class="tk-slots"><span>${icon("clock")}About ${t.duration || 15} minutes${t.scheduled ? ` · booked for <b>${esc(t.scheduled)}</b>` : ""}</span>
            ${t.scheduled ? "" : `<span class="tk-slot-pick">${(t.slots || []).filter(x => x !== "Now").map(x => `<button class="btn ghost" data-action="task-slot" data-id="${t.id}" data-slot="${esc(x)}">${esc(x)}</button>`).join("")}</span>`}</div></div>`
      : t.kind === "question" ? `<ol class="tk-qs">${(t.questions || []).map((q, i) => `<li><label>${esc(q)}</label><textarea class="input autosize" rows="2" data-input="task-a" data-id="${t.id}" data-i="${i}" placeholder="Your answer">${esc(((ui.taskDraft || {})[t.id] || [])[i] || "")}</textarea></li>`).join("")}</ol>`
      : `<p class="tk-prompt">${esc(t.prompt || "")}</p><textarea class="input autosize" rows="4" data-input="task-a" data-id="${t.id}" data-i="0" placeholder="In your own words">${esc(((ui.taskDraft || {})[t.id] || [])[0] || "")}</textarea>`;
    return `<article class="tk-card${done ? " done" : ""}" id="task-${t.id}">
      <div class="tk-top">${taskGlyph(t.kind)}<div class="tk-meta"><span>${label}</span><span>${esc(t.procName || "")}${t.step ? ` · ${esc(t.step)}` : ""}</span></div>${done ? "" : `<span class="tk-due">${icon("clock")}Due ${esc(t.due)}</span>`}</div>
      <h3>${esc(t.title)}</h3>
      <p class="tk-why">${esc(t.why)}</p>${t.source === "You" || t.cadence ? `<span class="tk-from">${t.source === "You" ? "Sent by your admin" : ""}${t.source === "You" && t.cadence ? " · " : ""}${t.cadence ? `Repeats ${esc(t.cadence)}` : ""}</span>` : ""}
      ${body}
      ${done ? "" : `<div class="tk-foot"><span class="tk-goes">${icon("share")}Goes to ${(t.feeds || []).map(esc).join(" · ")}</span><span class="grow"></span>
        <button class="btn ghost" data-action="task-decline" data-id="${t.id}">Not something I do</button>
        ${t.kind !== "call" ? `<button class="btn" data-action="task-agent" data-id="${t.id}">${icon("phone")}Do it with Barry</button>` : ""}
        ${t.kind === "call" ? `<button class="btn primary" data-action="task-call" data-id="${t.id}">${icon("phone")}Start call now</button>` : `<button class="btn primary" data-action="task-send" data-id="${t.id}">${t.kind === "upload" ? "Upload" : "Send"}</button>`}</div>`}
    </article>`;
  }
  function viewTasks() {
    const all = taskStore().tasks, open = all.filter(t => t.status === "open"), done = all.filter(t => t.status !== "open");
    const list = ui.tasksTab === "done" ? done : open;
    return `<div class="topbar">${expandBtn()}<span class="grow"></span></div>
      <div class="page"><div class="page-inner tk-page">
        <h1 class="headline">Tasks.<span>Barry needs your help to learn how the work really gets done.</span></h1>
        <div class="page-actions"><div class="tabs">
          <button class="${ui.tasksTab === "todo" ? "on" : ""}" data-action="tasks-tab" data-tab="todo">${icon("tasks")}To do <small>${open.length}</small></button>
          <button class="${ui.tasksTab === "done" ? "on" : ""}" data-action="tasks-tab" data-tab="done">${icon("check")}Done <small>${done.length}</small></button></div></div>
        <p class="tk-note">${icon("info")}Barry asks because it saw you do this work. What you send goes to your company's knowledge base, so agents and colleagues can follow it. It's never used to score you.</p>
        <div class="tk-grid">${list.length ? list.map(taskCard).join("") : `<div class="tk-empty">${icon("check")}<b>${ui.tasksTab === "done" ? "Nothing sent yet" : "You're all caught up"}</b><span>${ui.tasksTab === "done" ? "Tasks you complete appear here." : "Barry will let you know when it needs your help."}</span></div>`}</div>
      </div></div>`;
  }
  // Pick a file: the native picker in the app, a normal file input in a browser preview.
  async function taskPick(id) {
    let files = [];
    if (NATIVE) { try { files = await bridge.call("pickFiles", { message: "Choose the document Barry asked for" }) || []; } catch { files = []; } }
    else files = await new Promise(res => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".doc,.docx,.xls,.xlsx,.xlsm,.pdf,.ppt,.pptx,.csv,.txt"; inp.onchange = () => res([...inp.files].map(f => ({ name: f.name, size: f.size }))); inp.click(); });
    if (!files.length) return;
    ui.taskFiles[id] = files.slice(0, 1).map(f => ({ name: f.name, size: f.size || 0 })); delete ui.taskSaveAs[id];
    renderMain();
  }
  function taskSend(id) {
    const st = taskStore(), t = st.tasks.find(x => x.id === id); if (!t) return;
    const by = `a ${t.team} team member`;
    if (t.kind === "upload") {
      const f = (ui.taskFiles[id] || [])[0]; if (!f) { toast("Choose the file first"); return; }
      const name = (ui.taskSaveAs[id] || (t.doc ? t.doc.replace(/\.[a-z0-9]+$/i, "") + extOf(f.name) : f.name)).trim() || f.name;
      t.answer = { files: [{ name, size: f.size, original: f.name }], at: nowLabel(), by };
    } else {
      const a = ((ui.taskDraft || {})[id] || []).map(x => (x || "").trim());
      const need = t.kind === "question" ? (t.questions || []).length : 1;
      if (a.filter(Boolean).length < Math.min(1, need) || !a[0]) { toast(t.kind === "question" ? "Answer at least the first question" : "Write a few words first"); return; }
      t.answer = t.kind === "question" ? { answers: a.slice(0, need), at: nowLabel(), by } : { text: a[0], at: nowLabel(), by };
    }
    t.status = "done"; taskSave(st); delete ui.taskFiles[id]; if (ui.taskDraft) delete ui.taskDraft[id];
    toast(t.kind === "upload" ? `Uploaded. ${t.doc || "The document"} goes to the knowledge base` : "Sent. Thank you, that goes to the knowledge base");
    taskBadge(); render();
  }
  function taskDecline(id) {
    const st = taskStore(), t = st.tasks.find(x => x.id === id); if (!t) return;
    modal(`<div class="modal-head"><h2>Not something you do?</h2></div><div class="modal-body"><p class="muted" style="margin:0 0 10px">Tell Barry why, so it asks the right person next time.</p>
      <select class="select" id="tk-reason"><option>I don't do this step</option><option>I don't use this document</option><option>Someone else owns it</option><option>It's confidential</option></select></div>
      <div class="modal-foot"><button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" data-action="task-decline-go" data-id="${id}">Send</button></div>`);
  }
  // New tasks: a banner in the app, a macOS notification and the count on the Dock icon.
  function taskBadge() { Promise.resolve(bridge.call("setBadge", { count: tasksOpen().length })).catch(() => {}); renderSide(); if ($("#barry-launcher")) mountLauncher(); }
  function taskNotify() {
    const st = taskStore(), seen = new Set(st.seen || []), fresh = st.tasks.filter(t => t.status === "open" && !seen.has(t.id));
    if (fresh.length) {
      const t = fresh[0], body = t.source === "You" ? `Your admin asked: ${t.title}` : t.kind === "upload" ? `Please upload “${t.doc}” for ${t.procName}.` : `${t.title} (${t.procName})`;
      Promise.resolve(bridge.call("notify", { title: fresh.length > 1 ? `Barry has ${fresh.length} new tasks for you` : "Barry needs your help", body })).catch(() => {});
      showTaskBanner(fresh.length > 1 ? `${fresh.length} new tasks from Barry` : "New task from Barry", body);
      st.seen = [...seen, ...fresh.map(x => x.id)]; taskSave(st);
    }
    taskBadge();
  }
  function showTaskBanner(title, body) {
    let b = $("#task-banner"); if (!b) { b = document.createElement("div"); b.id = "task-banner"; document.body.appendChild(b); }
    b.innerHTML = `${taskGlyph("call")}<div><b>${esc(title)}</b><span>${esc(body)}</span></div><button class="btn primary" data-action="go" data-view="tasks">Open</button><button class="icon-btn" data-action="task-banner-close" title="Dismiss">${icon("x")}</button>`;
    b.classList.add("show"); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove("show"), 9000);
  }
  /* Barry's voice orb: a port of orb-ui's "cloud" theme (github.com/exprmntl/orb-ui, MIT License,
     Copyright (c) 2026 Alexander Chen) to plain JavaScript, recoloured in Barry's coral palette.
     A WebGL sphere of warped cloud noise with a bright horizon band. States: "idle" (a small launch dot),
     "connecting" (spinner), "thinking" (slow drift), "listening" (shrinks with your voice) and
     "speaking" (swells with Barry's voice), with orb-ui's entrance: hold, grow with overshoot, settle. */
  const ORB = {
    colors: { deep: "#C7301F", upper: "#FB5B4E", lower: "#FDA58F", highlight: "#FFF1E8", launch: "#E8412F", spinner: "#FB5B4E" },
    geometry: { listeningMinScale: 0.796, speakingMaxScale: 1.2145, idleDotScale: 0.063 },
    motion: { responseExponent: 1, activityRiseMs: 210, activityFallMs: 380, stateTransitionMs: 250, idleSpeed: 0.24, listeningBaseSpeed: 0.72, listeningSpeedRange: 0.78,
      speakingBaseSpeed: 1.65, speakingSpeedRange: 1.55, entranceHoldMs: 180, entranceGrowMs: 300, entranceSettleMs: 1350 }
  };
  const ORB_VERT = "attribute vec2 a_position; void main() { gl_Position = vec4(a_position, 0.0, 1.0); }";
  const glslColor = hex => `vec3(${[1, 3, 5].map(o => (parseInt(hex.slice(o, o + 2), 16) / 255).toFixed(6)).join(", ")})`;
  const ORB_FRAG = `precision highp float;
uniform vec2 u_resolution; uniform float u_time; uniform float u_activity;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p) { float v = 0.0; float a = 0.52; mat2 r = mat2(0.80, 0.60, -0.60, 0.80);
  for (int o = 0; o < 5; o++) { v += a * noise(p); p = r * p * 1.92 + vec2(9.7, 4.3); a *= 0.5; } return v; }
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution; vec2 centered = uv - 0.5; float radius = length(centered);
  float edge = 1.0 - smoothstep(0.488, 0.5, radius); if (edge <= 0.0) discard;
  vec2 p = centered * 2.0; float t = u_time;
  vec2 warp = vec2(fbm(p * 1.02 + vec2(t * 0.34, -t * 0.24)), fbm(p * 1.08 + vec2(-t * 0.27, t * 0.32) + vec2(6.7, 2.9)));
  vec2 curl = vec2(sin(p.y * 2.4 + t * 0.68 + warp.y * 3.2), cos(p.x * 2.1 - t * 0.61 + warp.x * 3.0));
  vec2 warped = p + (warp - 0.5) * (1.18 + u_activity * 0.38) + curl * (0.035 + u_activity * 0.07);
  float broad = fbm(warped * 0.92 + vec2(t * 0.14, -t * 0.18));
  float folded = fbm(warped * 1.66 + vec2(-t * 0.23, t * 0.19) + 5.2);
  float field = mix(broad, folded, 0.3 + u_activity * 0.14);
  float horizon = 0.46 + 0.08 * sin((uv.x + warp.x * 0.2) * 5.4 + t * 0.42) + 0.16 * (broad - 0.5);
  float upper = smoothstep(horizon - 0.12, horizon + 0.08, uv.y);
  float band = exp(-pow((uv.y - horizon) * (5.2 + u_activity * 0.8), 2.0));
  float cloud = smoothstep(0.24, 0.79, field);
  vec3 deepC = ${glslColor(ORB.colors.deep)}; vec3 upperC = ${glslColor(ORB.colors.upper)}; vec3 lowerC = ${glslColor(ORB.colors.lower)}; vec3 milk = ${glslColor(ORB.colors.highlight)};
  vec3 color = mix(lowerC, upperC, upper);
  float upperDepth = upper * (0.14 + smoothstep(0.42, 0.78, folded) * 0.5); color = mix(color, deepC, upperDepth);
  float milkAmount = clamp(band * (0.42 + cloud * 0.62), 0.0, 0.88); color = mix(color, milk, milkAmount);
  float lowerMist = (1.0 - upper) * smoothstep(0.58, 0.9, broad) * 0.18; color = mix(color, milk, lowerMist);
  color += (noise(gl_FragCoord.xy * 0.64) - 0.5) / 255.0;
  gl_FragColor = vec4(color, edge);
}`;
  const oClamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const orbFollow = (cur, target, riseMs, fallMs, dt) => { const ms = target > cur ? riseMs : fallMs; if (ms <= 0) return target; return cur + (target - cur) * (1 - Math.pow(0.1, (dt * 1000) / ms)); };
  const smoothRange = (v, a, b) => { const p = oClamp((v - a) / (b - a)); return p * p * (3 - 2 * p); };
  const visibleState = st => st === "listening" || st === "speaking" || st === "thinking";
  function orbRenderer(canvas, diameter) {
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
    const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); if (gl.getShaderParameter(x, gl.COMPILE_STATUS)) return x; console.warn("Barry orb shader:", gl.getShaderInfoLog(x)); return null; };
    const vs = sh(gl.VERTEX_SHADER, ORB_VERT), fs = sh(gl.FRAGMENT_SHADER, ORB_FRAG); if (!vs || !fs) return null;
    const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    const buf = gl.createBuffer(), pos = gl.getAttribLocation(prog, "a_position"), uRes = gl.getUniformLocation(prog, "u_resolution"), uTime = gl.getUniformLocation(prog, "u_time"), uAct = gl.getUniformLocation(prog, "u_activity");
    const px = Math.max(1, Math.round(diameter * Math.min(window.devicePixelRatio || 1, 2))); canvas.width = px; canvas.height = px;
    gl.viewport(0, 0, px, px); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0); gl.uniform2f(uRes, px, px);
    return { draw(t, a) { gl.uniform1f(uTime, t); gl.uniform1f(uAct, a); gl.drawArrays(gl.TRIANGLES, 0, 6); }, destroy() { gl.deleteProgram(prog); gl.deleteBuffer(buf); gl.deleteShader(vs); gl.deleteShader(fs); } };
  }
  function entranceScale(elapsed) {
    const { entranceHoldMs: hold, entranceGrowMs: grow, entranceSettleMs: settle } = ORB.motion, dot = ORB.geometry.idleDotScale, OVER = 1.178;
    if (elapsed <= hold) return dot;
    if (elapsed <= hold + grow) return dot + (OVER - dot) * (1 - Math.pow(1 - (elapsed - hold) / grow, 3));
    const se = elapsed - hold - grow; if (se >= settle) return 1;
    return 1 + (OVER - 1) * Math.pow(1 - oClamp(se / settle), 2);
  }
  // host: an element with class "orb"; it holds the launch dot, the cloud surface and the spinner.
  function makeOrb(host, initial = "idle") {
    const D0 = host.clientWidth || 200, M = ORB.motion, G = ORB.geometry;
    host.innerHTML = `<span class="orb-launch" style="background:${ORB.colors.launch}"></span><canvas class="orb-surface"></canvas><span class="orb-spin" style="border-color:${ORB.colors.spinner} ${ORB.colors.spinner} rgba(251,91,78,.24) rgba(251,91,78,.24)"></span>`;
    const launch = host.children[0], canvas = host.children[1], spin = host.children[2];
    const renderer = orbRenderer(canvas, D0);
    if (!renderer) canvas.style.background = `linear-gradient(180deg, ${ORB.colors.deep} 2%, ${ORB.colors.upper} 32%, ${ORB.colors.highlight} 52%, ${ORB.colors.lower} 84%)`;
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const o = { state: initial, volume: 0, alive: true };
    let prev = initial, entrance = visibleState(initial) ? performance.now() : undefined, vol = 0, audio = 1, opacity = visibleState(initial) ? 1 : 0, exitScale = 1, spinOp = initial === "connecting" ? 1 : 0, flow = 0, last = performance.now();
    const frame = now => {
      if (!o.alive || !host.isConnected) { o.alive = false; if (renderer) renderer.destroy(); return; }
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      const st = o.state;
      if (st !== prev) { if (visibleState(st) && !visibleState(prev)) entrance = now; if (st === "idle") entrance = undefined; prev = st; }
      vol = reduce ? 0 : orbFollow(vol, Math.pow(oClamp(o.volume), M.responseExponent), M.activityRiseMs, M.activityFallMs, dt);
      let audioTarget = 1;
      if (st === "listening") audioTarget = 1 - vol * (1 - G.listeningMinScale);
      if (st === "speaking") audioTarget = 1 + vol * (G.speakingMaxScale - 1);
      audio = reduce ? 1 : orbFollow(audio, audioTarget, M.stateTransitionMs, M.stateTransitionMs, dt);
      const visible = visibleState(st), idleDot = st === "idle";
      const opTarget = visible || idleDot ? 1 : 0;
      opacity = reduce ? opTarget : orbFollow(opacity, opTarget, M.stateTransitionMs, M.stateTransitionMs, dt);
      exitScale = reduce ? 1 : orbFollow(exitScale, visible || idleDot ? 1 : 0.92, M.stateTransitionMs, M.stateTransitionMs, dt);
      let scale = audio * exitScale, surface = idleDot ? 0 : 1, launchOp = idleDot ? opacity : 0;
      if (idleDot) scale = G.idleDotScale;
      if (visible && entrance !== undefined && !reduce) {
        const el = now - entrance, infl = oClamp((el - M.entranceHoldMs - M.entranceGrowMs) / M.entranceSettleMs);
        scale = entranceScale(el) * (1 + (audio - 1) * infl);
        surface = smoothRange(el, M.entranceHoldMs + M.entranceGrowMs * 0.22, M.entranceHoldMs + M.entranceGrowMs * 0.8);
        launchOp = opacity * (1 - smoothRange(el, M.entranceHoldMs + M.entranceGrowMs * 0.58, M.entranceHoldMs + M.entranceGrowMs));
        if (el >= M.entranceHoldMs + M.entranceGrowMs + M.entranceSettleMs) entrance = undefined;
      }
      spinOp = reduce ? (st === "connecting" ? 1 : 0) : orbFollow(spinOp, st === "connecting" ? 1 : 0, M.stateTransitionMs, M.stateTransitionMs, dt);
      canvas.style.opacity = String(opacity * surface); canvas.style.transform = `scale(${scale})`;
      launch.style.opacity = String(launchOp); launch.style.transform = `scale(${scale})`;
      spin.style.opacity = String(spinOp); spin.style.transform = `rotate(${reduce ? 45 : now * 0.34}deg)`;
      let speed = M.idleSpeed, activity = 0.1;
      if (st === "listening") { speed = M.listeningBaseSpeed + vol * M.listeningSpeedRange; activity = 0.28 + vol * 0.32; }
      else if (st === "speaking") { speed = M.speakingBaseSpeed + vol * M.speakingSpeedRange; activity = 0.66 + vol * 0.34; }
      if (!reduce) flow += dt * speed;
      if (renderer) renderer.draw(flow, activity);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return { set(st) { o.state = st; }, volume(v) { o.volume = v; }, stop() { o.alive = false; } };
  }
  const TASK_GLYPH = {
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z"/><path d="M14 3.5V8h4.5"/><path d="M12 17.5v-6"/><path d="m9.5 14 2.5-2.5 2.5 2.5"/></svg>',
    question: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.1A8 8 0 1 1 20 12z"/><path d="M10 9.6a2.1 2.1 0 1 1 3 1.9c-.6.3-1 .8-1 1.5"/><circle cx="12" cy="15.6" r=".5" fill="currentColor"/></svg>',
    context: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6.5" r="1.6"/><circle cx="6" cy="12" r="1.6"/><circle cx="6" cy="17.5" r="1.6"/><path d="M10.5 6.5h8M10.5 12h8M10.5 17.5h5"/></svg>'
  };
  const taskGlyph = kind => `<span class="tk-ic k-${kind}">${kind === "call" ? '<span class="barry-orb tk-orb" data-orb data-orb-tone="coral" aria-hidden="true"></span>' : TASK_GLYPH[kind] || TASK_GLYPH.question}</span>`;
  function mountOrbs() { document.querySelectorAll(".orb[data-orb]:not([data-on])").forEach(el => { el.dataset.on = "1"; el._orb = makeOrb(el, el.dataset.orb || "thinking"); }); }

  /* ═════════════════════ Barry – Task Agent (ElevenLabs Agents Platform)
     Public agent, started by id: the app holds no API key. Raw WebSocket client: mic audio up as 16 kHz
     PCM, Barry's voice back as PCM through Web Audio, typed messages as user_message, and the agent's
     client tools: request_file_upload (upload card in the chat; saved to the knowledge base, tagged)
     and complete_task (answers saved, task done). */
  const ELEVEN = { agentId: "agent_4001m9k0ckk6en4t0e5s2bevfsw3", url: "wss://api.elevenlabs.io/v1/convai/conversation?agent_id=", name: "Barry – Task Agent" };
  function elevenSession({ text, vars, on }) {
    const s = { ws: null, ctx: null, out: null, inAn: null, mic: null, src: null, proc: null, playAt: 0, sources: [], muted: false, closed: false, id: null, outRate: 16000, inRate: 16000 };
    const emit = (t, d, x) => { try { on && on(t, d, x); } catch (err) { console.warn(err); } };
    const send = o => { if (s.ws && s.ws.readyState === 1) s.ws.send(JSON.stringify(o)); };
    const rate = f => +(String(f || "pcm_16000").split("_")[1]) || 16000;
    const ensureCtx = () => { if (!s.ctx) { s.ctx = new (window.AudioContext || window.webkitAudioContext)(); s.out = s.ctx.createAnalyser(); s.out.fftSize = 512; s.out.connect(s.ctx.destination); } if (s.ctx.state === "suspended") s.ctx.resume(); return s.ctx; };
    if (!text) ensureCtx(); // inside the click that started the call, so audio may play
    function play(b64) {
      const ctx = ensureCtx(), bin = atob(b64), n = bin.length >> 1, f = new Float32Array(n);
      for (let i = 0; i < n; i++) { let v = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8); if (v >= 32768) v -= 65536; f[i] = v / 32768; }
      const buf = ctx.createBuffer(1, n, s.outRate); buf.copyToChannel(f, 0);
      const src = ctx.createBufferSource(); src.buffer = buf; src.connect(s.out);
      const at = Math.max(ctx.currentTime + 0.04, s.playAt); src.start(at); s.playAt = at + buf.duration;
      s.sources.push(src); src.onended = () => { s.sources = s.sources.filter(x => x !== src); };
    }
    function stopPlayback() { s.sources.forEach(x => { try { x.stop(); } catch { /* stopped */ } }); s.sources = []; s.playAt = 0; }
    async function startMic() {
      try {
        const ctx = ensureCtx();
        s.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
        if (s.closed) { s.mic.getTracks().forEach(t => t.stop()); return; }
        s.src = ctx.createMediaStreamSource(s.mic); s.inAn = ctx.createAnalyser(); s.inAn.fftSize = 512; s.src.connect(s.inAn);
        s.proc = ctx.createScriptProcessor(4096, 1, 1);
        const ratio = ctx.sampleRate / s.inRate;
        s.proc.onaudioprocess = e => {
          if (s.closed) return;
          const inp = e.inputBuffer.getChannelData(0), len = Math.floor(inp.length / ratio), pcm = new Int16Array(len);
          for (let i = 0; i < len; i++) { const k0 = Math.floor(i * ratio), k1 = Math.max(k0 + 1, Math.floor((i + 1) * ratio)); let acc = 0; for (let k = k0; k < k1; k++) acc += inp[k] || 0; pcm[i] = s.muted ? 0 : Math.max(-1, Math.min(1, acc / (k1 - k0))) * 0x7fff; }
          const u8 = new Uint8Array(pcm.buffer); let bin = ""; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
          send({ user_audio_chunk: btoa(bin) });
        };
        const sink = ctx.createGain(); sink.gain.value = 0; s.src.connect(s.proc); s.proc.connect(sink); sink.connect(ctx.destination);
        emit("mic", true);
      } catch (err) { emit("mic", false, err); }
    }
    const level = an => { if (!an) return 0; const a = new Uint8Array(an.fftSize); an.getByteTimeDomainData(a); let sum = 0; for (let i = 0; i < a.length; i++) { const x = (a[i] - 128) / 128; sum += x * x; } return Math.min(1, Math.sqrt(sum / a.length) * 4); };
    function cleanup() { stopPlayback(); if (s.proc) { s.proc.onaudioprocess = null; try { s.proc.disconnect(); } catch { /* */ } } if (s.src) { try { s.src.disconnect(); } catch { /* */ } } if (s.mic) s.mic.getTracks().forEach(t => t.stop()); s.mic = null; }
    s.ws = new WebSocket(ELEVEN.url + ELEVEN.agentId);
    s.ws.onopen = () => { send(Object.assign({ type: "conversation_initiation_client_data", dynamic_variables: vars }, text ? { conversation_config_override: { conversation: { text_only: true } } } : {})); emit("open"); };
    s.ws.onmessage = m => {
      let d; try { d = JSON.parse(m.data); } catch { return; }
      if (d.type === "ping") { const e = d.ping_event || {}; setTimeout(() => send({ type: "pong", event_id: e.event_id }), e.ping_ms || 0); }
      else if (d.type === "conversation_initiation_metadata") { const e = d.conversation_initiation_metadata_event || {}; s.id = e.conversation_id; s.outRate = rate(e.agent_output_audio_format); s.inRate = rate(e.user_input_audio_format); emit("ready", e); if (!text) startMic(); }
      else if (d.type === "audio") play(d.audio_event.audio_base_64);
      else if (d.type === "agent_response") emit("agent", d.agent_response_event.agent_response);
      else if (d.type === "user_transcript") emit("user", d.user_transcription_event.user_transcript);
      else if (d.type === "interruption") stopPlayback();
      else if (d.type === "client_tool_call") emit("tool", d.client_tool_call);
    };
    s.ws.onerror = () => emit("error");
    s.ws.onclose = e => { const byUs = s.closed; s.closed = true; cleanup(); emit("close", e, byUs); };
    return {
      text: t => send({ type: "user_message", text: t }),
      // Background facts for the agent mid-conversation; it doesn't answer these on its own.
      context: t => send({ type: "contextual_update", text: t }),
      hush: stopPlayback,
      tool: (id, result, isError) => send({ type: "client_tool_result", tool_call_id: id, result: String(result), is_error: !!isError }),
      mute(v) { s.muted = v; }, speaking: () => s.sources.length > 0,
      outLevel: () => level(s.out), inLevel: () => (s.muted ? 0 : level(s.inAn)), voice: () => !text,
      end() { s.closed = true; try { s.ws.close(); } catch { /* */ } cleanup(); if (s.ctx) s.ctx.close().catch(() => {}); },
      id: () => s.id
    };
  }
  // Demo: the pseudonym of the person signed in on this laptop, by team (the dashboard reveals names only with DPO approval).
  const DEMO_EMP = { "Customer Service": "EMP-A08", Finance: "EMP-C07", Sales: "EMP-B03", Operations: "EMP-D33", HR: "EMP-E04", Engineering: "EMP-F09" };
  const GENERAL_TASK = { id: "chat", kind: "chat", title: "Help Barry learn how your work gets done", procName: "your work", step: "anything Barry should know", team: "Acme", why: "You opened Barry yourself.", questions: ["Is there a document, form or process Barry should learn about?"] };
  // How Barry sounds on calls. The ElevenLabs agent doesn't allow prompt overrides, so this rides in
  // its {{agent_briefing}} variable, which its prompt already includes.
  const AGENT_STYLE = "How to talk: you're a friendly colleague on a quick call, not a survey or a form. Speak casually, in short sentences with contractions. "
    + "Keep recaps short: react in a few words at most (\"Ah, every support refund.\", \"Got it, PO first.\", \"Makes sense.\"), never a full sentence restating their answer, "
    + "and never stack two reactions (not \"Oh, interesting. So it's used for all customer support refunds. Got it, that makes sense.\"). Then go straight to the next thing. "
    + "Never say \"first question\", \"next question\" or read out numbers. Ask one thing at a time, in your own words. "
    + "If an answer is vague, ask one short follow-up for a concrete example. Keep each turn to one or two short sentences. "
    + "When you move to another topic or task, sum up the one before in a few words at most, or not at all. "
    + "Once a task is covered, confirm it in one short sentence at most (not a full summary) and call complete_task, without saying goodbye or suggesting other tasks first: the app tells you what's next, and the call carries on. "
    + "It's fine to say \"no worries\" or \"take your time\". Finish warmly and thank them by name if you know it.";
  // "Handle exceptions" → "handling exceptions", so the opening line reads naturally.
  const GERUND_VERBS = new Set(["handle", "upload", "update", "review", "check", "approve", "process", "match", "send", "create", "file", "record", "reconcile", "close", "open", "assign", "escalate", "prepare", "submit", "verify", "resolve", "book", "pay", "triage", "answer", "route", "log", "fix", "chase", "run", "plan", "set", "ship", "track", "enter", "code", "post", "draft", "schedule", "onboard"]);
  function stepPhrase(step) {
    const s = String(step || "your work").trim(), [w, ...rest] = s.split(/\s+/), lw = w.toLowerCase();
    if (!GERUND_VERBS.has(lw)) return s.charAt(0).toLowerCase() + s.slice(1);
    const g = ["run", "plan", "set", "ship", "log"].includes(lw) ? lw + lw.slice(-1) + "ing"   // run → running
      : /[^e]e$/.test(lw) ? lw.slice(0, -1) + "ing" : lw + "ing";                                  // handle → handling
    return [g, ...rest].join(" ");
  }
  function agentVars(t) {
    const qs = t.questions && t.questions.length ? [...t.questions] : t.prompt ? [t.prompt] : t.doc ? [`Where and when do you use ${t.doc}?`] : ["What should Barry know about this step?"];
    const tl = t.tools || [], toolQ = tl.length ? `Barry saw you use ${tl.length > 1 ? tl.slice(0, -1).join(", ") + " and " + tl[tl.length - 1] : tl[0]} for this. Is that right, and do you use any other tools for it?` : "Which tools do you use for this step?";
    if (t.id !== "chat") qs.splice(1, 0, toolQ); // confirming the tools is always the second question
    return { task_id: t.id, task_title: t.title, task_kind: t.kind, process_name: t.procName || "your work", step_name: stepPhrase(t.step), task_reason: t.why || "",
      task_questions: qs.map((q, i) => `${i + 1}. ${q}`).join(" "), requested_document: (t.docs && t.docs.length ? t.docs.join("; ") : t.doc) || "none", agent_briefing: AGENT_STYLE + (t.background ? "\n\nAbout this task: " + t.background : ""), person_role: `${t.team} team member`, company_name: "Acme Corp",
      tools_used: (t.tools || []).join(", ") || "none recorded yet",
      other_tasks: tasksOpen().filter(x => x.id !== t.id).map(x => `${x.title} (${x.procName})`).join("; ") || "none" };
  }
  // Mid-call task change. The agent's variables are fixed when the session starts, so the new task
  // goes in as a contextual update, and Barry carries on in the same conversation: no second opening.
  // upNext: Barry lined this task up after finishing one, so it asks before starting it.
  function agentSwitchNote(t, upNext) {
    const v = agentVars(t), others = tasksOpen().filter(x => x.id !== t.id).map(x => x.title).join("; ");
    return (upNext
      ? `The app has lined up the person's next task and highlighted it on the left. This is the same call: don't greet them or introduce yourself again, and don't end the call. `
        + `It's already selected, so they don't need to tap anything. In one short sentence, say the last one's done and ask if they'd like to carry on with "${v.task_title}" or pick another one on the left. No goodbyes or thanks for your time: the call carries on. `
        + `If they're happy to carry on, start straight away. If they'd rather do a different one, ask them to tap it on the left; you'll get its details then.\n\n`
      : `The person picked a different task in the Barry app. This is the same call: don't greet them, introduce yourself or explain why you're calling again. `
        + `No recap of the previous task beyond a few words. Move straight on with a short transition (like "Sure, let's do that one") and ask the first thing.\n\n`)
      + (others ? `Their other open tasks: ${others}.\n` : "")
      + `Task now: ${v.task_title} (task_id ${v.task_id}). Process: ${v.process_name}. Step: ${v.step_name}. Why Barry is asking: ${v.task_reason || "not given"}.\n`
      + `Cover these, in your own words, one at a time: ${v.task_questions}\n`
      + `Tools Barry saw: ${v.tools_used}. Document to ask for: ${v.requested_document}.`
      + (t.background ? `\nAbout this task: ${t.background}` : "")
      + `\nWhen this task is covered, call complete_task for it.`;
  }
  const nextTask = () => { const open = tasksOpen(); return open.find(t => t.kind === "call") || open[0] || null; };
  const tagsFor = (t, extra = []) => [...new Set([t.procName, t.step, t.team, ...extra].filter(Boolean).map(x => String(x).trim()))];

  // ── Full call view: task left, orb centre, chat right
  let ag = null;
  function openBarryCall(taskId, mode, firstText) {
    if (ag) closeBarryCall(true);
    const t = (taskId && taskStore().tasks.find(x => x.id === taskId)) || nextTask() || GENERAL_TASK;
    ag = { task: t, msgs: [], transcript: [], files: [], pending: {}, session: null, status: "ready", start: 0, muted: false, done: false, speaking: false, collapsed: $("#app").classList.contains("collapsed") };
    ui.view = "barry-call"; $("#app").classList.add("collapsed", "in-call"); render();
    if (mode === "voice") bcStart("voice"); else if (mode === "text" && firstText) bcSendText(firstText);
  }
  function closeBarryCall(silent) {
    if (!ag) return; if (ag.session) ag.session.end(); if (ag.timer) clearInterval(ag.timer); if (ag.loop) cancelAnimationFrame(ag.loop);
    const keep = ag.collapsed; ag = null; $("#app").classList.remove("in-call"); if (!keep) $("#app").classList.remove("collapsed");
    if (!silent) { ui.view = "tasks"; render(); }
  }
  // Picking another task in the left column. With Barry on the line, the same session carries on with
  // the new task (one opening per call); otherwise the view just loads the task.
  // opts.upNext: Barry moved on by itself after finishing a task; it only tells the agent, and the
  // agent asks before starting. Either way the new task is highlighted on the left.
  function bcSwitchTask(taskId, opts = {}) {
    const t = taskStore().tasks.find(x => x.id === taskId);
    if (!ag || !t || (t.id === ag.task.id && !ag.done)) return;
    const s = ag.session;
    if (!(s && (ag.status === "live" || ag.status === "connecting"))) { openBarryCall(taskId, null); return; }
    const n = tasksOpen().findIndex(x => x.id === t.id) + 1;
    Object.assign(ag, { task: t, transcript: [], files: [], done: false, taskStart: Date.now() });
    render(); bcOrbLoop();
    const on = $(".bc-tlist .bc-task.on"); if (on) { on.classList.add("flash"); on.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    bcMsg({ who: "sys", text: `${opts.upNext ? "Up next:" : "Moved on to"} ${n ? `task ${n} · ` : ""}${t.title}` });
    const go = opts.upNext ? () => s.context(agentSwitchNote(t, true))
      : () => { s.hush(); s.context(agentSwitchNote(t)); s.text(`Let's move on to "${t.title}".`); };
    if (ag.status === "live") go(); else ag.onReady = go; // still connecting: switch once it's up
  }
  const bcStateText = () => !ag ? "" : ag.done ? "Task complete" : ag.status === "connecting" ? "Connecting…" : ag.status === "live" ? (ag.session && ag.session.voice() ? (ag.speaking ? "Barry is speaking" : "Listening") : "Chatting with Barry") : ag.status === "ended" ? "Call ended" : "Call or send a message";
  function bcDocs() {
    const names = [...new Set([...(ag.task.doc ? [ag.task.doc] : []), ...ag.files.map(f => f.name)])];
    return names.map(n => { const f = ag.files.find(x => x.name === n); return `<div class="bc-doc ${f ? "ok" : ""}">${icon(f ? "check" : "file")}<span><b>${esc(n)}</b><small>${f ? `In the knowledge base · ${esc(f.tags.join(", "))}` : "Requested"}</small></span></div>`; }).join("") || '<small class="bc-muted">None yet. Barry asks in the chat when it needs one.</small>';
  }
  // Bottom of the call's left column: every open task, numbered; the current one is marked.
  function bcTaskList(t) {
    const list = tasksOpen(), cur = list.findIndex(x => x.id === t.id);
    return `<div class="bc-tasks"><div class="bc-tasks-h"><span class="bc-k">Your tasks</span><span class="bc-count">${list.length}</span></div>
      <ol class="bc-tlist">${list.map((x, i) => `<li><button class="bc-task ${i === cur ? "on" : ""}" ${i === cur ? 'aria-current="true"' : `data-action="bc-switch" data-id="${x.id}"`}><span class="bc-num">${i + 1}</span><span class="bc-tt"><span>${esc(x.title)}</span><small>${esc(x.procName || "")}${i === cur ? " · Now" : ""}</small></span></button></li>`).join("") || '<li><small class="bc-muted">Nothing else waiting.</small></li>'}</ol></div>`;
  }
  function viewBarryCall() {
    const t = ag.task, live = ag.status === "live" || ag.status === "connecting";
    return `<div class="bc"><div class="bc-top"><button class="btn ghost" data-action="bc-back">${icon("chevronLeft")}Back</button><span class="bc-sep"></span><span class="bc-title">${esc(t.title)}</span><span class="grow"></span><span class="bc-agent"><i class="bc-dot ${ag.status}"></i>${ELEVEN.name}</span><span class="bc-by">Voice by ElevenLabs</span></div>
      <div class="bc-body">
        <aside class="bc-left">
          <div class="bc-info" id="bc-info" ${S.bcSplit ? `style="flex-basis:${S.bcSplit}px"` : ""}>
          <div class="bc-sec bc-what"><span class="bc-k">${esc((TKIND[t.kind] || ["Chat with Barry"])[0])}${t.id !== "chat" ? ` · ${esc(t.id)}` : ""}</span><b>${esc(t.procName || "")}</b><small>${esc(t.step || "")}</small><p>${esc(t.why || "")}</p></div>
          ${t.questions && t.questions.length ? `<div class="bc-sec"><span class="bc-k">Barry will ask</span><ol class="bc-agenda">${t.questions.map(q => `<li>${esc(q)}</li>`).join("")}</ol></div>` : ""}
          ${t.tools && t.tools.length ? `<div class="bc-sec"><span class="bc-k">Tools Barry saw</span><div class="bc-tools">${t.tools.map(x => `<span>${esc(x)}</span>`).join("")}</div><small>Barry checks these with you and asks if you use any others.</small></div>` : ""}
          <div class="bc-sec"><span class="bc-k">Documents</span><div id="bc-docs">${bcDocs()}</div></div>
          </div>
          <div class="bc-split" data-bc-split role="separator" aria-orientation="horizontal" aria-label="Resize task details and task list" tabindex="0"><i></i></div>
          ${bcTaskList(t)}
        </aside>
        <section class="bc-stage"><div class="bc-stripes"></div>
          <div class="bc-orbwrap"><div class="orb bc-orb" id="bc-orb" aria-hidden="true"></div><button class="bc-call ${live ? "end" : ""}" data-action="bc-call" aria-label="${live ? "End the call" : "Call Barry"}">${icon("phone")}</button></div>
          <div class="bc-state" id="bc-state">${bcStateText()}</div>
          <div class="bc-ctrl"><span class="bc-time" id="bc-time"></span><button class="btn ghost" data-action="bc-mute" disabled>${icon("mic")}<span id="bc-mute-l">Mute</span></button></div>
        </section>
        <aside class="bc-chat"><div class="bc-msgs" id="bc-msgs" aria-live="polite">${ag.msgs.length ? ag.msgs.map(bcMsgHTML).join("") : `<div class="bc-empty">${icon("chat")}<span>You can read the task on the left. Call Barry, or send a message to chat.</span></div>`}</div>
          <form class="bc-input" id="bc-form"><textarea id="bc-in" rows="2" placeholder="Send a message to start a chat"></textarea><div class="bc-row"><button type="button" class="icon-btn" data-action="bc-attach" title="Upload a file to the knowledge base">${icon("upload")}</button><span class="grow"></span><button class="send" type="submit" aria-label="Send">${icon("arrowUp")}</button></div></form></aside>
      </div></div>`;
  }
  function bcMsgHTML(m) {
    if (m.who === "sys") return `<div class="bm-sys">${esc(m.text)}</div>`;
    if (m.who === "you") return `<div class="bm you">${m.file ? `<span class="bm-file">${icon("file")}${esc(m.file)}</span>` : ""}${m.text ? `<p>${esc(m.text)}</p>` : ""}</div>`;
    if (m.kind === "upload") return `<div class="bm-card" id="up-${esc(m.toolId)}"><span class="bm-ic">${icon("upload")}</span><div><small>Barry asked for a file</small><b>${esc(m.doc)}</b><p>${esc(m.reason || "")}</p>${m.state === "done" ? `<span class="bm-ok">${icon("check")}Saved to the knowledge base as ${esc(m.saved)} · tagged ${esc(m.tags)}</span>` : m.state === "skipped" ? '<span class="bm-skip">Skipped</span>' : `<div class="bm-acts"><button class="btn primary" data-action="bc-upload" data-tool="${esc(m.toolId)}">${icon("upload")}Choose file</button><button class="btn ghost" data-action="bc-skip" data-tool="${esc(m.toolId)}">Skip</button><span class="bm-drop">or drop it here</span></div>`}</div></div>`;
    if (m.kind === "done") return `<div class="bm-card done"><span class="bm-ic">${icon("check")}</span><div><small>Task complete</small><b>${esc(m.title || "")}</b><p>${esc(m.text)}</p><span class="bm-ok">Saved to the knowledge base · tagged ${esc(m.tags)}</span></div></div>`;
    return `<div class="bm agent"><span class="bm-av barry-orb" data-orb data-orb-tone="coral" aria-hidden="true"></span><p>${esc(m.text)}</p></div>`;
  }
  function bcMsg(m) { if (!ag) return; ag.msgs.push(m); const box = $("#bc-msgs"); if (!box) return; const e = box.querySelector(".bc-empty"); if (e) e.remove(); box.insertAdjacentHTML("beforeend", bcMsgHTML(m)); box.scrollTop = box.scrollHeight; }
  function bcRefresh() {
    if (!ag) return;
    const st = $("#bc-state"); if (st) st.textContent = bcStateText();
    const live = ag.status === "live" || ag.status === "connecting", b = $(".bc-call"); if (b) { b.classList.toggle("end", live); b.setAttribute("aria-label", live ? "End the call" : "Call Barry"); }
    const d = $(".bc-dot"); if (d) d.className = `bc-dot ${ag.status}`;
    const mu = $("[data-action='bc-mute']"); if (mu) mu.disabled = !(ag.session && ag.session.voice() && ag.status === "live");
    const inp = $("#bc-in"); if (inp) inp.placeholder = ag.status === "live" ? "Send a message" : "Send a message to start a chat";
    const docs = $("#bc-docs"); if (docs) docs.innerHTML = bcDocs();
  }
  function bcStart(mode) {
    if (!ag || ag.session) return;
    ag.status = "connecting"; ag.done = false; ag.mode = mode; bcRefresh();
    const me = ag;
    ag.session = elevenSession({ text: mode === "text", vars: agentVars(ag.task), on: (type, d, x) => {
      if (ag !== me) return;
      if (type === "ready") { ag.status = "live"; ag.start = ag.taskStart = Date.now(); bcMsg({ who: "sys", text: mode === "text" ? "Chat started" : "Call started" }); bcTimer(); if (ag.onReady) { const f = ag.onReady; ag.onReady = null; f(); } if (ag.queued) { const q = ag.queued; ag.queued = null; ag.session.text(q); } }
      else if (type === "agent") { ag.transcript.push(["barry", d]); bcMsg({ who: "agent", text: d }); if (mode === "text") { ag.speaking = true; setTimeout(() => { if (ag) { ag.speaking = false; bcRefresh(); } }, 1400); } }
      else if (type === "user" && /^[\s.…]*$/.test(d || "")) { /* silence */ }
      else if (type === "user") { const last = ag.transcript[ag.transcript.length - 1]; if (!(last && last[0] === "you" && last[1] === d)) { ag.transcript.push(["you", d]); bcMsg({ who: "you", text: d }); } }
      else if (type === "tool") bcTool(d);
      else if (type === "mic" && d === false) bcMsg({ who: "sys", text: "Barry can't use your microphone. Allow it for Barry in System Settings › Privacy & Security › Microphone, or type in the chat." });
      else if (type === "error") { if (ag.status !== "live") bcMsg({ who: "sys", text: "Couldn't reach Barry. Check your internet connection and try again." }); }
      else if (type === "close") { ag.session = null; ag.status = "ended"; if (ag.timer) clearInterval(ag.timer); if (!ag.done) bcMsg({ who: "sys", text: x ? "You ended the call. The task stays open until it's complete." : d && d.code === 1000 ? "Barry ended the call. The task stays open until it's complete." : "The call dropped. Press call to pick up again; the task stays open." }); }
      bcRefresh();
    } });
    bcOrbLoop();
  }
  function bcTimer() { if (ag.timer) clearInterval(ag.timer); ag.timer = setInterval(() => { if (!ag) return; const s2 = Math.floor((Date.now() - ag.start) / 1000), el = $("#bc-time"); if (el) el.textContent = `${Math.floor(s2 / 60)}:${String(s2 % 60).padStart(2, "0")}`; }, 1000); }
  function bcOrbLoop() {
    if (!ag) return; if (ag.loop) cancelAnimationFrame(ag.loop);
    const tick = () => {
      if (!ag) return; const el = $("#bc-orb"), o = el && el._orb;
      if (o) { const s2 = ag.session;
        if (ag.status === "connecting") o.set("connecting");
        else if (s2 && s2.voice() && ag.status === "live") { const sp = s2.speaking(); if (sp !== ag.speaking) { ag.speaking = sp; const st = $("#bc-state"); if (st) st.textContent = bcStateText(); } o.set(sp ? "speaking" : "listening"); o.volume(sp ? s2.outLevel() * 1.5 : s2.inLevel() * 1.8); }
        else if (ag.status === "live") { o.set(ag.speaking ? "speaking" : "thinking"); o.volume(ag.speaking ? 0.45 : 0); }
        else { o.set("thinking"); o.volume(0); } }
      ag.loop = requestAnimationFrame(tick);
    };
    ag.loop = requestAnimationFrame(tick);
  }
  function bcSendText(text) {
    if (!ag || !String(text).trim()) return;
    ag.transcript.push(["you", text]); bcMsg({ who: "you", text });
    if (ag.session && ag.status === "live") ag.session.text(text); else { ag.queued = text; if (!ag.session) bcStart("text"); }
  }
  async function pickOne(message) {
    if (NATIVE) { try { const f = await bridge.call("pickFiles", { message }) || []; return f[0] || null; } catch { return null; } }
    return new Promise(res => { const inp = document.createElement("input"); inp.type = "file"; inp.onchange = () => res(inp.files[0] ? { name: inp.files[0].name, size: inp.files[0].size } : null); inp.click(); });
  }
  function bcSaveFile(file, wanted) {
    const t = ag.task, name = wanted ? wanted.replace(/\.[a-z0-9]+$/i, "") + (extOf(file.name) || extOf(wanted)) : file.name;
    const rec = { name, size: file.size || 0, original: file.name, tags: tagsFor(t, [wanted ? "requested by Barry" : "shared by employee"]), at: nowLabel() };
    ag.files = ag.files.filter(f => f.name !== name).concat(rec);
    if (t.id !== "chat") { const st = taskStore(), tt = st.tasks.find(x => x.id === t.id); if (tt) { tt.answer = Object.assign({}, tt.answer, { files: ((tt.answer || {}).files || []).filter(f => f.name !== name).concat(rec) }); taskSave(st); } }
    bcRefresh(); return rec;
  }
  function bcFileFor(toolId, file) {
    const want = ag && ag.pending[toolId]; if (!want) return;
    const rec = bcSaveFile(file, want.doc); delete ag.pending[toolId];
    const m = ag.msgs.find(x => x.toolId === toolId); if (m) { m.state = "done"; m.saved = rec.name; m.tags = rec.tags.join(", "); const el = document.getElementById(`up-${toolId}`); if (el) el.outerHTML = bcMsgHTML(m); }
    if (ag.session) ag.session.tool(toolId, `The person uploaded ${file.name}. It is saved to the knowledge base as "${rec.name}" and tagged ${rec.tags.join(", ")}.`);
  }
  async function bcUpload(toolId) { const want = ag && ag.pending[toolId]; if (!want) return; const f = await pickOne(`Choose ${want.doc}`); if (f && ag) bcFileFor(toolId, f); }
  function bcSkip(toolId) {
    if (!ag || !ag.pending[toolId]) return; delete ag.pending[toolId];
    const m = ag.msgs.find(x => x.toolId === toolId); if (m) { m.state = "skipped"; const el = document.getElementById(`up-${toolId}`); if (el) el.outerHTML = bcMsgHTML(m); }
    if (ag.session) ag.session.tool(toolId, "The person skipped the upload.");
  }
  async function bcAttach() {
    const f = await pickOne("Upload a file to the knowledge base"); if (!f || !ag) return;
    const rec = bcSaveFile(f, null);
    bcMsg({ who: "you", file: rec.name, text: "" }); bcMsg({ who: "sys", text: `${rec.name} saved to the knowledge base · tagged ${rec.tags.join(", ")}` });
    const note = `I've uploaded ${rec.name} to the knowledge base.`; ag.transcript.push(["you", note]);
    if (ag.session && ag.status === "live") ag.session.text(note); else { ag.queued = note; if (!ag.session) bcStart("text"); }
  }
  function bcTool(c) {
    const p = c.parameters || {};
    if (c.tool_name === "request_file_upload") { const doc = p.document_name || ag.task.doc || "Document"; ag.pending[c.tool_call_id] = { doc, reason: p.reason || "" }; bcMsg({ who: "agent", kind: "upload", toolId: c.tool_call_id, doc, reason: p.reason, state: "ask" }); }
    else if (c.tool_name === "complete_task") {
      ag.tools = String(p.tools || "").split(",").map(x => x.trim()).filter(Boolean);
      const seen = new Set(), tags = [...tagsFor(ag.task, ["Barry – Task Agent"]), ...ag.tools, ...String(p.tags || "").split(",").map(x => x.trim()).filter(Boolean)].filter(x => !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase()));
      // The task after this one in the list on the left (wrapping round), picked before this one leaves it.
      const open = tasksOpen(), at = open.findIndex(x => x.id === ag.task.id), after = open.filter(x => x.id !== ag.task.id),
        upNext = after.length ? (at >= 0 ? open.slice(at + 1).concat(open.slice(0, at))[0] : after[0]) : null;
      bcComplete(p, tags);
      const saved = `Saved. ${ag.task.id === "chat" ? "The notes are" : `Task ${ag.task.id} is complete and`} saved to the knowledge base, tagged ${tags.join(", ")}.`;
      if (ag.session) ag.session.tool(c.tool_call_id, saved + (upNext
        ? ` Don't end the call. The app has already selected their next task, "${upNext.title}", on the left, so they don't need to pick it; ask if they'd like to carry on with it. Its details follow.`
        : " That was their last open task. Thank them briefly and wrap up."));
      if (upNext && ag.session) bcSwitchTask(upNext.id, { upNext: true });
    } else if (ag.session) ag.session.tool(c.tool_call_id, `Unknown tool ${c.tool_name}`, true);
  }
  function bcComplete(p, tags) {
    const t = ag.task; ag.done = true;
    const lines = String(p.answers || "").split(/\n+/).map(x => x.trim()).filter(Boolean), aLines = lines.filter(l => /^A\s*[:.]/i.test(l)).map(l => l.replace(/^A\s*[:.]\s*/i, ""));
    if (t.id !== "chat") {
      const st = taskStore(), tt = st.tasks.find(x => x.id === t.id);
      if (tt) { const mins = Math.max(1, Math.round((Date.now() - (ag.taskStart || ag.start || Date.now())) / 60000)); tt.status = "done"; tt.answer = Object.assign({}, tt.answer, { text: p.summary, answers: (t.questions || []).map((q, i) => aLines[i >= 1 && aLines.length > (t.questions || []).length ? i + 1 : i] || ""), toolsAnswer: aLines.length > (t.questions || []).length ? aLines[1] : "", qa: lines, transcript: ag.transcript, files: ag.files, tags, at: nowLabel(), by: `a ${t.team} team member`, emp: DEMO_EMP[t.team], channel: ag.mode === "voice" ? "Voice call in the Barry app" : "Chat in the Barry app", minutes: mins, ts: Date.now(), ...((ag.tools && ag.tools.length) || t.tools ? { apps: ag.tools && ag.tools.length ? ag.tools : t.tools } : {}), toolsConfirmed: !!(ag.tools && ag.tools.length), via: `${ELEVEN.name}, ${mins} min`, conversationId: ag.session && ag.session.id() }); delete tt.result; taskSave(st); taskBadge(); }
    }
    bcMsg({ who: "agent", kind: "done", title: t.title, text: p.summary || "", tags: tags.join(", ") });
    toast(t.id === "chat" ? "Saved to the knowledge base" : "Task complete. Saved to the knowledge base and tagged");
  }

  // ── "Talk to Barry": an orb in the bottom-right corner of every page
  function launcherHTML() {
    const n = tasksOpen().length, t = nextTask();
    return `<button class="bl-pill" data-action="bl-toggle" aria-expanded="false"><span class="orb bl-orb" data-orb="thinking" aria-hidden="true"></span><span>Talk to Barry</span>${n ? `<i class="bl-n">${n}</i>` : ""}</button>
      <div class="bl-panel" hidden><div class="bl-head"><span>${n ? `Barry has ${n} ${n === 1 ? "task" : "tasks"} for you` : "Barry"}</span><button class="icon-btn" data-action="bl-toggle" title="Minimise">${icon("x")}</button></div>
        <div class="bl-stage"><div class="orb bl-big" data-orb="thinking" aria-hidden="true"></div><button class="bl-call" data-action="bl-call" aria-label="Call Barry">${icon("phone")}</button></div>
        <p class="bl-sub">${t ? `Next: ${esc(t.title)}` : "Ask Barry anything about your work, or share a document it should know."}</p>
        <form class="bl-form" id="bl-form"><input id="bl-in" placeholder="Or send a message…" autocomplete="off"><button type="submit" aria-label="Send">${icon("arrowUp")}</button></form>
        <span class="bl-by">${ELEVEN.name} · voice by ElevenLabs</span></div>`;
  }
  function mountLauncher() {
    let el = $("#barry-launcher"); if (!el) { el = document.createElement("div"); el.id = "barry-launcher"; document.body.appendChild(el); }
    const open = el.classList.contains("open"); el.innerHTML = launcherHTML();
    if (open) { el.querySelector(".bl-panel").hidden = false; el.querySelector(".bl-pill").setAttribute("aria-expanded", "true"); }
    el.hidden = ui.view === "barry-call"; mountOrbs();
    $("#bl-form").addEventListener("submit", e => { e.preventDefault(); const v = $("#bl-in").value.trim(); if (!v) return; el.classList.remove("open"); const tk = nextTask(); openBarryCall(tk ? tk.id : null, "text", v); });
  }
  Object.assign(A, {
    "task-call": el => openBarryCall(el.dataset.id, "voice"),
    "task-agent": el => openBarryCall(el.dataset.id, null),
    "task-slot": el => { const st = taskStore(), t = st.tasks.find(x => x.id === el.dataset.id); if (t) { t.scheduled = el.dataset.slot; taskSave(st); toast(`Booked: Barry will call you ${el.dataset.slot.toLowerCase().startsWith("to") ? el.dataset.slot.toLowerCase() : `on ${el.dataset.slot}`}`); renderMain(); } },
    "bc-back": () => closeBarryCall(false),
    "bc-call": () => { if (!ag) return; if (ag.session) ag.session.end(); else bcStart("voice"); },
    "bc-mute": () => { if (!ag || !ag.session) return; ag.muted = !ag.muted; ag.session.mute(ag.muted); const l = $("#bc-mute-l"); if (l) l.textContent = ag.muted ? "Unmute" : "Mute"; },
    "bc-upload": el => bcUpload(el.dataset.tool),
    "bc-skip": el => bcSkip(el.dataset.tool),
    "bc-attach": () => bcAttach(),
    "bc-switch": el => bcSwitchTask(el.dataset.id),
    "bl-toggle": () => { const el = $("#barry-launcher"), open = !el.classList.contains("open"); el.classList.toggle("open", open); el.querySelector(".bl-panel").hidden = !open; el.querySelector(".bl-pill").setAttribute("aria-expanded", String(open)); if (open) { mountOrbs(); setTimeout(() => { const i = $("#bl-in"); if (i) i.focus(); }, 50); } },
    "bl-call": () => { const el = $("#barry-launcher"); el.classList.remove("open"); const tk = nextTask(); openBarryCall(tk ? tk.id : null, "voice"); },
  });
  document.addEventListener("submit", e => { if (e.target.id === "bc-form") { e.preventDefault(); const i = $("#bc-in"); const v = i.value; i.value = ""; bcSendText(v); } });
  document.addEventListener("keydown", e => { if (e.target.id === "bc-in" && e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); } });
  Object.assign(A, {
    "tasks-tab": el => { ui.tasksTab = el.dataset.tab; renderMain(); },
    "task-pick": el => taskPick(el.dataset.id),
    "task-send": el => taskSend(el.dataset.id),
    "task-decline": el => taskDecline(el.dataset.id),
    "task-decline-go": el => { const st = taskStore(), t = st.tasks.find(x => x.id === el.dataset.id); if (t) { t.status = "declined"; t.answer = { reason: ($("#tk-reason") || {}).value, at: nowLabel(), by: `a ${t.team} team member` }; taskSave(st); } closeModal(); toast("Thanks. Barry will ask someone else"); taskBadge(); render(); },
    "task-banner-close": () => { const b = $("#task-banner"); if (b) b.classList.remove("show"); }
  });
  document.addEventListener("input", e => {
    const t = e.target, k = t.dataset && t.dataset.input;
    if (k === "task-a") { ui.taskDraft = ui.taskDraft || {}; (ui.taskDraft[t.dataset.id] = ui.taskDraft[t.dataset.id] || [])[+t.dataset.i] = t.value; }
    if (k === "task-saveas") ui.taskSaveAs[t.dataset.id] = t.value;
  });
  // Tasks raised from the dashboard (same server, another tab) arrive here straight away.
  window.addEventListener("storage", e => { if (e.key === TASK_KEY) { taskNotify(); if (ui.view === "tasks") renderMain(); } });

  // ───────────────────────── boot
  window.barry = { _event: onEvent, _monitor: st => { ui.monitor = st; refreshMonitorUI(); }, openSettings, newChat, openSearch, toggleSidebar };
  if (S.paneW) $("#app").style.setProperty("--pane-w", S.paneW);
  if (new URLSearchParams(location.search).get("view") === "tasks") ui.view = "tasks";
  render();
  setTimeout(taskNotify, 900);
  mountLauncher();
  Promise.resolve(bridge.call("monitorStatus", {})).then(st => { if (st && st.state) { ui.monitor = st; refreshMonitorUI(); } }).catch(() => {});
  focusComposer();
  loadModels();
})();
