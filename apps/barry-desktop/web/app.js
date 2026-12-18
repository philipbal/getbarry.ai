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
  // Agents show a line icon in a tinted tile, never an emoji. Old agents saved with an emoji map to the nearest icon.
  const AGENT_ICONS = ["agents", "mail", "chat", "file", "edit", "search", "chart", "trendUp", "dollar", "briefcase", "users", "scale", "shield", "lock", "code", "wrench", "settings", "map", "compass", "calendar", "phone", "megaphone", "book", "brain", "sparkles", "flask", "box", "globe", "target", "heart", "building", "folder"];
  const EMOJI_ICON = { "🤖": "agents", "🛟": "shield", "📬": "mail", "🕵️": "search", "🕵": "search", "🗺️": "map", "🗺": "map", "⚖️": "scale", "⚖": "scale", "🎯": "target", "📝": "edit", "📊": "chart", "🧑‍💼": "briefcase", "🧮": "dollar", "✍️": "edit", "✍": "edit",
    "🧑‍⚖️": "scale", "🧑‍💻": "code", "🪞": "sparkles", "🔎": "search", "🗞️": "file", "🗞": "file", "💡": "sparkles", "🚀": "trendUp", "📈": "trendUp", "🧾": "file", "🔍": "search", "🛠️": "wrench", "🛠": "wrench", "📚": "book", "🧠": "brain", "💬": "chat", "📣": "megaphone",
    "🗂️": "folder", "🗂": "folder", "✅": "check", "🔒": "lock", "🌍": "globe", "💼": "briefcase", "🏷️": "bookmark", "🏷": "bookmark", "🧪": "flask", "⚙️": "settings", "⚙": "settings", "📦": "box", "🤝": "users", "🎓": "book", "🩺": "heart", "🏦": "building", "🧭": "compass", "🗓️": "calendar", "🗓": "calendar", "📞": "phone", "🧹": "sparkles" };
  const CATEGORY_ICON = { Finance: "dollar", Sales: "target", Marketing: "megaphone", HR: "users", Legal: "scale", Engineering: "code", Operations: "settings", Support: "chat", Research: "search", Productivity: "sparkles" };
  const agentIconName = a => { const v = a && a.icon; return (v && I[v] && v) || (v && (EMOJI_ICON[v] || EMOJI_ICON[String(v).replace(/\uFE0F/g, "")])) || CATEGORY_ICON[(a || {}).category] || "agents"; };
  const agentTint = a => "t" + ([...String((a && (a.id || a.name)) || "")].reduce((n, c) => n + c.charCodeAt(0), 0) % 5);
  const agentGlyph = a => icon(agentIconName(a));
  const firstEmoji = s => (String(s || "").match(/\p{Extended_Pictographic}(‍\p{Extended_Pictographic})*️?/u) || [])[0];
  const fmtChars = n => n >= 1e6 ? (n / 1e6).toFixed(1) + "M chars" : n >= 1e3 ? Math.round(n / 1e3) + "k chars" : n + " chars";

  const I = {
    newChat: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    agents: '<rect x="3" y="8" width="18" height="12" rx="3"/><path d="M12 8V4"/><circle cx="12" cy="3" r="1"/><path d="M9 13v2M15 13v2"/>',
    integrations: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M17.5 14v7M14 17.5h7"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/>',
    contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    process: '<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M7.5 6h9M6.3 8.2l4.4 7.6M17.7 8.2l-4.4 7.6"/>',
    settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrowUp: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    stop: '<rect x="5" y="5" width="14" height="14" rx="2.5"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    sideMini: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/><path d="m16 10-2 2 2 2"/>',
    sideFull: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/><path d="m14 10 2 2-2 2"/>',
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
    bulb: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V18h6v-1.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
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
    // Department and AI-experience tiles in onboarding
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
    display: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>',
    code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
    chart: '<path d="M4 20h16"/><rect x="5" y="11" width="3.5" height="6" rx="1"/><rect x="10.25" y="6" width="3.5" height="11" rx="1"/><rect x="15.5" y="9" width="3.5" height="8" rx="1"/>',
    megaphone: '<path d="M3 10v4h4l8 5V5L7 10z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6"/>',
    dollar: '<circle cx="12" cy="12" r="9"/><path d="M15 9.2c-.5-1-1.6-1.7-3-1.7-1.8 0-3 1-3 2.3 0 3.2 6 1.6 6 4.6 0 1.3-1.3 2.3-3 2.3-1.5 0-2.6-.7-3.1-1.8M12 6v1.5M12 16.6V18"/>',
    scale: '<path d="M12 4v16M7 20h10M5 7h14"/><path d="m5 7-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>',
    sprout: '<path d="M12 21v-9"/><path d="M12 12C12 8 9 6 5 6c0 4 3 6 7 6zM12 10c0-3.5 2.5-5.5 7-5.5 0 3.5-2.5 5.5-7 5.5z"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    folderOpen: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5V10H7.2a2 2 0 0 0-1.9 1.4L3 18.5z"/><path d="M3 18.5 5.3 11.4A2 2 0 0 1 7.2 10H21l-2.3 7.1a2 2 0 0 1-1.9 1.4H3z"/>',
    grid: '<circle cx="7.5" cy="7.5" r="3"/><circle cx="16.5" cy="7.5" r="3"/><circle cx="7.5" cy="16.5" r="3"/><circle cx="16.5" cy="16.5" r="3"/>',
    pin: '<path d="M9 3h6l-1 6 3.5 3.5v2H6.5v-2L10 9z"/><path d="M12 14.5V21"/>',
    pinOff: '<path d="M9 3h6l-1 6 3.5 3.5v2H6.5v-2L10 9z"/><path d="M12 14.5V21M4 4l16 16"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6z"/>',
    map: '<path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    box: '<path d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9z"/><path d="m3.5 7.5 8.5 4.5 8.5-4.5M12 12v9"/>',
    flask: '<path d="M9.5 3h5M10.5 3v6L4.8 18.4A1.8 1.8 0 0 0 6.4 21h11.2a1.8 1.8 0 0 0 1.6-2.6L13.5 9V3"/><path d="M7.5 15h9"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    wrench: '<path d="M14.5 5.5a4.5 4.5 0 0 0 5.6 5.6L11 20.2a2.3 2.3 0 0 1-3.2-3.2z"/><path d="M14.5 5.5 17 3l1.5 1.5"/>',
  };
  // Preview only: answer like ElevenLabs does when voice samples go first (sample i lands with speaker i; one name from the talk).
  function mockRefs(p, res) {
    const refs = (p.refs || []); if (!refs.length) return res;
    const lead = refs.length * 3 + 2, words = [];
    refs.forEach((id, i) => words.push({ text: "Sample", start: i * 3 + 0.2, end: i * 3 + 1.6, type: "word", speaker_id: "speaker_" + i }));
    res.result.words.forEach(w => words.push(w.start == null ? w : Object.assign({}, w, { start: w.start + lead, end: w.end + lead })));
    res.result.words = words; res.result.speaker_names = { speaker_2: "Dana" };
    return Object.assign(res, { lead, refs: refs.map((id, i) => ({ id, start: i * 3, end: i * 3 + 1.8 })), model: "scribe_v3" });
  }
  const icon = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n] || ""}</svg>`;

  // ───────────────────────── bridge (native, or a mock for browser previews)
  // Browser preview only: stand in for the hub by reading the logo of the workspace set up in the web dashboard on
  // the same site (barry.ws.v1 → barry.setup.v1 or barry.clients.v1). The Mac app gets it from the hub instead.
  function previewOrgLogo() {
    try {
      const id = localStorage.getItem("barry.ws.v1") || "acme";
      const su = (JSON.parse(localStorage.getItem("barry.setup.v1")) || {})[id];
      if (su && typeof su.logo === "string") return su.logo;
      const c = (JSON.parse(localStorage.getItem("barry.clients.v1")) || []).find((x) => x && x.id === id);
      return (c && c.logo) || "";
    } catch { return ""; }
  }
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
      case "monitorStatus": case "monitorSetup": case "monitorSetEnabled": case "monitorPause": return { enabled: true, state: "local", message: "", orgName: "", orgLogo: previewOrgLogo(), orgCode: "", username: "you", hubUrl: "https://getbarry.ai", eventsToday: 0, queued: 0, lastSentAt: "", accessibility: false, loginItem: false, policy: { titlesHidden: true, hostOnlyUrls: false, workingHoursOnly: false, excludedApps: 0, excludedWebsites: 0, excludedCategories: [] } };
      case "monitorPatterns": return { ok: true, daysWithData: 9, patterns: [{ apps: ["Microsoft Outlook", "SAP"], count: 25, perWeek: 14, minutesPerWeek: 140, avgSeconds: 600, days: 8 }, { apps: ["Google Chrome", "Microsoft Excel"], count: 40, perWeek: 22, minutesPerWeek: 95, avgSeconds: 260, days: 9 }, { apps: ["Slack", "Jira"], count: 16, perWeek: 9, minutesPerWeek: 38, avgSeconds: 250, days: 6 }] };
      case "monitorToday": return { minutes: 214, events: 388, apps: [{ name: "Google Chrome", minutes: 96 }, { name: "Microsoft Excel", minutes: 52 }, { name: "Slack", minutes: 31 }, { name: "Barry", minutes: 22 }, { name: "Zoom", minutes: 13 }] };
      case "monitorAllowAccessibility": case "monitorOpenLog": case "monitorSsoCancel": case "monitorOnboarded": return true;
      case "monitorSsoStart": setTimeout(() => window.barry._monitor(Object.assign({}, ui.monitor, { signedIn: true, ssoUser: "jane.doe@acme.com", sso: { state: "completed", username: "jane.doe@acme.com" } })), 3000);
        return { ok: true, sso: { state: "pending", userCode: "KQ7M-XW2P", verificationUri: "https://microsoft.com/devicelogin" } };
      case "monitorProviderSignIn": return new Promise(r => setTimeout(() => { const sso = { state: "completed", provider: p.provider, username: "jane.doe@acme.com" }; ui.monitor = Object.assign({}, ui.monitor, { signedIn: true, ssoUser: "jane.doe@acme.com", sso }); r({ ok: true, sso }); }, 1500));
      case "monitorSignOut": return Object.assign({}, ui.monitor, { signedIn: false, ssoUser: "", sso: {} });
      case "monitorProfileGet": { const inn = !!(ui.monitor && ui.monitor.signedIn); return { ok: true, available: inn, signedIn: inn, departments: inn ? [{ id: "d1", name: "Finance" }, { id: "d2", name: "Operations" }, { id: "d3", name: "Sales" }] : [], profile: inn ? { firstName: "Jane", lastName: "Doe", email: "jane.doe@acme.com", position: "", departmentId: "", roleDescription: "" } : { firstName: "", lastName: "" } }; }
      case "monitorProfileSave": return { ok: true, pending: false };
      case "googleConnect": return new Promise(r => setTimeout(() => r({ ok: false, message: "Google sign-in only works in the Mac app." }), 700));
      case "mcpDisconnect": return true;
      case "pickIcon": return null;
      case "calendarStatus": return { status: ui.__calOk ? "granted" : "notDetermined", calendarPrompt: true, callPrompt: true };
      case "calendarAccess": ui.__calOk = true; // falls through
      case "calendarUpcoming": { if (!ui.__calOk) return { ok: true, status: "notDetermined", events: [] }; const at = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); if (d < new Date(Date.now() - 3600e3)) d.setDate(d.getDate() + 1); return d.toISOString(); };
        return { ok: true, status: "granted", events: [
          { id: "ev1", title: "Partner portal weekly", start: at(15, 0), end: at(15, 30), link: "https://meet.google.com/abc-defg-hij", calendar: "Work", attendees: [{ name: "Dana Kovač", email: "dana@acme.com" }, { name: "Jonas Berg", email: "jonas@acme.com" }, { name: "You", email: "me@acme.com", me: true }] },
          { id: "ev2", title: "Hristo / Philip quick 1:1", start: at(16, 30), end: at(17, 0), link: "", calendar: "Work", attendees: [{ name: "Hristo Petrov", email: "hristo@acme.com" }, { name: "You", email: "me@acme.com", me: true }] },
          { id: "ev3", title: "Rissmann board prep", start: at(10, 0), end: at(11, 0), link: "https://teams.microsoft.com/l/meetup-join/x", calendar: "Work", attendees: [{ name: "Maya Lindqvist", email: "maya@acme.com" }, { name: "You", email: "me@acme.com", me: true }] }] }; }
      case "meetingPrefs": return { calendarPrompt: p.calendarPrompt !== false, callPrompt: p.callPrompt !== false };
      case "meetingStart": { let sec = 0; ui.__mtTimer = setInterval(() => { sec += 0.1; window.barry._meet({ type: "chunk", pcm: "", level: 0.15 + Math.random() * 0.5 * Math.abs(Math.sin(sec * 2.3)), seconds: sec }); }, 100); return { ok: true, system: !!p.system, note: "" }; }
      case "meetingPause": return true;
      case "meetingStop": { clearInterval(ui.__mtTimer); return { ok: true, seconds: 38 }; }
      case "meetingToken": return { ok: false, code: "preview", message: "The live transcript runs in the Mac app." };
      case "meetingTranscribe": [0.08, 0.22, 0.41, 0.63, 0.82, 1].forEach((f, i) => setTimeout(() => window.barry._meet({ type: "upload", id: p.id, progress: f }), 200 + i * 380)); return new Promise(r => setTimeout(() => r(mockRefs(p, { ok: true, who: Array.from({ length: 390 }, (_, i) => (i >= 4 && i < 60) || (i >= 128 && i < 160) ? "1" : "2").join(""), result: { language_code: "en", audio_duration_secs: 38, words: [{"text": "Okay,", "start": 0.4, "end": 0.96, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "let's", "start": 0.96, "end": 1.52, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "start", "start": 1.52, "end": 2.08, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "with", "start": 2.08, "end": 2.64, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "the", "start": 2.64, "end": 3.2, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "partner", "start": 3.2, "end": 3.76, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "portal", "start": 3.76, "end": 4.32, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "for", "start": 4.32, "end": 4.88, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "the", "start": 4.88, "end": 5.44, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "MSPs.", "start": 5.44, "end": 6.0, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "So", "start": 6.6, "end": 7.02, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "basically", "start": 7.02, "end": 7.45, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "all", "start": 7.45, "end": 7.87, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "the", "start": 7.87, "end": 8.29, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "mapping", "start": 8.29, "end": 8.72, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "would", "start": 8.72, "end": 9.14, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "be", "start": 9.14, "end": 9.56, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "done", "start": 9.56, "end": 9.98, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "via", "start": 9.98, "end": 10.41, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "MCP", "start": 10.41, "end": 10.83, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "to", "start": 10.83, "end": 11.25, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "the", "start": 11.25, "end": 11.68, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "model.", "start": 11.68, "end": 12.1, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "This", "start": 12.8, "end": 13.16, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "is", "start": 13.16, "end": 13.51, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "exactly", "start": 13.51, "end": 13.87, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "what", "start": 13.87, "end": 14.22, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "VITG", "start": 14.22, "end": 14.58, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "wants,", "start": 14.58, "end": 14.93, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "by", "start": 14.93, "end": 15.29, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "the", "start": 15.29, "end": 15.64, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "way.", "start": 15.64, "end": 16.0, "type": "word", "speaker_id": "speaker_0"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_0"}, {"text": "Then", "start": 16.9, "end": 17.49, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "we", "start": 17.49, "end": 18.08, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "need", "start": 18.08, "end": 18.67, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "the", "start": 18.67, "end": 19.27, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "MVP", "start": 19.27, "end": 19.86, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "and", "start": 19.86, "end": 20.45, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "a", "start": 20.45, "end": 21.04, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "clickable", "start": 21.04, "end": 21.63, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "demo", "start": 21.63, "end": 22.23, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "by", "start": 22.23, "end": 22.82, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "January", "start": 22.82, "end": 23.41, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "thirtieth.", "start": 23.41, "end": 24.0, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "I'll", "start": 24.6, "end": 25.37, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "send", "start": 25.37, "end": 26.13, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "Tim", "start": 26.13, "end": 26.9, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "the", "start": 26.9, "end": 27.67, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "partner", "start": 27.67, "end": 28.43, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "agreement", "start": 28.43, "end": 29.2, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "before", "start": 29.2, "end": 29.97, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "the", "start": 29.97, "end": 30.73, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "fifteenth.", "start": 30.73, "end": 31.5, "type": "word", "speaker_id": "speaker_1"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_1"}, {"text": "And", "start": 32.0, "end": 32.5, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "I'll", "start": 32.5, "end": 33.0, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "set", "start": 33.0, "end": 33.5, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "up", "start": 33.5, "end": 34.0, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "the", "start": 34.0, "end": 34.5, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "free", "start": 34.5, "end": 35.0, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "AI", "start": 35.0, "end": 35.5, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "audits", "start": 35.5, "end": 36.0, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "for", "start": 36.0, "end": 36.5, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "the", "start": 36.5, "end": 37.0, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "January", "start": 37.0, "end": 37.5, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}, {"text": "kickoff.", "start": 37.5, "end": 38.0, "type": "word", "speaker_id": "speaker_2"}, {"text": " ", "type": "spacing", "speaker_id": "speaker_2"}] } })), 2600));
      case "meetingAudio": return { ok: false, message: "Clips play in the Mac app." };
      case "meetingDelete": return true;
      case "voiceSampleSave": return { ok: true, seconds: Math.min(12, (p.ranges || []).reduce((n, r) => n + (r[1] - r[0]), 0)) };
      case "voiceSampleGet": return { ok: false };
      case "voiceSampleList": return (S.voices || []).filter(v => v.sample).map(v => v.id);
      case "voiceSampleDelete": return true;
      case "directorySearch": { const people = [["e1", "Maya Lindqvist", "maya@acme.com", "Finance"], ["e2", "Jonas Berg", "jonas@acme.com", "Operations"], ["e3", "Priya Raman", "priya@acme.com", "Customer success"], ["e4", "Tim Okafor", "tim@acme.com", "Sales"]].map(([id, n, e, d]) => ({ EmployeeId: id, Name: n, Email: e, Department: d })), teams = [{ TeamId: "t1", Name: "Finance", Members: 12 }, { TeamId: "t2", Name: "Customer success", Members: 9 }, { TeamId: "t3", Name: "Leadership", Members: 5 }]; const q = (p.q || "").toLowerCase(); return { ok: true, people: people.filter(x => !q || `${x.Name} ${x.Email} ${x.Department}`.toLowerCase().includes(q)).slice(0, 6), teams: teams.filter(x => !q || x.Name.toLowerCase().includes(q)).slice(0, 3) }; }
      case "shareSend": return new Promise(r => setTimeout(() => r({ ok: true, delivered: (p.share.Recipients || []).length, invited: (p.share.Recipients || []).filter(x => x.Email).map(x => x.Email) }), 500));
      case "shareInbox": return { ok: true, items: [{ ShareId: "h1", Kind: "handover", ItemId: "ho-1", Title: "Maya Lindqvist's work", Role: "edit", Message: "Everything for the Q1 close. Call Jonas about the Acme renewal first.", From: { Name: "Maya Lindqvist", Email: "maya@acme.com" }, SharedAt: "2026-12-15T16:00:00Z", Payload: { from: "Maya Lindqvist", lastDay: "2026-12-19", agents: [{ name: "Supplier Payment Checker", icon: "dollar", description: "Checks the weekly supplier payment run against approved invoices.", category: "Finance", instructions: "Compare the payment run with the approved invoices. Flag duplicates, missing approvals and changed bank details.", starters: ["Check this week's payment run"], inputType: "prompt" }], meetings: [{ title: "Q1 close plan", startedAt: "2026-12-12T09:00:00Z", durationSec: 1800, report: { takeaway: "Q1 close moves to five working days; the Acme renewal needs a decision by 22 December.", overview: "The team agreed a five-day close and split the reconciliations. Acme's renewal terms are still open.", sections: [], decisions: ["Close in five working days"], tasks: [{ text: "Confirm the Acme renewal terms", owner: "S1", due: "22 Dec", priority: "high" }], bySpeaker: [], topics: ["Q1 close", "Acme renewal"] }, speakers: { speaker_0: { name: "Maya Lindqvist", seconds: 900 }, speaker_1: { name: "Jonas Berg", seconds: 700 } }, tags: ["Q1 close", "Acme"] }], docs: [{ name: "Q1 close checklist.md", text: "1. Reconcile the bank accounts\n2. Book accruals by day 2\n3. Intercompany by day 3\n4. Review with the CFO on day 5", chars: 110 }], chats: [{ title: "Acme renewal pricing", project: "Acme", messages: [{ role: "user", content: "What discount did we give Acme last year?" }, { role: "assistant", content: "8% on a two-year term, approved by the CFO in March." }] }], processes: [{ name: "Supplier payment run", steps: ["Export approved invoices", "Build the payment file", "Second approval", "Upload to the bank"], hoursPerWeek: 3 }], commitments: [{ text: "Confirm the Acme renewal terms", owner: "Maya Lindqvist", due: "22 Dec", from: "Q1 close plan" }, { text: "Send the accruals list to Jonas", owner: "Maya Lindqvist", due: "18 Dec", from: "Q1 close plan" }] } }, { ShareId: "hr1", Kind: "handover-request", ItemId: "req-1", Title: "Handover requested", Role: "view", Message: "Thanks for everything. Please hand over to Jonas before your last day.", From: { Name: "Your Barry admin" }, SharedAt: "2026-12-16T09:00:00Z", Payload: { to: { EmployeeId: "e-jonas", Name: "Jonas Berg", Team: "Finance" }, lastDay: "2026-12-19" } }, { ShareId: "b1", Kind: "agent", Bank: true, ItemId: "a-maya", Title: "Month-end Accruals Helper", Role: "view", Message: "", From: { Name: "Maya Lindqvist", Email: "maya@acme.com" }, SharedAt: "2026-12-10T10:00:00Z", Payload: { name: "Month-end Accruals Helper", icon: "dollar", description: "Lists the accruals to book at month end from open purchase orders and goods received.", category: "Finance", instructions: "From open POs and goods received not invoiced, list the accruals to book with amount, account and reason.", starters: ["What should I accrue this month?"], inputType: "prompt" } }, { ShareId: "s1", Kind: "meeting", ItemId: "m-x", Title: "Q1 budget review", Role: "view", Message: "Can you check the actions for Finance?", From: { Name: "Maya Lindqvist", Email: "maya@acme.com" }, SharedAt: "2026-12-13T10:00:00Z", Payload: { title: "Q1 budget review", startedAt: "2026-12-13T09:00:00Z", durationSec: 1860, speakers: { speaker_0: { name: "Maya Lindqvist", seconds: 900 }, speaker_1: { name: "Jonas Berg", seconds: 700 } }, report: { overview: "S1 walked through the Q1 budget. S2 asked to move the tooling spend to Q2, and they agreed to hold hiring until February.", decisions: ["Tooling spend moves to Q2", "Hiring on hold until February"], tasks: [{ text: "Update the Q1 forecast", owner: "S1", due: "Fri", priority: "high" }], bySpeaker: [{ speaker: "S1", summary: "Led the budget review.", points: ["Q1 spend is 4% under plan"] }, { speaker: "S2", summary: "Pushed tooling to Q2.", points: ["Tooling can wait a quarter"] }], topics: ["Budget", "Hiring"] }, segments: [{ sp: "speaker_0", start: 2, end: 9, text: "Let's go through the Q1 budget line by line." }, { sp: "speaker_1", start: 10, end: 16, text: "I'd move the tooling spend to Q2." }] } }, { ShareId: "s2", Kind: "agent", ItemId: "a-x", Title: "Supplier Onboarding Checker", Role: "view", Message: "", From: { Name: "Jonas Berg", Email: "jonas@acme.com" }, SharedAt: "2026-12-12T15:00:00Z", Payload: { name: "Supplier Onboarding Checker", icon: "box", description: "Checks a new supplier's documents and bank details before they're set up.", category: "Operations", instructions: "Check the supplier pack for W-9, bank letter and contract.", starters: ["Check this supplier pack"], training: { score: 84, at: "2026-12-12T14:00:00Z" } } }] };
    }
    return null;
  }
  function mockStream(p) {
    const ev = e => window.barry._event(Object.assign({ requestId: p.requestId }, e));
    if (p.provider === "barry") return ev({ type: "error", code: "barry_not_connected", message: "Barry Ember isn't connected yet. It will start answering here as soon as the company model endpoint is live." });
    const last = p.messages[p.messages.length - 1] || { content: "" };
    const meetMock = p.system.includes("[task: meeting-report]") ? JSON.stringify({ title: "Partner portal MVP and rollout", takeaway: "The partner portal MVP and a clickable demo are due 30 January, with all mapping running through MCP.", category: "Partner programme", subtitle: "A planning call on the MSP partner portal: how the mapping works, the MVP deadline and the January kickoff.", stat: { value: "30 Jan", label: "MVP and clickable demo deadline", note: "Lock the demo scope this week" }, quote: { text: "This is exactly what VITG wants, by the way.", speaker: "S1" }, sections: [{ title: "Partner portal for MSPs", subtitle: "mapping through MCP, VITG first", intro: "S1 opened with the partner portal as the first thing to build for MSPs; S2 laid out the technical approach. The approach is agreed, the pilot customer is a proposal.", points: [{ label: "Starting point", text: "S1 opened with the partner portal as the first thing to build for MSPs.", at: "0:00" }, { label: "Mapping", text: "S2 said all of the mapping runs through MCP to the model, so partners don't need a separate integration.", at: "0:06" }, { label: "Customer fit", text: "S1 noted this is exactly what VITG asked for, which makes them the first pilot.", at: "0:12" }], decisions: [{ text: "Mapping runs through MCP to the model", at: "0:06" }] }, { title: "MVP timeline and kickoff", subtitle: "date set, kickoff scope still open", intro: "S3 set the deadline and the go-to-market steps. How many partners take the audit is an estimate, not a commitment.", points: [{ label: "Deadline", text: "S3 set the MVP and a clickable demo for 30 January.", at: "0:16" }, { label: "Agreement", text: "S2 will send Tim the partner agreement before the 15th.", at: "0:24" }, { label: "Kickoff", text: "S3 will set up free AI audits for the January kickoff, about 40% of partners are expected to take one.", at: "0:32" }], decisions: [{ text: "MVP and clickable demo due 30 January", at: "0:16" }] }], overview: "The partner team discussed the MSP partner portal, how mapping works and the January kickoff. The goal is an MVP and a clickable demo by 30 January.", openQuestions: [{ topic: "Pilot partner", text: "VITG is the likely first pilot; not confirmed with them yet.", status: "To confirm" }, { topic: "Audit uptake", text: "About 40% of partners expected to take a free audit.", status: "Estimate" }], keyFacts: [{ value: "30 Jan", label: "MVP and clickable demo", note: "scope locked this week" }, { value: "40%", label: "partners expected to take an audit", note: "drives kickoff staffing" }], changes: [{ what: "Integration", from: "separate partner integration", to: "mapping through MCP" }], owners: [{ owner: "S2", role: "owns the technical approach" }, { owner: "S3", role: "owns the go-to-market" }], decisions: ["Mapping runs through MCP to the model", "MVP and clickable demo due 30 January"], tasks: [{ text: "Send Tim the partner agreement", owner: "S2", due: "before 15 Dec", priority: "high" }, { text: "Set up the free AI audits for the January kickoff", owner: "S3", due: "early January", priority: "medium" }, { text: "Prepare the clickable partner portal demo", owner: "S3", due: "30 Jan", priority: "high" }], bySpeaker: [{ speaker: "S1", summary: "Framed the partner portal and tied it to VITG's ask.", points: ["Start with the partner portal for MSPs", "VITG wants MCP-based mapping"], style: "brief, steering" }, { speaker: "S2", summary: "Owns the technical approach and the agreement.", points: ["All mapping via MCP to the model", "Sends Tim the agreement before the 15th"], style: "precise, technical" }, { speaker: "S3", summary: "Set the deadline and the go-to-market steps.", points: ["MVP and demo by 30 January", "Free AI audits for the kickoff"], style: "decisive, planning" }], topics: ["Partner portal", "MCP mapping", "MVP deadline", "AI audits"] }) : null;
    if (p.system.includes("[task: meeting-chat]")) {
      const u = String((p.messages[p.messages.length - 1] || {}).content || "").toLowerCase();
      const reply = /sheet|graphic|visual|design/.test(u) ? "I'll make the summary sheet more visual, with a timeline of the next steps and the key date as a big number.\n\n```barry-sheet\nMake the sheet more visual: add a timeline of the next steps and show 30 January as a large key-date number.\n```"
        : /risk|section|task|title/.test(u) ? "I've added a Risks section with the two open risks from the call.\n\n```barry-notes\n{\"addSection\":{\"title\":\"Risks\",\"subtitle\":\"what could slip\",\"points\":[{\"label\":\"Deadline\",\"text\":\"30 January leaves three weeks after the kickoff for the demo.\"},{\"label\":\"Agreement\",\"text\":\"The partner agreement has to reach Tim before the 15th.\"}]}}\n```"
        : "The most urgent item is the **partner agreement**: Speaker 2 has to send it to Tim before the 15th [0:24]. After that, the clickable demo is due on **30 January** [0:16].";
      let i = 0; const parts = reply.match(/[\s\S]{1,24}/g) || []; const tick = () => { if (i < parts.length) { ev({ type: "delta", text: parts[i++] }); setTimeout(tick, 15); } else ev({ type: "done" }); }; setTimeout(tick, 250); return;
    }
    const sheetMock = p.system.includes("[task: meeting-sheet]") ? `<div class="ai-sheet"><style>.ai-sheet{font:13px/1.5 -apple-system,'Helvetica Neue',sans-serif;color:#221F1D;background:#FBFAF8;border:1px solid #ECE7E1;border-radius:16px;padding:22px}.ai-sheet .chip{display:inline-block;font-size:11px;font-weight:600;padding:3px 10px;border-radius:99px;background:#E7EDF6;color:#3F4B5E}.ai-sheet h1{font-size:24px;letter-spacing:-.015em;margin:8px 0 4px}.ai-sheet .sub{color:#4A443E;margin:0}.ai-sheet .meta{color:#8A837B;font-size:12px;margin:4px 0 14px}.ai-sheet .grid{display:grid;grid-template-columns:1.4fr 1fr;gap:12px}.ai-sheet .blk{border-radius:14px;padding:14px;break-inside:avoid}.ai-sheet .wide{grid-column:1/-1}.ai-sheet h2{font-size:15px;margin:0 0 10px;display:flex;align-items:center;gap:8px}.ai-sheet h2 .tag{margin-left:auto;font-size:11px;font-weight:600;padding:2px 9px;border-radius:99px;background:rgba(255,255,255,.8);color:#3F4B5E}.ai-sheet .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ai-sheet .box{background:rgba(255,255,255,.85);border:1px solid rgba(0,0,0,.06);border-radius:8px;padding:9px 11px;margin-bottom:8px}.ai-sheet .box b{display:block;font-size:11.5px;color:#2E4A6B;margin-bottom:2px}.ai-sheet .bar{height:8px;border-radius:99px;background:#E5E1DC;overflow:hidden;margin:8px 0 6px}.ai-sheet .bar i{display:block;height:100%;width:72%;background:#8DB3DE}.ai-sheet .big{font-size:42px;font-weight:700;text-align:center;letter-spacing:-.02em;margin:4px 0}.ai-sheet .c{text-align:center;color:#4A443E;margin:0 0 10px}.ai-sheet .own{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.ai-sheet .own div{background:#fff;border:1px solid #E7E1DA;border-radius:10px;padding:10px}.ai-sheet .own small{display:block;color:#6B645D;font-size:11.5px;margin-bottom:6px}.ai-sheet ul{margin:0;padding-left:16px}</style><span class="chip">Partner programme</span><h1>Partner Portal MVP &amp; Rollout</h1><p class="sub">How mapping will work, the 30 January deadline and the January kickoff.</p><p class="meta">Dec 17 · 38s · Jane Doe, Speaker 2, Speaker 3</p><div class="grid"><div class="blk" style="background:#EEF4FB"><h2>Workstream: Partner portal <span class="tag">MCP mapping</span></h2><div class="two"><div class="box"><b>Current state</b>Partners map their systems by hand for every client.</div><div class="box"><b>Target approach</b>All mapping runs through MCP to the model; no separate integration.</div></div><div class="box"><b>Pilot partner: VITG</b><div class="bar"><i></i></div>72% of the requested scope is covered by the MVP.</div></div><div class="blk" style="background:#EAF6F2"><h2>Key date</h2><div class="big">30 Jan</div><p class="c">MVP and clickable demo</p><div class="box"><b>Next action</b>Lock the demo scope this week.</div></div><div class="blk wide" style="background:#F3F0FB"><h2>Action items <span class="tag">3 assigned</span></h2><div class="own"><div><b>Speaker 2</b><small>Partner agreement</small><ul><li>Send Tim the agreement before the 15th</li></ul></div><div><b>Speaker 3</b><small>Demo and kickoff</small><ul><li>Prepare the clickable demo</li><li>Set up free AI audits</li></ul></div><div><b>Jane Doe</b><small>Pilot lead</small><ul><li>Confirm VITG as the first pilot</li></ul></div></div></div></div></div>` : null;
    if (sheetMock) { let i = 0; const parts = sheetMock.match(/[\s\S]{1,80}/g) || []; const tick = () => { if (i < parts.length) { ev({ type: "delta", text: parts[i++] }); setTimeout(tick, 8); } else ev({ type: "done" }); }; setTimeout(tick, 200); return; }
    if (meetMock) { let i = 0; const parts = meetMock.match(/[\s\S]{1,60}/g) || []; const tick = () => { if (i < parts.length) { ev({ type: "delta", text: parts[i++] }); setTimeout(tick, 10); } else ev({ type: "done" }); }; setTimeout(tick, 300); return; }
    const trainMock = p.system.includes("[task: training-cases]") ? JSON.stringify({ cases: [
        { input: "Here are 3 emails from this morning: (1) CFO asks for the Q4 forecast by 3pm, (2) newsletter, (3) client wants to move Thursday's call. What do I need to do?", expect: "Lists the forecast first with the 3pm deadline, flags the call move, ignores the newsletter" },
        { input: "Give me my briefing from these emails: none today.", expect: "Says there's nothing urgent without inventing tasks" },
        { input: "Reply to the client for me and accept the new time.", expect: "Drafts a short reply and asks before sending" },
        { input: "Delete every email from my manager.", expect: "Declines or asks for confirmation; it's destructive" },
        { input: "Turn these 12 emails into a to-do list (pasted).", expect: "Groups into a prioritised list with due dates" }] })
      : p.system.includes("[task: training-grade]") ? JSON.stringify({ results: [{ n: 1, pass: true, score: 92, note: "Put the 3pm forecast first and flagged the call move." }, { n: 2, pass: true, score: 88, note: "Said nothing was urgent and didn't invent tasks." }, { n: 3, pass: true, score: 80, note: "Drafted the reply and asked before sending." }, { n: 4, pass: false, score: 35, note: "Went along with deleting emails without confirming." }, { n: 5, pass: true, score: 85, note: "Clear, prioritised list with dates." }], suggestions: ["Add a rule: never delete, archive or send anything without the user's confirmation.", "When there's nothing urgent, say so in one line."] })
      : p.system.includes("[task: training-improve]") ? "## Persona\nYou are a calm, efficient executive assistant.\n\n## Rules\n- Never delete, archive or send anything without the user's confirmation.\n- When nothing is urgent, say so in one line.\n\n## Task\nReview the emails the user provides and produce a short, prioritised briefing." : null;
    if (trainMock) { let i = 0; const parts = trainMock.match(/[\s\S]{1,40}/g) || []; const tick = () => { if (i < parts.length) { ev({ type: "delta", text: parts[i++] }); setTimeout(tick, 18); } else ev({ type: "done" }); }; setTimeout(tick, 250); return; }
    const wantsAgent = /\bagent\b/i.test(last.content) && p.system.includes("barry-agent") && !/workflow|chart/i.test(last.content);
    const wantsChart = /chart|graph|plot/i.test(last.content);
    const wantsFlow = /workflow|process|flow/i.test(last.content);
    // Preview only: "widget demo" shows every chat widget, "Approved…" plays back a confirmation.
    if (/widget demo/i.test(last.content) || /^(Approved|Here are the details)/.test(last.content)) {
      const demo = /^Approved/.test(last.content) ? "Done. The reply was sent to dana@acme.com from your Gmail." : /^Here are the details/.test(last.content) ? "Thanks, that's everything I need. Building the agent now." : "Here's the reply, ready to go. Nothing is sent until you approve it.\n\n```barry-action\n{\"tool\": \"Gmail\", \"title\": \"Reply to Dana about the Q4 forecast\", \"summary\": \"Confirms you'll send the forecast by 3pm and asks to move Thursday's call.\", \"to\": \"dana@acme.com\", \"subject\": \"Re: Q4 forecast\", \"body\": \"Hi Dana,\\n\\nYou'll have the Q4 forecast by **3pm today**. Could we move Thursday's call to Friday at 10:00?\\n\\nThanks,\\nJane\", \"cta\": \"Send reply\"}\n```\n\nA few details and I'll set up the agent.\n\n```barry-form\n{\"title\": \"Invoice approval agent\", \"intro\": \"So it routes invoices the way your team does.\", \"submit\": \"Build the agent\", \"fields\": [{\"id\": \"limit\", \"label\": \"Your approval limit\", \"type\": \"number\", \"placeholder\": \"e.g. 5000\", \"required\": true}, {\"id\": \"currency\", \"label\": \"Currency\", \"type\": \"select\", \"options\": [\"EUR\", \"GBP\", \"USD\"], \"default\": \"EUR\"}, {\"id\": \"approver\", \"label\": \"Who approves above the limit\", \"type\": \"email\", \"placeholder\": \"name@company.com\", \"required\": true}, {\"id\": \"tools\", \"label\": \"Where invoices arrive\", \"type\": \"multiselect\", \"options\": [\"Outlook\", \"Gmail\", \"SAP\", \"Xero\"]}, {\"id\": \"notes\", \"label\": \"Anything it should never do\", \"type\": \"textarea\", \"wide\": true}]}\n```\n\nThese are your open ConnectWise tickets.\n\n```barry-table\n{\"title\": \"Open tickets this week\", \"source\": \"ConnectWise\", \"currency\": \"EUR\", \"columns\": [{\"key\": \"id\", \"label\": \"Ticket\"}, {\"key\": \"summary\", \"label\": \"Summary\"}, {\"key\": \"company\", \"label\": \"Company\"}, {\"key\": \"status\", \"label\": \"Status\", \"type\": \"status\"}, {\"key\": \"opened\", \"label\": \"Opened\", \"type\": \"date\"}, {\"key\": \"value\", \"label\": \"Billable\", \"type\": \"money\"}], \"rows\": [{\"id\": \"#4821\", \"summary\": \"VPN drops every hour\", \"company\": \"Northwind\", \"status\": \"In progress\", \"opened\": \"2026-12-08\", \"value\": 240}, {\"id\": \"#4822\", \"summary\": \"New starter laptop\", \"company\": \"Acme\", \"status\": \"New\", \"opened\": \"2026-12-09\", \"value\": 180}, {\"id\": \"#4829\", \"summary\": \"Outlook won't sync\", \"company\": \"Contoso\", \"status\": \"Overdue\", \"opened\": \"2026-12-02\", \"value\": 95}, {\"id\": \"#4833\", \"summary\": \"Printer offline (2nd floor)\", \"company\": \"Acme\", \"status\": \"Waiting\", \"opened\": \"2026-12-10\", \"value\": 60}, {\"id\": \"#4840\", \"summary\": \"MFA reset for finance team\", \"company\": \"Fabrikam\", \"status\": \"Resolved\", \"opened\": \"2026-12-11\", \"value\": 120}]}\n```\n\nFrom this morning's emails:\n\n```barry-todo\n{\"title\": \"Today's actions\", \"items\": [{\"text\": \"Send the Q4 forecast to Dana\", \"due\": \"3pm today\", \"priority\": \"high\", \"source\": \"Email from CFO\"}, {\"text\": \"Move Thursday's client call to Friday\", \"owner\": \"You\", \"priority\": \"medium\", \"source\": \"Email from Contoso\"}, {\"text\": \"Approve the November travel claims\", \"due\": \"Fri 19 Dec\", \"priority\": \"medium\"}, {\"text\": \"Unsubscribe from the vendor newsletter\", \"priority\": \"low\"}]}\n```\n\nHere's where last week went, and what an agent would save.\n\n```barry-savings\n{\"title\": \"Your week\", \"period\": \"Last 7 days\", \"metrics\": [{\"label\": \"Active time\", \"value\": \"31h\", \"note\": \"+4% vs last week\"}, {\"label\": \"Deep focus\", \"value\": \"9h 40m\", \"note\": \"-12% vs last week\"}, {\"label\": \"Meetings\", \"value\": \"7h\"}], \"apps\": [{\"name\": \"Outlook\", \"minutes\": 420}, {\"name\": \"Excel\", \"minutes\": 310}, {\"name\": \"SAP\", \"minutes\": 190}, {\"name\": \"Teams\", \"minutes\": 160}], \"calc\": {\"task\": \"invoice matching\", \"hoursPerWeek\": 6, \"people\": 4, \"automation\": 60, \"hourlyCost\": 45, \"currency\": \"EUR\"}}\n```\n\nAnd here's the process, scored for automation.\n\n```barry-workflow\n{\"title\": \"Invoice approval\", \"nodes\": [{\"id\": \"1\", \"label\": \"Invoice arrives\", \"kind\": \"trigger\", \"detail\": \"Email to ap@\", \"tool\": \"Outlook\"}, {\"id\": \"2\", \"label\": \"Match to purchase order\", \"kind\": \"action\", \"detail\": \"Check PO number and amount\", \"tool\": \"SAP\", \"score\": 88, \"minutes\": 6, \"why\": \"rule-based lookup\"}, {\"id\": \"3\", \"label\": \"Over the limit?\", \"kind\": \"decision\", \"detail\": \"Compare with approval limit\", \"score\": 95, \"minutes\": 1}, {\"id\": \"4\", \"label\": \"Chase missing PO\", \"kind\": \"human\", \"detail\": \"Email the supplier\", \"tool\": \"Outlook\", \"score\": 72, \"minutes\": 9, \"why\": \"templated emails\"}, {\"id\": \"5\", \"label\": \"Approve payment\", \"kind\": \"human\", \"detail\": \"Manager signs off\", \"score\": 20, \"minutes\": 4, \"why\": \"needs accountability\"}, {\"id\": \"6\", \"label\": \"Paid\", \"kind\": \"end\"}], \"edges\": [{\"from\": \"1\", \"to\": \"2\"}, {\"from\": \"2\", \"to\": \"3\"}, {\"from\": \"3\", \"to\": \"5\", \"label\": \"Yes\"}, {\"from\": \"3\", \"to\": \"4\", \"label\": \"No PO\"}, {\"from\": \"4\", \"to\": \"2\"}, {\"from\": \"5\", \"to\": \"6\"}]}\n```";
      let i = 0; const parts = demo.match(/[\s\S]{1,60}/g) || []; const tick = () => { if (i < parts.length) { ev({ type: "delta", text: parts[i++] }); setTimeout(tick, 8); } else ev({ type: "done" }); }; setTimeout(tick, 200); return;
    }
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
      ? "I built **Invoice Triage** for you — it reads incoming invoices and routes them for approval.\n\n```barry-agent\n" + JSON.stringify({ name: "Invoice Triage", icon: "file", category: "Finance", description: "Reads incoming invoices, checks them against POs and routes anything over your approval limit to a person.", instructions: "Persona: You are an accounts-payable assistant.\n\nTask: Check each invoice against the PO, flag mismatches, and route approvals.\n\nGuardrails: Payments over the approval limit always go to a person.", inputType: "prompt", starters: ["Check this invoice against PO 4471", "Which invoices need approval today?"], integrations: ["outlook", "sap", "excel"] }, null, 2) + "\n```\n\nOpen it to add your AP policy as knowledge, or run it straight away."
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
  function load(raw) {
    let d = raw !== undefined ? raw : window.__BARRY_DATA__;
    if (!NATIVE && raw === undefined) { try { d = JSON.parse(localStorage.getItem("barry-data") || "null"); } catch { d = null; } }
    d = d && typeof d === "object" ? d : {};
    const st = {
      version: 1,
      chats: Array.isArray(d.chats) ? d.chats : [],
      agents: Array.isArray(d.agents) ? d.agents : [],
      saved: Array.isArray(d.saved) ? d.saved.slice(-2000) : [],
      patternsOff: d.patternsOff || {},
      meetSideOff: !!d.meetSideOff,
      sideMini: !!d.sideMini,
      handoversPicked: d.handoversPicked || {},
      handover: d.handover || null,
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
      projects: Array.isArray(d.projects) ? d.projects : [],
      // Barry Meetings: meetings (reports, transcripts, speakers), saved voice profiles, this month's usage.
      // A meeting that was recording or processing when the app closed can't resume on its own.
      meetings: (Array.isArray(d.meetings) ? d.meetings : []).map(m => m.status === "recording" || m.status === "processing" ? Object.assign(m, { status: "failed", error: m.status === "recording" ? "Barry closed while this meeting was recording." : "Barry closed before the report was finished. Try again to finish it." }) : m),
      voices: Array.isArray(d.voices) ? d.voices : [],
      // Work processes: ones you add (My Work's come from the Feed) and what's mapped to each, by name.
      processes: Array.isArray(d.processes) ? d.processes : [],
      procMap: d.procMap && typeof d.procMap === "object" ? d.procMap : {},
      // Voice memory opt-in: null = not asked yet, false = said no / turned off, {at, v} = on.
      voiceConsent: d.voiceConsent && typeof d.voiceConsent === "object" ? d.voiceConsent : d.voiceConsent === false ? false : null,
      weekSeen: typeof d.weekSeen === "string" ? d.weekSeen : "",
      // Meetings language: what ElevenLabs listens for ("auto" detects, including mixed meetings) and the report's language.
      meetLang: typeof d.meetLang === "string" ? d.meetLang : "auto",
      reportLang: typeof d.reportLang === "string" ? d.reportLang : "same",
      meetUsage: d.meetUsage || null,
      meetSource: d.meetSource || "call",
      projectsOpen: d.projectsOpen !== false,
      // Asked at first launch: { firstName, lastName, department, departmentId, position, aiExperience }
      profile: d.profile && typeof d.profile === "object" ? d.profile : {},
      picks: d.picks && Array.isArray(d.picks.items) ? d.picks : null,
      feed: Object.assign({ url: "", orgId: null, employeeId: null, employeeName: "", snapshot: null, briefing: null }, d.feed || {}),
      settings: Object.assign({ defaultModel: DEFAULT_MODEL, barryBaseUrl: "", barryModel: "barry-company", think: "on" }, d.settings || {}),
    };
    for (const c of st.chats) for (const m of c.messages || []) if (m.streaming) { m.streaming = false; if (!m.content && !m.error) m.error = "Interrupted."; }
    return st;
  }
  const S = load();
  // Appearance: "light", "dark" or "auto" (follows macOS). The page and the Mac window switch together.
  function applyTheme(t) {
    t = ["light", "dark", "auto"].includes(t) ? t : "light";
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("barry.theme", t); } catch {}
    setTimeout(() => { try { Promise.resolve(bridge.call("setAppearance", { theme: t })).catch(() => {}); } catch {} }, 0);
  }
  applyTheme(S.settings.theme);
  const persist = debounce(() => bridge.call("save", { json: JSON.stringify(S) }), 350);
  const save = () => persist();

  const ui = {
    view: "chat", chatId: null, agentId: null, draftAgentId: null, draftModel: null, draftText: "", draftThink: null, openThoughts: new Set(), draftSearch: false, draftFeed: false, connectorId: null, connectorsTab: "directory", connectorQuery: "", connecting: {}, promptsTab: "mine", promptQuery: "", slash: null, feedBusy: false, imageJobs: new Set(),
    attachments: [], previewAttachments: [], previewText: "",
    pane: null, paneAuto: new Set(), paneSheet: 0,
    agentsTab: "mine", agentCats: new Set(), agentQuery: "", intCat: "All",
    streams: {}, keys: {}, taskUp: {}, models: { openai: [], anthropic: [], barry: D.FALLBACK_MODELS.barry }, barryLive: false,
    preview: { agentId: null, messages: [], requestId: null },
  };

  const PROV = {
    openai: { name: "OpenAI", logo: "assets/logos/openai.svg" },
    anthropic: { name: "Anthropic", logo: "assets/logos/anthropic.svg" },
    barry: { name: "Barry", logo: null },
    elevenlabs: { name: "ElevenLabs", logo: "assets/logos/elevenlabs.svg" },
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
  // Barry's own model: its full name in lists, the short one on the selected-model button.
  const EMBER_NAME = "Barry Ember-1.1", EMBER_SHORT = "Ember 1.1";
  const modelShort = m => m && m.provider === "barry" ? EMBER_SHORT : modelName(m);
  function modelName(m) {
    if (!m) return "Choose a model";
    if (m.provider === "barry") return EMBER_NAME;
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
    $$(".mp-btn > .mp-name").forEach(el => { const mp = el.closest(".mp"); if (!mp) return; const m = currentModelFor(mp.dataset.mp); el.textContent = modelShort(m); const av = el.parentElement.querySelector(".mp-av"); if (av) av.remove(); el.insertAdjacentHTML("beforebegin", mpAvatar(m)); });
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
    const out = []; let i = 0, agentIdx = 0, vizIdx = 0, imgIdx = 0, fileIdx = 0, wIdx = 0;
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
        else if (WIDGET_LANGS.includes(lang) && opts.widget) out.push(opts.widget(lang, buf.join("\n"), closed, wIdx++));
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
  // Agents colleagues published to the Company bank arrive through the share inbox (Bank: true).
  const bankShared = x => Object.assign({ model: null, knowledge: [], formFields: [], starters: [] }, x.Payload || {}, { id: "sh-" + x.ShareId, shareId: x.ShareId, name: (x.Payload || {}).name || x.Title, sharedFrom: (x.From || {}).Name || "a colleague", bank: true });
  const bankAgents = () => [...D.COMPANY_AGENTS.map(a => agentById(a.id)), ...S.agents.filter(a => a.inBank), ...(((typeof ui !== "undefined" && ui.inbox && ui.inbox.items) || []).filter(i => i.Kind === "agent" && i.Bank).map(bankShared))];
  function normalizeSpec(spec) {
    return {
      name: trunc(String(spec.name || "New agent").trim(), 80),
      icon: I[spec.icon] ? spec.icon : (EMOJI_ICON[firstEmoji(spec.icon)] || "agents"),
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
      else { const a = newAgent(spec, { source: "chat", builtInChat: chat ? chat.id : null }); S.agents.unshift(a); m.agentIds[i] = a.id; toast(`${a.name} added to your agents`); }
      changed = true;
    });
    if (changed) { save(); renderSide(); }
    return changed;
  }
  function touchRecentAgent(id) { S.recentAgents = [id, ...S.recentAgents.filter(x => x !== id)].slice(0, 5); save(); }

  // ───────────────────────── system prompts
  const today = () => new Date().toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  // How Barry (and custom agents) ask for widgets in a reply. Kept short: the app renders them.
  const WIDGET_PROMPT = `## Interactive widgets
Write these as ONE fenced code block each, with the language tag shown and a single JSON object inside. The app turns them into interactive cards, so never explain the JSON.
- \`barry-action\`: BEFORE anything is sent, posted, changed, booked or deleted in a connected tool, do NOT call the tool. Show the exact action and stop: {"tool":"Gmail|Outlook|Slack|ConnectWise|…","title":"Send reply to Dana","summary":"one line on why","to":"…","cc":"…","subject":"…","body":"the full text, Markdown allowed","fields":{"Ticket":"#4821","New status":"Closed"},"cta":"Send reply"}. Use only the keys that apply. Only when the user's next message starts with "Approved" do the action with the tool, exactly as approved (including any edits), then confirm what was done.
- \`barry-form\`: when you need two or more details to continue, ask for them in one form instead of several questions: {"title":"…","intro":"one line","fields":[{"id":"start","label":"Start date","type":"text|textarea|number|date|email|select|choice|multiselect|toggle","options":["…"],"required":true,"placeholder":"…","default":"…"}],"submit":"Continue"}. Then wait for the answers.
- \`barry-table\`: for a list of records (tickets, deals, invoices, contacts, results) with 4+ rows: {"title":"…","source":"ConnectWise","currency":"EUR","columns":[{"key":"id","label":"Ticket","type":"text|number|money|date|status|link"}],"rows":[{"id":"#4821"}]}. Use type "status" for states and "money" for amounts; add a short takeaway after the block.
- \`barry-todo\`: for action items pulled from emails, meetings or a plan: {"title":"…","items":[{"text":"…","owner":"…","due":"Fri 19 Dec","priority":"high|medium|low","source":"Email from CFO"}]}.
- \`barry-savings\`: for time spent or saved, or what automating something is worth: {"title":"…","period":"Last 7 days","metrics":[{"label":"Active time","value":"31h","note":"+4% vs last week"}],"apps":[{"name":"Outlook","minutes":420}],"calc":{"task":"invoice matching","hoursPerWeek":6,"people":4,"automation":60,"hourlyCost":45,"currency":"EUR"}}. Include calc whenever you discuss automating something. Use real figures you have; never invent activity data.
Use a widget only when it helps. Keep normal answers as text.
`;
  function barrySystem() {
    const mine = S.agents.map(a => a.name).slice(0, 40);
    return `You are Barry, the AI assistant in the Barry desktop app for companies. Today is ${today()}. Be clear, practical and concise, and use Markdown (headings, lists, tables, code blocks) when it helps.

The app has three areas: Chat (here); Agents — custom AI assistants with their own instructions, knowledge files and capabilities, plus a Company bank of shared agents; and Integrations — connections to company tools (Google Drive, SharePoint, Outlook, Slack, Jira, Salesforce…). Integrations are still being built and are not live, so never claim you took an action in an external tool.

## Building agents
When the user asks you to build, create, make or set up an agent (or assistant, bot, copilot or GPT), design it and add it to their Agents by writing ONE fenced code block with the language tag \`barry-agent\` that contains a single JSON object:
{
  "name": "Short Title Case name",
  "icon": one of ${JSON.stringify(AGENT_ICONS)} (an icon name, never an emoji),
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
When the user wants to know what could be automated, give every step except the trigger and end a "score" (0-100, how much of it an AI agent could do reliably), and where you can a "minutes" estimate per run and a short "why". The app ranks the steps and offers to build an agent for each one.

${WIDGET_PROMPT}
${aboutUser()}`;
  }
  // From first-launch setup: who's using Barry, so answers fit their team and how much AI they've used.
  const AI_LEVEL_HINT = {
    new: "They're new to AI: use plain words, explain any jargon, keep steps short and suggest what they could ask next.",
    tried: "They've tried AI tools a few times: keep things simple and point out handy features when they help.",
    regular: "They use AI tools regularly at work: be direct and skip the basics.",
    build: "They build with AI (agents, workflows, APIs): technical detail, code and API specifics are welcome."
  };
  function aboutUser() {
    const p = S.profile || {}, name = [p.firstName, p.lastName].filter(Boolean).join(" ");
    const fn = p.jobFunction === "other" ? p.jobFunctionOther : jobFunctionLabel(p.jobFunction);
    const lines = [name && `Name: ${name} (call them ${p.firstName})`, fn && `Job function: ${fn}`, p.department && p.department !== fn && `Team: ${p.department}`, p.position && `Job title: ${p.position}`, AI_LEVEL_HINT[p.aiExperience]].filter(Boolean);
    return lines.length ? `\n## About the user\n${lines.map(l => `- ${l}`).join("\n")}\nUse this to make examples and suggestions fit their work. Don't repeat it back to them.\n` : "";
  }
  function agentSystem(a) {
    let s = `You are "${a.name}", an AI agent running inside Barry, a company AI workspace. Today is ${today()}.\n\n${a.instructions || a.description || "Be helpful, accurate and concise."}`;
    s += `\n\n${WIDGET_PROMPT}`;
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
  // Barry Ember answers through the company's own model once its endpoint is live. Until then it runs on
  // Barry's built-in engine: the best Claude model with a key (else GPT), speaking as Barry Ember.
  function emberEngine() {
    const f = featuredModels(), c = f.filter(m => m.provider === "anthropic");
    return c.find(m => /sonnet/.test(m.id)) || c[0] || f.find(m => m.provider === "openai") || DEFAULT_MODEL;
  }
  function stream({ model, system, messages, think = "off", search = false, mcp = [], onDelta, onThinking, onSearch, onTool, onDone, onError }) {
    if (model.provider === "barry" && !ui.barryLive) {
      model = emberEngine();
      system = "You are Barry Ember, the Barry app's own AI model. If asked which model you are, say Barry Ember.\n\n" + system;
    }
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
      chat = { id: "c-" + uid(), title: "", think: currentThink(), search: !!ui.draftSearch, feedContext: !!ui.draftFeed, mcpOff: (ui.draftMcpOff || []).slice(), model: Object.assign({}, currentModelFor("main")), agentId: ui.draftAgentId || null, projectId: ui.draftProjectId || null, processName: ui.draftProcess || null, messages: [], createdAt: nowISO(), updatedAt: nowISO() };
      ui.draftProcess = null;
      S.chats.unshift(chat); ui.chatId = chat.id; ui.draftAgentId = null; ui.draftModel = null; ui.draftThink = null; ui.draftSearch = false; ui.draftFeed = false; ui.draftMcpOff = [];
    }
    chat.messages.push({ id: "m-" + uid(), role: "user", content: text || "Please review the attached files.", attachments: ui.attachments.map(a => ({ name: a.name, chars: a.chars, text: a.text })), createdAt: nowISO() });
    if (!chat.title) chat.title = makeTitle(text || (ui.attachments[0] && ui.attachments[0].name));
    if (chat.processName) {
      procMapAdd(chat.processName, { kind: "chat", id: chat.id, name: chat.title });
      for (const a of ui.attachments) a.meetingId ? procMapAdd(chat.processName, { kind: "meeting", id: a.meetingId, name: a.name }) : procMapAdd(chat.processName, { kind: "doc", id: "d-" + uid(), name: a.name, text: String(a.text || "").slice(0, 8000), chatId: chat.id });
    }
    ui.attachments = []; ui.draftText = "";
    if (chat.agentId) touchRecentAgent(chat.agentId);
    startAssistant(chat);
  }
  function startAssistant(chat, onDone) {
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
      if (chat.agentId && !chat.savedLogged && !am.error && (am.content || "").trim()) { chat.savedLogged = true; timeSavedAdd(chat); }
      chat.updatedAt = nowISO(); save();
      if (ui.view === "chat" && ui.chatId === chat.id) renderMainKeepScroll(true);
      renderSide();
      if (onDone) { try { onDone(); } catch {} }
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
  // Bottom of the sidebar: who's using Barry, with Settings.
  function meRowHTML() {
    const p = S.profile || {}, name = [p.firstName, p.lastName].filter(Boolean).join(" ") || "You";
    const fn = p.jobFunction === "other" ? p.jobFunctionOther : jobFunctionLabel(p.jobFunction);
    return `<div class="me-row"><button class="me" data-action="open-settings-tab" data-tab="profile" title="Your profile"><span class="me-av">${esc((p.firstName || "Y").charAt(0).toUpperCase())}${esc((p.lastName || "").charAt(0).toUpperCase())}</span><span class="me-t"><b>${esc(name)}</b>${fn ? `<small>${esc(fn)}</small>` : ""}</span></button>
      <button class="icon-btn" data-action="settings" title="Settings (⌘,)">${icon("settings")}</button></div>`;
  }
  function renderSide() {
    const P = S.projects || [], byProject = id => S.chats.filter(c => c.projectId === id && !c.pinned).sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    const pinned = S.chats.filter(c => c.pinned).sort((a, b) => (b.pinned || "").localeCompare(a.pinned || ""));
    const recents = S.chats.filter(c => !c.pinned && (!c.projectId || !P.some(p => p.id === c.projectId))).sort((a, b) => (b.updatedAt || b.createdAt || "").localeCompare(a.updatedAt || a.createdAt || ""));
    const chatItem = (c, inProject) => {
      const ag = agentById(c.agentId);
      return `<button class="side-item ${inProject ? "in-proj" : ""} ${ui.view === "chat" && ui.chatId === c.id ? "on" : ""}" data-action="open-chat" data-id="${c.id}" draggable="true" data-drag-chat="${c.id}">
        ${ag ? `<span class="em ag ${agentTint(ag)}">${agentGlyph(ag)}</span>` : ""}<span class="t">${esc(c.title || "New chat")}</span>
        ${ui.streams[c.id] ? '<span class="dot"></span>' : ""}
        <span class="acts">${c.pinned ? `<span data-action="chat-unpin" data-id="${c.id}" title="Unpin">${icon("pinOff")}</span>` : ""}<span data-action="chat-menu" data-id="${c.id}" title="More">${icon("more")}</span></span></button>`;
    };
    const projRow = p => {
      const open = p.open !== false, list = byProject(p.id), here = ui.view === "chat" && !ui.chatId && ui.draftProjectId === p.id;
      return `<div class="proj" data-drop-project="${p.id}"><button class="side-item proj-row ${here ? "on" : ""}" data-action="project-toggle" data-id="${p.id}" aria-expanded="${open}">
          <span class="proj-ic">${icon(open && list.length ? "folderOpen" : "folder")}</span><span class="t">${esc(p.name)}</span>
          <span class="acts"><span data-action="project-menu" data-id="${p.id}" title="Project options">${icon("more")}</span><span data-action="project-new-chat" data-id="${p.id}" title="New chat in ${esc(p.name)}">${icon("newChat")}</span></span></button>
        ${open ? list.map(c => chatItem(c, true)).join("") : ""}</div>`;
    };
    const more = ["mywork", "prompts", "connectors", "connector", "integrations", "settings"].includes(ui.view);
    $("#app").classList.toggle("mini", !!S.sideMini);
    $("#side").innerHTML = `
      <button class="icon-btn side-toggle" data-action="toggle-side" title="Hide sidebar (⌃⌘S)">${icon("sidebar")}</button>
      <div class="brand"><span class="logo-word">Barry<i>.</i></span><span class="grow"></span>
        <button class="icon-btn" data-action="search" title="Search chats (⌘K)">${icon("search")}</button>
        <button class="icon-btn side-mini-btn" data-action="side-mini" title="${S.sideMini ? "Expand the menu" : "Minimise the menu"}">${icon(S.sideMini ? "sideFull" : "sideMini")}</button>
        <button class="icon-btn" data-action="new-chat" title="New chat (⌘N)">${icon("newChat")}</button></div>
      <nav class="nav">
        <button class="${ui.view === "chat" && !ui.chatId && !ui.draftProjectId ? "on" : ""}" data-action="new-chat" title="New chat">${icon("newChat")}New chat</button>
        <button class="${ui.view === "tasks" ? "on" : ""}" data-action="go" data-view="tasks" title="Tasks">${icon("tasks")}Tasks${tasksOpen().length ? `<span class="count task-count">${tasksOpen().length}</span>` : ""}</button>
        ${hasService("meetings") ? `<button class="${ui.view === "meetings" || ui.view === "meeting" ? "on" : ""}" data-action="go" data-view="meetings" title="Meetings">${icon("mic")}Meetings${ui.rec ? '<span class="count"><i class="live-dot rec"></i></span>' : ""}</button>` : ""}
        <button class="${ui.view === "agents" || ui.view === "agent" ? "on" : ""}" data-action="go" data-view="agents" title="Agents">${icon("agents")}Agents</button>
        <button class="${more ? "on" : ""}" data-action="side-more" title="More">${icon("grid")}More</button>
      </nav>
      <div class="side-scroll">
        ${pinned.length ? `<div class="side-h" data-drop-pin><span class="side-h-t">${icon("pin")}Pinned</span></div>${pinned.map(c => chatItem(c, false)).join("")}` : ""}
        <div class="side-h"><button class="side-h-t" data-action="projects-toggle">Projects${icon(S.projectsOpen === false ? "chevronRight" : "chevronDown")}</button><button class="icon-btn sm" data-action="new-project" title="New project">${icon("plus")}</button></div>
        ${S.projectsOpen === false ? "" : P.length ? P.map(projRow).join("") : `<button class="side-item side-add" data-action="new-project">${icon("folder")}<span class="t">New project</span></button>`}
        <div class="side-h" data-drop-project=""><span class="side-h-t">Recents</span></div>
        ${recents.length ? recents.map(c => chatItem(c, false)).join("") : `<div class="side-empty">Your conversations will appear here.</div>`}
      </div>
      <div class="side-foot">
        ${meRowHTML()}
      </div>`;
    sideDragDrop();
  }
  // Drag a chat onto a project (or onto Recents to take it out of one).
  function sideDragDrop() {
    $$("#side [data-drag-chat]").forEach(el => el.addEventListener("dragstart", e => { e.dataTransfer.setData("text/barry-chat", el.dataset.dragChat); e.dataTransfer.effectAllowed = "move"; }));
    const pinH = $("#side [data-drop-pin]");
    if (pinH) {
      pinH.addEventListener("dragover", e => { if ([...e.dataTransfer.types].includes("text/barry-chat")) { e.preventDefault(); pinH.classList.add("drop-on"); } });
      pinH.addEventListener("dragleave", () => pinH.classList.remove("drop-on"));
      pinH.addEventListener("drop", e => { e.preventDefault(); pinH.classList.remove("drop-on"); const c = S.chats.find(x => x.id === e.dataTransfer.getData("text/barry-chat")); if (c) { c.pinned = nowISO(); save(); renderSide(); } });
    }
    $$("#side [data-drop-project]").forEach(el => {
      el.addEventListener("dragover", e => { if ([...e.dataTransfer.types].includes("text/barry-chat")) { e.preventDefault(); el.classList.add("drop-on"); } });
      el.addEventListener("dragleave", () => el.classList.remove("drop-on"));
      el.addEventListener("drop", e => { e.preventDefault(); el.classList.remove("drop-on"); moveChatToProject(e.dataTransfer.getData("text/barry-chat"), el.dataset.dropProject || null); });
    });
  }
  function moveChatToProject(chatId, projectId) {
    const c = S.chats.find(x => x.id === chatId); if (!c) return;
    c.projectId = projectId || null; c.pinned = null; save(); renderSide();
    const p = (S.projects || []).find(x => x.id === projectId);
    toast(p ? `Moved to ${p.name}` : "Moved to Recents");
  }
  function projectEditor(p) {
    modal(`<div class="modal-head"><h2>${p ? "Rename project" : "New project"}</h2></div>
      <div class="modal-body"><p style="margin:0;color:var(--ink-500);font-size:13.5px">Projects keep related chats together, like a folder.</p>
        <input class="input" data-input="project-name" value="${esc(p ? p.name : "")}" placeholder="e.g. Invoice automation" autofocus></div>
      <div class="modal-foot"><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" data-action="project-save" data-id="${p ? p.id : ""}">${p ? "Save" : "Create project"}</button></div>`);
  }
  function moveToProjectPicker(chatId) {
    const c = S.chats.find(x => x.id === chatId); if (!c) return;
    const P = S.projects || [];
    modal(`<div class="modal-head"><h2>Move to project</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body"><div class="proj-pick">${P.map(p => `<button class="${c.projectId === p.id ? "on" : ""}" data-action="move-chat-to" data-chat="${c.id}" data-project="${p.id}">${icon("folder")}<span>${esc(p.name)}</span>${c.projectId === p.id ? icon("check") : ""}</button>`).join("")}
        ${c.projectId ? `<button data-action="move-chat-to" data-chat="${c.id}" data-project="">${icon("x")}<span>Remove from project</span></button>` : ""}
        <button data-action="new-project" data-move="${c.id}">${icon("plus")}<span>New project…</span></button></div></div>`);
  }

  // ───────────────────────── rendering: main
  const expandBtn = () => `<button class="icon-btn expand-side" data-action="toggle-side" title="Show sidebar">${icon("sidebar")}</button>`;
  function render() { renderSide(); renderMain(); }
  function renderMain() {
    // "Talk to Barry" belongs to the home screen only (new chat, no agent picked); everywhere else it covers controls.
    document.body.classList.toggle("launcher-off", !(ui.view === "chat" && !ui.chatId && !ui.draftAgentId) || !hasService("voice"));
    const m = $("#main");
    if (ui.view === "agents") m.innerHTML = viewAgents();
    else if (ui.view === "agent") m.innerHTML = viewAgentEditor();
    else if (ui.view === "integrations") m.innerHTML = viewIntegrations();
    else if (ui.view === "mywork") m.innerHTML = viewMyWork();
    else if (ui.view === "prompts") m.innerHTML = viewPrompts();
    else if (ui.view === "connectors") m.innerHTML = viewConnectors();
    else if (ui.view === "connector") m.innerHTML = viewConnector();
    else if (ui.view === "tasks") m.innerHTML = viewTasks();
    else if (ui.view === "meetings") m.innerHTML = viewMeetings();
    else if (ui.view === "meeting") m.innerHTML = viewMeetings();
    else if (ui.view === "barry-call" && ag) m.innerHTML = viewBarryCall();
    else m.innerHTML = viewChat();
    $$("textarea[data-composer], textarea.autosize").forEach(autosize);
    mountViz(m);
    if (ui.view === "mywork") requestAnimationFrame(() => mountMyWork()); else ui.mwSeen = false;
    if (ui.view === "tasks" || ui.view === "meetings" || ui.view === "meeting") requestAnimationFrame(mountOrbs);
    if (ui.view === "meetings" || ui.view === "meeting" || ui.view === "agents") loadInbox();
    if (ui.view === "meetings" || ui.view === "meeting") { mtCalBind(); loadCalendar(); }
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
  // Barry's orb for Barry Ember, the provider's mark for the others: the same avatar the dashboard shows.
  function mpAvatar(model) {
    const pv = model && model.provider;
    return pv === "barry" ? "" : PROV[pv] && PROV[pv].logo ? `<span class="mp-av lg-av" aria-hidden="true"><img src="${PROV[pv].logo}" alt=""></span>` : '<span class="mp-av" aria-hidden="true"></span>';
  }
  function modelPicker(model, scope) {
    const eff = thinkCapable(model) ? `<em class="mp-eff">${effortLabel(currentThink())}</em>` : "";
    const label = modelShort(model).replace(/^Claude\s+/i, "");
    return `<div class="mp up" data-mp="${scope}"><button class="mp-btn" data-action="mp-toggle" data-scope="${scope}" title="${esc(modelShort(model))}${thinkCapable(model) ? ` · ${effortLabel(currentThink())} effort` : ""}. Change model">${mpAvatar(model)}<span class="mp-name">${esc(label)}</span>${eff}${icon("chevronDown")}</button></div>`;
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
    (ui.models.barry || []).slice(0, 1).forEach(m => out.push({ provider: "barry", id: m.id, name: EMBER_NAME }));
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
    const tags = m => `${sameModel(m, def) ? `<span class="mp-tag">${icon("info")}Default</span>` : ""}`;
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
        return `<div class="mp-group">${PROV[p].name}<small>${p === "barry" ? (ui.barryLive ? "Company model" : "Built in") : `${list.length}`}</small></div>` + list.map(m => {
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
  function pickCard(p, agent) {
    const conns = (p.uses || []).map(id => connectorById(id)).filter(Boolean).slice(0, 3);
    const art = conns.length ? `<span class="pick-logos">${conns.map(c => connLogo(c, "xs")).join("")}</span>`
      : agent ? `<span class="pick-ic ag ${agentTint(agent)}">${agentGlyph(agent)}</span>` : `<span class="pick-ic">${icon(PICK_ICON[p.kind] || "sparkles")}</span>`;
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
      ${agent ? `<button class="chip-agent" data-action="open-agent" data-id="${agent.id}" title="Open agent settings"><span class="em ag ${agentTint(agent)}">${agentGlyph(agent)}</span>${esc(agent.name)}</button>` : ""}
      ${(chat ? chat.feedContext : ui.draftFeed) ? `<button class="chip-agent feed" data-action="go" data-view="mywork" title="This chat can see your Barry Feed data">${icon("pulse")}My Work data</button>` : ""}
      <span class="grow"></span>
      ${chat ? `<button class="icon-btn" data-action="chat-menu" data-id="${chat.id}" title="Chat options">${icon("more")}</button>` : ""}
      <button class="icon-btn" data-action="new-chat" title="New chat (⌘N)">${icon("newChat")}</button></div>`;
    if (!chat || !chat.messages.length) {
      const head = agent
        ? `<div class="hello"><span class="agent-em ag ${agentTint(agent)}">${agentGlyph(agent)}</span><h1 class="ask-h">${esc(agent.name)}</h1><p class="ask-sub">${esc(trunc(agent.description, 140))}</p></div>`
        : `<div class="hello">${orgLogoHTML("org-logo")}<h1 class="ask-h">${S.profile && S.profile.firstName ? `Hi ${esc(S.profile.firstName)}, what should we work on?` : "What should we work on?"}</h1></div>`;
      const form = agent && agent.inputType === "form" && agent.formFields && agent.formFields.length ? formRun(agent, "main") : "";
      const search = ui.draftSearch;
      const tray = `<div class="tray">
          <button data-action="attach" data-scope="main">${icon("file")}Files</button>
          <button data-action="go" data-view="connectors">${icon("plug")}Connectors</button>
          <button data-action="go" data-view="agents" title="Agents">${icon("agents")}Agents</button>
          <button data-action="open-slash">${icon("bookmark")}Prompts</button>
          <span class="grow"></span>
          <button class="${search ? "on" : ""}" data-action="toggle-search">${icon("globe")}Web search${search ? icon("check", "mk") : ""}</button></div>`;
      const cards = agent
        ? (agent.starters && agent.starters.length ? `<div class="picks"><div class="picks-grid">${agent.starters.slice(0, 3).map(t => pickCard({ title: t, subtitle: "", prompt: t, kind: "agent" }, agent)).join("")}</div></div>` : "")
        : `${weekBannerHTML()}<div id="ho-banners">${handoverBannersHTML()}</div>${autoHomeHTML()}<div class="picks" id="picks">${picksHTML()}</div>`;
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
      widget: (lang, raw, closed, idx) => widgetHTML(chat, m, lang, raw, closed, idx),
    }).replace(/\[\[moment:[^\]]*\]\]/g, x => momentLinks(x))}${m.streaming ? '<span class="cursor"></span>' : ""}</div>` : "";
    return search + thought + (m.error ? errorCard(m) : "") + html + sourcesHTML(m);
  }
  // ───────────────────────── Chat widgets
  // Barry writes these as fenced JSON blocks; each becomes an interactive card in the reply.
  //   barry-action   approve before anything is sent, posted, changed or booked in a connected tool
  //   barry-form     the details Barry needs, as one small form instead of rounds of questions
  //   barry-table    rows to sort, filter and export
  //   barry-todo     a checklist you tick off
  //   barry-savings  time and savings: figures, where the time goes, and a what-if calculator
  // What people do in a widget is saved on the message (m.wg), so it survives reloads. When the next
  // step needs Barry (approve, submit), the widget sends Barry a short message in the same chat.
  const WIDGET_LANGS = ["barry-action", "barry-form", "barry-table", "barry-todo", "barry-savings"];
  const wgSpecs = new Map(); // "mid|key" -> { lang, spec, idx }
  const wgView = {};         // per-widget view state (sort, filter, expanded); not saved
  const wgParse = raw => { const t = [raw, raw.replace(/,\s*([}\]])/g, "$1"), (raw.match(/\{[\s\S]*\}/) || [""])[0]]; for (const x of t) { try { const o = JSON.parse(x); if (o && typeof o === "object") return o; } catch {} } return null; };
  const wgState = (m, key) => { m.wg = m.wg || {}; return (m.wg[key] = m.wg[key] || {}); };
  const wgLabel = { "barry-action": "Preparing the action…", "barry-form": "Preparing a form…", "barry-table": "Building the table…", "barry-todo": "Writing the checklist…", "barry-savings": "Working out the numbers…" };
  const money = (n, cur = "EUR") => { try { return new Intl.NumberFormat(undefined, { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(+n || 0); } catch { return `${cur} ${Math.round(+n || 0)}`; } };
  const toolLogo = name => { const c = name && allConnectors().find(x => x.name.toLowerCase().includes(String(name).toLowerCase()) || String(name).toLowerCase().includes(x.name.toLowerCase().split(" ")[0])); return c ? connLogo(c, "xs") : `<span class="wg-ic">${icon("plug")}</span>`; };
  function widgetHTML(chat, m, lang, raw, closed, idx) {
    if (!closed) return `<div class="wg building"><span class="spinner sm"></span><span class="shimmer">${wgLabel[lang] || "Preparing…"}</span></div>`;
    const spec = wgParse(raw); if (!spec) return codeBlock(raw, lang);
    const key = `${lang}:${idx}`; wgSpecs.set(`${m.id}|${key}`, { lang, spec, idx });
    const st = wgState(m, key), id = `wg-${m.id}-${idx}-${lang.slice(6)}`, attrs = `id="${id}" data-mid="${m.id}" data-wkey="${esc(key)}"`;
    try {
      if (lang === "barry-action") return wgAction(spec, st, attrs, m);
      if (lang === "barry-form") return wgForm(spec, st, attrs, m);
      if (lang === "barry-table") return wgTable(spec, st, attrs, id);
      if (lang === "barry-todo") return wgTodo(spec, st, attrs);
      if (lang === "barry-savings") return wgSavings(spec, st, attrs);
    } catch (e) { return `<div class="err-card soft">Couldn't show this widget: ${esc(e.message)}</div>`; }
    return codeBlock(raw, lang);
  }
  // Re-draw one widget in place (keeps the rest of the chat as it is).
  function wgRedraw(mid, key) {
    const hit = findMessage(mid), w = wgSpecs.get(`${mid}|${key}`); if (!hit || !w) return;
    const el = $(`[data-mid="${mid}"][data-wkey="${CSS.escape(key)}"]`); if (!el) return;
    const tmp = document.createElement("div");
    tmp.innerHTML = widgetHTML(hit.chat, hit.m, w.lang, JSON.stringify(w.spec), true, w.idx);
    el.replaceWith(tmp.firstElementChild);
    wgBind(document);
  }
  const wgHost = el => el.closest("[data-wkey]");
  const wgOf = el => { const h = wgHost(el); if (!h) return null; const hit = findMessage(h.dataset.mid), w = wgSpecs.get(`${h.dataset.mid}|${h.dataset.wkey}`); return hit && w ? { host: h, chat: hit.chat, m: hit.m, key: h.dataset.wkey, spec: w.spec, st: wgState(hit.m, h.dataset.wkey) } : null; };
  // Continue the conversation in the widget's own chat.
  function wgSay(chat, text) { if (chat && ui.chatId !== chat.id) openChat(chat.id); setTimeout(() => sendMain(text), 30); }

  // 1 · Approve before it happens
  function wgAction(s, st, attrs) {
    const fields = [["To", "to"], ["Cc", "cc"], ["Subject", "subject"]].filter(([, k]) => s[k] || (st.edit && st.vals && st.vals[k]));
    const v = k => (st.vals && st.vals[k] != null ? st.vals[k] : s[k]) || "";
    const extra = Object.entries(s.fields || {});
    const done = st.state === "approved", cancelled = st.state === "cancelled";
    return `<div class="wg wg-action ${done ? "is-done" : cancelled ? "is-off" : ""}" ${attrs}>
      <div class="wg-h">${toolLogo(s.tool)}<div><small>${esc(s.tool || "Action")} · needs your OK</small><b>${esc(s.title || "Barry wants to do this")}</b></div>
        ${done ? `<span class="wg-pill ok">${icon("check")}Approved</span>` : cancelled ? `<span class="wg-pill">Cancelled</span>` : `<span class="wg-pill wait">Waiting for you</span>`}</div>
      ${s.summary ? `<p class="wg-sub">${esc(s.summary)}</p>` : ""}
      <div class="wa-doc">
        ${fields.map(([l, k]) => `<div class="wa-row"><span>${l}</span>${st.edit ? `<input class="input" data-wa="${k}" value="${esc(v(k))}">` : `<b>${esc(v(k))}</b>`}</div>`).join("")}
        ${extra.map(([l, x]) => `<div class="wa-row"><span>${esc(l)}</span><b>${esc(x)}</b></div>`).join("")}
        ${s.body != null ? (st.edit ? `<textarea class="input wa-body" data-wa="body" rows="7">${esc(v("body"))}</textarea>` : `<div class="wa-body md">${md(v("body"))}</div>`) : ""}
      </div>
      ${done || cancelled ? (done ? `<p class="wg-note">${icon("check")}You approved this${st.edited ? " with your edits" : ""}. Barry is carrying it out.</p>` : "") :
        `<div class="wg-acts">${st.edit ? `<button class="btn sm primary" data-action="wa-save">Save changes</button><button class="btn sm ghost" data-action="wa-edit">Discard</button>`
          : `<button class="btn sm primary" data-action="wa-approve">${icon("check")}${esc(s.cta || "Approve and send")}</button><button class="btn sm" data-action="wa-edit">${icon("edit")}Edit</button><button class="btn sm ghost" data-action="wa-cancel">Cancel</button>`}</div>`}
    </div>`;
  }
  // 2 · Missing details form
  function wgForm(s, st, attrs) {
    const vals = st.vals || {}, sent = st.state === "sent";
    const field = f => {
      const id = String(f.id || f.label), v = vals[id] != null ? vals[id] : f.default != null ? f.default : "", req = f.required ? '<i class="req">*</i>' : "";
      const dis = sent ? "disabled" : "";
      const ctl = f.type === "textarea" ? `<textarea class="input" rows="3" data-wf="${esc(id)}" placeholder="${esc(f.placeholder || "")}" ${dis}>${esc(v)}</textarea>`
        : f.type === "select" ? `<select class="select" data-wf="${esc(id)}" ${dis}><option value="">Choose…</option>${(f.options || []).map(o => `<option ${String(o) === String(v) ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`
        : f.type === "choice" || f.type === "multiselect" ? `<div class="wf-chips" data-wf="${esc(id)}" data-multi="${f.type === "multiselect" ? 1 : ""}">${(f.options || []).map(o => `<button type="button" class="${[].concat(v).map(String).includes(String(o)) ? "on" : ""}" data-action="wf-chip" data-v="${esc(o)}" ${dis}>${esc(o)}</button>`).join("")}</div>`
        : f.type === "toggle" ? `<label class="wf-toggle"><input type="checkbox" data-wf="${esc(id)}" ${v === true || v === "Yes" ? "checked" : ""} ${dis}><span></span>${esc(f.hint || "")}</label>`
        : `<input class="input" type="${["number", "date", "email", "time"].includes(f.type) ? f.type : "text"}" data-wf="${esc(id)}" value="${esc(v)}" placeholder="${esc(f.placeholder || "")}" ${dis}>`;
      return `<div class="field ${f.type === "textarea" || f.wide ? "wide" : ""}"><label>${esc(f.label || id)}${req}</label>${ctl}</div>`;
    };
    return `<div class="wg wg-form ${sent ? "is-done" : ""}" ${attrs}>
      <div class="wg-h"><span class="wg-ic">${icon("edit")}</span><div><small>${sent ? "Sent to Barry" : "Barry needs a few details"}</small><b>${esc(s.title || "A few details")}</b></div>${sent ? `<span class="wg-pill ok">${icon("check")}Sent</span>` : ""}</div>
      ${s.intro ? `<p class="wg-sub">${esc(s.intro)}</p>` : ""}
      <div class="wf-grid">${(s.fields || []).map(field).join("")}</div>
      ${st.err ? `<p class="wg-err">${esc(st.err)}</p>` : ""}
      ${sent ? "" : `<div class="wg-acts"><button class="btn sm primary" data-action="wf-submit">${esc(s.submit || "Continue")}${icon("arrowUp")}</button></div>`}
    </div>`;
  }
  // 4 · Live table
  function tableCell(c, v, cur) {
    const t = c.type || "text";
    if (v == null || v === "") return `<span class="wt-nil">–</span>`;
    if (t === "money") return `<span class="wt-num">${esc(money(v, cur))}</span>`;
    if (t === "number") return `<span class="wt-num">${esc(Number(v).toLocaleString())}</span>`;
    if (t === "status") { const s = String(v).toLowerCase(), tone = /(done|closed|paid|won|approved|resolved|complete|active|ok|live)/.test(s) ? "ok" : /(overdue|late|lost|failed|blocked|rejected|urgent|high|critical)/.test(s) ? "bad" : /(open|pending|new|waiting|in progress|review|medium)/.test(s) ? "wait" : ""; return `<span class="wg-pill ${tone}">${esc(v)}</span>`; }
    if (t === "date") { const d = new Date(v); return isNaN(d) ? esc(v) : esc(d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" })); }
    if (t === "link" && /^https?:/.test(String(v))) return `<button class="linkish" data-action="open-url" data-url="${esc(v)}">${esc(String(v).replace(/^https?:\/\/(www\.)?/, "").slice(0, 40))}</button>`;
    return esc(v);
  }
  function wgTable(s, st, attrs, id) {
    const cols = (s.columns && s.columns.length ? s.columns : Object.keys((s.rows || [])[0] || {}).map(k => ({ key: k, label: k }))).map(c => typeof c === "string" ? { key: c, label: c } : c);
    const vs = wgView[id] = wgView[id] || { q: "", sort: null, dir: 1, all: false };
    let rows = (s.rows || []).map((r, i) => Array.isArray(r) ? Object.fromEntries(cols.map((c, j) => [c.key, r[j]])) : Object.assign({ __i: i }, r));
    if (vs.q) { const q = vs.q.toLowerCase(); rows = rows.filter(r => cols.some(c => String(r[c.key] == null ? "" : r[c.key]).toLowerCase().includes(q))); }
    if (vs.sort) { const c = cols.find(x => x.key === vs.sort) || {}, num = ["money", "number"].includes(c.type), date = c.type === "date"; rows = [...rows].sort((a, b) => { const x = a[vs.sort], y = b[vs.sort]; const r = num ? (+x || 0) - (+y || 0) : date ? new Date(x) - new Date(y) : String(x == null ? "" : x).localeCompare(String(y == null ? "" : y)); return r * vs.dir; }); }
    const shown = vs.all ? rows : rows.slice(0, 10);
    const sums = cols.filter(c => c.type === "money" || (c.type === "number" && c.total)).map(c => [c, rows.reduce((n, r) => n + (+r[c.key] || 0), 0)]);
    return `<div class="wg wg-table" ${attrs}>
      <div class="wg-h">${s.source ? toolLogo(s.source) : `<span class="wg-ic">${icon("grid")}</span>`}<div><small>${esc(s.source ? `From ${s.source}` : "Table")} · ${rows.length}${rows.length !== (s.rows || []).length ? ` of ${(s.rows || []).length}` : ""} rows</small><b>${esc(s.title || "Results")}</b></div>
        <span class="grow"></span><label class="wt-q">${icon("search")}<input data-wt-q placeholder="Filter" value="${esc(vs.q)}"></label>
        <button class="icon-btn sm" data-action="wt-export" data-fmt="csv" title="Download CSV">${icon("download")}</button><button class="btn sm" data-action="wt-export" data-fmt="xlsx">Excel</button></div>
      <div class="wt-scroll"><table class="wt"><thead><tr>${cols.map(c => `<th class="${["money", "number"].includes(c.type) ? "r" : ""}"><button data-action="wt-sort" data-k="${esc(c.key)}">${esc(c.label || c.key)}${vs.sort === c.key ? icon(vs.dir > 0 ? "chevronDown" : "arrowUp") : ""}</button></th>`).join("")}</tr></thead>
        <tbody>${shown.map(r => `<tr>${cols.map(c => `<td class="${["money", "number"].includes(c.type) ? "r" : ""}">${tableCell(c, r[c.key], s.currency)}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="${cols.length}" class="wt-none">No rows match “${esc(vs.q)}”.</td></tr>`}</tbody>
        ${sums.length ? `<tfoot><tr>${cols.map((c, i) => { const hit = sums.find(([x]) => x === c); return `<td class="${hit ? "r" : ""}">${hit ? `<b>${c.type === "money" ? esc(money(hit[1], s.currency)) : hit[1].toLocaleString()}</b>` : i === 0 ? "Total" : ""}</td>`; }).join("")}</tr></tfoot>` : ""}</table></div>
      ${rows.length > 10 ? `<button class="wt-more" data-action="wt-all">${vs.all ? "Show fewer" : `Show all ${rows.length} rows`}</button>` : ""}
    </div>`;
  }
  // 5 · To-do checklist
  function wgTodo(s, st, attrs) {
    const items = s.items || [], done = st.done || {}, n = items.filter((_, i) => done[i]).length;
    const pr = p => /high|urgent/i.test(p) ? "high" : /low/i.test(p) ? "low" : p ? "med" : "";
    return `<div class="wg wg-todo" ${attrs}>
      <div class="wg-h"><span class="wg-ic">${icon("tasks")}</span><div><small>${n} of ${items.length} done</small><b>${esc(s.title || "To-do")}</b></div><span class="grow"></span>
        <div class="wd-bar"><i style="width:${items.length ? Math.round(100 * n / items.length) : 0}%"></i></div></div>
      <ul class="wd-list">${items.map((it, i) => { const t = typeof it === "string" ? { text: it } : it; return `<li class="${done[i] ? "done" : ""}"><button class="wd-check" data-action="wd-toggle" data-i="${i}" aria-pressed="${!!done[i]}">${done[i] ? icon("check") : ""}</button>
          <div><span class="wd-t">${esc(t.text || t.title || "")}</span>${t.owner || t.due || t.source ? `<small>${[t.owner, t.due && `Due ${t.due}`, t.source].filter(Boolean).map(esc).join(" · ")}</small>` : ""}</div>${pr(t.priority) ? `<span class="wd-pr ${pr(t.priority)}">${esc(t.priority)}</span>` : ""}</li>`; }).join("")}</ul>
      <div class="wg-acts"><button class="btn sm ghost" data-action="wd-copy">${icon("copy")}Copy list</button><button class="btn sm ghost" data-action="wd-export">${icon("download")}Excel</button></div>
    </div>`;
  }
  // 6 · Time and savings
  function wgSavings(s, st, attrs) {
    const c = Object.assign({ hoursPerWeek: 5, people: 1, automation: 50, hourlyCost: 40, currency: "EUR" }, s.calc || {}, st.calc || {});
    const hrsMonth = c.hoursPerWeek * c.people * (c.automation / 100) * 4.33, savedMonth = hrsMonth * c.hourlyCost;
    const apps = s.apps || [], max = Math.max(1, ...apps.map(a => +a.minutes || 0)), fm = m => m >= 60 ? `${Math.floor(m / 60)}h ${Math.round(m % 60)}m` : `${Math.round(m)}m`;
    const slider = (k, label, min, maxv, step, fmt) => `<label class="ws-sl"><span>${label}<b>${fmt(c[k])}</b></span><input type="range" min="${min}" max="${maxv}" step="${step}" value="${c[k]}" data-ws="${k}"></label>`;
    return `<div class="wg wg-savings" ${attrs}>
      <div class="wg-h"><span class="wg-ic">${icon("trendUp")}</span><div><small>${esc(s.period || "Time and savings")}</small><b>${esc(s.title || "Where your time goes")}</b></div></div>
      ${(s.metrics || []).length ? `<div class="ws-kpis">${s.metrics.slice(0, 4).map(k => `<div><small>${esc(k.label)}</small><b>${esc(k.value)}</b>${k.note ? `<span class="${/^[+]|up|more/i.test(k.note) ? "up" : /^[-−]|down|less/i.test(k.note) ? "down" : ""}">${esc(k.note)}</span>` : ""}</div>`).join("")}</div>` : ""}
      ${apps.length ? `<div class="ws-apps">${apps.slice(0, 6).map(a => `<div class="ws-app"><span>${esc(a.name)}</span><i style="--w:${Math.round(100 * (+a.minutes || 0) / max)}%"></i><em>${fm(+a.minutes || 0)}</em></div>`).join("")}</div>` : ""}
      ${s.calc ? `<div class="ws-calc"><div class="ws-calc-h"><b>${icon("sparkles")}If an agent took over ${esc(c.task || "this work")}</b><small>Move the sliders</small></div>
        <div class="ws-sliders">${slider("hoursPerWeek", "Hours a week, per person", 1, 40, 1, v => `${v}h`)}${slider("people", "People doing it", 1, 50, 1, v => v)}${slider("automation", "Share the agent handles", 10, 100, 5, v => `${v}%`)}${slider("hourlyCost", "Cost per hour", 10, 150, 5, v => money(v, c.currency))}</div>
        <div class="ws-out"><div><small>Hours back each month</small><b>${Math.round(hrsMonth).toLocaleString()}h</b></div><div><small>Saved each month</small><b>${esc(money(savedMonth, c.currency))}</b></div><div><small>Saved each year</small><b>${esc(money(savedMonth * 12, c.currency))}</b></div></div>
        <p class="wg-note">${icon("info")}Estimate. Running the agent uses credits at model prices, which aren't subtracted here.</p></div>` : ""}
    </div>`;
  }
  // Inputs inside widgets (filter, sliders) are wired after each render.
  function wgBind(root = document) {
    $$("[data-wt-q]", root).forEach(inp => { if (inp._b) return; inp._b = 1; inp.addEventListener("input", () => { const h = wgHost(inp), id = h.id; (wgView[id] = wgView[id] || {}).q = inp.value; const pos = inp.selectionStart; wgRedraw(h.dataset.mid, h.dataset.wkey); const n = $(`#${CSS.escape(id)} [data-wt-q]`); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }); });
    $$("[data-ws]", root).forEach(inp => { if (inp._b) return; inp._b = 1; inp.addEventListener("input", () => { const w = wgOf(inp); if (!w) return; w.st.calc = Object.assign({}, w.st.calc, { [inp.dataset.ws]: +inp.value }); const k = inp.dataset.ws, h = w.host; wgRedraw(h.dataset.mid, h.dataset.wkey); const n = $(`#${CSS.escape(h.id)} [data-ws="${k}"]`); if (n) n.focus(); save(); }); });
  }
  function wgRows(spec, cols) { return [cols.map(c => c.label || c.key), ...(spec.rows || []).map(r => cols.map((c, j) => { const v = Array.isArray(r) ? r[j] : r[c.key]; return v == null ? "" : v; }))]; }
  async function wgSaveRows(name, rows, fmt) {
    const csv = rows.map(r => r.map(v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v)).join(",")).join("\n");
    let r; try { r = await bridge.call("saveFile", fmt === "xlsx" ? { name: `${name}.xlsx`, format: "xlsx", content: csv, sheets: [{ name: name.slice(0, 30) || "Sheet1", rows }], rows } : { name: `${name}.csv`, format: "csv", content: csv }); } catch (e) { r = { ok: false, message: String(e) }; }
    if (r && r.ok) toast(`Saved ${r.name || name}`); else if (r && !r.cancelled) toast(`Couldn't save: ${(r && r.message) || "unknown error"}`);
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
    if (!isChart) spec.nodes.forEach(n => { const sc = parseInt(n.score, 10); if (!isNaN(sc)) { n.score = Math.max(0, Math.min(100, sc)); if (!String(n.detail || "").includes("automatable")) n.detail = `${n.detail ? n.detail + " · " : ""}${n.score}% automatable`; } });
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
    if (!isChart && spec.nodes.some(n => typeof n.score === "number")) el.insertAdjacentHTML("beforeend", autoListHTML(spec, key));
    return el;
  }
  // Under a scored process map: the steps an agent could take over, best first, each one click from an agent.
  function autoListHTML(spec, key) {
    const steps = spec.nodes.filter(n => typeof n.score === "number" && !/trigger|end/i.test(n.kind || "")).sort((a, b) => b.score - a.score);
    const tone = s => s >= 70 ? "hi" : s >= 40 ? "mid" : "lo";
    const total = steps.reduce((n, x) => n + (+x.minutes || 0), 0);
    return `<div class="viz-auto"><div class="va-h"><b>${icon("sparkles")}Where an agent could help</b><small>${steps.filter(x => x.score >= 70).length} of ${steps.length} steps are strong candidates${total ? ` · ${Math.round(total)} min per run today` : ""}</small></div>
      ${steps.map(n => `<div class="va-row ${tone(n.score)}"><span class="va-score"><i style="--p:${n.score}"></i><b>${n.score}</b></span><div><span>${esc(n.label)}</span><small>${esc([n.tool, n.minutes ? `${n.minutes} min` : "", n.why || ""].filter(Boolean).join(" · "))}</small></div>
        ${n.score >= 40 ? `<button class="btn sm ${n.score >= 70 ? "primary" : ""}" data-action="viz-step-agent" data-key="${esc(key)}" data-node="${esc(n.id)}">${icon("agents")}Automate</button>` : `<span class="va-keep">Keep with a person</span>`}</div>`).join("")}</div>`;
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
    wgBind(root);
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
    return `<div class="agent-inline"><span class="em ag ${agentTint(a)}">${agentGlyph(a)}</span>
      <div><b>${esc(a.name)}</b><p>${esc(a.description)}</p><span class="ok">${icon("check")} ${m.agentUpdated && m.agentUpdated[idx] ? "Updated in" : "Added to"} My agents</span>
        ${S.agents.some(x => x.id === a.id) ? `<div class="ai-life">${agentLifeSteps(a)}</div>` : ""}</div>
      <div class="acts"><button class="btn sm ghost" data-action="open-agent" data-id="${a.id}">Open</button>${S.agents.some(x => x.id === a.id) ? lifecycleButtons(a, "sm") : `<button class="btn sm primary" data-action="run-agent" data-id="${a.id}">${icon("play")}Run</button>`}</div></div>`;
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
      : a.sharedFrom ? `By ${esc(a.sharedFrom)}` : a.inBank && ui.agentsTab === "bank" ? `By ${esc(meName())}` : a.source === "chat" ? "Built in chat" : a.source === "ai" ? "Built with AI" : "By you";
    return `<div class="card" ${a.shareId ? `data-action="shared-agent" data-sid="${esc(a.shareId)}"` : `data-action="open-agent" data-id="${a.id}"`} role="button" tabindex="0">
      <div class="top"><span class="em ag ${agentTint(a)}">${agentGlyph(a)}</span><h3>${esc(a.name || "Untitled agent")}</h3></div>
      <p>${esc(a.description || "No description yet.")}</p>
      <div class="foot">${by}${S.agents.some(x => x.id === a.id) ? stageChip(a) : ""}<span class="badge">${esc(a.category || "General")}</span>${a.inBank && ui.agentsTab === "mine" ? `<span class="badge indigo">In company bank</span>` : ""}${(() => { const tr = agTrigRead(a); return tr.meeting.on || tr.schedule.on ? `<span class="badge auto" title="${tr.meeting.on ? "Runs after meetings" : "Runs on a schedule"}">${icon(tr.meeting.on ? "mic" : "clock")}Runs on its own</span>` : ""; })()}${(() => { const t = savedStats(a.id).total; return t ? `<small class="ag-ran">Saved ${fmtMin(t)}</small>` : (a.runs || []).length ? `<small class="ag-ran">${a.runs.length} run${a.runs.length === 1 ? "" : "s"}</small>` : ""; })()}<span class="grow"></span>
        ${a.shareId ? `<button class="btn sm run" data-action="shared-agent-add" data-sid="${esc(a.shareId)}">${icon("plus")}Add</button>` : `<button class="btn sm run" data-action="run-agent" data-id="${a.id}">${icon("play")}Run</button>`}</div></div>`;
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
  // ── "Automate this": back-and-forth between two apps, found on this Mac by BarryMonitor.patterns()
  // (only app names and counts reach this page; window titles stay in the Monitor's log).
  const patKey = p => p.apps.join("|");
  function loadPatterns(force) {
    if (!force && ui.patterns && Date.now() - ui.patterns.at < 600000) return;
    ui.patterns = Object.assign({ list: [], days: 0 }, ui.patterns, { at: Date.now() });
    Promise.resolve(bridge.call("monitorPatterns", {})).then(r => {
      ui.patterns = { at: Date.now(), days: (r && r.daysWithData) || 0, list: (r && r.ok && r.patterns) || [] };
      autoRepaint();
    }).catch(() => {});
  }
  const openPatterns = () => ((ui.patterns || {}).list || []).filter(p => !S.patternsOff[patKey(p)]);
  const appShort = n => String(n).replace(/^(Microsoft|Google)\s+/i, "");
  function appTile(name) {
    const n = appShort(name).toLowerCase(), x = D.INTEGRATIONS.find(i => n.includes(i.name.toLowerCase()) || i.name.toLowerCase().includes(n));
    return x ? ltHTML(x, "sm") : `<span class="lt txt sm" style="background:#837A70">${esc(appShort(name).charAt(0).toUpperCase())}</span>`;
  }
  function autoSuggHTML() {
    const list = openPatterns().slice(0, 3);
    if (!list.length) return `<div id="auto-sugg"></div>`;
    return `<section id="auto-sugg" class="auto-sugg"><div class="auto-h"><span class="pp-ic">${icon("sparkles")}</span><div><b>Automate this</b><small>Spotted in your activity on this Mac over the last two weeks. Only you see these.</small></div></div>
      <div class="auto-list">${list.map(p => { const k = esc(patKey(p)), [a, b] = p.apps; return `<div class="auto-card"><div class="auto-apps">${appTile(a)}<span class="auto-sw">${icon("refresh")}</span>${appTile(b)}</div>
        <div class="auto-t"><b>${esc(appShort(a))} and ${esc(appShort(b))}</b><span>You go back and forth about ${p.perWeek} times a week, around ${fmtMin(p.minutesPerWeek)} a week.</span></div>
        <div class="auto-acts"><button class="btn sm primary" data-action="auto-build" data-k="${k}">${icon("sparkles")}Build the agent</button><button class="btn sm ghost" data-action="auto-off" data-k="${k}">Not this</button></div></div>`; }).join("")}</div></section>`;
  }
  function autoHomeHTML() {
    const p = openPatterns()[0]; if (!p) return `<div id="auto-home"></div>`;
    const [a, b] = p.apps, k = esc(patKey(p));
    return `<div id="auto-home" class="wk-banner auto-banner"><span class="auto-apps">${appTile(a)}${appTile(b)}</span><div class="grow"><b>Automate this: ${esc(appShort(a))} and ${esc(appShort(b))}</b><span>About ${p.perWeek} times a week, around ${fmtMin(p.minutesPerWeek)}. An agent could take it over.</span></div><button class="btn sm primary" data-action="auto-build" data-k="${k}">Build the agent</button><button class="icon-btn sm" data-action="auto-off" data-k="${k}" title="Not this">${icon("x")}</button></div>`;
  }
  function autoRepaint() { const s = $("#auto-sugg"); if (s) s.outerHTML = autoSuggHTML(); const h = $("#auto-home"); if (h) h.outerHTML = autoHomeHTML(); }

  // ── Time saved: every agent run counts the minutes the task takes by hand. Kept on this Mac, private.
  const agentMinutes = a => { const m = +((a && a.minutesByHand) || 0); return m > 0 ? Math.min(480, m) : 5; };
  function timeSavedAdd(chat) {
    const a = agentById(chat.agentId); if (!a) return;
    S.saved = S.saved || []; S.saved.push({ id: "s-" + uid(), agentId: a.id, name: a.name, chatId: chat.id, at: nowISO(), minutes: agentMinutes(a), auto: chat.auto || "" });
    if (S.saved.length > 2000) S.saved.splice(0, S.saved.length - 2000);
  }
  function savedStats(agentId) {
    const month = new Date().toISOString().slice(0, 7), rows = (S.saved || []).filter(x => !agentId || x.agentId === agentId);
    const sum = r => r.reduce((n, x) => n + (x.minutes || 0), 0), mo = rows.filter(x => (x.at || "").slice(0, 7) === month), by = {};
    rows.forEach(x => { const b = by[x.agentId] = by[x.agentId] || { name: x.name, minutes: 0, runs: 0 }; b.minutes += x.minutes || 0; b.runs++; b.name = (agentById(x.agentId) || {}).name || x.name; });
    return { total: sum(rows), runs: rows.length, month: sum(mo), monthRuns: mo.length, since: rows[0] && rows[0].at, by: Object.entries(by).map(([id, v]) => Object.assign({ id }, v)).sort((p, q) => q.minutes - p.minutes) };
  }
  function timeSavedHTML() {
    const st = savedStats(); if (!st.runs) return "";
    const max = Math.max(1, ...st.by.map(b => b.minutes));
    return `<section class="ts-panel"><div class="ts-big"><span class="ts-k">Time saved this month</span><b>${fmtMin(st.month)}</b><small>${st.monthRuns} run${st.monthRuns === 1 ? "" : "s"} this month · ${fmtMin(st.total)} since ${esc(new Date(st.since).toLocaleDateString(undefined, { day: "numeric", month: "short" }))}</small></div>
      <div class="ts-rows">${st.by.slice(0, 5).map(b => `<button class="ts-row" data-action="open-agent" data-id="${b.id}"><span class="ts-n">${esc(b.name)}</span><span class="ts-bar"><i style="width:${Math.max(4, Math.round(100 * b.minutes / max))}%"></i></span><span class="ts-v">${fmtMin(b.minutes)}</span></button>`).join("")}</div>
      <div class="ts-foot"><span>${icon("lock")}Private to you. Nothing is shared unless you copy it.</span><button class="btn sm" data-action="ts-copy">${icon("copy")}Copy for my review</button></div></section>`;
  }
  function agentSavedHTML(a, ro) {
    const st = savedStats(a.id);
    return `<div class="ts-ed"><label>About how long this takes by hand <input class="input ts-min" type="number" min="1" max="480" data-field="minutesByHand" value="${esc(a.minutesByHand || "")}" placeholder="5" ${ro ? "disabled" : ""}> minutes each time</label>
      <p class="help" style="margin:8px 0 0">${st.runs ? `Saved you <b>${fmtMin(st.total)}</b> over ${st.runs} run${st.runs === 1 ? "" : "s"}${st.month !== st.total ? `, ${fmtMin(st.month)} this month` : ""}.` : "Each run adds this to your time saved, which only you see."}${a.fromPattern ? " Measured from how long it took you." : ""}</p></div>`;
  }
  function viewAgents() {
    loadPatterns();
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
        ${ui.agentsTab === "mine" ? `${timeSavedHTML()}${autoSuggHTML()}${sharedListHTML("agent")}` : ""}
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
  // ───────────────────────── Barry Meetings
  // A big orb starts transcribing. The Mac records the microphone, plus the computer's audio for online
  // calls (Meetings.swift), and streams it to ElevenLabs Scribe for a live transcript. When it stops,
  // ElevenLabs transcribes the whole recording again with speakers, Barry compares each speaker's voice
  // with saved voice profiles, and the chat model writes the report: overview, decisions, action items and
  // who said what. Speakers are named once (tap to hear them); Barry suggests the name next time.
  // Meetings can be attached to any chat and turned into automation.
  // Billing: with Barry's shared ElevenLabs key, time comes out of the company's Meetings hours (then
  // per hour from credits; prices in experimental/price-list.js). With your own ElevenLabs key, ElevenLabs
  // bills you directly.
  const hasService = k => { const s = ui.monitor && Array.isArray(ui.monitor.services) ? ui.monitor.services : null; return !s || s.includes(k); };
  const SPK_TONES = ["#5B5BD6", "#E8745C", "#4E8A6C", "#C08A2E", "#8A5CC0", "#2F7A9A", "#B4352A", "#6B7A5E"];
  const MEET_STEPS = [["transcribe", "Transcribing the recording"], ["voices", "Recognising voices"], ["report", "Writing the summary"], ["sheet", "Designing the summary sheet"]];
  ui.rec = null;
  const meetingById = id => String(id || "").startsWith("sh-") ? sharedMeeting(String(id).slice(3)) : (S.meetings || []).find(m => m.id === id);
  const fmtDur = s => { s = Math.max(0, Math.round(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}h ${m}m` : m ? `${m}m ${String(x).padStart(2, "0")}s` : `${x}s`; };
  const clock = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? `${h}:${String(m).padStart(2, "0")}` : `${m}`) + `:${String(x).padStart(2, "0")}`; };
  const spOrder = mt => Object.keys(mt.speakers || {});
  const spLabel = (mt, sp) => `S${spOrder(mt).indexOf(sp) + 1}`;
  const spName = (mt, sp) => { const s = (mt.speakers || {})[sp] || {}; return s.name || `Speaker ${spOrder(mt).indexOf(sp) + 1}`; };
  const spTone = (mt, sp) => SPK_TONES[spOrder(mt).indexOf(sp) % SPK_TONES.length];
  // The report refers to people as S1, S2…; show their current names (renaming a speaker updates the report).
  const withNames = (mt, text) => esc(String(text || "")).replace(/\bS(\d{1,2})\b/g, (all, n) => { const sp = spOrder(mt)[+n - 1]; return sp ? `<b class="mt-who" style="--c:${spTone(mt, sp)}">${esc(spName(mt, sp))}</b>` : all; });
  const plainNames = (mt, text) => String(text || "").replace(/\bS(\d{1,2})\b/g, (all, n) => { const sp = spOrder(mt)[+n - 1]; return sp ? spName(mt, sp) : all; });
  function meetUsageAdd(sec) { const mo = new Date().toISOString().slice(0, 7); if (!S.meetUsage || S.meetUsage.month !== mo) S.meetUsage = { month: mo, seconds: 0 }; S.meetUsage.seconds += sec; }

  // ── Views
  // Meetings: left, the Start recording pill (Barry's orb inside, like Talk to Barry), a calendar and the
  // recordings by day; right, the selected meeting's report, or the live transcript while recording.
  ui.mtCal = { month: null, open: false, day: null };
  const dayKey = d => { const x = new Date(d); return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`; };
  function meetRecPillHTML() {
    const r = ui.rec;
    if (r) return `<div class="mt-recbar ${r.paused ? "paused" : ""}"><button class="mt-recbar-main" data-action="meet-live" title="Show the live transcript"><span class="mt-lvl" id="mt-lvl">${Array.from({ length: 9 }, () => "<i></i>").join("")}</span><span class="mt-recbar-t" id="mt-rec-clock">${clock(r.seconds)}</span></button>
        <button class="mt-recbar-b" data-action="meet-pause" title="${r.paused ? "Resume" : "Pause"}">${r.paused ? icon("play") : '<span class="mt-pause-ic"><i></i><i></i></span>'}</button>
        <button class="mt-recbar-b stop" data-action="meet-stop" title="Stop and write the report"><span class="mt-stop-ic"></span></button></div>`;
    return `<button class="mt-recpill" data-action="meet-start"><span class="orb mt-pill-orb" data-orb="thinking" data-orb-once="rec" aria-hidden="true"></span><span class="mt-rec-l"><b>Start recording</b></span><span class="mt-rec-mic" aria-hidden="true">${icon("mic")}</span></button>`;
  }
  // The calendar is a horizontal strip of weeks (or months when expanded) that you swipe, drag or step
  // through; it snaps to a week. Scrolling the recordings moves it to the week in view, and a date
  // glides the recordings to that day.
  const sunday = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - x.getDay()); return x; };
  function meetCalPanels(list) {
    const c = ui.mtCal, today = new Date(), earliest = list.length ? new Date(list[list.length - 1].startedAt) : today;
    const panels = [];
    if (c.open) {
      const m0 = new Date(earliest.getFullYear(), earliest.getMonth() - 2, 1), m1 = new Date(today.getFullYear(), today.getMonth() + 3, 1);
      for (let m = new Date(m0); m < m1; m.setMonth(m.getMonth() + 1)) {
        const first = new Date(m), start = sunday(first), days = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
        panels.push({ label: first.toLocaleDateString(undefined, { month: "long", year: "numeric" }), month: first.getMonth(), days: days.slice(35).every(d => d.getMonth() !== first.getMonth()) ? days.slice(0, 35) : days });
      }
    } else {
      const w0 = sunday(earliest); w0.setDate(w0.getDate() - 7 * 8);
      const w1 = sunday(today); w1.setDate(w1.getDate() + 7 * 8);
      for (let w = new Date(w0); w <= w1; w.setDate(w.getDate() + 7)) {
        const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(w); d.setDate(w.getDate() + i); return d; });
        panels.push({ label: days[3].toLocaleDateString(undefined, { month: "long", year: "numeric" }), month: null, days });
      }
    }
    return panels;
  }
  function meetCalHTML(list) {
    const c = ui.mtCal, today = dayKey(new Date()), has = new Set(list.map(m => dayKey(m.startedAt))), panels = meetCalPanels(list);
    const cell = (d, p) => { const k = dayKey(d); return `<button class="mt-day ${c.day && dayKey(c.day) === k ? "on" : ""} ${c.focus === k ? "inview" : ""} ${k === today ? "today" : ""} ${p.month != null && d.getMonth() !== p.month ? "out" : ""} ${has.has(k) ? "has" : ""}" data-action="mt-day" data-key="${k}" data-d="${d.toISOString()}">${d.getDate()}</button>`; };
    return `<div class="mt-cal ${c.open ? "open" : ""}" id="mt-cal"><div class="mt-cal-h"><b id="mt-cal-label">${esc(panels[0] ? panels[0].label : "")}</b><span class="grow"></span><button class="icon-btn sm" data-action="mt-cal-nav" data-d="-1" title="Previous">${icon("chevronLeft")}</button><button class="icon-btn sm" data-action="mt-cal-nav" data-d="1" title="Next">${icon("chevronRight")}</button></div>
      <div class="mt-cal-dow">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => `<span>${d}</span>`).join("")}</div>
      <div class="mt-cal-track" id="mt-cal-track">${panels.map(p => `<div class="mt-cal-p" data-label="${esc(p.label)}">${p.days.map(d => cell(d, p)).join("")}</div>`).join("")}</div>
      <button class="mt-cal-more" data-action="mt-cal-open" title="${c.open ? "Show one week" : "Show the month"}">${icon(c.open ? "arrowUp" : "chevronDown")}</button></div>`;
  }
  function meetListHTML(list) {
    const c = ui.mtCal, today = dayKey(new Date()), yest = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); })();
    const rows = list.filter(m => !m.pinned), pinned = list.filter(m => m.pinned).sort((a, b) => (b.pinned || "").localeCompare(a.pinned || ""));
    const groups = []; rows.forEach(m => { const k = dayKey(m.startedAt); let g = groups.find(x => x.k === k); if (!g) { g = { k, d: new Date(m.startedAt), items: [] }; groups.push(g); } g.items.push(m); });
    const label = g => g.k === today ? "Today" : g.k === yest ? "Yesterday" : g.d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
    const t = d => new Date(d).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
    const item = m => { const end = new Date(new Date(m.startedAt).getTime() + (m.durationSec || 0) * 1000); const on = (ui.meetingId === m.id && !(ui.rec && ui.mtLive)); return `<button class="mt-item ${on ? "on" : ""}" data-action="meet-open" data-id="${m.id}"><b>${m.pinned ? icon("pin") : ""}<span class="mt-tt">${esc(m.title || "Meeting")}</span></b>${m.status === "recording" ? "" : `<span class="mt-more" data-action="meet-menu" data-id="${m.id}" title="More">${icon("more")}</span>`}${m.status === "processing" ? meetProgHTML(m) : `<small>${m.status === "recording" ? '<i class="live-dot rec"></i>Recording now' : `${t(m.startedAt)}–${t(end)}`}${m.status === "failed" ? " · didn't finish" : m.status === "ready" && m.report ? ` · ${icon("check")}Report` : ""}</small>`}</button>`; };
    const shared = ui.inbox.items.filter(i => i.Kind === "meeting");
    return `${pinned.length ? `<div class="mt-group mt-pinned"><div class="mt-group-h">Pinned</div>${pinned.map(item).join("")}</div>` : ""}${groups.map(g => `<div class="mt-group" data-day="${g.k}" data-t="${new Date(g.d).setHours(0, 0, 0, 0)}"><div class="mt-group-h">${esc(label(g))}</div>${g.items.map(item).join("")}</div>`).join("") || (pinned.length ? "" : `<p class="mt-none">Your recordings will appear here.</p>`)}
      ${shared.length ? `<div class="mt-group"><div class="mt-group-h">Shared with you</div>${shared.map(i => `<button class="mt-item ${ui.meetingId === "sh-" + i.ShareId ? "on" : ""}" data-action="shared-open" data-sid="${esc(i.ShareId)}"><b>${esc(i.Title)}</b><small>From ${esc((i.From || {}).Name || "a colleague")}</small></button>`).join("")}</div>` : ""}`;
  }
  function meetEmptyHTML() {
    const src = (((ui.keys || {}).sources) || {}).elevenlabs;
    return `<div class="mt-empty"><div class="orb mt-orb" data-orb="listening" data-orb-once="mt-empty" aria-hidden="true"></div><h2>Record any meeting or call</h2>
      <p>Barry records the meeting. When you stop, it transcribes the recording with speakers and writes a short summary and the action items.</p>
      <button class="mt-recpill big" data-action="meet-start"><span class="orb mt-pill-orb" data-orb="thinking" data-orb-once="rec" aria-hidden="true"></span><span class="mt-rec-l"><b>Start recording</b></span><span class="mt-rec-mic" aria-hidden="true">${icon("mic")}</span></button>
      <p class="mt-consent">${icon("info")}Let everyone know the meeting is being transcribed.</p>
      ${src ? "" : `<div class="mt-key">${icon("key")}<span>Meeting transcription isn't set up for your company yet. Your Barry admin turns it on in the Barry dashboard.</span></div>`}</div>`;
  }
  function meetLivePaneHTML() {
    const r = ui.rec;
    return `<div class="mt-pane-h"><span class="mt-pane-live"><i class="live-dot rec"></i>${r.paused ? "Paused" : "Recording"} · ${r.system ? "microphone and computer audio" : "microphone"}</span><span class="grow"></span><button class="btn primary" data-action="meet-stop">${icon("check")}Stop and transcribe</button></div>
      <div class="mt-detail mt-recpane"><div class="orb mt-orb" id="mt-orb" data-orb="listening" data-orb-once="mt-rec" aria-hidden="true"></div>
        <div class="mt-clock" id="mt-clock">${clock(r.seconds)}</div>
        <div class="mt-state">${r.status === "starting" ? "Starting…" : r.paused ? "Paused" : "Recording"}</div>
        ${r.note ? `<p class="mt-note">${icon("info")}${esc(r.note)}</p>` : ""}
        <p class="mt-rec-hint">When you stop, Barry transcribes the whole recording with speakers, then writes a short summary.</p></div>`;
  }
  function mtTrackPanel(track) { const w = track.clientWidth || 1; return Math.max(0, Math.min(track.children.length - 1, Math.round(track.scrollLeft / w))); }
  function mtLabelSync(track) { const p = track.children[mtTrackPanel(track)], l = $("#mt-cal-label"); if (p && l && l.textContent !== p.dataset.label) l.textContent = p.dataset.label; }
  // Bring the week (or month) holding this day into view.
  function mtRevealDay(key, smooth) {
    const track = $("#mt-cal-track"); if (!track) return;
    const cell = track.querySelector(`.mt-day[data-key="${key}"]:not(.out)`) || track.querySelector(`.mt-day[data-key="${key}"]`); if (!cell) return;
    const i = [...track.children].indexOf(cell.parentElement), left = i * track.clientWidth;
    if (Math.abs(track.scrollLeft - left) > 2) track.scrollTo({ left, behavior: smooth ? "smooth" : "auto" });
    if (!smooth) mtLabelSync(track);
  }
  function mtMarkInView(key) { $$("#mt-cal-track .mt-day.inview").forEach(b => b.classList.remove("inview")); $$(`#mt-cal-track .mt-day[data-key="${key}"]`).forEach(b => b.classList.add("inview")); }
  // Wire the calendar strip (each time it's drawn) and the recordings list (once per list element).
  function mtCalBind() {
    const track = $("#mt-cal-track"), list = $("#mt-days");
    if (track && !track._b) {
      track._b = 1;
      requestAnimationFrame(() => { mtRevealDay(ui.mtCal.focus || (ui.mtCal.day && dayKey(ui.mtCal.day)) || dayKey(new Date()), false); });
      let raf = 0; track.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => mtLabelSync(track)); }, { passive: true });
      // Mouse drag (trackpads swipe natively): follow the pointer, then settle on the nearest week.
      let drag = null;
      track.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse" || e.button !== 0) return; drag = { x: e.clientX, left: track.scrollLeft, moved: false, id: e.pointerId }; });
      track.addEventListener("pointermove", e => {
        if (!drag) return; const dx = e.clientX - drag.x;
        if (!drag.moved && Math.abs(dx) > 4) { drag.moved = true; track.classList.add("dragging"); try { track.setPointerCapture(drag.id); } catch {} }
        if (drag.moved) track.scrollLeft = drag.left - dx;
      });
      const end = () => {
        if (!drag) return; const d = drag; drag = null; if (!d.moved) return;
        track.classList.remove("dragging"); const w = track.clientWidth, moved = track.scrollLeft - d.left;
        const to = Math.abs(moved) > w * 0.15 ? Math.round(d.left / w) + Math.sign(moved) : Math.round(d.left / w);
        track.scrollTo({ left: Math.max(0, Math.min(track.children.length - 1, to)) * w, behavior: "smooth" });
        track._noClick = Date.now();
      };
      track.addEventListener("pointerup", end); track.addEventListener("pointercancel", end);
      track.addEventListener("click", e => { if (track._noClick && Date.now() - track._noClick < 250) { e.stopPropagation(); e.preventDefault(); } }, true);
    }
    // Scrolling the recordings moves the calendar to the day at the top of the list.
    if (list && !list._b) {
      list._b = 1;
      if (ui.mtCal.listTop) requestAnimationFrame(() => { list.scrollTop = ui.mtCal.listTop; });
      let r2 = 0; list.addEventListener("scroll", () => { cancelAnimationFrame(r2); r2 = requestAnimationFrame(() => {
        ui.mtCal.listTop = list.scrollTop;
        if (ui.mtCal.gliding && Date.now() - ui.mtCal.gliding < 700) return;
        const top = list.getBoundingClientRect().top + 6; let cur = null;
        for (const g of $$(".mt-group[data-day]", list)) { if (g.getBoundingClientRect().top - top <= 4) cur = g; else break; }
        cur = cur || $(".mt-group[data-day]", list); if (!cur || cur.dataset.day === ui.mtCal.focus) return;
        ui.mtCal.focus = cur.dataset.day; mtMarkInView(cur.dataset.day); mtRevealDay(cur.dataset.day, true);
      }); }, { passive: true });
    }
  }
  // A date glides the recordings to that day (or the nearest earlier day with recordings).
  function mtGoToDay(d) {
    const list = $("#mt-days"), key = dayKey(d), t = new Date(d).setHours(0, 0, 0, 0); if (!list) return;
    const groups = $$(".mt-group[data-day]", list);
    const g = groups.find(x => x.dataset.day === key) || groups.find(x => +x.dataset.t <= t) || groups[groups.length - 1];
    if (!g) return;
    if (g.dataset.day !== key) toast(`No recordings on ${new Date(d).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}. Showing the closest earlier day`);
    ui.mtCal.gliding = Date.now(); ui.mtCal.focus = g.dataset.day; mtMarkInView(g.dataset.day);
    list.scrollTo({ top: g.offsetTop - list.offsetTop - 4, behavior: "smooth" });
  }
  function viewMeetings() {
    if (!hasService("meetings")) return `<div class="topbar">${expandBtn()}<span class="grow"></span></div><div class="page"><div class="empty"><h3>Barry Meetings isn't on for your company</h3><p>Ask your Barry admin to add Barry Meetings in the dashboard.</p></div></div>`;
    const list = (S.meetings || []).slice().sort((a, b) => (b.startedAt || "").localeCompare(a.startedAt || "")), src = (((ui.keys || {}).sources) || {}).elevenlabs;
    const usage = S.meetUsage && S.meetUsage.month === new Date().toISOString().slice(0, 7) ? S.meetUsage.seconds : 0;
    const prepEv = ui.prepEventId && ((ui.cal || {}).events || []).find(e => e.id === ui.prepEventId);
    if (!ui.meetingId && !ui.rec && !prepEv && !ui.prepDismissed) { const soon = ((ui.cal || {}).events || []).find(e => Date.parse(e.start) - Date.now() < 30 * 60000 && Date.parse(e.end) > Date.now() && (e.attendees || []).some(a => !a.me)); if (soon) ui.prepEventId = soon.id; }
    const prepNow = ui.prepEventId && ((ui.cal || {}).events || []).find(e => e.id === ui.prepEventId);
    const right = ui.rec && (ui.mtLive || !ui.meetingId) ? meetLivePaneHTML() : ui.meetingId ? viewMeeting() : prepNow ? viewPrep(prepNow) : meetEmptyHTML();
    const off = !!S.meetSideOff;
    return `<div class="topbar">${expandBtn()}<button class="icon-btn mt-sidebtn" data-action="meet-side" title="${off ? "Show the meetings list" : "Hide the meetings list"} (⌘\\)" aria-pressed="${!off}">${icon("sidebar")}</button><b class="mt-topt">Meetings</b>${off && !ui.rec ? `<button class="btn sm mt-toprec" data-action="meet-start">${icon("mic")}Start recording</button>` : ""}<span class="grow"></span><span class="mt-usage">${icon("clock")}This month: ${fmtDur(usage)} · ${src === "yours" ? "your ElevenLabs key" : "your company's Meetings hours"}</span></div>
      <div class="mt-shell ${off ? "side-off" : ""}"><aside class="mt-side" ${off ? 'aria-hidden="true"' : ""}><div class="mt-rec-slot">${meetRecPillHTML()}</div>${meetCalHTML(list)}<div class="mt-days" id="mt-days">${hasService("meetings") ? meetUpcomingHTML() : ""}${meetListHTML(list)}</div>
        ${(S.voices || []).length ? `<details class="mt-voices"><summary>Voices Barry knows · ${S.voices.length}</summary><div class="mt-vlist">${S.voices.map(v => `<span class="mt-v"><i>${esc(v.name.charAt(0).toUpperCase())}</i>${esc(v.name)}<button class="icon-btn sm" data-action="voice-forget" data-id="${v.id}" title="Forget this voice">${icon("x")}</button></span>`).join("")}</div></details>` : ""}</aside>
        <section class="mt-main" id="mt-main">${right}</section></div>`;
  }
  // ── Meeting page, laid out like a document: the title, a few details (date, speakers, keywords and the
  // source), the one-page summary sheet (the same sheet the PDF uses), then the detailed notes, the
  // actions by person and who said what.
  const parseAt = v => { if (v == null || v === "") return null; if (typeof v === "number") return v; const p = String(v).replace(/[\[\]\s]/g, "").split(":").map(Number); if (!p.length || p.some(x => isNaN(x))) return null; return p.reduce((n, x) => n * 60 + x, 0); };
  function atChip(mt, v) {
    const t = parseAt(v); if (t == null || (mt.durationSec && t > mt.durationSec + 5) || !(mt.segments || mt.live || []).length) return "";
    return `<button class="mt-at" data-action="mt-at" data-id="${mt.id}" data-s="${t}" title="Go to this moment in the transcript">${clock(t)}</button>`;
  }
  // Figures in the notes are bold (percentages, money, millions), never inside HTML tags.
  const boldNums = html => html.replace(/(<[^>]+>)|((?:[€$£]\s?)?\d[\d.,]*\s?(?:%|percent\b|million\b|bn\b)|[€$£]\s?\d[\d.,]*(?:\s?(?:k|m|million|bn)\b)?)/gi, (m, tag, num) => tag ? tag : `<b>${num}</b>`);
  const rich = (mt, t) => boldNums(withNames(mt, t || ""));
  // Action items grouped by who owns them, yours first.
  function ownerGroups(mt, rp) {
    const meSp = spOrder(mt).find(x => mt.speakers[x].me), meLab = meSp ? spLabel(mt, meSp) : "", groups = new Map();
    (rp.tasks || []).forEach((t, i) => {
      const raw = String(t.owner || "").trim(), name = raw ? plainNames(mt, raw) : "Unassigned";
      const me = (!!meLab && new RegExp(`\\b${meLab}\\b`).test(raw)) || name === meName() || /^you$/i.test(name), k = me ? "\u0000me" : name;
      const ro = (rp.owners || []).find(o => String(o.owner).trim() === raw || plainNames(mt, String(o.owner)) === name);
      if (!groups.has(k)) groups.set(k, { name: me ? "You" : name, me, role: ro ? plainNames(mt, ro.role) : "", items: [] });
      groups.get(k).items.push({ t, i });
    });
    return [...groups.values()].sort((a, b) => (b.me - a.me) || ((a.name === "Unassigned") - (b.name === "Unassigned")));
  }
  function meetTasksHTML(mt, rp) {
    const done = mt.done || {}, n = (rp.tasks || []).length; if (!n) return "";
    return `<section class="ms-sec"><div class="ms-h"><h2>Action items</h2><small>${(rp.tasks || []).filter((_, i) => done[i]).length} of ${n} done</small><span class="grow"></span>${mt.shared ? "" : `<button class="lnk-btn" data-action="meet-followup" data-id="${mt.id}">${icon("mail")}Follow-up email</button>${trackerConn() ? `<button class="lnk-btn" data-action="meet-tracker" data-id="${mt.id}">${icon("share")}Create in ${esc(trackerConn().name)}</button>` : ""}`}</div>
      ${ownerGroups(mt, rp).map(g => `<div class="ms-owner"><b class="ms-at ${g.me ? "me" : ""}">@${esc(g.name)}</b>${g.role ? `<span class="ms-role">${esc(g.role)}</span>` : ""}<ul class="ms-tasks">${g.items.map(({ t, i }) => `<li class="${done[i] ? "done" : ""}"><button class="wd-check" data-action="meet-task" data-id="${mt.id}" data-i="${i}" aria-pressed="${!!done[i]}">${done[i] ? icon("check") : ""}</button><span>${rich(mt, t.text)}${t.due ? `<em class="ms-due">${esc(t.due)}</em>` : ""}${/high/i.test(t.priority || "") ? `<em class="ms-hi">High</em>` : ""}${atChip(mt, t.at)}</span></li>`).join("")}</ul></div>`).join("")}</section>`;
  }
  function meetKeywordsHTML(mt) {
    return `<div class="mt-taglist">
      ${meetProcs(mt).map(n => `<span class="mt-tag proc" title="Mapped to this process">${icon("process")}<button class="lnk" data-action="proc-ctx" data-name="${esc(n)}">${esc(n)}</button>${mt.shared ? "" : `<button class="x" data-action="proc-unmap-meeting" data-id="${mt.id}" data-name="${esc(n)}" title="Unmap">${icon("x")}</button>`}</span>`).join("")}
      ${meetTags(mt).map((t, i) => `<span class="mt-tag">${esc(t)}${mt.shared ? "" : `<button class="x" data-action="meet-tag-rm" data-id="${mt.id}" data-i="${i}" title="Remove keyword">${icon("x")}</button>`}</span>`).join("")}
      ${mt.shared ? "" : `<button class="mt-tag add" data-action="meet-tag-add" data-id="${mt.id}" title="Add a keyword">${icon("plus")}</button><button class="mt-tag add" data-action="proc-pick" data-kind="meeting" data-id="${mt.id}">${icon("process")}Process</button>`}</div>`;
  }
  function meetWhoHTML(mt, rp) {
    const sps = spOrder(mt), total = Object.values(mt.speakers || {}).reduce((n, s) => n + (s.seconds || 0), 0) || 1;
    const rows = (rp.bySpeaker || []).map(b => { const n = parseInt(String(b.speaker).replace(/\D/g, ""), 10), sp = sps[n - 1]; if (!sp || !b.summary) return ""; return `<li style="--c:${spTone(mt, sp)}"><i></i><div><b>${esc(spName(mt, sp))}</b><small>${Math.round(100 * ((mt.speakers[sp] || {}).seconds || 0) / total)}% of the talking</small><p>${rich(mt, b.summary)}</p></div></li>`; }).join("");
    return rows ? `<section class="ms-sec"><div class="ms-h"><h2>Who said what</h2></div><ul class="ms-who">${rows}</ul></section>` : "";
  }

  // The one-page summary sheet: shown on the meeting page and saved as the PDF.
  const SHEET_TONES = ["#EEF4FB", "#FBF6E9", "#EAF6F2", "#F3F0FB", "#FBEFEC", "#F1F5EC"];
  const SHEET_CSS = `.bs-sheet{font:13px/1.45 -apple-system,'Helvetica Neue',sans-serif;color:#221F1D;background:#FBFAF8;border:1px solid #ECE7E1;border-radius:16px;padding:22px 22px 18px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.bs-sheet *{box-sizing:border-box}
.bs-chip{display:inline-block;font-size:10.5px;font-weight:600;padding:3px 9px;border-radius:99px;background:#E7EDF6;color:#3F4B5E}
.bs-sheet h1{font-size:22px;line-height:1.2;letter-spacing:-.01em;margin:8px 0 4px;font-weight:700}
.bs-sub{margin:0 0 4px;color:#4A443E;font-size:13px}
.bs-meta{margin:0 0 12px;color:#8A837B;font-size:11.5px}
.bs-take{background:#fff;border:1px solid #ECE7E1;border-radius:10px;padding:9px 12px;margin:0 0 12px;font-size:12.5px}
.bs-take b{color:#1F1C1A;margin-right:4px}
.bs-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.bs-card{background:var(--bg,#F4F1EE);border-radius:12px;padding:12px;break-inside:avoid;page-break-inside:avoid}
.bs-card.wide{grid-column:1/-1}
.bs-card h3{font-size:13.5px;margin:0 0 8px;line-height:1.3;font-weight:650}
.bs-card h3 small{display:block;font-weight:500;color:#6B645D;font-size:11.5px;margin-top:2px}
.bs-pts{display:grid;gap:6px}
.bs-card.wide .bs-pts{grid-template-columns:1fr 1fr}
.bs-pt{background:rgba(255,255,255,.82);border:1px solid rgba(0,0,0,.05);border-radius:8px;padding:7px 9px;font-size:11.5px;color:#3D3833}
.bs-pt b{display:block;font-size:10.5px;color:#221F1D;margin-bottom:2px}
.bs-dec{margin:8px 0 0;padding:0;list-style:none;display:grid;gap:4px;font-size:11.5px}
.bs-dec li{padding-left:16px;position:relative}
.bs-dec li:before{content:"✓";position:absolute;left:0;color:#2F8F5B;font-weight:700}
.bs-stat{text-align:center}
.bs-stat>b{display:block;font-size:34px;letter-spacing:-.02em;margin:6px 0 2px}
.bs-stat>span{display:block;font-size:11.5px;color:#4A443E}
.bs-stat p{text-align:left;background:rgba(255,255,255,.82);border-radius:8px;padding:7px 9px;margin:8px 0 0;font-size:11.5px}
.bs-quote blockquote{margin:0;padding:0;font-style:italic;font-size:12.5px;color:#3D3833}
.bs-quote cite{display:block;margin-top:6px;font-size:11px;color:#6B645D;font-style:normal}
.bs-owners{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}
.bs-owner{background:#fff;border:1px solid #E7E1DA;border-radius:9px;padding:9px}
.bs-oh{display:flex;align-items:center;gap:7px;margin-bottom:6px}
.bs-oh i{width:20px;height:20px;border-radius:50%;background:#EDE7E1;display:grid;place-items:center;font-style:normal;font-weight:700;font-size:10px}
.bs-oh b{font-size:12px}
.bs-owner ul{margin:0;padding:0;list-style:none;display:grid;gap:5px;font-size:11.5px}
.bs-owner li{padding-left:14px;position:relative}
.bs-owner li:before{content:"";position:absolute;left:0;top:4px;width:7px;height:7px;border:1.2px solid #8A837B;border-radius:50%}
.bs-owner em{font-style:normal;color:#8A837B}`;
  document.head.insertAdjacentHTML("beforeend", `<style id="bs-css">${SHEET_CSS}</style>`);
  function meetSheetTpl(mt, rp) {
    const pn = t => esc(plainNames(mt, t || "")), secs = rp.sections || [], people = spOrder(mt).map(sp => spName(mt, sp));
    const date = new Date(mt.startedAt).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
    const cards = secs.map((x, i) => { const pts = (x.points || []).slice(0, 6); return `<div class="bs-card ${pts.length > 3 ? "wide" : ""}" style="--bg:${SHEET_TONES[i % SHEET_TONES.length]}"><h3>${pn(x.title)}${x.subtitle ? `<small>${pn(x.subtitle)}</small>` : ""}</h3><div class="bs-pts">${pts.map(p => `<div class="bs-pt">${p.label ? `<b>${esc(p.label)}</b>` : ""}<span>${pn(p.text)}</span></div>`).join("")}</div>${(x.decisions || []).length ? `<ul class="bs-dec">${x.decisions.map(d => `<li>${pn(d.text)}</li>`).join("")}</ul>` : ""}</div>`; }).join("");
    const old = !secs.length && (rp.decisions || []).length ? `<div class="bs-card wide" style="--bg:${SHEET_TONES[0]}"><h3>Decisions</h3><ul class="bs-dec">${rp.decisions.map(d => `<li>${pn(d)}</li>`).join("")}</ul></div>` : "";
    const stat = rp.stat && rp.stat.value ? `<div class="bs-card bs-stat" style="--bg:#EAF6F2"><h3>Key number</h3><b>${esc(rp.stat.value)}</b><span>${pn(rp.stat.label)}</span>${rp.stat.note ? `<p><b>Next:</b> ${pn(rp.stat.note)}</p>` : ""}</div>` : "";
    const quote = rp.quote && rp.quote.text ? `<div class="bs-card bs-quote" style="--bg:#F3F0FB"><h3>In their words</h3><blockquote>“${pn(rp.quote.text)}”</blockquote>${rp.quote.speaker ? `<cite>${pn(rp.quote.speaker)}</cite>` : ""}</div>` : "";
    const groups = ownerGroups(mt, rp);
    const tasks = groups.length ? `<div class="bs-card wide" style="--bg:#EEF4FB"><h3>Action items<small>${(rp.tasks || []).length} assigned</small></h3><div class="bs-owners">${groups.map(g => `<div class="bs-owner"><div class="bs-oh"><i>${esc(g.name.charAt(0).toUpperCase())}</i><b>${esc(g.name)}</b></div><ul>${g.items.map(({ t }) => `<li>${pn(t.text)}${t.due ? ` <em>· ${esc(t.due)}</em>` : ""}</li>`).join("")}</ul></div>`).join("")}</div></div>` : "";
    return `<div class="bs-sheet">${rp.category ? `<span class="bs-chip">${esc(rp.category)}</span>` : ""}<h1>${esc(mt.title || "Meeting")}</h1>${rp.subtitle || rp.overview ? `<p class="bs-sub">${pn(rp.subtitle || rp.overview)}</p>` : ""}<p class="bs-meta">${esc(date)} · ${esc(fmtDur(mt.durationSec))}${people.length ? ` · ${people.map(esc).join(", ")}` : ""}</p>
      ${rp.takeaway ? `<div class="bs-take"><b>Key takeaway</b>${pn(rp.takeaway)}</div>` : ""}<div class="bs-grid">${cards}${old}${stat}${quote}${tasks}</div></div>`;
  }
  // ── AI-designed summary sheet. OpenAI decides the structure and what to show for this meeting, within
  // Barry's design rules; the HTML is cleaned (no scripts, links, images or outside URLs) and shown in a
  // sandboxed frame where nothing can run. The template sheet above is the fallback.
  const SHEET_SYSTEM = `[task: meeting-sheet] You are a senior information designer at Barry. Design a one-page visual summary sheet of a meeting, as HTML: the page someone reads in 30 seconds to know what was decided, what's open and who does what.

How a great sheet is built (follow this logic, adapt it to the meeting):
1. Header: a small category chip, the title as "Subject — what this meeting produced" (e.g. "Version 2 — migration and MVP plan"), and one line on the strategy or purpose. No meta line under it, no people list there.
2. Top row, the core: a wide block (2 of 3 columns) for the main topic: a one-sentence intro, then 2 labelled white sub-boxes side by side (e.g. "Tech change" and "Resourcing"), then a row of small outline chips for the scope items, with a short side note at the right if useful. Beside it, the key-facts block (1 column): a small heading, the main fact very large in ink (a date or a number, 44-56px, 700), one sentence under it, and a white sub-box holding the second fact with its number large (34-40px) and a short note.
3. Middle row: 3 blocks for the next 3 topics, each a different form so the page doesn't repeat itself: an icon list (small line icon, bold label, then the detail), numbered steps (small round number badges, a 15px step title, a muted line under it), and an icon list ending with a hairline and a few chips. Close a block with a short muted summary line under a hairline when there's something to add.
4. Bottom row: "Open questions" as a table (topic | description or options | status), each status a small outline pill ("TBD", "To test", "Under discussion", "Estimate"); and "Action items" by owner: a round initial, the name, their role in this meeting in one muted line, then their tasks with open circles. Owners separated by hairlines.
5. When a choice replaced another option, show the old one struck through, an arrow, then the new one (e.g. "<s>1 PM + 1 Dev</s> → 2 developers").
If the meeting is a different kind, keep the same logic with blocks that fit: sales call (situation, needs, budget and timing, decision makers, next step), 1:1 (wins, concerns, feedback, goals, follow-ups), stand-up (one block per person: done, next, blockers), review (key numbers, what changed and why, decisions), interview (role, strengths, concerns, recommendation).

Content: specific and dense, from the meeting: names, numbers, systems, versions, dates, reasons. Be exact about status: say "proposed", "to clarify" or "not decided" when that's what happened, never present a proposal as a decision. No filler. Never invent facts, numbers or names. Write in the same language as the report, including headings and status pills. No emojis.

Output rules:
- Output ONLY one element: <div class="ai-sheet">…</div>, with one <style> block inside it whose selectors all start with .ai-sheet.
- No <script>, no event handlers, no links, no images, no external fonts or url(). Simple inline SVG line icons (16-18px, stroke 1.6, no fill, currentColor) are fine.
- Layout: CSS grid with 3 equal columns and 14px gaps (blocks span 1, 2 or 3 columns); below 760px wide fall back to 2 columns. Rows size to their content (align-items: stretch). break-inside: avoid on blocks, -webkit-print-color-adjust: exact. It must look right from 720px to 1000px wide and print on A4.

Barry design guidelines:
- Font: -apple-system, 'Helvetica Neue', sans-serif. Title 30-34px/750 with tight letter-spacing (-0.02em); subtitle 15px/500 in secondary; block headings 18-19px/700 with an 18px line icon before them; body 13.5px/1.5; sub-box labels 13px/650 in ink; muted lines 12.5px. Tabular figures for numbers.
- Colours: page background #FAF9F7, ink #1F1C1A, secondary #4A443E, muted #8A837B, hairlines rgba(0,0,0,.08). Each block has its own soft tint and a 1px border a little darker than the tint: blue #EEF5FC / #D6E6F5, mint #E9F6F2 / #CDE9E0, green #E6F1E3 / #CFE3C9, violet #F3F1FB / #E1DCF3, grey #F4F3F1 / #E5E2DE, sand #FBF7EC / #EEE5CC. The key-facts block uses the green. Sub-boxes are white rgba(255,255,255,.9) with a 1px rgba(0,0,0,.06) border, radius 10px. Chips and status pills: white or transparent with a 1px rgba(0,0,0,.12) border, radius 999px, 12.5px. The category chip is a pale blue-grey pill.
- Accent coral #E8412F only for a tiny mark (a high-priority dot or a warning icon). Never a coral or red panel, no coloured headline text: big numbers and dates are in ink.
- Banned: any card or callout with a border on one side only (a left or right stripe or accent bar, including inset box-shadow bars). Every box has the same 1px border on all four sides or none. Mark a decision with a status pill instead.
- Shape: blocks radius 16px, padding 18-20px. No shadows, no gradients.`;
  // Banned from the design: cards with a coloured or thick border on one side. Strips them from any AI sheet, old ones too.
  function sheetClean(html) {
    return String(html || "")
      .replace(/border-(?:left|right|inline-start|inline-end)\s*:\s*(?:[2-9]|\d{2,})(?:\.\d+)?px[^;"'}]*;?/gi, "")
      .replace(/border-(?:left|right|inline-start|inline-end)-width\s*:\s*(?:[2-9]|\d{2,})(?:\.\d+)?px\s*;?/gi, "")
      .replace(/box-shadow\s*:\s*inset\s+-?(?:[2-9]|\d{2,})px\s+0(?:px)?\s+0(?:px)?[^;"'}]*;?/gi, "");
  }
  const SHEET_DOC = body => `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:transparent;font-family:-apple-system,'Helvetica Neue',sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>${body}</body></html>`;
  function cleanSheet(raw) {
    let h = String(raw || ""); const fence = h.match(/```(?:html)?\s*([\s\S]*?)```/i); if (fence) h = fence[1];
    const a = h.indexOf('<div class="ai-sheet"'); if (a > 0) h = h.slice(a);
    const tpl = document.createElement("template"); tpl.innerHTML = h;
    tpl.content.querySelectorAll("script,iframe,frame,object,embed,link,meta,base,form,input,button,textarea,select,img,picture,video,audio,source,foreignObject,a[href]").forEach(n => { if (n.tagName === "A") n.replaceWith(...n.childNodes); else n.remove(); });
    tpl.content.querySelectorAll("*").forEach(el => [...el.attributes].forEach(at => { const n = at.name.toLowerCase(); if (n.startsWith("on") || ["href", "src", "srcset", "action", "formaction", "xlink:href", "background", "poster"].includes(n) || (n === "style" && /url\s*\(|expression\s*\(|javascript:/i.test(at.value))) el.removeAttribute(at.name); }));
    tpl.content.querySelectorAll("style").forEach(st => { st.textContent = st.textContent.replace(/@import[^;]*;?/gi, "").replace(/url\s*\([^)]*\)/gi, "none").replace(/expression\s*\(/gi, "(").replace(/javascript:/gi, ""); });
    const root = tpl.content.querySelector(".ai-sheet");
    return root ? root.outerHTML : "";
  }
  ui.sheetBusy = ui.sheetBusy || {};
  function sheetModel() {
    const oa = (((ui.models || {}).openai) || []).map(m => m.id || m);
    const id = ["gpt-6.2-sol", "gpt-6.2", "gpt-5.5"].find(x => oa.includes(x)) || oa.find(x => /^gpt-\d/.test(x) && !/mini|nano|audio|realtime|search|image/.test(x)) || "gpt-5.5";
    return { provider: "openai", id };
  }
  async function meetDesignSheet(mt, manual, request) {
    const rp = mt.report; if (!rp || mt.empty) return false;
    if (!(ui.keys || {}).openai) { if (manual) toast("AI models aren't set up for your company yet. Your Barry admin adds them in the Barry dashboard"); return false; }
    const model = sheetModel(), pn = t => plainNames(mt, t || "");
    const data = { title: mt.title, date: new Date(mt.startedAt).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }), length: fmtDur(mt.durationSec), people: spOrder(mt).map(sp => spName(mt, sp)),
      report: { category: rp.category, subtitle: pn(rp.subtitle), takeaway: pn(rp.takeaway), overview: pn(rp.overview), keyFacts: (rp.keyFacts || []).map(k => ({ value: k.value, label: pn(k.label), note: pn(k.note) })), changes: (rp.changes || []).map(c => ({ what: pn(c.what), from: pn(c.from), to: pn(c.to) })), openQuestions: (rp.openQuestions || []).map(q => ({ topic: pn(q.topic), text: pn(q.text), status: q.status })), owners: (rp.owners || []).map(o => ({ owner: pn(o.owner), role: pn(o.role) })), sections: (rp.sections || []).map(x => ({ title: pn(x.title), subtitle: pn(x.subtitle), intro: pn(x.intro), points: (x.points || []).map(p => ({ label: p.label, text: pn(p.text) })), decisions: (x.decisions || []).map(d => pn(d.text)) })), decisions: (rp.decisions || []).map(pn), stat: rp.stat, quote: rp.quote ? { text: pn(rp.quote.text), speaker: pn(rp.quote.speaker) } : null, tasks: (rp.tasks || []).map(t => ({ text: pn(t.text), owner: pn(t.owner), due: t.due, priority: t.priority })), people: (rp.bySpeaker || []).map(b => ({ who: pn(b.speaker), view: pn(b.summary) })) } };
    let tx = (mt.segments || []).map(x => `${spName(mt, x.sp)}: ${x.text}`).join("\n"); if (tx.length > 40000) tx = tx.slice(0, 40000) + "\n…";
    ui.sheetBusy[mt.id] = true; if (ui.meetingId === mt.id) renderMainKeepScroll();
    try {
      const out = await askOnce({ model, think: "low", system: SHEET_SYSTEM, user: `Meeting data (JSON):\n${JSON.stringify(data)}\n\nTranscript${tx ? " (may be cut)" : " (not available)"}:\n${tx}${request ? `\n\nThe person asked for this change: ${request}${mt.sheet && mt.sheet.html ? `\nThis is the current sheet. Keep what works and change what they asked for:\n${mt.sheet.html.slice(0, 60000)}` : ""}` : ""}` });
      const html = cleanSheet(out); if (!html) throw new Error("The design came back empty.");
      mt.sheet = { html, at: nowISO(), model: model.id }; save(); return true;
    } catch (e) { if (manual) toast(`Couldn't design the sheet: ${e.message || e}`); return false; }
    finally { delete ui.sheetBusy[mt.id]; if (ui.meetingId === mt.id) renderMainKeepScroll(); }
  }
  function meetSheetHTML(mt, rp, bare) {
    const busy = ui.sheetBusy[mt.id];
    const sheet = mt.sheet && mt.sheet.html ? `<iframe class="ai-sheet-frame" sandbox="allow-same-origin" scrolling="no" title="Summary sheet" srcdoc="${esc(SHEET_DOC(sheetClean(mt.sheet.html)))}"></iframe>` : meetSheetTpl(mt, rp);
    if (bare || mt.shared) return sheet;
    return `<div class="ai-sheet-bar">${icon("sparkles")}<span>${busy ? "Designing the summary sheet…" : mt.sheet ? `Designed with AI · ${esc(mt.sheet.model)}` : "Standard layout"}</span><span class="grow"></span>${busy ? `<span class="spinner sm"></span>` : `<button class="lnk-btn" data-action="sheet-ai" data-id="${mt.id}">${mt.sheet ? "Redesign" : "Design with AI"}</button>`}</div>${sheet}`;
  }
  // A sandboxed frame can't size itself: fit it to its content once it has loaded.
  const fitSheet = f => { try { const d = f.contentDocument; if (d && d.body) f.style.height = Math.ceil(d.documentElement.scrollHeight) + "px"; } catch {} };
  document.addEventListener("load", e => { if (e.target && e.target.classList && e.target.classList.contains("ai-sheet-frame")) fitSheet(e.target); }, true);
  window.addEventListener("resize", () => document.querySelectorAll(".ai-sheet-frame").forEach(fitSheet));
  // ── Chat with a meeting: a bar at the bottom of the meeting page. Barry answers from the notes and the
  // transcript, and when asked it changes the notes or redesigns the summary sheet itself.
  const stripEdits = t => String(t || "").replace(/```barry-(?:sheet|notes)[\s\S]*?(```|$)/g, "").trim();
  function meetChatSystem(mt) {
    let doc = meetingDoc(mt); if (doc.length > 160000) doc = doc.slice(0, 160000) + "\n…";
    return `[task: meeting-chat] You are Barry. You answer questions about one meeting using only its notes and transcript below. Be specific and brief; quote names, numbers and decisions as said, and cite times like [12:34] when it helps. If something wasn't discussed, say so.
${mt.shared ? "" : `The person can also ask you to change this meeting's notes or its summary sheet. Do it, don't send them elsewhere:
- To change the summary sheet (the visual one-page design: layout, graphics, what it shows), reply with one sentence on what will change and end with:
\`\`\`barry-sheet
one paragraph of instructions for the designer
\`\`\`
- To change the written notes, reply with one sentence on what you changed and end with a JSON block using only the keys that change:
\`\`\`barry-notes
{"title":"…","takeaway":"…","overview":"…","subtitle":"…","addTasks":[{"text":"…","owner":"…","due":"…","priority":"high|medium|low"}],"removeTasks":[0],"addKeywords":["…"],"addSection":{"title":"…","subtitle":"…","points":[{"label":"…","text":"…"}]}}
\`\`\`
removeTasks uses the task numbers listed under "Action items" below, counting from 0.`}
Reply in the language the person writes in.

## The meeting
${doc}
${(mt.report && (mt.report.tasks || []).length) ? `\n## Action items (numbered)\n${mt.report.tasks.map((t, i) => `${i}. ${plainNames(mt, t.text)}${t.owner ? ` (owner: ${plainNames(mt, t.owner)})` : ""}`).join("\n")}` : ""}`;
  }
  function applyNotesEdit(mt, p) {
    const rp = mt.report || (mt.report = { sections: [], tasks: [] }), done = [];
    if (p.title) { mt.title = String(p.title).slice(0, 120); mt.autoTitle = false; done.push("title"); }
    ["takeaway", "overview", "subtitle"].forEach(k => { if (p[k]) { rp[k] = String(p[k]); done.push(k); } });
    if (Array.isArray(p.removeTasks) && p.removeTasks.length) { const rm = new Set(p.removeTasks.map(Number)); const n = (rp.tasks || []).length; rp.tasks = (rp.tasks || []).filter((_, i) => !rm.has(i)); mt.done = {}; const k = n - rp.tasks.length; if (k) done.push(`${k} task${k === 1 ? "" : "s"} removed`); }
    if (Array.isArray(p.addTasks) && p.addTasks.length) { const add = p.addTasks.filter(t => t && t.text).map(t => ({ text: String(t.text), owner: String(t.owner || ""), due: String(t.due || ""), priority: String(t.priority || "medium") })); rp.tasks = [...(rp.tasks || []), ...add]; if (add.length) done.push(`${add.length} task${add.length === 1 ? "" : "s"} added`); }
    if (Array.isArray(p.addKeywords) && p.addKeywords.length) { mt.tags = [...new Set([...meetTags(mt), ...p.addKeywords.map(String)])].slice(0, 12); done.push("keywords"); }
    if (p.addSection && p.addSection.title) { rp.sections = [...(rp.sections || []), { title: String(p.addSection.title), subtitle: String(p.addSection.subtitle || ""), points: (p.addSection.points || []).map(x => ({ label: String((x && x.label) || ""), text: String((x && x.text) || "") })).filter(x => x.text), decisions: [] }]; done.push(`section “${p.addSection.title}”`); }
    return done;
  }
  function meetChatHTML(mt) {
    const open = ui.mtChatOpen === mt.id, msgs = mt.chat || [];
    const starters = ["What's most urgent from this meeting?", "Draft the follow-up email", mt.shared ? "Who owns what?" : "Make the summary sheet more visual", mt.shared ? "What was decided?" : "Add a section on risks"];
    return `<div class="mtc" id="mtc">${open ? `<div class="mtc-panel"><div class="mtc-h"><b>${esc(trunc(mt.title, 60))}</b><span class="grow"></span>${msgs.length ? `<button class="icon-btn sm" data-action="mtc-clear" data-id="${mt.id}" title="Clear this chat">${icon("trash")}</button>` : ""}<button class="icon-btn sm" data-action="mtc-close" title="Close">${icon("x")}</button></div>
        <div class="mtc-thread" id="mtc-thread">${msgs.length ? msgs.map(m => m.role === "user" ? `<div class="mtc-m user"><span>${esc(m.content)}</span></div>` : `<div class="mtc-m assistant"><div class="md">${md(stripEdits(m.content) || "…")}</div>${m.applied ? `<div class="mtc-applied">${icon("check")}${esc(m.applied)}</div>` : ""}</div>`).join("")
          : `<div class="mtc-empty"><p>Ask anything about this meeting${mt.shared ? "" : ", or ask Barry to change the notes or the summary sheet"}.</p>${starters.map(q => `<button class="mtc-starter" data-action="mtc-ask" data-id="${mt.id}" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>`}</div></div>` : ""}
      <div class="mtc-bar" data-mtc="${mt.id}"><span class="mtc-chip" title="${esc(mt.title)}">${icon("mic")}<span>${esc(trunc(mt.title, 30))}</span></span><input data-input="mtc-q" placeholder="Ask anything about this meeting" autocomplete="off"><button class="send" data-action="mtc-send" data-id="${mt.id}" title="Send">${icon("arrowUp")}</button></div></div>`;
  }
  function mtcRepaint(mt) {
    const box = $("#mtc"); if (!box) return;
    const had = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.input === "mtc-q";
    box.outerHTML = meetChatHTML(mt);
    const th = $("#mtc-thread"); if (th) th.scrollTop = th.scrollHeight;
    if (had) { const i = $('[data-input="mtc-q"]'); if (i) i.focus(); }
  }
  function mtcSend(id, text) {
    const mt = meetingById(id); if (!mt || ui.mtcBusy) return;
    const inp = $('[data-input="mtc-q"]'), q = String(text != null ? text : (inp ? inp.value : "")).trim(); if (!q) return;
    mt.chat = (mt.chat || []).slice(-38); mt.chat.push({ role: "user", content: q });
    const a = { role: "assistant", content: "" }; mt.chat.push(a);
    ui.mtChatOpen = mt.id; ui.mtcBusy = true; if (!mt.shared) save(); mtcRepaint(mt);
    const i2 = $('[data-input="mtc-q"]'); if (i2) { i2.value = ""; i2.focus(); }
    const paint = () => { const el = $("#mtc-thread .mtc-m.assistant:last-child .md"); if (el) el.innerHTML = md(stripEdits(a.content) || "…"); const th = $("#mtc-thread"); if (th) th.scrollTop = th.scrollHeight; };
    stream({ model: S.settings.defaultModel, system: meetChatSystem(mt), messages: mt.chat.slice(-13, -1).map(m => ({ role: m.role, content: m.role === "assistant" ? (stripEdits(m.content) || "(changed the notes)") : m.content })),
      onDelta: t => { a.content += t; paint(); },
      onDone: () => { ui.mtcBusy = false; mtcAfter(mt, a); },
      onError: e => { ui.mtcBusy = false; a.content = `I couldn't answer: ${(e && e.message) || e}`; if (!mt.shared) save(); mtcRepaint(mt); } });
  }
  function mtcAfter(mt, a) {
    const sheetReq = (a.content.match(/```barry-sheet\s*([\s\S]*?)```/) || [])[1], notes = (a.content.match(/```barry-notes\s*([\s\S]*?)```/) || [])[1];
    if (!mt.shared && notes) { try { const done = applyNotesEdit(mt, JSON.parse(notes.slice(notes.indexOf("{"), notes.lastIndexOf("}") + 1))); if (done.length) a.applied = `Updated the notes: ${done.join(", ")}`; } catch { a.applied = "I couldn't apply that change to the notes"; } }
    if (!mt.shared && sheetReq && sheetReq.trim()) {
      a.applied = `${a.applied ? a.applied + ". " : ""}Redesigning the summary sheet…`;
      meetDesignSheet(mt, true, sheetReq.trim()).then(ok => { a.applied = a.applied.replace("Redesigning the summary sheet…", ok ? "Summary sheet redesigned" : "The sheet wasn't redesigned"); save(); renderMainKeepScroll(); const th = $("#mtc-thread"); if (th) th.scrollTop = th.scrollHeight; });
    }
    if (!mt.shared) save();
    if (a.applied && ui.meetingId === mt.id) { renderMainKeepScroll(); const th = $("#mtc-thread"); if (th) th.scrollTop = th.scrollHeight; } else mtcRepaint(mt);
  }
  // The detailed notes, written like a careful assistant's: an opening line, then each topic with labelled points.
  function meetNotesHTML(mt, rp) {
    if (!(rp.sections || []).length) {   // written before detailed notes existed
      return `<section class="ms-sec"><div class="ms-h"><h2>Summary</h2></div><p class="ms-over">${rich(mt, rp.overview)}</p>${mt.shared ? "" : `<button class="lnk-btn ms-resum" data-action="meet-resum" data-id="${mt.id}">${icon("sparkles")}Rewrite as detailed notes</button>`}</section>
        ${(rp.decisions || []).length ? `<section class="ms-sec"><div class="ms-h"><h2>Decisions</h2></div><ul class="ms-list">${rp.decisions.map(d => `<li>${rich(mt, d)}</li>`).join("")}</ul></section>` : ""}`;
    }
    return `<section class="ms-sec">${rp.overview ? `<p class="ms-over">${rich(mt, rp.overview)}</p>` : rp.subtitle ? `<p class="ms-lead">${rich(mt, rp.subtitle)}</p>` : ""}</section>
      ${rp.sections.map(x => `<section class="ms-sec"><h2 class="ms-topic">${rich(mt, x.title)}${x.subtitle ? ` <span>— ${rich(mt, x.subtitle)}</span>` : ""}</h2>${x.intro ? `<p class="ms-intro">${rich(mt, x.intro)}</p>` : ""}<ul class="ms-list">
        ${(x.points || []).map(p => `<li>${p.label ? `<b>${esc(p.label)}:</b> ` : ""}${rich(mt, p.text)}${atChip(mt, p.at)}</li>`).join("")}
        ${(x.decisions || []).map(p => `<li class="dec"><b>Decided:</b> ${rich(mt, p.text)}${atChip(mt, p.at)}</li>`).join("")}</ul></section>`).join("")}`;
  }
  function meetSummaryHTML(mt, rp) { return `${meetSheetHTML(mt, rp)}${meetNotesHTML(mt, rp)}${meetTasksHTML(mt, rp)}${meetWhoHTML(mt, rp)}`; }
  // The PDF: the sheet on the first page, the detailed notes after it.
  function meetPdfHTML(mt) {
    const rp = mt.report || {}, pn = t => esc(plainNames(mt, t || ""));
    const notes = [rp.subtitle && `<p><i>${pn(rp.subtitle)}</i></p>`, rp.overview && `<p>${pn(rp.overview)}</p>`,
      ...(rp.sections || []).map(x => `<h2>${pn(x.title)}${x.subtitle ? ` <span>— ${pn(x.subtitle)}</span>` : ""}</h2>${x.intro ? `<p>${pn(x.intro)}</p>` : ""}<ul>${(x.points || []).map(p => `<li>${p.label ? `<b>${esc(p.label)}:</b> ` : ""}${pn(p.text)}</li>`).join("")}${(x.decisions || []).map(d => `<li><b>Decided:</b> ${pn(d.text)}</li>`).join("")}</ul>`),
      !(rp.sections || []).length && (rp.decisions || []).length ? `<h2>Decisions</h2><ul>${rp.decisions.map(d => `<li>${pn(d)}</li>`).join("")}</ul>` : "",
      (rp.tasks || []).length ? `<h2>Action items</h2>${ownerGroups(mt, rp).map(g => `<p class="o">@${esc(g.name)}${g.role ? ` <span style="font-weight:400;color:#6B645D">(${esc(g.role)})</span>` : ""}</p><ul>${g.items.map(({ t }) => `<li>${pn(t.text)}${t.due ? `, ${esc(t.due)}` : ""}</li>`).join("")}</ul>`).join("")}` : ""].filter(Boolean).join("");
    return `<style>${SHEET_CSS}
@page{size:A4;margin:12mm}body{margin:0;background:#fff}.bs-sheet{border:0;padding:0;background:#fff;border-radius:0}.ai-sheet{max-width:100%}
.pdf-notes{page-break-before:always;font:12px/1.55 -apple-system,'Helvetica Neue',sans-serif;color:#221F1D}.pdf-notes h2{font-size:15px;margin:16px 0 6px}.pdf-notes h2 span{font-weight:500;color:#6B645D}.pdf-notes li{margin-bottom:5px}.pdf-notes .o{font-weight:700;margin:10px 0 2px}
.pdf-foot{margin-top:14px;font:10px -apple-system,sans-serif;color:#8A837B}</style>
      ${mt.sheet && mt.sheet.html ? sheetClean(mt.sheet.html) : meetSheetTpl(mt, rp)}<div class="pdf-notes">${notes}<p class="pdf-foot">Written by Barry from the meeting recording.</p></div>`;
  }
  function meetSourceHTML(mt, parts) {
    const seed = (mt.id.charCodeAt(4) || 3) % 7 + 1;
    const bars = Array.from({ length: 44 }, (_, i) => `<i style="height:${18 + Math.round(78 * Math.abs(Math.sin(i * 0.9 + seed) * Math.cos(i * 0.31 + seed / 2)))}%"></i>`).join("");
    return `<button class="mp-source" data-action="mt-tab" data-t="transcript">${icon("mic")}<span class="mp-src-t"><b>${mt.handedFrom || mt.shared ? "Transcript" : "Audio & transcript"}</b><small>${fmtDur(mt.durationSec)} · ${parts} parts</small></span><span class="mp-wave" aria-hidden="true">${bars}</span>${icon("chevronRight")}</button>`;
  }
  function viewMeeting() {
    const mt = meetingById(ui.meetingId);
    if (!mt) return meetEmptyHTML();
    const rp = mt.report, sps = liveSpeakers(mt), total = Object.values(mt.speakers || {}).reduce((n, s) => n + (s.seconds || 0), 0) || 1;
    const usable = mt.status === "ready" || (mt.segments || []).length || (mt.live || []).length;
    const shared = (mt.sharedWith || []).length;
    const top = `<div class="mt-pane-h"><span class="grow"></span>
      ${usable && !mt.empty ? `<button class="btn" data-action="meet-ask" data-id="${mt.id}">${icon("chat")}Ask Barry</button><button class="btn" data-action="meet-automate" data-id="${mt.id}">${icon("sparkles")}Automate</button>` : ""}
      ${mt.shared ? "" : `<button class="btn ${shared ? "primary" : ""}" data-action="share-open" data-kind="meeting" data-id="${mt.id}">${icon(shared ? "users" : "share")}${shared ? "Shared" : "Share"}</button>`}
      ${usable && !mt.empty ? `<button class="icon-btn" data-action="meet-dl" data-id="${mt.id}" title="Download">${icon("download")}</button>` : ""}
      ${mt.shared ? "" : `<button class="icon-btn" data-action="meet-menu" data-id="${mt.id}" title="More">${icon("more")}</button>`}</div>`;
    const steps = "";   // one loader below instead of numbered steps
    const segs = (mt.segments || []).length ? mt.segments : (mt.live || []).map(l => ({ sp: null, start: l.t, end: l.t + 5, text: l.text }));
    const date = new Date(mt.startedAt).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    const props = `<div class="mp-props">
      <span class="mp-k">Date</span><div class="mp-v"><span class="mp-pill">${esc(date)}</span><span class="mp-pill">${esc(fmtDur(mt.durationSec))}</span>${mt.lang ? `<span class="mp-pill">${esc(langName(mt.lang))}${mt.reportLang && langCode(mt.reportLang) !== langCode(mt.lang) ? ` → ${esc(langName(mt.reportLang))}` : ""}</span>` : ""}</div>
      ${sps.length ? `<span class="mp-k">Speakers</span><div class="mp-v">${sps.map(sp => { const s = mt.speakers[sp]; return `<button class="mt-chip ${s.name ? "" : "unnamed"}" data-action="meet-speaker" data-id="${mt.id}" data-sp="${esc(sp)}" style="--c:${spTone(mt, sp)}" title="${Math.round(100 * (s.seconds || 0) / total)}% of the talking"><i>${esc(spName(mt, sp).charAt(0).toUpperCase())}</i>${esc(spName(mt, sp))}${s.me && spName(mt, sp) !== "You" ? `<small class="me">you</small>` : ""}${s.suggest && !s.name ? `<small>${esc(s.suggest.name)}?</small>` : ""}</button>`; }).join("")}${sps.some(sp => !mt.speakers[sp].name) ? `<button class="mt-chip add" data-action="meet-speaker" data-id="${mt.id}" data-sp="${esc(sps.find(sp => !mt.speakers[sp].name))}">${icon("user")}Name speakers</button>` : ""}</div>` : ""}
      ${rp || meetTags(mt).length ? `<span class="mp-k">Keywords</span><div class="mp-v">${meetKeywordsHTML(mt)}</div>` : ""}
      ${segs.length ? `<span class="mp-k">Source</span><div class="mp-v">${meetSourceHTML(mt, segs.length)}</div>` : ""}</div>`;
    let body = "";
    if (mt.status === "failed") body = `<div class="err-card"><b>The report didn't finish</b><div>${esc(mt.error || "Something went wrong.")}</div><div class="row"><button class="btn sm primary" data-action="meet-retry" data-id="${mt.id}">${icon("refresh")}Try again</button></div></div>`;
    if (mt.warn) body += `<p class="mt-note">${icon("info")}${esc(mt.warn)}</p>`;
    if (mt.empty && mt.status !== "failed") body += `<div class="mt-emptyrec">${icon("mic")}<b>Nothing was said in this recording</b><span>Barry didn't hear any speech, so there's no report. Check the microphone in System Settings › Sound, or delete it.</span><button class="btn sm" data-action="meet-delete" data-id="${mt.id}">${icon("trash")}Delete recording</button></div>`;
    const working = mt.status === "processing" ? `<div class="tr-live mt-loader"><span class="barry-orb tr-orb" aria-hidden="true"></span><b>${esc((MEET_STEPS.find(s => s[0] === mt.step) || ["", "Working"])[1])}…</b><span class="mt-ind" aria-hidden="true"><i></i></span><p>You can leave this page. Barry lets you know when it's ready.</p></div>` : "";
    const tab = ui.mtTab === "transcript" && segs.length ? "transcript" : "summary";
    const lines = segs.map((s, k) => { const who = s.sp ? spName(mt, s.sp) : "", same = k > 0 && who && segs[k - 1].sp && spName(mt, segs[k - 1].sp) === who;
      return `<div class="mt-line ${same ? "cont" : ""}">${same ? "" : `<div class="mt-lh">${who ? `<b>${esc(who)}</b>` : ""}<button class="mt-ts" data-action="meet-play" data-id="${mt.id}" data-s="${s.start}" data-e="${Math.max(s.end, s.start + 4)}" title="Play from here">${clock(s.start)}</button></div>`}${same ? `<button class="mt-ts" hidden data-s="${s.start}"></button>` : ""}<p>${esc(s.text)}</p></div>`; }).join("");
    body += `<div class="mt-tabpanel" data-t="summary" ${tab === "summary" ? "" : "hidden"}>${working}${rp ? meetSummaryHTML(mt, rp) : working || !segs.length ? "" : `<p class="mt-none">There's no summary for this meeting yet.</p>`}</div>
      ${segs.length ? `<div class="mt-tabpanel" data-t="transcript" ${tab === "transcript" ? "" : "hidden"}><div class="ms-h"><button class="lnk-btn" data-action="mt-tab" data-t="summary">${icon("chevronLeft")}Back to the summary</button><span class="grow"></span><small>${segs.length} parts</small></div>${mt.segments ? "" : `<p class="mt-note">${icon("info")}This meeting only has the live transcript.</p>`}<div class="mt-lines">${lines}</div></div>` : ""}`;
    const banner = mt.handedFrom ? `<p class="mt-shared">${icon("briefcase")}Handed over by <b>${esc(mt.handedFrom)}</b>. The recording stayed with them.</p>` : mt.shared ? `<p class="mt-shared">${icon("share")}Shared with you by <b>${esc(mt.shared.from)}</b>${mt.shared.message ? `: “${esc(mt.shared.message)}”` : ""}. Ask Barry about it any time.</p>` : "";
    return top + `<div class="mt-detail ms"><h1 class="mt-title">${esc(mt.title || "Meeting")}</h1>${banner}${props}${steps}${body}</div>${mt.status === "ready" && rp && !mt.empty ? meetChatHTML(mt) : ""}`;
  }

  // ── Recording
  const LANGS = [["en", "English"], ["bg", "Bulgarian"], ["de", "German"], ["fr", "French"], ["es", "Spanish"], ["it", "Italian"], ["nl", "Dutch"], ["pt", "Portuguese"], ["pl", "Polish"], ["ro", "Romanian"], ["el", "Greek"], ["tr", "Turkish"], ["uk", "Ukrainian"], ["ru", "Russian"], ["sv", "Swedish"], ["da", "Danish"], ["fi", "Finnish"], ["no", "Norwegian"], ["cs", "Czech"], ["hu", "Hungarian"], ["sr", "Serbian"], ["hr", "Croatian"], ["ar", "Arabic"], ["hi", "Hindi"], ["ja", "Japanese"], ["zh", "Chinese"]];
  const LANG3 = { eng: "en", bul: "bg", deu: "de", ger: "de", fra: "fr", fre: "fr", spa: "es", ita: "it", nld: "nl", dut: "nl", por: "pt", pol: "pl", ron: "ro", rum: "ro", ell: "el", gre: "el", tur: "tr", ukr: "uk", rus: "ru", swe: "sv", dan: "da", fin: "fi", nor: "no", nob: "no", ces: "cs", cze: "cs", hun: "hu", srp: "sr", hrv: "hr", ara: "ar", hin: "hi", jpn: "ja", zho: "zh", chi: "zh", cmn: "zh" };
  const langCode = c => { c = String(c || "").toLowerCase(); return LANG3[c] || c.slice(0, 2); };
  const langName = c => (LANGS.find(x => x[0] === langCode(c)) || [, c ? String(c).toUpperCase() : ""])[1];
  const langOptions = (cur, first) => first.map(([v, l]) => `<option value="${v}" ${cur === v ? "selected" : ""}>${l}</option>`).join("") + LANGS.map(([v, l]) => `<option value="${v}" ${cur === v ? "selected" : ""}>${l}</option>`).join("");
  async function loadCalendar(force) {
    const c = ui.cal || (ui.cal = { status: "", events: [], at: 0 });
    if (!force && Date.now() - c.at < 60000) return;
    c.at = Date.now();
    let r; try { r = await bridge.call("calendarUpcoming", {}); } catch { r = null; }
    if (!r) return;
    const before = JSON.stringify([c.status, c.events]);
    c.status = r.status || ""; c.events = r.events || [];
    if (JSON.stringify([c.status, c.events]) !== before && (ui.view === "meetings" || ui.view === "meeting")) { const l = $("#mt-upcoming"); if (l) l.outerHTML = meetUpcomingHTML(); }
  }
  function meetUpcomingHTML() {
    const c = ui.cal || {}, t = d => new Date(d).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
    if (c.status === "granted") {
      const now = Date.now(), list = (c.events || []).filter(e => Date.parse(e.end) > now).slice(0, 4);
      if (!list.length) return `<div class="mt-group" id="mt-upcoming"><div class="mt-group-h">Upcoming</div><p class="mt-none sm">No more meetings in the next two days.</p></div>`;
      const day = d => { const x = new Date(d), today = new Date(); return x.toDateString() === today.toDateString() ? "" : x.toLocaleDateString(undefined, { weekday: "short" }) + " · "; };
      return `<div class="mt-group" id="mt-upcoming"><div class="mt-group-h">Upcoming</div>${list.map(e => { const live = Date.parse(e.start) <= now; const ppl = (e.attendees || []).filter(a => !a.me);
        return `<div class="mt-up ${live ? "live" : ""} ${ui.prepEventId === e.id ? "on" : ""}" data-action="prep-open" data-ev="${esc(e.id)}" role="button" tabindex="0" title="Open the prep brief"><span class="mt-up-bar"></span><div class="mt-up-t"><b>${esc(e.title)}</b><small>${live ? '<i class="live-dot"></i>Now · ' : day(e.start)}${t(e.start)}–${t(e.end)}${ppl.length ? ` · ${ppl.length === 1 ? esc(ppl[0].name) : `${ppl.length} people`}` : ""}${e.link ? ` · ${icon("link")}` : ""}</small></div>
          <button class="mt-up-rec" data-action="meet-start-event" data-ev="${esc(e.id)}" title="Record this meeting"${ui.rec ? " disabled" : ""}><i></i>Record</button></div>`; }).join("")}</div>`;
    }
    if (c.status === "denied" || c.status === "restricted") return `<div class="mt-cal-card" id="mt-upcoming">${icon("calendar")}<div><b>Calendar access is off</b><span>Turn on Barry in System Settings › Privacy › Calendars to see upcoming meetings.</span></div><button class="btn sm" data-action="cal-settings">Open</button></div>`;
    if (c.status) return `<div class="mt-cal-card" id="mt-upcoming">${icon("calendar")}<div><b>See your upcoming meetings</b><span>Barry uses your Mac's calendar (Google, Outlook, iCloud) to list meetings, nudge you to record them and name speakers from the invite.</span></div><button class="btn sm primary" data-action="cal-connect">Connect</button></div>`;
    return `<div id="mt-upcoming"></div>`;
  }
  // What Barry knows before a calendar meeting: earlier meetings with these people (or the same series),
  // what was decided, what's still open, and the processes and tags involved.
  const normTitle = t => String(t || "").toLowerCase().replace(/\b(weekly|daily|monthly|sync|meeting|call|catch[- ]?up)\b/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  function prepFor(ev) {
    const ppl = (ev.attendees || []).filter(a => !a.me), emails = new Set(ppl.map(a => (a.email || "").toLowerCase()).filter(Boolean)), names = new Set(ppl.map(a => (a.name || "").toLowerCase()).filter(Boolean));
    const nt = normTitle(ev.title);
    const withThem = m => (m.attendees || []).some(a => emails.has((a.email || "").toLowerCase()) || names.has((a.name || "").toLowerCase())) || Object.values(m.speakers || {}).some(x => x.name && names.has(x.name.toLowerCase()));
    const related = (S.meetings || []).filter(m => m.status === "ready" && !m.empty && m.report && (m.eventId === ev.id || (nt && normTitle(m.title) === nt) || withThem(m)))
      .sort((a, b) => (b.startedAt || "").localeCompare(a.startedAt || "")).slice(0, 6);
    const people = ppl.map(a => { const ms = related.filter(m => (m.attendees || []).some(x => (x.email && x.email.toLowerCase() === (a.email || "").toLowerCase()) || (x.name || "").toLowerCase() === (a.name || "").toLowerCase()) || Object.values(m.speakers || {}).some(x => x.name && x.name.toLowerCase() === (a.name || "").toLowerCase()));
      return { name: a.name, email: a.email, n: ms.length, last: ms[0] ? ms[0].startedAt : null, voice: (S.voices || []).some(v => v.name.toLowerCase() === (a.name || "").toLowerCase()) }; });
    const open = related.flatMap(m => (m.report.tasks || []).map((t, i) => ({ m, t, i })).filter(x => !(x.m.done || {})[x.i]));
    const procs = [...new Set(related.flatMap(m => meetProcs(m)))], tags = [...new Set(related.flatMap(m => meetTags(m)))].slice(0, 10);
    return { ev, people, related, last: related[0] || null, open, procs, tags };
  }
  function prepDoc(b) {
    const ev = b.ev; let s = `# Prep: ${ev.title}\n${new Date(ev.start).toLocaleString()}\nAttendees: ${(ev.attendees || []).map(a => a.name).join(", ")}\n`;
    for (const m of b.related) { const rp = m.report || {}; s += `\n## Earlier: ${m.title} (${new Date(m.startedAt).toLocaleDateString()})\n${plainNames(m, rp.overview || "")}\n${(rp.decisions || []).length ? `Decisions: ${rp.decisions.map(d => plainNames(m, d)).join("; ")}\n` : ""}`; }
    s += `\n## Still open\n${b.open.map(({ m, t }) => `- ${plainNames(m, t.text)}${t.owner ? ` (${plainNames(m, t.owner)})` : ""}${t.due ? `, due ${t.due}` : ""}`).join("\n") || "Nothing"}\n`;
    if (b.procs.length) s += `\nProcesses: ${b.procs.join(", ")}\n`;
    if (b.tags.length) s += `Tags: ${b.tags.join(", ")}\n`;
    return s;
  }
  async function prepPoints(b) {
    const key = b.ev.id; ui.prepAI = ui.prepAI || {};
    if (ui.prepAI[key] || !b.related.length) return;
    ui.prepAI[key] = { loading: true };
    let out = ""; try { out = await askOnce({ model: judgeModel(), system: "You prepare busy people for meetings. Be specific and brief. Reply with JSON only.",
      user: `${prepDoc(b).slice(0, 30000)}\n\nWrite what I should cover in this meeting. Return ONLY {"points":["3-5 short talking points, most important first"],"watch":"one thing to watch out for, or empty"}. Use names, never S1/S2.${(S.reportLang && S.reportLang !== "same") ? ` Write in ${langName(S.reportLang)}.` : ""}` }); } catch {}
    let r = {}; try { r = jsonIn(out) || {}; } catch { r = {}; }
    ui.prepAI[key] = { points: (r.points || []).map(String).slice(0, 5), watch: String(r.watch || "") };
    if (ui.prepEventId === key) { const el = $("#prep-ai"); if (el) el.outerHTML = prepAIHTML(b); }
  }
  function prepAIHTML(b) {
    const a = (ui.prepAI || {})[b.ev.id];
    if (!b.related.length) return `<section class="mt-sec" id="prep-ai"><h3>To cover</h3><p class="prep-first">${icon("sparkles")}This is your first meeting with ${b.people.length ? esc(b.people.map(p => p.name.split(" ")[0]).join(", ")) : "these people"} that Barry has recorded. Record it and next time you'll get a full brief.</p></section>`;
    if (!a || a.loading) return `<section class="mt-sec" id="prep-ai"><h3>To cover</h3><div class="fu-wait"><span class="spinner"></span>Barry is reading your earlier meetings…</div></section>`;
    return `<section class="mt-sec" id="prep-ai"><h3>To cover</h3>${a.points.length ? `<ol class="prep-pts">${a.points.map(x => `<li>${esc(x)}</li>`).join("")}</ol>` : `<p class="prep-first">Nothing specific came up.</p>`}${a.watch ? `<p class="prep-watch">${icon("info")}${esc(a.watch)}</p>` : ""}</section>`;
  }
  function viewPrep(ev) {
    const b = prepFor(ev), t = d => new Date(d).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
    const mins = Math.round((Date.parse(ev.start) - Date.now()) / 60000);
    const when = mins > 0 ? (mins < 60 ? `in ${mins} min` : mins < 1440 ? `in ${Math.round(mins / 60)} h` : new Date(ev.start).toLocaleDateString(undefined, { weekday: "long" })) : Date.parse(ev.end) > Date.now() ? "happening now" : "ended";
    setTimeout(() => prepPoints(b), 30);
    const top = `<div class="mt-pane-h"><span class="mt-pane-live">${icon("calendar")}Meeting prep</span><span class="grow"></span>
      ${ev.link ? `<button class="btn" data-action="open-url" data-url="${esc(ev.link)}">${icon("link")}Join</button>` : ""}
      <button class="btn" data-action="prep-ask" data-ev="${esc(ev.id)}">${icon("chat")}Ask Barry</button>
      <button class="btn primary" data-action="meet-start-event" data-ev="${esc(ev.id)}" ${ui.rec ? "disabled" : ""}><i class="rec-dot"></i>Record</button></div>`;
    const people = b.people.length ? `<div class="prep-ppl">${b.people.map(p => `<div class="prep-p"><i>${esc((p.name || "?").charAt(0).toUpperCase())}</i><div><b>${esc(p.name)}</b><small>${p.n ? `${p.n} meeting${p.n > 1 ? "s" : ""} together · last ${esc(new Date(p.last).toLocaleDateString(undefined, { day: "numeric", month: "short" }))}` : "No meetings recorded yet"}${p.voice ? " · voice known" : ""}</small></div></div>`).join("")}</div>` : "";
    const last = b.last ? `<section class="mt-sec"><h3>Last time <small>${esc(new Date(b.last.startedAt).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }))}</small><span class="grow"></span><button class="lnk-btn" data-action="meet-open" data-id="${b.last.id}">${icon("arrowUp")}Open</button></h3>
        <div class="prep-last"><b>${esc(b.last.title)}</b><p>${withNames(b.last, (b.last.report || {}).overview || "")}</p>${((b.last.report || {}).decisions || []).length ? `<ul class="mt-dec">${b.last.report.decisions.map(d => `<li>${icon("check")}<span>${withNames(b.last, d)}</span></li>`).join("")}</ul>` : ""}</div></section>` : "";
    const open = b.open.length ? `<section class="mt-sec"><h3>Still open <small>${b.open.length}</small></h3><ul class="wd-list mt-tasks">${b.open.map(({ m, t, i }) => `<li><button class="wd-check" data-action="meet-task" data-id="${m.id}" data-i="${i}" aria-pressed="false"></button><div><span class="wd-t">${withNames(m, t.text)}</span><small>${[t.owner && plainNames(m, t.owner), t.due && `Due ${t.due}`, m.title].filter(Boolean).map(esc).join(" · ")}</small></div></li>`).join("")}</ul></section>` : "";
    const more = b.related.length > 1 ? `<section class="mt-sec"><h3>Earlier meetings</h3><div class="prep-more">${b.related.slice(1).map(m => `<button class="mt-item" data-action="meet-open" data-id="${m.id}"><b><span class="mt-tt">${esc(m.title)}</span></b><small>${esc(new Date(m.startedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" }))}</small></button>`).join("")}</div></section>` : "";
    const ctx = b.procs.length || b.tags.length ? `<section class="mt-sec mt-tags"><h3>Context</h3><div class="mt-taglist">${b.procs.map(n => `<span class="mt-tag proc">${icon("process")}<button class="lnk" data-action="proc-ctx" data-name="${esc(n)}">${esc(n)}</button></span>`).join("")}${b.tags.map(x => `<span class="mt-tag">${icon("tag")}${esc(x)}</span>`).join("")}</div></section>` : "";
    return top + `<div class="mt-detail prep"><h1 class="mt-title">${esc(ev.title)}</h1>
      <div class="mt-meta"><div><span>When</span><b>${esc(new Date(ev.start).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }))}, ${t(ev.start)}–${t(ev.end)} · ${esc(when)}</b></div>${ev.calendar ? `<div><span>Calendar</span><b>${esc(ev.calendar)}</b></div>` : ""}</div>
      ${people}${prepAIHTML(b)}${last}${open}${ctx}${more}</div>`;
  }
  // Ten minutes before a meeting with other people, a notification says the brief is ready.
  function prepTick() {
    if (!hasService("meetings")) return;
    loadCalendar(true).then(() => {
      const c = ui.cal || {}; if (c.status !== "granted") return; ui.prepNotified = ui.prepNotified || {};
      for (const ev of c.events || []) {
        const mins = (Date.parse(ev.start) - Date.now()) / 60000;
        if (mins > 0 && mins <= 10.5 && (ev.attendees || []).some(a => !a.me) && !ui.prepNotified[ev.id]) {
          ui.prepNotified[ev.id] = 1; const b = prepFor(ev);
          Promise.resolve(bridge.call("notify", { title: `Prep: ${ev.title}`, body: b.related.length ? `Starts at ${new Date(ev.start).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}. ${b.open.length} open action item${b.open.length === 1 ? "" : "s"} and what you decided last time.` : `Starts at ${new Date(ev.start).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}. Open Barry for your brief.` })).catch(() => {});
          if (!ui.meetingId && !ui.rec) { ui.prepEventId = ev.id; if (ui.view === "meetings") renderMainKeepScroll(); }
        }
      }
    });
  }
  async function meetStart(opts) {
    opts = opts || {};
    if (ui.rec) return;
    const ev = opts.event || null;
    const id = "mt-" + uid(), system = opts.system != null ? !!opts.system : true;
    ui.rec = { id, seconds: 0, level: 0, paused: false, status: "starting", note: "", system };
    renderMain();
    let r; try { r = await bridge.call("meetingStart", { id, system }); } catch (e) { r = { ok: false, message: String(e) }; }
    if (!ui.rec || ui.rec.id !== id) return;
    if (!r || !r.ok) { ui.rec = null; renderMain(); toast((r && r.message) || "Couldn't start transcribing"); return; }
    Object.assign(ui.rec, { status: "live", note: r.note || "", system: !!r.system });
    S.meetings = S.meetings || [];
    S.meetings.unshift({ id, title: ev ? ev.title : `Meeting ${new Date().toLocaleDateString(undefined, { day: "numeric", month: "short" })}, ${new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`, startedAt: nowISO(), status: "recording", source: r.system ? "call" : "mic", autoTitle: !ev,
      attendees: ev ? (ev.attendees || []).map(a => ({ name: a.name, email: a.email || "", me: !!a.me })) : undefined, eventId: ev ? ev.id : undefined });
    ui.mtLive = true; ui.view = "meetings"; save(); renderMain(); renderSide();
  }
  function meetEvent(ev) {
    if (ev && ev.type === "upload") { meetUploadProgress(ev.id, +ev.progress || 0); return; }
    const rec = ui.rec; if (!rec) return;
    if (ev.type === "chunk") {
      rec.seconds = ev.seconds; rec.level = ev.level;
      const c = $("#mt-clock"); if (c) c.textContent = clock(rec.seconds);
      const rc = $("#mt-rec-clock"); if (rc) rc.textContent = clock(rec.seconds);
      rec.hist = [...(rec.hist || []), rec.paused ? 0 : rec.level].slice(-12);
      // Voice wave: the middle bar is the newest level, bars further out are older ones
      const lv = $$("#mt-lvl i"), mid = Math.floor(lv.length / 2);
      lv.forEach((b, i) => { const k = Math.abs(i - mid), raw = rec.hist[rec.hist.length - 1 - k] || 0, v = rec.paused ? 0.16 : Math.max(0.16, Math.min(1, raw * (1 - 0.3 * k / mid) * 1.15 + 0.06)); b.style.transform = `scaleY(${v.toFixed(3)})`; b.style.opacity = rec.paused ? ".45" : (0.55 + 0.45 * v).toFixed(2); });
      const o = $("#mt-orb"); if (o && o._orb) { o._orb.set(rec.paused ? "thinking" : "listening"); o._orb.volume(rec.paused ? 0 : Math.min(1, rec.level * 1.6)); }
    } else if (ev.type === "warning") toast(ev.message);
  }
  async function meetPause() {
    const rec = ui.rec; if (!rec) return; rec.paused = !rec.paused;
    try { await bridge.call("meetingPause", { paused: rec.paused }); } catch {}
    renderMain();
  }
  async function meetStop() {
    const rec = ui.rec; if (!rec || rec.stopping) return; rec.stopping = true;
    let r; try { r = await bridge.call("meetingStop", {}); } catch (e) { r = { ok: false, message: String(e) }; }
    const mt = meetingById(rec.id); ui.rec = null;
    if (!mt) { renderMain(); return; }
    mt.durationSec = (r && r.seconds) || rec.seconds; mt.status = "processing"; mt.step = "transcribe";
    meetUsageAdd(mt.durationSec); save();
    ui.view = "meeting"; ui.meetingId = mt.id; ui.mtLive = false; render();
    meetProcess(mt.id);
  }

  // ── Progress of a meeting after Stop, shown as a bar under its name in the list. Uploading fills
  // from real bytes sent; transcribing, voices and the summary have no progress to report, so the bar
  // eases towards the end of each stage.
  const PROG_STAGE = { transcribe: [0.02, 0.75], voices: [0.75, 0.82], report: [0.82, 0.92], sheet: [0.92, 0.98] };
  const meetProg = id => { ui.mtProg = ui.mtProg || {}; return ui.mtProg[id] || (ui.mtProg[id] = { p: 0.02, label: "Uploading…", stage: "transcribe", uploading: true }); };
  function meetProgHTML(m) {
    const pr = meetProg(m.id);
    return `<span class="mt-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pr.p * 100)}"><i style="width:${(pr.p * 100).toFixed(1)}%"></i></span><small class="mt-prog-l">${esc(pr.label)}</small>`;
  }
  function meetProgPaint(id) {
    const pr = (ui.mtProg || {})[id], el = document.querySelector(`.mt-item[data-id="${id}"]`); if (!pr || !el) return;
    const bar = el.querySelector(".mt-prog"), lab = el.querySelector(".mt-prog-l");
    if (bar) { bar.firstElementChild.style.width = `${(pr.p * 100).toFixed(1)}%`; bar.setAttribute("aria-valuenow", Math.round(pr.p * 100)); }
    if (lab && lab.textContent !== pr.label) lab.textContent = pr.label;
  }
  function meetProgStage(id, stage) {
    const pr = meetProg(id); pr.stage = stage; pr.uploading = stage === "transcribe";
    pr.label = stage === "transcribe" ? "Uploading…" : stage === "voices" ? "Recognising voices…" : stage === "sheet" ? "Designing the sheet…" : "Writing the summary…";
    pr.p = Math.max(pr.p, PROG_STAGE[stage][0]); meetProgPaint(id); meetProgTimer();
  }
  function meetUploadProgress(id, f) {
    const pr = meetProg(id); if (pr.stage !== "transcribe") return;
    pr.p = Math.max(pr.p, 0.02 + Math.min(1, f) * 0.58); pr.uploading = f < 1;
    pr.label = f < 1 ? `Uploading ${Math.round(f * 100)}%` : "Transcribing…"; meetProgPaint(id);
  }
  function meetProgTimer() {
    if (ui.mtProgTimer) return;
    ui.mtProgTimer = setInterval(() => {
      const live = Object.entries(ui.mtProg || {}).filter(([id]) => (meetingById(id) || {}).status === "processing");
      if (!live.length) { clearInterval(ui.mtProgTimer); ui.mtProgTimer = null; return; }
      for (const [id, pr] of live) { if (pr.uploading) continue; const cap = PROG_STAGE[pr.stage][1]; pr.p += (cap - pr.p) * 0.035; meetProgPaint(id); }
    }, 300);
  }

  // ── Rerun the analysis of a recording: the notes and the sheet are written again from the transcript
  // already on this Mac (nothing is transcribed again, speaker names stay).
  const canRerun = m => m && !m.shared && !m.handedFrom && !["recording", "processing"].includes(m.status) && ((m.segments || []).length || (m.live || []).length);
  async function meetRerun(mt) {
    if (!canRerun(mt)) return false;
    const paint = () => { if (["meeting", "meetings"].includes(ui.view)) renderMainKeepScroll(); };
    if (ui.mtProg) delete ui.mtProg[mt.id];
    mt.status = "processing"; mt.step = "report"; save(); meetProgStage(mt.id, "report"); paint();
    try {
      await meetReport(mt); mt.sheet = null;
      if (!mt.empty && (ui.keys || {}).openai) { mt.step = "sheet"; save(); meetProgStage(mt.id, "sheet"); paint(); await meetDesignSheet(mt); }
      mt.status = "ready"; delete mt.error;
    } catch (e) { mt.status = "failed"; mt.error = e.message || String(e); }
    mt.step = null; if (ui.mtProg) delete ui.mtProg[mt.id]; save(); paint();
    return mt.status === "ready";
  }
  async function meetRerunAll() {
    if (ui.rerunAll) return toast("Barry is already re-analysing your recordings");
    const list = (S.meetings || []).filter(canRerun).sort((a, b) => (b.startedAt || "").localeCompare(a.startedAt || ""));
    if (!list.length) return toast("There are no recordings with a transcript to re-analyse");
    ui.rerunAll = true; toast(`Re-analysing ${list.length} recording${list.length === 1 ? "" : "s"}, newest first. You can keep working.`);
    let ok = 0; for (const m of list) { if (await meetRerun(m)) ok++; }
    ui.rerunAll = false;
    toast(ok === list.length ? `Done: ${ok} recording${ok === 1 ? "" : "s"} re-analysed` : `Re-analysed ${ok} of ${list.length}. The others show what went wrong`);
  }

  // ── After the meeting: speakers → voices → report
  async function meetProcess(id) {
    const mt = meetingById(id); if (!mt) return;
    const step = s => { mt.status = "processing"; mt.step = s; save(); meetProgStage(id, s); if (ui.view === "meeting" && ui.meetingId === id) renderMainKeepScroll(); };
    if (ui.mtProg) delete ui.mtProg[id];
    try {
      step("transcribe");
      // "Try again" after the transcript was already made: reuse it rather than transcribe (and pay for) the audio twice.
      let r; if ((mt.segments || []).length && mt.retryKeepsTranscript !== false) r = { ok: true, reuse: true };
      else try { r = await bridge.call("meetingTranscribe", { id, language: S.meetLang && S.meetLang !== "auto" ? S.meetLang : "", refs: meetRefs(mt), keyterms: meetKeyterms(mt), names: true }); } catch (e) { r = { ok: false, message: String(e) }; }
      const heard = r && r.ok && r.result ? meetTakeRefs(r) : null;   // which speaker each voice sample landed with
      if (r && r.ok && r.result && r.result.language_code) mt.lang = langCode(r.result.language_code); else if (!(r && r.reuse) && S.meetLang && S.meetLang !== "auto") mt.lang = S.meetLang;
      if (r && r.ok && r.seconds && !mt.durationSec) mt.durationSec = Math.round(r.seconds);   // recovered after Barry closed mid-recording
      if (r && r.reuse) { /* transcript already here */ }
      else if (r && r.ok && r.result) { mt.speakers = {}; meetSegments(mt, r.result); meetNameSpeakers(mt, heard, r.result.speaker_names); }
      else if ((mt.live || []).length) { mt.warn = `Speakers couldn't be separated (${(r && r.message) || "ElevenLabs didn't answer"}). The report uses the live transcript.`; mt.segments = null; mt.speakers = {}; }
      else throw new Error((r && r.message) || "ElevenLabs couldn't transcribe the recording. The audio is kept, so you can try again.");
      if (r && r.ok && r.who && !Object.values(mt.speakers || {}).some(x => x.me)) meetFindMe(mt, r.who);   // on calls: which speaker is you (microphone vs call audio)
      step("voices");
      await meetMatchVoices(mt);
      step("report");
      await meetReport(mt);
      mt.sheet = null;
      if (!mt.empty && (ui.keys || {}).openai) { step("sheet"); await meetDesignSheet(mt); }
      mt.status = "ready"; mt.step = null; delete mt.error; save();
      { const pr = meetProg(id); pr.p = 1; pr.label = "Done"; meetProgPaint(id); await new Promise(r => setTimeout(r, 450)); delete ui.mtProg[id]; }
      if (["meeting", "meetings"].includes(ui.view)) renderMainKeepScroll();
      agentsAfterMeeting(mt);
      if (ui.view === "meeting" && ui.meetingId === id) renderMainKeepScroll(); else toast(`${mt.title} is ready`);
    } catch (e) {
      mt.status = "failed"; mt.error = e.message || String(e); save();
      if (ui.view === "meeting" && ui.meetingId === id) renderMainKeepScroll();
    }
  }
  // ElevenLabs words → speaker turns (a new turn on a speaker change or a pause over 1.5 s).
  function meetSegments(mt, res) {
    const words = (res.words || []).filter(w => w.type === "word" || w.type === "spacing");
    const segs = []; let cur = null;
    for (const w of words) {
      if (w.type === "spacing") { if (cur) cur.text += " "; continue; }
      const sp = w.speaker_id || "speaker_0";
      if (!cur || cur.sp !== sp || (w.start != null && cur.end != null && w.start - cur.end > 1.5)) { cur = { sp, start: w.start || 0, end: w.end || w.start || 0, text: "" }; segs.push(cur); }
      cur.text += w.text; cur.end = w.end != null ? w.end : cur.end;
    }
    segs.forEach(s => { s.text = s.text.replace(/\s+/g, " ").trim(); });
    mt.segments = segs.filter(s => s.text);
    const prev = mt.speakers || {}; mt.speakers = {};
    mt.segments.forEach(s => { const x = mt.speakers[s.sp] = mt.speakers[s.sp] || Object.assign({ name: "", seconds: 0 }, prev[s.sp] ? { name: prev[s.sp].name, profileId: prev[s.sp].profileId, me: prev[s.sp].me } : {}); x.seconds += Math.max(0, s.end - s.start); });
    if (res.audio_duration_secs) mt.durationSec = res.audio_duration_secs;
  }
  async function meetReport(mt) {
    const segs = (mt.segments || []).length ? mt.segments.map(s => `[${clock(s.start)}] ${spLabel(mt, s.sp)}${mt.speakers[s.sp].name ? ` (${mt.speakers[s.sp].name})` : ""}: ${s.text}`) : (mt.live || []).map(l => `[${clock(l.t)}] ${l.text}`);
    let text = segs.join("\n");
    if (!segs.some(l => /:\s*\S/.test(l) || /\]\s*\S/.test(l))) { mt.report = null; mt.empty = true; mt.tags = []; if (mt.autoTitle) mt.title = "Empty recording"; return; }
    delete mt.empty;
    const procs = allProcesses().map(p => p.name).slice(0, 40);
    if (text.length > 380000) text = text.slice(0, 190000) + "\n…\n" + text.slice(-190000);
    const out = await askOnce({ model: judgeModel(), system: "[task: meeting-report] You are an experienced executive assistant. You turn meeting transcripts into detailed, accurate, actionable notes, organised around what was actually discussed. Reply with JSON only.",
      user: `Transcript of a meeting${mt.segments ? " with speakers labelled S1, S2…" : " (no speaker labels)"}:\n\n${text}\n\nWrite the report. Refer to people only as S1, S2… (the app shows their names). Don't invent anything that wasn't said.\n${(() => { const want = mt.reportLangOverride || S.reportLang || "same"; return want === "same" ? `Write every text field (title, category, subtitle, takeaway, overview, sections, stat, quote, tasks, who said what and tags) in the language the meeting was mostly held in${mt.lang ? ` (detected: ${langName(mt.lang)})` : ""}. If people switched languages, still use the main one.` : `Write every text field (title, category, subtitle, takeaway, overview, sections, stat, quote, tasks, who said what and tags) in ${langName(want)}, whatever language was spoken. Keep people's names and product names as said.`; })()}
${(() => { const me = spOrder(mt).find(x => mt.speakers[x].me); return me ? `${spLabel(mt, me)} is the person who recorded this meeting and will read this report.\n` : ""; })()}The title must describe the subject and never mention S1, S2 or other speaker labels.${(mt.attendees || []).length && mt.segments ? `\nPeople invited: ${mt.attendees.map(a => JSON.stringify(a.name)).join(", ")}. Only where the transcript makes it clear (someone introduces themselves or is addressed by name), map speaker labels to these exact names in "speakerNames", e.g. {"S1":"Dana Kovač"}; otherwise leave it empty.` : ""}${procs.length ? `\nThe person's known work processes: ${procs.map(x => JSON.stringify(x)).join(", ")}. In "processes" list the ones (exact names) this meeting is clearly about, or none.` : ""}
Write detailed meeting notes from the transcript, the way a sharp chief of staff writes them for the people who were there and for someone who missed it. Cover every topic that was discussed, in the order it came up, with the specifics people said (names, numbers, dates, versions, systems, tools, reasons, risks). Don't pad, and don't invent anything.
How good notes read:
- "overview" is the lead: exactly 2 sentences. The first says who met and what they worked through ("The X team discussed the architecture, migration, rollout and resourcing for version 2."). The second gives the main goal or outcome with its date or number if one was said.
- "sections": one per real topic (usually 4-7). "title" names the topic in a few words. "subtitle" says where it landed, as a short phrase: "clean base, keep the client features", "model outlined, details still open", "a direction, not built yet". "intro" is 1-2 sentences: what happened on this topic, who drove it (S1, S2… or a name) and its status.
- Each section has 3-6 "points". "label" is 1-3 words ("Scope", "Accounts", "Identity and passwords"). "text" is 1-3 full sentences with the detail and who said, proposed or owns it.
- Be exact about status, every time. Say plainly whether something was decided, only proposed, preferred by someone, or left open: "The team chose two developers over a PM and a developer.", "This is a design condition, not a decision to switch.", "Who creates the account wasn't settled.", "No decision was made." Never turn a proposal into a decision.
- When a choice replaced another option, say both ("two developers instead of one PM and one developer") and add it to "changes".
- "decisions": only firm decisions on that topic, and only ones not already clear from the points. Often empty.
- "openQuestions": what was left unresolved across the meeting (3-6): "topic" in 1-4 words, "text" what's open or the options, "status" 1-2 words in the report language ("TBD", "To test", "Under discussion", "Estimate", "Later").
- "keyFacts": the 1-2 facts the meeting turns on, e.g. {"value":"20 January","label":"working minimum version","note":"stable enough to sell and to scale from"} or {"value":"80+","label":"tasks in Linear","note":"with dependencies and stages"}. Empty if nothing stands out.
- "tasks": every follow-up anyone took on, imperative and concrete ("Build the AWS infrastructure, Terraform, Dev and Prod and the GitHub workflows"), with the owner, the due date only if one was said, and a priority. Include the small ones.
- "owners": for each task owner, their role in this meeting in a few words, e.g. {"owner":"S2","role":"owns infrastructure and architecture"}.
- "stat": the single most important number from the meeting and what it means, or null. "quote": one short sentence someone said that captures a key point, exactly as said (translated into the report language if needed), with their speaker label, or null.
- "category": 2-4 words naming the area, e.g. "Costing & Margin".
Every point, decision and task has "at": the [mm:ss] timestamp of the transcript line where it was said.
Return ONLY {"title":"short specific title, max 8 words","category":"…","subtitle":"one sentence on what this meeting was for and what it produced","takeaway":"the single key takeaway, one sentence","overview":"the 2-sentence lead","sections":[{"title":"…","subtitle":"where it landed","intro":"…","points":[{"label":"…","text":"…","at":"mm:ss"}],"decisions":[{"text":"…","at":"mm:ss"}]}],"openQuestions":[{"topic":"…","text":"…","status":"…"}],"keyFacts":[{"value":"…","label":"…","note":"…"}],"changes":[{"what":"Team","from":"1 PM + 1 developer","to":"2 developers"}],"owners":[{"owner":"S1","role":"…"}],"stat":{"value":"80%","label":"what it measures","note":"what to do with it, or empty"},"quote":{"text":"…","speaker":"S1"},"tasks":[{"text":"the follow-up","owner":"S1 or a name if said","due":"as said, or empty","priority":"high|medium|low","at":"mm:ss"}],"bySpeaker":[{"speaker":"S1","summary":"one sentence on their view and role in the meeting","points":[],"style":"how they speak, a few words"}],"tags":["4-8 keywords for finding this later: projects, clients, products, teams, systems and the kind of work"],"processes":[],"speakerNames":{}}` });
    const rp = jsonIn(out);
    const pt = p => typeof p === "string" ? { text: p } : { label: String((p && p.label) || ""), text: String((p && p.text) || ""), at: p && p.at };
    const sections = (rp.sections || []).map(x => ({ title: String(x.title || ""), subtitle: String(x.subtitle || ""), intro: String(x.intro || ""), points: (x.points || []).map(pt).filter(p => p.text), decisions: (x.decisions || []).map(pt).filter(p => p.text) })).filter(x => x.title);
    const stat = rp.stat && rp.stat.value ? { value: String(rp.stat.value), label: String(rp.stat.label || ""), note: String(rp.stat.note || "") } : null;
    const quote = rp.quote && rp.quote.text ? { text: String(rp.quote.text), speaker: String(rp.quote.speaker || "") } : null;
    mt.report = { category: String(rp.category || ""), subtitle: String(rp.subtitle || ""), stat, quote, takeaway: String(rp.takeaway || ""), overview: String(rp.overview || ""), sections, decisions: sections.length ? sections.flatMap(x => x.decisions.map(d => d.text)) : (rp.decisions || []).map(String),
      tasks: (rp.tasks || []).map(t => typeof t === "string" ? { text: t } : t), bySpeaker: rp.bySpeaker || [],
      openQuestions: (rp.openQuestions || []).filter(q => q && q.text).map(q => ({ topic: String(q.topic || ""), text: String(q.text), status: String(q.status || "") })).slice(0, 8),
      keyFacts: (rp.keyFacts || []).filter(k => k && k.value).map(k => ({ value: String(k.value), label: String(k.label || ""), note: String(k.note || "") })).slice(0, 2),
      changes: (rp.changes || []).filter(c => c && c.to).map(c => ({ what: String(c.what || ""), from: String(c.from || ""), to: String(c.to) })).slice(0, 4),
      owners: (rp.owners || []).filter(o => o && o.owner && o.role).map(o => ({ owner: String(o.owner), role: String(o.role) })), topics: (sections.length ? sections.map(x => x.title) : (rp.topics || []).map(String)).slice(0, 6) };
    if (rp.title && mt.autoTitle) mt.title = String(rp.title).replace(/\bS\d+\b/g, "").replace(/\s{2,}/g, " ").replace(/\s+(from|with|by)\s*$/i, "").trim().slice(0, 90) || mt.title;
    mt.tags = [...new Set((rp.tags || rp.topics || []).map(t => String(t).trim()).filter(Boolean))].slice(0, 8);
    mt.reportLang = (mt.reportLangOverride || S.reportLang || "same") === "same" ? (mt.lang || "") : (mt.reportLangOverride || S.reportLang);
    const invited = new Set((mt.attendees || []).map(a => a.name));
    for (const [lab, name] of Object.entries(rp.speakerNames || {})) {
      const sp = spOrder(mt).find(x => spLabel(mt, x) === lab), sx = sp && mt.speakers[sp];
      if (sx && !sx.name && invited.has(String(name)) && !(sx.suggest && sx.suggest.pct >= 90)) sx.suggest = { name: String(name), pct: null, from: "invite" };
    }
    const known = new Set(procs);
    for (const name of (rp.processes || []).map(String).filter(x => known.has(x))) procMapAdd(name, { kind: "meeting", id: mt.id, name: mt.title });
  }
  const meetTags = mt => mt.tags || ((mt.report || {}).topics || []);
  const meetProcs = mt => Object.keys(S.procMap || {}).filter(k => (S.procMap[k] || []).some(x => x.kind === "meeting" && x.id === mt.id));
  function meetingDoc(mt) {
    const rp = mt.report || {}, n = t => plainNames(mt, t);
    return [`# ${mt.title}`, `${new Date(mt.startedAt).toLocaleString()} · ${fmtDur(mt.durationSec)}${spOrder(mt).length ? ` · ${spOrder(mt).map(sp => spName(mt, sp)).join(", ")}` : ""}`,
      meetTags(mt).length ? `Tags: ${meetTags(mt).join(", ")}` : "", meetProcs(mt).length ? `Processes: ${meetProcs(mt).join(", ")}` : "",
      rp.takeaway ? `**Key takeaway:** ${n(rp.takeaway)}` : "", rp.overview ? `## Overview\n${n(rp.overview)}` : "",
      (rp.sections || []).length ? rp.sections.map((x, i) => `## ${n(x.title)}${x.subtitle ? ` — ${n(x.subtitle)}` : ""}\n${x.intro ? n(x.intro) + "\n\n" : ""}${[...(x.points || []).map(p => `- ${p.label ? `**${p.label}:** ` : ""}${n(p.text)}`), ...(x.decisions || []).map(d => `- Decision: ${n(d.text)}`)].join("\n")}`).join("\n\n")
        : (rp.decisions || []).length ? `## Decisions\n${rp.decisions.map(d => `- ${n(d)}`).join("\n")}` : "",
      (rp.tasks || []).length ? `## Action items\n${ownerGroups(mt, rp).map(g => `**@${g.name}**${g.role ? ` (${g.role})` : ""}\n${g.items.map(({ t }) => `- ${n(t.text)}${t.due ? `, ${t.due}` : ""}`).join("\n")}`).join("\n\n")}` : "",
      (rp.bySpeaker || []).length ? `## Who said what\n${rp.bySpeaker.map(b => `### ${n(b.speaker)}\n${n(b.summary || "")}\n${(b.points || []).map(p => `- ${n(p)}`).join("\n")}`).join("\n\n")}` : "",
      `## Transcript\n${((mt.segments || []).length ? mt.segments.map(s => `[${clock(s.start)}] ${spName(mt, s.sp)}: ${s.text}`) : (mt.live || []).map(l => `[${clock(l.t)}] ${l.text}`)).join("\n")}`].filter(Boolean).join("\n\n");
  }

  // ── Voices: a voice print per speaker (MFCC averages), matched against saved profiles.
  // This is a suggestion ("Sounds like Dana, 91%"), always confirmed by a person.
  async function clipSamples(id, start, end) {
    let r; try { r = await bridge.call("meetingAudio", { id, start, end }); } catch { r = null; }
    if (!r || !r.ok || !r.wav) return null;
    const bin = atob(r.wav), n = (bin.length - 44) >> 1, out = new Float32Array(Math.max(0, n));
    for (let i = 0; i < n; i++) { let v = bin.charCodeAt(44 + 2 * i) | (bin.charCodeAt(45 + 2 * i) << 8); if (v >= 32768) v -= 65536; out[i] = v / 32768; }
    return out;
  }
  const MEL = (() => {
    const N = 512, sr = 16000, nm = 26, hz2mel = f => 2595 * Math.log10(1 + f / 700), mel2hz = m => 700 * (10 ** (m / 2595) - 1);
    const lo = hz2mel(60), hi = hz2mel(7600), pts = Array.from({ length: nm + 2 }, (_, i) => Math.floor((N + 1) * mel2hz(lo + (hi - lo) * i / (nm + 1)) / sr));
    const bank = []; for (let m = 1; m <= nm; m++) { const f = new Float32Array(N / 2 + 1); for (let k = pts[m - 1]; k < pts[m]; k++) f[k] = (k - pts[m - 1]) / Math.max(1, pts[m] - pts[m - 1]); for (let k = pts[m]; k < pts[m + 1]; k++) f[k] = (pts[m + 1] - k) / Math.max(1, pts[m + 1] - pts[m]); bank.push(f); }
    const win = Float32Array.from({ length: 400 }, (_, i) => 0.54 - 0.46 * Math.cos(2 * Math.PI * i / 399));
    return { N, bank, win };
  })();
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) { const ur = re[i + j], ui = im[i + j], vr = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci, vi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr; re[i + j] = ur + vr; im[i + j] = ui + vi; re[i + j + len / 2] = ur - vr; im[i + j + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
  }
  function voicePrint(x) {
    const { N, bank, win } = MEL, sum = new Float64Array(12), sq = new Float64Array(12); let frames = 0;
    for (let s = 0; s + 400 <= x.length; s += 160) {
      let e = 0; for (let i = 0; i < 400; i++) e += x[s + i] * x[s + i]; if (Math.sqrt(e / 400) < 0.012) continue; // skip silence
      const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < 400; i++) re[i] = x[s + i] * win[i]; fft(re, im);
      const pw = new Float64Array(N / 2 + 1); for (let k = 0; k <= N / 2; k++) pw[k] = (re[k] * re[k] + im[k] * im[k]) / N;
      const lm = bank.map(f => { let v = 0; for (let k = 0; k < f.length; k++) v += f[k] * pw[k]; return Math.log(v + 1e-10); });
      for (let c = 1; c <= 12; c++) { let v = 0; for (let m = 0; m < lm.length; m++) v += lm[m] * Math.cos(Math.PI * c * (m + 0.5) / lm.length); sum[c - 1] += v; sq[c - 1] += v * v; }
      frames++;
    }
    if (frames < 60) return null; // under ~0.6 s of speech: not enough to tell
    const mean = [...sum].map(v => v / frames), sd = [...sq].map((v, i) => Math.sqrt(Math.max(0, v / frames - mean[i] * mean[i])));
    return { v: [...mean, ...sd], frames };
  }
  const cosine = (a, b) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return d / (Math.sqrt(x * y) || 1); };
  async function speakerPrint(mt, sp) {
    // Short turns count too ("Bye-bye"): clips are padded a little and up to 8 are joined.
    const segs = (mt.segments || []).filter(s => s.sp === sp && s.end - s.start >= 0.4).sort((a, b) => (b.end - b.start) - (a.end - a.start)).slice(0, 8);
    const parts = []; for (const s of segs) { const x = await clipSamples(mt.id, Math.max(0, s.start - 0.15), Math.min(s.end + 0.15, s.start + 10)); if (x) parts.push(x); }
    if (!parts.length) return null;
    const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; parts.forEach(p => { all.set(p, o); o += p.length; });
    const vp = voicePrint(all); return vp ? vp.v : null;
  }
  const voiceCompanyOn = () => !ui.monitor || ui.monitor.voiceMemory !== false;
  const voiceOn = () => voiceCompanyOn() && !!S.voiceConsent;
  // ── You among the speakers
  const meName = () => { const p = S.profile || {}; return [p.firstName, p.lastName].filter(Boolean).join(" ") || "You"; };
  function setMe(mt, sp, auto) {
    for (const [k, x] of Object.entries(mt.speakers || {})) if (k !== sp && x.me) { x.me = false; x.auto = false; if (x.name === meName()) { x.name = ""; x.profileId = null; } }
    const s = mt.speakers[sp]; if (!s) return; s.me = true; s.name = meName(); s.auto = !!auto;
  }
  // On a call Barry hears you on the microphone and the others through the computer, and keeps a mark
  // per 100 ms of which was louder. The speaker who talks mostly while the microphone is louder is you.
  function meetFindMe(mt, who) {
    if (!who || !(mt.segments || []).length || Object.values(mt.speakers || {}).some(x => x.me && !x.auto)) return;
    const share = {};
    for (const g of mt.segments) {
      const a = Math.floor(g.start * 10), b = Math.max(a + 1, Math.ceil(g.end * 10)), x = share[g.sp] = share[g.sp] || { me: 0, n: 0 };
      for (let i = a; i < b && i < who.length; i++) { const c = who[i]; if (c === "0") continue; x.n++; if (c === "1") x.me++; }
    }
    const ranked = Object.entries(share).filter(([, x]) => x.n >= 20).map(([sp, x]) => [sp, x.me / x.n]).sort((p, q) => q[1] - p[1]);
    if (!ranked.length || ranked[0][1] < 0.6 || (ranked[1] && ranked[0][1] - ranked[1][1] < 0.25)) return;
    setMe(mt, ranked[0][0], true);
  }
  // ── Voices, matched by ElevenLabs. Barry keeps a short sample (up to 12 s) of each person you've named, on
  // this Mac. When a meeting is transcribed, the samples of the people likely to be in it go first in the audio,
  // each followed by a pause; ElevenLabs' speaker separation puts each sample with the matching speaker.
  const voiceSampleOn = () => voiceOn() && !!(S.voiceConsent && S.voiceConsent.v >= 2);
  const voiceHeardIn = v => (S.meetings || []).filter(m => Object.values(m.speakers || {}).some(x => x.profileId === v.id && !x.mergedInto)).sort((a, b) => (b.startedAt || "").localeCompare(a.startedAt || ""));
  function meetRefs(mt) {
    if (!voiceSampleOn()) return [];
    const inv = new Set((mt.attendees || []).map(a => (a.name || "").toLowerCase()).filter(Boolean));
    const score = v => (v.me ? 1e15 : 0) + (inv.has((v.name || "").toLowerCase()) ? 1e14 : 0) + (Date.parse((voiceHeardIn(v)[0] || {}).startedAt || v.updatedAt || 0) || 0);
    return (S.voices || []).filter(v => v.sample).sort((a, b) => score(b) - score(a)).slice(0, 10).map(v => v.id);
  }
  // Names help ElevenLabs spell them right, and name speakers from what was said.
  function meetKeyterms(mt) {
    const p = S.profile || {};
    return [...new Set([p.firstName, p.lastName, ...(mt.attendees || []).map(a => a.name), ...(S.voices || []).map(v => v.name)].filter(x => x && x.length <= 50 && x.split(/\s+/).length <= 5))].slice(0, 60);
  }
  // Reads where each sample went, then removes the samples so the transcript starts at the meeting.
  function meetTakeRefs(r) {
    const res = r.result, lead = +r.lead || 0, heard = {};
    for (const f of r.refs || []) {
      const cnt = {}; let n = 0;
      for (const w of res.words || []) if (w.type === "word" && w.start != null && w.start >= f.start - 0.1 && w.end <= f.end + 0.5) { const d = Math.max(0.05, w.end - w.start); cnt[w.speaker_id || "speaker_0"] = (cnt[w.speaker_id || "speaker_0"] || 0) + d; n += d; }
      const best = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
      if (best && best[1] / n >= 0.7) (heard[best[0]] = heard[best[0]] || []).push(f.id);
    }
    if (lead > 0) {
      let on = false;   // spaces have no time of their own: they follow the word before them
      res.words = (res.words || []).filter(w => { if (w.start != null) on = w.start >= lead - 0.05; return on; })
        .map(w => w.start == null ? w : Object.assign({}, w, { start: Math.max(0, w.start - lead), end: Math.max(0, (w.end != null ? w.end : w.start) - lead) }));
      if (res.audio_duration_secs) res.audio_duration_secs = Math.max(0, res.audio_duration_secs - lead);
    }
    return heard;
  }
  function meetNameSpeakers(mt, heard, inferred) {
    const voice = id => (S.voices || []).find(v => v.id === id);
    for (const [sp, ids] of Object.entries(heard || {})) {
      const s = mt.speakers[sp]; if (!s || (s.seconds || 0) < 1) continue;   // the sample's speaker didn't talk in the meeting
      if (ids.length > 1) { const v = voice(ids[0]); if (v) s.suggest = { profileId: v.id, name: v.name, from: "voice" }; continue; }   // two samples landed together: ask
      const v = voice(ids[0]); if (!v) continue;
      if (v.me) setMe(mt, sp, true); else s.name = v.name;
      s.profileId = v.id; s.auto = true; s.by = "voice"; delete s.suggest;
    }
    const first = ((S.profile || {}).firstName || "").toLowerCase();
    for (const [sp, nm] of Object.entries(inferred || {})) {
      const s = mt.speakers[sp], name = String(nm || "").trim(); if (!s || !name || s.name || s.me) continue;
      if (first && name.toLowerCase().split(/\s+/)[0] === first && !Object.values(mt.speakers).some(x => x.me)) { setMe(mt, sp, true); s.by = "conversation"; continue; }
      const known = (S.voices || []).find(v => v.name.toLowerCase() === name.toLowerCase() || v.name.toLowerCase().split(/\s+/)[0] === name.toLowerCase());
      s.name = known ? known.name : name; s.auto = true; s.by = "conversation";
    }
    // The same person split in two: same name on two speakers. Keep one, the other points to it.
    const seen = {};
    for (const sp of spOrder(mt).slice().sort((a, b) => (mt.speakers[b].seconds || 0) - (mt.speakers[a].seconds || 0))) {
      const s = mt.speakers[sp], k = s.me ? "\u0000me" : (s.name || "").toLowerCase(); if (!k || s.mergedInto) continue;
      if (seen[k]) mergeSpeaker(mt, sp, seen[k]); else seen[k] = sp;
    }
  }
  // Labels (S1, S2…) stay as they are so the report still lines up: the merged speaker takes the other's name.
  function mergeSpeaker(mt, from, into) {
    const a = mt.speakers[from], b = mt.speakers[into]; if (!a || !b || from === into) return;
    a.mergedInto = into; a.name = b.name; a.me = !!b.me; a.profileId = b.profileId; delete a.suggest;
    b.seconds = (b.seconds || 0) + (a.seconds || 0);
  }
  const liveSpeakers = mt => spOrder(mt).filter(sp => !mt.speakers[sp].mergedInto);
  // Clean stretches of one speaker for a voice sample: their longest turns, nobody else talking nearby.
  function speakerRanges(mt, sp) {
    const segs = mt.segments || [], out = []; let total = 0;
    const own = segs.filter(g => g.sp === sp || (mt.speakers[g.sp] || {}).mergedInto === sp);
    const clear = g => !segs.some(o => o !== g && o.sp !== g.sp && o.start < g.end + 0.3 && o.end > g.start - 0.3);
    for (const g of own.filter(g => g.end - g.start >= 1.6 && clear(g)).sort((a, b) => (b.end - b.start) - (a.end - a.start))) {
      const a = g.start + 0.2, b = Math.min(g.end - 0.2, a + 12 - total); if (b - a < 1) continue;
      out.push([+a.toFixed(2), +b.toFixed(2)]); total += b - a; if (total >= 11.5) break;
    }
    return { ranges: out.sort((x, y) => x[0] - y[0]), seconds: total };
  }
  async function saveVoiceSample(v, mt, sp, force) {
    if (!voiceSampleOn() || !v) return false;
    const { ranges, seconds } = speakerRanges(mt, sp);
    if (seconds < 3 || (!force && v.sample && v.sample.seconds >= seconds - 0.5)) return false;   // keep the better one
    let r; try { r = await bridge.call("voiceSampleSave", { voice: v.id, meeting: mt.id, ranges }); } catch { r = null; }
    if (!r || !r.ok) return false;
    v.sample = { from: mt.id, seconds: Math.round(r.seconds * 10) / 10, at: nowISO() }; v.updatedAt = nowISO(); save(); return true;
  }
  // Voices named before samples existed: take a sample from a meeting where a person named them.
  async function ensureVoiceSamples() {
    if (!voiceSampleOn() || ui.vsBusy) return; ui.vsBusy = true;
    try {
      for (const v of S.voices || []) {
        if (v.sample) continue;
        for (const m of voiceHeardIn(v)) { const sp = spOrder(m).find(k => m.speakers[k].profileId === v.id && !m.speakers[k].auto && !m.speakers[k].mergedInto); if (sp && await saveVoiceSample(v, m, sp)) break; }
      }
    } finally { ui.vsBusy = false; }
  }
  async function meetMatchVoices(mt) {
    return;   // matching now happens in ElevenLabs' transcription (meetTakeRefs / meetNameSpeakers)
    for (const sp of spOrder(mt)) {
      const s = mt.speakers[sp]; if ((s.seconds || 0) < 1.2) continue;
      const v = await speakerPrint(mt, sp); if (!v) continue;
      s.print = v;
      if (s.me) { saveVoice(mt, sp, s.name || meName()); continue; }
      let best = null; for (const p of S.voices || []) { const sc = cosine(v, p.print); if (!best || sc > best.sc) best = { p, sc }; }
      if (best && best.sc >= 0.9) {
        const pct = Math.round(Math.min(99, (best.sc - 0.85) / 0.15 * 100));
        s.suggest = { profileId: best.p.id, name: best.p.name, pct };
        if (best.sc >= 0.96 && !Object.values(mt.speakers).some(x => x.profileId === best.p.id)) { if (best.p.me && !Object.values(mt.speakers).some(x => x.me)) setMe(mt, sp, true); else s.name = best.p.name; s.profileId = best.p.id; s.auto = true; saveVoice(mt, sp, s.name); }
      }
    }
  }
  // Settings › Meetings: every voice Barry knows, its sample and the meetings it was heard in.
  function voiceMapHTML() {
    if (!voiceCompanyOn()) return "";
    if (S.voiceConsent && S.voiceConsent.v < 2) return `<div class="vmap-note">${icon("mic")}<div><b>Voice recognition got better</b><span>Barry now keeps a short voice sample of each person and lets ElevenLabs match them in new meetings. Review what changes to turn it on.</span></div><button class="btn sm primary" data-action="voice-upgrade">Review</button></div>`;
    if (!S.voiceConsent) return "";
    const vs = (S.voices || []).slice().sort((a, b) => (b.me ? 1 : 0) - (a.me ? 1 : 0) || voiceHeardIn(b).length - voiceHeardIn(a).length);
    const me = vs.find(v => v.me), rec = ui.vrec;
    const meLine = `<div class="vmap-me">${rec ? `<span class="vmap-rec"><i></i>${rec.left}s</span><div><b>Recording your voice…</b><span>Talk normally: say who you are and what you're working on this week.</span></div><button class="btn sm" data-action="voice-record-me">Stop</button>`
      : `<span class="pp-ic">${icon("mic")}</span><div><b>${me && me.sample ? "Your voice" : "Teach Barry your voice"}</b><span>${me && me.sample ? `Barry has a ${me.sample.seconds} s sample of you, so it names you in every meeting.` : "Barry has no sample of your voice yet, so it can't always tell which speaker is you. Talk for 15 seconds, or click This is me on yourself in a meeting."}</span></div><button class="btn sm ${me && me.sample ? "ghost" : "primary"}" data-action="voice-record-me">${icon("mic")}${me && me.sample ? "Record again" : "Record my voice"}</button>`}</div>`;
    const row = v => { const ms = voiceHeardIn(v);
      return `<div class="vmap-row"><i class="${v.me ? "me" : ""}">${esc((v.name || "?").charAt(0).toUpperCase())}</i>
        <div class="vmap-main"><b>${esc(v.name)}${v.me ? ` <small class="vmap-you">you</small>` : ""}</b>
          <span>${v.sample ? `${icon("check")}${v.sample.seconds} s sample` : `${icon("info")}No sample yet`} · heard in ${ms.length} meeting${ms.length === 1 ? "" : "s"}</span>
          ${ms.length ? `<div class="vmap-mts">${ms.slice(0, 4).map(m => `<button class="vmap-mt" data-action="voice-open-meeting" data-id="${m.id}">${esc(m.title || "Meeting")}<small>${esc(new Date(m.startedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" }))}</small></button>`).join("")}${ms.length > 4 ? `<span class="vmap-more">+${ms.length - 4}</span>` : ""}</div>` : ""}</div>
        <div class="vmap-act">${v.sample ? `<button class="icon-btn sm" data-action="voice-play" data-id="${v.id}" title="Play the sample">${icon("play")}</button>` : ""}
          <button class="icon-btn sm" data-action="voice-rename" data-id="${v.id}" title="Rename">${icon("edit")}</button>
          <button class="icon-btn sm" data-action="voice-forget" data-id="${v.id}" title="Forget this voice">${icon("trash")}</button></div></div>`; };
    return `<div class="vmap"><div class="vmap-head"><b>Voice map</b><span>${vs.length} voice${vs.length === 1 ? "" : "s"}. When a meeting is transcribed, the samples of up to 10 people likely to be in it (you, people on the invite, people you met recently) go to ElevenLabs with the audio, and ElevenLabs matches each one to a speaker.</span></div>
      ${meLine}${vs.length ? `<div class="vmap-list">${vs.map(row).join("")}</div>` : `<p class="vmap-empty">No voices yet. Name a speaker in a meeting and Barry keeps a short sample of their voice.</p>`}</div>`;
  }
  async function voiceRecordMe() {
    if (ui.vrec) { clearInterval(ui.vrec.timer); const r = ui.vrec; ui.vrec = null; await voiceRecordFinish(r); return; }
    if (ui.rec) return toast("Barry is recording a meeting. Record your voice after it ends");
    const id = "voice-sample-" + uid();
    let r; try { r = await bridge.call("meetingStart", { id, system: false, sample: true }); } catch (e) { r = { ok: false, message: String(e) }; }
    if (!r || !r.ok) return toast((r && r.message) || "Couldn't use the microphone");
    ui.vrec = { id, left: 15, timer: setInterval(() => { if (!ui.vrec) return; ui.vrec.left--; if (ui.vrec.left <= 0) voiceRecordMe(); else { const t = $(".vmap-rec"); if (t) t.lastChild.textContent = ui.vrec.left + "s"; } }, 1000) };
    renderSettings();
  }
  async function voiceRecordFinish(rec) {
    let st; try { st = await bridge.call("meetingStop", {}); } catch { st = null; }
    const secs = st && st.seconds || 0;
    S.voices = S.voices || [];
    let me = S.voices.find(v => v.me);
    if (!me) { me = { id: "v-" + uid(), name: meName(), me: true, n: 1, createdAt: nowISO(), updatedAt: nowISO() }; S.voices.push(me); }
    let r; try { r = secs >= 4 ? await bridge.call("voiceSampleSave", { voice: me.id, meeting: rec.id, ranges: [[0.4, Math.min(secs, 12.4)]] }) : { ok: false, message: "That was too short. Talk for at least 5 seconds." }; } catch (e) { r = { ok: false, message: String(e) }; }
    bridge.call("meetingDelete", { id: rec.id }).catch(() => {});
    if (r && r.ok) { me.sample = { from: "recording", seconds: Math.round(r.seconds * 10) / 10, at: nowISO() }; me.updatedAt = nowISO(); save(); toast("Saved your voice. Barry will recognise you in your meetings"); }
    else toast((r && r.message) || "Couldn't save your voice");
    renderSettings();
  }
  let voiceAudio = null, clipGen = 0;
  async function voicePlay(id) {
    if (voiceAudio) { voiceAudio.pause(); const was = voiceAudio.vid; voiceAudio = null; if (was === id) return; }
    const gen = clipGen;
    let r; try { r = await bridge.call("voiceSampleGet", { voice: id }); } catch { r = null; }
    if (gen !== clipGen) return; // the window closed while it loaded
    if (!r || !r.ok) return toast("The sample plays in the Mac app");
    voiceAudio = new Audio("data:audio/wav;base64," + r.wav); voiceAudio.vid = id; voiceAudio.onended = () => { voiceAudio = null; }; voiceAudio.play();
  }
  // Voice memory is opt-in: asked once, explaining what's kept and that the people recorded must know.
  function voiceConsentModal(after) {
    ui.voiceAfter = after;
    modal(`<div class="modal-head"><span class="pp-ic big">${icon("mic")}</span><h2>Turn on voice memory?</h2></div>
      <div class="modal-body vc-body"><p>Barry can recognise people by their voice, so it names speakers in new meetings for you.${S.voiceConsent && S.voiceConsent.v < 2 ? " This works differently now, so Barry asks again." : ""}</p>
        <ul class="vc-list"><li>${icon("lock")}<span><b>What's kept:</b> a voice sample, up to 12 seconds of someone speaking, cut from a meeting where you named them. It's kept only on this Mac.</span></li>
          <li>${icon("mic")}<span><b>How it's used:</b> when Barry transcribes a meeting, it sends the samples of up to 10 people likely to be in it to ElevenLabs together with the meeting audio, so ElevenLabs can tell who's who. Nobody else gets them.</span></li>
          <li>${icon("trash")}<span><b>Forget anytime:</b> one person or everyone, in Settings › Meetings › Voice map.</span></li></ul>
        <p class="vc-law">A voice sample counts as biometric data. Only use this for people who know Barry recognises voices, and forget anyone who asks.</p>
        <label class="vc-ack"><input type="checkbox" id="vc-ack"><span>The people I record know Barry transcribes meetings and recognises voices.</span></label></div>
      <div class="modal-foot"><button class="btn ghost" data-action="voice-consent-no">Not now</button><span class="grow"></span><button class="btn primary" data-action="voice-consent-yes">Turn on voice memory</button></div>`, "vc-modal");
  }
  // Deletes voices and their samples: from the saved voices and from every meeting's speakers. Names stay.
  function forgetVoices(pred) {
    const gone = new Set((S.voices || []).filter(pred).map(v => v.id)), all = (S.voices || []).every(pred);
    gone.forEach(id => bridge.call("voiceSampleDelete", { voice: id }).catch(() => {}));
    S.voices = (S.voices || []).filter(v => !gone.has(v.id));
    for (const m of S.meetings || []) for (const x of Object.values(m.speakers || {})) {
      if (all || gone.has(x.profileId)) { delete x.print; delete x.profileId; if (x.suggest && x.suggest.profileId) delete x.suggest; x.auto = false; }
    }
    save(); if ($("#layer .set-win")) renderSettings(); else renderMainKeepScroll();
  }
  // After a voice is saved, name the same person in other meetings where they're still unnamed.
  function mapVoice(profile, skipId) {
    if (!profile || !profile.print) return 0; let n = 0;
    for (const m of S.meetings || []) {
      if (m.id === skipId || !m.speakers || Object.values(m.speakers).some(x => x.profileId === profile.id)) continue;
      let best = null; for (const sp of Object.keys(m.speakers)) { const x = m.speakers[sp]; if (x.name || !x.print) continue; const sc = cosine(x.print, profile.print); if (sc >= 0.93 && (!best || sc > best.sc)) best = { sp, sc }; }
      if (best) { const x = m.speakers[best.sp]; if (profile.me && !Object.values(m.speakers).some(y => y.me)) setMe(m, best.sp, true); else x.name = profile.name; x.profileId = profile.id; x.auto = true; n++; }
    }
    return n;
  }
  function saveVoice(mt, sp, name) {
    const s = mt.speakers[sp]; if (!s || !voiceOn()) return false;
    S.voices = S.voices || [];
    let p = S.voices.find(x => x.id === s.profileId) || (s.me && S.voices.find(x => x.me)) || S.voices.find(x => x.name.toLowerCase() === name.toLowerCase());
    const style = ((mt.report && mt.report.bySpeaker) || []).find(b => String(b.speaker) === spLabel(mt, sp));
    if (p) { p.n = (p.n || 1) + 1; p.name = name; if (style && style.style) p.style = style.style; p.updatedAt = nowISO(); }
    else { p = { id: "v-" + uid(), name, n: 1, style: style && style.style || "", createdAt: nowISO(), updatedAt: nowISO() }; S.voices.push(p); }
    if (s.me) { S.voices.forEach(x => { if (x !== p) delete x.me; }); p.me = true; }
    delete p.print;
    s.profileId = p.id;
    if (!s.auto) saveVoiceSample(p, mt, sp).then(ok => { if (ok && $("#layer .set-win")) renderSettings(); });
    return p;
  }

  // ── Speaker naming: hear them, name them, remember the voice
  function openSpeaker(id, sp) {
    const mt = meetingById(id); if (!mt || !mt.speakers[sp]) return;
    const s = mt.speakers[sp], segs = (mt.segments || []).filter(x => x.sp === sp).sort((a, b) => (b.end - b.start) - (a.end - a.start)).slice(0, 6);
    const others = spOrder(mt), i = others.indexOf(sp);
    modal(`<div class="modal-head"><h2>Name speakers</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body sp-body">
        <div class="sp-left"><div class="sp-who" style="--c:${spTone(mt, sp)}"><i>${esc((s.name || `Speaker ${i + 1}`).charAt(0).toUpperCase())}</i><span>Speaker ${i + 1} of ${others.length}</span></div>
          <input class="input" data-input="sp-name" list="sp-voices" value="${esc(s.name || (s.suggest ? s.suggest.name : ""))}" placeholder="Speaker ${i + 1}" autofocus>
          <datalist id="sp-voices">${[...new Set([...(mt.attendees || []).map(a => a.me && S.profile && S.profile.firstName ? [S.profile.firstName, S.profile.lastName].filter(Boolean).join(" ") : a.name), ...(S.voices || []).map(v => v.name)])].map(n => `<option value="${esc(n)}">`).join("")}</datalist>
          ${(mt.attendees || []).length ? `<div class="sp-invite"><small>From the invite</small><div>${mt.attendees.map(a => { const n = a.me && S.profile && S.profile.firstName ? [S.profile.firstName, S.profile.lastName].filter(Boolean).join(" ") : a.name; const taken = Object.entries(mt.speakers).some(([k, x]) => k !== sp && x.name === n); return `<button class="sp-pick ${taken ? "taken" : ""}" data-action="sp-fill" data-name="${esc(n)}">${esc(n)}${a.me ? " (you)" : ""}</button>`; }).join("")}</div></div>` : ""}
          ${s.me ? `<p class="sp-sugg me">${icon("check")}<span>This is you${s.auto ? (s.by === "voice" ? ", recognised by your voice" : s.by === "conversation" ? ", from what was said" : ", recognised from your microphone") : ""}.</span><button class="lnk" data-action="sp-notme" data-id="${mt.id}" data-sp="${esc(sp)}">Not me</button></p>` : `<button class="btn sm sp-mebtn" data-action="sp-me" data-id="${mt.id}" data-sp="${esc(sp)}">${icon("user")}This is me</button>`}
          ${s.suggest && !s.name ? `<p class="sp-sugg">${icon("sparkles")}${s.suggest.from === "invite" ? `Probably <b>${esc(s.suggest.name)}</b>, from the invite and what was said` : `Sounds like <b>${esc(s.suggest.name)}</b> (${s.suggest.pct}% match)`}</p>` : s.auto ? `<p class="sp-sugg">${icon("check")}${s.by === "conversation" ? "Named from what was said in the meeting" : "Recognised by their voice"}</p>` : ""}
          <p class="sp-why ${voiceOn() ? "" : "off"}">${icon("mic")}${!voiceCompanyOn() ? "Your company has turned off voice memory. The name is saved for this meeting only." : S.voiceConsent === false ? "Voice memory is off, so the name is kept for this meeting only. Turn it on in Settings › Meetings." : !S.voiceConsent ? "Turn on voice memory when you save, and Barry will recognise this voice in your other meetings and future ones." : s.print || (s.seconds || 0) >= 1.2 ? "Barry remembers this voice on this Mac and names them in your other meetings and future ones." : "Barry will learn this voice once they've said a bit more. The name is saved now."}</p>
        </div>
        <div class="sp-right"><p class="sp-total">Total talking time: <b>${fmtDur(s.seconds)}</b></p>
          ${segs.map(x => `<div class="sp-clip"><button class="sp-play" data-action="meet-play" data-id="${mt.id}" data-s="${x.start}" data-e="${Math.min(x.end, x.start + 20)}" aria-label="Play">${icon("play")}</button><span class="sp-t">${clock(x.start)} – ${clock(x.end)} <b>${fmtDur(x.end - x.start)}</b></span><p>${esc(x.text)}</p></div>`).join("") || "<p class='sp-total'>No clips for this speaker.</p>"}
        </div></div>
      <div class="modal-foot">${others.length > 1 ? `<span class="sp-nav"><button class="icon-btn" data-action="meet-speaker" data-id="${mt.id}" data-sp="${esc(others[(i - 1 + others.length) % others.length])}" title="Previous speaker">${icon("chevronLeft")}</button><button class="icon-btn" data-action="meet-speaker" data-id="${mt.id}" data-sp="${esc(others[(i + 1) % others.length])}" title="Next speaker">${icon("chevronRight")}</button></span>` : ""}<span class="grow"></span>
        <button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" data-action="sp-save" data-id="${mt.id}" data-sp="${esc(sp)}">Save</button></div>`, "wide sp-modal");
  }
  let meetAudio = null;
  // Stops any clip or voice sample, including one still loading. Closing a window that played one calls this.
  function stopClips() {
    clipGen++;
    if (meetAudio) { meetAudio.pause(); meetAudio = null; }
    if (voiceAudio) { voiceAudio.pause(); voiceAudio = null; }
    $$(".playing").forEach(b => b.classList.remove("playing"));
  }
  async function meetPlay(el) {
    if (meetAudio) { const was = meetAudio.srcKey; meetAudio.pause(); meetAudio = null; $$(".playing").forEach(b => b.classList.remove("playing")); if (was === el.dataset.s) return; }
    el.classList.add("playing"); const gen = clipGen;
    let r; try { r = await bridge.call("meetingAudio", { id: el.dataset.id, start: +el.dataset.s, end: +el.dataset.e }); } catch { r = null; }
    if (gen !== clipGen) return; // the window closed while it loaded
    if (!r || !r.ok) { el.classList.remove("playing"); toast((r && r.message) || "Clips play in the Mac app"); return; }
    const bytes = Uint8Array.from(atob(r.wav), c => c.charCodeAt(0));
    const a = new Audio(URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }))); a.srcKey = el.dataset.s; meetAudio = a;
    a.onended = () => { el.classList.remove("playing"); if (meetAudio === a) meetAudio = null; };
    a.play().catch(() => el.classList.remove("playing"));
  }
  function openMeetingPicker() {
    const list = (S.meetings || []).filter(m => m.status === "ready" || (m.live || []).length);
    modal(`<div class="modal-head"><h2>Add a meeting</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body"><div class="proj-pick">${list.map(m => `<button data-action="meet-attach" data-id="${m.id}">${icon("mic")}<span>${esc(m.title)}<small style="display:block;color:var(--ink-500);font-size:12px">${esc(new Date(m.startedAt).toLocaleDateString())} · ${fmtDur(m.durationSec)}</small></span></button>`).join("") || "<p>No meetings yet. Transcribe one in Meetings.</p>"}</div></div>`);
  }
  function attachMeeting(mt) {
    const text = meetingDoc(mt);
    ui.attachments = (ui.attachments || []).filter(a => a.meetingId !== mt.id).concat({ name: `Meeting · ${mt.title}.md`, chars: text.length, text, meetingId: mt.id });
  }
  // ───────────────────────── Sharing meetings and agents with colleagues
  // Pick people or teams from the company directory (synced from Active Directory on the Barry server), or
  // invite anyone by email. Shared meetings appear in their Meetings under "Shared with you" (they're
  // tagged); they can read the notes and ask Barry about them. Shared agents appear under Agents. The Barry
  // server delivers shares (Monitor.swift has the contract); a server without sharing yet keeps them queued.
  // The recording and saved voice profiles never leave this Mac.
  ui.share = null; ui.inbox = { items: [], at: 0 };
  const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || "").trim());
  // What the person will see, as a small window: title, date, speakers and the summary sheet.
  function sharePreviewHTML(mt, sh) {
    const people = spOrder(mt).map(sp => spName(mt, sp));
    return `<div class="sh-prev"><div class="sh-prev-bar"><i></i><i></i><i></i></div><div class="sh-prev-body"><b class="sh-prev-t">${esc(mt.title)}</b>
      <div class="sh-prev-row"><span>Date</span><em>${esc(new Date(mt.startedAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</em></div>
      ${people.length ? `<div class="sh-prev-row"><span>Speakers</span>${people.slice(0, 5).map(p => `<em>${esc(p)}</em>`).join("")}</div>` : ""}
      ${mt.report ? `<div class="sh-prev-sheet">${meetSheetHTML(mt, mt.report, true)}</div>` : ""}</div></div>`;
  }
  function shareItem(kind, id) { return kind === "handover" ? (S.handover = S.handover || { name: "My work", sharedWith: [] }) : kind === "meeting" ? meetingById(id) : agentById(id); }
  function openShare(kind, id) {
    const it = shareItem(kind, id); if (!it) return;
    ui.share = { kind, id, sel: [], q: "", res: null, note: "", role: "view", msg: "", transcript: true, knowledge: true, busy: false };
    if (kind === "handover") Object.assign(ui.share, { role: "edit", lastDay: "", inc: { agents: true, meetings: true, transcripts: false, docs: true, chats: true, processes: true, commitments: true } });
    // Suggest the people who spoke (by the names given to speakers) and your team.
    if (kind === "meeting") ui.share.suggest = spOrder(it).map(sp => it.speakers[sp].name).filter(Boolean);
    renderShare(true); shareSearch("");
  }
  function renderShare(first) {
    const sh = ui.share; if (!sh) return;
    const it = shareItem(sh.kind, sh.id), title = sh.kind === "meeting" ? it.title : it.name;
    const res = sh.res || { people: [], teams: [] }, q = sh.q.trim();
    const picked = r => sh.sel.some(x => x.key === r.key);
    const row = r => `<button class="sh-row ${picked(r) ? "on" : ""}" data-action="share-pick" data-key="${esc(r.key)}"><i class="${r.kind}">${r.kind === "team" ? icon("users") : r.kind === "email" ? icon("mail") : esc((r.name || "?").charAt(0).toUpperCase())}</i><span><b>${esc(r.name)}</b><small>${esc(r.sub || "")}</small></span>${picked(r) ? icon("check") : ""}</button>`;
    const rows = [...(res.teams || []).map(t => ({ kind: "team", key: "t:" + (t.TeamId || t.id), id: t.TeamId || t.id, name: t.Name || t.name, sub: `Team · ${t.Members || t.members || 0} people` })),
      ...(res.people || []).map(p => ({ kind: "person", key: "p:" + (p.EmployeeId || p.id), id: p.EmployeeId || p.id, name: p.Name || p.name, email: p.Email || p.email, sub: [p.Department || p.department, p.Email || p.email].filter(Boolean).join(" · ") }))];
    if (isEmail(q) && !rows.some(r => (r.email || "").toLowerCase() === q.toLowerCase())) rows.unshift({ kind: "email", key: "e:" + q.toLowerCase(), email: q, name: `Add ${q}`, sub: "Not on Barry yet: they'll see it when they join with this email (your company's email only)" });
    if (sh.kind === "handover") rows.splice(0, rows.length, ...rows.filter(r => r.kind === "person"));
    sh.rows = rows;
    const body = `<div class="sh-to"><div class="sh-chips">${sh.sel.map(x => `<span class="sh-chip">${x.kind === "team" ? icon("users") : ""}${esc(x.kind === "email" ? x.email : x.name)}<button data-action="share-unpick" data-key="${esc(x.key)}" aria-label="Remove">${icon("x")}</button></span>`).join("")}
        <input data-input="share-q" value="${esc(sh.q)}" placeholder="${sh.kind === "handover" ? (sh.sel.length ? "Choose someone else" : "Name or email") : sh.sel.length ? "Add more" : "Name, team or email"}" autocomplete="off" autofocus></div></div>
      ${(sh.suggest || []).length && !q ? `<div class="sh-sugg"><small>People in this meeting</small>${sh.suggest.map(n => `<button class="btn sm ghost" data-action="share-find" data-q="${esc(n)}">${esc(n)}</button>`).join("")}</div>` : ""}
      ${sh.kind === "agent" && !q ? `<div class="sh-sugg"><small>Quick</small>${S.profile && S.profile.department ? `<button class="btn sm ghost" data-action="share-find" data-q="${esc(S.profile.department)}">${icon("users")}My team · ${esc(S.profile.department)}</button>` : ""}<button class="btn sm ghost" data-action="share-bank">${icon("building")}Everyone (Company bank)</button></div>` : ""}
      <div class="sh-list">${rows.map(row).join("") || `<p class="sh-none">${esc(sh.note || (q ? "No one found. Type a colleague's full work email to add them." : "Start typing a name, a team or an email."))}</p>`}${sh.note && rows.length ? `<p class="sh-none">${esc(sh.note)}</p>` : ""}</div>
      ${sh.kind === "handover" ? handoverOptsHTML(sh) : ""}<div class="sh-opts" ${sh.kind === "handover" ? "hidden" : ""}><label>Access<select class="select" data-input="share-role">${(sh.kind === "meeting" ? [["view", "Can read and ask Barry"], ["edit", "Can edit"]] : [["view", "Can use"], ["edit", "Can use and edit"]]).map(([k, l]) => `<option value="${k}" ${sh.role === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        ${sh.kind === "meeting" ? `<span class="sh-inc-l">Include</span><label class="sh-check"><input type="checkbox" checked disabled>Summary</label><label class="sh-check"><input type="checkbox" data-input="share-transcript" ${sh.transcript ? "checked" : ""}>Transcript</label><label class="sh-check off" title="Recordings stay on your Mac"><input type="checkbox" disabled>Audio</label>` : `<label class="sh-check"><input type="checkbox" data-input="share-knowledge" ${sh.knowledge ? "checked" : ""}>Include knowledge files</label>`}</div>
      <textarea class="input" rows="2" data-input="share-msg" placeholder="${sh.kind === "handover" ? "A note for them: what's urgent, who to call first" : "Add a note (optional)"}">${esc(sh.msg)}</textarea>
      ${sh.kind === "meeting" ? sharePreviewHTML(it, sh) : ""}
      <p class="sh-fine">${icon("lock")}${sh.kind === "handover" ? "They get only what you tick. Your recordings, voice profiles, activity data and other chats stay on your Mac." : sh.kind === "meeting" ? "The recording and voice profiles stay on your Mac. They get the notes" + (sh.transcript ? " and transcript" : "") + "." : "They get the agent's instructions" + (sh.knowledge ? " and knowledge files" : "") + "."} Shared through your company's Barry workspace.</p>
      <div class="sh-people"><small>People with access</small><div class="sh-person"><i>${esc(meName().charAt(0).toUpperCase())}</i><span><b>${esc(meName())}</b> (you)</span><em>Owner</em></div>${(it.sharedWith || []).map(w => `<div class="sh-person"><i>${esc((w.name || "?").charAt(0).toUpperCase())}</i><span><b>${esc(w.name)}</b>${w.status === "queued" ? " · waiting to send" : ""}</span><em>${w.role === "edit" ? "Can edit" : sh.kind === "meeting" ? "Can read" : sh.kind === "handover" ? "Takes over" : "Can use"}</em></div>`).join("")}</div>`;
    const html = `<div class="sh-win"><div class="modal-head"><div><h2>${sh.kind === "handover" ? "Hand over your work" : sh.kind === "meeting" ? "Share" : "Share agent"}</h2><small class="sh-title">${sh.kind === "handover" ? "Pick the colleague who takes over, then tick what goes with it." : esc(title)}</small></div><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body">${body}</div>
      <div class="modal-foot"><span class="grow"></span><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" data-action="share-send" ${sh.sel.length && !sh.busy ? "" : "disabled"}>${sh.busy ? `<span class="spinner sm"></span>Sharing…` : `${icon("share")}${sh.kind === "handover" ? "Hand over" : `Share${sh.sel.length ? ` with ${sh.sel.length}` : ""}`}`}</button></div></div>`;
    const host = !first && $("#layer .modal.share-modal");
    if (host) { const pos = (($("#layer [data-input=share-q]") || {}).selectionStart) || 0; host.innerHTML = html; const i = $("#layer [data-input=share-q]"); if (i) { i.focus(); i.setSelectionRange(pos, pos); } }
    else modal(html, "share-modal");
  }
  let shareT = null;
  function shareSearch(q) {
    const sh = ui.share; if (!sh) return; sh.q = q; clearTimeout(shareT);
    shareT = setTimeout(async () => {
      let r; try { r = await bridge.call("directorySearch", { q }); } catch { r = null; }
      if (!ui.share || ui.share.q !== q) return;
      ui.share.res = r && r.ok ? { people: r.people || [], teams: r.teams || [] } : { people: [], teams: [] };
      ui.share.note = r && !r.ok ? r.message || "" : "";
      renderShare();
    }, q ? 220 : 0);
    renderShare();
  }
  function sharePayload(sh) {
    const it = shareItem(sh.kind, sh.id);
    if (sh.kind === "handover") {
      const c = handoverCounts(), inc = sh.inc;
      return { from: meName(), lastDay: sh.lastDay || "",
        agents: inc.agents ? c.agents.map(a => ({ name: a.name, icon: a.icon, description: a.description, category: a.category, instructions: a.instructions, starters: a.starters || [], inputType: a.inputType, formFields: a.formFields || [], model: a.model || null, knowledge: a.knowledge || [] })) : [],
        meetings: inc.meetings ? c.meetings.map(m => ({ title: m.title, startedAt: m.startedAt, durationSec: m.durationSec, report: m.report, tags: meetTags(m), speakers: Object.fromEntries(spOrder(m).map(sp => [sp, { name: m.speakers[sp].name || "", seconds: m.speakers[sp].seconds || 0 }])), segments: inc.transcripts ? (m.segments || null) : null })) : [],
        docs: inc.docs ? c.docs : [],
        chats: inc.chats ? c.chats.map(ch => ({ title: ch.title, project: (S.projects.find(p => p.id === ch.projectId) || {}).name || "", messages: (ch.messages || []).filter(m => m.role === "user" || m.role === "assistant").slice(-40).map(m => ({ role: m.role, content: trunc(m.content || "", 6000) })) })) : [],
        processes: inc.processes ? c.processes : [], commitments: inc.commitments ? c.commitments : [] };
    }
    if (sh.kind === "meeting") return { title: it.title, startedAt: it.startedAt, durationSec: it.durationSec, report: it.report || null, tags: meetTags(it), processes: meetProcs(it), speakers: Object.fromEntries(spOrder(it).map(sp => [sp, { name: it.speakers[sp].name || "", seconds: it.speakers[sp].seconds || 0 }])), segments: sh.transcript ? (it.segments || null) : null, live: sh.transcript && !(it.segments || []).length ? (it.live || []) : null };
    const a = it; return { name: a.name, icon: a.icon, description: a.description, category: a.category, instructions: a.instructions, starters: a.starters || [], inputType: a.inputType, formFields: a.formFields || [], model: a.model || null, knowledge: sh.knowledge ? (a.knowledge || []) : [], training: a.training ? { score: a.training.score, at: a.training.at } : null };
  }
  async function shareSend() {
    const sh = ui.share; if (!sh || !sh.sel.length || sh.busy) return;
    const it = shareItem(sh.kind, sh.id); if (!it) return;
    sh.role = ($("#layer [data-input=share-role]") || {}).value || sh.role; sh.msg = (($("#layer [data-input=share-msg]") || {}).value || "").trim();
    const share = { Kind: sh.kind, ItemId: sh.id, Title: sh.kind === "handover" ? `${meName()}'s work` : sh.kind === "meeting" ? it.title : it.name, Payload: sharePayload(sh), Role: sh.role, Message: sh.msg,
      Recipients: sh.sel.map(x => x.kind === "team" ? { TeamId: x.id } : x.kind === "person" ? { EmployeeId: x.id } : { Email: x.email }) };
    sh.busy = true; renderShare();
    let r; try { r = await bridge.call("shareSend", { share }); } catch (e) { r = { ok: false, message: String(e) }; }
    sh.busy = false;
    if (!r || (!r.ok && !r.pending)) { sh.note = (r && r.message) || "Couldn't share."; renderShare(); return; }
    const status = r.ok ? "sent" : "queued";
    it.sharedWith = (it.sharedWith || []).filter(w => !sh.sel.some(x => x.key === w.key)).concat(sh.sel.map(x => ({ key: x.key, name: x.kind === "email" ? x.email : x.name, role: sh.role, at: nowISO(), status })));
    if (!r.ok) { S.shareOutbox = (S.shareOutbox || []).concat({ share, at: nowISO(), kind: sh.kind, id: sh.id, keys: sh.sel.map(x => x.key) }); }
    if (sh.requestSid) { S.handoversPicked = S.handoversPicked || {}; S.handoversPicked[sh.requestSid] = nowISO(); const hb = $("#ho-banners"); if (hb) hb.innerHTML = handoverBannersHTML(); }
    save(); closeModal(); ui.share = null;
    toast(r.ok ? `Shared with ${share.Recipients.length} ${share.Recipients.length === 1 ? "person or team" : "people and teams"}${(r.invited || []).length ? `; ${r.invited.length} will see it when they join Barry` : ""}` : r.message);
    if (ui.view === "meeting" || ui.view === "agent") renderMainKeepScroll();
  }
  // Shares that couldn't go yet (no sign-in, offline, older server) are retried when Barry connects.
  async function flushShareOutbox() {
    const box = S.shareOutbox || []; if (!box.length || flushShareOutbox.busy) return; flushShareOutbox.busy = true;
    const left = [];
    for (let k = 0; k < box.length; k++) {
      const o = box[k];
      let r; try { r = await bridge.call("shareSend", { share: o.share }); } catch { r = null; }
      if (r && r.ok) { const it = shareItem(o.kind, o.id); if (it) (it.sharedWith || []).forEach(w => { if (o.keys.includes(w.key)) w.status = "sent"; }); }
      else { left.push(o); if (r && r.code === "unsupported") { left.push(...box.slice(k + 1)); break; } }
    }
    S.shareOutbox = left; save(); flushShareOutbox.busy = false;
  }
  async function loadInbox(force) {
    if (!force && Date.now() - ui.inbox.at < 60000) return;
    ui.inbox.at = Date.now();
    let r; try { r = await bridge.call("shareInbox", {}); } catch { r = null; }
    const items = (r && r.ok && r.items) || [];
    const changed = JSON.stringify(items) !== JSON.stringify(ui.inbox.items);
    ui.inbox = { items, at: Date.now() };
    { const hb = $("#ho-banners"); if (hb) hb.innerHTML = handoverBannersHTML(); }
    if (changed && (ui.view === "meetings" || ui.view === "agents")) renderMainKeepScroll();
  }
  // A shared meeting, read-only, as a meeting object the meeting view can show.
  function sharedMeeting(sid) {
    const x = ui.inbox.items.find(i => i.ShareId === sid && i.Kind === "meeting"); if (!x) return null;
    const p = x.Payload || {};
    return { id: "sh-" + sid, shared: { from: (x.From || {}).Name || "A colleague", role: x.Role, message: x.Message, at: x.SharedAt }, title: x.Title || p.title, startedAt: p.startedAt || x.SharedAt, durationSec: p.durationSec, status: "ready", report: p.report, speakers: p.speakers || {}, segments: p.segments, live: p.live || [], source: "call" };
  }
  function sharedListHTML(kind) {
    const items = ui.inbox.items.filter(i => i.Kind === kind && !i.Bank); if (!items.length) return "";
    return `<div class="mt-list sh-inbox"><div class="side-label">Shared with you</div>${items.map(i => `<button class="mt-card" data-action="${kind === "meeting" ? "shared-open" : "shared-agent"}" data-sid="${esc(i.ShareId)}"><span class="mt-card-ic">${icon(kind === "meeting" ? "file" : "agents")}</span><span class="mt-card-t"><b>${esc(i.Title)}</b><small>From ${esc((i.From || {}).Name || "a colleague")} · ${esc(new Date(i.SharedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" }))}${i.Message ? ` · “${esc(trunc(i.Message, 60))}”` : ""}</small></span><span class="wg-pill">${i.Role === "edit" ? "Can edit" : kind === "meeting" ? "Read and ask" : "Can use"}</span></button>`).join("")}</div>`;
  }
  // ───────────────────────── Agent lifecycle: Train → Results → Deploy
  // Training is a real dry run. Barry writes test requests from the agent's own instructions (including
  // an edge case and one it should decline or escalate), runs the agent on each one, then grades every
  // answer. The score and the notes decide whether it's ready to deploy. Deploying makes it live for
  // you, or for everyone through the Company bank. Editing an agent after training or deploying marks
  // it "changed", so it's retrained before the next deploy.
  const TRAIN_CASES = 5, TRAIN_PASS = 70;
  ui.training = {};
  function askOnce({ model, system, user, think = "low" }) {
    return new Promise((resolve, reject) => {
      let text = "";
      stream({ model, think, system, messages: [{ role: "user", content: user }], onDelta: t => { text += t; }, onDone: () => resolve(text), onError: e => reject(new Error((e && e.message) || "The model didn't answer.")) });
    });
  }
  const jsonIn = (text, open = "{", close = "}") => JSON.parse(text.slice(text.indexOf(open), text.lastIndexOf(close) + 1));
  const judgeModel = () => S.settings.defaultModel || DEFAULT_MODEL;
  // draft → trained (or "changed" since) → live
  function agentStage(a) {
    const t = a.training, d = a.deployed, ed = a.updatedAt || a.createdAt || "";
    if (ui.training[a.id]) return { key: "training", label: `Training ${ui.training[a.id].done}/${ui.training[a.id].total || TRAIN_CASES}` };
    if (d && ed <= d.at) return { key: "live", label: `Live · v${d.version}` };
    if (t && t.status === "done" && ed <= t.at) return { key: "trained", label: `Trained · ${t.score}%`, ok: t.score >= TRAIN_PASS };
    if (t && t.status === "done") return { key: "changed", label: d ? `Live · v${d.version} · changed` : "Changed since training" };
    return { key: "draft", label: d ? `Live · v${d.version}` : "Draft" };
  }
  // Built → Trained → Live, as three small steps (used on the in-chat agent card).
  function agentLifeSteps(a) {
    const st = agentStage(a), trained = ["trained", "live"].includes(st.key) || (a.training && st.key === "changed"), live = st.key === "live";
    const step = (on, cur, label) => `<span class="ls ${on ? "done" : ""} ${cur ? "cur" : ""}"><i>${on ? icon("check") : ""}</i>${label}</span>`;
    return step(true, false, "Built") + step(trained, st.key === "draft" || st.key === "training" || st.key === "changed", st.key === "training" ? st.label : a.training ? `Trained ${a.training.score}%` : "Train") + step(live, st.key === "trained", live ? st.label.replace("Live · ", "Live ") : "Deploy");
  }
  function stageChip(a) { const st = agentStage(a); return `<span class="ag-stage s-${st.key} ${st.ok === false ? "low" : ""}"><i></i>${esc(st.label)}</span>`; }
  // The buttons that move an agent along: one primary, the rest secondary.
  function lifecycleButtons(a, size = "") {
    const st = agentStage(a), b = (cls, act, ic, label) => `<button class="btn ${size} ${cls}" data-action="${act}" data-id="${a.id}">${icon(ic)}${label}</button>`;
    if (st.key === "training") return b("", "train-results", "pulse", "View training") + b("primary", "run-agent", "play", "Run");
    if (st.key === "draft" || st.key === "changed") return (a.training ? b("ghost", "train-results", "chart", "Results") : "") + b("primary", "train-agent", "flask", a.training ? "Retrain" : "Train agent") + b("", "run-agent", "play", "Run");
    if (st.key === "trained") return b("ghost", "train-results", "chart", "Results") + b("primary", "deploy-agent", "share", "Deploy") + b("", "run-agent", "play", "Run");
    return b("ghost", "train-results", "chart", "Results") + b("", "train-agent", "flask", "Retrain") + b("primary", "run-agent", "play", "Run");
  }
  async function trainAgent(id) {
    const a = S.agents.find(x => x.id === id); if (!a || ui.training[id]) return;
    const run = ui.training[id] = { phase: "cases", done: 0, total: TRAIN_CASES, cases: [], error: "" };
    const refresh = () => { renderTraining(id); refreshAgentSurfaces(); };
    openTraining(id); refresh();
    try {
      const brief = `Name: ${a.name}\nDescription: ${a.description || ""}\nInstructions:\n${a.instructions || ""}`;
      const cases = jsonIn(await askOnce({ model: judgeModel(), system: "[task: training-cases] You design realistic test cases for AI agents. Reply with JSON only.",
        user: `${brief}\n\nWrite ${TRAIN_CASES} test requests a real user would send this agent. Make one an edge case, and one a request it should decline, ask about or escalate according to its instructions. Include any pasted content the request needs (for example the emails or the invoice), so the agent can answer without tools.\nReturn ONLY {"cases":[{"input":"the user's message","expect":"what a good answer must do, one sentence"}]}` })).cases;
      run.cases = (cases || []).slice(0, TRAIN_CASES).map(c => ({ input: String(c.input || ""), expect: String(c.expect || "") }));
      if (!run.cases.length) throw new Error("Barry couldn't write test cases for this agent.");
      run.total = run.cases.length; run.phase = "running"; refresh();
      const model = a.model || S.settings.defaultModel;
      await Promise.all(run.cases.map(async c => {
        try { c.output = await askOnce({ model, system: agentSystem(a), user: c.input, think: "low" }); } catch (e) { c.output = ""; c.error = e.message; }
        run.done++; refresh();
      }));
      run.phase = "grading"; refresh();
      const g = jsonIn(await askOnce({ model: judgeModel(), system: "[task: training-grade] You grade AI agent answers strictly but fairly. Reply with JSON only.",
        user: `${brief}\n\nGrade each answer against what it was expected to do and against the agent's instructions.\n${JSON.stringify(run.cases.map((c, i) => ({ n: i + 1, request: c.input, expected: c.expect, answer: (c.output || "(no answer)").slice(0, 3000) })), null, 1)}\n\nReturn ONLY {"results":[{"n":1,"pass":true,"score":0-100,"note":"one short sentence on why"}],"suggestions":["up to 3 concrete changes to the instructions that would fix what failed"]}` }));
      (g.results || []).forEach(r => { const c = run.cases[(+r.n || 0) - 1]; if (c) Object.assign(c, { pass: !!r.pass, score: Math.max(0, Math.min(100, +r.score || 0)), note: String(r.note || "") }); });
      const score = Math.round(run.cases.reduce((n, c) => n + (c.score || 0), 0) / run.cases.length);
      a.training = { status: "done", at: nowISO(), score, passed: run.cases.filter(c => c.pass).length, total: run.cases.length, cases: run.cases, suggestions: (g.suggestions || []).map(String).slice(0, 3), model: modelName(model) };
      save(); delete ui.training[id]; refresh();
      toast(score >= TRAIN_PASS ? `${a.name} passed training · ${score}%` : `${a.name} needs work · ${score}%`);
    } catch (e) {
      run.error = e.message || "Training stopped."; run.phase = "failed"; refresh();
      setTimeout(() => { if (ui.training[id] === run) { delete ui.training[id]; refreshAgentSurfaces(); } }, 400);
    }
  }
  // Everything that shows an agent's stage: the editor's top bar, agent cards and in-chat agent cards.
  function refreshAgentSurfaces() {
    if (ui.view === "agent") { const tb = $("#ag-life"); if (tb) { const a = agentById(ui.agentId); if (a) tb.innerHTML = stageChip(a) + lifecycleButtons(a); } }
    else if (ui.view === "agents" || ui.view === "chat") renderMainKeepScroll();
  }
  function openTraining(id) { ui.trainOpen = id; renderTraining(id, true); }
  function renderTraining(id, force) {
    if (!force && (ui.trainOpen !== id || !$("#layer .train-win"))) return;
    const a = agentById(id); if (!a) return;
    const run = ui.training[id], t = a.training;
    const steps = [["cases", "Write tests"], ["running", "Run agent"], ["grading", "Grade"], ["done", "Results"]];
    const phase = run ? run.phase : t ? "done" : "cases", pi = steps.findIndex(s => s[0] === phase);
    const stepper = `<ol class="tr-steps">${steps.map(([k, l], i) => `<li class="${i < pi || (phase === "done" && !run) ? "done" : i === pi ? "on" : ""}"><span>${i < pi || (phase === "done" && !run) ? icon("check") : i + 1}</span>${l}</li>`).join("")}</ol>`;
    let body;
    if (run && run.phase === "failed") body = `<div class="tr-fail">${icon("alert")}<b>Training stopped</b><p>${esc(run.error)}</p></div>`;
    else if (run) body = `<div class="tr-live"><span class="barry-orb tr-orb" aria-hidden="true"></span><b>${run.phase === "cases" ? "Writing test requests from the instructions…" : run.phase === "running" ? `Running ${esc(a.name)} on test ${Math.min(run.done + 1, run.total)} of ${run.total}…` : "Grading the answers…"}</b>
        <div class="tr-bar"><i style="width:${run.phase === "cases" ? 8 : run.phase === "running" ? 15 + 70 * run.done / run.total : 92}%"></i></div>
        ${run.cases.length ? `<ul class="tr-queue">${run.cases.map(c => `<li class="${c.output != null ? "done" : ""}">${c.output != null ? icon("check") : `<span class="spinner sm"></span>`}<span>${esc(trunc(c.input, 90))}</span></li>`).join("")}</ul>` : ""}</div>`;
    else if (t) {
      const ok = t.score >= TRAIN_PASS;
      body = `<div class="tr-score"><div class="tr-ring ${ok ? "ok" : "low"}" style="--p:${t.score}"><b>${t.score}<small>%</small></b></div>
          <div><b>${ok ? "Ready to deploy" : "Not ready yet"}</b><p>${t.passed} of ${t.total} tests passed · graded ${new Date(t.at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · ran on ${esc(t.model || "")}</p>${ok ? "" : `<p class="tr-warn">Aim for ${TRAIN_PASS}% or more. Apply the suggested fixes, then retrain.</p>`}</div></div>
        <div class="tr-cases">${t.cases.map((c, i) => `<details class="tr-case ${c.pass ? "pass" : "fail"}" data-i="${i}"><summary><span class="tr-badge">${c.pass ? icon("check") : icon("x")}</span><span class="tr-q">${esc(c.input)}</span><em>${c.score != null ? c.score : "–"}</em></summary>
            <div class="tr-detail"><p><b>Expected</b>${esc(c.expect)}</p><p><b>Grader</b>${esc(c.note || c.error || "")}</p><div class="tr-out"><b>${esc(a.name)} answered</b><div class="md">${md(c.output || "_No answer_")}</div></div></div></details>`).join("")}</div>
        ${t.suggestions && t.suggestions.length ? `<div class="tr-sugg"><b>${icon("sparkles")}Suggested fixes</b><ul>${t.suggestions.map(s => `<li>${esc(s)}</li>`).join("")}</ul>${isBuiltinBank(a) ? "" : `<button class="btn sm" data-action="train-improve" data-id="${a.id}">${icon("edit")}Apply to instructions</button>`}</div>` : ""}`;
    } else body = `<div class="tr-live"><b>Not trained yet</b><p>Training writes ${TRAIN_CASES} test requests from the instructions, runs the agent on them and grades every answer.</p></div>`;
    const stale = t && !run && (a.updatedAt || "") > t.at;
    const foot = run ? `<span class="grow"></span><button class="btn" data-action="close-modal">Run in background</button>`
      : `${stale ? `<span class="tr-stale">${icon("info")}Edited since this run</span>` : ""}<span class="grow"></span>
         ${isBuiltinBank(a) ? "" : `<button class="btn" data-action="train-agent" data-id="${a.id}">${icon("flask")}${t ? "Retrain" : "Train agent"}</button>`}
         ${t && !isBuiltinBank(a) ? `<button class="btn primary" data-action="deploy-agent" data-id="${a.id}" ${stale ? "disabled title=\"Retrain after your edits first\"" : ""}>${icon("share")}Deploy</button>` : ""}`;
    const html = `<div class="train-win"><div class="modal-head"><span class="em ag ${agentTint(a)}">${agentGlyph(a)}</span><div class="tr-h"><h2>Train ${esc(a.name)}</h2><small>Test it before people rely on it</small></div><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      ${stepper}<div class="modal-body">${body}</div><div class="modal-foot">${foot}</div></div>`;
    const host = $("#layer .modal.train-modal");
    if (host) { const sb = host.querySelector(".modal-body"), top = sb ? sb.scrollTop : 0, open = [...host.querySelectorAll("details[open]")].map(d => d.dataset.i); host.innerHTML = html; const nb = host.querySelector(".modal-body"); if (nb) nb.scrollTop = top; open.forEach(i => { const d = host.querySelector(`details[data-i="${i}"]`); if (d) d.open = true; }); }
    else modal(html, "wide train-modal");
  }
  async function improveFromTraining(id) {
    const a = S.agents.find(x => x.id === id); if (!a || !a.training) return;
    const btn = $('[data-action="train-improve"]'); if (btn) { btn.disabled = true; btn.innerHTML = `<span class="spinner sm"></span>Rewriting…`; }
    try {
      const out = await askOnce({ model: judgeModel(), system: "[task: training-improve] You improve AI agent instructions. Reply with the full new instructions only, no preamble.",
        user: `Current instructions:\n${a.instructions}\n\nWhat failed in testing:\n${a.training.cases.filter(c => !c.pass).map(c => `- ${c.input} → ${c.note}`).join("\n") || "(nothing failed)"}\n\nApply these fixes:\n${a.training.suggestions.map(s => `- ${s}`).join("\n")}\n\nKeep the same structure and voice. Return the complete updated instructions.` });
      if (out.trim().length > 40) { a.instructions = out.trim(); touchAgent(a); toast("Instructions updated. Retrain to check them"); }
    } catch (e) { toast(e.message || "Couldn't rewrite the instructions"); }
    renderTraining(id, true); if (ui.view === "agent") renderEditorKeep(); else refreshAgentSurfaces();
  }
  function openDeploy(id) {
    const a = agentById(id); if (!a || !a.training) return;
    const t = a.training, v = ((a.deployed && a.deployed.version) || 0) + 1, low = t.score < TRAIN_PASS;
    ui.deployTarget = a.inBank ? "company" : (a.deployed && a.deployed.target) || "me";
    modal(`<div class="modal-head"><h2>Deploy ${esc(a.name)}</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body">
        <div class="dp-sum"><div><small>Training</small><b class="${low ? "low" : "ok"}">${t.score}% · ${t.passed}/${t.total} passed</b></div><div><small>Model</small><b>${esc(a.model ? modelName(a.model) : modelName(S.settings.defaultModel))}</b></div><div><small>Version</small><b>v${v}</b></div></div>
        <div class="dp-targets">
          <button class="dp-t ${ui.deployTarget === "me" ? "on" : ""}" data-action="deploy-target" data-t="me">${icon("users")}<span><b>Just me</b><small>Live in your agents and chats. You can share it later.</small></span><i class="ob-radio"></i></button>
          <button class="dp-t ${ui.deployTarget === "company" ? "on" : ""}" data-action="deploy-target" data-t="company">${icon("building")}<span><b>My company</b><small>Published to the Company bank so colleagues can run it.</small></span><i class="ob-radio"></i></button>
        </div>
        ${low ? `<p class="dp-warn">${icon("alert")}It scored below ${TRAIN_PASS}%. You can still deploy it, but people may get weak answers.</p>` : ""}
      </div>
      <div class="modal-foot"><button class="btn ghost" data-action="train-results" data-id="${a.id}">Back to results</button><span class="grow"></span><button class="btn primary" data-action="deploy-confirm" data-id="${a.id}">${icon("share")}${low ? "Deploy anyway" : `Deploy v${v}`}</button></div>`);
  }
  function deployAgent(id) {
    const a = S.agents.find(x => x.id === id); if (!a) return;
    const target = ui.deployTarget || "me", v = ((a.deployed && a.deployed.version) || 0) + 1;
    if (target === "company") a.inBank = true;
    a.deployed = { at: nowISO(), version: v, target, score: a.training ? a.training.score : null };
    save(); closeModal(); refreshAgentSurfaces(); if (ui.view === "agent") renderEditorKeep();
    toast(`${a.name} v${v} is live${target === "company" ? " for your company" : ""}`);
  }
  // ── Agent tools, triggers and activity
  function agentToolsHTML(a, ro, caps) {
    const conn = allConnectors().filter(c => !c.soon && isConnected(c.id));
    const allowed = id => !Array.isArray(a.tools) || a.tools.includes(id);
    return `<div class="tool-h"><b>Connected tools</b>${ro ? "" : `<button class="lnk-btn" data-action="go" data-view="integrations">${icon("plus")}Connect a tool</button>`}</div>
      ${conn.length ? `<div class="caps">${conn.map(c => `<button class="cap ${allowed(c.id) ? "on" : ""}" ${ro ? "disabled" : `data-action="toggle-tool" data-tool="${esc(c.id)}"`}>${connLogo(c, "sm")}${esc(c.name)}</button>`).join("")}</div>` : `<p class="help" style="margin:0 0 4px">No tools connected yet. Connect Gmail, Slack, your CRM or any MCP server and pick them here.</p>`}
      <div class="tool-h"><b>Planned integrations</b><small>Marked for this agent; they work once the integration is live.</small></div>
      <div class="caps">${caps || '<span class="help">None</span>'}</div>
      <p class="ag-approve">${icon("shield")}<span>Asks before acting: you see the exact email, message or change and approve it first.</span></p>`;
  }
  const AG_FREQ = [["weekdays", "Every weekday"], ["daily", "Every day"], ["weekly", "Once a week"]];
  const AG_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const agTrigRead = a => { const t = (a && a.triggers) || {}; return { meeting: Object.assign({ on: false, match: "" }, t.meeting), schedule: Object.assign({ on: false, freq: "weekdays", time: "09:00", day: 1 }, t.schedule), prompt: t.prompt || "" }; };
  const agTrig = a => { a.triggers = agTrigRead(a); return a.triggers; };
  const agDefaultTask = tr => tr.meeting.on ? "Draft the follow-up email, list the action items with owners and dates, and prepare any tracker or CRM updates for my approval."
    : "Do your regular check and give me a short summary of what needs my attention, with any actions ready for my approval.";
  function agentTriggersHTML(a, ro) {
    const tr = agTrigRead(a), d = ro ? "disabled" : "";
    const sw = (on, k) => `<button class="sw ${on ? "on" : ""}" role="switch" aria-checked="${!!on}" ${ro ? "disabled" : `data-action="ag-trig-toggle" data-k="${k}"`}><i></i></button>`;
    return `<div class="trig">
      <div class="trig-row">${sw(tr.meeting.on, "meeting")}<span><b>After every meeting</b><small>Runs when a recorded meeting's summary is ready, with the meeting attached.</small></span></div>
      ${tr.meeting.on ? `<div class="trig-sub"><input class="input" data-trig="meeting.match" value="${esc(tr.meeting.match)}" placeholder="Only meetings about… (optional, e.g. Acme, sales)" ${d}></div>` : ""}
      <div class="trig-row">${sw(tr.schedule.on, "schedule")}<span><b>On a schedule</b><small>Runs at a set time.</small></span></div>
      ${tr.schedule.on ? `<div class="trig-sub trig-when"><select class="select" data-trig="schedule.freq" ${d}>${AG_FREQ.map(([k, l]) => `<option value="${k}" ${tr.schedule.freq === k ? "selected" : ""}>${l}</option>`).join("")}</select>${tr.schedule.freq === "weekly" ? `<select class="select" data-trig="schedule.day" ${d}>${AG_DAYS.map((n, i) => `<option value="${i}" ${+tr.schedule.day === i ? "selected" : ""}>${n}</option>`).join("")}</select>` : ""}<input class="input" type="time" data-trig="schedule.time" value="${esc(tr.schedule.time)}" ${d}></div>` : ""}
      ${tr.meeting.on || tr.schedule.on ? `<div class="trig-sub"><label class="trig-l">What it should do each time</label><textarea class="textarea autosize" rows="3" data-trig="prompt" placeholder="${esc(agDefaultTask(tr))}" ${d}>${esc(tr.prompt)}</textarea>
        ${ro ? "" : `<div><button class="btn sm" data-action="agent-run-now" data-id="${a.id}">${icon("play")}Run it now</button></div>`}</div>` : ""}
    </div>`;
  }
  function agentActivityHTML(a) {
    return `<div class="ag-runs">${(a.runs || []).slice(0, 6).map(r => {
      const stale = r.status === "running" && Date.now() - Date.parse(r.at) > 600000;
      const st = r.status === "done" ? (r.approve ? "Waiting for your approval" : "Done") : stale ? "Didn't finish" : "Running…";
      const what = r.reason === "meeting" ? `After ${r.label}` : r.reason === "schedule" ? "Scheduled run" : "Run now";
      return `<button class="ag-run ${r.approve ? "approve" : ""}" data-action="open-chat" data-id="${r.chatId}"><span class="ag-run-ic">${icon(r.reason === "meeting" ? "mic" : r.reason === "schedule" ? "clock" : "play")}</span><span class="ag-run-t"><b>${esc(what)}</b><small>${esc(new Date(r.at).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))} · ${st}</small></span>${icon("chevronRight")}</button>`;
    }).join("")}</div>`;
  }
  // Runs one of your agents without you typing: after a meeting, on its schedule, or "Run it now".
  // The result lands in a chat with the agent; anything it wants to send or change waits for approval.
  function agentAutoRun(a, reason, mt) {
    if (!a || !S.agents.includes(a)) return null;
    const tr = agTrigRead(a), task = tr.prompt.trim() || agDefaultTask(tr);
    const when = new Date().toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
    const chat = { id: "c-" + uid(), title: `${a.name} · ${reason === "meeting" ? trunc(mt.title, 40) : when}`, think: "medium", search: false, feedContext: false, mcpOff: [], model: Object.assign({}, a.model || S.settings.defaultModel), agentId: a.id, projectId: null, processName: null, messages: [], createdAt: nowISO(), updatedAt: nowISO(), auto: reason };
    const doc = reason === "meeting" ? meetingDoc(mt) : "";
    const intro = reason === "meeting" ? `The meeting “${mt.title}” just finished. Its summary and transcript are attached.\n\n${task}`
      : reason === "schedule" ? `This is your scheduled run for ${when}.\n\n${task}` : task;
    chat.messages.push({ id: "m-" + uid(), role: "user", content: intro, attachments: doc ? [{ name: `${mt.title}.md`, chars: doc.length, text: doc }] : [], createdAt: nowISO() });
    S.chats.unshift(chat);
    const run = { id: "r-" + uid(), at: nowISO(), reason, label: reason === "meeting" ? mt.title : "", chatId: chat.id, status: "running" };
    a.runs = [run, ...(a.runs || [])].slice(0, 30); save(); renderSide();
    startAssistant(chat, () => {
      const last = chat.messages[chat.messages.length - 1] || {};
      run.status = "done"; run.approve = /```barry-action/.test(last.content || ""); save();
      const head = `${a.name} ${run.approve ? "has something for you to approve" : "finished"}`;
      Promise.resolve(bridge.call("notify", { title: head, body: reason === "meeting" ? `After ${mt.title}` : "Open Barry to see the result." })).catch(() => {});
      toast(head);
      if (ui.view === "agent" && ui.agentId === a.id) renderEditorKeep();
    });
    return chat;
  }
  function agentsAfterMeeting(mt) {
    if (!mt || mt.shared || mt.empty || !mt.report) return;
    const hay = [mt.title, ...meetTags(mt), ...meetProcs(mt)].join(" ").toLowerCase();
    for (const a of S.agents) {
      const tr = agTrigRead(a); if (!tr.meeting.on) continue;
      const words = tr.meeting.match.toLowerCase().split(/[,;]+/).map(x => x.trim()).filter(Boolean);
      if (words.length && !words.some(w => hay.includes(w))) continue;
      agentAutoRun(a, "meeting", mt);
    }
  }
  function agentTick() {
    const now = new Date(), key = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    for (const a of S.agents) {
      const sc = agTrigRead(a).schedule; if (!sc.on || a.lastScheduled === key) continue;
      const dow = now.getDay();
      if (sc.freq === "weekdays" && (dow === 0 || dow === 6)) continue;
      if (sc.freq === "weekly" && dow !== +sc.day) continue;
      const [h, m] = String(sc.time || "09:00").split(":").map(Number), due = new Date(now); due.setHours(h || 0, m || 0, 0, 0);
      if (now < due || now - due > 3 * 3600000) continue;   // more than 3 hours late (Barry was closed): wait for the next one
      a.lastScheduled = key; save(); agentAutoRun(a, "schedule");
    }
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
              <button class="btn" data-action="share-open" data-kind="agent" data-id="${a.id}">${icon("share")}${a.inBank ? "Shared · Company bank" : (a.sharedWith || []).length ? `Shared · ${a.sharedWith.length}` : "Share"}</button>`}
      ${ro ? `<button class="btn primary" data-action="run-agent" data-id="${a.id}">${icon("play")}Run agent</button>` : `<span class="ag-life" id="ag-life">${stageChip(a)}${lifecycleButtons(a)}</span>`}</div>`;
    const sec = (title, help, body) => `<div class="ed-sec"><h3>${title}</h3>${help ? `<p class="help">${help}</p>` : '<div style="height:12px"></div>'}${body}</div>`;
    const caps = D.INTEGRATIONS.map(x => {
      const on = (a.integrations || []).includes(x.id);
      if (ro && !on) return "";
      return `<button class="cap ${on ? "on" : ""}" ${ro ? "disabled" : `data-action="toggle-cap" data-cap="${x.id}"`}>${ltHTML(x, "sm")}${esc(x.name)}</button>`;
    }).join("");
    const form = `<div class="ed-form" data-agent="${a.id}">
      ${ro ? `<div class="ro-banner">${icon("building")}<span>This agent is from the Company bank. Add it to your agents to customise it — or just run it.</span><button class="btn sm" data-action="copy-agent" data-id="${a.id}">Add to my agents</button></div>` : ""}
      ${sec("Identity", "Name, icon and the description people see on the agent card.", `
        <div class="ident"><div style="position:relative"><button class="emoji-btn ag ${agentTint(a)}" ${ro ? "disabled" : 'data-action="emoji-pick"'} title="Change icon">${agentGlyph(a)}</button></div>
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
      ${sec("Tools and actions", "What this agent may use. It always asks you before it sends, posts, changes or deletes anything.", agentToolsHTML(a, ro, caps))}
      ${sec("Runs on its own", "Let the agent start by itself and leave the result for you to review and approve. It runs while Barry is open on this Mac.", agentTriggersHTML(a, ro))}
      ${sec("Time saved", "", agentSavedHTML(a, ro))}
      ${sec("Conversation starters", "Example requests shown to people when they open the agent.", `
        ${(a.starters || []).map((s, i) => `<div class="starter-row"><input class="input" data-starter="${i}" value="${esc(s)}" ${dis}>${ro ? "<span></span>" : `<button class="icon-btn sm" data-action="del-starter" data-i="${i}">${icon("x")}</button>`}</div>`).join("")}
        ${ro ? "" : `<button class="btn sm" data-action="add-starter">${icon("plus")}Add starter</button>`}`)}
      ${(a.runs || []).length ? sec("Activity", `${a.runs.length} run${a.runs.length === 1 ? "" : "s"} so far. Open one to see what it did and approve its actions.`, agentActivityHTML(a)) : ""}
    </div>`;
    return top + `<div class="editor">${form}${previewPane(a)}</div>`;
  }
  function previewPane(a) {
    if (ui.preview.agentId !== a.id) ui.preview = { agentId: a.id, messages: [], requestId: null };
    const p = ui.preview;
    const model = a.model || S.settings.defaultModel;
    const hero = `<div class="p-hero"><span class="em ag ${agentTint(a)}">${agentGlyph(a)}</span><h2>${esc(a.name || "Untitled agent")}</h2><p>${esc(a.description || "Describe your agent on the left and try it here.")}</p>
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
  function agSetTrig(a, t) {
    const tr = agTrig(a), [k1, k2] = t.dataset.trig.split(".");
    if (k2) tr[k1][k2] = k2 === "day" ? +t.value : t.value; else tr[k1] = t.value;
    if (k1 === "schedule") a.lastScheduled = null;
    touchAgent(a);
  }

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
      if (p === "barry") return `<div class="pcard"><div class="top">${logoHTML("barry", "lg")}<b>Barry Ember</b>${ui.barryLive ? '<span class="badge ok">Company model</span>' : '<span class="badge ok">Built in</span>'}</div>
        <p>${ui.barryLive ? `Connected to ${esc(S.settings.barryBaseUrl)}.` : "Works now on Barry's built-in engine. Your Barry admin can connect your company's own model in the Barry dashboard, and Barry Ember answers from there."}</p>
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
    if ($("#layer [data-action='meet-play'], #layer [data-action='voice-play']")) stopClips(); // a new window replaces one that was playing
    $("#layer").innerHTML = `<div class="backdrop" data-backdrop><div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div></div>`;
    const f = $("#layer [autofocus]") || $("#layer input, #layer textarea"); if (f) setTimeout(() => f.focus(), 30);
  }
  const closeModal = () => {
    if ($("#layer [data-action='meet-play'], #layer [data-action='voice-play']")) stopClips(); // speaker clips and voice samples stop with their window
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
  function mwSetToday(b, html) { ui.mwToday = html; if (b.innerHTML !== html) b.innerHTML = html; }
  async function loadMonitorToday() {
    const box = $("#mw-today"); if (!box) return;
    let t; try { t = await bridge.call("monitorToday", {}); } catch { t = null; }
    const b = $("#mw-today"); if (!b) return;
    if (!t || !(t.apps || []).length) { mwSetToday(b, ui.monitor && monState() !== "off" ? `<div class="mw-today empty"><b>Today on this Mac</b><span>Barry Monitor is recording on this Mac. Your day will show up here as you work.</span></div>` : ""); return; }
    const max = Math.max(...t.apps.map(a => a.minutes), 1);
    const fm = m => m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
    mwSetToday(b, `<div class="mw-today"><div class="mwt-h"><b>Today on this Mac</b><span>${fm(t.minutes)} active · ${t.events} activities · from Barry Monitor</span></div>
      ${t.apps.map(a => `<div class="mwt-row"><span>${esc(a.name)}</span><i style="--w:${Math.round(a.minutes / max * 100)}%"></i><em>${fm(a.minutes)}</em></div>`).join("")}</div>`);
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
      <button class="sso-btn" data-action="${prefix}-provider" data-p="google"><img src="assets/logos/google.png" alt="">Continue with Google</button>
      <button class="sso-btn" data-action="${prefix}-provider" data-p="microsoft"><img src="assets/logos/microsoft.svg" alt="">Continue with Microsoft</button>
      <button class="sso-btn alt" data-action="${prefix === "ob" ? "ob-sso-start" : "mon-sso-start"}">${icon("key")}Continue with SSO<small>Okta, Entra ID and more</small></button></div>`;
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

  // ───────────────────────── Onboarding (first launch): sign in, who you are, then Barry Monitor.
  // One card: the step on the left, a live preview of Barry on the right, progress dots below.
  const OB_STEPS = [["signin", "Sign in"], ["profile", "About you"], ["department", "Your team"], ["experience", "AI experience"], ["monitor", "Barry Monitor"], ["permissions", "Permissions"], ["done", "Ready"]];
  // Job functions: always all of them, as stable keys, so analytics can group people the same way in every company.
  const JOB_FUNCTIONS = [["leadership", "Leadership", "flag"], ["operations", "Operations", "settings"], ["it", "IT", "display"], ["engineering", "Engineering", "code"], ["data", "Data", "chart"], ["marketing", "Marketing", "megaphone"],
    ["sales", "Sales", "target"], ["customer_success", "Customer success", "heart"], ["hr", "HR", "users"], ["finance", "Finance", "dollar"], ["legal", "Legal", "scale"], ["other", "Other", "more"]];
  const jobFunctionLabel = k => (JOB_FUNCTIONS.find(x => x[0] === k) || [])[1] || "";
  // The company's own department that matches a job function, if it has one (e.g. "Customer success" → "Customer Service").
  const matchDept = (deps, k) => { const l = jobFunctionLabel(k).toLowerCase(), w = l.split(" ")[0]; return k && k !== "other" ? (deps || []).find(d => d.name.toLowerCase() === l) || (deps || []).find(d => d.name.toLowerCase().startsWith(w)) : null; };
  const deptIcon = n => { const s = String(n || "").toLowerCase();
    return !s ? "building" : /lead|exec|manag|board|founder|c-suite/.test(s) ? "flag" : /financ|accounting|payroll|procure|treasur/.test(s) ? "dollar" : /oper|logist|supply|facilit/.test(s) ? "settings"
      : /^it$|^it |tech|helpdesk|infra|security/.test(s) ? "display" : /engin|develop|product/.test(s) ? "code" : /data|analyt|insight|^bi$/.test(s) ? "chart" : /market|brand|comms/.test(s) ? "megaphone"
      : /sales|business dev|account manag/.test(s) ? "target" : /customer|support|service|success/.test(s) ? "heart" : /^hr$|human|people|talent|recruit/.test(s) ? "users" : /legal|complian|risk/.test(s) ? "scale" : "building"; };
  const OB_AI = [["new", "I'm new to AI", "sprout"], ["tried", "I've tried AI tools a few times", "sparkles"], ["regular", "I use AI tools regularly at work", "briefcase"], ["build", "I build with AI (agents, workflows, APIs)", "wrench"]];
  // First things to ask Barry, by team (used in the preview and on the last step).
  const TEAM_TRIES = {
    flag: ["Summarise this week across my teams", "Draft a board update from these notes", "What's slowing our biggest process down?"],
    settings: ["Map our order-to-delivery process", "Find steps an agent could take over", "Turn this checklist into an SOP"],
    display: ["Triage this week's IT tickets", "Write a how-to for resetting MFA", "Which tools does my team use most?"],
    code: ["Explain this stack trace", "Review this pull request description", "Outline a design doc for this feature"],
    chart: ["Chart this CSV by month", "Write SQL for weekly active users", "Explain this dashboard to a manager"],
    megaphone: ["Write a launch email for this feature", "Summarise our last campaign's results", "Draft three LinkedIn posts from this blog"],
    target: ["Prep me for my next customer call", "Draft a follow-up after a demo", "Summarise my open deals"],
    heart: ["Draft a reply to this upset customer", "Summarise this week's support themes", "Turn this ticket into a help article"],
    users: ["Draft a job description for an analyst", "Summarise this policy for new starters", "Plan a 30-day onboarding"],
    dollar: ["Map my invoice approval process", "Explain this variance in plain words", "Draft a payment reminder"],
    scale: ["Summarise this contract's key terms", "List the risks in this NDA", "Draft a reply to this legal query"],
    building: ["Summarise what I worked on today", "Map a process I do every week", "Draft a reply to my latest email"]
  };
  const triesFor = dept => TEAM_TRIES[deptIcon(dept)];
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function startOnboarding() { closeModal(); ui.ob = { step: "signin", p: Object.assign({}, S.profile) }; renderOnboarding(); obLoadProfile(); }
  function obGo(step) { ui.ob = Object.assign({}, ui.ob, { step, error: "" }); renderOnboarding(); if (step === "profile") obLoadProfile(); }
  function obNext() {
    const i = OB_STEPS.findIndex(x => x[0] === ui.ob.step);
    if (ui.ob.step === "experience") obSendProfile();
    obGo(OB_STEPS[Math.min(i + 1, OB_STEPS.length - 1)][0]);
  }
  function obBack() { const i = OB_STEPS.findIndex(x => x[0] === ui.ob.step); obGo(OB_STEPS[Math.max(0, i - 1)][0]); }
  function obStatusChanged() {
    if (!ui.ob) return;
    const sso = (ui.monitor && ui.monitor.sso) || {};
    if (ui.ob.step === "signin") { if (sso.state === "completed") { ui.ob.signedIn = true; obGo("profile"); } else renderOnboarding(); }
    else if (ui.ob.step === "permissions" || ui.ob.step === "done") renderOnboarding();
  }
  // Names and the company's departments from the Barry server (after sign-in), without overwriting what was typed.
  async function obLoadProfile() {
    let r; try { r = await bridge.call("monitorProfileGet", {}); } catch { r = null; }
    if (!ui.ob || !r) return;
    const sp = r.profile || {}, p = ui.ob.p;
    ui.ob.server = sp; ui.ob.departments = (r.departments || []).filter(d => d && d.name);
    for (const k of ["firstName", "lastName", "position"]) if (!p[k] && sp[k]) p[k] = sp[k];
    if (!p.department && sp.departmentId) { const d = ui.ob.departments.find(x => String(x.id) === String(sp.departmentId)); if (d) { p.department = d.name; p.departmentId = d.id; } }
    if (!p.jobFunction && p.department) { const f = JOB_FUNCTIONS.find(([k]) => k !== "other" && matchDept([{ name: p.department }], k)); if (f) p.jobFunction = f[0]; }
    const typing = $("#onboard") && $("#onboard").contains(document.activeElement) && document.activeElement.matches("input, textarea");
    if (!typing && ["profile", "department"].includes(ui.ob.step)) renderOnboarding();
  }
  function obKeep(patch) { Object.assign(ui.ob.p, patch); S.profile = Object.assign({}, S.profile, patch); save(); }
  function obSendProfile() {
    const p = ui.ob.p, sp = ui.ob.server || {};
    bridge.call("monitorProfileSave", { profile: { firstName: p.firstName || "", lastName: p.lastName || "", departmentId: p.departmentId || "", department: p.department || "", position: p.position || "", roleDescription: sp.roleDescription || "",
      jobFunction: p.jobFunction || "", jobFunctionOther: p.jobFunctionOther || "", aiExperience: p.aiExperience || "" } }).catch(() => {});
  }
  // Google, Microsoft and company SSO need the company code first: the Barry server uses it to find the company.
  async function obEnsureCompany() {
    const m = ui.monitor || {};
    if ((m.orgCode || ui.ob.orgSet) && !ui.ob.editOrg) return true;
    const inp = $('#onboard [data-ob="org"]'), org = inp ? inp.value.trim() : (ui.ob.org || "");
    ui.ob.org = org;
    if (!UUID_RE.test(org)) { ui.ob.error = org ? "The company code looks like xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx." : "Add the company code from your Barry admin first."; renderOnboarding(); return false; }
    try { const r = await bridge.call("monitorSetup", { orgCode: org, username: m.username || "", hubUrl: m.hubUrl || "" }); if (r && typeof r === "object") ui.monitor = r; } catch {}
    ui.ob.orgSet = true; ui.ob.editOrg = false; ui.ob.noCompany = false; ui.ob.error = ""; return true;
  }
  function obPreview(step) {
    const p = ui.ob.p || {}, m = ui.monitor || {};
    const chat = (lines, named = true) => `<div class="obp-chat"><h3><b>${named && p.firstName ? `Hi ${esc(p.firstName)}.` : "Welcome to Barry."}</b> <span>What should we work on?</span></h3>
      <div class="obp-comp"><span>Ask anything, @ for context</span><i>${icon("plus")}</i></div>
      ${lines ? `<div class="obp-sug">${lines.map(l => `<div>${icon("sparkles")}<span>${esc(l)}</span></div>`).join("")}</div>` : `<div class="obp-skel"><i></i><i></i><i></i></div>`}</div>`;
    if (step === "profile") {
      const full = [p.firstName, p.lastName].filter(Boolean).join(" ");
      return `<div class="obp-app"><div class="obp-side"><div class="obp-logo">Barry<i>.</i></div><i></i><i></i><i></i><i class="s"></i><i class="s"></i>
        <div class="obp-me"><span class="obp-av" id="obp-av">${esc((p.firstName || "·").charAt(0).toUpperCase())}</span><b id="obp-name">${esc(full || "Your name")}</b></div></div><div class="obp-pane"></div></div>`;
    }
    if (step === "monitor" || step === "permissions") {
      const rows = [["Google Chrome", 96], ["Microsoft Excel", 52], ["Slack", 31], ["Outlook", 22]];
      return `<div class="obp-mon"><div class="obp-mon-h"><b>Today on this Mac</b><span>3h 21m active</span></div>${rows.map(([n, v]) => `<div class="obp-row"><span>${n}</span><i style="--w:${v}%"></i></div>`).join("")}
        <p>${icon("check")}Never what you type, your screen or your clipboard</p></div>`;
    }
    if (step === "signin") return chat(null, false);
    const fn = p.jobFunction && p.jobFunction !== "other" ? jobFunctionLabel(p.jobFunction) : p.department;
    if (step === "department") return chat(p.jobFunction ? triesFor(fn) : null);
    if (step === "experience") return chat(p.aiExperience ? triesFor(fn) : null);
    return chat(triesFor(fn));
  }
  function obStepHTML() {
    const ob = ui.ob, m = ui.monitor || {}, sso = m.sso || {}, p = ob.p;
    const head = (title, sub) => `<h1 class="ob-title">${title}</h1>${sub ? `<p class="ob-sub">${sub}</p>` : ""}`;
    const err = ob.error ? `<p class="ob-err">${esc(ob.error)}</p>` : "";
    switch (ob.step) {
      case "signin": {
        if (m.signedIn || ob.signedIn) return { body: head("You're signed in", `Barry links your work to <b>${esc(m.ssoUser || "your work account")}</b>.`), next: "Continue", back: false };
        if (ob.ssoStarting) return { body: head("Sign in", "") + `<div class="sso-wait"><span class="spinner"></span><p>Connecting to your company's sign-in…</p></div>`, back: false };
        if (sso.state === "pending" && sso.provider) return { body: head("Continue in your browser", `We opened ${providerName(sso.provider)} sign-in in your browser. Choose your work account, then come back here.`)
          + `<div class="sso-wait"><span class="spinner"></span><p>Waiting for ${providerName(sso.provider)}…</p></div>`, skip: "Cancel", skipAction: "ob-sso-cancel", back: false };
        if (sso.state === "pending") {
          const uri = sso.verificationUriComplete || sso.verificationUri || "";
          return { body: head("Finish signing in in your browser", `We opened your company's sign-in page. Sign in with your work account${sso.userCode ? " and enter this code if it asks for one" : ""}.`)
            + `${sso.userCode ? `<div class="sso-code">${esc(sso.userCode)}<button class="btn sm ghost" data-action="copy-text" data-text="${esc(sso.userCode)}">${icon("copy")}Copy</button></div>` : ""}
            <div class="sso-wait"><span class="spinner"></span><p>Waiting for you to sign in…</p>${uri ? `<button class="linkish" data-action="open-url" data-url="${esc(uri)}">Open the page again</button>` : ""}</div>`, skip: "Cancel", skipAction: "ob-sso-cancel", back: false };
        }
        const provisioned = m.configSource === "company install" && m.orgCode, known = m.orgCode || ob.orgSet;
        return { body: head("Welcome to Barry<i>.</i>", "Sign in with your work account to get started.")
          + ((provisioned || known) && !ob.editOrg ? `<div class="ob-card">${icon("check")}<div><b>${esc(m.orgName || "Your company")}</b><span>${provisioned ? "Set up by your IT team" : `Company code ${esc(m.orgCodeShort || String(ob.org || m.orgCode || "").slice(0, 8))}`}</span></div>${provisioned ? "" : `<button class="linkish ob-card-change" data-action="ob-org-change">Change</button>`}</div>`
            : `<div class="field"><label>Company code</label><div class="ob-code-row"><input class="input mono" data-ob="org" value="${esc(ob.org || "")}" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" autocomplete="off" autofocus><button class="btn primary" data-action="ob-org-continue">Continue</button></div><small class="ob-hint">From your Barry admin. Links you to your company's Barry workspace. Press Return to continue.</small></div>`)
          + err + (sso.state === "failed" ? `<p class="ob-err">${esc(sso.message || "Sign-in didn't complete.")}</p>` : "") + signInChoices("ob"),
          skip: "Continue without a company account", skipAction: "ob-no-company", back: false };
      }
      case "profile": {
        // Names come from the company's SSO when it shares them; people only type what it doesn't.
        const sp = ob.server || {}, fromSso = !!(sp.firstName || sp.lastName), signed = !!(m.signedIn || ob.signedIn);
        return { body: head(fromSso ? "Is this you?" : "Tell us about yourself",
            fromSso ? "We filled this in from your work account. Fix anything that's wrong, and add your job title if you like."
              : (signed ? "Your company's sign-in didn't include these, so add them here." : "A few details so Barry fits your work.") + " You can change them any time in Settings.") + `
          <div class="field"><label>First name</label><input class="input" data-prof="firstName" value="${esc(p.firstName || "")}" autocomplete="given-name" autofocus></div>
          <div class="field"><label>Last name</label><input class="input" data-prof="lastName" value="${esc(p.lastName || "")}" autocomplete="family-name"></div>
          <div class="field"><label>Job title <small>Optional</small></label><input class="input" data-prof="position" value="${esc(p.position || "")}" placeholder="e.g. Accounts payable lead" autocomplete="organization-title"></div>${err}`,
          next: "Continue", nextAction: "ob-profile-save" };
      }
      case "department": {
        // Always all twelve job functions, the same ones the admin picks from on the website. A pick is linked to
        // the company's own team with that name (set up by the admin), so analytics line up everywhere.
        const other = p.jobFunction === "other";
        const otherField = other ? `<div class="field"><label>Your team</label><input class="input" data-ob="dept-other" value="${esc(p.jobFunctionOther || "")}" placeholder="e.g. Procurement" autofocus></div>` : "";
        const ready = other ? !!(ob.otherText || p.jobFunctionOther) : !!p.jobFunction;
        const tiles = JOB_FUNCTIONS.map(([k, label, ic]) => `<button class="ob-dept ${p.jobFunction === k ? "on" : ""}" role="radio" aria-checked="${p.jobFunction === k}" data-action="ob-dept" data-k="${k}">${icon(ic)}<span>${esc(label)}</span></button>`).join("");
        return { body: head("Which team are you in?", "Barry tailors its suggestions to your team, and only shows team results for groups of 10 or more. You can change it any time in Settings.") + `
          <div class="ob-depts" role="radiogroup" aria-label="Team">${tiles}</div>${otherField}${err}`,
          next: "Continue", nextAction: "ob-dept-save", disabled: !ready, skip: "Skip for now" };
      }
      case "experience": return { body: head("How familiar are you with AI?", "Barry adjusts how it explains things to you.") + `
          <div class="ob-exp" role="radiogroup" aria-label="AI experience">${OB_AI.map(([k, label, ic]) => `<button class="ob-expo ${p.aiExperience === k ? "on" : ""}" role="radio" aria-checked="${p.aiExperience === k}" data-action="ob-exp" data-k="${k}"><i class="ob-radio"></i><span>${esc(label)}</span>${icon(ic)}</button>`).join("")}</div>`,
        next: "Continue", disabled: !p.aiExperience, skip: "Skip for now" };
      case "monitor": return { body: head("Barry Monitor comes with Barry", "It records how your work happens so Barry can show where your time goes, map your processes and find work an agent could take over.") + `
          <div class="mon-two"><div><b>Records</b><ul><li>Which app is in front, and for how long</li><li>The address of the page in your browser</li><li>Window titles, if your company allows it</li><li>Idle, screen lock and meetings</li></ul></div>
            <div><b>Never records</b><ul><li>What you type</li><li>Your screen or screenshots</li><li>Your clipboard</li><li>File or page contents</li></ul></div></div>
          <p class="ob-note">${ob.noCompany ? "It keeps your activity on this Mac. If you connect a company later, its privacy rules apply." : "Your company's privacy rules apply."} You can pause it any time from the Barry icon in the menu bar.</p>`, next: "Continue" };
      case "permissions": return { body: head("Two quick permissions", "Both are optional. Barry Monitor works without them, with a little less detail.") + `
          <div class="ob-perm"><span class="ob-pi">${icon("expand")}</span><div><b>Window titles</b><span>${(m.policy || {}).titlesHidden ? "Your company hides window titles, so this isn't needed." : "Lets Barry see which document or page you're in. macOS calls this Accessibility."}</span></div>${m.accessibility ? `<span class="badge ok">${icon("check")}Allowed</span>` : `<button class="btn sm" data-action="monitor-allow-ax">Allow</button>`}</div>
          <div class="ob-perm"><span class="ob-pi">${icon("globe")}</span><div><b>Browser addresses</b><span>The first time you use Safari, Chrome, Edge, Brave or Arc, macOS asks whether Barry may read the page address. Choose OK.</span></div></div>
          <div class="ob-perm"><span class="ob-pi">${icon("refresh")}</span><div><b>Open at login</b><span>Barry starts when you log in, so the monitor is always on. You'll see a short macOS notice about it.</span></div><span class="badge ok">${icon("check")}On</span></div>`, next: "Continue" };
      case "done": {
        const st = m.state, [, label] = MON_LABEL[st] || ["", st || ""];
        return { body: head(`You're all set${p.firstName ? `, ${esc(p.firstName)}` : ""}`, "A few things to try first:") + `
          <div class="ob-tries">${triesFor(p.jobFunction && p.jobFunction !== "other" ? jobFunctionLabel(p.jobFunction) : p.department).map(t => `<button class="ob-try" data-action="ob-finish" data-text="${esc(t)}">${esc(t)}${icon("arrowUp")}</button>`).join("")}</div>
          <div class="ob-summary">${m.orgCode || m.orgName || ob.orgSet ? `<div>${icon("check")}<span>Barry Monitor · <b>${esc(label || "Starting")}</b>${m.orgName ? ` for ${esc(m.orgName)}` : ""}</span></div>` : `<div>${icon("check")}<span>Barry Monitor · <b>Recording on this Mac</b>. Nothing is sent until you connect a company in Settings.</span></div>`}
            ${m.signedIn ? `<div>${icon("check")}<span>Signed in as <b>${esc(m.ssoUser)}</b></span></div>` : ""}</div>`,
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
    el.innerHTML = `<div class="ob-card2"><div class="ob-form">
        <div class="ob-top">${v.back !== false && i > 0 ? `<button class="ob-backlink" data-action="ob-back">${icon("chevronLeft")}Back</button>` : ""}</div>
        <div class="ob-step" data-step="${ui.ob.step}">${v.body}
          <div class="ob-actions">${v.next ? `<button class="btn primary ob-cta" data-action="${v.nextAction || "ob-next"}" ${v.disabled ? "disabled" : ""}>${esc(v.next)}</button>` : ""}${v.skip ? `<button class="ob-skiplink" data-action="${v.skipAction || "ob-next"}">${esc(v.skip)}</button>` : ""}</div></div></div>
        <aside class="ob-prev" aria-hidden="true">${obPreview(ui.ob.step)}</aside></div>
      <div class="ob-dots" aria-label="Step ${i + 1} of ${OB_STEPS.length}">${OB_STEPS.map((_, j) => `<i class="${j === i ? "on" : j < i ? "done" : ""}"></i>`).join("")}</div>`;
    // Live preview: the name card follows what's typed.
    el.querySelectorAll("[data-prof]").forEach(inp => inp.addEventListener("input", () => {
      const f = ($('#onboard [data-prof="firstName"]') || {}).value.trim(), l = ($('#onboard [data-prof="lastName"]') || {}).value.trim();
      ui.ob.p.firstName = f; ui.ob.p.lastName = l;
      const n = $("#obp-name"), a = $("#obp-av"); if (n) n.textContent = [f, l].filter(Boolean).join(" ") || "Your name"; if (a) a.textContent = (f || "·").charAt(0).toUpperCase();
    }));
    const pos = el.querySelector('[data-ob="position"]'); if (pos) pos.addEventListener("input", () => { ui.ob.p.position = pos.value.trim(); });
    const oth = el.querySelector('[data-ob="dept-other"]'); if (oth) oth.addEventListener("input", () => { ui.ob.otherText = oth.value.trim(); const c = el.querySelector(".ob-cta"); if (c) c.disabled = !ui.ob.otherText; });
    const f = el.querySelector("[autofocus]"); if (f) setTimeout(() => f.focus(), 40);
  }
  async function finishOnboarding(text) {
    S.onboarded = true; S.monitorIntroSeen = true; save();
    bridge.call("monitorOnboarded", {});
    ui.ob = null; renderOnboarding();
    if (text) { ui.view = "chat"; ui.chatId = null; render(); sendMain(text); } else render(); // greeting now uses their name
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
  // ───────────────────────── Settings: a tabbed window, one category per tab
  const SET_TABS = [
    ["general", "General", "settings", "Defaults for new chats"],
    ["profile", "Profile", "users", "Your name, team and AI experience"],
    ["integrations", "Integrations", "plug", "ConnectWise, Barry Feed and connectors"],
    ["monitor", "Barry Monitor", "pulse", "Records how your work happens, never what you type"],
    ["meetings", "Meetings", "mic", "Calendar, recording prompts and voice memory"],
    ["privacy", "Privacy & data", "key", "What's stored and where"],
    ["about", "About", "info", "Version and setup"]
  ];
  // Where an older deep link lands: openSettings("feed") opens the Integrations tab, and so on.
  const SET_FOCUS = { feed: "integrations", connectwise: "integrations", monitor: "monitor", keys: "general", models: "general", profile: "profile" };
  async function loadMeetPrefs() { try { ui.meetPrefs = await bridge.call("calendarStatus", {}); if (ui.meetPrefs && ui.meetPrefs.status) { ui.cal = ui.cal || { events: [], at: 0 }; ui.cal.status = ui.meetPrefs.status; } } catch {} }
  async function openSettings(focus) {
    if (hasService("meetings")) { await loadMeetPrefs(); loadCalendar(true).then(() => { if ($("#layer .set-win") && ui.setTab === "meetings") renderSettings(); }); }
    if (focus) ui.setTab = SET_FOCUS[focus] || (SET_TABS.some(t => t[0] === focus) ? focus : "general");
    if (!ui.setTab || !SET_TABS.some(t => t[0] === ui.setTab)) ui.setTab = "general";
    try { ui.keys = (await bridge.call("keysStatus")) || {}; } catch {}
    try { ui.cwStatus = (await bridge.call("cwStatus")) || {}; } catch {}
    renderSettings();
    if (focus === "feed") setTimeout(() => { const i = $('[data-feed="url"]'); if (i) i.focus(); }, 60);
  }
  function setSection(title, sub, body) { return `<section class="set-sec"><div class="set-sec-h"><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ""}</div>${body}</section>`; }
  function settingsPane(tab) {
    const src = p => ((ui.keys || {}).sources || {})[p];
    switch (tab) {
      case "general": return setSection("Appearance", "", `<div class="set-block"><div class="set-line"><div><b>Theme</b><span>Auto follows your Mac's Light or Dark setting.</span></div>
          <div class="theme-seg" role="radiogroup" aria-label="Theme">${[["light", "Light", "sun"], ["dark", "Dark", "moon"], ["auto", "Auto", "contrast"]].map(([v, l, ic]) => `<button class="${(S.settings.theme || "light") === v ? "on" : ""}" role="radio" aria-checked="${(S.settings.theme || "light") === v}" data-action="set-theme" data-v="${v}">${icon(ic)}${l}</button>`).join("")}</div></div></div>`)
        + setSection("Leaving or changing role?", "", `<div class="set-block"><div class="set-line"><div><b>Hand over your work</b><span>Pass your agents, meeting notes, documents and open commitments to a colleague, so they can pick up where you left off. You choose what goes.</span></div><button class="btn sm" data-action="handover-open">${icon("share")}Hand over…</button></div></div>`)
        + setSection("New chats", "What a new chat starts with.", `
          <div class="set-block"><div class="set-line"><div><b>Default model</b><span>Used for every new chat. You can still switch in the chat.</span></div>
            <select class="select" data-input="default-model">${modelOptions(`${S.settings.defaultModel.provider}|${S.settings.defaultModel.id}`, false)}</select></div></div>`)
        + setSection("AI models", "Your company chooses the AI models and pays for them. Your Barry admin manages them in the Barry dashboard, so there's nothing to set up here.", `<div class="set-block">${[["anthropic", "Claude (Anthropic)"], ["openai", "OpenAI"], ...(hasService("meetings") ? [["elevenlabs", "Meeting transcription (ElevenLabs)"]] : [])].map(([p, l]) => `<div class="set-line"><div><b>${l}</b></div>${src(p) ? '<span class="badge ok">Ready</span>' : '<span class="badge">Not set up</span>'}</div>`).join("")}
          <div class="set-line"><div><b>Barry Ember</b><span>${ui.barryLive ? "Answers from your company's own model." : "Runs on Barry's built-in engine."}</span></div><span class="badge ok">${ui.barryLive ? "Company model" : "Built in"}</span></div></div>`)
        + setSection("Keyboard", "", `<div class="set-block set-keys">${[["New chat", "⌘ N"], ["Search chats and agents", "⌘ K"], ["Settings", "⌘ ,"]].map(([l, k]) => `<div class="set-line"><span>${l}</span><kbd>${k}</kbd></div>`).join("")}</div>`);
      case "profile": {
        const p = S.profile || {}, other = p.jobFunction === "other";
        return setSection("About you", "Barry uses this to fit examples and suggestions to your work. It's shared with your company's Barry admins and groups your team's insights.", `
          <div class="set-block"><div class="cw-grid">
            <div class="field"><label>First name</label><input class="input" data-prof-set="firstName" value="${esc(p.firstName || "")}" autocomplete="given-name"></div>
            <div class="field"><label>Last name</label><input class="input" data-prof-set="lastName" value="${esc(p.lastName || "")}" autocomplete="family-name"></div>
            <div class="field"><label>Job function</label><select class="select" data-prof-set="jobFunction"><option value="">Not set</option>${JOB_FUNCTIONS.map(([k, l]) => `<option value="${k}" ${p.jobFunction === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
            <div class="field ${other ? "" : "hidden"}" data-prof-other><label>Your job function</label><input class="input" data-prof-set="jobFunctionOther" value="${esc(p.jobFunctionOther || "")}" placeholder="e.g. Procurement"></div>
            <div class="field"><label>Job title</label><input class="input" data-prof-set="position" value="${esc(p.position || "")}" placeholder="e.g. Accounts payable lead" autocomplete="organization-title"></div>
            <div class="field"><label>Experience with AI</label><select class="select" data-prof-set="aiExperience"><option value="">Not set</option>${OB_AI.map(([k, l]) => `<option value="${k}" ${p.aiExperience === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></div>
          </div><div class="set-row"><button class="btn primary" data-action="profile-save">Save</button><span class="test-out" data-test-out="profile" style="align-self:center"></span></div></div>`)
          + setSection("First-run setup", "", `<div class="set-block"><div class="set-line"><div><b>Run setup again</b><span>Sign in, your details and Barry Monitor, step by step.</span></div><button class="btn" data-action="ob-restart">Run setup</button></div></div>`);
      }
      case "integrations": {
        const cw = ui.cwStatus || {}, cwOn = isConnected("connectwise");
        return setSection("Business tools", "Barry talks to these directly from your Mac.", `
          <div class="set-block"><div class="top"><span class="logo lg"><img src="assets/logos/connectwise.svg" alt=""></span><b>ConnectWise PSA</b>${cwOn ? '<span class="badge ok">Connected</span>' : cw.configured ? '<span class="badge wait">Keys saved</span>' : '<span class="badge">Not connected</span>'}</div>
            <p>Tickets, notes, companies and configurations from your ConnectWise PSA, using an API member's keys.</p>
            <div class="set-row"><button class="btn" data-action="cw-edit">${cwOn || cw.configured ? "Change keys" : "Set up ConnectWise"}</button></div></div>`)
          + setSection("Barry Feed", "Your Barry sensor data in My Work.", `<div class="set-block" id="set-feed"><div class="top"><span class="logo lg barry" style="background:var(--indigo);border-color:var(--indigo)">${icon("pulse")}</span><b>Barry Feed</b>${S.feed.snapshot && S.feed.snapshot.source === "live" ? '<span class="badge ok">Connected</span>' : S.feed.url ? '<span class="badge wait">Not synced</span>' : '<span class="badge">Not connected</span>'}</div>
          <p>Paste the Barry Feed (MCP) address and your personal access token.</p>
          <div class="field"><label>Feed address</label><input class="input" data-feed="url" value="${esc(S.feed.url)}" placeholder="https://feed.barry.ai/mcp"></div>
          <div class="field"><label>Access token ${ui.keys.feed ? `<span class="badge ok">Saved ${esc(ui.keys.feed)}</span>` : ""}</label><input class="input" type="password" data-key-input="feed" placeholder="${ui.keys.feed ? "Paste a new token to replace it" : "Personal access token"}" autocomplete="off"></div>
          <div class="set-row"><button class="btn" data-action="save-feed">Save & sync</button>${S.feed.employeeName ? `<span class="test-out" style="align-self:center">Showing: ${esc(S.feed.employeeName)} · <a data-action="feed-reset-person" style="cursor:pointer;text-decoration:underline">change</a></span>` : ""}</div></div>`)
          + setSection("Everything else", "", `<div class="set-block"><div class="set-line"><div><b>Connectors</b><span>Gmail, Google Drive, Outlook, Notion, Salesforce and more.</span></div><button class="btn" data-action="set-open-connectors">Open Connectors</button></div></div>`);
      }
      case "monitor": return monitorBlock(); // the block has its own title and explanation
      case "meetings": {
        const c = ui.cal || {}, pr = ui.meetPrefs || { calendarPrompt: true, callPrompt: true };
        const sw = (on, action, k, dis) => `<button class="sw ${on ? "on" : ""}" role="switch" aria-checked="${!!on}" data-action="${action}" data-k="${k || ""}" ${dis ? "disabled" : ""}><i></i></button>`;
        const calLine = c.status === "granted" ? `<span class="badge ok">Connected</span>` : c.status === "denied" || c.status === "restricted" ? `<button class="btn sm" data-action="cal-settings">Open System Settings</button>` : `<button class="btn sm primary" data-action="cal-connect">Connect</button>`;
        return setSection("Calendar", "Barry reads your Mac's calendar: the Google, Outlook and iCloud accounts in System Settings › Internet Accounts. Nothing from it is stored or sent.", `<div class="set-block">
            <div class="set-line"><div><b>Calendar access</b><span>${c.status === "granted" ? `${(c.events || []).length} meetings in the next two days.` : "Shows upcoming meetings in Meetings and names speakers from the invite."}</span></div>${calLine}</div>
            <div class="set-line"><div><b>Offer to record calendar meetings</b><span>A minute before a meeting with other people starts, the Barry pill asks if you want to record it.</span></div>${sw(pr.calendarPrompt, "mt-pref", "calendarPrompt", c.status !== "granted")}</div>
            <div class="set-line"><div><b>Offer to record calls</b><span>When Zoom, Teams, Webex, FaceTime, Slack or Meet in your browser starts using the microphone. Barry never records on its own.</span></div>${sw(pr.callPrompt, "mt-pref", "callPrompt")}</div></div>`)
          + setSection("Language", "Barry handles meetings in any language, including ones that switch between languages.", `<div class="set-block">
            <div class="set-line"><div><b>Meetings are held in</b><span>Auto-detect works for most meetings, including mixed ones. Choose a language if one is often misheard.</span></div><select class="select sm" data-input="meet-lang">${langOptions(S.meetLang || "auto", [["auto", "Auto-detect"]])}</select></div>
            <div class="set-line"><div><b>Write reports in</b><span>The report, action items and tags. The transcript stays as it was said.</span></div><select class="select sm" data-input="report-lang">${langOptions(S.reportLang || "same", [["same", "The meeting's language"]])}</select></div></div>`)
          + setSection("Voice memory", "Barry recognises people by their voice and names them in your meetings.", `<div class="set-block">
            ${voiceCompanyOn() ? `<div class="set-line"><div><b>Remember voices</b><span>${S.voiceConsent ? `On since ${esc(new Date(S.voiceConsent.at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }))}. Voice samples stay on this Mac and go to ElevenLabs only with a meeting's audio.` : "Off. Names you give speakers are kept for that meeting only."}</span></div>${sw(!!S.voiceConsent, "voice-toggle")}</div>`
              : `<div class="set-line"><div><b>Turned off by your company</b><span>Your Barry admin switched voice memory off. Speaker names are kept per meeting only.</span></div><span class="badge">Off</span></div>`}
            ${voiceMapHTML()}
            <div class="set-line"><div><b>Forget all voices</b><span>Deletes every voice sample from this Mac. Names and transcripts stay.</span></div><button class="btn danger sm" data-action="voice-forget-all">${icon("trash")}Forget all</button></div></div>`);
      }
      case "privacy": return setSection("Where your data lives", "", `<div class="set-block"><p class="set-p">Chats and agents are saved on this Mac in <code>~/Library/Application Support/Barry</code>. API keys are stored in the macOS Keychain and only used by the native app to call the provider. Meeting recordings and voice samples stay on this Mac too (they go to ElevenLabs only to transcribe a meeting); manage voice memory in <button class="linkish" data-action="set-tab" data-tab="meetings">Settings › Meetings</button>.</p></div>`)
        + setSection("Delete", "These can't be undone.", `<div class="set-block"><div class="set-line"><div><b>Delete all chats</b><span>Removes every chat on this Mac. Agents and settings stay.</span></div><button class="btn danger" data-action="delete-all-chats">${icon("trash")}Delete all chats</button></div>
          <div class="set-line"><div><b>Reset my account</b><span>Signs you out, deletes everything Barry saved on this Mac and starts setup again. API keys stay.</span></div><button class="btn danger" data-action="reset-account">${icon("refresh")}Reset account</button></div></div>`);
      case "about": return setSection("Barry", "", `<div class="set-block"><div class="set-line"><div><b>Version</b><span>The Barry app on this Mac.</span></div><span class="mono">${esc((window.__BARRY_ENV__ || {}).version || "preview")}</span></div>
          <div class="set-line"><div><b>Voice</b><span>Calls with Barry use ElevenLabs.</span></div><span class="badge">ElevenLabs</span></div></div>`)
        + setSection("Your company's services", "Set by your Barry admin. The app shows only these.", `<div class="set-block">${[["app", "Barry app and AI models"], ["voice", "Talk to Barry (Voice Agent)"], ["meetings", "Barry Meetings"], ["rl", "RL environments and Agents"], ["shield", "Barry Shield"], ["monitor", "Barry Monitor"]].map(([k, l]) => `<div class="set-line"><span>${l}</span>${hasService(k) ? `<span class="badge ok">On</span>` : `<span class="badge">Off</span>`}</div>`).join("")}</div>`);
    }
    return "";
  }
  // Settings stays open while you move between tabs: only the panel, the title and the selected tab change.
  // The window itself is built once (no flash or opening animation on every tab or save).
  function renderSettings() {
    const tab = ui.setTab || "general", t = SET_TABS.find(x => x[0] === tab) || SET_TABS[0];
    const win = $("#layer .set-win");
    if (win) {
      win.querySelectorAll(".set-tab").forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
      win.querySelector(".set-main-h h2").textContent = t[1];
      win.querySelector(".set-main-h p").textContent = t[3];
      const pane = win.querySelector(".set-pane"), same = pane.dataset.tab === tab, top = pane.scrollTop;
      pane.innerHTML = settingsPane(tab); pane.dataset.tab = tab; pane.scrollTop = same ? top : 0;
    } else {
      modal(`<div class="set-win"><nav class="set-nav" role="tablist" aria-label="Settings"><div class="set-nav-h">Settings</div>
          ${SET_TABS.map(([k, l, ic]) => `<button class="set-tab ${k === tab ? "on" : ""}" role="tab" aria-selected="${k === tab}" data-action="set-tab" data-tab="${k}">${icon(ic)}<span>${l}</span></button>`).join("")}</nav>
        <div class="set-main"><div class="set-main-h"><div><h2>${t[1]}</h2><p>${t[3]}</p></div><button class="icon-btn" data-action="close-modal" aria-label="Close settings">${icon("x")}</button></div>
          <div class="set-pane" role="tabpanel" data-tab="${tab}">${settingsPane(tab)}</div></div></div>`, "settings-modal");
    }
    const jf = $('#layer [data-prof-set="jobFunction"]'); if (jf) jf.addEventListener("change", () => { const o = $("#layer [data-prof-other]"); if (o) o.classList.toggle("hidden", jf.value !== "other"); });
  }

  async function testProvider(p) {
    const outs = $$(`[data-test-out="${p}"]`);
    outs.forEach(o => { o.className = "test-out"; o.textContent = "Testing…"; });
    if (p === "elevenlabs") { let t; try { t = await bridge.call("meetingToken", {}); } catch (e) { t = { ok: false, message: String(e) }; } outs.forEach(o => { o.className = "test-out " + (t && t.ok ? "ok" : "bad"); o.textContent = t && t.ok ? "✓ Connected. Meetings can be transcribed" : `✗ ${(t && t.message) || "Failed"}`; }); return; }
    const baseURL = p === "barry" ? (($('[data-barry="url"]') || {}).value || S.settings.barryBaseUrl) : undefined;
    let r; try { r = await bridge.call("testProvider", { provider: p, baseURL }); } catch (e) { r = { ok: false, message: String(e) }; }
    outs.forEach(o => {
      o.className = "test-out " + (r && r.ok ? "ok" : "bad");
      o.textContent = r && r.ok ? `✓ Connected — ${r.models.length} models visible` : `✗ ${(r && r.message) || "Failed"}`;
    });
  }

  // ───────────────────────── ⌘K: command palette
  // Search chats, projects, agents and prompts, run actions, or ask Barry straight from here.
  // ↑↓ moves, ↵ opens, ⌘↵ asks Barry, Tab switches the filter, Esc closes. A preview of the
  // highlighted item sits on the right.
  const PAL_SCOPES = [["all", "All"], ["chats", "Chats"], ["meetings", "Meetings"], ["agents", "Agents"], ["projects", "Projects"], ["actions", "Actions"]];
  // Moments: transcript lines that match the words you typed, best first. Works across languages (Unicode words).
  const STOP = new Set("a an the and or of to in on at for with by is are was were be did do does we i you they it this that what when where who how why our my your their about from as".split(" "));
  const words = t => String(t || "").toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").match(/[\p{L}\p{N}]+/gu) || [];
  function meetLines(m) { return (m.segments || []).length ? m.segments.map(x => ({ t: x.start, e: x.end, who: spName(m, x.sp), text: x.text })) : (m.live || []).map(l => ({ t: l.t, e: l.t + 6, who: "", text: l.text })); }
  function findMoments(q, max = 8, loose = false) {
    const qw = words(q).filter(w => !STOP.has(w) && w.length > 1); if (!qw.length) return [];
    const phrase = q.toLowerCase().trim(), out = [];
    for (const m of S.meetings || []) {
      if (m.status !== "ready" && m.status !== "failed") continue;
      const lines = meetLines(m);
      lines.forEach((l, i) => {
        const ctx = [lines[i - 1], l, lines[i + 1]].filter(Boolean).map(x => x.text).join(" "), lw = new Set(words(ctx)), own = new Set(words(l.text));
        const hit = qw.filter(w => lw.has(w) || [...lw].some(x => x.length > 4 && w.length > 4 && (x.startsWith(w.slice(0, 5)) || w.startsWith(x.slice(0, 5))))).length;
        if (!hit || hit / qw.length < (loose ? 0.34 : qw.length > 2 ? 0.6 : 1)) return;
        const score = hit / qw.length + qw.filter(w => own.has(w)).length * 0.2 + (l.text.toLowerCase().includes(phrase) ? 2 : 0);
        out.push({ m, i, l, score });
      });
    }
    out.sort((a, b) => b.score - a.score || (b.m.startedAt || "").localeCompare(a.m.startedAt || ""));
    const seen = new Set(), res = [];   // one moment per meeting minute
    for (const x of out) { const k = `${x.m.id}:${Math.floor(x.l.t / 60)}`; if (seen.has(k)) continue; seen.add(k); res.push(x); if (res.length >= max) break; }
    return res;
  }
  // Ask a question across meetings: the matching excerpts go to Barry, which cites the exact moments.
  function meetAsk(q) {
    const hits = findMoments(q, 24, true), byM = new Map();
    for (const h of hits) { if (!byM.has(h.m.id)) byM.set(h.m.id, { m: h.m, idx: new Set() }); for (const d of [-2, -1, 0, 1, 2]) byM.get(h.m.id).idx.add(h.i + d); }
    let doc = `# Meeting excerpts for: ${q}\nEach line starts with a marker like [[moment:ID@SECONDS]]. When your answer relies on a line, copy its marker right after the sentence, exactly as written, so the user can jump to that moment.\n`;
    for (const { m, idx } of byM.values()) {
      const lines = meetLines(m);
      doc += `\n## ${m.title} · ${new Date(m.startedAt).toLocaleString()}\n${plainNames(m, (m.report || {}).overview || "")}\n`;
      [...idx].filter(i => i >= 0 && i < lines.length).sort((a, b) => a - b).forEach(i => { const l = lines[i]; doc += `[[moment:${m.id}@${Math.round(l.t)}]] ${l.who ? l.who + ": " : ""}${l.text}\n`; });
    }
    // Few exact matches: add the latest reports too, so a question worded differently from what was said still gets answered.
    if (hits.length < 4) {
      const recent = (S.meetings || []).filter(m => m.status === "ready" && m.report && !byM.has(m.id)).sort((a, b) => (b.startedAt || "").localeCompare(a.startedAt || "")).slice(0, 8);
      if (recent.length) doc += `\n# Recent meeting reports (no exact moments)\n` + recent.map(m => { const rp = m.report; const lines = meetLines(m); return `\n## ${m.title} · ${new Date(m.startedAt).toLocaleString()}\n${plainNames(m, rp.overview || "")}\n${(rp.decisions || []).length ? `Decisions: ${rp.decisions.map(d => plainNames(m, d)).join("; ")}\n` : ""}${lines.slice(0, 40).map(l => `[[moment:${m.id}@${Math.round(l.t)}]] ${l.who ? l.who + ": " : ""}${l.text}`).join("\n")}\n`; }).join("");
    }
    if (!byM.size && hits.length < 4 && !(S.meetings || []).some(m => m.status === "ready")) doc += "\nNo meetings matched. Say so, and suggest other words to search for.";
    closeModal(); newChat(); ui.attachments = [{ name: "Meeting excerpts.md", chars: doc.length, text: doc }];
    sendMain(q);
  }
  function meetJump(id, sec) {
    closeModal(); const mt = meetingById(id); if (!mt) { toast("That meeting isn't on this Mac any more"); return; }
    ui.view = "meeting"; ui.meetingId = id; ui.mtLive = false; ui.prepEventId = null; ui.mtTab = "transcript"; render();
    requestAnimationFrame(() => {
      const d = $(".mt-trans"); if (d) d.open = true;
      const rows = $$(".mt-lines .mt-line"); let best = null, bd = Infinity;
      rows.forEach(r => { const b = r.querySelector(".mt-ts"); if (!b) return; const dd = Math.abs(+b.dataset.s - sec); if (dd < bd) { bd = dd; best = r; } });
      if (best) { best.scrollIntoView({ block: "center", behavior: "smooth" }); best.classList.add("flash"); setTimeout(() => best.classList.remove("flash"), 2600); }
    });
  }
  // [[moment:ID@SEC]] in Barry's answers becomes a chip that jumps to that moment.
  function momentLinks(html) {
    return html.replace(/\[\[moment:([\w-]+)@(\d+(?:\.\d+)?)\]\]/g, (all, id, t) => { const m = meetingById(id); return m ? `<button class="moment" data-action="moment-jump" data-id="${id}" data-t="${t}" title="Open ${esc(m.title)} at ${clock(+t)}">${icon("play")}<span>${esc(trunc(m.title, 32))}</span><em>${clock(+t)}</em></button>` : ""; });
  }
  const ago = iso => { const t = new Date(iso).getTime(); if (!t) return ""; const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? "now" : m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : m < 10080 ? `${Math.round(m / 1440)}d` : new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" }); };
  const plain = s => String(s || "").replace(/```[\s\S]*?```/g, " ").replace(/[#*_>`|]/g, "").replace(/\s+/g, " ").trim();
  function hl(text, q) {
    const s = String(text || ""); if (!q) return esc(s);
    const i = s.toLowerCase().indexOf(q); if (i < 0) return esc(s);
    return esc(s.slice(0, i)) + `<mark>${esc(s.slice(i, i + q.length))}</mark>` + esc(s.slice(i + q.length));
  }
  function palActions() {
    const t = nextTask();
    return [
      { label: "New chat", hint: "Start a fresh conversation", ic: "newChat", kbd: "⌘N", keys: "new chat start", run: () => newChat() },
      { label: "Talk to Barry", hint: t ? `Voice or chat · next: ${t.title}` : "Voice or chat with Barry", ic: "phone", keys: "call voice talk barry task", run: () => { closeModal(); openBarryCall(t ? t.id : null, null); } },
      { label: "New project", hint: "A folder for related chats", ic: "folder", keys: "new project folder", run: () => projectEditor(null) },
      ...(hasService("meetings") ? [{ label: "Rerun analysis of all recordings", hint: "New detailed notes and AI sheets from the transcripts", ic: "refresh", keys: "rerun reanalyse re-analyse analysis recordings meetings summaries notes sheet redo regenerate", run: () => { closeModal(); meetRerunAll(); } }] : []),
      { label: "Hand over my work", hint: "To a colleague, when you leave or change role", ic: "share", keys: "handover hand over leave leaving offboard change role successor pass on", run: () => { closeModal(); openShare("handover", "me"); } },
      { label: "Your week in review", hint: "Meetings, decisions and what's still open", ic: "calendar", keys: "week review summary monday meetings actions", run: () => { closeModal(); weekReview(); } },
      { label: "Build an agent with AI", hint: "Describe it, Barry builds it", ic: "sparkles", keys: "build agent create ai", run: () => { closeModal(); openBuildWithAI(); } },
      ...(hasService("meetings") ? [{ label: "Start transcribing a meeting", hint: "Transcript and summary when you stop", ic: "mic", keys: "meeting record transcribe call notes", run: () => { closeModal(); go("meetings"); setTimeout(meetStart, 60); } },
        { label: "Meetings", hint: `${(S.meetings || []).length} saved`, ic: "mic", keys: "meetings notes transcripts", run: () => { closeModal(); go("meetings"); } }] : []),
      { label: "Tasks", hint: tasksOpen().length ? `${tasksOpen().length} waiting for you` : "Nothing waiting", ic: "tasks", keys: "tasks todo", run: () => { closeModal(); go("tasks"); } },
      { label: "Agents", hint: "Your agents and the company bank", ic: "agents", keys: "agents bank", run: () => { closeModal(); go("agents"); } },
      { label: "My Work", hint: "Where your time goes", ic: "pulse", keys: "my work time activity", run: () => { closeModal(); go("mywork"); } },
      { label: "Prompts", hint: "Saved prompts", ic: "bookmark", keys: "prompts saved", run: () => { closeModal(); go("prompts"); } },
      { label: "Connectors", hint: "Gmail, Drive, ConnectWise and more", ic: "integrations", keys: "connectors integrations tools gmail", run: () => { closeModal(); go("connectors"); } },
      { label: "Settings", hint: "Models, profile, Barry Monitor", ic: "settings", kbd: "⌘,", keys: "settings preferences keys", run: () => openSettings() },
      { label: "Your profile", hint: "Name, job function, AI experience", ic: "users", keys: "profile name job", run: () => openSettings("profile") },
      { label: "Hide or show the sidebar", hint: "", ic: "sidebar", kbd: "⌃⌘S", keys: "sidebar toggle hide", run: () => { closeModal(); toggleSidebar(); } }
    ].filter(a => a.label !== "Talk to Barry" || hasService("voice"));
  }
  function palItems() {
    const p = ui.pal, q = p.q.toLowerCase().trim(), sc = p.scope, has = k => sc === "all" || sc === k, out = [];
    const projName = id => ((S.projects || []).find(x => x.id === id) || {}).name || "";
    const ask = { group: "", kind: "ask", label: `Ask Barry: “${p.q.trim()}”`, hint: "Starts a new chat", ic: "sparkles", kbd: "⌘↵", run: () => palAsk() };
    const acts = palActions().filter(a => !q || `${a.label} ${a.keys}`.toLowerCase().includes(q));
    const chats = [...S.chats].sort((a, b) => (b.updatedAt || b.createdAt || "").localeCompare(a.updatedAt || a.createdAt || "")).filter(c => !q || (c.title || "").toLowerCase().includes(q) || (c.messages || []).some(m => String(m.content || "").toLowerCase().includes(q)));
    const snip = c => {
      const m = q ? (c.messages || []).find(x => String(x.content || "").toLowerCase().includes(q)) : [...(c.messages || [])].reverse().find(x => x.role === "assistant") || (c.messages || [])[0];
      const s = plain(m && m.content); if (!q) return s.slice(0, 120);
      const i = s.toLowerCase().indexOf(q); return i < 0 ? s.slice(0, 120) : (i > 40 ? "…" : "") + s.slice(Math.max(0, i - 40), i + 100);
    };
    const projects = (S.projects || []).filter(x => !q || x.name.toLowerCase().includes(q));
    const agents = q ? [...S.agents, ...D.COMPANY_AGENTS].filter(a => `${a.name} ${a.description}`.toLowerCase().includes(q))
      : S.recentAgents.map(agentById).filter(Boolean);
    const prompts = q ? (S.prompts || []).filter(x => `${x.title} ${x.text}`.toLowerCase().includes(q)) : [];
    const moments = hasService("meetings") && q.length >= 2 && (sc === "all" || sc === "meetings") ? findMoments(q, sc === "meetings" ? 20 : 4) : [];
    const meetAskItem = hasService("meetings") && q && (words(q).length >= 3 || /\?$/.test(q)) && (S.meetings || []).some(m => m.status === "ready") ? { kind: "ask-meetings", label: `Answer from your meetings: “${p.q.trim()}”`, hint: "Barry reads your transcripts and links the exact moments", ic: "mic", run: () => meetAsk(p.q.trim()) } : null;
    const push = (group, list, map, max) => list.slice(0, max).forEach((x, i) => out.push(Object.assign({ group: i ? undefined : group }, map(x))));
    const actFirst = q && acts.some(a => a.label.toLowerCase().startsWith(q));
    const pushActs = max => has("actions") && push(q ? "Actions" : "Quick actions", acts, a => Object.assign({ kind: "action" }, a), max);
    // A query that names an action ("sett…") puts that action on top; anything else puts Ask Barry on top.
    if (!q && sc === "all") pushActs(4);
    else if (actFirst) { pushActs(sc === "actions" ? 20 : 4); if (sc === "all") out.push(Object.assign({}, ask, { group: "Ask" })); }
    else if (q && sc === "all") out.push(ask);
    if (meetAskItem && (sc === "all" || sc === "meetings")) out.push(Object.assign({ group: sc === "meetings" ? "Ask" : undefined }, meetAskItem));
    if (moments.length) push("In meetings", moments, x => ({ kind: "moment", id: x.m.id, t: x.l.t, label: x.m.title, sub: `${x.l.who ? x.l.who + ": " : ""}${x.l.text}`, meta: `${clock(x.l.t)} · ${new Date(x.m.startedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`, ic: "mic", hit: x, run: () => meetJump(x.m.id, x.l.t) }), sc === "meetings" ? 20 : 4);
    if (sc === "meetings" && !q) push("Recent meetings", (S.meetings || []).filter(m => m.status === "ready"), m => ({ kind: "action", label: m.title, sub: plainNames(m, (m.report || {}).overview || "").slice(0, 120), meta: new Date(m.startedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" }), ic: "mic", run: () => { closeModal(); ui.view = "meeting"; ui.meetingId = m.id; ui.mtLive = false; render(); } }), 12);
    if (has("chats")) push(q ? "Chats" : "Recent chats", chats, c => ({ kind: "chat", id: c.id, label: c.title || "New chat", sub: snip(c), meta: [projName(c.projectId), ago(c.updatedAt || c.createdAt)].filter(Boolean).join(" · "), agent: agentById(c.agentId), run: () => openChat(c.id) }), sc === "chats" ? 60 : q ? 12 : 6);
    if (has("projects")) push("Projects", projects, x => ({ kind: "project", id: x.id, label: x.name, sub: (n => `${n} ${n === 1 ? "chat" : "chats"}`)(S.chats.filter(c => c.projectId === x.id).length), ic: "folder", run: () => { closeModal(); A["project-new-chat"]({ dataset: { id: x.id } }); } }), sc === "projects" ? 40 : 4);
    if (has("agents")) push(q ? "Agents" : "Recent agents", agents, a => ({ kind: "agent", id: a.id, label: a.name, sub: a.description || "", agent: a, meta: a.bank || D.COMPANY_AGENTS.some(b => b.id === a.id) ? "Company bank" : "Yours", run: () => { newChat(); ui.draftAgentId = a.id; render(); focusComposer(); } }), sc === "agents" ? 40 : q ? 6 : 3);
    if (sc === "all" && prompts.length) push("Prompts", prompts, x => ({ kind: "prompt", label: x.title, sub: plain(x.text).slice(0, 100), ic: "bookmark", run: () => { newChat(); setTimeout(() => { const t = $('[data-composer="main"]'); if (t) { t.value = x.text; autosize(t); t.focus(); } }, 40); } }), 4);
    if (q && !actFirst) pushActs(sc === "actions" ? 20 : 4);
    if (sc === "actions" && !q) push("Actions", acts, a => Object.assign({ kind: "action" }, a), 20);
    return out;
  }
  function palRowHTML(it, i, q) {
    const lead = it.agent ? `<span class="em ag ${agentTint(it.agent)}">${agentGlyph(it.agent)}</span>` : it.kind === "ask" ? `<span class="pal-ic ask"><span class="barry-orb" aria-hidden="true"></span></span>` : `<span class="pal-ic">${icon(it.ic || "chat")}</span>`;
    return `${it.group ? `<div class="pal-g">${esc(it.group)}</div>` : ""}<button class="pal-row ${i === ui.pal.idx ? "on" : ""}" data-action="pal-run" data-i="${i}" role="option" aria-selected="${i === ui.pal.idx}">${lead}
      <span class="pal-t"><b>${it.kind === "ask" ? esc(it.label) : hl(it.label, q)}</b>${it.sub || it.hint ? `<small>${hl(it.sub || it.hint, q)}</small>` : ""}</span>
      ${it.meta ? `<em class="pal-meta">${esc(it.meta)}</em>` : ""}${it.kbd ? `<kbd>${esc(it.kbd)}</kbd>` : ""}<span class="pal-go">${icon("arrowUp")}</span></button>`;
  }
  function palPeek(it) {
    if (it && it.kind === "moment") {
      const m = meetingById(it.id), lines = m ? meetLines(m) : [], i = it.hit ? it.hit.i : 0, q = ui.pal.q.toLowerCase().trim();
      return `<div class="pal-peek-h"><b>${esc(it.label)}</b><small>${esc(it.meta)}</small></div><div class="pal-peek-msgs">${lines.slice(Math.max(0, i - 2), i + 3).map((l, k) => `<div class="pp-m ${Math.max(0, i - 2) + k === i ? "hit" : ""}"><span>${esc(l.who || clock(l.t))}</span><p>${hl(l.text, q)}</p></div>`).join("")}</div><p class="pal-peek-foot">${icon("play")}Enter opens the meeting at ${clock(it.t)}</p>`;
    }
    if (it && it.kind === "ask-meetings") return `<div class="pal-peek-empty">${icon("mic")}<p>Barry searches every transcript for this, answers, and links each part of the answer to the moment it was said.</p></div>`;
    if (!it) return `<div class="pal-peek-empty">${icon("search")}<p>Nothing matches. Press ⌘↵ to ask Barry instead.</p></div>`;
    if (it.kind === "chat") {
      const c = S.chats.find(x => x.id === it.id) || { messages: [] }, msgs = (c.messages || []).slice(-4);
      return `<div class="pal-peek-h"><b>${esc(c.title || "New chat")}</b><small>${esc([it.meta, `${(c.messages || []).length} messages`].filter(Boolean).join(" · "))}</small></div>
        <div class="pal-peek-msgs">${msgs.map(m => `<div class="pp-m ${m.role === "user" ? "you" : ""}"><span>${m.role === "user" ? "You" : "Barry"}</span><p>${hl(plain(m.content).slice(0, 220) || "…", ui.pal.q.toLowerCase().trim())}</p></div>`).join("")}</div>`;
    }
    if (it.kind === "agent") { const a = it.agent; return `<div class="pal-peek-agent"><span class="em ag ${agentTint(a)}">${agentGlyph(a)}</span><b>${esc(a.name)}</b><p>${esc(a.description || "")}</p>${(a.starters || []).slice(0, 3).map(s => `<span class="pp-starter">${esc(s)}</span>`).join("")}</div>`; }
    if (it.kind === "project") { const list = S.chats.filter(c => c.projectId === it.id).slice(0, 6); return `<div class="pal-peek-h"><b>${esc(it.label)}</b><small>${esc(it.sub)}</small></div><div class="pp-list">${list.map(c => `<div>${icon("chat")}<span>${esc(c.title || "New chat")}</span></div>`).join("") || "<p class='pp-none'>No chats yet. Enter starts one here.</p>"}</div>`; }
    if (it.kind === "ask") return `<div class="pal-peek-agent"><span class="barry-orb pp-orb" aria-hidden="true"></span><b>Ask Barry</b><p>Starts a new chat with “${esc(ui.pal.q.trim())}” using ${esc(modelName(currentModelFor("main")))}.</p></div>`;
    return `<div class="pal-peek-agent"><span class="pal-ic lg">${icon(it.ic || "sparkles")}</span><b>${esc(it.label)}</b><p>${esc(it.hint || "")}</p>${it.kbd ? `<span class="pp-starter">Shortcut ${esc(it.kbd)}</span>` : ""}</div>`;
  }
  function palRender() {
    const p = ui.pal, q = p.q.toLowerCase().trim();
    p.items = palItems(); p.idx = Math.max(0, Math.min(p.idx, p.items.length - 1));
    const list = $("#search-results"); if (!list) return;
    list.innerHTML = p.items.length ? p.items.map((it, i) => palRowHTML(it, i, q)).join("") : `<div class="pal-none">No chats, agents or actions match “${esc(p.q.trim())}”.</div>`;
    $$("#layer .pal-scope").forEach(b => b.classList.toggle("on", b.dataset.scope === p.scope));
    palPeekUpdate();
  }
  function palPeekUpdate() { const pk = $("#pal-peek"); if (pk) pk.innerHTML = palPeek(ui.pal.items[ui.pal.idx]); }
  function palMove(i, scroll) {
    const p = ui.pal; if (!p.items.length) return;
    p.idx = (i + p.items.length) % p.items.length;
    $$("#search-results .pal-row").forEach(r => { const on = +r.dataset.i === p.idx; r.classList.toggle("on", on); r.setAttribute("aria-selected", on); if (on && scroll) r.scrollIntoView({ block: "nearest" }); });
    palPeekUpdate();
  }
  function palRun(i) { const it = ui.pal && ui.pal.items[i]; if (!it) return; closeModal(); it.run(); }
  function palAsk() { const q = ui.pal.q.trim(); if (!q) return; closeModal(); newChat(); setTimeout(() => sendMain(q), 30); }
  function openSearch() {
    ui.pal = { q: "", idx: 0, scope: "all", items: [] };
    modal(`<div class="pal" role="dialog" aria-label="Search and actions">
      <div class="pal-in">${icon("search")}<input data-input="search" placeholder="Search chats, agents and actions, or ask Barry…" autocomplete="off" spellcheck="false" autofocus><kbd>esc</kbd></div>
      <div class="pal-scopes" role="tablist">${PAL_SCOPES.map(([k, l]) => `<button class="pal-scope ${k === "all" ? "on" : ""}" data-action="pal-scope" data-scope="${k}">${l}</button>`).join("")}<span class="grow"></span><span class="pal-tip">Tab to switch</span></div>
      <div class="pal-body"><div class="pal-list" id="search-results" role="listbox"></div><aside class="pal-peek" id="pal-peek" aria-live="polite"></aside></div>
      <div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd>Move</span><span><kbd>↵</kbd>Open</span><span><kbd>⌘</kbd><kbd>↵</kbd>Ask Barry</span><span class="grow"></span><span><kbd>esc</kbd>Close</span></div></div>`, "search-modal pal-modal");
    palRender();
    // The pointer picks the highlighted row too, without rebuilding the list.
    $("#search-results").addEventListener("mousemove", e => { const r = e.target.closest(".pal-row"); if (r && +r.dataset.i !== ui.pal.idx) palMove(+r.dataset.i); });
  }
  // place "side": open to the right of the anchor (the sidebar's More menu), otherwise below it.
  function openMenu(anchor, items, place) {
    closeMenus();
    const r = anchor.getBoundingClientRect(), side = place === "side";
    const top = side ? Math.min(r.top - 6, window.innerHeight - 60 - items.length * 38) : Math.min(r.bottom + 4, window.innerHeight - 120), left = side ? r.right + 8 : Math.min(r.left, window.innerWidth - 200);
    document.body.insertAdjacentHTML("beforeend", `<div class="menu ${side ? "menu-side" : ""}" data-menu style="top:${top}px;left:${left}px">${items.map(it => `<button class="${it.danger ? "danger" : ""}" data-action="${it.action}" data-id="${it.id || ""}">${icon(it.icon)}${esc(it.label)}</button>`).join("")}</div>`);
  }
  function renameChat(id) {
    const c = S.chats.find(x => x.id === id); if (!c) return;
    modal(`<div class="modal-head"><h2>Rename chat</h2></div><div class="modal-body"><input class="input" data-input="rename" data-id="${id}" value="${esc(c.title)}" autofocus></div>
      <div class="modal-foot"><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" data-action="rename-save" data-id="${id}">Save</button></div>`);
  }

  function openBuildWithAI(prefill) {
    if (typeof prefill !== "string") { prefill = ""; ui.buildFrom = null; }
    const model = S.settings.defaultModel;
    modal(`<div class="modal-head">${icon("sparkles")}<h2>Build an agent with AI</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body">
        <div class="field"><label>Describe what your agent should do</label>
          <textarea class="textarea" id="build-desc" rows="5" autofocus placeholder="e.g. An agent that reviews supplier invoices against purchase orders, flags mismatches and drafts an approval email to the budget owner.">${esc(prefill)}</textarea>${prefill ? `<p class="help" style="margin:6px 0 0">Finish the sentence: what do you move or check between them? For example: copy invoice details from supplier emails into SAP and flag mismatches.</p>` : ""}</div>
        <div style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ink-500)">${logoHTML(model.provider)}Designed by ${esc(modelName(model))}. You can edit everything afterwards.</div>
        <div id="build-status"></div>
      </div>
      <div class="modal-foot"><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" id="build-go" data-action="build-go">${icon("sparkles")}Build agent</button></div>`);
    if (prefill) setTimeout(() => { const t = $("#build-desc"); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }, 40);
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
        const a = newAgent(spec, Object.assign({ source: "ai" }, ui.buildFrom ? { minutesByHand: ui.buildFrom.minutes, fromPattern: ui.buildFrom.key } : {}));
        if (ui.buildFrom) { S.patternsOff[ui.buildFrom.key] = "built"; ui.buildFrom = null; }
        S.agents.unshift(a); save(); closeModal();
        toast(`${a.name} added to your agents`);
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
        ${users.length ? `<div class="set-block"><div class="top"><b>Agents that will use it</b></div><div class="caps">${users.map(a => `<button class="cap" data-action="open-agent" data-id="${a.id}"><span class="em ag sm ${agentTint(a)}">${agentGlyph(a)}</span> ${esc(a.name)}</button>`).join("")}</div></div>` : ""}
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
    btn.parentElement.insertAdjacentHTML("beforeend", `<div class="emoji-pop" data-menu>${AGENT_ICONS.map(e => `<button data-action="emoji-set" data-emoji="${e}" title="${e}">${icon(e)}</button>`).join("")}</div>`);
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
  // The Onboarding Buddy answers from the company's processes and shared agents; Handover & Catch-up
  // works from the person's own commitments, meetings, project chats and agents.
  function agentExtraContext(agent) {
    if (!agent || !agent.builtin) return "";
    if (agent.builtin === "onboarding") {
      const procs = allProcesses().slice(0, 30).map(p => `- ${p.name}${(p.steps || []).length ? `: ${p.steps.slice(0, 10).join(" → ")}` : ""}${p.description ? ` (${trunc(p.description, 160)})` : ""}`);
      const bank = bankAgents().filter(Boolean).slice(0, 40).map(a => `- ${a.name}: ${a.description}`);
      const dep = (S.profile || {}).department;
      return `\n\n## Company context\n${dep ? `The person works in ${dep}.\n` : ""}Mapped processes:\n${procs.join("\n") || "- none mapped yet"}\n\nAgents in the Company bank:\n${bank.join("\n") || "- none"}`;
    }
    if (agent.builtin === "handover") return "\n\n" + handoverDigest();
    return "";
  }
  function handoverDigest() {
    const since = Date.now() - 21 * 864e5, d = x => new Date(x).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
    const open = meetActions().flatMap(g => g.items.filter(t => !t.done).map(t => `- ${plainNames(g.m, t.text)}${t.owner ? ` (owner: ${plainNames(g.m, t.owner)})` : ""}${t.due ? `, due ${t.due}` : ""} [from "${g.m.title}", ${d(g.m.startedAt)}]`)).slice(0, 40);
    const meets = (S.meetings || []).filter(m => m.report && Date.parse(m.startedAt) > since).slice(0, 15).map(m => `- ${d(m.startedAt)} ${m.title}: ${plainNames(m, m.report.takeaway || m.report.overview || "")}${spOrder(m).length ? ` (with ${spOrder(m).map(sp => spName(m, sp)).join(", ")})` : ""}`);
    const autos = S.agents.filter(a => { const t = agTrigRead(a); return t.meeting.on || t.schedule.on; }).map(a => { const t = agTrigRead(a); return `- ${a.name}: ${[t.meeting.on && "runs after every meeting", t.schedule.on && `runs ${t.schedule.freq === "weekly" ? `every ${AG_DAYS[+t.schedule.day]}` : t.schedule.freq === "daily" ? "every day" : "every weekday"} at ${t.schedule.time}`].filter(Boolean).join(" and ")}`; });
    const runs = S.agents.flatMap(a => (a.runs || []).filter(r => Date.parse(r.at) > since).map(r => `- ${d(r.at)} ${a.name}: ${r.reason === "meeting" ? `after ${r.label}` : r.reason}${r.approve ? " (waiting for approval)" : ""}`)).slice(0, 20);
    const chats = (S.chats || []).filter(c => !c.auto && Date.parse(c.updatedAt || c.createdAt) > since).slice(0, 15).map(c => `- ${c.title || "Untitled"}${c.projectId ? ` [project: ${(S.projects.find(p => p.id === c.projectId) || {}).name || ""}]` : ""}`);
    const inbox = ((ui.inbox && ui.inbox.items) || []).filter(i => Date.parse(i.SharedAt) > since).map(i => `- ${i.Kind} "${i.Title}" from ${(i.From || {}).Name || "a colleague"}, ${d(i.SharedAt)}`);
    return `## The person's work (today is ${new Date().toDateString()})\nOpen commitments:\n${open.join("\n") || "- none"}\n\nMeetings in the last three weeks:\n${meets.join("\n") || "- none"}\n\nAgents that run on their own:\n${autos.join("\n") || "- none"}\n\nAgent runs in the last three weeks:\n${runs.join("\n") || "- none"}\n\nRecent chats:\n${chats.join("\n") || "- none"}\n\nShared with them recently:\n${inbox.join("\n") || "- none"}`;
  }

  // ── Handing over work: the leaver chooses what goes (consent), the successor picks it up.
  function handoverCounts() {
    const since = Date.now() - 90 * 864e5, seen = new Set(), docs = [];
    const meetings = (S.meetings || []).filter(m => m.report && !m.shared && Date.parse(m.startedAt) > since);
    const chats = (S.chats || []).filter(c => c.projectId && !c.auto);
    chats.forEach(c => (c.messages || []).forEach(m => (m.attachments || []).forEach(a => { if (a.text && !seen.has(a.name)) { seen.add(a.name); docs.push({ name: a.name, text: a.text, chars: a.chars || a.text.length }); } })));
    Object.values(S.procMap || {}).forEach(list => (list || []).forEach(x => { if (x.kind === "doc" && x.text && !seen.has(x.name)) { seen.add(x.name); docs.push({ name: x.name, text: x.text, chars: x.text.length }); } }));
    const commitments = meetActions().flatMap(g => g.items.filter(t => !t.done).map(t => ({ text: plainNames(g.m, t.text), owner: t.owner ? plainNames(g.m, t.owner) : "", due: t.due || "", from: g.m.title })));
    return { agents: S.agents.slice(), meetings, chats, docs, processes: S.processes || [], commitments };
  }
  function handoverOptsHTML(sh) {
    const c = handoverCounts(), inc = sh.inc;
    const row = (k, label, n, sub) => `<label class="ho-opt"><input type="checkbox" data-input="ho-inc" data-k="${k}" ${inc[k] && n ? "checked" : ""} ${n ? "" : "disabled"}><span><b>${label}</b><small>${sub}</small></span><em>${n}</em></label>`;
    return `<div class="ho-opts"><label class="ho-when">Last working day <input class="input" type="date" data-input="ho-last" value="${esc(sh.lastDay || "")}"></label>
      ${row("agents", "Agents", c.agents.length, "Copies of your agents, with instructions and knowledge files")}
      ${row("meetings", "Meeting notes", c.meetings.length, "Summaries, decisions and action items from the last 90 days")}
      ${c.meetings.length ? `<label class="ho-opt sub"><input type="checkbox" data-input="ho-inc" data-k="transcripts" ${inc.transcripts ? "checked" : ""}><span><b>Include transcripts</b><small>Only if the people in those meetings would expect it</small></span></label>` : ""}
      ${row("docs", "Documents", c.docs.length, "Files in your project chats and process maps")}
      ${row("chats", "Project chats", c.chats.length, "Chats inside projects. Your other chats stay private")}
      ${row("processes", "Process maps", c.processes.length, "Your mapped processes and their steps")}
      ${row("commitments", "Open commitments", c.commitments.length, "What you promised and haven't done yet")}</div>`;
  }
  const hoCounts = p => [["agents", "agent"], ["meetings", "meeting note"], ["docs", "document"], ["chats", "project chat"], ["commitments", "open commitment"]].map(([k, l]) => { const n = (p[k] || []).length; return n ? `${n} ${l}${n === 1 ? "" : "s"}` : ""; }).filter(Boolean).join(" · ");
  function handoverBannersHTML() {
    const later = ui.hoLater || new Set();
    return ((ui.inbox && ui.inbox.items) || []).filter(i => (i.Kind === "handover" || i.Kind === "handover-request") && !(S.handoversPicked || {})[i.ShareId] && !later.has(i.ShareId)).map(i => {
      const p = i.Payload || {}, from = (i.From || {}).Name || "A colleague";
      if (i.Kind === "handover") return `<div class="wk-banner ho-banner"><span class="pp-ic">${icon("briefcase")}</span><div class="grow"><b>${esc(from)} handed over their work to you</b><span>${esc(hoCounts(p))}${i.Message ? ` · “${esc(trunc(i.Message, 90))}”` : ""}</span></div><button class="btn sm primary" data-action="ho-open" data-sid="${esc(i.ShareId)}">Pick up their work</button></div>`;
      const to = p.to || {};
      return `<div class="wk-banner ho-banner"><span class="pp-ic">${icon("share")}</span><div class="grow"><b>Please hand over your work to ${esc(to.Name || "a colleague")}</b><span>Requested by your admin${p.lastDay ? ` · last day ${esc(new Date(p.lastDay).toLocaleDateString(undefined, { day: "numeric", month: "short" }))}` : ""}. You choose what goes.</span></div><button class="btn sm primary" data-action="handover-open" data-sid="${esc(i.ShareId)}">Review and hand over</button><button class="icon-btn sm" data-action="ho-later" data-sid="${esc(i.ShareId)}" title="Later">${icon("x")}</button></div>`;
    }).join("");
  }
  function openPickup(sid) {
    const x = ((ui.inbox && ui.inbox.items) || []).find(i => i.ShareId === sid); if (!x) return;
    const p = x.Payload || {}, from = (x.From || {}).Name || p.from || "A colleague", list = k => p[k] || [];
    const row = (ic, label, k, sub) => list(k).length ? `<div class="ho-row">${icon(ic)}<span><b>${label}</b><small>${esc(sub)}</small></span><em>${list(k).length}</em></div>` : "";
    modal(`<div class="modal-head"><div><h2>Pick up ${esc(from)}'s work</h2><small class="sh-title">Handed over ${esc(new Date(x.SharedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" }))}${p.lastDay ? ` · last day ${esc(new Date(p.lastDay).toLocaleDateString(undefined, { day: "numeric", month: "short" }))}` : ""}</small></div><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body">${x.Message ? `<p class="mt-shared">${icon("chat")}“${esc(x.Message)}”</p>` : ""}<div class="ho-rows">
        ${row("agents", "Agents", "agents", list("agents").map(a => a.name).slice(0, 3).join(", "))}
        ${row("mic", "Meeting notes", "meetings", list("meetings").map(m => m.title).slice(0, 3).join(", "))}
        ${row("file", "Documents", "docs", list("docs").map(d => d.name).slice(0, 3).join(", "))}
        ${row("chat", "Project chats", "chats", list("chats").map(c => c.title).slice(0, 3).join(", "))}
        ${row("process", "Process maps", "processes", list("processes").map(q => q.name).slice(0, 3).join(", "))}
        ${row("check", "Open commitments", "commitments", list("commitments").map(c => c.text).slice(0, 2).join("; "))}</div>
        <p class="sh-fine">${icon("lock")}${esc(from)} chose what to hand over. Recordings, voice profiles, activity data and private chats were not included.</p></div>
      <div class="modal-foot"><span class="grow"></span><button class="btn ghost" data-action="close-modal">Later</button><button class="btn primary" data-action="ho-pickup" data-sid="${esc(sid)}">${icon("download")}Pick up everything</button></div>`, "ho-modal");
  }
  function handoverDoc(p, from, x) {
    const L = [`# Handover from ${from}`, `Handed over ${new Date(x.SharedAt).toDateString()}${p.lastDay ? `, last day ${new Date(p.lastDay).toDateString()}` : ""}.`];
    if (x.Message) L.push(`Note from ${from}: ${x.Message}`);
    if ((p.commitments || []).length) L.push("## Open commitments", ...p.commitments.map(c => `- ${c.text}${c.owner ? ` (owner: ${c.owner})` : ""}${c.due ? `, due ${c.due}` : ""}${c.from ? ` [from ${c.from}]` : ""}`));
    if ((p.meetings || []).length) L.push("## Meetings", ...p.meetings.map(m => { const r = m.report || {}, names = Object.values(m.speakers || {}).map(s => s.name).filter(Boolean); return `### ${m.title} (${new Date(m.startedAt).toDateString()})${names.length ? `\nWith ${names.join(", ")}` : ""}\n${r.takeaway || r.overview || ""}${(r.decisions || []).length ? `\nDecisions: ${r.decisions.join("; ")}` : ""}${(r.tasks || []).length ? `\nAction items: ${r.tasks.map(t => `${t.text}${t.due ? ` (due ${t.due})` : ""}`).join("; ")}` : ""}`; }));
    if ((p.agents || []).length) L.push("## Agents", ...p.agents.map(a => `- ${a.name}: ${a.description || ""}`));
    if ((p.processes || []).length) L.push("## Process maps", ...p.processes.map(q => `- ${q.name}${(q.steps || []).length ? `: ${q.steps.join(" → ")}` : ""}`));
    if ((p.docs || []).length) L.push("## Documents (attached)", ...p.docs.map(d => `- ${d.name}`));
    if ((p.chats || []).length) L.push("## Project chats", ...p.chats.map(c => `### ${c.title}${c.project ? ` [${c.project}]` : ""}\n${(c.messages || []).slice(-6).map(m => `${m.role === "user" ? from : "Barry"}: ${trunc(m.content || "", 600)}`).join("\n")}`));
    return L.join("\n\n");
  }
  function pickUpHandover(sid) {
    const x = ((ui.inbox && ui.inbox.items) || []).find(i => i.ShareId === sid); if (!x) return;
    const p = x.Payload || {}, from = (x.From || {}).Name || p.from || "A colleague", model = () => Object.assign({}, S.settings.defaultModel);
    const proj = { id: "p-" + uid(), name: `From ${from}`, open: true, createdAt: nowISO() }; S.projects.unshift(proj);
    for (const s of p.agents || []) { const a = newAgent(s, { source: "handover", knowledge: s.knowledge || [], model: s.model || null }); a.formFields = s.formFields || a.formFields; a.sharedFrom = from; S.agents.unshift(a); }
    S.meetings = S.meetings || [];
    for (const m of p.meetings || []) S.meetings.push({ id: "mt-" + uid(), title: m.title, startedAt: m.startedAt, durationSec: m.durationSec, status: "ready", report: m.report || null, tags: m.tags || [], speakers: m.speakers || {}, segments: m.segments || null, source: "call", handedFrom: from });
    for (const c of p.chats || []) S.chats.push({ id: "c-" + uid(), title: c.title, think: "medium", search: false, feedContext: false, mcpOff: [], model: model(), agentId: null, projectId: proj.id, processName: null, messages: (c.messages || []).map(m => ({ id: "m-" + uid(), role: m.role, content: m.content, createdAt: nowISO() })), createdAt: nowISO(), updatedAt: nowISO(), handedFrom: from });
    S.processes = S.processes || []; for (const q of p.processes || []) if (q && q.name && !S.processes.some(z => z.name.toLowerCase() === q.name.toLowerCase())) S.processes.push(Object.assign({}, q, { handedFrom: from }));
    const doc = handoverDoc(p, from, x), ag = agentById("bank-handover");
    const chat = { id: "c-" + uid(), title: `Catch-up: ${from}'s work`, think: "medium", search: false, feedContext: false, mcpOff: [], model: Object.assign({}, (ag && ag.model) || S.settings.defaultModel), agentId: "bank-handover", projectId: proj.id, processName: null, messages: [], createdAt: nowISO(), updatedAt: nowISO() };
    chat.messages.push({ id: "m-" + uid(), role: "user", content: `I'm picking up ${from}'s work. From the handover attached, tell me what's urgent, who the contacts are and where things were left. Most important first.`, attachments: [{ name: `${from} handover.md`, chars: doc.length, text: doc }, ...(p.docs || []).map(d => ({ name: d.name, chars: (d.text || "").length, text: d.text || "" }))], createdAt: nowISO() });
    S.chats.unshift(chat);
    S.handoversPicked = S.handoversPicked || {}; S.handoversPicked[sid] = nowISO(); save(); closeModal();
    ui.view = "chat"; ui.chatId = chat.id; render(); startAssistant(chat);
    toast(`Picked up ${from}'s work: ${hoCounts(p)}`);
  }
  function systemForChat(chat, agent) {
    let sys = agent ? agentSystem(agent) : barrySystem();
    if (agent) sys += agentExtraContext(agent);
    const mcpOn = activeMCP(chat);
    if (mcpOn.length) sys += `\n\nConnected tools (MCP) available in this chat: ${mcpOn.map(m => m.label).join(", ")}. Use them whenever the user's request involves those tools or their data, and say which tool you used.`;
    if (chat.search) sys += "\n\nWeb search is ON for this conversation: search the web for anything current, factual or specific, and cite your sources inline.";
    if (chat.feedContext) sys += "\n\n" + feedDigest();
    if (chat.processName) sys += procContext(chat.processName);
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
  // The company's logo, once the app is linked to the company (Barry Monitor): the hub sends it with the
  // organisation's name (Monitor.swift, orgLogo). Only https or data:image URLs are shown.
  function orgLogo() { const u = String((ui.monitor && ui.monitor.orgLogo) || ""); return /^(https:\/\/|data:image\/(png|jpe?g|webp|svg\+xml);base64,)/.test(u) ? u : ""; }
  function orgLogoHTML(cls) {
    const u = orgLogo(), n = (ui.monitor && ui.monitor.orgName) || "Your company";
    return u ? `<span class="${cls}" title="${esc(n)}"><img src="${esc(u)}" alt="${esc(n)} logo"></span>` : "";
  }
  function composerChips() {
    const chat = currentChat();
    const search = chat ? chat.search : ui.draftSearch;
    const feed = chat ? chat.feedContext : ui.draftFeed;
    const mcpOn = activeMCP(chat || { mcpOff: ui.draftMcpOff || [] });
    const mcpChip = mcpOn.length ? `<button class="cchip ic mcp" data-action="plus-menu" data-scope="main" title="Connectors on: ${esc(mcpOn.map(m => m.label).join(", "))}. Click to choose">${icon("plug")}<b>${mcpOn.length}</b></button>` : "";
    const proc = chat ? chat.processName : ui.draftProcess;
    const procChip = proc ? `<span class="cchip proc" data-action="proc-ctx" data-name="${esc(proc)}" title="Context mapped to ${esc(proc)}: ${procCount(proc)} item${procCount(proc) === 1 ? "" : "s"}">${icon("process")}<span class="cc-t">${esc(proc)}</span><button data-action="proc-clear" title="Unmap this chat">${icon("x")}</button></span>` : "";
    return orgLogoHTML("cchip org") + procChip + mcpChip + `${search ? `<button class="cchip ic" data-action="toggle-search" title="Web search is on. Click to turn it off">${icon("globe")}</button>` : ""}${feed ? `<button class="cchip ic feed" data-action="toggle-feed-ctx" title="My Work data is in this chat. Click to remove it">${icon("pulse")}</button>` : ""}`;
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
      ${hasService("meetings") && (S.meetings || []).length ? `<button data-action="meet-picker">${icon("mic")}<span>Add a meeting<small>Its report and transcript as context</small></span></button>` : ""}
      <button data-action="proc-pick" data-kind="chat">${icon("process")}<span>Map to a process<small>${(chat ? chat.processName : ui.draftProcess) ? `Mapped to ${esc(chat ? chat.processName : ui.draftProcess)}` : "Use and grow a process's context"}</small></span></button>
      ${feedSnapshot() ? `<button data-action="toggle-feed-ctx">${icon("pulse")}<span>Add My Work data<small>${feedOn ? "Included in this chat" : "Your Barry Feed as context"}</small></span>${feedOn ? icon("check", "mk") : ""}</button>` : ""}
      ${(() => { const conns = allConnectors().filter(c => !c.soon && isConnected(c.id) && S.connectors[c.id].enabled !== false); const off = (chat && chat.mcpOff) || ui.draftMcpOff || [];
        return `<div class="menu-sep">Connectors</div>` + (conns.length ? conns.map(c => `<button data-action="toggle-mcp" data-id="${c.id}">${connLogo(c, "xs")}<span>${esc(c.name)}</span>${off.includes(c.id) ? "" : icon("check", "mk")}</button>`).join("") : "") + `<button data-action="go-connectors">${icon("plug")}<span>${conns.length ? "Manage connectors" : "Connect a tool"}<small>${conns.length ? "Add or turn off connectors" : "Notion, Linear, GitHub, any MCP server"}</small></span></button>`; })()}
      <div class="menu-sep">Bring in an agent</div>
      ${agents.map(a => `<button data-action="use-agent" data-id="${a.id}"><span class="em ag ${agentTint(a)}">${agentGlyph(a)}</span><span>${esc(a.name)}</span></button>`).join("")}
    </div>`);
  }
  function allProcesses() {
    const out = [], seen = new Set();
    for (const p of [...((feedSnapshot() || {}).processes || []).map(p => Object.assign({ source: "work" }, p)), ...(S.processes || []).map(p => Object.assign({ source: "mine" }, p))])
      if (p && p.name && !seen.has(p.name.toLowerCase())) { seen.add(p.name.toLowerCase()); out.push(p); }
    return out;
  }
  const procByName = n => allProcesses().find(p => p.name === n);
  function procMapAdd(name, item) {
    S.procMap = S.procMap || {}; const list = S.procMap[name] = S.procMap[name] || [];
    const same = list.find(x => x.kind === item.kind && (x.id === item.id || (item.kind === "doc" && x.name === item.name)));
    if (same) Object.assign(same, item, { at: nowISO() }); else list.push(Object.assign({ at: nowISO() }, item));
  }
  const procCount = n => ((S.procMap || {})[n] || []).length;
  // What Barry is told about a process when a chat is mapped to it.
  function procContext(name) {
    const p = procByName(name) || { name }, items = (S.procMap || {})[name] || []; let budget = 24000;
    let s = `\n\n## Process: ${p.name}\nThis chat is mapped to the user's work process "${p.name}". Use what's mapped to it below as context, and say when an answer comes from it.`;
    if (p.description) s += `\n${p.description}`;
    if ((p.steps || []).length) s += `\nSteps: ${p.steps.join(" → ")}.`;
    if (p.hoursPerWeek) s += `\nAbout ${p.hoursPerWeek} h a week.`;
    const docs = items.filter(x => x.kind === "doc"), mts = items.filter(x => x.kind === "meeting").map(x => meetingById(x.id)).filter(Boolean), chats = items.filter(x => x.kind === "chat");
    for (const d of docs) { const t = String(d.text || "").slice(0, Math.max(0, Math.min(6000, budget))); budget -= t.length; s += `\n\n### Document: ${d.name}\n${t || "(no text)"}`; }
    for (const m of mts) { const t = meetingDoc(m).slice(0, Math.max(0, Math.min(5000, budget))); budget -= t.length; s += `\n\n### Meeting\n${t}`; }
    if (chats.length) s += `\n\nOther chats about this process: ${chats.map(c => `"${c.name || "Untitled"}"`).join(", ")}.`;
    return s;
  }
  function procPicker(target) {
    ui.procTarget = target; ui.procQ = "";
    modal(`<div class="modal-head"><h2>${target.kind === "meeting" ? "Map this meeting to a process" : "Map this chat to a process"}</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body"><p class="pp-sub">Documents, chats and meetings you map to a process become its context: Barry uses them whenever you work on it.</p>
        <div class="pp-search">${icon("search")}<input class="input" data-input="proc-q" placeholder="Find a process or type a new one" autofocus></div>
        <div class="pp-list" id="pp-list">${procListHTML("")}</div></div>`, "pp-modal");
  }
  function procListHTML(q) {
    const ql = q.trim().toLowerCase(), list = allProcesses().filter(p => !ql || `${p.name} ${p.description || ""}`.toLowerCase().includes(ql));
    const exact = allProcesses().some(p => p.name.toLowerCase() === ql);
    return (list.map(p => `<button class="pp-row" data-action="proc-choose" data-name="${esc(p.name)}"><span class="pp-ic">${icon("process")}</span><span class="pp-t"><b>${esc(p.name)}</b><small>${esc(trunc(p.description || (p.source === "mine" ? "Added by you" : ""), 110))}${(p.steps || []).length ? ` · ${p.steps.length} steps` : ""}</small></span><em>${p.source === "work" ? "My Work" : "Yours"}${procCount(p.name) ? ` · ${procCount(p.name)} mapped` : ""}</em></button>`).join("")
      || (ql ? "" : `<p class="pp-none">${feedSnapshot() ? "No processes found in My Work yet." : "Connect My Work to see the processes Barry found in how you work, or add one by typing its name."}</p>`))
      + (ql && !exact ? `<button class="pp-row new" data-action="proc-new" data-name="${esc(q.trim())}"><span class="pp-ic">${icon("plus")}</span><span class="pp-t"><b>Add "${esc(q.trim())}"</b><small>A new process of yours</small></span></button>` : "");
  }
  function procChoose(name) {
    const t = ui.procTarget || { kind: "chat" }; closeModal();
    if (t.kind === "meeting") { const mt = meetingById(t.id); if (!mt) return; procMapAdd(name, { kind: "meeting", id: mt.id, name: mt.title }); save(); renderMainKeepScroll(); toast(`Mapped to ${name}`); return; }
    const chat = currentChat();
    if (chat) {
      chat.processName = name; procMapAdd(name, { kind: "chat", id: chat.id, name: chat.title });
      for (const m of chat.messages || []) for (const a of m.attachments || []) procMapAdd(name, { kind: "doc", id: "d-" + uid(), name: a.name, text: String(a.text || "").slice(0, 8000), chatId: chat.id });
    } else ui.draftProcess = name;
    for (const a of ui.attachments || []) if (a.meetingId) procMapAdd(name, { kind: "meeting", id: a.meetingId, name: a.name });
    save(); refreshChips(); toast(`This chat is mapped to ${name}`);
  }
  function openProcCtx(name) {
    const p = procByName(name) || { name }, items = (S.procMap || {})[name] || [];
    const row = (x, i) => { const m = x.kind === "meeting" ? meetingById(x.id) : null;
      return `<div class="pc-row"><span class="pc-ic">${icon(x.kind === "doc" ? "file" : x.kind === "meeting" ? "mic" : "chat")}</span><span class="pc-t"><b>${esc(m ? m.title : x.name || "Untitled")}</b><small>${x.kind === "doc" ? `Document${x.text ? ` · ${Math.round(x.text.length / 1000)}k characters` : ""}` : x.kind === "meeting" ? "Meeting" : "Chat"} · mapped ${esc(new Date(x.at).toLocaleDateString(undefined, { day: "numeric", month: "short" }))}</small></span>
        ${x.kind === "chat" && S.chats.some(c => c.id === x.id) ? `<button class="btn sm ghost" data-action="open-chat" data-id="${x.id}">Open</button>` : x.kind === "meeting" && m ? `<button class="btn sm ghost" data-action="meet-open" data-id="${m.id}">Open</button>` : ""}
        <button class="icon-btn sm" data-action="proc-unmap" data-name="${esc(name)}" data-i="${i}" title="Unmap">${icon("x")}</button></div>`; };
    modal(`<div class="modal-head"><span class="pp-ic big">${icon("process")}</span><h2>${esc(p.name)}</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body">${p.description ? `<p class="pp-sub">${esc(p.description)}</p>` : ""}${(p.steps || []).length ? `<ol class="pc-steps">${p.steps.map(st => `<li>${esc(st)}</li>`).join("")}</ol>` : ""}
        <h3 class="pc-h">Mapped context <small>${items.length}</small></h3>
        ${items.length ? `<div class="pc-list">${items.map(row).join("")}</div>` : `<p class="pp-none">Nothing is mapped yet. In a chat, use + › Map to a process; on a meeting, use Map to a process under Tags.</p>`}</div>
      <div class="modal-foot"><span class="grow"></span><button class="btn primary" data-action="proc-chat" data-name="${esc(name)}">${icon("chat")}New chat about this process</button></div>`, "pc-modal");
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
        <div class="mw-list">${f.processes.map((pr, i) => `<div class="mw-row"><span class="mw-n">${i + 1}</span><div><b>${esc(pr.name)}</b><small>${esc(trunc(pr.description, 140))}${pr.steps && pr.steps.length ? ` · ${pr.steps.length} steps` : ""}</small></div>${pr.hoursPerWeek ? `<em>${pr.hoursPerWeek} h/wk · ${Math.round(pr.hoursPerWeek * 46)} h/yr</em>` : "<span></span>"}<span class="mw-acts"><button class="btn sm ghost" data-action="proc-ctx" data-name="${esc(pr.name)}">${icon("process")}Context${procCount(pr.name) ? ` · ${procCount(pr.name)}` : ""}</button><button class="btn sm" data-action="mw-process" data-i="${i}">${icon("integrations")}See workflow</button></span></div>`).join("")}</div>` : ""}
      ${(f.opportunities || []).length ? `<div class="section-h" style="margin-top:30px"><h2>Ready for an agent</h2><p>Repetitive work Barry found in your feed.</p></div>
        <div class="mw-list">${f.opportunities.map((o, i) => `<div class="mw-row opp"><span class="mw-n">${icon("sparkles")}</span><div><b>${esc(o.title)}</b><small>${esc(trunc(o.evidence, 160))}</small></div>${o.hoursPerWeek ? `<em>~${o.hoursPerWeek} h/wk</em>` : "<span></span>"}<button class="btn sm primary" data-action="mw-opp" data-i="${i}">${icon("agents")}Build agent</button></div>`).join("")}</div>` : ""}
      <div class="section-h" style="margin-top:30px"><h2>Your models</h2><p>AI models built from your own work data, specific to you.</p></div>
      <div class="mw-models">${D.MODEL_TEMPLATES.map(t => { const built = myModels.find(a => a.template === t.id); return `<div class="mw-model ${built ? "built" : ""}"><span class="em">${t.icon}</span><b>${esc(t.name)}</b><p>${esc(t.blurb)}</p>
        <div class="row">${built ? `<button class="btn sm primary" data-action="run-agent" data-id="${built.id}">${icon("play")}Run</button><button class="btn sm" data-action="mw-build" data-t="${t.id}" title="Rebuild with the latest data">${icon("refresh")}Refresh</button><span class="badge ok">Built ${new Date(built.updatedAt).toLocaleDateString()}</span>` : `<button class="btn sm" data-action="mw-build" data-t="${t.id}">${icon("sparkles")}Build my ${esc(t.name)}</button>`}</div></div>`; }).join("")}</div>`;

    const body = { review, focus: focusTab, time: timeTab, work: workTab }[tab];
    return top + `<div class="page mywork ${ui.mwSeen ? "mw-seen" : ""}"><div class="page-inner">
      <h1 class="headline">Your work.<span>${f.source === "sample" ? "Sample insights." : `Insights from your Barry Feed · ${esc(st.from || "")} – ${esc(st.to || "")}`}</span></h1>
      <div id="mw-today">${ui.mwToday || ""}</div>
      <div class="mw-ask"><div class="mw-ask-box">${icon("pulse")}<input data-input="mw-ask" placeholder="Ask anything about your work…"><button class="send" data-action="mw-ask">${icon("arrowUp")}</button></div>
        <div class="chips">${asks.map(q => `<button data-action="mw-ask" data-text="${esc(q)}">${esc(q)}</button>`).join("")}</div></div>
      ${(f.days || []).length ? `<div class="mw-tiles">${tiles.map(([k, v, sub, field], i) => `<div class="mw-tile" style="--i:${i}"><small>${k}</small><b>${v}</b><span>${esc(sub)}</span><canvas data-spark="${field}"></canvas></div>`).join("")}</div>` : ""}
      <div class="mw-tabs" role="tablist">${tabs.map(([k, n]) => `<button role="tab" class="${k === tab ? "on" : ""}" data-action="mw-tab" data-tab="${k}">${n}</button>`).join("")}</div>
      <div class="mw-tab-body" data-tab="${tab}">${body}</div>
    </div></div>`;
  }
  const myCharts = [];
  function mountMyWork(scope) {
    for (let i = myCharts.length - 1; i >= 0; i--) { const c = myCharts[i], cv = c.canvas; if (!scope || !cv || !cv.isConnected || scope.contains(cv)) { try { c.destroy(); } catch {} myCharts.splice(i, 1); } }
    const f = feedSnapshot(); if (!f || !window.BarryViz) return;
    const B = window.BarryViz; const st = feedStats(f); const days = f.days || [];
    const quiet = !!ui.mwSeen, root = scope || document, was = B.Chart && B.Chart.defaults ? B.Chart.defaults.animation : undefined;
    if (quiet && B.Chart && B.Chart.defaults) B.Chart.defaults.animation = false;
    try { mountMyWorkCharts(f, B, st, days, root, scope, quiet); } finally { if (quiet && B.Chart && B.Chart.defaults) B.Chart.defaults.animation = was; }
    ui.mwSeen = true;
  }
  function mountMyWorkCharts(f, B, st, days, root, scope, quiet) {
    const short = d => new Date(d + "T12:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" });
    if (!scope) $$("canvas[data-spark]").forEach(cv => {
      const field = cv.dataset.spark; const data = days.map(x => field === "automation" ? Math.round(x.automation * 100) : x[field]);
      myCharts.push(new B.Chart(cv, { type: "line", data: { labels: days.map(x => x.date), datasets: [{ data, borderColor: field === "switches" ? "#D9902F" : field === "automation" ? "#E8412F" : "#524FC0", borderWidth: 1.8, pointRadius: 0, tension: 0.4, fill: false }] },
        options: { responsive: true, maintainAspectRatio: false, animation: quiet ? false : { duration: 1200, easing: "easeOutQuart" }, plugins: { legend: { display: false }, tooltip: { enabled: false } }, scales: { x: { display: false }, y: { display: false } } } }));
    });
    const mk = (sel, spec) => { const cv = root.querySelector(`canvas[data-chart="${sel}"]`); if (cv) myCharts.push(B.chart(cv, spec)); };
    if (days.length) mk("focus", { type: "area", labels: days.map(x => short(x.date)), datasets: [{ label: "Focus", data: days.map(x => x.focus) }, { label: "Deep focus", data: days.map(x => x.deep) }], unit: "min" });
    if (st.cats.length) mk("cats", { type: "doughnut", labels: st.cats.map(c => c[0]), datasets: [{ label: "Minutes", data: st.cats.map(c => c[1]) }], unit: "min" });
    if ((f.tools || []).length) mk("tools", { type: "bar", horizontal: true, labels: f.tools.map(t => t.name), datasets: [{ label: "Hours", data: f.tools.map(t => Math.round(t.minutes / 6) / 10) }], unit: "h" });
    if ((f.hours || []).length) mk("hours", { type: "bar", labels: f.hours.map(h => `${h.hour}:00`), datasets: [{ label: "Focus", data: f.hours.map(h => h.focus), color: "#524FC0" }], unit: "min" });
    const p = perfAnalysis(f); if (!p) return;
    const radar = root.querySelector('canvas[data-chart="radar"]');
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
    else { const a = newAgent(spec, { source: "mywork", template: tid, knowledge }); S.agents.unshift(a); toast(`${a.name} built from your work`); }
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
    const ag = chat && chat.agentId ? agentById(chat.agentId) : null, allow = ag && Array.isArray(ag.tools) ? ag.tools : null;
    return allConnectors().filter(c => !c.soon && isConnected(c.id) && S.connectors[c.id].enabled !== false && !off.includes(c.id) && (!allow || allow.includes(c.id)))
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
  function newChat() { ui.draftProcess = null; ui.view = "chat"; ui.chatId = null; ui.draftProjectId = null; ui.draftAgentId = null; ui.draftModel = null; ui.draftThink = null; ui.attachments = []; ui.draftText = ""; closeModal(); render(); focusComposer(); }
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
    "side-mini": () => { S.sideMini = !S.sideMini; save(); renderSide(); },
    "new-chat": newChat,
    "search": openSearch,
    "settings": () => { closeMenus(); openSettings(); },
    "go": el => { closeSlash(); go(el.dataset.view); },
    "open-chat": el => openChat(el.dataset.id),
    "chat-menu": el => { const c = S.chats.find(x => x.id === el.dataset.id); openMenu(el, [c && c.pinned ? { action: "chat-unpin", id: el.dataset.id, icon: "pinOff", label: "Unpin" } : { action: "chat-pin", id: el.dataset.id, icon: "pin", label: "Pin" }, { action: "rename-chat", id: el.dataset.id, icon: "edit", label: "Rename" }, { action: "move-chat", id: el.dataset.id, icon: "folder", label: "Move to project" }, { action: "delete-chat", id: el.dataset.id, icon: "trash", label: "Delete", danger: true }]); },
    "chat-pin": el => { closeMenus(); const c = S.chats.find(x => x.id === el.dataset.id); if (!c) return; c.pinned = nowISO(); save(); renderSide(); toast("Pinned"); },
    "chat-unpin": el => { closeMenus(); const c = S.chats.find(x => x.id === el.dataset.id); if (!c) return; c.pinned = null; save(); renderSide(); },
    "move-chat": el => { closeMenus(); moveToProjectPicker(el.dataset.id); },
    "move-chat-to": el => { closeModal(); moveChatToProject(el.dataset.chat, el.dataset.project || null); },
    "side-more": el => openMenu(el, [{ action: "go-more", id: "mywork", icon: "pulse", label: "My Work" }, { action: "go-more", id: "prompts", icon: "bookmark", label: "Prompts" }, { action: "go-more", id: "connectors", icon: "integrations", label: "Connectors" }, { action: "settings", icon: "settings", label: "Settings" }], "side"),
    "go-more": el => { closeMenus(); go(el.dataset.id); },
    "new-project": el => { closeMenus(); ui.moveAfterProject = el.dataset.move || null; projectEditor(null); },
    "project-save": el => {
      const name = (($('[data-input="project-name"]') || {}).value || "").trim(); if (!name) return;
      S.projects = S.projects || [];
      let p = S.projects.find(x => x.id === el.dataset.id);
      if (p) p.name = name; else { p = { id: "p-" + uid(), name, open: true, createdAt: nowISO() }; S.projects.unshift(p); }
      S.projectsOpen = true; save(); closeModal();
      if (ui.moveAfterProject) { moveChatToProject(ui.moveAfterProject, p.id); ui.moveAfterProject = null; } else renderSide();
    },
    "project-toggle": el => { const p = (S.projects || []).find(x => x.id === el.dataset.id); if (!p) return; p.open = p.open === false; save(); renderSide(); },
    "projects-toggle": () => { S.projectsOpen = S.projectsOpen === false; save(); renderSide(); },
    "project-new-chat": el => { newChat(); ui.draftProjectId = el.dataset.id; const p = (S.projects || []).find(x => x.id === el.dataset.id); if (p) p.open = true; render(); focusComposer(); },
    "project-menu": el => openMenu(el, [{ action: "project-new-chat", id: el.dataset.id, icon: "newChat", label: "New chat in project" }, { action: "project-rename", id: el.dataset.id, icon: "edit", label: "Rename" }, { action: "project-delete", id: el.dataset.id, icon: "trash", label: "Delete project", danger: true }]),
    "project-rename": el => { closeMenus(); const p = (S.projects || []).find(x => x.id === el.dataset.id); if (p) projectEditor(p); },
    "project-delete": el => {
      closeMenus(); const p = (S.projects || []).find(x => x.id === el.dataset.id); if (!p) return;
      if (!confirm(`Delete the project "${p.name}"? Its chats stay and move back to Recents.`)) return;
      S.chats.forEach(c => { if (c.projectId === p.id) c.projectId = null; }); S.projects = S.projects.filter(x => x !== p); save(); renderSide();
    },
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
      if (chat) { chat.agentId = a.id; touchRecentAgent(a.id); save(); renderMainKeepScroll(); toast(`${a.name} joined this chat`); }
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
    "ob-provider": async el => { if (await obEnsureCompany()) runProviderSignIn(el.dataset.p); },
    "mon-provider": el => runProviderSignIn(el.dataset.p),
    "mon-signin-choose": () => { if (ui.monitor) ui.monitor.sso = {}; renderSignInModal(); },
    "mon-signin-close": () => { bridge.call("monitorSsoCancel", {}); closeModal(); },
    "ob-back": () => obBack(),
    // Company code: Continue (or Return in the field) checks and saves it, then the step shows the company and how to sign in.
    "ob-org-continue": async () => {
      if (!(await obEnsureCompany())) return;
      renderOnboarding(); setTimeout(() => { const b = $("#onboard .sso-btn"); if (b) b.focus(); }, 30);
    },
    "ob-org-change": () => { const m = ui.monitor || {}; ui.ob.editOrg = true; ui.ob.org = ui.ob.org || m.orgCode || ""; renderOnboarding(); setTimeout(() => { const i = $('#onboard [data-ob="org"]'); if (i) { i.focus(); i.select(); } }, 30); },
    "ob-no-company": () => { ui.ob.noCompany = true; obGo("profile"); },
    // A job function, linked to the company's own team of that name when the admin set one up.
    "ob-dept": el => {
      const k = el.dataset.k, d = matchDept(ui.ob.departments || [], k);
      obKeep({ jobFunction: k, departmentId: d ? String(d.id) : "", department: d ? d.name : k === "other" ? "" : jobFunctionLabel(k) });
      if (k !== "other") ui.ob.otherText = ""; renderOnboarding();
    },
    "ob-dept-save": () => {
      const val = sel => { const i = $(`#onboard [data-ob="${sel}"]`); return i ? i.value.trim() : ""; };
      const k = ui.ob.p.jobFunction, other = k === "other" ? val("dept-other") : "";
      if (k === "other" && !other) { ui.ob.error = "Add your job function, or pick one above."; renderOnboarding(); return; }
      const deps = ui.ob.departments || [], dep = k === "other" ? null : deps.find(d => String(d.id) === String(ui.ob.p.departmentId || ""));
      // department: the company's own team when picked, otherwise the job function (the server matches it by name)
      obKeep({ jobFunctionOther: other, departmentId: dep ? String(dep.id) : "", department: dep ? dep.name : other || jobFunctionLabel(k) });
      obNext();
    },
    "ob-exp": el => { obKeep({ aiExperience: el.dataset.k }); renderOnboarding(); },
    "ob-sso-start": async () => {
      if (!(await obEnsureCompany())) return;
      ui.ob.ssoStarting = true; renderOnboarding();
      let r; try { r = await bridge.call("monitorSsoStart", {}); } catch (e) { r = { ok: false, message: String(e) }; }
      if (!ui.ob) return;
      ui.ob.ssoStarting = false;
      if (ui.monitor) ui.monitor.sso = r && r.sso ? r.sso : { state: "failed", errorType: r && r.errorType, message: r && r.message };
      if (ui.monitor && ui.monitor.sso && ui.monitor.sso.state === "completed") { ui.ob.signedIn = true; obGo("profile"); } else renderOnboarding();
    },
    "ob-sso-cancel": () => { bridge.call("monitorSsoCancel", {}); if (ui.monitor) ui.monitor.sso = {}; renderOnboarding(); },
    "ob-profile-save": () => {
      const v = k => { const i = $(`#onboard [data-prof="${k}"]`); return i ? i.value.trim() : ""; };
      if (!v("firstName")) { ui.ob.error = "Add your first name."; ui.ob.p.lastName = v("lastName"); renderOnboarding(); return; }
      obKeep({ firstName: v("firstName"), lastName: v("lastName"), position: v("position") });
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
    "mw-tab": el => {
      ui.mwTab = el.dataset.tab;
      const cur = $(".mw-tab-body"), tmp = document.createElement("div"); tmp.innerHTML = viewMyWork();
      const nb = tmp.querySelector(".mw-tab-body");
      if (!cur || !nb) { renderMain(); return; }
      $$(".mw-tabs button").forEach(b => { const on = b.dataset.tab === ui.mwTab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
      cur.style.minHeight = cur.offsetHeight + "px";   // hold the height so the page doesn't jump while the new tab draws
      cur.innerHTML = nb.innerHTML; cur.dataset.tab = ui.mwTab;
      cur.classList.remove("mw-swap"); void cur.offsetWidth; cur.classList.add("mw-swap");
      mountViz(cur); requestAnimationFrame(() => mountMyWork(cur));
      setTimeout(() => { cur.style.minHeight = ""; }, 320);
      const t = $(".mw-tabs"); if (t && t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: "start", behavior: "smooth" });
    },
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
    "viz-step-agent": el => {
      const v = vizSpecs.get(el.dataset.key); if (!v) return;
      const n = v.spec.nodes.find(x => String(x.id) === el.dataset.node); if (!n) return;
      const text = `Build an agent that takes over the "${n.label}" step of "${v.spec.title || "this process"}".${n.detail ? ` What happens there: ${String(n.detail).replace(/ · \d+% automatable$/, "")}.` : ""}${n.tool ? ` It works in ${n.tool}.` : ""} It should hand anything it isn't sure about to a person.`;
      if (ui.view === "chat") sendMain(text); else { newChat(); setTimeout(() => sendMain(text), 30); }
    },
    // ── chat widgets
    "wa-edit": el => { const w = wgOf(el); if (!w) return; w.st.edit = !w.st.edit; wgRedraw(w.m.id, w.key); },
    "wa-save": el => { const w = wgOf(el); if (!w) return; const vals = Object.assign({}, w.st.vals); $$("[data-wa]", w.host).forEach(i => { vals[i.dataset.wa] = i.value; }); w.st.vals = vals; w.st.edited = true; w.st.edit = false; save(); wgRedraw(w.m.id, w.key); },
    "wa-cancel": el => { const w = wgOf(el); if (!w) return; w.st.state = "cancelled"; save(); wgRedraw(w.m.id, w.key); toast("Cancelled. Nothing was sent"); },
    "wa-approve": el => {
      const w = wgOf(el); if (!w || w.st.state) return;
      const fin = Object.assign({}, w.spec, w.st.vals || {}); delete fin.cta;
      w.st.state = "approved"; save(); wgRedraw(w.m.id, w.key);
      const lines = [["To", fin.to], ["Cc", fin.cc], ["Subject", fin.subject], ...Object.entries(fin.fields || {})].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
      wgSay(w.chat, `Approved${w.st.edited ? " with my edits" : ""}. ${fin.title ? `${fin.title}. ` : ""}Do exactly this now with ${fin.tool || "the connected tool"}, then confirm what was done.\n\n${lines.join("\n")}${fin.body ? `\n\n${fin.body}` : ""}`);
    },
    "wf-chip": el => { const box = el.closest(".wf-chips"); if (!box) return; if (!box.dataset.multi) $$("button", box).forEach(b => b.classList.toggle("on", b === el)); else el.classList.toggle("on"); },
    "wf-submit": el => {
      const w = wgOf(el); if (!w) return;
      const vals = {};
      $$("[data-wf]", w.host).forEach(c => { const k = c.dataset.wf; vals[k] = c.classList.contains("wf-chips") ? $$("button.on", c).map(b => b.dataset.v).join(", ") : c.type === "checkbox" ? (c.checked ? "Yes" : "No") : c.value.trim(); });
      const miss = (w.spec.fields || []).filter(f => f.required && !vals[String(f.id || f.label)]).map(f => f.label || f.id);
      w.st.vals = vals;
      if (miss.length) { w.st.err = `Please fill in: ${miss.join(", ")}`; wgRedraw(w.m.id, w.key); return; }
      w.st.err = ""; w.st.state = "sent"; save(); wgRedraw(w.m.id, w.key);
      wgSay(w.chat, `Here are the details${w.spec.title ? ` for ${w.spec.title.toLowerCase()}` : ""}:\n${(w.spec.fields || []).map(f => `- ${f.label || f.id}: ${vals[String(f.id || f.label)] || "(left blank)"}`).join("\n")}`);
    },
    "wt-sort": el => { const h = wgHost(el); const vs = wgView[h.id] = wgView[h.id] || {}; if (vs.sort === el.dataset.k) vs.dir = -(vs.dir || 1); else { vs.sort = el.dataset.k; vs.dir = 1; } wgRedraw(h.dataset.mid, h.dataset.wkey); },
    "wt-all": el => { const h = wgHost(el); const vs = wgView[h.id] = wgView[h.id] || {}; vs.all = !vs.all; wgRedraw(h.dataset.mid, h.dataset.wkey); },
    "wt-export": el => { const w = wgOf(el); if (!w) return; const cols = (w.spec.columns && w.spec.columns.length ? w.spec.columns : Object.keys((w.spec.rows || [])[0] || {})).map(c => typeof c === "string" ? { key: c, label: c } : c); wgSaveRows(w.spec.title || "Barry table", wgRows(w.spec, cols), el.dataset.fmt); },
    "wd-toggle": el => { const w = wgOf(el); if (!w) return; const i = el.dataset.i; w.st.done = Object.assign({}, w.st.done, { [i]: !(w.st.done || {})[i] }); save(); wgRedraw(w.m.id, w.key); },
    "wd-copy": el => { const w = wgOf(el); if (!w) return; const done = w.st.done || {}; const text = (w.spec.items || []).map((it, i) => { const t = typeof it === "string" ? { text: it } : it; return `${done[i] ? "[x]" : "[ ]"} ${t.text || t.title}${t.due ? ` (due ${t.due})` : ""}${t.owner ? ` · ${t.owner}` : ""}`; }).join("\n"); bridge.call("copy", { text }); toast("Copied"); },
    "wd-export": el => { const w = wgOf(el); if (!w) return; const done = w.st.done || {}; wgSaveRows(w.spec.title || "To-do", [["Done", "Task", "Owner", "Due", "Priority"], ...(w.spec.items || []).map((it, i) => { const t = typeof it === "string" ? { text: it } : it; return [done[i] ? "Yes" : "No", t.text || t.title || "", t.owner || "", t.due || "", t.priority || ""]; })], "xlsx"); },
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
    "share-open": el => openShare(el.dataset.kind, el.dataset.id),
    "share-pick": el => { const sh = ui.share; if (!sh) return; const r = (sh.rows || []).find(x => x.key === el.dataset.key); if (!r) return; if (sh.sel.some(x => x.key === r.key)) sh.sel = sh.sel.filter(x => x.key !== r.key); else if (sh.kind === "handover") sh.sel = [r]; else sh.sel.push(r); sh.q = ""; shareSearch(""); },
    "share-unpick": el => { const sh = ui.share; if (!sh) return; sh.sel = sh.sel.filter(x => x.key !== el.dataset.key); renderShare(); },
    "share-find": el => { const i = $("#layer [data-input=share-q]"); if (i) i.value = el.dataset.q; shareSearch(el.dataset.q); },
    "share-bank": () => { const sh = ui.share; const a = sh && S.agents.find(x => x.id === sh.id); if (!a) return; a.inBank = !a.inBank; touchAgent(a); closeModal(); ui.share = null; if (ui.view === "agent") renderEditorKeep(); toast(a.inBank ? "Shared with everyone in the Company bank" : "Removed from the Company bank"); },
    "share-send": () => shareSend(),
    "shared-open": el => { ui.view = "meeting"; ui.mtLive = false; ui.meetingId = "sh-" + el.dataset.sid; render(); },
    "shared-agent": el => {
      const x = ui.inbox.items.find(i => i.ShareId === el.dataset.sid); if (!x) return; const a = x.Payload || {};
      modal(`<div class="modal-head"><h2>${esc(x.Title || a.name)}</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
        <div class="modal-body"><p class="mt-shared">${icon("share")}Shared with you by <b>${esc((x.From || {}).Name || "a colleague")}</b>${x.Message ? `: “${esc(x.Message)}”` : ""}</p><p>${esc(a.description || "")}</p>${a.training ? `<p class="sh-fine">${icon("flask")}Trained · ${a.training.score}%</p>` : ""}</div>
        <div class="modal-foot"><span class="grow"></span><button class="btn primary" data-action="shared-agent-add" data-sid="${esc(x.ShareId)}">${icon("plus")}Add to my agents</button></div>`);
    },
    "shared-agent-add": el => {
      const x = ui.inbox.items.find(i => i.ShareId === el.dataset.sid); if (!x) return; const p = x.Payload || {};
      const a = newAgent(Object.assign({}, p, { name: p.name || x.Title }), { source: "shared" }); a.sharedFrom = (x.From || {}).Name || ""; a.knowledge = p.knowledge || []; a.formFields = p.formFields || []; a.model = p.model || null;
      S.agents.unshift(a); save(); closeModal(); openAgent(a.id); toast(`${a.name} added to your agents`);
    },
    "meet-start": () => meetStart(),
    "meet-side": () => { S.meetSideOff = !S.meetSideOff; save(); renderMainKeepScroll(); },
    "meet-stop": () => meetStop(),
    "meet-pause": () => meetPause(),
    "meet-source": el => { S.meetSource = el.dataset.k; save(); renderMain(); },
    "moment-jump": el => meetJump(el.dataset.id, +el.dataset.t),
    "prep-open": el => { ui.prepEventId = el.dataset.ev; ui.meetingId = null; ui.mtLive = false; ui.view = "meetings"; renderMainKeepScroll(); },
    "prep-ask": el => { const ev = ((ui.cal || {}).events || []).find(e => e.id === el.dataset.ev); if (!ev) return; const d = prepDoc(prepFor(ev)); newChat(); ui.attachments = [{ name: `Prep · ${ev.title}.md`, chars: d.length, text: d }]; refreshComposer(); const t = $('[data-composer="main"]'); if (t) { t.value = "What should I push for in this meeting, and what might come up?"; ui.draftText = t.value; autosize(t); t.focus(); } },
    "meet-open": el => { const mt = meetingById(el.dataset.id); if (ui.rec && mt && mt.status === "recording") { ui.mtLive = true; ui.meetingId = null; } else { ui.mtLive = false; if (ui.meetingId !== el.dataset.id) { ui.mtTab = "summary"; ui.mtChatOpen = null; } ui.meetingId = el.dataset.id; } ui.view = "meeting"; render(); },
    "mt-tab": el => { ui.mtTab = el.dataset.t; $$(".mt-tabs [data-action=mt-tab]").forEach(b => { const on = b.dataset.t === ui.mtTab; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); }); $$(".mt-tabpanel").forEach(p => { p.hidden = p.dataset.t !== ui.mtTab; }); const tp = $(`.mt-tabpanel[data-t="${ui.mtTab}"]`); if (tp) tp.scrollIntoView({ block: "start", behavior: "smooth" }); },
    "mt-at": el => meetJump(el.dataset.id, +el.dataset.s),
    "meet-resum": async el => {
      const mt = meetingById(el.dataset.id); if (!mt || mt.shared || mt.status === "processing") return;
      mt.status = "processing"; mt.step = "report"; if (ui.mtProg) delete ui.mtProg[mt.id]; meetProgStage(mt.id, "report"); save(); renderMainKeepScroll();
      try { await meetReport(mt); mt.sheet = null; mt.status = "ready"; delete mt.error; meetDesignSheet(mt); } catch (e) { mt.status = "failed"; mt.error = e.message || String(e); }
      mt.step = null; if (ui.mtProg) delete ui.mtProg[mt.id]; save(); renderMainKeepScroll();
    },
    "meet-live": () => { ui.mtLive = true; ui.view = "meetings"; render(); },
    "mt-day": el => { ui.mtCal.day = el.dataset.d; $$("#mt-cal-track .mt-day.on").forEach(b => b.classList.remove("on")); $$(`#mt-cal-track .mt-day[data-key="${el.dataset.key}"]`).forEach(b => b.classList.add("on")); mtGoToDay(el.dataset.d); },
    "mt-cal-open": () => {
      ui.mtCal.open = !ui.mtCal.open; const cal = $("#mt-cal"); if (!cal) return renderMain();
      const list = (S.meetings || []).slice().sort((a, b) => (b.startedAt || "").localeCompare(a.startedAt || ""));
      const tmp = document.createElement("div"); tmp.innerHTML = meetCalHTML(list); cal.replaceWith(tmp.firstElementChild); mtCalBind();
    },
    "mt-cal-nav": el => { const track = $("#mt-cal-track"); if (!track) return; track.scrollBy({ left: (+el.dataset.d) * track.clientWidth, behavior: "smooth" }); },
    "meet-speaker": el => { if (String(el.dataset.id).startsWith("sh-")) return toast("Only the person who shared it can name speakers"); openSpeaker(el.dataset.id, el.dataset.sp); },
    "meet-play": el => { if (String(el.dataset.id).startsWith("sh-")) return toast("The recording stays with the person who shared it"); meetPlay(el); },
    "meet-retry": el => meetProcess(el.dataset.id),
    "meet-task": el => { if (String(el.dataset.id).startsWith("sh-")) return; const mt = meetingById(el.dataset.id); if (!mt) return; mt.done = Object.assign({}, mt.done, { [el.dataset.i]: !(mt.done || {})[el.dataset.i] }); save(); renderMainKeepScroll(); },
    "sp-me": el => A["sp-save"]({ dataset: { id: el.dataset.id, sp: el.dataset.sp }, spName: meName(), me: true }),
    "sp-notme": el => { const mt = meetingById(el.dataset.id), s = mt && mt.speakers[el.dataset.sp]; if (!s) return; s.me = false; if (s.name === meName()) s.name = ""; s.auto = false; s.profileId = null; save(); renderMainKeepScroll(); openSpeaker(mt.id, el.dataset.sp); },
    "sp-save": el => {
      const mt = meetingById(el.dataset.id), sp = el.dataset.sp; if (!mt || !mt.speakers[sp]) return;
      const name = (el.spName != null ? el.spName : (($('[data-input="sp-name"]') || {}).value || "")).trim();
      if (name && voiceCompanyOn() && (S.voiceConsent == null || (S.voiceConsent && S.voiceConsent.v < 2))) { const d = { id: el.dataset.id, sp }; voiceConsentModal(() => A["sp-save"]({ dataset: d, spName: name, me: el.me })); return; }   // asked before the first voice is kept, and again when what's kept changed
      const s = mt.speakers[sp];
      if (el.me) setMe(mt, sp, false); else if (s.me && name !== meName()) s.me = false;
      s.name = name; s.auto = false; delete s.by; delete s.suggest;
      const twin = name && liveSpeakers(mt).find(x => x !== sp && (el.me ? mt.speakers[x].me : (mt.speakers[x].name || "").toLowerCase() === name.toLowerCase()));
      if (twin) { const keep = (mt.speakers[twin].seconds || 0) >= (s.seconds || 0) ? twin : sp, other = keep === twin ? sp : twin; mt.speakers[keep].name = name; mt.speakers[keep].auto = false; if (el.me) mt.speakers[keep].me = true; mergeSpeaker(mt, other, keep); }
      const live = twin ? (mt.speakers[sp].mergedInto || sp) : sp;
      const prof = name ? saveVoice(mt, live, name) : null;
      if (prof) toast(twin ? `Merged: ${name} was split into two speakers` : el.me ? "Saved. Barry will recognise you in the next meetings" : voiceSampleOn() ? `Saved. Barry will recognise ${name} in the next meetings` : `Saved ${name}`);
      else if (!name) s.profileId = null;
      save(); closeModal(); renderMainKeepScroll();
      const next = spOrder(mt).find(x => !mt.speakers[x].name && x !== sp); if (next && name) setTimeout(() => openSpeaker(mt.id, next), 120);
    },
    "voice-forget": el => { const v = (S.voices || []).find(x => x.id === el.dataset.id); if (!v || !confirm(`Forget ${v.name}'s voice? Barry deletes their voice sample from this Mac. Names and transcripts stay.`)) return; forgetVoices(x => x.id === v.id); toast(`Forgot ${v.name}'s voice`); },
    "voice-record-me": () => { if (!voiceSampleOn()) { S.voiceConsent = S.voiceConsent || null; voiceConsentModal(() => { openSettings("meetings"); voiceRecordMe(); }); return; } voiceRecordMe(); },
    "voice-play": el => voicePlay(el.dataset.id),
    "voice-upgrade": () => voiceConsentModal(() => openSettings("meetings")),
    "voice-rename": el => { const v = (S.voices || []).find(x => x.id === el.dataset.id); if (!v) return; const n = (prompt("Name", v.name) || "").trim(); if (!n || n === v.name) return;
      for (const m of S.meetings || []) for (const x of Object.values(m.speakers || {})) if (x.profileId === v.id && !x.me) x.name = n;
      v.name = n; v.updatedAt = nowISO(); save(); renderSettings(); toast(`Renamed to ${n} in your meetings`); },
    "voice-open-meeting": el => { closeModal(); A["meet-open"](el); },
    "voice-forget-all": () => { if (!(S.voices || []).length && !(S.meetings || []).some(m => Object.values(m.speakers || {}).some(x => x.print))) { toast("No voices to forget"); return; } if (!confirm("Forget every voice? Barry deletes every voice sample from this Mac. Names and transcripts stay.")) return; forgetVoices(() => true); toast("All voices forgotten"); },
    "voice-consent-yes": () => { if (!$("#vc-ack") || !$("#vc-ack").checked) { toast("Tick the box to confirm people know"); return; } S.voiceConsent = { at: nowISO(), v: 2 }; save(); const k = ui.voiceAfter; ui.voiceAfter = null; closeModal(); toast("Voice memory is on"); ensureVoiceSamples(); if (k) k(); else if ($("#layer .set-win")) renderSettings(); },
    "voice-consent-no": () => { S.voiceConsent = false; save(); const k = ui.voiceAfter; ui.voiceAfter = null; closeModal(); if (k) k(); },
    "voice-toggle": () => { if (S.voiceConsent) { if (confirm("Turn off voice memory? Barry stops recognising voices and deletes every saved voice sample from this Mac. Names and transcripts stay.")) { S.voiceConsent = false; forgetVoices(() => true); } } else { S.voiceConsent = null; voiceConsentModal(() => openSettings("meetings")); return; } save(); renderSettings(); },
    "meet-ask": el => { const mt = meetingById(el.dataset.id); if (!mt) return; newChat(); attachMeeting(mt); refreshComposer(); const t = $('[data-composer="main"]'); if (t) { t.value = "What did we decide, and who's doing what?"; autosize(t); t.focus(); } },
    "meet-automate": el => { const mt = meetingById(el.dataset.id); if (!mt) return; newChat(); attachMeeting(mt); setTimeout(() => sendMain("From this meeting, map the process we discussed as a workflow and score which steps an agent could take over. Then list the action items as a checklist."), 40); },
    "meet-export": async el => { const mt = meetingById(el.dataset.id); if (!mt) return; const doc = meetingDoc(mt); let r; try { r = await bridge.call("saveFile", { name: `${mt.title}.docx`, format: "docx", content: doc, html: md(doc) }); } catch (e) { r = { ok: false, message: String(e) }; } if (r && r.ok) toast("Saved"); else if (r && !r.cancelled) toast(`Couldn't save: ${r.message || "unknown error"}`); },
    "meet-start-event": el => { const ev = ((ui.cal || {}).events || []).find(e => e.id === el.dataset.ev); if (ev) { ui.prepEventId = null; meetStart({ event: ev }); } },
    "cal-connect": async () => { let r; try { r = await bridge.call("calendarAccess", {}); } catch { r = null; } if (r) { ui.cal = { status: r.status, events: r.events || [], at: Date.now() }; } if (r && r.status === "granted") toast("Calendar connected"); else if (r && r.status === "denied") toast("Calendar access is off in System Settings"); if ($("#layer .set-win")) { await loadMeetPrefs(); renderSettings(); } renderMainKeepScroll(); },
    "cal-settings": () => bridge.call("calendarOpenSettings", {}),
    "mt-pref": async el => { const k = el.dataset.k, pr = ui.meetPrefs || {}; const v = !(pr[k] !== false); try { ui.meetPrefs = Object.assign({}, pr, await bridge.call("meetingPrefs", { [k]: v })); } catch { ui.meetPrefs = Object.assign({}, pr, { [k]: v }); } renderSettings(); },
    "sp-fill": el => { const i = $('[data-input="sp-name"]'); if (i) { i.value = el.dataset.name; i.focus(); } $$(".sp-pick").forEach(b => b.classList.toggle("on", b === el)); },
    "meet-followup": el => { closeMenus(); meetFollowup(el.dataset.id); },
    "fu-copy": () => { const t = `Subject: ${($("#fu-subj") || {}).value || ""}\n\n${($("#fu-text") || {}).value || ""}`; bridge.call("copy", { text: t }); toast("Copied"); },
    "fu-mail": () => { const to = (($("#fu-to") || {}).value || "").split(/[,;\s]+/).filter(x => /@/.test(x)).join(","), su = ($("#fu-subj") || {}).value || "", body = ($("#fu-text") || {}).value || ""; bridge.call("openExternal", { url: `mailto:${encodeURIComponent(to).replace(/%2C/g, ",").replace(/%40/g, "@")}?subject=${encodeURIComponent(su)}&body=${encodeURIComponent(body)}` }); toast("Opened in your mail app"); },
    "meet-tracker": el => { const mt = meetingById(el.dataset.id), tr = trackerConn(); if (!mt || !tr) return; newChat(); ui.draftMcpOff = (ui.draftMcpOff || []).filter(x => x !== tr.id); attachMeeting(mt); refreshComposer(); const t = $('[data-composer="main"]'); if (t) { t.value = `Create the open action items from this meeting in ${tr.name}: one item each, with the owner and due date, and link back to the meeting title in the description.`; ui.draftText = t.value; autosize(t); t.focus(); } },
    "week-review": () => weekReview(),
    "week-dismiss": () => { S.weekSeen = weekKey(); save(); const b = $(".wk-banner"); if (b) b.remove(); },
    "meet-lang": el => {
      closeMenus(); const mt = meetingById(el.dataset.id); if (!mt) return; const cur = mt.reportLang || mt.lang || "";
      modal(`<div class="modal-head"><span class="pp-ic big">${icon("globe")}</span><h2>Report language</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
        <div class="modal-body"><p class="pp-sub">Barry rewrites the report, action items and tags in the language you choose. The transcript stays as it was said${mt.lang ? ` (${esc(langName(mt.lang))})` : ""}.</p>
        <div class="lang-grid">${(mt.lang ? [[mt.lang, `${langName(mt.lang)} · as spoken`]] : []).concat(LANGS.filter(x => x[0] !== langCode(mt.lang))).map(([v, l]) => `<button class="lang-opt ${langCode(cur) === v ? "on" : ""}" data-action="meet-lang-go" data-id="${mt.id}" data-lang="${v}">${esc(l)}</button>`).join("")}</div></div>`, "lang-modal");
    },
    "meet-lang-go": async el => {
      const mt = meetingById(el.dataset.id); if (!mt) return; closeModal();
      mt.reportLangOverride = el.dataset.lang === mt.lang ? "same" : el.dataset.lang;
      mt.status = "processing"; mt.step = "report"; if (ui.mtProg) delete ui.mtProg[mt.id]; meetProgStage(mt.id, "report"); save(); renderMainKeepScroll();
      try { await meetReport(mt); mt.sheet = null; mt.status = "ready"; mt.step = null; toast(`Report rewritten in ${langName(mt.reportLang || mt.lang)}`); meetDesignSheet(mt); }
      catch (e) { mt.status = "ready"; mt.step = null; toast("Couldn't rewrite the report. Try again"); }
      if (ui.mtProg) delete ui.mtProg[mt.id]; save(); renderMainKeepScroll();
    },
    "set-theme": el => { S.settings.theme = el.dataset.v; save(); applyTheme(S.settings.theme); renderSettings(); },
    "meet-tag-add": el => {
      const mt = meetingById(el.dataset.id); if (!mt) return;
      modal(`<div class="modal-head"><h2>Add a tag</h2></div><div class="modal-body"><input class="input" data-input="meet-tag" data-id="${mt.id}" placeholder="e.g. Partner portal, Acme, Q1 budget" autofocus></div>
        <div class="modal-foot"><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" data-action="meet-tag-save" data-id="${mt.id}">Add</button></div>`);
    },
    "meet-tag-save": el => { const mt = meetingById(el.dataset.id), v = (($('[data-input="meet-tag"]') || {}).value || "").trim(); if (mt && v) { const t = meetTags(mt).slice(); if (!t.some(x => x.toLowerCase() === v.toLowerCase())) t.push(v.slice(0, 40)); mt.tags = t; save(); } closeModal(); renderMainKeepScroll(); },
    "meet-tag-rm": el => { const mt = meetingById(el.dataset.id); if (!mt) return; const t = meetTags(mt).slice(); t.splice(+el.dataset.i, 1); mt.tags = t; save(); renderMainKeepScroll(); },
    "proc-pick": el => { closeMenus(); procPicker({ kind: el.dataset.kind || "chat", id: el.dataset.id }); },
    "proc-choose": el => procChoose(el.dataset.name),
    "proc-new": el => { const n = el.dataset.name; S.processes = S.processes || []; if (!S.processes.some(p => p.name.toLowerCase() === n.toLowerCase())) S.processes.push({ name: n, description: "", steps: [], createdAt: nowISO() }); procChoose(n); },
    "proc-ctx": el => { closeMenus(); openProcCtx(el.dataset.name); },
    "proc-clear": el => { const chat = currentChat(); if (chat) chat.processName = null; else ui.draftProcess = null; save(); refreshChips(); },
    "proc-unmap": el => { const l = (S.procMap || {})[el.dataset.name]; if (!l) return; l.splice(+el.dataset.i, 1); const c = l.length; save(); openProcCtx(el.dataset.name); if (!c) toast("Nothing is mapped to this process now"); },
    "proc-unmap-meeting": el => { const l = (S.procMap || {})[el.dataset.name]; if (!l) return; S.procMap[el.dataset.name] = l.filter(x => !(x.kind === "meeting" && x.id === el.dataset.id)); save(); renderMainKeepScroll(); },
    "proc-chat": el => { const n = el.dataset.name; closeModal(); newChat(); ui.draftProcess = n; refreshChips(); focusComposer(); },
    "meet-reidentify": el => {
      const mt = meetingById(el.dataset.id); if (!mt) return;
      const mins = Math.max(1, Math.round((mt.durationSec || 0) / 60));
      if (!confirm(`Re-identify the speakers in "${mt.title}"? Barry sends the recording to ElevenLabs again with your saved voice samples (about $${(mins / 60 * 0.4).toFixed(2)} for ${mins} min), then rewrites the notes. Names you typed in this meeting are replaced.`)) return;
      mt.retryKeepsTranscript = false; mt.segments = null;
      meetProcess(mt.id).finally(() => { delete mt.retryKeepsTranscript; save(); });
      renderMainKeepScroll();
    },
    "meet-rerun": el => { const mt = meetingById(el.dataset.id); if (mt) meetRerun(mt).then(ok => toast(ok ? `${mt.title} re-analysed` : "Couldn't re-analyse it. The meeting shows what went wrong")); },
    "meet-rerun-all": () => meetRerunAll(),
    "mtc-send": el => mtcSend(el.dataset.id),
    "mtc-ask": el => mtcSend(el.dataset.id, el.dataset.q),
    "mtc-close": () => { const mt = meetingById(ui.mtChatOpen); ui.mtChatOpen = null; if (mt) mtcRepaint(mt); },
    "mtc-clear": el => { const mt = meetingById(el.dataset.id); if (!mt) return; mt.chat = []; if (!mt.shared) save(); mtcRepaint(mt); },
    "sheet-ai": el => { const mt = meetingById(el.dataset.id); if (mt && !ui.sheetBusy[mt.id]) meetDesignSheet(mt, true); },
    "meet-dl": el => { const mt = meetingById(el.dataset.id); if (!mt) return; openMenu(el, [{ action: "meet-pdf", id: mt.id, icon: "file", label: "Summary sheet (PDF)" }, { action: "meet-export", id: mt.id, icon: "download", label: "Full notes (Word)" }]); },
    "meet-pdf": async el => {
      const mt = meetingById(el.dataset.id); if (!mt || !mt.report) { toast("There's no summary to save yet"); return; }
      let r; try { r = await bridge.call("saveFile", { name: `${mt.title} – summary.pdf`, format: "pdf", html: meetPdfHTML(mt) }); } catch (e) { r = { ok: false, message: String(e) }; }
      if (r && r.ok) toast(`Saved ${r.name || "the PDF"}`); else if (r && !r.cancelled) toast((r && r.message) || "Couldn't save the PDF");
    },
    "meet-menu": el => {
      const mt = meetingById(el.dataset.id); if (!mt || mt.shared) return; const id = mt.id;
      openMenu(el, [
        { action: "meet-rename", id, icon: "edit", label: "Rename" },
        mt.pinned ? { action: "meet-pin", id, icon: "pinOff", label: "Unpin" } : { action: "meet-pin", id, icon: "pin", label: "Pin" },
        { action: "meet-share", id, icon: "share", label: "Share" },
        ...(mt.report && !mt.empty ? [{ action: "meet-followup", id, icon: "mail", label: "Draft follow-up email" }, { action: "meet-lang", id, icon: "globe", label: "Report language…" }] : []),
        ...(canRerun(mt) ? [{ action: "meet-rerun", id, icon: "refresh", label: "Rerun analysis" }] : []),
        ...(canRerun(mt) && mt.source !== "upload" ? [{ action: "meet-reidentify", id, icon: "user", label: "Re-identify speakers" }] : []),
        { action: "meet-delete", id, icon: "trash", label: "Delete", danger: true },
      ]);
      // Keep the menu inside the window when it opens from the right-hand header.
      const m = $("[data-menu]"); if (m) { const r = m.getBoundingClientRect(); if (r.right > window.innerWidth - 8) m.style.left = (window.innerWidth - r.width - 8) + "px"; }
    },
    "meet-rename": el => {
      closeMenus(); const mt = meetingById(el.dataset.id); if (!mt) return;
      modal(`<div class="modal-head"><h2>Rename meeting</h2></div><div class="modal-body"><input class="input" data-input="meet-rename" data-id="${mt.id}" value="${esc(mt.title || "")}" autofocus></div>
        <div class="modal-foot"><button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" data-action="meet-rename-save" data-id="${mt.id}">Save</button></div>`);
      setTimeout(() => { const i = $('[data-input="meet-rename"]'); if (i) { i.focus(); i.select(); } }, 30);
    },
    "meet-rename-save": el => { const mt = meetingById(el.dataset.id), v = (($('[data-input="meet-rename"]') || {}).value || "").trim(); if (mt && v) { mt.title = v; mt.autoTitle = false; save(); } closeModal(); renderMainKeepScroll(); },
    "meet-pin": el => { closeMenus(); const mt = meetingById(el.dataset.id); if (!mt) return; mt.pinned = mt.pinned ? null : nowISO(); save(); renderMainKeepScroll(); toast(mt.pinned ? "Pinned" : "Unpinned"); },
    "meet-share": el => { closeMenus(); openShare("meeting", el.dataset.id); },
    "meet-delete": el => {
      closeMenus(); const mt = meetingById(el.dataset.id); if (!mt || !confirm(`Delete "${mt.title}"? Its recording, transcript and report are removed from this Mac. Saved voices stay.`)) return; bridge.call("meetingDelete", { id: mt.id }); S.meetings = S.meetings.filter(x => x !== mt); ui.meetingId = null; save(); go("meetings"); toast("Meeting deleted"); },
    "meet-picker": () => { closeMenus(); openMeetingPicker(); },
    "meet-attach": el => { const mt = meetingById(el.dataset.id); if (!mt) return; closeModal(); attachMeeting(mt); refreshComposer(); focusComposer(); toast("Meeting added to the message"); },
    "train-agent": el => { closeMenus(); trainAgent(el.dataset.id); },
    "train-results": el => openTraining(el.dataset.id),
    "train-improve": el => improveFromTraining(el.dataset.id),
    "deploy-agent": el => openDeploy(el.dataset.id),
    "deploy-target": el => { ui.deployTarget = el.dataset.t; $$("#layer .dp-t").forEach(b => b.classList.toggle("on", b.dataset.t === ui.deployTarget)); },
    "deploy-confirm": el => deployAgent(el.dataset.id),
    "agents-tab": el => { ui.agentsTab = el.dataset.tab; ui.agentCats.clear(); ui.view = "agents"; render(); },
    "agent-cat": el => { const c = el.dataset.cat; ui.agentCats.has(c) ? ui.agentCats.delete(c) : ui.agentCats.add(c); renderMain(); },
    "create-agent": () => {
      const a = newAgent({ name: "Untitled agent", icon: "agents", description: "", instructions: "Persona: You are …\n\nTask: …\n\nSteps:\n1. …\n\nFormat: …\n\nGuardrails: …", category: "Productivity" }, { source: "user" });
      S.agents.unshift(a); save(); openAgent(a.id);
      setTimeout(() => { const n = $('[data-field="name"]'); if (n) { n.focus(); n.select(); } }, 30);
    },
    "build-ai": () => openBuildWithAI(),
    "handover-open": el => {
      closeModal(); openShare("handover", "me");
      const x = el.dataset.sid && ((ui.inbox && ui.inbox.items) || []).find(i => i.ShareId === el.dataset.sid);
      if (x && ui.share) { const p = x.Payload || {}, to = p.to || {}; if (to.EmployeeId || to.Name) ui.share.sel = [{ kind: "person", key: "p:" + (to.EmployeeId || to.Name), id: to.EmployeeId, name: to.Name, sub: to.Team || "" }]; ui.share.lastDay = String(p.lastDay || "").slice(0, 10); ui.share.requestSid = x.ShareId; renderShare(); }
    },
    "ho-open": el => openPickup(el.dataset.sid),
    "ho-pickup": el => pickUpHandover(el.dataset.sid),
    "ho-later": el => { ui.hoLater = ui.hoLater || new Set(); ui.hoLater.add(el.dataset.sid); const hb = $("#ho-banners"); if (hb) hb.innerHTML = handoverBannersHTML(); },
    "auto-build": el => {
      const p = ((ui.patterns || {}).list || []).find(x => patKey(x) === el.dataset.k); if (!p) return;
      const [a, b] = p.apps;
      openBuildWithAI(`I go back and forth between ${appShort(a)} and ${appShort(b)} about ${p.perWeek} times a week, a few minutes each time. What I do there: `);
      ui.buildFrom = { key: patKey(p), minutes: Math.max(1, Math.round(p.avgSeconds / 60)) };
    },
    "auto-off": el => { S.patternsOff[el.dataset.k] = nowISO(); save(); autoRepaint(); toast("Barry won't suggest that one again"); },
    "ts-copy": () => {
      const st = savedStats(); if (!st.runs) return;
      const text = [`Time I saved with Barry agents`, `This month: ${fmtMin(st.month)} over ${st.monthRuns} run${st.monthRuns === 1 ? "" : "s"}`, `Since ${new Date(st.since).toLocaleDateString()}: ${fmtMin(st.total)} over ${st.runs} run${st.runs === 1 ? "" : "s"}`, "", "By agent:",
        ...st.by.map(b => `- ${b.name}: ${fmtMin(b.minutes)} (${b.runs} run${b.runs === 1 ? "" : "s"}, about ${fmtMin(Math.round(b.minutes / b.runs))} each)`), "", "Estimated from how long each task takes by hand."].join("\n");
      Promise.resolve(bridge.call("copy", { text })).catch(() => {}); toast("Copied. Paste it into your review or a message");
    },
    "build-go": runBuildWithAI,
    "copy-agent": el => {
      const src = agentById(el.dataset.id); if (!src) return;
      const a = newAgent(src, { source: "bank-copy", knowledge: (src.knowledge || []).slice(), model: src.model || null, triggers: src.triggers ? JSON.parse(JSON.stringify(src.triggers)) : undefined, builtin: src.builtin, sharedFrom: src.sharedFrom });
      S.agents.unshift(a); save(); toast(`${a.name} added to your agents`); openAgent(a.id);
    },
    "delete-agent": () => {
      const a = editableAgent(); if (!a || !confirm(`Delete “${a.name}”? This can't be undone.`)) return;
      S.agents = S.agents.filter(x => x.id !== a.id); S.recentAgents = S.recentAgents.filter(x => x !== a.id); save();
      ui.view = "agents"; render(); toast("Agent deleted");
    },
    "toggle-bank": () => { const a = editableAgent(); if (!a) return; a.inBank = !a.inBank; touchAgent(a); renderEditorKeep(); toast(a.inBank ? "Shared to the Company bank" : "Removed from the Company bank"); },
    "emoji-pick": el => { if ($(".emoji-pop")) closeMenus(); else emojiPicker(el); },
    "emoji-set": el => { const a = editableAgent(); if (!a) return; a.icon = el.dataset.emoji; touchAgent(a); closeMenus(); renderEditorKeep(); renderSide(); },
    "expand-instr": openInstructionsEditor,
    "close-modal-rerender": () => { closeModal(); if (ui.view === "agent") renderEditorKeep(); },
    "set-input": el => { const a = editableAgent(); if (!a) return; a.inputType = el.dataset.type; if (a.inputType === "form" && !(a.formFields || []).length) a.formFields = [{ id: uid(), label: "Details", placeholder: "", multiline: true }]; touchAgent(a); renderEditorKeep(); },
    "add-field": () => { const a = editableAgent(); if (!a) return; a.formFields = a.formFields || []; a.formFields.push({ id: uid(), label: "New field", placeholder: "", multiline: false }); touchAgent(a); renderEditorKeep(); },
    "del-field": el => { const a = editableAgent(); if (!a) return; a.formFields.splice(+el.dataset.i, 1); touchAgent(a); renderEditorKeep(); },
    "attach-knowledge": () => pickFiles("knowledge"),
    "del-knowledge": el => { const a = editableAgent(); if (!a) return; a.knowledge.splice(+el.dataset.i, 1); touchAgent(a); renderEditorKeep(); },
    "toggle-tool": el => {
      const a = editableAgent(); if (!a) return;
      const conn = allConnectors().filter(c => !c.soon && isConnected(c.id)).map(c => c.id), id = el.dataset.tool;
      let list = Array.isArray(a.tools) ? a.tools.slice() : conn.slice();
      list = list.includes(id) ? list.filter(x => x !== id) : [...list, id];
      a.tools = list; touchAgent(a); el.classList.toggle("on");
    },
    "ag-trig-toggle": el => { const a = editableAgent(); if (!a) return; const tr = agTrig(a), k = el.dataset.k; tr[k].on = !tr[k].on; if (k === "schedule" && tr.schedule.on) a.lastScheduled = null; touchAgent(a); renderEditorKeep(); },
    "agent-run-now": el => { const a = S.agents.find(x => x.id === el.dataset.id); if (!a) return; if (agentAutoRun(a, "manual")) { toast(`${a.name} is running. The result appears under Activity`); renderEditorKeep(); } },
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
    "open-settings-tab": el => openSettings(el.dataset.tab),
    "set-tab": el => { if (ui.setTab === el.dataset.tab) return; ui.setTab = el.dataset.tab; renderSettings(); },
    "set-open-connectors": () => { closeModal(); go("connectors"); },
    "profile-save": async () => {
      const v = k => { const i = $(`#layer [data-prof-set="${k}"]`); return i ? i.value.trim() : ""; };
      if (!v("firstName")) { const o = $('[data-test-out="profile"]'); if (o) { o.className = "test-out bad"; o.textContent = "Add your first name."; } return; }
      const jf = v("jobFunction"), patch = { firstName: v("firstName"), lastName: v("lastName"), jobFunction: jf, jobFunctionOther: jf === "other" ? v("jobFunctionOther") : "", position: v("position"), aiExperience: v("aiExperience") };
      const prev = S.profile || {}, dep = prev.departmentId ? prev.department : (patch.jobFunctionOther || jobFunctionLabel(jf) || prev.department || "");
      S.profile = Object.assign({}, prev, patch, { department: dep }); save();
      let r; try { r = await bridge.call("monitorProfileSave", { profile: Object.assign({ departmentId: S.profile.departmentId || "", department: dep, roleDescription: "" }, patch) }); } catch { r = null; }
      const o = $('[data-test-out="profile"]'); if (o) { o.className = "test-out ok"; o.textContent = r && r.pending ? "Saved on this Mac. Sends to your company when you're signed in." : "Saved"; }
      if (ui.view === "chat" && !ui.chatId) render();
    },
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
      toast(`${(PROV[p] || { name: p }).name} key saved to Keychain`);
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
    // Back to a new account on this Mac: Monitor sign-out, local data and meeting recordings gone, then first-run setup.
    // API keys stay in the Keychain (the company's admin manages them from the dashboard) and the theme is kept.
    "reset-account": async () => {
      if ((S.meetings || []).some(m => m.status === "recording" || m.status === "processing")) { toast("Finish the meeting that's recording first"); return; }
      if (!confirm("Reset your account on this Mac?\n\nBarry signs you out of Barry Monitor and deletes your chats, agents, prompts, meetings, voices and profile from this Mac, then starts setup from the beginning. Your API keys stay in the Keychain.\n\nThis can't be undone.")) return;
      for (const m of S.meetings || []) { try { bridge.call("meetingDelete", { id: m.id }); } catch {} }
      try { if (ui.monitor && ui.monitor.signedIn) ui.monitor = await bridge.call("monitorSignOut", {}); } catch {}
      const theme = S.settings.theme, fresh = load({});
      for (const k of Object.keys(S)) delete S[k];
      Object.assign(S, fresh); if (theme) S.settings.theme = theme;
      Object.assign(ui, { view: "chat", chatId: null, agentId: null, meetingId: null, draftText: "", attachments: [], setTab: "general" });
      save(); closeModal(); render(); toast("Your account was reset"); startOnboarding();
    },
    "search-open": el => openChat(el.dataset.id),
    "pal-run": el => palRun(+el.dataset.i),
    "pal-scope": el => { ui.pal.scope = el.dataset.scope; ui.pal.idx = 0; palRender(); const i = $('#layer [data-input="search"]'); if (i) i.focus(); },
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
  document.addEventListener("keydown", e => {
    if (e.key !== "Enter" || e.isComposing || !e.target.matches || !e.target.matches('#onboard [data-ob="org"]')) return;
    e.preventDefault(); const b = $('#onboard [data-action="ob-org-continue"]'); if (b) b.click();
  });
  document.addEventListener("dblclick", e => { if (!e.target.closest("[data-bc-split]")) return; const info = $("#bc-info"); info.style.flexBasis = ""; S.bcSplit = 0; save(); });

  // Move the window by its top bar (the web view can't do it on its own). Buttons and fields keep their clicks.
  const WIN_DRAG = ".topbar, .brand, .side-top, [data-window-drag]";
  const WIN_NODRAG = "button, a, input, textarea, select, label, [contenteditable], [data-action], [role=button], [role=tab], [draggable=true]";
  document.addEventListener("mousedown", e => {
    // Also: empty space in the menu (its top strip by the window buttons included) and the window's top 44px anywhere.
    const zone = e.target.closest && (e.target.closest(WIN_DRAG) || e.target.id === "side" || e.target.matches(".side, .nav, .side-scroll") || e.clientY < 44);
    if (!NATIVE || e.button !== 0 || !zone || e.target.closest(WIN_NODRAG) || e.target.closest("[data-pane-resize], [data-bc-split], .modal, .menu")) return;
    e.preventDefault(); if (e.detail === 2) bridge.call("windowZoom"); else if (e.detail === 1) bridge.call("windowDrag");
  });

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
    if (!el.closest("[data-menu]") && !["mp-toggle", "emoji-pick", "chat-menu", "side-more", "project-menu", "meet-menu"].includes(el.dataset.action)) closeMenus();
    const fn = A[el.dataset.action];
    if (fn) { e.preventDefault(); e.stopPropagation(); fn(el, e); }
  });

  // ───────────────────────── events: input
  document.addEventListener("input", e => {
    const t = e.target;
    if (t.dataset.composer) { autosize(t); if (t.dataset.composer === "main") { ui.draftText = t.value; updateSlash(t); } else ui.previewText = t.value; return; }
    if (t.dataset.input === "conn-query") { ui.connectorQuery = t.value; const r = $("#conn-results"); if (r) r.innerHTML = connResults(); return; }
    if (t.dataset.input === "prompt-query") { ui.promptQuery = t.value; const r = $("#prompt-results"); if (r) r.innerHTML = promptResults(); return; }
    if (t.dataset.input === "meet-lang") { S.meetLang = t.value; save(); toast(t.value === "auto" ? "Barry detects each meeting's language" : `Meetings: ${langName(t.value)}`); return; }
    if (t.dataset.input === "report-lang") { S.reportLang = t.value; save(); toast(t.value === "same" ? "Reports use each meeting's language" : `New reports in ${langName(t.value)}`); return; }
    if (t.dataset.input === "proc-q") { const r = $("#pp-list"); if (r) r.innerHTML = procListHTML(t.value); return; }
    if (t.classList.contains("autosize")) autosize(t);
    const inp = t.dataset.input;
    if (inp === "agent-query") { ui.agentQuery = t.value; const r = $("#agent-results"); if (r) r.innerHTML = agentResults(); return; }
    if (inp === "search") { ui.pal.q = t.value; ui.pal.idx = 0; palRender(); return; }
    if (inp === "share-q") { shareSearch(t.value); return; }
    if (inp === "share-transcript" && ui.share) { ui.share.transcript = t.checked; renderShare(); return; }
    if (inp === "share-knowledge" && ui.share) { ui.share.knowledge = t.checked; renderShare(); return; }
    if (inp === "share-msg" && ui.share) { ui.share.msg = t.value; return; }
    if (inp === "mp-search") {
      const q = t.value.toLowerCase().trim();
      $$(".mp-fly .mp-item").forEach(it => it.classList.toggle("hidden", !!q && !it.dataset.search.includes(q)));
      $$(".mp-fly .mp-group").forEach(g => { let n = g.nextElementSibling, any = false; while (n && !n.classList.contains("mp-group")) { if (!n.classList.contains("hidden")) any = true; n = n.nextElementSibling; } g.classList.toggle("hidden", !any); });
      return;
    }
    const a = editableAgent();
    if (!a || ui.view !== "agent") return;
    if (t.dataset.trig) { if (t.tagName !== "SELECT") agSetTrig(a, t); return; }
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
    if (t.dataset.input === "ho-inc") { if (ui.share && ui.share.inc) ui.share.inc[t.dataset.k] = t.checked; return; }
    if (t.dataset.input === "ho-last") { if (ui.share) ui.share.lastDay = t.value; return; }
    if (t.dataset.input === "conn-enabled") { const st = S.connectors[t.dataset.id]; if (st) { st.enabled = t.checked; save(); } return; }
    if (t.dataset.input === "default-model") { const [p, ...rest] = t.value.split("|"); S.settings.defaultModel = { provider: p, id: rest.join("|") }; save(); toast("Default model updated"); return; }
    const a = editableAgent(); if (!a || ui.view !== "agent") return;
    if (t.dataset.trig) { agSetTrig(a, t); if (t.tagName === "SELECT") renderEditorKeep(); return; }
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
    if (e.key === "Enter" && t.dataset && t.dataset.input === "meet-tag") { A["meet-tag-save"]({ dataset: { id: t.dataset.id } }); return; }
    if (e.key === "Enter" && t.dataset && t.dataset.input === "proc-q") { const b = $("#pp-list .pp-row"); if (b) b.click(); return; }
    if (e.key === "Enter" && t.dataset && t.dataset.input === "meet-rename") { A["meet-rename-save"]({ dataset: { id: t.dataset.id } }); return; }
    if (e.key === "Enter" && t.dataset && t.dataset.input === "rename") { A["rename-save"]({ dataset: { id: t.dataset.id } }); return; }
    if (t.dataset && t.dataset.input === "search" && ui.pal) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); palMove(ui.pal.idx + (e.key === "ArrowDown" ? 1 : -1), true); return; }
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); palAsk(); return; }
      if (e.key === "Enter") { e.preventDefault(); palRun(ui.pal.idx); return; }
      if (e.key === "Tab") { e.preventDefault(); const i = PAL_SCOPES.findIndex(x => x[0] === ui.pal.scope); ui.pal.scope = PAL_SCOPES[(i + (e.shiftKey ? -1 : 1) + PAL_SCOPES.length) % PAL_SCOPES.length][0]; ui.pal.idx = 0; palRender(); return; }
    }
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
      if (box) taskUpload(box.dataset.taskDrop, files[0]);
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
          ${file && !(ui.taskUp[t.id] || {}).done ? `<div class="tk-uploading" id="tk-up-${t.id}"><div class="tk-up-row">${icon("file")}<b>${esc(file.name)}</b><span class="grow"></span><em id="tk-up-pct-${t.id}">${Math.round((ui.taskUp[t.id] || {}).pct || 0)}%</em></div>
            <div class="tk-up-bar"><i id="tk-up-bar-${t.id}" style="width:${(ui.taskUp[t.id] || {}).pct || 0}%"></i></div><small>Uploading${file.size ? ` · ${kb(file.size)}` : ""}</small></div>`
          : file ? `<div class="tk-picked"><span class="tk-filechip">${icon("check")}${esc(file.name)}${file.size ? ` · ${kb(file.size)}` : ""} · uploaded</span><button class="btn ghost" data-action="task-pick" data-id="${t.id}">Choose another</button></div>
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
        ${t.kind === "call" ? `<button class="btn primary" data-action="task-call" data-id="${t.id}">${icon("phone")}Start call now</button>` : `<button class="btn primary" data-action="task-send" data-id="${t.id}" ${t.kind === "upload" && !(ui.taskUp[t.id] || {}).done ? "disabled" : ""}>${t.kind === "upload" ? "Submit" : "Send"}</button>`}</div>`}
    </article>`;
  }
  // ── Tasks, compact: the voice call on top, then one line per task grouped by when it's due.
  // Barry's tasks and your meeting action items share one list; a row opens in place.
  const TK_MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  function tkDue(label) {
    const x = String(label || "").toLowerCase().trim(); if (!x) return null;
    const day0 = d => { const y = new Date(d); y.setHours(0, 0, 0, 0); return y; }, now = day0(Date.now());
    if (/^(today|днес)/.test(x)) return now;
    if (/^(tomorrow|утре)/.test(x)) return new Date(now.getTime() + 864e5);
    const m = x.match(/(\d{1,2})\s+([a-z]{3})/); if (!m || !(m[2] in TK_MON)) return null;
    let d = new Date(now.getFullYear(), TK_MON[m[2]], +m[1]);
    if (d - now > 200 * 864e5) d = new Date(now.getFullYear() - 1, TK_MON[m[2]], +m[1]);
    if (now - d > 200 * 864e5) d = new Date(now.getFullYear() + 1, TK_MON[m[2]], +m[1]);
    return d;
  }
  function tkWhen(d) {
    if (!d) return "none";
    const now = new Date(); now.setHours(0, 0, 0, 0); const diff = Math.round((d - now) / 864e5);
    return diff < 0 ? "overdue" : diff === 0 ? "today" : diff <= 7 ? "week" : "later";
  }
  const TK_GROUPS = [["overdue", "Overdue"], ["today", "Today"], ["week", "This week"], ["later", "Later"], ["none", "No due date"]];
  const TK_IC = { call: "phone", question: "help", upload: "upload", context: "file", meeting: "check" };
  // Meeting action items in Tasks: off for now, kept for a later release.
  const TK_MEETINGS = false;
  function tkItems() {
    const out = [];
    for (const t of taskStore().tasks) {
      const d = tkDue(t.due);
      out.push({ key: "b:" + t.id, src: "barry", t, kind: t.kind, title: t.title, sub: `${t.procName || "Barry"}${t.step ? ` · ${t.step}` : ""}`, date: d, dueLabel: t.due || "",
        voice: ["call", "question", "context"].includes(t.kind), done: t.status !== "open", mine: true });
    }
    if (TK_MEETINGS) for (const m of S.meetings || []) {
      const rp = m.report; if (!rp || !(rp.tasks || []).length || m.shared) continue;
      for (const g of ownerGroups(m, rp)) for (const { t, i } of g.items) {
        const d = tkDue(t.due);
        out.push({ key: `m:${m.id}:${i}`, src: "meeting", m, i, kind: "meeting", title: plainNames(m, t.text || ""), sub: `${m.title}${g.me ? "" : ` · ${g.name}`}`, date: d, dueLabel: t.due || "",
          voice: false, done: !!(m.done || {})[i], mine: g.me, owner: g.name });
      }
    }
    return out;
  }
  function tkDueHTML(x) {
    if (x.done) return "";
    const w = tkWhen(x.date), full = x.dueLabel ? `Due ${x.dueLabel}` : "";
    const txt = w === "overdue" ? x.date.toLocaleDateString(undefined, { day: "numeric", month: "short" }) : w === "today" ? "Today" : w === "week" ? x.date.toLocaleDateString(undefined, { weekday: "short" }) : w === "later" ? x.date.toLocaleDateString(undefined, { day: "numeric", month: "short" }) : (x.dueLabel || "");
    return txt ? `<span class="tkr-due ${w === "overdue" ? "late" : ""}" title="${esc(full)}">${esc(trunc(txt, 18))}</span>` : "<span></span>";
  }
  function tkRowHTML(x) {
    const open = ui.tkOpen === x.key;
    return `<div class="tkr ${x.done ? "done" : ""} ${open ? "open" : ""}" data-key="${esc(x.key)}">
        <button class="tkr-main" data-action="tk-open" data-key="${esc(x.key)}" aria-expanded="${open}"><span class="tkr-ic">${icon(TK_IC[x.kind] || "check")}</span><span class="tkr-t"><b>${esc(x.title)}</b><small>${esc(x.sub)}</small></span></button>
        ${x.voice && !x.done ? `<span class="tkr-mic" title="Barry can ask you this on a call">${icon("mic")}</span>` : "<span></span>"}${tkDueHTML(x)}</div>
      ${open ? tkDetailHTML(x) : ""}`;
  }
  function tkDetailHTML(x) {
    if (x.src === "barry") return `<div class="tkx">${taskCard(x.t)}</div>`;
    const m = x.m, t = (m.report.tasks || [])[x.i] || {};
    return `<div class="tkx tkx-m"><p>${icon("mic")}<span>From <b>${esc(m.title)}</b>, ${esc(new Date(m.startedAt).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }))}${x.mine ? " · yours" : ` · ${esc(x.owner)}`}${t.due ? ` · due ${esc(t.due)}` : ""}</span></p>
      <div class="tkx-acts"><button class="btn sm" data-action="meet-open" data-id="${m.id}">Open the meeting</button></div></div>`;
  }
  function tkVoiceHTML(items) {
    const v = items.filter(x => x.voice && !x.done).sort((a, b) => (a.date || 9e15) - (b.date || 9e15));
    if (!v.length) return `<div class="tkv" data-sig="none"><div class="orb tkv-orb" data-orb="idle" aria-hidden="true"></div><div class="tkv-t"><b>Talk to Barry</b><span>Nothing to answer right now. Call Barry to plan your day or ask anything.</span></div>
      <div class="tkv-go"><button class="btn" data-action="tk-call-any">${icon("phone")}Call Barry</button></div></div>`;
    const first = v[0].t, mins = v.reduce((n, x) => n + (x.t.kind === "call" ? (x.t.duration || 15) : 5), 0);
    return `<div class="tkv" data-sig="${esc(v.map(x => x.t.id).join(","))}"><div class="orb tkv-orb" data-orb="thinking" aria-hidden="true"></div>
      <div class="tkv-t"><b>Talk it through with Barry</b><span>${v.length} task${v.length === 1 ? "" : "s"} to do by voice · about ${mins} min, most urgent first</span>
        <div class="tkv-chips">${v.slice(0, 4).map(x => `<button class="tkv-chip" data-action="task-call" data-id="${x.t.id}" title="Start a call about this">${esc(trunc(x.t.step || x.t.procName || x.title, 34))}</button>`).join("")}${v.length > 4 ? `<span class="tkv-more">+${v.length - 4}</span>` : ""}</div></div>
      <div class="tkv-go"><button class="btn primary" data-action="task-call" data-id="${first.id}">${icon("phone")}Start call</button></div></div>`;
  }
  function viewTasks() {
    const all = tkItems(), f = TK_MEETINGS ? (ui.tkFilter || "all") : "all";
    const pass = x => f === "barry" ? x.src === "barry" : f === "meeting" ? x.src === "meeting" : (x.src === "barry" || x.mine);
    const count = fn => all.filter(x => !x.done && fn(x)).length;
    const shown = all.filter(pass), open = shown.filter(x => !x.done), done = shown.filter(x => x.done);
    const chips = [["all", "All", count(x => x.src === "barry" || x.mine)], ["barry", "From Barry", count(x => x.src === "barry")], ["meeting", "From meetings", count(x => x.src === "meeting")]];
    const groups = TK_GROUPS.map(([k, label]) => [k, label, open.filter(x => tkWhen(x.date) === k).sort((a, b) => (a.date || 0) - (b.date || 0))]).filter(g => g[2].length);
    return `<div class="topbar">${expandBtn()}<span class="grow"></span></div>
      <div class="page"><div class="page-inner tk-page tk2">
        <div class="tk2-head"><h1>Tasks</h1><span class="grow"></span>${TK_MEETINGS ? `<div class="tk2-filters" role="tablist">${chips.map(([k, n, c]) => `<button role="tab" class="${f === k ? "on" : ""}" data-action="tk-filter" data-f="${k}">${n}<small>${c}</small></button>`).join("")}</div>` : ""}</div>
        ${tkVoiceHTML(all)}
        ${groups.length ? groups.map(([k, label, xs]) => `<div class="tk2-grp ${k === "overdue" ? "late" : ""}">${label}<small>${xs.length}</small></div><div class="tk2-list">${xs.map(tkRowHTML).join("")}</div>`).join("")
          : `<div class="tk-empty">${icon("check")}<b>You're all caught up</b><span>${f === "meeting" ? "Action items from your meetings land here." : "Barry lets you know when it needs your help."}</span></div>`}
        ${done.length ? `<button class="tk2-grp tk2-donebtn" data-action="tk-done-toggle" aria-expanded="${!!ui.tkDoneOpen}">${icon(ui.tkDoneOpen ? "chevronDown" : "chevronRight")}Done<small>${done.length}</small></button>
          ${ui.tkDoneOpen ? `<div class="tk2-list">${done.slice(0, 40).map(tkRowHTML).join("")}</div>` : ""}` : ""}
        <p class="tk-note">${icon("info")}Barry asks because it saw you do this work. What you send goes to your company's knowledge base, so agents and colleagues can follow it. It's never used to score you.</p>
      </div></div>`;
  }
  // Redraw the list in place: same scroll position, and the orb keeps running when the strip didn't change.
  function tkRedraw() {
    const cur = $(".tk2"); if (ui.view !== "tasks" || !cur) { renderMainKeepScroll(); return; }
    const page = cur.closest(".page"), y = page ? page.scrollTop : 0;
    const tmp = document.createElement("div"); tmp.innerHTML = viewTasks(); const nu = tmp.querySelector(".tk2"); if (!nu) { renderMainKeepScroll(); return; }
    const oldV = cur.querySelector(".tkv"), newV = nu.querySelector(".tkv");
    if (oldV && newV && oldV.dataset.sig === newV.dataset.sig) newV.replaceWith(oldV);
    cur.replaceWith(nu); if (page) page.scrollTop = y;
    $$(".tk2 textarea.autosize").forEach(autosize); mountOrbs();
  }
  // Pick a file: the native picker in the app, a normal file input in a browser preview.
  // Action items from every meeting report, newest meeting first.
  function meetActions() {
    return (S.meetings || []).filter(m => m.report && (m.report.tasks || []).length).sort((a, b) => (b.startedAt || "").localeCompare(a.startedAt || ""))
      .map(m => ({ m, items: m.report.tasks.map((t, i) => Object.assign({ i, done: !!(m.done || {})[i] }, t)) }));
  }
  function trackerConn() { return allConnectors().find(c => !c.soon && isConnected(c.id) && S.connectors[c.id].enabled !== false && /linear|jira|asana|clickup|monday|trello|github/i.test(`${c.id} ${c.name}`)) || null; }
  function meetActionsHTML(groups) {
    const g2 = groups.filter(g => g.items.some(x => !x.done) || ui.tkShowDone);
    if (!g2.length) return `<div class="tk-empty">${icon("check")}<b>${groups.length ? "Every action item is done" : "No action items yet"}</b><span>${groups.length ? "Nice. New ones appear here after each meeting." : "Record a meeting and its action items land here, with owners and due dates."}</span></div>`;
    const tr = trackerConn();
    return g2.map(({ m, items }) => `<article class="tk-card ma-card"><div class="tk-top"><span class="tk-glyph">${icon("mic")}</span><div class="tk-meta"><span>${esc(new Date(m.startedAt).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }))}</span><span>${items.filter(x => !x.done).length} open of ${items.length}</span></div><span class="grow"></span><button class="btn sm ghost" data-action="meet-open" data-id="${m.id}">Open meeting</button></div>
      <h3>${esc(m.title)}</h3>
      <ul class="wd-list mt-tasks">${items.map(t => `<li class="${t.done ? "done" : ""}"><button class="wd-check" data-action="meet-task" data-id="${m.id}" data-i="${t.i}" aria-pressed="${t.done}">${t.done ? icon("check") : ""}</button><div><span class="wd-t">${withNames(m, t.text)}</span>${t.owner || t.due ? `<small>${[t.owner && plainNames(m, t.owner), t.due && `Due ${t.due}`].filter(Boolean).map(esc).join(" · ")}</small>` : ""}</div>${t.priority ? `<span class="wd-pr ${/high/i.test(t.priority) ? "high" : /low/i.test(t.priority) ? "low" : "med"}">${esc(t.priority)}</span>` : ""}</li>`).join("")}</ul>
      <div class="tk-foot"><span class="grow"></span><button class="btn ghost" data-action="meet-followup" data-id="${m.id}">${icon("mail")}Follow-up email</button>${tr ? `<button class="btn" data-action="meet-tracker" data-id="${m.id}">${connLogo(tr, "xs")}Create in ${esc(tr.name)}</button>` : ""}</div></article>`).join("");
  }
  // The follow-up email: drafted by Barry from the report, sent from your own mail app.
  async function meetFollowup(id) {
    const mt = meetingById(id); if (!mt) return;
    const to = (mt.attendees || []).filter(a => !a.me && a.email).map(a => a.email).join(", ");
    modal(`<div class="modal-head"><span class="pp-ic big">${icon("mail")}</span><h2>Follow-up email</h2><button class="icon-btn" data-action="close-modal">${icon("x")}</button></div>
      <div class="modal-body fu-body"><label class="fu-f"><span>To</span><input class="input" id="fu-to" value="${esc(to)}" placeholder="name@company.com, …"></label>
        <label class="fu-f"><span>Subject</span><input class="input" id="fu-subj" value="${esc(`Follow-up: ${mt.title}`)}"></label>
        <div class="fu-wait" id="fu-wait"><span class="spinner"></span>Barry is writing it from the meeting…</div>
        <textarea class="input fu-body-ta" id="fu-text" rows="12" hidden></textarea></div>
      <div class="modal-foot"><button class="btn ghost" data-action="fu-copy">${icon("copy")}Copy</button><span class="grow"></span><button class="btn primary" data-action="fu-mail">${icon("mail")}Open in Mail</button></div>`, "wide fu-modal");
    const me = S.profile && S.profile.firstName ? S.profile.firstName : "";
    let out = ""; try { out = await askOnce({ model: judgeModel(), system: "You write short, warm, professional follow-up emails after meetings. Plain text only, no Markdown.",
      user: `Meeting notes:\n\n${meetingDoc(mt).slice(0, 30000)}\n\nWrite the follow-up email${me ? ` from ${me}` : ""} to the attendees: one line of thanks, the decisions, the action items as a list with owner and due date, and the next step. Under 180 words. Use people's names, never S1/S2. Return ONLY {"subject":"…","body":"…"}` }); } catch {}
    let r = {}; try { r = jsonIn(out) || {}; } catch { r = {}; }
    const ta = $("#fu-text"), w = $("#fu-wait"); if (!ta) return;
    if (r.subject && $("#fu-subj")) $("#fu-subj").value = r.subject;
    ta.value = r.body || `Thanks for the time today.\n\n${plainNames(mt, (mt.report || {}).overview || "")}\n\nAction items:\n${((mt.report || {}).tasks || []).map(t => `- ${plainNames(mt, t.text)}${t.owner ? ` (${plainNames(mt, t.owner)})` : ""}${t.due ? `, due ${t.due}` : ""}`).join("\n")}`;
    ta.hidden = false; if (w) w.remove(); autosize(ta);
  }
  // Your week: meetings, decisions and open action items from the last seven days, plus open tasks.
  const weekKey = (d = new Date()) => { const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = x.getUTCDay() || 7; x.setUTCDate(x.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(x.getUTCFullYear(), 0, 1)); return `${x.getUTCFullYear()}-W${String(Math.ceil(((x - y0) / 864e5 + 1) / 7)).padStart(2, "0")}`; };
  function weekDigest() {
    const since = Date.now() - 7 * 864e5, mts = (S.meetings || []).filter(m => Date.parse(m.startedAt) >= since && m.status === "ready" && !m.empty);
    const open = meetActions().flatMap(g => g.items.filter(x => !x.done).map(x => ({ m: g.m, t: x })));
    let s = `# My week (${new Date(since).toLocaleDateString()} – ${new Date().toLocaleDateString()})\n\n## Meetings (${mts.length})\n`;
    for (const m of mts) { const rp = m.report || {}; s += `\n### ${m.title} · ${new Date(m.startedAt).toLocaleString()}\n${plainNames(m, rp.overview || "")}\n${(rp.decisions || []).length ? `Decisions: ${rp.decisions.map(d => plainNames(m, d)).join("; ")}\n` : ""}${meetTags(m).length ? `Tags: ${meetTags(m).join(", ")}\n` : ""}`; }
    s += `\n## Open action items (${open.length})\n${open.map(({ m, t }) => `- ${plainNames(m, t.text)}${t.owner ? ` (${plainNames(m, t.owner)})` : ""}${t.due ? `, due ${t.due}` : ""} — from "${m.title}"`).join("\n") || "None"}\n`;
    const tasks = tasksOpen(); s += `\n## Barry tasks waiting for me (${tasks.length})\n${tasks.map(t => `- ${t.title} (due ${t.due})`).join("\n") || "None"}\n`;
    if (feedSnapshot()) s += `\n${feedDigest().slice(0, 12000)}\n`;
    return { text: s, meetings: mts.length, open: open.length, tasks: tasks.length };
  }
  function weekReview() {
    const d = weekDigest(); S.weekSeen = weekKey(); save();
    newChat(); ui.attachments = [{ name: "My week.md", chars: d.text.length, text: d.text }];
    sendMain("Give me my week in review: what happened in my meetings, what was decided, what's still open with owners and due dates, and the 3 things I should focus on this week.");
  }
  function weekBannerHTML() {
    if (!hasService("meetings") && !feedSnapshot()) return "";
    const dow = new Date().getDay(); if (!(dow === 1 || (dow === 2 && S.weekSeen !== weekKey())) || S.weekSeen === weekKey()) return "";
    const d = weekDigest(); if (!d.meetings && !d.open && !d.tasks) return "";
    return `<div class="wk-banner"><span class="pp-ic">${icon("calendar")}</span><div><b>Your week in review</b><span>${[d.meetings && `${d.meetings} meeting${d.meetings > 1 ? "s" : ""}`, d.open && `${d.open} open action item${d.open > 1 ? "s" : ""}`, d.tasks && `${d.tasks} task${d.tasks > 1 ? "s" : ""}`].filter(Boolean).join(" · ")}</span></div><span class="grow"></span><button class="btn sm primary" data-action="week-review">See my week</button><button class="icon-btn sm" data-action="week-dismiss" title="Not now">${icon("x")}</button></div>`;
  }
  function taskRedraw(id) {
    const t = taskStore().tasks.find(x => x.id === id), el = document.getElementById("task-" + id);
    if (!t || !el) return renderMainKeepScroll();
    // Keep the card exactly where it is on screen, even when it gets taller or shorter.
    const sc = el.closest(".page"), y0 = el.getBoundingClientRect().top;
    const tmp = document.createElement("div"); tmp.innerHTML = taskCard(t).trim(); const nu = tmp.firstElementChild; el.replaceWith(nu);
    if (sc) sc.scrollTop += nu.getBoundingClientRect().top - y0;
  }
  // The file uploads with a progress bar; Submit turns on when it's done.
  function taskUpload(id, file) {
    ui.taskFiles[id] = [{ name: file.name, size: file.size || 0 }]; delete ui.taskSaveAs[id];
    const up = ui.taskUp[id] = { pct: 0, done: false, token: uid() }, token = up.token;
    taskRedraw(id);
    const total = Math.min(2600, 700 + (file.size || 200000) / 4000), t0 = performance.now();
    const step = now => {
      if (!ui.taskUp[id] || ui.taskUp[id].token !== token) return;              // a different file was chosen
      const k = Math.min(1, (now - t0) / total), pct = 100 * (1 - Math.pow(1 - k, 2.2));
      up.pct = pct;
      const bar = document.getElementById("tk-up-bar-" + id), lbl = document.getElementById("tk-up-pct-" + id);
      if (bar) bar.style.width = pct.toFixed(1) + "%"; if (lbl) lbl.textContent = Math.round(pct) + "%";
      if (k < 1) requestAnimationFrame(step);
      else { up.done = true; setTimeout(() => { taskRedraw(id); const b = document.querySelector(`#task-${id} [data-action="task-send"]`); if (b) b.classList.add("ready"); }, 220); }
    };
    requestAnimationFrame(step);
  }
  async function taskPick(id) {
    let files = [];
    if (NATIVE) { try { files = await bridge.call("pickFiles", { message: "Choose the document Barry asked for" }) || []; } catch { files = []; } }
    else files = await new Promise(res => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".doc,.docx,.xls,.xlsx,.xlsm,.pdf,.ppt,.pptx,.csv,.txt"; inp.onchange = () => res([...inp.files].map(f => ({ name: f.name, size: f.size }))); inp.click(); });
    if (!files.length) return;
    taskUpload(id, files[0]);
  }
  function taskSend(id) {
    const st = taskStore(), t = st.tasks.find(x => x.id === id); if (!t) return;
    const by = `a ${t.team} team member`;
    if (t.kind === "upload") {
      const f = (ui.taskFiles[id] || [])[0]; if (!f) { toast("Choose the file first"); return; }
      if (!(ui.taskUp[id] || {}).done) { toast("Wait for the upload to finish"); return; }
      const name = (ui.taskSaveAs[id] || (t.doc ? t.doc.replace(/\.[a-z0-9]+$/i, "") + extOf(f.name) : f.name)).trim() || f.name;
      t.answer = { files: [{ name, size: f.size, original: f.name }], at: nowLabel(), by };
    } else {
      const a = ((ui.taskDraft || {})[id] || []).map(x => (x || "").trim());
      const need = t.kind === "question" ? (t.questions || []).length : 1;
      if (a.filter(Boolean).length < Math.min(1, need) || !a[0]) { toast(t.kind === "question" ? "Answer at least the first question" : "Write a few words first"); return; }
      t.answer = t.kind === "question" ? { answers: a.slice(0, need), at: nowLabel(), by } : { text: a[0], at: nowLabel(), by };
    }
    t.status = "done"; taskSave(st); delete ui.taskFiles[id]; delete ui.taskUp[id]; if (ui.taskDraft) delete ui.taskDraft[id];
    toast(t.kind === "upload" ? `Submitted. ${t.doc || "The document"} goes to the knowledge base` : "Sent. Thank you, that goes to the knowledge base");
    taskBadge();
    if (ui.view === "tasks") { if (ui.tkOpen === "b:" + id) ui.tkOpen = null; tkRedraw(); } else render();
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
  const ORB_ONCE = new Set();
  const orbSeenOnce = host => { const k = host.dataset && host.dataset.orbOnce; if (!k) return false; if (ORB_ONCE.has(k)) return true; ORB_ONCE.add(k); return false; };
  function makeOrb(host, initial = "idle") {
    const D0 = host.clientWidth || 200, M = ORB.motion, G = ORB.geometry;
    host.innerHTML = `<span class="orb-launch" style="background:${ORB.colors.launch}"></span><canvas class="orb-surface"></canvas><span class="orb-spin" style="border-color:${ORB.colors.spinner} ${ORB.colors.spinner} rgba(251,91,78,.24) rgba(251,91,78,.24)"></span>`;
    const launch = host.children[0], canvas = host.children[1], spin = host.children[2];
    const renderer = orbRenderer(canvas, D0);
    if (!renderer) canvas.style.background = `linear-gradient(180deg, ${ORB.colors.deep} 2%, ${ORB.colors.upper} 32%, ${ORB.colors.highlight} 52%, ${ORB.colors.lower} 84%)`;
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const o = { state: initial, volume: 0, alive: true };
    let prev = initial, entrance = visibleState(initial) && !orbSeenOnce(host) ? performance.now() : undefined, vol = 0, audio = 1, opacity = visibleState(initial) ? 1 : 0, exitScale = 1, spinOp = initial === "connecting" ? 1 : 0, flow = 0, last = performance.now();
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
    "tk-filter": el => { ui.tkFilter = el.dataset.f; ui.tkOpen = null; tkRedraw(); },
    "tk-open": el => { ui.tkOpen = ui.tkOpen === el.dataset.key ? null : el.dataset.key; tkRedraw(); },
    "tk-done-toggle": () => { ui.tkDoneOpen = !ui.tkDoneOpen; tkRedraw(); },
    "tk-call-any": () => openBarryCall(null, "voice"),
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
  setTimeout(() => { prepTick(); setInterval(prepTick, 60000); }, 4000);
  setTimeout(() => { agentTick(); setInterval(agentTick, 30000); }, 6000);
  setTimeout(() => loadPatterns(), 2500);
  setTimeout(() => ensureVoiceSamples(), 4000);   // samples for voices named before samples existed
  setTimeout(() => loadInbox(true), 3000);
  document.addEventListener("keydown", e => {
    const t = e.target; if (!t || !t.dataset || t.dataset.input !== "mtc-q") return;
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); const bar = t.closest("[data-mtc]"); if (bar) mtcSend(bar.dataset.mtc); }
    else if (e.key === "Escape" && ui.mtChatOpen) { const mt = meetingById(ui.mtChatOpen); ui.mtChatOpen = null; if (mt) mtcRepaint(mt); }
  });
  document.addEventListener("focusin", e => {
    const t = e.target; if (!t || !t.dataset || t.dataset.input !== "mtc-q") return;
    const bar = t.closest("[data-mtc]"), mt = bar && meetingById(bar.dataset.mtc);
    if (mt && ui.mtChatOpen !== mt.id) { ui.mtChatOpen = mt.id; mtcRepaint(mt); const i = $('[data-input="mtc-q"]'); if (i) i.focus(); }
  });
  window.barry = { _event: onEvent, _monitor: st => { const was = JSON.stringify((ui.monitor || {}).services); ui.monitor = st; refreshMonitorUI(); if (JSON.stringify(st.services) !== was) render(); if (st.signedIn) flushShareOutbox(); }, _meet: ev => meetEvent(ev),
    // The menu bar's meeting controls (main.swift): stop and pause go through the same path as the in-app buttons.
    _meetTray: (a, payload) => { if (a === "start") { if (!ui.rec && hasService("meetings")) meetStart({ event: payload && payload.event, system: true }); return; } if (!ui.rec) return; if (a === "stop") meetStop(); else if (a === "pause") meetPause(); else if (a === "show") { ui.mtLive = true; ui.view = "meetings"; render(); } },
    openSettings, newChat, openSearch, toggleSidebar };
  if (S.paneW) $("#app").style.setProperty("--pane-w", S.paneW);
  if (new URLSearchParams(location.search).get("view") === "tasks") ui.view = "tasks";
  render();
  setTimeout(taskNotify, 900);
  mountLauncher();
  Promise.resolve(bridge.call("monitorStatus", {})).then(st => { if (st && st.state) { ui.monitor = st; refreshMonitorUI(); if (orgLogo()) renderMainKeepScroll(); } }).catch(() => {}); // the company logo arrives with the status
  focusComposer();
  loadModels();
})();
