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

/* Barry pricing (decided 14 Dec 2026): Barry Core, Barry Plus and Enterprise, plus add-ons. Prices in EUR,
   excluding VAT. Modelled on Langdock (langdock.com/pricing, langdock.com/models) and, for credits, on Higgsfield
   (each plan includes a monthly amount of credits; everything that uses AI or MCP draws on them).
   - Barry Core, €9.99 per seat a month: headless Barry Monitor on every laptop and your analytics over MCP in
     Claude, ChatGPT or Copilot. No Barry app, no AI models, no AI rollout, no Max seats. A small monthly allowance
     of credits; MCP uses credits.
   - Barry Plus, €29.99 per seat a month: the Barry app and dashboard, advanced monitoring (Blueprint, Process
     Intelligence, Knowledge Base, Tasks), AI models and Barry Ember trained on your company's data. 5x everything:
     5x the credits, 5x the MCP limit, 5x the usage. Max seats (5x a Plus seat) and your own keys (BYOK) are options.
   - Enterprise: custom, from 2,000 seats.
   - Annual billing: 20% off seats.
   - Add-ons for Barry Plus: Barry Voice Agent (minute packs), Barry Meetings (hour packs), RL environments and Agents
     (run packages), the model API. Barry Shield works with any plan.
   - Usage is on top: when a plan's monthly credits run out, usage draws on bought credits at each model's API price.
     Admins see it live in Billing and limit it: automatic top-up below 20% with a monthly top-up limit, a monthly
     spend limit per area, member budgets and alerts. Nothing is unlimited.
   Placeholders that are ours (confirm before treating as final): the included credits per seat, the MCP limits, the
   annual and BYOK discounts, the Max seat price (Langdock's), Voice pack prices, Meetings hour packs and the €1.50 an
   hour beyond a pack, credit packs and validity, Barry Ember's token price, Shield €4 and the RL token rate.
   Saved plans: "plus" and "core" as written; older keys ("monitor", "rl", "payg") follow the client's services.
   Used by onboarding.js, plan.js, billing.js, home-setup.js, ember-chat.js, pricing.html, voice-agent.html and meetings.html. */
