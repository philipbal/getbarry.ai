/* Barry — experimental marketing site behaviour (v2).
   Vanilla JS, no build. Depends on icons.js (window.BARRY_ICONS).
   Renders the shared nav, Platform menu, CTA band and footer into every page,
   then wires whichever page features are present. <body data-page="…"> marks
   the current page. */
(() => {
  const { icon } = window.BARRY_ICONS;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const page = document.body.dataset.page || "";
  // Partner pages (partners.html, partner-*.html) speak to MSPs and channel partners.
  const isPartner = page.startsWith("partner");
  const PLUS = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M10 4v12M4 10h12"/></svg>';
  const ARROW = icon("arrow", 16);

  /* ── Content shared by every page ──────────────── */
  const MODULES = [
    { key: "blueprint", href: "blueprint.html", t: "Blueprint", d: "The map of where AI creates value in your company", img: "assets/art/menu-blueprint.webp", c: "#E8412F" },
    { key: "process", href: "process-intelligence.html", t: "Process Intelligence", d: "How work really flows, measured from observed activity", img: "assets/art/menu-process.webp", c: "#4F86D0" },
    { key: "environments", href: "rl-environments.html", t: "RL environments", d: "Your work rebuilt as a safe practice ground for AI agents", img: "assets/art/menu-environments.webp", c: "#C98320" },
    { key: "agents", href: "agents.html", t: "Agents", d: "Built from observed work and traced back to it", img: "assets/art/menu-agents.webp", c: "#5E9A55" }
  ];
  const LINKS = isPartner
    ? [["partners", "partners.html", "Partners"], ["partner-rollout", "partner-rollout.html", "Rollout"], ["partner-pricing", "partner-pricing.html", "Partner pricing"], ["partner-trust", "partner-trust.html", "Privacy and trust"]]
    : [["how", "how-it-works.html", "How it works"], ["packages", "packages.html", "Packages"], ["trust", "trust.html", "Trust"], ["resources", "resources.html", "Resources"], ["partners", "partners.html", "Partners"]];
  const CTA = isPartner ? ["Partner login", "Become a partner"] : ["Log in", "Request a demo"];
  // Real brand logos (assets/logos). wide = wordmark, shown without a text label.
  const LOGOS = [
    ["zendesk", "Zendesk"], ["salesforce", "Salesforce"], ["sap", "SAP"], ["microsoft", "Microsoft 365"], ["teams", "Teams"],
    ["hubspot", "HubSpot"], ["workday", "Workday", true], ["servicenow", "ServiceNow", true], ["jira", "Jira"], ["slack", "Slack"],
    ["notion", "Notion"], ["googledrive", "Google Drive"], ["gmail", "Gmail"]
  ];
  const CLIENTS = [["claude", "Claude"], ["openai", "ChatGPT"], ["cursor", "Cursor"]];
  const logoChip = ([f, n, wide]) => `<span class="app${wide ? " wide" : ""}"><img src="assets/logos/${f}.svg" alt="${wide ? n : ""}" loading="lazy">${wide ? "" : n}</span>`;
  const clientRow = () => `<div class="clients">${CLIENTS.map(([f, n]) => `<span title="${n}"><img src="assets/logos/${f}.svg" alt="${n}"></span>`).join("")}</div>`;

  const SOLUTIONS = [
    ["sol-discovery", "solution-automation-discovery.html", "Automation discovery", "Find what to automate first, from real work"],
    ["sol-agents", "solution-agentic-ai.html", "Enterprise AI agents", "Agents grounded in how your company works"],
    ["sol-productivity", "solution-productivity.html", "Productivity", "See where the hours go, then get them back"],
    ["sol-simulation", "solution-rl-environments.html", "AI transition simulation", "Rehearse your AI rollout in RL environments"]
  ];
  const isSol = page === "solutions" || SOLUTIONS.some(x => x[0] === page);
  const isModule = MODULES.some(m => m.key === page);
  const cur = key => (key === page ? ' aria-current="page"' : "");

  /* ── Nav + Platform menu ───────────────────────── */
  const navHTML = `
  <div class="nav-bar">
    <a class="logo" href="index.html" aria-label="Barry home">Barry<i>.</i></a>
    <ul class="nav-links" id="nav-links">
      <li>
        <button type="button" id="platform-btn" class="${isModule ? "current" : ""}" aria-expanded="false" aria-controls="menu">Platform ${icon("down", 14)}</button>
        <div class="menu" id="menu">
          <div class="menu-panel mp2">
            <div class="mp-col mp-mods">
              <span class="label">Platform</span>
              <ol class="mp-list">${MODULES.map((m, i) => `<li><a class="mp-mod" href="${m.href}"${cur(m.key)}>
                <span class="mp-i">0${i + 1}</span>
                <span class="mp-t">${m.t}</span>
                <span class="mp-d">${m.d}</span>
                <span class="mp-go">${ARROW}</span></a></li>`).join("")}</ol>
            </div>
            <div class="mp-col mp-how">
              <span class="label">How Barry works</span>
              <a href="ember.html" class="mp-ember"><b><img src="assets/logos/ember.svg?v=2" alt="" width="18" height="18">Barry Ember<em class="mp-new">New</em></b><span>Custom AI trained on your company&rsquo;s data, workflows and processes</span></a>
              <a href="home-v2.html#app"><b>Barry app and Monitor</b><span>On every laptop. Barry Ember and every leading AI model inside</span></a>
              <a href="how-it-works.html"><b>Knowledge Base</b><span>The rulebook, written from observed work</span></a>
              <a href="rl-environments.html#connect"><b>Connect over MCP</b><span>Your company inside Claude, ChatGPT and Cursor</span>${clientRow()}</a>
              <div class="mp-foot"><a href="trust.html">Trust center ${ARROW}</a><a href="dashboard.html">Live dashboard ${ARROW}</a></div>
            </div>
            <a class="mp-photo" href="how-it-works.html">
              <img src="assets/art/step-3.webp" alt="An operations lead mapping a workflow on a whiteboard" loading="lazy">
              <span class="mp-cap"><span class="label">Field notes · Acme Corp</span><b>Every process, mapped from how people really work.</b><span class="mp-capgo">See how it works ${ARROW}</span></span>
            </a>
          </div>
        </div>
      </li>
      <li class="dd" id="sol-dd">
        <button type="button" class="dd-btn${isSol ? " current" : ""}" aria-expanded="false" aria-controls="sol-menu">Solutions ${icon("down", 14)}</button>
        <div class="dd-menu" id="sol-menu">
          ${SOLUTIONS.map(([k, h, t, d2]) => `<a href="${h}"${cur(k)}><b>${t}</b><span>${d2}</span></a>`).join("")}
          <a class="dd-all" href="solutions.html">All solutions ${ARROW}</a>
        </div>
      </li>
      ${LINKS.map(([k, h, t]) => `<li><a href="${h}"${cur(k)}>${t}</a></li>`).join("")}
      <li class="m-cta"><a class="btn btn-soft btn-sm" href="dashboard.html">${CTA[0]}</a><a class="btn btn-coral btn-sm" href="demo.html">${CTA[1]}</a></li>
    </ul>
    <div class="nav-cta">
      <a class="btn btn-soft btn-sm" href="dashboard.html">${CTA[0]}</a>
      <a class="btn btn-coral btn-sm" href="demo.html">${CTA[1]} ${ARROW}</a>
    </div>
    <button class="nav-burger" id="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="nav-links">
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 6h14M3 10h14M3 14h14"/></svg>
    </button>
  </div>`;
  const nav = document.createElement("header");
  nav.className = "nav"; nav.id = "nav"; nav.innerHTML = navHTML;
  document.body.prepend(nav);
  const skip = document.createElement("a"); skip.className = "skip"; skip.href = "#main"; skip.textContent = "Skip to content";
  document.body.prepend(skip);

  const btn = $("#platform-btn"), menu = $("#menu"), burger = $("#burger");
  const setMenu = open => { menu.classList.toggle("open", open); btn.setAttribute("aria-expanded", String(open)); };
  btn.addEventListener("click", () => setMenu(btn.getAttribute("aria-expanded") !== "true"));
  const hoverable = matchMedia("(hover: hover) and (min-width: 901px)");
  let t;
  btn.parentElement.addEventListener("mouseenter", () => { if (hoverable.matches) { clearTimeout(t); setMenu(true); } });
  btn.parentElement.addEventListener("mouseleave", () => { if (hoverable.matches) t = setTimeout(() => setMenu(false), 180); });
  document.addEventListener("click", e => { if (!nav.contains(e.target)) { setMenu(false); } });
  const solDD = $("#sol-dd"), solBtn = solDD && $(".dd-btn", solDD);
  if (solDD) {
    const setDD = open => { solDD.classList.toggle("open", open); solBtn.setAttribute("aria-expanded", String(open)); };
    solBtn.addEventListener("click", () => setDD(!solDD.classList.contains("open")));
    let tt;
    solDD.addEventListener("mouseenter", () => { if (hoverable.matches) { clearTimeout(tt); setDD(true); } });
    solDD.addEventListener("mouseleave", () => { if (hoverable.matches) tt = setTimeout(() => setDD(false), 160); });
    document.addEventListener("click", e => { if (!solDD.contains(e.target)) setDD(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") setDD(false); });
  }

  document.addEventListener("keydown", e => { if (e.key === "Escape") { if (btn.getAttribute("aria-expanded") === "true") { setMenu(false); btn.focus(); } nav.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); } });
  burger.addEventListener("click", () => { const open = !nav.classList.contains("open"); nav.classList.toggle("open", open); burger.setAttribute("aria-expanded", String(open)); });
  const onScroll = () => nav.classList.toggle("solid", scrollY > 24);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ── CTA band + footer ─────────────────────────── */
  $$("[data-cta]").forEach(el => {
    if (isPartner) {
      el.innerHTML = `<div class="wrap"><div class="cta-band rv">
      <img src="assets/art/glass.webp" alt="" loading="lazy">
      <div>
        <h2>Give every client a safe way into AI. Keep the monthly revenue.</h2>
        <p>Start with a free demo tenant and a licence for your own staff. Run your first Shield assessment for a client within a week, then grow it into Monitor and agents.</p>
        <div class="hero-cta"><a class="btn btn-coral" href="demo.html">Become a partner ${ARROW}</a><a class="btn btn-glass" href="dashboard.html">Open the demo console</a></div>
        <p class="risk">Sold through MSPs. You set the client price. Data hosted in the EU or US.</p>
      </div></div></div>`;
      return;
    }
    el.innerHTML = `<div class="wrap"><div class="cta-band rv">
      <img src="assets/art/glass.webp" alt="" loading="lazy">
      <div>
        <h2>See which work is ready for AI agents before you commit the budget.</h2>
        <p>Install Barry Monitor through your device management tool. Your first Blueprint arrives within 30 days.</p>
        <div class="hero-cta"><a class="btn btn-coral" href="demo.html">Request a demo ${ARROW}</a><a class="btn btn-glass" href="dashboard.html">Open the live dashboard</a></div>
        <p class="risk">Observing needs no integration. Going live uses only the access your IT team grants. Data stays in the EU or US.</p>
      </div></div></div>`;
  });
  const foot = document.createElement("footer");
  foot.className = "foot";
  foot.innerHTML = `<div class="wrap">
    <div class="foot-top">
      <div><a class="logo" href="index.html">Barry<i>.</i></a><p>Find what AI can do. Prove it. Then run it.</p></div>
      <div><h5>Platform</h5><ul>${MODULES.map(m => `<li><a href="${m.href}">${m.t}</a></li>`).join("")}</ul></div>
      <div><h5>Solutions</h5><ul>${SOLUTIONS.map(([, h, t]) => `<li><a href="${h}">${t}</a></li>`).join("")}</ul></div>
      <div><h5>Company</h5><ul><li><a href="how-it-works.html">How it works</a></li><li><a href="packages.html">Packages</a></li><li><a href="resources.html">Resources</a></li><li><a href="partners.html">For MSPs and partners</a></li><li><a href="demo.html">Request a demo</a></li></ul></div>
      <div><h5>Trust</h5><ul><li><a href="trust.html#security">Security</a></li><li><a href="trust.html#privacy">Privacy</a></li><li><a href="trust.html#responsible-ai">Responsible AI</a></li><li><a href="trust.html">Trust center</a></li></ul></div>
      <div><h5>Product</h5><ul><li><a href="home-v2.html#app">Barry app</a></li><li><a href="ember.html">Barry Ember</a></li><li><a href="dashboard.html">Live dashboard</a></li><li><a href="rl-environments.html#connect">Connect over MCP</a></li><li><a href="dashboard.html">Log in</a></li></ul></div>
    </div>
    <div class="foot-word" aria-hidden="true">Barry<i>.</i></div>
    <div class="foot-base"><span>© ${new Date().getFullYear()} Barry AI Inc. · Experimental concept</span><span>Figures are demonstration data for a sample company. People shown are AI-generated and illustrative.</span></div>
  </div>`;
  // Pages with their own footer (the V2 home and Ember pages) keep it.
  if (!document.querySelector("footer.foot")) document.body.append(foot);

  /* ── Icons + logos ─────────────────────────────── */
  $$("[data-i]").forEach(el => { el.outerHTML = el.dataset.i === "plus" ? PLUS : icon(el.dataset.i, 18); });
  $$('[data-logos="marquee"]').forEach(el => {
    const row = LOGOS.map(logoChip).join("") + `<span class="app more">+ any desktop app</span>`;
    el.innerHTML = `<div class="marquee-track"><div style="display:flex;gap:10px">${row}</div><div style="display:flex;gap:10px" aria-hidden="true">${row}</div></div>`;
  });
  const WALL = [["salesforce", "Salesforce"], ["sap", "SAP"], ["microsoft", "Microsoft"], ["jira", "Jira"], ["zendesk", "Zendesk"], ["slack", "Slack"], ["hubspot", "HubSpot"], ["notion", "Notion"]];
  $$('[data-logos="wall"]').forEach(el => {
    el.innerHTML = WALL.map(([f, n]) => `<li><img src="assets/logos/${f}.svg" alt="" loading="lazy"><span>${n}</span></li>`).join("");
  });
  $$('[data-logos="grid"]').forEach(el => { el.innerHTML = LOGOS.map(logoChip).join("") + `<span class="app more">+ any desktop app</span>`; });
  $$("[data-clients]").forEach(el => { el.outerHTML = clientRow(); });

  /* ── Reveal on enter ───────────────────────────── */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
  $$(".rv, .hero-stage").forEach(el => io.observe(el));

  /* ── Scroll-driven word reveal ─────────────────── */
  const wordEls = $$("[data-words]").map(el => {
    const frag = document.createDocumentFragment();
    const push = (text, hl) => text.split(/(\s+)/).forEach(tk => {
      if (!tk) return;
      if (/^\s+$/.test(tk)) { frag.append(tk); return; }
      const s = document.createElement("span"); s.className = "w" + (hl ? " hl" : ""); s.textContent = tk; frag.append(s);
    });
    [...el.childNodes].forEach(n => push(n.textContent, n.nodeType !== 3));
    el.textContent = ""; el.append(frag);
    return { el, words: $$(".w", el) };
  });
  const paintWords = () => {
    const vh = innerHeight;
    wordEls.forEach(({ el, words }) => {
      const r = el.getBoundingClientRect();
      const p = reduced ? 1 : Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.25)));
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle("on", i < n));
    });
  };

  /* ── Segmented controls ────────────────────────── */
  $$(".seg").forEach(g => g.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    $$("button", g).forEach(x => x.setAttribute("aria-pressed", String(x === b)));
  }));

  /* ── Nature-of-work data (process + blueprint pages) ── */
  const WORK = [
    { key: "exec", name: "Execution", color: "#E8412F", pct: 26, desc: "Following known steps in systems: updates, entries, transfers." },
    { key: "comp", name: "Comprehension", color: "#4F86D0", pct: 27, desc: "Reading, searching and checking to understand a case." },
    { key: "crea", name: "Creation", color: "#C98320", pct: 12, desc: "Producing something new: documents, analyses, replies." },
    { key: "deci", name: "Decision", color: "#9C6FD0", pct: 27, desc: "Judgement calls: approvals, exceptions, priorities." },
    { key: "comm", name: "Communication", color: "#5E9A55", pct: 8, desc: "Coordinating with people across chat, calls and email." }
  ];

  /* Roles mini-UI */
  const ROLES = [
    ["Service agent", 59, [46, 22, 6, 12, 14], 62], ["AP specialist", 18, [52, 24, 4, 14, 6], 58],
    ["Sales ops analyst", 11, [28, 30, 16, 14, 12], 41], ["HR coordinator", 9, [34, 20, 10, 12, 24], 37],
    ["Finance controller", 6, [12, 30, 14, 36, 8], 19]
  ];
  $$("[data-roles]").forEach(el => {
    el.innerHTML = `<div class="roles"><div class="row" style="padding-top:0"><span class="label" style="font-size:10.5px">Role</span><span class="label" style="font-size:10.5px">Nature of work</span><span class="label" style="font-size:10.5px;text-align:right">AI fit</span></div>`
      + ROLES.map(([n, ppl, mix, fit]) => `<div class="row"><span>${n}<small>${ppl} people</small></span>
        <span class="stack" title="${WORK.map((w, i) => `${w.name} ${mix[i]}%`).join(" · ")}">${mix.map((v, i) => `<i style="width:${v}%;background:${WORK[i].color}"></i>`).join("")}</span>
        <span class="num">${fit}%</span></div>`).join("")
      + `</div><div class="key">${WORK.map(w => `<span><i style="background:${w.color}"></i>${w.name}</span>`).join("")}</div>`;
  });

  /* ── Signals field: work signals flowing into Barry ── */
  const sigBox = $("#signals");
  if (sigBox) {
    const SIGS = [
      { logo: "zendesk", label: "Zendesk" }, { i: "fields", label: "invoice_id" }, { logo: "sap", label: "SAP" }, { i: "play", label: "Update status" },
      { logo: "salesforce", label: "Salesforce" }, { i: "branch", label: "Refund > €500" }, { logo: "slack", label: "Slack" }, { i: "doc", label: "Ticket #4821" },
      { logo: "jira", label: "Jira" }, { i: "spark", label: "copy from CRM" }, { logo: "microsoft", label: "Excel" }, { i: "clock", label: "SLA 4h" },
      { logo: "hubspot", label: "HubSpot" }, { i: "person", label: "EMP-A41" }, { i: "shield", label: "SOX control" }, { i: "branch", label: "Escalate tier 2" }
    ];
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pts = SIGS.map((s, k) => {
      const a = (k / SIGS.length) * Math.PI * 2 + 0.2;
      const ring = k % 2 ? 0.78 : 1;
      return { s, x: 50 + Math.cos(a) * 41 * ring + (rnd() * 4 - 2), y: 50 + Math.sin(a) * 38 * ring + (rnd() * 4 - 2) };
    });
    sigBox.innerHTML = `<svg class="lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${pts.map(p => `<path vector-effect="non-scaling-stroke" d="M${p.x.toFixed(1)},${p.y.toFixed(1)} Q${((p.x + 50) / 2 + (p.y - 50) * 0.15).toFixed(1)},${((p.y + 50) / 2 - (p.x - 50) * 0.15).toFixed(1)} 50,50"/>`).join("")}</svg>`
      + `<div class="hub"><div><b>Barry<i>.</i></b><span>company brain</span></div></div>`
      + pts.map(({ s, x, y }) => `<span class="sig" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;translate:-50% -50%;--d:${(7 + rnd() * 6).toFixed(1)}s;--dx:${(rnd() * 16 - 8).toFixed(0)}px;--dy:${(rnd() * 16 - 8).toFixed(0)}px;animation-delay:-${(rnd() * 8).toFixed(1)}s">${s.logo ? `<img src="assets/logos/${s.logo}.svg" alt="">` : icon(s.i, 14)}${s.label}</span>`).join("");
  }

  /* ── Tabs (roving, arrow keys) ─────────────────── */
  const tabs = $$('[role="tab"]');
  const selectTab = tb => {
    tabs.forEach(x => { const on = x === tb; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; $("#" + x.getAttribute("aria-controls")).hidden = !on; });
    if (tb.id === "t-now") requestAnimationFrame(placeIsoLabels);
  };
  tabs.forEach((tb, i) => {
    tb.addEventListener("click", () => selectTab(tb));
    tb.addEventListener("keydown", e => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; selectTab(n); n.focus(); e.preventDefault(); }
    });
  });

  /* ── Isometric nature-of-work layers ───────────── */
  const iso = $("#iso");
  function placeIsoLabels() {
    if (!iso) return;
    const b = iso.getBoundingClientRect(); if (!b.height) return;
    $$(".slab", iso).forEach(s => {
      const r = s.getBoundingClientRect(), l = $(`.iso-label[data-k="${s.dataset.k}"]`, iso);
      l.style.top = `${r.top + r.height * 0.42 - b.top}px`;
      l.style.left = `${Math.min(r.right - b.left - 10, b.width - 180)}px`;
    });
  }
  if (iso) {
    const stage = $("#iso-stage"), labels = $("#iso-labels"), list = $("#now-list");
    const GAP = 46, order = [...WORK].reverse();
    stage.innerHTML = order.map((w, i) => `<div class="slab" data-k="${w.key}" style="background:${w.color}d9;transform:translateZ(${i * GAP}px)"></div>`).join("");
    labels.innerHTML = WORK.map(w => `<div class="iso-label" data-k="${w.key}">${w.name} <b>${w.pct}%</b></div>`).join("");
    list.innerHTML = WORK.map(w => `<li data-k="${w.key}" tabindex="0"><i style="background:${w.color}"></i><div><b>${w.name}</b><p>${w.desc}</p></div><span class="pct">${w.pct}%</span></li>`).join("");
    const focusLayer = key => {
      iso.classList.toggle("focus", !!key); list.classList.toggle("dim", !!key);
      $$(".slab", stage).forEach((s, i) => { const on = s.dataset.k === key; s.classList.toggle("on", on); s.style.transform = `translateZ(${i * GAP + (on ? 18 : 0)}px)`; });
      $$(".iso-label", labels).forEach(l => l.classList.toggle("on", l.dataset.k === key));
      $$("li", list).forEach(li => li.classList.toggle("on", li.dataset.k === key));
    };
    $$("li", list).forEach(li => {
      li.addEventListener("mouseenter", () => focusLayer(li.dataset.k)); li.addEventListener("focus", () => focusLayer(li.dataset.k));
      li.addEventListener("mouseleave", () => focusLayer(null)); li.addEventListener("blur", () => focusLayer(null));
    });
  }

  /* ── Sankey: work type → automation fit ────────── */
  const svg = $("#sankey");
  if (svg) {
    const FIT = ["Fully AI · probabilistic", "Fully AI · deterministic", "Mostly AI", "Mostly human", "Fully human", "Process collapse"];
    const FLOWS = [[3, 6, 7, 3, 2, 5], [5, 3, 6, 5, 5, 3], [2, 0, 3, 4, 3, 0], [1, 1, 1, 5, 16, 3], [0, 0, 1, 2, 3, 2]];
    const tip = $("#sankey-tip"), box = svg.parentElement, NS = "http://www.w3.org/2000/svg";
    const W = 1000, H = 470, TOP = 46, BOT = 462, NW = 12, XL = 170, XR = 818, GAPN = 14;
    const k = Math.min((BOT - TOP - GAPN * (WORK.length - 1)) / 100, (BOT - TOP - GAPN * (FIT.length - 1)) / 100);
    const fitTot = FIT.map((_, j) => FLOWS.reduce((s, row) => s + row[j], 0));
    const colY = vals => { const h = vals.reduce((s, v) => s + v * k, 0) + GAPN * (vals.length - 1); let y = TOP + (BOT - TOP - h) / 2; return vals.map(v => { const y0 = y; y += v * k + GAPN; return y0; }); };
    const yl = colY(WORK.map(w => w.pct)), yr = colY(fitTot);
    const el = (tag, attrs, parent = svg) => { const n = document.createElementNS(NS, tag); for (const a in attrs) n.setAttribute(a, attrs[a]); parent.append(n); return n; };
    el("text", { x: XL + NW, y: 18, class: "brk", "text-anchor": "end" }).textContent = "TYPE OF WORK";
    el("text", { x: XR, y: 18, class: "brk" }).textContent = "AUTOMATION FIT";
    const flowsG = el("g", {}), flowEls = [];
    const outOff = WORK.map(() => 0), inOff = FIT.map(() => 0);
    FLOWS.forEach((row, i) => row.forEach((v, j) => {
      if (!v) return;
      const th = v * k, y0 = yl[i] + outOff[i] + th / 2, y1 = yr[j] + inOff[j] + th / 2;
      outOff[i] += th; inOff[j] += th;
      const x0 = XL + NW, x1 = XR, mx = (x0 + x1) / 2;
      const p = el("path", { d: `M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1}`, class: "flow", stroke: WORK[i].color, "stroke-width": Math.max(1, th - 1.5) }, flowsG);
      p.dataset.i = i; p.dataset.j = j; p.dataset.v = v; flowEls.push(p);
    }));
    const nodeG = el("g", {});
    WORK.forEach((w, i) => {
      const g = el("g", { class: "n", tabindex: 0, role: "button", "aria-label": `${w.name}, ${w.pct}% of observed hours` }, nodeG); g.dataset.side = "l"; g.dataset.i = i;
      el("rect", { x: XL, y: yl[i], width: NW, height: w.pct * k, rx: 3, fill: w.color }, g);
      const cy = yl[i] + (w.pct * k) / 2;
      el("text", { x: XL - 14, y: cy - 2, "text-anchor": "end" }, g).textContent = w.name;
      el("text", { x: XL - 14, y: cy + 16, "text-anchor": "end", class: "pct" }, g).textContent = `${w.pct}%`;
    });
    FIT.forEach((f, j) => {
      const g = el("g", { class: "n", tabindex: 0, role: "button", "aria-label": `${f}, ${fitTot[j]}% of observed hours` }, nodeG); g.dataset.side = "r"; g.dataset.j = j;
      el("rect", { x: XR, y: yr[j], width: NW, height: fitTot[j] * k, rx: 3, class: "node-r" }, g);
      const cy = yr[j] + (fitTot[j] * k) / 2;
      el("text", { x: XR + NW + 14, y: cy - 2 }, g).textContent = f;
      el("text", { x: XR + NW + 14, y: cy + 16, class: "pct" }, g).textContent = `${fitTot[j]}%`;
    });
    const showTip = (html, x, y) => { tip.innerHTML = html; tip.style.left = `${x}px`; tip.style.top = `${y}px`; tip.classList.add("show"); };
    const hideTip = () => { tip.classList.remove("show"); svg.classList.remove("hovering"); flowEls.forEach(f => f.classList.remove("on")); };
    const toBox = (cx, cy) => { const b = box.getBoundingClientRect(); return [cx - b.left, cy - b.top]; };
    const svgToBox = (sx, sy) => { const r = svg.getBoundingClientRect(), b = box.getBoundingClientRect(); return [r.left - b.left + sx * r.width / W, r.top - b.top + sy * r.height / H]; };
    flowEls.forEach(p => {
      p.addEventListener("mousemove", e => {
        svg.classList.add("hovering"); flowEls.forEach(f => f.classList.toggle("on", f === p));
        showTip(`<b>${WORK[p.dataset.i].name}</b> → <b>${FIT[p.dataset.j]}</b><br><span class="v">${p.dataset.v}%</span> of observed hours`, ...toBox(e.clientX, e.clientY));
      });
      p.addEventListener("mouseleave", hideTip);
    });
    $$("g.n", nodeG).forEach(g => {
      const on = () => {
        const l = g.dataset.side === "l", idx = +(l ? g.dataset.i : g.dataset.j);
        svg.classList.add("hovering");
        flowEls.forEach(f => f.classList.toggle("on", +(l ? f.dataset.i : f.dataset.j) === idx));
        const rect = g.querySelector("rect"), rx = +rect.getAttribute("x"), ry = +rect.getAttribute("y");
        const total = l ? WORK[idx].pct : fitTot[idx];
        const top3 = (l ? FLOWS[idx].map((v, j) => [FIT[j], v]) : FLOWS.map((row, i) => [WORK[i].name, row[idx]])).filter(d => d[1]).sort((a, b) => b[1] - a[1]).slice(0, 3);
        showTip(`<b>${l ? WORK[idx].name : FIT[idx]}</b> · <span class="v">${total}%</span><br>${top3.map(([n, v]) => `${n} <span class="v">${v}%</span>`).join("<br>")}`, ...svgToBox(rx + NW / 2, ry));
      };
      g.addEventListener("mouseenter", on); g.addEventListener("focus", on);
      g.addEventListener("mouseleave", hideTip); g.addEventListener("blur", hideTip);
    });
    $("#sankey-legend").innerHTML = WORK.map(w => `<span><i style="background:${w.color}"></i>${w.name}</span>`).join("");
    const table = $("#sankey-table"), tbtn = $("#sankey-table-btn");
    table.innerHTML = `<caption class="label" style="text-align:left;padding-bottom:8px">Percentage of observed hours</caption><thead><tr><th>Type of work</th>${FIT.map(f => `<th>${f}</th>`).join("")}<th>Total</th></tr></thead><tbody>`
      + WORK.map((w, i) => `<tr><td>${w.name}</td>${FLOWS[i].map(v => `<td>${v}%</td>`).join("")}<td>${w.pct}%</td></tr>`).join("")
      + `<tr><td><b>Total</b></td>${fitTot.map(v => `<td><b>${v}%</b></td>`).join("")}<td><b>100%</b></td></tr></tbody>`;
    tbtn.addEventListener("click", () => { const open = table.hidden; table.hidden = !open; tbtn.setAttribute("aria-expanded", String(open)); tbtn.textContent = open ? "Hide table" : "View as table"; });
  }

  /* ── Demo form (concept: not connected to a backend) ── */
  const form = $("#demo-form");
  if (form) form.addEventListener("submit", e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    form.hidden = true; $("#demo-done").hidden = false; $("#demo-done").focus();
  });

  /* ── Hero interview still: rotating process list + push-in on scroll ── */
  const iv = $("[data-iv]");
  let paintHero = () => {};
  if (iv) {
    const SETS = [
      [["Invoice reconciliation", "84%", "Finance · 42 h a week by hand"], ["Vendor onboarding", "61%", "Procurement · 9 steps across 4 apps"], ["Month-end reporting", "38%", "Finance · 3 variants"]],
      [["Order intake", "79%", "Operations · 40 runs a day"], ["Claims triage", "66%", "Support · 2 handoffs per case"], ["Contract review", "41%", "Legal · judgement-heavy"]],
      [["Employee onboarding", "72%", "People · 6 systems"], ["Refund approvals", "58%", "Support · approvals in Slack"], ["Quarterly forecast", "33%", "Finance · spreadsheet-led"]]
    ];
    const list = $("[data-iv-list]", iv), dots = $$(".iv-dots i", iv), img = $(".iv-img", iv);
    let k = 0;
    const show = i => {
      list.innerHTML = SETS[i].map(([n, v, sub]) => `<li><b>${n}</b><em>${v} ready</em><span>${sub}</span></li>`).join("");
      dots.forEach((d, j) => d.classList.toggle("on", j === i));
    };
    show(0);
    if (!reduced) setInterval(() => {
      if (document.hidden) return;
      list.classList.add("swap");
      setTimeout(() => { k = (k + 1) % SETS.length; show(k); list.classList.remove("swap"); }, 350);
    }, 4600);
    paintHero = () => {
      if (reduced) return;
      const r = iv.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = Math.min(1, Math.max(0, (innerHeight * 0.9 - r.top) / (r.height + innerHeight * 0.9)));
      img.style.transform = `scale(${(1 + p * 0.5).toFixed(4)})`;
    };
  }

  /* ── From busywork to automation: sticky horizontal flow (ported from getbarry.ai) ── */
  $$(".flowscroll").forEach(fsec => {
    const band = $(".fs-pin", fsec), canvas = $(".fcanvas", fsec), hint = $(".fs-hint", fsec);
    const fnodes = $$(".fnode, .fdot", fsec), paths = $$(".fpath", fsec);
    if (!reduced && innerWidth > 700) {
      fsec.classList.add("fs-js");
      paths.forEach(p => { const l = p.getTotalLength(); p.dataset.len = l; p.style.strokeDasharray = l; p.style.strokeDashoffset = l; });
      let scrollMax = 1, off = 0, hold = 0, dist = 1, target = 0, cur = -1, k = 1;
      const head = $(".fs-head", fsec);
      const measure = () => {
        /* scale the canvas so the whole flow fits the window height (short laptop screens) */
        canvas.style.transform = ""; canvas.style.marginBottom = "";
        const cs = getComputedStyle(band), ccs = getComputedStyle(canvas);
        const avail = innerHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - head.offsetHeight - parseFloat(ccs.marginTop);
        k = Math.max(0.5, Math.min(1, avail / canvas.offsetHeight));
        canvas.style.marginBottom = (-canvas.offsetHeight * (1 - k)).toFixed(1) + "px";
        scrollMax = Math.max(1, canvas.scrollWidth * k - innerWidth + 160);
        if (cur >= 0) render(cur);
        const bandH = band.offsetHeight;
        off = Math.max(0, innerHeight - bandH - 140);
        band.style.top = off + "px";
        hold = Math.round(innerHeight * 0.6);
        dist = Math.round(scrollMax * 1.35);
        fsec.style.height = (bandH + hold + dist) + "px";
      };
      const onScroll = () => { target = Math.max(0, Math.min(1, (off - fsec.getBoundingClientRect().top - hold) / dist)); };
      const render = p => {
        const x = -p * scrollMax, vw = innerWidth;
        canvas.style.transform = `translate3d(${x.toFixed(1)}px,0,0) scale(${k.toFixed(4)})`;
        fnodes.forEach(n => n.classList.toggle("pop", n.offsetLeft * k + x < vw - 150));
        paths.forEach(pa => {
          const bb = pa.getBBox(), l = +pa.dataset.len;
          const t = Math.max(0, Math.min(1, ((vw - 170) - (bb.x * k + x)) / Math.max(1, bb.width * k)));
          pa.style.strokeDashoffset = (l * (1 - t)).toFixed(1);
        });
        if (hint) hint.style.opacity = Math.max(0, 1 - p * 5).toFixed(2);
      };
      const loop = () => {
        const next = cur < 0 ? target : cur + (target - cur) * 0.08;
        const settled = Math.abs(target - next) < 0.0004 ? target : next;
        if (settled !== cur) { cur = settled; render(cur); }
        requestAnimationFrame(loop);
      };
      measure(); onScroll();
      addEventListener("scroll", onScroll, { passive: true });
      addEventListener("resize", () => { measure(); onScroll(); }, { passive: true });
      addEventListener("load", () => { measure(); onScroll(); });
      requestAnimationFrame(loop);
    }
  });

  /* ── How Barry works: pinned card strip, rail follows the scroll ── */
  $$(".journey").forEach(sec => {
    const pin = $(".journey-pin", sec), view = $(".journey-view", sec), track = $(".journey-track", sec);
    const cards = $$(".jcard", sec), rail = $$("[data-rail]", sec), fill = $(".journey-fill", sec);
    const n = cards.length;
    let dist = 1, k = 1, cur = 0, target = 0, active = -1, raf = 0;
    const setActive = i => {
      if (i === active) return; active = i;
      cards.forEach((c, k) => c.classList.toggle("on", k === i));
      rail.forEach((r, k) => r.classList.toggle("on", k === i));
    };
    const pinned = () => !reduced && innerWidth > 700;
    const measure = () => {
      sec.classList.toggle("pinned", pinned());
      sec.style.height = ""; track.style.transform = ""; view.style.height = ""; sec.style.removeProperty("--jimg");
      if (!pinned()) { setActive(0); if (fill) fill.style.width = ""; return; }
      // Fit the whole card inside the window: shrink the motion panel first, then scale the strip
      k = 1; view.style.height = "";
      const need = () => { pin.style.height = "auto"; const h = pin.offsetHeight; pin.style.height = ""; return h; };
      let over = need() - innerHeight;
      if (over > 0) { sec.style.setProperty("--jimg", Math.max(140, 210 - over) + "px"); over = need() - innerHeight; }
      if (over > 0) {
        const th = track.offsetHeight;
        k = Math.max(0.6, (th - over) / th);
        view.style.height = Math.ceil(th * k) + "px";
      }
      const last = cards[n - 1], padL = parseFloat(getComputedStyle(track).paddingLeft) || 0;
      dist = Math.max(1, (last.offsetLeft + last.offsetWidth + padL) * k - view.clientWidth);
      sec.style.height = (innerHeight + dist * 1.15) + "px";
    };
    const read = () => {
      const r = sec.getBoundingClientRect();
      target = Math.min(1, Math.max(0, -r.top / (sec.offsetHeight - innerHeight || 1)));
    };
    const paint = p => {
      if (!pinned()) return;
      track.style.transform = `translate3d(${(-p * dist).toFixed(1)}px,0,0)` + (k < 1 ? ` scale(${k.toFixed(3)})` : "");
      if (fill) fill.style.width = ((1 + p * (n - 1)) / n * 100).toFixed(2) + "%";
      setActive(Math.min(n - 1, Math.round(p * (n - 1))));
    };
    const loop = () => {
      cur += (target - cur) * 0.14;
      if (Math.abs(target - cur) < 0.0005) cur = target;
      paint(cur);
      raf = cur === target ? 0 : requestAnimationFrame(loop);
    };
    const kick = () => { if (!pinned()) return; read(); if (!raf) raf = requestAnimationFrame(loop); };
    rail.forEach((r, k) => r.addEventListener("click", () => {
      if (pinned()) scrollTo({ top: sec.offsetTop + (sec.offsetHeight - innerHeight) * (k / (n - 1)), behavior: "smooth" });
      else cards[k].scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest", inline: "center" });
    }));
    if (!pinned()) view.addEventListener("scroll", () => {
      const mid = view.scrollLeft + view.clientWidth / 2;
      let best = 0, bd = Infinity;
      cards.forEach((c, k) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = k; } });
      setActive(best);
    }, { passive: true });
    measure(); read(); cur = target; paint(cur);
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", () => { measure(); read(); cur = target; paint(cur); }, { passive: true });
    addEventListener("load", () => { measure(); kick(); });
  });

  /* ── Step motion graphics: play only while visible; a finished still frame under reduced motion ── */
  const mgs = $$(".mg-svg");
  if (mgs.length) {
    if (reduced) mgs.forEach(s => { s.pauseAnimations(); s.setCurrentTime(4); });
    else {
      const mio = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.unpauseAnimations() : e.target.pauseAnimations()));
      mgs.forEach(s => { s.pauseAnimations(); mio.observe(s); });
    }
  }

  /* ── Desert band parallax (±46px at scale 1.12) ── */
  const desert = $(".desert-band"), desertImg = desert && $(".desert-bg", desert);
  const paintDesert = () => {
    if (!desert || reduced) return;
    const r = desert.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const t = Math.max(-1, Math.min(1, ((r.top + r.height / 2) - innerHeight / 2) / (innerHeight / 2 + r.height / 2)));
    desertImg.style.transform = `translate3d(0,${(t * 46).toFixed(1)}px,0) scale(1.12)`;
  };

  /* ── Blueprint posture picker ──────────────────── */
  $$("[data-posture]").forEach(box => {
    const P = [
      { h: "21,400", w: "9", p: "7 mo", r: "Every run", m: [8, 22, 40, 30], n: "Start small: agents draft, people approve every run until trust is earned." },
      { h: "38,900", w: "17", p: "5 mo", r: "Exceptions", m: [18, 26, 34, 22], n: "The default for most teams: automate the clear wins, keep a person on every exception." },
      { h: "61,200", w: "29", p: "4 mo", r: "Sampled", m: [34, 28, 24, 14], n: "Move fast: agents own high-volume work end to end, with sampled review and tight guardrails." }
    ];
    const btns = $$("button[data-p]", box);
    const set = (i, anim) => {
      const d = P[i];
      btns.forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.p === i)));
      $$("[data-m]", box).forEach(el => { el.style.flexGrow = d.m[+el.dataset.m]; });
      $$("[data-k]", box).forEach(el => {
        const v = d[el.dataset.k];
        if (!anim || reduced) { el.textContent = v; return; }
        el.classList.add("swap");
        setTimeout(() => { el.textContent = v; el.classList.remove("swap"); }, 180);
      });
    };
    btns.forEach(b => b.addEventListener("click", () => set(+b.dataset.p, true)));
    set(1, false);
  });

  /* ── Hero v2: slow push-in on the backdrop as you scroll ── */
  const h2 = $(".hero2-frame"), h2img = h2 && $(".hero2-bg", h2);
  const paintHero2 = () => {
    if (!h2 || reduced) return;
    const r = h2.getBoundingClientRect();
    if (r.bottom < 0) return;
    const t = Math.min(1, Math.max(0, -r.top / r.height));
    h2img.style.transform = `translate3d(0,${(t * 40).toFixed(1)}px,0) scale(${(1 + t * 0.05).toFixed(4)})`;
  };

  /* ── Simulate section slides up over the pinned Acme Corp frame ── */
  const ivSec = $(".hero-iv"), ivWrap = ivSec && $(":scope > .wrap", ivSec), simSec = $(".sim");
  const stackOn = () => ivSec && simSec && !reduced && innerWidth > 700;
  const sizeStack = () => { if (!ivSec) return; ivSec.style.setProperty("--iv-top", stackOn() ? Math.min(0, innerHeight - ivSec.offsetHeight) + "px" : "0px"); };
  const paintStack = () => {
    if (!stackOn()) { if (ivWrap) { ivWrap.style.transform = ""; ivSec.style.removeProperty("--dim"); ivSec.style.visibility = ""; } return; }
    const top = simSec.getBoundingClientRect().top;
    ivSec.style.visibility = top < 0 ? "hidden" : "";
    if (top > innerHeight || top < -innerHeight) return;
    const p = Math.min(1, Math.max(0, 1 - top / innerHeight));
    ivWrap.style.transform = `translate3d(0,${(p * -32).toFixed(1)}px,0)`;
    ivSec.style.setProperty("--dim", (p * 0.5).toFixed(3));
  };
  sizeStack(); addEventListener("resize", () => { sizeStack(); paintStack(); });

  /* ── Story: opening question inks word by word while pinned ── */
  const story = $(".story"), storyQ = story && $(".story-q", story);
  let storyWords = [];
  if (storyQ) {
    const frag = document.createDocumentFragment();
    const push = (text, hl, into) => text.split(/(\s+)/).forEach(tk => {
      if (!tk) return;
      if (/^\s+$/.test(tk)) { into.append(tk); return; }
      const sp = document.createElement("span"); sp.className = "w" + (hl ? " hl" : ""); sp.textContent = tk; into.append(sp);
    });
    // The highlighted phrase sits in one bold mark, so its highlighter can sweep across lines.
    const kids = [...storyQ.childNodes];
    kids.forEach((n, k) => {
      if (n.nodeType === 3) {
        let t = n.textContent;
        // Keep punctuation right after the phrase on the same line as its last word.
        const m = k > 0 && kids[k - 1].nodeType === 1 && t.match(/^[,.;:!?]+/);
        if (m && frag.lastChild && frag.lastChild.lastElementChild) {
          const last = frag.lastChild.lastElementChild, keep = document.createElement("span"), pt = document.createElement("span");
          keep.style.whiteSpace = "nowrap"; pt.className = "w"; pt.textContent = m[0];
          last.replaceWith(keep); keep.append(last, pt); t = t.slice(m[0].length);
        }
        return push(t, false, frag);
      }
      const mark = document.createElement("span"); mark.className = "story-mark";
      push(n.textContent, true, mark); $$(".w", mark).forEach((w, i) => w.style.setProperty("--i", i)); frag.append(mark);
    });
    storyQ.textContent = ""; storyQ.append(frag);
    storyWords = $$(".w", storyQ);
  }
  const storyMark = storyQ && $(".story-mark", storyQ), storyHl = storyMark ? $$(".w.hl", storyMark) : [];
  const storyNotes = story ? $$(".story-note", story) : [];
  const paintStory = () => {
    if (!story) return;
    const r = story.getBoundingClientRect(), span = Math.max(1, r.height - innerHeight);
    const p = reduced ? 1 : Math.min(1, Math.max(0, -r.top / span));
    const n = Math.round(Math.min(1, (p + 0.04) / 0.7) * storyWords.length);
    storyWords.forEach((w, i) => w.classList.toggle("on", i < n));
    if (storyMark) {
      const lit = storyHl.filter(w => w.classList.contains("on")).length;
      storyMark.style.setProperty("--mark", (lit / storyHl.length).toFixed(3));
      storyMark.classList.toggle("full", lit === storyHl.length);
    }
    storyNotes.forEach(el => el.classList.toggle("on", p >= parseFloat(el.dataset.at)));
    story.classList.toggle("end", p > 0.74);
  };

  /* ── Chapter rail ── */
  const chaps = $$("[data-chapter]");
  let rail = null, railLinks = [];
  if (chaps.length > 2) {
    rail = document.createElement("nav");
    rail.className = "chap-rail"; rail.setAttribute("aria-label", "Story chapters");
    rail.innerHTML = chaps.map((c, i) => `<a href="#${c.id}"><span>${String(i + 1).padStart(2, "0")}</span><b>${c.dataset.chapter}</b></a>`).join("");
    document.body.append(rail);
    railLinks = $$("a", rail);
  }
  const paintRail = () => {
    if (!rail) return;
    const y = innerHeight * 0.5;
    let idx = -1;
    chaps.forEach((c, i) => { if (c.getBoundingClientRect().top < y) idx = i; });
    const ft = $("footer.foot");
    const nearEnd = ft && ft.getBoundingClientRect().top < innerHeight * 0.9;
    rail.classList.toggle("show", idx >= 0 && !nearEnd);
    railLinks.forEach((a, i) => { a.classList.toggle("on", i === idx); a.classList.toggle("past", i < idx); });
  };

  /* ── Context UIs: reveal on view, step highlight, live counters ── */
  const ctxRows = $$("[data-ctx]");
  if (ctxRows.length) {
    const fmt = v => v.toLocaleString("en-US");
    const timers = new Map();
    const startRow = row => {
      if (timers.has(row) || reduced) return;
      const steps = $$(".up-main li", row);
      let k = 0;
      const ticks = $$("[data-tick]", row);
      const t = setInterval(() => {
        if (steps.length) { steps.forEach((li, i) => li.classList.toggle("cur", i === k % steps.length)); k++; }
        ticks.forEach(el => {
          if (Math.random() > 0.35) return;
          const base = +el.dataset.tick, cur = +el.textContent.replace(/,/g, "");
          const lo = Math.max(0, base - Math.max(1, Math.round(base * 0.15))), hi = base + Math.max(1, Math.round(base * 0.15));
          const next = Math.min(hi, Math.max(lo, cur + (Math.random() > 0.45 ? 1 : -1) * Math.max(1, Math.round(base * 0.02))));
          if (next === cur) return;
          el.textContent = fmt(next); el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump");
        });
      }, 1400);
      timers.set(row, t);
    };
    const stopRow = row => { clearInterval(timers.get(row)); timers.delete(row); };
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); startRow(e.target); } else stopRow(e.target);
    }), { threshold: 0.25 });
    ctxRows.forEach(r => io.observe(r));
  }

  /* ── Tabs (solution stages): click, arrow keys, gentle auto-advance while in view ── */
  $$("[data-tabs]").forEach(box => {
    const tabs = $$('[role="tab"]', box), panels = $$('[role="tabpanel"]', box);
    let cur = 0, auto = !reduced, timer = null, visible = false;
    const DUR = 7000;
    const sel = (i, focus) => {
      cur = (i + tabs.length) % tabs.length;
      tabs.forEach((tb, j) => { tb.setAttribute("aria-selected", String(j === cur)); tb.tabIndex = j === cur ? 0 : -1; });
      panels.forEach((p, j) => { p.hidden = j !== cur; if (j === cur) { p.classList.remove("show"); void p.offsetWidth; p.classList.add("show"); } });
      if (focus) tabs[cur].focus();
      box.style.setProperty("--dur", DUR + "ms");
      box.classList.toggle("auto", auto && visible);
      restart();
    };
    const restart = () => { clearTimeout(timer); if (auto && visible) timer = setTimeout(() => sel(cur + 1), DUR); };
    const stop = () => { auto = false; box.classList.remove("auto"); clearTimeout(timer); };
    tabs.forEach((tb, i) => tb.addEventListener("click", () => { stop(); sel(i); }));
    box.addEventListener("keydown", e => {
      if (!e.target.matches('[role="tab"]')) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); stop(); sel(cur + (e.key === "ArrowRight" ? 1 : -1), true); }
    });
    box.addEventListener("mouseenter", () => { clearTimeout(timer); box.classList.add("paused"); });
    box.addEventListener("mouseleave", () => { box.classList.remove("paused"); restart(); });
    new IntersectionObserver(es => es.forEach(en => { visible = en.isIntersecting; sel(cur); }), { threshold: 0.35 }).observe(box);
    sel(0);
  });

  /* ── The shift: one observed day, scrolled hour by hour, becomes a crew ── */
  $$(".shift").forEach(sec => {
    const steps = $$(".shift-step", sec), clock = $("[data-shift-clock]", sec), now = $("[data-shift-now]", sec);
    const bar = $("[data-shift-bar]", sec), fig = $(".shift-fig", sec), tags = $$(".crew-tag", sec);
    const live = () => !reduced && innerWidth > 900;
    const mins = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
    const fmt = v => `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`;
    let cur = -1, raf = 0, shown = mins(steps[0].dataset.time);
    const tick = to => {
      cancelAnimationFrame(raf);
      if (!live()) { shown = to; clock.textContent = fmt(to); return; }
      const from = shown, t0 = performance.now(), dur = 520;
      const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        shown = Math.round(from + (to - from) * e); clock.textContent = fmt(shown); if (k < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    };
    const set = i => {
      if (i === cur) return; cur = i;
      steps.forEach((s, j) => s.classList.toggle("on", live() ? j === i : true));
      tick(mins(steps[i].dataset.time)); now.textContent = steps[i].dataset.name;
      bar.style.width = `${((i + 1) / steps.length) * 100}%`;
      fig.dataset.tint = i; tags.forEach(t => t.classList.toggle("on", i >= +t.dataset.from));
    };
    const pick = () => {
      if (!live()) { sec.classList.add("still"); set(steps.length - 1); return; }
      sec.classList.remove("still");
      const mid = innerHeight * 0.5; let best = 0, bd = Infinity;
      steps.forEach((s, j) => { const r = s.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = j; } });
      set(best);
    };
    let tk = false;
    addEventListener("scroll", () => { if (!tk) { tk = true; requestAnimationFrame(() => { pick(); tk = false; }); } }, { passive: true });
    addEventListener("resize", () => { cur = -1; pick(); });
    pick();
    /* The approval card: a real click, recorded */
    $$("[data-ask]", sec).forEach(box => {
      $("[data-ask-ok]", box).addEventListener("click", () => {
        box.classList.add("done");
        $(".shift-ask-txt", box).innerHTML = "<b>Approved by you</b><span>Posted, with your name on the record</span>";
        $(".shift-ask-btns", box).innerHTML = '<span class="shift-ask-ok">On the record</span>';
      });
    });
  });

  /* ── Frame loop ────────────────────────────────── */
  let ticking = false;
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { paintWords(); paintHero(); paintHero2(); paintDesert(); paintStack(); paintStory(); paintRail(); ticking = false; }); } }, { passive: true });
  paintHero(); paintHero2(); paintDesert(); paintStack(); paintStory(); paintRail();
  addEventListener("resize", () => { paintWords(); placeIsoLabels(); });
  paintWords();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(placeIsoLabels);
})();
