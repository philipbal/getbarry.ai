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
      ["agents", "agents.html", "Agents", "Only agents that passed go live."],
      ["app", "home-v2.html#app", "Barry app", "Barry Ember and every leading AI model, in one app."]
    ]],
    ["Foundations", [
      ["ember", "ember.html", "Barry Ember 1.1", "Custom AI trained on your company.", '<em class="n2-new">New</em>'],
      ["models", "ember.html#models", "Every leading model", "Barry Ember, Claude and GPT, side by side."],
      ["shield", "trust.html", "Barry Shield", "Keep company data in approved AI tools."],
      ["mcp", "rl-environments.html#connect", "Connect over MCP", "Your company inside Claude, ChatGPT and Cursor."]
    ]]
  ];
  const LEARN = [
    ["how", "how-it-works.html", "How it works", "From real work to proven agents, step by step."],
    ["resources", "resources.html", "Resources", "Guides, field notes and the AI adoption playbook."],
    ["dashboard", "dashboard.html", "Live dashboard", "Click through every step with demo data."],
    ["trust", "trust.html", "Trust center", "What Barry records, and what it never does."],
    ["partners", "partners.html", "For IT partners", "Resell Barry to your clients."]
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
            <a class="n2-feature" href="dashboard.html"><img src="assets/img/dashboard.jpg" alt=""><span class="n2-h">Live dashboard</span><b>See every step with demo data.</b><span>No sign-up →</span></a>
          </div></div>
        <div class="n2-dd"><button type="button" class="n2-btn" aria-expanded="false">Learn <span class="n2-car" aria-hidden="true"></span></button>
          <div class="n2-panel n2-learn"><div class="n2-col">${LEARN.map(item).join("")}</div></div></div>
        <a class="n2-btn${page === "trust" ? " on" : ""}" href="trust.html">Security</a>
        <a class="n2-btn" href="packages.html">Pricing</a>
      </nav>
      <div class="n2-cta"><a class="n2-quiet" href="dashboard.html">Log in</a><a class="pill pill-line" href="demo.html">Talk to us</a><a class="pill pill-dark" href="demo.html">Get started</a></div>
      <button class="n2-burger" type="button" aria-label="Open menu" aria-expanded="false"><span></span><span></span></button>
    </div>`;
  document.body.prepend(header);
  document.body.classList.add("has-n2");

  const dds = [...header.querySelectorAll(".n2-dd")];
  const close = (except) => dds.forEach((d) => { if (d !== except) { d.classList.remove("open"); d.querySelector(".n2-btn").setAttribute("aria-expanded", "false"); } });
  const hover = matchMedia("(hover: hover) and (min-width: 981px)");
  dds.forEach((d) => {
    const b = d.querySelector(".n2-btn");
    let t;
    const set = (open) => { close(open ? d : null); d.classList.toggle("open", open); b.setAttribute("aria-expanded", String(open)); };
    b.addEventListener("click", () => set(!d.classList.contains("open")));
    d.addEventListener("mouseenter", () => { if (hover.matches) { clearTimeout(t); set(true); } });
    d.addEventListener("mouseleave", () => { if (hover.matches) t = setTimeout(() => set(false), 160); });
  });
  document.addEventListener("click", (e) => { if (!header.contains(e.target)) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { close(); header.classList.remove("open"); } });
  const burger = header.querySelector(".n2-burger");
  burger.addEventListener("click", () => { const o = !header.classList.contains("open"); header.classList.toggle("open", o); burger.setAttribute("aria-expanded", String(o)); });
  const onScroll = () => header.classList.toggle("solid", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
})();
