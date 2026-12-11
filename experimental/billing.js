/* Barry — plan and credits.
   Prices come from price-list.js (window.BARRY_PRICES):
   1. Packages: a set monthly price for the company's size. Intelligence is required; Analytics,
      Security and AI Automation are switched on with "+". Over 250 seats, each package costs the
      Business price for every 250 seats.
   2. Credits pay for usage only: every MCP prompt, build, update and agent action. Intelligence
      includes credits each month (reset at renewal). AI Automation is a flat price with its usage
      paid in credits on top. Bought credits never expire.
   3. Add credits: buy once ($10, $100, $500, $1,000 or a custom amount) or turn on auto top-up.
   Loaded before app.js. Registers #/billing and exposes window.BARRY_CREDITS. Demonstration data. */
(() => {
  const D = window.BARRY, P = window.BARRY_PRICES;
  const { icon, mod } = window.BARRY_ICONS;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n) => (Math.round(n * 10) / 10).toLocaleString("en-US");
  const usd = (n) => "€" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: n % 1 ? 2 : 0 });
  const PR = D.pricing, MARGIN = D.partner.margin;
  const SELL = {}; // the partner's own price per unit, per product (defaults to list)
  const sellOf = (a) => SELL[a.k] != null ? SELL[a.k] : a.rate();
  let ctx = null; // filled by app.js: pages, TITLES, topbar, toast

  /* ── Plan ───────────────────────────────────────────── */
  const SEATS = D.org.seats, SIZE = P.sizeFor(SEATS), BLOCKS = P.blocks(SEATS);
  const sizeLine = SIZE.k === "enterprise" ? `Enterprise · Business prices × ${BLOCKS} for ${fmt(SEATS)} seats` : `${SIZE.n} · ${SIZE.d.toLowerCase()}`;
  const INFO = {
    intelligence: { n: "Barry Monitor", glyph: "blueprint", unit: "seat", rate: () => PR.monitor, qty: () => SEATS, d: "Finds the work AI can take, and what it is worth.", feats: ["Blueprint and process maps", "Team totals, no individual scores", "Knowledge base your AI tools can read"] },
    analytics: { n: "Team insights", hidden: true, rate: () => 0, qty: () => 0, d: "", feats: [""] },
    security: { n: "Barry Shield", glyph: "security", unit: "seat", rate: () => PR.shield, qty: () => SEATS, d: "Protects how people use AI. Also sold on its own.", feats: ["Company data going into AI tools", "AI tools and apps with access", "Your AI policy, checked every hour"] },
    automation: { n: "Barry RL", glyph: "environment", unit: "live agent", rate: () => PR.agent, qty: () => (ctx && ctx.liveAgents ? ctx.liveAgents() : 0), d: "Proves agents in a simulation, then runs them.", feats: ["Simulation for each process", "Agents compared with your best people", "Approvals wherever people use judgement"], needs: ["env", "ag"] }
  };
  const PKGS = P.packages.map((p) => ({ ...p, ...INFO[p.k] }));
  const ADDONS = PKGS.filter((p) => !p.base);
  const pkg = (k) => PKGS.find((p) => p.k === k);
  const priceOf = (k) => { const a = pkg(k); return a ? a.qty() * a.rate() : 0; }, creditsOf = (k) => P.creditsOf(k, SEATS);

  // What each action costs, in credits. Organisation-wide builds scale with seats.
  const bySeat = (per, min) => Math.max(min, Math.round(per * SEATS));
  const RATES = [
    ["mcp.prompt", "mcp", "Question from an AI tool", 1], ["mcp.deep", "mcp", "Deep question from an AI tool", 3], ["mcp.task", "mcp", "Task run from an AI tool", 10],
    ["bp.generate", "bp", "Generate the blueprint", bySeat(1.5, 500)], ["bp.refresh", "bp", "Refresh the blueprint", bySeat(0.4, 150)], ["bp.update", "bp", "Update the blueprint", 25],
    ["pi.generate", "pi", "Generate Process Intelligence", bySeat(1.2, 400)], ["pi.map", "pi", "Map a new process", 60], ["pi.refresh", "pi", "Refresh a process", 15],
    ["kb.ingest", "kb", "Add a knowledge document", 5],
    ["env.generate", "env", "Build a simulation", 2000], ["env.build", "env", "Build a simulation", 2000], ["env.rebuild", "env", "Rebuild a simulation", 40],
    ["ag.generate", "ag", "Build an agent", 1000], ["sim.run", "ag", "Run a forecast", 120],
    ["agent.action", "ag", "Agent action", 0.5]
  ].map(([k, cat, n, cr]) => ({ k, cat, n, cr }));
  const R = Object.fromEntries(RATES.map((r) => [r.k, r]));
  const SHOWN = ["mcp.prompt", "mcp.deep", "bp.update", "pi.map", "env.build", "ag.generate", "sim.run", "agent.action"];
  const CATS = { mcp: "Questions from AI tools", bp: "Blueprint", pi: "Process Intelligence", kb: "Knowledge base", env: "Simulation", ag: "Agents and forecasts" };
  const CLIENTS = ["Claude", "Claude", "ChatGPT", "Cursor", "Claude Code"];
  const DEEP = ["rank_automations", "get_process_map", "get_aop"], LIGHT = ["search_workflows", "query_kb", "field_lookup", "get_employee_stats"];

  /* ── Billing period: day 18 of 30, matching the pilot ── */
  const PERIOD = 30, TODAY_I = Math.min(PERIOD - 1, (D.org.pilotDay || 18) - 1), PART = 0.55;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const dayAt = (i) => { const d = new Date(today); d.setDate(today.getDate() + i - TODAY_I); return d; };
  const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const dshort = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const START = dayAt(0), RENEW = dayAt(PERIOD);

  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const HIST = Array.from({ length: TODAY_I + 1 }, (_, i) => {
    const wd = dayAt(i).getDay(), wk = wd === 0 || wd === 6 ? 0.22 : 1, part = i === TODAY_I ? PART : 1;
    return { mcp: Math.round((150 + rnd() * 110) * wk * part * (0.8 + (i / TODAY_I) * 0.45)), pi: rnd() < 0.35 ? 15 * Math.ceil(rnd() * 3) : 0, kb: rnd() < 0.3 ? 5 * Math.ceil(rnd() * 6) : 0 };
  });

  /* ── State ──────────────────────────────────────────── */
  const KEY = "barry.credits.v6";
  const LOW_AT = 500; // credits left that count as running low, and where auto top-up starts
  const AUTO_AMOUNTS = [20, 50, 100], AUTO_CAPS = [100, 200, 500];
  const fresh = () => ({ period: key(START), addons: ["security", "automation"], bought: 0, pm: false, auto: false, autoAmt: 50, autoCap: 200, topped: 0, live: {}, ledger: [] });
  const BS = (() => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.period === key(START)) return { ...fresh(), ...s }; } catch { /* fresh */ } return fresh(); })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(BS)); } catch { /* private mode */ } };
  const ui = { details: false, buy: 100, custom: "" };

  const on = () => ["intelligence", ...BS.addons];
  const dayCats = (i) => { const h = HIST[i] || {}, l = BS.live[key(dayAt(i))] || {}, o = {}; Object.keys(CATS).forEach((c) => { o[c] = (h[c] || 0) + (l[c] || 0); }); return o; };
  const dayTotal = (i) => Object.values(dayCats(i)).reduce((a, b) => a + b, 0);
  const used = () => { let s = 0; for (let i = 0; i <= TODAY_I; i++) s += dayTotal(i); return s; };
  const catTotals = () => { const t = {}; Object.keys(CATS).forEach((c) => { t[c] = 0; }); for (let i = 0; i <= TODAY_I; i++) { const d = dayCats(i); for (const c in d) t[c] += d[c]; } return t; };
  // Included credits are spent first; bought credits after that.
  const included = () => on().reduce((s, k) => s + creditsOf(k), 0);
  const inclLeft = () => Math.max(0, included() - used());
  const boughtLeft = () => Math.max(0, BS.bought - Math.max(0, used() - included()));
  const left = () => inclLeft() + boughtLeft();
  const pace = () => used() / (TODAY_I + PART);
  const monthly = (list = on()) => list.reduce((s, k) => s + priceOf(k), 0);
  const low = () => left() < LOW_AT;
  const CAP = () => included() + 5000;
  const runway = (l) => { const d = pace() ? Math.floor(l / pace()) : Infinity; return d < 1 ? "less than a day at your pace" : d === Infinity ? "no usage yet" : `about ${d} day${d === 1 ? "" : "s"} at your pace`; };

  /* ── Charging ───────────────────────────────────────── */
  function addCredits(dollars, src) {
    const cr = Math.round(dollars * P.perDollar);
    BS.bought += cr;
    BS.ledger.unshift({ t: Date.now(), k: "buy", cr: -cr, src, note: `${fmt(cr)} credits · ${usd(dollars)}` });
    return cr;
  }
  // Auto top-up: when the balance runs low, buy the set amount, up to the monthly cap.
  function autoTopUp(need = 0, bg = true) {
    while (BS.auto && BS.pm && (left() < Math.max(need, LOW_AT)) && BS.topped + BS.autoAmt <= BS.autoCap) {
      BS.topped += BS.autoAmt;
      const cr = addCredits(BS.autoAmt, "Auto top-up");
      if (!bg && ctx) ctx.toast(`Balance ran low, so auto top-up added ${fmt(cr)} credits (${usd(BS.autoAmt)}). ${usd(BS.topped)} of your ${usd(BS.autoCap)} monthly cap used`);
    }
  }
  function charge(k, o = {}) {
    const r = R[k]; if (!r) return true;
    const lock = ADDONS.find((a) => a.needs && a.needs.includes(r.cat) && !BS.addons.includes(a.k));
    if (lock) return refuse(o, `${r.n} is part of ${lock.n}. Add it in Plan and billing to unlock it`);
    const cost = r.cr * (o.qty || 1);
    autoTopUp(cost, o.bg);
    if (left() < cost) return refuse(o, `Out of credits: ${r.n} needs ${fmt(cost)}. Add credits or turn on auto top-up`, true);
    const dk = key(dayAt(TODAY_I)), day = BS.live[dk] || (BS.live[dk] = {});
    day[r.cat] = (day[r.cat] || 0) + cost;
    BS.ledger.unshift({ t: Date.now(), k, cr: cost, src: o.src || "You", note: o.note || "" });
    if (BS.ledger.length > 100) BS.ledger.length = 100;
    autoTopUp(0, true);
    save(); refresh(o.bg ? 0 : cost);
    return true;
  }
  function refuse(o, msg, empty) {
    if (!o.bg && ctx) ctx.toast(msg);
    if (!o.bg && empty) openModal();
    $$(".credit-chip").forEach((c) => { c.classList.remove("refused"); void c.offsetWidth; c.classList.add("refused"); });
    return false;
  }

  // Live usage keeps arriving: MCP prompts from connected AI clients and live agent steps.
  // Barry Monitor is part of the package price, so monitoring events are not charged.
  const proc = () => { try { return JSON.parse(localStorage.getItem("barry.process.v1")) || {}; } catch { return {}; } };
  setInterval(() => {
    if (document.hidden || !location.hash.startsWith("#/billing")) return; // live usage ticks only while you watch billing
    const pr = proc(), r = rnd(), c = CLIENTS[Math.floor(rnd() * CLIENTS.length)], src = `${c} · ${D.departments[Math.floor(rnd() * D.departments.length)]}`;
    if (pr.env && r < 0.06) charge("mcp.task", { src, note: "run_task", bg: true });
    else if (r < 0.3) charge("mcp.deep", { src, note: DEEP[Math.floor(rnd() * DEEP.length)], bg: true });
    else charge("mcp.prompt", { src, note: LIGHT[Math.floor(rnd() * LIGHT.length)], bg: true });
    const live = Array.isArray(pr.deployed) ? pr.deployed.length : 0;
    if (live && rnd() < 0.5) charge("agent.action", { qty: live * 2, src: `${live} live agent${live > 1 ? "s" : ""}`, bg: true });
  }, 5200);

  /* ── Topbar chip and sidebar balance ────────────────── */
  const chipV = () => `<b class="num">${fmt(Math.floor(left()))}</b> credits`;
  const chip = () => `<a class="credit-chip" href="#/billing" title="Credits left. Every action Barry takes uses credits">${icon("coins", 15)}<span class="cc-v">${chipV()}</span></a>`;
  const sideInner = () => `${icon(low() ? "alert" : "coins", 16)}<span><b class="num">${fmt(Math.floor(left()))}</b> credits left</span><span class="sc-plus" aria-hidden="true">${icon("plus", 15)}</span>`;
  const side = () => `<button class="side-credits${low() ? " low" : ""}" data-bill="open" title="Add credits">${sideInner()}</button>`;
  function refresh(cost) {
    $$(".credit-chip").forEach((c) => {
      $(".cc-v", c).innerHTML = chipV();
      if (cost >= 1) { const f = document.createElement("span"); f.className = "cc-hit"; f.textContent = `−${fmt(cost)}`; c.appendChild(f); setTimeout(() => f.remove(), 1400); }
    });
    $$(".side-credits").forEach((b) => { b.classList.toggle("low", low()); b.innerHTML = sideInner(); });
    rerender("#bl-plan", planCard);
    rerender("#bl-usage", usageCard);
    if (ui.details) rerender("#bl-ledger", ledger);
    rerender("#bm-bal", () => balLine());
  }
  const route0 = () => { if (location.hash.startsWith("#/billing") && ctx) { const y = window.scrollY; ctx.route(); window.scrollTo(0, y); } };
  function rerender(id, fn) { const el = $(id); if (el) el.innerHTML = fn(); }

  /* ── Page ───────────────────────────────────────────── */
  function page() {
    const list = PKGS.filter((a) => !a.hidden), act = (a) => a.base || BS.addons.includes(a.k);
    const total = monthly(), whole = total * (1 - MARGIN), sold = list.filter(act).reduce((s, a) => s + a.qty() * sellOf(a), 0);
    return `${ctx.topbar([["Home", "#/home"], ["Plan and billing"]])}
    <div class="page bl">
      <div class="bl-head"><div><span class="eyebrow">Visible to ${esc(D.partner.name)} only</span><h1>Plan and billing</h1><p>What ${esc(D.org.name)} pays each month, what you pay Barry, and your margin. Prices are per seat, with no size steps. Barry RL is charged per agent at work.</p></div>
        <span class="bl-seats">${icon("people", 15)} <b class="num">${fmt(SEATS)}</b> seats</span></div>
      <section class="bl-sec" style="margin-top:0">
        <div class="card"><table class="table bl-bill"><thead><tr><th>Product</th><th class="right">Quantity</th><th class="right">List price</th><th class="right">Your price</th><th class="right">${esc(D.org.name)} pays</th><th class="right">You pay Barry</th><th class="right">Your margin</th></tr></thead><tbody>
          ${list.map((a) => `<tr class="${act(a) ? "" : "off"}"><td><div class="bl-pn">${mod(a.glyph, "bl-ad-ico")}<span><b>${a.n}</b><small>${act(a) ? esc(a.d) : "Not active for this client"}</small></span></div></td>
            <td class="right num">${act(a) ? `${fmt(a.qty())} ${a.unit}${a.qty() === 1 ? "" : "s"}` : "—"}</td>
            <td class="right num">${usd(a.rate())} <small class="muted">/ ${a.unit}</small></td>
            <td class="right num"><span class="sell">€<input type="number" min="0" step="0.5" value="${sellOf(a)}" data-sell="${a.k}" aria-label="Your price for ${a.n} per ${a.unit}"></span></td>
            <td class="right num"><b>${act(a) ? usd(Math.round(a.qty() * sellOf(a))) : "—"}</b></td>
            <td class="right num">${act(a) ? usd(Math.round(priceOf(a.k) * (1 - MARGIN))) : "—"}</td>
            <td class="right num">${act(a) ? usd(Math.round(a.qty() * sellOf(a) - priceOf(a.k) * (1 - MARGIN))) : "—"}</td></tr>`).join("")}
          <tr class="bl-total"><td><b>Each month</b></td><td></td><td></td><td></td><td class="right num"><b>${usd(Math.round(sold))}</b></td><td class="right num"><b>${usd(Math.round(whole))}</b></td><td class="right num"><b>${usd(Math.round(sold - whole))}</b> <small class="muted">${sold ? Math.round(((sold - whole) / sold) * 100) : 0}%</small></td></tr>
        </tbody></table></div>
        <p class="muted bl-note">You set your own price; Barry bills you the partner price (list minus ${Math.round(MARGIN * 100)}% at ${esc(D.partner.tier)}). One invoice from Barry each month for all your clients. Seat counts sync to ConnectWise, Autotask and HaloPSA, so you bill the client from your own PSA.</p>
      </section>
      <section class="bl-sec">
        <div class="bl-sec-head"><h2>Products for ${esc(D.org.name)}</h2><p>Each one works on its own. Switch one on or off with +.</p></div>
        <div class="bl-addons" id="bl-addons">${addonsGrid()}</div>
      </section>
      <section class="bl-sec">
        <div class="bl-sec-head"><h2>Usage credits for ${esc(D.org.name)}</h2><p>Credits pay for the work Barry's AI does: building and updating the Blueprint and process maps, simulations and agents, and answering questions from AI tools. Collecting data never uses credits, and Barry Shield never does. ${esc(D.org.name)} has its own cap, and its usage is billed to ${esc(D.org.name)}.</p></div>
        <div class="bl-top">
          <div class="card bl-card" id="bl-plan">${planCard()}</div>
          <div class="card bl-card" id="bl-usage">${usageCard()}</div>
        </div>
        <div id="bl-details"${ui.details ? "" : " hidden"}>${ui.details ? details() : ""}</div>
      </section>
      <section class="bl-sec">
        <div class="bl-sec-head"><h2>What credits pay for</h2><p>One credit is ${usd(P.credit)}, so ${usd(1)} buys ${P.perDollar} credits. Included credits are used first and reset on ${dshort(RENEW)}. Credits you buy never expire.</p></div>
        <div class="card bl-rates">${SHOWN.map((k) => `<div class="bl-rate"><span>${R[k].n}</span><b class="num">${fmt(R[k].cr)}</b><em>${R[k].cr === 1 ? "credit" : "credits"} · ${usd(R[k].cr * P.credit)}</em></div>`).join("")}</div>
      </section>
    </div>`;
  }

  function planCard() {
    const l = left(), incl = included(), pool = incl + BS.bought, pct = pool ? (l / pool) * 100 : 0;
    return `<div class="bl-plan-top">
        <img class="bl-mark" src="assets/img/barry-monogram.png" alt="">
        <div><div class="bl-plan-name">Credits · ${esc(D.org.name)}</div>
          <div class="bl-plan-cr">${fmt(incl)} credits included each month</div>
          <div class="bl-plan-sub">Cap ${fmt(CAP())} a month, set by ${esc(D.partner.name)} · renews ${dshort(RENEW)}</div></div>
      </div>
      <div class="bl-box">
        <div class="bl-row bl-row-cr"><b>Credits left</b><button class="bl-link" data-bill="details"><b class="num">${fmt(Math.floor(l))}</b> left ${icon("chevron", 14)}</button></div>
        <div class="bl-bar${l <= 0 ? " empty" : ""}${low() ? " low" : ""}"><span style="width:${Math.max(0, Math.min(100, pct))}%"></span></div>
        <div class="bl-row bl-row-sm"><span class="muted">${fmt(Math.floor(inclLeft()))} of ${fmt(incl)} included left${BS.bought ? ` · ${fmt(Math.floor(boughtLeft()))} bought` : ""} · ${runway(l)}</span><button class="btn btn-sm" data-bill="details">Details</button></div>
      </div>
      <div class="bl-box bl-more">
        <div><b>Auto top-up ${BS.auto && BS.pm ? "on" : "off"}</b><span>${BS.auto && BS.pm ? `Adds ${usd(BS.autoAmt)} of credits below ${fmt(LOW_AT)} left, up to ${usd(BS.autoCap)} a month.` : "Turn it on so Barry never stops when credits run out."}</span></div>
        <button class="btn btn-primary" data-bill="open">${icon("plus", 15)} Add credits</button>
      </div>`;
  }

  function addonsGrid() {
    const card = (a) => {
      const isOn = a.base || BS.addons.includes(a.k);
      return `<article class="card bl-ad${isOn ? " on" : ""}">
        <div class="bl-ad-top">${mod(a.glyph, "bl-ad-ico")}
          ${a.base ? `<span class="bl-ad-inc">${icon("check", 13)} Active</span>`
            : `<button class="bl-ad-btn" data-bill="addon" data-k="${a.k}" aria-pressed="${isOn}" aria-label="${isOn ? `Remove ${a.n}` : `Add ${a.n}`}" title="${isOn ? `Remove ${a.n}` : `Add ${a.n}`}">${icon(isOn ? "check" : "plus", 18)}</button>`}</div>
        <h3>${a.n}</h3><p>${a.d}</p>
        <ul>${a.feats.map((f) => `<li>${icon("check", 14)} ${f}</li>`).join("")}</ul>
        <div class="bl-ad-price"><b class="num">${usd(a.rate())}</b> per ${a.unit} a month
          <small class="muted">${a.unit === "seat" ? `${fmt(SEATS)} seats · ${usd(priceOf(a.k))} a month` : `${fmt(a.qty())} at work now · ${usd(priceOf(a.k))} a month`}</small></div>
      </article>`;
    };
    return PKGS.filter((a) => !a.hidden).map(card).join("");
  }

  function usageCard() {
    const days = Array.from({ length: TODAY_I + 1 }, (_, i) => dayTotal(i)), max = Math.max(...days) || 1;
    const W = 600, H = 70, x = (i) => (i / TODAY_I) * W, y = (v) => H - 4 - (v / max) * (H - 10);
    const line = days.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
    const ct = catTotals(), top = Object.keys(CATS).sort((a, b) => ct[b] - ct[a]).filter((c) => ct[c] > 0).slice(0, 4);
    return `<button class="bl-usage-head" data-bill="details"><b>Usage</b>${icon("chevron", 16)}</button>
      <svg class="bl-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Credits used per day this month"><path d="${line}"/></svg>
      <div class="bl-spark-x"><span>${dshort(START)}</span><span>${dshort(today)}</span></div>
      <div class="bl-row bl-sum"><b>This month</b><b class="num">${fmt(Math.round(used()))} credits</b></div>
      ${top.map((c) => `<div class="bl-row bl-cat"><span>${CATS[c]}</span><span class="num muted">${fmt(Math.round(ct[c]))} credits</span></div>`).join("")}
      <div class="bl-usage-foot"><button class="btn" data-bill="details">${ui.details ? "Hide usage details" : "More usage details"}</button></div>`;
  }

  function details() {
    return `<div class="bl-details">
      <div class="card"><div class="bl-dh"><h3>Every charge</h3><span class="muted"><span class="live-dot"></span>&nbsp; live</span></div><div id="bl-ledger">${ledger()}</div></div>
    </div>`;
  }

  function ledger() {
    const rows = BS.ledger.slice(0, 12);
    if (!rows.length) return `<p class="bl-empty muted">Charges appear here as Barry works: MCP prompts, blueprint updates, process maps and agent actions.</p>`;
    const name = (l) => R[l.k] ? esc(R[l.k].n) : l.k === "buy" ? `<b>${esc(l.src)}</b>` : "<b>Package change</b>";
    return `<table class="table bl-table"><tbody>${rows.map((l) => `<tr>
      <td class="mono muted nowrap">${new Date(l.t).toTimeString().slice(0, 8)}</td>
      <td>${name(l)}${l.note ? `<small class="mono">${esc(l.note)}</small>` : ""}</td>
      <td class="muted">${esc(l.src)}</td>
      <td class="right num"><b>${l.cr > 0 ? `−${fmt(l.cr)}` : l.cr < 0 ? `+${fmt(-l.cr)}` : ""}</b></td></tr>`).join("")}</tbody></table>`;
  }

  /* ── Add credits modal ──────────────────────────────── */
  const buyAmount = () => (ui.custom !== "" ? +ui.custom : ui.buy);
  const balLine = () => `Current balance <b class="num">${fmt(Math.floor(left()))} credits left</b>`;
  function autoBox() {
    if (!BS.pm) return `<div class="bm-auto">
        <div class="bm-auto-h"><b>Auto top-up</b><span class="bm-rec">Recommended</span></div>
        <p>Automatically buy credits when your balance runs low.</p>
        <button class="btn btn-dark" data-bill="pm">Add payment method</button>
      </div>`;
    const seg = (list, cur, kind) => `<div class="bm-seg" role="radiogroup">${list.map((v) => `<button class="${v === cur ? "on" : ""}" data-bill="${kind}" data-v="${v}" role="radio" aria-checked="${v === cur}">${usd(v)}</button>`).join("")}</div>`;
    return `<div class="bm-auto">
        <div class="bm-auto-h"><b>Auto top-up</b><span class="bm-rec">Recommended</span>
          <button class="bm-switch${BS.auto ? " on" : ""}" data-bill="auto" role="switch" aria-checked="${BS.auto}" aria-label="Auto top-up"><span></span></button></div>
        <p>When fewer than ${fmt(LOW_AT)} credits are left, buy more automatically. Company card on file (demo).</p>
        <div class="bm-auto-opts${BS.auto ? "" : " off"}">
          <div><span>Add each time</span>${seg(AUTO_AMOUNTS, BS.autoAmt, "amt")}</div>
          <div><span>Up to, each month</span>${seg(AUTO_CAPS, BS.autoCap, "cap")}</div>
        </div>
      </div>`;
  }
  function modalBody() {
    const amt = buyAmount(), okAmt = amt >= P.minBuy;
    return `<div class="bm-head"><h2 id="bm-title">Add credits</h2><button class="x" data-bill="close" aria-label="Close">${icon("x", 16)}</button></div>
      <p class="bm-sub">Turn on auto top-up so you don't run out, or buy credits once. ${usd(1)} = ${P.perDollar} credits.</p>
      <p class="bm-bal" id="bm-bal">${balLine()}</p>
      <div id="bm-auto">${autoBox()}</div>
      <p class="bm-or">Or buy once</p>
      <div class="bm-presets">${P.buyOnce.map((v) => `<button class="${ui.custom === "" && ui.buy === v ? "on" : ""}" data-bill="buy" data-v="${v}">${usd(v)}</button>`).join("")}</div>
      <label class="bm-custom"><span>Or enter custom amount</span>
        <span class="bm-in"><em>${P.cur}</em><input id="bm-amt" type="number" min="${P.minBuy}" step="10" placeholder="Enter amount" value="${esc(ui.custom)}" inputmode="decimal"></span>
        <small class="muted" id="bm-min">Minimum ${usd(P.minBuy)}.${okAmt ? ` ${usd(amt)} buys ${fmt(Math.round(amt * P.perDollar))} credits.` : ""}</small></label>
      <div class="bm-foot"><button class="btn" data-bill="close">Cancel</button>
        <button class="btn btn-dark" id="bm-go" data-bill="purchase"${okAmt ? "" : " disabled"}>Purchase ${okAmt ? fmt(Math.round(amt * P.perDollar)) + " " : ""}credits</button></div>`;
  }
  let lastFocus = null;
  function openModal() {
    closeModal(true);
    lastFocus = document.activeElement;
    const wrap = document.createElement("div");
    wrap.className = "bm-wrap"; wrap.id = "bm";
    wrap.innerHTML = `<div class="bm-scrim" data-bill="close"></div><div class="bm" role="dialog" aria-modal="true" aria-labelledby="bm-title">${modalBody()}</div>`;
    document.body.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add("open"));
    const f = $(".bm .x"); if (f) f.focus();
  }
  function closeModal(now) {
    const m = $("#bm"); if (!m) return;
    if (now) m.remove(); else { m.classList.remove("open"); setTimeout(() => m.remove(), 180); }
    if (!now && lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function liveAmount() {
    const amt = buyAmount(), ok = amt >= P.minBuy, go = $("#bm-go"), mn = $("#bm-min");
    if (go) { go.disabled = !ok; go.textContent = `Purchase ${ok ? fmt(Math.round(amt * P.perDollar)) + " " : ""}credits`; }
    if (mn) mn.textContent = `Minimum ${usd(P.minBuy)}.${ok ? ` ${usd(amt)} buys ${fmt(Math.round(amt * P.perDollar))} credits.` : ""}`;
    $$(".bm-presets button").forEach((b) => b.classList.toggle("on", ui.custom === "" && +b.dataset.v === ui.buy));
  }

  /* ── Events ─────────────────────────────────────────── */
  const scrollTo = (sel) => setTimeout(() => { const el = $(sel); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 30);
  function setDetails(v) { ui.details = v; const d = $("#bl-details"); if (d) { d.hidden = !v; d.innerHTML = v ? details() : ""; } rerender("#bl-usage", usageCard); }
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-bill]"); if (!el) return;
    switch (el.dataset.bill) {
      case "details": setDetails(!ui.details); if (ui.details) scrollTo("#bl-details"); break;
      case "open": openModal(); break;
      case "close": closeModal(); break;
      case "buy": ui.buy = +el.dataset.v; ui.custom = ""; { const i = $("#bm-amt"); if (i) i.value = ""; } liveAmount(); break;
      case "pm": BS.pm = true; BS.auto = true; save(); rerender("#bm-auto", autoBox); refresh(0); ctx.toast(`Payment method added (demo). Auto top-up is on: ${usd(BS.autoAmt)} at a time, up to ${usd(BS.autoCap)} a month`); break;
      case "auto": BS.auto = !BS.auto; save(); rerender("#bm-auto", autoBox); refresh(0); ctx.toast(BS.auto ? "Auto top-up on" : "Auto top-up off. Charged actions stop when credits run out"); break;
      case "amt": BS.autoAmt = +el.dataset.v; save(); rerender("#bm-auto", autoBox); refresh(0); break;
      case "cap": BS.autoCap = +el.dataset.v; save(); rerender("#bm-auto", autoBox); refresh(0); break;
      case "purchase": {
        const amt = buyAmount(); if (!(amt >= P.minBuy)) break;
        const cr = addCredits(amt, "Bought credits");
        save(); refresh(0); closeModal();
        ctx.toast(`${fmt(cr)} credits added for ${usd(amt)}. They never expire (demo, no payment taken)`);
        break;
      }
      case "addon": {
        const a = pkg(el.dataset.k), was = BS.addons.includes(a.k), cost = usd(priceOf(a.k));
        BS.addons = was ? BS.addons.filter((k) => k !== a.k) : [...BS.addons, a.k];
        BS.ledger.unshift({ t: Date.now(), k: "change", cr: 0, src: "You", note: `${a.n} ${was ? "removed" : "added"}` });
        save(); route0(); refresh(0);
        ctx.toast(was ? `${a.n} removed. ${cost} a month less` : `${a.n} added: ${a.feats[0]} and more are unlocked. +${cost} a month`);
        break;
      }
    }
  });
  document.addEventListener("input", (ev) => { if (ev.target.id === "bm-amt") { ui.custom = ev.target.value; liveAmount(); } });
  document.addEventListener("change", (ev) => { if (ev.target.dataset && ev.target.dataset.sell) { SELL[ev.target.dataset.sell] = Math.max(0, +ev.target.value || 0); route0(); } });
  document.addEventListener("keydown", (ev) => {
    if (!$("#bm")) return;
    if (ev.key === "Escape") closeModal();
    if (ev.key === "Enter" && ev.target.id === "bm-amt") { const b = $("#bm-go"); if (b && !b.disabled) b.click(); }
  });

  /* ── Register with the dashboard ────────────────────── */
  (window.BARRY_EXT = window.BARRY_EXT || []).push((c) => {
    ctx = c;
    c.pages.billing = () => page();
    c.TITLES.billing = "Plan and billing";
  });
  window.BARRY_CREDITS = { stats: () => ({ used: Math.round(used()), cap: CAP() }), charge, chip, side, open: openModal, rate: (k) => R[k], has: (k) => k === "intelligence" || BS.addons.includes(k) };
})();
