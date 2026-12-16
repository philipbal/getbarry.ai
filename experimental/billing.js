/* Barry — partner pricing for one client (#/billing, partner view only).
   Since 12 Dec 2026 Barry is priced per seat with AI models included (price-list.js, window.BARRY_PLANS,
   modelled on Langdock): Standard or Max seats priced in volume bands, the RL and Agents package, Barry Shield
   per seat, and usage-based charges (extra usage, Voice Agent minutes over the limit, RL tokens, API and MCP).
   This page shows, for the open client: what they pay, what the partner pays Barry (list price minus the
   partner discount) and the partner's margin, line by line; the products to switch on or off; and this
   month's usage-based charges. The plan and usage come from plan.js (window.BARRY_BILLING), so this page,
   the client's Billing page and the client list always agree. Loaded before app.js. Demonstration data. */
(() => {
  const D = window.BARRY, P = window.BARRY_PLANS;
  if (!D || !P) return;
  const { icon, mod } = window.BARRY_ICONS;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  const eur = (n, dp) => P.money(n, dp != null ? dp : n % 1 ? 2 : 0);
  const MARGIN = D.partner.margin;
  const SELL = {}; // the partner's own price per unit, per line (defaults to list)
  let ctx = null;
  const B = () => window.BARRY_BILLING;

  // The client's bill, line by line, from the same plan as their Billing page.
  function lines() {
    const pl = B().planNow(), u = B().usage(), q = pl.q, std = pl.seats - pl.max;
    if (pl.k === "shield") return [{ k: "shield", n: "Barry Shield", glyph: "security", d: "Protects how people use AI. Sold on its own.", qty: pl.seats, unit: "seat", list: P.shieldPrice(false) }];
    const L = [{ k: "std", n: `${pl.n} seats`, glyph: "blueprint", d: pl.k === "core" ? "Headless Monitor, analytics over MCP" : pl.byok ? "Their own model keys" : "AI models and Barry Ember included, with fair-use limits", qty: std, unit: "seat", list: std ? q.std / std : 0 }];
    if (pl.max) L.push({ k: "max", n: "Max seats", glyph: "blueprint", d: "5x the usage of a Core seat", qty: pl.max, unit: "seat", list: P.maxPrice(pl.k, pl.yearly) });
    if (P.vpack(pl.voice)) L.push({ k: "voice", n: `Voice Agent · ${P.vpack(pl.voice).n}`, glyph: "agents", d: "Minutes for the whole workspace, each month", qty: 1, unit: "workspace", list: P.vpack(pl.voice).price });
    if (pl.rlOn) L.push({ k: "rl", n: `RL and Agents · ${P.pkg(pl.pkg).n}`, glyph: "environment", d: `${fmt(B().runsIncluded(pl))} runs a month`, qty: 1, unit: "workspace", list: P.pkg(pl.pkg).price });
    if (pl.shield) L.push({ k: "shield", n: "Barry Shield", glyph: "security", d: "Protects how people use AI", qty: pl.seats, unit: "seat", list: P.shieldPrice(pl.yearly) });
    L.push({ k: "usage", n: "Credits used", d: "Extra usage, API and MCP, agent and simulation model use, Voice beyond the pack, at API prices · forecast for this month", qty: 1, unit: "month", list: u.forecast, fixed: true });
    return L;
  }
  const sellOf = (l) => (l.fixed ? l.list : SELL[l.k] != null ? SELL[l.k] : l.list);

  function page() {
    const pl = B().planNow(), u = B().usage(), L = lines();
    const row = (l) => {
      const sold = l.qty * sellOf(l), cost = l.qty * l.list * (1 - MARGIN);
      return `<tr><td><div class="bl-pn">${l.glyph ? mod(l.glyph, "bl-ad-ico") : `<span class="bl-ad-ico">${icon("coins", 16)}</span>`}<span><b>${esc(l.n)}</b><small>${esc(l.d)}</small></span></div></td>
        <td class="right num">${l.unit === "month" || l.unit === "workspace" ? "1" : `${fmt(l.qty)} ${l.unit}${l.qty === 1 ? "" : "s"}`}</td>
        <td class="right num">${eur(l.list, 2)} <small class="muted">/ ${l.unit}</small></td>
        <td class="right num">${l.fixed ? '<span class="muted">At list</span>' : `<span class="sell">€<input type="number" min="0" step="0.5" value="${Math.round(sellOf(l) * 100) / 100}" data-sell="${l.k}" aria-label="Your price for ${esc(l.n)} per ${l.unit}"></span>`}</td>
        <td class="right num"><b>${eur(sold, 0)}</b></td><td class="right num">${eur(cost, 0)}</td><td class="right num">${eur(sold - cost, 0)}</td></tr>`;
    };
    const tot = L.reduce((a, l) => ({ sold: a.sold + l.qty * sellOf(l), cost: a.cost + l.qty * l.list * (1 - MARGIN) }), { sold: 0, cost: 0 });
    return `${ctx.topbar([["Home", "#/home"], ["Partner pricing"]])}
    <div class="page bl">
      <div class="bl-head"><div><span class="eyebrow">Visible to ${esc(D.partner.name)} only</span><h1>Partner pricing</h1><p>What ${esc(D.org.name)} pays each month, what you pay Barry, and your margin. Barry Core (headless analytics) and Barry Plus (the app, advanced monitoring and AI) are priced per seat, with add-ons and credits on top; you buy everything at your ${esc(D.partner.tier)} discount of ${Math.round(MARGIN * 100)}%. Prices in euros, excluding VAT.</p></div>
        <span class="bl-seats">${icon("people", 15)} <b class="num">${fmt(pl.seats)}</b> seats${pl.max ? ` · ${fmt(pl.max)} Max` : ""}</span></div>
      <section class="bl-sec" style="margin-top:0">
        <div class="card"><table class="table bl-bill"><thead><tr><th>Product</th><th class="right">Quantity</th><th class="right">List price</th><th class="right">Your price</th><th class="right">${esc(D.org.name)} pays</th><th class="right">You pay Barry</th><th class="right">Your margin</th></tr></thead><tbody>
          ${L.map(row).join("")}
          <tr class="bl-total"><td><b>Each month${pl.yearly ? ", billed annually" : ""}</b></td><td></td><td></td><td></td><td class="right num"><b>${eur(tot.sold, 0)}</b></td><td class="right num"><b>${eur(tot.cost, 0)}</b></td><td class="right num"><b>${eur(tot.sold - tot.cost, 0)}</b></td></tr>
        </tbody></table></div>
        <p class="muted bl-note">You set your own price for seats and add-ons; credits pass through at list. Barry bills you list minus ${Math.round(MARGIN * 100)}%, on one invoice a month for all your clients. Seat counts follow the client's plan in Billing.</p>
      </section>
      <section class="bl-sec">
        <div class="bl-sec-head"><h2>Products for ${esc(D.org.name)}</h2><p>The plan covers every seat. Add Voice, RL and Agents, the model API or Barry Shield with +.</p></div>
        <div class="bl-addons">${products(pl)}</div>
      </section>
      ${pl.k === "shield" ? "" : `<section class="bl-sec">
        <div class="bl-sec-head"><h2>Credits for ${esc(D.org.name)}</h2><p>AI use is included in every seat, with fair-use limits. Credits pay for everything that follows usage, at each model's API price, and each has a limit the client's admins set.</p></div>
        <div class="bl-top"><div class="card bl-card">${usageCard(pl, u)}</div><div class="card bl-card">${limitsCard(pl, u)}</div></div>
      </section>`}
      <section class="bl-sec">
        <div class="bl-sec-head"><h2>How partner pricing works</h2><p>The same list prices as barry.ai/pricing, with your discount on every line.</p></div>
        <div class="card bl-rates">
          <div class="bl-rate"><span>Your discount</span><b class="num">${Math.round(MARGIN * 100)}%</b><em>${esc(D.partner.tier)} partner, on seats, add-ons and usage</em></div>
          <div class="bl-rate"><span>Barry Core</span><b class="num">${eur(P.core.monthly)}</b><em>per seat a month · Barry Plus ${eur(P.plus.monthly)}, with 5x the credits</em></div>
          <div class="bl-rate"><span>Annual billing</span><b class="num">20%</b><em>off seats and Shield for the client</em></div>
          <div class="bl-rate"><span>Enterprise</span><b class="num">${fmt(P.enterpriseFrom)}+</b><em>seats: custom pricing, talk to us</em></div>
        </div>
      </section>
    </div>`;
  }

  function products(pl) {
    const card = (k, title, d, price, sub, isOn, base, extra = "") => `<article class="card bl-ad${isOn ? " on" : ""}">
        <div class="bl-ad-top">${mod(k === "plan" ? "blueprint" : k === "rl" ? "environment" : k === "voice" ? "agents" : k === "api" ? "aop" : "security", "bl-ad-ico")}
          ${base ? `<span class="bl-ad-inc">${icon("check", 13)} Active</span>` : `<button class="bl-ad-btn" data-bill="toggle" data-k="${k}" aria-pressed="${isOn}" title="${isOn ? `Remove ${title}` : `Add ${title}`}">${icon(isOn ? "check" : "plus", 15)}</button>`}</div>
        <h3>${title}</h3><p>${d}</p>${extra}
        <div class="bl-ad-price"><b class="num">${price}</b> ${sub}</div></article>`;
    if (pl.k === "shield") return card("shield", "Barry Shield", P.shield.d, eur(P.shieldPrice(false)), `per seat a month<small class="muted">${fmt(pl.seats)} seats · ${eur(pl.q.total, 0)} a month</small>`, true, true);
    const pkgSel = pl.rlOn ? `<label class="bl-pkg"><span>Package</span><select data-bill-pkg>${P.rl.packages.map((x) => `<option value="${x.k}" ${pl.pkg === x.k ? "selected" : ""}>${fmt(x.runs)} runs · ${eur(x.price, 0)} a month</option>`).join("")}</select></label>` : "";
    const vSel = P.vpack(pl.voice) ? `<label class="bl-pkg"><span>Pack</span><select data-bill-voice>${P.voice.packs.concat(P.vpack(pl.voice).custom ? [P.vpack(pl.voice)] : []).map((x) => `<option value="${x.k}" ${pl.voice === x.k ? "selected" : ""}>${esc(x.n)} · ${eur(x.price, 0)} a month</option>`).join("")}</select></label>` : "";
    const vp = P.vpack(pl.voice);
    const planSel = `<div class="bl-seg">${P.plans.map((p) => `<button class="${pl.k === p.k ? "on" : ""}" data-bill="plan" data-k="${p.k}">${esc(p.n)}</button>`).join("")}</div>`;
    if (pl.k !== "plus") return card("plan", pl.n, P.plan(pl.k).d, eur(P.bandPrice(pl.k, 0, { annual: pl.yearly })), `per seat a month<small class="muted">${fmt(pl.seats)} seats · ${eur(pl.q.std, 0)} a month · ${eur(P.includedCredits(pl.k, pl.seats), 0)} credits included</small>`, true, true, planSel)
      + `<article class="card bl-ad"><h3>Voice, RL and Agents, the model API</h3><p>These add-ons come with Barry Plus, along with the Barry app, advanced monitoring, Barry Ember and 5x the credits. Switch the plan above to add them.</p></article>`
      + card("shield", "Barry Shield", P.shield.d, eur(P.shieldPrice(pl.yearly)), `per seat a month<small class="muted">${fmt(pl.seats)} seats · ${eur(pl.seats * P.shieldPrice(pl.yearly), 0)} a month</small>`, pl.shield, false);
    return card("plan", pl.n, P.plan(pl.k).d, eur(P.bandPrice(pl.k, 0, { annual: pl.yearly, byok: pl.byok })), `per seat a month<small class="muted">${fmt(pl.seats)} seats · ${eur(pl.q.std + pl.q.mx, 0)} a month · ${eur(P.includedCredits(pl.k, pl.seats), 0)} credits included</small>`, true, true, planSel)
      + card("voice", "Barry Voice Agent", P.voice.d, vp ? eur(vp.price, 0) : `From ${eur(P.voice.packs[0].price, 0)}`, `a month<small class="muted">${vp ? `${esc(vp.n)}, then ${eur(P.voice.over)} a minute from credits` : "Minute packs for the whole workspace"}</small>`, !!vp, false, vSel)
      + card("rl", "RL environments and Agents", P.rl.d, pl.rlOn ? eur(P.pkg(pl.pkg).price, 0) : `From ${eur(P.rl.packages[0].price, 0)}`, `a month<small class="muted">${pl.rlOn ? `${fmt(B().runsIncluded(pl))} runs, model use from credits` : "Run packages, model use from credits"}</small>`, pl.rlOn, false, pkgSel)
      + card("api", "Model API", P.api.d, "No fee", `<small class="muted">${pl.api ? "On · tokens paid from credits" : "Tokens paid from credits at API prices"}</small>`, pl.api, false)
      + card("shield", "Barry Shield", P.shield.d, eur(P.shieldPrice(pl.yearly)), `per seat a month<small class="muted">${fmt(pl.seats)} seats · ${eur(pl.seats * P.shieldPrice(pl.yearly), 0)} a month</small>`, pl.shield, false);
  }

  function usageCard(pl, u) {
    const tot = u.used || 1;
    return `<div class="bl-row bl-sum"><b>This month so far</b><b class="num">${eur(u.used, 0)}</b></div>
      ${u.byService.map((s) => `<div class="bl-row bl-cat"><span><i class="bl-dot" style="background:${s.c}"></i>${esc(s.n)}</span><span class="num muted">${eur(s.eur, 0)} · ${Math.round((s.eur / tot) * 100)}%</span></div>`).join("")}
      <div class="bl-row bl-cat"><span>On pace for</span><span class="num">${eur(u.forecast, 0)} this month</span></div>
      <div class="bl-usage-foot"><a class="btn" href="#/plan">Open ${esc(D.org.name)}'s Billing</a></div>`;
  }
  function limitsCard(pl, u) {
    return `<div class="bl-row bl-sum"><b>Limits</b><span></span></div>
      <div class="bl-row bl-cat"><span>AI models</span><span class="num">${pl.byok ? "Their own keys" : "Included"}</span></div>
      ${pl.byok ? "" : `<div class="bl-row bl-cat"><span>Extra usage</span><span class="num">${pl.extra ? `${eur(u.extraUsed, 0)} of ${eur(pl.cap, 0)} cap` : "Off"}</span></div>`}
      ${P.vpack(pl.voice) ? `<div class="bl-row bl-cat"><span>Voice Agent minutes</span><span class="num">${fmt(u.minutes)} of ${fmt(u.freeMin)}</span></div>` : ""}
      <div class="bl-row bl-cat"><span>Credits left</span><span class="num">${eur(B().credits().balance, 0)}</span></div>
      ${pl.rlOn ? `<div class="bl-row bl-cat"><span>Agent and simulation runs</span><span class="num">${fmt(u.runs)} of ${fmt(u.runsIncluded)}</span></div>` : ""}
      <div class="bl-row bl-cat"><span>People at their limit</span><span class="num">${fmt(u.atLimit)}</span></div>
      <p class="muted bl-note">Their admins set these in Billing. You see the same numbers they do.</p>`;
  }

  const route0 = () => { if (location.hash.startsWith("#/billing") && ctx) { const y = window.scrollY; ctx.route(); window.scrollTo(0, y); } };
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-bill]"); if (!el || !B()) return;
    const pl = B().planNow();
    if (el.dataset.bill === "plan" && el.dataset.k !== pl.k) return B().setPlan({ k: el.dataset.k }, `${D.org.name} moved to ${P.plan(el.dataset.k).n}`);
    if (el.dataset.bill === "toggle") {
      if (el.dataset.k === "rl") return B().setPlan({ rl: !pl.rlOn, pkg: pl.pkg || "business" }, pl.rlOn ? "RL and Agents removed" : "RL and Agents added: simulations and agents are switched on");
      if (el.dataset.k === "voice") return B().setPlan({ voice: P.vpack(pl.voice) ? "off" : "v1k" }, P.vpack(pl.voice) ? "Voice Agent removed" : "Voice Agent added: 1,000 minutes a month");
      if (el.dataset.k === "api") return B().setPlan({ api: !pl.api }, pl.api ? "API and MCP removed" : "API and MCP added");
      if (el.dataset.k === "shield") return B().setPlan({ shield: !pl.shield }, pl.shield ? "Barry Shield removed" : "Barry Shield added for every seat");
    }
  });
  document.addEventListener("change", (ev) => {
    const t = ev.target;
    if (t.dataset && t.dataset.sell) { SELL[t.dataset.sell] = Math.max(0, +t.value || 0); route0(); }
    if (t.hasAttribute && t.hasAttribute("data-bill-pkg") && B()) B().setPlan({ rl: true, pkg: t.value }, `RL and Agents package changed to ${fmt(P.pkg(t.value).runs)} runs`);
    if (t.hasAttribute && t.hasAttribute("data-bill-voice") && B()) B().setPlan({ voice: t.value }, `Voice Agent pack changed to ${P.vpack(t.value).n}`);
  });

  (window.BARRY_EXT = window.BARRY_EXT || []).push((c) => {
    ctx = c;
    c.pages.billing = () => page();
    c.TITLES.billing = "Partner pricing";
  });
})();
