/* Billing: the workspace's plan and what it used, on the seat plans in price-list.js (window.BARRY_PLANS),
 * modelled on Langdock's pricing. Route #/plan, linked from the account menu in both views.
 *
 * - Your plan: Barry Core seats (Core and Max), AI models included or your own keys, monthly or annual, and the
 *   add-ons: Voice Agent minutes, RL environments and Agents, API and MCP, Barry Shield.
 * - Credits: the prepaid balance that pays for usage at each model's API price; buy more or top up automatically.
 * - Usage-based charges by day and service (extra AI usage, Voice Agent minutes, RL and Agents, API and MCP),
 *   as a stacked bar chart with a table view.
 * - Limits (extra usage cap, member budgets, API spend limit) and recent charges.
 *
 * Usage is generated from the plan, so it is demonstration data. Changes are kept in this browser
 * (barry.billing.v1). Loaded before app.js.
 */
(() => {
  "use strict";
  const D = window.BARRY, P = window.BARRY_PLANS;
  if (!D || !P) return;
  const { icon } = window.BARRY_ICONS;
  const KEY = "barry.billing.v1";
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Math.round(n).toLocaleString("en-US");
  const money = P.money;
  const orb = (tone, w, live = true) => `<span class="barry-orb" data-orb${live ? ' data-orb-state="live"' : ""} data-orb-tone="${tone}" style="width:${w}px"></span>`;
  let ctx = null, view = "chart";
  // The company's services (onboarding.js): monitor, app, voice, meetings, rl, shield. They follow from the plan.
  const SVC = () => window.BARRY_SERVICES;
  const meetNorm = (v) => (SVC() ? SVC().normMeetings(v) : "off");

  /* ── Stored changes, per workspace ── */
  // Re-read on every page draw: People (workspace.js) also changes the Max seat count here.
  let store = {};
  const reload = () => { try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { store = {}; } };
  reload();
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private mode */ } };
  const client = () => { const W = window.BARRY_WS, id = W ? W.dataWs() : "acme"; return D.clients.find((c) => c.id === id) || D.clients[0]; };
  const mine = () => { const id = client().id; return store[id] || (store[id] = {}); };

  /* ── The plan this workspace is on ── */
  function planNow(c = client()) {
    reload();
    const o = (store[c.id] || {}).plan || {}, p0 = c.plan || {}, pick = (k, d) => (o[k] != null ? o[k] : p0[k] != null ? p0[k] : d);
    const seats = c.seats;
    if (!c.products.includes("m") && !o.k) {
      const per = P.shieldPrice(false);
      return { k: "shield", n: "Barry Shield", tone: "amber", seats, max: 0, yearly: false, byok: false, shield: true, rlOn: false, pkg: "starter", voice: "off", meetings: "off", extra: false, cap: 0,
        minutes: 0, runs: 0, services: ["shield"], q: { seats, max: 0, std: 0, mx: 0, sh: per * seats, pk: 0, total: Math.round(per * seats * 100) / 100, perSeat: per } };
    }
    // Barry Core (headless Monitor, analytics over MCP) or Barry Plus (the app, advanced monitoring, AI models and
    // Barry Ember). Without a saved choice, clients with RL and Agents are on Plus and the rest on Core.
    // The old "starter" RL package (included runs) is now the Business package.
    const oldK = pick("k", ""), k = oldK === "core" || oldK === "monitor" || oldK === "payg" ? "core" : oldK === "plus" || oldK === "rl" ? "plus" : c.products.includes("r") ? "plus" : "core";
    const p = P.plan(k), pk0 = pick("pkg", "business");
    const st = { k, n: p.n, tone: p.tone, seats, max: Math.min(seats, pick("max", Math.round(seats * 0.03))), yearly: !!pick("yearly", false), byok: !!pick("byok", false),
      shield: !!pick("shield", c.products.includes("s")), rlOn: !!pick("rl", c.products.includes("r") || oldK === "rl"), pkg: pk0 === "starter" ? "business" : pk0,
      voice: pick("voice", "v5k"), meetings: meetNorm(pick("meetings", Array.isArray(c.services) && c.services.includes("meetings") ? "on" : "off")), api: !!pick("api", true),
      extra: !!pick("extra", true), cap: +pick("cap", 1000), base: p };
    if (!P.vpack(st.voice)) st.voice = "off";
    if (!p.ai) { st.max = 0; st.byok = false; st.rlOn = false; st.voice = "off"; st.meetings = "off"; st.api = false; st.extra = false; } // Core: no AI rollout
    st.minutes = P.vpack(st.voice) ? P.vpack(st.voice).min : 0; st.runs = st.rlOn ? P.pkg(st.pkg).runs : 0;
    st.q = P.quote(k, { seats, max: st.max, annual: st.yearly, byok: st.byok, shield: st.shield, rlOn: st.rlOn, pkg: st.pkg, voice: st.voice, meetings: st.meetings });
    if (st.byok) st.max = 0;
    st.services = SVC() ? SVC().fromPlan(st) : [];
    return st;
  }
  const seats = () => client().seats;
  const runsIncluded = (pl) => (pl.rlOn ? P.pkg(pl.pkg).runs : 0);

  /* ── This month's usage-based charges, by day and service (euros), and what people used ── */
  const PERIOD = 30;
  const today = () => Math.min(PERIOD, D.org.pilotDay || 18);
  // Fixed colour per service (dataviz palette, validated earlier for these sets).
  const SERVICES = [
    { k: "extra", n: "Extra AI usage", c: "#257de0" },
    { k: "voice", n: "Voice minutes beyond the pack", c: "#00b894" },
    { k: "rl", n: "RL and Agents (models + RL rate)", c: "#f2a600", rl: true },
    { k: "api", n: "Model API", c: "#f47230" },
    { k: "mcp", n: "MCP (analytics in your AI tools)", c: "#ee7fac" }
  ];
  function rng(seed) { let h = 2166136261; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function usage(c = client()) {
    const pl = planNow(c), n = c.seats, r = rng(c.id + ":usage2"), agents = Math.max(pl.rlOn ? 2 : 0, c.agents || 0);
    const services = SERVICES.filter((s) => (!s.rl || pl.rlOn) && (s.k !== "extra" || (pl.extra && !pl.byok)) && (s.k !== "voice" || pl.voice !== "off") && (s.k !== "api" || pl.api) && pl.k !== "shield");
    const freeMin = pl.minutes; // the Voice pack's minutes for the whole workspace
    let minUsed = 0, runsUsed = 0; const days = [];
    for (let d = 1; d <= PERIOD; d++) {
      const wk = (d % 7 === 6 || d % 7 === 0) ? 0.25 : 1, j = () => 0.7 + r() * 0.6, row = { d, past: d <= today(), by: {}, minutes: 0, runs: 0 };
      const mins = pl.k === "shield" || pl.voice === "off" ? 0 : n * 0.25 * wk * j();
      const paidMin = Math.max(0, minUsed + mins - freeMin) - Math.max(0, minUsed - freeMin);
      minUsed += mins; row.minutes = mins;
      const runs = pl.rlOn ? (runsIncluded(pl) / PERIOD) * 0.55 * wk * j() : 0; runsUsed += runs; row.runs = runs;
      const v = { extra: n * 0.011 * (pl.max ? 0.7 : 1) * wk * j(), voice: paidMin * P.call.price, rl: (agents * 1.6 + 2.4) * wk * j(), api: 2.2 * wk * j(), mcp: n * (pl.k === "core" ? 0.012 : 0.006) * wk * j() };
      services.forEach((s) => { row.by[s.k] = Math.round(v[s.k] * 100) / 100; });
      row.total = services.reduce((a, s) => a + row.by[s.k], 0);
      days.push(row);
    }
    const past = days.filter((x) => x.past), used = past.reduce((a, x) => a + x.total, 0);
    const avg = used / Math.max(1, past.length), forecast = used + avg * (PERIOD - today());
    const byService = services.map((s) => ({ ...s, eur: past.reduce((a, x) => a + x.by[s.k], 0) }));
    const extraUsed = (byService.find((s) => s.k === "extra") || { eur: 0 }).eur;
    return { days, services, used, forecast, avg, byService, extraUsed,
      minutes: past.reduce((a, x) => a + x.minutes, 0), freeMin, runs: past.reduce((a, x) => a + x.runs, 0), runsIncluded: runsIncluded(pl),
      atLimit: pl.byok ? 0 : Math.max(1, Math.round(n * 0.04)) };
  }

  /* ── Credits: a prepaid balance that pays for usage at each model's API price ── */
  function credits(c = client()) {
    const st = store[c.id] || {}, u = usage(c), cr = st.credits || {}, pl = planNow(c);
    const included = pl.k === "shield" ? 0 : P.includedCredits(pl.k, c.seats);
    const bought = cr.bought != null ? cr.bought : Math.max(100, Math.ceil(Math.max(0, u.forecast * 1.4 - included) / 100) * 100);
    const pool = included + bought, balance = Math.max(0, pool - u.used);
    const limit = cr.limit != null ? cr.limit : 0; // overall monthly spend limit on usage on top; 0 = none
    return { included, bought, pool, used: u.used, balance, low: balance < pool * P.credits.lowAt,
      auto: cr.auto !== false, topup: cr.topup || 500, topupLimit: cr.topupLimit || 2500, topped: cr.topped || 0, limit,
      areas: Object.assign({ api: P.api.limit, rl: 1000, mcp: 500, voice: 500 }, cr.areas || {}) };
  }

  /* ── Pieces ── */
  const meter = (pct, cls = "") => `<div class="pl-meter ${cls}"><span style="width:${Math.max(0, Math.min(100, pct)).toFixed(1)}%"></span></div>`;
  const renews = () => { const d = new Date(); d.setDate(d.getDate() + (PERIOD - today())); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };

  function planCard(pl) {
    const q = pl.q, rows = pl.k === "shield"
      ? [["Barry Shield", `${money(q.perSeat)} per seat × ${num(pl.seats)} seats`], ["Barry Monitor", "Not in plan. Add it to see how work gets done"]]
      : pl.k === "core" ? [["Seats", `${num(pl.seats)} Core seats`], ["Barry Monitor", "Headless, on every laptop"], ["Analytics", `Over MCP in Claude, ChatGPT or Copilot · ${P.core.mcpRate} requests a minute`],
        ["Credits included", `${money(P.includedCredits("core", pl.seats), 0)} a month (${money(P.core.credits, 0)} per seat)`], ["Barry app and AI models", "Not included: they come with Barry Plus"],
        ["Barry Shield", pl.shield ? `${money(P.shieldPrice(pl.yearly))} per seat` : "Not added"], ["Billing", pl.yearly ? "Annual, 20% off" : "Monthly"]]
      : [["Seats", `${num(pl.seats)}${pl.max ? ` · ${num(pl.max)} Max, ${num(pl.seats - pl.max)} Plus` : " · all Plus"}`],
        ["AI models and Barry Ember", pl.byok ? "Your own keys: model use goes to your provider" : "Included, with fair-use limits (5x on Max seats)"],
        ["Credits included", `${money(P.includedCredits("plus", pl.seats), 0)} a month (${money(P.plus.credits, 0)} per seat, 5x Core)`],
        ["MCP", `${P.plus.mcpRate} requests a minute (5x Core)`],
        ["Voice Agent", P.minutesLabel(pl)],
        ["Barry Meetings", P.hoursLabel ? P.hoursLabel(pl) : pl.meetings !== "off" ? "On · paid from credits" : "Not added"],
        ["RL and Agents", pl.rlOn ? `${esc(P.pkg(pl.pkg).n)} · ${num(runsIncluded(pl))} runs a month` : "Not added"],
        ["Model API", pl.api ? "On · paid from credits" : "Not added"],
        ["Barry Shield", pl.shield ? `${money(P.shieldPrice(pl.yearly))} per seat` : "Not added"],
        ["Billing", pl.yearly ? "Annual, 20% off" : "Monthly"]];
    return `<section class="card pl-plan">
      <div class="pl-plan-h">${orb(pl.tone, 44)}<div><span class="eyebrow">Your plan</span><h2>${esc(pl.n)}</h2><span class="pl-adds">${[pl.voice !== "off" ? "Voice" : "", pl.meetings !== "off" ? "Meetings" : "", pl.rlOn ? "RL and Agents" : "", pl.api ? "API" : "", pl.shield && pl.k !== "shield" ? "Shield" : ""].filter(Boolean).map((x) => `<em>+ ${x}</em>`).join("")}</span></div></div>
      <div class="pl-price"><b class="num">${money(q.total)}</b><span>a month${pl.yearly ? ", billed annually" : ""} · ${money(q.perSeat)} per seat on average · excl. VAT</span></div>
      <dl class="pl-rows">${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>
      <div class="pl-acts"><button class="btn btn-sm" data-pl="change">Change plan and add-ons</button><span class="muted">Renews ${renews()}</span></div>
    </section>`;
  }

  const sw = (key, on, label) => `<button type="button" class="pp-switch${on ? " on" : ""}" role="switch" aria-checked="${on}" aria-label="${esc(label)}" data-pl="${key}"><i></i></button>`;
  /* Services: what the company uses, one switch each, with the same rules as onboarding. Unticking the Barry app
     unticks Voice, Meetings and RL and moves to Barry Core; ticking any of those moves to Barry Plus. */
  function servicesCard(pl) {
    const S = SVC(); if (!S) return "";
    const sv = pl.services, st = { plus: pl.k === "plus", yearly: pl.yearly, byok: pl.byok, voice: pl.voice, meetings: pl.meetings, rlOn: pl.rlOn, pkg: pl.pkg };
    const fixed = (k) => (k === "monitor" && pl.k !== "shield") || (k === "shield" && pl.k === "shield");
    return `<section class="card pl-svcs" id="services">
      <div class="pl-usage-h"><div><h2>Services</h2><p class="muted">What ${esc(client().name)} uses. Employees' Barry app follows these: the install config is in <a class="link" href="#/settings/monitor">Settings › Barry Monitor</a>.</p></div></div>
      <ul class="pl-svc-list">${S.list.map((x) => { const on = sv.includes(x.k), [amt, unit] = S.priceOf(x.k, st), lock = fixed(x.k);
        return `<li class="${on ? "on" : ""}"><span class="pl-svc-ic" aria-hidden="true">${icon(x.ic, 16)}</span>
          <span class="pl-svc-t"><b>${esc(x.n)}${x.needs && !sv.includes(x.needs) ? ' <em class="pl-svc-need">Adds the Barry app</em>' : ""}</b><small>${esc(x.d)}</small></span>
          <span class="pl-svc-p"><b>${amt}</b><small>${unit}</small></span>
          <button type="button" class="pp-switch${on ? " on" : ""}" role="switch" aria-checked="${on}" aria-label="${esc(x.n)}" data-pl="svc" data-v="${x.k}"${lock ? ` disabled title="${x.k === "monitor" ? "Barry Monitor is always on" : "Shield is this workspace's only service"}"` : ""}><i></i></button></li>`; }).join("")}</ul>
    </section>`;
  }
  // The plan change a service switch makes.
  function servicePatch(k, pl) {
    const on = pl.services.includes(k), S = SVC();
    if (k === "monitor") return pl.k === "shield" ? { k: "core", shield: true } : null;
    if (k === "shield") return { shield: !on };
    if (k === "app") return on ? { k: "core", voice: "off", meetings: "off", rl: false, api: false, byok: false, max: 0, extra: false } : { k: "plus" };
    const up = pl.k === "plus" ? {} : { k: "plus" };
    if (k === "voice") return on ? { voice: "off" } : Object.assign(up, { voice: P.vpack(pl.voice) ? pl.voice : S.popular(P.voice.packs) });
    if (k === "meetings") return on ? { meetings: "off" } : Object.assign(up, { meetings: S.normMeetings("on") });
    if (k === "rl") return on ? { rl: false } : Object.assign(up, { rl: true, pkg: P.rl.packages.some((x) => x.k === pl.pkg) ? pl.pkg : S.popular(P.rl.packages) });
    return null;
  }
  // Keep the saved services next to the plan, and on the client made in onboarding (barry.clients.v1).
  function syncServices(c) {
    const pl = planNow(c), sv = pl.services, st = mine();
    st.plan = Object.assign({}, st.plan, { services: sv }); persist(); c.services = sv.slice();
    try { const K = "barry.clients.v1", L = JSON.parse(localStorage.getItem(K)) || [], x = L.find((y) => y.id === c.id);
      if (x) { x.services = sv.slice(); x.plan = Object.assign({}, x.plan, { k: pl.k, services: sv.slice() }); localStorage.setItem(K, JSON.stringify(L)); } } catch { /* private mode */ }
    return sv;
  }
  const sel = (key, cur, list, fmt) => `<select class="pl-sel" data-plc="${key}">${list.map((v) => `<option value="${v}" ${+cur === v ? "selected" : ""}>${fmt(v)}</option>`).join("")}</select>`;
  function monthCard(pl, u) {
    if (pl.k === "shield") return `<section class="card pl-credits"><span class="eyebrow">This month</span><div class="pl-big"><b class="num">${money(pl.q.total, 0)}</b><span>for Barry Shield</span></div><p class="pl-note">Barry Shield has no usage-based charges.</p></section>`;
    const cr = credits(), capPct = pl.cap ? (u.extraUsed / pl.cap) * 100 : 0, C = P.credits;
    return `<section class="card pl-credits">
      <span class="eyebrow">Credits</span>
      <div class="pl-big"><b class="num">${money(cr.balance, 0)}</b><span>left · ${money(cr.used, 0)} used of ${money(cr.pool, 0)} this month</span></div>
      ${meter((cr.used / Math.max(1, cr.pool)) * 100, cr.low ? "low" : "")}
      <p class="pl-note">${money(cr.included, 0)} included with ${esc(pl.n)} this month, plus ${money(cr.bought, 0)} bought. Usage on top draws on credits at each model's API price${pl.k === "core" ? ", including every MCP call" : ": extra usage, the model API, agents and simulations, MCP and Voice minutes beyond the pack"}. 1 credit = €1.${cr.low ? " <b>Below 20%.</b>" : ""}</p>
      <div class="pl-buy">${C.packs.map((v) => `<button class="btn btn-sm" data-pl="buy" data-v="${v}">+ ${money(v, 0)}</button>`).join("")}</div>
      <div class="pl-auto2">
        <div class="pl-autoh"><span><b>Top up automatically</b><small>When the balance falls below 20%</small></span>${sw("auto", cr.auto, "Top up automatically when below 20%")}</div>
        <div class="pl-autos${cr.auto ? "" : " off"}"><label><span>Add</span>${sel("topup", cr.topup, C.topups, (v) => money(v, 0))}</label><label><span>Never more than</span>${sel("topupLimit", cr.topupLimit, C.topupLimits, (v) => `${money(v, 0)} a month`)}</label></div>
        ${cr.auto ? `<small class="pl-autof">${money(cr.topped, 0)} of ${money(cr.topupLimit, 0)} topped up this month. Admins get an email for every top-up.</small>` : `<small class="pl-autof">Off: when credits run out, usage on top stops until someone buys more.</small>`}
      </div>
      ${pl.k === "plus" && !pl.byok ? `<div class="pl-sub"><span>Extra usage</span><b class="num">${pl.extra ? `${money(u.extraUsed, 0)} of ${money(pl.cap, 0)} limit` : "Off"}</b></div>${pl.extra ? meter(capPct, "thin") : ""}` : ""}
      ${pl.voice !== "off" ? `<div class="pl-sub"><span>Voice Agent minutes</span><b class="num">${num(u.minutes)} of ${num(u.freeMin)}</b></div>${meter((u.minutes / Math.max(1, u.freeMin)) * 100, "thin")}` : ""}
      ${pl.rlOn ? `<div class="pl-sub"><span>Agent and simulation runs</span><b class="num">${num(u.runs)} of ${num(u.runsIncluded)}</b></div>${meter((u.runs / u.runsIncluded) * 100, "thin")}` : ""}
    </section>`;
  }

  /* Usage-based charges by day: stacked bars; days still to come show an empty track. */
  function chart(u) {
    const max = Math.max(...u.days.filter((x) => x.past).map((x) => x.total), 1), H = 170;
    const step = Math.pow(10, Math.floor(Math.log10(max))), top = Math.ceil(max / step) * step;
    const ticks = [top, top / 2, 0];
    const bars = u.days.map((x) => {
      if (!x.past) return `<div class="pl-col future" aria-hidden="true"><i></i><span class="pl-x">${x.d % 5 === 0 ? x.d : ""}</span></div>`;
      const segs = u.services.filter((s) => x.by[s.k] > 0).map((s) => `<i style="height:${Math.max(1.5, (x.by[s.k] / top) * H).toFixed(1)}px;background:${s.c}"></i>`).join("");
      return `<div class="pl-col${x.d === today() ? " today" : ""}" data-d="${x.d}" tabindex="0" aria-label="Day ${x.d}: ${money(x.total)}"><div class="pl-stack">${segs}</div><span class="pl-x">${x.d === today() ? "Today" : x.d % 5 === 0 ? x.d : ""}</span></div>`;
    }).join("");
    return `<div class="pl-chart" style="--h:${H}px">
      <div class="pl-y">${ticks.map((t) => `<span style="bottom:${(t / top) * H}px">${money(t, 0)}</span>`).join("")}</div>
      <div class="pl-grid">${ticks.map((t) => `<i style="bottom:${(t / top) * H}px"></i>`).join("")}</div>
      <div class="pl-bars">${bars}</div>
      <div class="pl-tip" id="pl-tip" hidden></div>
    </div>`;
  }
  function table(u) {
    return `<div class="pl-tablewrap"><table class="table pl-table"><thead><tr><th>Day</th>${u.services.map((s) => `<th class="right">${esc(s.n)}</th>`).join("")}<th class="right">Total</th></tr></thead>
      <tbody>${u.days.filter((x) => x.past).reverse().map((x) => `<tr><td>${x.d === today() ? "Today" : "Day " + x.d}</td>${u.services.map((s) => `<td class="right num">${money(x.by[s.k])}</td>`).join("")}<td class="right num"><b>${money(x.total)}</b></td></tr>`).join("")}</tbody></table></div>`;
  }
  function usageCard(pl, u) {
    if (pl.k === "shield" || !u.services.length) return "";
    const total = u.used || 1;
    return `<section class="card pl-usage">
      <div class="pl-usage-h"><div><h2>Credits used this month</h2><p class="muted">Day ${today()} of ${PERIOD} · ${money(u.used)} so far · on pace for about ${money(u.forecast, 0)}. Seats and add-ons are billed separately.</p></div>
        <div class="pl-seg" role="tablist"><button role="tab" aria-selected="${view === "chart"}" class="${view === "chart" ? "on" : ""}" data-pl="view" data-v="chart">Chart</button><button role="tab" aria-selected="${view === "table"}" class="${view === "table" ? "on" : ""}" data-pl="view" data-v="table">Table</button></div></div>
      <div class="pl-usage-b">${view === "chart" ? chart(u) : table(u)}
        <ul class="pl-legend">${u.byService.map((s) => `<li><i style="background:${s.c}"></i><span>${esc(s.n)}</span><b class="num">${money(s.eur, 0)}</b><small>${Math.round((s.eur / total) * 100)}%</small></li>`).join("")}</ul></div>
      <p class="pl-fine">Extra AI usage and API calls are paid from credits at each model's API price per 1M tokens. Voice minutes beyond the pack are ${money(P.call.price)} a minute. Agents and simulations add ${money(P.rl.tokenRate)} per 1M tokens for the sandboxes (${money(P.rl.tokenRateCheap)} for low-cost models; none for Barry Ember).</p>
    </section>`;
  }

  function limitsCard(pl) {
    if (pl.k === "shield") return "";
    const st = mine(), cr = credits(), u = usage(), budget = st.budget != null ? st.budget : 0, apiLim = st.apiLimit != null ? st.apiLimit : cr.areas.api;
    const locked = window.BARRY_FEATURE && !window.BARRY_FEATURE("memberLimits");
    const by = (k) => (u.byService.find((x) => x.k === k) || { eur: 0 }).eur;
    const row = (label, key, cur, used, list, on = true) => on ? `<div class="pl-lim"><span>${label}<small>${money(used, 0)} used this month</small></span>${sel(key, cur, list, (v) => (v ? `${money(v, 0)} a month` : "No limit"))}${meter(cur ? (used / cur) * 100 : 0, "thin")}</div>` : "";
    return `<section class="card pl-limits">
      <h2>Usage limits and alerts</h2>
      <p class="pl-fine" style="margin-top:0">Usage is on top of seats and add-ons. Watch it here and set a monthly limit for each area: when one is reached, that area stops until next month or until you raise it.</p>
      ${row("All usage on top", "limit", cr.limit, cr.used, [0, 500, 1000, 2500, 5000, 10000])}
      ${pl.k === "plus" && !pl.byok ? `<label class="pl-field"><span>Extra usage</span><select data-plf="extra">${[["on", "On, paid from credits"], ["off", "Off, stop at the seat's limit"]].map(([v, l]) => `<option value="${v}" ${(pl.extra ? "on" : "off") === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <div class="pl-lim"><span>Extra usage limit<small>${money(by("extra"), 0)} used this month</small></span><select class="pl-sel" data-plf="cap">${[250, 500, 1000, 2500, 5000].map((v) => `<option value="${v}" ${pl.cap === v ? "selected" : ""}>${money(v, 0)} a month</option>`).join("")}</select>${meter(pl.cap ? (by("extra") / pl.cap) * 100 : 0, "thin")}</div>` : ""}
      ${row("MCP", "area-mcp", cr.areas.mcp, by("mcp"), [100, 250, 500, 1000, 2500])}
      ${row("Model API", "area-api", apiLim, by("api"), [100, 500, 1000, 5000], pl.api)}
      ${row("Agents and simulations", "area-rl", cr.areas.rl, by("rl"), [250, 500, 1000, 2500, 5000], pl.rlOn)}
      ${row("Voice minutes beyond the pack", "area-voice", cr.areas.voice, by("voice"), [100, 250, 500, 1000], pl.voice !== "off")}
      ${pl.k !== "plus" ? "" : locked ? `<div class="pl-field"><span>Budget per member</span>${window.BARRY_LOCK("memberLimits")}</div>`
        : `<label class="pl-field"><span>Budget per member</span><select data-plf="budget">${[[0, "No budget"], [10, "€10 a month"], [25, "€25 a month"], [50, "€50 a month"]].map(([v, l]) => `<option value="${v}" ${+budget === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>`}
      <p class="pl-fine">Admins get an email at 75% and 100% of each limit, and for every automatic top-up. Above ${money(P.api.max, 0)} a month for the model API, talk to us.</p>
    </section>`;
  }

  function chargesCard(pl, u) {
    const q = pl.q, mon = "1 " + new Date().toLocaleDateString("en-GB", { month: "short" });
    const rows = pl.k === "shield" ? [[mon, `Barry Shield · ${num(pl.seats)} seats`, money(q.total)]] : [
      [mon, `${esc(pl.n)} · ${num(pl.seats - pl.max)} seats`, money(q.std)],
      ...(pl.max ? [[mon, `${num(pl.max)} Max seats`, money(q.mx)]] : []),
      ...(q.vp ? [[mon, `Voice Agent · ${esc(P.vpack(pl.voice).n)}`, money(q.vp)]] : []),
      ...(q.mp && P.mpack ? [[mon, `Barry Meetings · ${esc(P.mpack(pl.meetings).n)}`, money(q.mp)]] : []),
      ...(pl.rlOn && q.pk ? [[mon, `RL and Agents · ${esc(P.pkg(pl.pkg).n)}`, money(q.pk)]] : []),
      ...(pl.shield ? [[mon, `Barry Shield · ${num(pl.seats)} seats`, money(q.sh)]] : []),
      ["Last month", `Credits · ${money(credits().topup, 0)} top-up`, money(credits().topup)]];
    return `<section class="card pl-charges"><h2>Recent charges</h2>
      <ul>${rows.slice(0, 7).map(([a, b, c]) => `<li><span class="muted">${a}</span><span>${b}</span><b class="num">${c}</b><em>Paid</em></li>`).join("")}</ul></section>`;
  }

  function page() {
    reload();
    const pl = planNow(), u = usage(), margin = D.partner && D.partner.margin;
    return `${ctx.topbar([[D.org.name, "#/home"], ["Billing"]])}
    <div class="page pl">
      <div class="page-head rep-head"><div><span class="eyebrow">Workspace · Billing</span><h1>Billing</h1>
        <p>Your plan and seats, what people used this month, and the limits you set. Prices in euros, excluding VAT.</p></div>
        <div class="actions"><button class="btn btn-primary" data-pl="change">${icon("gear", 15)} Change plan</button></div></div>
      <div class="pl-top">${planCard(pl)}${monthCard(pl, u)}</div>
      ${servicesCard(pl)}
      ${usageCard(pl, u)}
      <div class="pl-bottom">${limitsCard(pl)}${chargesCard(pl, u)}</div>
      ${margin && !ctx.isClient() ? `<p class="muted ws-fine po">Partner view: you pay Barry ${money(pl.q.total * (1 - margin))} a month for ${esc(client().name)}'s seats and add-ons at your ${esc(D.partner.tier)} discount. Clients see their own price only.</p>` : ""}
    </div>`;
  }
  const refresh = () => { const y = window.scrollY; ctx.route(); window.scrollTo(0, y); };

  /* ── Plan and add-ons ──
   * A full screen, laid out like the pricing page: billing and AI-model toggles, Barry Core (and Enterprise), then
   * every add-on with its price: Max seats, Voice Agent minutes, RL environments and Agents, API and MCP, Barry
   * Shield and extra usage. A live total compares with today. Saving keeps everything else on the plan as it was. */
  function changeModal() {
    const pl = planNow(), n = seats();
    const st = { k: pl.k === "shield" ? "core" : pl.k, yearly: pl.yearly, byok: pl.byok, max: pl.max, shield: pl.shield, rlOn: pl.rlOn, pkg: pl.pkg, voice: pl.voice, meetings: pl.meetings || "off", api: pl.api, extra: !!pl.extra, cap: pl.cap || 1000 };
    const start = JSON.stringify(st);
    const wrap = document.createElement("div");
    wrap.className = "pl-modal pp-modal"; wrap.id = "pl-modal";
    const draw = () => {
      const o = { seats: n, max: st.max, annual: st.yearly, byok: st.byok, shield: st.shield, rlOn: st.rlOn, pkg: st.pkg, voice: st.voice, meetings: st.meetings };
      const q = P.quote(st.k, o), diff = q.total - pl.q.total, changed = JSON.stringify(st) !== start, isPlus = st.k === "plus";
      const seg = (key, a, b) => `<div class="pp-seg" role="radiogroup"><button type="button" role="radio" aria-checked="${!st[key]}" class="${st[key] ? "" : "on"}" data-pl="c${key}" data-v="0">${a}</button><button type="button" role="radio" aria-checked="${!!st[key]}" class="${st[key] ? "on" : ""}" data-pl="c${key}" data-v="1">${b}</button></div>`;
      const tick = icon("check", 14), C = P.core;
      const sw = (key, on, label) => `<button type="button" class="pp-switch${on ? " on" : ""}" role="switch" aria-checked="${on}" aria-label="${esc(label)}" data-pl="${key}"><i></i></button>`;
      // Or your own amount of Voice minutes or Meetings hours, priced along the packs (P.voiceCustom / P.meetCustom).
      const custRow = (kind) => { const isV = kind === "voice", d = isV ? P.voice : P.meetings, f = isV ? P.voiceCustom : P.meetCustom; if (!d || !d.custom || !f) return "";
        const c = d.custom, cur = isV ? st.voice : st.meetings, pk = (isV ? P.vpack : P.mpack)(cur), on = !!(pk && pk.custom), q = pk ? pk[c.unit] : isV ? 3000 : 300, x = f(q), word = isV ? "minutes" : "hours";
        return `<div class="pp-cust${on ? " on" : ""}"><span class="pp-cust-l">Or your own amount</span><div class="pp-step"><button type="button" data-pl="ccust-" data-k="${kind}" aria-label="Fewer ${word}" ${q <= c.min ? "disabled" : ""}>−</button><input type="number" min="${c.min}" max="${c.max}" step="${c.step}" value="${q}" data-pl="ccust" data-k="${kind}" aria-label="${word} a month"><button type="button" data-pl="ccust+" data-k="${kind}" aria-label="More ${word}" ${q >= c.max ? "disabled" : ""}>+</button><span>${word}</span></div><b>${money(x.price, 0)} a month</b></div>`; };
      const choice = (key, cur, items) => `<div class="pp-pkgs" role="radiogroup">${items.map(([v, b, s]) => `<button type="button" role="radio" aria-checked="${cur === v}" class="${cur === v ? "on" : ""}" data-pl="${key}" data-v="${v}"><b>${b}</b><small>${s}</small></button>`).join("")}</div>`;
      const planCard = (pp) => { const on = st.k === pp.k, cur = pl.k === pp.k, pq = P.quote(pp.k, Object.assign({}, o, { max: 0, shield: false, rlOn: false, voice: "off", meetings: "off" }));
        return `<article class="pp-card${on ? " on" : ""}${pp.popular ? " pop" : ""}">${pp.popular ? '<span class="pp-flag">Recommended</span>' : ""}
          <header>${orb(pp.tone, 30, on)}<b>${esc(pp.n)}</b>${cur ? '<span class="pp-cur">Current</span>' : ""}</header>
          <p class="pp-d">${esc(pp.d)}</p>
          <div class="pp-price"><b>${money(P.bandPrice(pp.k, 0, { annual: st.yearly, byok: st.byok }))}</b><span>per seat a month${st.yearly ? ", billed annually" : ""}</span></div>
          <p class="pp-for">${num(n)} seats: <b>${money(pq.std, 0)}</b> a month · ${money(P.includedCredits(pp.k, n), 0)} of credits included</p>
          <button type="button" class="btn ${on ? "btn-primary" : ""} pp-pick" data-pl="ck" data-v="${pp.k}" aria-pressed="${on}">${on ? `${icon("check", 14)} Selected` : cur ? "Keep this plan" : `Choose ${esc(pp.n.replace("Barry ", ""))}`}</button>
          <div class="pp-f"><span>${esc(pp.head)}</span><ul>${pp.feats.map((f) => `<li>${tick}${esc(f)}</li>`).join("")}</ul></div></article>`; };
      const ent = `<article class="pp-card ent"><header>${orb("violet", 30, false)}<b>Enterprise</b></header>
          <p class="pp-d">For large rollouts, with volume pricing.</p>
          <div class="pp-price"><b>Custom</b><span>from ${num(P.enterpriseFrom)} seats</span></div>
          <p class="pp-for">Volume pricing, dedicated deployment in your cloud, custom support and SLAs.</p>
          <a class="btn pp-pick" href="demo.html" target="_blank" rel="noopener">Talk to us ${icon("out", 13)}</a></article>`;
      const vp = isPlus ? P.vpack(st.voice) : null, lines = [[`${num(n - q.max)} ${esc(P.plan(st.k).n.replace("Barry ", ""))} seats`, q.std], ...(q.max ? [[`${num(q.max)} Max seats`, q.mx]] : []), ...(vp ? [[`Voice Agent · ${vp.n}`, q.vp]] : []), ...(isPlus && q.mp && P.mpack ? [[`Meetings · ${P.mpack(st.meetings).n}`, q.mp]] : []), ...(isPlus && st.rlOn ? [[`RL and Agents · ${P.pkg(st.pkg).n}`, q.pk]] : []), ...(st.shield ? [["Barry Shield", q.sh]] : [])];
      const sc = wrap.querySelector(".pp-scroll"), top = sc ? sc.scrollTop : 0;
      wrap.innerHTML = `<div class="pp-sheet" role="dialog" aria-modal="true" aria-labelledby="pp-h">
        <header class="pp-top"><div><h2 id="pp-h">Plan and add-ons</h2><p>${esc(client().name)} · ${num(n)} seats · renews ${esc(renews())}</p></div><button class="icon-btn" data-pl="close" aria-label="Close">${icon("x", 16)}</button></header>
        <div class="pp-scroll">
          <div class="pp-toggles">${seg("yearly", "Monthly", "Annual <em>Save 20%</em>")}${isPlus ? seg("byok", "AI models included", "Bring your own keys") : ""}</div>
          <section class="pp-plans" aria-label="Plans">${P.plans.map(planCard).join("")}${ent}</section>
          <h3 class="pp-h3">Add-ons</h3>${isPlus ? "" : `<p class="pp-coreno">Voice Agent, Meetings, RL and Agents, the model API and Max seats come with Barry Plus. Barry Shield works with any plan.</p>`}
          <section class="pp-opts${isPlus ? "" : " core"}">
            <div class="pp-opt plus-only"><div class="pp-oh"><b>Barry Voice Agent</b><span>${money(P.voice.over)} a minute beyond a pack, from credits</span></div>
              <p>${esc(P.voice.d)}</p>
              ${choice("cvoice", st.voice || "off", [["off", "Not added", "No calls"], ...P.voice.packs.map((x) => [x.k, x.n, `${money(x.price, 0)} a month`])])}${custRow("voice")}</div>
            <div class="pp-opt plus-only"><div class="pp-oh"><b>Barry Meetings</b>${SVC() && SVC().meetPacks() ? `<span>${money(P.meetings.over)} an hour beyond a pack, from credits</span>` : sw("cmeet", st.meetings !== "off", "Barry Meetings")}</div>
              <p>${esc((P.meetings && P.meetings.d) || "Transcribes meetings in the Barry app, with reports and speakers.")}</p>
              ${SVC() && SVC().meetPacks() ? choice("cmeet", st.meetings || "off", [["off", "Not added", "No transcription"], ...SVC().meetPacks().map((x) => [x.k, x.n, `${money(x.price, 0)} a month`])]) + custRow("meetings") : `<span class="pp-note">Paid from credits at model API prices.</span>`}</div>
            <div class="pp-opt plus-only"><div class="pp-oh"><b>RL environments and Agents</b><span>Model use from credits</span></div>
              <p>${esc(P.rl.d)}</p>
              ${choice("crl", st.rlOn ? st.pkg : "off", [["off", "Not added", "Simulations off"], ...P.rl.packages.map((x) => [x.k, `${num(x.runs / 1000)}k runs`, `${money(x.price, 0)} a month`])])}</div>
            <div class="pp-opt plus-only"><div class="pp-oh"><b>Model API</b>${sw("capi", st.api, "Model API")}</div>
              <p>${esc(P.api.d)}</p><span class="pp-note">Spend limit ${money(P.api.limit, 0)} a month to start, up to ${money(P.api.max, 0)}${st.byok ? ` (${money(P.api.byokMax, 0)} with your own keys)` : ""}.</span></div>
            <div class="pp-opt"><div class="pp-oh"><b>Barry Shield</b>${sw("cshield", st.shield, "Barry Shield")}</div>
              <p>${esc(P.shield.d)}</p><span class="pp-note">${money(P.shieldPrice(st.yearly))} per seat a month · ${money(n * P.shieldPrice(st.yearly), 0)} for ${num(n)} seats</span></div>
            <div class="pp-opt plus-only${st.byok ? " off" : ""}"><div class="pp-oh"><b>Max seats</b><span>${money(P.maxPrice("core", st.yearly))} per seat a month</span></div>
              <p>${st.byok ? "Not needed with your own keys: model use goes to your provider." : "5x the usage of a Core seat, for people who use AI all day. Admins pick who gets one in People."}</p>
              <div class="pp-step"><button type="button" data-pl="cmax-" aria-label="One fewer Max seat" ${st.byok || st.max <= 0 ? "disabled" : ""}>−</button><input type="number" min="0" max="${n}" value="${st.byok ? 0 : st.max}" data-pl="cmax" aria-label="Max seats" ${st.byok ? "disabled" : ""}><button type="button" data-pl="cmax+" aria-label="One more Max seat" ${st.byok || st.max >= n ? "disabled" : ""}>+</button><span>of ${num(n)} seats</span></div></div>
            <div class="pp-opt plus-only${st.byok ? " off" : ""}"><div class="pp-oh"><b>Extra usage</b>${st.byok ? "" : sw("cextra", st.extra, "Extra usage")}</div>
              <p>${st.byok ? "With your own keys, model costs go to your provider." : "People keep working after their seat's limit. It's paid from credits at the model's API price, up to a monthly cap."}</p>
              ${st.byok ? "" : `<label class="pp-cap"><span>Monthly cap</span><select data-pl="ccap" ${st.extra ? "" : "disabled"}>${[250, 500, 1000, 2500, 5000, 10000].map((v) => `<option value="${v}" ${st.cap === v ? "selected" : ""}>${money(v, 0)}</option>`).join("")}</select></label>`}</div>
          </section>
          <p class="pp-credits">${icon("coins", 15)} <span><b>Usage is on top, paid from credits</b> at each model's API price: MCP calls${isPlus ? ", extra usage, the model API, agents and simulations, and Voice minutes beyond a pack" : ""}. ${esc(P.plan(st.k).n)} includes ${money(P.includedCredits(st.k, n), 0)} a month for ${num(n)} seats${isPlus ? " (5x Core)" : ""}. Watch and limit it on the Billing page; you have ${money(credits().balance, 0)} left now.</span></p>
        </div>
        <footer class="pp-foot">
          <div class="pp-lines">${lines.map(([l, v]) => `<span>${l} <b>${money(v, 0)}</b></span>`).join("")}</div>
          <div class="pp-total"><span>Now ${money(pl.q.total, 0)}</span>${icon("arrow", 14)}<b>${money(q.total, 0)}<small> a month</small></b>${changed && Math.round(diff) ? `<em class="${diff > 0 ? "up" : "down"}">${diff > 0 ? "+" : "−"}${money(Math.abs(diff), 0)}</em>` : ""}${st.yearly ? `<small class="pp-yr">${money(q.total * 12, 0)} a year</small>` : ""}</div>
          <button type="button" class="btn btn-primary pp-save" data-pl="csave" ${changed ? "" : "disabled"}>${!changed ? "No changes" : st.k !== pl.k ? `Switch to ${esc(P.plan(st.k).n)}` : "Save changes"}</button>
        </footer>
        <p class="pp-fine">Prices exclude VAT. Usage from credits is on top. A change starts today and is prorated for the rest of this month.</p>
      </div>`;
      const sc2 = wrap.querySelector(".pp-scroll"); if (sc2) sc2.scrollTop = top;
    };
    wrap._st = st; wrap._draw = draw; draw();
    document.body.appendChild(wrap);
    setTimeout(() => wrap.classList.add("shown"), 400); // only the first draw animates in
  }
  const closeModal = () => { const m = $("#pl-modal"); if (m) m.remove(); };

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-pl]"), m = $("#pl-modal");
    if (m && ev.target === m) return closeModal();
    if (!el) return;
    const k = el.dataset.pl;
    if (k === "change") return changeModal();
    if (k === "svc") {
      const pl = planNow(), x = SVC() && SVC().byKey(el.dataset.v), patch = x && servicePatch(x.k, pl); if (!patch) return;
      return setPlan(patch, `${x.n} ${pl.services.includes(x.k) ? "switched off" : "switched on"}.`, true);
    }
    if (k === "close") return closeModal();
    if (k === "view") { view = el.dataset.v; return refresh(); }
    if (k === "auto") { const cr = credits(), on = !cr.auto, st0 = mine(); st0.credits = Object.assign({ bought: cr.bought }, st0.credits, { auto: on }); persist(); ctx.toast(on ? "Automatic top-up on: below 20%" : "Automatic top-up off"); return refresh(); }
    if (k === "buy") { const cr = credits(), st0 = mine(); st0.credits = Object.assign({}, st0.credits, { bought: cr.bought + +el.dataset.v }); persist(); ctx.toast(`Added ${money(+el.dataset.v, 0)} of credits`); return refresh(); }
    if ((k === "cyearly" || k === "cbyok") && m && m._st) { m._st[k.slice(1)] = el.dataset.v === "1"; if (m._st.byok) { m._st.max = 0; m._st.extra = false; } return m._draw(); }
    if (m && m._st) {
      const s = m._st;
      if (k === "ck") { s.k = el.dataset.v; if (s.k === "core") { s.byok = false; } return m._draw(); }
      if (k === "cmax-" || k === "cmax+") { s.max = Math.max(0, Math.min(seats(), s.max + (k === "cmax+" ? 1 : -1))); return m._draw(); }
      if (k === "crl") { s.rlOn = el.dataset.v !== "off"; if (s.rlOn) s.pkg = el.dataset.v; return m._draw(); }
      if (k === "cvoice") { s.voice = el.dataset.v; return m._draw(); }
      if (k === "ccust-" || k === "ccust+") { const isV = el.dataset.k === "voice", c = (isV ? P.voice : P.meetings).custom, pk = (isV ? P.vpack : P.mpack)(isV ? s.voice : s.meetings), q = (pk ? pk[c.unit] : isV ? 3000 : 300) + (k === "ccust+" ? 1 : -1) * c.step * 5;
        const x = (isV ? P.voiceCustom : P.meetCustom)(q); if (isV) s.voice = x.k; else s.meetings = x.k; return m._draw(); }
      if (k === "cmeet") { s.meetings = el.dataset.v ? el.dataset.v : s.meetings !== "off" ? "off" : "on"; return m._draw(); }
      if (k === "capi") { s.api = !s.api; return m._draw(); }
      if (k === "cshield") { s.shield = !s.shield; return m._draw(); }
      if (k === "cextra") { s.extra = !s.extra; return m._draw(); }
    }
    if (k === "csave" && m && m._st) {
      const s = m._st, c = client(), name = P.plan(s.k).n, core = s.k === "core";
      mine().plan = Object.assign({}, mine().plan, { k: s.k, yearly: s.yearly, byok: s.byok, max: s.byok ? 0 : s.max, shield: s.shield, rl: s.rlOn, pkg: s.pkg, voice: core ? "off" : s.voice, meetings: core ? "off" : s.meetings, api: core ? false : s.api, extra: s.byok || core ? false : s.extra, cap: s.cap, ...(core ? { rl: false, max: 0, byok: false } : {}) });
      persist(); closeModal(); syncServices(c);
      const next = P.productsFor(s.k, s), same = next.slice().sort().join() === c.products.slice().sort().join();
      if (same || !window.BARRY_WS) { ctx.toast(`Saved: ${name} and add-ons`); return refresh(); }
      // The services changed: reload into the workspace so the sidebar and every page follow the new plan.
      const PROD = { m: "Barry Monitor", r: "RL and Agents", s: "Barry Shield" }, on = next.filter((p) => !c.products.includes(p)), off = c.products.filter((p) => !next.includes(p));
      try { sessionStorage.setItem("barry.flash", `Plan changed to ${name}.${on.length ? ` ${on.map((p) => PROD[p]).join(" and ")} switched on.` : ""}${off.length ? ` ${off.map((p) => PROD[p]).join(" and ")} switched off.` : ""}`); } catch { /* private mode */ }
      return window.BARRY_WS.switchTo(c.id, "#/plan");
    }
  });
  document.addEventListener("change", (ev) => {
    const t = ev.target, m = $("#pl-modal");
    if (t.dataset.plc) {
      const cr = credits(), st0 = mine(), k = t.dataset.plc, v = +t.value; st0.credits = Object.assign({ bought: cr.bought }, st0.credits); // credits() reloads the store: read it first
      if (k.startsWith("area-")) { st0.credits.areas = Object.assign({}, st0.credits.areas, { [k.slice(5)]: v }); if (k === "area-api") st0.apiLimit = v; } else st0.credits[k] = v;
      persist(); ctx.toast(k === "topup" ? `Top-ups add ${money(v, 0)}` : k === "topupLimit" ? `Top-ups stop at ${money(v, 0)} a month` : v ? `Limit set to ${money(v, 0)} a month` : "Limit removed"); return refresh();
    }
    if (m && m._st) {
      if (t.dataset.pl === "ccap") { m._st.cap = +t.value; return m._draw(); }
      if (t.dataset.pl === "ccust") { const isV = t.dataset.k === "voice", x = (isV ? P.voiceCustom : P.meetCustom)(+t.value); if (isV) m._st.voice = x.k; else m._st.meetings = x.k; return m._draw(); }
      if (t.dataset.pl === "cmax") { m._st.max = Math.max(0, Math.min(seats(), Math.round(+t.value || 0))); return m._draw(); }
    }
    if (t.dataset.plf) {
      const st = mine(), f = t.dataset.plf;
      if (f === "extra" || f === "cap") { st.plan = Object.assign({}, st.plan, f === "extra" ? { extra: t.value === "on" } : { cap: +t.value }); }
      else st[f] = +t.value;
      persist(); ctx.toast("Saved"); return refresh();
    }
  });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && $("#pl-modal")) closeModal(); });

  // Hover or focus a day: a tooltip with what was charged that day.
  function tip(col) {
    const t = $("#pl-tip"); if (!t) return;
    if (!col) { t.hidden = true; return; }
    const u = usage(), x = u.days[+col.dataset.d - 1];
    t.innerHTML = `<b>${x.d === today() ? "Today" : "Day " + x.d}</b>${u.services.filter((s) => x.by[s.k] > 0).map((s) => `<div><i style="background:${s.c}"></i><span>${esc(s.n)}</span><em>${money(x.by[s.k])}</em></div>`).join("")}<div class="tot"><span>Total</span><em>${money(x.total)}</em></div>`;
    t.hidden = false;
    const box = col.closest(".pl-chart").getBoundingClientRect(), r = col.getBoundingClientRect();
    t.style.left = Math.min(box.width - t.offsetWidth - 4, Math.max(4, r.left - box.left + r.width / 2 - t.offsetWidth / 2)) + "px";
  }
  document.addEventListener("mouseover", (ev) => { if (!ev.target.closest) return; const c = ev.target.closest(".pl-col[data-d]"); if (c || ev.target.closest(".pl-chart")) tip(c); });
  document.addEventListener("mouseout", (ev) => { if (ev.target.closest && ev.target.closest(".pl-chart") && !(ev.relatedTarget && ev.relatedTarget.closest && ev.relatedTarget.closest(".pl-chart"))) tip(null); });
  document.addEventListener("focusin", (ev) => { const c = ev.target.closest && ev.target.closest(".pl-col[data-d]"); if (c) tip(c); });

  // For the Home page's "Your workspace" section (home-setup.js): the same plan and usage as Billing.
  // Change the open workspace's plan from elsewhere (the partner page, billing.js). When the services change,
  // reload into the workspace so the sidebar and every page follow the new plan.
  function setPlan(patch, msg, withTotal) {
    const c = client(), cur = planNow(c), st = mine();
    // Save the whole plan, not just the change, so the services are rebuilt correctly after the reload.
    st.plan = Object.assign({ k: cur.k === "shield" ? "core" : cur.k, yearly: cur.yearly, byok: cur.byok, max: cur.max, shield: cur.shield, rl: cur.rlOn, pkg: cur.pkg, voice: cur.voice, meetings: cur.meetings, api: cur.api, extra: cur.extra, cap: cur.cap }, st.plan, patch); persist();
    syncServices(c);
    if (withTotal) { const now = planNow(c); msg = `${msg} ${now.n}: ${money(now.q.total)} a month.`; }
    const pl = planNow(c), next = P.productsFor(pl.k, { rlOn: pl.rlOn, shield: pl.shield });
    if (!window.BARRY_WS || next.slice().sort().join() === c.products.slice().sort().join()) { if (ctx) { ctx.toast(msg); refresh(); } return; }
    try { sessionStorage.setItem("barry.flash", msg); } catch { /* private mode */ }
    window.BARRY_WS.switchTo(c.id, location.hash || "#/home");
  }
  window.BARRY_BILLING = { planNow, usage, seats, client, renews, setPlan, runsIncluded, credits };
  (window.BARRY_EXT = window.BARRY_EXT || []).push((c) => {
    ctx = c; c.TITLES.plan = "Billing";
    // #/plan/services opens Billing at the Services card.
    c.pages.plan = (sub) => { if (sub === "services") setTimeout(() => { const el = document.getElementById("services"); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); }, 80); return page(); };
    // After a plan change that switched services, say what changed once the page has reloaded.
    try { const f = sessionStorage.getItem("barry.flash"); if (f) { sessionStorage.removeItem("barry.flash"); setTimeout(() => c.toast(f), 400); } } catch { /* private mode */ }
  });
})();
