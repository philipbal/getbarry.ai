/* Barry price list: the one source for the website (pricing.js) and the dashboard (billing.js).
   Model: pick a size, add packages at a set monthly price, and use credits for usage.
   - Each package has one monthly price per company size. Intelligence is required.
   - Intelligence includes credits every month. Included credits reset at renewal.
   - AI Automation is a flat $5,000 a month at any size, with no included credits: its usage is paid in credits on top.
   - Credits pay for usage only: MCP prompts, builds, simulations and agent actions.
     One credit is $0.10, with no volume tiers. Bought credits never expire.
   - Above 250 seats (Enterprise), each package costs the Business price for every 250 seats. */
window.BARRY_PRICES = (() => {
  const cur = "$";
  const credit = 0.10;
  const sizes = [
    { k: "team", n: "Team", max: 50, d: "Up to 50 seats" },
    { k: "business", n: "Business", max: 250, d: "Up to 250 seats" },
    { k: "enterprise", n: "Enterprise", max: Infinity, d: "Over 250 seats" }
  ];
  const packages = [
    { k: "intelligence", n: "Intelligence", base: true, price: { team: 500, business: 1250 }, credits: { team: 3000, business: 10000 } },
    { k: "analytics", n: "Analytics", price: { team: 250, business: 600 }, credits: { team: 0, business: 0 } },
    { k: "security", n: "Security", price: { team: 350, business: 900 }, credits: { team: 0, business: 0 } },
    { k: "automation", n: "AI Automation", price: { team: 5000, business: 5000 }, credits: { team: 0, business: 0 }, flat: true }
  ];
  const sizeFor = (seats) => sizes.find((s) => seats <= s.max);
  // Enterprise pays the Business price for every block of 250 seats. Flat packages do not scale.
  const blocks = (seats) => (seats <= 250 ? 1 : Math.ceil(seats / 250));
  const band = (seats) => { const s = sizeFor(seats); return s.k === "enterprise" ? "business" : s.k; };
  const pkg = (k) => packages.find((p) => p.k === k);
  const priceOf = (k, seats) => { const p = pkg(k); return p.price[band(seats)] * (p.flat ? 1 : blocks(seats)); };
  const creditsOf = (k, seats) => { const p = pkg(k); return p.credits[band(seats)] * (p.flat ? 1 : blocks(seats)); };
  const money = (n, dp) => cur + n.toLocaleString("en-US", { minimumFractionDigits: dp || 0, maximumFractionDigits: dp || 0 });
  return {
    cur, credit, sizes, packages, sizeFor, blocks, band, pkg, priceOf, creditsOf, money,
    perDollar: Math.round(1 / credit), // credits for each dollar
    buyOnce: [10, 100, 500, 1000], minBuy: 10,
    // What common actions cost, in credits (kept in step with billing.js RATES).
    examples: [["MCP prompt", 1], ["Map a new process", 60], ["Build an RL environment", 2000], ["Build an agent", 1000]],
    // Each RL environment and each agent has a build cost, charged once when Barry builds it.
    builds: { environment: 2000, agent: 1000 }
  };
})();

/* Barry plans, per employee per month (decided 11 Dec 2026). Lovable-style: each plan includes credits
   for every employee, pooled across the whole company. Admins can add more credits per employee, which
   raises the price per employee. Every plan can also buy credit packs, auto top up, or be billed at
   month end for usage above the pool, within limits.
   One credit costs the same as a Lovable credit ($0.25). Usage is priced at our cost + 50%.
   Used by onboarding.js. The older price list above still drives billing.js until that page moves over. */
