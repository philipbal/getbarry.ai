/* Page flow: scroll past the bottom of a page and Barry moves on to the next tab in the sidebar.
 *
 * At the bottom of each page a "Next" card names the tab below the current one. Keep scrolling
 * (wheel, trackpad or touch) and the ring around its orb fills; when it is full the page slides
 * up and away and the next one slides in. Scrolling back up, or pausing, lets the ring drain.
 * Locked steps and hidden links are skipped, so "next" is always a page you can open.
 */
(function () {
  "use strict";
  if (window.BARRY_FLOW) return;

  const NEED = 875;           // how far to keep scrolling (px of wheel delta) before moving on
  const STEP = 90;            // cap per wheel event, so one big mouse-wheel notch can't jump a page
  const COOLDOWN = 1100;      // ignore scrolling right after arriving, so trackpad momentum doesn't skip pages
  const reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let pull = 0, last = 0, decay = 0, arrived = 0, going = false, enterNext = false, touchY = null;

  /* The sidebar links in order, without locked steps or links hidden in this view. */
  function tabs() {
    return [...document.querySelectorAll("#sidebar .nav a[data-nav]")]
      .filter((a) => a.getAttribute("aria-disabled") !== "true" && a.offsetParent !== null)
      .map((a) => ({ href: a.dataset.nav, name: (a.querySelector("span") || a).textContent.trim() }));
  }
  function nextTab() {
    const list = tabs(), h = location.hash || "#/home";
    let i = list.findIndex((t) => t.href === h);
    if (i < 0) i = list.findIndex((t) => h.startsWith(t.href + "/"));
    if (i < 0 && (h === "#/" || h === "#")) i = list.findIndex((t) => t.href === "#/home");
    return i >= 0 && i < list.length - 1 ? list[i + 1] : null;
  }

  const R = 23, C = 2 * Math.PI * R;
  function card() {
    const n = nextTab(); if (!n) return "";
    return `<div class="pf-next" id="pf-next" aria-hidden="true">
      <span class="pf-hint">Keep scrolling</span>
      <a class="pf-card" href="${esc(n.href)}" tabindex="-1">
        <span class="pf-orb"><svg viewBox="0 0 54 54" aria-hidden="true"><circle class="pf-track" cx="27" cy="27" r="${R}"/><circle class="pf-fill" cx="27" cy="27" r="${R}" style="stroke-dasharray:${C};stroke-dashoffset:${C}"/></svg>
          <span class="barry-orb" data-orb data-orb-state="live"></span></span>
        <span class="pf-t"><small>Next</small><b>${esc(n.name)}</b></span>
        <svg class="pf-down" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4v12M5 11l5 5 5-5"/></svg>
      </a></div>`;
  }

  function paint() {
    const el = $("#pf-next"); if (!el) return;
    const f = Math.min(1, pull / NEED);
    el.style.setProperty("--pf", f.toFixed(3));
    el.classList.toggle("pulling", f > 0.02);
    const ring = $(".pf-fill", el); if (ring) ring.style.strokeDashoffset = String(C * (1 - f));
    const o = $(".barry-orb", el); if (o) o.dataset.orbState = f > 0.35 ? "thinking" : "live";
  }

  const atBottom = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  // Scrolling inside a panel, a menu or any box that can still scroll doesn't count.
  function innerScroll(t) {
    if (t.closest && t.closest("#ember-panel, .ember-dock, .modal, [role='dialog'], .wsm, .acct-menu")) return true;
    for (let el = t; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      const oy = getComputedStyle(el).overflowY;
      if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + el.scrollTop + 1) return true;
    }
    return false;
  }

  function push(dy, target) {
    if (going || Date.now() - arrived < COOLDOWN) return;
    if (!$("#pf-next")) return;
    if (dy < 0) { pull = Math.max(0, pull + dy * 2); paint(); return; }
    if (!atBottom() || innerScroll(target)) { if (pull) { pull = 0; paint(); } return; }
    pull += Math.min(dy, STEP); last = Date.now(); paint();
    if (pull >= NEED) go();
    else { clearTimeout(decay); decay = setTimeout(drain, 260); }
  }
  // Let go before the ring is full and it drains away.
  function drain() {
    if (going || Date.now() - last < 240) return;
    pull = Math.max(0, pull - NEED * 0.08); paint();
    if (pull > 0) decay = setTimeout(drain, 16);
  }

  function go() {
    const n = nextTab(); if (!n) return;
    going = true; clearTimeout(decay);
    const el = $("#pf-next"); if (el) el.classList.add("go");
    if (reduced) { location.hash = n.href; return; }
    document.body.classList.add("pf-leaving");
    enterNext = true;
    setTimeout(() => { location.hash = n.href; }, 300);
  }

  window.addEventListener("wheel", (e) => { if (!e.ctrlKey) push(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, e.target); }, { passive: true });
  window.addEventListener("touchstart", (e) => { touchY = e.touches[0].clientY; }, { passive: true });
  window.addEventListener("touchmove", (e) => { if (touchY == null) return; const y = e.touches[0].clientY; push((touchY - y) * 1.4, e.target); touchY = y; }, { passive: true });
  window.addEventListener("touchend", () => { touchY = null; }, { passive: true });

  // After every page change: put the "Next" card at the bottom, and slide the new page in.
  function onRoute() {
    pull = 0; going = false; arrived = Date.now();
    document.body.classList.remove("pf-leaving");
    const main = $("#main"); if (!main) return;
    const old = $("#pf-next"); if (old) old.remove();
    const html = card(); if (html) main.insertAdjacentHTML("beforeend", html);
    if (enterNext && !reduced) {
      enterNext = false;
      main.classList.remove("pf-enter"); void main.offsetWidth; main.classList.add("pf-enter");
      setTimeout(() => main.classList.remove("pf-enter"), 700);
    }
  }
  window.addEventListener("barry:route", onRoute);
  // The first page may already be on screen before this script runs.
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { if (!$("#pf-next")) onRoute(); });
  else if ($("#main") && $("#main").children.length && !$("#pf-next")) onRoute();

  window.BARRY_FLOW = { next: nextTab };
})();
