/* Add a client: the partner sets up a new client workspace and the client's plan.
 *
 * Four steps, full screen: Company → Plan → Credits → Review. Plans come from window.BARRY_PLANS
 * (price-list.js): a price per employee per month that includes credits for every employee, pooled
 * across the company. Picking more credits per employee raises the price per employee. Every plan can
 * buy credit packs, auto top up, or be billed at month end within a cap.
 *
 * Loaded after data.js and before workspace.js: clients created here are kept in this browser
 * (barry.clients.v1) and added to window.BARRY.clients before the workspaces are built.
 * Opens from any element with data-onboard, or window.BARRY_ONBOARD.open(). Demonstration only.
 */
(function () {
  "use strict";
  const D = window.BARRY, P = window.BARRY_PLANS;
  if (!D || !P || window.BARRY_ONBOARD) return;
  const KEY = "barry.clients.v1";

  /* ── Clients made here, added before the workspaces are built ── */
  const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } })();
  saved.forEach((c) => { if (!D.clients.some((x) => x.id === c.id)) D.clients.push(c); });
  // A plan changed on the Billing page (plan.js, barry.billing.v1) also switches the client's services.
  // Applied here, before workspace.js builds each workspace from its services.
  try {
    const bill = JSON.parse(localStorage.getItem("barry.billing.v1")) || {};
    Object.entries(bill).forEach(([id, b]) => { const c = D.clients.find((x) => x.id === id); if (c && b && b.plan) c.products = P.productsFor(b.plan.k, b.plan); });
  } catch { /* nothing saved */ }

  /* The plan the current workspace is on, and whether it includes a feature (read live, so a plan
     change on the Billing page applies straight away). */
  const planKeyOf = (c) => {
    let b = {}; try { b = (JSON.parse(localStorage.getItem("barry.billing.v1")) || {})[c.id] || {}; } catch { /* nothing saved */ }
    return (b.plan && b.plan.k) || (c.plan && c.plan.k) || (c.products.includes("r") ? "rl" : c.products.includes("m") ? "plus" : "shield");
  };
  const currentClient = () => { const W = window.BARRY_WS, id = W ? W.dataWs() : "acme"; return D.clients.find((c) => c.id === id) || D.clients[0]; };
  window.BARRY_PLAN = () => planKeyOf(currentClient());
  window.BARRY_FEATURE = (f) => P.planHas(planKeyOf(currentClient()), f);
  // A small "Monitor Plus" tag for a locked feature, linking to Billing.
  window.BARRY_LOCK = (f) => `<a class="plan-lock" href="#/plan" title="${(P.FEATURES[f] || {}).n || "This feature"} comes with Monitor Plus and RL. Change plan in Billing."><svg width="11" height="11" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="2"/><path d="M7 9V6.8a3 3 0 0 1 6 0V9"/></svg>Monitor Plus</a>`;

  const icon = (n, s) => (window.BARRY_ICONS ? window.BARRY_ICONS.icon(n, s) : "");
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Math.round(n).toLocaleString("en-US");
  const $$m = P.money;
  const orb = (tone, w, live = true, key = "") => `<span class="barry-orb" data-orb${live ? ' data-orb-state="live"' : ""} data-orb-tone="${tone}"${key ? ` data-orb-key="${key}"` : ""} style="width:${w}px"></span>`;
  const isClientView = () => !!(window.BARRY_APP && window.BARRY_APP.isClient && window.BARRY_APP.isClient());

  const STEPS = ["Company", "Plan", "Credits", "Review"];
  let s = null; // the form while open

  function fresh() {
    return { step: 0, done: false, name: "", domain: "", seats: 120, contact: "", email: "", plan: "plus", yearly: false,
      credits: Object.fromEntries(P.plans.map((p) => [p.k, p.credits])), shield: false, menu: null,
      runout: "auto", autoPack: 1, autoMax: 2, billCap: 500, buyNow: -1, memberCap: 0,
      topup: 500, autoBelow: 2000, autoAmount: 500, paygRl: false };
  }

  /* ── Sums ── */
  const G = P.payg, isPayg = () => s.plan === "payg";
  const plan = () => (isPayg() ? G : P.plan(s.plan));
  const pepm = (k = s.plan, c = s.credits[k]) => (k === "payg" ? 0 : P.perEmployee(k, c, s.yearly));
  const shieldPepm = () => (s.shield ? Math.round(P.addons[0].price * (s.yearly && !isPayg() ? P.yearly : 1) * 100) / 100 : 0);
  const seats = () => Math.max(P.minSeats, Math.round(+s.seats || 0));
  const monthly = () => (pepm() + shieldPepm()) * seats();
  const topupCredits = () => Math.floor(Math.max(0, +s.topup || 0) / G.perCredit);
  const paygUse = () => seats() * G.perEmployee;              // credits a month for monitoring, pay as you go
  const paygEst = () => paygUse() * G.perCredit;               // what that costs a month
  const pool = () => (isPayg() ? topupCredits() : s.credits[s.plan] * seats());
  const minutes = () => (isPayg() ? 0 : (plan().minutes || 0) * seats());
  const packNow = () => (s.buyNow >= 0 ? P.packs[s.buyNow] : null);

  /* ── Pieces ── */
  function header() {
    return `<header class="co-top">
      <span class="co-brand">${orb("barry", 26, true, "brand")}<b>Add a client</b></span>
      ${s.done ? "" : `<ol class="co-steps">${STEPS.map((t, i) => `<li class="${i === s.step ? "on" : i < s.step ? "done" : ""}"><button type="button" data-co="goto" data-i="${i}" ${i > s.step ? "disabled" : ""}><span>${i < s.step ? icon("check", 12) : i + 1}</span>${t}</button></li>`).join("")}</ol>`}
      <button class="co-x" type="button" data-co="close" aria-label="Close">${icon("x", 18)}</button></header>`;
  }

  function stepCompany() {
    const size = seats() <= 50 ? "a small team" : seats() <= 250 ? "a mid-size company" : "a large company";
    return `<section class="co-step co-narrow">
      <span class="eyebrow">Step 1 of 4</span><h1>Who is the client?</h1>
      <p class="co-lede">We use the number of employees to price the plan. You can change everything later.</p>
      <div class="co-form">
        <label class="co-f co-wide"><span>Company name</span><input data-cf="name" value="${esc(s.name)}" placeholder="e.g. Harbour Freight Ltd" autocomplete="off" autofocus></label>
        <label class="co-f"><span>Email domain</span><input data-cf="domain" value="${esc(s.domain)}" placeholder="harbourfreight.com" autocomplete="off"></label>
        <label class="co-f"><span>Employees</span><input data-cf="seats" type="number" min="${P.minSeats}" step="1" value="${esc(s.seats)}"><small id="co-size">That's ${size}. Minimum ${P.minSeats}.</small></label>
        <label class="co-f"><span>Main contact</span><input data-cf="contact" value="${esc(s.contact)}" placeholder="Name of their admin" autocomplete="off"></label>
        <label class="co-f"><span>Contact email</span><input data-cf="email" type="email" value="${esc(s.email)}" placeholder="admin@harbourfreight.com" autocomplete="off"></label>
      </div></section>`;
  }

  function creditMenu(p) {
    return `<div class="co-menu" role="listbox" aria-label="Credits per employee for ${esc(p.n)}">${p.opts.map((c) => {
      const save = P.saveFor(p.k, c), on = s.credits[p.k] === c;
      return `<button type="button" role="option" aria-selected="${on}" class="${on ? "on" : ""}" data-co="credits" data-k="${p.k}" data-c="${c}">
        <b>${num(c)} credits</b>${c === p.credits ? '<em class="co-inc">Included</em>' : save ? `<em class="co-save">Save ${Math.round(save * 100)}%</em>` : "<em></em>"}<span>${$$m(P.perEmployee(p.k, c, s.yearly))}<small>per employee</small></span></button>`;
    }).join("")}</div>`;
  }

  function planCard(p) {
    const on = s.plan === p.k, c = s.credits[p.k], price = pepm(p.k, c);
    return `<article class="co-plan${on ? " on" : ""}${p.popular ? " popular" : ""}" data-co="plan" data-k="${p.k}">
      ${p.popular ? '<span class="co-pop">Most chosen</span>' : ""}
      <div class="co-plan-top">${orb(p.tone, 34, on, "plan-" + p.k)}<div><h3>${esc(p.n)}</h3><p>${esc(p.d)}</p></div></div>
      <div class="co-price"><b>${$$m(price)}</b><span>per employee / month${s.yearly ? ", billed yearly" : ""}</span></div>
      <div class="co-dd${s.menu === p.k ? " open" : ""}">
        <button type="button" class="co-dd-btn" data-co="menu" data-k="${p.k}" aria-haspopup="listbox" aria-expanded="${s.menu === p.k}"><span><b>${num(c)}</b> credits per employee</span>${icon("chevron", 15)}</button>
        ${s.menu === p.k ? creditMenu(p) : ""}
      </div>
      <p class="co-pooled">${num(c * seats())} credits a month, shared by ${num(seats())} employees${c > p.credits ? ` · <span class="co-more">+${num(c - p.credits)} each</span>` : ""}</p>
      ${p.minutes ? `<p class="co-mins">+ ${num(p.minutes * seats())} minutes of calls with Barry a month<small>${p.minutes} per employee, included. More minutes use ${P.call.credits} credits each (${$$m(P.call.price)}).</small></p>`
        : `<p class="co-mins none">No call minutes included<small>Voice calls with Barry come with Monitor Plus and RL.</small></p>`}
      <button type="button" class="co-pick${on ? " on" : ""}" data-co="plan" data-k="${p.k}">${on ? `${icon("check", 15)} Selected` : `Choose ${esc(p.n)}`}</button>
      <div class="co-feats"><b>${esc(p.head)}</b><ul>${[`${num(p.credits)} credits per employee included`].concat(p.minutes ? [`${p.minutes} call minutes per employee included`] : [], p.feats).map((f) => `<li>${icon("check", 14)}${esc(f)}</li>`).join("")}</ul></div>
    </article>`;
  }

  function paygCard() {
    const on = isPayg();
    return `<article class="co-payg${on ? " on" : ""}" data-co="plan" data-k="payg">
      ${orb(G.tone, 40, on, "payg")}
      <div class="co-payg-t"><h3>${esc(G.n)}</h3><p>${esc(G.d)}</p>
        <ul>${G.feats.map((f) => `<li>${icon("check", 13)}${esc(f)}</li>`).join("")}</ul></div>
      <div class="co-payg-p"><b>$0</b><span>a month · credits ${$$m(G.perCredit)} each</span>
        <small>Monitoring ${num(seats())} employees uses about ${num(paygUse())} credits (${$$m(paygEst(), 0)}) a month</small>
        <label class="co-payg-rl"><span class="toggle"><input type="checkbox" data-co="paygrl" ${s.paygRl ? "checked" : ""}><span class="sw"></span></span>Include RL, paid in credits</label>
        <button type="button" class="co-pick${on ? " on" : ""}" data-co="plan" data-k="payg">${on ? `${icon("check", 15)} Selected` : "Choose pay as you go"}</button></div>
    </article>`;
  }

  function stepPlan() {
    const a = P.addons[0];
    return `<section class="co-step">
      <div class="co-plan-head"><div><span class="eyebrow">Step 2 of 4</span><h1>Choose ${esc(s.name || "the client")}'s plan</h1>
        <p class="co-lede">Each plan includes credits for every employee, shared across the company. Need more? Pick more credits per employee.</p></div>
        <div class="co-seg" role="radiogroup" aria-label="Billing"><button type="button" role="radio" aria-checked="${!s.yearly}" class="${s.yearly ? "" : "on"}" data-co="yearly" data-v="0">Monthly</button><button type="button" role="radio" aria-checked="${s.yearly}" class="${s.yearly ? "on" : ""}" data-co="yearly" data-v="1">Yearly <em>2 months free</em></button></div></div>
      <div class="co-plans">${P.plans.map(planCard).join("")}</div>
      ${paygCard()}
      <label class="co-addon${s.shield ? " on" : ""}">${orb("amber", 30, s.shield, "shield")}<span><b>Add ${esc(a.n)}</b><small>${esc(a.d)}</small></span>
        <em>+${$$m(a.price * (s.yearly ? P.yearly : 1))} per employee</em><span class="toggle"><input type="checkbox" data-co="shield" ${s.shield ? "checked" : ""}><span class="sw"></span></span></label>
    </section>`;
  }

  function stepTopup() {
    const opt = (v, title, body, extra = "") => `<label class="co-opt${s.runout === v ? " on" : ""}"><input type="radio" name="co-run" value="${v}" data-co="runout" ${s.runout === v ? "checked" : ""}><span class="co-radio"></span><span class="co-opt-t"><b>${title}</b><small>${body}</small>${s.runout === v ? extra : ""}</span></label>`;
    const months = paygUse() ? topupCredits() / paygUse() : 0;
    return `<section class="co-step co-narrow">
      <span class="eyebrow">Step 3 of 4</span><h1>Top up credits</h1>
      <p class="co-lede">Pay as you go has no monthly fee. ${esc(s.name || "The client")} tops up, and Barry uses credits as the work happens.</p>
      <div class="co-topup">
        <div class="co-topup-h"><b>Top up by</b><span>${$$m(G.perCredit)} = 1 credit</span></div>
        <label class="co-topup-in"><span class="co-cur">USD</span><span class="co-amt">$<input type="number" min="${G.min}" step="10" data-cf="topup" value="${esc(s.topup)}" aria-label="Top up amount in dollars"></span></label>
        <div class="co-topup-pre">${G.presets.map((a) => `<button type="button" class="${+s.topup === a ? "on" : ""}" data-co="topamt" data-v="${a}">${$$m(a, 0)}</button>`).join("")}</div>
        <div class="co-topup-bal"><div><span>Balance now</span><b>0 credits</b></div><div><span>After top up</span><b id="co-after">${num(topupCredits())} credits</b></div></div>
        <p class="co-fine" id="co-last">${months ? `About ${months >= 2 ? num(months) + " months" : months >= 1 ? "a month" : num(months * 30) + " days"} of monitoring for ${num(seats())} employees, before calls, reports and agents.` : ""}</p>
      </div>
      <h2>When the balance runs low</h2>
      <div class="co-opts">
        ${opt("auto", "Top up automatically", "Add credits on the card on file when the balance gets low.",
          `<span class="co-inline">When it drops below <select data-cf="autoBelow">${[500, 1000, 2000, 5000, 10000].map((n) => `<option value="${n}" ${+s.autoBelow === n ? "selected" : ""}>${num(n)} credits</option>`).join("")}</select> add <select data-cf="autoAmount">${G.presets.map((a) => `<option value="${a}" ${+s.autoAmount === a ? "selected" : ""}>${$$m(a, 0)}</option>`).join("")}</select>, up to <select data-cf="autoMax">${[1, 2, 3, 5, 10].map((n) => `<option ${+s.autoMax === n ? "selected" : ""}>${n}</option>`).join("")}</select> times a month</span>`)}
        ${opt("pause", "Pause and tell the admin", "Barry stops extra work until someone tops up. Monitor keeps collecting.")}
      </div>
      <h2>Limit per employee</h2>
      <div class="co-row"><select data-cf="memberCap">${[[0, "No limit, everyone shares the balance"], [25, "25 credits a month"], [50, "50 credits a month"], [100, "100 credits a month"], [250, "250 credits a month"]].map(([v, l]) => `<option value="${v}" ${+s.memberCap === v ? "selected" : ""}>${l}</option>`).join("")}</select>
        <small>Admins get an alert when the balance drops below the top-up point.</small></div>
      <p class="co-fine">Calls with Barry use ${P.call.credits} credits a minute: ElevenLabs' ${$$m(P.call.elevenlabs)} a minute plus the AI model, plus 50%. Sales tax or VAT may be added to each top-up.</p>
    </section>`;
  }

  function stepCredits() {
    if (isPayg()) return stepTopup();
    const q = Math.round(pool() / 0.35), mins = Math.round(pool() / 0.6);
    const opt = (v, title, body, extra = "") => `<label class="co-opt${s.runout === v ? " on" : ""}"><input type="radio" name="co-run" value="${v}" data-co="runout" ${s.runout === v ? "checked" : ""}><span class="co-radio"></span><span class="co-opt-t"><b>${title}</b><small>${body}</small>${s.runout === v ? extra : ""}</span></label>`;
    return `<section class="co-step co-narrow">
      <span class="eyebrow">Step 3 of 4</span><h1>Credits and limits</h1>
      <div class="co-poolcard">${orb(plan().tone, 46, true, "pool")}<div><b>${num(pool())} credits every month</b><span>${num(s.credits[s.plan])} per employee × ${num(seats())} employees, shared by everyone. That's about ${num(q)} Ember questions, or ${num(mins)} minutes of calls with Barry.${minutes() ? ` Plus ${num(minutes())} call minutes included.` : ""} Unused credits carry over for one month.</span></div></div>
      <h2>When the credits run out</h2>
      <div class="co-opts">
        ${opt("auto", "Top up automatically", `Buy a pack when the pool runs low, at ${$$m(P.topup)} a credit or less.`,
          `<span class="co-inline">Buy <select data-cf="autoPack">${P.packs.map(([n, p], i) => `<option value="${i}" ${+s.autoPack === i ? "selected" : ""}>${num(n)} credits · ${$$m(p, 0)}</option>`).join("")}</select> up to <select data-cf="autoMax">${[1, 2, 3, 5, 10].map((n) => `<option ${+s.autoMax === n ? "selected" : ""}>${n}</option>`).join("")}</select> times a month</span>`)}
        ${opt("bill", "Bill usage at month end", `Credits used above the pool are billed at ${$$m(P.topup)} each.`,
          `<span class="co-inline">Never more than <span class="co-money">$<input type="number" min="0" step="50" data-cf="billCap" value="${esc(s.billCap)}"></span> a month</span>`)}
        ${opt("pause", "Pause and tell the admin", "Barry stops extra work until someone adds credits. Monitor keeps collecting.")}
      </div>
      <h2>Buy extra credits now <small>Optional · bought credits last 12 months</small></h2>
      <div class="co-packs"><button type="button" class="co-packb${s.buyNow < 0 ? " on" : ""}" data-co="pack" data-i="-1"><b>None</b><span>Use the monthly pool</span></button>${P.packs.map(([n, p], i) => `<button type="button" class="co-packb${s.buyNow === i ? " on" : ""}" data-co="pack" data-i="${i}"><b>${num(n)} credits</b><span>${$$m(p, 0)} · ${$$m(p / n)} each</span></button>`).join("")}</div>
      <h2>Limit per employee</h2>
      <div class="co-row"><select data-cf="memberCap">${[[0, "No limit, everyone shares the pool"], [25, "25 credits a month"], [50, "50 credits a month"], [100, "100 credits a month"], [250, "250 credits a month"]].map(([v, l]) => `<option value="${v}" ${+s.memberCap === v ? "selected" : ""}>${l}</option>`).join("")}</select>
        <small>Admins get an alert at 75% and 100% of the pool.</small></div>
    </section>`;
  }

  function stepReview() {
    const p = plan(), pk = packNow(), margin = D.partner && D.partner.margin;
    const row = (l, v) => `<div class="co-rv"><span>${l}</span><b>${v}</b></div>`;
    if (isPayg()) {
      const due = (+s.topup || 0) + shieldPepm() * seats();
      return `<section class="co-step co-narrow">
      <span class="eyebrow">Step 4 of 4</span><h1>Check and create</h1>
      <div class="co-review">
        <div class="co-rv-h">${orb(p.tone, 40, true, "review")}<div><b>${esc(s.name)}</b><span>${num(seats())} employees${s.domain ? " · " + esc(s.domain) : ""}${s.contact ? " · invite goes to " + esc(s.contact) : ""}</span></div></div>
        ${row("Plan", `Pay as you go${s.paygRl ? " with RL" : ""}${s.shield ? " + Barry Shield" : ""}`)}
        ${row("Monthly fee", s.shield ? `${$$m(shieldPepm() * seats())} for Barry Shield` : "None")}
        ${row("First top-up", `${$$m(+s.topup || 0, 0)} · ${num(topupCredits())} credits`)}
        ${row("Monitoring", `${G.perEmployee} credits per employee a month · about ${$$m(paygEst(), 0)}`)}
        ${row("Calls with Barry", `${P.call.credits} credits a minute (${$$m(P.call.price)})`)}
        ${row("When the balance runs low", s.runout === "auto" ? `Below ${num(+s.autoBelow)} credits, add ${$$m(+s.autoAmount, 0)} · up to ${s.autoMax}× a month` : "Pause and tell the admin")}
        ${row("Limit per employee", +s.memberCap ? `${s.memberCap} credits a month` : "None")}
        <div class="co-total"><span>Due today</span><b>${$$m(due)}</b></div>
        <p class="co-fine">Expected after that: about ${$$m(paygEst() + shieldPepm() * seats(), 0)} a month for monitoring${s.shield ? " and Shield" : ""}, plus what people use.</p>
        ${margin && !isClientView() ? `<p class="co-fine po">You pay Barry ${$$m(due * (1 - margin))} of today's charge at your ${esc(D.partner.tier)} discount (${Math.round(margin * 100)}%).</p>` : ""}
      </div></section>`;
    }
    const run = s.runout === "auto" ? `Auto top-up: ${num(P.packs[s.autoPack][0])} credits, up to ${s.autoMax}× a month` : s.runout === "bill" ? `Billed at month end, up to $${num(+s.billCap || 0)}` : "Pause and tell the admin";
    return `<section class="co-step co-narrow">
      <span class="eyebrow">Step 4 of 4</span><h1>Check and create</h1>
      <div class="co-review">
        <div class="co-rv-h">${orb(p.tone, 40, true, "review")}<div><b>${esc(s.name)}</b><span>${num(seats())} employees${s.domain ? " · " + esc(s.domain) : ""}${s.contact ? " · invite goes to " + esc(s.contact) : ""}</span></div></div>
        ${row("Plan", `${esc(p.n)}${s.shield ? " + Barry Shield" : ""} · ${s.yearly ? "yearly" : "monthly"}`)}
        ${row("Credits per employee", `${num(s.credits[p.k])} a month${s.credits[p.k] > p.credits ? ` (${num(p.credits)} included + ${num(s.credits[p.k] - p.credits)})` : ""}`)}
        ${row("Price per employee", `${$$m(pepm() + shieldPepm())} a month`)}
        ${row("Credits shared by everyone", `${num(pool())} a month`)}
        ${minutes() ? row("Call minutes included", `${num(minutes())} a month (${num(p.minutes)} per employee)`) : ""}
        ${row("When credits run out", run)}
        ${row("Limit per employee", +s.memberCap ? `${s.memberCap} credits a month` : "None")}
        ${pk ? row("Extra credits now", `${num(pk[0])} credits · ${$$m(pk[1], 0)} once`) : ""}
        <div class="co-total"><span>${s.yearly ? "Per month, billed yearly" : "Per month"}</span><b>${$$m(monthly())}</b></div>
        ${s.yearly ? `<p class="co-fine">${$$m(monthly() * 12)} a year. Two months free compared with monthly.</p>` : ""}
        ${margin && !isClientView() ? `<p class="co-fine po">You pay Barry ${$$m(monthly() * (1 - margin))} a month at your ${esc(D.partner.tier)} discount (${Math.round(margin * 100)}%). Your margin: ${$$m(monthly() * margin)}.</p>` : ""}
      </div></section>`;
  }

  function done() {
    const p = plan();
    return `<section class="co-step co-narrow co-done">
      <div class="co-done-orb">${orb(p.tone, 96)}</div>
      <h1>${esc(s.name)} is set up</h1>
      <p class="co-lede">${esc(p.n)} for ${num(seats())} employees, with ${isPayg() ? `${num(pool())} credits topped up` : `${num(pool())} credits a month${minutes() ? ` and ${num(minutes())} call minutes` : ""}`}. ${s.contact ? `${esc(s.contact)} gets an invite to finish setting up.` : "Invite their admin from Settings › People."}</p>
      <ol class="co-next"><li><b>Install Barry Monitor</b><span>One silent install from your RMM to every laptop</span></li><li><b>The client's admin signs in</b><span>They see the plan and can add credits any time</span></li><li><b>The Blueprint starts</b><span>Barry shows where the hours go after a few days of data</span></li></ol>
      <div class="co-done-acts"><button type="button" class="btn btn-primary" data-co="open">Open ${esc(s.name)} ${icon("arrow", 15)}</button><button type="button" class="btn" data-co="close">Stay here</button></div>
    </section>`;
  }

  function summary() {
    if (s.step === 0 || s.done) return "";
    const p = plan();
    return `<aside class="co-sum" aria-live="polite">
      <span class="eyebrow">${esc(s.name || "New client")} · ${num(seats())} employees</span>
      <div class="co-sum-plan">${orb(p.tone, 28, true, "sum")}<b>${esc(p.n)}${s.shield ? " + Shield" : ""}</b></div>
      ${isPayg() ? `<div class="co-sum-row"><span>Monthly fee</span><b>${s.shield ? $$m(shieldPepm() * seats()) : "$0"}</b></div>
      <div class="co-sum-row"><span>Top-up</span><b id="co-sum-top">${$$m(+s.topup || 0, 0)}</b></div>
      <div class="co-sum-row"><span>Credits</span><b id="co-sum-cr">${num(pool())}</b></div>
      <div class="co-sum-total"><span>Expected a month</span><b>~${$$m(paygEst() + shieldPepm() * seats(), 0)}</b></div>`
      : `<div class="co-sum-row"><span>Per employee</span><b>${$$m(pepm() + shieldPepm())}</b></div>
      <div class="co-sum-row"><span>Credits each</span><b>${num(s.credits[s.plan])}</b></div>
      <div class="co-sum-row"><span>Credits shared</span><b>${num(pool())}</b></div>
      ${minutes() ? `<div class="co-sum-row"><span>Call minutes</span><b>${num(minutes())}</b></div>` : ""}
      <div class="co-sum-total"><span>${s.yearly ? "A month, billed yearly" : "A month"}</span><b>${$$m(monthly())}</b></div>`}
      ${packNow() && !isPayg() ? `<div class="co-sum-row co-sum-once"><span>Extra credits, once</span><b>${$$m(packNow()[1], 0)}</b></div>` : ""}
    </aside>`;
  }

  function footer() {
    if (s.done) return "";
    const last = s.step === STEPS.length - 1;
    return `<footer class="co-foot">${s.step ? `<button type="button" class="btn" data-co="back">${icon("arrow", 14)} Back</button>` : "<span></span>"}
      <span class="co-foot-msg" id="co-msg"></span>
      <button type="button" class="btn btn-primary" data-co="${last ? "create" : "next"}">${last ? "Create workspace and invite" : "Continue"} ${icon("arrow", 15)}</button></footer>`;
  }

  function paint(keepScroll) {
    const layer = $("#co-layer"); if (!layer) return;
    const body = $(".co-body", layer), y = body ? body.scrollTop : 0;
    const step = s.done ? done() : [stepCompany, stepPlan, stepCredits, stepReview][s.step]();
    const keep = {}; layer.querySelectorAll("[data-orb-key]").forEach((o) => { keep[o.dataset.orbKey] = o; });
    layer.classList.toggle("anim", !keepScroll);
    layer.innerHTML = `${header()}<div class="co-body"><div class="co-grid${s.step && !s.done ? " with-sum" : ""}">${step}${summary()}</div></div>${footer()}`;
    adopt(layer, keep);
    if (keepScroll) $(".co-body", layer).scrollTop = y;
    const f = layer.querySelector("[autofocus]"); if (f && !keepScroll) setTimeout(() => f.focus(), 40);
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
  // Typing in a field only refreshes the numbers that depend on it, so the cursor stays put.
  function refreshSums() {
    const sum = $(".co-sum"); if (sum) { const keep = {}; sum.querySelectorAll("[data-orb-key]").forEach((o) => { keep[o.dataset.orbKey] = o; }); sum.outerHTML = summary(); const n = $(".co-sum"); if (n) adopt(n, keep); }
    const after = $("#co-after"); if (after) after.textContent = `${num(topupCredits())} credits`;
    document.querySelectorAll("[data-co=topamt]").forEach((b) => b.classList.toggle("on", +b.dataset.v === +s.topup));
    const size = $("#co-size"); if (size) size.textContent = `That's ${seats() <= 50 ? "a small team" : seats() <= 250 ? "a mid-size company" : "a large company"}. Minimum ${P.minSeats}.`;
  }

  function check() {
    if (s.step === 0) {
      if (!s.name.trim()) return "Add the company name";
      if (!(+s.seats >= P.minSeats)) return `At least ${P.minSeats} employees`;
      if (s.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.email)) return "That contact email doesn't look right";
    }
    if (s.step === 2 && isPayg() && !(+s.topup >= G.min)) return `Top up at least ${$$m(G.min, 0)}`;
    return "";
  }

  function create() {
    const base = s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "client";
    let id = base, n = 2; while (D.clients.some((c) => c.id === id)) id = `${base}-${n++}`;
    const p = plan(), words = s.name.trim().split(/\s+/);
    const client = { id, name: s.name.trim(), initials: (words.length > 1 ? words[0][0] + words[1][0] : s.name.trim().slice(0, 2)).toUpperCase(),
      seats: seats(), products: p.products.concat(isPayg() && s.paygRl ? ["r"] : [], s.shield ? ["s"] : []), hours: 0, alerts: 0, agents: 0, health: "ok",
      stage: "Onboarding · invite sent", qbr: "Kick-off this week", credits: pool(), cap: s.runout === "bill" ? Math.round((+s.billCap || 0) / P.topup) : pool(),
      plan: isPayg() ? { k: "payg", n: G.n, rl: s.paygRl, shield: s.shield, topup: +s.topup || 0, credits: topupCredits(), perCredit: G.perCredit, monitorCredits: G.perEmployee,
        runout: s.runout, autoBelow: +s.autoBelow, autoAmount: +s.autoAmount, autoMax: +s.autoMax, memberCap: +s.memberCap || 0 } :
      { k: p.k, n: p.n, creditsPerEmployee: s.credits[p.k], callMinutes: minutes(), perEmployee: pepm() + shieldPepm(), yearly: s.yearly, shield: s.shield,
        runout: s.runout, autoPack: P.packs[s.autoPack][0], autoMax: +s.autoMax, billCap: +s.billCap || 0, memberCap: +s.memberCap || 0, boughtNow: packNow() ? packNow()[0] : 0 },
      domain: s.domain.trim(), contact: s.contact.trim(), contactEmail: s.email.trim(), created: "today" };
    D.clients.push(client);
    saved.push(client);
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private mode: the client lives for this visit only */ }
    s.newId = id; s.done = true; paint();
  }

  /* ── Open and close ── */
  function open() {
    if ($("#co-layer")) return;
    s = fresh();
    document.body.insertAdjacentHTML("beforeend", `<div class="co-layer" id="co-layer" role="dialog" aria-modal="true" aria-label="Add a client"></div>`);
    document.body.classList.add("co-open");
    paint();
  }
  function close() {
    const layer = $("#co-layer"); if (!layer) return;
    layer.classList.add("closing"); document.body.classList.remove("co-open");
    setTimeout(() => layer.remove(), 260);
    if (s && s.done && window.BARRY_APP && window.BARRY_APP.toast) window.BARRY_APP.toast(`${s.name} added to your clients`);
    s = null;
  }

  document.addEventListener("click", (ev) => {
    const opener = ev.target.closest("[data-onboard]");
    if (opener) { ev.preventDefault(); ev.stopPropagation(); open(); return; }
    const layer = $("#co-layer"); if (!layer || !s) return;
    if (s.menu && !ev.target.closest(".co-dd")) { s.menu = null; paint(true); if (!ev.target.closest("[data-co]")) return; }
    const el = ev.target.closest("[data-co]"); if (!el || !layer.contains(el)) return;
    const k = el.dataset.co;
    if (k === "close") return close();
    if (k === "open") { const id = s.newId; close(); if (window.BARRY_WS) window.BARRY_WS.switchTo(id, "#/home"); return; }
    if (k === "next") { const m = check(); if (m) { const msg = $("#co-msg"); if (msg) { msg.textContent = m; msg.classList.add("bad"); } return; } s.step++; s.menu = null; paint(); $(".co-body").scrollTop = 0; return; }
    if (k === "back") { s.step = Math.max(0, s.step - 1); s.menu = null; paint(); return; }
    if (k === "goto") { const i = +el.dataset.i; if (i <= s.step) { s.step = i; paint(); } return; }
    if (k === "create") return create();
    if (k === "yearly") { s.yearly = el.dataset.v === "1"; return paint(true); }
    if (k === "menu") { ev.stopPropagation(); s.menu = s.menu === el.dataset.k ? null : el.dataset.k; s.plan = el.dataset.k; return paint(true); }
    if (k === "credits") { s.credits[el.dataset.k] = +el.dataset.c; s.plan = el.dataset.k; s.menu = null; return paint(true); }
    if (k === "plan") { if (ev.target.closest(".co-dd, .co-payg-rl")) return; s.plan = el.dataset.k; if (s.plan === "payg" && s.runout === "bill") s.runout = "auto"; return paint(true); }
    if (k === "pack") { s.buyNow = +el.dataset.i; return paint(true); }
    if (k === "topamt") { s.topup = +el.dataset.v; return paint(true); }
  });
  document.addEventListener("change", (ev) => {
    if (!s || !ev.target.closest("#co-layer")) return;
    const t = ev.target;
    if (t.dataset.co === "shield") { s.shield = t.checked; return paint(true); }
    if (t.dataset.co === "paygrl") { s.paygRl = t.checked; s.plan = "payg"; if (s.runout === "bill") s.runout = "auto"; return paint(true); }
    if (t.dataset.co === "runout") { s.runout = t.value; return paint(true); }
    if (t.dataset.cf && t.tagName === "SELECT") { s[t.dataset.cf] = t.value; return paint(true); }
  });
  document.addEventListener("input", (ev) => {
    if (!s || !ev.target.closest("#co-layer")) return;
    const t = ev.target; if (!t.dataset.cf || t.tagName === "SELECT") return;
    s[t.dataset.cf] = t.value;
    const msg = $("#co-msg"); if (msg) { msg.textContent = ""; msg.classList.remove("bad"); }
    refreshSums();
  });
  document.addEventListener("keydown", (ev) => {
    if (!s) return;
    if (ev.key === "Escape") { if (s.menu) { s.menu = null; paint(true); } else close(); }
    if (ev.key === "Enter" && ev.target.matches && ev.target.matches("#co-layer input") && s.step === 0) { ev.preventDefault(); const b = $('[data-co="next"]'); if (b) b.click(); }
  });

  // A direct link: dashboard.html#/onboard opens the flow over the client list.
  function fromLink() {
    if (!/^#\/onboard\b/.test(location.hash)) return;
    history.replaceState(null, "", location.pathname + location.search + "#/partner");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    open();
  }
  window.addEventListener("hashchange", fromLink);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fromLink); else setTimeout(fromLink, 0);

  window.BARRY_ONBOARD = { open, close };
})();
