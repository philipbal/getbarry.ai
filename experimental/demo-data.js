/* Demo data on/off, per section: for designing the empty screens.
 *
 * A "Demo data" switch sits at the top right of the working area. Turning it off for a section (Home, Reports,
 * Knowledge Base, …) shows that section the way a brand-new workspace sees it, with nothing in it yet. Each
 * section remembers its own setting on this device (localStorage barry.demo.off.v1).
 *
 * How a section is shown without data:
 *   · Blueprint, Process Intelligence, Simulation, Agents and Forecast show their own "not built yet" screens.
 *   · Every other section is drawn against an emptied copy of the demo data (lists empty, numbers 0). The real
 *     data is put straight back afterwards, so nothing is lost or saved.
 *   · A section that can't draw itself with no data shows a plain placeholder that says so: a screen to design.
 * The company, the signed-in user, the partner and the price list are kept, so the shell still reads right.
 * Some figures come from their own stores (tasks, reports, people in a workspace) and may still show; the switch
 * covers what each section reads from the demo data.
 */
(function () {
  "use strict";
  const D = window.BARRY;
  if (!D) return;
  const KEY = "barry.demo.off.v1";
  // Kept with demo data off: who and what the workspace is, plans and settings, not its activity.
  const KEEP = new Set(["org", "user", "partner", "partnerUser", "clientUser", "pricing", "clients", "mcp", "stages", "packages", "feedTemplates", "fileContents", "uploadSample"]);
  const BUILT = { blueprint: "bpGenerated", process: "piGenerated", environments: "envGenerated", agents: "agGenerated", forecast: "agGenerated" };
  const NAMES = { people: "People", reports: "Reports", tasks: "Tasks", settings: "Settings", plan: "Billing", billing: "Partner pricing" };

  const offSet = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch { return new Set(); } };
  const isOff = (k) => offSet().has(k);
  const setOff = (k, off) => { const s = offSet(); if (off) s.add(k); else s.delete(k); try { localStorage.setItem(KEY, JSON.stringify([...s])); } catch { /* private mode */ } };
  const pageKey = () => (location.hash.replace(/^#\/?/, "").split("/")[0] || "home");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // An empty copy: lists become empty, numbers 0, text and flags kept so labels still read. Top-level keys in
  // `keep` are left as they are (who the company is).
  function blank(v, keep, depth = 0) {
    if (Array.isArray(v)) return [];
    if (v && typeof v === "object" && depth < 6) {
      const o = {};
      Object.keys(v).forEach((k) => { o[k] = depth === 0 && keep && keep.includes(k) ? v[k] : blank(v[k], null, depth + 1); });
      return o;
    }
    return typeof v === "number" ? 0 : v;
  }
  const api = { isOff: null, setOff: null, blank: (v, keep) => blank(v, keep), blanking: false };
  // Draw a section against empty data, then put the real data back whatever happens.
  function withoutData(key, draw) {
    const saved = {};
    Object.keys(D).forEach((k) => { if (!KEEP.has(k) || (key === "partner" && k === "clients")) { saved[k] = D[k]; D[k] = blank(D[k]); } });
    api.blanking = true; // workspace.js reads its own store through ws() and dataset(): they hand back empty copies too
    try { return draw(); } finally { api.blanking = false; Object.keys(saved).forEach((k) => { D[k] = saved[k]; }); }
  }

  let ctx = null;
  const title = (k) => (ctx && ctx.TITLES && ctx.TITLES[k]) || NAMES[k] || k.charAt(0).toUpperCase() + k.slice(1);
  const banner = (k) => `<div class="demo-off-note"><b>Demo data is off</b> for ${esc(title(k))}. This is what a new workspace sees before any data arrives. <button type="button" data-demo-toggle>Show demo data</button></div>`;
  const withBanner = (html, k) => (html.includes('<div class="page') ? html.replace(/<div class="page([^"]*)"([^>]*)>/, (m) => `${m}${banner(k)}`) : banner(k) + html);
  const placeholder = (k) => `${ctx.topbar([["Home", "#/home"], [title(k)]])}
    <div class="page">${banner(k)}
      <div class="page-head"><div><h1>${esc(title(k))}</h1><p>Nothing here yet.</p></div></div>
      <div class="card demo-empty"><b>No empty state designed yet</b><p>${esc(title(k))} can't draw itself without data, so this placeholder stands in. Design what a new workspace should see here.</p></div>
    </div>`;

  function render(k, orig, args) {
    if (!isOff(k)) return orig(...args);
    let html;
    try {
      if (BUILT[k] && ctx.state) {
        // Sections that are built in steps already have a designed empty screen: show it.
        const f = BUILT[k], was = ctx.state[f];
        ctx.state[f] = false;
        try { html = orig(...args); } finally { ctx.state[f] = was; }
      } else html = withoutData(k, () => orig(...args));
    } catch (err) {
      console.info(`Demo data off: ${k} has no empty state and threw (${err.message}); showing a placeholder.`);
      return placeholder(k);
    }
    return withBanner(html, k);
  }

  // The switch at the top right of the working area. It follows the section on screen.
  const sw = document.createElement("button");
  sw.type = "button"; sw.className = "demo-switch"; sw.setAttribute("role", "switch"); sw.setAttribute("data-demo-toggle", "");
  sw.innerHTML = '<span>Demo data</span><i aria-hidden="true"></i>';
  const paint = () => { const on = !isOff(pageKey()); sw.setAttribute("aria-checked", String(on)); sw.classList.toggle("on", on); sw.title = `${on ? "Hide" : "Show"} demo data on ${title(pageKey())}`; };
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest && ev.target.closest("[data-demo-toggle]"); if (!el || !ctx) return;
    const k = pageKey(); setOff(k, !isOff(k)); paint(); ctx.route();
  });
  window.addEventListener("hashchange", () => setTimeout(paint, 0));

  (window.BARRY_EXT = window.BARRY_EXT || []).push((c) => {
    ctx = c;
    Object.keys(c.pages).forEach((k) => { const orig = c.pages[k]; if (typeof orig === "function") c.pages[k] = (...a) => render(k, orig, a); });
    document.body.appendChild(sw); paint();
  });
  Object.assign(api, { isOff, setOff });
  window.BARRY_DEMO = api;
})();