window.BARRY_PLANS = (() => {
  const credit = 0.25, topup = 0.30, yearly = 10 / 12; // yearly: 2 months free
  // Calls with Barry: priced at what ElevenLabs charges us ($0.08 a minute) plus the AI model (about $0.02),
  // plus 50%. That is $0.15 a minute, or 0.6 credits. Monitor Plus (and RL, which includes it) comes with
  // call minutes per employee, pooled; minutes above that, and calls on other plans, use credits.
  const call = { cost: 0.10, price: 0.15, credits: 0.6, elevenlabs: 0.08 };
  const plans = [
    { k: "monitor", n: "Monitor", tone: "sky", price: 9.99, credits: 20, minutes: 0, opts: [20, 30, 40, 60, 80, 120], products: ["m"],
      d: "Find the work AI can take, and what it is worth.",
      head: "Everything to see how work gets done:",
      feats: ["Blueprint: where the hours go, by team and app", "Process Intelligence: every process mapped from real work", "Knowledge Base and Tasks", "Reports, and Barry Ember chat", "Unlimited admins"] },
    { k: "plus", n: "Monitor Plus", tone: "barry", price: 14.99, credits: 40, minutes: 5, opts: [40, 60, 80, 120, 160, 240], products: ["m"], popular: true,
      d: "For teams that use Barry every day.",
      head: "Everything in Monitor, plus:",
      feats: ["Voice calls with Barry for tasks, minutes included", "Blueprint updated every day", "Scheduled reports by email", "Credit limits per member and team", "SSO and priority support"] },
    { k: "rl", n: "RL", tone: "violet", price: 34.99, credits: 120, minutes: 10, opts: [120, 160, 200, 300, 400, 600], products: ["m", "r"],
      d: "Prove agents on a safe copy of your work, then run them.",
      head: "Everything in Monitor Plus, plus:",
      feats: ["A simulation of each process", "Agents that practise until they match your best people", "Forecast of the hours agents take", "Go-live plan with approvals", "Agents at work, with every action logged"] }
  ];
  // Pay as you go: no monthly fee. The client tops up, and Barry takes credits as they are used,
  // including a monthly charge for each monitored laptop. Credits cost the top-up price.
  const payg = { k: "payg", n: "Pay as you go", tone: "sea", perCredit: 0.30, perEmployee: 20, products: ["m"], presets: [100, 500, 1000, 5000], min: 50,
    d: "No monthly fee. Top up, and Barry uses credits as you go.",
    feats: ["Everything in Monitor", "Each monitored laptop uses 20 credits a month", "Calls with Barry at 0.6 credits a minute", "Top up any amount from $50", "Auto top-up when the balance runs low", "Add RL any time"] };
  const addons = [{ k: "shield", n: "Barry Shield", price: 3.99, products: ["s"], d: "Protect how people use AI: company data going into AI tools, AI apps with access, your AI policy." }];
  const packs = [[500, 150], [2000, 580], [5000, 1400], [10000, 2700]];
  const plan = (k) => plans.find((p) => p.k === k);
  // More credits per employee: $0.25 each, and each step up the list saves 2% more on the extra credits.
  const saveFor = (k, credits) => { const i = plan(k).opts.indexOf(credits); return i > 1 ? (i - 1) * 0.02 : 0; };
  const round = (n) => Math.round(n * 100) / 100;
  function perEmployee(k, credits, isYearly) {
    const p = plan(k), extra = Math.max(0, credits - p.credits);
    const monthly = p.price + extra * credit * (1 - saveFor(k, credits));
    return round(isYearly ? monthly * yearly : monthly);
  }
  // Features by plan. Monitor and pay as you go get Monitor's features; Monitor Plus and RL add these.
  const FEATURES = {
    calls: { n: "Voice calls with Barry", plans: ["plus", "rl"] },
    scheduledReports: { n: "Scheduled reports", plans: ["plus", "rl"] },
    sso: { n: "SSO sign-in", plans: ["plus", "rl"] },
    memberLimits: { n: "Credit limits per member", plans: ["plus", "rl"] }
  };
  const planHas = (k, f) => !FEATURES[f] || FEATURES[f].plans.includes(k);
  // The services a plan switches on: m = Monitor, r = RL, s = Shield.
  const productsFor = (k, o = {}) => (k === "shield" ? ["s"] : ["m"].concat(k === "rl" || (k === "payg" && o.rl) ? ["r"] : [], o.shield ? ["s"] : []));
  const money = (n, dp = 2) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp });
  return { FEATURES, planHas, productsFor, credit, topup, yearly, call, plans, payg, addons, packs, plan, saveFor, perEmployee, money, minSeats: 5 };
})();
