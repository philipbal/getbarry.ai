/* Barry — company blueprint model and charts.
   The blueprint is a semantic graph of intelligent work: 11 entities (Objective … Guardian) and the
   edges between them, populated from observed work (Barry Monitor), enterprise systems and the
   knowledge base. Ten metrics read the graph for AI-deployment readiness and unit efficiency.
   Loaded before app.js, which renders BARRY_BP.tabs inside #/blueprint. Demonstration data. */
(() => {
  const D = window.BARRY;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n, d = 0) => Number(n).toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });
  const DAYS = D.org.pilotDay; // days observed so far
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // A daily series that drifts from a to b with some noise (deterministic). The last day is exact.
  const series = (a, b, noise) => Array.from({ length: DAYS }, (_, i) => { const t = i / (DAYS - 1); return a + (b - a) * (t * t * (3 - 2 * t)) + (i === DAYS - 1 || i === 0 ? 0 : (rnd() - 0.5) * 2 * noise); });
  const A = ["var(--acc-900)", "var(--acc-700)", "var(--acc-600)", "var(--acc-500)", "var(--acc-400)", "var(--acc-300)", "var(--acc-200)", "var(--paper-400)"];

  /* ── The semantic graph ─────────────────────────────── */
  const E = [
    { k: "objective", n: "Objective", d: "The business goal every other entity exists to serve.",
      from: ["OKRs and board targets", "Budget lines in SAP", "KPIs in Zendesk, Salesforce and SAP"],
      stat: ["14", "objectives"], m: ["Hours tied to an objective", "71%", 71],
      kv: [["14", "objectives"], ["71%", "of hours traced to one"], ["9", "with a live KPI feed"], ["3", "with no owner"]],
      ex: [["Cut cost per ticket by 20%", "Customer Service · €6.10 → €4.90"], ["Close the books in 4 days", "Finance · now 6.5 days"], ["Answer new leads within 1 hour", "Sales · now 3.2 h"], ["Pay 98% of suppliers on time", "Finance · now 91%"], ["New hires productive on day 2", "HR · now day 5"]] },
    { k: "intent", n: "Intent", d: "A goal written precisely enough for an agent to act on: trigger, inputs, constraints and when it is done.",
      from: ["Process maps and variants", "Agent Operating Procedures", "Approval thresholds and policies"],
      stat: ["38", "intents"], m: ["Objectives with an executable intent", "64%", 64],
      kv: [["38", "intents"], ["9 of 14", "objectives covered"], ["31", "with a done-condition"], ["7", "drafts to review"]],
      ex: [["Resolve refunds under €250 within 4 h", "trigger: Zendesk tag refund"], ["Match invoice to PO and post", "done: SAP status posted"], ["Enrich and route a new lead", "done: owner set in Salesforce"], ["Approve time entries against plan", "constraint: within 10% of plan"]] },
    { k: "context", n: "Context", d: "The live detail an intent needs: who is involved, what state each system is in, and what happened before.",
      from: ["Barry Monitor events (metadata only)", "Records in Zendesk, SAP and Salesforce", "Knowledge Base"],
      stat: ["2.4M", "events"], m: ["App switches per hour", "11.4", 57],
      kv: [["2.4M", "events observed"], ["21", "apps"], ["61%", "of work outside a system of record"], ["11.4", "app switches an hour"]],
      ex: [["Customer history across Zendesk and Outlook", "joined on ticket id"], ["Order state in SAP", "read before every refund"], ["Spreadsheet workarounds", "6 processes use Excel"], ["Who did this last time", "super-user runs, pseudonymised"]] },
    { k: "orchestrator", n: "Orchestrator", d: "The planner that turns an intent into a sequence of tasks agents and people can run.",
      from: ["Discovered process models", "Variants and exception paths", "Hand-offs between teams"],
      stat: ["146", "workflows"], m: ["Runs on the happy path", "62%", 62],
      kv: [["146", "workflows"], ["41", "exception paths"], ["62%", "of runs on the happy path"], ["12", "undocumented paths"]],
      ex: [["Refund: check order → check policy → refund → reply", "4 steps · 3 variants"], ["Invoice: match → chase → post", "6 variants · 2 loops"], ["Escalation: triage → tier 2 → callback", "hand-off to another team"]] },
    { k: "agent", n: "Agent", d: "The actor that does the work, one skill at a time. A person today, an AI agent tomorrow.",
      from: ["Pseudonymised people and roles (Workday, Okta)", "AI agents trained in RL environments", "Active hours per person per week"],
      stat: ["412", "people · 6 agents"], m: ["People in the healthy 30–40 h band", "58%", 58],
      kv: [["412", "people observed"], ["6", "AI agents drafted"], ["58%", "healthy load"], ["15%", "over 40 h a week"]],
      ex: [["Customer Service", "128 people · 30.4 h/wk"], ["Finance operations", "64 people · 34.5 h/wk"], ["Refund agent", "AI · 85% success in shadow runs"], ["Invoice agent", "AI · 86% success in shadow runs"]] },
    { k: "skill", n: "Skill", d: "A specific capability an agent calls on to get a task done, like reading an invoice or updating a ticket.",
      from: ["Activities classified into five kinds of work", "App actions: read, write, search", "MCP tools and APIs"],
      stat: ["212", "skills"], m: ["Hours that are AI-ready", "34%", 34],
      kv: [["212", "distinct skills"], ["34%", "of hours AI-ready"], ["58", "callable over MCP today"], ["5", "kinds of work"]],
      ex: [["Update ticket status", "execution · 42 h/wk"], ["Draft a customer reply", "creation · 31 h/wk"], ["Match invoice lines", "execution · 29 h/wk"], ["Approve a refund", "decision · 20 h/wk"]] },
    { k: "result", n: "Result", d: "The immediate, atomic output of a skill: a status changed, a reply sent, an invoice posted.",
      from: ["System end states: status, posted, sent", "Verifiers written from real end states"],
      stat: ["31k", "results / wk"], m: ["Results that are redone", "14%", 14],
      kv: [["31k", "results a week"], ["14%", "redone or reopened"], ["94%", "pass their verifier"], ["2.1", "touches per result"]],
      ex: [["Ticket set to solved", "reopened 9% of the time"], ["Invoice posted in SAP", "reversed 4%"], ["Time entry approved", "corrected 11%"]] },
    { k: "outcome", n: "Outcome", d: "The business impact once results add up: cost per unit, cycle time, revenue, satisfaction.",
      from: ["KPIs from ERP, CRM and ticketing", "Hours × fully loaded cost", "Units of work per team"],
      stat: ["€6.10", "per ticket"], m: ["Cost per ticket", "€6.10", 61],
      kv: [["€6.10", "cost per ticket"], ["€9.80", "cost per invoice"], ["18%", "flow efficiency"], ["€1.83M", "value at stake / yr"]],
      ex: [["Cost per ticket", "€6.10 · target €4.90"], ["Days to close the books", "6.5 · target 4"], ["Lead response time", "3.2 h · target 1 h"]] },
    { k: "feedback", n: "Feedback", d: "What the system learns from what just happened: corrections, overrides and the gap between forecast and reality.",
      from: ["Human corrections and overrides", "Shadow runs against live systems", "Verifier failures"],
      stat: ["1,390", "shadow runs"], m: ["Forecast accuracy", "91%", 91],
      kv: [["1,390", "shadow runs"], ["1.4 pts", "average forecast gap"], ["212", "corrections a week"], ["91%", "forecast accuracy"]],
      ex: [["Refund agent: simulated 88%, live 85%", "gap 3 pts"], ["Time-entry agent: simulated 95%, live 94%", "gap 1 pt"], ["Corrections to draft replies", "tone, 61% of edits"]] },
    { k: "memory", n: "Memory", d: "Where learning is stored so the next decision is better informed: procedures, examples and policies.",
      from: ["Knowledge Base, versioned", "Agent Operating Procedures", "Super-user examples"],
      stat: ["v14", "knowledge base"], m: ["Activities with a written procedure", "58%", 58],
      kv: [["58%", "activities documented"], ["1,284", "examples stored"], ["v14", "current version"], ["9", "changes pending"]],
      ex: [["Refund policy and thresholds", "updated 2 days ago"], ["Invoice exception handling", "from 6 super users"], ["Ticket reply style guide", "v3"]] },
    { k: "guardian", n: "Guardian", d: "The check that keeps every other entity accountable: approvals, policies and a log of every action.",
      from: ["AI acceptable use policy", "Approval thresholds and sign-offs", "An action log for every agent action"],
      stat: ["12", "rules"], m: ["Work within policy", "96.8%", 97],
      kv: [["96.8%", "within policy"], ["12", "guardrail rules"], ["6", "open Shield alerts"], ["100%", "agent actions traced"]],
      ex: [["Refunds above €250 need a person", "sign-off"], ["Vendor bank changes", "always human"], ["Customer data stays in approved tools", "policy p6"]] }
  ];
  const EK = Object.fromEntries(E.map((e) => [e.k, e]));
  // [from, to, label]; Guardian's checks are drawn dashed
  const EDGES = [["objective", "intent", "expressed as"], ["context", "intent", "informs"], ["intent", "orchestrator", "planned by"],
    ["orchestrator", "agent", "assigns"], ["agent", "skill", "calls"], ["skill", "result", "produces"], ["result", "outcome", "adds up to"],
    ["outcome", "objective", "measured against"], ["outcome", "feedback", "teaches"], ["feedback", "memory", "stored in"], ["memory", "context", "recalled as"],
    ["guardian", "intent", ""], ["guardian", "orchestrator", ""], ["guardian", "agent", ""], ["guardian", "skill", ""], ["guardian", "result", ""]];
  const W = 150, H = 62;
  const POS = { objective: [24, 24], intent: [300, 24], context: [566, 24], orchestrator: [300, 146], memory: [566, 186],
    agent: [300, 268], guardian: [24, 268], skill: [300, 390], feedback: [566, 348], result: [300, 512], outcome: [566, 512] };

  /* ── Ten metrics ────────────────────────────────────── */
  // v now, b baseline (day 1), t target, u unit, up = higher is better, z noise, d decimals
  const M = [
    { k: "align", e: "objective", n: "Objective alignment", v: 71, b: 66, t: 80, u: "%", up: 1, z: 1.2,
      def: "Share of observed hours that trace to an active company objective, through an intent and a process.",
      f: "hours on processes linked to an objective ÷ all observed hours", data: "Objectives and KPIs, process map, observed hours",
      bench: "No public standard. Barry's target is 80%: the rest is work no objective asks for or measures.", why: "Shows how much effort serves the goals the board set." },
    { k: "switch", e: "context", n: "Context switching", v: 11.4, b: 12.6, t: 9, u: "/h", up: 0, z: 0.35, d: 1,
      def: "Average app switches per active hour, per person.",
      f: "app focus changes ÷ active hours", data: "Barry Monitor window-focus events",
      bench: "Knowledge workers toggle between apps about 1,200 times a day, costing about 9% of work time (HBR, 2022).", why: "High switching means context is scattered across systems, which also makes work harder to hand to an agent." },
    { k: "conform", e: "orchestrator", n: "Process conformance", v: 62, b: 59, t: 75, u: "%", up: 1, z: 1.4,
      def: "Share of process runs that follow the planned path from start to end, without exceptions or loops.",
      f: "runs on the happy path ÷ all runs", data: "Cases stitched from events and system records, process variants",
      bench: "No credible cross-industry figure. Compare with your own baseline and with peers on the same software.", why: "Agents and rules work best on standard paths. Variation is cost." },
    { k: "capacity", e: "agent", n: "Capacity balance", v: 58, b: 54, t: 70, u: "%", up: 1, z: 1.5,
      def: "Share of people whose active hours fall in the healthy band, 30 to 40 hours a week by default.",
      f: "people with 30–40 active h/wk ÷ people observed", data: "Active hours per pseudonymised person, shown for teams of 10 or more",
      bench: "Workforce-analytics tools flag people more than 30% above or below a goal; 69–75% of people show healthy patterns (ActivTrak). Bands can be set per role.", why: "Shows where hours handed to AI can be redeployed, and where people are overloaded." },
    { k: "ready", e: "skill", n: "AI-ready hours", v: 34, b: 33, t: 40, u: "%", up: 1, z: 0.5,
      def: "Share of observed hours spent on skills an agent can run today, with a person signing off or less.",
      f: "hours on skills rated agent-ready ÷ all observed hours", data: "Skills by kind of work, simulation and dry-run success",
      bench: "McKinsey puts technical potential at 57% of US work hours (2025), but the best agents finish about 30% of realistic office tasks (TheAgentCompany, 2024). Ready today is far below potential.", why: "The ceiling for what AI can take on now, in hours and euros." },
    { k: "rework", e: "result", n: "Rework rate", v: 14, b: 16, t: 8, u: "%", up: 0, z: 0.8,
      def: "Share of results reopened, reversed or corrected within 14 days. The inverse is first-time-right.",
      f: "results redone within 14 days ÷ all results", data: "System end states over time, verifier outcomes",
      bench: "No public absolute figure. Track against the day-1 baseline, per process.", why: "Rework is pure waste, and an agent copying today's work would copy it too." },
    { k: "unit", e: "outcome", n: "Cost per ticket", v: 6.1, b: 6.6, t: 4.9, u: "€", pre: 1, up: 0, z: 0.1, d: 2,
      def: "Fully loaded cost of the hours that go into one resolved ticket, across every team that touches it.",
      f: "(hours on the process × €48 fully loaded) ÷ tickets resolved", data: "Observed hours, hourly cost, units from Zendesk",
      bench: "Accounts payable: median $6.00 per invoice, top performers $2.78 (APQC). Service desk: about $15.56 per ticket (BMC, North America).", why: "The number a CFO recognises. Every recommendation is priced against it." },
    { k: "forecast", e: "feedback", n: "Forecast accuracy", v: 91, b: 84, t: 95, u: "%", up: 1, z: 1.2,
      def: "How closely simulated agent success predicts success in shadow runs on live systems.",
      f: "1 − |simulated − live success| ÷ simulated, weighted by runs", data: "Simulations, shadow runs, verifiers",
      bench: "Barry's bar: within 3 points before a process goes live. Gartner expects over 40% of agentic AI projects to be cancelled by 2027.", why: "Decides when it is safe to hand a process to an agent." },
    { k: "knowledge", e: "memory", n: "Knowledge coverage", v: 58, b: 41, t: 80, u: "%", up: 1, z: 1.0,
      def: "Share of observed activities with a written, current procedure in the knowledge base.",
      f: "activities with a current procedure ÷ all activities", data: "Knowledge Base, activities, super-user runs",
      bench: "People spend about 19% of the week searching for and gathering information (McKinsey).", why: "An agent can only follow what is written down." },
    { k: "policy", e: "guardian", n: "Agents staying within limits", v: 96.8, b: 95.1, t: 99, u: "%", up: 1, z: 0.3, d: 1,
      def: "Share of AI-tool and agent actions that stay within policy, approvals and data rules.",
      f: "actions within policy ÷ all AI and agent actions", data: "AI use policy, action log, approvals",
      bench: "Hard rules should hold 100% of the time. Gartner names guardian agents that review, monitor and protect as a category of their own.", why: "Trust is the gate for every hour you hand to AI." }
  ];
  M.forEach((m) => { m.s = series(m.b, m.v, m.z); });
  M.splice(M.findIndex((x) => x.k === "policy"), 1); // agent limits belong to step 4, not the step-1 Blueprint
  const MK = Object.fromEntries(M.map((m) => [m.k, m]));
  const TEAMS = ["Customer Service", "Finance", "Sales", "Operations", "HR", "Engineering"];
  const SPLIT = { align: [74, 78, 63, 72, 58, 69], switch: [13.2, 10.1, 12.4, 11.0, 9.6, 8.7], conform: [58, 71, 49, 66, 61, 55],
    capacity: [52, 61, 55, 63, 72, 59], ready: [41, 39, 27, 37, 22, 18], rework: [17, 9, 12, 15, 8, 11],
    unit: [6.1, 9.8, 4.3, 7.2, 0, 0], forecast: [88, 94, 90, 89, 85, 0], knowledge: [62, 71, 44, 58, 49, 63], policy: [97.9, 98.6, 94.2, 97.1, 96.4, 95.8] };
  const UNIT_LBL = ["per ticket", "per invoice", "per lead", "per order exception", "per new hire", ""];
  const val = (m, v = m.v) => `${m.pre ? m.u : ""}${fmt(v, m.d || 0)}${m.pre ? "" : m.u}`;

  /* ── Work and capacity ──────────────────────────────── */
  const ACTIVE_H = D.blueprint.observed; // h/wk across the seats observed
  const PER = ACTIVE_H / D.org.seatsLive;
  const BI = D.blueprint.bi;
  const CATS = BI ? [...new Set(BI.apps.map((a) => a[2]))].map((n, i) => { const apps = BI.apps.filter((a) => a[2] === n && a[1] > 0).map((a) => [a[0], +((a[1] / ACTIVE_H) * 100).toFixed(1)]); return { n, apps, pct: apps.reduce((x, a) => x + a[1], 0), c: A[i] }; }) : [
    ["Email & messaging", [["Outlook", 15.5], ["Slack", 6.0], ["Teams chat", 2.5]]],
    ["Core business systems", [["Zendesk", 9.0], ["SAP S/4HANA", 6.0], ["Workday", 2.5]]],
    ["Productivity & documents", [["Excel", 8.0], ["Word", 3.0], ["Google Drive", 2.0], ["PowerPoint", 1.5], ["Notion", 1.5]]],
    ["Meetings & collaboration", [["Teams meetings", 9.0], ["Zoom", 4.5]]],
    ["CRM & sales", [["Salesforce", 7.0], ["HubSpot", 2.0]]],
    ["Browser & other", [["Web research", 5.0], ["Internal portals", 2.5], ["Other", 1.5]]],
    ["Engineering", [["Jira", 2.0], ["VS Code", 1.6], ["GitHub", 1.4]]],
    ["AI tools", [["ChatGPT", 2.1], ["Claude", 1.3], ["Copilot", 0.6]]]
  ].map(([n, apps], i) => ({ n, apps, pct: apps.reduce((a, x) => a + x[1], 0), c: A[i] }));
  const BANDS = [["Under 30 h", "var(--acc-300)"], ["30–40 h", "var(--acc-700)"], ["Over 40 h", "var(--ink-400)"]];
  const CAP = [["Customer Service", 128, [38, 66, 24]], ["Finance", 64, [12, 39, 13]], ["Sales", 82, [23, 45, 14]], ["Operations", 58, [12, 37, 9]], ["HR", 36, [7, 26, 3]], ["Engineering", 44, [8, 26, 10]]];
  const bandPct = (i) => { const tot = CAP.reduce((a, t) => a + t[1], 0); return Math.round((CAP.reduce((a, t) => a + t[2][i], 0) / tot) * 100); };
  const HIST = [[15, 6], [20, 14], [25, 31], [27.5, 60], [30, 49], [32.5, 58], [35, 71], [37.5, 64], [40, 46], [42.5, 33], [45, 22], [50, 6]];
  const KINDS = D.blueprint.kinds;

  /* ── SVG charts ─────────────────────────────────────── */
  const spark = (vals, up) => {
    const w = 120, h = 28, mn = Math.min(...vals), mx = Math.max(...vals), r = mx - mn || 1;
    const pts = vals.map((v, i) => [(i / (vals.length - 1)) * w, h - 3 - ((v - mn) / r) * (h - 6)]);
    const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
    const last = pts[pts.length - 1];
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" style="fill:none;stroke:var(--ink-700);stroke-width:1.2;vector-effect:non-scaling-stroke"/><circle cx="${last[0]}" cy="${last[1]}" r="2" style="fill:var(--acc-600)"/></svg>`;
  };
  function lineChart(m) {
    const w = 640, h = 210, L = 40, R = 12, T = 12, B = 24, vals = m.s;
    const all = [...vals, m.b, m.t], mn = Math.min(...all), mx = Math.max(...all), pad = (mx - mn) * 0.18 || 1;
    const lo = mn - pad, hi = mx + pad;
    const X = (i) => L + (i / (vals.length - 1)) * (w - L - R), Y = (v) => T + (1 - (v - lo) / (hi - lo)) * (h - T - B);
    const d = vals.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join("");
    const area = `${d}L${X(vals.length - 1).toFixed(1)},${h - B}L${L},${h - B}Z`;
    const ticks = Array.from({ length: 4 }, (_, i) => lo + ((hi - lo) * (i + 0.5)) / 4);
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(m.n)} by day">
      ${ticks.map((t) => `<line x1="${L}" x2="${w - R}" y1="${Y(t)}" y2="${Y(t)}" style="stroke:var(--line)"/><text x="${L - 8}" y="${Y(t) + 3.5}" text-anchor="end">${fmt(t, m.d || 0)}</text>`).join("")}
      <path d="${area}" style="fill:var(--acc-100);opacity:.8"/>
      <line x1="${L}" x2="${w - R}" y1="${Y(m.t)}" y2="${Y(m.t)}" style="stroke:var(--acc-600);stroke-dasharray:4 4"/>
      <text x="${w - R}" y="${Y(m.t) - 6}" text-anchor="end" style="fill:var(--acc-700)">target ${val(m, m.t)}</text>
      <line x1="${L}" x2="${w - R}" y1="${Y(m.b)}" y2="${Y(m.b)}" style="stroke:var(--ink-400);stroke-dasharray:2 3"/>
      <text x="${w - R}" y="${Y(m.b) + (m.up ? 14 : -6)}" text-anchor="end" style="fill:var(--ink-500)">baseline ${val(m, m.b)}</text>
      <path d="${d}" style="fill:none;stroke:var(--ink-900);stroke-width:1.6"/>
      <circle cx="${X(vals.length - 1)}" cy="${Y(vals[vals.length - 1])}" r="3.5" style="fill:var(--ink-900)"/>
      ${[0, 5, 11, vals.length - 1].map((i) => `<text x="${X(i)}" y="${h - 6}" text-anchor="middle">day ${i + 1}</text>`).join("")}
    </svg>`;
  }
  function donut(segs, center, sub) {
    const tot = segs.reduce((a, s) => a + s[1], 0), r = 74, c = 2 * Math.PI * r;
    let off = 0;
    return `<svg viewBox="0 0 200 200" role="img" aria-label="${esc(center)} ${esc(sub)}"><g transform="rotate(-90 100 100)">${segs.map((s) => { const len = (s[1] / tot) * c, el = `<circle cx="100" cy="100" r="${r}" style="fill:none;stroke:${s[2]};stroke-width:22;stroke-dasharray:${Math.max(0, len - 1.5).toFixed(2)} ${c.toFixed(2)};stroke-dashoffset:${(-off).toFixed(2)}"><title>${esc(s[0])}: ${fmt((s[1] / tot) * 100)}%</title></circle>`; off += len; return el; }).join("")}</g>
      <text x="100" y="99" text-anchor="middle" style="font:500 26px var(--font-sans);fill:var(--ink-900);letter-spacing:-.02em">${center}</text><text x="100" y="119" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--ink-500)">${sub}</text></svg>`;
  }
  function hbars(rows, opt = {}) { // rows: [label, value, colour?, text?]
    const mx = opt.max || Math.max(...rows.map((r) => r[1])), rh = 26, w = 640, L = opt.L || 170, VR = opt.VR || 110, h = rows.length * rh + 6, span = w - L - VR;
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(opt.label || "")}">${rows.map((r, i) => { const y = i * rh + 4, bw = Math.max(1, (Math.min(r[1], mx) / mx) * span); return `
      <text class="lbl" x="0" y="${y + 13}">${esc(r[0])}</text><rect x="${L}" y="${y + 4}" width="${span}" height="10" rx="2" style="fill:var(--paper-200)"/>
      <rect x="${L}" y="${y + 4}" width="${bw}" height="10" rx="2" style="fill:${r[2] || "var(--acc-600)"}"/>
      ${opt.mark != null ? `<line x1="${L + (opt.mark / mx) * span}" x2="${L + (opt.mark / mx) * span}" y1="${y}" y2="${y + 18}" style="stroke:var(--ink-900);stroke-width:1.2"/>` : ""}
      <text x="${w}" y="${y + 13}" text-anchor="end" style="fill:var(--ink-800)">${r[3] || fmt(r[1])}</text>`; }).join("")}</svg>`;
  }
  function histogram() {
    const w = 640, h = 190, L = 28, B = 24, mx = Math.max(...HIST.map((x) => x[1])), bw = (w - L) / HIST.length;
    const band = (x) => (x < 30 ? 0 : x < 40 ? 1 : 2);
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="People by active hours a week">
      ${[20, 40, 60].map((t) => { const y = h - B - (t / mx) * (h - B - 10); return `<line x1="${L}" x2="${w}" y1="${y}" y2="${y}" style="stroke:var(--line)"/><text x="${L - 6}" y="${y + 3}" text-anchor="end">${t}</text>`; }).join("")}
      ${HIST.map((x, i) => { const bh = (x[1] / mx) * (h - B - 10); return `<rect x="${L + i * bw + 3}" y="${h - B - bh}" width="${bw - 6}" height="${bh}" rx="2" style="fill:${BANDS[band(x[0])][1]}"><title>${x[0]} h: ${x[1]} people</title></rect><text x="${L + i * bw + bw / 2}" y="${h - 8}" text-anchor="middle">${x[0]}</text>`; }).join("")}
    </svg>`;
  }
  function stack100(rows) { // rows: [label, total, [under, healthy, over]]
    const rh = 28, w = 640, L = 150, h = rows.length * rh + 4;
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Capacity bands by team">${rows.map((r, i) => { const y = i * rh + 4, tot = r[2].reduce((a, b) => a + b, 0); let x = L; return `
      <text class="lbl" x="0" y="${y + 14}">${esc(r[0])}</text>${r[2].map((v, j) => { const bw = (v / tot) * (w - L - 50), s = `<rect x="${x}" y="${y + 3}" width="${Math.max(0, bw - 1)}" height="16" style="fill:${BANDS[j][1]}"><title>${BANDS[j][0]}: ${v < 10 ? "under 10" : v} people</title></rect>${bw > 34 && v >= 10 ? `<text x="${x + 6}" y="${y + 15}" style="fill:${j === 1 ? "var(--bg)" : "var(--ink-900)"}">${Math.round((v / tot) * 100)}%</text>` : ""}`; x += bw; return s; }).join("")}
      <text x="${w}" y="${y + 15}" text-anchor="end" style="fill:var(--ink-800)">${r[1]}</text>`; }).join("")}</svg>`;
  }
  function heat() {
    const teams = D.blueprint.teams, w = 640, L = 150, cw = (w - L) / KINDS.length, rh = 32, h = 24 + teams.length * rh;
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Kinds of work by team">${KINDS.map((k, j) => `<text x="${L + j * cw + cw / 2}" y="12" text-anchor="middle">${esc(k[1])}</text>`).join("")}
      ${teams.map((t, i) => `<text class="lbl" x="0" y="${24 + i * rh + 19}">${esc(t[0])}</text>${t[2].map((v, j) => `<rect x="${L + j * cw + 2}" y="${24 + i * rh + 2}" width="${cw - 4}" height="${rh - 4}" rx="3" style="fill:var(--acc-700);fill-opacity:${(0.06 + (v / 44) * 0.84).toFixed(2)}"/><text x="${L + j * cw + cw / 2}" y="${24 + i * rh + 20}" text-anchor="middle" style="fill:${v > 28 ? "var(--bg)" : "var(--ink-800)"}">${v}%</text>`).join("")}`).join("")}</svg>`;
  }

  /* ── Graph ──────────────────────────────────────────── */
  const mid = (k, s) => { const [x, y] = POS[k]; return s === "l" ? [x, y + H / 2] : s === "r" ? [x + W, y + H / 2] : s === "t" ? [x + W / 2, y] : [x + W / 2, y + H]; };
  function edgePath(a, b) {
    const [ax, ay] = POS[a], [bx, by] = POS[b];
    if (a === "outcome" && b === "objective") { const s = mid(a, "b"), t = mid(b, "l"); return [`M${s[0]},${s[1]} V${s[1] + 20} H8 V${t[1]} H${t[0]}`, [14, 470]]; }
    if (a === "guardian") { const s = mid(a, "r"), t = mid(b, "l"); return [`M${s[0]},${s[1]} C${s[0] + 70},${s[1]} ${t[0] - 70},${t[1]} ${t[0]},${t[1]}`, null]; }
    let s, t;
    if (Math.abs(ax - bx) < 10) { s = ay < by ? mid(a, "b") : mid(a, "t"); t = ay < by ? mid(b, "t") : mid(b, "b"); }
    else if (Math.abs(ay - by) < 10) { s = ax < bx ? mid(a, "r") : mid(a, "l"); t = ax < bx ? mid(b, "l") : mid(b, "r"); }
    else if (ax > bx) { s = mid(a, "l"); t = mid(b, "r"); } else { s = mid(a, "r"); t = mid(b, "l"); }
    const straight = Math.abs(ax - bx) < 10 || Math.abs(ay - by) < 10, cx = (s[0] + t[0]) / 2;
    const d = straight ? `M${s[0]},${s[1]} L${t[0]},${t[1]}` : `M${s[0]},${s[1]} C${cx},${s[1]} ${cx},${t[1]} ${t[0]},${t[1]}`;
    const lp = straight && Math.abs(ax - bx) < 10 ? [s[0] + 6, (s[1] + t[1]) / 2 + 3] : straight ? [(s[0] + t[0]) / 2 - 26, s[1] - 6] : [cx - 30, (s[1] + t[1]) / 2 - 6];
    return [d, lp];
  }
  function graph(sel) {
    const near = new Set([sel, ...EDGES.filter((e) => e[0] === sel || e[1] === sel).flatMap((e) => [e[0], e[1]])]);
    return `<svg viewBox="0 0 740 600" role="img" aria-label="Semantic graph of intelligent work: 11 entities and how they connect">
      <defs><marker id="sg-ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L8,4 L0,8 z" style="fill:var(--ink-400)"/></marker>
        <marker id="sg-arh" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L8,4 L0,8 z" style="fill:var(--acc-700)"/></marker></defs>
      ${EDGES.map(([a, b, l]) => { const [d, lp] = edgePath(a, b), hot = a === sel || b === sel, g = a === "guardian"; return `<path class="sg-edge${g ? " g" : ""}${hot ? " hot" : " dim"}" d="${d}" marker-end="url(#${hot ? "sg-arh" : "sg-ar"})"/>${l && lp ? `<text class="sg-elbl" x="${lp[0]}" y="${lp[1]}">${l}</text>` : ""}`; }).join("")}
      ${E.map((e, i) => { const [x, y] = POS[e.k], on = e.k === sel; return `<g class="sg-node${on ? " on" : near.has(e.k) ? "" : " dim"}" data-bpx="node" data-k="${e.k}" tabindex="0" role="button" aria-label="${e.n}: ${esc(e.stat.join(" "))}">
        <rect x="${x}" y="${y}" width="${W}" height="${H}" rx="6"/>
        <text class="k" x="${x + 12}" y="${y + 19}">${String(i + 1).padStart(2, "0")}</text>
        <text class="t" x="${x + 32}" y="${y + 19}">${e.n}</text>
        <text class="s" x="${x + 12}" y="${y + 38}">${esc(e.stat[0])} ${esc(e.stat[1])}</text>
        <rect class="bar" x="${x + 12}" y="${y + 47}" width="${W - 24}" height="3" rx="1.5"/><rect class="barv" x="${x + 12}" y="${y + 47}" width="${((W - 24) * e.m[2]) / 100}" height="3" rx="1.5"/>
      </g>`; }).join("")}
    </svg>`;
  }
  function side(k) {
    const e = EK[k], i = E.indexOf(e), m = M.find((x) => x.e === k);
    const ins = EDGES.filter((x) => x[1] === k && x[2]).map((x) => [x[0], x[2], "in"]), outs = EDGES.filter((x) => x[0] === k && x[2]).map((x) => [x[1], x[2], "out"]);
    const guarded = k !== "guardian" && EDGES.some((x) => x[0] === "guardian" && x[1] === k);
    const checks = k === "guardian" ? EDGES.filter((x) => x[0] === "guardian").map((x) => x[1]) : [];
    return `<span class="eyebrow">Entity ${String(i + 1).padStart(2, "0")} of 11</span>
      <h3>${e.n}</h3><p>${esc(e.d)}</p>
      <div class="sg-kv">${e.kv.map((x) => `<div><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join("")}</div>
      <div><span class="eyebrow">In ${esc(D.org.name)}</span><ul class="sg-list" style="margin-top:8px">${e.ex.map((x) => `<li><span>${esc(x[0])}</span><span>${esc(x[1])}</span></li>`).join("")}</ul></div>
      <div><span class="eyebrow">Populated from</span><div class="sg-src" style="margin-top:6px">${e.from.map(esc).join("<br>")}</div></div>
      <div><span class="eyebrow">Connections</span><div class="sg-links" style="margin-top:8px">${[...ins, ...outs].map(([o, l, dir]) => `<button data-bpx="node" data-k="${o}">${dir === "in" ? `${EK[o].n} ${l} →` : `→ ${l} ${EK[o].n}`}</button>`).join("")}${guarded ? `<button data-bpx="node" data-k="guardian">checked by Guardian</button>` : ""}${checks.map((c) => `<button data-bpx="node" data-k="${c}">checks ${EK[c].n}</button>`).join("")}</div></div>
      ${m ? `<div><span class="eyebrow">Headline metric</span><div class="sg-links" style="margin-top:8px"><button data-bpx="metric" data-k="${m.k}">${esc(m.n)} · ${val(m)}</button></div></div>` : `<div><span class="eyebrow">Measured by</span><div class="sg-src" style="margin-top:6px">${esc(e.m[0])}: ${esc(e.m[1])}</div></div>`}`;
  }

  /* ── Tabs ───────────────────────────────────────────── */
  const ui = { metric: "ready", node: "intent", open: new Set([0, 1]) };
  const delta = (m) => { const dv = m.v - m.b, good = m.up ? dv >= 0 : dv <= 0; return `<span class="${good ? "up" : "down"}">${dv >= 0 ? "+" : "−"}${m.u === "€" ? "€" : ""}${fmt(Math.abs(dv), m.d || 0)}${m.u === "%" ? " pts" : m.u === "/h" ? "/h" : ""}</span>`; };
  const tile = (m) => `<button class="mx${ui.metric === m.k ? " on" : ""}${["ready", "unit", "knowledge"].includes(m.k) ? "" : ["switch", "capacity"].includes(m.k) ? "\" hidden data-x=\"" : " po"}" data-bpx="metric" data-k="${m.k}" aria-pressed="${ui.metric === m.k}">
      <span class="mx-top"><i>${String(M.indexOf(m) + 1).padStart(2, "0")}</i>${esc(m.n)}</span>
      <span class="mx-v">${val(m)}</span>
      <span class="mx-d">${delta(m)}<span>target ${val(m, m.t)}</span></span>
      ${spark(m.s, m.up)}</button>`;
  function detail() {
    const m = MK[ui.metric], e = EK[m.e], sp = SPLIT[m.k];
    const rows = TEAMS.map((t, i) => [t, sp[i], i === 0 ? "var(--acc-700)" : "var(--acc-400)", m.k === "unit" ? `€${fmt(sp[i], 2)} ${UNIT_LBL[i]}` : val(m, sp[i])]).filter((r) => r[1] > 0);
    const max = m.k === "unit" ? 12 : m.u === "%" ? 100 : Math.max(...sp, m.t) * 1.1;
    return `<div class="card mxd">
      <div><div class="ch-head"><h3>${esc(m.n)}</h3><span class="sub">by day, ${DAYS} days observed</span><span class="r">now ${val(m)} · ${delta(m)} since day 1</span></div>
        <div class="ch" style="padding:0">${lineChart(m)}</div>
        <div class="ch-head" style="margin:18px 0 8px"><h3>By team</h3><span class="sub">${m.k === "unit" ? "cost per unit of each team's main process" : "current value · tick marks the target"}</span></div>
        <div class="ch" style="padding:0">${hbars(rows, { max, mark: m.k === "unit" ? null : m.t, label: `${m.n} by team`, VR: m.k === "unit" ? 170 : 110 })}</div>
        ${m.k === "unit" ? `<p class="ch-note">HR's unit is a new hire: €210 of coordination time each, too large for this scale.</p>` : ""}
      </div>
      <div><dl>
        <div><dt>Definition</dt><dd>${esc(m.def)}</dd></div>
        <div><dt>Formula</dt><dd><code>${esc(m.f)}</code></dd></div>
        <div><dt>Data used</dt><dd>${esc(m.data)}</dd></div>
        <div><dt>Benchmark</dt><dd>${esc(m.bench)}</dd></div>
        <div><dt>Why it matters</dt><dd>${esc(m.why)}</dd></div>
        <div class="po"><dt>Where it sits in the company map</dt><dd><button class="btn btn-sm" data-bpx="goto-node" data-k="${e.k}">${String(E.indexOf(e) + 1).padStart(2, "0")} ${e.n} →</button></dd></div>
      </dl></div></div>`;
  }

  const overview = () => {
    const cat = CATS.map((c) => [c.n, (c.pct * ACTIVE_H) / 100]);
    const readyByKind = [["Execution", 1460, "var(--acc-900)"], ["Communication", 980, "var(--acc-700)"], ["Comprehension", 820, "var(--acc-500)"], ["Creation", 610, "var(--acc-300)"], ["Decision", 330, "var(--acc-200)"]];
    const totReady = readyByKind.reduce((a, r) => a + r[1], 0);
    return `<div class="mx-grid" id="bpx-tiles">${M.map(tile).join("")}</div>
      <div class="bpx-row" id="bpx-detail">${detail()}</div>
      <div class="bpx-row bpx-2">
        <div class="card ch"><div class="ch-head"><h3>Kinds of work by team</h3><span class="sub">share of each team's observed hours</span></div>${heat()}
          <p class="ch-note">Execution and comprehension are where agents perform best today. Decision work stays with people longest.</p></div>
        <div class="card ch"><div class="ch-head"><h3>AI-ready hours by kind of work</h3><span class="r">h/wk</span></div>
          <div style="display:grid;grid-template-columns:minmax(0,170px) 1fr;gap:20px;align-items:center">${donut(readyByKind, fmt(totReady), "AI-ready h/wk")}
          <div class="ch-legend" style="flex-direction:column;gap:9px;margin:0">${readyByKind.map((r) => `<span><i style="background:${r[2]}"></i>${r[0]}<b style="margin-left:auto;font-weight:500;color:var(--ink-900)">${fmt(r[1])}</b></span>`).join("")}</div></div>
          <p class="ch-note">${fmt(totReady)} of ${fmt(ACTIVE_H)} observed hours a week, ${Math.round((totReady / ACTIVE_H) * 100)}%. Money values appear once agents are tested, on the Forecast.</p></div>
      </div>
      <div class="bpx-row bpx-2e">
        <div class="card ch"><div class="ch-head"><h3>Where the hours go</h3><span class="sub">app categories, all seats</span><span class="r">${fmt(ACTIVE_H)} h/wk</span></div>${hbars(cat.map((c) => [c[0], c[1], "var(--acc-700)", `${fmt(c[1])} h · ${fmt((c[1] / ACTIVE_H) * 100)}%`]), { label: "Hours by app category", L: 180, VR: 120 })}</div>
        <div class="card ch" hidden><div class="ch-head"><h3>People by active hours a week</h3><span class="r">${D.org.seatsLive} people</span></div>
          <div class="ch-legend">${BANDS.map((b, i) => `<span><i class="o" style="background:${b[1]}"></i>${b[0]} · ${bandPct(i)}%</span>`).join("")}</div>${histogram()}</div>
      </div>`;
  };

  const graphTab = () => `
    <div class="card sg">
      <div class="sg-canvas" id="bpx-graph">${graph(ui.node)}</div>
      <div class="sg-side" id="bpx-side">${side(ui.node)}</div>
    </div>
    <p class="ch-note">How work flows: an objective is expressed as an intent, the orchestrator plans it, agents call skills, results add up to outcomes, outcomes are measured against the objective, and feedback is stored in memory to inform the next context. Dashed lines are the Guardian's checks. Select an entity to see its data.</p>
    <section class="section">
      <div class="section-head"><h2>The 11 things Barry tracks</h2><p>Each one is populated from observed work and your systems, and each has a measure.</p></div>
      <div class="on-grid">${E.map((e, i) => `<button class="on-card" data-bpx="goto-node" data-k="${e.k}">
        <span class="n"><span>${String(i + 1).padStart(2, "0")}</span><span>${esc(e.stat[0])} ${esc(e.stat[1])}</span></span>
        <h4>${e.n}</h4><p>${esc(e.d)}</p>
        <span class="m"><span>${esc(e.m[0])}</span><b>${esc(e.m[1])}</b></span></button>`).join("")}</div>
    </section>
    <section class="section">
      <div class="section-head"><h2>One objective, traced through the graph</h2><p>Cut cost per ticket by 20%</p></div>
      <div class="card"><table class="table"><thead><tr><th style="width:150px">Entity</th><th>Instance</th><th>Evidence</th></tr></thead><tbody>
        ${[["Objective", "Cut cost per ticket from €6.10 to €4.90", "Board target for Q1 · about 79,400 ticket updates a month in Zendesk"],
           ["Intent", "Resolve refunds under €250 within 4 hours", "trigger: tag refund · done: refund posted and reply sent"],
           ["Context", "Order state in SAP, customer history in Zendesk and Outlook", "3 systems, 4.2 app switches per ticket"],
           ["Orchestrator", "Check order → check policy → refund → reply", "62% on the happy path · 3 variants · 1 loop"],
           ["Agent", "Refund agent, with a person signing off above €250", "268 shadow runs"],
           ["Skill", "Read order, apply policy, issue refund, draft reply", "4 skills, all callable over MCP"],
           ["Result", "Refund posted, reply sent", "verifier: SAP status and Zendesk solved"],
           ["Outcome", "Cost per refund ticket €7.40 → €2.90 modelled", "€214k a year at €48 an hour"],
           ["Feedback", "Simulated 88% · live 85%", "gap 3 pts, within tolerance"],
           ["Memory", "Refund policy v7 and 412 examples", "knowledge base v14"],
           ["Guardian", "Refunds above €250 need a person", "every action logged with who approved"]]
          .map((r) => `<tr><td><button class="btn btn-ghost btn-sm" data-bpx="goto-node" data-k="${r[0].toLowerCase()}" style="padding:0 6px">${r[0]}</button></td><td>${esc(r[1])}</td><td class="muted">${esc(r[2])}</td></tr>`).join("")}
      </tbody></table></div>
    </section>`;

  const work = () => {
    const mxApp = Math.max(...CATS.flatMap((c) => c.apps.map((a) => a[1])));
    return `<div class="bpx-row bpx-2" style="margin-top:0">
      <div class="card ch"><div class="ch-head"><h3>App usage</h3><span class="sub">share of active time and average hours a week per person</span></div>
        <table class="ut"><thead><tr><th></th><th>Category</th><th style="width:40%"></th><th class="r">% of time</th><th class="r">Avg h/wk</th></tr></thead><tbody>
        ${CATS.map((c, i) => `<tr class="grp" data-bpx="cat" data-i="${i}" aria-expanded="${ui.open.has(i)}"><td>${ui.open.has(i) ? "−" : "+"}</td><td>${esc(c.n)}</td><td><div class="tb"><span style="width:${(c.pct / 25) * 100}%;background:${c.c}"></span></div></td><td class="r">${fmt(c.pct)}%</td><td class="r">${fmt((c.pct / 100) * PER, 1)}</td></tr>
          ${c.apps.map((a) => `<tr class="sub${ui.open.has(i) ? "" : " hide"}" data-g="${i}"><td><i style="background:${c.c}"></i></td><td>${esc(a[0])}</td><td><div class="tb"><span style="width:${(a[1] / mxApp) * 100}%;background:var(--acc-300)"></span></div></td><td class="r">${fmt(a[1], a[1] % 1 ? 1 : 0)}%</td><td class="r">${fmt((a[1] / 100) * PER, 1)}</td></tr>`).join("")}`).join("")}
        </tbody></table></div>
      <div class="card ch"><div class="ch-head"><h3>Total active hours</h3><span class="r">this week</span></div>
        <div style="max-width:230px;margin:0 auto">${donut(CATS.map((c) => [c.n, c.pct, c.c]), fmt(ACTIVE_H), "hours total")}</div>
        <table class="ut" style="margin-top:12px"><tbody>${CATS.map((c) => `<tr><td style="width:14px;padding-right:0"><i style="display:block;width:8px;height:8px;border-radius:2px;background:${c.c}"></i></td><td>${esc(c.n)}</td><td class="r">${fmt((c.pct / 100) * ACTIVE_H)} h</td></tr>`).join("")}</tbody></table></div>
    </div>
    <div class="bpx-row bpx-2e">
      <div class="card ch" hidden><div class="ch-head"><h3>Capacity by team</h3><span class="sub">people by active hours a week</span><span class="r">people</span></div>
        <div class="ch-legend">${BANDS.map((b) => `<span><i style="background:${b[1]}"></i>${b[0]}</span>`).join("")}</div>${stack100(CAP)}
        <p class="ch-note">Customer Service has the most people over 40 hours and the most AI-ready hours: the first place where handing work to AI relieves overload. Teams under 10 people are grouped, and any group under 10 shows as "under 10", to protect privacy.</p></div>
      <div class="card ch"><div class="ch-head"><h3>What the org chart doesn't show</h3></div>
        <ul class="sg-list">${D.blueprint.hidden.map((h) => `<li><span><b style="font-weight:500;color:var(--ink-900);margin-right:8px">${esc(h[0])}</b>${esc(h[1])}</span><span>${esc(h[2])}</span></li>`).join("")}</ul></div>
    </div>`;
  };

  const LAYERS = [
    ["Organisation and roles", "Teams, roles, reporting lines and cost per hour.", "Workday, Okta", 96],
    ["Applications", "Which apps carry the work, for how long and in what order.", "Barry Monitor · window focus", 98],
    ["Activities and skills", "Every action classified into a skill and a kind of work.", "Monitor events + classifier", 89],
    ["Processes and variants", "Events stitched into cases, with paths, loops and exceptions.", "Case ids from Zendesk, SAP", 84],
    ["Decisions and policies", "Approval thresholds, rules and who signs off.", "Policies, AOPs, observed sign-offs", 77],
    ["Knowledge", "Procedures and examples an agent can follow.", "Knowledge Base v14", 71],
    ["Outcomes and KPIs", "Units of work, cycle times and targets.", "Zendesk, SAP, Salesforce", 88],
    ["Cost", "Hours × fully loaded cost, licences and rework.", "HR cost bands, finance", 92]];
  const SOURCES = [
    ["Gartner, Digital Twin of an Organization", "https://www.gartner.com/en/documents/8166629"],
    ["Celonis, Process Intelligence Graph", "https://docs.celonis.com/en/process-intelligence-graph.html"],
    ["Palantir, Ontology overview", "https://palantir.com/docs/foundry/ontology/overview/"],
    ["McKinsey, Agents, robots and us (2025)", "https://www.mckinsey.com/mgi/our-research/agents-robots-and-us-skill-partnerships-in-the-age-of-ai"],
    ["TheAgentCompany benchmark (2024)", "https://arxiv.org/abs/2412.14161"],
    ["HBR, time lost toggling between apps (2022)", "https://store.hbr.org/product/how-much-time-and-energy-do-we-waste-toggling-between-applications/H0777V"],
    ["ActivTrak, productivity benchmarks", "https://www.activtrak.com/blog/productivity-benchmarks"],
    ["Microsoft Viva Insights, privacy minimum group size", "https://learn.microsoft.com/en-us/viva/insights/advanced/setup-maint/privacy-settings"],
    ["APQC via Corpay, AP cost per invoice", "https://www.corpay.com/en-GB/resources/blog/ap-team-productivity-benchmarks"],
    ["Gartner, guardian agents (2025)", "https://www.gartner.com/en/newsroom/press-releases/2025-06-11-gartner-predicts-that-guardian-agents-will-capture-10-15-percent-of-the-agentic-ai-market-by-2030"],
    ["TM Forum, intent-based autonomy", "https://inform.tmforum.org/research-and-analysis/proofs-of-concept/operationalizing-intent-based-autonomy-at-level-4/"]];
  const method = () => `
    <div class="section-head" style="margin-top:0"><h2>The eight layers of the blueprint</h2><p>Each layer feeds entities in the graph. Confidence is how sure Barry is of that layer today.</p></div>
    <div class="layers">${LAYERS.map((l, i) => `<div><span class="eyebrow">Layer ${i + 1}</span><b>${l[0]}</b><p>${l[1]}</p><small>${l[2]}</small></div>`).join("")}</div>
    <div class="bpx-row bpx-2e">
      <div class="card ch"><div class="ch-head"><h3>Confidence by layer</h3><span class="sub">the line marks 80%, the bar to publish a layer</span></div>
        <div class="conf">${LAYERS.map((l) => `<div class="conf-row"><span>${l[0]}</span><div class="tb"><span style="width:${l[3]}%;background:${l[3] >= 80 ? "var(--ink-800)" : "var(--acc-400)"}"></span><em style="left:80%"></em></div><b>${l[3]}%</b></div>`).join("")}</div>
        <p class="ch-note">Decisions and knowledge are below 80%. They need a review with process owners before agents rely on them.</p></div>
      <div class="card ch"><div class="ch-head"><h3>Observed runs per process</h3><span class="sub">a process needs 200 runs before it is published</span></div>
        ${hbars(D.processes.filter((p) => p.status === "analysed").slice(0, 9).map((p) => [p.name, p.runs, p.runs >= 200 ? "var(--ink-800)" : "var(--acc-400)", `${fmt(p.runs)} runs`]), { mark: 200, label: "Observed runs per process" })}</div>
    </div>
    <div class="bpx-row bpx-2e">
      <div class="card ch"><div class="ch-head"><h3>What makes a blueprint accurate</h3></div>
        <ul class="sg-list">${[["Observe long enough", "2 weeks to calibrate, 4–6 for a baseline · day 18 of 30"], ["Cover a full business cycle", "month-end before cost figures are stated"], ["Observe everyone", `${D.org.seatsLive} of ${D.org.seats} seats live, ${Math.round((D.org.seatsLive / D.org.seats) * 100)}%`], ["Enough runs per process", "200 minimum, else marked low confidence"], ["Join metadata to system records", "ticket, order and invoice ids link events to outcomes"], ["Validate with process owners", "every published process signed off by its owner"], ["Re-observe after change", "monthly, against the day-1 baseline"]].map((x) => `<li><span>${x[0]}</span><span>${x[1]}</span></li>`).join("")}</ul></div>
      <div class="card ch"><div class="ch-head"><h3>Known sources of error</h3></div>
        <ul class="sg-list">${[["Work away from the laptop", "calls and in-person meetings estimated from calendars"], ["Small teams", "groups under 10 people are merged, so no one can be singled out"], ["Seasonality", "quarter-end not observed yet; Finance confidence is lower"], ["Rare variants", "exception paths seen fewer than 10 times are flagged"], ["Unlabelled work", "4% of hours not yet classified into a skill"], ["Metadata without content", "intent is inferred from app, order and timing, never from text"]].map((x) => `<li><span>${x[0]}</span><span>${x[1]}</span></li>`).join("")}</ul></div>
    </div>
    <section class="section">
      <div class="section-head"><h2>Research behind the model</h2><p>Entity names are Barry's own; each has neutral public use.</p></div>
      <div class="card ch"><ul class="sg-list">${SOURCES.map((s) => `<li><span>${esc(s[0])}</span><span><a href="${s[1]}" target="_blank" rel="noopener" style="text-decoration:underline">${esc(new URL(s[1]).hostname.replace("www.", ""))}</a></span></li>`).join("")}</ul></div>
    </section>`;

  /* ── Business intelligence views ────────────────────── */
  const SRC = { M: ["Monitor", "Measured by Barry Monitor on the laptops"], C: ["Connector", "Needs a system connected, such as HR, finance or ticketing"], S: ["Shield", "Measured by Barry Shield"] };
  const src = (k) => k.split("+").map((x) => `<span class="bi-src s-${x}" title="${SRC[x][1]}">${SRC[x][0]}</span>`).join("");
  // tile: label, value, sub line, sources, benchmark [text, url]
  const bt = (l, v, sub, s, bench) => `<div class="card bi-t"><div class="bi-th"><span>${l}</span></div><div class="bi-v">${v}</div><div class="bi-s">${sub}</div>${bench ? `<div class="bi-b">${bench[1] ? `<a href="${bench[1]}" target="_blank" rel="noopener">${esc(bench[0])}</a>` : esc(bench[0])}</div>` : ""}<div class="bi-f">${src(s)}</div></div>`;
  const eur = (v) => (v >= 1e6 ? `€${fmt(v / 1e6, 2)}M` : v >= 1e4 ? `€${fmt(v / 1000)}k` : `€${fmt(v, v < 100 ? 2 : 0)}`);
  const perYear = (h) => h * D.blueprint.hourCost * D.blueprint.weeks;
  const wavg = (rows, k, w) => rows.reduce((a, r) => a + r[k] * r[w], 0) / rows.reduce((a, r) => a + r[w], 0);
  const none = () => `<div class="card locked"><span class="eyebrow">Blueprint</span><h1>Builds after 30 days</h1><p>${esc(D.org.name)} needs a full month of observation and its HR, ticketing and finance systems connected before these views fill in.</p></div>`;
  const T = () => BI.teams.map((t) => ({ n: t[0], ppl: t[1], h: t[2], bands: t[3], sw: t[4], focus: t[5], meet: t[6], after: t[7], ready: t[8], rework: t[9], conform: t[10], know: t[11], attr: t[12], ai: t[13] }));
  const licences = () => BI.apps.filter((a) => a[3]).map((a) => ({ n: a[0], seats: a[3], act: a[4], price: a[5], spend: a[3] * a[5] * 12, idle: (a[3] - a[4]) * a[5] * 12, use: Math.round((a[4] / a[3]) * 100) }));
  const flows = () => (D.processes || []).filter((p) => BI.flow[p.id]).map((p) => { const f = BI.flow[p.id]; return { id: p.id, n: p.name, team: p.team, vol: f[0], h: f[1], cycle: f[2], fe: f[3], rw: f[4], ho: f[5], ex: f[6], cpu: f[7], unit: f[8] }; });
  const BENCH = {
    focus: ["ActivTrak 2025: focus efficiency fell from 65% to 62%", "https://www.activtrak.com/news/press-release-sotw-2025/"],
    switch: ["HBR 2022: about 1,200 app toggles a day, about 9% of work time", "https://hbr.org/2022/08/how-much-time-and-energy-do-we-waste-toggling-between-applications"],
    comm: ["Microsoft Work Trend Index 2023: 57% of time in Microsoft 365 goes to communicating", "https://www.microsoft.com/en-us/worklab/work-trend-index/will-ai-fix-work"],
    meet: ["Microsoft Work Trend Index 2025: people are interrupted every 2 minutes", "https://www.microsoft.com/en-us/worklab/work-trend-index/breaking-down-infinite-workday"],
    licence: ["Zylo 2025: 53% of SaaS licences go unused or under-used", "https://zylo.com/news/2025-saas-management-index"],
    apps: ["Okta 2025: companies under 2,000 people use 71 apps on average", "https://www.okta.com/en-gb/newsroom/articles/businesses-at-work-2025/"],
    labour: ["Eurostat 2024: average hourly labour cost €33.5 in the EU", "https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20250328-1"],
    ap: ["Ardent Partners 2024: invoice cycle 10.1 days on average, 3.4 for the best", "https://tradeshift.com/solutions/ap-automation-software/reports/ardent-report-kpis/"],
    exc: ["Ardent Partners 2025: invoice exception rate 14% on average, 9% for the best", "https://www.tungstenautomation.com/learn/blog/ai-in-accounts-payable-metrics-that-matter"],
    flow: ["Scrum.org 2024: flow efficiency is often 15–25%", "https://www.scrum.org/resources/blog/flow-efficiency-hidden-metric-exposing-your-product-bottlenecks"],
    turnover: ["Gallup 2019: replacing someone costs 0.5 to 2 times their salary", "https://www.gallup.com/workplace/247391/fixable-problem-costs-businesses-trillion.aspx"],
    cap: ["ActivTrak 2025: about 70% of people show healthy work patterns", "https://www.activtrak.com/news/press-release-sotw-2025/"],
    tech: ["McKinsey 2025: technology could automate 57% of US work hours", "https://www.mckinsey.com/mgi/our-research/agents-robots-and-us-skill-partnerships-in-the-age-of-ai"],
    agents: ["TheAgentCompany 2024: the best agents finish about 30% of realistic office tasks", "https://arxiv.org/abs/2412.14161"],
    adopt: ["Microsoft Work Trend Index 2024: 75% of knowledge workers use AI, 78% of them bring their own", "https://news.microsoft.com/source/2024/05/08/microsoft-and-linkedin-release-the-2024-work-trend-index-on-the-state-of-ai-at-work/"],
    shadow: ["Cyberhaven 2024: 73.8% of workplace ChatGPT accounts are personal", "https://www.prnewswire.com/news-releases/cyberhaven-report-surge-in-shadow-ai-accounts-poses-fresh-risks-to-corporate-data-302151221.html"],
    roi: ["Gartner 2025: over 40% of agentic AI projects will be cancelled by 2027", "https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027"]
  };
  const unapprovedShare = () => { const w = D.security.weeks[D.security.weeks.length - 1]; return (w[3] / (w[1] + w[2] + w[3])) * 100; };
  const ssoShare = () => (D.security.rules.find((r) => r.id === "p3") || { ok: 0 }).ok;

  // Board summary: one row of numbers a leadership team asks for first, plus three things to act on.
  function summary() {
    if (!BI) return "";
    const ts = T(), cap = Math.round((ts.reduce((a, t) => a + t.bands[1], 0) / ts.reduce((a, t) => a + t.ppl, 0)) * 100);
    const ai = BI.ai, worst = ts.slice().sort((a, b) => b.bands[2] * b.ready - a.bands[2] * a.ready)[0], lic = licences(), idle = lic.reduce((a, l) => a + l.idle, 0);
    const fl = flows().sort((a, b) => b.ex * b.h - a.ex * a.h)[0];
    return `<div class="bi-sum">
        ${bt("Hours observed", `${fmt(ACTIVE_H)}<small> h/wk</small>`, `${D.org.seatsLive} of ${D.org.seats} laptops · ${DAYS} days`, "M")}
        ${bt("Cost of work", eur(perYear(ACTIVE_H)), `a year at €${D.blueprint.hourCost} an hour`, "M+C")}
        ${bt("AI-ready today", `${fmt(ai.ready)}<small> h/wk</small>`, `${Math.round((ai.ready / ACTIVE_H) * 100)}% of hours · ${eur(perYear(ai.ready))} a year`, "M")}
        ${bt("Realistic in year 1", eur(perYear(ai.realistic)), `${fmt(ai.realistic)} h/wk after testing and ramp-up`, "M")}
        ${bt("Capacity balance", `${cap}%`, "of people in the 30–40 h band", "M")}
        ${bt("Data confidence", "87%", `${BI.processCoverage}% of hours mapped to a process`, "M+C")}
      </div>
      <div class="card bi-act"><span class="eyebrow">Three things to act on</span><ol>
        <li><b>${esc(worst.n)} is stretched.</b> ${Math.round((worst.bands[2] / worst.ppl) * 100)}% of the team works over 40 hours, and ${fmt(worst.ready)} of its hours a week are AI-ready. Start there. <a class="link" href="#/blueprint/capacity">Capacity</a></li>
        <li><b>${esc(fl.n)} breaks most often.</b> ${fl.ex}% of cases leave the happy path, costing €${fmt(fl.cpu, 2)} per ${esc(fl.unit)}. Fix the exceptions before handing it to an agent. <a class="link" href="#/blueprint/flow">How work flows</a></li>
        <li><b>${eur(idle)} a year goes on idle licences.</b> ${lic.filter((l) => l.use < 60).map((l) => l.n).join(", ")} are mostly unused. <a class="link" href="#/blueprint/tools">Tools and cost</a></li>
      </ol></div>`;
  }

  function flowTab() {
    if (!BI) return none();
    const fs = flows(), byVol = (k) => wavg(fs, k, "h");
    const mapped = fs.reduce((a, f) => a + f.h, 0);
    return `<div class="bi-sum">
        ${bt("Process coverage", `${BI.processCoverage}%`, `${fmt(mapped)} of ${fmt(ACTIVE_H)} h/wk traced to a mapped process`, "M+C")}
        ${bt("Flow efficiency", `${Math.round(byVol("fe"))}%`, "time a case is worked on ÷ time it is open", "M+C", BENCH.flow)}
        ${bt("Rework", `${Math.round(byVol("rw"))}%`, "results redone within 14 days, in mapped processes", "C")}
        ${bt("Exceptions", `${Math.round(byVol("ex"))}%`, "cases off the happy path, in mapped processes", "M+C", BENCH.exc)}
      </div>
      <div class="card tbl-scroll"><table class="table bi-table"><thead><tr><th>Process</th><th>Team</th><th class="right">Volume a week</th><th class="right">Hours a week</th><th>Cycle time</th><th class="right">Flow efficiency</th><th class="right">Rework</th><th class="right">Hand-offs</th><th class="right">Exceptions</th><th class="right">Cost per unit</th></tr></thead><tbody>
        ${fs.sort((a, b) => b.h - a.h).map((f) => `<tr><td><a class="cell-link" href="#/process/${f.id}"><b>${esc(f.n)}</b></a></td><td class="muted">${esc(f.team)}</td><td class="right num">${fmt(f.vol)}</td><td class="right num">${fmt(f.h)} h</td><td class="muted">${esc(f.cycle)}</td>
          <td class="right"><span class="bi-meter"><i style="width:${f.fe}%"></i></span><span class="num">${f.fe}%</span></td><td class="right num${f.rw >= 14 ? " bi-bad" : ""}">${f.rw}%</td><td class="right num">${fmt(f.ho, 1)}</td><td class="right num${f.ex >= 25 ? " bi-bad" : ""}">${f.ex}%</td><td class="right num">€${fmt(f.cpu, 2)}<small class="muted"> /${esc(f.unit)}</small></td></tr>`).join("")}
      </tbody></table></div>
      <p class="ch-note">Volume and cycle time come from Zendesk, SAP and Salesforce, joined to Barry Monitor events by case id (${BI.coverage.caseJoin}% of cases joined). Cost per unit is the process's hours × €${D.blueprint.hourCost} ÷ units. Processes worked by fewer than 10 people show totals only. Invoice benchmark: <a class="link" href="${BENCH.ap[1]}" target="_blank" rel="noopener">${esc(BENCH.ap[0])}</a>.</p>`;
  }

  function focusTab() {
    if (!BI) return none();
    const ts = T(), sw = wavg(ts, "sw", "h"), fo = wavg(ts, "focus", "h"), after = wavg(ts, "after", "h"), meetH = ts.reduce((a, t) => a + t.meet * t.ppl, 0);
    const comm = BI.apps.filter((a) => /Email|Meetings/.test(a[2])).reduce((a, x) => a + x[1], 0);
    return `<div class="bi-sum">
        ${bt("Context switching", `${fmt(sw, 1)}<small>/h</small>`, "app switches per active hour", "M", BENCH.switch)}
        ${bt("Focus time", `${Math.round(fo)}%`, "of active time in blocks of 25 min or more", "M", BENCH.focus)}
        ${bt("Meetings", `${fmt(meetH)}<small> h/wk</small>`, `${fmt(meetH / D.org.seatsLive, 1)} h a person, on the laptop`, "M+C", BENCH.meet)}
        ${bt("Communication", `${Math.round((comm / ACTIVE_H) * 100)}%`, "of hours in email, chat and meetings", "M", BENCH.comm)}
        ${bt("After hours", `${Math.round(after)}%`, "of active time outside 08:00–18:00", "M")}
      </div>
      <div class="bpx-row bpx-2" style="margin-top:0">
        <div class="card ch"><div class="ch-head"><h3>Focus time by team</h3><span class="sub">share of active time in blocks of 25 min or more</span></div>${hbars(ts.map((t) => [t.n, t.focus, "var(--acc-700)", `${t.focus}%`]), { max: 60, label: "Focus time by team" })}</div>
        <div class="card ch"><div class="ch-head"><h3>Meeting hours a person</h3><span class="sub">a week, on the laptop</span></div>${hbars(ts.map((t) => [t.n, t.meet, "var(--acc-500)", `${fmt(t.meet, 1)} h`]), { max: 7, label: "Meeting hours by team" })}</div>
      </div>
      <div class="card tbl-scroll"><table class="table bi-table"><thead><tr><th>Team</th><th class="right">Switches an hour</th><th class="right">Focus time</th><th class="right">Meetings a person</th><th class="right">After hours</th></tr></thead><tbody>
        ${ts.map((t) => `<tr><td><b>${esc(t.n)}</b></td><td class="right num">${fmt(t.sw, 1)}</td><td class="right num">${t.focus}%</td><td class="right num">${fmt(t.meet, 1)} h</td><td class="right num${t.after >= 12 ? " bi-bad" : ""}">${t.after}%</td></tr>`).join("")}
      </tbody></table></div>
      <p class="ch-note">Customer Service switches most and focuses least: tickets pull people between Zendesk, Salesforce and Outlook. Calls away from the laptop are added from calendars once Microsoft 365 is connected. Team totals only, never a person.</p>`;
  }

  function capacityTab() {
    if (!BI) return none();
    const ts = T(), ppl = ts.reduce((a, t) => a + t.ppl, 0), over = ts.reduce((a, t) => a + t.bands[2], 0), cap = ts.reduce((a, t) => a + t.bands[1], 0);
    const attr = wavg(ts, "attr", "ppl"), freed = BI.ai.realistic;
    return `<div class="bi-sum">
        ${bt("Capacity balance", `${Math.round((cap / ppl) * 100)}%`, "of people in the 30–40 h band", "M", BENCH.cap)}
        ${bt("Over 40 hours", `${Math.round((over / ppl) * 100)}%`, `${over} people, ${Math.round((ts[0].bands[2] / over) * 100)}% of them in Customer Service`, "M")}
        ${bt("Attrition", `${Math.round(attr)}%`, "people who left in the last 12 months", "C")}
        ${bt("Cost of turnover", `${eur(BI.cost.turnover[0])}–${eur(BI.cost.turnover[1])}`, "a year, at 0.5–2× salary per leaver", "C", BENCH.turnover)}
        ${bt("Hours to redeploy", `${fmt(freed)}<small> h/wk</small>`, "freed in year 1, about " + Math.round(freed / 34) + " people's time", "M")}
      </div>
      <div class="bpx-row bpx-2" style="margin-top:0">
        <div class="card ch"><div class="ch-head"><h3>Capacity by team</h3><span class="sub">people by active hours a week</span></div>
          <div class="ch-legend">${BANDS.map((b, i) => `<span><i style="background:${b[1]}"></i>${b[0]} · ${bandPct(i)}%</span>`).join("")}</div>${stack100(CAP)}
          <p class="ch-note">Groups under 10 people show as "under 10".</p></div>
        <div class="card ch"><div class="ch-head"><h3>People by active hours a week</h3><span class="r">${D.org.seatsLive} people</span></div>${histogram()}</div>
      </div>
      <div class="bpx-row bpx-2" style="margin-top:0">
        <div class="card ch"><div class="ch-head"><h3>Attrition by team</h3><span class="sub">last 12 months, from Workday</span></div>${hbars(ts.map((t) => [t.n, t.attr, t.attr >= 18 ? "var(--coral-500)" : "var(--acc-600)", `${t.attr}%`]), { max: 30, label: "Attrition by team" })}</div>
        <div class="card ch"><div class="ch-head"><h3>Where freed hours go</h3><span class="sub">agreed with team leads</span></div>${hbars(BI.ret.redeploy.map(([l, v]) => [l, v, l.startsWith("Not") ? "var(--paper-500)" : "var(--acc-700)", `${v}% · ${fmt((freed * v) / 100)} h`]), { max: 100, label: "Redeployment plan", L: 210 })}
          <p class="ch-note">Hours that aren't given a new job tend to disappear. Barry tracks them each month against this plan.</p></div>
      </div>`;
  }

  function toolsTab() {
    if (!BI) return none();
    const lic = licences().sort((a, b) => b.idle - a.idle), spend = lic.reduce((a, l) => a + l.spend, 0), idle = lic.reduce((a, l) => a + l.idle, 0);
    const use = Math.round((lic.reduce((a, l) => a + l.act, 0) / lic.reduce((a, l) => a + l.seats, 0)) * 100), fs = flows();
    return `<div class="bi-sum">
        ${bt("Cost of work", eur(perYear(ACTIVE_H)), `${fmt(ACTIVE_H)} h/wk × €${D.blueprint.hourCost} × ${D.blueprint.weeks} weeks`, "M+C", BENCH.labour)}
        ${bt("Licence spend", eur(spend), `a year on ${lic.length} paid apps`, "C")}
        ${bt("Licences in use", `${use}%`, "seats active in the last 30 days", "M+C", BENCH.licence)}
        ${bt("Idle licences", eur(idle), "a year on seats nobody used in 30 days", "M+C")}
        ${bt("Apps in use", BI.appsInUse, `${BI.appsFor95} of them carry 95% of the hours`, "M", BENCH.apps)}
      </div>
      <div class="bpx-row bpx-2" style="margin-top:0">
        <div class="card ch"><div class="ch-head"><h3>Cost per unit of work</h3><span class="sub">process hours × €${D.blueprint.hourCost} ÷ units</span></div>
          ${hbars(fs.filter((f) => f.cpu < 60).sort((a, b) => b.cpu - a.cpu).map((f) => [f.n, f.cpu, "var(--acc-700)", `€${fmt(f.cpu, 2)} /${f.unit}`]), { label: "Cost per unit", L: 190, VR: 150 })}
          <p class="ch-note">Not shown at this scale: new vendor €${fmt(BI.flow.vendors[7])} and new hire €${fmt(BI.flow.onboarding[7])} each.</p></div>
        <div class="card ch"><div class="ch-head"><h3>Tools that overlap</h3><span class="sub">paying twice for the same job</span></div>
          <ul class="sg-list">${BI.overlaps.map((o) => `<li><span><b style="font-weight:500;color:var(--ink-900)">${esc(o[0])} and ${esc(o[1])}</b></span><span>${esc(o[2])}</span></li>`).join("")}</ul></div>
      </div>
      <div class="card tbl-scroll"><table class="table bi-table"><thead><tr><th>App</th><th class="right">Paid seats</th><th class="right">Active in 30 days</th><th class="right">In use</th><th class="right">€ a seat a month</th><th class="right">Spend a year</th><th class="right">Idle a year</th></tr></thead><tbody>
        ${lic.map((l) => `<tr><td><b>${esc(l.n)}</b></td><td class="right num">${fmt(l.seats)}</td><td class="right num">${fmt(l.act)}</td><td class="right"><span class="bi-meter"><i style="width:${l.use}%"></i></span><span class="num${l.use < 60 ? " bi-bad" : ""}">${l.use}%</span></td><td class="right num">€${fmt(l.price, l.price % 1 ? 2 : 0)}</td><td class="right num">${eur(l.spend)}</td><td class="right num">${eur(l.idle)}</td></tr>`).join("")}
      </tbody></table></div>
      <p class="ch-note">Seats and prices are estimates until the finance system is connected. Active use comes from Barry Monitor and Okta sign-ins. Idle seats are counted, never named.</p>`;
  }

  // Shown at the top of "What AI can take": the potential ladder and how people already use AI.
  function aiPanel() {
    if (!BI) return "";
    const ai = BI.ai, ts = T();
    return `<div class="bi-sum">
        ${bt("Technical potential", `${fmt(ai.technical)}<small> h/wk</small>`, `${Math.round((ai.technical / ACTIVE_H) * 100)}% of hours, if every capable task moved`, "M", BENCH.tech)}
        ${bt("Ready today", `${fmt(ai.ready)}<small> h/wk</small>`, `${Math.round((ai.ready / ACTIVE_H) * 100)}% · skills an agent can run now`, "M", BENCH.agents)}
        ${bt("Realistic in year 1", `${fmt(ai.realistic)}<small> h/wk</small>`, `${Math.round(ai.liveSuccess * 100)}% live success × ${Math.round(ai.rampY1 * 100)}% ramp-up · ${eur(perYear(ai.realistic))}`, "M")}
        ${bt("People using AI weekly", `${ai.adoptionPct}%`, `${ai.adoptionUsers} people in approved tools`, "S", BENCH.adopt)}
        ${bt("Unapproved AI", `${fmt(unapprovedShare(), 1)}%`, `of AI sessions · ${ssoShare()}% sign in with company SSO`, "S", BENCH.shadow)}
      </div>
      <div class="bpx-row bpx-2" style="margin-top:0">
        <div class="card ch"><div class="ch-head"><h3>From potential to realistic</h3><span class="r">h/wk</span></div>${hbars([["Technical potential", ai.technical, "var(--acc-300)", `${fmt(ai.technical)} h`], ["Ready today", ai.ready, "var(--acc-600)", `${fmt(ai.ready)} h`], ["Realistic in year 1", ai.realistic, "var(--acc-900)", `${fmt(ai.realistic)} h`]], { label: "AI potential ladder", L: 170, VR: 90 })}
          <p class="ch-note">Studies put the technical ceiling high, but agents finish far fewer real tasks. Barry plans on the realistic line and raises it as agents prove themselves in the simulation.</p></div>
        <div class="card ch"><div class="ch-head"><h3>AI-ready hours and AI use by team</h3><span class="sub">bar: AI-ready h/wk · right: people using AI weekly</span></div>${hbars(ts.map((t) => [t.n, t.ready, "var(--acc-700)", `${fmt(t.ready)} h · ${t.ai}% use AI`]), { label: "AI-ready hours by team", VR: 150 })}</div>
      </div>`;
  }

  // Shown at the end of "Plan and return": what has actually come back, next to what was modelled.
  function returnPanel(liveH) {
    if (!BI) return "";
    const ai = BI.ai, modelled = perYear(ai.realistic), inv = BI.ret.investmentY1, realised = perYear(liveH);
    const roi = (modelled - inv) / inv, pay = inv / (modelled / 12);
    return `<section class="section"><div class="section-head"><h2>Realised return</h2><p>Modelled value only counts once it shows up in the hours. Measured monthly against the day-1 baseline.</p></div>
      <div class="bi-sum">
        ${bt("Modelled, year 1", eur(modelled), `${fmt(ai.realistic)} h/wk handed to AI`, "M")}
        ${bt("Realised so far", liveH ? eur(realised) : "—", liveH ? `${fmt(liveH)} h/wk from agents at work, as a yearly run-rate` : "no agents at work yet", "M")}
        ${bt("Investment, year 1", eur(inv), "Barry, set-up and people's time", "C")}
        ${bt("Return on investment", `${fmt(roi, 1)}×`, `pays back in about ${fmt(pay, 1)} months, if the model holds`, "M+C", BENCH.roi)}
      </div></section>`;
  }

  function coverageCard() {
    if (!BI) return "";
    const c = BI.coverage;
    return `<div class="bpx-row bpx-2e"><div class="card ch"><div class="ch-head"><h3>What the numbers are built on</h3><span class="sub">a figure is published once its data reaches 80%</span></div>
      <ul class="sg-list">${[["Laptops reporting", `${D.org.seatsLive} of ${D.org.seats} · ${Math.round((D.org.seatsLive / D.org.seats) * 100)}%`], ["Days observed", `${DAYS} of 30`], ["Events", c.events], ["Hours classified into a kind of work", `${c.classified}%`], ["Hours mapped to a process", `${BI.processCoverage}%`], ["Cases joined to system records", `${c.caseJoin}%`]].map((x) => `<li><span>${x[0]}</span><span>${x[1]}</span></li>`).join("")}</ul></div>
      <div class="card ch"><div class="ch-head"><h3>Connected systems</h3><span class="sub">each one adds figures Barry Monitor can't see</span></div>
      <ul class="sg-list">${c.connectors.map(([k, v, ok]) => `<li><span>${k}</span><span class="${ok ? "" : "muted"}">${ok ? `${esc(v)} ✓` : `${esc(v === "not connected" ? "Not connected" : v)} · not connected yet`}</span></li>`).join("")}</ul>
      <p class="ch-note">Calendar adds meetings away from the laptop. Finance adds real licence prices and the cost of each team.</p></div></div>`;
  }

  /* ── Interaction ────────────────────────────────────── */
  const $ = (s) => document.querySelector(s);
  function setMetric(k) { ui.metric = k; const t = $("#bpx-tiles"); if (t) t.innerHTML = M.map(tile).join(""); const d = $("#bpx-detail"); if (d) d.innerHTML = detail(); }
  function setNode(k) { ui.node = k; const g = $("#bpx-graph"); if (g) g.innerHTML = graph(k); const s = $("#bpx-side"); if (s) s.innerHTML = side(k); }
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-bpx]"); if (!el) return;
    const k = el.dataset.k;
    switch (el.dataset.bpx) {
      case "metric": if ($("#bpx-tiles")) setMetric(k); else { ui.metric = k; location.hash = "#/blueprint/overview"; } break;
      case "node": setNode(k); break;
      case "goto-node": ui.node = k; if ($("#bpx-graph")) { setNode(k); $("#bpx-graph").scrollIntoView({ behavior: "smooth", block: "center" }); } else location.hash = "#/blueprint/graph"; break;
      case "cat": { const i = +el.dataset.i; ui.open.has(i) ? ui.open.delete(i) : ui.open.add(i); document.querySelectorAll(`tr.sub[data-g="${i}"]`).forEach((r) => r.classList.toggle("hide", !ui.open.has(i))); el.firstElementChild.textContent = ui.open.has(i) ? "−" : "+"; el.setAttribute("aria-expanded", ui.open.has(i)); break; }
    }
  });
  document.addEventListener("keydown", (ev) => { if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches && ev.target.matches("g.sg-node")) { ev.preventDefault(); setNode(ev.target.dataset.k); } });

  window.BARRY_BP = { E, M, EDGES, tabs: { overview: () => summary() + overview(), graph: graphTab, work, method: () => method() + coverageCard(), flow: flowTab, focus: focusTab, capacity: capacityTab, tools: toolsTab }, aiPanel, returnPanel,
    meta: () => [["Observed", `${DAYS} days`], ["Seats", `${D.org.seatsLive} of ${D.org.seats}`], ["Events", "2.4M"], ["Workflows", "146"], ["Confidence", "87%"]] };
})();
