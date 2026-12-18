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
      stat: ["2.4M", "events"], m: ["App switches per hour", "24.9", 57],
      kv: [["2.4M", "events observed"], ["21", "apps"], ["61%", "of work outside a system of record"], ["24.9", "app switches an hour"]],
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
      from: ["Tasks profiled on six dimensions", "App actions: read, write, search", "MCP tools and APIs"],
      stat: ["212", "skills"], m: ["Hours that are AI-ready", "34%", 34],
      kv: [["212", "distinct skills"], ["34%", "of hours AI-ready"], ["58", "callable over MCP today"], ["6", "profile dimensions"]],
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
    { k: "switch", e: "context", n: "Context switching", v: 24.9, b: 26.1, t: 20, u: "/h", up: 0, z: 1.4, d: 1,
      def: "Average app switches per active hour, per person, as Barry Monitor reports it: the mean of working days with data.",
      f: "app focus changes ÷ active hours", data: "Barry Monitor org metrics: average context switches and its daily trend",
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
      f: "hours on skills rated agent-ready ÷ all observed hours", data: "Tasks by work profile and hand-over rung, simulation and dry-run success",
      bench: "McKinsey puts technical potential at 57% of US work hours (2025), but the best agents finish about 30% of realistic office tasks (TheAgentCompany, 2024). Ready today is far below potential.", why: "The ceiling for what AI can take on now, in hours and euros." },
    { k: "rework", e: "result", n: "Rework rate", v: 14, b: 16, t: 8, u: "%", up: 0, z: 0.8,
      def: "Share of results reopened, reversed or corrected within 14 days. The inverse is first-time-right.",
      f: "results redone within 14 days ÷ all results", data: "System end states over time, verifier outcomes",
      bench: "No public absolute figure. Track against the day-1 baseline, per process.", why: "Rework is pure waste, and an agent copying today's work would copy it too." },
    { k: "coverage", e: "orchestrator", n: "Hours on mapped processes", v: 32, b: 18, t: 60, u: "%", up: 1, z: 1.0,
      def: "Share of observed hours that trace to a mapped process with a unit of work. Outside it, Barry can say where time goes but not what it produces.",
      f: "hours in cases joined to a system record ÷ all observed hours", data: "Barry Monitor hours, case ids from Zendesk, SAP and Salesforce",
      bench: "No public standard. Process-mining teams treat a process as analysable once most of its cases join to a system record.", why: "Cost per unit, rework and cycle time are only as good as this coverage." },
    { k: "unit", e: "outcome", n: "Cost per resolved ticket", v: 6.1, b: 6.6, t: 4.9, u: "€", pre: 1, up: 0, z: 0.1, d: 2,
      def: "Cost of the hours that go into one unit of work, across every team that touches it. The headline unit is a resolved Customer Service ticket; each team has its own unit.",
      f: "(hours on the process × hourly rate of each role) ÷ units. €48 average until HR rates are connected", data: "Observed hours, hourly cost, units from Zendesk",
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
  const OV = D.blueprint.metrics || {}; // a client workspace brings its own values, baselines and targets
  M.forEach((m) => { if (OV[m.k]) Object.assign(m, OV[m.k]); });
  M.forEach((m) => { m.s = series(m.b, m.v, m.z); });
  M.splice(M.findIndex((x) => x.k === "policy"), 1); // agent limits belong to step 4, not the step-1 Blueprint
  ["forecast", "capacity"].forEach((k) => M.splice(M.findIndex((x) => x.k === k), 1)); // forecast belongs to step 3; capacity lives on its own tab
  const ORDER = ["unit", "rework", "coverage", "ready", "knowledge", "conform", "align", "switch"];
  M.sort((a, b) => ORDER.indexOf(a.k) - ORDER.indexOf(b.k));
  const MK = Object.fromEntries(M.map((m) => [m.k, m]));
  const TEAMS = D.blueprint.bi ? D.blueprint.bi.teams.map((t) => t[0]) : ["Customer Service", "Finance", "Sales", "Operations", "HR", "Engineering"];
  const SPLIT = { align: [74, 78, 63, 72, 58, 69], switch: [28.6, 22.0, 27.0, 24.0, 20.9, 19.0], coverage: [45, 40, 22, 34, 11, 8], conform: [58, 71, 49, 66, 61, 55],
    capacity: [52, 61, 55, 63, 72, 59], ready: [41, 39, 27, 37, 22, 18], rework: [17, 9, 12, 15, 8, 11],
    unit: [6.1, 9.8, 4.3, 7.2, 0, 0], forecast: [88, 94, 90, 89, 85, 0], knowledge: [62, 71, 44, 58, 49, 63], policy: [97.9, 98.6, 94.2, 97.1, 96.4, 95.8] };
  Object.assign(SPLIT, D.blueprint.split || {}); // a client workspace brings its own split by group
  const UNIT_LBL = D.blueprint.unitLabels || ["per ticket", "per invoice", "per lead", "per order exception", "per new hire", ""];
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
  const CAP = BI ? BI.teams.map((t) => [t[0], t[1], t[3]]) : [["Customer Service", 128, [38, 66, 24]], ["Finance", 64, [12, 39, 13]], ["Sales", 82, [23, 45, 14]], ["Operations", 58, [12, 37, 9]], ["HR", 36, [7, 26, 3]], ["Engineering", 44, [8, 26, 10]]];
  const bandPct = (i) => { const tot = CAP.reduce((a, t) => a + t[1], 0); return Math.round((CAP.reduce((a, t) => a + t[2][i], 0) / tot) * 100); };
  const HIST = [[15, 6], [20, 14], [25, 31], [27.5, 60], [30, 49], [32.5, 58], [35, 71], [37.5, 64], [40, 46], [42.5, 33], [45, 22], [50, 6]].map(([x, n]) => [x, Math.round((n * (D.org.seatsLive || 412)) / 412)]); // people by active hours, scaled to this workspace
  const RULES = D.blueprint.rules;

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
  function heat() { // how rule-bound each team's work is, share of observed hours
    const teams = D.blueprint.ruleTeams || D.blueprint.teams, w = 640, L = 150, cw = (w - L) / RULES.length, rh = 32, h = 24 + teams.length * rh;
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="How rule-bound each team's work is">${RULES.map((k, j) => `<text x="${L + j * cw + cw / 2}" y="12" text-anchor="middle">${esc(k[1])}</text>`).join("")}
      ${teams.map((t, i) => `<text class="lbl" x="0" y="${24 + i * rh + 19}">${esc(t[0])}</text>${t[2].map((v, j) => `<rect x="${L + j * cw + 2}" y="${24 + i * rh + 2}" width="${cw - 4}" height="${rh - 4}" rx="3" style="fill:var(--acc-700);fill-opacity:${(0.06 + (v / 48) * 0.84).toFixed(2)}"/><text x="${L + j * cw + cw / 2}" y="${24 + i * rh + 20}" text-anchor="middle" style="fill:${v > 30 ? "var(--bg)" : "var(--ink-800)"}">${v}%</text>`).join("")}`).join("")}</svg>`;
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
  const ui = { metric: "unit", node: "intent", open: new Set([0, 1]) };
  const delta = (m) => { const dv = m.v - m.b, good = m.up ? dv >= 0 : dv <= 0; return `<span class="${good ? "up" : "down"}">${dv >= 0 ? "+" : "−"}${m.u === "€" ? "€" : ""}${fmt(Math.abs(dv), m.d || 0)}${m.u === "%" ? " pts" : m.u === "/h" ? "/h" : ""}</span>`; };
  const tile = (m) => `<button class="mx${ui.metric === m.k ? " on" : ""}${["unit", "rework", "coverage"].includes(m.k) ? "" : m.k === "switch" ? "\" hidden data-x=\"" : " po"}" data-bpx="metric" data-k="${m.k}" aria-pressed="${ui.metric === m.k}">
      <span class="mx-top"><i>${String(M.indexOf(m) + 1).padStart(2, "0")}</i>${esc(m.n)}</span>
      <span class="mx-v">${val(m)}</span>
      <span class="mx-d">${delta(m)}<span>target ${val(m, m.t)}</span></span>
      ${spark(m.s, m.up)}</button>`;
  const tiles = () => M.filter((m) => !["switch", "ready"].includes(m.k)).map(tile).join(""); // AI-ready % is not a headline (rule R3)
  function detail() {
    const m = MK[ui.metric], e = EK[m.e], sp = SPLIT[m.k];
    const rows = TEAMS.map((t, i) => [t, sp[i], i === 0 ? "var(--acc-700)" : "var(--acc-400)", m.k === "unit" ? `€${fmt(sp[i], 2)} ${UNIT_LBL[i]}` : val(m, sp[i])]).filter((r) => r[1] > 0);
    const max = m.k === "unit" ? 12 : m.u === "%" ? 100 : Math.max(...sp, m.t) * 1.1;
    return `<div class="card mxd">
      <div><div class="ch-head"><h3>${esc(m.n)}</h3><span class="sub">by day, ${DAYS} days observed</span><span class="r">now ${val(m)} · ${delta(m)} since day 1</span></div>
        <div class="ch" style="padding:0">${lineChart(m)}</div>
        <div class="ch-head" style="margin:18px 0 8px"><h3>By team</h3><span class="sub">${m.k === "unit" ? "cost per unit of each team's main process" : "current value · tick marks the target"}</span></div>
        <div class="ch" style="padding:0">${hbars(rows, { max, mark: m.k === "unit" ? null : m.t, label: `${m.n} by team`, VR: m.k === "unit" ? 170 : 110 })}</div>
        ${m.k === "unit" && !D.blueprint.unitLabels ? `<p class="ch-note">HR's unit is a new hire: €210 of coordination time each, too large for this scale.</p>` : ""}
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

  const graphTab = () => `
    <div class="card sg">
      <div class="sg-canvas" id="bpx-graph">${graph(ui.node)}</div>
      <div class="sg-side" id="bpx-side">${side(ui.node)}</div>
    </div>
    <p class="ch-note">How work flows: an objective is expressed as an intent, the orchestrator plans it, agents call skills, results add up to outcomes, outcomes are measured against the objective, and feedback is stored in memory to inform the next context. Dashed lines are the Guardian's checks. Select an entity to see its data.</p>
    <section class="section">
      <div class="section-head"><h2>The 11 things an agent needs</h2><p>Used from step 3 on, when agents practise and run work. The company itself is described by the ten layers in Data and confidence.</p></div>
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
           ["Outcome", "Cost per refund €9.92 → €3.90 modelled", "€457k a year of capacity at €48 an hour, not cash"],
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
    ["Activities and skills", "Every action joined to a task and profiled on six dimensions.", "Monitor events + classifier", 89],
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
    <div class="section-head" style="margin-top:0"><h2>Where the data comes from</h2><p>Eight data layers feed the ten layers of the company. Confidence is how sure Barry is of each one today.</p></div>
    <div class="layers">${LAYERS.map((l, i) => `<div><span class="eyebrow">Layer ${i + 1}</span><b>${l[0]}</b><p>${l[1]}</p><small>${l[2]}</small></div>`).join("")}</div>
    <div class="bpx-row bpx-2e">
      <div class="card ch"><div class="ch-head"><h3>Confidence by layer</h3><span class="sub">the line marks 80%, the bar to publish a layer</span></div>
        <div class="conf">${LAYERS.map((l) => `<div class="conf-row"><span>${l[0]}</span><div class="tb"><span style="width:${l[3]}%;background:${l[3] >= 80 ? "var(--ink-800)" : "var(--acc-400)"}"></span><em style="left:80%"></em></div><b>${l[3]}%</b></div>`).join("")}</div>
        <p class="ch-note">Decisions and knowledge are below 80%. They need a review with process owners before agents rely on them.</p></div>
      <div class="card ch"><div class="ch-head"><h3>Observed runs per process</h3><span class="sub">a process needs 200 runs before it is published</span></div>
        ${hbars((BI && BI.procs ? flows().map((f) => ({ name: f.n, runs: f.vol })) : D.processes.filter((p) => p.status === "analysed")).slice(0, 9).map((p) => [p.name, p.runs, p.runs >= 200 ? "var(--ink-800)" : "var(--acc-400)", `${fmt(p.runs)} runs`]), { mark: 200, label: "Observed runs per process" })}</div>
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
  const none = () => (D.blueprint.observed
    ? `<div class="card locked"><span class="eyebrow">Blueprint</span><h1>Builds after 30 days</h1><p>${esc(D.org.name)} needs a full month of observation and its HR, ticketing and finance systems connected before these views fill in.</p></div>`
    : `<div class="card locked"><span class="eyebrow">Blueprint</span><h1>Needs Barry Monitor</h1><p>${esc(D.org.name)}'s plan doesn't include Barry Monitor yet, so there is no observed work to build a Blueprint from. Add Monitor and the first Blueprint is ready after 30 days.</p></div>`);
  const T = () => BI.teams.map((t) => ({ n: t[0], ppl: t[1], h: t[2], bands: t[3], sw: t[4], focus: t[5], meet: t[6], after: t[7], ready: t[8], rework: t[9], conform: t[10], know: t[11], attr: t[12], ai: t[13] }));
  const licences = () => BI.apps.filter((a) => a[3]).map((a) => ({ n: a[0], seats: a[3], act: a[4], price: a[5], spend: a[3] * a[5] * 12, idle: (a[3] - a[4]) * a[5] * 12, use: Math.round((a[4] / a[3]) * 100) }));
  // With a salaries file (salaries.js), cost per unit uses the process's own department rate instead of the €48 estimate.
  const payRate = (team) => (window.BARRY_PAY ? window.BARRY_PAY.rateFor(team) : null);
  const flows = () => (BI.procs || D.processes || []).filter((p) => BI.flow[p.id]).map((p) => { const f = BI.flow[p.id], pr = payRate(p.team); return { id: p.id, n: p.name, team: p.team, vol: f[0], h: f[1], cycle: f[2], fe: f[3], rw: f[4], ho: f[5], ex: f[6], cpu: pr != null && f[0] ? Math.round((f[1] * pr / f[0]) * 100) / 100 : f[7], unit: f[8] }; });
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
        ${fs.sort((a, b) => b.h - a.h).map((f) => `<tr><td>${procLink(f.id, `<b>${esc(f.n)}</b>`)}</td><td class="muted">${esc(f.team)}</td><td class="right num">${fmt(f.vol)}</td><td class="right num">${fmt(f.h)} h</td><td class="muted">${esc(f.cycle)}</td>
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
      <p class="ch-note">${esc(ts.slice().sort((a, b) => b.sw - a.sw)[0].n)} switches most: each unit of work pulls people between several systems. Calls away from the laptop are added from calendars once Microsoft 365 is connected. Team totals only, never a person.</p>`;
  }

  function capacityTab() {
    if (!BI) return none();
    const ts = T(), ppl = ts.reduce((a, t) => a + t.ppl, 0), over = ts.reduce((a, t) => a + t.bands[2], 0), cap = ts.reduce((a, t) => a + t.bands[1], 0);
    const attr = wavg(ts, "attr", "ppl"), freed = BI.ai.realistic;
    return `<div class="bi-sum">
        ${bt("Capacity balance", `${Math.round((cap / ppl) * 100)}%`, "of people in the 30–40 h band", "M", BENCH.cap)}
        ${bt("Over 40 hours", `${Math.round((over / ppl) * 100)}%`, `${over} people, ${Math.round((ts[0].bands[2] / over) * 100)}% of them in ${esc(ts[0].n)}`, "M")}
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
        <div class="card ch"><div class="ch-head"><h3>Cost per unit of work</h3><span class="sub">${payRate("") != null ? "process hours × each department's cost per person-hour ÷ units" : `process hours × €${D.blueprint.hourCost} ÷ units (estimate)`}</span></div>
          ${hbars(fs.filter((f) => f.cpu < 60).sort((a, b) => b.cpu - a.cpu).map((f) => [f.n, f.cpu, "var(--acc-700)", `€${fmt(f.cpu, 2)} /${f.unit}`]), { label: "Cost per unit", L: 190, VR: 150 })}
          ${BI.flow.vendors && BI.flow.onboarding ? `<p class="ch-note">Not shown at this scale: new vendor €${fmt(BI.flow.vendors[7])} and new hire €${fmt(BI.flow.onboarding[7])} each.</p>` : ""}</div>
        <div class="card ch"><div class="ch-head"><h3>Tools that overlap</h3><span class="sub">paying twice for the same job</span></div>
          <ul class="sg-list">${BI.overlaps.map((o) => `<li><span><b style="font-weight:500;color:var(--ink-900)">${esc(o[0])} and ${esc(o[1])}</b></span><span>${esc(o[2])}</span></li>`).join("")}</ul></div>
      </div>
      <div class="card tbl-scroll"><table class="table bi-table"><thead><tr><th>App</th><th class="right">Paid seats</th><th class="right">Active in 30 days</th><th class="right">In use</th><th class="right">€ a seat a month</th><th class="right">Spend a year</th><th class="right">Idle a year</th></tr></thead><tbody>
        ${lic.map((l) => `<tr><td><b>${esc(l.n)}</b></td><td class="right num">${fmt(l.seats)}</td><td class="right num">${fmt(l.act)}</td><td class="right"><span class="bi-meter"><i style="width:${l.use}%"></i></span><span class="num${l.use < 60 ? " bi-bad" : ""}">${l.use}%</span></td><td class="right num">€${fmt(l.price, l.price % 1 ? 2 : 0)}</td><td class="right num">${eur(l.spend)}</td><td class="right num">${eur(l.idle)}</td></tr>`).join("")}
      </tbody></table></div>
      <p class="ch-note">Seats and prices are estimates until the finance system is connected. Active use comes from Barry Monitor and Okta sign-ins. Idle seats are counted, never named.</p>`;
  }

  /* ── Work ledger: Barry's framework (research/framework-panel-50/FRAMEWORK-v1.0.md) ── */
  // Six questions about every task. Level 0 is easiest to hand over, level 3 hardest.
  const DIMS = [
    ["How repeatable", ["One main path", "A few paths", "Many paths", "One-off"], "Repetition index, path variants and spread of handle time, from Barry Monitor"],
    ["How rule-bound", ["Written rule", "Known exceptions", "Judgement", "Novel"], "The process owner's decision tag. Monitor flags approval dwell and how predictable the next step is"],
    ["How checkable", ["Checked automatically", "Quick human check", "Only by later outcome", "Not checkable"], "Automatic checks, QA samples and how long the outcome takes to show, from connected systems"],
    ["What's at stake", ["Undo in minutes", "Undo with effort", "Hard to undo", "Irreversible"], "Refunds, reopens and credit notes, finance's € threshold and the control register"],
    ["Who else it needs", ["Alone", "In sequence", "By sign-off", "Back and forth"], "Hand-offs and sign-offs per unit, and app switches per unit"],
    ["Where the know-how lives", ["In one system", "Across systems, written", "Across systems, unwritten", "In people"], "Knowledge-base coverage and look-ups per unit, team level only"]];
  const RUNGS = [["People only", "No agent involvement", "none"], ["Agent suggests", "Gathers, prepares and recommends", "read"],
    ["Agent drafts, a person approves each", "Nothing leaves without a person", "sandbox write"], ["Agent acts, a person samples", "A veto window; exceptions go to a person", "capped action"],
    ["Agent runs it, the owner answers", "Works to an outcome contract, every action logged", "action"]];
  const STAGES = ["Gather", "Make sense", "Decide", "Act"];
  const RS = [0, 0.3, 0.6, 0.85, 0.95]; // share of a stage's hours an agent takes at each rung
  const STATUS = { proven: ["Proven", "pill-live"], proof: ["In proof", "pill-building"], notyet: ["Not yet", "pill-draft"], remove: ["Removed", "pill-draft"] };
  const GRADES = { A: "Outcome-proven: joined to the system of record with an outcome", B: "Joined: desktop time joined to case ids", C: "Observed: Barry Monitor only", D: "Estimated: public task data, interviews or calendars" };
  const LEGAL = { minimal: "Minimal", transparency: "Transparency", "high-risk": "High-risk", prohibited: "Prohibited" };
  const headRung = (a) => Math.min(a.st[2], a.st[3]); // the headline rung is the lower of Decide and Act
  function ceilingOf(a) { // the highest rung this task may ever reach, and why
    const [, , chk, stake, , know] = a.p; let c = 4, why = "No ceiling";
    const cap = (r, w) => { if (r < c) { c = r; why = w; } };
    if (a.legal === "prohibited") cap(0, "Prohibited use");
    if (a.legal === "high-risk") cap(2, "EU AI Act high-risk: rung 2 until oversight duties are in place");
    if (stake === 3) cap(2, "Irreversible: a person approves each one");
    if (stake === 2) cap(3, "Hard to undo: never runs alone");
    if (chk === 3) cap(1, "Not checkable");
    if (know === 3) cap(1, "Know-how lives in people: playbook first");
    return [c, why];
  }
  const capH = (a, rungs = a.st) => (a.status === "remove" ? a.h : (a.h * rungs.reduce((s, r) => s + RS[r], 0)) / 4); // capacity hours at the target rungs
  const liveH = (a) => (a.status === "remove" ? a.h : capH(a, a.st.map((r) => Math.min(r, a.at)))); // capacity hours at the rung live today
  const grade = (g, note) => `<span class="gr g-${g}" title="Evidence grade ${g} · ${GRADES[g]}">${g}${note ? ` · ${esc(note)}` : ""}</span>`;
  const rung = (r, cls = "") => `<span class="rg r${r}${cls}" title="Rung ${r} · ${RUNGS[r][0]}">${r}</span>`;
  const procName = (id) => (((BI && BI.procs) || D.processes || []).find((p) => p.id === id) || { name: id }).name;
  const procLink = (id, inner) => ((D.processes || []).some((p) => p.id === id) ? `<a class="cell-link" href="#/process/${id}">${inner}</a>` : inner);
  const pillOf = (s) => `<span class="pill ${s[1]}"><span class="dot"></span>${s[0]}</span>`;
  const vs = (n, l, v, sub, g, note, more) => `<div class="card vs"><div class="vs-h"><i>${n}</i><span>${l}</span></div><div class="bi-v">${v}</div><div class="vs-g">${grade(g, note)}</div><div class="bi-s">${sub}</div>${more ? `<div class="bi-b">${more}</div>` : ""}</div>`;

  // Three things to act on, in the order the framework sorts work: the constraint, remove before automating, then waste.
  function actions() {
    const K = D.blueprint.constraint, lic = licences(), idle = lic.reduce((a, l) => a + (l.seats - l.act), 0), low = lic.filter((l) => l.use < 60).map((l) => l.n);
    const moved = D.blueprint.benefits.find((b) => b.path === "Redeploy");
    const RF = D.blueprint.removeFocus || { n: "order exceptions", why: "44% of them come from two suppliers' bad data, and the copy step between SAP and Excel is being redesigned out" };
    return `<div class="card bi-act"><span class="eyebrow">What to do next</span><ol>
      <li><b>${esc(K.name)} decide how much the company can do.</b> The team is ${K.util}% utilised and cases wait ${fmt(K.waitDays, 1)} days against a promise of ${esc(K.slaTarget)}. Hours freed elsewhere only help once they move here${moved ? `: ${moved.fate[1]} of the ${moved.h} planned have` : ""}. <a class="link" href="#/blueprint/results">Results</a></li>
      <li><b>Remove before automating ${esc(RF.n)}.</b> ${esc(RF.why)}. <a class="link" href="#/blueprint/ai">AI plan</a></li>
      <li><b>${fmt(idle)} paid seats were unused in the last 30 days.</b> ${esc(low.join(", "))} are mostly idle. Euro figures appear once licence spend is connected. <a class="link" href="#/blueprint/time">Teams and time</a></li>
    </ol></div>`;
  }

  // The ten steps of the company scan and where this company stands.
  function scanStrip() {
    const S = D.blueprint.scan, open = S.map((s, i) => (s[1] === "done" ? 0 : i + 1)).filter(Boolean);
    return `<section class="section"><div class="section-head"><h2>Company scan</h2><p>The ten steps Barry takes to evaluate ${esc(D.org.name)}. ${S.filter((s) => s[1] === "done").length} are done; steps ${open.join(", ")} are in progress.</p></div>
      <ol class="scan">${S.map((s, i) => `<li class="s-${s[1]}"><span class="scan-n">${String(i + 1).padStart(2, "0")}</span><b>${esc(s[0])}</b><small>${esc(s[2])}</small></li>`).join("")}</ol></section>`;
  }

  // Work profile: the six dimensions for every task, with label agreement.
  function profileTab() {
    if (!BI) return none();
    const A = D.blueprint.activities.filter((a) => a.status !== "remove"), lab = D.blueprint.labels;
    const kap = lab.reduce((a, l) => a + l[1] * l[2], 0) / lab.reduce((a, l) => a + l[1], 0);
    const lvl = (v, d) => `<span class="lv l${v}" title="${esc(DIMS[d][0])}: ${esc(DIMS[d][1][v])}"><i></i><i></i><i></i><i></i><em>${esc(DIMS[d][1][v])}</em></span>`;
    const kState = (k) => (k < 0.6 ? ["Unconfirmed", "bi-bad"] : k < 0.8 ? ["Provisional", ""] : ["Confirmed", ""]);
    return `<div class="section-head" style="margin-top:0"><h2>Six questions about every task</h2><p>Barry Monitor proposes a level; connected systems and the team confirm it. The more dots, the harder a task is to hand over.</p></div>
      <div class="dims">${DIMS.map((d, i) => `<div><span class="eyebrow">${i + 1}</span><b>${d[0]}</b><ol>${d[1].map((l) => `<li>${l}</li>`).join("")}</ol><small>${d[2]}</small></div>`).join("")}</div>
      <div class="card tbl-scroll" style="margin-top:16px"><table class="table bi-table pf"><thead><tr><th>Task</th>${DIMS.map((d) => `<th>${d[0]}</th>`).join("")}<th>Input</th><th>EU AI Act</th><th class="right">h/wk</th><th>Evidence</th></tr></thead><tbody>
        ${A.map((a) => `<tr><td><b>${esc(a.n)}</b><div class="muted pf-sub">${esc(procName(a.proc))}</div></td>${a.p.map((v, d) => `<td>${lvl(v, d)}</td>`).join("")}<td class="muted">${esc(a.input)}</td><td><span class="lg lg-${a.legal}">${LEGAL[a.legal]}</span></td><td class="right num">${a.h}</td><td>${grade(a.grade)}</td></tr>`).join("")}
      </tbody></table></div>
      <div class="bpx-row bpx-2">
        <div class="card ch"><div class="ch-head"><h3>How rule-bound each team's work is</h3><span class="sub">share of each team's observed hours</span></div>${heat()}
          <p class="ch-note">Work that follows a written rule is easiest to check and to hand over. Judgement and novel work stay with people longest.</p></div>
        <div class="card ch"><div class="ch-head"><h3>Can the labels be trusted?</h3><span class="sub">the team labels a sample, Barry publishes the agreement</span><span class="r">kappa ${fmt(kap, 2)}</span></div>
          <ul class="sg-list">${lab.map((l) => { const s = kState(l[2]); return `<li><span>${esc(l[0])} · ${l[1]} episodes</span><span class="${s[1]}">${fmt(l[2], 2)} · ${s[0]}</span></li>`; }).join("")}</ul>
          <p class="ch-note">Below 0.6 a label is unconfirmed: it's left out of every verdict and its hours are costed as unallocated, so the ledger still adds up. Labels are sampled again each quarter and after any process change. Public task-exposure ratings only decide what to look at first, never a verdict.</p></div>
      </div>`;
  }

  // Hand-over ladder: a rung per stage, ceilings, gates and what sends work back down.
  function ladderTab() {
    if (!BI) return none();
    const A = D.blueprint.activities, K = D.blueprint.constraint, order = { proven: 0, proof: 1, notyet: 2, remove: 3 };
    const sumH = (xs, f) => xs.reduce((s, a) => s + f(a), 0);
    const of = (k) => A.filter((a) => a.status === k);
    const rows = [...A].sort((a, b) => order[a.status] - order[b.status] || (b.proc === K.proc) - (a.proc === K.proc) || capH(b) - capH(a));
    const byRung = [0, 1, 2, 3, 4].map((r) => sumH(A.filter((a) => a.status !== "remove" && headRung(a) === r), (a) => a.h)), removed = sumH(of("remove"), (a) => a.h), tot = sumH(A, (a) => a.h);
    const RC = ["var(--paper-400)", "var(--acc-200)", "var(--acc-400)", "var(--acc-700)", "var(--acc-900)"];
    return `<div class="card tbl-scroll" style="margin-top:16px"><table class="table bi-table ld"><thead><tr><th>Task</th><th>Status</th>${STAGES.map((s) => `<th class="c">${s}</th>`).join("")}<th class="c">Headline</th><th>Ceiling</th><th>Done by</th><th class="right">Capacity h/wk</th><th>Evidence</th><th>Next gate</th></tr></thead><tbody>
        ${rows.map((a) => { const [c, why] = ceilingOf(a), s = STATUS[a.status], rm = a.status === "remove"; return `<tr${a.proc === K.proc ? ' class="ld-k"' : ""}>
          <td>${procLink(a.proc, `<b>${esc(a.n)}</b>`)}<div class="muted pf-sub">${esc(procName(a.proc))}${a.proc === K.proc ? " · the constraint" : ""}</div></td>
          <td>${pillOf(s)}</td>
          ${rm ? `<td class="c muted" colspan="5">step removed</td>` : `${a.st.map((r) => `<td class="c">${rung(r, r <= a.at ? " on" : "")}</td>`).join("")}<td class="c">${rung(headRung(a), " hd")}</td>`}
          <td>${rm ? "" : `<span class="muted">${c} · ${esc(why)}</span>`}</td>
          <td>${esc(a.doer)}</td>
          <td class="right num">${fmt(liveH(a), 1)} <small class="muted">/ ${fmt(capH(a), 1)}</small></td>
          <td>${grade(a.grade)}</td><td class="wrap">${esc(a.gate)}</td></tr>`; }).join("")}
      </tbody></table></div>
      <p class="ch-note">A filled rung is live today; an outlined one is the target. Capacity shows hours at today's rungs, then at the target. Within each status, tasks in the constraint come first, because only there do freed hours raise throughput.</p>
      <div class="bpx-row bpx-2">
        <div class="card ch"><div class="ch-head"><h3>What each rung needs</h3><span class="sub">one rung at a time, pass marks written before the test</span></div>
          <ul class="sg-list">${[["To 1 · suggests", "Data use permitted, legal tier allows it, evidence grade C or better"], ["To 2 · drafts", "An owner on record, a dated forecast, grade B, a Simulation pass on unseen and hard cases no worse than the team, a playbook the team reviewed"], ["To 3 · acts", "Four weeks of live shadow under tolerance, a planted-error check on reviewers, tested stop and undo, grade A, workers' representatives informed, a benefit owner and cash path"], ["To 4 · runs", "Weeks at rung 3 within tolerance, a time-to-stop drill, stakes no higher than 'undo with effort', an outcome contract"]].map((x) => `<li><span><b style="font-weight:500;color:var(--ink-900)">${x[0]}</b></span><span>${x[1]}</span></li>`).join("")}</ul>
          <p class="ch-note">Simulation size grows with the stakes: 200 cases where a mistake undoes in minutes, 400 with effort, 800 when it's hard to undo.</p></div>
        <div class="card ch"><div class="ch-head"><h3>What sends work back down</h3><span class="sub">automatic, one rung at a time</span></div>
          <ul class="sg-list">${[["A control-chart signal", "a point beyond 3σ on a chart set before go-live"], ["People overriding more", "or missing planted errors"], ["More reversals", "refunds, reopens or credit notes rising, or the inputs drifting"], ["Cost", "agent cost per verified unit above the team's for two weeks"], ["One severe incident", "or a quarterly review not done"], ["Any change", "a new model, prompt, tool or vendor version goes back through its last gate"]].map((x) => `<li><span>${x[0]}</span><span>${x[1]}</span></li>`).join("")}</ul>
          <p class="ch-note">An agent is never the accountable party, and no one, person or agent, both prepares and approves the same item.</p></div>
      </div>`;
  }

  // Value and track record: capacity and cash apart, a benefits register, and how well Barry's verdicts landed.
  function valueTab() {
    if (!BI) return none();
    const B = D.blueprint, ben = B.benefits, F = D.forecast || { gap: 0, shadowRuns: 0 };
    const plan = ben.reduce((a, b) => a + b.h, 0), fate = [0, 1, 2, 3].map((i) => ben.reduce((a, b) => a + b.fate[i], 0)), counted = fate[1] + fate[2];
    const cash = ben.reduce((a, b) => a + b.cash, 0), brier = B.track.reduce((a, t) => a + (t.p - t.hit) ** 2, 0) / B.track.length, hits = B.track.filter((t) => t.hit).length;
    const FL = [["Absorbed", "var(--paper-500)", "less overtime or slack; shown, not counted"], ["Redeployed", "var(--acc-700)", "moved into named new work"], ["Hiring avoided", "var(--acc-900)", "an open role not backfilled"], ["Not realised", "var(--coral-500)", "freed but not yet used"]];
    const br = B.bridge, sgn = (v) => `${v < 0 ? "−" : "+"}€${fmt(Math.abs(v), 2)}`;
    return `<div class="bi-sum">
        ${bt("Capacity realised", `${Math.round((counted / plan) * 100)}%`, `${fmt(counted)} of ${fmt(plan)} freed h/wk into named new work or a hire avoided`, "M+C")}
        ${bt("Cash realised", "—", `planned ${eur(cash)} a year after a 40% haircut · realised cash needs the ledger: connect finance`, "C")}
        ${bt("New work created", `${fmt(B.reinstated)}<small> h/wk</small>`, `reviews and exceptions agents create, ${Math.round((B.reinstated / plan) * 100)}% of the hours they freed`, "M")}
        ${bt("Track record", `${hits} of ${B.track.length}`, `verdicts landed as forecast · Brier score ${fmt(brier, 2)} (0 is perfect, 0.25 is a coin toss)`, "M+C")}
        ${bt("Simulation vs live", `±${fmt(F.gap, 1)}<small> pts</small>`, `average gap over ${fmt(F.shadowRuns)} shadow runs`, "M+C")}
      </div>
      <div class="bpx-row bpx-2" style="margin-top:0">
        <div class="card ch"><div class="ch-head"><h3>Where the freed hours went</h3><span class="r">${fmt(plan)} h/wk</span></div>
          <div class="end-bar">${fate.map((h, i) => (h ? `<i style="flex:${h};background:${FL[i][1]}" title="${FL[i][0]}: ${h} h/wk"></i>` : "")).join("")}</div>
          <div class="end-key">${FL.map((f, i) => `<div><i style="background:${f[1]}"></i><b>${f[0]}</b><span>${fate[i]} h/wk · ${Math.round((fate[i] / plan) * 100)}%</span><small>${f[2]}</small></div>`).join("")}</div>
          <p class="ch-note">Only redeployed hours and hires avoided count as realised. Hours moved into new work are agreed with the works council.</p></div>
        <div class="card ch"><div class="ch-head"><h3>The baseline is locked</h3><span class="sub">${esc(B.baselineDay)}, adjusted for volume and mix</span></div>
          ${br ? `<ul class="sg-list">${[[`${esc(br.metric)}, day 1`, `€${fmt(br.from, 2)}`], ["Change from volume", sgn(br.volume)], ["Change from mix", sgn(br.mix)], ["Change from efficiency", sgn(br.efficiency)], [`${esc(br.metric)}, today`, `€${fmt(br.to, 2)}`]].map((x) => `<li><span>${x[0]}</span><span>${x[1]}</span></li>`).join("")}</ul>` : ""}
          <p class="ch-note">Only the efficiency part is credited to a change. Same window and method before and after.</p></div>
      </div>
      <section class="section"><div class="section-head"><h2>Benefits register</h2><p>Every opportunity has an owner and a way to become cash, or says plainly that it's capacity only. Tracked monthly for 12 months.</p></div>
        <div class="card tbl-scroll"><table class="table bi-table"><thead><tr><th>Opportunity</th><th>Owner</th><th>How it becomes cash</th><th class="right">Freed h/wk</th><th class="right">Realised h/wk</th><th class="right">Planned cash a year</th><th class="right">Realised cash</th></tr></thead><tbody>
          ${ben.map((b) => `<tr><td><b>${esc(b.n)}</b><div class="muted pf-sub">${esc(b.mech)}</div></td><td>${esc(b.owner)}</td><td>${esc(b.path)}</td><td class="right num">${b.h}</td><td class="right num">${b.fate[1] + b.fate[2]}</td><td class="right num">${b.cash ? eur(b.cash) : "—"}</td><td class="right muted">needs ledger</td></tr>`).join("")}
        </tbody></table></div>
        <p class="ch-note">Owners are roles, not names. Planned cash is shown after a 40% reference-class haircut and is never added to capacity.</p></section>
      <section class="section"><div class="section-head"><h2>Track record</h2><p>Each verdict is logged as a dated forecast before it's tested, then scored. This is how you can tell whether to trust the next one.</p></div>
        <div class="card"><table class="table bi-table"><thead><tr><th>Forecast</th><th>By</th><th class="right">Stated chance</th><th>Result</th><th>Landed</th></tr></thead><tbody>
          ${B.track.map((t) => `<tr><td class="wrap">${esc(t.v)}</td><td class="muted">${esc(t.by)}</td><td class="right num">${Math.round(t.p * 100)}%</td><td>${esc(t.got)}</td><td>${t.hit ? pillOf(["Yes", "pill-live"]) : pillOf(["No", "pill-coral"])}</td></tr>`).join("")}
        </tbody></table></div></section>`;
  }

  // Evidence grades: what each one means and what it allows.
  const gradeLegend = () => `<div class="section-head" style="margin-top:0"><h2>Evidence grades</h2><p>Every figure and verdict in the Blueprint takes the lowest grade of its inputs.</p></div>
    <div class="layers">${[["A", "Outcome-proven", "Joined to the system of record with an outcome; costs reconcile to the ledger within 5%", "Any rung, once its gates are met"], ["B", "Joined", "Desktop time joined to case ids, at least 70% of cases", "Euro figures, and verdicts up to rung 2"], ["C", "Observed", "Barry Monitor only", "Hours and readiness; no verdict above rung 1"], ["D", "Estimated", "Public task data, interviews or calendars", "The working view only, never page one"]].map((g) => `<div>${grade(g[0])}<b>${g[1]}</b><p>${g[2]}</p><small>${g[3]}</small></div>`).join("")}</div>`;

  function coverageCard() {
    if (!BI) return "";
    const c = BI.coverage;
    return `<div class="bpx-row bpx-2e"><div class="card ch"><div class="ch-head"><h3>What the numbers are built on</h3><span class="sub">a figure is published once its data reaches 80%</span></div>
      <ul class="sg-list">${[["Laptops reporting", `${D.org.seatsLive} of ${D.org.seats} · ${Math.round((D.org.seatsLive / D.org.seats) * 100)}%`], ["Days observed", `${DAYS} of 30`], ["Events", c.events], ["Hours classified into a kind of work", `${c.classified}%`], ["Hours mapped to a process", `${BI.processCoverage}%`], ["Cases joined to system records", `${c.caseJoin}%`]].map((x) => `<li><span>${x[0]}</span><span>${x[1]}</span></li>`).join("")}</ul></div>
      <div class="card ch"><div class="ch-head"><h3>Connected systems</h3><span class="sub">each one adds figures Barry Monitor can't see</span></div>
      <ul class="sg-list">${c.connectors.map(([k, v, ok]) => `<li><span>${k}</span><span class="${ok ? "" : "muted"}">${ok ? `${esc(v)} ✓` : `${esc(v === "not connected" ? "Not connected" : v)} · not connected yet`}</span></li>`).join("")}</ul>
      <p class="ch-note">Calendar adds meetings away from the laptop. Finance adds real licence prices and the cost of each team.</p></div></div>`;
  }

  /* ── The company model and what Monitor measured ───── */
  // Ten layers the expert panel converged on (research/blueprint-panel-50). Each says where its data comes from.
  const CM_STATE = { live: "Live", partial: "Partly connected", missing: "Not connected" };
  function companyModel() {
    const C = D.blueprint.company;
    if (!BI || !C) return "";
    const live = C.filter((c) => c[4] === "live").length;
    return `<section class="section"><div class="section-head"><h2>The company, in ten layers</h2><p>A company turns demand into outcomes: units of work move through processes, done by roles in systems, at a cost, under rules, towards objectives. ${live} of 10 layers are live for ${esc(D.org.name)}.</p></div>
      <div class="cm">${C.map((c, i) => `<div class="cm-l s-${c[4]}">
        <span class="cm-top"><i>${String(i + 1).padStart(2, "0")}</i>${src(c[3])}</span>
        <b>${esc(c[1])}</b><p>${esc(c[2])}</p>
        <span class="cm-m"><span>${esc(c[5])}</span><em>${esc(c[6])}</em></span>
        <small>${CM_STATE[c[4]]}</small></div>`).join("")}</div>
      <p class="ch-note">Barry Monitor sees the systems and evidence layers on its own. Every other layer needs a connected system: HR for roles and rates, ticketing, ERP and CRM for units of work and outcomes, planning for objectives.</p></section>`;
  }
  // The sensor on its own: the org metrics Barry Monitor returns, with a coverage gate.
  function monitorPanel() {
    const Mo = D.blueprint.monitor;
    if (!BI || !Mo) return "";
    const q = Mo.quality, a = Mo.avg, col = (i) => Mo.trend.map((t) => t[i]);
    const mt = (l, v, sub, i, bench) => `<div class="card bi-t"><div class="bi-th"><span>${l}</span></div><div class="bi-v">${v}</div><div class="bi-s">${sub}</div><div class="bi-sp">${spark(col(i))}</div>${bench ? `<div class="bi-b"><a href="${bench[1]}" target="_blank" rel="noopener">${esc(bench[0])}</a></div>` : ""}<div class="bi-f">${src("M")}</div></div>`;
    return `<section class="section"><div class="section-head"><h2>What Barry Monitor measured</h2><p>Straight from the sensor, before any system is connected. Organisation-wide means of the working days with data, from metadata only.</p></div>
      <div class="bi-sum">
        ${mt("Context switching", `${fmt(a.switches, 1)}<small>/h</small>`, "app switches per active hour", 5, BENCH.switch)}
        ${mt("Focus block", `${fmt(a.focus)}<small> min</small>`, "average time in one app before switching", 4)}
        ${mt("Repeatable work", `${fmt(a.automation)}%`, `of activity follows structured sequences · ${Math.round((BI.ai.ready / ACTIVE_H) * 100)}% is AI-ready today`, 3, BENCH.tech)}
        ${mt("Repetition", `${fmt(a.repetition, 1)}%`, "of activity is the same sequence run again", 1)}
        ${mt("Tool concentration", `${fmt(a.concentration)}%`, "of active time in the most-used apps", 2)}
      </div>
      <div class="bpx-row bpx-2" style="margin-top:0">
        <div class="card ch"><div class="ch-head"><h3>Kinds of activity</h3><span class="sub">share of classified time</span></div>${hbars(Mo.mix.map((m) => [m[0], m[1], "var(--acc-700)", `${fmt(m[1], 1)}%`]), { max: 100, label: "Activity classification" })}
          <p class="ch-note">Still counted as work tools: ${Mo.noise.map((n) => `${esc(n[0])} (${fmt(n[1], 1)}%)`).join(" and ")} of top-tool time. They are being reclassified, so tool figures may move.</p></div>
        <div class="card ch"><div class="ch-head"><h3>Can these numbers be trusted?</h3><span class="sub">a figure is published once its data reaches 80%</span></div>
          <ul class="sg-list">${[["Laptops reporting", `${fmt(q.active)} of ${fmt(q.employees)} · ${fmt(q.coverage, 1)}%`], ["Days with metrics", `${q.daysWithData} of ${q.daysExpected}`], ["Gaps", q.gap], ["Freshness", q.freshness === "fresh" ? "Up to date" : q.freshness], ["Shown at", "organisation and teams of 10 or more, never a person"], ["Method", Mo.algorithm]].map((x) => `<li><span>${x[0]}</span><span>${esc(x[1])}</span></li>`).join("")}</ul>
          <p class="ch-note">Rates are calibrated from a real 30-day Barry Monitor pilot, anonymised, and applied to ${esc(D.org.name)}'s sample headcount.</p></div>
      </div></section>`;
  }

  /* ── The Blueprint as one story ───────────────────────── */
  // Summary reads top to bottom: what the work is worth, where the hours go, what holds it back,
  // where AI raises output per person, and whether it is working. Each chapter links to its detail tab.
  const pct = (v) => Math.round(v * 100);
  const stat = (label, value, sub, g, note) => `<div class="st-stat"><span>${label}</span><b>${value}</b><small>${sub}</small>${g ? grade(g, note) : ""}</div>`;
  const chapter = (n, title, lead, body, href, link) => `<section class="card st-ch"><span class="st-n">${n}</span><div class="st-body"><h2>${title}</h2><p class="st-lead">${lead}</p>${body}<a class="link st-more" href="${href}">${link} →</a></div></section>`;
  function revLine(trend, base, target) { // revenue per employee over time, with the baseline year and the target
    const w = 520, h = 150, L = 46, R = 10, T = 12, Bm = 22, vals = trend.map((t) => t[1]), all = [...vals, base, target], lo = Math.min(...all) * 0.985, hi = Math.max(...all) * 1.01;
    const X = (i) => L + (i / (vals.length - 1)) * (w - L - R), Y = (v) => T + (1 - (v - lo) / (hi - lo)) * (h - T - Bm);
    const d = vals.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join("");
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Revenue per employee over time">
      <line x1="${L}" x2="${w - R}" y1="${Y(target)}" y2="${Y(target)}" style="stroke:var(--acc-600);stroke-dasharray:4 4"/><text x="${w - R}" y="${Y(target) - 6}" text-anchor="end" style="fill:var(--acc-700)">target €${fmt(target / 1000)}k</text>
      <line x1="${L}" x2="${w - R}" y1="${Y(base)}" y2="${Y(base)}" style="stroke:var(--ink-400);stroke-dasharray:2 3"/>
      <path d="${d}" style="fill:none;stroke:var(--ink-900);stroke-width:1.8"/>
      ${vals.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="3" style="fill:var(--ink-900)"/><text x="${X(i)}" y="${h - 6}" text-anchor="middle">${esc(trend[i][0])}</text><text x="${X(i)}" y="${Y(v) - 8}" text-anchor="middle" style="fill:var(--ink-700)">€${fmt(v / 1000, 1)}k</text>`).join("")}
    </svg>`;
  }
  const shareBar = (rows, colors) => { const tot = rows.reduce((a, r) => a + r[1], 0); return `<div class="end-bar">${rows.map((r, i) => (r[1] ? `<i style="flex:${r[1]};background:${colors[i]}" title="${esc(r[0])}: ${fmt(r[1])} h/wk"></i>` : "")).join("")}</div>
    <div class="end-key">${rows.map((r, i) => `<div><i style="background:${colors[i]}"></i><b>${esc(r[0])}</b><span>${pct(r[1] / tot)}% · ${fmt(r[1])} h/wk</span>${r[2] ? `<small>${esc(r[2])}</small>` : ""}</div>`).join("")}</div>`; };

  function summary() {
    if (!BI) return none();
    const B = D.blueprint, org = esc(D.org.name), Rv = B.revenue, VR = B.valueRole, K = B.constraint, A = B.activities, fs = flows();
    const perFte = Rv.last12 / Rv.fte, base = Rv.base[1], up = (perFte / base - 1) * 100, gap = (Rv.target - perFte) * Rv.fte;
    const vrTot = VR.reduce((a, v) => a + v[1], 0), cust = VR[0][1] / vrTot, waste = VR[VR.length - 1];
    const vol = fs.reduce((a, f) => a + f.vol, 0), ftr = 100 - fs.reduce((a, f) => a + f.rw * f.vol, 0) / vol;
    const sumH = (xs, f) => xs.reduce((s, a) => s + f(a), 0), st = (k) => A.filter((a) => a.status === k);
    const target = sumH(A, capH), live = sumH(A, liveH);
    const ben = B.benefits, plan = ben.reduce((a, b) => a + b.h, 0), counted = ben.reduce((a, b) => a + b.fate[1] + b.fate[2], 0), hits = B.track.filter((t) => t.hit).length;
    const next = st("proof").sort((a, b) => capH(b) - capH(a)).slice(0, 3);
    const SC = [["Proven", "proven", "var(--acc-900)"], ["In proof", "proof", "var(--acc-500)"], ["Not yet", "notyet", "var(--paper-500)"], ["Removed", "remove", "var(--ink-400)"]];
    return `<div class="story">
      <section class="card st-hero">
        <span class="eyebrow">What your work is worth</span>
        <h2>${org} brings in €${fmt(perFte / 1000)}k of revenue per employee a year, ${up >= 0 ? "up" : "down"} ${fmt(Math.abs(up), 1)}% on ${esc(Rv.base[0])}.</h2>
        <p>The target is €${fmt(Rv.target / 1000)}k: about €${fmt(gap / 1e6, 1)}M more revenue with today's team. This page shows where the hours go, what holds them back, and where AI will raise output per person.</p>
        <div class="st-kpis">
          ${stat("Revenue per employee", `€${fmt(perFte / 1000)}k`, `rolling 12 months · target €${fmt(Rv.target / 1000)}k`, "A", "finance system")}
          ${stat("Hours serving customers", `${pct(cust)}%`, `${fmt(VR[0][1])} of ${fmt(vrTot)} observed h/wk`, "C", "Monitor")}
          ${stat("Hours AI can take on", `${fmt(target)}<small> h/wk</small>`, `${fmt(live)} h/wk already handed over`, "B", "Simulation + shadow")}
          ${stat("Freed hours put to new work", `${pct(counted / plan)}%`, `${fmt(counted)} of ${fmt(plan)} h/wk, the rest not yet`, "B", "month 2 of 12")}
        </div>
      </section>
      ${chapter(1, "Where the hours go", `${pct(cust)}% of observed hours serve customers directly. ${pct(waste[1] / vrTot)}% is failure demand or waste: work that only exists because something went wrong earlier.`,
        shareBar(VR, ["var(--acc-900)", "var(--acc-500)", "var(--paper-500)", "var(--coral-500)"]), "#/blueprint/time", "Teams and time")}
      ${chapter(2, "What holds you back", `${esc(K.name)} decide how much ${org} can deliver: the team is ${K.util}% busy and cases wait ${fmt(K.waitDays, 1)} days. Freeing hours there raises output without adding people.`,
        `<div class="st-mini">${stat("The bottleneck", `${fmt(K.perWeek)}<small> a week</small>`, `${esc(K.name)} · ${K.util}% busy · ${fmt(K.waitDays, 1)}-day wait`, "B", "Little's law ✓")}${stat("Right first time", `${fmt(ftr, 1)}%`, "of units not redone within 14 days", "A", "system records")}${stat("Failure demand", `${fmt(waste[1])}<small> h/wk</small>`, "to remove before anything is automated", "C", "Monitor")}</div>`, "#/blueprint/processes", "Processes")}
      ${chapter(3, "Where AI raises output per person", `${fmt(target)} hours a week of tasks can move to AI at the levels set for them, and ${fmt(live)} already have. Each task moves up one level at a time, and only after it is proven against your team.`,
        `${shareBar(SC.map((s) => [s[0], sumH(st(s[1]), (a) => a.h)]), SC.map((s) => s[2]))}
        <div class="st-next"><span class="eyebrow">Next to prove</span><ol>${next.map((a) => `<li><b>${esc(a.n)}</b><span>${esc(a.gate)}</span></li>`).join("")}</ol></div>`, "#/blueprint/ai", "AI plan")}
      ${chapter(4, "Is it working?", `Revenue per employee rose from €${fmt(base / 1000)}k to €${fmt(perFte / 1000)}k. ${pct(counted / plan)}% of the hours freed so far went into named new work or a hire that wasn't needed, and ${hits} of Barry's ${B.track.length} forecasts landed.`,
        `<div class="st-two"><div class="ch">${revLine(Rv.trend, base, Rv.target)}</div><div class="st-mini col">${stat("Freed hours put to new work", `${pct(counted / plan)}%`, `${fmt(counted)} of ${fmt(plan)} h/wk`, "B")}${stat("Forecasts that landed", `${hits} of ${B.track.length}`, "each logged before the test, then scored", "B")}</div></div>`, "#/blueprint/results", "Results")}
      ${actions()}
      <p class="st-foot">Every figure carries a grade, from A (proven against your systems) to D (estimated). ${fmt(D.org.seatsLive)} of ${fmt(D.org.seats)} laptops report and ${BI.coverage.caseJoin}% of cases are joined to a system record. <a class="link" href="#/blueprint/data">Data and confidence →</a></p>
    </div>`;
  }

  const section = (title, sub, body) => `<section class="section"><div class="section-head"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>${body}</section>`;
  const timeTab = () => (!BI ? none() : `${section("Where the hours go", "By app and kind of work, all teams, shown as team totals.", work())}
    ${section("Focus and meetings", "", focusTab())}${section("Capacity and people", "Groups of 10 or more only.", capacityTab())}${section("Apps and licences", "", toolsTab())}`);

  function processesTab() {
    if (!BI) return none();
    const fs = flows(), HL = D.blueprint.headline || { proc: "ticket-updates", unit: "ticket" }, tu = fs.find((f) => f.id === HL.proc) || fs[0], ftrU = 1 - tu.rw / 100, K = D.blueprint.constraint;
    return `<div class="vs-row two">
        ${vs("", "Cost per verified unit", `€${fmt(MK.unit.v / ftrU, 2)}<small> /${esc(HL.unit)}</small>`, `€${fmt(MK.unit.v, 2)} ${esc(MK.unit.n.replace(/^Cost /, ""))} ÷ ${Math.round(ftrU * 100)}% right first time`, "B", "not yet on the ledger")}
        ${vs("", "The bottleneck", `${fmt(K.perWeek)}<small> a week</small>`, `${esc(K.name)} · ${K.util}% busy · ${fmt(K.waitDays, 1)}-day wait · ${K.sla}% within ${esc(K.slaTarget)}`, "B", "Little's law ✓", `Flow efficiency ${K.flowEff}% · ${fmt(K.handoffs, 1)} hand-offs a case.`)}
      </div>${section("Every mapped process", "", flowTab())}`;
  }

  // AI plan: one table that says, per task, who does it today, the level it is headed for, and what proves the next step.
  function aiTab() {
    if (!BI) return none();
    const A = D.blueprint.activities, K = D.blueprint.constraint, order = { proven: 0, proof: 1, notyet: 2, remove: 3 };
    const sumH = (xs, f) => xs.reduce((s, a) => s + f(a), 0), of = (k) => A.filter((a) => a.status === k);
    const rows = [...A].sort((a, b) => order[a.status] - order[b.status] || (b.proc === K.proc) - (a.proc === K.proc) || capH(b) - capH(a));
    const lvl = (r, on) => `<span class="ai-l">${rung(r, on ? " on" : "")}${esc(RUNGS[r][0])}</span>`;
    return `<p class="ai-intro">Each task gets a level: who or what does it. An agent moves up one level at a time, and only after it is proven against your team. A ceiling stops work that is risky, hard to check or held in people's heads from going further.</p>
      <div class="ladder">${RUNGS.map((r, i) => `<div>${rung(i)}<b>${r[0]}</b><small>${r[1]}</small></div>`).join("")}<div class="rm"><span class="rg rx">×</span><b>Remove the step</b><small>Decided first, before any level</small></div></div>
      <div class="bi-sum" style="margin-top:16px">
        ${bt("Proven", `${of("proven").length}<small> tasks</small>`, `${fmt(sumH(of("proven"), (a) => a.h))} h/wk · proven against live outcomes`, "M+C")}
        ${bt("In proof", `${of("proof").length}<small> tasks</small>`, `${fmt(sumH(of("proof"), (a) => a.h))} h/wk · in Simulation or shadow`, "M+C")}
        ${bt("Not yet", `${of("notyet").length}<small> tasks</small>`, `${fmt(sumH(of("notyet"), (a) => a.h))} h/wk · held by a ceiling or waiting for a redesign`, "M")}
        ${bt("Removed", `${of("remove").length}<small> steps</small>`, `${fmt(sumH(of("remove"), (a) => a.h))} h/wk taken out before anything was automated`, "M+C")}
      </div>
      <div class="card tbl-scroll"><table class="table bi-table ai-t"><thead><tr><th>Task</th><th>Status</th><th>Today</th><th>Headed for</th><th class="right">Hours to AI a week</th><th>Evidence</th><th>Next step</th></tr></thead><tbody>
        ${rows.map((a) => { const rm = a.status === "remove", h = headRung(a), [c, why] = ceilingOf(a); return `<tr${a.proc === K.proc ? ' class="ld-k"' : ""}>
          <td>${procLink(a.proc, `<b>${esc(a.n)}</b>`)}<div class="muted pf-sub">${esc(procName(a.proc))}${a.proc === K.proc ? " · the bottleneck" : ""}</div></td>
          <td>${pillOf(STATUS[a.status])}</td>
          ${rm ? `<td class="muted" colspan="2">Step removed</td>` : `<td>${lvl(Math.min(a.at, h), true)}</td><td>${Math.min(a.at, h) === h ? '<span class="muted">Reached</span>' : lvl(h, false)}${c === h && c < 4 ? `<div class="muted pf-sub">Ceiling: ${esc(why)}</div>` : ""}</td>`}
          <td class="right num">${fmt(liveH(a), 1)} <small class="muted">→ ${fmt(capH(a), 1)}</small></td>
          <td>${grade(a.grade)}</td><td class="wrap">${esc(a.gate)}</td></tr>`; }).join("")}
      </tbody></table></div>
      <p class="ch-note">"Hours to AI" shows hours handed over today, then at the level the task is headed for. Work in the bottleneck comes first, because only there do freed hours raise output.</p>
      <details class="ai-more"><summary>How each task is scored: six questions</summary>${profileTab()}</details>
      <details class="ai-more"><summary>Levels by stage, what each level needs, and what sends work back</summary>${ladderTab()}</details>`;
  }

  function resultsTab() {
    if (!BI) return none();
    const Rv = D.blueprint.revenue, perFte = Rv.last12 / Rv.fte;
    return `<div class="bpx-row bpx-2e" style="margin-top:0"><div class="card ch"><div class="ch-head"><h3>Revenue per employee</h3><span class="sub">rolling 12 months, from the finance system</span><span class="r">${grade("A", "finance system")}</span></div>${revLine(Rv.trend, Rv.base[1], Rv.target)}
        <p class="ch-note">From €${fmt(Rv.base[1] / 1000)}k in ${esc(Rv.base[0])} to €${fmt(perFte / 1000)}k now. Barry doesn't claim the whole rise: the benefits register below shows which part came from work that moved.</p></div></div>
      ${section("What has moved so far", "", valueTab())}
      ${section("Measured against day 1", `Against the baseline locked on ${esc(D.blueprint.baselineDay)}. Select one to see its definition, formula and data.`, `<div class="mx-grid" id="bpx-tiles">${tiles()}</div><div class="bpx-row" id="bpx-detail">${detail()}</div>`)}`;
  }

  const dataTab = () => `${scanStrip().replace('<section class="section">', '<section class="section" style="margin-top:0">')}${section("Evidence grades", "Every figure and verdict takes the lowest grade of its inputs.", gradeLegend().replace(/^[\s\S]*?<\/div>\s*/, ""))}${monitorPanel()}${companyModel()}${method()}${coverageCard()}`;

  /* ── Interaction ────────────────────────────────────── */
  const $ = (s) => document.querySelector(s);
  function setMetric(k) { ui.metric = k; const t = $("#bpx-tiles"); if (t) t.innerHTML = tiles(); const d = $("#bpx-detail"); if (d) d.innerHTML = detail(); }
  function setNode(k) { ui.node = k; const g = $("#bpx-graph"); if (g) g.innerHTML = graph(k); const s = $("#bpx-side"); if (s) s.innerHTML = side(k); }
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-bpx]"); if (!el) return;
    const k = el.dataset.k;
    switch (el.dataset.bpx) {
      case "metric": if ($("#bpx-tiles")) setMetric(k); else { ui.metric = k; location.hash = "#/blueprint/results"; } break;
      case "node": setNode(k); break;
      case "goto-node": ui.node = k; if ($("#bpx-graph")) { setNode(k); $("#bpx-graph").scrollIntoView({ behavior: "smooth", block: "center" }); } else location.hash = "#/blueprint/graph"; break;
      case "cat": { const i = +el.dataset.i; ui.open.has(i) ? ui.open.delete(i) : ui.open.add(i); document.querySelectorAll(`tr.sub[data-g="${i}"]`).forEach((r) => r.classList.toggle("hide", !ui.open.has(i))); el.firstElementChild.textContent = ui.open.has(i) ? "−" : "+"; el.setAttribute("aria-expanded", ui.open.has(i)); break; }
    }
  });
  document.addEventListener("keydown", (ev) => { if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches && ev.target.matches("g.sg-node")) { ev.preventDefault(); setNode(ev.target.dataset.k); } });

  window.BARRY_BP = { E, M, EDGES, tabs: { summary, time: timeTab, processes: processesTab, ai: aiTab, results: resultsTab, data: dataTab, graph: graphTab }, capH, liveH, headRung,
    // shared helpers other views can read
    RUNGS, DIMS, ceilingOf, grade, rung, procName, flows: () => (BI ? flows() : []), licences: () => (BI ? licences() : []), teams: () => (BI ? T() : []), unitMetric: () => MK.unit,
    meta: () => [["Observed", `${DAYS} days`], ["Seats", `${D.org.seatsLive} of ${D.org.seats}`], ["Events", "2.4M"], ["Workflows", "146"], ["Evidence", "B · 84% joined"]] };
})();
