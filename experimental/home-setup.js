/* Home › the workspace cards: Barry Monitor rollout, AI usage this month, the teams people picked in the
 * Barry app, and the admins invited in onboarding. Every card follows one pattern: a label, one number,
 * one bar where it helps, one short line. app.js lays them out (window.BARRY_SETUP.parts()).
 *
 * Reads the plan and usage from plan.js (window.BARRY_BILLING) so Home and Billing always agree.
 * Team sizes under 10 are not shown: Barry only reports on groups of 10 or more. Demonstration only.
 */
(function () {
  "use strict";
  const D = window.BARRY, P = window.BARRY_PLANS;
  if (!D || !P) return;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Math.round(n).toLocaleString("en-US");
  const money = P.money;
  const icon = (n, s) => (window.BARRY_ICONS ? window.BARRY_ICONS.icon(n, s) : "");
  const MIN_GROUP = 10;
  const pct = (a, b) => Math.max(0, Math.min(100, (a / Math.max(1, b)) * 100)).toFixed(1);

  // One card: label, value, optional bar, one line underneath.
  function card({ href, k, v, unit, bar, tone, s, dot }) {
    return `<a class="hx-card" href="${href}">
      <span class="hx-k">${dot ? '<i class="hx-dot"></i>' : ""}${esc(k)}<span class="hx-go">${icon("arrow", 13)}</span></span>
      <b class="hx-v">${v}${unit ? `<small>${unit}</small>` : ""}</b>
      ${bar != null ? `<span class="hx-bar${tone ? " " + tone : ""}"><i style="--w:${bar}%"></i></span>` : ""}
      <small class="hx-s">${s}</small></a>`;
  }

  // The teams people picked in the Barry app, as a share of the laptops collecting.
  function teams(live) {
    const by = new Map();
    (D.employees || []).forEach((e) => { const t = e.dept || ""; if (t) by.set(t, (by.get(t) || 0) + 1); });
    const sample = [...by.values()].reduce((a, b) => a + b, 0) || 1;
    const names = (D.departments && D.departments.length ? D.departments : [...by.keys()]);
    return names.map((t) => ({ t, n: Math.round(((by.get(t) || 0) / sample) * live) })).sort((a, b) => b.n - a.n);
  }

  function parts() {
    const B = window.BARRY_BILLING; if (!B) return {};
    const c = B.client(), pl = B.planNow(), n = B.seats(), u = B.usage();
    const has = (k) => c.products.includes(k);
    const seats = D.org.seats || n, live = Math.min(seats, D.org.seatsLive != null ? D.org.seatsLive : 0);
    const out = {};

    if (has("m")) out.monitor = card({ href: "#/rollout/pending", k: "Barry Monitor", v: num(live), unit: ` of ${num(seats)} laptops`, bar: pct(live, seats),
      s: live >= seats ? "Collecting on every laptop" : live ? `${num(seats - live)} still to roll out` : "Roll out the Barry app to start" });

    if (pl.k === "shield") out.usage = card({ href: "#/plan", k: "This month", v: money(pl.q.total, 0), s: `Barry Shield for ${num(n)} seats` });
    else if (pl.byok) out.usage = card({ href: "#/plan", k: "AI usage", v: "Your keys", s: "No usage limits · billed by your provider" });
    else {
      const voice = u.freeMin === Infinity ? `${num(u.minutes)} Voice minutes` : `${num(Math.max(0, u.freeMin - u.minutes))} Voice minutes left`;
      out.usage = card({ href: "#/plan", k: "AI usage this month", v: money(u.extraUsed, 0),
        unit: pl.extra ? ` of ${money(pl.cap, 0)}` : " extra (off)", bar: pl.extra ? pct(u.extraUsed, pl.cap) : null,
        tone: pl.extra && u.extraUsed / Math.max(1, pl.cap) > 0.75 ? "warn" : "coral", s: `${voice} · resets ${esc(B.renews())}` });
    }

    if (has("m")) {
      const tl = teams(live), maxN = Math.max(1, ...tl.map((x) => x.n)), show = tl.slice(0, 8);
      out.teams = `<section class="hx-panel" aria-labelledby="hx-teams-h">
        <header class="hx-ph"><h2 id="hx-teams-h">Teams <span>${tl.length}</span></h2><a href="#/settings/people/groups">Groups ${icon("arrow", 13)}</a></header>
        <ul class="hx-teams${show.length > 6 ? " two" : ""}">${show.map((x) => `<li><span class="hx-tn">${esc(x.t)}</span><span class="hx-tb"><i style="--w:${pct(x.n, maxN)}%"></i></span><b>${x.n >= MIN_GROUP ? num(x.n) : "Under 10"}</b></li>`).join("")}</ul>
        <p class="hx-foot">${tl.length > show.length ? `+${tl.length - show.length} more · ` : ""}People pick their team when they first open the Barry app</p>
      </section>`;
    }

    const inv = (c.invites || []).filter((r) => r && r.email);
    if (inv.length) out.invites = `<section class="hx-panel" aria-labelledby="hx-inv-h">
      <header class="hx-ph"><h2 id="hx-inv-h">Invited to manage Barry <span>${inv.length}</span></h2><a href="#/settings/people/invites">Invites ${icon("arrow", 13)}</a></header>
      <ul class="hx-inv">${inv.slice(0, 4).map((r) => `<li><span class="avatar">${esc((r.name || r.email).trim().charAt(0).toUpperCase())}</span><span><b>${esc(r.name || r.email)}</b>${r.name ? `<small>${esc(r.email)}</small>` : ""}</span><em>${esc(r.tier === "analyst" ? "Analyst" : r.tier === "manager" ? "Manager" : "Admin")}</em></li>`).join("")}</ul>
      ${inv.length > 4 ? `<p class="hx-foot">+${inv.length - 4} more</p>` : ""}
    </section>`;
    return out;
  }

  // Kept for anything that still asks for the whole block.
  const html = () => { const p = parts(); return [p.monitor, p.usage, p.teams, p.invites].filter(Boolean).join(""); };
  window.BARRY_SETUP = { parts, html, card };
})();
