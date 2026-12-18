/* Barry V2 menu, structured like a product company's site:
   Platform (Find the work · Prove and run · Foundations + a featured card), Learn, then Security and Pricing.
   Used by the V2 pages: home-v2, data-collection, blueprint, process-intelligence, rl-environments, ember. */
(() => {
  const page = document.body.dataset.page || "";
  const item = ([key, href, t, d, extra = ""]) =>
    `<a class="n2-item${key === page ? " on" : ""}" href="${href}"${key === page ? ' aria-current="page"' : ""}><b>${t}${extra}</b><span>${d}</span></a>`;
  const GROUPS = [
    ["Find the work", [
      ["data", "data-collection.html", "Data collection", "Barry Monitor on every laptop. Metadata only."],
      ["blueprint", "blueprint.html", "Blueprint", "Where the hours go and what AI can take."],
      ["process", "process-intelligence.html", "Process Intelligence", "Every process, mapped from real work."]
    ]],
    ["Prove and run", [
      ["environments", "rl-environments.html", "RL environments", "A safe copy of your work for agents to practise on."],
      ["agents", "agents.html", "Agents", "Proven agents your team builds, shares and keeps."],
      ["app", "home-v2.html#app", "Barry app", "Barry Ember and every leading AI model, in one app."]
    ]],
    ["Foundations", [
      ["ember", "ember.html", "Barry Ember 1.1", "Custom AI trained on your company.", '<em class="n2-new">New</em>'],
      ["models", "ember.html#models", "Every leading model", "Barry Ember, Claude and GPT, side by side."],
      ["voice", "voice-agent.html", "Barry Voice Agent", "Your people give your AI the context it can't see.", '<em class="n2-new">New</em>'],
      ["meetings", "meetings.html", "Barry Meetings", "Every meeting, written up and ready to act on.", '<em class="n2-new">New</em>'],
      ["shield", "trust.html", "Barry Shield", "Keep company data in approved AI tools."],
      ["mcp", "rl-environments.html#connect", "Connect over MCP", "Your company inside Claude, ChatGPT and Cursor."]
    ]]
  ];
  const LEARN = [
    ["how", "how-it-works.html", "How it works", "From real work to proven agents, step by step."],
    ["resources", "resources.html", "Resources", "Guides, field notes and the AI adoption playbook."],
    ["dashboard", "dashboard.html", "Live dashboard", "Click through every step with demo data."],
    ["trust", "trust.html", "Trust center", "What Barry records, and what it never does."],
    ["partners", "msp-partners.html", "For MSPs and partners", "Bring AI adoption to every client, with ConnectWise."]
  ];
  const platformOn = GROUPS.some(([, xs]) => xs.some(([k]) => k === page));
  const header = document.createElement("header");
  header.className = "n2";
  header.innerHTML = `<div class="n2-bar">
      <a class="n2-logo" href="home-v2.html" aria-label="Barry home">Barry<i>.</i></a>
      <nav class="n2-links" aria-label="Main">
        <div class="n2-dd"><button type="button" class="n2-btn${platformOn ? " on" : ""}" aria-expanded="false">Platform <span class="n2-car" aria-hidden="true"></span></button>
          <div class="n2-panel n2-platform">
            ${GROUPS.map(([h, xs]) => `<div class="n2-col"><span class="n2-h">${h}</span>${xs.map(item).join("")}</div>`).join("")}
            <a class="n2-feature" href="dashboard.html"><img src="assets/photos/menu-redhead-laptop.webp" alt="" width="1600" height="1067" decoding="async"><span class="n2-h">Live dashboard</span><b>See every step with demo data.</b><span>No sign-up →</span></a>
          </div></div>
        <div class="n2-dd"><button type="button" class="n2-btn" aria-expanded="false">Learn <span class="n2-car" aria-hidden="true"></span></button>
          <div class="n2-panel n2-learn"><div class="n2-col">${LEARN.map(item).join("")}</div></div></div>
        <a class="n2-btn${page === "trust" ? " on" : ""}" href="trust.html">Security</a>
        <a class="n2-btn${page === "pricing" ? " on" : ""}" href="pricing.html">Pricing</a>
      </nav>
      <div class="n2-cta"><a class="n2-quiet" href="dashboard.html">Log in</a><a class="pill pill-line" href="demo.html">Talk to us</a><a class="pill pill-dark" href="dashboard.html#/setup">Get started</a></div>
      <button class="n2-burger" type="button" aria-label="Open menu" aria-expanded="false"><span></span><span></span></button>
    </div>`;
  document.body.prepend(header);
  document.body.classList.add("has-n2");

  /* Dropdowns. One open at a time.
     Mouse: opens on hover (a short delay so passing over doesn't flicker), stays open while the pointer is on the
     button or its panel, closes 220ms after it leaves. Clicking the button with a mouse keeps it open.
     Keyboard and touch: the button toggles. Escape or a click outside closes. Clicking a link closes the menu. */
  const dds = [...header.querySelectorAll(".n2-dd")];
  const fine = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 981px)");
  let current = null, tOpen = 0, tClose = 0;
  const show = (d) => {
    clearTimeout(tOpen); clearTimeout(tClose);
    dds.forEach((x) => { const on = x === d; x.classList.toggle("open", on); x.querySelector(".n2-btn").setAttribute("aria-expanded", String(on)); });
    current = d;
  };
  dds.forEach((d) => {
    const b = d.querySelector(".n2-btn"), panel = d.querySelector(".n2-panel");
    d.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || !fine.matches) return;
      clearTimeout(tClose); clearTimeout(tOpen);
      if (current && current !== d) show(d); else if (!current) tOpen = setTimeout(() => show(d), 70);
    });
    d.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse" || !fine.matches) return;
      clearTimeout(tOpen); clearTimeout(tClose);
      tClose = setTimeout(() => { if (current === d) show(null); }, 220);
    });
    b.addEventListener("click", (e) => {
      const mouse = fine.matches && e.detail > 0; // a real mouse click, not Enter/Space
      if (mouse) return show(d);
      show(current === d ? null : d);
    });
    panel.addEventListener("click", (e) => { if (e.target.closest("a")) { show(null); header.classList.remove("open"); } });
  });
  document.addEventListener("pointerdown", (e) => { if (current && !header.contains(e.target)) show(null); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const was = current; show(null); header.classList.remove("open");
    if (was && was.contains(document.activeElement)) was.querySelector(".n2-btn").focus();
  });
  window.addEventListener("pageshow", () => show(null)); // coming back with the browser's Back button
  const burger = header.querySelector(".n2-burger");
  burger.addEventListener("click", () => { const o = !header.classList.contains("open"); header.classList.toggle("open", o); burger.setAttribute("aria-expanded", String(o)); });
  const onScroll = () => header.classList.toggle("solid", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
})();