window.BARRY_PLANS = (() => {
  const ANNUAL_OFF = 0.2, BYOK_OFF = 0.35;
  const BANDS = [[1, Infinity]]; // one price for every seat
  const r2 = (n) => Math.round(n * 100) / 100;
  const core = { k: "core", n: "Barry Core", tone: "sky", monthly: 9.99, credits: 2, mcpRate: 60, ai: false, max: false,
    d: "See how work gets done, headless. Your analytics in the AI tools you already use.", head: "Every seat includes:",
    feats: ["Headless Barry Monitor on every laptop", "Analytics over MCP in Claude, ChatGPT or Copilot", "€2 of credits per seat a month", "MCP: 60 requests a minute", "SSO / SCIM / SAML", "No Barry app or AI models included"] };
  const plus = { k: "plus", n: "Barry Plus", tone: "barry", popular: true, monthly: 29.99, maxMonthly: 119, maxAnnual: 99, credits: 10, mcpRate: 300, ai: true, max: true,
    d: "The Barry app, advanced monitoring, and AI trained on your company.", head: "Everything in Core, plus:",
    feats: ["The Barry app and dashboard", "Advanced monitoring: Blueprint and Process Intelligence", "AI models and Barry Ember, trained on your company's data", "Knowledge Base, Tasks and reports", "5x the credits: €10 per seat a month", "5x the MCP limit: 300 requests a minute", "Max seats with 5x the usage", "Governance: member budgets, approvals and audit exports"] };
  [core, plus].forEach((p) => { p.annual = [r2(p.monthly * (1 - ANNUAL_OFF))]; });
  const plans = [core, plus];
  const plan = (k) => (k === "core" || k === "monitor" || k === "payg" ? core : plus);
  const shield = { k: "shield", n: "Barry Shield", annual: 3.20, d: "Protect how people use AI: company data going into AI tools, AI apps with access, your AI policy." };
  const rl = {
    n: "RL environments and Agents", tokenRate: 0.25, tokenRateCheap: 0.05,
    d: "A simulation of each process, and agents that practise there until they pass.",
    feats: ["Simulations of each process", "Agents graded on every try", "Execution history and logs", "Approvals and a log of every action", "30-day retention for runs", "AI model use paid from credits at API prices"],
    notes: ["Fair use: up to 2,000 steps per agent run by default. Talk to us for more.", "Needs Barry Plus for every user.", "Unused runs expire at the end of each billing month and don't roll over."],
    packages: [
      { k: "business", n: "Business", price: 449, d: "For companies running agents at scale", runs: 40000, popular: true },
      { k: "scale", n: "Scale", price: 999, d: "High-volume simulation and agents", runs: 100000 }
    ]
  };
  const pkg = (k) => rl.packages.find((x) => x.k === k) || rl.packages[0];
  const voice = {
    n: "Barry Voice Agent", over: 0.15,
    d: "An AI voice agent that calls your people to collect context: interviews, document requests, checks and questions.",
    packs: [
      { k: "v1k", n: "1,000 minutes", min: 1000, price: 150 },
      { k: "v5k", n: "5,000 minutes", min: 5000, price: 600, popular: true },
      { k: "v20k", n: "20,000 minutes", min: 20000, price: 2000 }
    ]
  };
  // Custom amounts: any number of minutes or hours, priced along the packs (a straight line between two packs,
  // the first pack's rate below it, the last pack's rate above it), rounded to whole euros. Keys look like "v:3000" and "m:300".
  voice.custom = { min: 500, max: 100000, step: 100, unit: "min" };
  const along = (packs, u, q) => {
    const a = packs[0], z = packs[packs.length - 1];
    if (q <= a[u]) return Math.round((q * a.price) / a[u]);
    if (q >= z[u]) return Math.round((q * z.price) / z[u]);
    const i = packs.findIndex((x) => x[u] >= q), lo = packs[i - 1], hi = packs[i];
    return Math.round(lo.price + ((q - lo[u]) * (hi.price - lo.price)) / (hi[u] - lo[u]));
  };
  const snap = (q, c) => Math.min(c.max, Math.max(c.min, Math.round((+q || 0) / c.step) * c.step));
  const customPack = (pre, def, q, word) => { const c = def.custom, v = snap(q, c); return { k: `${pre}:${v}`, n: `${v.toLocaleString("en-US")} ${word}`, [c.unit]: v, price: along(def.packs, c.unit, v), custom: true }; };
  const voiceCustom = (q) => customPack("v", voice, q, "minutes");
  const vpack = (k) => voice.packs.find((x) => x.k === k) || (typeof k === "string" && /^v:\d+$/.test(k) ? voiceCustom(+k.slice(2)) : null);
  const call = { price: voice.over, provider: 0.08 }; // a minute beyond the pack, from credits: ElevenLabs (about €0.08) plus the model and our rate
  // Barry Meetings: transcribe any meeting or call in the Barry app, then a report with decisions and action items.
  const meetings = {
    n: "Barry Meetings", over: 1.50, // € per hour beyond the pack, from credits
    d: "Transcribe any meeting or call in the Barry app. Barry writes the report: decisions, action items and who said what.",
    packs: [
      { k: "m100", n: "100 hours", hours: 100, price: 120 },
      { k: "m500", n: "500 hours", hours: 500, price: 500, popular: true },
      { k: "m2000", n: "2,000 hours", hours: 2000, price: 1600 }
    ]
  };
  meetings.custom = { min: 50, max: 10000, step: 10, unit: "hours" };
  const meetCustom = (q) => customPack("m", meetings, q, "hours");
  const mpack = (k) => meetings.packs.find((x) => x.k === k) || (typeof k === "string" && /^m:\d+$/.test(k) ? meetCustom(+k.slice(2)) : null);
  // An hour beyond the pack, from credits. Provider cost per hour ≈ ElevenLabs Scribe realtime $0.22/h + batch
  // diarization $0.20/h (≈ €0.40) plus the report model (≈ €0.05).
  const transcribe = { price: meetings.over, provider: 0.45 };
  const api = { n: "Model API", limit: 100, max: 5000, byokMax: 1000000, d: "Every leading model and Barry Ember through one API. No fee: tokens are paid from credits at each model's API price." };
  const mcp = { n: "MCP server", d: "Your company's analytics and blueprint inside Claude, ChatGPT, Copilot and Cursor. Every call uses credits." };
  // Credits: a prepaid balance. Automatic top-up when the balance falls below 20%, never above the monthly top-up limit.
  const credits = { packs: [100, 500, 1000, 5000], pilot: 10, months: 12, lowAt: 0.2, topups: [100, 250, 500, 1000, 2500], topupLimits: [500, 1000, 2500, 5000, 10000],
    d: "A prepaid balance in euros: 1 credit = €1 of usage at the model's API price." };
  // Models we run (the Barry app's backend), EUR per 1M tokens. Barry Ember is hosted by Barry: no RL token rate.
  const models = [
    { p: "barry", id: "ember-1", n: "Barry Ember", in: 0.51, out: 2.04, region: "EU", own: true },
    { p: "anthropic", id: "claude-opus-5-5", n: "Claude Opus 5.5", in: 4.08, out: 20.39, region: "EU" },
    { p: "anthropic", id: "claude-sonnet-5-5", n: "Claude Sonnet 5.5", in: 2.04, out: 10.2, region: "EU" },
    { p: "anthropic", id: "claude-haiku-5-5", n: "Claude Haiku 5.5", in: 0.1, out: 0.51, region: "EU" },
    { p: "anthropic", id: "claude-fable-5-2", n: "Claude Fable 5.2", in: 8.16, out: 40.79, region: "EU" },
    { p: "openai", id: "gpt-6.2-sol", n: "GPT-6.2 Sol", in: 2.04, out: 10.2, region: "EU" },
    { p: "openai", id: "gpt-6.2-astra", n: "GPT-6.2 Astra", in: 8.16, out: 40.79, region: "EU" },
    { p: "openai", id: "gpt-5.5", n: "GPT-5.5", in: 5.1, out: 30.59, region: "EU" },
    { p: "openai", id: "gpt-5.4", n: "GPT-5.4", in: 2.55, out: 15.3, region: "EU" },
    { p: "openai", id: "gpt-5.4-mini", n: "GPT-5.4 mini", in: 0.76, out: 4.59, region: "EU" }
  ];
  const model = (id) => models.find((m) => m.id === id) || null;
  // Credits for a number of tokens on a model (millions in, millions out); agents and simulations add the RL rate.
  const tokenCost = (id, inM, outM, o = {}) => { const m = model(id) || models[0]; const rate = o.rl && !m.own ? (m.in < 0.1 ? rl.tokenRateCheap : rl.tokenRate) * (inM + outM) : 0; return r2(m.in * inM + m.out * outM + rate); };
  // The price of one seat a month on a plan (one price for every seat). BYOK applies to Plus only.
  const bandPrice = (k, i, o = {}) => { const p = plan(k); return r2(p.monthly * (o.annual ? 1 - ANNUAL_OFF : 1) * (o.byok && p.ai ? 1 - BYOK_OFF : 1)); };
  const maxPrice = (k, annual) => (annual ? plus.maxAnnual : plus.maxMonthly);
  const shieldPrice = (annual) => r2(shield.annual / (annual ? 1 : 1 - ANNUAL_OFF));
  const standardTotal = (k, n, o = {}) => r2(Math.max(0, n) * bandPrice(k, 0, o));
  const includedCredits = (k, seats) => r2(plan(k).credits * Math.max(0, seats || 0));
  // Everything a workspace pays a month, before usage on top. o: { seats, max, annual, byok, shield, rlOn, pkg, voice, meetings }
  // Core has no Max seats and no Plus add-ons (Voice, Meetings, RL, the model API).
  function quote(k, o = {}) {
    const p = plan(k), ai = p.ai;
    const seats = Math.max(1, Math.round(o.seats || 1)), max = o.byok || !p.max ? 0 : Math.min(seats, Math.max(0, Math.round(o.max || 0)));
    const std = standardTotal(k, seats - max, o), mx = r2(max * maxPrice(k, o.annual)), sh = o.shield ? r2(seats * shieldPrice(o.annual)) : 0;
    const pk = ai && o.rlOn ? pkg(o.pkg).price : 0, vp = ai && vpack(o.voice) ? vpack(o.voice).price : 0;
    const mp = ai && mpack(o.meetings) ? mpack(o.meetings).price : 0;
    const total = r2(std + mx + sh + pk + vp + mp);
    return { seats, max, std, mx, sh, pk, vp, mp, total, perSeat: r2((std + mx) / seats), credits: includedCredits(k, seats), monthlyEquivalent: total };
  }
  const bandLabel = ([a, b]) => (b === Infinity ? `${a.toLocaleString("en-US")}+` : `${a}–${b}`);
  // Feature gates. Core is headless analytics; the app, AI and governance features are Barry Plus.
  // Voice calls also need the Voice Agent add-on (checked in onboarding.js).
  const FEATURES = {
    calls: { n: "Voice calls with Barry", plans: ["plus"], addon: "voice" },
    meetings: { n: "Meeting transcription", plans: ["plus"], addon: "meetings" },
    scheduledReports: { n: "Scheduled reports", plans: ["plus"] },
    sso: { n: "SSO sign-in", plans: ["core", "plus"] },
    memberLimits: { n: "Member budgets", plans: ["plus"] },
    ember: { n: "Barry Ember and AI models", plans: ["plus"] }
  };
  const planHas = (k, f) => !FEATURES[f] || FEATURES[f].plans.includes(plan(k).k);
  const productsFor = (k, o = {}) => (k === "shield" ? ["s"] : ["m"].concat((o.rlOn || o.rl) && plan(k).ai ? ["r"] : [], o.shield ? ["s"] : []));
  const money = (n, dp = 2) => "€" + Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp });
  const minutesLabel = (pl) => { const v = vpack(pl && pl.voice); return v ? `${v.n} a month, then ${money(voice.over)} a minute from credits` : "Not added"; };
  const hoursLabel = (pl) => { const h = mpack(pl && pl.meetings); return h ? `${h.n} a month, then ${money(meetings.over)} an hour from credits` : "Not added"; };
  return { currency: "EUR", ANNUAL_OFF, BYOK_OFF, BANDS, bandLabel, plans, plan, core, plus, shield, rl, pkg, voice, vpack, voiceCustom, call, meetings, mpack, meetCustom, transcribe, api, mcp, credits, models, model, tokenCost,
    bandPrice, maxPrice, shieldPrice, standardTotal, includedCredits, quote, FEATURES, planHas, productsFor, money, minutesLabel, hoursLabel, enterpriseFrom: 2000, minSeats: 5, pilotDays: 30 };
})();
