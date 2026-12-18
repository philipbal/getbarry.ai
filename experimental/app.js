/* Barry — experimental dashboard (vanilla JS, hash router, no build step). */
(() => {
  const D = window.BARRY;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n) => n.toLocaleString("en-GB");
  const { icon, mod } = window.BARRY_ICONS;

  /* The process: four steps, each built from the one before. Progress persists across reloads. */
  const SAVE_KEY = "barry.process.v1";
  const saved = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch { return {}; } })();
  const state = { bpGenerated: !!saved.bp, piGenerated: !!saved.pi, envGenerated: !!saved.env, agGenerated: !!saved.ag,
    done: Array.isArray(saved.done) && saved.done.length === 4 ? saved.done : [false, false, false, false],
    deployed: Array.isArray(saved.deployed) ? saved.deployed : [],
    showNames: false, dept: "All", feedPaused: false, client: "claude", scope: "all", empSearch: "" };
  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ bp: state.bpGenerated, pi: state.piGenerated, env: state.envGenerated, ag: state.agGenerated, done: state.done, deployed: state.deployed })); } catch { /* private mode: progress lives for this visit only */ } };

  /* Three products, one line: Barry Monitor finds the work AI can take, Barry RL proves agents on a safe
     copy of that work and runs them, Barry Shield protects how people use AI. Monitor and RL share four
     steps; Shield is separate and installs on its own. */
  const STEPS = [
    { label: "Blueprint", product: "monitor", href: "#/blueprint", pages: ["blueprint"], gen: "bpGenerated", approve: "Approve blueprint",
      out: "Where the hours go, which work AI can take, and what it is worth." },
    { label: "Process Intelligence", product: "monitor", href: "#/process", pages: ["process"], gen: "piGenerated", approve: "Approve process maps",
      out: "Each process mapped from real work: the usual path, the exceptions and the hours behind it.",
      why: "maps the processes behind the value the Blueprint found" },
    { label: "Simulation", product: "rl", href: "#/environments", pages: ["environments"], gen: "envGenerated", approve: "Approve simulation",
      out: "A safe copy of each process, with practice tasks and the checks a good result must pass.",
      why: "builds the simulation from the processes you approved" },
    { label: "Agents", product: "rl", href: "#/agents", pages: ["agents", "forecast"], gen: "agGenerated", approve: "Approve go-live plan",
      out: "Agents that practised in the simulation, a forecast of what they will do, and a go-live plan.",
      why: "trains agents in the simulation you approved" }
  ];
  const PRODUCTS = {
    monitor: { name: "Barry Monitor", line: "Find the work AI can take", glyph: "blueprint" },
    rl: { name: "Barry RL", line: "Prove agents, then run them", glyph: "environment" },
    shield: { name: "Barry Shield", line: "Protect how people use AI", glyph: "security" }
  };
  const stepOf = (page) => STEPS.findIndex((s) => s.pages.includes(page));
  const unlocked = (i) => i <= 0 || state.done[i - 1];
  const currentStep = () => { const i = state.done.indexOf(false); return i < 0 ? STEPS.length : i; };
  const stepState = (i) => (state.done[i] ? "done" : unlocked(i) ? "current" : "locked");
  const LOCK = (s = 13) => `<svg width="${s}" height="${s}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="2"/><path d="M7 9V6.8a3 3 0 0 1 6 0V9"/></svg>`;

  const pill = (status, label) => {
    const map = { live: ["pill-live", "Live"], building: ["pill-building", "Building"], draft: ["pill-draft", "Draft"],
      verified: ["pill-verified", "Verified"], revision: ["pill-revision", "Revision"], ready: ["pill-ready", "Ready"],
      synced: ["pill-live", "Synced"], changed: ["pill-building", "Changed"], new: ["pill-coral", "New"],
      syncing: ["pill-building", "Syncing"], paused: ["pill-draft", "Paused"], active: ["pill-live", "Active"],
      evaluation: ["pill-building", "In evaluation"], training: ["pill-ready", "Training"], pass: ["pill-live", "Pass"] };
    const [cls, txt] = map[status] || ["pill-draft", status];
    return `<span class="pill ${cls}"><span class="dot"></span>${esc(label || txt)}</span>`;
  };
  const logo = (abbr, color) => `<span class="source-logo" style="background:${color}">${esc(abbr)}</span>`;
  /* Real service logos (assets/logos). Unknown or internal systems fall back to a neutral badge. */
  const LOGO_FILES = { Zendesk: "zendesk", Salesforce: "salesforce", Outlook: "outlook", Excel: "excel", SAP: "sap", "SAP S/4HANA": "sap",
    HubSpot: "hubspot", Gmail: "gmail", Workday: "workday", Okta: "okta", Slack: "slack", Teams: "teams", Jira: "jira", GitHub: "github",
    "VS Code": "vscode", Datadog: "datadog", DocuSign: "docusign", Zoom: "zoom", LinkedIn: "linkedin", "Microsoft 365": "microsoft",
    ServiceNow: "servicenow", Notion: "notion", "Google Drive": "googledrive" };
  const logoSrc = (name) => (LOGO_FILES[name] ? `assets/logos/${LOGO_FILES[name]}.svg` : /^(Radar sensor|Barry Monitor)$/.test(name) ? "assets/img/barry-monogram.png" : null);
  const logoFor = (name, abbr, color) => {
    const src = logoSrc(name);
    if (name === "Internal KB") return `<span class="source-logo img kb">${icon("book", 15)}</span>`;
    return src ? `<span class="source-logo img"><img src="${src}" alt="" loading="lazy"></span>`
      : logo(abbr || name.replace(/[^A-Za-z ]/g, "").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase(), color || "#5F5850");
  };
  const lg = (name) => { const src = logoSrc(name); return src ? `<img class="lg" src="${src}" alt="" loading="lazy">` : ""; };
  const appChip = (name) => `<span class="app-mini">${lg(name)}${esc(name)}</span>`;
  const meter = (pct) => `<div class="bar-meter"><div class="track"><span style="width:${pct}%"></span></div><span class="v">${pct}%</span></div>`;
  const now = () => new Date().toTimeString().slice(0, 8);
  const kpi = (label, value, delta) => `<div class="card kpi"><span class="eyebrow">${label}</span><div class="v num">${value}</div><div class="d">${delta}</div></div>`;

  /* ── Shell ─────────────────────────────────────────── */
  /* Partner view is how the MSP sees a client (with credits, raw IDs and the live event stream);
     client view is what the client's own people see. Elements with class "po" are partner-only. */
  const VIEW_KEY = "barry.view.v1";
  state.view = (() => { try { return localStorage.getItem(VIEW_KEY) === "client" ? "client" : "partner"; } catch { return "partner"; } })();
  const isClient = () => state.view === "client";
  const setView = (v) => { state.view = v; try { localStorage.setItem(VIEW_KEY, v); } catch { /* private mode */ } document.body.classList.toggle("view-client", v === "client"); };
  document.body.classList.toggle("view-client", isClient());
  /* Every action Barry takes is charged in credits (billing.js). Returns false when credits run out or the action needs an add-on that is off. */
  // Since 12 Dec 2026 AI use is included in each seat (price-list.js), so actions no longer spend credits.
  const charge = () => true;

  /* Account menu at the bottom of the sidebar, like Claude's */
  let acctSettingsOpen = true;
  function acctBlock() {
    const u = isClient() ? D.clientUser : D.partnerUser, o = D.org, done = state.done.filter(Boolean).length;
    return `<div class="acct">
      <div class="acct-menu" id="acct-menu" role="menu" aria-label="Account" hidden>
        <div class="am-mail">${esc(u.email)}</div>
        ${(() => { const W = window.BARRY_WS, S = window.BARRY_SERVICES; if (!W || !S || W.isAll()) return ""; const c = D.clients.find((x) => x.id === W.current()), code = c && S.codeOf(c); return code ? `<button class="am-item am-code" role="menuitem" data-act="copy-code" data-code="${esc(code)}" title="Copy the company code for ${esc(c.name)}">${icon("lock", 16)}<span><b>Company code</b><code>${esc(code)}</code></span><small>Copy</small></button>` : ""; })()}
        <a class="am-item" role="menuitem" href="#/settings">${icon("gear", 16)}<span>Settings</span></a>
        <a class="am-item po" role="menuitem" href="#/rollout">${icon("download", 16)}<span>Rollout</span>${(() => { const n = D.employees.filter((e) => e.monitor[1] !== "connected").length; return n && (!window.BARRY_WS || window.BARRY_WS.has("m")) ? `<span class="count alert" title="People with a Monitor issue">${n}</span>` : ""; })()}</a>
        <a class="am-item" role="menuitem" href="#/plan">${icon("coins", 16)}<span>Billing</span></a>
        <a class="am-item po" role="menuitem" href="#/billing">${icon("coins", 16)}<span>Partner pricing</span></a>
        <a class="am-item" role="menuitem" href="#/privacy">${icon("eyeoff", 16)}<span>Privacy</span></a>
        <div class="am-sep"></div>
        <a class="am-item" role="menuitem" href="trust.html">${icon("shield", 16)}<span>Trust center</span></a>
        <a class="am-item" role="menuitem" href="resources.html">${icon("help", 16)}<span>Get help</span></a>
        <div class="am-sep"></div>
        <a class="am-item" role="menuitem" href="index.html">${icon("back", 16)}<span>Back to website</span></a>
        <a class="am-item" role="menuitem" href="index.html">${icon("logout", 16)}<span>Log out</span></a>
        <div class="brand-foot"><img src="assets/img/barry-wordmark.png" alt="Barry"><span>${isClient() ? `Run for you by ${esc(D.partner.name)}` : esc(D.partner.name)}</span></div>
      </div>
      <button class="acct-btn" data-act="acct" aria-haspopup="menu" aria-expanded="false" aria-controls="acct-menu" title="${esc(u.email)}">
        <span class="acct-av">${esc(u.initials)}</span><span class="acct-name"><b>${esc(u.name)}</b> · ${esc(u.role)}</span>${icon("down", 16)}
      </button>
    </div>`;
  }
  document.addEventListener("toggle", (e) => {
    const g = e.target; if (!g.classList || !g.classList.contains("nav-grp")) return;
    let c = []; try { c = JSON.parse(localStorage.getItem("barry.nav.closed") || "[]"); } catch (er) {}
    c = c.filter((k) => k !== g.dataset.grp); if (!g.open) c.push(g.dataset.grp);
    try { localStorage.setItem("barry.nav.closed", JSON.stringify(c)); } catch (er) {}
  }, true);
  function closeAcct() {
    const m = $("#acct-menu"); if (!m || m.hidden) return;
    m.hidden = true; const b = $(".acct-btn"); if (b) b.setAttribute("aria-expanded", "false");
  }

  function renderSidebar() {
    const o = D.org;
    const STEP_IC = ["blueprint", "map", "cube", "agent"];
    const stepLink = (i) => { const x = STEPS[i], st = stepState(i);
      return `<a href="${x.href}" data-nav="${x.href}"${st === "locked" ? ` class="nav-locked" aria-disabled="true" title="Opens when ${STEPS[i - 1].label} is approved"` : ""}>${icon(STEP_IC[i])}<span>${x.label}</span>${st === "locked" ? `<span class="nav-lock">${LOCK(12)}</span>` : ""}</a>`; };
    const link = (href, label, ic, tail = "", cls = "") => `<a href="${href}" data-nav="${href}"${cls ? ` class="${cls}"` : ""}>${icon(ic)}<span>${label}</span>${tail}</a>`;
    const count = (n, alert) => `<span class="count${alert ? " alert" : ""}"${n ? "" : " hidden"}${alert ? ' title="Open alerts"' : ""}>${n}</span>`;
    // Sidebar groups fold like sections in a project tool; which ones are folded is remembered on this device.
    const navClosed = (() => { try { return JSON.parse(localStorage.getItem("barry.nav.closed") || "[]"); } catch (e) { return []; } })();
    const grp = (k, label, inner) => `<details class="nav-grp" data-grp="${k}"${navClosed.includes(k) ? "" : " open"}><summary>${label}${icon("down", 12)}</summary>${inner}</details>`;
    const W = window.BARRY_WS, allMode = W && W.isAll() && !isClient();
    const notIn = (k) => W && !W.has({ monitor: "m", rl: "r", shield: "s" }[k]);
    // The company's services (onboarding.js): without the Barry app (Barry Core) Monitor is headless analytics,
    // and Tasks, Blueprint, Process Intelligence and the Knowledge Base are not in the plan.
    const svc = (k) => !W || W.has(k), core = !notIn("monitor") && !svc("app");
    const workspace = `${link("#/reports", "Reports", "doc")}
        ${window.BARRY_TASKS && svc("app") ? link("#/tasks", "Tasks", "check", count(window.BARRY_TASKS.openCount(), true)) : ""}
`;
    const orgBlock = isClient() || !W ? `<a class="org" href="#/home" aria-label="${esc(o.name)}">
        ${window.BARRY_LOGO ? window.BARRY_LOGO.mark() : `<span class="org-mark">${o.initials}</span>`}
        <span><span class="org-name">${o.name}</span><br><span class="org-sub">${fmt(o.seats)} seats · run by <span class="msp-logo xs" style="--c:${D.partner.logo}">${esc(D.partner.initials)}</span> ${esc(D.partner.name)}</span></span>
      </a>` : W.switcherButton();
    $("#sidebar").innerHTML = `
      ${orgBlock}
      <nav class="nav" aria-label="Main">
        ${isClient() ? "" : `<div class="nav-prod msp"><span class="msp-logo sm" style="--c:${D.partner.logo}">${esc(D.partner.initials)}</span><span><b>${esc(D.partner.name)}</b><small>Partner</small></span></div>${link("#/partner", "All clients", "people", count(D.clients.length))}${allMode ? "" : `<div class="nav-client"><span>${esc(o.name)}</span></div>`}`}
        ${allMode ? workspace : `${link("#/home", "Home", "home")}
        ${workspace}
        ${notIn("monitor") ? "" : grp("company", "Company", core ? link("#/settings/mcp", "Analytics over MCP", "plug") : `${stepLink(0)}${stepLink(1)}
        ${link("#/knowledge", "Knowledge Base", "book")}`)}
        ${notIn("rl") ? "" : grp("automate", "Automate", `${stepLink(2)}${stepLink(3)}`)}
        ${notIn("shield") ? "" : grp("security", "Security", `${link("#/security", "Alerts and AI tools", "shield", count(secOpen(), true))}
        ${link("#/security/install", "Install Shield", "download", "", "po")}`)}`}
      </nav>
      <div class="sidebar-foot">
        <div class="view-seg side-view" role="radiogroup" aria-label="Whose view">
          <button role="radio" aria-checked="${!isClient()}" class="${isClient() ? "" : "on"}" data-act="view" data-v="partner" title="What you, the partner, see">Partner view</button>
          <button role="radio" aria-checked="${isClient()}" class="${isClient() ? "on" : ""}" data-act="view" data-v="client" title="What ${esc(D.org.name)}'s own people see">Client view</button>
        </div>

        ${acctBlock()}
      </div>`;
    $$(".nav a > svg").forEach((s) => { s.setAttribute("width", 16); s.setAttribute("height", 16); });
    document.body.classList.toggle("no-app", core); // Barry Core: no Barry Ember (workspace.css hides its dock)
    state.justUnlocked = null;
  }

  /* Step bar: where you are in the process, and the one action that moves it forward. */
  function stepBar(i) {
    const s = STEPS[i], st = stepState(i), next = STEPS[i + 1], cur = currentStep();
    // Done and locked steps need no button: the steps themselves are links. Only approving a step stays here.
    const cta = st === "locked" || st === "done" ? ""
      : !state[s.gen] ? `<span class="sb-hint">Build ${s.label} to finish this step</span>`
      : `${next ? `<span class="sb-hint">Unlocks ${next.label}</span>` : ""}<button class="btn btn-coral btn-sm" data-act="complete-step" data-i="${i}">${icon("check", 14)} ${s.approve}</button>`;
    return `<div class="stepbar"><nav aria-label="Process steps"><ol>${STEPS.map((x, k) => { const xs = stepState(k); return `
      <li class="sb sb-${xs}${k === i ? " here" : ""}"><a href="${x.href}"${k === i ? ' aria-current="step"' : ""}${xs === "locked" ? ' aria-disabled="true"' : ""}>
        <span class="step-n">${xs === "done" ? icon("check", 11) : k + 1}</span><span class="sb-l">${x.label}</span>${xs === "locked" ? LOCK(12) : ""}</a></li>`; }).join("")}</ol></nav>
      ${cta ? `<div class="sb-cta">${cta}</div>` : ""}</div>`;
  }

  function lockedView(i) {
    const s = STEPS[i], cur = currentStep();
    return `${topbar([["Home", "#/home"], [s.label]])}
    <div class="page">
      <div class="card locked">
        <span class="locked-ico">${LOCK(24)}</span>
        <span class="eyebrow">${PRODUCTS[s.product].name} · step ${i + 1} of ${STEPS.length}</span>
        <h1>${s.label}</h1>
        <p>${esc(s.out)}</p>
        <p class="muted">This step opens when <b>${STEPS[i - 1].label}</b> is approved, because Barry ${s.why}.</p>
        <a class="btn btn-primary" href="${STEPS[cur].href}">Go to step ${cur + 1}: ${STEPS[cur].label} ${icon("arrow")}</a>
      </div>
    </div>`;
  }

  function completeStep(i) {
    const s = STEPS[i], next = STEPS[i + 1];
    if (!unlocked(i) || !state[s.gen] || state.done[i]) return;
    state.done[i] = true; save();
    if (next) state.justUnlocked = i + 1;
    toast(next ? `${s.label} approved. ${next.label} is open` : `Go-live plan approved. Put the proven agents live in ${D.org.name}`);
    renderSidebar(); setActiveNav(s.href);
    const bar = $("#main .stepbar"); if (bar) bar.outerHTML = stepBar(i);
    const dp = $("#deploy"); if (dp) dp.outerHTML = deployPanel();
  }

  // Re-running a step clears it and every step built on it.
  function resetFrom(i) {
    for (let k = i; k < STEPS.length; k++) { state[STEPS[k].gen] = false; state.done[k] = false; }
    state.deployed = [];
    save(); renderSidebar();
  }

  function agTabs(on) {
    const t = (k, href, label, c) => `<button role="tab" aria-selected="${on === k}" class="${on === k ? "on" : ""}" data-href="${href}">${label}${c != null ? `<span class="c">${c}</span>` : ""}</button>`;
    return `<nav class="tabs" role="tablist" aria-label="Agents">
      ${t("agents", "#/agents", "Your agents", crewMembers())}${t("forecast", "#/forecast", "Forecast")}${t("releases", "#/agents/releases", "Settings by process")}</nav>`;
  }

  const setActiveNav = (path) => $$(".nav a[data-nav]").forEach((a) => a.classList.toggle("active", path === a.dataset.nav));

  function topbar(crumbs) {
    return `<header class="topbar">
      <button class="burger" data-act="menu" aria-label="Open menu" aria-controls="sidebar" aria-expanded="${document.body.classList.contains("menu-open")}"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3.5 6h13M3.5 10h13M3.5 14h13"/></svg></button>
      <div class="crumbs">${crumbs.map((c, i) => (i < crumbs.length - 1
        ? `<a href="${c[1]}">${esc(c[0])}</a><span class="sep">/</span>`
        : `<span class="here">${esc(c[0])}</span>`)).join("")}</div>
      <div class="spacer"></div>

      <span class="demo-tag">Demo data</span>
      <button class="btn btn-primary connect-btn po" data-act="connect" aria-haspopup="dialog" title="Let Claude, ChatGPT or Copilot read what Barry knows about how this company works">${icon("plug")} Connect AI tools <span class="pulse" title="Live"></span></button>
    </header>`;
  }

  /* ── Pages ─────────────────────────────────────────── */
  const pages = {};

  const HOME_ORB = (tone, size, live = true) => `<span class="barry-orb" data-orb${live ? ' data-orb-state="live"' : ""} data-orb-tone="${tone}" style="width:${size}px"></span>`;

  /* Home is a chat, the same as the Barry app's Chat screen: one question, one box, a tray of
   * quick questions and "Picked for you" built from this workspace. Ember (ember-chat.js) answers. */
  let pickOff = 0;
  function homePicks() {
    const W = window.BARRY_WS, has = (k) => !W || W.has(k), T = window.BARRY_TASKS, B = window.BARRY_BILLING, out = [];
    const live = D.org.seatsLive, seats = D.org.seats;
    if (has("m") && live < seats) out.push({ ic: "download", t: "Finish rolling out Barry Monitor", s: `${fmt(seats - live)} laptops still to go`, q: "Which laptops are not deployed yet?" });
    if (has("s") && secOpen()) out.push({ ic: "shield", t: "Review open Shield alerts", s: `${secOpen()} waiting for a decision`, q: "Review our security feed" });
    if (T && T.openCount()) out.push({ ic: "check", t: "Chase open tasks", s: `${T.openCount()} waiting on your people`, q: "Show open tasks" });
    if (has("m")) out.push({ ic: "spark", t: "What can AI take first?", s: state.bpGenerated ? `${fmt(Math.round(N.ready()))} h/wk could go to AI` : `Blueprint is learning · day ${D.org.pilotDay} of ${D.org.pilotDays}`, q: "What can AI take first?" });
    out.push({ ic: "doc", t: "Write a summary for leadership", s: "A one-page document you can share", q: "Summary for leadership" });
    if (has("m")) out.push({ ic: "clock", t: "Chart where the week goes", s: "Hours by team, as a chart", q: "Chart where the week goes" });
    if (B) { try { const u = B.usage(), pl = B.planNow(); if (pl.extra && !pl.byok) out.push({ ic: "coins", t: "How is AI usage tracking?", s: `${window.BARRY_PLANS.money(u.extraUsed, 0)} of ${window.BARRY_PLANS.money(pl.cap, 0)} extra usage this month`, q: "Show billing" }); } catch (e) {} }
    return out;
  }
  function homePickCards() {
    const all = homePicks(), n = all.length, start = n ? (pickOff * 3) % n : 0;
    const show = n <= 3 ? all : [0, 1, 2].map((k) => all[(start + k) % n]);
    return show.map((p) => `<button type="button" class="hx-pick hm-sug" data-ember-ask="${esc(p.q)}"><span class="hx-pick-top"><span class="hx-pick-ic">${icon(p.ic, 16)}</span><span class="hx-try">Try</span></span><b>${esc(p.t)}</b><small>${esc(p.s)}</small></button>`).join("");
  }
  document.addEventListener("click", (ev) => {
    const r = ev.target.closest && ev.target.closest("#hx-refresh"); if (!r) return;
    pickOff++; const g = $("#hx-picks"); if (g) { g.innerHTML = homePickCards(); g.classList.remove("swap"); void g.offsetWidth; g.classList.add("swap"); }
  });

  pages.home = () => {
    const u = isClient() ? D.clientUser : D.partnerUser;
    const W = window.BARRY_WS, has = (k) => !W || W.has(k), emberOff = isClient() && W && W.ws().portal && W.ws().portal.sections.ember === false;
    const top = `<header class="topbar hm-topbar"><button class="burger" data-act="menu" aria-label="Open menu" aria-controls="sidebar" aria-expanded="${document.body.classList.contains("menu-open")}"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3.5 6h13M3.5 10h13M3.5 14h13"/></svg></button></header>`;
    if (emberOff) return `${top}<div class="page hm hx2"><section class="hx2-main"><h1>Hi ${esc(u.name.split(" ")[0])}</h1><p class="hx2-off">Barry Ember is turned off for this workspace.</p></section></div>`;
    // Barry Core (no Barry app): headless analytics, so Home points to MCP and the rollout instead of Ember.
    if (W && !W.isAll() && has("monitor") && !has("app")) {
      const Su = window.BARRY_SETUP ? window.BARRY_SETUP.parts() : {};
      return `${top}<div class="page hm hx2"><section class="hx2-main core-home">
        <span class="eyebrow">Barry Core</span><h1>Your analytics, in the AI tools you already use</h1>
        <p class="hx2-off">Barry Monitor runs headless on every laptop. Ask about ${esc(D.org.name)} from Claude, ChatGPT or Copilot over MCP. The Barry app, Barry Ember, Blueprint and Process Intelligence come with Barry Plus.</p>
        <div class="core-acts"><button class="btn btn-primary" data-act="connect">${icon("plug", 15)} Connect AI tools</button><a class="btn" href="#/plan/services">Add the Barry app</a></div>
        <div class="core-cards">${Su.monitor || ""}</div>
      </section></div>`;
    }
    return `${top}
    <div class="page hm hx2">
      <section class="hx2-main">
        <h1>What should we work on?</h1>
        <div class="hm-box hx2-box" id="hm-box">
          <form class="hm-ask hx2-ask" id="hm-ask" autocomplete="off">
            <textarea id="hm-in" rows="2" placeholder="Ask Barry anything about ${esc(D.org.name)}" aria-label="Ask Barry Ember"></textarea>
            <div class="hx2-bar">
              <span class="hx2-scope" title="Ember answers from this workspace's data, with names hidden">${window.BARRY_LOGO && window.BARRY_LOGO.url() ? `<img class="hx2-logo" src="${window.BARRY_LOGO.url()}" alt="">` : ""}${has("m") ? "" : icon("plug", 14)}${esc(D.org.name)} workspace</span>
              <span class="hx2-grow"></span>
              <button type="button" class="hx2-model" data-ember-model aria-haspopup="menu" title="Change model"><span class="hx2-orb">${HOME_ORB("barry", 18)}</span><span class="mdl-n">${window.BARRY_EMBER && window.BARRY_EMBER.modelLabel ? window.BARRY_EMBER.modelLabel() : "Barry Ember"}</span>${icon("down", 13)}</button>
              <button class="hm-send" type="submit" aria-label="Ask">${icon("arrow", 16)}</button>
            </div>
          </form>
        </div>
        <div class="hx2-picks">
          <div class="hx2-ph">${icon("spark", 16)}<b>Picked for you</b><span>Based on ${esc(D.org.name)}'s workspace</span><span class="hx2-grow"></span><button type="button" class="hx2-refresh" id="hx-refresh" aria-label="New suggestions" title="New suggestions"><svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M16 10a6 6 0 1 1-1.76-4.24"/><path d="M16.5 3.5v3.5H13"/></svg></button></div>
          <div class="hx2-grid" id="hx-picks">${homePickCards()}</div>
        </div>
      </section>
    </div>`;
  };

  /* One source for every headline number. Each figure only appears once its step has happened. */
  const N = {
    observed: () => D.blueprint.observed,
    ready: () => D.blueprint.ready,
    mapped: () => autoCeil(),
    forecast: () => fcProcs().reduce((a, p) => a + fcHours(p), 0),
    liveHours: () => D.crews.reduce((a, c) => a + c.members.filter(memberLive).reduce((s, m) => s + m.hours, 0), 0)
  };
  const hrs = (h) => `${fmt(Math.round(h))}<small> h/wk</small>`;
  function valueChain() {
    const B = D.blueprint, eurY = (h) => eurK(Math.round(h * B.weeks * B.hourCost));
    const steps = [
      ["Work observed", N.observed(), "Every hour Barry Monitor saw last week, across all teams", true, "#/teams"],
      ["Could go to AI", N.ready(), "Work that follows rules or patterns, from the Blueprint", state.bpGenerated, "#/blueprint"],
      ["In mapped processes", N.mapped(), "The part inside the processes mapped so far", state.piGenerated, "#/process"],
      ["Forecast from agents", N.forecast(), "What agents are expected to take, from simulation results", state.agGenerated, "#/forecast"],
      ["Back today", N.liveHours(), "What live agents gave back last week", liveAgents() > 0, "#/agents"]];
    return `<div class="vchain">${steps.map(([l, h, d, on, href]) => `<a class="vc${on ? "" : " off"}" href="${href}">
      <span class="eyebrow">${l}</span><b class="num">${on ? hrs(h) : "—"}</b><small>${on && (l === "Forecast from agents" || l === "Back today") ? `${eurY(h)} a year · ${d}` : d}</small></a>`).join(`<span class="vc-arrow">${icon("arrow", 16)}</span>`)}</div>`;
  }
  const PROD_STATE = {
    monitor: () => state.piGenerated ? ["active", "Active", [hrs(N.mapped()), "in mapped processes"]] : state.bpGenerated ? ["active", "Active", [hrs(N.ready()), "could go to AI"]] : ["building", "Learning", [`${D.org.pilotDay} / ${D.org.pilotDays}`, "days of data"]],
    rl: () => liveAgents() ? ["active", "Active", [String(liveAgents()), `agents at work · ${hrs(N.liveHours())} back`]] : state.agGenerated ? ["new", "Ready to go live", [String(provenAgents()), "agents proven"]] : state.envGenerated ? ["building", "Testing", [String(crewMembers()), "agents practising"]] : ["draft", "Opens at step 3", [state.piGenerated ? String(crewMembers()) : "—", state.piGenerated ? "agents drafted" : "agents drafted at step 2"]],
    shield: () => ["active", "Active", [String(secOpen()), `open alert${secOpen() === 1 ? "" : "s"} · ${D.security.tools.length} AI tools found`]]
  };
  const PROD_INFO = {
    monitor: { href: "#/blueprint", cta: "Open Blueprint", img: "assets/img/pkg-intelligence.jpg",
      items: ["Where the hours go, by team and app", "Which work AI can take, and what it is worth", "Each process mapped from real work"] },
    rl: { href: "#/agents", cta: "Open agents", img: "assets/img/pkg-automation.jpg",
      items: ["A safe copy of each process to test agents on", "Agents compared with your best people", "Approvals wherever people use judgement"] },
    shield: { href: "#/security", cta: "Open Shield", img: "assets/img/pkg-security.jpg",
      items: ["Company data going into personal AI accounts", "AI tools and apps with access to company data", "Your AI policy, checked every hour"] }
  };
  function prodCard(k) {
    const P = PRODUCTS[k], I = PROD_INFO[k], [pk, pl, m] = PROD_STATE[k]();
    return `<article class="card pkg">
      <div class="pkg-img" style="background-image:url('${I.img}')">${pill(pk, pl)}</div>
      <div class="pkg-body">
        <div class="pkg-kicker">${mod(P.glyph)}<span class="eyebrow">${k === "shield" ? "Installs on its own" : k === "rl" ? "Steps 3 and 4" : "Steps 1 and 2"}</span></div>
        <h3>${P.name}</h3>
        <p>${P.line}.</p>
        <ul>${I.items.map((i) => `<li>${icon("check", 14)}<span>${esc(i)}</span></li>`).join("")}</ul>
        <div class="pkg-foot"><span class="metric"><b>${m[0]}</b> ${m[1]}</span><a class="btn btn-sm" href="${I.href}">${I.cta} ${icon("arrow", 14)}</a></div>
      </div>
    </article>`;
  }

  function envTable(list, compact) {
    return `<table class="table"><thead><tr>
      <th>Simulation</th><th>Status</th>${compact ? "" : "<th>App copies</th>"}<th class="right">Tasks</th><th>Verified</th>${compact ? "" : "<th>Last build</th>"}
    </tr></thead><tbody>${list.map((e) => `
      <tr class="clickable" data-href="#/environments/${e.id}" tabindex="0">
        <td><div class="env-name"><span class="env-cube">${icon("cube", 16)}</span><span><b>${e.id}</b><small>${e.title} · ${e.version}</small></span></div></td>
        <td>${pill(e.status, e.status === "building" ? `Building ${e.progress}%` : null)}</td>
        ${compact ? "" : `<td>${e.apps.map((a) => appChip(a[0])).join("")}</td>`}
        <td class="right num">${e.tasks}</td>
        <td>${meter(Math.round((e.verified / e.tasks) * 100))}</td>
        ${compact ? "" : `<td class="muted">${e.built}</td>`}
      </tr>`).join("")}</tbody></table>`;
  }

  /* Blueprint ───────────────────────────────────────── */
  /* Generate experience ───────────────────────────────── */
  // For customer demos: Blueprint and Process Intelligence start empty while Barry Monitor
  // "listens" (live activity lanes fed by incoming events). Generate runs an animated build, then
  // the full page is revealed with staggered motion. Replay resets it.
  const GEN = {
    bp: { key: "bpGenerated", label: "Blueprint", href: "#/blueprint", btn: "Build the Blueprint",
      title: "Barry Monitor is learning how Acme works",
      body: "Barry Monitor records which apps people use, in what order and for how long. It never records what they type or see. When there is enough data, build the Blueprint: how your company turns work into revenue, what holds it back, and where AI will raise output per person.",
      steps: ["Reading 2.4M events from 412 laptops", "Joining desktop time to tickets, invoices and orders", "Profiling every task on six dimensions", "Setting a hand-over rung and its ceiling for each task", "Grading the evidence behind every figure"],
      ghosts: ["What your work is worth", "Where the hours go", "AI plan", "Results"] },
    pi: { key: "piGenerated", label: "Process Intelligence", href: "#/process", btn: "Map the processes",
      title: "Barry Monitor is finding your processes",
      body: "Each click and app switch is recorded without names. Map the processes to join those events into whole pieces of work: the usual path, every exception, the documents and systems involved, and the hours behind each one.",
      steps: ["Joining events into whole pieces of work", "Finding each process and its exceptions", "Listing the systems, roles and documents each one touches", "Counting the people and hours behind each one", "Ranking by hours you can get back"],
      ghosts: ["All processes", "Process maps", "What each process touches", "Who does the work"] },
    env: { key: "envGenerated", label: "Simulation", href: "#/environments", btn: "Build the simulation", gen: "your simulation",
      eyebrow: "ready to build", ready: "Ready · built from the processes you approved",
      title: "Build a safe copy of your approved processes",
      body: "Barry RL copies each process you approved into a simulation: look-alike versions of the apps your people use, practice tasks taken from real work, and checks that say what a good result looks like. Agents practise here. Nothing touches your real systems.",
      steps: ["Turning approved processes into practice tasks", "Building look-alike versions of the apps", "Writing checks from real outcomes", "Loading your knowledge base", "Recording how your best people score"],
      ghosts: ["Team simulations", "Process copies", "Practice tasks and checks", "Versions"] },
    ag: { key: "agGenerated", label: "Agents", href: "#/agents", btn: "Train and test the agents", gen: "agents and the forecast",
      eyebrow: "ready to train", ready: "Ready · simulation approved",
      title: "Train agents and forecast what they will do",
      body: "Barry RL drafts an agent for each repeated piece of work, trains it in the simulation, and grades it against your best people. Dry runs in your real systems, where nothing is sent, check the forecast before anything goes live.",
      steps: ["Drafting agents from the paths your best people take", "Practising in the simulation", "Grading each agent against your best people", "Dry runs in your real systems, nothing sent", "Forecasting the go-live"],
      ghosts: ["Agents", "Test results", "Go-live plan"] }
  };
  const genState = { events: 2318442, flows: 131, apps: 21, building: false };
  let tickTimer = null, waveRAF = null, waveBump = () => {}, wave = { energy: 0.2, mode: "listen", progress: 0, t: 0 };

  function listenView(kind) {
    const g = GEN[kind];
    return `${topbar([["Home", "#/home"], [g.label]])}
    <div class="page bx">
      <div class="page-head"><div>
        <span class="eyebrow">${g.label} · ${g.eyebrow || "collecting"}</span>
        <h1 id="gen-title">${g.title}</h1>
        <p>${g.body}</p>
      </div><div class="actions"><button class="btn btn-coral" id="gen-btn" data-act="generate" data-kind="${kind}">${icon("spark")} ${g.btn}${buildCost(kind)}</button></div></div>

      <div class="listen card" id="listen">
        <div class="listen-top">
          <span class="listen-state" id="listen-state"><span class="live-dot"></span> ${g.ready || `Learning · ${D.org.seatsLive} laptops`}</span>
          <span class="mono muted" id="listen-sub">Barry Monitor v2.4.1 · app and timing data only, no content</span>
        </div>
        <canvas id="waves" aria-hidden="true"></canvas>
        <div class="listen-build" id="listen-build" hidden>
          <div class="lb-head"><b id="lb-step">Starting</b><span class="mono" id="lb-pct">0%</span></div>
          <div class="lb-track"><span id="lb-bar"></span></div>
          <ol class="lb-steps">${g.steps.map((s, i) => `<li data-gs="${i}"><i></i>${esc(s)}</li>`).join("")}</ol>
        </div>
        <div class="listen-stats">
          <div><span class="eyebrow">Events collected</span><b class="num" id="ls-events">${fmt(genState.events)}</b></div>
          <div><span class="eyebrow">Apps seen</span><b class="num" id="ls-apps">${genState.apps}</b></div>
          <div><span class="eyebrow">Workflows detected</span><b class="num" id="ls-flows">${genState.flows}</b></div>
          <div><span class="eyebrow">Days of data</span><b class="num">${D.org.pilotDay}<small> / ${D.org.pilotDays}</small></b></div>
          <div><span class="eyebrow">Data so far</span><div class="signal"><span style="width:88%"></span></div><small class="muted">Enough to build</small></div>
        </div>
      </div>

      <section class="section grid g-main-side">
        <div>
          <div class="section-head"><h2>What you will get</h2><p>Filled in from real work when you build it</p></div>
          <div class="bx-list">${g.ghosts.map((t, i) => `<div class="bx-ghost"><span class="bx-gi">${icon(["coins", "clock", "spark", "flag"][i] || "doc", 15)}</span><div><b>${t}</b><i></i></div><span class="bx-soon">After the build</span></div>`).join("")}</div>
        </div>
        <div>
          <div class="section-head"><h2>Arriving now</h2><p><span class="live-dot"></span>&nbsp; without names</p></div>
          <div class="feed bx-list" id="listen-feed"></div>
        </div>
      </section>
    </div>`;
  }

  function startWaves() {
    stopWaves();
    const c = $("#waves"); if (!c) return;
    const ctx = c.getContext("2d"), dpr = window.devicePixelRatio || 1;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // One lane per app Barry sees; events arrive at "now" (right) and drift left as a timeline.
    const LANES = [["Zendesk", "zendesk"], ["Salesforce", "salesforce"], ["HubSpot", "hubspot"], ["SAP", "sap"], ["Excel", "excel"], ["Okta", "okta"]];
    const imgs = LANES.map(([, f]) => { const im = new Image(); im.src = `assets/logos/${f}.svg`; return im; });
    const CORAL = [251, 91, 78];
    // Canvas colours follow the Light / Dark / Auto setting (light keeps the original values).
    const darkMQ = window.matchMedia("(prefers-color-scheme: dark)");
    const LIGHT_INK = { old: [222, 214, 203], grid: "rgba(34,31,29,.06)", lane: "rgba(34,31,29,.07)", tick: "#A79D92", name: "#5F5850", now: "#3F3C99", nowRGB: "63,60,153", done: "#2F6249", doneDot: "#3E7C4F" };
    const DARK_INK = { old: [70, 65, 60], grid: "rgba(244,241,237,.08)", lane: "rgba(244,241,237,.09)", tick: "#7B736B", name: "#B7AFA7", now: "#A3A1F0", nowRGB: "163,161,240", done: "#5DBB7E", doneDot: "#5DBB7E" };
    const inkNow = () => { const t = document.documentElement.dataset.theme; return t === "dark" || (t === "auto" && darkMQ.matches) ? DARK_INK : LIGHT_INK; };
    let K = inkNow(), OLD = K.old;
    const SPEED = 22; // px per second
    let W = 0, H = 0, GUT = 132, nowX = 0, top = 16, rowH = 34;
    const size = () => {
      const r = c.getBoundingClientRect(); W = r.width; H = r.height;
      c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      GUT = W < 560 ? 36 : 132; nowX = W - (W < 560 ? 16 : 40);
      rowH = (H - top - 28) / LANES.length;
    };
    size();
    const pills = [], links = [], rings = [];
    let speed = SPEED, last = performance.now();
    const laneY = (i) => top + i * rowH + rowH / 2;
    const add = (lane, age = 0, hot = false) => pills.push({ lane, age, w: 8 + Math.random() * 30, hot });
    // Seed the past so the timeline is never empty
    const span = () => (nowX - GUT) / SPEED;
    LANES.forEach((_, i) => { for (let a = Math.random() * 2; a < span(); a += 1.4 + Math.random() * 4.5) add(i, a); });
    wave = { mode: "listen", progress: 0, size };
    waveBump = (arg) => {
      if (typeof arg === "string") { // a real feed event: light up that app's lane
        let i = LANES.findIndex(([n]) => n === arg); if (i < 0) i = Math.floor(Math.random() * LANES.length);
        add(i, 0, true); rings.push({ lane: i, life: 1 }); return;
      }
      if (wave.mode !== "build") return;
      // stitching: join an event to the nearest event on the next app lane
      const a = pills[Math.floor(Math.random() * pills.length)]; if (!a || a.lane >= LANES.length - 1) return;
      const ax = nowX - a.age * SPEED;
      let best = null, bd = 140;
      for (const p of pills) if (p.lane === a.lane + 1) { const d = Math.abs(nowX - p.age * SPEED - ax); if (d < bd) { bd = d; best = p; } }
      if (best) links.push({ a, b: best, life: 0 });
    };
    const col = (p) => {
      const build = wave.mode !== "listen";
      const t = build ? Math.max(0, 1 - wave.progress * 1.4) * Math.min(1, p.age / 9) : Math.min(1, p.age / 9);
      const m = CORAL.map((v, k) => Math.round(v + (OLD[k] - v) * t));
      return `rgb(${m[0]},${m[1]},${m[2]})`;
    };
    const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); };
    const draw = (now) => {
      const dt = Math.min(0.05, ((now || performance.now()) - last) / 1000); last = now || performance.now();
      const build = wave.mode === "build", done = wave.mode === "done";
      speed = done ? 0 : build ? SPEED * (1 - wave.progress * 0.85) : SPEED;
      const step = reduce ? 0 : dt * speed / SPEED;
      ctx.clearRect(0, 0, W, H);
      K = inkNow(); OLD = K.old;
      // time grid every 30 s
      ctx.strokeStyle = K.grid; ctx.lineWidth = 1; ctx.fillStyle = K.tick; ctx.font = "500 10px 'JetBrains Mono', ui-monospace, monospace"; ctx.textAlign = "center";
      for (let s = 0; nowX - s * SPEED > GUT; s += 30) {
        const x = Math.round(nowX - s * SPEED) + .5;
        if (s) { ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(x, top - 6); ctx.lineTo(x, H - 24); ctx.stroke(); ctx.setLineDash([]); }
        ctx.fillText(s ? `−${s}s` : "now", x, H - 8);
      }
      // lanes
      LANES.forEach(([name], i) => {
        const y = laneY(i);
        ctx.strokeStyle = K.lane; ctx.beginPath(); ctx.moveTo(GUT, Math.round(y) + .5); ctx.lineTo(nowX, Math.round(y) + .5); ctx.stroke();
        const im = imgs[i]; if (im.complete && im.naturalWidth) ctx.drawImage(im, 4, y - 8, 16, 16);
        if (GUT > 60) { ctx.fillStyle = K.name; ctx.font = "500 12.5px 'Instrument Sans', system-ui, sans-serif"; ctx.textAlign = "left"; ctx.fillText(name, 28, y + 4.5); }
      });
      // links (build): coral threads stitching events into cases
      for (const l of links) {
        l.life = Math.min(1, l.life + dt * 2.4);
        const x1 = nowX - l.a.age * SPEED + l.a.w / 2, y1 = laneY(l.a.lane), x2 = nowX - l.b.age * SPEED + l.b.w / 2, y2 = laneY(l.b.lane);
        if (Math.max(x1, x2) < GUT) continue;
        ctx.strokeStyle = `rgba(232,65,47,${(0.55 * l.life).toFixed(3)})`; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.bezierCurveTo(x1, (y1 + y2) / 2, x2, (y1 + y2) / 2, x2, y2); ctx.stroke();
      }
      // events
      for (let k = pills.length - 1; k >= 0; k--) {
        const p = pills[k]; p.age += step;
        const x = nowX - p.age * SPEED, w = Math.min(p.w, nowX - x + 0.01);
        if (x + w < GUT) { pills.splice(k, 1); continue; }
        const x0 = Math.max(GUT, x), w0 = Math.max(2, w - (x0 - x));
        ctx.fillStyle = col(p); rr(x0, laneY(p.lane) - 4, w0, 8, 4); ctx.fill();
      }
      // arrival rings on real feed events
      for (let k = rings.length - 1; k >= 0; k--) {
        const r = rings[k]; r.life -= dt * 1.6; if (r.life <= 0) { rings.splice(k, 1); continue; }
        ctx.strokeStyle = `rgba(232,65,47,${(r.life * 0.6).toFixed(3)})`; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(nowX, laneY(r.lane), 5 + (1 - r.life) * 12, 0, Math.PI * 2); ctx.stroke();
      }
      // now line
      ctx.strokeStyle = done ? K.done : K.now; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(nowX, top - 8); ctx.lineTo(nowX, H - 24); ctx.stroke();
      const pulse = reduce || done ? 1 : 0.6 + 0.4 * Math.sin((now || 0) / 260);
      ctx.fillStyle = done ? K.doneDot : `rgba(${K.nowRGB},${pulse.toFixed(3)})`; ctx.beginPath(); ctx.arc(nowX, top - 8, 3.5, 0, Math.PI * 2); ctx.fill();
      // ambient activity between feed events
      if (!build && !done && !reduce) LANES.forEach((_, i) => { if (Math.random() < dt * (0.35 + i * 0.05)) add(i); });
      waveRAF = requestAnimationFrame(draw);
    };
    imgs.forEach((im) => { im.onload = () => {}; });
    draw();
    window.addEventListener("resize", size);
    // live ticker: each event lands on its app's lane and bumps the counters
    let i = 0;
    const feed = $("#listen-feed");
    const push = () => {
      const t = D.feedTemplates[i++ % D.feedTemplates.length];
      if (feed) { feed.insertAdjacentHTML("afterbegin", feedRow(t)); while (feed.children.length > 7) feed.lastElementChild.remove(); }
      genState.events += 37 + Math.floor(Math.random() * 120);
      if (Math.random() < 0.08) genState.flows++;
      if (Math.random() < 0.02) genState.apps++;
      const set = (id, v) => { const el = $(id); if (el) el.textContent = fmt(v); };
      set("#ls-events", genState.events); set("#ls-flows", genState.flows); set("#ls-apps", genState.apps);
      waveBump(t.app);
    };
    for (let k = 0; k < 6; k++) push();
    tickTimer = setInterval(() => { if (!document.hidden) push(); }, 900);
  }
  function stopWaves() {
    if (waveRAF) cancelAnimationFrame(waveRAF); waveRAF = null;
    if (tickTimer) clearInterval(tickTimer); tickTimer = null;
    if (wave.size) window.removeEventListener("resize", wave.size);
  }

  const buildCount = (kind) => kind === "env" ? D.environments.length : kind === "ag" ? D.agents.length : 1;
  const buildCost = () => ""; // building no longer costs credits (AI use is included in each seat)
  function runGenerate(kind) {
    const g = GEN[kind]; if (genState.building) return;
    const built = buildCount(kind);
    if (!charge(`${kind}.generate`, { qty: built, note: built > 1 ? `${built} ${kind === "env" ? "simulation copies" : "agents"}` : g.label })) return;
    genState.building = true;
    $("#gen-btn").disabled = true;
    $("#gen-btn").innerHTML = `<span class="spin"></span> Building`;
    $("#gen-title").textContent = `Building ${g.gen || (kind === "bp" ? "the Blueprint" : "the process maps")}`;
    $("#listen-state").innerHTML = `<span class="spin"></span> Building from ${fmt(genState.events)} events`;
    $("#listen").classList.add("building");
    $("#listen-build").hidden = false;
    wave.mode = "build";
    clearInterval(tickTimer);
    tickTimer = setInterval(() => waveBump(0.35), 160);
    const total = 6200, t0 = performance.now(), n = g.steps.length;
    const step = () => {
      const p = Math.min(1, (performance.now() - t0) / total), cur = Math.min(n - 1, Math.floor(p * n));
      wave.progress = p;
      $("#lb-bar").style.width = (p * 100).toFixed(1) + "%";
      $("#lb-pct").textContent = Math.round(p * 100) + "%";
      $("#lb-step").textContent = p < 1 ? g.steps[cur] : "Done";
      $$("[data-gs]").forEach((li) => { const k = +li.dataset.gs; li.className = k < cur || p >= 1 ? "done" : k === cur ? "now" : ""; });
      if (p < 1) { requestAnimationFrame(step); return; }
      wave.mode = "done"; clearInterval(tickTimer);
      $("#listen").classList.add("finished");
      setTimeout(() => {
        state[g.key] = true; state.reveal = true; genState.building = false; save();
        toast(`${g.label} is ready. Review it, then approve it to open the next step`);
        if (location.hash.startsWith(g.href)) route(); else location.hash = g.href;
      }, 650);
    };
    requestAnimationFrame(step);
  }

  function replayGenerate(kind) { resetFrom(STEPS.findIndex((s) => s.gen === GEN[kind].key)); route(); }

  // Reveal: sections rise in one after another, numbers count up, bars grow.
  function revealPage() {
    const page = $("#main .page"); if (!page) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    page.classList.add("revealing");
    let d = 0;
    const stagger = (el, step) => { el.style.animationDelay = `${d}ms`; el.classList.add("rv-in"); d += step; };
    [...page.children].forEach((el) => {
      const kids = el.matches(".grid, .phases, .fc-steps") ? [...el.children] : null;
      if (kids && kids.length > 1) kids.forEach((k) => stagger(k, 70)); else stagger(el, 110);
      el.querySelectorAll("tbody tr").forEach((tr, i) => { if (i < 16) { tr.style.animationDelay = `${d + i * 45}ms`; tr.classList.add("rv-row"); } });
    });
    page.querySelectorAll(".kpi .v").forEach((v) => countUp(v));
    setTimeout(() => page.classList.remove("revealing"), d + 1400);
  }
  function countUp(el) {
    const node = [...el.childNodes].find((n) => n.nodeType === 3 && /\d/.test(n.textContent)); if (!node) return;
    const raw = node.textContent, m = raw.match(/[\d,.]+/); if (!m) return;
    const target = parseFloat(m[0].replace(/,/g, "")), dec = (m[0].split(".")[1] || "").length, t0 = performance.now(), dur = 1100;
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / dur), e = 1 - Math.pow(1 - p, 3), v = target * e;
      node.textContent = raw.replace(m[0], dec ? v.toFixed(dec) : fmt(Math.round(v)));
      if (p < 1) requestAnimationFrame(tick);
    };
    tick();
  }

  /* Blueprint ─────────────────────────────────────────── */
  // Built on the Work ledger (research/framework-panel-50/FRAMEWORK-v1.0.md): vital signs with evidence grades,
  // a profile of every task, a hand-over rung per stage with ceilings and gates, and value with a track record.
  // There is no company-wide AI posture: risk sets the ceiling for each task.
  // Six views that read in order: the story first, then the detail behind each chapter.
  const BP_TABS = [["summary", "Summary"], ["budget", "Costs and financials"], ["time", "Teams and time"], ["processes", "Processes"], ["ai", "AI plan"], ["results", "Results"], ["data", "Data and confidence"], ["graph", "Agent map", true]];
  const BP_OLD = { overview: "summary", work: "time", focus: "time", capacity: "time", tools: "time", current: "time", flow: "processes",
    profile: "ai", ladder: "ai", recommendations: "ai", value: "results", roadmap: "results", method: "data", how: "data" };
  const actBack = (a) => window.BARRY_BP.capH(a); // capacity hours at a task's target rungs
  const eur = (h) => Math.round(h * D.blueprint.weeks * D.blueprint.hourCost);
  const eurK = (v) => (v >= 1e6 ? `€${(v / 1e6).toFixed(2)}M` : `€${Math.round(v / 1000)}k`);

  pages.blueprint = (tab) => {
    if (!state.bpGenerated) return listenView("bp");
    tab = BP_OLD[tab] || tab;
    tab = BP_TABS.some((t) => t[0] === tab && !(t[2] && isClient())) ? tab : "summary";
    const BP = window.BARRY_BP;
    return `${topbar([["Home", "#/home"], ["Blueprint"]])}
    <div class="page">
      <div class="page-head"><div>
        <span class="eyebrow">Barry Monitor · step 1</span>
        <h1>Blueprint</h1>
        <p>How ${esc(D.org.name)} turns work into revenue, what holds it back, and where AI will raise output per person. Built from ${D.org.pilotDay} days of observed work and measured against a baseline locked before anything changed.</p>
        <div class="bpx-meta">${BP.meta().map(([k, v]) => `<span>${k} <b>${v}</b></span>`).join("")}</div>
      </div><div class="actions"><button class="btn btn-ghost" data-act="replay" data-kind="bp" title="Show the build again from the start">${icon("back")} Replay</button><button class="btn btn-primary" data-act="toast" data-msg="Board report exported as a PDF with your logo (demo)">${icon("download")} Export board report</button></div></div>

      <nav class="bpx-tabs" role="tablist" aria-label="Blueprint views">${BP_TABS.map(([k, l, po]) => `<button role="tab" aria-selected="${k === tab}" class="${k === tab ? "on" : ""}${po ? " po" : ""}" data-href="#/blueprint/${k}">${l}</button>`).join("")}</nav>
      ${bpTabs[tab]()}
    </div>`;
  };

  const bpTabs = {
    summary: () => window.BARRY_BP.tabs.summary(),
    budget: () => (window.BARRY_PAY ? window.BARRY_PAY.tab() : ""), // budget.js: HR costs, cost and price per hour by department, company financials
    time: () => window.BARRY_BP.tabs.time(),
    processes: () => window.BARRY_BP.tabs.processes(),
    ai: () => window.BARRY_BP.tabs.ai(),
    results: () => window.BARRY_BP.tabs.results(),
    graph: () => window.BARRY_BP.tabs.graph(),
    data: () => `${window.BARRY_BP.tabs.data()}<section class="section"><div class="section-head"><h2>How it's built</h2><p>From observed work to simulations agents practise in</p></div>${bpTabs.how()}</section>`,
    how: () => {
      const a = D.processMap.aop;
      return `<div class="stage-cards">${D.stages.map((s) => `
        <div class="stage-card ${s.state === "active" ? "bracketed" : ""}">${s.state === "active" ? '<span class="br-b"></span>' : ""}
          <div class="head">${mod(s.icon)}<span class="eyebrow">${s.n}</span><span style="margin-left:auto">${s.state === "done" ? pill("live", "Done") : s.state === "active" ? pill("building", "In progress") : pill("draft", "Next")}</span></div>
          <h4>${s.title}</h4>
          <p>${esc(s.body)}</p>
          <div class="out">${esc(s.out)}</div>
        </div>`).join("")}</div>

      <section class="section">
        <div class="section-head"><h2>From observed runs to a playbook</h2><p>${a.id} · built from ${a.runs} runs a week by ${a.people} people</p></div>
        <div class="grid g-3">
          <div class="card card-pad">
            <span class="eyebrow">Decision logic</span>
            <ul style="margin:12px 0 0;padding-left:18px;display:grid;gap:8px;color:var(--ink-700)">${a.logic.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
          </div>
          <div class="card card-pad">
            <span class="eyebrow">Exception handling</span>
            <div style="display:grid;gap:12px;margin-top:14px">${a.exceptions.map((e) => `
              <div><div style="display:flex;justify-content:space-between;font-size:13.5px"><span>${esc(e[0])}</span><span class="mono muted">${e[1]} of runs</span></div>
              <div class="bar-meter" style="margin-top:6px"><div class="track"><span style="width:${parseInt(e[1], 10)}%"></span></div></div></div>`).join("")}
            </div>
          </div>
          <div class="card card-pad">
            <span class="eyebrow">Best execution path</span>
            <p class="mono" style="margin:14px 0 10px;font-size:13px;line-height:1.7">${esc(a.ideal)}</p>
            <p class="muted" style="margin:0">${esc(a.saved)}. Taken from ${a.supers} experts' observed runs, not from a workshop.</p>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2>What goes into a simulation</h2><p>The central knowledge base is pushed into every environment Barry builds</p></div>
        ${anatomy(D.environments[0])}
      </section>`;
    }
  };

  function anatomy(e) {
    return `<div class="anatomy">
      <div class="col">
        <span class="eyebrow">Knowledge base</span><h4>Central and versioned</h4>
        <ul>${D.knowledge.map((k) => `<li>${icon(k.ico, 15)} ${k.name}<span class="k">${k.count}</span></li>`).join("")}</ul>
      </div>
      <div class="arrow">${icon("arrow", 22)}</div>
      <div class="col core bracketed"><span class="br-b"></span>
        <span class="eyebrow">simulation · ${e.id}</span><h4>Your apps, as safe copies</h4>
        <div class="sim-apps">${e.apps.map((a) => `<div class="sim-app">${logoFor(a[0], a[2], a[1])}${esc(a[0])}</div>`).join("")}</div>
        <ul>
          <li>${icon("ticket", 15)} Tasks from observed runs <span class="k">${e.tasks}</span></li>
          <li>${icon("check", 15)} Checks based on real outcomes <span class="k">${e.verified} passing</span></li>
          <li>${icon("shield", 15)} Approvals and limits <span class="k">12 rules</span></li>
        </ul>
      </div>
      <div class="arrow">${icon("arrow", 22)}</div>
      <div class="col">
        <span class="eyebrow">Agents</span><h4>Connect and run</h4>
        <ul>
          <li>${icon("agent", 15)} Practise and get tested inside the simulation</li>
          <li>${icon("plug", 15)} Works with Claude, ChatGPT and Copilot</li>
          <li>${icon("shield", 15)} Approvals and limits set in settings, not code</li>
          <li>${icon("spark", 15)} Improves as Barry Monitor keeps observing</li>
        </ul>
        <button class="btn btn-sm po" data-act="connect" data-scope="${e.id}" style="margin-top:14px">${icon("plug", 14)} Use in your AI tools</button>
      </div>
    </div>`;
  }

  /* Process Intelligence ─────────────────────────────── */
  // Every analysed process has: a process map, a knowledge map, the employee data it was
  // built from, and its own simulation, which links into a team simulation.
  const procHours = (p) => (p.runs * p.avg) / 60;
  const procBack = (p) => procHours(p) * (p.auto / 100);
  const kmCount = (p) => (p.km ? Object.values(p.km).reduce((a, l) => a + l.length, 0) : 0);
  const procById = (id) => D.processes.find((p) => p.id === id);
  const procsOf = (envId) => D.processes.filter((p) => p.company === envId && p.status === "analysed");
  const empsFor = (names) => D.employees.filter((e) => e.wf.some((w) => names.includes(w)));
  const who = (e) => (state.showNames ? esc(e.name) : e.id);
  const initials = (e) => (state.showNames ? e.name.split(" ").map((x) => x[0]).join("") : e.id.slice(4, 6));
  const rankVal = (p) => (p.status === "analysed" ? procBack(p) : -1);

  pages.process = (id, tab) => (id && procById(id) && procById(id).status === "analysed" ? procDetail(procById(id), tab || "overview") : state.piGenerated ? procList() : listenView("pi"));

  function procList() {
    const done = D.processes.filter((p) => p.status === "analysed");
    const team = state.procTeam || "All";
    const teams = ["All", ...new Set(D.processes.map((p) => p.team))];
    const list = D.processes.filter((p) => team === "All" || p.team === team).sort((a, b) => rankVal(b) - rankVal(a));
    const hours = done.reduce((a, p) => a + procHours(p), 0);
    const auto = Math.round(done.reduce((a, p) => a + procHours(p) * p.auto, 0) / hours);
    const withEnv = done.filter((p) => p.env).length;
    return `${topbar([["Home", "#/home"], ["Process Intelligence"]])}
    <div class="page">
      <div class="page-head"><div>
        <span class="eyebrow">Process Intelligence</span>
        <h1>All processes</h1>
        <p>Every process Barry has analysed. Each one gets a process map, a knowledge map, team totals for the work, and its own simulation that links into your team simulation.</p>
      </div><div class="actions"><button class="btn btn-ghost" data-act="replay" data-kind="pi" title="Reset to the listening state">${icon("back")} Replay</button><button class="btn btn-primary" data-act="upload">${icon("upload")} Upload analysis</button></div></div>

      <div class="grid g-4">
        ${kpi("Processes analysed", done.length, `${D.processes.length - done.length} analysing now`)}
        ${kpi("Hands-on hours", `${fmt(Math.round(hours))}<small> h/wk</small>`, `in the analysed processes · ${fmt(Math.round(autoCeil()))} h/wk could go to AI`)}
        ${kpi("Automatable share", `${auto}<small>%</small>`, `${Math.round(autoCeil())} h/wk, weighted by hours`)}
        ${kpi("With a simulation", `${withEnv}<small> / ${done.length}</small>`, `linked into ${D.environments.length} team simulations`)}
      </div>

      <section class="section">
        <div class="toolbar">
          <div class="chips">${teams.map((t) => `<button class="chip ${team === t ? "on" : ""}" data-procteam="${esc(t)}">${esc(t)}<span class="c">${t === "All" ? D.processes.length : D.processes.filter((p) => p.team === t).length}</span></button>`).join("")}</div>
          <span class="spacer"></span><span class="muted" style="font-size:13px">Ranked by hours you can get back</span>
        </div>
        <div class="card"><table class="table proc-table"><thead><tr>
          <th>Process</th><th class="right">Runs / wk</th><th class="right">Hours / wk</th><th>Automatable</th><th>Knowledge map</th><th>Employee data</th><th>simulation</th>
        </tr></thead><tbody>${list.map(procRow).join("")}</tbody></table></div>
      </section>
    </div>`;
  }

  function procRow(p) {
    if (p.status === "analysing") {
      return `<tr class="analysing"><td><div class="proc-name"><span class="proc-ico">${icon("branch", 15)}</span><span><b>${esc(p.name)}</b><small>${esc(p.team)} · uploaded ${p.analysed}</small></span></div></td>
        <td colspan="5"><div class="analysing-bar" data-prog="${p.id}">${analysingBar(p)}</div></td>
        <td class="muted" style="font-size:12.5px">After analysis</td></tr>`;
    }
    return `<tr class="clickable" data-href="#/process/${p.id}" tabindex="0">
      <td><div class="proc-name"><span class="proc-ico">${icon("branch", 15)}</span><span><b>${esc(p.name)}</b><small>${esc(p.team)} · analysed ${p.analysed}</small></span></div></td>
      <td class="right num">${fmt(p.runs)}</td>
      <td class="right num">${procHours(p).toFixed(1)}</td>
      <td>${meter(p.auto)}</td>
      <td><a class="cell-link" href="#/process/${p.id}/knowledge">${icon("share", 14)} ${kmCount(p)} items</a></td>
      <td><a class="cell-link" href="#/teams">${icon("people", 14)} ${p.people} people</a></td>
      <td>${p.env ? `<a class="cell-link" href="#/process/${p.id}/environment"><span class="mono po">${p.env.id}</span><span class="co">Simulation</span></a> ${pill(p.env.status)}`
        : `<button class="btn btn-sm" data-act="create-env" data-id="${p.id}">${icon("cube", 14)} Create simulation</button>`}</td>
    </tr>`;
  }
  const analysingBar = (p) => `<span class="pill pill-building"><span class="dot"></span>Analysing</span><div class="track"><span style="width:${p.progress}%"></span></div><span class="mono">${p.progress}%</span><span class="muted">Building the process map, knowledge map and team totals</span>`;

  const PROC_TABS = [["overview", "Process map"], ["knowledge", "Knowledge map"], ["environment", "Simulation"]];

  function procDetail(p, tab) {
    const counts = { knowledge: kmCount(p), employees: p.people, environment: p.env ? p.env.tasks : null };
    return `${topbar([["Process Intelligence", "#/process"], [p.name]])}
    <div class="page">
      <div class="env-header proc-header">
        <span class="env-cube">${icon("branch", 22)}</span>
        <div><h1>${esc(p.name)}</h1>
          <div class="sub">${pill("live", "Analysed")}<span>${esc(p.team)}</span><span>·</span><span>analysed ${p.analysed}</span><span>·</span><span>Barry Monitor, last ${D.org.pilotDay} days</span>${p.env ? `<span>·</span><a class="mono" href="#/process/${p.id}/environment">${p.env.id}</a>` : ""}</div></div>
        <div class="actions">${bpBtn("process", p.id)}${p.env ? `<button class="btn btn-primary po" data-act="connect" data-scope="${p.company}">${icon("plug")} Use in your AI tools</button>` : `<button class="btn btn-primary" data-act="create-env" data-id="${p.id}">${icon("cube")} Create simulation</button>`}</div>
      </div>
      <nav class="tabs" role="tablist">${PROC_TABS.map(([k, l, po]) => `<button role="tab" aria-selected="${k === tab}" class="${k === tab ? "on" : ""}${po ? " po" : ""}" data-href="#/process/${p.id}/${k}">${l}${counts[k] != null ? `<span class="c">${counts[k]}</span>` : ""}</button>`).join("")}</nav>
      ${(procTabs[tab] || procTabs.overview)(p)}
    </div>`;
  }

  const procTabs = {
    overview: (p) => {
      const total = procHours(p);
      return `<div class="grid g-4" style="margin-bottom:20px">
        ${kpi("Runs", `${fmt(p.runs)}<small> /wk</small>`, `${p.people} people do this`)}
        ${kpi("Average time", `${p.avg}<small> min</small>`, "per run, common path")}
        ${kpi("Hands-on hours", `${total.toFixed(1)}<small> h/wk</small>`, `${procBack(p).toFixed(1)} h/wk automatable`)}
        ${kpi("Automatable share", `${p.auto}<small>%</small>`, p.supers ? `${p.supers} experts set the best path` : "no experts yet")}
      </div>
      <div class="process">
        <div class="process-title">${icon("branch", 18)} ${esc(p.name)} ${p.env ? pill(p.env.status, `In ${p.env.id}`) : pill("draft", "No environment yet")}</div>
        <div class="flow">
          <div class="flow-col">
            <span class="eyebrow col-label">Common path</span>
            <div class="bracketed" style="margin:8px 8px 0"><span class="br-b"></span>
              <div class="node primary" style="cursor:default"><h5>Common path</h5>
                <div class="meta"><span>${icon("ticket", 15)} ${p.runs}</span><span>${icon("clock", 15)} ${p.avg} min</span><span>${icon("hourglass", 15)} ${total.toFixed(1)} h/wk</span></div></div>
            </div>
            <div class="connector" style="margin-top:8px"></div>
            ${p.steps.map((s, i) => `
              <button class="node ${i > 1 ? "fade" : ""}" data-step="${i}">
                <h5>${esc(s[0])} ${s[3] ? '<span class="human">Human</span>' : `<span class="play">${icon("play", 12)}</span>`}</h5>
                <div class="meta"><span>${icon("ticket", 15)} ${s[1]}</span><span>${icon("clock", 15)} ${s[2]} min</span></div>
              </button>${i < p.steps.length - 1 ? '<div class="connector"></div>' : ""}`).join("")}
          </div>
          <div class="flow-col">
            <span class="eyebrow col-label">Variants</span>
            <div style="height:8px"></div>
            ${p.variants.map((v, i) => `
              <div class="node variant"><h5>${esc(v[0])} ${v[3] ? '<span class="human">Human</span>' : ""}</h5>
                <div class="meta"><span>${icon("ticket", 15)} ${v[1]}</span><span>${icon("clock", 15)} ${v[2]} min</span></div></div>
              ${i < p.variants.length - 1 ? '<div class="connector dashed"></div>' : ""}`).join("")}
          </div>
          <div class="flow-col po">
            <span class="eyebrow col-label">Becomes simulation tasks</span>
            <div style="height:8px"></div>
            ${p.tasks.map((t, i) => `<div class="env-task" data-task="${i}"><span class="eyebrow">task · ${t[0]}</span><code>${esc(t[1])}</code></div>`).join("")}
            <a class="btn btn-sm" href="#/process/${p.id}/environment" style="margin-top:12px;align-self:flex-start">${p.env ? `See all ${p.env.tasks} tasks` : "Create the simulation"} ${icon("arrow", 14)}</a>
          </div>
        </div>
      </div>
      ${window.BARRY_TASKS ? window.BARRY_TASKS.askCard(p) : ""}`;
    },

    knowledge: (p) => `
      <div class="grid g-main-side">
        <div class="card card-pad">
          <div class="km-head"><h3>Knowledge map</h3><span class="muted">Everything this process touches, from observed work and the documents people opened</span></div>
          ${kmSvg(window.BARRY_TASKS ? window.BARRY_TASKS.withDocs(p) : p)}
          <div class="km-legend">${KM_KINDS.map((k) => `<span><i style="background:${k[2]}"></i>${k[1]}</span>`).join("")}</div>
        </div>
        <div class="card card-pad">
          <span class="eyebrow">What the map feeds</span>
          <ul class="km-feeds">
            <li>${icon("cube", 16)}<div><b>App copies</b><span>${p.km.systems.join(", ")} become the apps inside ${p.env ? p.env.id : "the environment"}.</span></div></li>
            <li>${icon("doc", 16)}<div><b>Knowledge base</b><span>${p.km.docs.join(", ")} are pushed in as reference for agents.</span></div></li>
            <li>${icon("fields", 16)}<div><b>Data objects</b><span>${p.km.data.join(", ")} define the state each task starts and ends in.</span></div></li>
            <li>${icon("person", 16)}<div><b>Roles and checkpoints</b><span>${p.km.roles.join(", ")} set who approves what.</span></div></li>
          </ul>
          <a class="btn btn-sm" href="#/teams" style="margin-top:6px">${icon("people", 14)} See team totals</a>
        </div>
      </div>
      ${window.BARRY_TASKS ? window.BARRY_TASKS.docsCard(p) : ""}
      <div class="grid g-2" style="margin-top:16px">${bpCard("process", p.id)}${ctxDocs("process", p.id)}</div>`,

    employees: (p) => `<div class="card card-pad"><p>Barry shows work by team, never by person. ${p.people} people do this work. <a class="link" href="#/teams">See team totals</a>.</p></div>`,

    environment: (p) => {
      if (!p.env) {
        return `<div class="card card-pad"><div class="empty" style="min-height:300px"><div>${icon("cube", 40)}
          <h3 style="color:var(--ink-900);margin:4px 0 6px">No simulation for this process yet</h3>
          <p style="max-width:460px;margin:0 auto 16px">Barry builds one from the process map, the knowledge map and team totals: ${p.tasks.length * 6} tasks to start with, checks based on real outcomes, and ${p.km.systems.join(", ")} simulated.</p>
          <button class="btn btn-primary" data-act="create-env" data-id="${p.id}">${icon("cube")} Create simulation</button></div></div></div>`;
      }
      const e = p.env, company = D.environments.find((x) => x.id === p.company), siblings = procsOf(p.company);
      return `<div class="grid g-2">
        <div class="card card-pad">
          <span class="eyebrow">Process environment</span>
          <div class="env-name" style="margin:12px 0 16px"><span class="env-cube">${icon("cube", 16)}</span><span><b>${e.id}</b><small>${esc(p.name)} · ${e.version}</small></span><span style="margin-left:auto">${pill(e.status)}</span></div>
          <div class="env-stats">
            <div><span class="eyebrow">Tasks</span><b>${e.tasks}</b><small>from this process</small></div>
            <div><span class="eyebrow">Verified</span><b>${Math.round((e.verified / e.tasks) * 100) || 0}%</b><small>${e.verified} of ${e.tasks}</small></div>
            <div><span class="eyebrow">Tasks passed</span><b>${e.pass ? Math.round(e.pass * 100) + "%" : "—"}</b><small>${e.pass ? "your best people: 94%" : "no runs yet"}</small></div>
          </div>
          ${fcOf(p) ? `<a class="fc-inline" href="#/forecast">${icon("spark", 15)}<span>Forecast: agent alone <b>${pct(fcOf(p).sim0)}%</b>, with context <b>${pct(fcOf(p).sim)}%</b>, predicted in live systems <b>${pct(fcOf(p).real)}% ±${pct(fcOf(p).band)}</b></span>${pill(WAVES[fcWave(fcOf(p))][0], WAVES[fcWave(fcOf(p))][1])}</a>` : ""}
          <span class="eyebrow" style="display:block;margin:18px 0 8px">Tasks from this process</span>
          ${p.tasks.map((t) => `<div class="env-task"><span class="eyebrow">task · ${t[0]}</span><code>${esc(t[1])}</code></div>`).join("")}
        </div>
        <div class="card card-pad">
          <span class="eyebrow">Linked inside the company</span>
          <div class="link-box">
            <div class="link-head"><span class="env-cube">${icon("cube", 16)}</span><div><b class="mono">${company.id}</b><small>${company.title} · team simulation · ${company.version}</small></div>${pill(company.status, company.status === "building" ? `Building ${company.progress}%` : null)}</div>
            <ol class="chain">${siblings.map((s, i) => `
              <li class="${s.id === p.id ? "here" : ""}">
                <a href="#/process/${s.id}/environment"><span class="mono">${s.env ? s.env.id : "no environment"}</span><span class="nm">${esc(s.name)}</span>${s.env ? pill(s.env.status) : ""}</a>
                ${i < siblings.length - 1 ? `<span class="hand">${icon("down", 12)} shares state with</span>` : ""}
              </li>`).join("")}</ol>
            <p class="hint">Process environments in ${company.id} share one knowledge base, the same simulated apps and the same guardrails, so an agent can run a case end to end across them.</p>
          </div>
          <div style="display:flex;gap:8px;margin-top:14px"><a class="btn btn-sm" href="#/environments/${company.id}">${icon("cube", 14)} Open ${company.id}</a><button class="btn btn-sm po" data-act="connect" data-scope="${company.id}">${icon("plug", 14)} Use in your AI tools</button></div>
        </div>
      </div>`;
    }
  };

  /* Knowledge map: the process in the middle, everything it touches around it */
  const KM_KINDS = [["systems", "Systems", "#3F3C99"], ["roles", "Roles", "#6C69D6"], ["docs", "Documents and rules", "#B4B2EC"], ["data", "Data objects", "#443E39"]];
  function kmSvg(p) {
    const W = 860, NH = 32, GAP = 12, LBL = 26;
    const side = (kinds) => kinds.map((k) => ({ k, items: p.km[k[0]] }));
    const left = side([KM_KINDS[0], KM_KINDS[1]]), right = side([KM_KINDS[2], KM_KINDS[3]]);
    const colH = (groups) => groups.reduce((a, g) => a + LBL + g.items.length * (NH + GAP) + 14, 0);
    const H = Math.max(colH(left), colH(right), 260) + 10;
    const cw = 236, ch = 78, cx = (W - cw) / 2, cy = (H - ch) / 2;
    const wOf = (t) => Math.max(104, t.length * 7.3 + 40);
    let out = "", links = "";
    const place = (groups, isLeft) => {
      let y = (H - colH(groups)) / 2 + 4;
      groups.forEach((g) => {
        out += `<text class="km-l" x="${isLeft ? 8 : W - 8}" y="${y + 14}" text-anchor="${isLeft ? "start" : "end"}">${g.k[1].toUpperCase()}</text>`;
        y += LBL;
        g.items.forEach((t) => {
          const w = wOf(t), x = isLeft ? 8 : W - 8 - w, my = y + NH / 2;
          const ax = isLeft ? x + w : x, bx = isLeft ? cx : cx + cw, by = cy + ch / 2, mid = (ax + bx) / 2;
          links += `<path d="M${ax} ${my} C${mid} ${my}, ${mid} ${by}, ${bx} ${by}"/>`;
          out += `<g class="km-n"><title>${esc(t)} · ${g.k[1]}</title><rect x="${x}" y="${y}" width="${w}" height="${NH}" rx="10"/>${g.k[0] === "systems" && logoSrc(t) ? `<image href="${logoSrc(t)}" x="${x + 9}" y="${my - 8}" width="16" height="16"/>` : `<circle cx="${x + 16}" cy="${my}" r="4.5" fill="${g.k[2]}"/>`}<text x="${x + 28}" y="${my + 4.5}">${esc(t)}</text></g>`;
          y += NH + GAP;
        });
        y += 14;
      });
    };
    place(left, true); place(right, false);
    return `<svg class="km" viewBox="0 0 ${W} ${H}" role="img" aria-label="Knowledge map of ${esc(p.name)}. ${KM_KINDS.map((k) => `${k[1]}: ${p.km[k[0]].join(", ")}`).join(". ")}">
      <g class="km-links">${links}</g>${out}
      <g class="km-c"><rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="16"/>
        <text x="${W / 2}" y="${cy + 33}" text-anchor="middle" class="km-ct">${esc(p.name)}</text>
        <text x="${W / 2}" y="${cy + 55}" text-anchor="middle" class="km-cs">${kmCount(p)} items · ${p.people} people</text></g>
    </svg>`;
  }

  /* Employee data: whose observed work a process or an environment was built from */
  const DATA_USED = (runs, apps, steps) => [
    ["App focus and navigation events", `${fmt(runs * 24)} / wk`],
    ["Click and step timing", `${steps} steps timed`],
    ["Window titles, hashed on the device", `${fmt(runs * 6)} / wk`],
    ["Field names used in each step", `${apps * 7} fields`]
  ];
  function empData(procs) {
    const names = procs.map((p) => p.name);
    const emps = empsFor(names);
    const runs = procs.reduce((a, p) => a + p.runs, 0), people = procs.reduce((a, p) => a + p.people, 0), supers = procs.reduce((a, p) => a + p.supers, 0);
    const apps = new Set(procs.flatMap((p) => p.apps));
    const steps = procs.reduce((a, p) => a + p.steps.length + p.variants.length, 0);
    const weight = (e) => (e.super ? 3 : 1) * e.wf.filter((w) => names.includes(w)).length;
    const totalW = emps.reduce((a, e) => a + weight(e), 0) + Math.max(0, people - emps.length);
    const rows = emps.map((e) => ({ e, share: weight(e) / totalW })).sort((a, b) => b.share - a.share);
    const others = 1 - rows.reduce((a, r) => a + r.share, 0);
    const many = procs.length > 1;
    return `<div class="grid g-4" style="margin-bottom:20px">
        ${kpi("People observed", people, `${supers} experts`)}
        ${kpi("Runs used", `${fmt(runs)}<small> /wk</small>`, `last ${D.org.pilotDay} days`)}
        ${kpi("Apps observed", apps.size, [...apps].slice(0, 3).join(", ") + (apps.size > 3 ? "…" : ""))}
        ${kpi("Identities", state.showNames ? "Named" : "Pseudonymised", state.showNames ? "visible to admins only" : "the default in every report")}
      </div>
      <div class="grid g-main-side">
        <div class="card">
          <div class="card-pad emp-head"><div><h3>Who does the work</h3><p class="muted">The people whose observed work this ${many ? "simulation" : "process"} was built from</p></div>
            ${namesToggle()}</div>
          <table class="table"><thead><tr><th>Employee</th><th>Team</th><th>${many ? "Processes" : "Apps observed here"}</th><th class="right">Share of runs</th><th>Used for</th>${many ? "" : '<th class="right">Knowledge base</th>'}</tr></thead><tbody>
            ${rows.map(({ e, share }) => `<tr>
              <td><div class="person"><span class="avatar">${initials(e)}</span><span><b>${who(e)}</b><small>${esc(e.role)}</small></span></div></td>
              <td class="muted">${esc(e.dept)}</td>
              <td>${(many ? e.wf.filter((w) => names.includes(w)) : e.apps.filter((a) => apps.has(a))).map((x) => many ? `<span class="app-mini">${esc(x)}</span>` : appChip(x)).join("") || '<span class="muted">—</span>'}</td>
              <td class="right num">${Math.round(share * 100)}%</td>
              <td>${e.super ? pill("new", "Best path · playbook source") : '<span class="muted" style="font-size:12.5px">Variants and exceptions</span>'}</td>${many ? "" : `<td class="right">${bpBtn("employee", procs[0].id, e.id, true)}</td>`}</tr>`).join("")}
            ${people > emps.length ? `<tr><td colspan="3" class="muted">${people - emps.length} more people, pooled</td><td class="right num muted">${Math.round(others * 100)}%</td><td class="muted" style="font-size:12.5px">Timing and variants only</td>${many ? "" : "<td></td>"}</tr>` : ""}
          </tbody></table>
        </div>
        <div class="card card-pad">
          <span class="eyebrow">Data used</span>
          <ul class="data-used">${DATA_USED(runs, apps.size, steps).map((d) => `<li>${icon("check", 15)}<span>${d[0]}</span><b class="mono">${d[1]}</b></li>`).join("")}</ul>
          <span class="eyebrow" style="display:block;margin-top:18px">Never used</span>
          <ul class="data-used no">${["Screenshots or recordings", "Keystrokes or typed text", "Email and message bodies", "Anything in do-not-capture apps"].map((d) => `<li>${icon("x", 15)}<span>${d}</span></li>`).join("")}</ul>
          <a class="btn btn-sm" href="#/employees" style="margin-top:16px">${icon("people", 14)} Open Employees</a>
        </div>
      </div>`;
  }
  const empCtxProcs = () => (state.empCtx || []).map((id) => procById(id)).filter(Boolean);

  function uploadAnalysis() {
    if (procById(D.uploadSample.id)) { toast(`${D.uploadSample.name} is already uploaded`); return; }
    if (!charge("pi.map", { note: D.uploadSample.name })) return;
    const p = JSON.parse(JSON.stringify(D.uploadSample));
    D.processes.push(p); state.procTeam = "All";
    if (!/^#\/process\/?$/.test(location.hash)) location.hash = "#/process"; else route();
    toast(`${p.name} uploaded. Barry is analysing it`);
    const t = setInterval(() => {
      p.progress = Math.min(100, p.progress + 8);
      const cell = document.querySelector(`[data-prog="${p.id}"]`); if (cell) cell.innerHTML = analysingBar(p);
      if (p.progress >= 100) {
        clearInterval(t); p.status = "analysed";
        toast(`${p.name} is ready: process map, knowledge map and team totals`);
        if (/^#\/process\/?$/.test(location.hash)) route();
      }
    }, 350);
  }

  function createEnv(id) {
    const p = procById(id); if (!p || p.env) return;
    if (!charge("env.build", { note: `proc-${p.id}` })) return;
    p.env = { id: `proc-${p.id}`, status: "building", version: "v1", tasks: p.tasks.length * 6, verified: 0, pass: null };
    let company = D.environments.find((e) => e.id === p.company) || D.environments.find((e) => procsOf(e.id).some((x) => x.team === p.team));
    if (!company) {
      const slug = p.team.toLowerCase().replace(/\s+/g, "-");
      company = { id: `acme-${slug}`, title: p.team, status: "building", version: "v1", progress: 12, tasks: 0, verified: 0, pass: null, built: "building · 12%",
        apps: p.apps.map((a) => [a, "#5F5850", a.slice(0, 2).toUpperCase()]), workflows: [], agents: 0, hoursBack: 0 };
      D.environments.push(company);
    }
    p.company = company.id;
    company.tasks += p.env.tasks; company.workflows.push(p.name); company.hoursBack = +(company.hoursBack + procHours(p)).toFixed(1);
    toast(`${p.env.id} is building and linked into ${company.id}`);
    const target = `#/process/${p.id}/environment`;
    if (location.hash !== target) location.hash = target; else route();
  }

  /* Rollout forecast ─────────────────────────────────── */
  // Agents run on the simulated work inside each process simulation. The same agent runs with
  // and without Barry's company context, and dry runs in the live systems calibrate sim to real.
  const fcOf = (p) => D.forecast.byProcess[p.id];
  // One chain of hours: hands-on → automatable (ceiling) → what the blueprint recommends at your
  // target rungs → what the forecast predicts agents will really take back. Each step is a share of the last.
  const autoCeil = () => D.processes.filter((p) => p.status === "analysed").reduce((a, p) => a + procBack(p), 0);
  const bpBackHours = () => D.blueprint.activities.reduce((a, x) => a + actBack(x), 0);
  const rungShare = () => Math.min(1, bpBackHours() / autoCeil());
  const envHours = (envId) => procsOf(envId).reduce((a, p) => a + procHours(p), 0);
  const fcHours = (p) => procBack(p) * rungShare() * fcOf(p).real;
  const fcWave = (f) => (f.real >= 0.85 && f.band <= 0.03 ? 1 : f.real >= 0.7 ? 2 : 3);
  const WAVES = { 1: ["live", "Wave 1 · roll out now"], 2: ["building", "Wave 2 · dry runs first"], 3: ["draft", "Wave 3 · add tasks"] };
  const pct = (v) => Math.round(v * 100);
  const fcProcs = () => D.processes.filter((p) => p.status === "analysed" && p.env && fcOf(p));

  pages.forecast = () => {
    if (!state.agGenerated) return listenView("ag");
    const F = D.forecast, list = fcProcs();
    const hours = list.reduce((a, p) => a + fcHours(p), 0);
    const lo = list.reduce((a, p) => a + procBack(p) * rungShare() * Math.max(0, fcOf(p).real - fcOf(p).band), 0);
    const hi = list.reduce((a, p) => a + procBack(p) * rungShare() * Math.min(1, fcOf(p).real + fcOf(p).band), 0);
    const w = (k) => list.reduce((a, p) => a + procHours(p) * fcOf(p)[k], 0) / list.reduce((a, p) => a + procHours(p), 0);
    const lift = pct(w("sim") - w("sim0"));
    const rows = [...list].sort((a, b) => fcWave(fcOf(a)) - fcWave(fcOf(b)) || fcHours(b) - fcHours(a));
    const teams = [...new Set(list.map((p) => p.team))];
    const missing = D.processes.filter((p) => p.status === "analysed" && (!p.env || !fcOf(p)));
    return `${topbar([["Home", "#/home"], ["Agents", "#/agents"], ["Forecast"]])}
    <div class="page">
      <div class="page-head"><div>
        <span class="eyebrow">Barry RL · step 4 · Forecast</span>
        <h1>Know what agents will do before they go live</h1>
        <p>Barry runs your agents on the practice tasks inside every simulation, once with your company context and once without. Dry runs in your live systems check the simulation against reality, so the forecast tells you how effective AI will really be across ${esc(D.org.name)}.</p>
      </div><div class="actions"><button class="btn po" data-act="connect" data-scope="company">${icon("plug")} Use in your AI tools</button><button class="btn btn-primary" data-act="simulate">${icon("spark")} Run forecast</button></div></div>
      ${agTabs("forecast")}

      <div class="card card-pad fc-run" id="fc-run">
        <span class="live-dot"></span>
        <span><b>Last Forecast ${esc(F.ran)}</b> · ${fmt(F.episodes)} practice runs across ${list.length} process simulations · calibrated on ${fmt(F.shadowRuns)} dry runs</span>
        <div class="track"><span></span></div>
      </div>

      <div class="grid g-4" style="margin-top:20px">
        ${kpi("Forecast hours back", `${fmt(Math.round(hours))}<small> h/wk</small>`, `of ${Math.round(bpBackHours())} h/wk the blueprint recommends · ≈ ${(hours / F.hoursPerFte).toFixed(1)} FTE`)}
        ${kpi("Predicted real success", `${pct(w("real"))}<small>%</small>`, `simulation ${pct(w("sim"))}%, calibrated to live systems`)}
        ${kpi("Lift from company context", `+${lift}<small> pts</small>`, `${pct(w("sim0"))}% without Barry → ${pct(w("sim"))}% with it`)}
        ${kpi("Simulation vs reality", `±${F.gap}<small> pts</small>`, `average gap over ${fmt(F.shadowRuns)} dry runs`)}
      </div>

      <section class="section">
        <div class="section-head"><h2>How the forecast is made</h2></div>
        <ol class="fc-steps">
          <li><span class="eyebrow">01 · Practise</span><b>Run agents on practice tasks</b><p>Every task in every process simulation, replayed with the real variants and exceptions people handle.</p></li>
          <li><span class="eyebrow">02 · Compare</span><b>With and without context</b><p>The same model runs twice: once alone, once with the blueprint, knowledge base and guardrails.</p></li>
          <li><span class="eyebrow">03 · Calibrate</span><b>Check against reality</b><p>Dry runs in your live systems, never sent, show how far the simulation sits from real outcomes.</p></li>
          <li><span class="eyebrow">04 · Forecast</span><b>Plan the go-live</b><p>Predicted success, hours back and a wave for each process, rolled up across the organisation.</p></li>
        </ol>
      </section>

      <section class="section grid g-main-side">
        <div class="card card-pad">
          <div class="fc-head"><h3>Success by process</h3>
            <div class="fc-legend"><span><i class="m0"></i>Agent alone, in the simulation</span><span><i class="m1"></i>With your company knowledge, in the simulation</span><span><i class="m2"></i>Predicted in live systems</span></div></div>
          <div class="fc-chart" role="img" aria-label="Agent success by process: without context, with context, and predicted real">
            ${rows.map((p) => { const f = fcOf(p); return `
              <a class="fc-row" href="#/process/${p.id}/environment" title="${esc(p.name)}: alone ${pct(f.sim0)}%, with context ${pct(f.sim)}%, predicted real ${pct(f.real)}% ±${pct(f.band)}">
                <span class="fc-name">${esc(p.name)}<small>${esc(p.team)}</small></span>
                <span class="fc-track">
                  <i class="gap" style="left:${pct(f.sim0)}%;width:${pct(f.sim) - pct(f.sim0)}%"></i>
                  <i class="band" style="left:${pct(f.real - f.band)}%;width:${pct(f.band * 2)}%"></i>
                  <i class="m m0" style="left:${pct(f.sim0)}%"></i><i class="m m1" style="left:${pct(f.sim)}%"></i><i class="m m2" style="left:${pct(f.real)}%"></i>
                </span>
                <span class="fc-v num">${pct(f.real)}%<small>±${pct(f.band)}</small></span>
              </a>`; }).join("")}
            <div class="fc-axis"><span></span><span class="fc-scale"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></span><span></span></div>
          </div>
        </div>
        <div class="card card-pad">
          <span class="eyebrow">Simulation vs reality</span>
          <p class="muted" style="margin:8px 0 14px">Where dry runs exist, the simulation result next to what really happened in the live system.</p>
          <table class="table fc-cal"><thead><tr><th>Process</th><th class="right">Sim</th><th class="right">Real</th><th class="right">Runs</th></tr></thead><tbody>
            ${list.filter((p) => fcOf(p).shadow).map((p) => { const f = fcOf(p); return `<tr><td>${esc(p.name)}</td><td class="right num">${pct(f.sim)}%</td><td class="right num">${pct(f.seen)}%</td><td class="right num muted">${fmt(f.shadow)}</td></tr>`; }).join("")}
          </tbody></table>
          <p class="hint">Processes without dry runs get a wider range. Dry runs start once a simulation is live.</p>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2>Go-live plan</h2><p>Ordered by wave, then by hours you get back</p></div>
        <div class="card"><table class="table clickable"><thead><tr>
          <th>Process</th><th>Simulation</th><th class="right">Alone</th><th class="right">With context</th><th class="right">Predicted real</th><th class="right">Hours back / wk</th><th>Wave</th><th>Human checkpoint</th>
        </tr></thead><tbody>
          ${rows.map((p) => { const f = fcOf(p), wv = WAVES[fcWave(f)]; return `<tr data-href="#/process/${p.id}/environment" tabindex="0">
            <td><b>${esc(p.name)}</b><div class="muted" style="font-size:12.5px">${esc(p.team)}</div></td>
            <td><span class="mono" style="font-size:12.5px">${p.env.id}</span> ${pill(p.env.status)}</td>
            <td class="right num muted">${pct(f.sim0)}%</td>
            <td class="right num">${pct(f.sim)}%</td>
            <td class="right num"><b>${pct(f.real)}%</b> <span class="muted">±${pct(f.band)}</span></td>
            <td class="right num">${fcHours(p).toFixed(1)}</td>
            <td>${pill(wv[0], wv[1])}</td>
            <td class="muted" style="font-size:12.5px">${esc(f.check)}</td></tr>`; }).join("")}
          ${missing.map((p) => `<tr><td><b>${esc(p.name)}</b><div class="muted" style="font-size:12.5px">${esc(p.team)}</div></td>${p.env ? `<td><span class="mono" style="font-size:12.5px">${p.env.id}</span> ${pill(p.env.status)}</td><td colspan="5" class="muted">First practice runs start when the simulation finishes building</td><td></td></tr>` : `<td colspan="6" class="muted">No simulation yet, so nothing to forecast</td><td><button class="btn btn-sm" data-act="create-env" data-id="${p.id}">${icon("cube", 14)} Create simulation</button></td></tr>`}`).join("")}
        </tbody></table></div>
      </section>

      <section class="section">
        <div class="section-head"><h2>Across the organisation</h2><p>The forecast rolled up by team</p></div>
        <div class="grid g-4">${teams.map((t) => {
          const ps = list.filter((p) => p.team === t), h = ps.reduce((a, p) => a + fcHours(p), 0);
          const waves = [1, 2, 3].map((n) => ps.filter((p) => fcWave(fcOf(p)) === n).length);
          return `<div class="card card-pad fc-team"><span class="eyebrow">${esc(t)}</span>
            <div class="v num">${h.toFixed(0)}<small> h/wk</small></div>
            <div class="muted" style="font-size:13px">${ps.length} process${ps.length === 1 ? "" : "es"}</div>
            <div class="fc-waves">${waves.map((n, i) => `<span class="w${i + 1}" style="flex:${n || 0.0001}" title="Wave ${i + 1}: ${n}"></span>`).join("")}</div>
            <div class="fc-wl">${waves.map((n, i) => `<span>W${i + 1} · ${n}</span>`).join("")}</div></div>`; }).join("")}</div>
      </section>
    </div>`;
  };

  function runSimulation(btn) {
    const box = $("#fc-run"); if (!box || box.classList.contains("running")) return;
    if (!charge("sim.run", { note: `${fcProcs().length} processes, with and without context` })) return;
    const bar = box.querySelector(".track span"), label = box.querySelector("b").parentElement, list = fcProcs();
    box.classList.add("running"); btn.disabled = true; let i = 0;
    const t = setInterval(() => {
      i++; bar.style.width = Math.min(100, (i / list.length) * 100) + "%";
      const p = list[Math.min(i, list.length) - 1];
      label.innerHTML = `<b>Simulating ${esc(p.name)}</b> · ${p.env.id} · ${p.env.tasks} tasks, with and without context`;
      if (i >= list.length) {
        clearInterval(t); D.forecast.ran = "just now"; D.forecast.episodes += list.reduce((a, x) => a + x.env.tasks * 2, 0);
        toast("Simulation complete. Forecast updated");
        setTimeout(() => { if (location.hash === "#/forecast") route(); }, 500);
      }
    }, 380);
  }

  /* Central knowledge base ───────────────────────────── */
  // One source of truth for how the company works. Every simulation is built from a version
  // of it; pushing a new version rebuilds the environments that are behind. Any change (a new
  // document, a retag) opens the next draft version; a push makes it live everywhere.
  const kbBehind = (e) => D.kb.envKb[e.id] !== D.kb.draft;
  const kbTotal = () => D.knowledge.reduce((a, k) => a + parseInt(k.count, 10), 0);
  const bumpV = (v) => "v" + (parseInt(v.slice(1), 10) + 1);

  // KB edits persist across reloads, like process progress.
  const KB_KEY = "barry.kb.v1";
  (() => {
    try {
      const s = JSON.parse(localStorage.getItem(KB_KEY)); if (!s) return;
      ["live", "draft", "updated", "envKb", "changes", "docs", "history", "practices", "folders"].forEach((k) => { if (s[k] != null) D.kb[k] = s[k]; });
      if (s.kn) D.knowledge.forEach((k, i) => { if (s.kn[i]) k.state = s.kn[i]; });
      if (s.envV) D.environments.forEach((e) => { if (s.envV[e.id]) e.version = s.envV[e.id]; });
    } catch { /* corrupt or private mode: start from the demo data */ }
  })();
  const saveKb = () => {
    const K = D.kb;
    try {
      localStorage.setItem(KB_KEY, JSON.stringify({ live: K.live, draft: K.draft, updated: K.updated, envKb: K.envKb, changes: K.changes, docs: K.docs, history: K.history, practices: K.practices, folders: K.folders,
        kn: D.knowledge.map((k) => k.state), envV: Object.fromEntries(D.environments.map((e) => [e.id, e.version])) }));
    } catch { /* private mode */ }
  };

  // Record a change. If everything is live, the change opens the next version.
  function kbChange(kind, section, text, source) {
    const K = D.kb;
    if (K.draft === K.live) K.draft = bumpV(K.live);
    K.changes.unshift([kind, section, text, source || "You", "just now"]);
    K.updated = "just now";
    const k = D.knowledge.find((x) => x.name === section); if (k && k.state === "synced") k.state = "changed";
    saveKb();
  }
  // Once every environment runs the draft, it becomes the live version.
  function kbFinalize() {
    const K = D.kb;
    if (K.draft === K.live || D.environments.some(kbBehind)) return false;
    K.history.unshift([K.draft, "today", K.changes.length]);
    K.live = K.draft; K.changes = []; K.updated = "just now";
    D.knowledge.forEach((k) => { k.state = "synced"; });
    K.docs.forEach((d) => { d.state = "synced"; });
    K.practices.forEach((b) => { b.state = "synced"; });
    saveKb();
    return true;
  }

  const TAG_KINDS = [
    ["process", "Processes", () => D.processes.filter((p) => p.status === "analysed").map((p) => [p.id, p.name, p.team])],
    ["agent", "Agents", () => D.agents.map((a) => [a.id, a.name, a.id])],
    ["env", "simulations", () => D.environments.map((e) => [e.id, e.id, e.title + " · " + e.version])]
  ];
  const tagLabel = (kind, id) => {
    if (kind === "process") { const p = procById(id); return p ? p.name : id; }
    if (kind === "agent") { const a = D.agents.find((x) => x.id === id); return a ? a.name : id; }
    return id;
  };
  const tagIco = { process: "process", agent: "agent", env: "cube" };
  const tagChip = (kind, id) => `<span class="ctag ctag-${kind}">${icon(tagIco[kind], 12)}${esc(tagLabel(kind, id))}</span>`;
  const BUILT = { process: () => state.piGenerated, env: () => state.envGenerated, agent: () => state.agGenerated };
  const BUILT_AT = { process: "Process Intelligence (step 2)", env: "Simulation (step 3)", agent: "Agents (step 4)" };
  const builtKinds = () => ["process", "agent", "env"].filter((k) => BUILT[k]());
  const docTagCount = (d) => builtKinds().reduce((a, k) => a + d.tags[k].length, 0);
  const docInitials = (n) => n === "You" ? "Y" : n.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const docExt = (n) => (n.split(".").pop() || "").toLowerCase();
  const docState = (d) => d.state === "new" ? pill("new", `New in ${D.kb.draft}`) : d.state === "changed" ? pill("changed", `Changed in ${D.kb.draft}`) : pill("synced", `In ${D.kb.live}`);

  /* ── Folders: the knowledge base as a tree, like a file browser ──────────────
     Every document lives in one folder. Folders nest (Team files › Customer Service › Policies), the
     address and breadcrumbs follow the path (#/knowledge/<folder>), and a tick box on each folder and
     document says whether Barry reads it as context. "Learned by Barry" is read-only: what Barry builds
     itself from observed work, plus best practice and calls. */
  const KB_DEFAULT_FOLDERS = [
    ["mine", "My files", null], ["team", "Team files", null],
    ["cs", "Customer Service", "team"], ["cs-pol", "Policies", "cs"], ["cs-play", "Playbooks", "cs"],
    ["fin", "Finance", "team"], ["fin-pol", "Policies", "fin"], ["fin-play", "Playbooks", "fin"],
    ["sales", "Sales", "team"], ["ops", "Operations", "team"], ["hr", "HR", "team"],
    ["company", "Company-wide", null]
  ];
  const KB_DOC_HOME = { "doc-01": "cs-pol", "doc-02": "cs-pol", "doc-03": "cs-play", "doc-04": "fin-play", "doc-05": "company",
    "doc-06": "fin-pol", "doc-07": "fin-play", "doc-08": "sales", "doc-09": "hr", "doc-10": "ops" };
  const KB_SYS = { barry: ["Learned by Barry", null], "barry-best": ["Best practice", "barry"], "barry-calls": ["Calls and transcripts", "barry"] };
  if (!Array.isArray(D.kb.folders)) D.kb.folders = KB_DEFAULT_FOLDERS.map(([id, name, parent]) => ({ id, name, parent }));
  D.kb.docs.forEach((d) => { if (!d.folder || !D.kb.folders.some((f) => f.id === d.folder)) d.folder = KB_DOC_HOME[d.id] || "mine"; });

  const kbFolder = (id) => D.kb.folders.find((f) => f.id === id);
  const kbIsSys = (id) => !!KB_SYS[id];
  const kbKids = (id) => (id === "barry" ? ["barry-best", "barry-calls"] : D.kb.folders.filter((f) => f.parent === id).map((f) => f.id));
  const kbName = (id) => (!id ? "Knowledge base" : kbIsSys(id) ? KB_SYS[id][0] : (kbFolder(id) || {}).name || "Folder");
  const kbParent = (id) => (kbIsSys(id) ? KB_SYS[id][1] : (kbFolder(id) || {}).parent || null);
  const kbPath = (id) => { const p = []; let c = id, guard = 0; while (c && guard++ < 20) { p.unshift(c); c = kbParent(c); } return p; };
  const kbPathText = (id) => ["Knowledge base", ...kbPath(id).map(kbName)].join(" / ");
  const kbUnder = (id) => [id, ...(kbIsSys(id) ? [] : kbKids(id).flatMap(kbUnder))];
  const kbDocsIn = (id, deep) => D.kb.docs.filter((d) => (deep ? kbUnder(id).includes(d.folder) : d.folder === id));
  const kbReads = (d) => !d.off;
  // A folder's tick: on when Barry reads every document in it, mixed when some, off when none.
  const kbUseOf = (ds) => { if (!ds.length) return "on"; const n = ds.filter(kbReads).length; return n === ds.length ? "on" : n ? "mixed" : "off"; };
  const kbUse = (id) => kbUseOf(kbDocsIn(id, true));
  const kbTick = (st, attrs, label) => `<button type="button" class="kt-chk ${st}" role="checkbox" aria-checked="${st === "mixed" ? "mixed" : st === "on"}" aria-label="${esc(label)}" title="${st === "on" ? "Barry reads this" : st === "mixed" ? "Barry reads some of this" : "Barry doesn't read this"}" ${attrs}>${st === "on" ? icon("check", 12) : st === "mixed" ? "<i></i>" : ""}</button>`;
  const kbOpen = () => { try { return new Set(JSON.parse(localStorage.getItem("barry.kb.open") || '["team"]')); } catch { return new Set(["team"]); } };
  const kbSetOpen = (s) => { try { localStorage.setItem("barry.kb.open", JSON.stringify([...s])); } catch { /* private mode */ } };
  const kbCount = (id) => (id === "barry" || id === "barry-calls" ? "" : id === "barry-best" ? D.kb.practices.length : kbDocsIn(id, true).length);

  function kbTreeRows(ids, depth, open, cur) {
    return ids.map((id) => {
      const sys = kbIsSys(id), kids = kbKids(id), isOpen = kids.length > 0 && open.has(id);
      return `<div class="kt-row${id === cur ? " on" : ""}" style="--d:${depth}">
        ${kids.length ? `<button type="button" class="kt-car${isOpen ? " open" : ""}" data-kbt="${id}" aria-expanded="${isOpen}" aria-label="${isOpen ? "Close" : "Open"} ${esc(kbName(id))}">${icon("chevron", 12)}</button>` : '<span class="kt-car"></span>'}
        <a class="kt-link" href="#/knowledge/${id}"${id === cur ? ' aria-current="page"' : ""}>${icon(id === "barry" ? "spark" : "folder", 15)}<span>${esc(kbName(id))}</span><small>${kbCount(id)}</small></a>
        ${sys ? '<span class="kt-chk-gap"></span>' : kbTick(kbUse(id), `data-kbuse="${id}"`, `Barry reads ${kbName(id)}`)}
      </div>${isOpen ? `<div class="kt-kids" style="--d:${depth}">${kbTreeRows(kids, depth + 1, open, cur)}</div>` : ""}`;
    }).join("");
  }
  function kbTree(cur) {
    const open = kbOpen(), all = D.kb.docs;
    return `<aside class="kt" aria-label="Folders">
      <input class="kt-search" id="doc-search" type="search" placeholder="Search…" value="${esc(state.docSearch || "")}" aria-label="Search the knowledge base" autocomplete="off">
      <div class="kt-row kt-root${!cur && !(state.docSearch || "").trim() ? " on" : ""}" style="--d:0"><span class="kt-car"></span>
        <a class="kt-link" href="#/knowledge">${icon("book", 15)}<span>Everything</span><small>${all.length}</small></a>
        ${kbTick(kbUseOf(all), 'data-kbuse="*"', "Barry reads everything")}</div>
      <div class="kt-sep"></div>
      ${kbTreeRows([...kbKids(null), "barry"], 0, open, cur)}
    </aside>`;
  }

  // One row per document. In search results the folder path shows, so you can see where it lives.
  function kbDocRow(d, withPath) {
    const ctx = docTagCount(d) ? builtKinds().map((k) => d.tags[k].map((id) => tagChip(k, id)).join("")).join("") : "";
    const moveTo = D.kb.folders.map((f) => `<option value="${f.id}"${f.id === d.folder ? " selected" : ""}>${esc(kbPath(f.id).map(kbName).join(" / "))}</option>`).join("");
    return `<div class="kr kr-doc${kbReads(d) ? "" : " kr-off"}">
      ${kbTick(kbReads(d) ? "on" : "off", `data-kbdoc="${d.id}"`, `Barry reads ${d.name}`)}
      <span class="doc-ext doc-${docExt(d.name)}">${esc(docExt(d.name))}</span>
      <div class="kr-main"><b>${esc(d.name)}</b><small>${withPath ? `<a href="#/knowledge/${d.folder}">${esc(kbPathText(d.folder))}</a> · ` : ""}${esc(d.by)} · ${esc(d.at)} · ${esc(d.size)}${d.src !== "Uploaded" ? ` · ${esc(d.src)}` : ""}</small>
        ${ctx ? `<div class="ctags">${ctx}</div>` : ""}</div>
      <span class="kr-state">${docState(d)}</span>
      <span class="kr-acts"><button class="btn btn-sm" data-act="kb-tag" data-doc="${d.id}" aria-label="Use ${esc(d.name)} as context" ${builtKinds().length ? "" : 'disabled title="Tagging opens once processes are analysed"'}>${icon("plus", 14)} Tag</button>
        <label class="kr-move" title="Move to another folder">${icon("folder", 14)}<span>Move</span><select data-kbmove="${d.id}" aria-label="Move ${esc(d.name)} to another folder">${moveTo}</select></label></span>
    </div>`;
  }
  function kbFolderRow(id, withPath) {
    const sys = kbIsSys(id), n = kbDocsIn(id, true).length, sub = kbKids(id).length;
    const meta = id === "barry" ? "Built from observed work and connected systems" : id === "barry-best" ? `${D.kb.practices.length} ways of working` : id === "barry-calls" ? "Conversations people had with the Barry Task Agent"
      : `${sub ? `${sub} folder${sub === 1 ? "" : "s"} · ` : ""}${n} document${n === 1 ? "" : "s"}`;
    return `<div class="kr kr-folder">
      ${sys ? '<span class="kt-chk-gap"></span>' : kbTick(kbUse(id), `data-kbuse="${id}"`, `Barry reads ${kbName(id)}`)}
      <a class="kr-open" href="#/knowledge/${id}">${icon(id === "barry" ? "spark" : "folder", 17)}<div class="kr-main"><b>${esc(kbName(id))}</b><small>${withPath ? `${esc(kbPathText(kbParent(id)))} · ` : ""}${meta}</small></div>${icon("chevron", 14)}</a>
    </div>`;
  }

  // What Barry builds itself (read-only): sections from observed work, best practice and calls.
  function kbBarry(cur) {
    const K = D.kb;
    if (cur === "barry-calls") return window.BARRY_TASKS ? window.BARRY_TASKS.callsCard() : `<p class="muted">No calls yet.</p>`;
    if (cur === "barry-best") {
      if (!state.piGenerated) return `<div class="card card-pad kb-locked">${LOCK(16)}<div><b>Available after Process Intelligence</b><p class="muted">Barry needs analysed processes before you can mark a person's way of working, or a whole process, as best practice.</p></div></div>`;
      return `<p class="kb2-lede">Only the ways of working you mark go in. Each becomes procedures, rules and exceptions.</p>
        <div class="card"><table class="table bp-table"><thead><tr><th>Way of working</th><th>Marked by</th><th>Becomes</th><th>Feeds</th><th>Version</th><th class="right"></th></tr></thead><tbody>
        ${K.practices.length ? K.practices.map((b) => { const y = bpYield(b), env = bpEnvOf(b); return `<tr>
          <td><div class="doc-cell"><span class="bp-ico">${icon(b.kind === "employee" ? "person" : "branch", 15)}</span><div><b>${bpLabel(b)}</b><small>${b.note ? esc(b.note) : b.kind === "employee" ? "One person's observed runs" : "The common path and its variants"}</small></div></div></td>
          <td><b style="font-weight:500">${esc(b.by)}</b><div class="muted" style="font-size:12.5px">${esc(b.at)}</div></td>
          <td class="muted nowrap" style="font-size:12.5px">${y[0]} procedures<br>${y[1]} rules · ${y[2]} exceptions</td>
          <td>${env ? tagChip("env", env) : '<span class="muted" style="font-size:12.5px">No environment yet</span>'}</td>
          <td class="nowrap">${bpState(b)}</td>
          <td class="right"><button class="btn btn-sm" data-act="bp-toggle" data-kind="${b.kind}" data-proc="${b.proc}" ${b.emp ? `data-emp="${b.emp}"` : ""}>${icon("x", 14)} Remove</button></td></tr>`; }).join("")
        : `<tr><td colspan="6"><div class="empty" style="min-height:110px"><div><p>Nothing marked yet. Mark people or processes from Employees or Process Intelligence.</p></div></div></td></tr>`}
        </tbody></table></div>
        ${bpSuggestions().length ? `<div class="bp-suggest"><span class="eyebrow">Barry suggests</span><ul>${bpSuggestions().map((c) => `<li><span class="bp-ico">${icon(c.kind === "employee" ? "person" : "branch", 15)}</span><div><b>${bpLabel(c)}</b><small>${esc(c.why)}</small></div><button class="btn btn-sm" data-act="bp-toggle" data-kind="${c.kind}" data-proc="${c.proc}" ${c.emp ? `data-emp="${c.emp}"` : ""}>${icon("plus", 14)} Add</button></li>`).join("")}</ul></div>` : ""}`;
    }
    return `<p class="kb2-lede">Built by Barry from observed work and connected systems. It keeps itself up to date, so there is nothing to file here.</p>
      <div class="kb2-list">${["barry-best", "barry-calls"].map((id) => kbFolderRow(id)).join("")}
      ${D.knowledge.map((k) => `<div class="kr kr-sys"><span class="kt-chk-gap"></span><span class="kr-sysico">${icon(k.ico, 16)}</span>
        <div class="kr-main"><b>${esc(k.name)}</b><small>${esc(k.desc)} · ${esc(K.source[k.name] || "")}</small></div><span class="kr-n">${esc(k.count)}</span><span class="kr-state">${pill(k.state)}</span></div>`).join("")}</div>`;
  }

  // The right-hand side: breadcrumbs, the folder's actions, then its folders and documents.
  function kbMain(cur) {
    const raw = (state.docSearch || "").trim(), q = raw.toLowerCase();
    if (q) {
      const hits = D.kb.docs.filter((d) => [d.name, d.by, d.section, kbPathText(d.folder), ...d.tags.process.map((t) => tagLabel("process", t)), ...d.tags.agent.map((t) => tagLabel("agent", t)), ...d.tags.env].join(" ").toLowerCase().includes(q));
      const fold = D.kb.folders.filter((f) => f.name.toLowerCase().includes(q)), n = hits.length + fold.length;
      return `<div class="kb2-head"><nav class="kb2-crumbs" aria-label="Folder path"><a href="#/knowledge">Knowledge base</a><span class="sep">/</span><span aria-current="page">Search</span></nav>
          <div class="kb2-title"><h1>${n} result${n === 1 ? "" : "s"} for “${esc(raw)}”</h1></div></div>
        <div class="kb2-list">${fold.map((f) => kbFolderRow(f.id, true)).join("")}${hits.map((d) => kbDocRow(d, true)).join("")}
          ${n ? "" : `<div class="kb2-empty">${icon("file", 22)}<p>Nothing matches. Try a document name, a person, a folder or a process.</p></div>`}</div>`;
    }
    const sys = kbIsSys(cur), editable = !!cur && !sys;
    const crumbs = `<nav class="kb2-crumbs" aria-label="Folder path">${cur ? `<a href="#/knowledge">Knowledge base</a>` : `<span aria-current="page">Knowledge base</span>`}${kbPath(cur).map((id, i, a) => `<span class="sep">/</span>${i === a.length - 1 ? `<span aria-current="page">${esc(kbName(id))}</span>` : `<a href="#/knowledge/${id}">${esc(kbName(id))}</a>`}`).join("")}</nav>`;
    const title = editable && state.kbRename === cur ? `<input class="kb2-rename" id="kb-rename" value="${esc(kbName(cur))}" aria-label="Folder name" maxlength="60">` : `<h1>${esc(cur ? kbName(cur) : "Everything")}</h1>`;
    const kids = sys ? [] : kbKids(cur || null), docs = cur && !sys ? kbDocsIn(cur) : [];
    const deep = cur && !sys ? kbDocsIn(cur, true).length : D.kb.docs.length;
    const meta = sys ? "" : `<p class="kb2-meta">${kids.length ? `${kids.length} folder${kids.length === 1 ? "" : "s"} · ` : ""}${deep} document${deep === 1 ? "" : "s"}${cur ? "" : ". Tick what Barry reads; untick a folder to keep it out of every answer and simulation."}</p>`;
    const canDelete = editable && !kbKids(cur).length && !kbDocsIn(cur).length;
    const acts = sys ? "" : `<div class="kb2-acts">
        ${editable ? `<button class="btn btn-sm btn-ghost" data-kbrename="${cur}">Rename</button>` : ""}
        ${canDelete ? `<button class="btn btn-sm btn-ghost" data-kbdel="${cur}">Delete</button>` : ""}
        <button class="btn btn-sm" data-kbnew>${icon("plus", 14)} New folder</button>
        <button class="btn btn-sm btn-primary" data-act="kb-upload">${icon("upload", 14)} Upload${cur ? " here" : ""}</button></div>`;
    const newRow = state.kbNew ? `<div class="kr kr-folder kr-new"><span class="kt-chk-gap"></span>${icon("folder", 17)}<input id="kb-newf" placeholder="Folder name, then press Enter" maxlength="60" aria-label="New folder name"></div>` : "";
    const body = sys ? kbBarry(cur) : `<div class="kb2-list">${newRow}${kids.map((id) => kbFolderRow(id)).join("")}${cur ? "" : kbFolderRow("barry")}${docs.map((d) => kbDocRow(d)).join("")}
        ${cur && !kids.length && !docs.length && !state.kbNew ? `<div class="kb2-empty">${icon("folder", 22)}<p>This folder is empty. Upload a document here, or move one in from another folder.</p></div>` : ""}</div>`;
    return `<div class="kb2-head">${crumbs}<div class="kb2-title">${title}${acts}</div>${meta}</div>${body}`;
  }

  pages.knowledge = (fid) => {
    const K = D.kb, pending = K.changes.length;
    const cur = fid && (kbFolder(fid) || kbIsSys(fid)) ? fid : "";
    // Opening a folder unfolds it and its parents in the tree, so the tree always shows where you are.
    if (state.kbFolder !== cur) { state.kbNew = false; state.kbRename = null; if (cur) { const s = kbOpen(); kbPath(cur).forEach((id) => s.add(id)); kbSetOpen(s); } }
    state.kbFolder = cur;
    const crumbs = [["Home", "#/home"], cur ? ["Knowledge base", "#/knowledge"] : ["Knowledge base"], ...kbPath(cur).map((id, i, a) => (i === a.length - 1 ? [kbName(id)] : [kbName(id), `#/knowledge/${id}`]))];
    const upToDate = D.environments.filter((e) => !kbBehind(e)).length;
    return `${topbar(crumbs)}
    <div class="page kb2">
      <input type="file" id="kb-file" multiple hidden accept=".pdf,.doc,.docx,.xlsx,.xls,.csv,.pptx,.md,.txt">
      <div class="kb2-bar">
        ${icon("book", 15)}<b class="mono">knowledge/acme ${K.draft}</b>
        <span class="muted">${pending ? `Draft · ${pending} change${pending === 1 ? "" : "s"} since ${K.live}` : "Live"} · updated ${esc(K.updated)}</span>
        <span class="kb2-grow"></span>
        ${state.envGenerated ? `<button class="btn btn-sm ${pending ? "btn-coral" : ""}" data-act="kb-push-all" ${pending ? "" : "disabled"}>${icon("upload", 14)} ${pending ? `Send ${K.draft} to every simulation` : "Every simulation is up to date"}</button>` : `<span class="muted kb2-note">${LOCK(12)} Simulations get it after step 3</span>`}
      </div>
      <div class="kb2-wrap">
        ${kbTree(cur)}
        <section class="kb2-main"><div id="kb-main">${kbMain(cur)}</div>
      <details class="kb2-more">
        <summary>Versions and where it's used <span class="muted">${pending ? `${pending} change${pending === 1 ? "" : "s"} waiting in ${K.draft}` : `every simulation runs ${K.live}`}${state.envGenerated ? ` · ${upToDate} of ${D.environments.length} simulations up to date` : ""}</span></summary>
        <div class="kb2-more-body">
          <div><h3>${pending ? `Waiting in ${K.draft}` : "Changes"}</h3>
            ${pending ? `<ul class="kb-changes">${K.changes.map((c) => `<li>${pill(c[0])}<div><b>${esc(c[2])}</b><small>${esc(c[1])} · ${esc(c[3])} · ${esc(c[4])}</small></div></li>`).join("")}</ul>` : `<p class="muted">No changes waiting. The next upload or retag opens ${bumpV(K.live)}.</p>`}</div>
          <div><h3>Versions</h3><ul class="kb-versions">
            ${pending ? `<li><span class="mono on">${K.draft}</span><div><b>Draft</b><small>${pending} change${pending === 1 ? "" : "s"} · not sent yet</small></div>${pill("building", "Draft")}</li>` : ""}
            ${K.history.map((h, i) => `<li><span class="mono">${h[0]}</span><div><b>Sent ${esc(h[1])}</b><small>${h[2]} change${h[2] === 1 ? "" : "s"}</small></div>${i === 0 ? pill("live", "Live") : '<span class="muted" style="font-size:12px">Earlier</span>'}</li>`).join("")}</ul></div>
          ${state.envGenerated ? `<div class="kb2-more-wide"><h3>Where it's used</h3><div class="card"><table class="table"><thead><tr><th>Simulation</th><th>Built from</th><th>Context documents</th><th>Knowledge</th><th class="right"></th></tr></thead><tbody>
            ${D.environments.map((e) => `<tr><td><a class="cell-link mono" href="#/environments/${e.id}/knowledge">${e.id}</a><div class="muted" style="font-size:12.5px">${esc(e.title)} · ${e.version}</div></td>
              <td class="mono" style="font-size:12.5px">knowledge/acme ${D.kb.envKb[e.id]}</td><td class="muted">${envDocs(e.id).length}</td>
              <td>${kbBehind(e) ? pill("changed", `Behind ${K.draft}`) : pill("synced", "Up to date")}</td>
              <td class="right">${kbBehind(e) ? `<button class="btn btn-sm" data-act="kb-push-env" data-env="${e.id}">${icon("upload", 14)} Send ${K.draft}</button>` : '<span class="muted">—</span>'}</td></tr>`).join("")}
            </tbody></table></div></div>` : ""}
        </div>
      </details></section>
      </div>
    </div>`;
  };

  // Folder actions: open and close in the tree, tick what Barry reads, new folder, rename, delete, move.
  // The working side scrolls on its own (the tree and bar stay put), so redraws keep its scroll position.
  const kbScroll = () => { const m = $(".kb2-main"), t = $(".kt"); return [window.scrollY, m ? m.scrollTop : 0, t ? t.scrollTop : 0]; };
  const kbRestore = ([y, m, t]) => { window.scrollTo(0, y); const a = $(".kb2-main"), b = $(".kt"); if (a) a.scrollTop = m; if (b) b.scrollTop = t; };
  function kbRedraw() { if (!location.hash.startsWith("#/knowledge")) return; const sc = kbScroll(); $("#main").innerHTML = pages.knowledge(state.kbFolder); kbRestore(sc); }
  function kbSetUse(ds, on, label) {
    ds = ds.filter((d) => kbReads(d) !== on); if (!ds.length) return;
    ds.forEach((d) => { if (on) delete d.off; else d.off = true; if (d.state !== "new") d.state = "changed"; });
    kbChange("changed", ds[0].section, `${label} ${on ? "is read by Barry again" : "is no longer read by Barry"}${ds.length > 1 ? ` (${ds.length} documents)` : ""}`, "You");
  }
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest && ev.target.closest("[data-kbt],[data-kbuse],[data-kbdoc],[data-kbnew],[data-kbrename],[data-kbdel]");
    if (!el || !location.hash.startsWith("#/knowledge")) return;
    ev.preventDefault();
    if (el.dataset.kbt) { const s = kbOpen(), id = el.dataset.kbt; if (s.has(id)) s.delete(id); else s.add(id); kbSetOpen(s); return kbRedraw(); }
    if (el.dataset.kbuse) { const id = el.dataset.kbuse, ds = id === "*" ? D.kb.docs : kbDocsIn(id, true); kbSetUse(ds, kbUseOf(ds) !== "on", id === "*" ? "Everything" : kbName(id)); return kbRedraw(); }
    if (el.dataset.kbdoc) { const d = D.kb.docs.find((x) => x.id === el.dataset.kbdoc); if (d) kbSetUse([d], !kbReads(d), d.name); return kbRedraw(); }
    if (el.hasAttribute("data-kbnew")) { state.kbNew = true; kbRedraw(); const i = $("#kb-newf"); if (i) i.focus(); return; }
    if (el.dataset.kbrename) { state.kbRename = el.dataset.kbrename; kbRedraw(); const i = $("#kb-rename"); if (i) { i.focus(); i.select(); } return; }
    if (el.dataset.kbdel) {
      const f = kbFolder(el.dataset.kbdel); if (!f || kbKids(f.id).length || kbDocsIn(f.id).length) return;
      D.kb.folders = D.kb.folders.filter((x) => x.id !== f.id); saveKb(); toast(`Folder ${f.name} deleted`);
      location.hash = f.parent ? `#/knowledge/${f.parent}` : "#/knowledge";
    }
  });
  const kbCommitName = (input) => {
    if (input.id === "kb-newf" ? !state.kbNew : !state.kbRename) return; // already handled
    const name = input.value.trim();
    if (input.id === "kb-newf") {
      state.kbNew = false; if (!name) return kbRedraw();
      const parent = state.kbFolder && !kbIsSys(state.kbFolder) ? state.kbFolder : null, id = `f-${Date.now().toString(36)}`;
      D.kb.folders.push({ id, name, parent });
      if (parent) { const s = kbOpen(); s.add(parent); kbSetOpen(s); }
      saveKb(); kbRedraw(); toast(`Folder ${name} created in ${kbPathText(parent)}`);
    } else {
      const f = kbFolder(state.kbRename); state.kbRename = null;
      if (f && name && name !== f.name) { f.name = name; saveKb(); }
      kbRedraw();
    }
  };
  document.addEventListener("keydown", (ev) => {
    if (ev.target.id !== "kb-newf" && ev.target.id !== "kb-rename") return;
    if (ev.key === "Escape") { ev.target.value = ev.target.id === "kb-newf" ? "" : kbName(state.kbRename); kbCommitName(ev.target); }
    if (ev.key === "Enter") { ev.preventDefault(); kbCommitName(ev.target); }
  });
  document.addEventListener("focusout", (ev) => { if (ev.target.id === "kb-newf" || ev.target.id === "kb-rename") { const t = ev.target; setTimeout(() => kbCommitName(t), 0); } });
  document.addEventListener("change", (ev) => {
    const sel = ev.target.closest && ev.target.closest("[data-kbmove]"); if (!sel) return;
    const d = D.kb.docs.find((x) => x.id === sel.dataset.kbmove); if (!d || d.folder === sel.value) return;
    d.folder = sel.value; saveKb(); kbRedraw(); toast(`${d.name} moved to ${kbPathText(d.folder)}`);
  });

  // Documents an environment pulls in: tagged to it directly, or to one of its processes.
  const envDocs = (envId) => {
    const procs = D.processes.filter((p) => p.company === envId).map((p) => p.id);
    return D.kb.docs.filter((d) => !d.off && (d.tags.env.includes(envId) || d.tags.process.some((p) => procs.includes(p))));
  };
  // Context card for a process, agent or environment page.
  function ctxDocs(kind, id) {
    const docs = kind === "env" ? envDocs(id) : D.kb.docs.filter((d) => !d.off && d.tags[kind].includes(id));
    const via = (d) => kind === "env" && !d.tags.env.includes(id) ? ` · via ${esc(d.tags.process.map((p) => tagLabel("process", p)).filter((n) => D.processes.some((p) => p.name === n && p.company === id)).join(", "))}` : "";
    return `<div class="card ctx-docs">
      <div class="ctx-docs-head"><div><span class="eyebrow">Context from the knowledge base</span><h3>${docs.length} document${docs.length === 1 ? "" : "s"}</h3></div><a class="btn btn-sm" href="#/knowledge">${icon("book", 14)} Manage documents</a></div>
      ${docs.length ? `<ul>${docs.map((d) => `<li><span class="doc-ext doc-${docExt(d.name)}">${esc(docExt(d.name))}</span><div><b>${esc(d.name)}</b><small>Uploaded by ${esc(d.by)} · ${esc(d.at)}${via(d)}</small></div>${kind === "env" && !kbBehind(D.environments.find((x) => x.id === id) || {}) ? pill("synced", `In ${D.kb.envKb[id]}`) : docState(d)}</li>`).join("")}</ul>`
        : `<p class="muted ctx-empty">No documents tagged yet. Tag a policy, playbook or SLA in the knowledge base and it is pulled in here as context.</p>`}
    </div>`;
  }

  /* Tag sheet: choose which processes, agents and environments use a document */
  let tagDoc = null, tagFocus = null;
  document.body.insertAdjacentHTML("beforeend", `<aside class="drawer" id="tag-sheet" role="dialog" aria-modal="true" aria-labelledby="tag-title" aria-hidden="true">
    <div class="drawer-head"><div><span class="eyebrow">Use as context</span><h2 id="tag-title"></h2><p id="tag-sub"></p></div>
      <button class="x" data-act="tag-close" aria-label="Close">${icon("x", 16)}</button></div>
    <div class="drawer-body" id="tag-body"></div></aside>`);
  function tagBody(d) {
    return `${TAG_KINDS.map(([k, label, list]) => !BUILT[k]() ? `<fieldset class="tag-group"><legend>${icon(tagIco[k], 14)} ${label}</legend><p class="muted tag-locked">${LOCK(12)} Available after ${BUILT_AT[k]}.</p></fieldset>` : `<fieldset class="tag-group"><legend>${icon(tagIco[k], 14)} ${label}<span class="c">${d.tags[k].length} selected</span></legend>
      <div class="tag-opts ${k === "process" ? "two" : ""}">${list().map(([id, name, sub]) => `<label class="tag-opt"><input type="checkbox" data-tagkind="${k}" data-tagid="${id}" ${d.tags[k].includes(id) ? "checked" : ""}><span><b>${esc(name)}</b><small>${esc(sub)}</small></span></label>`).join("")}</div></fieldset>`).join("")}
      <p class="hint">Changes go into knowledge/acme ${D.kb.draft === D.kb.live ? bumpV(D.kb.live) : D.kb.draft}. Push it from the knowledge base and every tagged simulation rebuilds with the document as context.</p>`;
  }
  function openTag(id) {
    const d = D.kb.docs.find((x) => x.id === id); if (!d) return;
    tagDoc = d; tagFocus = document.activeElement;
    $("#tag-title").textContent = d.name;
    $("#tag-sub").textContent = `Uploaded by ${d.by} · ${d.at}. Pick where it is pulled in as context.`;
    $("#tag-body").innerHTML = tagBody(d);
    $("#scrim").classList.add("open"); $("#tag-sheet").classList.add("open"); $("#tag-sheet").setAttribute("aria-hidden", "false");
    setTimeout(() => $("#tag-sheet .x").focus(), 60);
  }
  function closeTag() {
    if (!$("#tag-sheet").classList.contains("open")) return;
    $("#tag-sheet").classList.remove("open"); $("#tag-sheet").setAttribute("aria-hidden", "true");
    if (!$("#connect").classList.contains("open")) $("#scrim").classList.remove("open");
    tagDoc = null; if (tagFocus && document.contains(tagFocus)) tagFocus.focus();
  }
  // Re-render the knowledge page in place, keeping scroll and search focus.
  function rerenderKb() {
    if (!location.hash.startsWith("#/knowledge")) return;
    const sc = kbScroll(), focused = document.activeElement && document.activeElement.id;
    $("#main").innerHTML = pages.knowledge(state.kbFolder);
    kbRestore(sc);
    if (focused === "doc-search") { const s = $("#doc-search"); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
  }
  function toggleTag(input) {
    const d = tagDoc; if (!d) return;
    const k = input.dataset.tagkind, id = input.dataset.tagid, list = d.tags[k];
    if (input.checked) { if (!list.includes(id)) list.push(id); } else d.tags[k] = list.filter((x) => x !== id);
    if (d.state !== "new") d.state = "changed";
    kbChange("changed", d.section, `${d.name} ${input.checked ? "now enriches" : "no longer feeds"} ${tagLabel(k, id)}`, d.name);
    const lg = input.closest("fieldset").querySelector("legend .c"); if (lg) lg.textContent = `${d.tags[k].length} selected`;
    rerenderKb();
  }
  const fileSize = (b) => b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";
  function addUploads(files) {
    if (!files.length) return;
    const added = [...files].map((f, i) => ({ id: `doc-u${Date.now()}${i}`, name: f.name, size: fileSize(f.size), by: "You", role: "Admin", at: "just now", src: "Uploaded",
      section: "Playbooks", state: "new", folder: state.kbFolder && kbFolder(state.kbFolder) ? state.kbFolder : "mine", tags: { process: [], agent: [], env: [] } }));
    D.kb.docs.unshift(...added);
    added.forEach((d) => kbChange("new", d.section, `${d.name} uploaded`, "You"));
    state.docSearch = "";
    rerenderKb();
    toast(`${added.length === 1 ? added[0].name : added.length + " documents"} added to ${kbPathText(added[0].folder)}. Tag where it is used`);
    openTag(added[0].id);
  }

  /* Best practice: people choose which ways of working go into the knowledge base ─── */
  // An admin marks one employee's way of doing a process, or a whole process, as best practice.
  // Only marked work becomes procedures, rules and exceptions, and reaches environments on push.
  const empById = (id) => D.employees.find((e) => e.id === id);
  const procByName = (n) => D.processes.find((p) => p.name === n);
  const bpFind = (kind, proc, emp) => D.kb.practices.find((b) => b.kind === kind && b.proc === proc && (kind === "process" || b.emp === emp));
  const bpLabel = (b) => {
    const p = procById(b.proc), e = b.emp && empById(b.emp);
    return b.kind === "employee" ? `${e ? who(e) : b.emp}'s way of ${p ? esc(p.name) : b.proc}` : `${p ? esc(p.name) : b.proc}, whole process`;
  };
  const bpPlain = (b) => bpLabel(b).replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  // What a practice becomes in the knowledge base, from the observed process shape.
  const bpYield = (b) => {
    const p = procById(b.proc); if (!p) return [0, 0, 0];
    const human = p.steps.filter((s) => s[3]).length + p.variants.filter((v) => v[3]).length;
    return b.kind === "employee" ? [p.steps.length, Math.max(1, human), p.variants.length - 1 || 1] : [p.steps.length + p.variants.length, human + 1, p.variants.length];
  };
  const bpEnvOf = (b) => { const p = procById(b.proc); return p && p.company; };
  const bpState = (b) => b.state === "new" ? pill("new", `New in ${D.kb.draft}`) : pill("synced", `In ${D.kb.live}`);

  function bpToggle(kind, proc, emp) {
    const ex = bpFind(kind, proc, emp);
    if (!charge("bp.update", { note: ex ? "Best practice removed" : "Best practice marked" })) return;
    if (ex) {
      D.kb.practices = D.kb.practices.filter((b) => b !== ex);
      kbChange("changed", "Playbooks", `${bpPlain(ex)} removed from best practice`, "You");
      toast(`Removed from the knowledge base. Goes out in ${D.kb.draft}`);
    } else {
      const b = { id: `bp-${Date.now()}`, kind, proc, emp: emp || null, by: "You", at: "just now", note: "", state: "new" };
      D.kb.practices.unshift(b);
      kbChange("new", "Playbooks", `${bpPlain(b)} marked as best practice`, "You");
      const y = bpYield(b);
      toast(`Added to knowledge/acme ${D.kb.draft}: ${y[0]} procedures, ${y[1]} rules, ${y[2]} exceptions`);
    }
    saveKb();
  }
  // Re-render whatever is on screen after a change, keeping the scroll position.
  function bpRefresh() {
    if (location.hash.startsWith("#/knowledge")) return rerenderKb();
    if (location.hash === "#/employees") { $("#emp-table").innerHTML = empTable(); return; }
    const y = window.scrollY; route(); window.scrollTo(0, y);
  }

  // The button used on process headers and employee rows.
  const bpBtn = (kind, proc, emp, small) => {
    const on = !!bpFind(kind, proc, emp);
    return `<button class="btn ${small ? "btn-sm" : ""} bp-btn ${on ? "on" : ""}" data-act="bp-toggle" data-kind="${kind}" data-proc="${proc}" ${emp ? `data-emp="${emp}"` : ""} aria-pressed="${on}"
      title="${on ? "In the knowledge base. Click to remove" : "Use as best practice in the knowledge base"}">${icon(on ? "check" : "book", small ? 14 : 16)} ${on ? "In knowledge base" : kind === "process" ? "Add process to knowledge base" : "Add their way"}</button>`;
  };

  // Best practice an environment or process learns from.
  function bpCard(kind, id) {
    const list = D.kb.practices.filter((b) => kind === "env" ? bpEnvOf(b) === id : b.proc === id);
    return `<div class="card ctx-docs">
      <div class="ctx-docs-head"><div><span class="eyebrow">Best practice from your people</span><h3>${list.length} in the knowledge base</h3></div><a class="btn btn-sm" href="#/knowledge">${icon("book", 14)} Manage</a></div>
      ${list.length ? `<ul>${list.map((b) => { const y = bpYield(b); return `<li><span class="bp-ico">${icon(b.kind === "employee" ? "person" : "branch", 15)}</span><div><b>${bpLabel(b)}</b><small>${y[0]} procedures · ${y[1]} rules · ${y[2]} exceptions · marked by ${esc(b.by)}, ${esc(b.at)}</small></div>${kind === "env" && !kbBehind(D.environments.find((x) => x.id === id) || {}) ? pill("synced", `In ${D.kb.envKb[id]}`) : bpState(b)}</li>`; }).join("")}</ul>`
        : `<p class="muted ctx-empty">Nothing marked yet. Mark an employee's way of working, or a process that works well, and it becomes procedures and rules here.</p>`}
    </div>`;
  }

  // Candidates Barry suggests: experts and strong processes that are not in yet.
  function bpSuggestions() {
    const out = [];
    D.employees.filter((e) => e.super).forEach((e) => e.wf.forEach((w) => {
      const p = procByName(w); if (p && p.status === "analysed" && !bpFind("employee", p.id, e.id)) out.push({ kind: "employee", proc: p.id, emp: e.id, why: `Expert · ${e.potential}% automation potential` });
    }));
    D.processes.filter((p) => p.status === "analysed" && p.auto >= 80 && !bpFind("process", p.id)).forEach((p) => out.push({ kind: "process", proc: p.id, why: `${p.auto}% automatable · ${p.supers} experts agree on the path` }));
    return out.slice(0, 5);
  }

  /* Employee sheet: pick which of a person's processes their way of working goes in for */
  let bpEmp = null, bpFocus = null;
  document.body.insertAdjacentHTML("beforeend", `<aside class="drawer" id="bp-sheet" role="dialog" aria-modal="true" aria-labelledby="bp-title" aria-hidden="true">
    <div class="drawer-head"><div><span class="eyebrow">Best practice</span><h2 id="bp-title"></h2><p id="bp-sub"></p></div>
      <button class="x" data-act="bp-close" aria-label="Close">${icon("x", 16)}</button></div>
    <div class="drawer-body" id="bp-body"></div></aside>`);
  function bpSheetBody(e) {
    const procs = e.wf.map(procByName).filter((p) => p && p.status === "analysed");
    return `<fieldset class="tag-group"><legend>${icon("branch", 14)} Their processes<span class="c">${procs.filter((p) => bpFind("employee", p.id, e.id)).length} in the knowledge base</span></legend>
      <div class="tag-opts">${procs.map((p) => { const b = { kind: "employee", proc: p.id, emp: e.id }, y = bpYield(b); return `<label class="tag-opt"><input type="checkbox" data-bpproc="${p.id}" ${bpFind("employee", p.id, e.id) ? "checked" : ""}><span><b>${esc(p.name)}</b><small>Becomes ${y[0]} procedures, ${y[1]} rules, ${y[2]} exceptions · feeds ${p.company || "no simulation yet"}</small></span></label>`; }).join("") || '<p class="muted">No analysed processes for this person yet.</p>'}</div></fieldset>
      <p class="hint">Only what you tick goes into the knowledge base. It lands in knowledge/acme ${D.kb.draft === D.kb.live ? bumpV(D.kb.live) : D.kb.draft}, and reaches the simulations when you push.</p>`;
  }
  function openBp(empId) {
    const e = empById(empId); if (!e) return;
    bpEmp = e; bpFocus = document.activeElement;
    $("#bp-title").innerHTML = `${who(e)}'s way of working`;
    $("#bp-sub").textContent = `${e.role}, ${e.dept}. Pick the processes where they set the standard.`;
    $("#bp-body").innerHTML = bpSheetBody(e);
    $("#scrim").classList.add("open"); $("#bp-sheet").classList.add("open"); $("#bp-sheet").setAttribute("aria-hidden", "false");
    setTimeout(() => $("#bp-sheet .x").focus(), 60);
  }
  function closeBp() {
    if (!$("#bp-sheet").classList.contains("open")) return;
    $("#bp-sheet").classList.remove("open"); $("#bp-sheet").setAttribute("aria-hidden", "true");
    if (!$("#connect").classList.contains("open") && !$("#tag-sheet").classList.contains("open")) $("#scrim").classList.remove("open");
    bpEmp = null; if (bpFocus && document.contains(bpFocus)) bpFocus.focus();
  }

  function kbPushEnv(id, btn, done) {
    const e = D.environments.find((x) => x.id === id); if (!e || !kbBehind(e)) { if (done) done(); return; }
    if (btn && !charge("env.rebuild", { note: id })) return; // kbPushAll charges the whole batch up front
    if (btn) { btn.disabled = true; btn.innerHTML = `<span class="spin"></span> Rebuilding`; }
    setTimeout(() => {
      D.kb.envKb[id] = D.kb.draft;
      if (e.status !== "draft") e.version = nextV(e);
      e.built = "just now";
      saveKb();
      toast(`${id} rebuilt as ${e.version} from knowledge/acme ${D.kb.draft}`);
      if (done) done();
      else { if (kbFinalize()) toast(`knowledge/acme ${D.kb.live} is now live in every environment`); rerenderKb(); }
    }, 1300);
  }
  function kbPushAll(btn) {
    const behind = D.environments.filter(kbBehind).length;
    if (behind && !charge("env.rebuild", { qty: behind, note: `${behind} simulation${behind === 1 ? "" : "s"} · knowledge/acme ${D.kb.draft}` })) return;
    btn.disabled = true; btn.innerHTML = `<span class="spin"></span> Pushing ${D.kb.draft}`;
    const queue = D.environments.filter(kbBehind).map((e) => e.id), n = queue.length;
    const next = () => {
      if (!queue.length) {
        kbFinalize();
        toast(`knowledge/acme ${D.kb.live} is live. ${n} simulation${n === 1 ? "" : "s"} rebuilt one version up`);
        rerenderKb();
        return;
      }
      kbPushEnv(queue.shift(), null, next);
    };
    next();
  }

  /* Simulation ───────────────────────────────────── */
  pages.environments = (id, tab) => (!state.envGenerated ? listenView("env") : id ? envDetail(id, tab || "overview") : envList());

  function envList() {
    return `${topbar([["Home", "#/home"], ["Simulation"]])}
    <div class="page">
      <div class="page-head"><div>
        <span class="eyebrow">Simulation</span>
        <h1>Simulation</h1>
        <p>Barry builds a simulation from the blueprint: look-alike versions of your apps, practice tasks from real work, checks a good result must pass, and your knowledge base. Agents practise here before they touch anything real. Each process gets its own simulation, and those roll up into one simulation per team, which is what agents connect to.</p>
      </div><div class="actions"><button class="btn" data-act="toast" data-msg="Knowledge base sent to every live simulation: builds queued">${icon("upload")} Send to simulations</button><button class="btn btn-primary po" data-act="connect">${icon("plug")} Use in your AI tools</button></div></div>
      <div class="grid g-4" style="margin-bottom:20px">
        ${kpi("Simulations", D.environments.length, "2 live · 1 building · 1 draft")}
        ${kpi("Tasks", D.environments.reduce((a, e) => a + e.tasks, 0), "from 11 workflows")}
        ${kpi("Verified", D.environments.reduce((a, e) => a + e.verified, 0), '<span class="up">+24</span> since last build')}
        ${kpi("Hours in simulations", `${Math.round(D.environments.reduce((a, e) => a + envHours(e.id), 0))}<small> h/wk</small>`, "of hands-on work in processes with a simulation")}
      </div>
      <div class="card">${envTable(D.environments, false)}</div>
    </div>`;
  }

  const ENV_TABS = [["overview", "Overview"], ["processes", "Processes"], ["knowledge", "Knowledge base"], ["tasks", "Tasks"], ["agents", "Agents"], ["builds", "Versions"], ["files", "Files", true], ["connect", "Use in your AI tools", true]];

  function envDetail(id, tab) {
    const e = D.environments.find((x) => x.id === id) || D.environments[0];
    const counts = { tasks: e.tasks, builds: D.builds.length, agents: e.agents, knowledge: D.knowledge.length, processes: procsOf(e.id).length, employees: procsOf(e.id).reduce((a, p) => a + p.people, 0) };
    return `${topbar([["Simulation", "#/environments"], [e.id]])}
    <div class="page">
      <div class="env-header">
        <span class="env-cube">${icon("cube", 22)}</span>
        <div><h1>${e.id}</h1>
          <div class="sub">${pill(e.status, e.status === "building" ? `Building ${e.progress}%` : null)}<span>${e.title}</span><span>·</span><span class="mono">${e.version}${e.status === "live" ? " (latest)" : ""}</span><span>·</span><span>built ${e.built}</span></div></div>
        <div class="actions"><button class="btn" data-act="share">${icon("share")} Share</button><button class="btn btn-primary po" data-act="connect" data-scope="${e.id}">${icon("plug")} Use in your AI tools</button></div>
      </div>
      <nav class="tabs" role="tablist">${ENV_TABS.map(([k, l, po]) => `<button role="tab" aria-selected="${k === tab}" class="${k === tab ? "on" : ""}${po ? " po" : ""}" data-href="#/environments/${e.id}/${k}">${l}${counts[k] != null ? `<span class="c">${counts[k]}</span>` : ""}</button>`).join("")}</nav>
      <div id="env-tab">${(envTabs[tab] || envTabs.overview)(e)}</div>
    </div>`;
  }

  const procEnvCard = (p) => `<a class="card card-pad pe-card" href="#/process/${p.id}/environment">
      <div class="pe-top"><span class="env-cube">${icon("cube", 15)}</span><span class="mono">${p.env ? p.env.id : "no environment"}</span>${p.env ? pill(p.env.status) : ""}</div>
      <h3>${esc(p.name)}</h3>
      <p class="muted">${p.env ? `${p.env.tasks} tasks · ${p.env.version}` : "Not built yet"} · ${p.people} people observed${D.forecast.byProcess[p.id] ? ` · ${Math.round(D.forecast.byProcess[p.id].real * 100)}% predicted real` : ""}</p></a>`;
  const nextV = (e) => "v" + (parseInt(e.version.slice(1), 10) + 1);

  const envTabs = {
    overview: (e) => `
      <div class="grid g-4" style="margin-bottom:20px">
        ${kpi("Tasks", e.tasks, `from ${procsOf(e.id).length} process simulations`)}
        ${kpi("Verified", `${Math.round((e.verified / e.tasks) * 100)}<small>%</small>`, `${e.verified} of ${e.tasks}`)}
        ${kpi("Tasks passed by agents", e.pass ? `${Math.round(e.pass * 100)}<small>%</small>` : "—", e.pass ? 'your best people: <span class="up">94%</span>' : "no runs yet")}
        ${kpi("Hours modelled", `${envHours(e.id).toFixed(1)}<small> h/wk</small>`, "observed hands-on work")}
      </div>
      ${anatomy(e)}
      <section class="section"><div class="section-head"><h2>Built from these process simulations</h2><p>Each process has its own simulation. They link here and share one knowledge base.</p></div>
        <div class="grid g-3">${procsOf(e.id).map(procEnvCard).join("")}</div>
      </section>`,

    processes: (e) => `<div class="grid g-3">${procsOf(e.id).map(procEnvCard).join("")}</div>
      <p class="hint">Analyse more processes in <a href="#/process">Process Intelligence</a> and build a simulation for each one. It links into ${e.id} automatically.</p>`,

    employees: (e) => { state.empCtx = procsOf(e.id).map((p) => p.id); return `<div id="emp-data">${empData(procsOf(e.id))}</div>`; },

    knowledge: (e) => `
      <div class="kb-push" id="kb-push">
        <div><h3>Central knowledge base</h3><p>${e.id} is built from knowledge/acme ${D.kb.envKb[e.id]}. ${kbBehind(e) ? `Push ${D.kb.draft} and Barry rebuilds it as ${nextV(e)}.` : "It is up to date with the latest version."} <a href="#/knowledge" style="color:var(--paper-100);text-decoration:underline">Open the knowledge base</a></p>
          <div class="progress"><span></span></div></div>
        <button class="btn ${kbBehind(e) ? "btn-coral" : ""}" data-act="push" data-env="${e.id}" ${kbBehind(e) ? "" : "disabled"}>${icon("upload")} ${kbBehind(e) ? `Push ${D.kb.draft} to ${e.id}` : "Up to date"}</button>
      </div>
      <div class="grid g-2" style="margin-bottom:16px">${bpCard("env", e.id)}${ctxDocs("env", e.id)}</div>
      <div class="card">${D.knowledge.map((k) => `
        <div class="kb-row">
          <span class="kb-ico">${icon(k.ico, 17)}</span>
          <div><b>${k.name}</b><small>${esc(k.desc)}</small></div>
          <span class="mono muted" style="font-size:12px">${k.count}</span>
          <span>${pill(k.state)}</span>
          <span class="muted" style="font-size:12.5px">${k.state === "new" ? "Not in env yet" : k.state === "changed" ? "Newer than " + e.version : "In " + e.version}</span>
        </div>`).join("")}</div>`,

    tasks: () => `
      <div class="toolbar"><div class="chips" id="task-filter">${["All", "Verified", "Revision", "Ready"].map((f, i) => `<button class="chip ${i === 0 ? "on" : ""}" data-taskfilter="${f.toLowerCase()}">${f}</button>`).join("")}</div><span class="spacer"></span><button class="btn btn-sm" data-act="toast" data-msg="QA run started on ${D.tasks.length} tasks">${icon("spark", 14)} Run QA</button></div>
      <div class="card" id="task-list">${taskRows("all")}</div>`,

    agents: (e) => {
      const list = e.id === "acme-service-desk" ? D.agents : [];
      if (!list.length) return `<div class="card card-pad"><div class="empty" style="min-height:220px"><div>${icon("agent", 40)}<p>No agents connected to ${e.id} yet.</p><button class="btn btn-primary btn-sm" data-act="connect" data-scope="${e.id}">${icon("plug", 14)} Connect an agent</button></div></div></div>`;
      return `<div class="grid g-2">${list.map(agentCard).join("")}</div>`;
    },

    builds: () => `<div class="card">
      <div class="build-row head"><span>Version</span><span>Change</span><span>When</span><span class="right">Tasks</span><span class="right">Pass rate</span></div>
      ${D.builds.map((b) => `<div class="build-row"><span class="vers"><span class="${b.cur ? "cur" : ""}">${b.v}</span>${b.cur ? '&nbsp;<span class="muted" style="font-size:12px">latest</span>' : ""}</span><span>${esc(b.note)}</span><span class="muted">${b.when}</span><span class="right num">${b.tasks}</span><span class="right mono">${b.pass}</span></div>`).join("")}</div>`,

    files: () => `<div class="card files">
      <div class="tree"><div class="tree-head"><span>Source</span><button class="btn btn-ghost btn-sm" data-act="toast" data-msg="Source download is not wired up in this demo" aria-label="Download source">${icon("download", 15)}</button></div><ul>${treeHtml(D.files)}</ul></div>
      <div class="code" id="code"><div class="empty"><div>${icon("file", 40)}<p>Select a file to view its contents</p></div></div></div>
    </div>`,

    connect: (e) => `<div class="grid g-2">
      <div class="card card-pad"><span class="eyebrow">MCP endpoint for this environment</span>
        <div class="copybox" style="margin-top:12px"><code>${D.mcp.url}?env=${e.id}</code><button data-copy="${D.mcp.url}?env=${e.id}">Copy</button></div>
        <p class="hint">Agents connected here see the copies of your apps, the tasks, the checks and the knowledge base pushed in ${e.version}. Sign-in is OAuth with your company SSO, so there are no keys to paste.</p>
        <button class="btn btn-primary" data-act="connect" data-scope="${e.id}" style="margin-top:8px">${icon("plug")} Open one-click connect</button>
      </div>
      <div class="card card-pad"><span class="eyebrow">Tools exposed</span><div class="tools-list" style="margin-top:12px">${D.mcp.tools.map((t) => `<span>${t}</span>`).join("")}</div></div>
    </div>`
  };

  function taskRows(filter) {
    const rows = D.tasks.filter((t) => filter === "all" || t.status === filter);
    return `<div class="task-row head"><span>Task</span><span>Workflow</span><span>Grader</span><span>Versions</span><span>Status</span></div>
      ${rows.map((t) => `<div class="task-row"><b>${esc(t.name)}</b><span class="muted">${esc(t.wf)}</span><span class="mono muted" style="font-size:12px">${t.grader}</span><span class="vers">${t.v.map((v, i) => `<span class="${i === t.v.length - 1 ? "cur" : ""}">${v}</span>`).join("")}</span><span>${pill(t.status)}</span></div>`).join("")}`;
  }

  function treeHtml(nodes) {
    return nodes.map((n) => n.dir
      ? `<li class="${n.open ? "open" : ""}"><button data-dir aria-expanded="${!!n.open}">${icon("chevron", 12, 'class="chev"')}${icon("folder", 16, 'class="fi" style="color:var(--ink-500)"')}${esc(n.name)}</button><ul>${treeHtml(n.children)}</ul></li>`
      : `<li><button data-file="${esc(n.name)}">${icon("chevron", 12, 'class="chev none"')}${fileIcon(n.name)}${esc(n.name)}${n.isNew ? '<span class="new">v4</span>' : ""}</button></li>`).join("");
  }
  function fileIcon(name) {
    const c = name.endsWith(".py") ? "#3B7C5A" : /\.(yaml|toml)$/.test(name) ? "#9A5F14" : name.endsWith(".json") ? "#D9902F" : name.endsWith(".md") ? "#4A4356" : "var(--ink-500)";
    return icon("file", 16, `class="fi" style="color:${c}"`);
  }
  function showFile(name) {
    const lines = D.fileContents[name] || [`# ${name}`, "# Preview not included in this demo"];
    const html = lines.map((l) => {
      let s = esc(l).replace(/&lt;k&gt;(.*?)&lt;\/k&gt;/g, '<span class="kw">$1</span>').replace(/&lt;s&gt;(.*?)&lt;\/s&gt;/g, '<span class="st">$1</span>').replace(/&lt;c&gt;(.*?)&lt;\/c&gt;/g, '<span class="cm">$1</span>');
      if (l.startsWith("#")) s = `<span class="cm">${s}</span>`;
      return `<span class="l">${s || " "}</span>`;
    }).join("");
    $("#code").innerHTML = `<div class="code-head">${fileIcon(name)} ${esc(name)}<span style="margin-left:auto" class="muted">read-only · generated by Barry</span></div><pre>${html}</pre>`;
    $$(".tree [data-file]").forEach((b) => b.classList.toggle("on", b.dataset.file === name));
  }

  /* Agents ────────────────────────────────────────────── */
  pages.agents = (id) => {
    if (!state.agGenerated) return listenView("ag");
    if (id === "releases") return releasesView();
    if (id && D.agents.some((x) => x.id === id)) return releaseDetail(D.agents.find((x) => x.id === id));
    return crewView();
  };
  function releaseDetail(a) {
    return `${topbar([["Agents", "#/agents"], ["Settings by process", "#/agents/releases"], [a.name]])}
      <div class="page">
        <div class="env-header"><span class="env-cube">${icon("agent", 22)}</span>
          <div><h1>${esc(a.name)}</h1><div class="sub">${agentPill(a)}<span class="mono">${a.id}</span><span>·</span><span>tested in <a href="#/environments/${a.env}">${a.env}</a></span></div></div>
          <div class="actions"><button class="btn btn-primary" data-act="toast" data-msg="Settings saved. ${a.env} ${nextV(D.environments.find((e) => e.id === a.env))} queued to re-test">Save settings</button></div></div>
        <div class="grid g-4" style="margin:22px 0">
          ${kpi("Tasks passed", `${Math.round(a.score * 100)}<small>%</small>`, `your best people: <span class="up">94%</span> · needs ${Math.round(PROVEN * 100)}% to go live`)}
          ${kpi("Practice runs", fmt(a.runs), "in the simulation")}
          ${kpi("Skills", a.skills.length, esc(a.skills.slice(0, 2).join(", ")) + (a.skills.length > 2 ? "…" : ""))}
          ${kpi("Approvals", a.approvals.filter((x) => x[2]).length, "points where a person decides")}
        </div>
        <div class="card card-pad" style="margin-bottom:16px;display:flex;gap:14px;align-items:center">${mod("blueprint")}<div><span class="eyebrow">Learned from</span><div style="font-weight:500;margin-top:4px">${esc(a.learnedFrom)}</div></div><a class="btn btn-sm" href="#/process" style="margin-left:auto">Open process map ${icon("arrow", 14)}</a></div>
        ${ctxDocs("agent", a.id)}
        <div class="section-head" style="margin-top:28px"><h2>Settings</h2><p>Approvals, limits and system access. No code.</p></div>
        ${agentConfig(a)}
      </div>`;
  }
  function releasesView() {
    return `${topbar([["Home", "#/home"], ["Agents", "#/agents"], ["Settings by process"]])}
    <div class="page">
      <div class="page-head"><div>
        <span class="eyebrow">Barry RL · step 4</span>
        <h1>Settings by process</h1>
        <p>Agents are grouped by the process they work in. Each group shares its approvals, limits and system access, and goes live together once it has passed the simulation.</p>
      </div></div>
      ${agTabs("releases")}
      <div class="grid g-4" style="margin-bottom:20px">
        ${kpi("Practice runs", fmt(D.agents.reduce((a, x) => a + x.runs, 0)), "in the simulation this month")}
        ${kpi("Agents at work", `${liveAgents()}<small> of ${crewMembers()}</small>`, `across ${D.agents.filter(isLive).length} live processes`)}
        ${kpi("Processes", D.agents.length, `${D.agents.filter((a) => a.score >= PROVEN).length} proven in the simulation`)}
        ${kpi("Waiting for a person", "3", "approvals right now")}
      </div>
      <div class="grid g-2">${D.agents.map(agentCard).join("")}</div>
    </div>`;
  }

  /* Deploy: the last step. Proven agents go live in the real systems. */
  const PROVEN = 0.85;
  const isLive = (a) => state.deployed.includes(a.id);
  const agentPill = (a) => isLive(a) ? pill("live", "Live") : pill(a.status);
  const deployPending = () => D.agents.filter((a) => a.score >= PROVEN && !isLive(a));
  function deployPanel() {
    const pending = deployPending(), approved = state.done[3], live = D.agents.filter(isLive);
    const head = pending.length ? `Put proven agents live in ${esc(D.org.name)}` : live.length ? `${liveAgents()} agents at work in ${esc(D.org.name)}` : "No release is proven yet";
    const action = !pending.length ? "" : approved ? `<button class="btn btn-coral" data-act="deploy">${icon("upload")} Put ${pending.reduce((n, a) => n + relMembers(a).length, 0)} agents live</button>`
      : `<span class="sb-hint">Approve the go-live plan above first</span>`;
    return `<div class="card deploy" id="deploy">
      <div class="deploy-head"><div><span class="eyebrow">Last step · Go live</span><h2>${head}</h2>
        <p>Agents are proven when they pass ${Math.round(PROVEN * 100)}% of the simulation's tasks for their process. It goes live in your real systems with the same approvals and limits it was tested with.</p></div>${action}</div>
      <ul class="deploy-list">${D.agents.map((a) => `<li data-agent="${a.id}"><span class="env-cube">${icon("agent", 16)}</span><div><b>${esc(a.name)}</b><small>${relMembers(a).length} agent${relMembers(a).length === 1 ? "" : "s"}: ${relMembers(a).map((m) => esc(m.name)).join(", ")}</small></div><span class="mono score">${Math.round(a.score * 100)}%</span>
        <span class="dstate">${isLive(a) ? pill("live", "Live in your systems") : a.score >= PROVEN ? pill("ready", "Proven · ready") : pill("draft", `Keeps practising · needs ${Math.round(PROVEN * 100)}%`)}</span></li>`).join("")}</ul>
    </div>`;
  }
  function runDeploy(btn) {
    const queue = deployPending().map((a) => a.id); if (!queue.length) return;
    btn.disabled = true; btn.innerHTML = `<span class="spin"></span> Going live`;
    const next = () => {
      if (!queue.length) { save(); toast(`${liveAgents()} agents are now at work in ${D.org.name}, with the same approvals and limits they were tested with`); const y = window.scrollY; route(); window.scrollTo(0, y); return; }
      const id = queue.shift(), li = $(`.deploy-list li[data-agent="${id}"] .dstate`);
      if (li) li.innerHTML = `<span class="pill pill-building"><span class="spin"></span>Going live</span>`;
      setTimeout(() => { state.deployed.push(id); if (li) li.innerHTML = pill("live", "Live in your systems"); next(); }, 1300);
    };
    next();
  }

  function agentCard(a) {
    return `<a class="card card-pad" href="#/agents/${a.id}" style="display:block">
      <div style="display:flex;gap:12px;align-items:center"><span class="env-cube">${icon("agent", 16)}</span><div><b style="font-weight:500">${esc(a.name)}</b><div class="muted" style="font-size:12.5px">${relMembers(a).map((m) => esc(m.name)).join(", ")} · ${relMembers(a).filter(memberLive).length} of ${relMembers(a).length} at work</div></div><span style="margin-left:auto">${agentPill(a)}</span></div>
      <p class="muted" style="margin:14px 0 12px">Learned from ${esc(a.learnedFrom)}</p>
      <div class="chips">${a.skills.map((s) => `<span class="app-mini">${esc(s)}</span>`).join("")}</div>
      <div style="display:flex;gap:18px;margin-top:14px;padding-top:12px;border-top:1px solid var(--line);font-size:13px;color:var(--ink-600)">
        <span><b style="color:var(--ink-900)">${Math.round(a.score * 100)}%</b> of tasks passed</span><span><b style="color:var(--ink-900)">${fmt(a.runs)}</b> practice runs</span><span><b style="color:var(--ink-900)">${a.guardrails.length}</b> limits</span></div>
    </a>`;
  }

  function agentConfig(a) {
    const tog = (on, label) => `<label class="toggle"><input type="checkbox" ${on ? "checked" : ""} aria-label="${esc(label)}"><span class="sw"></span></label>`;
    return `<div class="grid g-3">
      <div class="card"><div class="card-pad" style="padding-bottom:8px"><span class="eyebrow">System access</span></div>
        ${a.access.map((x) => { const s = D.sources.find((y) => x[0].startsWith(y.name.split(" ")[0])) || { color: "#5F5850", abbr: x[0][0] };
          return `<div class="source">${logoFor(x[0], s.abbr, s.color)}<div><b>${esc(x[0])}</b></div><div class="r"><select class="select" style="height:30px;font-size:12.5px;width:auto" aria-label="${esc(x[0])} access"><option>${esc(x[1])}</option><option>read</option><option>no access</option></select></div></div>`; }).join("")}
      </div>
      <div class="card"><div class="card-pad" style="padding-bottom:8px"><span class="eyebrow">Approvals</span></div>
        ${a.approvals.map((x) => `<div class="source"><div><b>${esc(x[0])}</b><small>Approved by ${esc(x[1])}</small></div><div class="r">${tog(x[2], x[0])}</div></div>`).join("")}
      </div>
      <div class="card"><div class="card-pad" style="padding-bottom:8px"><span class="eyebrow">Limits</span></div>
        ${a.guardrails.map((x) => `<div class="source"><div><b style="font-weight:500">${esc(x[0])}</b></div><div class="r">${tog(x[1], x[0])}</div></div>`).join("")}
      </div>
    </div>`;
  }

  /* Crew ──────────────────────────────────────────────── */
  // The agents Barry drafts per team from repeated paths in observed work. Their stage follows the
  // four-step process, so nothing here skips a lock: drafted after Process Intelligence, simulating
  // once environments are built, graded once agents are trained, live once deployed.
  const CREW_STAGES = [
    { k: "drafted", label: "Drafted", from: "Process Intelligence", note: "From repeated paths in observed work" },
    { k: "simulating", label: "Practising", from: "Simulation", note: "Practising on a safe copy of the process" },
    { k: "graded", label: "Proven", from: "Agents", note: "Compared with your best people" },
    { k: "live", label: "Live", from: "Go live", note: "Working in your systems, with approvals" }];
  const AUTONOMY = { alone: ["Works alone", "Same path almost every time, nothing leaves the company"],
    limit: ["Asks above the limit", "Rule-based, but money or records above a threshold wait for a person"],
    send: ["Asks before it sends", "Anything that reaches a customer, supplier or buyer waits for a person"] };
  const CREW_COLORS = ["#3E73BE", "#4A8043", "#9A5F14"];
  const crewSel = () => D.crews.find((c) => c.key === state.crew) || D.crews[0];
  const memberStage = (m) => !state.piGenerated ? -1 : !state.envGenerated ? 0 : !state.agGenerated ? 1 : state.deployed.includes(m.agent) ? 3 : (D.agents.find((x) => x.id === m.agent) || {}).score < PROVEN ? 1 : 2;
  const crewStage = (c) => Math.max(...c.members.map(memberStage));
  const crewColor = (c, m) => CREW_COLORS[c.members.indexOf(m) % CREW_COLORS.length];
  const crewAv = (c, m, s = "") => `<span class="crew-av${s}" style="--c:${crewColor(c, m)}" title="${esc(m.name)}">${esc(m.abbr || m.name[0])}</span>`;
  const crewMembers = () => D.crews.reduce((a, c) => a + c.members.length, 0);
  // An agent is live when the release it ships in has gone live; proven when that release passed its tests.
  const relOf = (m) => D.agents.find((x) => x.id === m.agent) || {};
  const relMembers = (a) => D.crews.flatMap((c) => c.members.filter((m) => m.agent === a.id));
  const memberLive = (m) => state.deployed.includes(m.agent);
  const liveAgents = () => D.crews.reduce((a, c) => a + c.members.filter(memberLive).length, 0);
  const provenAgents = () => D.crews.reduce((a, c) => a + c.members.filter((m) => relOf(m).score >= PROVEN).length, 0);
  state.crewQueue = state.crewQueue || {};

  function crewView() {
    const head = (actions = "") => `${topbar([["Home", "#/home"], ["Agents"]])}
    <div class="page">
      <div class="page-head"><div>
        <span class="eyebrow">Barry RL · step 4</span>
        <h1>Your agents</h1>
        <p>Each agent does one job for one team, learned from a path your people repeat. It practised in the simulation, and it asks a person first wherever your people use judgement.</p>
      </div><div class="actions">${actions}</div></div>
      ${agTabs("agents")}`;
    if (!state.piGenerated) {
      const cur = currentStep();
      return `${head()}
        <div class="card crew-empty">
          <span class="crew-empty-cursors" aria-hidden="true">${CREW_COLORS.map((c) => `<i style="--c:${c}"></i>`).join("")}</span>
          <span class="eyebrow">Day ${D.org.pilotDay} of ${D.org.pilotDays} · Barry Monitor live on ${D.org.seatsLive} seats</span>
          <h2>Barry is still watching how the work runs</h2>
          <p>Your crew is drafted from Process Intelligence. Barry needs the paths people repeat, where work waits on someone else, and the steps where people use judgement. That comes from the processes, so the crew appears once step 2 is generated.</p>
          <ul class="crew-signals">
            <li><b>Repeated paths</b><span>The same app sequence, run many times a day</span></li>
            <li><b>Rule-based share</b><span>How often the path is exactly the same</span></li>
            <li><b>Waiting</b><span>Handoffs that sit with another person</span></li>
            <li><b>Judgement</b><span>Steps that go a different way every time stay human</span></li>
          </ul>
          <a class="btn btn-primary" href="${STEPS[Math.min(cur, 1)].href}">${cur === 0 ? "Start with the Blueprint" : "Go to Process Intelligence"} ${icon("arrow")}</a>
        </div></div>`;
    }
    const c = crewSel(), st = crewStage(c), stage = CREW_STAGES[st];
    const nextStep = st < 2 ? STEPS[st + 2] : null;
    return `${head()}
      ${deployPanel()}
      <div class="crew-pipe card">${CREW_STAGES.map((s, i) => {
        const here = D.crews.flatMap((x) => x.members.filter((m) => memberStage(m) === i).map((m) => crewAv(x, m, " sm")));
        return `<div class="cp-stage${i === st ? " on" : i < st ? " past" : ""}">
          <div class="cp-top"><span class="cp-n">${i < st ? icon("check", 11) : i + 1}</span><b>${s.label}</b><span class="cp-count num">${here.length || ""}</span></div>
          <small>${s.note}</small>
          <div class="cp-avs">${here.join("") || `<span class="cp-wait">${i < st ? "Passed" : `After ${s.from}`}</span>`}</div>
        </div>`; }).join("")}
        <div class="cp-next">${nextStep ? `<span class="sb-hint">${CREW_STAGES[st + 1].label} starts with ${nextStep.label}</span><a class="btn btn-sm btn-primary" href="${nextStep.href}">Open ${nextStep.label} ${icon("arrow", 14)}</a>`
          : st === 2 ? `<span class="sb-hint">Live once the go-live is approved</span><button class="btn btn-sm btn-primary" data-act="goto-deploy">Put proven agents live ${icon("arrow", 14)}</button>`
          : `<span class="sb-final">${icon("check", 14)} ${D.crews.flatMap((x) => x.members).filter((m) => memberStage(m) === 3).length} agents at work in ${esc(D.org.name)}</span>`}</div>
      </div>

      <div class="crew-switch chips" role="tablist" aria-label="Teams">${D.crews.map((x) => `<button class="chip${x.key === c.key ? " on" : ""}" role="tab" aria-selected="${x.key === c.key}" data-act="crew-pick" data-crew="${x.key}">${esc(x.name)}<span class="c">${x.members.length}</span></button>`).join("")}</div>

      <div class="crew-layout">
        <section>
          <div class="section-head"><h2>${esc(c.name)} agents</h2><p>${esc(c.team)} · learned from ${c.people} people · ${pill(st === 3 ? "live" : st === 2 ? "ready" : st === 1 ? "building" : "draft", stage.label)}</p><a class="link" href="#/process/${c.process}">Open process map ${icon("arrow", 15)}</a></div>
          <div class="crew-roster">${c.members.map((m) => crewCard(c, m)).join("")}
            <article class="card crew-card human">
              <div class="cc-top"><span class="crew-av you">You</span><div><b>${esc(c.human.name)}</b><span class="eyebrow">Decides</span></div>${pill("new", "Human checkpoint")}</div>
              <p>${esc(c.human.keeps)}</p>
              <div class="cc-learned">${icon("observe", 14)}<span>${esc(c.human.why)}</span></div>
              <div class="cc-foot"><span class="cc-rule" style="--c:var(--coral-700)">Final say</span><span class="cc-hours num">${c.hours} h a week back</span></div>
            </article>
          </div>
        </section>
        <aside class="card crew-feed-card">
          <div class="cf-head"><span class="eyebrow">Activity</span>${st >= 1 ? `<span class="cf-live"><span class="live-dot"></span>${st === 3 ? "Live" : "In the simulation"}</span>` : ""}</div>
          <div class="crew-feed" id="crew-feed">${st >= 1 ? "" : `<p class="muted cf-empty">No activity yet. The crew starts working once ${esc(c.env)} is built in step 3.</p>`}</div>
        </aside>
      </div>

      <div class="grid g-2 crew-bottom">
        <section class="card crew-box">
          <div class="cb-head"><div><span class="eyebrow">${st >= 2 ? (st === 3 ? "Waiting for you" : "Held during testing") : "Approval rules"}</span><h3>${st >= 2 ? "Your call" : "What waits for a person"}</h3></div>
            ${st >= 2 ? `<span class="pill pill-coral"><span class="dot"></span>${c.queue.filter((q) => !state.crewQueue[q.id]).length} waiting</span>` : ""}</div>
          ${st >= 2 ? `<ul class="crew-queue">${c.queue.map((q) => queueRow(c, q, st)).join("")}</ul>
            <p class="muted cb-note">${st === 3 ? "Every decision is kept with the name of who said yes." :"Your calls during testing go back into practice, so the agents ask less over time."}</p>`
          : `<ul class="crew-rules">${Object.entries(AUTONOMY).map(([k, [t, d]]) => `<li><span class="cc-rule">${t}</span><span>${d}</span><span class="cr-who">${c.members.filter((m) => m.autonomy === k).map((m) => crewAv(c, m, " sm")).join("")}</span></li>`).join("")}</ul>
            <p class="muted cb-note">The queue fills once the agents are tested in step 4.</p>`}
        </section>
        ${crewReport(c, st)}
      </div>
    </div>`;
  };

  function crewCard(c, m) {
    const s = memberStage(m), a = D.agents.find((x) => x.id === m.agent), [rule] = AUTONOMY[m.autonomy];
    const status = s === 3 ? pill("live", "Live") : s === 2 ? (a && a.score < PROVEN ? pill("draft", "Keeps practising") : pill("ready", "Proven")) : s === 1 ? pill("building", "Practising") : pill("draft", "Drafted");
    const score = s >= 2 ? m.score : null;
    return `<article class="card crew-card" style="--c:${crewColor(c, m)}">
      <div class="cc-top">${crewAv(c, m)}<div><b>${esc(m.name)}</b><span class="eyebrow">${esc(m.role)}</span></div>${status}</div>
      <p>${esc(m.does)}</p>
      <div class="cc-learned">${icon("observe", 14)}<span>Learned from ${esc(m.learned.charAt(0).toLowerCase() + m.learned.slice(1))}</span></div>
      <dl class="cc-sig">${m.signals.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd class="num">${esc(v)}</dd></div>`).join("")}</dl>
      ${score != null ? `<div class="cc-score"><span>Tasks passed</span><div class="track"><i style="width:${Math.round(score * 100)}%"></i></div><b class="num">${Math.round(score * 100)}%</b></div>` : ""}
      <div class="cc-foot"><span class="cc-tools">${m.tools.map((t) => lg(t)).join("")}</span><span class="cc-rule" title="${esc(AUTONOMY[m.autonomy][1])}">${rule}${m.limit ? `: ${esc(m.limit)}` : ""}</span></div>
      <div class="cc-meta"><span>Release <a class="mono" href="#/agents/${m.agent}">${m.agent}</a></span><span class="num">${m.hours} h / wk</span></div>
    </article>`;
  }

  function queueRow(c, q, st) {
    const m = c.members.find((x) => x.key === q.who), done = state.crewQueue[q.id];
    return `<li class="${done ? "done" : ""}" data-q="${q.id}">${crewAv(c, m, " sm")}
      <div class="cq-txt">${done ? `<b>${done === "ok" ? "Approved by you" : "Sent back with a note"}</b><span>${st === 3 ? "Recorded with your name" : "Added to the agents' practice"}</span>`
        : `<b>${esc(m.name)} ${esc(q.title)}</b><span>${esc(q.why)}</span>`}</div>
      <div class="cq-btns">${done ? `<span class="cq-ok">${icon("check", 12)} On the record</span>`
        : `<span class="cq-wait po">Waiting for ${esc(D.org.name)}</span><span class="co"><button class="btn btn-sm btn-primary" data-act="crew-ok" data-q="${q.id}">Approve</button><button class="btn btn-sm" data-act="crew-no" data-q="${q.id}">Send back</button></span>`}</div>
    </li>`;
  }

  function crewReport(c, st) {
    const r = c.report, per = Math.round(r.tasks / r.approvals);
    const label = ["Estimate from observed work", "Projected from the simulation", "Test runs · week 49", "Week 49 in your systems"][st];
    return `<section class="card crew-box crew-report">
      <div class="cb-head"><div><span class="eyebrow">Weekly report · ${label}</span><h3>What these agents do in a week</h3></div>
        ${st >= 2 ? (state.crewSigned === c.key ? pill("live", "Signed off") : `<button class="btn btn-sm" data-act="crew-sign" data-crew="${c.key}">Sign off</button>`) : ""}</div>
      <div class="cr-kpis">
        <div><b class="num">${fmt(r.tasks)}</b><span>tasks done</span></div>
        <div><b class="num">${c.hours} h</b><span>back for the team</span></div>
        <div><b class="num">${per} : 1</b><span>tasks per approval</span></div>
        <div><b class="num">${r.redos}</b><span>redos</span></div>
      </div>
      <div class="cr-split">${c.members.map((m) => `<span style="--c:${crewColor(c, m)};flex:${m.hours}" title="${esc(m.name)} · ${m.hours} h"></span>`).join("")}</div>
      <div class="cr-legend">${c.members.map((m) => `<span><i style="background:${crewColor(c, m)}"></i>${esc(m.name)} ${m.hours} h</span>`).join("")}</div>
      <p class="muted cb-note">${st >= 2 ? `For ${esc(c.owner)} to sign off.` : "Becomes a real report once the agents are tested."}</p>
    </section>`;
  }

  let crewTimer = null;
  function startCrew() {
    stopCrew();
    const box = $("#crew-feed"); if (!box || !state.piGenerated) return;
    const c = crewSel(), st = crewStage(c); if (st < 1) return;
    let i = 0;
    const row = (back) => { const [k, t] = c.activity[i++ % c.activity.length], m = c.members.find((x) => x.key === k);
      return `<div class="cf-row"><time>${ago(back)}</time>${crewAv(c, m, " sm")}<span><b>${esc(m.name)}</b> ${esc(t)}</span></div>`; };
    for (let k = 0; k < 6; k++) box.insertAdjacentHTML("beforeend", row(k * 9 + 4));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    crewTimer = setInterval(() => { if (document.hidden) return; box.insertAdjacentHTML("afterbegin", row(0)); while (box.children.length > 8) box.lastElementChild.remove(); }, 2600);
  }
  function stopCrew() { if (crewTimer) clearInterval(crewTimer); crewTimer = null; }

  /* Live activity ─────────────────────────────────────────── */
  pages.feed = () => `${topbar([["Home", "#/home"], ["Live activity"]])}
    <div class="page">
      <div class="page-head"><div>
        <span class="eyebrow">Live activity</span>
        <h1>Live stream</h1>
        <p><span class="live-dot"></span>&nbsp; Workflow events as Barry observes them. Identities are pseudonymised at the source.</p>
      </div><div class="actions"><button class="btn" data-act="pause">${icon(state.feedPaused ? "play" : "pause")} ${state.feedPaused ? "Resume" : "Pause"} stream</button></div></div>
      <div class="card feed feed-live" id="feed-full"></div>
    </div>`;

  let feedTimer = null;
  let feedIdx = 0;
  const nameFor = (id) => (D.employees.find((e) => e.id === id) || {}).name || id;
  const feedList = () => D.feedTemplates.filter((t) => !t.agent || state.deployed.length);
  const ago = (sec) => new Date(Date.now() - sec * 1000).toTimeString().slice(0, 8);
  function feedRow(t, back = 0) {
    return `<div class="feed-row">
      <time>${ago(back)}</time>
      <div class="what"><b>${esc(state.showNames ? nameFor(t.who) : t.who)}</b> ${esc(t.act)} <span>· ${esc(t.wf)}</span></div>
      <span class="app-tag" ${t.agent ? 'style="background:var(--coral-100);color:var(--coral-700)"' : ""}>${t.agent ? icon("cube", 12) : lg(t.app)}${esc(t.app)}</span>
    </div>`;
  }
  function startFeed() {
    stopFeed();
    const targets = [$("#feed-mini"), $("#feed-full")].filter(Boolean);
    if (!targets.length) return;
    const limit = (el) => (el.id === "feed-mini" ? 7 : 24);
    const L = feedList();
    targets.forEach((el) => { for (let i = 0; i < limit(el); i++) el.insertAdjacentHTML("beforeend", feedRow(L[(feedIdx + i) % L.length], Math.round(i * 4.5 + (i * 7) % 3))); });
    feedTimer = setInterval(() => {
      if (state.feedPaused || document.hidden) return;
      feedIdx = (feedIdx + 1) % L.length;
      targets.forEach((el) => {
        el.insertAdjacentHTML("afterbegin", feedRow(L[feedIdx]));
        while (el.children.length > limit(el)) el.lastElementChild.remove();
      });
    }, 1800);
  }
  function stopFeed() { if (feedTimer) clearInterval(feedTimer); feedTimer = null; }

  /* Employees ─────────────────────────────────────────── */

  const MON_LATEST = "2.4.1";
  // Every tracked person is either Collecting (Barry Monitor is sending data) or has an Issue (update due or paused).
  const MON_STATE = { connected: pill("live", "Collecting"), update: pill("building", "Issue"), paused: pill("draft", "Issue") };
  const MON_WHY = { connected: "Sending data", update: "Update due", paused: "Paused on this laptop" };
  const empIssue = (e) => e.monitor[1] !== "connected";
  function empTable() {
    const q = state.empSearch.toLowerCase();
    const st = state.empStatus || "All";
    const rows = D.employees.filter((e) => (state.dept === "All" || e.dept === state.dept)
      && (st === "All" || (st === "Issue" ? empIssue(e) : !empIssue(e)))
      && (!q || (e.name + e.id + e.apps.join(" ") + e.role).toLowerCase().includes(q)));
    if (!rows.length) return `<div class="empty" style="min-height:200px"><p>No one matches that filter.</p></div>`;
    return `<table class="table"><thead><tr><th>Person</th><th>Team</th><th>Status</th><th>Main apps</th><th>Main work</th><th>Role in the playbook</th>${state.piGenerated ? '<th class="right">Knowledge base</th>' : ""}</tr></thead><tbody>
      ${rows.map((e) => `<tr>
        <td><div class="person"><span class="avatar">${state.showNames ? e.name.split(" ").map((p) => p[0]).join("") : e.id.slice(4, 6)}</span><span><b>${state.showNames ? esc(e.name) : e.id}</b><small>${esc(e.role)}</small></span></div></td>
        <td class="muted">${esc(e.dept)}</td>
        <td><div class="mon">${MON_STATE[e.monitor[1]]}<small>${MON_WHY[e.monitor[1]]} · v${e.monitor[0]} · last event ${esc(e.monitor[2])}</small></div></td>
        <td>${e.apps.map(appChip).join("")}</td>
        <td class="muted">${esc(e.wf[0])}</td>
        <td>${e.super ? pill("new", "Expert") : '<span class="muted" style="font-size:12.5px">Contributor</span>'}</td>
        ${!state.piGenerated ? "" : `<td class="right">${(() => { const n = D.kb.practices.filter((b) => b.emp === e.id).length; return `<button class="btn btn-sm bp-btn ${n ? "on" : ""}" data-act="bp-emp" data-emp="${e.id}">${icon(n ? "check" : "book", 14)} ${n ? `${n} in knowledge base` : "Add best practice"}</button>`; })()}</td>`}
      </tr>`).join("")}</tbody></table>`;
  }

  /* ── Security ───────────────────────────────────────── */
  // What Barry Shield sees about AI use, checked against the company's AI policy. Decisions persist.
  const S = D.security;
  const SEC_KEY = "barry.sec.v1";
  (() => {
    try {
      const v = JSON.parse(localStorage.getItem(SEC_KEY)); if (!v) return;
      S.findings.forEach((f) => { if (v.f && v.f[f.id]) f.state = v.f[f.id]; });
      S.tools.forEach((t) => { if (v.t && v.t[t.id]) t.status = v.t[t.id]; });
      S.grants.forEach((g) => { if (v.g && v.g[g.id]) [g.status, g.approved] = v.g[g.id]; });
      S.scripts.forEach((x) => { if (v.s && v.s[x.id] != null) x.reviewed = v.s[x.id]; });
    } catch { /* ignore */ }
  })();
  const saveSec = () => { try { localStorage.setItem(SEC_KEY, JSON.stringify({
    f: Object.fromEntries(S.findings.map((f) => [f.id, f.state])), t: Object.fromEntries(S.tools.map((t) => [t.id, t.status])),
    g: Object.fromEntries(S.grants.map((g) => [g.id, [g.status, g.approved]])), s: Object.fromEntries(S.scripts.map((x) => [x.id, x.reviewed])) })); } catch { /* ignore */ } };

  const SEV_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };
  const sev = (k) => `<span class="pill sev-${k}"><span class="dot"></span>${k[0].toUpperCase() + k.slice(1)}</span>`;
  const FSTATE = { open: () => pill("new", "Open"), investigating: () => pill("building", "Investigating"), resolved: () => pill("live", "Resolved") };
  const TSTATUS = { approved: "Approved", tolerated: "Tolerated", unapproved: "Unapproved", blocked: "Blocked" };
  const secOpen = () => S.findings.filter((f) => f.state !== "resolved").length;
  const empRec = (id) => D.employees.find((e) => e.id === id);
  const avatarOf = (e) => (state.showNames ? e.name.split(" ").map((p) => p[0]).join("") : e.id.slice(4, 6));
  const secPerson = (id) => { const e = empRec(id); return e ? `<div class="person"><span class="avatar">${avatarOf(e)}</span><span><b>${who(e)}</b><small>${esc(e.role)} · ${esc(e.dept)}</small></span></div>` : esc(id); };
  const whoChip = (id) => { const e = empRec(id); return e ? `<span class="who-chip"><span class="avatar">${avatarOf(e)}</span>${who(e)}</span>` : ""; };
  const toolLogo = (t) => (t.logo ? `<span class="source-logo img"><img src="assets/logos/${t.logo}.svg" alt="" loading="lazy"></span>`
    : logo(t.name.replace(/[^A-Za-z ]/g, "").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase(), "#5F5850"));
  const ruleOf = (id) => S.rules.find((r) => r.id === id);
  const RULE_TARGET = 90;
  const ruleMeter = (r) => `<div class="rule-meter ${r.ok >= RULE_TARGET ? "ok" : r.ok >= 75 ? "warn" : "bad"}"><div class="track"><span style="width:${r.ok}%"></span><em style="left:${RULE_TARGET}%" title="Target ${RULE_TARGET}%"></em></div><span class="v num">${r.ok}%</span></div>`;
  const ruleState = (r) => (r.ok >= RULE_TARGET ? pill("live", "Met") : r.ok >= 75 ? pill("building", "At risk") : pill("new", "Breached"));
  const SEC_TABS = [["overview", "Overview"], ["activity", "Alerts"], ["tools", "AI tools"], ["access", "Apps with access"], ["scripts", "Scripts"], ["policy", "Policy"], ["patterns", "Patterns"], ["install", "Install"]];
  const secCount = (k) => ({ activity: S.findings.filter((f) => f.state !== "resolved").length, tools: S.tools.length, access: S.grants.filter((g) => g.status === "active").length, scripts: S.scripts.length, policy: S.rules.length }[k]);
  const secView = { tab: "overview", id: null };

  pages.security = (tab, id) => {
    secView.tab = SEC_TABS.some((t) => t[0] === tab) || tab === "install" ? tab : "overview"; secView.id = id || null;
    return `${topbar([["Home", "#/home"], ["Barry Shield", "#/security"], [secView.tab === "install" ? "Install" : "Alerts and AI tools"]])}
    <div class="page">
      <div class="page-head"><div>
        <span class="eyebrow">Barry Shield · installs on its own</span>
        <h1>${secView.tab === "install" ? "Install Barry Shield" : "Alerts and AI tools"}</h1>
        <p>${secView.tab === "install" ? `Shield runs on its own. It does not need Barry Monitor, and it reports here within minutes of install.` : `What people at ${esc(D.org.name)} do with AI: the tools they use, the kind of data they put in, the apps they connect and the scripts they run, checked against your ${esc(S.policy.name)} ${S.policy.version}.`}</p>
      </div><div class="actions">${secView.tab === "install" ? "" : namesToggle()}</div></div>
      <nav class="tabs" role="tablist" aria-label="Security">${SEC_TABS.map(([k, l]) => `<button role="tab" aria-selected="${secView.tab === k}" class="${secView.tab === k ? "on" : ""}" data-href="#/security/${k}">${l}${secCount(k) != null ? `<span class="c">${secCount(k)}</span>` : ""}</button>`).join("")}</nav>
      <div id="sec-body">${secView.tab === "install" ? shieldInstall() : secBody()}</div>
    </div>`;
  };
  const secBody = () => ({ install: shieldInstall, overview: secOverview, activity: secActivity, tools: secTools, access: secAccess, scripts: secScripts, policy: secPolicy, patterns: secPatterns }[secView.tab])();
  const secRerender = () => { const b = $("#sec-body"); if (b) b.innerHTML = secBody();
    SEC_TABS.forEach(([k]) => { const c = $(`.tabs [data-href="#/security/${k}"] .c`); if (c) c.textContent = secCount(k); }); const n = $(".nav a[data-nav='#/security'] .count"); if (n) { n.textContent = secOpen(); n.hidden = !secOpen(); } };

  function secOverview() {
    const open = S.findings.filter((f) => f.state !== "resolved").sort((a, b) => SEV_ORDER[a.sev] - SEV_ORDER[b.sev]);
    const unapproved = S.tools.filter((t) => t.status === "unapproved").length, tolerated = S.tools.filter((t) => t.status === "tolerated").length;
    const met = S.rules.filter((r) => r.ok >= RULE_TARGET).length;
    const ng = S.grants.filter((g) => g.status === "active" && !g.approved).length;
    return `
      <div class="grid g-4" style="margin-bottom:20px">
        ${kpi("Open alerts", `${open.length}`, `${open.filter((f) => f.sev === "critical").length} critical · ${open.filter((f) => f.sev === "high").length} high`)}
        ${kpi("AI tools in use", S.tools.length, `${unapproved} unapproved · ${tolerated} tolerated`)}
        ${kpi("People using AI", `368<small> / ${D.org.seatsLive}</small>`, "59 sign in with personal accounts")}
        ${kpi("Policy rules met", `${met}<small> / ${S.rules.length}</small>`, `target ${RULE_TARGET}% · ${esc(S.policy.name)} ${S.policy.version}`)}
      </div>
      <div class="section-head"><h2>Needs attention</h2><p>Open alerts, most severe first</p><a class="link" href="#/security/activity">All AI activity ${icon("arrow", 14)}</a></div>
      <div class="card sec-list" style="margin-bottom:24px">${open.length ? open.slice(0, 4).map((f) => `
        <a class="sec-row" href="#/security/activity/${f.id}">
          ${sev(f.sev)}<span class="sec-row-main"><b>${esc(f.title)}</b><small>${who(empRec(f.emp))} · ${esc(f.tool)} · ${esc(f.at)}</small></span>${FSTATE[f.state]()}${icon("chevron", 16)}
        </a>`).join("") : `<div class="empty" style="min-height:120px"><p>No open alerts.</p></div>`}</div>
      <div class="grid sec-split" style="margin-bottom:24px">
        <div class="card card-pad">${secChart()}</div>
        <div class="card card-pad">
          <div class="sec-card-head"><h3>Policy at a glance</h3><a class="link" href="#/security/policy">Policy ${icon("arrow", 14)}</a></div>
          <ul class="sec-rules-mini">${S.rules.map((r) => `<li><span>${esc(r.rule)}</span>${ruleMeter(r)}</li>`).join("")}</ul>
        </div>
      </div>
      <div class="grid g-3" style="margin-bottom:24px">
        ${[["access", "Third-party apps", `${ng} apps reach company data without IT approval`, "Lovable has full Google Drive access"], ["scripts", "Local scripts", `${S.scripts.filter((x) => !x.reviewed).length} of ${S.scripts.length} scripts have no review`, "One emails customer data to a personal Gmail"], ["patterns", "Patterns", S.patterns[0].k, S.patterns[0].d.split(". ")[0] + "."]].map(([t, h, b, s]) => `
          <a class="card card-pad sec-jump" href="#/security/${t}"><span class="eyebrow">${h}</span><b>${esc(b)}</b><small>${esc(s)}</small><span class="go">${icon("arrow", 15)}</span></a>`).join("")}
      </div>
      <div class="card card-pad sec-privacy">
        <span class="sec-privacy-ico">${icon("eyeoff", 18)}</span>
        <div><h3>What Barry Shield sees</h3>
        <p><b>Reads:</b> the app or website, whether the account is company SSO or personal, the kind of data on the move (customer data, secrets, source code), its size and where it goes. <b>Never stores:</b> prompt text, file contents or screenshots. An alert records only the type of data detected, never the data itself. People are shown by pseudonym unless an admin reveals names, and each reveal is logged.</p></div>
      </div>`;
  }

  function secChart() {
    const W = S.weeks, max = Math.max(...W.map((w) => w[1] + w[2] + w[3])), last = W[W.length - 1], tot = last[1] + last[2] + last[3];
    const series = [["unapproved", "Unapproved", 3], ["tolerated", "Tolerated", 2], ["approved", "Approved", 1]];
    return `<div class="sec-card-head"><h3>AI sessions per week</h3><span class="muted" style="font-size:12.5px">by status of the tool used</span></div>
      <div class="legend">${series.map(([k, l, i]) => `<span><i class="sw-${k}"></i>${l} <b class="num">${fmt(last[i])}</b></span>`).join("")}</div>
      <div class="chart"><div class="tooltip" role="tooltip"></div>
        <div class="bars stack-bars" role="img" aria-label="AI sessions per week by tool status. Last week ${fmt(tot)} sessions, ${fmt(last[3])} in unapproved tools, up from ${fmt(W[0][3])} eight weeks ago.">
        ${W.map((w) => `<div class="b" tabindex="0" data-tip="<b>${w[0]}</b> · ${fmt(w[1] + w[2] + w[3])} sessions<br>Unapproved ${fmt(w[3])} · Tolerated ${fmt(w[2])} · Approved ${fmt(w[1])}"><span class="stk" style="height:${((w[1] + w[2] + w[3]) / max) * 100}%">
          <i class="sw-unapproved" style="flex:${w[3]}"></i><i class="sw-tolerated" style="flex:${w[2]}"></i><i class="sw-approved" style="flex:${w[1]}"></i></span></div>`).join("")}
        </div>
        <div class="chart-axis">${W.map((w) => `<span>${w[0]}</span>`).join("")}</div>
      </div>
      <p class="muted sec-chart-note">Unapproved sessions grew ${Math.round(last[3] / W[0][3])}× in eight weeks, from ${fmt(W[0][3])} to ${fmt(last[3])}, while approved use grew ${Math.round((last[1] / W[0][1] - 1) * 100)}%.</p>`;
  }

  function secFinding(f) {
    const r = ruleOf(f.rule), sc = S.scripts.find((x) => x.finding === f.id);
    const acts = f.state === "resolved" ? `<button class="btn btn-sm" data-act="sec-state" data-id="${f.id}" data-to="open">Reopen</button>`
      : `${f.state === "open" ? `<button class="btn btn-sm" data-act="sec-state" data-id="${f.id}" data-to="investigating">${icon("spark", 14)} Start investigation</button>` : ""}
         <button class="btn btn-sm btn-primary" data-act="sec-state" data-id="${f.id}" data-to="resolved">${icon("check", 14)} Mark resolved</button>`;
    return `<article class="card sec-f sev-edge-${f.sev}${f.state === "resolved" ? " is-resolved" : ""}" id="f-${f.id}">
      <header class="sec-f-head">${sev(f.sev)}<h3>${esc(f.title)}</h3><span class="sec-f-meta">${FSTATE[f.state]()}<span class="mono muted">${f.id} · ${esc(f.at)}</span></span></header>
      <p class="sec-f-sum">${esc(f.summary)}</p>
      <dl class="sec-facts">
        <div><dt>Person</dt><dd>${secPerson(f.emp)}</dd></div>
        <div><dt>AI tool</dt><dd>${esc(f.tool)}</dd></div>
        <div><dt>Data</dt><dd>${esc(f.data)}</dd></div>
        <div><dt>Went to</dt><dd>${esc(f.dest)}</dd></div>
        <div><dt>Policy rule</dt><dd><a href="#/security/policy">${r.id.replace("p", "Rule ")} · ${esc(r.rule)}</a></dd></div>
      </dl>
      <details class="sec-ev"${secView.id === f.id ? " open" : ""}><summary>${icon("trail", 15)} Evidence trail · ${f.steps.length} events</summary>
        <ol>${f.steps.map((s) => `<li><time class="mono">${esc(s[0])}</time><span><b>${esc(s[1])}</b>${s[2] ? `<small>${esc(s[2])}</small>` : ""}</span></li>`).join("")}</ol></details>
      <footer class="sec-f-acts">${acts}${sc ? `<a class="btn btn-sm btn-ghost" href="#/security/scripts">${icon("file", 14)} ${esc(sc.name)}</a>` : ""}
        <button class="btn btn-sm btn-ghost po" data-act="toast" data-msg="Ticket created in your PSA for ${esc(D.partner.name)} service desk, with the alert timeline attached (demo)">${icon("ticket", 14)} Create ticket in your PSA</button></footer>
    </article>`;
  }

  function secActivity() {
    const fl = state.secFilter || "active";
    const F = S.findings.filter((f) => (fl === "all" ? true : fl === "active" ? f.state !== "resolved" : f.state === fl))
      .sort((a, b) => (a.state === "resolved") - (b.state === "resolved") || SEV_ORDER[a.sev] - SEV_ORDER[b.sev]);
    const opts = [["active", "Open", S.findings.filter((f) => f.state !== "resolved").length], ["resolved", "Resolved", S.findings.filter((f) => f.state === "resolved").length], ["all", "All this quarter", S.findings.length]];
    return `<p class="sec-lead">Security-relevant actions inside AI tools and around them: customer data pasted into personal accounts, code and secrets leaving approved tools, and scripts that send company data out. Each alert lists every event Shield saw, in order.</p>
      <div class="toolbar"><div class="chips">${opts.map(([k, l, c]) => `<button class="chip ${fl === k ? "on" : ""}" data-act="sec-filter" data-v="${k}">${l}<span class="c">${c}</span></button>`).join("")}</div></div>
      <div class="sec-feed">${F.length ? F.map(secFinding).join("") : `<div class="card empty" style="min-height:160px"><p>Nothing here.</p></div>`}</div>`;
  }

  function secTools() {
    const fl = state.toolFilter || "all", ORDER = { unapproved: 0, tolerated: 1, blocked: 2, approved: 3 };
    const T = S.tools.filter((t) => fl === "all" || t.status === fl).sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.users - a.users);
    const opts = ["all", "approved", "tolerated", "unapproved", "blocked"];
    return `<p class="sec-lead">Every AI tool Barry Shield has seen in the last 30 days, who uses it and how they sign in. Change a tool's status to match your policy: Barry alerts on new sessions in unapproved or blocked tools.</p>
      <div class="toolbar"><div class="chips">${opts.map((k) => `<button class="chip ${fl === k ? "on" : ""}" data-act="tool-filter" data-v="${k}">${k === "all" ? "All" : TSTATUS[k]}<span class="c">${k === "all" ? S.tools.length : S.tools.filter((t) => t.status === k).length}</span></button>`).join("")}</div></div>
      <div class="card">${T.length ? `<table class="table"><thead><tr><th>Tool</th><th>Status</th><th>Sign-in</th><th class="right">People</th><th>Who uses it most</th><th>Teams</th><th class="right">Sessions / wk</th></tr></thead><tbody>
        ${T.map((t) => `<tr>
          <td><div class="sec-tool">${toolLogo(t)}<span><b>${esc(t.name)}</b><small>${esc(t.kind)}</small></span></div></td>
          <td><div class="sec-status"><select class="select select-sm st-${t.status}" data-tool="${t.id}" aria-label="Status of ${esc(t.name)}">${Object.keys(TSTATUS).map((k) => `<option value="${k}" ${t.status === k ? "selected" : ""}>${TSTATUS[k]}</option>`).join("")}</select></div></td>
          <td>${/personal/i.test(t.account) ? `<span class="sec-warn">${icon("alert", 14)} ${esc(t.account)}</span>` : `<span class="muted">${esc(t.account)}</span>`}</td>
          <td class="right num"><b>${t.users}</b></td>
          <td><div class="who-chips">${t.top.map(whoChip).join("")}${t.users > t.top.length ? `<span class="muted more">+${t.users - t.top.length}</span>` : ""}</div></td>
          <td class="muted sec-teams">${t.depts.map(esc).join(", ")}</td>
          <td class="right num">${fmt(t.sessions)} <small class="${t.trend > 0 ? "tr-up" : "tr-down"}">${t.trend > 0 ? "+" : ""}${t.trend}%</small></td>
        </tr>`).join("")}</tbody></table>` : `<div class="empty" style="min-height:160px"><p>No tools with that status.</p></div>`}</div>`;
  }

  function secAccess() {
    const G = [...S.grants].sort((a, b) => (a.status !== "active") - (b.status !== "active") || a.approved - b.approved || SEV_ORDER[a.risk] - SEV_ORDER[b.risk]);
    const act = S.grants.filter((g) => g.status === "active");
    return `<p class="sec-lead">Third-party web apps people connected to company accounts with OAuth: AI app builders like Lovable and Bolt.new, note-takers and automation tools. Each grant shows what the app can reach, who gave it and when it was last used.</p>
      <div class="grid g-3" style="margin-bottom:16px">
        ${kpi("Active grants", act.length, `${S.grants.length - act.length} revoked`)}
        ${kpi("Not approved by IT", act.filter((g) => !g.approved).length, "policy rule 5")}
        ${kpi("Broad access", act.filter((g) => g.scopes.some((s) => /all|Full|write|send/i.test(s))).length, "all files, full API, write or send")}
      </div>
      <div class="card"><table class="table"><thead><tr><th>App</th><th>Company account</th><th>What it can do</th><th>Granted by</th><th>Risk</th><th>IT approval</th><th class="right"></th></tr></thead><tbody>
        ${G.map((g) => `<tr class="${g.status === "revoked" ? "is-revoked" : ""}">
          <td><b>${esc(g.app)}</b><br><small class="muted">granted ${esc(g.granted)} · used ${esc(g.used)}</small></td>
          <td><span class="app-mini">${g.logo ? `<img class="lg" src="assets/logos/${g.logo}.svg" alt="" loading="lazy">` : ""}${esc(g.to)}</span></td>
          <td><div class="scope-chips">${g.scopes.map((s) => `<span class="scope ${/all|Full|write|send/i.test(s) ? "broad" : ""}">${esc(s)}</span>`).join("")}</div></td>
          <td>${whoChip(g.emp)}</td>
          <td>${sev(g.risk)}</td>
          <td>${g.status === "revoked" ? pill("draft", "Revoked") : g.approved ? pill("live", "Approved") : pill("new", "Not approved")}</td>
          <td class="right"><div class="sec-acts">${g.status === "revoked" ? `<button class="btn btn-sm" data-act="grant" data-id="${g.id}" data-do="restore">Undo</button>`
            : `${g.approved ? "" : `<button class="btn btn-sm" data-act="grant" data-id="${g.id}" data-do="approve">Approve</button>`}<button class="btn btn-sm btn-danger" data-act="grant" data-id="${g.id}" data-do="revoke">Revoke</button>`}</div></td>
        </tr>`).join("")}</tbody></table></div>`;
  }

  function secScripts() {
    const canLink = state.piGenerated && unlocked(1);
    const procName = (id) => (D.processes.find((p) => p.id === id) || {}).name;
    return `<p class="sec-lead">Scripts and automations found on laptops and in personal cloud accounts, with their owner, what they read and where they send it. Many are written with AI. Reviewed scripts are often the best candidates for a proper agent.</p>
      <div class="grid g-3" style="margin-bottom:16px">
        ${kpi("Scripts found", S.scripts.length, `${new Set(S.scripts.map((x) => x.emp)).size} owners`)}
        ${kpi("Without review", S.scripts.filter((x) => !x.reviewed).length, "policy rule 6")}
        ${kpi("Send data outside", S.scripts.filter((x) => /personal|lovable|gmail/i.test(x.sends)).length, "personal accounts or public apps")}
      </div>
      <div class="card"><table class="table"><thead><tr><th>Script</th><th>Owner</th><th>Runs</th><th>Reads → sends to</th><th>Built with</th><th>Risk</th><th class="right">Review</th></tr></thead><tbody>
        ${[...S.scripts].sort((a, b) => a.reviewed - b.reviewed || SEV_ORDER[a.risk] - SEV_ORDER[b.risk]).map((x) => `<tr>
          <td><b class="mono sec-script">${esc(x.name)}</b><br><small class="muted">${esc(x.kind)}</small>
            ${x.finding ? `<br><a class="sec-link" href="#/security/activity/${x.finding}">${icon("alert", 12)} Alert ${x.finding}</a>` : x.proc ? `<br>${canLink ? `<a class="sec-link ok" href="#/process/${x.proc}">${icon("spark", 12)} Automation candidate · ${esc(procName(x.proc))}</a>` : `<span class="sec-link ok">${icon("spark", 12)} Automation candidate</span>`}` : ""}</td>
          <td>${whoChip(x.emp)}</td>
          <td><span class="muted">${esc(x.where)}</span><br><small class="num">${fmt(x.runs)} runs / wk</small></td>
          <td class="sec-flow"><span>${esc(x.reads)}</span>${icon("arrow", 13)}<span class="${/personal|lovable/i.test(x.sends) ? "bad" : ""}">${esc(x.sends)}</span></td>
          <td class="muted">${esc(x.built)}</td>
          <td>${sev(x.risk)}</td>
          <td class="right">${x.reviewed ? `<button class="btn btn-sm bp-btn on" data-act="script-review" data-id="${x.id}" title="Undo review">${icon("check", 14)} Reviewed</button>` : `<button class="btn btn-sm" data-act="script-review" data-id="${x.id}">Mark reviewed</button>`}</td>
        </tr>`).join("")}</tbody></table></div>`;
  }

  function secPolicy() {
    const P = S.policy;
    return `<div class="card card-pad sec-policy-head">
        <span class="sec-policy-ico">${icon("doc", 20)}</span>
        <div><span class="eyebrow">Your policy</span><h3>${esc(P.name)} · ${P.version}</h3><p class="muted">Owned by ${esc(P.owner)} · updated ${esc(P.updated)}. Barry turned it into ${S.rules.length} rules and checks each one against Shield events every hour. Target: ${RULE_TARGET}% compliance.</p></div>
        <button class="btn btn-sm" data-act="toast" data-msg="Upload a new policy version and Barry re-reads the rules (demo)">${icon("upload", 14)} New version</button>
      </div>
      <div class="card" style="margin:16px 0 24px"><table class="table"><thead><tr><th>Rule</th><th>What Barry measures</th><th style="width:190px">Compliance this week</th><th class="right">Events</th><th>Status</th><th class="right"></th></tr></thead><tbody>
        ${S.rules.map((r, i) => `<tr>
          <td><span class="mono muted">${i + 1}</span>&nbsp; <b style="font-weight:600">${esc(r.rule)}</b></td>
          <td class="muted">${esc(r.measure)}</td>
          <td>${ruleMeter(r)}</td>
          <td class="right num">${fmt(r.events)}</td>
          <td>${ruleState(r)}</td>
          <td class="right"><a class="link-sm" href="#/security/${r.tab}">View ${icon("arrow", 13)}</a></td>
        </tr>`).join("")}</tbody></table></div>
      <div class="section-head"><h2>Not covered by your policy</h2><p>What Shield sees that no rule covers yet</p></div>
      <div class="grid g-3">${S.gaps.map((g) => `<div class="card card-pad sec-gap"><span class="sec-gap-ico">${icon("alert", 16)}</span><b>${esc(g[0])}</b><p class="muted">${esc(g[1])}</p></div>`).join("")}</div>`;
  }

  function secPatterns() {
    return `<p class="sec-lead">How people use AI in ways that matter for security, spotted across all Shield events rather than one alert at a time.</p>
      <div class="card card-pad" style="margin-bottom:20px">${secChart()}</div>
      <div class="grid g-3">${S.patterns.map((p) => `<a class="card card-pad sec-pattern" href="#/security/${p.tab}">
        <span class="v num">${esc(p.v)}</span><b>${esc(p.k)}</b><p class="muted">${esc(p.d)}</p><span class="link-sm">See the evidence ${icon("arrow", 13)}</span></a>`).join("")}</div>`;
  }

  function secAct(el) {
    const a = el.dataset.act;
    if (a === "sec-filter") { state.secFilter = el.dataset.v; return secRerender(); }
    if (a === "tool-filter") { state.toolFilter = el.dataset.v; return secRerender(); }
    if (a === "sec-state") {
      const f = S.findings.find((x) => x.id === el.dataset.id); f.state = el.dataset.to; saveSec();
      toast({ investigating: `${f.id} assigned to IT security for investigation`, resolved: `${f.id} resolved`, open: `${f.id} reopened` }[f.state]);
      return secRerender();
    }
    if (a === "grant") {
      const g = S.grants.find((x) => x.id === el.dataset.id), d = el.dataset.do;
      if (d === "revoke") g.status = "revoked"; else if (d === "restore") g.status = "active"; else g.approved = true;
      saveSec(); toast(d === "revoke" ? `${g.app} can no longer reach ${g.to}. ${who(empRec(g.emp))} has been told` : d === "approve" ? `${g.app} approved for ${g.to}` : `${g.app} access restored`);
      return secRerender();
    }
    if (a === "script-review") {
      const x = S.scripts.find((s) => s.id === el.dataset.id); x.reviewed = !x.reviewed; saveSec();
      toast(x.reviewed ? `${x.name} marked reviewed` : `${x.name} review undone`); return secRerender();
    }
  }

  /* ── Connect drawer ─────────────────────────────────── */
  const CLIENTS = [
    { k: "claude", n: "Claude", c: "#C2502A", a: "C" },
    { k: "claude-code", n: "Claude Code", c: "#221F1D", a: ">_" },
    { k: "cursor", n: "Cursor", c: "#2E2A27", a: "Cu" },
    { k: "chatgpt", n: "ChatGPT", c: "#1F5F4E", a: "G" },
    { k: "vscode", n: "VS Code", c: "#1F7FC4", a: "VS" },
    { k: "other", n: "Other", c: "#837A70", a: "{}" }
  ];

  const connectUrl = () => D.mcp.url + (state.scope === "all" ? "" : `?env=${state.scope}`);

  function connectSteps() {
    const url = connectUrl();
    const name = state.scope === "all" ? "barry" : `barry-${state.scope.replace("acme-", "")}`;
    const json = JSON.stringify({ mcpServers: { [name]: { url } } }, null, 2);
    const by = {
      claude: { btn: "Add to Claude", note: "Opens Claude and adds Barry as a custom connector. Approve once with your company SSO.", cmds: [["Connector URL", url]] },
      "claude-code": { btn: "Copy command", copy: `claude mcp add --transport http ${name} ${url}`, note: "Run it in a terminal. Claude Code opens the SSO sign-in the first time it calls Barry.", cmds: [["Terminal", `claude mcp add --transport http ${name} ${url}`]] },
      cursor: { btn: "Add to Cursor", note: "Opens Cursor's MCP settings with Barry filled in.", cmds: [["Or paste into .cursor/mcp.json", json, true]] },
      chatgpt: { btn: "Copy connector URL", copy: url, note: "In ChatGPT: Settings › Connectors › Add custom connector, then paste the URL.", cmds: [["Connector URL", url]] },
      vscode: { btn: "Add to VS Code", note: "Opens VS Code and installs Barry as an MCP server for your workspace.", cmds: [["Or run", `code --add-mcp '${JSON.stringify({ name, type: "http", url })}'`]] },
      other: { btn: "Copy config", copy: json, note: "Any MCP client that supports streamable HTTP and OAuth works.", cmds: [["MCP config", json, true]] }
    }[state.client];
    return `
      <div class="conn-status">${icon("check", 16)} <span><b>Barry MCP is live</b> · ${D.mcp.tools.length} tools · OAuth with company SSO, no API keys</span></div>
      <div class="step"><span class="sn">1</span><div><h4>Pick your client</h4>
        <div class="clients">${CLIENTS.map((c) => `<button class="client ${state.client === c.k ? "on" : ""}" data-client="${c.k}" aria-pressed="${state.client === c.k}"><span class="cl" style="background:${c.c}">${c.a}</span>${c.n}</button>`).join("")}</div></div></div>
      <div class="step"><span class="sn">2</span><div><h4>Choose what it can see</h4>
        <select class="select" id="scope-select" aria-label="Scope">
          <option value="all" ${state.scope === "all" ? "selected" : ""}>Whole company brain · blueprint, analytics, all environments</option>
          ${D.environments.map((e) => `<option value="${e.id}" ${state.scope === e.id ? "selected" : ""}>Simulation · ${e.id} (${e.version})</option>`).join("")}
        </select></div></div>
      <div class="step"><span class="sn">3</span><div><h4>Connect</h4>
        <button class="btn btn-coral oneclick" data-act="oneclick" data-copy-text="${esc(by.copy || "")}">${icon("plug")} ${by.btn}</button>
        <p class="hint">${by.note}</p>
        ${by.cmds.map((c) => `<div class="eyebrow" style="margin:14px 0 6px">${c[0]}</div><div class="copybox">${c[2] ? `<pre>${esc(c[1])}</pre>` : `<code>${esc(c[1])}</code>`}<button data-copy="${esc(c[1])}">Copy</button></div>`).join("")}
      </div></div>
      <div class="step"><span class="sn">${icon("check", 14)}</span><div><h4>Then just ask</h4>
        <div class="copybox" style="background:var(--paper-200);color:var(--ink-800)"><code>"Which three Customer Service workflows should we automate first, and is there an environment for them?"</code></div>
        <div class="eyebrow" style="margin:16px 0 8px">Tools exposed</div>
        <div class="tools-list">${D.mcp.tools.map((t) => `<span>${t}</span>`).join("")}</div></div></div>`;
  }

  let lastFocus = null;
  function openConnect(scope) {
    lastFocus = document.activeElement;
    if (scope) state.scope = scope;
    $("#connect-body").innerHTML = connectSteps();
    $("#scrim").classList.add("open");
    $("#connect").classList.add("open");
    $("#connect").setAttribute("aria-hidden", "false");
    setTimeout(() => $("#connect .x").focus(), 60);
  }
  function closeConnect() {
    if (!$("#connect").classList.contains("open")) return;
    $("#scrim").classList.remove("open");
    $("#connect").classList.remove("open");
    $("#connect").setAttribute("aria-hidden", "true");
    if (lastFocus) lastFocus.focus();
  }

  /* Phone menu: the sidebar slides in over the page */
  function toggleMenu() {
    const open = !document.body.classList.contains("menu-open");
    document.body.classList.toggle("menu-open", open);
    $("#scrim").classList.toggle("open", open);
    $$(".burger").forEach((b) => b.setAttribute("aria-expanded", open));
    if (open) setTimeout(() => { const a = $("#sidebar a.active") || $("#sidebar a"); if (a) a.focus(); }, 60);
  }
  function closeMenu() {
    if (!document.body.classList.contains("menu-open")) return;
    document.body.classList.remove("menu-open");
    if (!$("#connect").classList.contains("open")) $("#scrim").classList.remove("open");
    $$(".burger").forEach((b) => b.setAttribute("aria-expanded", "false"));
  }

  /* ── Toast / copy / export ──────────────────────────── */
  let toastT;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove("show"), 2400);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast("Copied to clipboard"); }
    catch { toast("Couldn't copy: select the text and copy it by hand"); }
  }


  /* ── Teams ──────────────────────────────────────────── */
  // Team totals only. Barry never scores or ranks a person; names stay hidden unless an admin reveals them, and each reveal is logged.
  const teamReady = (t) => { const B = D.blueprint, raw = B.teams.reduce((a, x) => a + x[1] * x[2][0], 0); return Math.round((t[1] * t[2][0] * B.ready) / raw); };
  const namesToggle = () => `<label class="toggle po" title="Needs a second approval from the client's data protection officer"><input type="checkbox" id="names-toggle" ${state.showNames ? "checked" : ""}><span class="sw"></span> Reveal names (needs DPO approval, logged)</label>`;
  pages.teams = () => {
    const B = D.blueprint, emp = (t) => D.employees.filter((e) => e.dept === t);
    const apps = (t) => [...new Set(emp(t).flatMap((e) => e.apps))].slice(0, 3);
    const mix = (m) => `<div class="mix" role="img" aria-label="${B.rules.map((k, i) => `${k[1]} ${m[i]}%`).join(", ")}">${m.map((v, i) => `<span style="flex:${v};background:${B.rules[i][2]}" title="${B.rules[i][1]} ${v}%"></span>`).join("")}</div>`;
    const onLatest = D.employees.filter((e) => e.monitor[0] === MON_LATEST).length, due = D.employees.filter((e) => e.monitor[1] === "update").length, paused = D.employees.filter((e) => e.monitor[1] === "paused").length;
    const depts = ["All", ...D.departments];
    return `${topbar([["Home", "#/home"], ["Teams"]])}
    <div class="page">
      <div class="page-head"><div>
        <span class="eyebrow">Barry Monitor</span>
        <h1>Teams</h1>
        <p>How each team at ${esc(D.org.name)} spends its week, shown as team totals. Barry never scores or ranks individual people. Names stay hidden unless an admin reveals them, and every reveal is logged.</p>
      </div></div>
      <div class="grid g-4" style="margin-bottom:20px">
        ${kpi("Teams observed", B.teams.length, `${D.org.seatsLive} of ${fmt(D.org.seats)} laptops reporting`)}
        ${kpi("Work observed", hrs(N.observed()), "last full week, all teams")}
        ${kpi("Could go to AI", state.bpGenerated ? hrs(N.ready()) : "—", state.bpGenerated ? `${Math.round((N.ready() / N.observed()) * 100)}% of observed work` : "after step 1, the Blueprint")}
        ${kpi("People tracked", `${D.employees.length - due - paused}<small> collecting</small>`, `${due + paused} with an issue · ${due} update due · ${paused} paused`)}
      </div>
      <div class="card" style="margin-bottom:12px"><table class="table"><thead><tr><th>Team</th><th class="right">Hours a week</th><th>How rule-bound the work is</th><th class="right">Could go to AI</th><th>Main apps</th></tr></thead><tbody>
        ${B.teams.map((t) => `<tr><td><b>${esc(t[0])}</b></td><td class="right num">${fmt(t[1])} h</td><td style="min-width:200px">${mix(t[2])}</td>
          <td class="right num">${state.bpGenerated ? `${fmt(teamReady(t))} h <small class="muted">${Math.round((teamReady(t) / t[1]) * 100)}%</small>` : '<span class="muted">after step 1</span>'}</td>
          <td>${apps(t[0]).map(appChip).join("")}</td></tr>`).join("")}
      </tbody></table></div>
      <div class="mix-legend">${B.rules.map((k) => `<span><i style="background:${k[2]}"></i><b>${k[1]}</b> ${esc(k[3])}</span>`).join("")}</div>
    </div>`;
  };

  /* ── Rollout ─────────────────────────────────────────── */
  // Where Barry Monitor is installed: every tracked person, their Monitor version and whether it is collecting.
  /* Seats whose laptop isn't sending data yet: the difference between seats and laptops reporting.
     Shown by pseudonym and laptop name, never by name (names need a DPO-approved reveal). */
  const ND_STATES = [["missing", "Not installed", "Push the Barry app from your device manager"], ["failed", "Install failed", "macOS blocked it: approve the Barry system extension in your MDM profile"],
    ["signin", "Waiting for sign-in", "Installed. The person still has to sign in with your company account"], ["offline", "Laptop offline", "Not seen online for 14 days"]];
  function notDeployed() {
    const n = Math.max(0, (D.org.seats || 0) - (D.org.seatsLive || 0)), depts = D.departments && D.departments.length ? D.departments : ["Operations"];
    let h = 0; for (const ch of D.org.name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const r = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
    const pre = (D.org.initials || "BA").toUpperCase();
    return Array.from({ length: n }, (_, i) => {
      const x = r(), st = x < 0.55 ? ND_STATES[0] : x < 0.72 ? ND_STATES[1] : x < 0.9 ? ND_STATES[2] : ND_STATES[3];
      return { id: `EMP-N${String(10 + ((i * 37) % 89)).padStart(2, "0")}`, team: depts[Math.floor(r() * depts.length)], laptop: `${pre}-MBP-${1000 + Math.floor(r() * 8999)}`, st,
        since: ["2 days", "4 days", "1 week", "2 weeks"][Math.floor(r() * 4)] };
    });
  }
  // Shared with Settings › Barry Monitor (workspace.js).
  window.BARRY_ROLLOUT = { notDeployed, latest: MON_LATEST, states: ND_STATES };
  function notDeployedCard() {
    const rows = notDeployed(), shown = rows.slice(0, 40);
    if (!rows.length) return `<section class="card card-pad nd-card" id="not-deployed"><span class="ap-t">${icon("check", 15)} Every laptop is sending data</span><p class="muted">All ${fmt(D.org.seats)} seats have Barry Monitor running.</p></section>`;
    const count = (k) => rows.filter((x) => x.st[0] === k).length;
    return `<section class="card nd-card" id="not-deployed">
      <div class="ap-head"><span class="ap-t">${icon("download", 15)} Not deployed yet <span class="nd-n">${rows.length}</span></span><small>People with a Barry seat whose laptop isn't sending data yet. Shown by pseudonym and laptop name; names show only after a DPO-approved reveal.</small></div>
      <div class="toolbar"><div class="chips">${ND_STATES.filter(([k]) => count(k)).map(([k, l]) => `<span class="chip">${l}<span class="c">${count(k)}</span></span>`).join("")}</div><span class="spacer"></span>
        <button class="btn btn-sm" data-nd="copy">${icon("download", 14)} Copy install command</button><button class="btn btn-primary btn-sm" data-nd="remind-all">Remind all ${rows.length}</button></div>
      <div class="tbl-scroll"><table class="table nd-table"><thead><tr><th>Person</th><th>Team</th><th>Laptop</th><th>Status</th><th>What to do</th><th>Waiting</th><th class="right"></th></tr></thead><tbody>
        ${shown.map((x) => `<tr><td><div class="person"><span class="avatar">${x.id.slice(4, 6)}</span><b>${x.id}</b></div></td><td class="muted">${esc(x.team)}</td><td class="mono-cell">${x.laptop}</td>
          <td><span class="nd-st nd-${x.st[0]}">${x.st[1]}</span></td><td class="muted nd-do">${x.st[2]}</td><td class="muted">${x.since}</td>
          <td class="right"><button class="btn btn-sm btn-ghost" data-nd="remind" data-id="${x.id}">Remind</button></td></tr>`).join("")}
      </tbody></table></div>
      ${rows.length > shown.length ? `<p class="muted nd-more">Showing ${shown.length} of ${rows.length}. Export the full list from Reports › Monitor coverage.</p>` : ""}
    </section>`;
  }
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-nd]"); if (!b) return;
    const k = b.dataset.nd;
    if (k === "copy") { try { navigator.clipboard.writeText("sudo installer -pkg BarryApp.pkg -target /"); } catch { /* no clipboard */ } return toast("Install command copied. Push it with your device manager"); }
    if (k === "remind") { b.textContent = "Reminded"; b.disabled = true; return toast(`Reminder sent to ${b.dataset.id}`); }
    if (k === "remind-all") { document.querySelectorAll('[data-nd="remind"]').forEach((x) => { x.textContent = "Reminded"; x.disabled = true; }); b.disabled = true; return toast("Reminders sent to everyone not deployed yet"); }
  });

  pages.rollout = (sub) => {
    if (sub === "pending") setTimeout(() => { const el = $("#not-deployed"); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); }, 120);
    const onLatest = D.employees.filter((e) => e.monitor[0] === MON_LATEST).length, due = D.employees.filter((e) => e.monitor[1] === "update").length, paused = D.employees.filter((e) => e.monitor[1] === "paused").length;
    const depts = ["All", ...D.departments], sh = D.shield;
    return `${topbar([["Home", "#/home"], ["Rollout"]])}
    <div class="page">
      <div class="page-head"><div>
        <span class="eyebrow">Barry Monitor · Rollout</span>
        <h1>Rollout</h1>
        <p>Where Barry is installed at ${esc(D.org.name)}: every person Barry Monitor tracks, the version on their laptop and whether it is sending data.</p>
      </div><div class="actions">${sh.devices ? `<a class="btn btn-sm po" href="#/security/install">${icon("download", 14)} Install Shield</a>` : ""}</div></div>
      ${window.BARRY_WS && window.BARRY_WS.installCard ? window.BARRY_WS.installCard() : ""}
      <div class="grid g-4" style="margin-bottom:20px">
        ${kpi("Laptops reporting", `${fmt(D.org.seatsLive)}<small> / ${fmt(D.org.seats)}</small>`, `${Math.round((D.org.seatsLive / D.org.seats) * 100)}% of seats run Barry Monitor`)}
        ${kpi("On the latest version", `${onLatest}<small> / ${D.employees.length}</small>`, `v${MON_LATEST} · in the sample below`)}
        ${kpi("Update due", due, "installs on its own at the next restart")}
        ${kpi("Paused", paused, "the user or IT switches it back on")}
      </div>
      ${notDeployedCard()}
      <section class="card admin-people" id="people">
        <div class="ap-head"><span class="ap-t">${icon("people", 15)} Everyone Barry tracks</span><small>Each person is either <b>Collecting</b>, with Barry Monitor sending data, or has an <b>Issue</b> to fix: an update due or a paused laptop. Names stay pseudonymised unless an admin reveals them. No scores, no ranking.</small></div>
        <div class="toolbar">
          <div class="chips">${["All", "Collecting", "Issue"].map((x) => `<button class="chip ${(state.empStatus || "All") === x ? "on" : ""}" data-empstatus="${x}">${x}<span class="c">${x === "All" ? D.employees.length : D.employees.filter((e) => (x === "Issue" ? empIssue(e) : !empIssue(e))).length}</span></button>`).join("")}</div>
          <div class="chips">${depts.map((d) => `<button class="chip ${state.dept === d ? "on" : ""}" data-dept="${d}">${d}<span class="c">${d === "All" ? D.employees.length : D.employees.filter((e) => e.dept === d).length}</span></button>`).join("")}</div>
          <span class="spacer"></span>
          <input class="search" placeholder="Search people or apps" value="${esc(state.empSearch)}" id="emp-search" aria-label="Search people">
          ${namesToggle()}
        </div>
        <div id="emp-table">${empTable()}</div>
      </section>
    </div>`;
  };

  /* ── Barry Shield · install ─────────────────────────── */
  function shieldInstall() {
    const sh = D.shield, pc = Math.round((sh.devices / sh.of) * 100);
    return `
      <div class="grid g-4" style="margin-bottom:20px">
        ${kpi("Laptops protected", `${sh.devices}<small> / ${sh.of}</small>`, `${pc}% coverage`)}
        ${kpi("Browsers covered", `${sh.browsers}<small> / ${sh.of}</small>`, "Chrome, Edge and Firefox extension")}
        ${kpi("Version", `v${sh.version}`, "updates in rings you set, or pin a version")}
        ${kpi("Needs Barry Monitor?", "No", "Shield installs and runs on its own")}
      </div>
      <div class="install-lead card card-pad">
        <div><span class="eyebrow">How Shield installs</span><h3>One package, pushed from the tools you already use</h3>
        <p>Barry Shield is a small agent plus a browser extension. Push it silently from your RMM or device manager, or send the browser policy on its own for a lighter start. It sees which AI tools people use and what kind of data goes into them. It never stores prompt text, file contents or screenshots.</p></div>
        <div class="install-meter"><b class="num">${pc}%</b><span>of ${sh.of} laptops</span><div class="track"><i style="width:${pc}%"></i></div><small>${sh.of - sh.devices} laptops still to install</small></div>
      </div>
      <label class="toggle inst-mon"><input type="checkbox" checked><span class="sw"></span> Include Barry Monitor in the same package <small class="muted">One install for both products. Leave it off for Shield on its own.</small></label>
      <div class="section-head" style="margin-top:24px"><h2>Choose how to push it</h2><p>Each option installs the same package and reports here within minutes</p></div>
      <div class="grid g-4 installers">${sh.installers.map(([n, d], i) => `
        <div class="card card-pad inst"><b>${esc(n)}</b><small>${esc(d)}</small>
          <button class="btn btn-sm${i === 0 ? " btn-primary" : ""}" data-act="toast" data-msg="${esc(n)} package for ${esc(D.org.name)} downloaded (demo). The tenant key is already inside.">${icon("download", 14)} Get package</button></div>`).join("")}</div>
      <div class="grid g-2" style="margin-top:20px;align-items:start">
        <section class="card card-pad"><span class="eyebrow">Where alerts go</span><h3 style="margin:6px 0 10px">Into the tools your team already watches</h3>
          <ul class="routes">${[["ConnectWise PSA", "Ticket per alert, on the client's board", true], ["Autotask", "Ticket per alert", false], ["HaloPSA", "Ticket per alert", false], ["Microsoft Sentinel", "Alerts as events, through the data connector", true], ["Splunk", "Alerts as events, over HTTP", false], ["Webhook", "Any other tool, as JSON", false]].map(([n, d, on]) => `<li><span><b>${n}</b><small>${d}</small></span><label class="toggle"><input type="checkbox" ${on ? "checked" : ""} aria-label="Send alerts to ${n}"><span class="sw"></span></label></li>`).join("")}</ul></section>
        <section class="card card-pad"><span class="eyebrow">Next to Microsoft</span><h3 style="margin:6px 0 10px">Works alongside Purview and Defender</h3>
          <p class="muted" style="margin:0 0 10px">Purview and Defender for Cloud Apps protect Microsoft 365 data and the apps you have approved. Shield covers what happens on the laptop and in the browser:</p>
          <ul class="ms-list"><li>${icon("check", 14)} Personal AI accounts, such as a private ChatGPT or Claude login</li><li>${icon("check", 14)} AI tools and browser extensions outside Microsoft</li><li>${icon("check", 14)} Local scripts that send company data to AI tools</li><li>${icon("check", 14)} One plain-language alert list your client can read</li></ul></section>
      </div>
      <div class="card card-pad install-note">${icon("shield", 18)}<div><b>Sold and run on its own</b><p class="muted">Many clients start with Shield alone: it answers "is our data going into AI tools we don't control?" in the first week. Barry Monitor can be added later on the same laptops.</p></div></div>`;
  }

  /* ── Partner console ────────────────────────────────── */
  const PROD_SHORT = { m: "Monitor", r: "RL", s: "Shield" };
  // € per seat per month at list price, and € per live agent per month. Placeholder figures until pricing is decided.
  // A client's monthly bill and extra usage, from the seat plans (price-list.js) via Billing (plan.js).
  const BB = () => window.BARRY_BILLING;
  const clientMRR = (c) => (BB() ? Math.round(BB().planNow(c).q.total) : 0);
  const extraCell = (c) => {
    if (!BB()) return '<span class="muted">—</span>';
    const pl = BB().planNow(c);
    if (pl.k === "shield") return '<span class="muted">None</span>';
    if (pl.byok) return '<span class="muted">Own keys</span>';
    if (!pl.extra) return '<span class="muted">Off</span>';
    return `€${fmt(Math.round(BB().usage(c).extraUsed))} <small class="muted">/ €${fmt(pl.cap)} cap</small>`;
  };
  // Acme is the live demo tenant, so its row follows the dashboard state; the other clients are fixed demo rows.
  const acmeRow = (c) => ({ ...c,
    stage: liveAgents() ? "Agents live" : state.agGenerated ? "Ready to go live" : state.envGenerated ? "Simulation" : state.piGenerated ? "Mapping processes" : state.bpGenerated ? "Blueprint ready" : `Learning · day ${D.org.pilotDay} of ${D.org.pilotDays}`,
    hours: state.bpGenerated ? N.ready() : 0, alerts: secOpen(), agents: liveAgents() });
  const clientRows = () => D.clients.map((c) => (c.id === "acme" ? acmeRow(c) : c));
  const sevPill = (k) => sev(k);
  pages.partner = () => {
    const P = D.partner, C = clientRows(), paying = C.filter((c) => !c.trial), mrr = paying.reduce((a, c) => a + clientMRR(c), 0);
    const prod = (c) => ["m", "r", "s"].map((p) => `<span class="ptag${c.products.includes(p) ? " on" : ""}" title="Barry ${PROD_SHORT[p]}">${PROD_SHORT[p]}</span>`).join("");
    const health = { ok: pill("live", "Healthy"), update: pill("building", "Update due"), alert: pill("new", "Alert"), trial: pill("ready", "Trial") };
    const byId = Object.fromEntries(C.map((c) => [c.id, c]));
    const queue = [...S.findings.filter((f) => f.state !== "resolved").sort((a, b) => SEV_ORDER[a.sev] - SEV_ORDER[b.sev]).slice(0, 3).map((f) => ["acme", f.sev, f.title, f.at]), ...D.clientAlerts]
      .sort((a, b) => SEV_ORDER[a[1]] - SEV_ORDER[b[1]]);
    const tier = P.tiers.find((t) => t[0] === P.tier);
    return `${topbar([[P.name], ["Clients"]])}
    <div class="page">
      <div class="page-head"><div>
        <span class="eyebrow"><span class="msp-logo sm" style="--c:${P.logo}">${esc(P.initials)}</span> ${esc(P.name)} · ${esc(P.tier)} partner · ${Math.round(P.margin * 100)}% margin</span>
        <h1>Your clients</h1>
        <p>Every client you run Barry for. Open a client to run their dashboard, or switch to client view to see exactly what their people see, co-branded with your logo.</p>
      </div><div class="actions"><button class="btn btn-primary" data-act="toast" data-msg="Shield assessment started. Send the install link to the client's IT contact; findings are ready in 14 days (demo)">${icon("shield")} Start a Shield assessment</button></div></div>
      <div class="grid g-4" style="margin-bottom:20px">
        ${kpi("Clients", `${paying.length}<small> + ${C.length - paying.length} trial</small>`, `${fmt(paying.reduce((a, c) => a + c.seats, 0))} seats under management`)}
        ${kpi("Monthly revenue", `€${fmt(mrr)}`, "billed to your clients at list price")}
        ${kpi("Your margin", `€${fmt(Math.round(mrr * P.margin))}`, `${Math.round(P.margin * 100)}% a month · ${esc(P.tier)} tier`)}
        ${kpi("Open Shield alerts", C.reduce((a, c) => a + c.alerts, 0), "across all clients")}
      </div>
      <div class="card"><table class="table partner-table"><thead><tr><th>Client</th><th>Products</th><th class="right">Seats</th><th>Where they are</th><th class="right">Could go to AI</th><th class="right">Agents at work</th><th class="right">Open alerts</th><th>Health</th><th class="right">Monthly</th><th class="right">Extra usage</th><th>Next review</th></tr></thead><tbody>
        ${C.map((c) => `<tr data-wa="switch" data-ws="${c.id}" data-hash="#/home" tabindex="0" class="clickable" title="Open ${esc(c.name)}">
          <td><div class="person"><span class="avatar">${esc(c.initials)}</span><span><b>${esc(c.name)}</b><small>Open workspace</small></span></div></td>
          <td><span class="ptags">${prod(c)}</span></td>
          <td class="right num">${fmt(c.seats)}</td>
          <td class="muted">${esc(c.stage)}</td>
          <td class="right num">${c.hours ? `${fmt(Math.round(c.hours))} h/wk` : '<span class="muted">—</span>'}</td>
          <td class="right num">${c.products.includes("r") ? c.agents : '<span class="muted">—</span>'}</td>
          <td class="right num">${c.alerts || '<span class="muted">0</span>'}</td>
          <td>${health[c.health] || health.ok}</td>
          <td class="right num">${c.trial ? '<span class="muted">Free trial</span>' : `€${fmt(clientMRR(c))}`}</td>
          <td class="right num">${c.trial ? '<span class="muted">—</span>' : extraCell(c)}</td>
          <td class="muted">${c.trial ? `<span class="trial-acts">${esc(c.qbr)}<button class="btn btn-sm" data-act="toast" data-msg="Shield findings for ${esc(c.name)} opened as a PDF with your logo (demo)">Findings</button><button class="btn btn-sm btn-primary" data-act="toast" data-msg="${esc(c.name)} moved to Barry Shield at ${window.BARRY_PLANS ? window.BARRY_PLANS.money(window.BARRY_PLANS.shieldPrice(false)) : "€4.00"} a seat from today (demo)">Make paid</button></span>` : esc(c.qbr)}</td></tr>`).join("")}
      </tbody></table></div>
      <p class="muted bl-note">Every client pays per seat with AI models included, priced in volume bands. Extra usage is the only part that follows usage, and each client's admins set its cap. Open a client and go to Partner pricing for their bill and your margin.</p>

      <div class="grid g-2" style="margin-top:24px;align-items:start">
        <section class="card">
          <div class="cb-head" style="padding:16px 20px 0"><div><span class="eyebrow">All clients</span><h3>Most urgent Shield alerts</h3></div><span class="muted" style="font-size:12.5px">Each one can open a ticket in your PSA</span></div>
          <ul class="xq">${queue.map(([cid, sev, t, at]) => `<li>${sevPill(sev)}<div><b>${esc(t)}</b><small>${esc((byId[cid] || {}).name || cid)} · ${esc(at)}</small></div>${cid === "acme" ? `<a class="btn btn-sm" href="#/security/activity">Open</a>` : `<button class="btn btn-sm" data-act="toast" data-msg="Ticket created in ConnectWise for ${esc((byId[cid] || {}).name || cid)} (demo)">Ticket</button>`}</li>`).join("")}</ul>
        </section>
        <section class="card card-pad">
          <span class="eyebrow">Add a client</span><h3 style="margin:6px 0 12px">Live in four steps, from tools you already use</h3>
          <ol class="steps4"><li><b>Create the client</b><span>Or import them all from NinjaOne, N-able, ConnectWise or Datto, matched to your RMM organisations</span></li>
            <li><b>Pick products</b><span>Shield on its own, Monitor, or both. RL can be added later</span></li>
            <li><b>Push the package</b><span>One silent install from your RMM to every laptop</span></li>
            <li><b>Invite the client</b><span>Their admin and data protection officer get their own logins, with your logo</span></li></ol>
          <div style="display:flex;gap:8px;margin-top:14px"><button class="btn btn-primary btn-sm" data-onboard>${icon("plus", 14)} Add client</button><button class="btn btn-sm" data-act="toast" data-msg="23 organisations found in NinjaOne. Pick which to add (demo)">${icon("download", 14)} Import from your RMM</button></div>
        </section>
      </div>

      <div class="grid g-3" style="margin-top:20px;align-items:start">
        <section class="card card-pad pcard"><span class="eyebrow">Your brand</span><b>Your logo on every client screen</b>
          <div class="brand-prev"><span class="msp-logo" style="--c:${P.logo}">${esc(P.initials)}</span><span><b>${esc(P.name)}</b><small>Shown in client view and on install screens</small></span></div>
          <button class="btn btn-sm" data-act="toast" data-msg="Upload a new logo (demo)">Change logo</button></section>
        <section class="card card-pad pcard"><span class="eyebrow">Who can do what</span><b>Roles</b>
          <ul class="roles"><li><b>Your technicians</b><span>Install, alerts, tickets</span></li><li><b>Your admins</b><span>Clients, billing, settings</span></li>
            <li><b>Client admin</b><span>Their dashboard</span></li><li><b>Client DPO</b><span>Approves any name reveal</span></li></ul></section>
        <section class="card card-pad pcard"><span class="eyebrow">Partner programme · ${esc(P.tier)}</span><b>${esc(P.tier)}: ${Math.round(tier[2] * 100)}% margin from ${esc(tier[1])}</b>
          <ul class="tiers">${P.tiers.map(([n, at, m]) => `<li class="${n === P.tier ? "on" : ""}"><span>${n}</span><span class="muted">${at}</span><b class="num">${Math.round(m * 100)}%</b></li>`).join("")}</ul>
          <p class="muted" style="margin:8px 0 0">You manage ${fmt(paying.reduce((a, c) => a + c.seats, 0))} seats. Includes a free licence for your own staff, a demo tenant, free 14-day Shield assessments, deal registration and partner training.</p></section>
      </div>
    </div>`;
  };

  /* ── Privacy ────────────────────────────────────────── */
  pages.privacy = () => `${topbar([["Home", "#/home"], ["Privacy"]])}
    <div class="page">
      <div class="page-head"><div>
        <span class="eyebrow">Privacy</span>
        <h1>What Barry collects, and what it never does</h1>
        <p>One page for your works council, your data protection officer and your employees. The same rules apply to Barry Monitor and Barry Shield.</p>
      </div></div>
      <div class="grid g-2">
        <div class="card card-pad priv"><h3>${icon("check", 16)} Collected</h3><ul>
          <li>Which app or website is in use, and for how long</li><li>The order people move between apps</li>
          <li>Window titles, scrambled before they leave the laptop, and the names of form fields used (never what is typed in them). Both can be switched off</li>
          <li>For Shield: which AI tool, company or personal sign-in, and the <b>type</b> of data moved (customer data, secrets, source code)</li>
          <li>Barry Monitor and Shield version and health</li></ul></div>
        <div class="card card-pad priv no"><h3>${icon("x", 16)} Never collected</h3><ul>
          <li>Keystrokes or what people type</li><li>Screenshots or screen recordings</li>
          <li>Email, chat or document content</li><li>Prompt text or file contents sent to AI tools</li></ul></div>
        <div class="card card-pad priv"><h3>${icon("eyeoff", 16)} How people are shown</h3><ul>
          <li>Reports show teams, not people</li><li>No productivity scores and no ranking of individuals</li>
          <li>Names are hidden by default. Revealing them needs an admin and the client's data protection officer, and every reveal is logged</li>
          <li>No team is shown with fewer than 10 people</li></ul></div>
        <div class="card card-pad priv"><h3>${icon("shield", 16)} Where it lives</h3><ul>
          <li>Hosted in the EU (Frankfurt), with a GDPR data processing agreement</li><li>Activity data is kept 90 days, then only team totals remain</li>
          <li>Employees can see what is collected about them at any time</li></ul></div>
      </div>
      <div class="grid g-2" style="margin-top:16px;align-items:start">
        <section class="card card-pad"><span class="eyebrow">Privacy settings for ${esc(D.org.name)}</span><h3 style="margin:6px 0 10px">Stricter settings for works councils and confidential firms</h3>
          <ul class="routes">${[["Window titles", "On, scrambled on the laptop. Switch off to keep only the app name", true], ["Form field names", "On", true], ["Smallest team shown", "10 people. Smaller teams are combined, which suits clients under 75 seats", true], ["Name reveal", "Admin plus data protection officer", true], ["Live activity", "Off for client users", false]].map(([n, d, on]) => `<li><span><b>${n}</b><small>${d}</small></span><label class="toggle"><input type="checkbox" ${on ? "checked" : ""} aria-label="${n}"><span class="sw"></span></label></li>`).join("")}</ul></section>
        <section class="card card-pad"><span class="eyebrow">Compliance pack</span><h3 style="margin:6px 0 10px">Ready for the works council and the DPO</h3>
          <ul class="docs-dl">${[["Data protection impact assessment (DPIA)", "EN · DE · NL"], ["Works council agreement template", "EN · DE · NL"], ["Data processing agreement", "EN · DE"], ["List of sub-processors", "updated monthly"], ["Employee notice", "one page, plain language"]].map(([n, l]) => `<li><span><b>${n}</b><small>${l}</small></span><button class="btn btn-sm" data-act="toast" data-msg="${n} downloaded (demo)">${icon("download", 14)} Download</button></li>`).join("")}</ul></section>
      </div>
      <section class="card card-pad selfview"><span class="eyebrow">What employees see about themselves</span><h3 style="margin:6px 0 6px">Anyone can open "My data" from the Barry icon on their laptop</h3>
        <p class="muted" style="margin:0 0 12px">It shows exactly what was collected about them this week, in the same words as this page.</p>
        <div class="sv-row"><span><b>Apps used this week</b><small>Outlook 11 h · Zendesk 9 h · Salesforce 6 h · Excel 3 h</small></span><span><b>Shown to your company as</b><small>Part of the Customer Service team total. Never by name.</small></span><span><b>Never collected</b><small>What you type, your screen, your messages</small></span></div></section>
      <p class="muted" style="margin-top:20px">The full details are in the <a class="link" href="trust.html">Trust center</a>.</p>
    </div>`;

  /* ── Router ─────────────────────────────────────────── */
  const TITLES = { home: "Home", blueprint: "Blueprint", process: "Process Intelligence", environments: "Simulation", agents: "Agents", forecast: "Forecast", knowledge: "Knowledge Base", feed: "Live activity", teams: "Teams", rollout: "Rollout", security: "Barry Shield", partner: "Clients", privacy: "Privacy", billing: "Plan and billing" };
  const ALIASES = { crew: "agents", employees: "teams", report: "home" };
  // On desktop the working area (#main) scrolls, not the window (shell-simple.css). A new page starts at the top;
  // re-drawing the same page in place (a tick, a toggle) keeps where you were.
  let routedHash = null;
  function toTop() {
    window.scrollTo(0, 0);
    const m = $("#main"); if (m && location.hash !== routedHash) m.scrollTop = 0;
    routedHash = location.hash;
  }
  function route() {
    const parts = (location.hash.replace(/^#\/?/, "") || "home").split("/");
    if (ALIASES[parts[0]]) parts[0] = ALIASES[parts[0]];
    if (isClient() && (parts[0] === "partner" || parts[0] === "billing" || parts[0] === "feed")) parts[0] = "home";
    if (isClient() && parts[0] === "security" && parts[1] === "install") parts[1] = "overview";
    const W = window.BARRY_WS;
    // "All clients" (partner only) shows the pages that work across clients; everything else opens the portfolio.
    if (W && W.isAll() && !isClient() && !/^(partner|people|reports|settings|billing|privacy)$/.test(parts[0])) parts[0] = "partner";
    // A Shield-only client has no Monitor home, so it lands on its alerts.
    if (W && parts[0] === "home" && !W.has("m") && W.has("s")) { parts[0] = "security"; parts.length = 1; }
    const page = pages[parts[0]] ? parts[0] : "home";
    document.body.classList.toggle("on-home", page === "home");
    if (page !== "home" && document.body.classList.contains("hm-chat")) hmDock();
    if (page !== "home") document.body.classList.remove("hm-chat", "hm-landing", "hm-leaving");
    // What each page needs: a product (m, r, s), then a service (app = Barry Plus, meetings). The first one missing wins.
    const needs = W && { blueprint: ["m", "app"], process: ["m", "app"], teams: "m", rollout: "m", knowledge: ["m", "app"], feed: "m", environments: "r", agents: "r", forecast: "r", security: "s", tasks: "app" }[page];
    const need = needs && [].concat(needs).find((k) => !W.has(k));
    if (need) {
      stopFeed(); stopCrew(); stopWaves(); closeConnect(); closeMenu(); renderSidebar();
      $("#main").innerHTML = W.notInPlan(page, need); setActiveNav("#/" + page);
      document.title = `${TITLES[page] || "Barry"} · Barry`; toTop();
      window.BARRY_APP.page = page; window.dispatchEvent(new CustomEvent("barry:route", { detail: { page, parts } }));
      return;
    }
    const step = stepOf(page), locked = step > 0 && !unlocked(step);
    stopFeed();
    stopCrew();
    stopWaves();
    closeConnect();
    closeTag();
    closeBp();
    closeMenu();
    renderSidebar();
    $("#main").innerHTML = locked ? lockedView(step) : pages[page](parts[1], parts[2]);
    if (step >= 0) { const pg = $("#main .page"); if (pg) pg.insertAdjacentHTML("afterbegin", stepBar(step)); }
    if (isClient()) { // client view: internal simulation IDs read as plain words
      // Text the user supplied, such as an uploaded file's name, is marked data-raw and left as it is.
      const w = document.createTreeWalker($("#main"), NodeFilter.SHOW_TEXT, { acceptNode: (t) => (t.parentElement && t.parentElement.closest("[data-raw]") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) }); let n;
      while ((n = w.nextNode())) if (/\b(proc|acme)-[a-z0-9-]+/.test(n.nodeValue)) n.nodeValue = /^\s*(proc|acme)-[a-z0-9-]+\s*$/.test(n.nodeValue) ? "Simulation" : n.nodeValue.replace(/\bproc-[a-z0-9-]+/g, "its simulation").replace(/\bacme-[a-z0-9-]+/g, "the team simulation");
    }
    setActiveNav(step >= 0 ? STEPS[step].href : page === "security" && parts[1] === "install" ? "#/security/install" : "#/" + page);
    document.title = `${TITLES[page] || "Barry"} · Barry`;
    toTop();
    startFeed();
    startCrew();
    startWaves();
    if (state.reveal) { state.reveal = false; revealPage(); }
    if (page === "environments" && parts[2] === "files") showFile("env.py");
    if (page === "security" && parts[2]) { const f = document.getElementById("f-" + parts[2]); if (f) setTimeout(() => f.scrollIntoView({ block: "start", behavior: "smooth" }), 60); }
    window.BARRY_APP.page = page;
    window.dispatchEvent(new CustomEvent("barry:route", { detail: { page, parts } }));
  }
  // Home's question box hands the question to Barry Ember.
  // Click the orb or the box and it opens up: a taller box with suggestions. Click away with nothing typed and it closes.
  const hmBox = () => $("#hm-box");
  const hmOpen = () => { const b = hmBox(); if (!b || b.classList.contains("open")) return; b.classList.add("open"); const o = b.querySelector(".barry-orb"); if (o) o.dataset.orbState = "thinking"; };
  const hmClose = () => { const b = hmBox(), i = $("#hm-in"); if (!b || (i && i.value.trim())) return; b.classList.remove("open"); const o = b.querySelector(".barry-orb"); if (o) o.dataset.orbState = "live"; };
  const hmSend = (text) => { const i = $("#hm-in"), q = String(text != null ? text : (i && i.value) || "").trim(); if (!q) return; if (i) { i.value = ""; i.style.height = ""; } hmChatOpen(q); };

  /* Home only: sending turns the page into a full-screen chat. The question box glides down and
     becomes the chat's own box; the page fades out behind it. Closing the chat brings Home back. */
  const EASE = "cubic-bezier(.22, 1, .36, 1)";
  const calm = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function hmChatOpen(q) {
    const E = window.BARRY_EMBER, box = $("#hm-ask"); if (!E) return;
    const from = box && box.getBoundingClientRect();
    const b = hmBox(); if (b) b.classList.remove("open");
    if (E.fresh) E.fresh();
    document.body.classList.add("hm-chat");
    if (calm() || !from) { E.ask(q); if ($("#ember-panel").hidden) document.body.classList.remove("hm-chat"); else { const f = $("#ep-in"); if (f) f.focus(); } return; }
    document.body.classList.add("hm-landing");
    E.ask(q);
    if ($("#ember-panel").hidden) { document.body.classList.remove("hm-chat", "hm-landing"); return; }
    const form = $("#ep-form"), to = form && form.getBoundingClientRect(); if (!to) { document.body.classList.remove("hm-landing"); return; }
    const ghost = document.createElement("div");
    ghost.className = "hm-ghost";
    ghost.innerHTML = `<span class="hm-ghost-orb">${HOME_ORB("barry", 30)}</span><span class="hm-ghost-q">${esc(q)}</span><span class="hm-ghost-send">${icon("arrow", 16)}</span>`;
    Object.assign(ghost.style, { left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px" });
    document.body.appendChild(ghost);
    const r = getComputedStyle(form).borderRadius;
    const a = ghost.animate([
      { left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px", borderRadius: "30px" },
      { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px", borderRadius: r }
    ], { duration: 720, easing: EASE, fill: "forwards" });
    ghost.querySelector(".hm-ghost-q").animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-10px)" }], { duration: 260, easing: "ease-out", fill: "forwards" });
    let landed = false;
    const land = () => {
      if (landed) return; landed = true;
      document.body.classList.remove("hm-landing");
      ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }).onfinish = () => ghost.remove();
      setTimeout(() => ghost.remove(), 400);
      const f = $("#ep-in"); if (f) f.focus({ preventScroll: true });
    };
    a.onfinish = land; setTimeout(land, 900); // the safety net: always land, even if the animation is held up
  }
  /* Leaving Home with the chat open: the full-screen chat glides into the side panel and keeps going there. */
  function hmDock() {
    const p = $("#ember-panel"); if (!p || p.hidden || calm()) return;
    const from = p.getBoundingClientRect();
    requestAnimationFrame(() => {
      const to = p.getBoundingClientRect(); if (!to.width) return;
      p.animate([
        { position: "fixed", left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px", right: "auto", bottom: "auto", borderRadius: "0px", boxShadow: "none" },
        { position: "fixed", left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px", right: "auto", bottom: "auto", borderRadius: "20px" }
      ], { duration: 560, easing: EASE });
      const m = $("#main"); if (m) m.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: 140, easing: EASE, fill: "backwards" });
    });
  }
  function hmChatClose() {
    const E = window.BARRY_EMBER, panel = $("#ember-panel");
    const done = () => { document.body.classList.remove("hm-chat", "hm-leaving"); if (E) E.close(); };
    if (calm() || !panel) return done();
    document.body.classList.add("hm-leaving");
    setTimeout(done, 340);
  }
  // On Home, the suggestion buttons and the chat's close button use the full-screen chat.
  window.addEventListener("click", (ev) => {
    const sug = ev.target.closest && ev.target.closest(".hm-sug[data-ember-ask]");
    if (sug && document.body.classList.contains("on-home")) { ev.preventDefault(); ev.stopImmediatePropagation(); hmSend(sug.dataset.emberAsk); return; }
    const x = ev.target.closest && ev.target.closest('#ember-panel [data-ep="close"]');
    if (x && document.body.classList.contains("hm-chat")) { ev.preventDefault(); ev.stopImmediatePropagation(); hmChatClose(); }
  }, true);
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && document.body.classList.contains("hm-chat") && !ev.target.closest(".ep-title")) hmChatClose(); });
  document.addEventListener("submit", (ev) => { if (ev.target.id !== "hm-ask") return; ev.preventDefault(); hmSend(); });
  document.addEventListener("pointerdown", (ev) => {
    const b = hmBox(); if (!b) return;
    if (b.contains(ev.target)) { if (!ev.target.closest(".hm-sug, .hm-send")) { hmOpen(); if (!ev.target.closest("textarea")) setTimeout(() => { const i = $("#hm-in"); if (i) i.focus(); }, 0); } }
    else hmClose();
  });
  document.addEventListener("focusin", (ev) => { if (ev.target.id === "hm-in") hmOpen(); });
  document.addEventListener("keydown", (ev) => {
    if (ev.target.id !== "hm-in") return;
    if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); hmSend(); }
    if (ev.key === "Escape") { ev.target.value = ""; ev.target.blur(); hmClose(); }
  });
  document.addEventListener("input", (ev) => { if (ev.target.id === "hm-in") { const t = ev.target; t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight, 180) + "px"; } });
  // Read-only view of the dashboard for the Ember chat bar (ember-chat.js).
  window.BARRY_APP = { page: "home", state, isClient, liveAgents, secOpen, toast: (m) => toast(m), stepDone: (i) => !!state.done[i],
    // For Ember: approve a step from chat, with the same rules as the Approve button.
    steps: () => STEPS.map((s, i) => ({ label: s.label, approve: s.approve, state: stepState(i), built: !!state[s.gen], href: s.href })),
    approveStep: (i) => { completeStep(i); return !!state.done[i]; } };

  /* ── Events (delegated) ─────────────────────────────── */
  document.addEventListener("click", (ev) => {
    if (!ev.target.closest(".acct-menu, .acct-btn") || ev.target.closest(".acct-menu a")) closeAcct();
    if (ev.target.closest(".sidebar a")) closeMenu();
    const el = ev.target.closest("[data-act],[data-href],[data-copy],[data-client],[data-dept],[data-empstatus],[data-dir],[data-file],[data-step],[data-taskfilter],[data-procteam],[data-docfilter]");
    if (!el) return;
    if (el.dataset.copy != null && !el.dataset.act) return copy(el.dataset.copy);
    if (el.dataset.client) { state.client = el.dataset.client; $("#connect-body").innerHTML = connectSteps(); return; }
    if (el.dataset.empstatus) { state.empStatus = el.dataset.empstatus; $$(".chip[data-empstatus]").forEach((c) => c.classList.toggle("on", c.dataset.empstatus === state.empStatus)); $("#emp-table").innerHTML = empTable(); return; }
    if (el.dataset.dept) { state.dept = el.dataset.dept; $$(".chip[data-dept]").forEach((c) => c.classList.toggle("on", c.dataset.dept === state.dept)); $("#emp-table").innerHTML = empTable(); return; }
    if (el.dataset.taskfilter) { $$("[data-taskfilter]").forEach((c) => c.classList.toggle("on", c === el)); $("#task-list").innerHTML = taskRows(el.dataset.taskfilter); return; }
    if (el.dataset.procteam) { state.procTeam = el.dataset.procteam; route(); return; }
    if (el.dataset.dir != null) { const li = el.parentElement; li.classList.toggle("open"); el.setAttribute("aria-expanded", li.classList.contains("open")); return; }
    if (el.dataset.file) { showFile(el.dataset.file); return; }
    if (el.dataset.step != null) {
      const i = +el.dataset.step;
      $$(".node[data-step]").forEach((n) => { n.classList.toggle("sel", +n.dataset.step === i); n.classList.toggle("fade", +n.dataset.step !== i); });
      $$(".env-task").forEach((t) => t.classList.toggle("hl", +t.dataset.task === i));
      return;
    }
    if (el.dataset.href && !el.dataset.act) { if (ev.target.closest("a, button:not([data-href]), select, input, label")) return; location.hash = el.dataset.href; return; }
    switch (el.dataset.act) {
      case "connect": openConnect(el.dataset.scope); break;
      case "close": closeConnect(); closeTag(); closeBp(); closeMenu(); break;
      case "tag-close": closeTag(); break;
      case "bp-close": closeBp(); break;
      case "bp-emp": openBp(el.dataset.emp); break;
      case "bp-toggle": bpToggle(el.dataset.kind, el.dataset.proc, el.dataset.emp); bpRefresh(); break;
      case "kb-tag": openTag(el.dataset.doc); break;
      case "kb-upload": $("#kb-file").click(); break;
      case "menu": toggleMenu(); break;
      case "share": copy(location.href); break;
      case "toast": toast(el.dataset.msg); break;
      case "oneclick":
        if (el.dataset.copyText) copy(el.dataset.copyText);
        else toast(`This would open ${CLIENTS.find((c) => c.k === state.client).n} (demo)`);
        break;
      case "pause":
        state.feedPaused = !state.feedPaused;
        el.innerHTML = `${icon(state.feedPaused ? "play" : "pause")} ${state.feedPaused ? "Resume" : "Pause"} stream`;
        break;
      case "upload": uploadAnalysis(); break;
      case "kb-push-env": kbPushEnv(el.dataset.env, el); break;
      case "deploy": runDeploy(el); break;
      case "crew-pick": state.crew = el.dataset.crew; { const y = window.scrollY; route(); window.scrollTo(0, y); } break;
      case "crew-ok": case "crew-no": {
        const ok = el.dataset.act === "crew-ok", c = crewSel(), q = c.queue.find((x) => x.id === el.dataset.q), live = crewStage(c) === 3;
        state.crewQueue[q.id] = ok ? "ok" : "back";
        const li = el.closest("li"); if (li) li.outerHTML = queueRow(c, q, crewStage(c));
        const n = $(".crew-box .pill-coral"); if (n) n.innerHTML = `<span class="dot"></span>${c.queue.filter((x) => !state.crewQueue[x.id]).length} waiting`;
        toast(ok ? (live ? "Approved. Recorded with your name" :"Approved. Barry adds your call to the agents' practice") : "Sent back. The agent will ask again with your note");
        break;
      }
      case "crew-sign": state.crewSigned = el.dataset.crew; el.outerHTML = pill("live", "Signed off"); toast("Weekly report signed off"); break;
      case "view":
        // Client view shows one client, so leaving "All clients" opens the home workspace.
        if (el.dataset.v === "client" && window.BARRY_WS && window.BARRY_WS.isAll()) { setView("client"); window.BARRY_WS.switchTo("acme", "#/home"); break; }
        setView(el.dataset.v); route(); break;
      case "goto-deploy": {
        const go = () => { const d = $("#deploy"); if (d) d.scrollIntoView({ behavior: "smooth", block: "start" }); };
        if (location.hash !== "#/agents") { location.hash = "#/agents"; setTimeout(go, 120); } else go();
        break;
      }
      case "kb-push-all": kbPushAll(el); break;
      case "sec-filter": case "tool-filter": case "sec-state": case "grant": case "script-review": secAct(el); break;
      case "generate": runGenerate(el.dataset.kind); break;
      case "replay": replayGenerate(el.dataset.kind); break;
      case "create-env": createEnv(el.dataset.id); break;
      case "simulate": runSimulation(el); break;
      case "complete-step": completeStep(+el.dataset.i); break;
      case "acct": { const m = $("#acct-menu"), open = m.hidden; m.hidden = !open; el.setAttribute("aria-expanded", String(open)); if (open) { const f = $(".am-item", m); if (f) f.focus(); } break; }
      case "copy-code": if (navigator.clipboard) navigator.clipboard.writeText(el.dataset.code).catch(() => {}); toast("Company code copied. People enter it in the Barry app when they sign in"); break;
      case "acct-settings": acctSettingsOpen = !acctSettingsOpen; el.setAttribute("aria-expanded", String(acctSettingsOpen)); $(".am-settings").hidden = !acctSettingsOpen; break;
      case "reset-process": resetFrom(0); toast("Process reset. Start again with the Blueprint"); if (location.hash === "#/home") route(); else location.hash = "#/home"; break;
      case "push": {
        const box = $("#kb-push"), bar = $("#kb-push .progress span"), e = D.environments.find((x) => x.id === el.dataset.env);
        if (!charge("env.rebuild", { note: el.dataset.env })) break;
        box.classList.add("pushing"); el.disabled = true; let p = 0;
        const t = setInterval(() => {
          p += 9; bar.style.width = Math.min(p, 100) + "%";
          if (p >= 100) { clearInterval(t); el.disabled = false; box.classList.remove("pushing"); bar.style.width = "0"; D.kb.envKb[e.id] = D.kb.draft; if (e.status !== "draft") e.version = nextV(e); e.built = "just now"; saveKb(); kbFinalize(); toast(`Knowledge base pushed. ${e.id} rebuilt as ${e.version}`); route(); }
        }, 120);
        break;
      }
    }
  });
  document.addEventListener("change", (ev) => {
    if (ev.target.id === "kb-file") { addUploads(ev.target.files); return; }
    if (ev.target.dataset && ev.target.dataset.tagkind) { toggleTag(ev.target); return; }
    if (ev.target.dataset && ev.target.dataset.bpproc && bpEmp) { bpToggle("employee", ev.target.dataset.bpproc, bpEmp.id); const e = bpEmp; $("#bp-body").innerHTML = bpSheetBody(e); bpRefresh(); return; }
    if (ev.target.dataset && ev.target.dataset.tool) {
      const t = S.tools.find((x) => x.id === ev.target.dataset.tool); t.status = ev.target.value; saveSec();
      toast(t.status === "approved" ? `${t.name} approved for company use` : t.status === "blocked" ? `${t.name} blocked. Barry alerts on any new session` : `${t.name} marked ${TSTATUS[t.status].toLowerCase()}`);
      secRerender(); const sel = $(`select[data-tool="${t.id}"]`); if (sel) sel.focus(); return;
    }
    if (ev.target.id === "scope-select") { state.scope = ev.target.value; $("#connect-body").innerHTML = connectSteps(); $("#scope-select").focus(); }
    if (ev.target.id === "names-toggle") { state.showNames = ev.target.checked; toast(state.showNames ? `Names revealed after approval by ${esc(D.org.name)}'s data protection officer. Logged for ${D.partnerUser.name}, ${now()}` : "Names hidden again");
      if ($("#emp-table")) $("#emp-table").innerHTML = empTable();
      if ($("#emp-data")) $("#emp-data").innerHTML = empData(empCtxProcs());
      if ($("#sec-body")) secRerender();
    }
  });
  document.addEventListener("input", (ev) => {
    if (ev.target.id === "doc-search") { state.docSearch = ev.target.value; const m = $("#kb-main"); if (m) m.innerHTML = kbMain(state.kbFolder); const r = $(".kt-root"); if (r) r.classList.toggle("on", !state.kbFolder && !ev.target.value.trim()); return; }
    if (ev.target.id === "emp-search") { state.empSearch = ev.target.value; $("#emp-table").innerHTML = empTable(); }
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") { const wasOpen = $("#acct-menu") && !$("#acct-menu").hidden; closeAcct(); if (wasOpen) { const b = $(".acct-btn"); if (b) b.focus(); } closeTag(); closeBp(); closeConnect(); closeMenu(); }
    if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches("tr[data-href]")) { ev.preventDefault(); location.hash = ev.target.dataset.href; }
  });
  // Chart tooltip (hover + keyboard focus)
  const showTip = (ev) => {
    const b = ev.target.closest && ev.target.closest(".bars .b[data-tip]"); const box = b && b.closest(".chart"), tip = box && $(".tooltip", box);
    if (!b || !tip) return;
    const c = box.getBoundingClientRect(), r = b.firstElementChild.getBoundingClientRect();
    tip.innerHTML = b.dataset.tip; const half = tip.offsetWidth / 2; tip.style.left = Math.min(Math.max(r.left - c.left + r.width / 2, half), c.width - half) + "px"; tip.style.top = r.top - c.top + "px"; tip.style.opacity = 1;
  };
  const hideTip = (ev) => { const b = ev.target.closest && ev.target.closest(".bars .b[data-tip]"); const tip = b && b.closest(".chart") && $(".tooltip", b.closest(".chart")); if (tip) tip.style.opacity = 0; };
  document.addEventListener("mouseover", showTip);
  document.addEventListener("focusin", showTip);
  document.addEventListener("mouseout", hideTip);
  document.addEventListener("focusout", hideTip);

  // Add-on pages (billing.js) register themselves here before the first render.
  (window.BARRY_EXT || []).forEach((fn) => fn({ pages, TITLES, topbar, toast, route, liveAgents, isClient, pill, kpi, appChip, state, namesToggle }));
  renderSidebar();
  window.addEventListener("hashchange", route);
  route();
})();
