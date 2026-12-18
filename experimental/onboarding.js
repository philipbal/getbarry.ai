/* Add a client: the partner sets up a new client workspace and the client's plan.
 *
 * One question per screen, with a live preview of the client's workspace that fills in as the partner
 * answers: name → employees → teams → services (the plan and add-ons: Monitor, the Barry app, Voice, Meetings,
 * RL and Agents, Shield) → your people → extra usage → admins → review. Plans come from window.BARRY_PLANS (price-list.js), modelled on Langdock:
 * a price per seat with AI models included, one seat type per plan, annual billing at 20% off,
 * or the company's own model keys.
 *
 * Two ways in, one flow:
 *  - a partner adds a client (data-onboard, dashboard.html#/onboard): "Add a client";
 *  - a company's admin signs up from the website (Get started → dashboard.html#/setup): "Set up your workspace".
 * The teams picked here use the same stable keys as the Barry app's first-launch "Your team" step
 * (apps/barry-desktop/web/app.js, JOB_FUNCTIONS): each employee later picks their team from this list.
 * Opens from any element with data-onboard, or window.BARRY_ONBOARD.open(). Demonstration only.
 */
(function () {
  "use strict";
  const D = window.BARRY, P = window.BARRY_PLANS;
  if (!D || !P || window.BARRY_ONBOARD) return;
  const KEY = "barry.clients.v1";

  /* ── Services: what a company uses. The keys are fixed, because the Barry Mac app reads them from the
     provisioning file the company installer writes (/Library/Application Support/Barry/provisioning.json).
     monitor is always on; app is Barry Plus (without it the company is on Barry Core); voice, meetings and rl
     need app; shield works with any plan. Services follow from the plan (k, voice, meetings, rl, shield), so the
     plan and the services can never disagree. Saved on the client (barry.clients.v1: services, plan.services)
     and, after a change in Billing, on barry.billing.v1[id].plan.services. ── */
  const SV = (() => {
    const meetPacks = () => (P.meetings && P.meetings.packs && P.mpack ? P.meetings.packs : null);
    const popular = (list) => (list.find((x) => x.popular) || list[0]).k;
    // Meetings is a pack key, like Voice ("off" when not added). Without packs in the price list it is "on" or "off".
    const normMeetings = (v) => (!v || v === "off" ? "off" : !meetPacks() ? "on" : P.mpack(v) ? v : popular(meetPacks()));
    const meetOn = (v) => normMeetings(v) !== "off";
    const list = [
      { k: "monitor", n: "Barry Monitor", d: "Learns how work gets done on every laptop. Metadata only, never content.", ic: "blueprint", always: true },
      { k: "app", n: "Barry app and AI", d: "The Barry app, AI models and Barry Ember trained on your company. This is Barry Plus.", ic: "spark" },
      { k: "voice", n: "Barry Voice Agent", d: "Calls your people to collect the context AI can't see.", ic: "help", needs: "app" },
      { k: "meetings", n: "Barry Meetings", d: "Transcribes meetings in the Barry app, with reports and speakers.", ic: "people", needs: "app" },
      { k: "rl", n: "RL environments and Agents", d: "A simulation of each process, and agents that practise there until they pass.", ic: "cube", needs: "app" },
      { k: "shield", n: "Barry Shield", d: "Protects how people use AI tools. Works with any plan.", ic: "shield" }
    ];
    const keys = list.map((x) => x.k), byKey = (k) => list.find((x) => x.k === k);
    // Services from a plan: { k, voice, meetings, rlOn | rl, shield }. A legacy Shield-only workspace has Shield alone.
    const fromPlan = (pl) => {
      if (!pl || pl.k === "shield") return ["shield"];
      const plus = P.plan(pl.k).ai;
      return keys.filter((k) => k === "monitor" || (k === "app" && plus) || (k === "voice" && plus && !!P.vpack(pl.voice))
        || (k === "meetings" && plus && meetOn(pl.meetings)) || (k === "rl" && plus && !!(pl.rlOn || pl.rl)) || (k === "shield" && !!pl.shield));
    };
    // A client's services: live from Billing (plan.js) when it is loaded, else what was saved, else from its products.
    const of = (c) => {
      if (!c) return [];
      const B = window.BARRY_BILLING; if (B) return B.planNow(c).services;
      if (Array.isArray(c.services)) return c.services.slice();
      const pr = c.products || [];
      return fromPlan(c.plan || { k: pr.includes("m") ? (pr.includes("r") ? "plus" : "core") : "shield", rl: pr.includes("r"), shield: pr.includes("s") });
    };
    // The company code people type in the Barry app at sign-in. The app only takes a UUID
    // (xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx), so each workspace gets a fixed one made from its id.
    const uuidOf = (s) => {
      let h = "";
      for (let k = 0; h.length < 32; k++) { let x = 2166136261 ^ k; for (const ch of String(s)) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); h += (x >>> 0).toString(16).padStart(8, "0"); }
      return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${"89ab"[parseInt(h[16], 16) & 3]}${h.slice(17, 20)}-${h.slice(20, 32)}`;
    };
    // Workspaces that also exist as organisations in the live Barry backend use that organisation's real code.
    const LIVE_CODES = { "company-test": "7607ddb9-1840-49fe-ac8c-94e0d387278e" };
    const codeOf = (c) => (c && c.code) || (c && LIVE_CODES[c.id]) || (c && c.id ? uuidOf("barry-org:" + c.id) : "");
    // The file the company installer writes. Exactly this shape: the Mac app reads it.
    const provisioning = (c) => { const sv = of(c); return JSON.stringify({ HubUrl: "https://getbarry.ai", OrganisationCode: codeOf(c), Plan: sv.includes("app") ? "plus" : "core", Services: sv }); };
    // What employees get in the Barry app on their Mac, from the services.
    const employeeView = (sv) => [
      ["Barry Monitor", sv.includes("monitor"), sv.includes("app") ? "Runs quietly in the menu bar. Metadata only" : "Headless: runs in the background, no app window"],
      ["Chat with Barry Ember", sv.includes("app"), "Barry Ember and AI models in the Barry app"],
      ["Talk to Barry and calls", sv.includes("voice"), "Barry can call them to collect context"],
      ["Meetings tab", sv.includes("meetings"), "Record a meeting, get the transcript and report"],
      ["Agents", sv.includes("rl"), "Agents that passed practice, and what they handle"],
      ["Barry Shield", sv.includes("shield"), "Checks AI tools against your policy"]
    ];
    // The price shown on a service, from window.BARRY_PLANS: [amount, what it is]. st: { plus, yearly, byok, voice, meetings, rlOn, pkg }.
    const priceOf = (k, st = {}) => {
      const o = { annual: !!st.yearly, byok: !!st.byok }, m = (n) => P.money(n, n % 1 ? 2 : 0), from = (xs) => `From ${m(Math.min(...xs.map((x) => x.price)))}`;
      if (k === "monitor") return st.plus ? ["Included", "in every Barry Plus seat"] : [P.money(P.bandPrice("core", 0, o)), "per seat a month · Barry Core"];
      if (k === "app") return [P.money(P.bandPrice("plus", 0, o)), "per seat a month · Barry Plus"];
      if (k === "voice") { const v = st.plus && P.vpack(st.voice); return v ? [m(v.price), `a month · ${v.n}`] : [from(P.voice.packs), "a month"]; }
      if (k === "meetings") { if (!meetPacks()) return ["From credits", "at model API prices"]; const v = st.plus && P.mpack(st.meetings); return v ? [m(v.price), `a month · ${v.n}`] : [from(meetPacks()), "a month"]; }
      if (k === "rl") { const r = st.plus && st.rlOn && P.pkg(st.pkg); return r ? [m(r.price), `a month · ${r.n}`] : [from(P.rl.packages), "a month"]; }
      return [`+${P.money(P.shieldPrice(o.annual))}`, "per seat a month"];
    };
    const names = (sv) => sv.map((k) => (byKey(k) || { n: k }).n);
    return { list, keys, byKey, fromPlan, of, has: (c, k) => of(c).includes(k), codeOf, provisioning, employeeView, priceOf, names, normMeetings, meetOn, meetPacks, popular };
  })();
  window.BARRY_SERVICES = SV;

  /* ── Clients made here, added before the workspaces are built ── */
  const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } })();
  saved.forEach((c) => { if (!D.clients.some((x) => x.id === c.id)) D.clients.push(c); });
  // A plan changed on the Billing page (plan.js, barry.billing.v1) also switches the client's services.
  // Applied here, before workspace.js builds each workspace from its services.
  try {
    const bill = JSON.parse(localStorage.getItem("barry.billing.v1")) || {};
    // A saved change may hold only part of the plan (say, just the extra usage cap): anything it doesn't say
    // keeps the client's current services.
    Object.entries(bill).forEach(([id, b]) => {
      const c = D.clients.find((x) => x.id === id); if (!c || !b || !b.plan) return;
      const o = b.plan, k = o.k || (c.plan && c.plan.k) || (c.products.includes("m") ? "plus" : "shield");
      c.products = P.productsFor(k, { rl: o.rl != null ? o.rl : c.products.includes("r"), shield: o.shield != null ? o.shield : c.products.includes("s") });
      if (Array.isArray(o.services)) c.services = o.services.slice();
    });
  } catch { /* nothing saved */ }

  // Onboarding run again from Settings (barry.setup.v1): what it changed on an existing workspace.
  const SETUP_KEY = "barry.setup.v1";
  try {
    const su = JSON.parse(localStorage.getItem(SETUP_KEY)) || {};
    Object.entries(su).forEach(([id, x]) => { const c = D.clients.find((y) => y.id === id); if (!c || !x) return;
      ["name", "domain", "seats", "teams", "teamKeys", "appSetup", "logo"].forEach((k) => { if (x[k] != null && x[k] !== "") c[k] = x[k]; });
      if (x.logo === "") delete c.logo; }); // a removed logo is saved as ""
  } catch { /* nothing saved */ }

  /* The plan the current workspace is on, and whether it includes a feature (read live, so a plan
     change on the Billing page applies straight away). */
  const planKeyOf = (c) => {
    let b = {}; try { b = (JSON.parse(localStorage.getItem("barry.billing.v1")) || {})[c.id] || {}; } catch { /* nothing saved */ }
    // Barry Core or Barry Plus (the open workspace's live plan comes from Billing when it's loaded).
    const B = window.BARRY_BILLING; if (B && B.client().id === c.id) return B.planNow().k;
    const k = (b.plan && b.plan.k) || (c.plan && c.plan.k) || "";
    return !c.products.includes("m") && !k ? "shield" : k === "core" || k === "monitor" ? "core" : k === "plus" || c.products.includes("r") ? "plus" : "core";
  };
  const currentClient = () => { const W = window.BARRY_WS, id = W ? W.dataWs() : "acme"; return D.clients.find((c) => c.id === id) || D.clients[0]; };
  window.BARRY_PLAN = () => planKeyOf(currentClient());
  // The company logo set in onboarding (a PNG data URL on the client), and a mark to show beside the company's
  // name: the logo when there is one, else the initials. Used by the sidebar, the workspace menu and the chat.
  window.BARRY_LOGO = {
    url: (c = currentClient()) => (c && c.logo) || "",
    mark: (cls = "", c = currentClient()) => { const u = c && c.logo, n = c ? c.name : "";
      return u ? `<span class="org-mark has-logo ${cls}"><img src="${u}" alt="${String(n).replace(/"/g, "&quot;")} logo"></span>` : `<span class="org-mark ${cls}">${c ? c.initials : ""}</span>`; }
  };
  // Features follow the plan; Voice calls and meeting transcription follow the company's services.
  window.BARRY_FEATURE = (f) => {
    if (f === "calls") return SV.has(currentClient(), "voice");
    if (f === "meetings") return SV.has(currentClient(), "meetings");
    return P.planHas(planKeyOf(currentClient()), f);
  };
  // A small lock tag for a feature that isn't in the plan, linking to Billing.
  const lockName = (f) => { const a = (P.FEATURES[f] || {}).addon; return a === "voice" ? "Voice add-on" : a === "meetings" ? "Meetings add-on" : "Barry Plus"; };
  window.BARRY_LOCK = (f) => `<a class="plan-lock" href="#/plan" title="${(P.FEATURES[f] || {}).n || "This feature"} needs ${(P.FEATURES[f] || {}).addon ? "the " : ""}${lockName(f)}. Add it in Billing."><svg width="11" height="11" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="2"/><path d="M7 9V6.8a3 3 0 0 1 6 0V9"/></svg>${lockName(f)}</a>`;

  const icon = (n, s) => (window.BARRY_ICONS ? window.BARRY_ICONS.icon(n, s) : "");
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Math.round(n).toLocaleString("en-US");
  const $$m = P.money;
  const orb = (tone, w, live = true, key = "") => `<span class="barry-orb" data-orb${live ? ' data-orb-state="live"' : ""} data-orb-tone="${tone}"${key ? ` data-orb-key="${key}"` : ""} style="width:${w}px"></span>`;
  const isClientView = () => !!(window.BARRY_APP && window.BARRY_APP.isClient && window.BARRY_APP.isClient());

  let s = null; // the form while open

  function fresh() {
    return { step: 0, dir: 1, done: false, name: "", domain: "", logo: "", seats: 120, teams: [], invites: [{ name: "", email: "", tier: "admin" }], contact: "", email: "", plan: "plus", yearly: false,
      byok: false, max: 0, shield: false, rlOn: false, pkg: "business", voice: "off", meetings: "off", api: false, extra: true, cap: 500,
      // What employees get in the Barry app (Barry Plus): the features they see, the models they can pick, the default model,
      // and an extra-usage budget per person (0: only the seat's limit). Saved on the client as appSetup.
      app: { tasks: true, calls: true, meetings: true, agents: true, models: ["ember-1", "claude-sonnet-5-5", "gpt-6.2-sol"], model: "ember-1", budget: 0 } };
  }

  /* ── Sums (window.BARRY_PLANS: seats with AI included, add-ons) ── */
  const plan = () => P.plan(s.plan);
  const seats = () => Math.max(P.minSeats, Math.round(+s.seats || 0));
  const isPlus = () => s.plan === "plus";
  const opts = () => ({ seats: seats(), max: 0, annual: s.yearly, byok: isPlus() && s.byok, shield: s.shield, rlOn: isPlus() && s.rlOn, pkg: s.pkg, voice: isPlus() ? s.voice : "off", meetings: isPlus() ? s.meetings : "off" });
  const Q = () => P.quote(s.plan, opts());
  const monthly = () => Q().total;
  const runs = () => (s.rlOn ? P.pkg(s.pkg).runs : 0);
  const money0 = (n) => $$m(n, n % 1 ? 2 : 0);
  // The services chosen, in the fixed order. The plan follows them: "app" is Barry Plus, without it Barry Core.
  const services = () => SV.fromPlan({ k: s.plan, voice: s.voice, meetings: s.meetings, rlOn: s.rlOn, shield: s.shield });
  // Tick or untick a service. Unticking the app unticks Voice, Meetings and RL and moves to Barry Core;
  // ticking any of those moves to Barry Plus.
  function toggleService(k) {
    const on = services().includes(k);
    if (k === "monitor") return;
    if (k === "shield") { s.shield = !on; return; }
    if (k === "app") {
      if (on) Object.assign(s, { plan: "core", voice: "off", meetings: "off", rlOn: false, api: false, byok: false, max: 0 });
      else s.plan = "plus";
      return;
    }
    if (!on) s.plan = "plus";
    if (k === "voice") s.voice = on ? "off" : P.vpack(s.voice) ? s.voice : SV.popular(P.voice.packs);
    if (k === "meetings") s.meetings = on ? "off" : SV.meetPacks() ? SV.normMeetings(s.meetings === "off" ? "on" : s.meetings) : "on";
    if (k === "rl") { s.rlOn = !on; if (s.rlOn && !P.rl.packages.some((x) => x.k === s.pkg)) s.pkg = SV.popular(P.rl.packages); }
  }

  /* ── The screens ── */
  const FLOW = () => ["name", "seats", "teams", "plan", "addons", "people", "usage", "admin", "review"];
  // What employees see in the Barry app, from the plan, the add-ons and the people step.
  const appFeatures = () => { const sv = services(), A = s.app, plus = isPlus();
    return { chat: plus, tasks: plus && A.tasks, calls: plus && sv.includes("voice") && A.calls, meetings: plus && sv.includes("meetings") && A.meetings, agents: plus && sv.includes("rl") && A.agents, kb: plus }; };
  const FEAT_N = { chat: "Chat", tasks: "Tasks", calls: "Calls", meetings: "Meetings", agents: "Agents" };
  const screen = () => (s.done ? "done" : FLOW()[s.step]);
  // Teams: the twelve job functions, with the same keys as the Barry app. Saved on the client as its teams;
  // the workspace groups its analytics (Blueprint, Process Intelligence, reports) by them, and each employee
  // picks one of them in the Barry app.
  const sv = (d) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const TEAMS = [
    ["leadership", "Leadership", sv('<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>')],
    ["operations", "Operations", sv('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>')],
    ["it", "IT", sv('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>')],
    ["engineering", "Engineering", sv('<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>')],
    ["data", "Data", sv('<path d="M4 20h16"/><rect x="6" y="11" width="3" height="6" rx="1"/><rect x="11" y="6" width="3" height="11" rx="1"/><rect x="16" y="9" width="3" height="8" rx="1"/>')],
    ["marketing", "Marketing", sv('<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1Z"/><path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>')],
    ["sales", "Sales", sv('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>')],
    ["customer_success", "Customer success", sv('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>')],
    ["hr", "HR", sv('<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5a3 3 0 0 1 0 6M21 20a6 6 0 0 0-4-5.6"/>')],
    ["finance", "Finance", sv('<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>')],
    ["legal", "Legal", sv('<path d="M12 4v16M7 20h10M5 8h14"/><path d="m5 8-3 6a3 3 0 0 0 6 0Z"/><path d="m19 8-3 6a3 3 0 0 0 6 0Z"/>')],
    ["other", "Other", sv('<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>')]
  ];
  const validEmail = (e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
  // Invites: a table of people. The first one filled in is also the main contact.
  const invites = () => s.invites.filter((r) => r.email.trim());
  const syncInv = () => { const f = s.invites.find((r) => r.name.trim() || r.email.trim()) || {}; s.contact = (f.name || "").trim(); s.email = (f.email || "").trim(); };
  const INV_TIERS = [["admin", "Admin"], ["analyst", "Analyst"], ["manager", "Manager"]];
  // What the plan costs, as boxes. Used by the preview, the review and the dashboard Home (from a saved client).
  function chargeBoxes() {
    const q = Q(), sv = services(), adds = [sv.includes("voice") ? "Voice" : "", sv.includes("meetings") ? "Meetings" : "", sv.includes("rl") ? "RL and Agents" : "", isPlus() && s.api ? "API" : "", sv.includes("shield") ? "Shield" : ""].filter(Boolean);
    return [
      ["Per seat", $$m(q.perSeat), "average a month"],
      ["Seats", num(q.seats), `all ${esc(plan().n)}`],
      [s.yearly ? "A month, billed annually" : "A month", $$m(q.total, 0), s.yearly ? `${$$m(q.total * 12, 0)} a year` : "billed monthly"],
      ["AI models", !isPlus() ? "Not included" : s.byok ? "Your keys" : "Included", !isPlus() ? "Barry Core is headless analytics" : s.byok ? "billed by your provider" : "with fair-use limits"],
      ["Add-ons", adds.length ? $$m(q.sh + q.pk + q.vp + (q.mp || 0), 0) : "None", adds.length ? adds.join(" + ") : "Voice, Meetings, RL and Shield are optional"],
      ["Extra usage", s.byok ? "Not needed" : s.extra ? `Up to ${$$m(+s.cap || 0, 0)}` : "Off", s.byok ? "billed by your provider" : s.extra ? "a month, paid from credits" : "people stop at their limit"]
    ];
  }
  const boxesHtml = (list, cls = "") => `<div class="ob-boxes ${cls}">${list.map(([k, v, d]) => `<div><small>${k}</small><b>${v}</b><span>${d}</span></div>`).join("")}</div>`;
  const sizeOf = () => (seats() <= 50 ? "a small team" : seats() <= 250 ? "a mid-size company" : seats() <= 1000 ? "a large company" : "an enterprise");
  const self = () => s && s.mode === "company";                 // the company's own admin, from the website
  const clientName = () => esc(s.name.trim() || (self() ? "your company" : "the client"));

  function ready() {
    const k = screen();
    if (k === "name") return !!s.name.trim();
    if (k === "seats") return +s.seats >= P.minSeats;
    if (k === "teams") return s.teams.length > 0;
    if (k === "admin") return s.invites.every((r) => !r.email.trim() || validEmail(r.email.trim()));
    return true;
  }
  function why() {
    const k = screen();
    if (k === "name") return "Add the company name";
    if (k === "seats") return `At least ${P.minSeats} employees`;
    if (k === "teams") return "Pick at least one team, or skip for now";
    if (k === "admin") return "One of the emails doesn't look right";
    return "";
  }

  // One choice in a list. A div, not a button, so a row can hold its own select or input.
  const row = (o) => `<div class="ob-row${o.on ? " on" : ""}" role="radio" tabindex="0" aria-checked="${!!o.on}" data-ob="${o.k}" data-v="${o.v}">
      <span class="ob-radio" aria-hidden="true"></span>${o.lead || ""}
      <span class="ob-row-t"><b>${o.title}${o.tag || ""}</b>${o.sub ? `<small>${o.sub}</small>` : ""}${o.on && o.extra ? `<span class="ob-extra">${o.extra}</span>` : ""}</span>
      ${o.right ? `<span class="ob-row-r">${o.right}</span>` : ""}</div>`;
  const q = (title, lede, inner, o = {}) => `<h1>${title}</h1>${lede ? `<p class="ob-lede">${lede}</p>` : ""}<div class="ob-in">${inner}</div>
      <div class="ob-acts"><button type="button" class="ob-go" data-ob="${o.go || "next"}"${ready() ? "" : " disabled"}>${o.cta || "Continue"}</button>
      ${o.skip ? `<button type="button" class="ob-skip" data-ob="skip">${o.skip}</button>` : ""}<p class="ob-msg" id="ob-msg" aria-live="polite"></p></div>`;

  const BLD = {
    voice: { def: () => P.voice, pack: (k) => P.vpack(k), own: (q) => P.voiceCustom(q), word: "minutes", per: "a minute", dp: 3, use: (q) => `about ${num(q / 12)} calls of 12 minutes` },
    meetings: { def: () => P.meetings, pack: (k) => P.mpack(k), own: (q) => P.meetCustom(q), word: "hours", per: "an hour", dp: 2, use: (q) => `about ${num(q * 2)} meetings of 30 minutes` }
  };
  const toT = (c, q) => Math.round((1000 * Math.log(q / c.min)) / Math.log(c.max / c.min));
  const fromT = (c, t) => c.min * Math.pow(c.max / c.min, t / 1000);
  function builder(k) {
    const B = BLD[k], def = B.def(), c = def.custom, pk = B.pack(s[k]) || B.own(c.min), u = c.unit, q = pk[u];
    return `<div class="ob-bld" data-bld="${k}">
      <div class="ob-bld-chips" role="radiogroup" aria-label="${B.word} a month">${def.packs.map((x) => `<button type="button" role="radio" aria-checked="${s[k] === x.k}" class="${s[k] === x.k ? "on" : ""}" data-ob="pack" data-k="${k}" data-v="${x.k}">${num(x[u])}</button>`).join("")}<button type="button" role="radio" aria-checked="${!!pk.custom}" class="${pk.custom ? "on" : ""}" data-ob="pack" data-k="${k}" data-v="custom">Your own</button></div>
      <div class="ob-bld-row"><input type="range" min="0" max="1000" step="1" value="${toT(c, q)}" data-bld-range="${k}" aria-label="${B.word} a month"><label class="ob-bld-num"><input type="number" inputmode="numeric" min="${c.min}" max="${c.max}" step="${c.step}" value="${q}" data-cust="${k}" aria-label="${B.word} a month"><em>${B.word}</em></label></div>
      <p class="ob-bld-p"><b data-bld-price>${$$m(pk.price, 0)}</b> a month · <span data-bld-rate>${$$m(pk.price / q, B.dp)} ${B.per}</span> · <span data-bld-use>${B.use(q)}</span></p>
      <small class="ob-bld-s">Beyond it, ${$$m(def.over)} ${B.per} from credits</small></div>`;
  }
  // While dragging or typing: update the numbers in place; the choice is saved when the drag or edit ends.
  function bldLive(k, q, from) {
    const B = BLD[k], box = document.querySelector(`#co-layer [data-bld="${k}"]`); if (!box) return;
    const x = B.own(q), u = B.def().custom.unit, v = x[u];
    if (from !== "num") box.querySelector("[data-cust]").value = v;
    if (from !== "range") box.querySelector("[data-bld-range]").value = toT(B.def().custom, v);
    box.querySelector("[data-bld-price]").textContent = $$m(x.price, 0);
    box.querySelector("[data-bld-rate]").textContent = `${$$m(x.price / v, B.dp)} ${B.per}`;
    box.querySelector("[data-bld-use]").textContent = B.use(v);
    box.querySelectorAll("[data-ob=pack]").forEach((b) => { const pk = b.dataset.v === "custom" ? null : B.pack(b.dataset.v), on = pk ? pk[u] === v : !B.def().packs.some((p) => p[u] === v); b.classList.toggle("on", on); b.setAttribute("aria-checked", String(on)); });
  }
  // Save an amount: a pack key when it matches a pack, else your own amount.
  const setAmount = (k, q) => { const B = BLD[k], u = B.def().custom.unit, x = B.own(q), p = B.def().packs.find((y) => y[u] === x[u]); s[k] = p ? p.k : x.k; };

  /* Company logo: uploaded on the first step, shrunk to fit 256 px and saved on the workspace (client.logo, a PNG
     data URL). The dashboard shows it beside the company name and in the chat; the Barry app shows it once it is
     linked to the company (Barry Monitor sign-in), where the Barry hub sends it with the organisation's name. */
  const LOGO_MAX = 256, LOGO_BYTES = 2 * 1024 * 1024;
  const logoField = () => `<div class="ob-f ob-logo-f"><span>Company logo <em>Optional</em></span>
      <div class="ob-logo" id="ob-logo">${s.logo ? `<img src="${s.logo}" alt="Company logo">` : `<span class="ob-logo-ph">${icon("upload", 16)}</span>`}
        <div><div class="ob-logo-acts"><label class="ob-logo-btn">${s.logo ? "Replace" : "Upload a logo"}<input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" data-ob-logo hidden></label>${s.logo ? '<button type="button" class="ob-logo-rm" data-ob="logo-rm">Remove</button>' : ""}</div>
          <small>${s.logoErr ? `<b class="ob-logo-err">${esc(s.logoErr)}</b>` : "PNG, JPG or SVG. It appears in the chat on the web and in the Barry app."}</small></div></div></div>`;
  const paintLogo = () => { const el = $("#co-layer .ob-logo-f"); if (el) el.outerHTML = logoField(); preview(); };
  function readLogo(file) {
    s.logoErr = "";
    if (!file) return;
    if (!/^image\/(png|jpe?g|svg\+xml|webp)$/.test(file.type)) { s.logoErr = "Use a PNG, JPG, SVG or WebP image."; return paintLogo(); }
    if (file.size > LOGO_BYTES) { s.logoErr = "That image is over 2 MB. Use a smaller one."; return paintLogo(); }
    const rd = new FileReader();
    rd.onload = () => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || LOGO_MAX, h = img.naturalHeight || LOGO_MAX, k = Math.min(1, LOGO_MAX / Math.max(w, h));
        const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        try { s.logo = c.toDataURL("image/png"); } catch { s.logoErr = "That image couldn't be read."; }
        paintLogo();
      };
      img.onerror = () => { s.logoErr = "That image couldn't be read."; paintLogo(); };
      img.src = String(rd.result);
    };
    rd.readAsDataURL(file);
  }

  const SCREENS = {
    name: () => q(self() ? "What&rsquo;s your company called?" : "What&rsquo;s the client called?", self() ? "We&rsquo;ll set up your Barry workspace. You can change this later in Settings." : "We&rsquo;ll set up a Barry workspace for them. You can change this later in Settings.",
      `<label class="ob-f"><span>Company name</span><input data-cf="name" value="${esc(s.name)}" placeholder="e.g. Harbour Freight Ltd" autocomplete="off" autofocus></label>
       <label class="ob-f"><span>Email domain <em>Optional</em></span><input data-cf="domain" value="${esc(s.domain)}" placeholder="harbourfreight.com" autocomplete="off"></label>
       ${logoField()}`),

    seats: () => q(`How many people work at ${clientName()}?`, "Barry Monitor goes on every laptop, and the plan is priced per employee.",
      `<div class="ob-count"><button type="button" class="ob-step" data-ob="seatsby" data-v="-1" aria-label="Fewer">&minus;</button>
         <input data-cf="seats" type="number" min="${P.minSeats}" step="1" value="${esc(s.seats)}" aria-label="Employees" autofocus>
         <button type="button" class="ob-step" data-ob="seatsby" data-v="1" aria-label="More">+</button></div>
       <div class="ob-chips">${[25, 50, 120, 250, 500, 1000].map((n) => `<button type="button" class="${seats() === n ? "on" : ""}" data-ob="seats" data-v="${n}">${num(n)}</button>`).join("")}</div>
       <p class="ob-note" id="ob-size">That&rsquo;s ${sizeOf()}. Minimum ${P.minSeats}.</p>`),

    teams: () => q(`Which teams work at ${clientName()}?`, "Pick all that apply. When people first open the Barry app, they choose their team from this list, and Barry groups its analytics by team.",
      `<div class="ob-tiles" role="group" aria-label="Teams">${TEAMS.map(([, t, ic]) => { const on = s.teams.includes(t);
        return `<button type="button" class="ob-tile${on ? " on" : ""}" data-ob="team" data-v="${t}" aria-pressed="${on}">${ic}<span>${t}</span></button>`; }).join("")}</div>
       <p class="ob-note">Barry only shows team results for groups of 10 or more.</p>`,
      { skip: "Skip for now" }),

    // The plan, drawn like the pricing page: Barry Core and Barry Plus side by side, the billing toggles on top,
    // Enterprise below. The preview on the right shows what employees get on each.
    plan: () => {
      const tick = '<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 10.5 3.5 3.5 7.5-8"/></svg>';
      const FEATS = {
        core: ["Analytics, without an app:", ["Barry Monitor on every laptop, headless", "Analytics over MCP in Claude, ChatGPT or Copilot", `${$$m(P.core.credits, 0)} of credits per seat a month`, `MCP: ${num(P.core.mcpRate)} requests a minute`, "No app or AI models for your people"]],
        plus: ["Everything in Core, plus:", ["The Barry app on every Mac", "Barry Ember and AI models, trained on your company", "Blueprint and Process Intelligence", `5x the credits: ${$$m(P.plus.credits, 0)} per seat a month`, `5x the MCP limit: ${num(P.plus.mcpRate)} requests a minute`]]
      };
      const card = (pp) => {
        const on = s.plan === pp.k, oo = { annual: s.yearly, byok: pp.ai && s.byok }, [head, f] = FEATS[pp.k] || FEATS.core;
        return `<div class="ob-plan${on ? " on" : ""}" role="radio" tabindex="0" aria-checked="${on}" data-ob="pick" data-v="${pp.k}">
          ${pp.popular ? '<span class="ob-plan-tag">Recommended</span>' : ""}
          <div class="ob-plan-h">${orb(pp.tone, 32, true, `pl-${pp.k}`)}<b>${esc(pp.n)}</b></div>
          <p class="ob-plan-d">${esc(pp.d)}</p>
          <div class="ob-plan-price"><b>${$$m(P.bandPrice(pp.k, 0, oo))}</b><span>per seat a month${s.yearly ? ", billed annually" : ""}</span></div>
          <p class="ob-plan-max">${pp.ai ? (s.byok ? "With your own keys, model use is billed by your provider" : "Past a seat&rsquo;s allowance, people can keep going: <b>paid per use</b>") : "Usage on top is paid from credits"}</p>
          <p class="ob-plan-for">${num(seats())} seats: <b>${$$m(P.standardTotal(pp.k, seats(), oo), 0)}</b> a month<br>${$$m(P.includedCredits(pp.k, seats()), 0)} of credits included</p>
          <span class="ob-plan-go">${on ? `${icon("check", 14)} Selected` : `Choose ${esc(pp.n.replace("Barry ", ""))}`}</span>
          <div class="ob-plan-f"><b>${head}</b><ul>${f.map((x) => `<li>${tick}<span>${x}</span></li>`).join("")}</ul></div></div>`;
      };
      return q(self() ? "Choose your plan" : `Choose a plan for ${clientName()}`,
        "Barry Monitor is in both. With Barry Plus your people get the Barry app: the preview shows what they&rsquo;ll see on their Mac.",
        `<div class="ob-segs ob-plan-segs">
          <div class="ob-seg" role="radiogroup" aria-label="Billing"><button type="button" role="radio" aria-checked="${!s.yearly}" class="${s.yearly ? "" : "on"}" data-ob="yearly" data-v="0">Monthly</button><button type="button" role="radio" aria-checked="${s.yearly}" class="${s.yearly ? "on" : ""}" data-ob="yearly" data-v="1">Annual <em>Save 20%</em></button></div>
          ${isPlus() ? `<div class="ob-seg" role="radiogroup" aria-label="AI models"><button type="button" role="radio" aria-checked="${!s.byok}" class="${s.byok ? "" : "on"}" data-ob="byok" data-v="0">AI models included</button><button type="button" role="radio" aria-checked="${s.byok}" class="${s.byok ? "on" : ""}" data-ob="byok" data-v="1">Bring your own keys</button></div>` : ""}
        </div>
        <div class="ob-plans" role="radiogroup" aria-label="Plan">${P.plans.map(card).join("")}</div>
        <div class="ob-ent">${orb("violet", 28, true, "pl-ent")}<span class="ob-ent-t"><b>Enterprise</b><small>${seats() >= P.enterpriseFrom ? `${num(seats())} seats qualifies: volume pricing, your own cloud and SLAs` : `From ${num(P.enterpriseFrom)} seats: volume pricing, your own cloud and SLAs`}</small></span><a class="ob-ent-go" href="demo.html" target="_blank" rel="noopener">Talk to us</a></div>
        <p class="ob-note">Prices exclude VAT. You can change plan any time in Billing.</p>`);
    },

    // Add-ons, drawn like the pricing page: an orb, the price, an ⓘ that explains it, and for Voice and Meetings
    // the packs as chips plus a slider for your own amount (priced by P.voiceCustom / P.meetCustom).
    // Voice, Meetings, RL and the API need Barry Plus: adding one on Core moves the plan to Plus.
    addons: () => {
      const sv = services(), q2 = Q();
      const ADD = [
        { k: "voice", n: "Barry Voice Agent", tone: "sea", d: "Calls your people to collect the context AI can't see.",
          info: `Barry calls people for interviews, document requests, checks and questions. Minutes are for the whole workspace each month and unused minutes expire. Your own amount is priced between the packs: the more you take, the lower the rate. Beyond it, ${$$m(P.voice.over)} a minute from credits, so a call never stops mid-way.` },
        { k: "meetings", n: "Barry Meetings", tone: "barry", d: "Transcribes meetings in the Barry app, with speakers and a report.",
          info: `Barry transcribes any meeting or call in the Barry app, separates the speakers and writes the report: decisions, action items and who said what. Hours are for the whole workspace each month. Your own amount is priced between the packs. Beyond it, ${$$m(P.meetings.over)} an hour from credits.` },
        { k: "rl", n: "RL environments and Agents", tone: "violet", d: "A simulation of each process, and agents that practise there until they pass.",
          info: `One run is one agent attempt in a simulation of a process, with every step checked. Model use is paid from credits at the model's API price plus ${$$m(P.rl.tokenRate)} per 1M tokens. Unused runs don't roll over.` },
        { k: "api", n: "Model API", tone: "sky", d: "Every leading model and Barry Ember through one API, for your own tools.",
          info: `No fee: tokens are paid from credits at each model's API price. Starts with a ${$$m(P.api.limit, 0)} monthly spend limit; raise it yourself up to ${$$m(P.api.max, 0)}. Every key is per workspace and every call is logged.` },
        { k: "shield", n: "Barry Shield", tone: "amber", d: "Protects how people use AI tools. Works with any plan.",
          info: "Checks the AI tools people use against your AI policy, flags AI apps with access to company data, and stops company data going into them. Priced per seat, on Barry Core or Barry Plus." }
      ];
      const isOn = (k) => (k === "api" ? isPlus() && s.api : sv.includes(k));
      const priceOf = (k) => {
        if (k === "voice" || k === "meetings") { const pk = (k === "voice" ? P.vpack : P.mpack)(s[k]), def = k === "voice" ? P.voice : P.meetings; return isOn(k) && pk ? [$$m(pk.price, 0), "a month"] : [`From ${$$m(def.packs[0].price, 0)}`, "a month"]; }
        if (k === "rl") return isOn(k) ? [$$m(P.pkg(s.pkg).price, 0), "a month"] : [`From ${$$m(P.rl.packages[0].price, 0)}`, "a month"];
        if (k === "api") return ["No fee", "tokens from credits"];
        return [`+${$$m(P.shieldPrice(s.yearly))}`, "per seat a month"];
      };
      const body = (k) => {
        if (k === "voice" || k === "meetings") return builder(k);
        if (k === "rl") return `<div class="ob-bld"><div class="ob-bld-chips" role="radiogroup" aria-label="Runs a month">${P.rl.packages.map((x) => `<button type="button" role="radio" aria-checked="${s.pkg === x.k}" class="${s.pkg === x.k ? "on" : ""}" data-ob="rlpkg" data-v="${x.k}">${num(x.runs / 1000)}k runs</button>`).join("")}</div>
          <p class="ob-bld-p"><b>${$$m(P.pkg(s.pkg).price, 0)}</b> a month · ${num(P.pkg(s.pkg).runs)} runs · model use from credits</p></div>`;
        if (k === "api") return `<div class="ob-bld"><p class="ob-bld-p">Spend limit <b>${$$m(P.api.limit, 0)}</b> a month to start, up to ${$$m(P.api.max, 0)}</p></div>`;
        return `<div class="ob-bld"><p class="ob-bld-p"><b>${$$m(seats() * P.shieldPrice(s.yearly), 0)}</b> a month for ${num(seats())} seats</p></div>`;
      };
      const card = (x) => {
        const on = isOn(x.k), [amt, unit] = priceOf(x.k), open = s.info === x.k, plusOnly = x.k !== "shield";
        return `<div class="ob-svc ob-add${on ? " on" : ""}" role="checkbox" tabindex="0" aria-checked="${on}" data-ob="addon" data-v="${x.k}">
          <div class="ob-add-h">${orb(x.tone, 34, true, `ad-${x.k}`)}
            <span class="ob-add-t"><b>${esc(x.n)} <button type="button" class="ob-i" data-ob="info" data-v="${x.k}" aria-expanded="${open}" aria-label="About ${esc(x.n)}">i</button>${plusOnly && !isPlus() ? ' <em class="ob-tag sage">Adds Barry Plus</em>' : ""}</b><small>${esc(x.d)}</small></span>
            <span class="ob-add-p"><b>${amt}</b><small>${unit}</small></span>
            <span class="ob-tg" aria-hidden="true"></span></div>
          ${open ? `<p class="ob-info">${x.info}</p>` : ""}
          ${on ? body(x.k) : ""}</div>`;
      };
      const lines = [[`${num(q2.seats)} ${esc(plan().n)} seats × ${$$m(P.bandPrice(s.plan, 0, { annual: s.yearly, byok: isPlus() && s.byok }))}`, q2.std],
        ...(q2.vp ? [[`Voice Agent · ${esc(P.vpack(s.voice).n)}`, q2.vp]] : []), ...(q2.mp ? [[`Meetings · ${esc(P.mpack(s.meetings).n)}`, q2.mp]] : []),
        ...(q2.pk ? [[`RL and Agents · ${num(P.pkg(s.pkg).runs)} runs`, q2.pk]] : []), ...(q2.sh ? [["Barry Shield", q2.sh]] : [])];
      return q(self() ? "Add what you need" : `Add-ons for ${clientName()}`,
        `Pick a pack or slide to your own amount. Tap <span class="ob-i ob-i-in" aria-hidden="true">i</span> to see how each one works. Everything is optional, and you can change it later in Billing.${isPlus() ? "" : " Voice, Meetings, RL and the API come with Barry Plus."}`,
        `<div class="ob-svcs" role="group" aria-label="Add-ons">${ADD.map(card).join("")}</div>
        <div class="ob-svc-sum" aria-live="polite">
          <div class="ob-svc-lines">${lines.map(([l, v]) => `<span>${l}<b>${$$m(v, 0)}</b></span>`).join("")}</div>
          <div class="ob-total"><span>${esc(plan().n)} · ${s.yearly ? "a month, billed annually" : "a month"}</span><b>${$$m(q2.total)}</b></div>
          <p class="ob-note">Excluding VAT. ${$$m(P.includedCredits(s.plan, seats()), 0)} of credits included each month; usage on top is paid from credits at model API prices.</p>
        </div>`, { skip: "No add-ons for now" });
    },

    // Your people: what employees see in the Barry app and which models they can use. The preview is their app.
    people: () => {
      if (!isPlus()) return q("What your people get", "On Barry Core there&rsquo;s no app to open: Barry Monitor runs quietly in the background on every laptop, and you see the analytics over MCP.",
        `<div class="ob-opt on"><span class="ob-box" aria-hidden="true"></span><span>Barry Monitor only <small>Metadata only, never content. Nothing for your people to learn.</small></span></div>
        <button type="button" class="ob-inv-add" data-ob="pick" data-v="plus">${icon("spark", 14)} Give them the Barry app with Barry Plus</button>`);
      const A = s.app, sv = services();
      const feat = (k, title, sub, has, needs) => { const on = has && A[k];
        return `<div class="ob-svc${on ? " on" : ""}${has ? "" : " dim"}" role="checkbox" tabindex="${has ? 0 : -1}" aria-checked="${on}"${has ? "" : ' aria-disabled="true"'} data-ob="feat" data-v="${k}">
          <span class="ob-box" aria-hidden="true"></span><span class="ob-row-t"><b>${title}${has ? "" : ` <em class="ob-tag sage">${needs}</em>`}</b><small>${sub}</small></span></div>`; };
      return q(self() ? "Set up Barry for your people" : `Set up Barry for ${clientName()}&rsquo;s people`,
        "Choose what employees see in the Barry app and which AI models they can use. The preview shows their app. You can change this later in Settings.",
        `<p class="ob-sub">In the Barry app</p>
        <div class="ob-svcs" role="group" aria-label="Features">
          <div class="ob-svc on fixed" role="checkbox" aria-checked="true" aria-disabled="true" tabindex="-1"><span class="ob-box" aria-hidden="true"></span><span class="ob-row-t"><b>Chat with Barry Ember <em class="ob-tag sage">Always on</em></b><small>Ask about their work and how the company runs</small></span></div>
          ${feat("tasks", "Tasks from Barry", "Short questions and checks that fill gaps in the Blueprint", true)}
          ${feat("calls", "Calls with Barry", "Barry calls them to collect context, at a time they pick", sv.includes("voice"), "Needs the Voice Agent")}
          ${feat("meetings", "Meetings", "Record a meeting, then get the transcript and the report", sv.includes("meetings"), "Needs Barry Meetings")}
          ${feat("agents", "Agents", "Hand work to agents that passed practice", sv.includes("rl"), "Needs RL and Agents")}
        </div>
        <p class="ob-sub">AI models they can choose</p>
        <div class="ob-chips ob-mdl" role="group" aria-label="AI models">${P.models.map((x) => { const on = A.models.includes(x.id);
          return `<button type="button" class="${on ? "on" : ""}${x.own ? " fixed" : ""}" data-ob="mdl" data-v="${x.id}" aria-pressed="${on}"${x.own ? ' title="Barry Ember is always available"' : ""}>${mLogo(x.id)}${esc(x.n)}</button>`; }).join("")}</div>
        <div class="ob-two">
          <label class="ob-f"><span>Default model</span><select data-app="model">${A.models.map((id) => `<option value="${id}"${A.model === id ? " selected" : ""}>${esc((P.model(id) || {}).n || id)}</option>`).join("")}</select></label>
          ${s.byok ? "" : `<label class="ob-f"><span>Extra usage per person</span><select data-app="budget">${[[0, "Seat limit only"], [10, "Up to €10 a month"], [25, "Up to €25 a month"], [50, "Up to €50 a month"], [100, "Up to €100 a month"]].map(([v, l]) => `<option value="${v}"${+A.budget === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>`}
        </div>
        <p class="ob-note">${s.byok ? "With your own keys, model use is billed by your provider." : "Model use counts toward each seat&rsquo;s fair-use limit; past it, extra usage is paid from credits."} Admins see team results only, for groups of 10 or more.</p>`,
        { skip: "Use the defaults" });
    },

    // Extra usage: each Plus seat has a monthly allowance; past it people can extend their usage, paid per use from
    // credits at the model's API price, up to a monthly cap. The examples are BARRY_PLANS.tokenCost() for typical sizes.
    usage: () => {
      if (!isPlus()) return q("Usage on top, paid per use", "MCP calls use credits. Barry Core includes " + $$m(P.includedCredits("core", seats()), 0) + " a month for " + num(seats()) + " seats; past that, each call is paid per use from credits you buy, at the model's API price.", `<div class="ob-opt on"><span class="ob-box" aria-hidden="true"></span><span>Top up automatically below 20% <small>Set the top-up amount and a monthly limit in Billing</small></span></div>`);
      if (s.byok) return q("When someone reaches their limit", "With your own keys, model costs are billed by your provider, and Barry adds no usage charges for chat.", `<div class="ob-opt on"><span class="ob-box" aria-hidden="true"></span><span>Nothing to manage <small>Set budgets per member later in Billing</small></span></div>`);
      const cost = (id, i, o) => { const x = P.model(id) || P.models[0]; return x.in * i + x.out * o; }; // unrounded: one use is a fraction of a cent
      const chat = (id) => cost(id, 0.006, 0.0008), rep2 = cost("claude-sonnet-5-5", 0.04, 0.004);
      const per = (v) => (v < 0.01 ? `${(v * 100).toFixed(1)}¢` : $$m(v, 2));
      const uses = [["A chat message on Barry Ember", per(chat("ember-1"))], ["A chat message on Claude Sonnet 5.5", per(chat("claude-sonnet-5-5"))], ["A chat message on Claude Opus 5.5", per(chat("claude-opus-5-5"))], ["A report or long answer", per(rep2)]];
      const cap = +s.cap || 0;
      return q("Let people keep going past their limit",
        "Every Plus seat includes a monthly allowance of AI use. When someone uses it up, extra usage lets them extend it and carry on. It&rsquo;s <b>paid per use</b>: each message or report is billed from credits at the model&rsquo;s API price, never above the cap you set.",
        `<div class="ob-list">${row({ k: "extra", v: "on", on: s.extra, title: "Allow extra usage, paid per use", sub: "People extend their usage when they need it. You only pay for what they use. Admins get an alert at 75% and 100% of the cap.",
            extra: `Never more than <span class="ob-money">€<input type="number" min="0" step="50" data-cf="cap" value="${esc(s.cap)}"></span> a month for the whole workspace` })}
          ${row({ k: "extra", v: "off", on: !s.extra, title: "Stop at the limit", sub: "People wait for next month&rsquo;s allowance, or an admin turns extra usage on." })}</div>
        <div class="ob-peruse"><p class="ob-sub">What one use costs</p>
          <ul>${uses.map(([l, v]) => `<li><span>${l}</span><b>about ${v}</b></li>`).join("")}</ul>
          <small id="ob-capnote">${s.extra && cap ? `A ${$$m(cap, 0)} cap covers about ${num(cap / chat("claude-sonnet-5-5"))} extra chat messages on Claude Sonnet 5.5.` : "Typical sizes. The exact cost depends on how much each message reads and writes."}</small></div>
        <p class="ob-note">Credits are a prepaid balance: 1 credit = €1 of usage at the model's API price. ${self() ? "You start" : "New workspaces start"} with ${$$m(P.credits.pilot, 0)} of credits.</p>`);
    },

    admin: () => {
      const dom = esc(s.domain.trim() || "company.com");
      return q(self() ? "Who else should manage Barry?" : `Who runs Barry at ${clientName()}?`,
        self() ? "Invite the people who will run Barry with you, such as someone in IT who will roll out the Barry app." : "We&rsquo;ll email each of them an invite. They can add the rest of the team from Settings.",
        `<div class="ob-inv" role="table" aria-label="People to invite">
          <div class="ob-inv-h" role="row"><span role="columnheader">Name</span><span role="columnheader">Work email</span><span role="columnheader">Access</span><span></span></div>
          ${s.invites.map((r, i) => `<div class="ob-inv-r" role="row">
            <input data-inv="name" data-i="${i}" value="${esc(r.name)}" placeholder="Name" autocomplete="off" aria-label="Name"${i === 0 ? " autofocus" : ""}>
            <input data-inv="email" data-i="${i}" type="email" value="${esc(r.email)}" placeholder="name@${dom}" autocomplete="off" aria-label="Work email"${r.email.trim() && !validEmail(r.email.trim()) ? ' class="bad"' : ""}>
            <select data-inv="tier" data-i="${i}" aria-label="Access">${INV_TIERS.map(([k, l]) => `<option value="${k}"${r.tier === k ? " selected" : ""}>${l}</option>`).join("")}</select>
            <button type="button" class="ob-inv-x" data-ob="inv-del" data-v="${i}" aria-label="Remove row"${s.invites.length < 2 ? " disabled" : ""}>${icon("x", 14)}</button></div>`).join("")}
          <button type="button" class="ob-inv-add" data-ob="inv-add">${icon("plus", 14)} Add another person</button>
        </div>
        <p class="ob-note">Paste a list of emails into any email box to add them all at once.</p>`,
        { skip: "Skip for now" });
    },

    review: () => {
      const p = plan(), margin = D.partner && D.partner.margin, q2 = Q();
      const r = (l, v) => `<div class="ob-rv"><span>${l}</span><b>${v}</b></div>`;
      return q(s.rerun ? `Ready to save ${clientName()}&rsquo;s setup` : `Ready to set up ${clientName()}`, s.rerun ? "Check the changes, then save." : "",
        `<div class="ob-billnote">${icon("clock", 16)}<span><b>Billing starts when your data does</b>Nothing is charged until you deploy Barry Monitor to your people and their first data reaches Barry. Then billing starts, monthly${s.yearly ? " or annually" : ""} as chosen.</span></div>
        ${boxesHtml(chargeBoxes().slice(0, 4), "ob-boxes-rv")}
        <div class="ob-review">
          ${r("Plan", `${esc(P.plan(s.plan).n)} · ${s.yearly ? "annual" : "monthly"} · ${$$m(P.includedCredits(s.plan, seats()), 0)} of credits a month`)}
          ${r("Services", esc(SV.names(services()).join(" · ")))}
          ${r("Barry app", isPlus() ? `${Object.entries(appFeatures()).filter(([k, v]) => v && FEAT_N[k]).map(([k]) => FEAT_N[k]).join(", ")} · ${s.app.models.length} models · default ${esc((P.model(s.app.model) || {}).n || "")}` : "Not on Barry Core: Monitor only")}
          ${r("Add-ons", [services().includes("voice") ? `Voice ${esc(P.vpack(s.voice).n)}` : "", services().includes("meetings") && P.mpack && P.mpack(s.meetings) ? `Meetings ${esc(P.mpack(s.meetings).n)}` : "", services().includes("rl") ? `RL ${num(P.pkg(s.pkg).runs)} runs` : "", isPlus() && s.api ? "API and MCP" : ""].filter(Boolean).join(" · ") || "None yet")}
          ${r("Seats", num(q2.seats))}
          ${r("Teams", s.teams.length ? esc(s.teams.join(", ")) : "Set up later")}
          ${r("AI models", !isPlus() ? "Not included in Barry Core" : s.byok ? "Your own keys" : "Included, with fair-use limits")}
          ${s.byok || !isPlus() ? "" : r("Extra usage", s.extra ? `On, up to ${$$m(+s.cap || 0, 0)} a month` : "Off")}

          ${r("Invites", invites().length ? (invites().length === 1 ? esc(invites()[0].email.trim()) : `${invites().length} people`) : "Not yet")}
          <div class="ob-total"><span>${s.yearly ? "A month, billed annually" : "A month"}</span><b>${$$m(q2.total)}</b></div>
          <p class="ob-fine">Excluding VAT.</p>
          ${margin && !isClientView() && !self() ? `<p class="ob-fine">You pay Barry ${$$m(q2.total * (1 - margin))} at your ${esc(D.partner.tier)} discount (${Math.round(margin * 100)}%).</p>` : ""}
        </div>`, { go: "create", cta: s.rerun ? `Save setup${invites().length ? ` and send ${invites().length === 1 ? "the invite" : invites().length + " invites"}` : ""}` : invites().length ? `Create workspace and send ${invites().length === 1 ? "the invite" : invites().length + " invites"}` : "Create workspace" });
    },

    done: () => `<div class="ob-done-orb">${orb(plan().tone, 72, true, "done")}</div>
      <h1>${s.rerun ? "Setup saved" : self() ? "Your workspace is ready" : `${clientName()} is set up`}</h1>
      <p class="ob-lede">${esc(plan().n)} for ${num(seats())} seats. ${invites().length > 1 ? `${invites().length} people get an invite.` : s.contact.trim() ? `${esc(s.contact.trim())} gets an invite to finish setting up.` : (self() ? "Invite more admins from Settings › People." : "Invite their admin from Settings › People.")}</p>
      ${s.rerun ? `<ol class="ob-next"><li><b>${esc(plan().n)} for ${num(seats())} seats</b><span>${$$m(Q().total)} a month${s.yearly ? ", billed annually" : ""}</span></li><li><b>Services</b><span>${esc(SV.names(services()).join(", "))}</span></li>${isPlus() ? `<li><b>The Barry app for your people</b><span>${Object.entries(appFeatures()).filter(([k, v]) => v && FEAT_N[k]).map(([k]) => FEAT_N[k]).join(", ")} · default ${esc((P.model(s.app.model) || {}).n || "")}</span></li>` : ""}</ol>` : `<ol class="ob-next"><li><b>Roll out the Barry app</b><span>One silent install from ${self() ? "your device management tool" : "your RMM"} to every laptop. Company code <code>${esc(SV.codeOf({ id: s.newId || "" }))}</code>; the installer config is in Settings › Barry Monitor</span></li><li><b>People sign in and pick their team</b><span>With ${self() ? "your" : "their"} company sign-in. Names come from SSO where it has them</span></li><li><b>The Blueprint starts</b><span>Where the hours go in each team, after a few days of data</span></li></ol>`}
      <div class="ob-acts"><button type="button" class="ob-go" data-ob="open">${s.rerun ? "Back to your workspace" : self() ? "Open your workspace" : `Open ${clientName()}`}</button>${self() || s.rerun ? "" : `<button type="button" class="ob-skip" data-ob="close">Stay here</button>`}</div>`
  };

  /* ── The live preview: one workspace mock, kept on screen and updated in place ── */
  const NAV = [["home", "Home", "home"], ["app", "Blueprint", "blueprint"], ["app", "Process Intelligence", "map"], ["voice", "Tasks and calls", "help"],
    ["rl", "RL environments", "cube"], ["rl", "Agents", "agent"], ["shield", "Barry Shield", "shield"]];
  // A model's logo: Claude, OpenAI, or Barry Ember's own.
  const mLogo = (id) => { const x = P.model(id) || {}; return `<img class="ob-mlogo" src="assets/logos/${x.p === "anthropic" ? "claude.svg" : x.p === "openai" ? "openai.svg" : "ember.svg?v=2"}" alt="" aria-hidden="true">`; };
  const APPNAV = [["chat", "Chat", "spark"], ["tasks", "Tasks", "check"], ["calls", "Calls", "help"], ["meetings", "Meetings", "people"], ["agents", "Agents", "agent"], ["kb", "Knowledge", "book"]];
  const empHtml = () => `<div class="ob-emp">
      <div class="ob-mbar"><b></b><span>Finder</span><span>File</span><span>Edit</span><span>View</span><i class="ob-mbar-r">${orb("sky", 14, true, "mbar")}<em>Barry</em><em>9:41</em></i></div>
      <div class="ob-mpop"><b>Barry Monitor</b><small>Running on this Mac</small><small>Metadata only, never content</small></div>
      <div class="ob-app">
        <div class="ob-app-tb"><i></i><i></i><i></i><span>Barry</span></div>
        <div class="ob-app-b">
          <aside class="ob-app-side"><ul>${APPNAV.map(([k, n, ic], i) => `<li data-feat="${k}"${i ? "" : ' class="on"'}>${icon(ic, 14)}<span>${n}</span></li>`).join("")}</ul>
            <div class="ob-me"><span>S</span><b data-pv="empMe">Sam · Finance</b></div></aside>
          <main class="ob-app-main">
            <div class="ob-app-hi">${orb("barry", 44, true, "emp")}<b>Good morning, Sam</b><small>What should we work on?</small></div>
            <div class="ob-app-ask"><span>Ask Barry anything…</span><em data-pv="empModel">Barry Ember</em><i>${icon("arrow", 13)}</i></div>
            <div class="ob-app-models" data-pv-models></div>
            <div class="ob-app-cards">
              <div data-feat="tasks"><span class="ob-k">Task from Barry</span><b>2 questions about invoice exceptions</b><small>About 3 minutes</small></div>
              <div data-feat="calls"><span class="ob-k">Call with Barry</span><b>12 minutes about month-end close</b><small>Thursday at 10:00</small></div>
              <div data-feat="meetings"><span class="ob-k">Meeting report</span><b>Weekly operations sync</b><small>4 decisions · 6 action items</small></div>
              <div data-feat="agents"><span class="ob-k">Agent</span><b>Invoice matching</b><small>41 handled today · 2 for you to check</small></div>
            </div>
          </main>
        </div>
      </div>
      <span class="ob-app-lock">${icon("lock", 13)} The Barry app comes with Barry Plus</span>
      <span class="ob-emp-cap" data-pv="empCap">What your people see</span>
    </div>`;
  function previewHtml() {
    return `<div class="ob-pv" aria-hidden="true"><div class="ob-win">
      <aside class="ob-side">
        <div class="ob-ws"><span class="ob-ini" data-pv="ini">?</span><b data-pv="name">New client</b></div>
        <ul class="ob-nav">${NAV.map(([k, n, ic]) => `<li data-svc="${k}">${icon(ic, 15)}<span>${n}</span><i class="ob-lock">Not in plan</i></li>`).join("")}</ul>
        <div class="ob-skel"><i></i><i></i><i></i></div>
        <div class="ob-me"><span data-pv="adminIni">A</span><b data-pv="admin">Their admin</b></div>
      </aside>
      <main class="ob-main">
        <div class="ob-hi">${orb("barry", 30, true, "pv")}<b data-pv="hi">Hi there, ask Barry anything</b></div>
        <div class="ob-ask"><span data-pv="ask">Ask about how the company works…</span><i>${icon("arrow", 14)}</i></div>
        <div class="ob-cards">
          <div class="ob-c ob-c-seats"><span class="ob-k">Barry Monitor</span><b data-pv="seats">120 laptops</b><div class="ob-dots">${"<i></i>".repeat(48)}</div></div>
          <div class="ob-c ob-c-pool"><span class="ob-k" data-pv="poolK">AI models</span><b data-pv="pool">0</b><small data-pv="poolSub"></small>
            <div class="ob-meter"><i></i><em></em></div><small class="ob-run" data-pv="run"></small></div>
          <div class="ob-c ob-c-price"><span class="ob-k" data-pv="planN">Plan</span><div data-pv-boxes></div></div>
        </div>
      </main></div>
      ${empHtml()}
      <div class="ob-float ob-invite"><span class="ob-k">Invite</span><div class="ob-to">To <b data-pv="to">admin@company.com</b></div><b data-pv="subj">Join the team on Barry</b><small>Set up your workspace, then invite your people.</small><span class="ob-btnmock">Accept invite</span></div>
      <div class="ob-float ob-teams"><span class="ob-k">Blueprint · hours by team</span><ul data-pv-teams></ul></div>
      <div class="ob-adds">
        <div class="ob-ad" data-add="voice">${orb("sea", 40, true, "pv-voice")}<div><span class="ob-k">Voice Agent</span><b>Barry is calling Sam</b><small>Month-end close · 12 minutes</small><span class="ob-wave">${"<i></i>".repeat(22)}</span></div><em data-pv="adVoice"></em></div>
        <div class="ob-ad" data-add="meetings">${orb("barry", 40, true, "pv-meet")}<div><span class="ob-k">Meetings</span><b>Weekly operations sync</b><small>4 decisions · 6 action items · 5 speakers</small><span class="ob-lines"><i></i><i></i><i></i></span></div><em data-pv="adMeet"></em></div>
        <div class="ob-ad" data-add="rl">${orb("violet", 40, true, "pv-rl")}<div><span class="ob-k">RL and Agents</span><b>Invoice matching agent</b><small>Practice run 38 of 40 · passed</small><span class="ob-bar"><i></i></span></div><em data-pv="adRl"></em></div>
        <div class="ob-ad" data-add="api">${orb("sky", 40, true, "pv-api")}<div><span class="ob-k">Model API</span><b>POST /v1/chat</b><small><code>model: "ember-1"</code> · 182 ms</small></div><em>${$$m(P.api.limit, 0)} limit</em></div>
        <div class="ob-ad" data-add="shield">${orb("amber", 40, true, "pv-shield")}<div><span class="ob-k">Barry Shield</span><b>Customer data kept out of an AI tool</b><small>Checked against your AI policy</small></div><em data-pv="adShield"></em></div>
        <div class="ob-ad ob-ad-empty">${orb("barry", 40, false, "pv-none")}<div><b>Add what your company needs</b><small>Each add-on you pick shows up here</small></div></div>
      </div>
      <div class="ob-float ob-shcard">${icon("shield", 18)}<div><b>Barry Shield</b><small>Checks every AI tool people use against your policy</small></div><span class="ob-sw" data-pv="sw"></span></div>
    </div>`;
  }
  const set = (k, v) => { const el = document.querySelector(`#co-layer [data-pv="${k}"]`); if (el && el.textContent !== v) el.textContent = v; };
  function preview() {
    const pv = $("#co-layer .ob-pv"); if (!pv) return;
    const p = plan(), name = s.name.trim(), words = name.split(/\s+/).filter(Boolean);
    pv.dataset.scene = screen();
    set("ini", name ? (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase() : "?");
    const ini = $("#co-layer [data-pv=\"ini\"]"); if (ini) { ini.classList.toggle("has-logo", !!s.logo); ini.style.backgroundImage = s.logo ? `url("${s.logo}")` : ""; }
    set("name", name || "New client");
    const admin = s.contact.trim();
    set("admin", admin || "Their admin"); set("adminIni", (admin[0] || "A").toUpperCase());
    set("hi", `Hi ${admin ? admin.split(/\s+/)[0] : "there"}, ask Barry anything`);
    set("ask", `Ask about how ${name || "the company"} works…`);
    set("seats", `${num(seats())} laptops`);
    const lit = Math.max(3, Math.min(48, Math.round(Math.log10(seats()) / 4 * 48)));
    pv.querySelectorAll(".ob-dots i").forEach((d, i) => d.classList.toggle("on", i < lit));
    set("poolK", "AI models");
    set("pool", s.byok ? "Your keys" : "Included");
    set("poolSub", s.byok ? "No usage limits, billed by your provider" : "A fair-use allowance per seat");
    set("run", s.byok ? "No extra usage needed" : s.extra ? `Extra usage on, up to ${$$m(+s.cap || 0, 0)} a month` : "Stops at the limit");
    set("planN", `${p.n}${services().includes("rl") ? " + RL" : ""}${s.shield ? " + Shield" : ""}`);
    const bx = pv.querySelector("[data-pv-boxes]"), bh = boxesHtml(chargeBoxes());
    if (bx.dataset.h !== bh) { bx.dataset.h = bh; bx.innerHTML = bh; }
    const iv = invites();
    set("to", iv.length > 1 ? `${iv[0].email.trim()} and ${iv.length - 1} more` : iv.length ? iv[0].email.trim() : `admin@${s.domain.trim() || "company.com"}`);
    set("subj", `Join ${name || "your team"} on Barry`);
    pv.querySelector(".ob-shcard").classList.toggle("on", s.shield);
    const svA = services(), adOn = { voice: svA.includes("voice"), meetings: svA.includes("meetings"), rl: svA.includes("rl"), api: isPlus() && s.api, shield: s.shield };
    pv.querySelectorAll("[data-add]").forEach((c) => c.classList.toggle("on", !!adOn[c.dataset.add]));
    pv.querySelector(".ob-ad-empty").classList.toggle("on", !Object.values(adOn).some(Boolean));
    const vpk = P.vpack(s.voice), mpk = P.mpack && P.mpack(s.meetings);
    set("adVoice", vpk ? `${num(vpk.min)} min` : ""); set("adMeet", mpk ? `${num(mpk.hours)} h` : ""); set("adRl", `${num(P.pkg(s.pkg).runs / 1000)}k runs`); set("adShield", `${num(seats())} seats`);
    const tl = pv.querySelector("[data-pv-teams]"), shown = s.teams.slice(0, 6), key = shown.join("|") + s.teams.length;
    if (tl.dataset.key !== key) {
      tl.dataset.key = key;
      tl.innerHTML = shown.length ? shown.map((t, i) => `<li><span>${esc(t)}</span><i style="--w:${[92, 74, 61, 52, 40, 31][i]}%"></i></li>`).join("") + (s.teams.length > 6 ? `<li class="more">+${s.teams.length - 6} more</li>` : "")
        : `<li class="empty">Pick the teams that work there</li>`;
    }
    const sv = services();
    pv.querySelectorAll(".ob-nav li").forEach((li) => li.classList.toggle("off", li.dataset.svc !== "home" && !sv.includes(li.dataset.svc)));
    // What employees see: the menu bar only on Core, the Barry app with the chosen features and models on Plus.
    const emp = pv.querySelector(".ob-emp");
    if (emp) {
      const has = appFeatures(), A = s.app;
      emp.classList.toggle("core", !isPlus());
      emp.querySelectorAll("[data-feat]").forEach((el) => el.classList.toggle("off", !has[el.dataset.feat]));
      set("empMe", `Sam · ${s.teams[0] || "Finance"}`);
      const em = emp.querySelector("[data-pv=empModel]"), eh = `${mLogo(A.model)}${esc((P.model(A.model) || P.models[0]).n)}${s.byok ? " · your key" : ""}`;
      if (em && em.dataset.h !== eh) { em.dataset.h = eh; em.innerHTML = eh; }
      set("empCap", isPlus() ? "What your people see in the Barry app" : "What your people see on Barry Core: Monitor in the menu bar");
      const ml = emp.querySelector("[data-pv-models]"), mh = A.models.map((id) => `<i class="${id === A.model ? "on" : ""}">${mLogo(id)}${esc((P.model(id) || {}).n || id)}</i>`).join("");
      if (ml.dataset.h !== mh) { ml.dataset.h = mh; ml.innerHTML = mh; }
    }
  }

  /* ── Paint ── */
  function dots() {
    const n = FLOW().length;
    return Array.from({ length: n }, (_, i) => `<button type="button" class="${i === s.step && !s.done ? "on" : ""}" data-ob="goto" data-i="${i}" aria-label="Step ${i + 1} of ${n}"${i >= s.step || s.done ? " disabled" : ""}></button>`).join("");
  }
  function frame() {
    const layer = $("#co-layer");
    layer.innerHTML = `<div class="ob-card">
        <div class="ob-left">
          <div class="ob-top"><button type="button" class="ob-back" data-ob="back">${icon("back", 15)} Back</button><span class="ob-brand">${orb("barry", 20, true, "brand")}${s.rerun ? "Onboarding again" : self() ? "Set up your workspace" : "Add a client"}</span></div>
          <div class="ob-q"></div>
        </div>
        <div class="ob-right">${previewHtml()}</div>
        <button type="button" class="ob-x" data-ob="close" aria-label="Close">${icon("x", 18)}</button>
      </div>
      <nav class="ob-dotsnav" aria-label="Steps"></nav>`;
  }
  // Re-draw the question. animate: slide in from the direction of travel; otherwise swap in place.
  function paintQ(animate) {
    const box = $("#co-layer .ob-q"); if (!box) return;
    const html = SCREENS[screen()]();
    // Same question, redrawn after a click: update what changed in place, so cards, orbs and sliders stay put
    // and only the parts that newly appear animate in. A new question is drawn fresh.
    if (!animate && box.dataset.screen === screen()) { const t = document.createElement("div"); t.innerHTML = html; morphKids(box, t); }
    else { const keep = {}; box.querySelectorAll("[data-orb-key]").forEach((o) => { keep[o.dataset.orbKey] = o; }); box.innerHTML = html; adopt(box, keep); }
    box.dataset.screen = screen();
    box.classList.toggle("wide", screen() === "plan");
    if (animate) { box.classList.remove("in-up", "in-down"); void box.offsetWidth; box.classList.add(s.dir > 0 ? "in-up" : "in-down"); }
    const layer = $("#co-layer");
    layer.classList.toggle("first", s.step === 0 && !s.done);
    layer.classList.toggle("done", s.done);
    $(".ob-dotsnav", layer).innerHTML = dots();
    preview();
    if (animate) { const f = box.querySelector("[autofocus]"); if (f) setTimeout(() => { f.focus(); if (f.select && f.type === "number") f.select(); }, 60); }
  }
  // Update a live element to match a freshly drawn one: attributes, then children by position. Elements that
  // swap identity (another card, chip or orb) are replaced; orbs keep their running canvas; inputs take the new value.
  const STATE_CLS = ["on", "off", "dim", "fixed", "shown", "wide", "bad"];
  const keyOf = (el) => { if (el.nodeType !== 1) return `#${el.nodeType}`;
    const cls = (el.getAttribute("class") || "").split(/\s+/).find((c) => c && !STATE_CLS.includes(c)) || "";
    return `${el.nodeName}.${cls}|${el.getAttribute("data-v") || el.getAttribute("data-bld") || el.getAttribute("data-orb-key") || el.getAttribute("data-k") || ""}`; };
  function morphKids(a, b) {
    const next = [...b.childNodes], want = {};
    next.forEach((y) => { const k = keyOf(y); want[k] = (want[k] || 0) + 1; });
    // Drop what the new drawing no longer has first, so what stays never has to move (moving restarts animations).
    const pool = [...a.childNodes].filter((x) => { const k = keyOf(x); if (want[k] > 0) { want[k] -= 1; return true; } x.remove(); return false; });
    next.forEach((y, i) => {
      const k = keyOf(y), j = pool.findIndex((x) => keyOf(x) === k), ref = a.childNodes[i] || null;
      if (j < 0) { a.insertBefore(y, ref); return; }
      const x = pool.splice(j, 1)[0];
      if (x !== ref) a.insertBefore(x, ref);
      if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; } else morphEl(x, y);
    });
    pool.forEach((x) => x.remove());
  }
  function morphEl(a, b) {
    [...a.attributes].forEach(({ name }) => { if (!b.hasAttribute(name)) a.removeAttribute(name); });
    [...b.attributes].forEach(({ name, value }) => { if (a.getAttribute(name) !== value) a.setAttribute(name, value); });
    if (a.hasAttribute("data-orb")) return;
    if (a.tagName === "INPUT") { if (a.type === "checkbox" || a.type === "radio") a.checked = b.hasAttribute("checked"); else if (a.value !== b.getAttribute("value")) a.value = b.getAttribute("value") || ""; return; }
    morphKids(a, b);
    if (a.tagName === "SELECT") a.value = b.value;
  }
  // Leave the current question, then show the next one.
  function go(to) {
    const box = $("#co-layer .ob-q"); if (!box || to < 0 || to >= FLOW().length || box.classList.contains("leaving")) return;
    s.dir = to > s.step ? 1 : -1;
    box.classList.remove("in-up", "in-down"); box.classList.add("leaving", s.dir > 0 ? "out-up" : "out-down");
    setTimeout(() => { box.classList.remove("leaving", "out-up", "out-down"); s.step = to; paintQ(true); }, 170);
  }
  // Put the existing, already running orbs back in place of the new ones, so nothing flashes.
  function adopt(root, keep) {
    root.querySelectorAll("[data-orb-key]").forEach((n) => {
      const o = keep[n.dataset.orbKey]; if (!o || o === n) return;
      if (n.dataset.orbState) o.dataset.orbState = n.dataset.orbState; else delete o.dataset.orbState;
      o.dataset.orbTone = n.dataset.orbTone; o.style.width = n.style.width;
      n.replaceWith(o); delete keep[n.dataset.orbKey];
    });
  }
  // Typing only refreshes what depends on it, so the cursor stays put.
  function refresh() {
    const b = $("#co-layer .ob-go"); if (b && !s.done) b.disabled = !ready();
    const msg = $("#ob-msg"); if (msg) msg.textContent = "";
    if ($("#ob-capnote") && !refresh.busy) { refresh.busy = true; paintQ(false); refresh.busy = false; return; }
    const size = $("#ob-size"); if (size) size.textContent = `That's ${sizeOf()}. Minimum ${P.minSeats}.`;
    document.querySelectorAll("#co-layer [data-ob=seats]").forEach((x) => x.classList.toggle("on", +x.dataset.v === seats()));
    preview();
  }

  // A re-run saves onto the workspace it was started from: the plan in Billing (barry.billing.v1) and the rest
  // (name, domain, seats, teams, app setup) in barry.setup.v1, applied on load above.
  function saveRerun() {
    const id = s.rerun, c = D.clients.find((x) => x.id === id), q2 = Q(), plus = isPlus();
    const pl = { k: s.plan, yearly: s.yearly, byok: plus && s.byok, max: plus && !s.byok ? q2.max : 0, shield: s.shield, rl: plus && s.rlOn, pkg: s.pkg, voice: plus && P.vpack(s.voice) ? s.voice : "off",
      meetings: plus ? SV.normMeetings(s.meetings) : "off", api: plus && !!s.api, extra: plus && !s.byok && s.extra, cap: +s.cap || 0, services: services() };
    const up = { name: s.name.trim(), domain: s.domain.trim(), logo: s.logo || "", seats: seats(), teams: s.teams.slice(), teamKeys: s.teams.map((t) => (TEAMS.find((x) => x[1] === t) || [])[0]).filter(Boolean),
      appSetup: plus ? { features: Object.entries(appFeatures()).filter(([, v]) => v).map(([k]) => k), models: s.app.models.slice(), model: s.app.model, budget: s.byok ? 0 : +s.app.budget || 0 } : null };
    try {
      const bill = JSON.parse(localStorage.getItem("barry.billing.v1")) || {};
      bill[id] = Object.assign({}, bill[id], { plan: Object.assign({}, (bill[id] || {}).plan, pl) });
      localStorage.setItem("barry.billing.v1", JSON.stringify(bill));
      const su = JSON.parse(localStorage.getItem(SETUP_KEY)) || {}; su[id] = up; localStorage.setItem(SETUP_KEY, JSON.stringify(su));
    } catch { /* private mode: applies for this visit only */ }
    if (c) Object.assign(c, up, { products: P.productsFor(s.plan, { rlOn: plus && s.rlOn, shield: s.shield }), services: services() });
    const own = saved.find((x) => x.id === id); if (own) { Object.assign(own, up, { plan: Object.assign({}, own.plan, pl, { n: P.plan(s.plan).n, monthly: q2.total }) }); try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private mode */ } }
    s.done = true; s.dir = 1; paintQ(true);
  }
  function create() {
    if (s.rerun) return saveRerun();
    const base = s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "client";
    let id = base, n = 2; while (D.clients.some((c) => c.id === id)) id = `${base}-${n++}`;
    const p = plan(), words = s.name.trim().split(/\s+/);
    const q2 = Q();
    const client = { id, name: s.name.trim(), ...(s.logo ? { logo: s.logo } : {}), initials: (words.length > 1 ? words[0][0] + words[1][0] : s.name.trim().slice(0, 2)).toUpperCase(),
      seats: seats(), products: P.productsFor(s.plan, { rlOn: isPlus() && s.rlOn, shield: s.shield }), services: services(), code: id.toUpperCase(), hours: 0, alerts: 0, agents: 0, health: "ok",
      stage: "Onboarding · invite sent", qbr: "Kick-off this week", credits: 0, cap: 0,
      plan: { k: s.plan, n: P.plan(s.plan).n, seats: q2.seats, max: q2.max, yearly: s.yearly, byok: s.byok, shield: s.shield, rl: s.rlOn, pkg: s.pkg, voice: isPlus() && P.vpack(s.voice) ? s.voice : "off", meetings: isPlus() ? SV.normMeetings(s.meetings) : "off", services: services(), api: isPlus() && !!s.api,
        extra: !s.byok && s.extra, cap: +s.cap || 0, perSeat: q2.perSeat, monthly: q2.total },
      appSetup: isPlus() ? { features: Object.entries(appFeatures()).filter(([, v]) => v).map(([k]) => k), models: s.app.models.slice(), model: s.app.model, budget: s.byok ? 0 : +s.app.budget || 0 } : null,
      teams: s.teams.slice(), teamKeys: s.teams.map((t) => (TEAMS.find((x) => x[1] === t) || [])[0]).filter(Boolean), domain: s.domain.trim(), contact: s.contact.trim(), contactEmail: s.email.trim(), invites: invites().map((r) => ({ name: r.name.trim(), email: r.email.trim(), tier: r.tier })), created: "today" };
    D.clients.push(client);
    saved.push(client);
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private mode: the client lives for this visit only */ }
    s.newId = id; s.done = true; s.dir = 1; paintQ(true);
  }

  // Setting up: an orb fills up while each part of the workspace is made, then the workspace is created.
  function build() {
    const layer = $("#co-layer"), box = $("#co-layer .ob-q"); if (!layer || !box || s.building) return;
    s.building = true; layer.classList.add("building");
    const p = plan(), n = invites().length, nt = s.teams.length;
    const steps = [`Creating the ${clientName()} workspace`, `Applying ${esc(p.n)} to ${num(seats())} seats: ${esc(SV.names(services()).join(", "))}`,
      nt ? `Adding ${nt} ${nt === 1 ? "team" : "teams"} for analytics` : "Setting up analytics by team",
      s.rlOn ? `Turning on RL and Agents (${esc(P.pkg(s.pkg).n)})` : s.byok ? "Connecting your own model keys" : "Setting up AI models with fair-use limits",
      ...(isPlus() ? [`Setting up the Barry app for your people: ${Object.entries(appFeatures()).filter(([k, v]) => v && FEAT_N[k]).map(([k]) => FEAT_N[k]).join(", ")}`] : []),
      n ? `Sending ${n} ${n === 1 ? "invite" : "invites"}` : "Preparing the Barry app rollout"];
    box.innerHTML = `<div class="ob-build"><h1>${s.rerun ? "Updating" : "Setting up"} ${clientName()}</h1>
      <div class="ob-prog"><div class="ob-fill" style="--p:0"><i></i></div><b class="ob-pct">0%</b></div><ul class="ob-bsteps">${steps.map((t) => `<li><span class="ob-bdot"></span>${t}</li>`).join("")}</ul></div>`;
    box.classList.remove("in-up", "in-down"); void box.offsetWidth; box.classList.add("in-up");
    const pv = $("#co-layer .ob-pv"); if (pv) pv.dataset.scene = "build";
    const fill = box.querySelector(".ob-fill"), pct = box.querySelector(".ob-pct"), lis = [...box.querySelectorAll(".ob-bsteps li")];
    const dur = matchMedia("(prefers-reduced-motion: reduce)").matches ? 600 : 3600, t0 = performance.now();
    const tick = (now) => {
      if (!s || !s.building) return;
      const x = Math.min(1, (now - t0) / dur), e = x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2, v = Math.round(e * 100);
      fill.style.setProperty("--p", v); pct.textContent = `${v}%`;
      lis.forEach((li, i) => { const a = (i / lis.length) * 100, b = ((i + 1) / lis.length) * 100; li.classList.toggle("done", v >= b); li.classList.toggle("on", v >= a && v < b); });
      if (x < 1) return requestAnimationFrame(tick);
      fill.classList.add("full");
      setTimeout(() => { if (!s) return; s.building = false; layer.classList.remove("building"); create(); }, 900);
    };
    requestAnimationFrame(tick);
  }

  /* ── Open and close ── */
  // Run onboarding again for the open workspace: every answer starts as what the workspace has now.
  function prefill(c) {
    const B = window.BARRY_BILLING, pl = B ? B.planNow(c) : Object.assign({ k: "core" }, c.plan), A = c.appSetup;
    Object.assign(s, { rerun: c.id, name: c.name || "", domain: c.domain || "", logo: c.logo || "", seats: c.seats || 120, teams: (c.teams || []).filter((t) => TEAMS.some((x) => x[1] === t)),
      plan: pl.k === "plus" ? "plus" : "core", yearly: !!pl.yearly, byok: !!pl.byok, max: 0, shield: !!pl.shield, rlOn: !!(pl.rlOn || pl.rl), pkg: pl.pkg || "business",
      voice: P.vpack(pl.voice) ? pl.voice : "off", meetings: SV.normMeetings(pl.meetings), api: !!pl.api, extra: pl.extra !== false, cap: pl.cap || 500 });
    if (A) Object.assign(s.app, { tasks: A.features.includes("tasks"), calls: A.features.includes("calls"), meetings: A.features.includes("meetings"), agents: A.features.includes("agents"), models: A.models.slice(), model: A.model, budget: A.budget || 0 });
  }
  function open(mode) {
    if ($("#co-layer")) return;
    s = fresh(); s.mode = mode === "company" || mode === "rerun" ? "company" : "partner";
    if (mode === "rerun") prefill(currentClient());
    document.body.insertAdjacentHTML("beforeend", `<div class="ob-layer" id="co-layer" role="dialog" aria-modal="true" aria-label="${self() ? "Set up your workspace" : "Add a client"}"></div>`);
    document.body.classList.add("co-open");
    frame(); paintQ(true);
  }
  function close() {
    const layer = $("#co-layer"); if (!layer) return;
    layer.classList.add("closing"); document.body.classList.remove("co-open");
    setTimeout(() => layer.remove(), 260);
    if (s && s.done && !self() && window.BARRY_APP && window.BARRY_APP.toast) window.BARRY_APP.toast(`${s.name} added to your clients`);
    s = null;
  }
  function next() {
    if (!ready()) { const m = $("#ob-msg"); if (m) m.textContent = why(); return; }
    go(s.step + 1);
  }

  document.addEventListener("click", (ev) => {
    const opener = ev.target.closest("[data-onboard]");
    if (opener) { ev.preventDefault(); ev.stopPropagation(); open(opener.dataset.onboard); return; }
    const layer = $("#co-layer"); if (!layer || !s) return;
    const el = ev.target.closest("[data-ob]"); if (!el || !layer.contains(el)) return;
    // A select, input or checkbox inside a row changes that setting only, not the choice.
    if (ev.target.closest("select, input, label.ob-check, .ob-money, .ob-bld, .ob-info") && (el.classList.contains("ob-row") || el.classList.contains("ob-svc"))) return;
    const k = el.dataset.ob, v = el.dataset.v;
    if (s.building) return;
    if (k === "close") return close();
    if (k === "open" && s.rerun) { const id = s.rerun; close(); if (window.BARRY_WS) window.BARRY_WS.switchTo(id, "#/settings/general"); else location.reload(); return; }
    if (k === "open") { const id = s.newId; if (self()) { try { localStorage.setItem("barry.view.v1", "client"); } catch { /* private mode */ } } close(); if (window.BARRY_WS) window.BARRY_WS.switchTo(id, "#/home"); return; }
    if (k === "logo-rm") { s.logo = ""; s.logoErr = ""; return paintLogo(); }
    if (k === "next") return next();
    if (k === "back") return go(s.step - 1);
    if (k === "goto") return go(+el.dataset.i);
    if (k === "skip") { if (screen() === "admin") { s.invites = [{ name: "", email: "", tier: "admin" }]; syncInv(); } if (screen() === "teams") s.teams = [];
      if (screen() === "addons") Object.assign(s, { voice: "off", meetings: "off", rlOn: false, api: false, shield: false });
      if (screen() === "people") s.app = fresh().app;
      return go(s.step + 1); }
    if (k === "create") { if (!ready()) return next(); build(); return; }
    if (k === "inv-add") { s.invites.push({ name: "", email: "", tier: "admin" }); paintQ(false); const r = document.querySelectorAll("#co-layer [data-inv=name]"); if (r.length) r[r.length - 1].focus(); return; }
    if (k === "inv-del") { if (s.invites.length > 1) s.invites.splice(+v, 1); syncInv(); return paintQ(false); }
    if (k === "team") { s.teams = s.teams.includes(v) ? s.teams.filter((t) => t !== v) : TEAMS.map(([, t]) => t).filter((t) => t === v || s.teams.includes(t));
      el.classList.toggle("on", s.teams.includes(v)); el.setAttribute("aria-pressed", String(s.teams.includes(v))); return refresh(); }
    if (k === "svc") { toggleService(v); return paintQ(false); }
    if (k === "pick") { if (v === "core") toggleService(services().includes("app") ? "app" : "monitor"); else s.plan = "plus"; return paintQ(false); }
    if (k === "info") { s.info = s.info === v ? null : v; return paintQ(false); }
    if (k === "pack") { const B = BLD[el.dataset.k], c = B.def().custom, pk = B.pack(s[el.dataset.k]); if (v === "custom") setAmount(el.dataset.k, pk && !pk.custom ? Math.round(pk[c.unit] * 1.5) : pk ? pk[c.unit] : c.min); else s[el.dataset.k] = v; return paintQ(false); }
    if (k === "rlpkg") { s.pkg = v; return paintQ(false); }
    if (k === "addon") { if (v === "api") { s.api = !(isPlus() && s.api); if (s.api) s.plan = "plus"; } else toggleService(v); return paintQ(false); }
    if (k === "feat") { if (el.getAttribute("aria-disabled") === "true") return; s.app[v] = !s.app[v]; return paintQ(false); }
    if (k === "mdl") { if ((P.model(v) || {}).own) return; const A = s.app; A.models = A.models.includes(v) ? A.models.filter((x) => x !== v) : P.models.map((x) => x.id).filter((x) => x === v || A.models.includes(x)); if (!A.models.includes(A.model)) A.model = A.models[0]; return paintQ(false); }
    if (k === "byok") { s.byok = v === "1"; return paintQ(false); }
    if (k === "extra") { s.extra = v === "on"; return paintQ(false); }
    if (k === "yearly") { s.yearly = v === "1"; return paintQ(false); }
    if (k === "seats") { s.seats = +v; const i = $('#co-layer [data-cf="seats"]'); if (i) i.value = v; return refresh(); }
    if (k === "seatsby") { const st = seats() >= 1000 ? 50 : seats() >= 200 ? 10 : 1; s.seats = Math.max(P.minSeats, seats() + st * +v); const i = $('#co-layer [data-cf="seats"]'); if (i) i.value = s.seats; return refresh(); }
  });
  document.addEventListener("change", (ev) => {
    if (!s || !ev.target.closest("#co-layer")) return;
    const t = ev.target;
    if (t.hasAttribute("data-ob-logo")) { readLogo(t.files && t.files[0]); t.value = ""; return; }
    if (t.dataset.obC === "api") { s.api = t.checked; const o = t.closest(".ob-opt"); if (o) o.classList.toggle("on", s.api); return preview(); }
    if (t.dataset.svcopt) { const k = t.dataset.svcopt; s[k] = t.value !== "custom" ? t.value : (k === "voice" ? P.voiceCustom(3000) : P.meetCustom(300)).k; return paintQ(false); }
    if (t.dataset.cust) { setAmount(t.dataset.cust, +t.value || BLD[t.dataset.cust].def().custom.min); return paintQ(false); }
    if (t.dataset.bldRange) { const k = t.dataset.bldRange; setAmount(k, fromT(BLD[k].def().custom, +t.value)); return paintQ(false); }
    if (t.dataset.app) { s.app[t.dataset.app] = t.dataset.app === "budget" ? +t.value : t.value; return preview(); }
    if (t.dataset.cf && t.tagName === "SELECT") { s[t.dataset.cf] = t.value; return preview(); }
    if (t.dataset.inv === "tier") { s.invites[+t.dataset.i].tier = t.value; return; }
  });
  document.addEventListener("input", (ev) => {
    if (!s || !ev.target.closest("#co-layer")) return;
    const t = ev.target;
    if (t.dataset.bldRange) { const k = t.dataset.bldRange; bldLive(k, fromT(BLD[k].def().custom, +t.value), "range"); return; }
    if (t.dataset.cust) { const k = t.dataset.cust, c = BLD[k].def().custom, v = +t.value; if (v >= c.min && v <= c.max) bldLive(k, v, "num"); return; }
    if (t.dataset.inv && t.tagName === "INPUT") { s.invites[+t.dataset.i][t.dataset.inv] = t.value; t.classList.remove("bad"); syncInv(); return refresh(); }
    if (!t.dataset.cf || t.tagName === "SELECT") return;
    s[t.dataset.cf] = t.value; refresh();
  });
  // Pasting several emails into one email box adds a row for each.
  document.addEventListener("paste", (ev) => {
    const t = ev.target; if (!s || !t.closest || !t.closest("#co-layer") || t.dataset.inv !== "email") return;
    const found = ((ev.clipboardData && ev.clipboardData.getData("text")) || "").match(/[^\s,;<>"']+@[^\s,;<>"']+\.[^\s,;<>"']+/g) || [];
    if (found.length < 2) return;
    ev.preventDefault();
    const i = +t.dataset.i; s.invites[i].email = found[0];
    found.slice(1).forEach((e) => { if (!s.invites.some((r) => r.email.trim().toLowerCase() === e.toLowerCase())) s.invites.push({ name: "", email: e, tier: s.invites[i].tier }); });
    syncInv(); paintQ(false);
  });
  document.addEventListener("keydown", (ev) => {
    if (!s || !$("#co-layer")) return;
    if (s.building) return;
    if (ev.key === "Escape") return close();
    const row = ev.target.closest && ev.target.closest("#co-layer .ob-row, #co-layer .ob-svc, #co-layer .ob-plan");
    if (row && (ev.key === " " || ev.key === "Enter") && ev.target === row) { ev.preventDefault(); row.click(); return; }
    if (ev.key === "Enter" && ev.target.matches && ev.target.matches("#co-layer input:not([type=checkbox])")) {
      ev.preventDefault(); const b = $("#co-layer .ob-go"); if (b) b.click();
    }
  });

  // Direct links: dashboard.html#/onboard (a partner adds a client) and #/setup (a company signs up from the website).
  function fromLink() {
    const m = /^#\/(onboard|setup)\b/.exec(location.hash); if (!m) return;
    history.replaceState(null, "", location.pathname + location.search + (m[1] === "setup" ? "#/home" : "#/partner"));
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    open(m[1] === "setup" ? "company" : "partner");
  }
  window.addEventListener("hashchange", fromLink);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fromLink); else setTimeout(fromLink, 0);

  window.BARRY_ONBOARD = { open, close };
})();
