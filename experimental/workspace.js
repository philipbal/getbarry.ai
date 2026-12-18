/* Barry — workspaces, people, reports and settings for the experimental dashboard.
   Loaded after data.js and before billing.js and app.js.
   1. Workspaces. A partner (MSP) runs many client workspaces. The current one is kept in localStorage
      and its data is put into window.BARRY before anything else reads it, so every page shows that
      client. "All clients" shows the partner's portfolio, people and reports across every client.
   2. People (#/people): employee insights, members, guests, groups and invites.
   3. Reports (#/reports): a library of reports, run for one workspace or across all clients,
      exported as CSV, saved and scheduled.
   4. Settings (#/settings): general, people, client portal, access tiers, security and sign-in.
   Demonstration data only. Members, groups, invites and saved reports are kept in this browser. */
(() => {
  const D = window.BARRY;
  const { icon } = window.BARRY_ICONS;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n) => Math.round(n).toLocaleString("en-GB");
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  let ctx = null; // filled by app.js: pages, TITLES, topbar, toast, route, pill, kpi, appChip, state, isClient

  /* ── 1. Workspaces ─────────────────────────────────── */
  const WS_KEY = "barry.ws.v1", HOME_WS = "acme", ALL = "all";
  const PROD = { m: "Monitor", r: "RL", s: "Shield" };
  // Acme's data as shipped in data.js, kept before any other workspace is put in its place.
  const PRISTINE = { org: { ...D.org }, employees: D.employees, departments: D.departments, clientUser: D.clientUser,
    teams: D.blueprint.teams, observed: D.blueprint.observed, ready: D.blueprint.ready,
    shield: { devices: D.shield.devices, of: D.shield.of, browsers: D.shield.browsers },
    findings: D.security.findings, tools: D.security.tools, grants: D.security.grants, scripts: D.security.scripts };

  const LIB = {
    Litigation: [["Outlook", "Microsoft 365", "Teams"], ["Case review", "Court filings", "Client updates"], ["Associate", "Paralegal", "Senior associate"]],
    Corporate: [["Outlook", "DocuSign", "Microsoft 365"], ["Contract review", "Due diligence"], ["Associate", "Trainee solicitor"]],
    Operations: [["SAP", "Excel", "Outlook"], ["Order exceptions", "Scheduling", "Supplier follow-up"], ["Ops analyst", "Coordinator", "Ops lead"]],
    Finance: [["Excel", "SAP", "Outlook"], ["Invoice reconciliation", "Month-end close", "Billing"], ["Accountant", "Controller", "AP specialist"]],
    "Customer Service": [["Zendesk", "Outlook", "Salesforce"], ["Updating service tickets", "Delivery queries"], ["Agent", "Senior agent"]],
    Fleet: [["Excel", "Outlook", "Teams"], ["Route planning", "Carrier booking"], ["Planner", "Dispatcher"]],
    Sales: [["HubSpot", "Gmail", "LinkedIn"], ["Quote preparation", "Lead enrichment"], ["Account manager", "SDR"]],
    Clinics: [["Outlook", "Excel", "Teams"], ["Patient letters", "Treatment notes"], ["Dentist", "Hygienist", "Dental nurse"]],
    "Front desk": [["Outlook", "Gmail", "Excel"], ["Appointment booking", "Reminders"], ["Receptionist", "Practice coordinator"]],
    Billing: [["Excel", "Outlook"], ["Insurance claims", "Patient billing"], ["Billing clerk"]],
    Engineering: [["Jira", "GitHub", "Teams"], ["Design reviews", "Calculations", "Change requests"], ["Engineer", "Senior engineer"]],
    Design: [["Teams", "Excel", "Jira"], ["CAD revisions", "Drawing checks"], ["Designer", "CAD technician"]],
    Projects: [["Excel", "Outlook", "Jira"], ["Progress reports", "Resource planning"], ["Project manager", "Planner"]],
    Audit: [["Excel", "Outlook", "Microsoft 365"], ["Audit sampling", "Working papers"], ["Auditor", "Audit senior"]],
    Tax: [["Excel", "Outlook"], ["Tax returns", "Client queries"], ["Tax adviser", "Tax assistant"]],
    Advisory: [["Excel", "Teams", "Outlook"], ["Forecast models", "Client reports"], ["Consultant"]],
    Broking: [["Outlook", "Salesforce", "Excel"], ["Quote comparison", "Renewals"], ["Broker", "Account handler"]],
    Claims: [["Outlook", "Excel", "DocuSign"], ["Claim intake", "Loss reports"], ["Claims handler"]],
    Compliance: [["Excel", "Outlook", "Microsoft 365"], ["Policy checks", "Complaint logs"], ["Compliance officer"]],
    // Teams offered in onboarding
    Leadership: [["Outlook", "Teams", "Excel"], ["Board packs", "Planning reviews"], ["Director", "Chief of staff"]],
    IT: [["Jira", "Teams", "Outlook"], ["Access requests", "Device setup"], ["IT support", "Systems admin"]],
    Data: [["Excel", "Jira", "Teams"], ["Data requests", "Dashboard updates"], ["Data analyst", "Data engineer"]],
    Marketing: [["HubSpot", "Outlook", "Teams"], ["Campaign reporting", "Content approvals"], ["Marketing manager", "Content lead"]],
    HR: [["Outlook", "Excel", "Teams"], ["Leave requests", "New-hire setup"], ["HR adviser", "People partner"]],
    Legal: [["Outlook", "DocuSign", "Microsoft 365"], ["Contract review", "NDA requests"], ["Legal counsel", "Paralegal"]]
  };
  const CLIENT = {
    acme: { domain: "acme.example", leads: [["Elena Brooks", "COO", "owner"], ["Jamie Rivera", "IT admin", "admin"], ["Hannah Vos", "Data protection officer", "analyst"]] },
    brightwell: { domain: "brightwell-legal.example", depts: ["Litigation", "Corporate", "Operations", "Finance"], leads: [["Clare Whitfield", "Managing partner", "owner"], ["Tom Ashby", "IT manager", "admin"], ["Nadia Karim", "Compliance partner", "analyst"]] },
    kestrel: { domain: "kestrel-logistics.example", depts: ["Operations", "Customer Service", "Fleet", "Finance", "Sales"], leads: [["Ruben Dekker", "Managing director", "owner"], ["Ines Moreau", "Head of IT", "admin"], ["Felix Wagner", "Finance director", "analyst"]] },
    mapleton: { domain: "mapleton-dental.example", depts: ["Clinics", "Front desk", "Billing", "Operations"], leads: [["Dr. Aisha Bello", "Practice owner", "owner"], ["Gareth Lloyd", "Practice manager", "admin"]] },
    orbis: { domain: "orbis-eng.example", depts: ["Engineering", "Design", "Projects", "Finance", "Operations"], leads: [["Henrik Lund", "CEO", "owner"], ["Mei Chen", "IT director", "admin"], ["Paolo Ricci", "Head of projects", "manager"]] },
    harlow: { domain: "harlowfinch.example", depts: ["Audit", "Tax", "Advisory", "Operations"], leads: [["Victoria Harlow", "Senior partner", "owner"], ["Sean Murphy", "Office manager", "admin"]] },
    fenwick: { domain: "fenwick-brokers.example", depts: ["Broking", "Claims", "Compliance", "Operations"], leads: [["James Fenwick", "Managing director", "owner"], ["Leah Novak", "IT and operations lead", "admin"]] }
  };
  const FIRST = ["Anna", "Ben", "Carla", "Daan", "Eva", "Finn", "Grace", "Hugo", "Isla", "Jonas", "Kira", "Leo", "Mila", "Nils", "Olivia", "Pieter", "Rosa", "Sam", "Tara", "Victor", "Yara", "Zoe", "Ali", "Bea", "Chloe", "Emil", "Freya", "Ivo"];
  const LAST = ["Bakker", "Clarke", "Dubois", "Evans", "Fischer", "Garcia", "Hughes", "Jansen", "Kowalski", "Larsen", "Meyer", "Nowak", "Okafor", "Patel", "Quinn", "Reyes", "Smit", "Turner", "Visser", "Walsh", "Young", "Zimmer"];
  const ALERT_FILL = [
    ["medium", "Personal ChatGPT account used for client work", "ChatGPT (personal)", "1 document · client names", "chatgpt.com · personal account", "p3"],
    ["low", "New AI browser extension can read every page", "Browser extension", "Page content on every site", "extension store", "p5"],
    ["medium", "Spreadsheet with customer details uploaded to an AI tool", "Gemini (personal)", "1 file · names and emails", "gemini.google.com", "p2"],
    ["low", "AI note-taker joined an internal call", "Otter.ai", "1 meeting", "otter.ai", "p7"]
  ];

  function rng(seed) { // small deterministic PRNG, so every workspace looks the same on every visit
    let h = 1779033703 ^ seed.length;
    for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  }
  const clientById = (id) => D.clients.find((c) => c.id === id);
  const leadsOf = (id) => (CLIENT[id] || {}).leads || [["Workspace owner", "Owner", "owner"]];
  const initialsOf = (name) => name.replace(/^Dr\.\s*/, "").split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  /* Blueprint for a client workspace with Barry Monitor: the same Work ledger shape as Acme's in data.js,
     generated from the client's teams, seats and workflows. Groups under 10 people are merged, so no figure
     ever covers fewer than 10 people. Without Barry RL nothing can be proven in a Simulation, and it says so. */
  const UNIT = { "Case review": "case", "Court filings": "filing", "Client updates": "client update", "Contract review": "contract", "Due diligence": "diligence item",
    "Order exceptions": "order exception", Scheduling: "schedule change", "Supplier follow-up": "supplier follow-up", "Invoice reconciliation": "invoice", "Month-end close": "close task",
    Billing: "invoice", "Updating service tickets": "ticket", "Delivery queries": "delivery query", "Route planning": "route", "Carrier booking": "carrier booking",
    "Quote preparation": "quote", "Lead enrichment": "lead", "Patient letters": "patient letter", "Treatment notes": "treatment note", "Appointment booking": "appointment",
    Reminders: "reminder", "Insurance claims": "insurance claim", "Patient billing": "patient bill", "Design reviews": "design review", Calculations: "calculation",
    "Change requests": "change request", "CAD revisions": "CAD revision", "Drawing checks": "drawing check", "Progress reports": "progress report", "Resource planning": "resource plan",
    "Audit sampling": "audit sample", "Working papers": "working paper", "Tax returns": "tax return", "Client queries": "client query", "Forecast models": "forecast model",
    "Client reports": "client report", "Quote comparison": "quote comparison", Renewals: "renewal", "Claim intake": "claim", "Loss reports": "loss report",
    "Policy checks": "policy check", "Complaint logs": "complaint", "Board packs": "board pack", "Planning reviews": "planning review", "Access requests": "access request",
    "Device setup": "device setup", "Data requests": "data request", "Dashboard updates": "dashboard update", "Campaign reporting": "campaign report", "Content approvals": "content approval",
    "Leave requests": "leave request", "New-hire setup": "new-hire setup", "NDA requests": "NDA request" };
  const plural = (u) => (/[^aeiou]y$/.test(u) ? `${u.slice(0, -1)}ies` : /(s|x|ch|sh)$/.test(u) ? `${u}es` : `${u}s`);
  const APPCAT = { Outlook: "Email & messaging", Gmail: "Email & messaging", Teams: "Meetings", Zoom: "Meetings", "Microsoft 365": "Productivity & documents", Excel: "Productivity & documents",
    DocuSign: "Core business systems", SAP: "Core business systems", Zendesk: "Core business systems", Salesforce: "CRM & sales", HubSpot: "CRM & sales", LinkedIn: "CRM & sales",
    Jira: "Engineering", GitHub: "Engineering", ChatGPT: "AI tools", Claude: "AI tools" };
  const PRICE = { Outlook: 36, Zendesk: 115, SAP: 150, Salesforce: 165, HubSpot: 90, DocuSign: 40, Jira: 8, GitHub: 19, ChatGPT: 55, Claude: 28 };
  const TPL = [
    (u) => ({ n: `Log and route ${plural(u)}`, p: [0, 1, 0, 0, 1, 0], st: [3, 3, 3, 3], input: "structured", doer: "Rule" }),
    (u) => ({ n: `Check ${u} details against the record`, p: [0, 1, 1, 1, 0, 1], st: [3, 3, 2, 2], input: "mixed", doer: "Agent" }),
    (u) => ({ n: `Draft replies on ${plural(u)}`, p: [1, 1, 1, 1, 0, 1], st: [3, 3, 2, 2], input: "documents and messages", doer: "Agent", legal: "transparency" }),
    (u) => ({ n: `Decide on unusual ${plural(u)}`, p: [2, 2, 2, 2, 3, 3], st: [1, 1, 0, 0], input: "conversation", doer: "Agent" })];

  function blueprintFor(c, teams, observed, r) {
    const R = (a, b) => a + r() * (b - a), I = (a, b) => Math.round(R(a, b)), r2 = (v) => Math.round(v * 100) / 100;
    const hasR = c.products.includes("r"), seats = c.seats, live = Math.round(seats * 0.95);
    // Groups of 10 or more: merge the smallest teams until every group reaches 10 people.
    const tot = teams.reduce((a, t) => a + t[1], 0) || 1;
    let groups = teams.map((t) => ({ n: t[0], depts: [t[0]], ppl: Math.max(1, Math.round((live * t[1]) / tot)), h: t[1], mix: t[2] })).sort((a, b) => a.ppl - b.ppl);
    while (groups.length > 1 && groups[0].ppl < 10) {
      const [a, b] = groups.splice(0, 2), m = a.mix.map((v, i) => Math.round((v * a.h + b.mix[i] * b.h) / (a.h + b.h)));
      m[0] += 100 - m.reduce((x, y) => x + y, 0);
      groups.push({ n: `${a.n} and ${b.n}`, depts: [...a.depts, ...b.depts], ppl: a.ppl + b.ppl, h: a.h + b.h, mix: m });
      groups.sort((x, y) => x.ppl - y.ppl);
    }
    const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0]);
    groups.forEach((g) => { g.n = groups.length === 1 && teams.length > 1 ? "All teams" : list(g.depts); });
    groups.sort((a, b) => b.h - a.h);

    // Processes: up to two workflows per department, each with a unit of work.
    const procs = [], flow = {};
    groups.forEach((g) => g.depts.forEach((d) => (LIB[d] || LIB.Operations)[1].slice(0, 2).forEach((wf) => { if (!procs.some((p) => p.n === wf)) procs.push({ id: `p-${slug(wf)}`, n: wf, team: g.n, dept: d, unit: UNIT[wf] || "case" }); })));
    procs.forEach((p) => {
      const g = groups.find((x) => x.n === p.team), each = g.h / procs.filter((q) => q.team === g.n).length, h = Math.max(4, Math.round(each * R(0.22, 0.34))), mins = R(5, 38), vol = Math.max(6, Math.round((h * 60) / mins));
      p.days = R(0.8, 5.5); p.h = h; p.vol = vol; p.cpu = r2((h * 48) / vol);
      flow[p.id] = [vol, h, `${p.days.toFixed(1)} days`, I(6, 36), I(4, 17), +R(1, 3.4).toFixed(1), I(6, 38), p.cpu, p.unit];
    });
    const mapped = procs.reduce((a, p) => a + p.h, 0), pc = Math.round((mapped / observed) * 100);
    const main = [...procs].sort((a, b) => b.h - a.h)[0];
    const K = [...procs].sort((a, b) => flow[b.id][6] * b.h - flow[a.id][6] * a.h)[0];
    const failure = [...procs].filter((p) => p !== K).sort((a, b) => flow[b.id][6] - flow[a.id][6])[0] || K;

    // Teams: [team, people, h/wk, bands [<30, 30–40, >40 h], switches/h, focus %, meeting h, after-hours %, AI-ready h, rework %, conformance %, knowledge %, attrition %, weekly AI users %]
    const biTeams = groups.map((g) => { const over = Math.round(g.ppl * R(0.08, 0.22)), under = Math.round(g.ppl * R(0.1, 0.28));
      return [g.n, g.ppl, g.h, [under, g.ppl - under - over, over], +R(19, 30).toFixed(1), I(18, 50), +R(2, 6).toFixed(1), I(5, 14), Math.round(g.h * R(0.22, 0.4)), I(6, 17), I(50, 72), I(44, 72), I(8, 22), I(45, 82)]; });

    // Apps: each department's own apps, plus meetings, browser, mail and AI tools. Hours add up to the observed total.
    const appH = {}, add = (a, h) => { appH[a] = (appH[a] || 0) + h; };
    groups.forEach((g) => g.depts.forEach((d) => { const dh = g.h / g.depts.length; (LIB[d] || LIB.Operations)[0].forEach((a, i) => add(a, dh * [0.24, 0.16, 0.1][i])); add("Teams", dh * 0.1); add("Web research", dh * 0.08); add("Excel", dh * 0.06); add("Other", dh * 0.08); }));
    add("ChatGPT", observed * 0.02); add("Claude", observed * 0.01);
    add("Outlook", Math.max(0, observed - Object.values(appH).reduce((a, b) => a + b, 0)));
    let apps = Object.entries(appH).map(([a, h]) => [a, Math.round(h)]).sort((a, b) => b[1] - a[1]);
    apps[0][1] += observed - apps.reduce((a, x) => a + x[1], 0);
    apps = apps.map(([a, h]) => { const cat = APPCAT[a] || "Browser & other"; if (!PRICE[a]) return [a, h, cat];
      const s = a === "Outlook" ? seats : Math.max(3, Math.round(seats * R(0.25, 0.6))); return [a, h, cat, s, Math.round(s * R(0.45, 0.96)), PRICE[a]]; });

    const tw = (k) => biTeams.reduce((a, t) => a + t[k] * t[2], 0) / biTeams.reduce((a, t) => a + t[2], 0);
    const rwAll = Math.round(procs.reduce((a, p) => a + flow[p.id][4] * p.vol, 0) / procs.reduce((a, p) => a + p.vol, 0));
    const join = I(64, 86), gradeOf = (base) => (base === "A" || base === "C" ? base : join >= 70 ? "B" : "C");

    // Tasks: two per process, a judgement task in the constraint, and one step removed before anything is automated.
    const acts = [];
    procs.forEach((p, i) => [TPL[i % 3], TPL[(i + 1) % 3], ...(p === K ? [TPL[3]] : [])].forEach((t, j) => {
      const a = { ...t(p.unit), proc: p.id, h: Math.max(2, Math.round(p.h * R(0.12, 0.22))), legal: t(p.unit).legal || "minimal" }, judge = a.st[2] === 0, head = Math.min(a.st[2], a.st[3]);
      if (judge) Object.assign(a, { status: hasR ? "proof" : "notyet", at: 1, grade: "C", gate: "Know-how lives in people: an agent gathers context only until the playbook is written and signed" });
      else if (!hasR) Object.assign(a, { status: "notyet", at: 1, grade: gradeOf("B"), gate: "Rung 2 needs a Simulation pass. Add Barry RL to prove it before anything acts." });
      else if (i < 2 && j === 0) Object.assign(a, { status: "proven", at: head, grade: "A", gate: head >= 3 ? "Target reached · rung 4 would need a time-to-stop drill and 6 weeks at rung 3" : "Target reached · reviewed each quarter" });
      else Object.assign(a, { status: "proof", at: Math.max(1, head - 1), grade: gradeOf("B"), gate: head >= 3 ? `Simulation passed on ${I(210, 420)} cases · shadow week ${I(1, 3)} of 4` : `Simulation: ${I(120, 199)} of 200 cases run` });
      acts.push(a);
    }));
    const rm = { n: `Re-key ${main.unit} data into a spreadsheet`, proc: main.id, h: I(4, 9), p: [0, 0, 0, 0, 0, 0], st: [0, 0, 0, 0], at: 0, status: "remove", grade: gradeOf("B"), doer: "Removed", legal: "minimal", input: "structured", gate: "Redesign signed off: the system report replaces the spreadsheet" };
    acts.push(rm);

    // Benefits register and track record.
    const headOf = (p) => `Head of ${p.dept}`;
    const PATH = [["Hiring avoided", "1 open role not backfilled", 31000], ["Overtime cut", "Month-end overtime in payroll", I(8, 20) * 1000], ["Contractor cut", "Temporary contractor ends next quarter", I(20, 45) * 1000], ["Redeploy", `Hours move to ${K.n.toLowerCase()}, the constraint`, 0]];
    const benefits = acts.filter((a) => a.status === "proven" || (a.status === "proof" && a.at >= 2)).slice(0, 3).map((a, i) => { const p = procs.find((q) => q.id === a.proc), [path, mech, cash] = PATH[i % PATH.length], h = Math.max(3, Math.round(a.h * 0.6));
      const red = Math.round(h * R(0.2, 0.45)), hire = path === "Hiring avoided" ? Math.round(h * 0.15) : 0, abs = Math.round(h * R(0.15, 0.35)); return { n: `${a.n} at rung ${a.at}`, proc: a.proc, owner: headOf(p), path, mech, cash, h, fate: [abs, red, hire, Math.max(0, h - abs - red - hire)] }; });
    benefits.push({ n: `${rm.n.replace(/^Re-key/, "Re-keying")} removed`, proc: rm.proc, owner: headOf(main), path: "Capacity only", mech: `Hours moved to ${K.n.toLowerCase()}`, cash: 0, h: rm.h, fate: [0, rm.h, 0, 0] });
    const plan = benefits.reduce((a, b) => a + b.h, 0);
    const track = hasR
      ? acts.filter((a) => a.status !== "remove" && a.status !== "notyet").slice(0, 4).map((a, i) => ({ v: i % 2 ? `${a.n}: override rate under 5% in shadow` : `${a.n} reaches ${I(90, 95)}% first-time-right`, by: ["28 Nov", "2 Dec", "8 Dec", "12 Dec"][i], p: [0.8, 0.7, 0.65, 0.6][i], hit: i === 2 ? 0 : 1, got: i === 2 ? "not yet, week 3 of 4" : i % 2 ? `${R(2, 4.6).toFixed(1)}%` : `${I(90, 95)}%` }))
      : [{ v: `Removing the re-keying step gives ${rm.h} h/wk back`, by: "9 Dec", p: 0.8, hit: 1, got: `${rm.h} h/wk` }, { v: `Hours traced to a mapped process reach ${pc + 8}%`, by: "15 Dec", p: 0.6, hit: 0, got: `${pc}%` }];

    const unitB = r2(main.cpu * R(1.06, 1.12)), d = main.cpu - unitB, vol = r2(d * 0.15), mix = r2(Math.abs(d) * 0.06);
    const kap = groups.map((g) => [g.n, I(30, 50), +R(0.56, 0.86).toFixed(2)]);
    const proven = acts.filter((a) => a.status === "proven").length, inProof = acts.filter((a) => a.status === "proof").length;
    const mo = { repetition: +R(3, 4.2).toFixed(1), concentration: +R(48, 58).toFixed(1), automation: +R(52, 64).toFixed(1), focus: +R(21, 29).toFixed(1), switches: +tw(4).toFixed(1) };
    const mixA = [R(70, 80), R(7, 11), R(7, 10), R(3, 5), R(2, 4)], ms = mixA.reduce((a, b) => a + b, 0);
    const conn = (re, sys) => (apps.some((a) => re.test(a[0])) ? [sys, true] : ["not connected", false]);
    const alignV = I(58, 76);

    return {
      bi: { teams: biTeams, apps, appsInUse: I(28, 58), appsFor95: I(9, 17), overlaps: [["ChatGPT", "Claude", `two AI chat tools; ${I(25, 45)}% of people use both every week`]],
        flow, procs: procs.map((p) => ({ id: p.id, name: p.n, team: p.team })), processCoverage: pc,
        ai: { technical: Math.round(observed * R(0.5, 0.6)), ready: c.hours, realistic: Math.round(c.hours * R(0.18, 0.24)), liveSuccess: 0.8, rampY1: 0.24, adoptionUsers: Math.round(live * 0.62), adoptionPct: 62 },
        cost: { turnover: [Math.round(seats * R(2500, 3500)), Math.round(seats * R(10000, 13000))], attrition: Math.round(tw(12)) },
        ret: { investmentY1: Math.round(seats * 1250), redeploy: [["Backlog and slower work", 40], ["Client and customer work", 25], ["Training and coaching", 10], ["Not yet assigned", 25]] },
        coverage: { classified: I(84, 93), caseJoin: join, events: `${((seats * 5800) / 1e6).toFixed(1)}M`,
          connectors: [["HR system", "Personio", true], ["Ticketing", ...conn(/Zendesk/, "Zendesk")], ["ERP", ...conn(/SAP/, "SAP")], ["CRM", ...conn(/Salesforce|HubSpot/, (apps.find((a) => /Salesforce|HubSpot/.test(a[0])) || [""])[0])], ["Sign-in", "Microsoft Entra ID", true], ["Calendar", "Microsoft 365", false], ["Finance and licences", "not connected", false]] } },
      ruleTeams: groups.map((g) => [g.n, g.h, g.mix]),
      hidden: [[`${I(52, 64)}%`, "of work happens outside the system of record", "Outlook, Excel and Teams carry most of it"], [`${I(14, 30)}`, `exception paths observed, ${I(4, 9)} never documented`, `Mostly in ${failure.n.toLowerCase()}`], [`${I(2, 5)}`, "processes use a spreadsheet as a workaround", "Copying between a system and Excel"]],
      monitor: { algorithm: "deterministic-local-v1", quality: { employees: seats, active: live, coverage: +((live / seats) * 100).toFixed(1), freshness: "fresh", daysWithData: 14, daysExpected: 18, gap: "4 working days with no metrics yet" },
        avg: mo, trend: ["Thu", "Fri", "Mon", "Tue", "Wed", "Thu"].map((dname) => [dname, +(mo.repetition * R(0.7, 1.4)).toFixed(2), +(mo.concentration * R(0.88, 1.2)).toFixed(1), +(mo.automation * R(0.55, 1.2)).toFixed(1), +(mo.focus * R(0.5, 1.3)).toFixed(1), +(mo.switches * R(0.8, 1.35)).toFixed(1)]),
        mix: ["Productivity apps", "Communication", "Browser", "Documents", "Spreadsheets"].map((n, i) => [n, +((mixA[i] / ms) * 100).toFixed(1)]), noise: [["File Explorer", +R(15, 21).toFixed(1)], ["File dialogs", +R(11, 17).toFixed(1)]] },
      company: [
        ["org", "Teams and roles", "Groups of 10 or more, roles and what each role costs an hour. A role is not a person, and an AI agent is a different kind of actor.", "M+C", "live", "Groups of 10+ observed", `${groups.length} of ${groups.length}`],
        ["process", "Processes and activities", "What people do, step by step: variants, hand-offs and waiting.", "M+C", "partial", "Hours traced to a mapped process", `${pc}%`],
        ["outcome", "Outcomes and quality", "What the work produces: first-time-right, cycle time, service levels.", "C", "partial", "Rework in mapped processes", `${rwAll}%`],
        ["cost", "Cost and value", "Hours times the rate for each role, plus tools. Capacity value is not cash.", "M+C", "partial", `Cost per ${main.unit}`, `€${main.cpu.toFixed(2)}`],
        ["systems", "Systems and apps", "Which apps carry the work, for how long, and how often people switch between them.", "M", "live", "Apps observed", `${apps.length}`],
        ["objective", "Objectives and targets", "What the company is trying to achieve, with an owner and a target for each.", "C", "partial", "Objectives with an owner", `${I(4, 7)} of 8`],
        ["governance", "Rules and decision rights", "Who may decide what, approval limits, and the policy AI must follow.", "M+C", "partial", "Approval rules in force", `${I(5, 11)}`],
        ["unit", "Units of work", "The unit each process moves. Joins desktop time to a result.", "C", join >= 70 ? "live" : "partial", "Cases joined to a system record", `${join}%`],
        ["demand", "Customers and demand", "How much work arrives, when, and what was promised.", "C", "missing", "Volume against promise", "Not connected"],
        ["evidence", "Evidence and confidence", "How sure Barry is of each figure: coverage, baseline and gaps.", "M", "live", "Laptops reporting", `${Math.round((live / seats) * 100)}%`]],
      labels: kap,
      constraint: { proc: K.id, name: K.n, perWeek: K.vol, wip: Math.round((K.vol * K.days) / 5), util: I(88, 96), flowEff: flow[K.id][3], waitDays: +K.days.toFixed(1), sla: I(62, 84), slaTarget: ((n) => `${n} working day${n > 1 ? "s" : ""}`)(Math.max(1, Math.round(K.days * 0.6))), handoffs: flow[K.id][5] },
      capacity: { paid: seats * 40, practicalPct: 80, atConstraint: 0, removed: rm.h },
      scan: [["Ground rules", "done", "DPIA signed · works agreement or attestation on file"], ["Frame", "done", `8 objectives · first guess at the constraint: ${K.n.toLowerCase()}`],
        ["Observe", "done", `18 days · ${live} of ${seats} laptops`], ["Map", "active", `${procs.length} processes · ${join}% of cases joined to a system record`],
        ["Measure flow and cost", "done", `Baseline locked 16 Nov · constraint confirmed: ${K.n.toLowerCase()}`], ["Profile the work", "active", `${acts.length} tasks profiled · label agreement ${(kap.reduce((a, k) => a + k[2], 0) / kap.length).toFixed(2)}`],
        ["Remove or redesign", "active", `1 step removed, ${rm.h} h/wk`], ["Decide who does it", "active", `${acts.length} tasks with a target rung`],
        hasR ? ["Prove it", "active", `${proven} proven · ${inProof} in proof`] : ["Prove it", "next", "Needs Barry RL to run Simulations"], ["Bank and hold", "active", `Benefits register: ${benefits.length} items · month 2 of 12`]],
      activities: acts, benefits, reinstated: Math.round(plan * R(0.15, 0.25)), track,
      bridge: { metric: `Cost per ${main.unit}`, from: unitB, to: main.cpu, volume: vol, mix, efficiency: r2(d - vol - mix) },
      headline: { proc: main.id, unit: main.unit },
      revenue: ((per, base) => ({ last12: per * live, fte: live, base: ["FY2025", base], trend: [["Q4 25", base], ["Q1 26", Math.round(base + (per - base) * 0.3)], ["Q2 26", Math.round(base + (per - base) * 0.55)], ["Q3 26", Math.round(base + (per - base) * 0.8)], ["Now", per]], target: Math.round((per * 1.07) / 1000) * 1000 }))(...((per) => [per, Math.round(per * R(0.95, 0.985))])(I(95, 185) * 1000)),
      valueRole: ((c1, c2, c3) => [["Serves customers", Math.round(observed * c1), "work a customer sees or pays for"], ["Runs the business", Math.round(observed * c2), "back-office work the company needs"], ["Required control", Math.round(observed * c3), "checks and approvals the rules demand"], ["Failure demand and waste", observed - Math.round(observed * c1) - Math.round(observed * c2) - Math.round(observed * c3), "work that exists because something went wrong earlier"]])(R(0.3, 0.45), R(0.33, 0.42), R(0.06, 0.1)),
      removeFocus: { n: failure.n.toLowerCase(), why: `${flow[failure.id][6]}% of cases leave the main path, most of them from missing or wrong data at the start, and the re-keying step into a spreadsheet is being redesigned out` },
      unitLabels: groups.map((g) => { const p = procs.filter((q) => q.team === g.n).sort((a, b) => b.h - a.h)[0]; return p ? `per ${p.unit}` : ""; }),
      metrics: { unit: { v: main.cpu, b: unitB, t: r2(main.cpu * 0.8), n: `Cost per ${main.unit}`, def: `Cost of the hours that go into one ${main.unit}, across every team that touches it. Each group has its own unit.`, data: "Observed hours, hourly cost, units from connected systems" },
        rework: { v: rwAll, b: rwAll + 2, t: Math.max(4, rwAll - 6) }, coverage: { v: pc, b: Math.round(pc * 0.6), t: 60 },
        knowledge: { v: Math.round(tw(11)), b: Math.round(tw(11)) - 12, t: 80 }, conform: { v: Math.round(tw(10)), b: Math.round(tw(10)) - 3, t: 75 },
        align: { v: alignV, b: alignV - 4, t: 80 }, switch: { v: mo.switches, b: +(mo.switches + 1.2).toFixed(1), t: 20 } },
      split: { unit: groups.map((g) => { const p = procs.filter((q) => q.team === g.n).sort((a, b) => b.h - a.h)[0]; return p ? p.cpu : 0; }),
        rework: biTeams.map((t) => t[9]), conform: biTeams.map((t) => t[10]), knowledge: biTeams.map((t) => t[11]), switch: biTeams.map((t) => t[4]),
        coverage: groups.map((g) => Math.min(95, Math.round((procs.filter((q) => q.team === g.n).reduce((a, p) => a + p.h, 0) / g.h) * 100))), align: groups.map(() => I(55, 80)) }
    };
  }

  function build(c) {
    const meta = CLIENT[c.id] || {}, domain = meta.domain || `${slug(c.name.split(" ")[0])}.example`;
    if (c.id === HOME_WS) return { id: c.id, client: c, domain, depts: PRISTINE.departments, ...PRISTINE };
    const r = rng(c.id), pick = (a) => a[Math.floor(r() * a.length)];
    // Teams picked in onboarding (onboarding.js) become the departments the analytics group by.
    const picked = (c.teams || []).filter((t) => t !== "Other");
    const depts = meta.depts || (picked.length ? picked : ["Operations", "Finance"]), hasM = c.products.includes("m");
    const n = Math.min(14, Math.max(8, Math.round(c.seats / 16)));
    const used = new Set(), names = new Set();
    const employees = Array.from({ length: n }, (_, i) => {
      const dept = depts[i % depts.length], [apps, wf, roles] = LIB[dept] || LIB.Operations;
      let id; do { id = `EMP-${String.fromCharCode(65 + depts.indexOf(dept))}${10 + Math.floor(r() * 89)}`; } while (used.has(id)); used.add(id);
      let name; do { name = `${pick(FIRST)} ${pick(LAST)}`; } while (names.has(name)); names.add(name);
      const s = r(), status = !hasM ? "connected" : s < 0.1 ? "update" : s < 0.15 ? "paused" : "connected";
      return { id, name, dept, role: pick(roles), hours: +(33 + r() * 9).toFixed(1), focus: +(2.4 + r() * 3).toFixed(1),
        monitor: [status === "update" ? "2.4.0" : "2.4.1", status, status === "paused" ? "yesterday" : pick(["just now", "2 min ago", "6 min ago", "14 min ago"])],
        apps, potential: Math.round(22 + r() * 60), super: r() < 0.22, wf };
    });
    const w = depts.map(() => 0.6 + r()), tot = w.reduce((a, b) => a + b, 0), observed = hasM ? Math.round(c.seats * 28.6) : 0;
    const teams = depts.map((d, i) => [d, Math.round((observed * w[i]) / tot), (() => { const m = [24 + r() * 24, 22 + r() * 14, 12 + r() * 16, 4 + r() * 10], s = m.reduce((a, b) => a + b, 0); const p = m.map((x) => Math.round((x / s) * 100)); p[0] += 100 - p.reduce((a, b) => a + b, 0); return p; })()]);
    const own = D.clientAlerts.filter((a) => a[0] === c.id);
    const findings = [];
    for (let i = 0; i < c.alerts; i++) {
      const a = own[i], t = a ? null : ALERT_FILL[(i - own.length) % ALERT_FILL.length], e = employees[Math.floor(r() * employees.length)];
      const [sev, title] = a ? [a[1], a[2]] : [t[0], t[1]];
      findings.push({ id: `${c.initials}-${1100 + i * 3}`, sev, state: "open", at: a ? a[3] : pick(["today 11:02", "yesterday", "Tue"]), emp: e.id, area: "activity", rule: t ? t[5] : "p2",
        title, summary: `${title}. Barry Shield flagged it on a laptop in ${e.dept}.`, tool: t ? t[2] : "AI tool", data: t ? t[3] : "Company data", dest: t ? t[4] : "outside the company", steps: [] });
    }
    findings.push({ id: `${c.initials}-1090`, sev: "low", state: "resolved", at: "last week", emp: employees[0].id, area: "activity", rule: "p3", title: "Personal Claude account used once, now on company SSO", summary: "Moved to the company account after a nudge from Shield.", tool: "Claude (personal)", data: "1 prompt", dest: "claude.ai", steps: [] });
    const f = c.seats / PRISTINE.org.seats;
    const tools = PRISTINE.tools.map((t) => ({ ...t, users: Math.max(1, Math.round(t.users * f)), sessions: Math.max(2, Math.round(t.sessions * f)), depts: depts.filter(() => r() > 0.45).concat(depts.slice(0, 1)), top: [employees[Math.floor(r() * n)].id] }));
    const lead = leadsOf(c.id)[0];
    const bp = hasM ? blueprintFor(c, teams, observed, r) : null;
    return { id: c.id, client: c, domain, depts, employees, teams, observed, ready: c.hours, bp, findings, tools, grants: [], scripts: [],
      org: { name: c.name, initials: c.initials, seats: c.seats, seatsLive: hasM ? Math.round(c.seats * 0.95) : 0, pilotDay: PRISTINE.org.pilotDay, pilotDays: PRISTINE.org.pilotDays },
      shield: { devices: c.products.includes("s") ? Math.round(c.seats * 0.97) : 0, of: c.seats, browsers: c.products.includes("s") ? Math.round(c.seats * 0.93) : 0 },
      clientUser: { name: lead[0], initials: initialsOf(lead[0]), role: lead[1], email: `${slug(lead[0].replace(/^Dr\.\s*/, "")).replace(/-/g, ".")}@${domain}` } };
  }
  const DS = {};
  const dataset = (id) => {
    const d = DS[id] || (DS[id] = build(clientById(id) || clientById(HOME_WS)));
    // Demo data off for the section being drawn (demo-data.js): an empty copy, keeping who the company is.
    return window.BARRY_DEMO && window.BARRY_DEMO.blanking ? window.BARRY_DEMO.blank(d, ["id", "client", "org", "clientUser", "domain"]) : d;
  };
  dataset(HOME_WS); // Acme first, while window.BARRY still holds its own data

  const stored = (() => { try { return localStorage.getItem(WS_KEY); } catch { return null; } })();
  const current = stored === ALL || clientById(stored) ? stored : HOME_WS;
  const dataWs = () => (current === ALL ? HOME_WS : current);
  function apply(ds) {
    D.org = { ...ds.org }; D.employees = ds.employees; D.departments = ds.depts; D.clientUser = ds.clientUser;
    D.blueprint.teams = ds.teams; D.blueprint.observed = ds.observed; D.blueprint.ready = ds.ready; D.blueprint.bi = null;
    if (ds.bp) Object.assign(D.blueprint, ds.bp); // the client's own Blueprint, generated from its teams and workflows
    Object.assign(D.shield, ds.shield);
    D.security.findings = ds.findings; D.security.tools = ds.tools; D.security.grants = ds.grants; D.security.scripts = ds.scripts;
  }
  if (dataWs() !== HOME_WS) apply(dataset(dataWs()));

  // has("m" | "r" | "s") checks the products the workspace was built with; has("monitor" | "app" | "voice" |
  // "meetings" | "rl" | "shield") checks the company's services (onboarding.js), read live from Billing.
  const svcOf = (id = dataWs()) => (window.BARRY_SERVICES ? window.BARRY_SERVICES.of(clientById(id)) : []);
  const has = (p) => current === ALL || !p || (p.length === 1 ? clientById(dataWs()).products.includes(p) : svcOf().includes(p));
  function switchTo(id, hash) {
    if (id !== ALL && !clientById(id)) return;
    try { localStorage.setItem(WS_KEY, id); } catch { /* private mode: nothing to keep */ }
    // Every page, billing included, reads the workspace when it loads, so reload into the new one.
    const target = hash || (id === ALL ? "#/partner" : "#/home");
    if (location.hash === target) location.reload(); else { location.hash = target; location.reload(); }
  }

  /* ── People store ──────────────────────────────────── */
  const STORE_KEY = "barry.people.v1";
  const store = (() => { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; } })();
  const persist = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* private mode */ } };
  if (store.__me) { if (store.__me.partner) Object.assign(D.partnerUser, store.__me.partner); if (store.__me.client && dataWs() === HOME_WS) Object.assign(D.clientUser, store.__me.client); }
  const TIERS = [
    ["owner", "Owner", "Everything, including plan, billing and deleting the workspace"],
    ["admin", "Admin", "People, groups, settings and reports. Can ask the DPO to reveal names"],
    ["analyst", "Analyst", "Every insight and report, and Ember on all workspace data. Read only"],
    ["manager", "Manager", "Team totals and reports for the groups they manage"],
    ["member", "Member", "Their own data in My data, and Ember about their own work"]
  ];
  const TIER = Object.fromEntries(TIERS.map(([k, n]) => [k, n]));
  const CAPS = [
    ["See their own data (My data)", [1, 1, 1, 1, 1]],
    ["Ask Ember about their own work", [1, 1, 1, 1, 1]],
    ["Team totals for their groups", [1, 1, 1, 1, 0]],
    ["All insights, people and reports", [1, 1, 1, 0, 0]],
    ["Run, save and schedule reports", [1, 1, 1, 1, 0]],
    ["Export CSV (logged)", [1, 1, 1, 0, 0]],
    ["Invite people and change tiers", [1, 1, 0, 0, 0]],
    ["Groups, portal and security settings", [1, 1, 0, 0, 0]],
    ["Ask the DPO to reveal names", [1, 1, 0, 0, 0]],
    ["Plan, billing and delete workspace", [1, 0, 0, 0, 0]]
  ];
  const SECTIONS = [["home", "Home"], ["blueprint", "Blueprint and process maps"], ["teams", "Teams"], ["shield", "Shield alerts"], ["reports", "Reports"], ["ember", "Ember chat"], ["mydata", "My data, for every employee"]];

  function seed(id) {
    const ds = dataset(id), c = ds.client, r = rng(id + ":people"), pick = (a) => a[Math.floor(r() * a.length)];
    const email = (name) => `${name.replace(/^Dr\.\s*/, "").toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/\s+/g, ".")}@${ds.domain}`;
    const leads = leadsOf(id), seatProds = c.products.filter((p) => p !== "r");
    const members = leads.map(([name, role, tier], i) => ({ id: `${id}-l${i}`, name, email: email(name), role, tier, products: c.products.slice(), status: "active",
      last: ["today", "today", "yesterday"][i] || "today", invitedBy: i ? leads[0][0] : D.partner.name, added: "16 Nov" }));
    ds.employees.forEach((e, i) => {
      const invited = i % 5 === 3;
      members.push({ id: `${id}-${e.id}`, emp: e.id, name: e.name, email: email(e.name), role: e.role, tier: e.super ? "manager" : "member", products: seatProds.slice(),
        status: invited ? "invited" : "active", last: invited ? "" : pick(["today", "today", "yesterday", "2 days ago", "last week"]),
        invitedBy: (leads[1] || leads[0])[0], sent: invited ? pick(["today", "2 days ago", "5 days ago"]) : "", added: pick(["16 Nov", "17 Nov", "20 Nov", "2 Dec"]) });
    });
    const guests = [[D.partnerUser.name, "Partner admin", "admin", D.partnerUser.email], ["Priya Nair", "Technician", "analyst", "priya.nair@northwind.example"]]
      .concat(id === HOME_WS ? [["Ruth Mensah", "External auditor", "analyst", "ruth.mensah@auditwise.example"]] : [])
      .map(([name, role, tier, mail], i) => ({ id: `${id}-g${i}`, name, email: mail, role, tier, guest: true, org: i < 2 ? D.partner.name : "AuditWise", products: [], status: "active", last: i ? "yesterday" : "today", invitedBy: leads[0][0], added: "16 Nov" }));
    const byDept = (d) => members.filter((m) => m.emp && (ds.employees.find((e) => e.id === m.emp) || {}).dept === d).map((m) => m.id);
    // One group per department. People join it when they pick their team in the Barry app (first launch);
    // the teams are the ones the admin picked when setting up the workspace (onboarding.js).
    const groups = ds.depts.map((d) => deptGroup(id, d, byDept(d)))
      .concat([
        { id: `${id}-c-leadership`, name: "Leadership", source: "Custom", desc: "Gets the weekly summary and the Shield risk report", members: members.filter((m) => /^(owner|admin)$/.test(m.tier)).map((m) => m.id) },
        { id: `${id}-c-dpo`, name: "Data protection", source: "Custom", desc: "Approves every name reveal", members: [...new Set(members.filter((m) => /data protection|compliance/i.test(m.role)).map((m) => m.id).concat(members[1] ? [members[1].id] : []))] },
        { id: `${id}-c-champions`, name: "AI champions", source: "Custom", desc: "Early users who test new agents and prompts", members: members.filter((m) => m.emp && (ds.employees.find((e) => e.id === m.emp) || {}).super).map((m) => m.id) }
      ]);
    return { members: members.concat(guests), groups, link: { on: true, token: Math.floor(r() * 0xffffff).toString(36) }, defaultTier: "member",
      portal: { on: true, cobrand: true, address: `https://portal.northwind.example/${id}`, sections: Object.fromEntries(SECTIONS.map(([k]) => [k, k !== "blueprint" || c.products.includes("m")])), sso: "Microsoft Entra ID", scim: id === HOME_WS, twofa: true },
      saved: [
        { id: `${id}-s1`, key: "risk", name: "Shield risk by team", freq: "Weekly · Monday 08:00", to: "Leadership", last: "Mon 08:00", owner: (leads[1] || leads[0])[0] },
        { id: `${id}-s2`, key: "coverage", name: "Monitor coverage", freq: "Monthly · 1st", to: "Just me", last: "1 Dec", owner: D.partnerUser.name }
      ],
      audit: [["today 09:14", D.partnerUser.name, "Exported Shield risk by team (CSV)"], ["today 08:02", (leads[1] || leads[0])[0], "Signed in with Microsoft Entra ID"],
        ["yesterday", "Unknown", "Failed sign-in for a member: wrong password, third try in 10 minutes", "Authentication", "warning", "failure"],
        ["yesterday", (leads[1] || leads[0])[0], "Changed a member from Member to Manager"], ["Mon", leads[0][0], "Approved a name reveal for a Shield alert"],
        ["Mon", D.partnerUser.name, "Created the organisation MCP key \u201cClaude \u2014 Leadership\u201d"], ["2 Dec", (leads[1] || leads[0])[0], "Invited 3 people"],
        ["1 Dec", D.partnerUser.name, "Turned on Require SSO"]] };
  }
  const deptGroup = (id, d, members) => ({ id: `${id}-t-${slug(d)}`, name: d, source: "Barry app", dept: true, desc: `Everyone who picked ${d} as their team in the Barry app`, members });
  // Workspaces saved before department groups came from the Barry app get the new source and wording.
  const ws = (id = dataWs()) => {
    if (!store[id]) store[id] = seed(id);
    if (window.BARRY_DEMO && window.BARRY_DEMO.blanking) return window.BARRY_DEMO.blank(store[id]); // demo data off (demo-data.js)
    store[id].groups.forEach((g) => { if (g.id.startsWith(`${id}-t-`) && !g.dept) Object.assign(g, deptGroup(id, g.name, g.members)); });
    return store[id];
  };
  // The department a member picked in the Barry app ("" before they have).
  const deptOf = (wid, m) => (m.emp ? (dataset(wid).employees.find((e) => e.id === m.emp) || {}).dept || "" : "");
  const actor = () => (ctx && ctx.isClient() ? D.clientUser : D.partnerUser).name;
  const audit = (id, text) => { const st = ws(id); st.audit.unshift(["just now", actor(), text]); st.audit = st.audit.slice(0, 60); persist(); };
  // [when, who, what, category, severity, result]; older entries only have the first three.
  const auditCat = (t) => (/sign(ed)?[ -]in|password|sso/i.test(t) && !/require|turned/i.test(t) ? "Authentication" : /export/i.test(t) ? "Export" : /reveal/i.test(t) ? "Data" : /invite|member|tier|group|removed|revoked the invite|handover|leaving|already left/i.test(t) ? "Members" : /key|sso|two-step|directory sync|device|sign-in to/i.test(t) ? "Security" : "Settings");
  const auditSev = (t) => (/reveal|export|deleted|removed|revoked|failed|turned (off|the client portal off)/i.test(t) ? "warning" : /require sso|delete/i.test(t) ? "critical" : "info");
  const auditRows = (st) => st.audit.map((e) => (e.length >= 6 ? e : [e[0], e[1], e[2], auditCat(e[2]), auditSev(e[2]), "success"]));
  const wsIds = () => (current === ALL ? D.clients.map((c) => c.id) : [dataWs()]);
  const wsName = (id) => (clientById(id) || {}).name || id;
  const memberById = (wid, mid) => ws(wid).members.find((m) => m.id === mid);

  /* ── Shared bits ───────────────────────────────────── */
  const showNames = () => !!(ctx && ctx.state.showNames);
  const whoE = (e) => (showNames() ? esc(e.name) : e.id);
  const av = (name, cls = "") => `<span class="avatar ${cls}">${esc(initialsOf(name))}</span>`;
  const ptags = (ps) => (ps.length ? `<span class="ptags">${ps.map((p) => `<span class="ptag on">${PROD[p]}</span>`).join("")}</span>` : '<span class="muted">—</span>');
  const statusPill = (m) => (m.status === "invited" ? ctx.pill("building", "Invited") : ctx.pill("live", "Active"));
  const tierSel = (wid, m) => `<select class="ws-select" data-wa="tier" data-ws="${wid}" data-mid="${m.id}" aria-label="Access tier for ${esc(m.name)}">${TIERS.map(([k, n]) => `<option value="${k}"${m.tier === k ? " selected" : ""}>${n}</option>`).join("")}</select>`;
  const openAlerts = (ds, empId) => ds.findings.filter((f) => f.emp === empId && f.state !== "resolved");
  const SEVR = { critical: 0, high: 1, medium: 2, low: 3 };
  const rerender = () => { const y = window.scrollY; ctx.route(); window.scrollTo(0, y); };
  function download(name, cols, rows) {
    const cell = (v) => { const s = String(v == null ? "" : v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const csv = [cols.map((c) => cell(c.l)), ...rows.map((r) => cols.map((c) => cell(r[c.k])))].map((r) => r.join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `${slug(name)}-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function modal(title, body, foot) {
    closeModal();
    document.body.insertAdjacentHTML("beforeend", `<div class="wsm-scrim" data-wa="modal-close"></div>
      <div class="wsm" role="dialog" aria-modal="true" aria-labelledby="wsm-t">
        <div class="wsm-head"><h2 id="wsm-t">${title}</h2><button class="x" data-wa="modal-close" aria-label="Close">${icon("x", 16)}</button></div>
        <div class="wsm-body">${body}</div><div class="wsm-foot">${foot}</div></div>`);
    const f = $(".wsm textarea, .wsm input:not([type=checkbox]), .wsm select"); if (f) f.focus();
  }
  function closeModal() { $$(".wsm, .wsm-scrim").forEach((x) => x.remove()); }
  const bars = (items) => { const max = Math.max(1, ...items.map((i) => +i[1] || 0)); return `<ul class="hbars">${items.map(([l, v, d]) => `<li><span class="hb-l">${esc(l)}</span><span class="hb-t"><i style="width:${((+v || 0) / max) * 100}%"></i></span><span class="hb-v num">${d != null ? esc(d) : fmt(v)}</span></li>`).join("")}</ul>`; };

  /* ── 2. People ─────────────────────────────────────── */
  const ins = { team: "All", group: "All", status: "All", q: "", sort: "hours", dir: -1 };
  const mem = { q: "", by: "none" };
  function insightRows() {
    return wsIds().flatMap((wid) => {
      const ds = dataset(wid), st = ws(wid);
      return ds.employees.map((e) => {
        const m = st.members.find((x) => x.emp === e.id) || {}, al = openAlerts(ds, e.id).sort((a, b) => SEVR[a.sev] - SEVR[b.sev]);
        return { wid, ws: wsName(wid), e, m, groups: st.groups.filter((g) => g.members.includes(m.id)).map((g) => g.name),
          name: showNames() ? e.name : e.id, team: e.dept, tier: TIER[m.tier] || "Member", status: e.monitor[1] === "connected" ? "Collecting" : e.monitor[1] === "update" ? "Update due" : "Paused",
          hours: e.hours, focus: e.focus, potential: e.potential, alerts: al.length, worst: al[0], apps: e.apps.join(", "), work: e.wf[0] };
      });
    });
  }
  function filteredRows() {
    const q = ins.q.toLowerCase();
    const rows = insightRows().filter((r) => (ins.team === "All" || r.team === ins.team) && (ins.group === "All" || r.groups.includes(ins.group))
      && (ins.status === "All" || (ins.status === "Collecting" ? r.status === "Collecting" : r.status !== "Collecting"))
      && (!q || `${r.name} ${r.e.id} ${r.team} ${r.apps} ${r.e.role} ${r.ws}`.toLowerCase().includes(q)));
    const k = ins.sort, d = ins.dir;
    return rows.sort((a, b) => (typeof a[k] === "number" ? (a[k] - b[k]) * d : String(a[k]).localeCompare(String(b[k])) * d));
  }
  const INS_COLS = [["name", "Person"], ["ws", "Workspace"], ["team", "Team"], ["tier", "Access tier"], ["status", "Monitor"], ["hours", "Hours a week", 1], ["focus", "Focus a day", 1], ["potential", "AI could take", 1], ["alerts", "Open alerts", 1]];
  function insightTable() {
    const rows = filteredRows(), all = current === ALL;
    if (!rows.length) return `<div class="empty" style="min-height:180px"><p>No one matches these filters.</p></div>`;
    const th = INS_COLS.filter((c) => all || c[0] !== "ws").map(([k, l, n]) => `<th class="${n ? "right" : ""}"><button class="th-sort${ins.sort === k ? " on" : ""}" data-wa="sort" data-k="${k}">${l}${ins.sort === k ? (ins.dir > 0 ? " ↑" : " ↓") : ""}</button></th>`).join("");
    const MON = { Collecting: ctx.pill("live", "Collecting"), "Update due": ctx.pill("building", "Update due"), Paused: ctx.pill("draft", "Paused") };
    return `<table class="table ins-table"><thead><tr>${th}<th>Main apps</th><th class="right"><span class="hv-sr">Leaving</span></th></tr></thead><tbody>${rows.map((r) => `<tr>
      <td><div class="person"><span class="avatar">${showNames() ? esc(initialsOf(r.e.name)) : r.e.id.slice(4, 6)}</span><span><b>${whoE(r.e)}</b><small>${esc(r.e.role)}${r.groups.length > 1 ? ` · ${esc(r.groups.filter((g) => g !== r.team).join(", "))}` : ""}</small></span></div></td>
      ${all ? `<td class="muted">${esc(r.ws)}</td>` : ""}
      <td class="muted">${esc(r.team)}</td><td>${esc(r.tier)}</td><td>${MON[r.status]}</td>
      <td class="right num">${r.hours.toFixed(1)} h</td><td class="right num">${r.focus.toFixed(1)} h</td>
      <td class="right"><span class="pot"><i style="width:${r.potential}%"></i></span><span class="num">${r.potential}%</span></td>
      <td class="right num">${r.alerts ? `<span class="sevdot sev-${r.worst.sev}" title="Worst: ${r.worst.sev}"></span>${r.alerts}` : '<span class="muted">0</span>'}</td>
      <td>${r.e.apps.slice(0, 3).map(ctx.appChip).join("")}</td>
      <td class="right">${r.m.leave ? (r.m.leave.state === "waiting" ? ctx.pill("building", `Leaving · ${dayOf(r.m.leave.day)}`) : ctx.pill("draft", r.m.leave.state === "done" ? "Handed over" : "Left"))
        : r.m.emp && r.m.status === "active" ? `<button class="btn btn-sm btn-ghost hv-btn" data-wa="leave" data-ws="${r.wid}" data-mid="${r.m.id}">Mark as leaving</button>` : ""}</td></tr>`).join("")}</tbody></table>`;
  }
  function insightsBody() {
    const rows = insightRows(), teams = [...new Set(rows.map((r) => r.team))], groups = [...new Set(wsIds().flatMap((w) => ws(w).groups.filter((g) => g.source === "Custom").map((g) => g.name)))];
    const avg = (k) => rows.reduce((a, r) => a + r[k], 0) / Math.max(1, rows.length);
    const issues = rows.filter((r) => r.status !== "Collecting").length, alerts = rows.reduce((a, r) => a + r.alerts, 0);
    const byTeam = teams.map((t) => { const rs = rows.filter((r) => r.team === t); return [t, rs.reduce((a, r) => a + r.potential, 0) / rs.length, rs.length]; }).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const sel = (wa, val, opts, label, all) => `<select class="ws-select" data-wa="${wa}" aria-label="${label}">${opts.map((o) => `<option value="${esc(o)}"${o === val ? " selected" : ""}>${esc(o === "All" ? all : o)}</option>`).join("")}</select>`;
    return `<div class="grid g-4" style="margin-bottom:16px">
        ${ctx.kpi("People", `${rows.length}<small> in ${current === ALL ? `${wsIds().length} workspaces` : "the sample"}</small>`, `${rows.length - issues} collecting · ${issues} with an issue`)}
        ${ctx.kpi("Average week", `${avg("hours").toFixed(1)}<small> h</small>`, `${avg("focus").toFixed(1)} h of focus a day`)}
        ${ctx.kpi("AI could take", `${Math.round(avg("potential"))}<small>%</small>`, "of each person's work, on average")}
        ${ctx.kpi("Open Shield alerts", alerts, `${rows.filter((r) => r.alerts).length} people involved`)}
      </div>
      <div class="grid g-2 ins-top" style="margin-bottom:16px">
        <section class="card card-pad"><span class="eyebrow">By team</span><h3 class="ws-h3">Share of work AI could take</h3>${bars(byTeam.map(([t, v, n]) => [t, v, `${Math.round(v)}% · ${n} people`]))}</section>
        <section class="card card-pad"><span class="eyebrow">Ask Barry Ember</span><h3 class="ws-h3">Questions admins ask</h3>
          <div class="ask-list">${["Which team has the most work AI could take?", "Who has Monitor issues to fix?", "Export everyone as a table", "Who is most at risk?"].map((q) => `<button class="ask-q" data-ember-ask="${esc(q)}">${icon("spark", 14)}<span>${esc(q)}</span>${icon("arrow", 14)}</button>`).join("")}</div>
          <p class="muted ws-fine">Ember answers from the same data as this page.</p></section>
      </div>
      ${leaveIntro()}
      <section class="card">
        <div class="toolbar ws-toolbar">
          ${sel("f-team", ins.team, ["All", ...teams], "Team", "All teams")}${groups.length ? sel("f-group", ins.group, ["All", ...groups], "Group", "All groups") : ""}${sel("f-status", ins.status, ["All", "Collecting", "Issue"], "Monitor status", "Any Monitor status")}
          <span class="spacer"></span>
          <input class="search" id="ins-search" placeholder="Search people, apps or roles" value="${esc(ins.q)}" aria-label="Search people">
          <button class="btn btn-sm" data-wa="ins-csv">${icon("download", 14)} Export CSV</button>
        </div>
        <div id="ins-table" class="tbl-scroll">${insightTable()}</div>
      </section>
      <p class="muted ws-fine">Per-person rows show work patterns, never a score or a ranking. ${showNames() ? "Names are revealed, and every view is logged." : "Names stay pseudonymised until an admin reveals them with the DPO's approval."}</p>`;
  }

  function memberRows(kind) {
    const q = mem.q.toLowerCase();
    return wsIds().flatMap((wid) => ws(wid).members.map((m) => ({ wid, m })))
      .filter(({ m }) => (kind === "guests" ? m.guest : kind === "invites" ? m.status === "invited" : !m.guest))
      .filter(({ m }) => !q || `${m.name} ${m.email} ${m.role}`.toLowerCase().includes(q))
      .sort((a, b) => a.m.name.replace(/^Dr\.\s*/, "").localeCompare(b.m.name.replace(/^Dr\.\s*/, "")));
  }
  function memberTable(kind) {
    const rows = memberRows(kind), all = current === ALL;
    if (!rows.length) return `<div class="empty" style="min-height:160px"><p>${kind === "invites" && !mem.q ? "No invites waiting. Everyone you invited has joined." : "No one matches that search."}</p></div>`;
    if (kind === "invites") return `<table class="table mem-table"><thead><tr><th>Invited</th>${all ? "<th>Workspace</th>" : ""}<th>Access tier</th><th>Invited by</th><th>Sent</th><th class="right"></th></tr></thead><tbody>${rows.map(({ wid, m }) => `<tr>
      <td><div class="person">${av(m.name, "inv")}<span><b>${esc(m.email)}</b><small>${esc(m.role || "New member")}</small></span></div></td>${all ? `<td class="muted">${esc(wsName(wid))}</td>` : ""}
      <td>${tierSel(wid, m)}</td><td class="muted">${esc(m.invitedBy || "")}</td><td class="muted">${esc(m.sent || "today")}</td>
      <td class="right"><span class="row-acts"><button class="btn btn-sm" data-wa="resend" data-ws="${wid}" data-mid="${m.id}">Resend</button><button class="btn btn-sm btn-ghost" data-wa="remove" data-ws="${wid}" data-mid="${m.id}">Revoke</button></span></td></tr>`).join("")}</tbody></table>`;
    if (kind === "members" && mem.by === "dept") return memberTableByDept(rows);
    return `<table class="table mem-table"><thead><tr><th>User <span class="muted">↑</span></th>${all ? "<th>Workspace</th>" : ""}<th>Groups</th><th>${kind === "guests" ? "Organisation" : "Licences"}</th><th>Access tier</th><th>Status</th><th>Last active</th><th class="right"></th></tr></thead><tbody>${rows.map(({ wid, m }) => {
      const gs = ws(wid).groups.filter((g) => g.members.includes(m.id)).map((g) => g.name);
      return `<tr>
      <td><div class="person">${av(m.name, m.guest ? "guest" : "")}<span><b>${esc(m.name)}</b><small>${esc(m.email)}</small></span></div></td>${all ? `<td class="muted">${esc(wsName(wid))}</td>` : ""}
      <td>${gs.length ? `<span class="gtags">${gs.slice(0, 2).map((g) => `<span class="gtag">${esc(g)}</span>`).join("")}${gs.length > 2 ? `<span class="gtag more">+${gs.length - 2}</span>` : ""}</span>` : '<span class="muted">None</span>'}</td>
      <td>${kind === "guests" ? `<span class="muted">${esc(m.org)} · ${esc(m.role)}</span>` : ptags(m.products)}</td>
      <td>${tierSel(wid, m)}</td><td>${statusPill(m)}</td><td class="muted">${esc(m.last || "Not yet")}</td>
      <td class="right"><button class="icon-btn" data-wa="remove" data-ws="${wid}" data-mid="${m.id}" title="Remove ${esc(m.name)}" aria-label="Remove ${esc(m.name)}">${icon("x", 14)}</button></td></tr>`; }).join("")}</tbody></table>`;
  }
  // Members in sections, one per department (the team each person picked in the Barry app).
  function memberTableByDept(rows) {
    const all = current === ALL, by = new Map();
    rows.forEach((r) => { const d = deptOf(r.wid, r.m) || "No team yet"; if (!by.has(d)) by.set(d, []); by.get(d).push(r); });
    const order = [...by.keys()].sort((a, b) => (a === "No team yet") - (b === "No team yet") || by.get(b).length - by.get(a).length || a.localeCompare(b));
    const cols = all ? 7 : 6;
    return `<table class="table mem-table mem-grouped"><thead><tr><th>User</th>${all ? "<th>Workspace</th>" : ""}<th>Licences</th><th>Access tier</th><th>Status</th><th>Last active</th></tr></thead>
      ${order.map((d) => { const rs = by.get(d); return `<tbody><tr class="mem-sec"><td colspan="${cols}"><b>${esc(d)}</b><span class="muted">${rs.length} ${rs.length === 1 ? "person" : "people"}</span>${d === "No team yet" ? '<small class="muted">Haven\'t picked a team in the Barry app yet</small>' : ""}</td></tr>
      ${rs.map(({ wid, m }) => `<tr><td><div class="person">${av(m.name)}<span><b>${esc(m.name)}</b><small>${esc(m.email)}</small></span></div></td>${all ? `<td class="muted">${esc(wsName(wid))}</td>` : ""}
        <td>${ptags(m.products)}</td><td>${tierSel(wid, m)}</td><td>${statusPill(m)}</td><td class="muted">${esc(m.last || "Not yet")}</td></tr>`).join("")}</tbody>`; }).join("")}</table>`;
  }

  /* ── Leaving: hand a person's work over to a successor ──
     Company-owned work (agents they published to the Company bank, process maps and documentation they
     contributed, shared project spaces) moves as soon as the admin sends the request. Personal work moves only
     if the leaver agrees in their own Barry app, where they choose what goes. Activity and Monitor data, voice
     profiles, recordings, private chats they don't select and scores never move. People show by pseudonym only.
     The successor finds it all in "Pick up their work" in their Barry app, with a catch-up chat.
     m.leave = { state: "waiting" | "done" | "left", to, day (YYYY-MM-DD), company: [keys], personal: [keys], note, log: [[when, text]] } */
  const LV_COMPANY = [["agents", "Agents they published to the Company bank"], ["maps", "Process maps and documentation they contributed"], ["spaces", "Shared project spaces"]];
  const LV_PERSONAL = [["private", "Their private agents", ""], ["meetings", "Meeting notes and action items", "Summaries, not recordings"], ["docs", "Documents and project chats they choose", ""], ["commit", "Open commitments", ""]];
  const LV_NEVER = ["Activity and Barry Monitor data", "Voice profiles", "Meeting recordings", "Private chats they don't select", "Any scores (Barry keeps none)"];
  const empOf = (wid, m) => dataset(wid).employees.find((e) => e.id === m.emp) || {};
  const pAv = (id) => `<span class="avatar">${esc(String(id || "").slice(4, 6))}</span>`;
  const dayOf = (iso) => (iso ? new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const isoIn = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const nowLabel = () => dayOf(todayISO());
  // What the leaver has that is company-owned. Demo figures, the same on every visit.
  function leaverWork(wid, m) {
    const e = empOf(wid, m), r = rng(`${wid}:${m.emp}:handover`), wf = e.wf && e.wf.length ? e.wf : ["Team processes"], n = (a, b) => a + Math.floor(r() * (b - a + 1));
    const agents = wf.slice(0, n(e.super ? 1 : 0, 2)).map((w) => `${w} helper`);
    const maps = wf.map((w) => `${w} process map`).concat(Array.from({ length: n(1, 3) }, (_, i) => ["Team playbook", "How-to notes", "Checklist", "Templates"][i]));
    const spaces = Array.from({ length: n(1, 2) }, (_, i) => [`${e.dept || "Team"} projects`, `${wf[0]} improvements`][i]);
    return { agents, maps, spaces };
  }
  const leavers = () => wsIds().flatMap((wid) => ws(wid).members.filter((m) => m.leave && !m.leave.hidden).map((m) => ({ wid, m })));
  const lvLog = (m, text) => { m.leave.log = m.leave.log || []; m.leave.log.push([nowLabel(), text]); };
  function lvAudit(wid, who, text) { const st = ws(wid); st.audit.unshift(["just now", who, text]); st.audit = st.audit.slice(0, 60); persist(); }

  // Who can be marked as leaving: active people with a pseudonym who aren't already leaving.
  const canLeave = (wid) => ws(wid).members.filter((x) => x.emp && x.status === "active" && !x.leave).sort((a, b) => a.emp.localeCompare(b.emp));
  function openLeave(wid, mid) {
    const pool = canLeave(wid), m = memberById(wid, mid) || pool[0];
    if (!m || !m.emp) { ctx.toast("No one in this workspace can be marked as leaving right now"); return; }
    const e = empOf(wid, m), work = leaverWork(wid, m);
    const others = ws(wid).members.filter((x) => x.emp && x.id !== m.id && x.status === "active" && !x.leave)
      .map((x) => ({ x, e: empOf(wid, x) })).sort((a, b) => (b.e.dept === e.dept) - (a.e.dept === e.dept) || a.x.emp.localeCompare(b.x.emp));
    const first = others[0];
    const cnt = (k) => work[k].length;
    const list = (k) => (work[k].length ? work[k].slice(0, 3).join(", ") + (work[k].length > 3 ? ` and ${work[k].length - 3} more` : "") : "None yet");
    modal("Hand over their work", `<p class="muted hv-lead">When people leave, their agents and ways of working stay with the team. Pick a successor so they can pick up faster.</p>
      <label class="set-field"><span>Who is leaving</span><select class="ws-select hv-pick" id="hv-who" data-wa="leave-who" data-ws="${wid}">${pool.map((x) => { const xe = empOf(wid, x); return `<option value="${x.id}"${x.id === m.id ? " selected" : ""}>${esc(x.emp)} · ${esc(xe.role || x.role)} · ${esc(xe.dept || "No team yet")}</option>`; }).join("")}</select>
        <small>People show by pseudonym, with their role and team.</small></label>
      <div class="set-field"><span>Successor</span>
        <input class="search gr-filter" id="hv-filter" placeholder="Search by pseudonym, role or team" aria-label="Search for a successor">
        <div class="gr-list hv-list" role="radiogroup" aria-label="Successor">${others.length ? others.map(({ x, e: xe }, i) => `<label class="chk gr-person"><input type="radio" name="hv-to" value="${x.id}"${i === 0 ? " checked" : ""}> ${pAv(x.emp)}<span><b>${esc(x.emp)}</b><small>${esc(xe.role || x.role)} · ${esc(xe.dept || "No team yet")}${xe.dept === e.dept ? " · same team" : ""}</small></span></label>`).join("") : '<p class="muted hv-none">No one else is active in this workspace yet.</p>'}</div></div>
      <label class="set-field"><span>Last working day</span><input class="set-input hv-date" type="date" id="hv-day" value="${isoIn(28)}">
        <small id="hv-past" hidden>This date has passed. If they've already left, they can't consent, so only company-owned work moves.</small></label>
      <div class="set-field"><span>Moves now · company-owned</span>
        <div class="hv-group">${LV_COMPANY.map(([k, l]) => `<label class="chk hv-opt"><input type="checkbox" name="hv-co" value="${k}"${cnt(k) ? " checked" : " disabled"}><span><b>${esc(l)} <em class="num">${cnt(k)}</em></b><small>${esc(list(k))}</small></span></label>`).join("")}</div>
        <small>These belong to ${esc(wsName(wid))}, so they move to the successor as soon as you send this.</small></div>
      <div class="set-field"><span>Moves only with their consent · personal</span>
        <div class="hv-group">${LV_PERSONAL.map(([k, l, d]) => `<label class="chk hv-opt"><input type="checkbox" name="hv-pe" value="${k}" checked><span><b>${esc(l)}</b>${d ? `<small>${esc(d)}</small>` : ""}</span></label>`).join("")}</div>
        <small>${esc(m.emp)} gets a consent screen in their own Barry app and chooses which items go. You see only whether they agreed, never the content. If they leave without answering, only company-owned work moves.</small></div>
      <div class="hv-never"><b>${icon("lock", 13)} Never moves</b><p>${LV_NEVER.map(esc).join(" · ")}. These stay private and are never handed to anyone.</p></div>
      <label class="set-field"><span>Note to the successor <small class="muted">Optional</small></span><textarea class="set-input" id="hv-note" rows="2" maxlength="400" placeholder="For example: start with the open commitments, the client review is on the 20th."></textarea></label>
      <p class="am-err" id="am-err" role="alert"></p>`,
      `<button class="btn btn-sm" data-wa="modal-close">Cancel</button><button class="btn btn-primary btn-sm" data-wa="leave-send" data-ws="${wid}" data-mid="${m.id}"${first ? "" : " disabled"}>Send handover request</button>`);
    const w = $(".wsm"); if (w) w.classList.add("hv-modal");
  }
  function sendLeave(wid, mid) {
    const m = memberById(wid, mid), to = ($("input[name=hv-to]:checked") || {}).value, day = $("#hv-day").value;
    const err = !to ? "Pick a successor." : !day ? "Add their last working day." : "";
    if (err) { $("#am-err").textContent = err; return; }
    const succ = memberById(wid, to), company = $$("input[name=hv-co]:checked").map((i) => i.value), personal = $$("input[name=hv-pe]:checked").map((i) => i.value);
    const gone = day < todayISO();
    m.leave = { state: gone ? "left" : personal.length ? "waiting" : "done", to, day, company, personal, note: $("#hv-note").value.trim().slice(0, 400), sent: nowLabel(), log: [] };
    lvLog(m, "Handover requested"); if (company.length) lvLog(m, `Company-owned work moved to ${succ.emp}`);
    lvAudit(wid, actor(), `Marked ${m.emp} as leaving (last day ${dayOf(day)}) and requested a handover to ${succ.emp}. ${company.length ? "Company-owned work moved now" : "No company-owned work to move"}`);
    if (gone) { lvLog(m, "Left without consenting"); lvAudit(wid, "Barry", `${m.emp} has already left and can't consent: only company-owned work moved to ${succ.emp}`); }
    else if (!personal.length) lvLog(m, `Handed over to ${succ.emp}`);
    persist(); closeModal();
    ctx.toast(gone ? `${m.emp} has already left, so only company-owned work moved to ${succ.emp}` : personal.length ? `Handover sent. ${m.emp} gets a consent screen in their Barry app` : `Company-owned work handed over to ${succ.emp}`);
    rerender();
  }
  // The line and button near Members (and on Insights), then the handovers in progress.
  const leaveIntro = () => `<div class="hv-explain">${icon("people", 14)}<span>When people leave, their agents and ways of working stay with the team.</span>
      ${current === ALL ? '<span class="muted">Open a client to hand someone\'s work over</span>' : `<button class="btn btn-sm" data-wa="leave" data-ws="${dataWs()}">Mark someone as leaving</button>`}</div>${leaveCard()}`;
  function leaveCard() {
    const ls = leavers(); if (!ls.length) return "";
    const all = current === ALL;
    return `<section class="card hv-card" aria-label="People leaving">
      <div class="hv-card-head"><span class="eyebrow">${icon("people", 13)} Leaving</span><span class="muted">${ls.length} ${ls.length === 1 ? "handover" : "handovers"}</span></div>
      ${ls.map(({ wid, m }) => {
        const L = m.leave, succ = memberById(wid, L.to) || { emp: "their successor" }, e = empOf(wid, m), day = dayOf(L.day);
        const line = L.state === "waiting" ? "Handover requested · waiting for their consent" : L.state === "done" ? `Handed over to ${succ.emp} · ${day}` : `Left on ${day} without consenting · only company-owned work moved to ${succ.emp}`;
        const sub = L.state === "waiting" ? `${m.emp} has a consent screen in their Barry app. Company-owned work is already with ${succ.emp}.`
          : L.state === "done" ? `${succ.emp} picks it up in "Pick up their work" in their Barry app: the agents, meeting notes, documents and open commitments, with a catch-up chat.`
          : `Their personal work stays private and was not moved. ${succ.emp} has the company-owned work in "Pick up their work" in their Barry app.`;
        const steps = [["Requested", L.sent, "done"], ["Company-owned work moved", L.company.length ? L.sent : "Nothing to move", "done"],
          ["Their consent", L.state === "waiting" ? "Waiting" : L.state === "done" ? (L.personal.length ? "Given" : "Not needed") : "Not given", L.state === "waiting" ? "wait" : L.state === "done" ? "done" : "skip"],
          ["Last day", day, L.state === "waiting" ? "" : "done"]];
        const acts = L.state === "waiting" ? `<button class="btn btn-sm" data-wa="leave-remind" data-ws="${wid}" data-mid="${m.id}">Remind</button><button class="btn btn-sm btn-ghost" data-wa="leave-cancel" data-ws="${wid}" data-mid="${m.id}">Cancel</button>
            <span class="hv-demo"><span class="muted">Demo:</span><button class="btn btn-sm btn-ghost" data-wa="leave-consent" data-ws="${wid}" data-mid="${m.id}">They agree</button><button class="btn btn-sm btn-ghost" data-wa="leave-gone" data-ws="${wid}" data-mid="${m.id}">They leave without answering</button></span>`
          : `<button class="btn btn-sm btn-ghost" data-wa="leave-hide" data-ws="${wid}" data-mid="${m.id}">Dismiss</button>`;
        return `<div class="hv-item hv-${L.state}">
          <div class="hv-who">${pAv(m.emp)}<span><b>${esc(m.emp)} <span class="hv-arrow" aria-label="to">${icon("arrow", 13)}</span> ${esc(succ.emp)}</b><small>${esc(e.role || m.role)} · ${esc(e.dept || "No team yet")}${all ? ` · ${esc(wsName(wid))}` : ""} · last day ${esc(day)}</small></span></div>
          <p class="hv-line"><b>${esc(line)}</b><small>${esc(sub)}</small></p>
          <ol class="hv-steps">${steps.map(([l, v, s]) => `<li class="${s}"><span class="hv-dot" aria-hidden="true"></span><span>${esc(l)}<small>${esc(v)}</small></span></li>`).join("")}</ol>
          ${L.note ? `<p class="hv-note"><span class="muted">Note to ${esc(succ.emp)}:</span> ${esc(L.note)}</p>` : ""}
          <div class="row-acts hv-acts">${acts}</div></div>`; }).join("")}
    </section>`;
  }
  function groupsBody() {
    const all = wsIds().flatMap((wid) => ws(wid).groups.map((g) => ({ wid, g }))).sort((a, b) => (b.g.dept ? 1 : 0) - (a.g.dept ? 1 : 0));
    return `<div class="toolbar ws-toolbar"><span class="muted ws-lead">Each department is a group: people join it when they pick their team in the Barry app. Groups decide who gets which report and who sees which team. Add your own for anything else.</span><span class="spacer"></span><button class="btn btn-primary btn-sm" data-wa="group-new">${icon("plus", 14)} New group</button></div>
      <div class="grid g-3 grp-grid">${all.map(({ wid, g }) => { const ms = g.members.map((id) => memberById(wid, id)).filter(Boolean); return `
        <section class="card card-pad grp-card">
          <div class="grp-top"><b>${esc(g.name)}</b><span class="gsrc ${g.source === "Custom" ? "custom" : g.dept ? "dept" : ""}">${g.source === "Custom" ? "Custom" : g.dept ? `${icon("people", 12)} Department` : `${icon("branch", 12)} ${esc(g.source)}`}</span></div>
          <small class="muted">${esc(g.desc || "")}</small>
          <div class="grp-av">${ms.slice(0, 6).map((m) => av(m.name)).join("")}${ms.length > 6 ? `<span class="avatar more">+${ms.length - 6}</span>` : ""}<span class="grp-n">${ms.length} ${ms.length === 1 ? "member" : "members"}</span></div>
          <div class="grp-acts"><button class="btn btn-sm" data-wa="group-edit" data-gid="${g.id}">Manage members</button>${g.source === "Custom" ? `<button class="btn btn-sm btn-ghost" data-wa="group-del" data-ws="${wid}" data-gid="${g.id}">Delete</button>` : ""}</div>
        </section>`; }).join("")}</div>`;
  }
  function inviteLinkBlock() {
    if (current === ALL) return "";
    const st = ws(), url = `https://app.barry.example/join/${dataWs()}-${st.link.token}`;
    return `<div class="invite-link"><div><b>Add members via link</b><p>Anyone with an @${esc(dataset(dataWs()).domain)} address who opens this link joins as ${esc(TIER[st.defaultTier])}. Only Owners and Admins can see it. You can also <button class="link-btn" data-wa="link-new">make a new link</button>.</p></div>
      <div class="il-acts"><button class="btn btn-sm il-copy" data-wa="link-copy" data-url="${esc(url)}"${st.link.on ? "" : " disabled"}>Copy link</button>
      <label class="toggle"><input type="checkbox" data-wa="link-toggle" ${st.link.on ? "checked" : ""} aria-label="Invite link on"><span class="sw"></span></label></div></div>`;
  }
  function peopleTabsHTML(base, tab, withInsights) {
    const n = (k) => memberRows(k).length;
    const list = [...(withInsights ? [["insights", "Insights"]] : []), ["guests", "Guests", n("guests")], ["members", "Members", n("members")], ...(current === ALL ? [] : [["groups", "Groups", ws().groups.length]]), ["invites", "Invites", n("invites")]];
    return `<nav class="tabs" role="tablist" aria-label="People">${list.map(([k, l, c]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? "on" : ""}" data-href="${base}/${k}">${l}${c != null ? `<span class="c">${c}</span>` : ""}</button>`).join("")}</nav>`;
  }
  function peopleSection(tab) {
    if (tab === "insights") return insightsBody();
    if (tab === "groups") return groupsBody();
    return `<div class="toolbar ws-toolbar"><input class="search" id="mem-search" placeholder="Search by name or email" value="${esc(mem.q)}" aria-label="Search members">${tab === "members" ? `<select class="ws-select" data-wa="mem-by" aria-label="Group members"><option value="none"${mem.by === "none" ? " selected" : ""}>No grouping</option><option value="dept"${mem.by === "dept" ? " selected" : ""}>Group by department</option></select>` : ""}<span class="spacer"></span>
      ${current === ALL ? '<span class="muted ws-lead">Open a client to invite people to it</span>' : `<div class="split"><button class="btn btn-primary btn-sm" data-wa="add">${icon("plus", 14)} Add members</button><button class="btn btn-primary btn-sm split-more" data-wa="add-menu" aria-label="More ways to add members">${icon("down", 14)}</button></div>`}</div>
      ${tab === "members" ? leaveIntro() : ""}
      <div id="mem-table" data-kind="${tab}" class="card tbl-scroll">${memberTable(tab)}</div>`;
  }
  const PEOPLE_TABS = ["insights", "members", "guests", "groups", "invites"];
  function pagePeople(tab) {
    tab = PEOPLE_TABS.includes(tab) && !(current === ALL && tab === "groups") ? tab : "insights";
    const where = current === ALL ? "every client" : D.org.name;
    return `${ctx.topbar([[current === ALL ? D.partner.name : D.org.name, current === ALL ? "#/partner" : "#/home"], ["People"]])}
    <div class="page">
      <div class="page-head"><div><span class="eyebrow">Workspace · ${current === ALL ? "All clients" : "Admin"}</span><h1>People</h1>
        <p>Everyone at ${esc(where)}: what their week looks like, which access tier they have, the groups they are in and who is still to join.</p></div>
        <div class="actions">${tab === "insights" && ctx.namesToggle ? ctx.namesToggle() : ""}<a class="btn btn-sm" href="#/reports">${icon("doc", 14)} Reports</a></div></div>
      ${peopleTabsHTML("#/people", tab, true)}
      ${tab === "members" ? inviteLinkBlock() : ""}
      <div id="ppl-body">${peopleSection(tab)}</div>
    </div>`;
  }

  /* ── 3. Reports ────────────────────────────────────── */
  const REPORTS = [
    { key: "workforce", name: "Workforce summary", d: "Hours, focus time and the share of work AI could take, by team.", prod: "m", ic: "people" },
    { key: "coverage", name: "Monitor coverage", d: "Laptops collecting, updates due and paused, by team.", prod: "m", ic: "download" },
    { key: "risk", name: "Shield risk by team", d: "Open alerts by team and severity.", prod: "s", ic: "shield" },
    { key: "adoption", name: "AI tool adoption", d: "Which AI tools people use, how often, and whether they are approved.", prod: "s", ic: "spark" },
    { key: "licences", name: "Licence usage", d: "Seats bought, in use and still free, for each product.", ic: "coins" },
    { key: "access", name: "Access review", d: "Every member by access tier, with pending invites. For your quarterly review.", ic: "lock" },
    { key: "clients", name: "Client portfolio", d: "Seats, products, alerts and work AI could take, for every client.", partner: true, ic: "branch" }
  ];
  const rep = { scope: "ws" };
  function runReport(key, scope) {
    const ids = scope === "all" || current === ALL ? D.clients.map((c) => c.id) : [dataWs()], multi = ids.length > 1, groupBy = multi ? "Workspace" : "Team";
    const dsOf = ids.map(dataset);
    const rowsBy = (fn) => (multi ? dsOf.map((ds) => fn(ds.employees, ds.client.name, ds)) : dsOf[0].depts.map((t) => fn(dsOf[0].employees.filter((e) => e.dept === t), t, dsOf[0]))).filter(Boolean);
    const avgOf = (es, k) => es.reduce((a, e) => a + e[k], 0) / Math.max(1, es.length);
    if (key === "workforce") {
      const rows = rowsBy((es, g, ds) => (es.length && ds.client.products.includes("m") ? { g, people: es.length, hours: +avgOf(es, "hours").toFixed(1), focus: +avgOf(es, "focus").toFixed(1), potential: Math.round(avgOf(es, "potential")) } : null)).sort((a, b) => b.potential - a.potential);
      return { cols: [{ k: "g", l: groupBy }, { k: "people", l: "People", n: 1 }, { k: "hours", l: "Hours a week", n: 1 }, { k: "focus", l: "Focus a day", n: 1 }, { k: "potential", l: "AI could take %", n: 1 }], rows, chart: ["g", "potential", "%"] };
    }
    if (key === "coverage") {
      const rows = rowsBy((es, g, ds) => { if (!es.length || !ds.client.products.includes("m")) return null; const c = (s) => es.filter((e) => e.monitor[1] === s).length; return { g, people: es.length, ok: c("connected"), update: c("update"), paused: c("paused"), pct: Math.round((c("connected") / es.length) * 100) }; });
      return { cols: [{ k: "g", l: groupBy }, { k: "people", l: "People", n: 1 }, { k: "ok", l: "Collecting", n: 1 }, { k: "update", l: "Update due", n: 1 }, { k: "paused", l: "Paused", n: 1 }, { k: "pct", l: "Coverage %", n: 1 }], rows, chart: ["g", "pct", "%"] };
    }
    if (key === "risk") {
      const rows = rowsBy((es, g, ds) => { if (!ds.client.products.includes("s")) return null; const ids2 = es.map((e) => e.id), fs = ds.findings.filter((f) => f.state !== "resolved" && ids2.includes(f.emp)); const c = (s) => fs.filter((f) => f.sev === s).length; return { g, open: fs.length, critical: c("critical"), high: c("high"), medium: c("medium"), low: c("low") }; })
        .sort((a, b) => b.open - a.open);
      return { cols: [{ k: "g", l: groupBy }, { k: "open", l: "Open alerts", n: 1 }, { k: "critical", l: "Critical", n: 1 }, { k: "high", l: "High", n: 1 }, { k: "medium", l: "Medium", n: 1 }, { k: "low", l: "Low", n: 1 }], rows, chart: ["g", "open", ""] };
    }
    if (key === "adoption") {
      const map = {};
      dsOf.filter((ds) => ds.client.products.includes("s")).forEach((ds) => ds.tools.forEach((t) => { const x = map[t.name] || (map[t.name] = { g: t.name, status: t.status[0].toUpperCase() + t.status.slice(1), account: t.account, users: 0, sessions: 0 }); x.users += t.users; x.sessions += t.sessions; }));
      const rows = Object.values(map).sort((a, b) => b.sessions - a.sessions);
      return { cols: [{ k: "g", l: "AI tool" }, { k: "status", l: "Status" }, { k: "account", l: "Sign-in" }, { k: "users", l: "People", n: 1 }, { k: "sessions", l: "Sessions a week", n: 1 }], rows, chart: ["g", "sessions", ""] };
    }
    if (key === "licences") {
      const rows = ["m", "s", "r"].flatMap((p) => {
        const inIds = ids.filter((id) => clientById(id).products.includes(p)); if (!inIds.length) return [];
        if (p === "r") { const n = inIds.reduce((a, id) => a + (id === HOME_WS && ctx.liveAgents ? ctx.liveAgents() : clientById(id).agents), 0); return [{ g: "Barry RL", unit: "live agents", seats: n, assigned: n, free: 0, pct: 100 }]; }
        const seats = inIds.reduce((a, id) => a + clientById(id).seats, 0);
        const assigned = inIds.reduce((a, id) => { const ppl = ws(id).members.filter((m) => !m.guest); return a + Math.round(clientById(id).seats * (ppl.filter((m) => m.products.includes(p) && m.status === "active").length / Math.max(1, ppl.length))); }, 0);
        return [{ g: `Barry ${PROD[p]}`, unit: "seats", seats, assigned, free: seats - assigned, pct: Math.round((assigned / seats) * 100) }];
      });
      return { cols: [{ k: "g", l: "Product" }, { k: "unit", l: "Unit" }, { k: "seats", l: "Bought", n: 1 }, { k: "assigned", l: "In use", n: 1 }, { k: "free", l: "Free", n: 1 }, { k: "pct", l: "In use %", n: 1 }], rows, chart: ["g", "pct", "%"] };
    }
    if (key === "access") {
      const rows = ids.flatMap((id) => ws(id).members.map((m) => ({ g: m.name, ws: wsName(id), email: m.email, tier: TIER[m.tier], kind: m.guest ? `Guest · ${m.org}` : "Member", status: m.status === "invited" ? "Invited" : "Active", last: m.last || "Not yet" })))
        .sort((a, b) => TIERS.findIndex((t) => t[1] === a.tier) - TIERS.findIndex((t) => t[1] === b.tier));
      return { cols: [{ k: "g", l: "Name" }, ...(multi ? [{ k: "ws", l: "Workspace" }] : []), { k: "email", l: "Email" }, { k: "tier", l: "Access tier" }, { k: "kind", l: "Type" }, { k: "status", l: "Status" }, { k: "last", l: "Last active" }], rows,
        chartItems: TIERS.map(([, n]) => [n, rows.filter((r) => r.tier === n).length, `${rows.filter((r) => r.tier === n).length} people`]) };
    }
    if (key === "clients") {
      const rows = D.clients.map((c) => ({ g: c.name, seats: c.seats, products: c.products.map((p) => PROD[p]).join(", "), stage: c.stage, hours: c.hours, alerts: c.id === dataWs() ? dataset(c.id).findings.filter((f) => f.state !== "resolved").length : c.alerts, agents: c.agents }));
      return { cols: [{ k: "g", l: "Client" }, { k: "seats", l: "Seats", n: 1 }, { k: "products", l: "Products" }, { k: "stage", l: "Where they are" }, { k: "hours", l: "Could go to AI (h/wk)", n: 1 }, { k: "alerts", l: "Open alerts", n: 1 }, { k: "agents", l: "Agents", n: 1 }], rows, chart: ["g", "alerts", ""] };
    }
    return { cols: [], rows: [] };
  }
  const repTable = (out) => (out.rows.length ? `<table class="table"><thead><tr>${out.cols.map((c) => `<th class="${c.n ? "right" : ""}">${esc(c.l)}</th>`).join("")}</tr></thead><tbody>${out.rows.map((r) => `<tr>${out.cols.map((c, i) => `<td class="${c.n ? "right num" : i ? "muted" : ""}">${i ? esc(typeof r[c.k] === "number" ? r[c.k].toLocaleString("en-GB") : r[c.k]) : `<b>${esc(r[c.k])}</b>`}</td>`).join("")}</tr>`).join("")}</tbody></table>`
    : `<div class="empty" style="min-height:160px"><p>Nothing to show. This report needs a product that ${current === ALL || rep.scope === "all" ? "none of these clients have" : `${esc(D.org.name)} doesn't have`}.</p></div>`);
  const repChart = (out) => { const items = out.chartItems || (out.chart ? out.rows.map((r) => [r[out.chart[0]], r[out.chart[1]], `${(+r[out.chart[1]]).toLocaleString("en-GB")}${out.chart[2]}`]) : []); return items.length ? bars(items.slice(0, 10)) : ""; };
  const crumbsHome = () => [current === ALL ? D.partner.name : D.org.name, current === ALL ? "#/partner" : "#/home"];
  function reportView(key, savedId) {
    const st = ws(), sv = savedId && st.saved.find((s) => s.id === savedId);
    const def = sv && sv.snapshot ? { key: "ember", name: sv.name, d: "Saved from a Barry Ember answer.", ic: "spark" } : REPORTS.find((r) => r.key === key);
    if (!def) return pageReports();
    const scope = current === ALL ? "all" : rep.scope, out = sv && sv.snapshot ? sv.snapshot : runReport(def.key, scope);
    const canAll = !ctx.isClient() && current !== ALL && def.key !== "clients" && !(sv && sv.snapshot);
    rep.last = { name: def.name, out };
    return `${ctx.topbar([crumbsHome(), ["Reports", "#/reports"], [def.name]])}
    <div class="page">
      <div class="page-head"><div><span class="eyebrow">${icon(def.ic, 13)} Report</span><h1>${esc(def.name)}</h1><p>${esc(def.d)} ${scope === "all" ? "All clients" : esc(D.org.name)} · last full week.</p></div>
        <div class="actions">${canAll ? `<div class="view-seg" role="radiogroup" aria-label="Scope"><button role="radio" aria-checked="${rep.scope !== "all"}" class="${rep.scope !== "all" ? "on" : ""}" data-wa="scope" data-v="ws">${esc(D.org.name)}</button><button role="radio" aria-checked="${rep.scope === "all"}" class="${rep.scope === "all" ? "on" : ""}" data-wa="scope" data-v="all">All clients</button></div>` : ""}
          <button class="btn btn-sm" data-ember-ask="${esc(`Explain the ${def.name} report`)}">${icon("spark", 14)} Ask Ember</button>
          <button class="btn btn-sm" data-wa="rep-csv">${icon("download", 14)} Export CSV</button>
          ${sv ? "" : `<button class="btn btn-primary btn-sm" data-wa="rep-save" data-key="${def.key}">${icon("clock", 14)} Save and schedule</button>`}</div></div>
      ${repChart(out) ? `<section class="card card-pad" style="margin-bottom:16px"><span class="eyebrow">At a glance</span>${repChart(out)}</section>` : ""}
      <section class="card tbl-scroll">${repTable(out)}</section>
      <p class="muted ws-fine">${out.rows.length} rows. Exports are logged in Settings › Security and sign-in.</p>
    </div>`;
  }
  function pageReports(key, id) {
    // Running a report opens it in the main chat: chat on the left, the report on the right (ember-chat.js).
    // On a fresh page load the chat script may not be ready yet, so wait for it (up to about 3 seconds).
    if (key) {
      const run = key === "saved" ? [null, id] : [key, null];
      try { history.replaceState(null, "", `${location.pathname}${location.search}#/reports`); } catch (e) { /* keeps the address */ }
      let tries = 0;
      const go = () => { const E = window.BARRY_EMBER; if (E && E.report) E.report(run[0], run[1]); else if (++tries < 60) setTimeout(go, 50); };
      setTimeout(go, 0);
    }
    const list = REPORTS.filter((r) => !r.partner || !ctx.isClient());
    const sched = wsIds().flatMap((wid) => ws(wid).saved.map((s) => ({ wid, s })));
    return `${ctx.topbar([crumbsHome(), ["Reports"]])}
    <div class="page">
      <div class="page-head rep-head"><div><span class="eyebrow">Workspace · Reports</span><h1>Reports</h1>
        <p>Run a report on ${current === ALL ? "every client at once" : esc(D.org.name)}, export it as CSV, or save it and have it emailed every week. You can also ask Barry Ember for any table and save the answer as a report.</p></div></div>
      <section class="card rep-custom">
        <span class="barry-orb rep-orb" data-orb data-orb-tone="violet"></span>
        <div><b>Custom report</b><p>Tell Barry Ember what you need. It asks a few questions in the chat on the right, builds the table, and you save it here.</p></div>
        <button class="btn btn-primary" data-ember-build>${icon("plus", 15)} Build a custom report</button>
      </section>
      <div class="grid g-3 rep-grid">${list.map((r) => { const off = r.prod && !has(r.prod); return `
        <section class="card card-pad rep${off ? " off" : ""}"><span class="rep-ic">${icon(r.ic, 18)}</span><b>${esc(r.name)}</b><p>${esc(r.d)}</p>
          <div class="rep-foot">${off ? `<span class="muted">Needs Barry ${PROD[r.prod]}</span>` : `<a class="btn btn-sm btn-primary" href="#/reports/${r.key}">Run report ${icon("arrow", 14)}</a>`}${r.prod ? `<span class="ptag on">${PROD[r.prod]}</span>` : ""}</div></section>`; }).join("")}</div>
      <div class="section-head" style="margin-top:28px"><h2>Saved and scheduled</h2><p>Sent by email as a PDF with the CSV attached</p></div>
      <section class="card tbl-scroll">${sched.length ? `<table class="table"><thead><tr><th>Report</th>${current === ALL ? "<th>Workspace</th>" : ""}<th>Schedule</th><th>Sends to</th><th>Last run</th><th>Owner</th><th class="right"></th></tr></thead><tbody>${sched.map(({ wid, s }) => `<tr>
        <td><b>${esc(s.name)}</b>${s.snapshot ? ' <span class="gtag">From Ember</span>' : ""}</td>${current === ALL ? `<td class="muted">${esc(wsName(wid))}</td>` : ""}<td class="muted">${esc(s.freq || "Not scheduled")}</td><td class="muted">${esc(s.to || "Just me")}</td><td class="muted">${esc(s.last || "Never")}</td><td class="muted">${esc(s.owner)}</td>
        <td class="right"><span class="row-acts">${current !== ALL ? `<a class="btn btn-sm" href="${s.snapshot ? `#/reports/saved/${s.id}` : `#/reports/${s.key}`}">Open</a>` : `<button class="btn btn-sm" data-wa="switch" data-ws="${wid}" data-hash="#/reports/${s.snapshot ? `saved/${s.id}` : s.key}">Open</button>`}<button class="btn btn-sm btn-ghost" data-wa="rep-del" data-ws="${wid}" data-sid="${s.id}">Delete</button></span></td></tr>`).join("")}</tbody></table>` : `<div class="empty" style="min-height:140px"><p>No saved reports yet. Run one and choose "Save and schedule".</p></div>`}</section>
    </div>`;
  }
  function saveSnapshot(name, cols, rows) {
    const s = { id: `${dataWs()}-s${Date.now().toString(36)}`, key: "ember", name, freq: "", to: "Just me", last: "just now", owner: actor(), snapshot: { cols, rows } };
    ws().saved.unshift(s); persist(); audit(dataWs(), `Saved "${name}" as a report from Barry Ember`);
    return `#/reports/saved/${s.id}`;
  }

  // Save a report built in Ember. Returns its id so a schedule can be added afterwards.
  function saveReport(name, cols, rows) {
    const s2 = { id: `${dataWs()}-s${Date.now().toString(36)}`, key: "ember", name, freq: "", to: "Just me", last: "just now", owner: actor(), snapshot: { cols, rows } };
    ws().saved.unshift(s2); persist(); audit(dataWs(), `Saved the custom report "${name}"`); return s2.id;
  }
  function scheduleReport(id, freq, to) { const s2 = ws().saved.find((x) => x.id === id); if (!s2) return false; s2.freq = freq; s2.to = to; persist(); audit(dataWs(), `Scheduled "${s2.name}": ${freq.toLowerCase()} to ${to}`); return true; }

  /* ── 4. Settings ───────────────────────────────────── */
  const SET_NAV = [["general", "General", "gear"], ["people", "People", "people"], ["models", "AI models", "spark"], ["monitor", "Barry Monitor", "download"], ["portal", "Client portal", "branch"], ["tiers", "Access tiers", "lock"], ["security", "Security and sign-in", "shield"], ["mcp", "MCP Server", "plug"], ["audit", "Audit log", "doc"]];
  const SET_TITLES = { account: "Your account", partner: "Partner" };
  function pageSettings(sec, sub) {
    const all = current === ALL, partner = !ctx.isClient();
    const nav = all ? [] : SET_NAV.filter(([k]) => !(ctx.isClient() && k === "portal"));
    const ok = ["account", ...(partner ? ["partner"] : []), ...nav.map(([k]) => k)];
    sec = ok.includes(sec) ? sec : "account";
    const body = { account: setAccount, partner: setPartner, general: setGeneral, people: () => setPeople(sub), monitor: setMonitor, models: setModels, portal: setPortal, tiers: setTiers, security: setSecurity, mcp: setMcp, audit: setAudit }[sec]();
    const lnk = (k, l, ic) => `<a href="#/settings/${k}" class="${k === sec ? "on" : ""}"${k === sec ? ' aria-current="page"' : ""}>${icon(ic, 16)}<span>${esc(l)}</span></a>`;
    const title = SET_TITLES[sec] || (nav.find(([k]) => k === sec) || [0, "Settings"])[1];
    return `${ctx.topbar([[all ? D.partner.name : D.org.name, all ? "#/partner" : "#/home"], ["Settings", "#/settings"], [title]])}
    <div class="page set-page">
      <div class="set-wrap">
        <aside class="set-nav" aria-label="Settings">
          <div class="set-label">Account</div>
          ${lnk("account", actor(), "person")}
          ${partner ? `<div class="set-label">Partner</div>${lnk("partner", D.partner.name, "branch")}<a href="#/billing">${icon("coins", 16)}<span>Partner pricing</span></a>` : ""}
          ${all ? `<div class="set-label">Workspaces</div><p class="set-hint">Open a client from the switcher to change its own settings.</p>` : `<div class="set-label">Workspace · ${esc(D.org.name)}</div>${nav.map(([k, l, ic]) => lnk(k, l, ic)).join("")}`}
        </aside>
        <div class="set-main">${body}</div>
      </div>
    </div>`;
  }
  const setHead = (t, p, extra = "") => `<div class="set-head"><div><h1>${t}</h1><p>${p}</p></div>${extra}</div>`;
  const field = (l, v, help) => `<label class="set-field"><span>${l}</span><input class="set-input" value="${esc(v)}">${help ? `<small>${help}</small>` : ""}</label>`;
  const row = (title, help, control) => `<div class="set-row"><span><b>${title}</b>${help ? `<small>${help}</small>` : ""}</span>${control}</div>`;
  const tog = (wa, on, label, extra = "") => `<label class="toggle"><input type="checkbox" data-wa="${wa}" ${extra} ${on ? "checked" : ""} aria-label="${esc(label)}"><span class="sw"></span></label>`;
  /* Appearance: light, dark or auto (follows the device). Kept in this browser and applied to <html data-theme>;
     the inline script in dashboard.html applies it before the stylesheets so the page never flashes. */
  const THEME_KEY = "barry.theme", THEMES = [["light", "Light"], ["dark", "Dark"], ["auto", "Auto"]];
  const themeNow = () => { try { const t = localStorage.getItem(THEME_KEY); return THEMES.some(([k]) => k === t) ? t : "light"; } catch (e) { return "light"; } };
  function themeSet(t) {
    try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* private mode: applies for this visit only */ }
    document.documentElement.dataset.theme = t;
    $$("[data-wa='theme']").forEach((b) => { const on = b.dataset.v === t; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
    window.dispatchEvent(new CustomEvent("barry:theme", { detail: t }));
  }
  const themeSeg = () => { const t = themeNow(); return `<div class="view-seg theme-seg" role="radiogroup" aria-label="Appearance">${THEMES.map(([k, l]) => `<button role="radio" aria-checked="${k === t}" class="${k === t ? "on" : ""}" data-wa="theme" data-v="${k}">${l}</button>`).join("")}</div>`; };
  function setGeneral() {
    const ds = dataset(dataWs());
    return `${setHead("General", `The basics for ${esc(D.org.name)}'s workspace.`)}
      <section class="set-card">${field("Workspace name", D.org.name)}${field("Email domain", ds.domain, "People with this domain can join through the invite link")}
        ${field("Time zone", "Europe/Amsterdam (CET)")}${row("Data region", "Where Barry keeps this workspace's data", '<span class="gtag">EU · Frankfurt</span>')}
        ${row("Appearance", "Light, dark, or Auto to follow your device. Applies to this browser", themeSeg())}
        <div class="set-actions"><button class="btn btn-primary btn-sm" data-wa="toast" data-msg="Workspace settings saved">Save changes</button></div></section>`;
  }
  function setPeople(sub) {
    sub = ["insights", "guests", "members", "groups", "invites"].includes(sub) ? sub : "insights";
    return `${setHead("People", `Everyone at ${esc(D.org.name)}: what their week looks like, their access tiers, groups and who is still to join.`, `<span class="set-head-acts">${sub === "insights" && ctx.namesToggle ? ctx.namesToggle() : ""}<a class="link" href="#/settings/tiers">What each tier can do ${icon("arrow", 13)}</a></span>`)}
      ${sub === "members" ? inviteLinkBlock() : ""}
      ${peopleTabsHTML("#/settings/people", sub, current !== ALL)}
      <div id="ppl-body">${peopleSection(sub)}</div>`;
  }
  function setPortal() {
    const st = ws(), p = st.portal, c = clientById(dataWs()), invited = st.members.filter((m) => !m.guest);
    const planName = c.products.length === 3 ? "Full suite" : c.products.includes("m") && c.products.includes("s") ? "Monitor and Shield" : c.products.includes("s") ? "Shield" : "Monitor";
    return `${setHead("Client portal", `What ${esc(D.org.name)}'s own people see when they sign in, and who is invited. Run by ${esc(D.partner.name)}.`, `<button class="btn btn-sm" data-wa="preview-client">${icon("eyeoff", 14)} Preview as client</button>`)}
      <section class="set-card">
        ${row("Client portal", `${esc(D.org.name)}'s people sign in at their own address`, tog("portal-on", p.on, "Client portal on"))}
        ${row("Portal address", "", `<span class="addr"><code>${esc(p.address)}</code><button class="btn btn-sm" data-wa="copy" data-url="${esc(p.address)}">Copy</button></span>`)}
        ${row("Your logo on the portal", `Shows ${esc(D.partner.name)} next to ${esc(D.org.name)} on every screen and email`, `<span class="cob"><span class="msp-logo sm" style="--c:${D.partner.logo}">${esc(D.partner.initials)}</span>${tog("portal-cobrand", p.cobrand, "Co-branding")}</span>`)}
      </section>
      <div class="set-sub"><h2>What the client can open</h2><p>Turn a section off to keep it partner-only.</p></div>
      <section class="set-card">${SECTIONS.map(([k, l]) => row(l, "", tog("portal-sec", p.sections[k], l, `data-k="${k}"`))).join("")}</section>
      <div class="set-sub row-between"><div><h2>Employees invited to the portal</h2><p>${invited.filter((m) => m.status === "active").length} active · ${invited.filter((m) => m.status === "invited").length} invited. A tier change applies at their next sign-in.</p></div>
        <span class="row-acts"><button class="btn btn-sm" data-wa="import-dir">${icon("download", 14)} Import from Entra ID</button><button class="btn btn-primary btn-sm" data-wa="add">${icon("plus", 14)} Invite employees</button></span></div>
      <section class="card tbl-scroll"><table class="table mem-table"><thead><tr><th>Employee</th><th>Access tier</th><th>Licences</th><th>Status</th><th>Invited by</th><th>Last sign-in</th></tr></thead><tbody>
        ${invited.map((m) => `<tr><td><div class="person">${av(m.name)}<span><b>${esc(m.name)}</b><small>${esc(m.email)}</small></span></div></td><td>${tierSel(dataWs(), m)}</td><td>${ptags(m.products)}</td><td>${statusPill(m)}</td><td class="muted">${esc(m.invitedBy)}</td><td class="muted">${esc(m.last || "Not yet")}</td></tr>`).join("")}
      </tbody></table></section>
      <div class="set-sub"><h2>Plan</h2><p>What ${esc(D.org.name)} has, and how much of it is in use.</p></div>
      <section class="set-card plan-card">
        <div class="plan-top"><span><span class="eyebrow">Current plan</span><b>${planName}</b><small>${fmt(c.seats)} seats${c.trial ? " · free Shield assessment" : ""}</small></span><a class="btn btn-sm" href="#/billing">Change plan</a></div>
        <ul class="plan-list">${["m", "s", "r"].map((k) => `<li class="${c.products.includes(k) ? "" : "off"}"><b>Barry ${PROD[k]}</b><span>${c.products.includes(k) ? (k === "r" ? `${c.id === HOME_WS && ctx.liveAgents ? ctx.liveAgents() : c.agents} live agents` : `${fmt(c.seats)} seats · ${invited.filter((m) => m.products.includes(k)).length} invited people licensed`) : "Not in plan"}</span></li>`).join("")}</ul>
      </section>`;
  }
  function setTiers() {
    const st = ws(), count = (k) => st.members.filter((m) => m.tier === k).length;
    return `${setHead("Access tiers", "Five tiers decide what each person can see and do. Every tier keeps Barry's privacy rules: team totals, no scores, names hidden until the DPO approves.")}
      <section class="set-card">${row("Tier for new members", "Used for the invite link and directory imports", `<select class="ws-select" data-wa="default-tier">${TIERS.map(([k, n]) => `<option value="${k}"${st.defaultTier === k ? " selected" : ""}>${n}</option>`).join("")}</select>`)}</section>
      <section class="card tbl-scroll"><table class="table tier-matrix"><thead><tr><th>What they can do</th>${TIERS.map(([k, n]) => `<th class="center">${n}<small>${count(k)} ${count(k) === 1 ? "person" : "people"}</small></th>`).join("")}</tr></thead><tbody>
        ${CAPS.map(([cap, v]) => `<tr><td>${esc(cap)}</td>${v.map((x) => `<td class="center">${x ? `<span class="ok-ic" aria-label="Yes">${icon("check", 14)}</span>` : '<span class="muted" aria-label="No">—</span>'}</td>`).join("")}</tr>`).join("")}
      </tbody></table></section>
      <ul class="tier-notes">${TIERS.map(([, n, d]) => `<li><b>${n}</b><span>${esc(d)}</span></li>`).join("")}</ul>`;
  }
  function setSecurity() {
    const st = more(), p = st.portal, o = st.sso, dom = dataset(dataWs()).domain;
    const cb = `https://app.getbarry.ai/auth/sso/callback/${dataWs()}`;
    return `${setHead("Security and sign-in", "How people sign in, and how each laptop running Barry Monitor proves who it belongs to.")}
      <div class="set-sub"><h2>Single sign-on</h2><p>Connect your identity provider (Microsoft Entra ID, Okta, Google Workspace, Keycloak, or anything that speaks OpenID Connect). Members then sign in through it, and verified people can be added to the workspace automatically.</p></div>
      <section class="set-card">
        ${row("Redirect / callback URL", "Paste this into your identity provider's app registration", `<span class="addr"><code>${esc(cb)}</code><button class="btn btn-sm" data-wa="copy" data-url="${esc(cb)}">Copy</button></span>`)}
        ${row("Enable SSO", "Allow members to sign in through your identity provider", !window.BARRY_FEATURE || window.BARRY_FEATURE("sso") ? tog("sso-on", o.on, "Enable SSO") : window.BARRY_LOCK("sso"))}
        <label class="set-field"><span>Authority (issuer URL)</span><input class="set-input wide" id="sso-authority" value="${esc(o.authority)}" placeholder="https://login.microsoftonline.com/<tenant-id>/v2.0"></label>
        <label class="set-field"><span>Client ID</span><input class="set-input wide" id="sso-client" value="${esc(o.clientId)}" placeholder="Application (client) ID"></label>
        <label class="set-field"><span>Allowed email domains</span><input class="set-input wide" id="sso-domains" value="${esc(o.domains)}" placeholder="${esc(dom)}, ${esc(dom.replace(/\.example$/, ".co.uk"))}"><small>Separate with commas. Only these domains can sign in through SSO.</small></label>
        <label class="set-field"><span>Username claim (optional)</span><input class="set-input wide" id="sso-claim" value="${esc(o.claim)}" placeholder="preferred_username"></label>
        ${row("Auto-provision users", "Create a standard account on first SSO sign-in for verified people who are not members yet", tog("sso-auto", o.auto, "Auto-provision users"))}
        ${row("Require SSO", "Turn off password sign-in for members, and make laptops running Barry Monitor enrol through SSO", tog("sso-require", o.require, "Require SSO"))}
        <div class="set-actions"><button class="btn btn-primary btn-sm" data-wa="sso-save">Save configuration</button></div>
      </section>
      <div class="set-sub"><h2>Other sign-in rules</h2></div>
      <section class="set-card">
        ${row("Sync people from the directory (SCIM)", "New starters are invited and leavers removed automatically", tog("scim", p.scim, "SCIM sync"))}
        ${row("Require two-step sign-in", "For Owners, Admins and Analysts", tog("twofa", p.twofa, "Two-step sign-in"))}
        ${row("Invite link", `Joins as ${TIER[st.defaultTier]}`, tog("link-toggle", st.link.on, "Invite link on"))}
      </section>
      <div class="set-sub"><h2>Barry Monitor device enrollment</h2><p>With SSO, Barry Monitor no longer trusts the user name in its local settings. Each laptop enrols once with <code>Barry.Monitor --enroll</code>: the employee signs in through your identity provider and the laptop gets its own token, which you can revoke here.</p></div>
      <section class="card tbl-scroll">${st.devices.length ? `<table class="table"><thead><tr><th>Employee</th><th>Laptop</th><th>Enrolled</th><th>Last used</th><th>Status</th><th class="right"></th></tr></thead><tbody>${st.devices.map((d) => `<tr>
        <td><div class="person">${av(d.name)}<span><b>${esc(d.name)}</b><small>${esc(d.email)}</small></span></div></td><td class="muted">${esc(d.device)}</td><td class="muted">${esc(d.enrolled)}</td><td class="muted">${esc(d.revoked ? "—" : d.last)}</td>
        <td>${d.revoked ? ctx.pill("draft", "Revoked") : ctx.pill("live", "Enrolled")}</td>
        <td class="right">${d.revoked ? "" : `<button class="btn btn-sm btn-ghost" data-wa="dev-revoke" data-id="${d.id}">Revoke</button>`}</td></tr>`).join("")}</tbody></table>` : `<div class="empty" style="min-height:120px"><p>No laptops enrolled yet.</p></div>`}</section>`;
  }

  /* Your account: the real dashboard's General settings. */
  function setAccount() {
    const me = ctx.isClient() ? D.clientUser : D.partnerUser;
    return `${setHead("Your account", "Your own name, email and how the dashboard looks. These follow you into every workspace.")}
      <section class="set-card">
        <label class="set-field"><span>Name</span><input class="set-input" id="acc-name" value="${esc(me.name)}" autocomplete="name"></label>
        <label class="set-field"><span>Email</span><input class="set-input" id="acc-email" type="email" value="${esc(me.email)}" autocomplete="email"><small>Changing it sends a confirmation link to the new address.</small></label>
        <p class="am-err" id="acc-err" role="alert"></p>
        <div class="set-actions"><button class="btn btn-primary btn-sm" data-wa="acc-save">Save changes</button></div>
      </section>
      <div class="set-sub"><h2>Appearance</h2><p>Choose how the dashboard looks in this browser. Auto follows your device.</p></div>
      <div class="theme-pick" role="radiogroup" aria-label="Appearance">${THEMES.map(([k, l]) => `<button role="radio" aria-checked="${k === themeNow()}" class="theme-opt${k === themeNow() ? " on" : ""}" data-wa="theme" data-v="${k}"><span class="tp tp-${k}"></span>${l}</button>`).join("")}</div>
      <div class="set-sub"><h2>Download Barry Monitor</h2><p>Install Barry Monitor on your own laptop to try it, or push it to everyone from <a class="link" href="#/rollout">Rollout</a>.</p></div>
      <div class="dl-row"><button class="btn" data-wa="toast" data-msg="BarryMonitor-Setup-Win.zip downloaded (demo)">${icon("download", 15)} Windows</button><button class="btn" data-wa="toast" data-msg="BarryMonitor-Setup.zip for macOS downloaded (demo)">${icon("download", 15)} macOS</button></div>
      <div class="set-sub"><h2>Legal</h2><p>The documents that govern your use of Barry.</p></div>
      <div class="dl-row"><a class="btn" href="trust.html" target="_blank" rel="noopener">${icon("doc", 15)} Terms and conditions</a><a class="btn" href="#/privacy">${icon("shield", 15)} Privacy policy</a></div>
      <section class="set-card danger-card">
        <div class="set-row"><span><b>${icon("alert", 15)} Delete account</b><small>Permanently delete your account and everything tied to it: profile, chats, saved reports. This can't be undone.</small></span><button class="btn btn-sm btn-danger" data-wa="acc-delete">Delete my account</button></div>
      </section>
      <section class="set-card set-onboard">${row(`${icon("spark", 15)} Start onboarding`, "Go through setup again: your plan, add-ons, what your people get in the Barry app, and who runs Barry. It starts with what you have now, and nothing changes until you save at the end.", `<button class="btn btn-sm" data-onboard="rerun">Start onboarding</button>`)}</section>`;
  }

  /* Partner: the real MSP console's settings. */
  function setPartner() {
    const P = D.partner, pr = Object.assign({ company: P.name, contact: D.partnerUser.name, email: D.partnerUser.email, region: "EU · Netherlands" }, store.__partner || {});
    return `${setHead(esc(P.name), `Your partner profile, what Barry collects across your ${D.clients.length} client workspaces, and demo controls.`)}
      <div class="set-sub"><h2>Partner profile</h2></div>
      <section class="set-card">
        <label class="set-field"><span>Company</span><input class="set-input" id="pp-company" value="${esc(pr.company)}"></label>
        <label class="set-field"><span>Contact name</span><input class="set-input" id="pp-contact" value="${esc(pr.contact)}"></label>
        <label class="set-field"><span>Contact email</span><input class="set-input" id="pp-email" type="email" value="${esc(pr.email)}"></label>
        <label class="set-field"><span>Region</span><input class="set-input" id="pp-region" value="${esc(pr.region)}"></label>
        <div class="set-actions"><button class="btn btn-primary btn-sm" data-wa="pp-save">Save profile</button></div>
      </section>
      <div class="set-sub"><h2>Privacy and telemetry</h2><p>Barry Monitor collects only the metadata needed to map how work flows. Never screen content, keystrokes or the clipboard.</p></div>
      <section class="set-card">
        ${row("App and window titles only", "Content is never captured. Window titles are scrambled on the laptop", '<span class="ok-ic">' + icon("check", 14) + "</span>")}
        ${row("Each client kept apart", "Every client has its own tenant. No data is shared between clients", '<span class="ok-ic">' + icon("check", 14) + "</span>")}
        ${row("Opt-outs", "People can opt out, and you can exclude apps per client", '<span class="ok-ic">' + icon("check", 14) + "</span>")}
      </section>
      <div class="set-sub"><h2>Demo controls</h2><p>This dashboard runs on demo data in your browser. Reset it to start again.</p></div>
      <section class="set-card">
        ${row("Restart the four steps", "Takes Blueprint, Process Intelligence, Simulation and Agents back to day one", '<button class="btn btn-sm" data-act="reset-process">Restart</button>')}
        ${row("Reset people, reports and chats", "Clears invites, groups, saved reports, keys, the audit log and Ember chats in every workspace", '<button class="btn btn-sm" data-wa="reset-demo">Reset</button>')}
      </section>`;
  }

  /* MCP Server: the real dashboard's endpoint, access keys and Claude quick start. */
  function setMcp() {
    const st = more(), ep = `https://mcp.getbarry.ai/${dataWs()}/mcp`;
    const cli = `claude mcp add --transport http barry ${ep} \\\n  --header "Authorization: Bearer <YOUR_MCP_KEY>"`;
    const cfg = `{\n  "mcpServers": {\n    "barry": {\n      "command": "npx",\n      "args": [\n        "-y", "mcp-remote", "${ep}",\n        "--header", "Authorization: Bearer <YOUR_MCP_KEY>"\n      ]\n    }\n  }\n}`;
    const keys = (kind) => { const ks = st.keys.filter((k) => k.kind === kind); return ks.length ? `<table class="table"><thead><tr><th>Label</th><th>Key prefix</th><th>Created</th><th>Last used</th><th class="right"></th></tr></thead><tbody>${ks.map((k) => `<tr><td><b>${esc(k.label)}</b></td><td><code class="kp">${esc(k.prefix)}…</code></td><td class="muted">${esc(k.created)}</td><td class="muted">${esc(k.last || "Never")}</td><td class="right"><button class="btn btn-sm btn-ghost" data-wa="key-revoke" data-id="${k.id}">Revoke</button></td></tr>`).join("")}</tbody></table>` : '<div class="empty" style="min-height:90px"><p>No keys yet.</p></div>'; };
    const make = (kind, ph) => `<div class="key-make"><input class="set-input" id="key-${kind}" placeholder="${ph}" aria-label="Key label"><button class="btn btn-primary btn-sm" data-wa="key-new" data-kind="${kind}">${icon("plus", 14)} Create key</button></div>`;
    return `${setHead("MCP Server", "Give Claude, Cursor or your own agents Barry's intelligence about this workspace.", `<button class="btn btn-sm" data-act="connect">${icon("plug", 14)} One-click connect</button>`)}
      <section class="set-card">${row("Endpoint", "Every MCP-compatible client connects here", `<span class="addr"><code>${esc(ep)}</code><button class="btn btn-sm" data-wa="copy" data-url="${esc(ep)}">Copy</button></span>`)}</section>
      <div id="key-fresh"></div>
      <div class="set-sub"><h2>Organisation access keys</h2><p>Long-lived keys that can read the whole workspace's metrics. Only Owners and Admins can make them. Treat them like passwords.</p></div>
      ${make("org", "Key label, for example: Claude — Leadership team")}
      <section class="card tbl-scroll">${keys("org")}</section>
      <div class="set-sub"><h2>Personal access keys</h2><p>Personal keys only reach <em>your own</em> data through MCP, nobody else's. Your account email must match your employee record in this workspace.</p></div>
      ${make("personal", "Key label, for example: Claude Desktop — personal")}
      <section class="card tbl-scroll">${keys("personal")}</section>
      <div class="set-sub"><h2>Quick start: Claude</h2></div>
      <section class="set-card code-card">
        <p>Claude Code (command line):</p><div class="code-box"><pre>${esc(cli)}</pre><button class="btn btn-sm" data-wa="copy" data-url="${esc(cli)}">Copy</button></div>
        <p>Claude Desktop: add this to <code>~/Library/Application Support/Claude/claude_desktop_config.json</code></p><div class="code-box"><pre>${esc(cfg)}</pre><button class="btn btn-sm" data-wa="copy" data-url="${esc(cfg)}">Copy</button></div>
        <p class="muted ws-fine">${icon("shield", 12)} All MCP traffic is encrypted in transit, rate limited, and logged per request in the Audit log.</p>
      </section>`;
  }

  /* AI models: chosen and paid for by the company, set here by Owners and Admins. The Barry app only shows the result.
     Keys go to Barry's secret store in the product; this demo keeps only the last four characters, never the key. */
  const AI_PROV = [
    ["anthropic", "Anthropic", "Claude models for chats, agents and meeting reports.", "sk-ant-…"],
    ["openai", "OpenAI", "GPT models, and the AI summary sheet for meetings.", "sk-proj-…"],
    ["elevenlabs", "ElevenLabs", "Meeting transcription and speaker recognition, and calls with Barry.", "sk_…"],
  ];
  const AI_MODELS = [
    ["anthropic", "claude-opus-5-5", "Claude Opus 5.5", "Most capable, for hard work"],
    ["anthropic", "claude-sonnet-5-5", "Claude Sonnet 5.5", "The everyday default"],
    ["anthropic", "claude-haiku-5-5", "Claude Haiku 5.5", "Fast and light"],
    ["openai", "gpt-5.5", "GPT-5.5", "OpenAI's main model"],
    ["openai", "gpt-5.5-mini", "GPT-5.5 mini", "Fast and light"],
  ];
  function aiState() {
    const st = more();
    if (!st.ai) st.ai = { keys: {}, allowed: { "claude-opus-5-5": true, "claude-sonnet-5-5": true, "claude-haiku-5-5": true, "gpt-5.5": true, "gpt-5.5-mini": false }, def: "claude-sonnet-5-5", ember: { url: "", model: "" } };
    return st.ai;
  }
  function setModels() {
    const ai = aiState();
    const keyRow = ([p, name, what, ph]) => {
      const k = ai.keys[p];
      return `<div class="set-row ai-prov"><span><b>${esc(name)}</b><small>${esc(what)}</small>
          <small>${k ? `Company key ••••${esc(k.last4)}, added by ${esc(k.by)} ${esc(k.at)}. ${esc(name)} bills your company directly.` : `Uses Barry's shared key. Usage comes out of your credits at ${esc(name)}'s API prices.`}</small></span>
        <span class="ai-key">${k ? `<span class="gtag">Company key</span>` : `<span class="gtag more">Barry's shared key</span>`}
          <input class="set-input" type="password" autocomplete="off" data-ai-key="${p}" placeholder="${k ? "Paste a new key to replace it" : esc(ph)}" aria-label="${esc(name)} API key">
          <button class="btn btn-sm" data-ai="key-save" data-p="${p}">${k ? "Replace" : "Add company key"}</button>
          ${k ? `<button class="btn btn-sm btn-ghost" data-ai="key-remove" data-p="${p}">Remove</button>` : ""}</span></div>`;
    };
    const allowed = AI_MODELS.filter((m) => ai.allowed[m[1]]);
    return `${setHead("AI models", `The AI models everyone in ${esc(D.org.name)} uses in the Barry app, and who pays for them. People see the result in the app and can't change it there.`)}
      <div class="set-sub"><h2>Providers</h2><p>With a company key, the provider bills ${esc(D.org.name)} directly. Without one, Barry's shared key is used and the usage comes out of your credits.</p></div>
      <section class="set-card">${AI_PROV.map(keyRow).join("")}</section>
      <div class="set-sub"><h2>Models people can use</h2><p>Only these show in the app's model menu. The default is what every new chat starts with.</p></div>
      <section class="set-card">${AI_MODELS.map(([p, id, name, note]) => row(esc(name), `${esc(note)} · ${esc((AI_PROV.find((x) => x[0] === p) || [0, p])[1])}`, `<label class="toggle"><input type="checkbox" data-ai-model="${id}" ${ai.allowed[id] ? "checked" : ""} aria-label="Allow ${esc(name)}"><span class="sw"></span></label>`)).join("")}
        ${row("Default model", "For new chats in the Barry app", `<select class="ws-select" data-ai-default aria-label="Default model">${allowed.map(([, id, name]) => `<option value="${id}"${ai.def === id ? " selected" : ""}>${esc(name)}</option>`).join("")}</select>`)}</section>
      <div class="set-sub"><h2>Barry Ember</h2><p>Barry Ember runs on Barry's built-in engine. Point it at your company's own model (any OpenAI-compatible endpoint) and it answers from there instead.</p></div>
      <section class="set-card">${row("Endpoint URL", "", `<input class="set-input" data-ai-ember="url" value="${esc(ai.ember.url)}" placeholder="https://models.yourcompany.com/v1" aria-label="Endpoint URL">`)}
        ${row("Model name", "The model's name at that endpoint", `<input class="set-input" data-ai-ember="model" value="${esc(ai.ember.model)}" placeholder="barry-company" aria-label="Model name">`)}
        <div class="set-actions"><button class="btn btn-primary btn-sm" data-ai="ember-save">Save</button></div></section>
      <p class="muted ws-fine">${icon("shield", 12)} Only pseudonyms, roles and teams go to hosted models for analytics. Every change here is in the Audit log.</p>`;
  }
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-ai]"); if (!el) return;
    const ai = aiState(), p = el.dataset.p, name = p && (AI_PROV.find((x) => x[0] === p) || [0, p])[1];
    if (el.dataset.ai === "key-save") {
      const inp = document.querySelector(`[data-ai-key="${p}"]`), v = inp ? inp.value.trim() : "";
      if (v.length < 12) { if (inp) inp.focus(); ctx.toast(`Paste the ${name} API key first`); return; }
      const had = !!ai.keys[p];
      ai.keys[p] = { last4: v.slice(-4), by: actor(), at: "just now" }; inp.value = "";
      persist(); audit(dataWs(), `${had ? "Replaced" : "Added"} the company ${name} API key`); rerender(); ctx.toast(`${name} now uses your company's key`);
    } else if (el.dataset.ai === "key-remove") {
      delete ai.keys[p]; persist(); audit(dataWs(), `Removed the company ${name} API key`); rerender(); ctx.toast(`${name} is back on Barry's shared key`);
    } else if (el.dataset.ai === "ember-save") {
      const url = (document.querySelector('[data-ai-ember="url"]') || {}).value || "", model = (document.querySelector('[data-ai-ember="model"]') || {}).value || "";
      if (url && !/^https:\/\//i.test(url.trim())) { ctx.toast("Use an https:// address for your company model"); return; }
      ai.ember = { url: url.trim(), model: model.trim() }; persist(); audit(dataWs(), url ? "Pointed Barry Ember at the company model" : "Set Barry Ember back to Barry's built-in engine"); rerender(); ctx.toast("Barry Ember saved");
    }
  });
  document.addEventListener("change", (ev) => {
    const el = ev.target, ai = el.matches && (el.matches("[data-ai-model], [data-ai-default]")) ? aiState() : null; if (!ai) return;
    if (el.dataset.aiModel) {
      const id = el.dataset.aiModel, on = el.checked, name = (AI_MODELS.find((m) => m[1] === id) || [0, 0, id])[2];
      if (!on && AI_MODELS.filter((m) => ai.allowed[m[1]]).length < 2) { el.checked = true; ctx.toast("Keep at least one model for people to use"); return; }
      ai.allowed[id] = on;
      if (!on && ai.def === id) ai.def = (AI_MODELS.find((m) => ai.allowed[m[1]]) || [])[1];
      persist(); audit(dataWs(), `${on ? "Allowed" : "Turned off"} ${name} in the Barry app`); rerender();
    } else {
      ai.def = el.value; persist(); audit(dataWs(), `Set the default model to ${(AI_MODELS.find((m) => m[1] === el.value) || [0, 0, el.value])[2]}`); ctx.toast("Default model saved");
    }
  });

  /* Audit log: the real dashboard's filters and summary, on this workspace's events. */
  const aud = { q: "", sev: "all", cat: "all" };
  const AUD_CATS = ["Authentication", "Members", "Security", "Settings", "Data", "Export"];
  function auditFiltered() {
    const q = aud.q.toLowerCase();
    return auditRows(ws()).filter((e) => (aud.sev === "all" || e[4] === aud.sev) && (aud.cat === "all" || e[3] === aud.cat) && (!q || `${e[1]} ${e[2]} ${e[3]}`.toLowerCase().includes(q)));
  }
  function auditTable() {
    const rows = auditFiltered(), SEV = { critical: ctx.pill("new", "Critical"), warning: ctx.pill("building", "Warning"), info: ctx.pill("draft", "Info") };
    return rows.length ? `<table class="table"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Category</th><th>Severity</th><th>Result</th></tr></thead><tbody>${rows.map((e) => `<tr><td class="muted">${esc(e[0])}</td><td>${esc(e[1])}</td><td>${esc(e[2])}</td><td class="muted">${esc(e[3])}</td><td>${SEV[e[4]] || SEV.info}</td><td class="${e[5] === "failure" ? "res-fail" : "muted"}">${e[5] === "failure" ? "Failed" : "Success"}</td></tr>`).join("")}</tbody></table>`
      : '<div class="empty" style="min-height:120px"><p>No events match these filters.</p></div>';
  }
  /* ── Settings › Barry Monitor: who is live, and which Monitor version each laptop runs ── */
  const monF = { f: "all", q: "", ver: "all" };
  function monitorRows() {
    const ds = dataset(dataWs()), R = window.BARRY_ROLLOUT || { notDeployed: () => [], latest: "2.4.1" }, pre = (D.org.initials || "BA").toUpperCase();
    const lap = (id) => { let h = 0; for (const ch of id) h = (h * 33 + ch.charCodeAt(0)) >>> 0; return `${pre}-MBP-${1000 + (h % 8999)}`; };
    const live = ds.employees.map((e) => {
      const st = e.monitor[1] === "connected" ? "live" : e.monitor[1] === "update" ? "update" : "paused";
      return { who: whoE(e), id: e.id, team: e.dept, laptop: lap(e.id), st, stl: { live: "Live", update: "Update due", paused: "Paused" }[st], ver: e.monitor[0], latest: e.monitor[0] === R.latest, last: e.monitor[2] };
    });
    const pending = R.notDeployed().map((x) => ({ who: x.id, id: x.id, team: x.team, laptop: x.laptop, st: "none", stl: x.st[1], ver: "", latest: false, last: `waiting ${x.since}` }));
    return { rows: live.concat(pending), latest: R.latest };
  }
  function monitorTable() {
    const { rows, latest } = monitorRows(), q = monF.q.toLowerCase();
    const show = rows.filter((r) => (monF.f === "all" || (monF.f === "live" ? r.st === "live" : monF.f === "attention" ? r.st === "update" || r.st === "paused" : r.st === "none"))
      && (monF.ver === "all" || (monF.ver === "none" ? !r.ver : r.ver === monF.ver)) && (!q || `${r.who} ${r.id} ${r.team} ${r.laptop} ${r.ver}`.toLowerCase().includes(q)));
    if (!show.length) return `<div class="empty" style="min-height:160px"><p>No one matches these filters.</p></div>`;
    const pill = (r) => `<span class="mon-st mon-${r.st === "none" ? "none" : r.st}">${esc(r.stl)}</span>`;
    return `<table class="table mon-table"><thead><tr><th>Person</th><th>Team</th><th>Laptop</th><th>Status</th><th>Monitor version</th><th>Last data</th><th class="right"></th></tr></thead><tbody>${show.map((r) => `<tr>
      <td><div class="person"><span class="avatar">${esc(showNames() && r.who !== r.id ? initialsOf(r.who) : r.id.slice(4, 6))}</span><b>${r.who}</b></div></td>
      <td class="muted">${esc(r.team)}</td><td class="mono-cell">${r.laptop}</td><td>${pill(r)}</td>
      <td>${r.ver ? `<span class="num">v${esc(r.ver)}</span> ${r.latest ? '<span class="mon-tag ok">Latest</span>' : `<span class="mon-tag">v${esc(latest)} available</span>`}` : '<span class="muted">Not installed</span>'}</td>
      <td class="muted">${esc(r.last)}</td>
      <td class="right">${r.st === "update" ? `<button class="btn btn-sm" data-wa="mon-push" data-id="${r.id}">Push update</button>` : r.st === "paused" ? `<button class="btn btn-sm btn-ghost" data-wa="mon-nudge" data-id="${r.id}">Ask to resume</button>` : r.st === "none" ? `<button class="btn btn-sm btn-ghost" data-wa="mon-nudge" data-id="${r.id}">Remind</button>` : ""}</td></tr>`).join("")}</tbody></table>`;
  }
  function setMonitor() {
    if (!clientById(dataWs()).products.includes("m")) return `${setHead("Barry Monitor", `Barry Monitor isn't in ${esc(D.org.name)}'s plan.`)}<section class="set-card"><p class="muted">Add Barry Monitor to see which laptops are live and which version they run.</p></section>`;
    const { rows, latest } = monitorRows(), n = (st) => rows.filter((r) => r.st === st).length;
    const vers = [...new Set(rows.filter((r) => r.ver).map((r) => r.ver))].sort().reverse();
    const cfg = installCard();
    const chip = (k, l, c) => `<button class="chip${monF.f === k ? " on" : ""}" data-wa="mon-f" data-f="${k}">${l}<span class="c">${c}</span></button>`;
    return `${setHead("Barry Monitor", `Who has Barry Monitor live at ${esc(D.org.name)}, and which version each laptop runs. Updates install on their own at the next restart, or push them now.`,
        `<span class="set-head-acts">${ctx.namesToggle ? ctx.namesToggle() : ""}</span>`)}
      ${cfg}
      <div class="grid g-4" style="margin-bottom:16px">
        ${ctx.kpi("Live and monitoring", `${fmt(D.org.seatsLive)}<small> / ${fmt(D.org.seats)}</small>`, `${Math.round((D.org.seatsLive / Math.max(1, D.org.seats)) * 100)}% of seats sending data`)}
        ${ctx.kpi("On the latest version", `${rows.filter((r) => r.latest).length}<small> / ${rows.filter((r) => r.ver).length}</small>`, `v${esc(latest)} · in the table below`)}
        ${ctx.kpi("Need attention", n("update") + n("paused"), `${n("update")} update due · ${n("paused")} paused`)}
        ${ctx.kpi("Not installed yet", n("none"), "seats without a laptop sending data")}
      </div>
      <section class="card">
        <div class="toolbar ws-toolbar"><div class="chips">${chip("all", "Everyone", rows.length)}${chip("live", "Live", n("live"))}${chip("attention", "Need attention", n("update") + n("paused"))}${chip("none", "Not installed", n("none"))}</div>
          <select class="ws-select" data-wa="mon-ver" aria-label="Monitor version"><option value="all">Any version</option>${vers.map((v) => `<option value="${v}"${monF.ver === v ? " selected" : ""}>v${v}${v === latest ? " (latest)" : ""}</option>`).join("")}<option value="none"${monF.ver === "none" ? " selected" : ""}>Not installed</option></select>
          <span class="spacer"></span><input class="search" id="mon-search" placeholder="Search person, team or laptop" value="${esc(monF.q)}" aria-label="Search">
          <button class="btn btn-sm" data-wa="mon-csv">${icon("download", 14)} Export CSV</button></div>
        <div id="mon-table" class="tbl-scroll">${monitorTable()}</div>
      </section>
      <p class="muted ws-fine">Barry Monitor records which apps are used and for how long, never content. People show by pseudonym; names need a DPO-approved reveal, and every reveal is logged. The table shows a sample of people plus every seat not installed yet.</p>`;
  }
  function setAudit() {
    const all = auditRows(ws()), n = (sv) => all.filter((e) => e[4] === sv).length;
    const sel = (wa, val, opts) => `<select class="ws-select" data-wa="${wa}">${opts.map(([v, l]) => `<option value="${v}"${v === val ? " selected" : ""}>${l}</option>`).join("")}</select>`;
    return `${setHead("Audit log", "Every sign-in, name reveal, export, invite and settings change in this workspace. Kept for 2 years.")}
      <div class="grid g-4" style="margin-bottom:16px">${ctx.kpi("Total events", all.length, "this workspace")}${ctx.kpi("Critical", n("critical"), "needs a look")}${ctx.kpi("Warnings", n("warning"), "reveals, exports, failures")}${ctx.kpi("Info", n("info"), "everyday changes")}</div>
      <section class="card">
        <div class="toolbar ws-toolbar"><input class="search" id="aud-search" placeholder="Search action, person or category" value="${esc(aud.q)}" aria-label="Search the audit log">
          ${sel("aud-sev", aud.sev, [["all", "All severities"], ["critical", "Critical"], ["warning", "Warning"], ["info", "Info"]])}
          ${sel("aud-cat", aud.cat, [["all", "All categories"], ...AUD_CATS.map((c) => [c, c])])}
          <span class="spacer"></span><button class="btn btn-sm" data-wa="aud-csv">${icon("download", 14)} Export CSV</button></div>
        <div id="aud-table" class="tbl-scroll">${auditTable()}</div>
      </section>`;
  }

  /* Settings that older saved workspaces don't have yet. */
  function more() {
    const st = ws(), ds = dataset(dataWs()), r = rng(dataWs() + ":devices");
    if (!st.sso) st.sso = { on: dataWs() === HOME_WS, authority: dataWs() === HOME_WS ? "https://login.microsoftonline.com/3f2a9c1e-acme/v2.0" : "", clientId: dataWs() === HOME_WS ? "8d41b6f0-27c3-4e0a-9b52-acme0barry01" : "", domains: ds.domain, claim: "", auto: true, require: dataWs() === HOME_WS };
    if (!st.devices) st.devices = st.members.filter((m) => m.emp && m.status === "active").slice(0, 7).map((m, i) => ({ id: `${dataWs()}-d${i}`, name: m.name, email: m.email,
      device: `${r() < 0.4 ? "MacBook Pro" : "Windows laptop"} · ${(m.emp || "").slice(4)}${Math.floor(r() * 90 + 10)}`, enrolled: ["16 Nov", "17 Nov", "18 Nov", "20 Nov", "24 Nov", "2 Dec", "4 Dec"][i], last: ["just now", "2 min ago", "today", "today", "yesterday", "2 days ago", "today"][i], revoked: false }));
    if (!st.keys) st.keys = [{ id: `${dataWs()}-k0`, kind: "org", label: "Claude — Leadership", prefix: "brry_org_7Qx2", created: "Mon", last: "today 08:40" }, { id: `${dataWs()}-k1`, kind: "personal", label: "Claude Desktop — personal", prefix: "brry_me_k3Pa", created: "2 Dec", last: "yesterday" }];
    return st;
  }

  /* ── Not in plan ───────────────────────────────────── */
  // p is a product (m, r, s) or a service key. Services are changed on the Billing page (#/plan).
  const SVC_OF = { m: "monitor", r: "rl", s: "shield" };
  const notInPlan = (page, p) => {
    const S = window.BARRY_SERVICES, k = SVC_OF[p] || p, n = S && S.byKey(k) ? S.byKey(k).n : `Barry ${PROD[p] || p}`;
    const have = S ? S.names(svcOf()) : clientById(dataWs()).products.map((x) => `Barry ${PROD[x]}`);
    const why = k === "app" ? `${esc(ctx.TITLES[page] || "This page")} comes with the Barry app, AI models and Barry Ember: Barry Plus. ${esc(D.org.name)} is on Barry Core, headless analytics over MCP.`
      : `${esc(D.org.name)} has ${esc(have.join(", "))}.`;
    return `${ctx.topbar([[D.org.name, "#/home"], [ctx.TITLES[page] || "Page"]])}
    <div class="page"><div class="card locked"><span class="locked-ico">${icon("lock", 22)}</span><span class="eyebrow">${esc(n)}</span><h1>Not in ${esc(D.org.name)}'s plan</h1>
      <p>${why} ${ctx.isClient() ? `An admin can add ${esc(k === "app" ? "Barry Plus" : n)} in Billing.` : `Add ${esc(k === "app" ? "Barry Plus" : n)} to see this page for them.`}</p>
      <a class="btn btn-primary" href="#/plan/services">${k === "app" ? "Add the Barry app" : `Add ${esc(n)}`} ${icon("arrow")}</a></div></div>`;
  };

  /* ── Employee app config: what each Mac's Barry app gets, and the provisioning file the company installer
     writes to /Library/Application Support/Barry/provisioning.json (the Mac app reads it at launch). ── */
  function installCard(id = dataWs()) {
    const S = window.BARRY_SERVICES, c = clientById(id); if (!S || !c) return "";
    const sv = S.of(c), json = S.provisioning(c);
    return `<section class="card card-pad inst-cfg" id="install-config">
      <div class="ic-head"><div><span class="eyebrow">Employee app config</span><h3>What employees see in the Barry app</h3>
        <p class="muted">From the services ${esc(c.name)} chose. The company installer writes this file on every Mac, and the Barry app reads it at launch.</p></div>
        <a class="btn btn-sm" href="#/plan/services">${icon("gear", 14)} Change services</a></div>
      <div class="ic-grid">
        <ul class="ic-see">${S.employeeView(sv).map(([l, on, d]) => `<li class="${on ? "on" : "off"}"><span class="ic-dot" aria-hidden="true"></span><span><b>${esc(l)}: ${on ? "on" : "off"}</b><small>${esc(d)}</small></span></li>`).join("")}</ul>
        <div class="ic-file">
          <div class="ic-code"><span>Company code</span><code>${esc(S.codeOf(c))}</code></div>
          <span class="ic-path">/Library/Application Support/Barry/provisioning.json</span>
          <div class="code-box"><pre>${esc(json)}</pre><button class="btn btn-sm" data-wa="copy-prov" data-url="${esc(json)}">Copy</button></div>
          <small class="muted">Plan and services follow Billing. Change a service and the file changes here; push it again with the installer.</small>
        </div>
      </div>
    </section>`;
  }

  /* ── Meetings (Barry Meetings): meeting transcripts and reports from the Barry app ── */
  /* ── Workspace switcher (sidebar) ─────────────────── */
  function switcherButton() {
    const P = D.partner;
    if (current === ALL) return `<button class="org org-btn" data-wa="ws-menu" aria-haspopup="menu" aria-expanded="false"><span class="msp-logo" style="--c:${P.logo}">${esc(P.initials)}</span><span><span class="org-name">All clients</span><br><span class="org-sub">${esc(P.name)} · ${D.clients.length} workspaces</span></span>${icon("updown", 16)}</button>`;
    return `<button class="org org-btn" data-wa="ws-menu" aria-haspopup="menu" aria-expanded="false">${window.BARRY_LOGO ? window.BARRY_LOGO.mark() : `<span class="org-mark">${esc(D.org.initials)}</span>`}<span><span class="org-name">${esc(D.org.name)}</span><br><span class="org-sub">Client of ${esc(P.name)} · ${fmt(D.org.seats)} seats</span></span>${icon("updown", 16)}</button>`;
  }
  function openSwitcher(btn) {
    closeSwitcher();
    const P = D.partner, seats = D.clients.reduce((a, c) => a + c.seats, 0), r = btn.getBoundingClientRect();
    const alertsOf = (c) => (c.id === dataWs() ? dataset(c.id).findings.filter((f) => f.state !== "resolved").length : c.alerts);
    document.body.insertAdjacentHTML("beforeend", `<div class="ws-menu" role="menu" aria-label="Switch workspace" style="top:${r.bottom + 6}px;left:${Math.max(8, r.left)}px">
      <div class="wsm-org"><span class="msp-logo" style="--c:${P.logo}">${esc(P.initials)}</span><span><b>${esc(P.name)}</b><small>${esc(P.tier)} partner · ${D.clients.length} workspaces · ${fmt(seats)} seats</small></span></div>
      <div class="wsm-btns"><a class="btn btn-sm" href="#/settings" data-wa="ws-close">${icon("gear", 14)} Settings</a><a class="btn btn-sm" href="#/settings/people/members" data-wa="ws-close">${icon("people", 14)} Invite members</a></div>
      <div class="wsm-sep"></div>
      <div class="wsm-mail">${esc(D.partnerUser.email)}</div>
      <button class="wsm-item${current === ALL ? " on" : ""}" role="menuitemradio" aria-checked="${current === ALL}" data-wa="switch" data-ws="${ALL}"><span class="msp-logo xs" style="--c:${P.logo}">${esc(P.initials)}</span><span class="wsm-n">All clients<small>Portfolio, people and reports across every client</small></span>${current === ALL ? icon("check", 15) : ""}</button>
      <div class="wsm-list">${D.clients.map((c) => `<button class="wsm-item${current === c.id ? " on" : ""}" role="menuitemradio" aria-checked="${current === c.id}" data-wa="switch" data-ws="${c.id}">
        ${window.BARRY_LOGO ? window.BARRY_LOGO.mark("xs", c) : `<span class="org-mark xs">${esc(c.initials)}</span>`}<span class="wsm-n">${esc(c.name)}<small>${fmt(c.seats)} seats · ${c.products.map((p) => PROD[p]).join(", ")}${c.trial ? " · trial" : ""}</small></span>
        ${alertsOf(c) ? `<span class="wsm-badge" title="${alertsOf(c)} open Shield alerts">${alertsOf(c)}</span>` : ""}${current === c.id ? icon("check", 15) : ""}</button>`).join("")}</div>
      <div class="wsm-sep"></div>
      <button class="wsm-item add" data-wa="ws-add">${icon("plus", 15)}<span class="wsm-n">Add workspace</span></button>
    </div>`);
    btn.setAttribute("aria-expanded", "true");
    const on = $(".ws-menu .wsm-item.on") || $(".ws-menu .wsm-item"); if (on) on.focus();
  }
  function closeSwitcher() { const m = $(".ws-menu"); if (m) m.remove(); $$("[data-wa='ws-menu']").forEach((b) => b.setAttribute("aria-expanded", "false")); }

  /* ── Add members / groups / schedule modals ────────── */
  function openAdd() {
    const st = ws(), c = clientById(dataWs()), dom = dataset(dataWs()).domain;
    modal("Add members", `<label class="set-field"><span>Email addresses</span><textarea class="set-input" id="am-emails" rows="3" placeholder="name@${esc(dom)}, another@${esc(dom)}"></textarea><small>Separate with commas or new lines. Each person gets an email with a sign-in link.</small></label>
      <label class="set-field"><span>Access tier</span><select class="ws-select" id="am-tier">${TIERS.map(([k, n, d]) => `<option value="${k}"${st.defaultTier === k ? " selected" : ""}>${n} · ${esc(d)}</option>`).join("")}</select></label>
      <div class="set-field"><span>Licences</span><div class="chk-row">${c.products.filter((p) => p !== "r").map((p) => `<label class="chk"><input type="checkbox" name="am-prod" value="${p}" checked> Barry ${PROD[p]}</label>`).join("")}</div></div>
      <div class="set-field"><span>Groups</span><div class="chk-row wrap">${st.groups.map((g) => `<label class="chk"><input type="checkbox" name="am-grp" value="${g.id}"> ${esc(g.name)}</label>`).join("")}</div></div>
      <p class="am-err" id="am-err" role="alert"></p>`, `<button class="btn btn-sm" data-wa="modal-close">Cancel</button><button class="btn btn-primary btn-sm" data-wa="add-send">Send invites</button>`);
  }
  function sendAdd() {
    const list = [...new Set($("#am-emails").value.split(/[\s,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean))];
    const bad = list.filter((e) => !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(e)), st = ws(), dup = list.filter((e) => st.members.some((m) => m.email === e));
    const err = !list.length ? "Add at least one email address." : bad.length ? `Check ${bad.slice(0, 2).join(", ")}: not a valid email address.` : dup.length ? `${dup[0]} is already in this workspace.` : "";
    if (err) { $("#am-err").textContent = err; return; }
    const tier = $("#am-tier").value, prods = $$("input[name=am-prod]:checked").map((i) => i.value), grps = $$("input[name=am-grp]:checked").map((i) => i.value);
    list.forEach((e, i) => {
      const name = e.split("@")[0].split(/[._-]+/).filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join(" ");
      const m = { id: `${dataWs()}-n${Date.now().toString(36)}${i}`, name, email: e, role: "", tier, products: prods, status: "invited", last: "", invitedBy: actor(), sent: "just now", added: "today" };
      st.members.push(m); grps.forEach((g) => { const gr = st.groups.find((x) => x.id === g); if (gr) gr.members.push(m.id); });
    });
    persist(); audit(dataWs(), `Invited ${list.length} ${list.length === 1 ? "person" : "people"} as ${TIER[tier]}`); closeModal();
    ctx.toast(`${list.length} ${list.length === 1 ? "invite" : "invites"} sent as ${TIER[tier]}`); rerender();
  }
  function openGroup(gid) {
    const st = ws(), g = gid ? st.groups.find((x) => x.id === gid) : null, people = st.members.filter((m) => !m.guest);
    modal(g ? `Members of ${esc(g.name)}` : "New group", `${g ? "" : `<label class="set-field"><span>Group name</span><input class="set-input" id="gr-name" placeholder="For example: Finance leads"></label><label class="set-field"><span>What it's for</span><input class="set-input" id="gr-desc" placeholder="Optional"></label>`}
      ${g && g.source !== "Custom" ? `<p class="muted ws-fine">Synced from ${esc(g.source)}. Changes here last until the next sync, so change the group in ${esc(g.source)} to keep them.</p>` : ""}
      <div class="set-field"><span>Members</span><input class="search gr-filter" id="gr-filter" placeholder="Filter people" aria-label="Filter people"><div class="gr-list">${people.map((m) => `<label class="chk gr-person"><input type="checkbox" name="gr-m" value="${m.id}" ${g && g.members.includes(m.id) ? "checked" : ""}> ${av(m.name)}<span><b>${esc(m.name)}</b><small>${esc(m.role || m.email)}</small></span></label>`).join("")}</div></div>
      <p class="am-err" id="am-err" role="alert"></p>`, `<button class="btn btn-sm" data-wa="modal-close">Cancel</button><button class="btn btn-primary btn-sm" data-wa="group-save" data-gid="${gid || ""}">${g ? "Save members" : "Create group"}</button>`);
  }
  function saveGroup(gid) {
    const st = ws(), ids = $$("input[name=gr-m]:checked").map((i) => i.value);
    if (gid) { const g = st.groups.find((x) => x.id === gid); g.members = ids; audit(dataWs(), `Changed the members of ${g.name}`); ctx.toast(`${g.name} now has ${ids.length} ${ids.length === 1 ? "member" : "members"}`); }
    else {
      const name = $("#gr-name").value.trim();
      if (!name) { $("#am-err").textContent = "Give the group a name."; return; }
      if (st.groups.some((g) => g.name.toLowerCase() === name.toLowerCase())) { $("#am-err").textContent = "A group with that name already exists."; return; }
      st.groups.push({ id: `${dataWs()}-c-${slug(name)}-${Date.now().toString(36)}`, name, source: "Custom", desc: $("#gr-desc").value.trim(), members: ids });
      audit(dataWs(), `Created the group ${name}`); ctx.toast(`Group ${name} created`);
    }
    persist(); closeModal(); rerender();
  }
  function openSchedule(key) {
    const st = ws(), def = REPORTS.find((r) => r.key === key);
    modal("Save and schedule", `<label class="set-field"><span>Name</span><input class="set-input" id="sc-name" value="${esc(def.name)}${rep.scope === "all" ? " · all clients" : ""}"></label>
      ${!window.BARRY_FEATURE || window.BARRY_FEATURE("scheduledReports") ? `<label class="set-field"><span>How often</span><select class="ws-select" id="sc-freq"><option>Weekly · Monday 08:00</option><option>Monthly · 1st</option><option value="">Don't schedule, just save</option></select></label>`
        : `<label class="set-field"><span>How often</span><select class="ws-select" id="sc-freq" disabled><option value="">Saved only, not emailed</option></select></label><p class="plan-lock-line">Weekly and monthly emails come with Barry Plus. ${window.BARRY_LOCK("scheduledReports")}</p>`}
      <label class="set-field"><span>Send to</span><select class="ws-select" id="sc-to"><option>Just me</option>${st.groups.map((g) => `<option>${esc(g.name)}</option>`).join("")}</select></label>
      <p class="am-err" id="am-err" role="alert"></p>`, `<button class="btn btn-sm" data-wa="modal-close">Cancel</button><button class="btn btn-primary btn-sm" data-wa="sched-save" data-key="${key}">Save report</button>`);
  }
  const twoStep = (el, label, reset) => {
    if (el.dataset.confirm === "1") return true;
    el.dataset.confirm = "1"; el.classList.add("confirm"); el.textContent = label;
    setTimeout(() => { if (el.isConnected && el.dataset.confirm === "1") { el.dataset.confirm = ""; el.classList.remove("confirm"); el.innerHTML = reset; } }, 3000);
    return false;
  };

  /* ── Events ────────────────────────────────────────── */
  document.addEventListener("click", (ev) => {
    const menu = $(".ws-menu");
    if (menu && !ev.target.closest(".ws-menu, [data-wa='ws-menu']")) closeSwitcher();
    const el = ev.target.closest("[data-wa]"); if (!el || el.matches("input, select, label")) return;
    if (el.tagName === "TR" && ev.target.closest("a, button, select, input, label")) return; // a button inside a clickable row
    const wa = el.dataset.wa, wid = el.dataset.ws, mid = el.dataset.mid;
    switch (wa) {
      case "ws-menu": ev.preventDefault(); menu ? closeSwitcher() : openSwitcher(el); break;
      case "ws-close": closeSwitcher(); break;
      case "ws-add": closeSwitcher(); if (window.BARRY_ONBOARD) window.BARRY_ONBOARD.open(); break;
      case "switch": closeSwitcher(); if (wid === current && !el.dataset.hash) break; switchTo(wid, el.dataset.hash); break;
      case "modal-close": closeModal(); break;
      case "toast": ctx.toast(el.dataset.msg); break;
      case "sort": {
        const k = el.dataset.k; if (ins.sort === k) ins.dir *= -1; else { ins.sort = k; ins.dir = ["hours", "focus", "potential", "alerts"].includes(k) ? -1 : 1; }
        $("#ins-table").innerHTML = insightTable(); break;
      }
      case "ins-csv": {
        const rows = filteredRows(), cols = [{ k: "name", l: showNames() ? "Name" : "Pseudonym" }, ...(current === ALL ? [{ k: "ws", l: "Workspace" }] : []), { k: "team", l: "Team" }, { k: "role", l: "Role" }, { k: "tier", l: "Access tier" }, { k: "status", l: "Monitor" }, { k: "hours", l: "Hours a week" }, { k: "focus", l: "Focus a day" }, { k: "potential", l: "AI could take %" }, { k: "alerts", l: "Open alerts" }, { k: "apps", l: "Main apps" }, { k: "work", l: "Main work" }];
        download(`${current === ALL ? "all clients" : D.org.name} people`, cols, rows.map((r) => ({ ...r, role: r.e.role })));
        audit(dataWs(), `Exported ${rows.length} people (CSV, ${showNames() ? "names revealed" : "pseudonymised"})`); ctx.toast(`Exported ${rows.length} people. Logged in the audit log`); break;
      }
      case "add": openAdd(); break;
      case "add-menu": ctx.toast("Also: import from Entra ID or Google Workspace, or upload a CSV (demo)"); break;
      case "add-send": sendAdd(); break;
      case "remove": {
        const m = memberById(wid, mid); if (!m) break;
        if (m.tier === "owner" && ws(wid).members.filter((x) => x.tier === "owner").length < 2) { ctx.toast("Every workspace needs an owner. Make someone else Owner first"); break; }
        if (!twoStep(el, m.status === "invited" ? "Confirm revoke" : "Remove?", el.innerHTML)) break;
        const st = ws(wid); st.members = st.members.filter((x) => x.id !== mid); st.groups.forEach((g) => { g.members = g.members.filter((x) => x !== mid); });
        persist(); audit(wid, `${m.status === "invited" ? "Revoked the invite for" : "Removed"} ${m.email}`); ctx.toast(`${m.status === "invited" ? "Invite revoked for" : "Removed"} ${m.name}`); rerender(); break;
      }
      case "leave": openLeave(wid, mid); break;
      case "leave-send": sendLeave(wid, mid); break;
      case "leave-remind": {
        const m = memberById(wid, mid); if (!m || !m.leave) break;
        lvLog(m, "Reminder sent"); lvAudit(wid, actor(), `Reminded ${m.emp} to answer the handover request`);
        el.textContent = "Reminded"; el.disabled = true; ctx.toast(`Reminder sent to ${m.emp} in their Barry app`); break;
      }
      case "leave-cancel": {
        const m = memberById(wid, mid); if (!m || !m.leave || !twoStep(el, "Cancel handover?", "Cancel")) break;
        const succ = memberById(wid, m.leave.to) || {};
        lvAudit(wid, actor(), `Cancelled the handover from ${m.emp} to ${succ.emp}`); delete m.leave; persist();
        ctx.toast(`Handover cancelled. ${m.emp} is no longer marked as leaving`); rerender(); break;
      }
      case "leave-consent": {
        const m = memberById(wid, mid); if (!m || !m.leave) break;
        const succ = memberById(wid, m.leave.to) || {}; m.leave.state = "done";
        lvLog(m, "They agreed in their Barry app"); lvLog(m, `Handed over to ${succ.emp}`);
        lvAudit(wid, m.emp, `Agreed to the handover in the Barry app: the personal work they chose goes to ${succ.emp}`);
        ctx.toast(`${m.emp} agreed. ${succ.emp} can pick up their work in the Barry app`); rerender(); break;
      }
      case "leave-gone": {
        const m = memberById(wid, mid); if (!m || !m.leave) break;
        const succ = memberById(wid, m.leave.to) || {}; m.leave.state = "left";
        if (m.leave.day > todayISO()) m.leave.day = todayISO();
        lvLog(m, "Left without consenting");
        lvAudit(wid, "Barry", `${m.emp} left without answering the handover request: only company-owned work moved to ${succ.emp}`);
        ctx.toast(`${m.emp} left without consenting. Only company-owned work moved to ${succ.emp}`); rerender(); break;
      }
      case "leave-hide": { const m = memberById(wid, mid); if (!m || !m.leave) break; m.leave.hidden = true; persist(); rerender(); break; }
      case "resend": { const m = memberById(wid, mid); m.sent = "just now"; persist(); audit(wid, `Resent the invite to ${m.email}`); ctx.toast(`Invite sent again to ${m.email}`); rerender(); break; }
      case "group-new": if (current === ALL) { ctx.toast("Open a client to add a group to it"); break; } openGroup(null); break;
      case "group-edit": openGroup(el.dataset.gid); break;
      case "group-save": saveGroup(el.dataset.gid); break;
      case "group-del": {
        const st = ws(wid), g = st.groups.find((x) => x.id === el.dataset.gid); if (!g || !twoStep(el, "Confirm delete", "Delete")) break;
        st.groups = st.groups.filter((x) => x !== g); persist(); audit(wid, `Deleted the group ${g.name}`); ctx.toast(`Group ${g.name} deleted`); rerender(); break;
      }
      case "copy-prov": if (navigator.clipboard) navigator.clipboard.writeText(el.dataset.url).catch(() => {}); ctx.toast("provisioning.json copied. Push it with the company installer"); break;
      case "link-copy": case "copy": if (navigator.clipboard) navigator.clipboard.writeText(el.dataset.url).catch(() => {}); ctx.toast("Link copied"); break;
      case "link-new": ws().link.token = Math.floor(Math.random() * 0xffffff).toString(36); persist(); audit(dataWs(), "Made a new invite link; the old one stopped working"); ctx.toast("New invite link made. The old one no longer works"); rerender(); break;
      case "scope": rep.scope = el.dataset.v; rerender(); break;
      case "theme": themeSet(el.dataset.v); break;
      case "rep-csv": if (rep.last) { download(rep.last.name, rep.last.out.cols, rep.last.out.rows); audit(dataWs(), `Exported ${rep.last.name} (CSV)`); ctx.toast(`${rep.last.name} exported. Logged in the audit log`); } break;
      case "rep-save": openSchedule(el.dataset.key); break;
      case "sched-save": {
        const name = $("#sc-name").value.trim(); if (!name) { $("#am-err").textContent = "Give the report a name."; return; }
        const freq = $("#sc-freq").value, to = $("#sc-to").value;
        ws().saved.unshift({ id: `${dataWs()}-s${Date.now().toString(36)}`, key: el.dataset.key, name, freq, to, last: "just now", owner: actor() });
        persist(); audit(dataWs(), `Saved the report ${name}${freq ? `, sent ${freq.toLowerCase()} to ${to}` : ""}`); closeModal();
        ctx.toast(freq ? `Saved. ${name} goes to ${to} ${freq.split(" · ")[0].toLowerCase()}` : `Saved ${name}`); location.hash = "#/reports"; break;
      }
      case "rep-del": {
        const st = ws(wid), s = st.saved.find((x) => x.id === el.dataset.sid); if (!s || !twoStep(el, "Confirm delete", "Delete")) break;
        st.saved = st.saved.filter((x) => x !== s); persist(); audit(wid, `Deleted the report ${s.name}`); ctx.toast(`Deleted ${s.name}`); rerender(); break;
      }
      case "acc-save": {
        const name = $("#acc-name").value.trim(), email = $("#acc-email").value.trim().toLowerCase(), me = ctx.isClient() ? D.clientUser : D.partnerUser;
        if (!name) { $("#acc-err").textContent = "Your name can't be empty."; break; }
        if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(email)) { $("#acc-err").textContent = "That isn't a valid email address."; break; }
        const changedMail = email !== me.email;
        me.name = name; me.email = email; me.initials = initialsOf(name);
        store.__me = store.__me || {}; store.__me[ctx.isClient() ? "client" : "partner"] = { name, email, initials: me.initials }; persist();
        ctx.toast(changedMail ? `Saved. Check ${email} for a confirmation link` : "Your account is saved"); rerender(); break;
      }
      case "acc-delete":
        modal("Delete account?", `<p class="muted">This permanently deletes your account, profile, chats, saved reports and process flows. Type <b class="mono">DELETE</b> to confirm.</p><input class="set-input" id="del-confirm" placeholder="DELETE" aria-label="Type DELETE to confirm"><p class="am-err" id="am-err" role="alert"></p>`,
          `<button class="btn btn-sm" data-wa="modal-close">Cancel</button><button class="btn btn-sm btn-danger" data-wa="acc-delete-go">Delete forever</button>`); break;
      case "acc-delete-go":
        if ($("#del-confirm").value !== "DELETE") { $("#am-err").textContent = "Type DELETE in capitals to confirm."; break; }
        closeModal(); ctx.toast("This is a demo, so nothing was deleted. In the real dashboard your account would be gone"); break;
      case "pp-save": {
        const em = $("#pp-email").value.trim();
        if (em && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(em)) { ctx.toast("The contact email isn't valid"); break; }
        store.__partner = { company: $("#pp-company").value.trim(), contact: $("#pp-contact").value.trim(), email: em, region: $("#pp-region").value.trim() }; persist(); ctx.toast("Partner profile saved"); break;
      }
      case "reset-demo":
        if (!twoStep(el, "Confirm reset", "Reset")) break;
        Object.keys(store).forEach((k) => delete store[k]); persist();
        try { localStorage.removeItem("barry.ember.v1"); } catch { /* private mode */ }
        ctx.toast("People, reports, keys and chats reset"); setTimeout(() => location.reload(), 600); break;
      case "sso-save": {
        const st = more(), a = $("#sso-authority").value.trim(), c = $("#sso-client").value.trim();
        if (st.sso.on && (!/^https:\/\/\S+$/.test(a) || !c)) { ctx.toast("To turn SSO on, add an https issuer URL and the client ID"); break; }
        Object.assign(st.sso, { authority: a, clientId: c, domains: $("#sso-domains").value.trim(), claim: $("#sso-claim").value.trim() });
        persist(); audit(dataWs(), "Saved the single sign-on configuration"); ctx.toast("SSO configuration saved"); break;
      }
      case "dev-revoke": {
        const d = more().devices.find((x) => x.id === el.dataset.id); if (!d || !twoStep(el, "Confirm revoke", "Revoke")) break;
        d.revoked = true; persist(); audit(dataWs(), `Revoked the device token for ${d.email}`); ctx.toast(`${d.name}'s laptop must enrol again before it sends data`); rerender(); break;
      }
      case "key-new": {
        const kind = el.dataset.kind, inp = $(`#key-${kind}`), label = inp.value.trim();
        if (!label) { inp.focus(); ctx.toast("Give the key a label so you know where it is used"); break; }
        const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789", buf = new Uint32Array(32); crypto.getRandomValues(buf);
        const key = `brry_${kind === "org" ? "org" : "me"}_${[...buf].map((x) => abc[x % abc.length]).join("")}`;
        const st = more(); st.keys.unshift({ id: `${dataWs()}-k${Date.now().toString(36)}`, kind, label, prefix: key.slice(0, 13), created: "just now", last: "" });
        persist(); audit(dataWs(), `Created the ${kind === "org" ? "organisation" : "personal"} MCP key “${label}”`); rerender();
        $("#key-fresh").innerHTML = `<section class="set-card fresh-key"><h3>Copy your new key now</h3><p class="muted">“${esc(label)}”. This is the only time the full key is shown; Barry keeps only a hash of it.</p><div class="code-box"><pre>${esc(key)}</pre><button class="btn btn-sm" data-wa="copy" data-url="${esc(key)}">Copy</button><button class="btn btn-sm btn-ghost" data-wa="key-done">Done</button></div></section>`;
        $("#key-fresh").scrollIntoView({ block: "center", behavior: "smooth" }); break;
      }
      case "key-done": $("#key-fresh").innerHTML = ""; break;
      case "key-revoke": {
        const st = more(), k = st.keys.find((x) => x.id === el.dataset.id); if (!k || !twoStep(el, "Confirm revoke", "Revoke")) break;
        st.keys = st.keys.filter((x) => x !== k); persist(); audit(dataWs(), `Revoked the MCP key “${k.label}”`); ctx.toast(`Key “${k.label}” revoked. Clients using it lose access now`); rerender(); break;
      }
      case "mon-f": monF.f = el.dataset.f; $$("[data-wa=mon-f]").forEach((b) => b.classList.toggle("on", b === el)); $("#mon-table").innerHTML = monitorTable(); break;
      case "mon-push": el.textContent = "Update sent"; el.disabled = true; audit(dataWs(), `Pushed the Barry Monitor update to ${el.dataset.id}`); ctx.toast(`Update sent to ${el.dataset.id}'s laptop`); break;
      case "mon-nudge": el.textContent = "Reminded"; el.disabled = true; ctx.toast(`Reminder sent to ${el.dataset.id}`); break;
      case "mon-csv": { const { rows } = monitorRows(); download(`barry-monitor-${dataWs()}`, [{ k: "who", l: "Person" }, { k: "team", l: "Team" }, { k: "laptop", l: "Laptop" }, { k: "stl", l: "Status" }, { k: "ver", l: "Monitor version" }, { k: "last", l: "Last data" }], rows); audit(dataWs(), "Exported Barry Monitor status (CSV)"); break; }
      case "aud-csv": {
        const rows = auditFiltered().map((e) => ({ when: e[0], who: e[1], what: e[2], cat: e[3], sev: e[4], res: e[5] }));
        download(`${D.org.name} audit log`, [{ k: "when", l: "When" }, { k: "who", l: "Who" }, { k: "what", l: "Action" }, { k: "cat", l: "Category" }, { k: "sev", l: "Severity" }, { k: "res", l: "Result" }], rows);
        audit(dataWs(), `Exported the audit log (CSV, ${rows.length} events)`); ctx.toast(`Exported ${rows.length} events`); break;
      }
      case "import-dir": ctx.toast(`Entra ID: 3 new people found in the synced groups. They get invites as ${TIER[ws().defaultTier]} (demo)`); break;
      case "preview-client": { const b = $(".view-seg [data-v='client']"); if (b) b.click(); break; }
    }
  });
  document.addEventListener("change", (ev) => {
    const el = ev.target; if (!el.dataset || !el.dataset.wa) return;
    const wa = el.dataset.wa, wid = el.dataset.ws || dataWs(), st = ws(wid);
    if (wa === "tier") {
      const m = st.members.find((x) => x.id === el.dataset.mid), was = m.tier;
      if (was === "owner" && el.value !== "owner" && st.members.filter((x) => x.tier === "owner").length < 2) { el.value = "owner"; ctx.toast("Every workspace needs an owner. Make someone else Owner first"); return; }
      m.tier = el.value; persist(); audit(wid, `Changed ${m.email} from ${TIER[was]} to ${TIER[m.tier]}`);
      ctx.toast(`${m.name} is now ${TIER[m.tier]}${m.status === "invited" ? " when they join" : ""}`); return;
    }
    if (wa === "seat") {
      const m = st.members.find((x) => x.id === el.dataset.mid); if (!m) return;
      const was = m.seat === "max"; m.seat = el.value; el.classList.toggle("max", m.seat === "max"); persist();
      if (was !== (m.seat === "max")) {
        try {
          const k = "barry.billing.v1", b = JSON.parse(localStorage.getItem(k)) || {}, c = clientById(wid) || {}, cur = (b[wid] || {}).plan || {};
          const base = cur.max != null ? cur.max : (c.plan && c.plan.max != null ? c.plan.max : Math.round((c.seats || 0) * 0.03));
          b[wid] = Object.assign({}, b[wid], { plan: Object.assign({}, cur, { max: Math.max(0, base + (m.seat === "max" ? 1 : -1)) }) });
          localStorage.setItem(k, JSON.stringify(b));
        } catch { /* private mode */ }
      }
      audit(wid, `Changed ${m.email} to a ${m.seat === "max" ? "Max" : "Standard"} seat`);
      ctx.toast(`${m.name} now has a ${m.seat === "max" ? "Max seat, with 5x the usage" : "Standard seat"}`); return;
    }
    if (wa === "leave-who") { openLeave(el.dataset.ws, el.value); return; }
    if (wa === "mem-by") { mem.by = el.value; const t = $("#mem-table"); if (t) t.innerHTML = memberTable(t.dataset.kind); return; }
    if (wa === "f-team" || wa === "f-group" || wa === "f-status") { ins[wa.slice(2)] = el.value; $("#ins-table").innerHTML = insightTable(); return; }
    if (wa === "link-toggle") { st.link.on = el.checked; persist(); audit(wid, `Turned the invite link ${el.checked ? "on" : "off"}`); ctx.toast(el.checked ? "Invite link on" : "Invite link off. The link stops working"); const b = $(".il-copy"); if (b) b.disabled = !el.checked; return; }
    if (wa === "default-tier") { st.defaultTier = el.value; persist(); audit(wid, `Set the tier for new members to ${TIER[el.value]}`); ctx.toast(`New members join as ${TIER[el.value]}`); return; }
    if (wa === "portal-on") { st.portal.on = el.checked; persist(); audit(wid, `Turned the client portal ${el.checked ? "on" : "off"}`); ctx.toast(el.checked ? `${D.org.name}'s portal is open` : `${D.org.name}'s portal is closed. Their people can't sign in`); return; }
    if (wa === "portal-cobrand") { st.portal.cobrand = el.checked; persist(); ctx.toast(el.checked ? "Your logo shows on the portal" : "The portal shows only the client's name"); return; }
    if (wa === "portal-sec") { const l = SECTIONS.find((s) => s[0] === el.dataset.k)[1]; st.portal.sections[el.dataset.k] = el.checked; persist(); audit(wid, `${el.checked ? "Opened" : "Closed"} ${l} in the client portal`); ctx.toast(`${l} ${el.checked ? "visible to" : "hidden from"} ${D.org.name}`); return; }
    if (wa === "sso") { st.portal.sso = el.value; persist(); audit(wid, `Set sign-in to ${el.value}`); ctx.toast(`Sign-in set to ${el.value}`); return; }
    if (wa === "sso-on" || wa === "sso-auto" || wa === "sso-require") {
      const o = more().sso, k = { "sso-on": "on", "sso-auto": "auto", "sso-require": "require" }[wa], l = { on: "SSO", auto: "Auto-provisioning", require: "Require SSO" }[k];
      o[k] = el.checked; persist(); audit(wid, `Turned ${l} ${el.checked ? "on" : "off"}`);
      ctx.toast(k === "require" && el.checked ? "Password sign-in is off. Laptops must enrol through SSO" : `${l} ${el.checked ? "on" : "off"}`); return;
    }
    if (wa === "mon-ver") { monF.ver = el.value; $("#mon-table").innerHTML = monitorTable(); return; }
    if (wa === "aud-sev" || wa === "aud-cat") { aud[wa.slice(4)] = el.value; $("#aud-table").innerHTML = auditTable(); return; }
    if (wa === "scim" || wa === "twofa") { const l = wa === "scim" ? "Directory sync" : "Two-step sign-in"; st.portal[wa] = el.checked; persist(); audit(wid, `Turned ${l.toLowerCase()} ${el.checked ? "on" : "off"}`); ctx.toast(`${l} ${el.checked ? "on" : "off"}`); }
  });
  document.addEventListener("input", (ev) => {
    if (ev.target.id === "ins-search") { ins.q = ev.target.value; $("#ins-table").innerHTML = insightTable(); }
    if (ev.target.id === "mon-search") { monF.q = ev.target.value; $("#mon-table").innerHTML = monitorTable(); }
    if (ev.target.id === "aud-search") { aud.q = ev.target.value; $("#aud-table").innerHTML = auditTable(); }
    if (ev.target.id === "mem-search") { mem.q = ev.target.value; const t = $("#mem-table"); t.innerHTML = memberTable(t.dataset.kind); }
    if (ev.target.id === "hv-filter") { const q = ev.target.value.toLowerCase(); $$(".hv-list .gr-person").forEach((l) => { l.hidden = !!q && !l.textContent.toLowerCase().includes(q); }); }
    if (ev.target.id === "hv-day") { const p = $("#hv-past"); if (p) p.hidden = !ev.target.value || ev.target.value >= todayISO(); }
    if (ev.target.id === "gr-filter") { const q = ev.target.value.toLowerCase(); $$(".gr-person").forEach((l) => { l.hidden = !!q && !l.textContent.toLowerCase().includes(q); }); }
  });
  document.addEventListener("change", (ev) => { // names revealed or hidden (app.js sets the state first)
    if (ev.target.id === "names-toggle") setTimeout(() => { const t = $("#ins-table"); if (t) t.innerHTML = insightTable(); }, 0);
  });
  document.addEventListener("keydown", (ev) => {
    if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches && ev.target.matches("tr[data-wa='switch']")) { ev.preventDefault(); ev.target.click(); }
    if (ev.key === "Escape") { if ($(".wsm")) closeModal(); if ($(".ws-menu")) { closeSwitcher(); const b = $("[data-wa='ws-menu']"); if (b) b.focus(); } }
    if ((ev.key === "ArrowDown" || ev.key === "ArrowUp") && ev.target.closest && ev.target.closest(".ws-menu")) {
      ev.preventDefault(); const items = $$(".ws-menu .wsm-item"), i = items.indexOf(ev.target);
      items[(i + (ev.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
    }
  });

  /* ── Register with the dashboard ───────────────────── */
  (window.BARRY_EXT = window.BARRY_EXT || []).push((c) => {
    ctx = c;
    c.pages.people = (tab) => { location.replace(`#/settings/people/${tab || "insights"}`); return ""; }; // People lives in Settings now
    c.pages.reports = (key, id) => pageReports(key, id);
    c.pages.settings = (sec, sub) => pageSettings(sec, sub);
    Object.assign(c.TITLES, { people: "People", reports: "Reports", settings: "Settings" });
  });
  /* Admin actions for Barry Ember (ember-chat.js): the same changes the Settings pages make, each written to
     the audit log. Ember asks for a confirmation in the chat before it calls any of these. */
  const findMember = (q, wid = dataWs()) => { const t = String(q || "").trim().toLowerCase(); if (!t) return null;
    return ws(wid).members.find((m) => m.email.toLowerCase() === t || (m.emp || "").toLowerCase() === t || m.name.toLowerCase() === t)
      || ws(wid).members.find((m) => m.email.toLowerCase().startsWith(t) || m.name.toLowerCase().includes(t)); };
  const admin = {
    findMember,
    audit: (text) => audit(dataWs(), `${text} (via Barry Ember)`),
    auditRows: () => auditRows(ws()),
    members: () => ws().members, groups: () => ws().groups, link: () => ws().link, portal: () => ws().portal, defaultTier: () => ws().defaultTier,
    monitorRows: () => monitorRows(),
    invite(emails, tier = "member") {
      const st = ws(), list = [...new Set(emails.map((e) => e.trim().toLowerCase()).filter((e) => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(e)))].filter((e) => !st.members.some((m) => m.email === e));
      list.forEach((e, i) => { const name = e.split("@")[0].split(/[._-]+/).filter(Boolean).map((x) => x[0].toUpperCase() + x.slice(1)).join(" ");
        st.members.push({ id: `${dataWs()}-n${Date.now().toString(36)}${i}`, name, email: e, role: "", tier, products: clientById(dataWs()).products.filter((x) => x !== "r"), status: "invited", last: "", invitedBy: actor(), sent: "just now", added: "today" }); });
      if (list.length) { persist(); audit(dataWs(), `Invited ${list.length === 1 ? list[0] : list.length + " people"} as ${TIER[tier]} (via Barry Ember)`); }
      return list;
    },
    setTier(m, tier) { const was = m.tier; m.tier = tier; persist(); audit(dataWs(), `Changed ${m.email} from ${TIER[was]} to ${TIER[tier]} (via Barry Ember)`); },
    setSeat(m, seat) {
      const was = m.seat === "max"; m.seat = seat; persist();
      if (was !== (seat === "max")) { try { const k = "barry.billing.v1", b = JSON.parse(localStorage.getItem(k)) || {}, wid = dataWs(), c = clientById(wid) || {}, cur = (b[wid] || {}).plan || {};
        const base = cur.max != null ? cur.max : (c.plan && c.plan.max != null ? c.plan.max : Math.round((c.seats || 0) * 0.03));
        b[wid] = Object.assign({}, b[wid], { plan: Object.assign({}, cur, { max: Math.max(0, base + (seat === "max" ? 1 : -1)) }) }); localStorage.setItem(k, JSON.stringify(b)); } catch { /* private mode */ } }
      audit(dataWs(), `Changed ${m.email} to a ${seat === "max" ? "Max" : "Standard"} seat (via Barry Ember)`);
    },
    setLink(on) { ws().link.on = on; persist(); audit(dataWs(), `Turned the invite link ${on ? "on" : "off"} (via Barry Ember)`); },
    setDefaultTier(tier) { ws().defaultTier = tier; persist(); audit(dataWs(), `Set the tier for new members to ${TIER[tier]} (via Barry Ember)`); },
    setPortal(on) { ws().portal.on = on; persist(); audit(dataWs(), `Turned the client portal ${on ? "on" : "off"} (via Barry Ember)`); },
    setPortalSection(k, on) { if (k in ws().portal.sections) { ws().portal.sections[k] = on; persist(); audit(dataWs(), `${on ? "Showed" : "Hid"} ${(SECTIONS.find((x) => x[0] === k) || [0, k])[1]} in the client portal (via Barry Ember)`); } },
    SECTIONS
  };
  window.BARRY_WS = {
    current: () => current, dataWs, isAll: () => current === ALL, has, services: svcOf, installCard, switchTo, switcherButton, notInPlan, closeSwitcher,
    dataset, ws, wsName, allIds: () => D.clients.map((c) => c.id), TIER, PROD, insightRows, runReport, REPORTS, saveSnapshot, saveReport, scheduleReport, admin
  };
})();
