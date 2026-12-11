/* Billing: the workspace's plan and its credit usage, on the per-employee plans in price-list.js
 * (window.BARRY_PLANS). Route #/plan, linked from the account menu in both views.
 *
 * - The plan: price per employee, credits per employee (pooled), call minutes, monthly total.
 *   "Change plan" switches plan, credits per employee, yearly billing and Shield.
 * - Credits this month: used of the pool, call minutes used of those included, bought credits,
 *   and where the month is heading. Pay as you go shows the balance instead.
 * - Daily usage by service, as a stacked bar chart with a table view.
 * - Add credits: a top-up, like ElevenLabs'. Limits and alerts. Recent charges.
 *
 * Usage is generated from the same rates as the plans (cost + 50%), so it is demonstration data.
 * Changes are kept in this browser (barry.billing.v1). Loaded before app.js.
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

  /* ── Stored changes, per workspace ── */
  const store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private mode */ } };
  const client = () => { const W = window.BARRY_WS, id = W ? W.dataWs() : "acme"; return D.clients.find((c) => c.id === id) || D.clients[0]; };
  const mine = () => { const id = client().id; return store[id] || (store[id] = {}); };

  /* ── The plan this workspace is on ── */
  function planNow() {
    const c = client(), o = mine().plan, p0 = c.plan || {};
    const k = (o && o.k) || p0.k || (c.products.includes("r") ? "rl" : c.products.includes("m") ? "plus" : "shield");
    const shield = o ? !!o.shield : p0.shield != null ? !!p0.shield : c.products.includes("s");
    const yearly = o ? !!o.yearly : !!p0.yearly;
    if (k === "shield") return { k, n: "Barry Shield", tone: "amber", per: P.addons[0].price, credits: 0, minutes: 0, shield: true, yearly: false };
    if (k === "payg") return { k, n: P.payg.n, tone: P.payg.tone, per: shield ? P.addons[0].price : 0, credits: 0, minutes: 0, shield, yearly: false, rl: o ? !!o.rl : !!p0.rl };
    const p = P.plan(k), credits = (o && o.credits) || p0.creditsPerEmployee || p.credits;
    const per = P.perEmployee(k, credits, yearly) + (shield ? Math.round(P.addons[0].price * (yearly ? P.yearly : 1) * 100) / 100 : 0);
    return { k, n: p.n, tone: p.tone, per, credits, minutes: p.minutes || 0, shield, yearly, base: p };
  }
  const seats = () => client().seats;

  /* ── This month's usage, by day and service (credits) ── */
  const PERIOD = 30;
  const today = () => Math.min(PERIOD, D.org.pilotDay || 18);
  // Fixed colour per service (validated: every set shown is a prefix of this order, or the pay-as-you-go set, both pass).
  const SERVICES = [
    { k: "ai", n: "AI tools and Ember chat", c: "#257de0" },
    { k: "rep", n: "Reports and daily updates", c: "#f47230" },
    { k: "call", n: "Calls with Barry", c: "#00b894" },
    { k: "agent", n: "Agents at work", c: "#f2a600", rl: true },
    { k: "sim", n: "Simulations", c: "#ee7fac", rl: true },
    { k: "mon", n: "Monitoring laptops", c: "#008a17", payg: true }
  ];
  function rng(seed) { let h = 2166136261; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function usage() {
    const c = client(), pl = planNow(), n = seats(), r = rng(c.id + ":usage");
    const rl = pl.k === "rl" || (pl.k === "payg" && pl.rl), payg = pl.k === "payg", agents = Math.max(rl ? 2 : 0, c.agents || 0);
    const services = SERVICES.filter((s) => (!s.rl || rl) && (!s.payg || payg) && (pl.k !== "shield" || s.k === "ai"));
    const freeMin = pl.minutes * n; let minUsed = 0;
    const days = [];
    for (let d = 1; d <= PERIOD; d++) {
      const wk = (d % 7 === 6 || d % 7 === 0) ? 0.25 : 1, j = () => 0.7 + r() * 0.6, row = { d, past: d <= today(), by: {}, minutes: 0 };
      const mins = pl.k === "shield" ? 0 : n * 0.02 * wk * j();
      row.minutes = mins;
      const paid = Math.max(0, minUsed + mins - freeMin) - Math.max(0, minUsed - freeMin); minUsed += mins;
      const v = {
        ai: n * (pl.k === "shield" ? 0.01 : 0.12) * wk * j(),
        rep: ((n / 100) * 1.6 * (pl.k === "monitor" ? (d % 7 === 1 ? 5 : 0.2) : 1) + 3 * 2.2 * wk) * j(),
        call: paid * P.call.credits,
        agent: agents * 400 * 0.06 * (wk < 1 ? 0.5 : 1) * j(),
        sim: 8 * 12 * wk * j() + (d === 4 || d === 11 ? 1500 : 0),
        mon: (n * P.payg.perEmployee) / PERIOD
      };
      services.forEach((s) => { row.by[s.k] = Math.round(v[s.k] * 10) / 10; });
      row.total = services.reduce((a, s) => a + row.by[s.k], 0);
      days.push(row);
    }
    const past = days.filter((x) => x.past), used = past.reduce((a, x) => a + x.total, 0);
    const minutes = past.reduce((a, x) => a + x.minutes, 0);
    const avg = used / Math.max(1, past.length), forecast = used + avg * (PERIOD - today());
    const byService = services.map((s) => ({ ...s, credits: past.reduce((a, x) => a + x.by[s.k], 0) }));
    return { days, services, used, minutes, freeMin, forecast, byService, avg };
  }

  /* ── Pieces ── */
  const meter = (pct, cls = "") => `<div class="pl-meter ${cls}"><span style="width:${Math.max(0, Math.min(100, pct)).toFixed(1)}%"></span></div>`;
  const renews = () => { const d = new Date(); d.setDate(d.getDate() + (PERIOD - today())); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };

  function planCard(pl) {
    const n = seats(), monthly = pl.per * n;
    const rows = pl.k === "payg"
      ? [["Monthly fee", pl.shield ? `${money(monthly)} for Barry Shield` : "None"], ["Credits", `${money(P.payg.perCredit)} each, topped up`], ["Monitoring", `${P.payg.perEmployee} credits per employee a month`], ["Calls with Barry", `${P.call.credits} credits a minute`]]
      : pl.k === "shield" ? [["Barry Shield", `${money(pl.per)} per employee`], ["Credits", "Bought as needed for Ember chat"]]
      : [["Credits per employee", `${num(pl.credits)} a month${pl.credits > pl.base.credits ? ` (${num(pl.base.credits)} included + ${num(pl.credits - pl.base.credits)})` : ""}`],
        ["Call minutes per employee", pl.minutes ? `${pl.minutes} a month, included` : "None. Calls use credits"], ["Billing", pl.yearly ? "Yearly, 2 months free" : "Monthly"]];
    return `<section class="card pl-plan">
      <div class="pl-plan-h">${orb(pl.tone, 44)}<div><span class="eyebrow">Your plan</span><h2>${esc(pl.n)}${pl.shield && pl.k !== "shield" ? " + Barry Shield" : ""}${pl.k === "payg" && pl.rl ? " with RL" : ""}</h2></div></div>
      <div class="pl-price"><b class="num">${pl.k === "payg" && !pl.shield ? "$0" : money(monthly)}</b><span>${pl.k === "payg" ? "a month, plus the credits you use" : `a month · ${money(pl.per)} per employee × ${num(n)} employees`}</span></div>
      <dl class="pl-rows">${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>
      <div class="pl-acts"><button class="btn btn-sm" data-pl="change">${pl.k === "payg" || pl.k === "shield" ? "Change plan" : "Change plan or credits"}</button><span class="muted">${pl.k === "payg" ? "No renewal date" : `Renews ${renews()}`}</span></div>
    </section>`;
  }

  function creditsCard(pl, u) {
    const st = mine(), bought = st.bought != null ? st.bought : (pl.k === "payg" ? 0 : (client().credits || 0));
    if (pl.k === "payg") {
      const start = (client().plan && client().plan.credits) || 0, bal = Math.max(0, start + bought - u.used), left = u.avg ? bal / u.avg : 0;
      return `<section class="card pl-credits">
        <span class="eyebrow">Credit balance</span>
        <div class="pl-big"><b class="num">${num(bal)}</b><span>credits left</span></div>
        ${meter(start + bought ? (bal / (start + bought)) * 100 : 0, bal < u.avg * 7 ? "low" : "")}
        <p class="pl-note">${left ? `About ${left >= 60 ? num(left / 30) + " months" : num(left) + " days"} at this month's pace (${num(u.avg)} credits a day).` : "Nothing used yet."}</p>
        <div class="pl-sub"><span>Used this month</span><b class="num">${num(u.used)}</b></div>
        <div class="pl-sub"><span>Call minutes this month</span><b class="num">${num(u.minutes)}</b></div>
        <button class="btn btn-primary btn-sm" data-pl="topup">${icon("plus", 14)} Add credits</button>
      </section>`;
    }
    const pool = pl.credits * seats(), left = Math.max(0, pool - u.used), over = Math.max(0, u.used - pool);
    return `<section class="card pl-credits">
      <span class="eyebrow">Credits this month</span>
      <div class="pl-big"><b class="num">${num(u.used)}</b><span>of ${num(pool)} used</span></div>
      ${meter(pool ? (u.used / pool) * 100 : 100, u.forecast > pool ? "low" : "")}
      <p class="pl-note">${num(left)} left · resets ${renews()}. ${u.forecast > pool ? `<b class="pl-warn">On pace for ${num(u.forecast)}, over the pool.</b> Bought credits are used next.` : `On pace for about ${num(u.forecast)} by the end of the month.`} Unused credits carry over for one month.</p>
      ${pl.minutes ? `<div class="pl-sub"><span>Call minutes</span><b class="num">${num(u.minutes)} of ${num(u.freeMin)}</b></div>${meter((u.minutes / u.freeMin) * 100, "thin")}` : ""}
      <div class="pl-sub"><span>Bought credits</span><b class="num">${num(Math.max(0, bought - over))}</b></div>
      <button class="btn btn-sm" data-pl="topup">${icon("plus", 14)} Add credits</button>
    </section>`;
  }

  /* Daily usage: stacked bars, one per day; days still to come show an empty track. */
  function chart(u) {
    const max = Math.max(...u.days.filter((x) => x.past).map((x) => x.total), 1), H = 170;
    const step = Math.pow(10, Math.floor(Math.log10(max))), top = Math.ceil(max / step) * step;
    const ticks = [top, top / 2, 0];
    const bars = u.days.map((x) => {
      if (!x.past) return `<div class="pl-col future" aria-hidden="true"><i></i><span class="pl-x">${x.d % 5 === 0 ? x.d : ""}</span></div>`;
      const segs = u.services.filter((s) => x.by[s.k] > 0).map((s) => `<i style="height:${Math.max(1.5, (x.by[s.k] / top) * H).toFixed(1)}px;background:${s.c}"></i>`).join("");
      return `<div class="pl-col${x.d === today() ? " today" : ""}" data-d="${x.d}" tabindex="0" aria-label="Day ${x.d}: ${num(x.total)} credits"><div class="pl-stack">${segs}</div><span class="pl-x">${x.d === today() ? "Today" : x.d % 5 === 0 ? x.d : ""}</span></div>`;
    }).join("");
    return `<div class="pl-chart" style="--h:${H}px">
      <div class="pl-y">${ticks.map((t) => `<span style="bottom:${(t / top) * H}px">${num(t)}</span>`).join("")}</div>
      <div class="pl-grid">${ticks.map((t) => `<i style="bottom:${(t / top) * H}px"></i>`).join("")}</div>
      <div class="pl-bars">${bars}</div>
      <div class="pl-tip" id="pl-tip" hidden></div>
    </div>`;
  }
  function table(u) {
    return `<div class="pl-tablewrap"><table class="table pl-table"><thead><tr><th>Day</th>${u.services.map((s) => `<th class="right">${esc(s.n)}</th>`).join("")}<th class="right">Total</th></tr></thead>
      <tbody>${u.days.filter((x) => x.past).reverse().map((x) => `<tr><td>${x.d === today() ? "Today" : "Day " + x.d}</td>${u.services.map((s) => `<td class="right num">${num(x.by[s.k])}</td>`).join("")}<td class="right num"><b>${num(x.total)}</b></td></tr>`).join("")}</tbody></table></div>`;
  }
  function usageCard(u) {
    const total = u.used || 1;
    return `<section class="card pl-usage">
      <div class="pl-usage-h"><div><h2>Credit usage this month</h2><p class="muted">Day ${today()} of ${PERIOD} · ${num(u.used)} credits · ${money(u.used * P.credit, 0)} at plan price</p></div>
        <div class="pl-seg" role="tablist"><button role="tab" aria-selected="${view === "chart"}" class="${view === "chart" ? "on" : ""}" data-pl="view" data-v="chart">Chart</button><button role="tab" aria-selected="${view === "table"}" class="${view === "table" ? "on" : ""}" data-pl="view" data-v="table">Table</button></div></div>
      <div class="pl-usage-b">${view === "chart" ? chart(u) : table(u)}
        <ul class="pl-legend">${u.byService.map((s) => `<li><i style="background:${s.c}"></i><span>${esc(s.n)}</span><b class="num">${num(s.credits)}</b><small>${Math.round((s.credits / total) * 100)}%</small></li>`).join("")}</ul></div>
      <p class="pl-fine">Every action is priced at what it costs Barry (AI models, ElevenLabs calls at ${money(P.call.elevenlabs)} a minute, cloud) plus 50%. One credit is ${money(P.credit)} on a plan.</p>
    </section>`;
  }

  function limitsCard(pl) {
    const st = mine(), lim = st.limit != null ? st.limit : ((client().plan || {}).memberCap || 0);
    const run = st.runout || (client().plan || {}).runout || "auto";
    return `<section class="card pl-limits">
      <h2>Limits and alerts</h2>
      ${window.BARRY_FEATURE && !window.BARRY_FEATURE("memberLimits") ? `<div class="pl-field"><span>Limit per employee</span>${window.BARRY_LOCK("memberLimits")}</div>` : ""}
      <label class="pl-field"${window.BARRY_FEATURE && !window.BARRY_FEATURE("memberLimits") ? " hidden" : ""}><span>Limit per employee</span><select data-plf="limit">${[[0, "No limit"], [25, "25 credits a month"], [50, "50 credits a month"], [100, "100 credits a month"], [250, "250 credits a month"]].map(([v, l]) => `<option value="${v}" ${+lim === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="pl-field"><span>When credits run out</span><select data-plf="runout">${[["auto", "Top up automatically"], ...(pl.k === "payg" ? [] : [["bill", "Bill usage at month end"]]), ["pause", "Pause and tell the admin"]].map(([v, l]) => `<option value="${v}" ${run === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <p class="pl-fine">Admins get an email at 75% and 100% of the ${pl.k === "payg" ? "top-up point" : "monthly pool"}.</p>
    </section>`;
  }

  function chargesCard(pl) {
    const st = mine(), n = seats();
    const rows = (st.topups || []).map((t) => [t.at, `Credits top-up · ${num(t.credits)} credits`, money(t.amount, 0)]);
    if (pl.k !== "payg") rows.push(["1 " + new Date().toLocaleDateString("en-GB", { month: "short" }), `${esc(pl.n)} · ${num(n)} employees`, money(pl.per * n)]);
    else rows.push(["Start", "First top-up", money(((client().plan || {}).topup) || 0, 0)]);
    return `<section class="card pl-charges"><h2>Recent charges</h2>
      <ul>${rows.slice(0, 6).map(([a, b, c]) => `<li><span class="muted">${a}</span><span>${b}</span><b class="num">${c}</b><em>Paid</em></li>`).join("")}</ul></section>`;
  }

  function page() {
    const pl = planNow(), u = usage(), margin = D.partner && D.partner.margin;
    return `${ctx.topbar([[D.org.name, "#/home"], ["Billing"]])}
    <div class="page pl">
      <div class="page-head rep-head"><div><span class="eyebrow">Workspace · Billing</span><h1>Billing</h1>
        <p>Your plan, the credits everyone shares, and what used them this month.</p></div>
        <div class="actions"><button class="btn btn-primary" data-pl="topup">${icon("plus", 15)} Add credits</button></div></div>
      <div class="pl-top">${planCard(pl)}${creditsCard(pl, u)}</div>
      ${usageCard(u)}
      <div class="pl-bottom">${limitsCard(pl)}${chargesCard(pl)}</div>
      ${margin && !ctx.isClient() && pl.k !== "payg" ? `<p class="muted ws-fine po">Partner view: you pay Barry ${money(pl.per * seats() * (1 - margin))} a month for ${esc(client().name)} at your ${esc(D.partner.tier)} discount. Clients see their own price only.</p>` : ""}
    </div>`;
  }
  const refresh = () => { const y = window.scrollY; ctx.route(); window.scrollTo(0, y); };

  /* ── Add credits (top-up) ── */
  const rateFor = (amt) => (amt >= 2700 ? 0.27 : amt >= 1400 ? 0.28 : amt >= 580 ? 0.29 : 0.30);
  function topupModal() {
    const st = mine(), pl = planNow(), u = usage();
    const bal = pl.k === "payg" ? Math.max(0, ((client().plan || {}).credits || 0) + (st.bought || 0) - u.used) : (st.bought != null ? st.bought : (client().credits || 0));
    const body = (a) => { const r = rateFor(a), cr = Math.floor(a / r); return `
      <div class="pl-tu-h"><b>Top up by</b><span>${money(r)} = 1 credit${r < 0.3 ? ` · saves ${Math.round((1 - r / 0.3) * 100)}%` : ""}</span></div>
      <div class="pl-tu-in"><span class="pl-cur">USD</span><label class="pl-amt">$<input id="pl-amt" type="number" min="10" step="10" value="${a}" aria-label="Amount in dollars"></label></div>
      <div class="pl-tu-pre">${[100, 500, 1000, 5000].map((v) => `<button type="button" class="${v === a ? "on" : ""}" data-pl="amt" data-v="${v}">${money(v, 0)}</button>`).join("")}</div>
      <div class="pl-tu-bal"><div><span>${pl.k === "payg" ? "Balance" : "Bought credits"}</span><b>${num(bal)} credits</b></div><div><span>After top up</span><b>${num(bal + cr)} credits</b></div></div>`; };
    const wrap = document.createElement("div");
    wrap.className = "pl-modal"; wrap.id = "pl-modal";
    wrap.innerHTML = `<div class="pl-dialog" role="dialog" aria-modal="true" aria-label="Add credits">
      <div class="pl-dh"><h2>Add credits</h2><button class="icon-btn" data-pl="close" aria-label="Close">${icon("x", 16)}</button></div>
      <div class="pl-db" id="pl-db">${body(500)}</div>
      <button class="btn btn-primary pl-go" data-pl="buy">Add credits</button>
      <p class="pl-fine">Bought credits last 12 months and are used after the monthly pool. Sales tax or VAT may be added.</p></div>`;
    wrap._body = body;
    document.body.appendChild(wrap);
    const i = $("#pl-amt"); if (i) { i.focus(); i.select(); }
  }

  /* ── Change plan ── */
  function changeModal() {
    const pl = planNow(), n = seats();
    const st = { k: pl.k === "shield" ? "monitor" : pl.k, credits: Object.fromEntries(P.plans.map((p) => [p.k, pl.k === p.k ? pl.credits : p.credits])), yearly: pl.yearly, shield: pl.shield, rl: !!pl.rl };
    const wrap = document.createElement("div");
    wrap.className = "pl-modal"; wrap.id = "pl-modal";
    const draw = () => {
      const per = st.k === "payg" ? 0 : P.perEmployee(st.k, st.credits[st.k], st.yearly), sh = st.shield ? P.addons[0].price * (st.yearly && st.k !== "payg" ? P.yearly : 1) : 0;
      const total = (per + sh) * n, now = pl.per * n;
      wrap.innerHTML = `<div class="pl-dialog wide" role="dialog" aria-modal="true" aria-label="Change plan">
        <div class="pl-dh"><h2>Change plan</h2><button class="icon-btn" data-pl="close" aria-label="Close">${icon("x", 16)}</button></div>
        <div class="pl-seg pl-bill"><button class="${st.yearly ? "" : "on"}" data-pl="cyearly" data-v="0">Monthly</button><button class="${st.yearly ? "on" : ""}" data-pl="cyearly" data-v="1">Yearly <em>2 months free</em></button></div>
        <div class="pl-opts">${P.plans.map((p) => `<label class="pl-opt${st.k === p.k ? " on" : ""}"><input type="radio" name="pl-k" value="${p.k}" data-pl="ck" ${st.k === p.k ? "checked" : ""}>${orb(p.tone, 30, st.k === p.k)}
            <span class="pl-opt-t"><b>${esc(p.n)}</b><small>${esc(p.d)}</small></span>
            <select data-pl="ccredits" data-k="${p.k}" aria-label="Credits per employee for ${esc(p.n)}">${p.opts.map((c) => `<option value="${c}" ${st.credits[p.k] === c ? "selected" : ""}>${num(c)} credits · ${money(P.perEmployee(p.k, c, st.yearly))}</option>`).join("")}</select></label>`).join("")}
          <label class="pl-opt${st.k === "payg" ? " on" : ""}"><input type="radio" name="pl-k" value="payg" data-pl="ck" ${st.k === "payg" ? "checked" : ""}>${orb(P.payg.tone, 30, st.k === "payg")}
            <span class="pl-opt-t"><b>${esc(P.payg.n)}</b><small>No monthly fee. Credits ${money(P.payg.perCredit)} each.</small></span><span class="pl-opt-p">$0</span></label></div>
        <label class="pl-check"><input type="checkbox" data-pl="cshield" ${st.shield ? "checked" : ""}> Barry Shield, +${money(P.addons[0].price)} per employee</label>
        <div class="pl-cmp"><div><span>Now</span><b>${money(now)}</b></div>${icon("arrow", 16)}<div><span>New, a month${st.yearly && st.k !== "payg" ? ", billed yearly" : ""}</span><b>${money(total)}</b></div></div>
        <button class="btn btn-primary pl-go" data-pl="csave">Save plan</button>
        <p class="pl-fine">The new price starts today and is prorated for the rest of this month.</p></div>`;
    };
    wrap._st = st; wrap._draw = draw; draw();
    document.body.appendChild(wrap);
  }
  const closeModal = () => { const m = $("#pl-modal"); if (m) m.remove(); };

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-pl]"), m = $("#pl-modal");
    if (m && ev.target === m) return closeModal();
    if (!el) return;
    const k = el.dataset.pl;
    if (k === "topup") return topupModal();
    if (k === "change") return changeModal();
    if (k === "close") return closeModal();
    if (k === "view") { view = el.dataset.v; return refresh(); }
    if (k === "amt" && m && m._body) { $("#pl-db").innerHTML = m._body(+el.dataset.v); return; }
    if (k === "buy") {
      const a = Math.max(0, +($("#pl-amt") || {}).value || 0); if (a < 10) { ctx.toast("Top up at least $10"); return; }
      const st = mine(), cr = Math.floor(a / rateFor(a)), base = st.bought != null ? st.bought : (planNow().k === "payg" ? 0 : (client().credits || 0));
      st.bought = base + cr; (st.topups = st.topups || []).unshift({ at: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" }), amount: a, credits: cr });
      persist(); closeModal(); ctx.toast(`${num(cr)} credits added`); return refresh();
    }
    if (k === "cyearly" && m && m._st) { m._st.yearly = el.dataset.v === "1"; return m._draw(); }
    if (k === "csave" && m && m._st) {
      const s = m._st, c = client(); mine().plan = { k: s.k, credits: s.credits[s.k], yearly: s.k === "payg" ? false : s.yearly, shield: s.shield, rl: s.rl };
      persist(); closeModal();
      const name = s.k === "payg" ? P.payg.n : P.plan(s.k).n, next = P.productsFor(s.k, s), same = next.slice().sort().join() === c.products.slice().sort().join();
      if (same || !window.BARRY_WS) { ctx.toast(`Plan changed to ${name}`); return refresh(); }
      // The services changed: reload into the workspace so the sidebar and every page follow the new plan.
      const PROD = { m: "Barry Monitor", r: "Barry RL", s: "Barry Shield" }, on = next.filter((p) => !c.products.includes(p)), off = c.products.filter((p) => !next.includes(p));
      try { sessionStorage.setItem("barry.flash", `Plan changed to ${name}.${on.length ? ` ${on.map((p) => PROD[p]).join(" and ")} switched on.` : ""}${off.length ? ` ${off.map((p) => PROD[p]).join(" and ")} switched off.` : ""}`); } catch { /* private mode */ }
      return window.BARRY_WS.switchTo(c.id, "#/plan");
    }
  });
  document.addEventListener("change", (ev) => {
    const t = ev.target, m = $("#pl-modal");
    if (m && m._st) {
      if (t.dataset.pl === "ck") { m._st.k = t.value; return m._draw(); }
      if (t.dataset.pl === "ccredits") { m._st.credits[t.dataset.k] = +t.value; m._st.k = t.dataset.k; return m._draw(); }
      if (t.dataset.pl === "cshield") { m._st.shield = t.checked; return m._draw(); }
    }
    if (t.dataset.plf) { mine()[t.dataset.plf] = t.dataset.plf === "limit" ? +t.value : t.value; persist(); ctx.toast("Saved"); }
  });
  document.addEventListener("input", (ev) => {
    if (ev.target.id !== "pl-amt") return; const m = $("#pl-modal"); if (!m || !m._body) return;
    const a = +ev.target.value || 0, db = $("#pl-db");
    db.innerHTML = m._body(a); const i = $("#pl-amt"); i.focus(); const v = i.value; i.value = ""; i.value = v;
  });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && $("#pl-modal")) closeModal(); });

  // Hover or focus a day: a tooltip with what used the credits that day.
  function tip(col) {
    const t = $("#pl-tip"); if (!t) return;
    if (!col) { t.hidden = true; return; }
    const u = usage(), x = u.days[+col.dataset.d - 1];
    t.innerHTML = `<b>${x.d === today() ? "Today" : "Day " + x.d}</b>${u.services.filter((s) => x.by[s.k] > 0).map((s) => `<div><i style="background:${s.c}"></i><span>${esc(s.n)}</span><em>${num(x.by[s.k])}</em></div>`).join("")}<div class="tot"><span>Total</span><em>${num(x.total)} credits</em></div>`;
    t.hidden = false;
    const box = col.closest(".pl-chart").getBoundingClientRect(), r = col.getBoundingClientRect();
    t.style.left = Math.min(box.width - t.offsetWidth - 4, Math.max(4, r.left - box.left + r.width / 2 - t.offsetWidth / 2)) + "px";
  }
  document.addEventListener("mouseover", (ev) => { if (!ev.target.closest) return; const c = ev.target.closest(".pl-col[data-d]"); if (c || ev.target.closest(".pl-chart")) tip(c); });
  document.addEventListener("mouseout", (ev) => { if (ev.target.closest && ev.target.closest(".pl-chart") && !(ev.relatedTarget && ev.relatedTarget.closest && ev.relatedTarget.closest(".pl-chart"))) tip(null); });
  document.addEventListener("focusin", (ev) => { const c = ev.target.closest && ev.target.closest(".pl-col[data-d]"); if (c) tip(c); });

  (window.BARRY_EXT = window.BARRY_EXT || []).push((c) => {
    ctx = c; c.pages.plan = () => page(); c.TITLES.plan = "Billing";
    // After a plan change that switched services, say what changed once the page has reloaded.
    try { const f = sessionStorage.getItem("barry.flash"); if (f) { sessionStorage.removeItem("barry.flash"); setTimeout(() => c.toast(f), 400); } } catch { /* private mode */ }
  });
})();
