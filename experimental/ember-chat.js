/* Barry Ember 1.1 — the chat bar at the bottom of every dashboard page.
   Loaded after app.js. A pill sits at the bottom of each page; focusing it opens a composer with
   questions for that page. Sending opens a panel on the right with the answer.

   Answers are worked out from the dashboard's own data (window.BARRY, BARRY_WS, BARRY_APP), so every
   number matches the page. When the hosted Ember model is ready, set window.BARRY_EMBER_ENDPOINT to a
   URL that takes POST { question, workspace, page, history } and returns { answer: "markdown" }.
   If that call fails, the local answer is used instead.

   Charts: ask for a graph or chart and Ember draws one with Chart.js (loaded from jsDelivr on first use), from
   the workspace's own data only. Documents: ask for a document or spreadsheet (or a leadership summary) and
   Ember adds a file card; it opens in a split view on the right, like the Barry Mac app's file pane. */
(() => {
  const D = window.BARRY, W = window.BARRY_WS, A = window.BARRY_APP;
  if (!D || !A) return;
  const { icon } = window.BARRY_ICONS;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n) => Math.round(n).toLocaleString("en-GB");
  const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`(.+?)`/g, "<code>$1</code>");
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MODEL = "Barry Ember 1.1";
  /* The models the Barry app's backend offers (apps/barry-desktop/web/data.js, FALLBACK_MODELS), with the
   * same featured list as the app's picker: the newest of each family, then More models. The pick is saved in
   * "barry.model.v1" and sent with every question to BARRY_EMBER_ENDPOINT. Whatever the model, it only ever
   * gets pseudonyms, roles and teams (adminContext), never names. */
  const MODELS = [
    { p: "barry", id: "ember-1", n: "Barry Ember", f: 1, d: "Barry's own model" },
    { p: "anthropic", id: "claude-opus-5-5", n: "Claude Opus 5.5", f: 1, e: 1, d: "Most capable" },
    { p: "anthropic", id: "claude-fable-5-2", n: "Claude Fable 5.2", f: 1, e: 1 },
    { p: "anthropic", id: "claude-sonnet-5-5", n: "Claude Sonnet 5.5", f: 1, e: 1, d: "Fast and capable" },
    { p: "anthropic", id: "claude-haiku-5-5", n: "Claude Haiku 5.5", f: 1, d: "Fastest" },
    { p: "openai", id: "gpt-6.2-sol", n: "GPT-6.2 Sol", f: 1, e: 1 },
    { p: "openai", id: "gpt-5.4-mini", n: "GPT-5.4 mini", f: 1 },
    { p: "openai", id: "gpt-6.2-astra", n: "GPT-6.2 Astra", e: 1 }, { p: "openai", id: "gpt-5.5", n: "GPT-5.5", e: 1 },
    { p: "openai", id: "gpt-5.4", n: "GPT-5.4", e: 1 }, { p: "openai", id: "gpt-4.1", n: "GPT-4.1" },
    { p: "openai", id: "gpt-4o", n: "GPT-4o" }, { p: "openai", id: "o3", n: "o3", e: 1 }
  ];
  const EFFORTS = [["low", "Low"], ["medium", "Medium"], ["high", "High"], ["xhigh", "Extra"], ["max", "Max"]];
  const MKEY = "barry.model.v1";
  let mdl = (() => { try { return JSON.parse(localStorage.getItem(MKEY)) || null; } catch { return null; } })() || { p: "barry", id: "ember-1", effort: "medium" };
  const curModel = () => MODELS.find((m) => m.p === mdl.p && m.id === mdl.id) || MODELS[0];
  const effortName = () => (EFFORTS.find((e) => e[0] === mdl.effort) || EFFORTS[1])[1];
  const modelLabel = () => { const m = curModel(); return m.e ? `${m.n} <em>${effortName()}</em>` : m.n; };
  const wsKey = () => (W ? W.current() : "acme");
  const isAll = () => !!(W && W.isAll() && !A.isClient());
  const has = (p) => !W || W.has(p);
  const orgName = () => (isAll() ? `${D.partner.name}'s clients` : D.org.name);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + "s"}`;

  /* ── Page context: suggestions and sources ─────────── */
  const CTX = {
    security: { sugs: [["trail", "Review our security feed"], ["flag", "How do we raise our grade?"], ["shield", "Who is most at risk?"], ["doc", "Summary for leadership"]], src: [["shield", "Your security data"], ["branch", "Threat network"]], topic: "security" },
    people: { sugs: [["spark", "Which team has the most work AI could take?"], ["alert", "Who has Monitor issues to fix?"], ["clock", "Where does the week go?"], ["download", "Export everyone as a table"]], src: [["people", "People data"], ["blueprint", "Teams"]], topic: "people" },
    teams: { sugs: [["clock", "Where does the week go?"], ["spark", "Which team has the most work AI could take?"], ["alert", "Who has Monitor issues to fix?"], ["doc", "Summary for leadership"]], src: [["people", "People data"], ["blueprint", "Teams"]], topic: "teams" },
    reports: { sugs: [["shield", "Shield risk by team"], ["coins", "Licence usage"], ["doc", "Summary for leadership"], ["lock", "Access review"]], src: [["doc", "Reports"], ["people", "People data"]], topic: "reports" },
    settings: { sugs: [["lock", "Who has admin access?"], ["people", "Which invites are still pending?"], ["download", "Who isn't deployed yet?"], ["doc", "Show the audit log"]], src: [["lock", "Members and access"], ["gear", "Settings"]], topic: "settings" },
    plan: { sugs: [["coins", "What do we pay for our plan?"], ["spark", "Switch to annual billing"], ["people", "Who is at their limit?"], ["doc", "Build me a graph"]], src: [["coins", "Billing"]], topic: "billing" },
    tasks: { sugs: [["spark", "Which tasks are waiting on people?"], ["arrow", "Run the first suggestion"], ["help", "What does Barry still need to know?"], ["doc", "Create a task"]], src: [["help", "Tasks"]], topic: "tasks" },
    rollout: { sugs: [["download", "Who isn't deployed yet?"], ["alert", "Push the Monitor update"], ["clock", "Which Monitor versions are running?"], ["doc", "Remind everyone not deployed"]], src: [["download", "Barry Monitor"]], topic: "rollout" },
    partner: { sugs: [["flag", "Which client needs attention first?"], ["shield", "Open alerts across all clients"], ["coins", "Revenue by client"], ["doc", "Summary for leadership"]], src: [["branch", "All clients"], ["shield", "Shield alerts"]], topic: "clients" },
    home: { sugs: [["doc", "Summary for leadership"], ["shield", "Review our security feed"], ["clock", "Where does the week go?"], ["spark", "What can AI take first?"]], src: [["blueprint", "Workspace data"], ["shield", "Shield alerts"]], topic: "workspace" }
  };
  function ctxFor() {
    const p = A.page;
    if (isAll() || (p === "partner" && !A.isClient())) return CTX.partner;
    if (p === "security") return has("s") ? CTX.security : CTX.home;
    if (p === "billing") return CTX.plan;
    if (CTX[p]) return CTX[p];
    if (/^(blueprint|process|knowledge|feed|environments|agents|forecast)$/.test(p)) return { ...CTX.teams, sugs: [["spark", "What can AI take first?"], ["clock", "Where does the week go?"], ["doc", "Summary for leadership"], ["alert", "Who has Monitor issues to fix?"]] };
    return has("m") ? CTX.home : CTX.security;
  }
  const srcOn = {}; // source chip on/off, by label

  /* ── Data helpers ──────────────────────────────────── */
  const SEVR = { critical: 0, high: 1, medium: 2, low: 3 };
  const names = () => !!A.state.showNames;
  const emp = (id) => D.employees.find((e) => e.id === id);
  const who = (id) => { const e = emp(id); return e ? (names() ? e.name : e.id) : id; };
  const openF = () => D.security.findings.filter((f) => f.state !== "resolved").sort((a, b) => SEVR[a.sev] - SEVR[b.sev]);
  const rules = () => D.security.rules.slice().sort((a, b) => a.ok - b.ok);
  const grade = () => { const avg = D.security.rules.reduce((a, r) => a + r.ok, 0) / D.security.rules.length; return [avg >= 90 ? "A" : avg >= 82 ? "B" : avg >= 72 ? "C" : avg >= 60 ? "D" : "E", Math.round(avg)]; };
  const teamReady = () => { const B = D.blueprint, raw = B.teams.reduce((a, t) => a + t[1] * t[2][0], 0) || 1; return B.teams.map((t) => [t[0], Math.round((t[1] * t[2][0] * B.ready) / raw), t[1]]); };
  const clientMRR = (c) => (window.BARRY_BILLING ? Math.round(window.BARRY_BILLING.planNow(c).q.total) : 0); // seat plans, price-list.js
  const clientAlerts = (c) => (W && c.id === W.dataWs() && !isAll() ? openF().length : c.alerts);
  const ACTION = { scripts: "Ask the script's owner to stop it, then review it with IT", activity: "Talk to the person and move the work into an approved AI tool", access: "Remove the app's access in your Google or Microsoft admin centre" };
  const notIn = (p) => ({ src: "your plan", steps: ["Checked which products are switched on"], blocks: [{ p: `**Barry ${W ? W.PROD[p] : p} isn't in ${D.org.name}'s plan**, so there is no ${p === "s" ? "Shield" : p === "m" ? "Monitor" : "RL"} data to answer from.` }], follow: ["Summary for leadership", "Which invites are still pending?"] });

  /* ── Answers ───────────────────────────────────────── */
  const ANS = {};
  ANS.secfeed = () => {
    if (!has("s")) return notIn("s");
    const fs = openF(), c = Object.fromEntries(["critical", "high", "medium", "low"].map((s) => [s, fs.filter((f) => f.sev === s).length]));
    const res = D.security.findings.filter((f) => f.state === "resolved").length, low = rules().filter((r) => r.ok < 90), top = fs.slice(0, 3);
    const steps = [`Read ${plural(D.security.findings.length, "Shield alert")}`, `Checked ${plural(D.security.rules.length, "policy rule")}`, `Looked at ${plural(D.security.tools.length, "AI tool")}`];
    if (!fs.length) return { src: "your security data", steps, blocks: [{ p: `**No open Shield alerts** at ${D.org.name}. ${plural(res, "alert")} resolved recently.` }], follow: ["How do we raise our grade?", "Summary for leadership"] };
    const actions = [...new Set(top.map((f) => ACTION[f.area] || ACTION.activity))].map((a, i) => (i === 0 ? `${a} (${top[0].id}).` : `${a}.`));
    low.slice(0, 2).forEach((r) => actions.push(`Raise "${r.rule}": ${r.ok}% now, target 90%.`));
    return { src: "your security data", steps,
      blocks: [
        { p: `**${plural(fs.length, "open alert")}** at ${D.org.name} this week: ${c.critical} critical, ${c.high} high, ${c.medium} medium and ${c.low} low. ${plural(res, "alert")} already resolved.` },
        { h: "What matters most" },
        { ul: top.map((f) => `**${f.sev[0].toUpperCase() + f.sev.slice(1)}** · ${f.title}. ${who(f.emp)}, ${(emp(f.emp) || {}).dept || ""}, ${f.at}.`) },
        { h: "What to do next" },
        { ol: actions.slice(0, 4) },
        { cta: [["Open alerts", "#/security/activity"], ["AI policy", "#/security/policy"]] }
      ], follow: ["Who is most at risk?", "How do we raise our grade?", "Summary for leadership"] };
  };
  ANS.risk = () => {
    if (!has("s")) return notIn("s");
    const fs = openF(), by = {}, team = {};
    fs.forEach((f) => { const x = by[f.emp] || (by[f.emp] = { id: f.emp, n: 0, worst: f, titles: [] }); x.n++; x.titles.push(f.title); if (SEVR[f.sev] < SEVR[x.worst.sev]) x.worst = f; const d = (emp(f.emp) || {}).dept || "Other"; team[d] = (team[d] || 0) + 1; });
    const list = Object.values(by).sort((a, b) => SEVR[a.worst.sev] - SEVR[b.worst.sev] || b.n - a.n);
    const rows = list.map((x) => ({ who: who(x.id), team: (emp(x.id) || {}).dept || "", alerts: `${x.n} · ${x.worst.sev}`, latest: x.worst.title }));
    return { src: "your security data", steps: [`Grouped ${plural(fs.length, "open alert")} by person`, "Put the most serious alert first"],
      blocks: [
        { p: list.length ? `**${plural(list.length, "person", "people")}** have open alerts. The most urgent is **${rows[0].who}** in ${rows[0].team}: ${rows[0].latest.charAt(0).toLowerCase() + rows[0].latest.slice(1)}.` : "No one has an open alert right now." },
        ...(list.length ? [{ table: { name: "People with open Shield alerts", cols: [{ k: "who", l: names() ? "Person" : "Pseudonym" }, { k: "team", l: "Team" }, { k: "alerts", l: "Open · worst" }, { k: "latest", l: "Most serious alert" }], rows } },
          { h: "By team" }, { bars: Object.entries(team).sort((a, b) => b[1] - a[1]).map(([t, n]) => [t, n, plural(n, "alert")]) }] : []),
        { note: names() ? "Names are shown because an admin revealed them. This view is logged." : "People are shown as pseudonyms. An admin can reveal names with the DPO's approval, and every reveal is logged. This is about open alerts, not a ranking of people." }
      ], follow: ["Review our security feed", "How do we raise our grade?"] };
  };
  ANS.grade = () => {
    if (!has("s")) return notIn("s");
    const [g, avg] = grade(), rs = rules(), below = rs.filter((r) => r.ok < 90);
    const lift = below.slice(0, 3).map((r) => (r.id === "p5" ? `**${r.rule}** (${r.ok}%): review the apps with access to company data and remove the ones IT hasn't approved.`
      : r.id === "p6" ? `**${r.rule}** (${r.ok}%): give every script an owner and a review. Turn the safe ones into agents.`
      : r.id === "p3" ? `**${r.rule}** (${r.ok}%): make the approved AI tools SSO-only and nudge people still on personal accounts.`
      : `**${r.rule}** (${r.ok}%): ${plural(r.events, "event")} to fix. Open the alerts behind it.`));
    return { src: "your AI policy", steps: [`Scored ${plural(rs.length, "rule")} against the 90% target`, "Found the rules that move the grade most"],
      blocks: [
        { p: `${D.org.name}'s AI policy grade is **${g}**: ${avg}% on average across ${plural(rs.length, "rule")}. ${below.length ? `${plural(below.length, "rule")} ${below.length === 1 ? "is" : "are"} under the 90% target.` : "Every rule meets the 90% target."}` },
        { bars: rs.map((r) => [r.rule, r.ok, `${r.ok}%`]) },
        ...(lift.length ? [{ h: "Raise it fastest" }, { ol: lift }] : []),
        { cta: [["Open the policy", "#/security/policy"]] }
      ], follow: ["Review our security feed", "Who is most at risk?"] };
  };
  ANS.leader = () => {
    if (isAll()) return ANS.clients(true);
    const B = D.blueprint, fs = has("s") ? openF() : [], g = has("s") ? grade()[0] : "", agents = has("r") && A.liveAgents ? A.liveAgents() : 0;
    const iss = D.employees.filter((e) => e.monitor[1] !== "connected").length, items = [];
    if (has("m")) items.push(["Work observed", `${fmt(B.observed)} hours a week across ${plural(B.teams.length, "team")}. ${fmt(B.ready)} hours (${Math.round((B.ready / Math.max(1, B.observed)) * 100)}%) could go to AI, about €${fmt(B.ready * B.hourCost * B.weeks)} a year at €${B.hourCost} an hour.`]);
    if (has("m")) items.push(["Barry Monitor", `On ${D.org.seatsLive} of ${fmt(D.org.seats)} laptops. ${plural(iss, "person", "people")} in the sample need a fix.`]);
    if (has("r")) items.push(["Agents", `${plural(agents, "agent")} at work.`]);
    if (has("s")) items.push(["Barry Shield", `${plural(fs.length, "open alert")}, ${fs.filter((f) => /critical|high/.test(f.sev)).length} of them critical or high. AI policy grade ${g}.`]);
    const t = has("m") ? teamReady().sort((a, b) => b[1] - a[1])[0] : null, next = [];
    if (fs[0]) next.push(`Close ${fs[0].id}: ${fs[0].title.charAt(0).toLowerCase() + fs[0].title.slice(1)}.`);
    if (t && t[1]) next.push(`Start with ${t[0]}: ${fmt(t[1])} hours a week could go to AI.`);
    if (iss && has("m")) next.push(`Fix Barry Monitor on ${plural(iss, "laptop")} so the numbers stay complete.`);
    return { src: "your workspace data", steps: ["Read the Blueprint and team totals", "Read Shield alerts and the AI policy", "Checked Monitor coverage"],
      blocks: [{ p: `Here is the week at **${D.org.name}**, ready to paste into a leadership update.` }, { ul: items.map(([k, v]) => `**${k}:** ${v}`) },
        ...(next.length ? [{ h: "Next moves" }, { ol: next }] : []),
        { table: { name: `${D.org.name} leadership summary`, hidden: true, cols: [{ k: "k", l: "Topic" }, { k: "v", l: "This week" }], rows: items.map(([k, v]) => ({ k, v })) } }],
      follow: ["Review our security feed", "What can AI take first?", "Where does the week go?"] };
  };
  ANS.tools = () => {
    if (!has("s")) return notIn("s");
    const ts = D.security.tools.slice().sort((a, b) => b.sessions - a.sessions), un = ts.filter((t) => /unapproved|blocked/.test(t.status));
    return { src: "your security data", steps: [`Read ${plural(ts.length, "AI tool")} seen by Shield`],
      blocks: [{ p: `People at ${D.org.name} used **${plural(ts.length, "AI tool")}** last week. ${un.length ? `${un.length} ${un.length === 1 ? "is" : "are"} unapproved or blocked: ${un.slice(0, 3).map((t) => t.name).join(", ")}.` : "All of them are approved or tolerated."}` },
        { table: { name: "AI tools in use", cols: [{ k: "name", l: "Tool" }, { k: "status", l: "Status" }, { k: "users", l: "People", n: 1 }, { k: "sessions", l: "Sessions", n: 1 }], rows: ts.map((t) => ({ name: t.name, status: t.status, users: t.users, sessions: t.sessions })) } },
        { cta: [["Manage AI tools", "#/security/tools"]] }], follow: ["How do we raise our grade?", "Review our security feed"] };
  };
  ANS.coverage = () => {
    if (!has("m")) return notIn("m");
    const es = isAll() ? W.allIds().filter((id) => W.dataset(id).client.products.includes("m")).flatMap((id) => W.dataset(id).employees.map((e) => ({ e, ws: W.wsName(id) }))) : D.employees.map((e) => ({ e }));
    const iss = es.filter(({ e }) => e.monitor[1] !== "connected"), WHY = { update: "Update due", paused: "Paused on this laptop" };
    return { src: "Barry Monitor", steps: [`Checked ${plural(es.length, "laptop")} in the sample`, "Looked at version and last event"],
      blocks: [{ p: iss.length ? `**${plural(iss.length, "person", "people")}** need a fix so Barry Monitor keeps collecting: ${iss.filter(({ e }) => e.monitor[1] === "update").length} need an update and ${iss.filter(({ e }) => e.monitor[1] === "paused").length} are paused.` : "Everyone in the sample is collecting. Nothing to fix." },
        ...(iss.length ? [{ table: { name: "Barry Monitor issues", cols: [{ k: "who", l: names() ? "Person" : "Pseudonym" }, ...(isAll() ? [{ k: "ws", l: "Workspace" }] : []), { k: "team", l: "Team" }, { k: "why", l: "Issue" }, { k: "v", l: "Version" }, { k: "last", l: "Last event" }], rows: iss.map(({ e, ws }) => ({ who: names() ? e.name : e.id, ws: ws || "", team: e.dept, why: WHY[e.monitor[1]], v: e.monitor[0], last: e.monitor[2] })) } }] : []),
        { p: "Updates install on their own at the next restart. A paused laptop needs its user, or IT, to switch Barry Monitor back on." }, ...(isAll() ? [] : [{ cta: [["Open Rollout", "#/rollout"]] }])],
      follow: ["Where does the week go?", "Export everyone as a table"] };
  };
  ANS.automation = () => {
    if (!has("m")) return notIn("m");
    const tr = teamReady().sort((a, b) => b[1] - a[1]), home = !W || W.dataWs() === "acme";
    const procs = (D.processes || []).filter((p) => p.status === "analysed" && p.auto).sort((a, b) => b.auto * b.runs * b.avg - a.auto * a.runs * a.avg).slice(0, 3);
    if (!D.blueprint.ready) return { src: "your Blueprint", steps: ["Read the Blueprint"], blocks: [{ p: `Barry is still learning how work gets done at ${D.org.name}, so there is no estimate yet of what AI could take. It appears once the Blueprint is built.` }], follow: ["Where does the week go?"] };
    return { src: "your Blueprint", steps: ["Read team totals from the Blueprint", "Matched rule-based work to what AI can take"],
      blocks: [{ p: `**${fmt(D.blueprint.ready)} hours a week** could go to AI at ${D.org.name}. **${tr[0][0]}** has the most: ${fmt(tr[0][1])} of its ${fmt(tr[0][2])} hours.` },
        { bars: tr.map(([t, h, of]) => [t, h, `${fmt(h)} h · ${Math.round((h / Math.max(1, of)) * 100)}%`]) },
        ...(home && procs.length ? [{ h: "Where to start" }, { ol: procs.map((p) => `**${p.name}** (${p.team}): ${p.auto}% could go to AI, ${p.runs} runs a week of about ${p.avg} minutes each.`) }] : []),
        { cta: [["Open the Blueprint", "#/blueprint"]] }], follow: ["Where does the week go?", "Summary for leadership"] };
  };
  ANS.time = () => {
    if (!has("m")) return notIn("m");
    const B = D.blueprint, ts = B.teams.slice().sort((a, b) => b[1] - a[1]);
    return { src: "your Blueprint", steps: [`Added up ${fmt(B.observed)} observed hours`, "Split each team's week by how rule-bound the work is"],
      blocks: [{ p: `**${fmt(B.observed)} hours** of work observed last week. ${ts[0][0]} carries the most (${fmt(ts[0][1])} h); ${ts[0][2][0]}% of its time follows a written rule.` },
        { bars: ts.map((t) => [t[0], t[1], `${fmt(t[1])} h`]) },
        { table: { name: "Where the week goes", cols: [{ k: "t", l: "Team" }, { k: "h", l: "Hours", n: 1 }, ...B.rules.map((k, i) => ({ k: "k" + i, l: `${k[1]} %`, n: 1 }))], rows: ts.map((t) => Object.assign({ t: t[0], h: t[1] }, ...t[2].map((v, i) => ({ ["k" + i]: v })))) } }],
      follow: ["What can AI take first?", "Who has Monitor issues to fix?"] };
  };
  ANS.members = (q) => {
    if (!W) return ANS.fallback(q);
    const ids = isAll() ? W.allIds() : [W.dataWs()], ms = ids.flatMap((id) => W.ws(id).members.map((m) => ({ ...m, wsn: W.wsName(id) })));
    const pend = ms.filter((m) => m.status === "invited"), admins = ms.filter((m) => /owner|admin/.test(m.tier));
    const blocks = [{ p: `**${plural(ms.length, "person", "people")}** can sign in to ${orgName()}: ${plural(ms.filter((m) => !m.guest).length, "member")} and ${plural(ms.filter((m) => m.guest).length, "guest")}. ${plural(pend.length, "invite")} still waiting.` },
      { bars: Object.entries(W.TIER).map(([k, n]) => { const c = ms.filter((m) => m.tier === k).length; return [n, c, plural(c, "person", "people")]; }) }];
    const wantAdmins = /admin|owner|access|who can/.test(q), wantSeats = /seat|licen|unused|free/.test(q);
    if (wantAdmins) blocks.push({ h: "Owners and admins" }, { table: { name: "Owners and admins", cols: [{ k: "name", l: "Name" }, ...(isAll() ? [{ k: "wsn", l: "Workspace" }] : []), { k: "email", l: "Email" }, { k: "tierN", l: "Tier" }, { k: "type", l: "Type" }], rows: admins.map((m) => ({ ...m, tierN: W.TIER[m.tier], type: m.guest ? `Guest · ${m.org}` : "Member" })) } });
    if (/invite|pending|waiting/.test(q) || (!wantAdmins && !wantSeats)) blocks.push({ h: "Invites waiting" }, pend.length ? { table: { name: "Pending invites", cols: [{ k: "email", l: "Email" }, ...(isAll() ? [{ k: "wsn", l: "Workspace" }] : []), { k: "tierN", l: "Tier" }, { k: "sent", l: "Sent" }], rows: pend.map((m) => ({ ...m, tierN: W.TIER[m.tier], sent: m.sent || "—" })) } } : { p: "None. Everyone you invited has joined." });
    if (wantSeats) { const lic = W.runReport("licences", isAll() ? "all" : "ws"); blocks.push({ h: "Seats" }, { p: lic.rows.filter((r) => r.free).map((r) => `**${r.g}:** ${fmt(r.free)} of ${fmt(r.seats)} ${r.unit} free.`).join(" ") || "Every seat is in use." }, { table: { name: "Licence usage", cols: lic.cols, rows: lic.rows } }); }
    if (!isAll()) blocks.push({ cta: [["Manage people", "#/settings/people/members"], ["Access tiers", "#/settings/tiers"]] });
    return { src: "members and access", steps: [`Read ${plural(ms.length, "member")} and their tiers`, "Checked invites and licences"], blocks, follow: ["Who has admin access?", "How many seats are unused?", "Which invites are still pending?"] };
  };
  ANS.table = () => {
    if (!W) return ANS.fallback("");
    const rows = W.insightRows().map((r) => ({ name: r.name, ws: r.ws, team: r.team, tier: r.tier, status: r.status, hours: r.hours, potential: r.potential, alerts: r.alerts }));
    return { src: "people data", steps: [`Collected ${plural(rows.length, "person", "people")} from ${isAll() ? "every client" : D.org.name}`],
      blocks: [{ p: `Here is everyone in the sample at ${orgName()}, one row each. Export it as CSV or save it as a report.` },
        { table: { name: `${orgName()} people`, cols: [{ k: "name", l: names() ? "Person" : "Pseudonym" }, ...(isAll() ? [{ k: "ws", l: "Workspace" }] : []), { k: "team", l: "Team" }, { k: "tier", l: "Tier" }, { k: "status", l: "Monitor" }, { k: "hours", l: "Hours", n: 1 }, { k: "potential", l: "AI %", n: 1 }, { k: "alerts", l: "Alerts", n: 1 }], rows } },
        { note: "Work patterns only, never a score or a ranking. Exports are logged." }], follow: ["Which team has the most work AI could take?", "Who has Monitor issues to fix?"] };
  };
  ANS.clients = (leader) => {
    if (A.isClient()) return ANS.fallback("");
    const cs = D.clients.map((c) => ({ c, al: clientAlerts(c), score: clientAlerts(c) * 3 + (c.health === "update" ? 4 : 0) + (c.trial ? 3 : 0) })).sort((a, b) => b.score - a.score);
    const mrr = D.clients.filter((c) => !c.trial).reduce((a, c) => a + clientMRR(c), 0), first = cs[0].c;
    const why = (x) => [x.al ? plural(x.al, "open alert") : "", x.c.health === "update" ? "Shield update due" : "", x.c.trial ? x.c.stage.toLowerCase() : ""].filter(Boolean).join(", ") || "on track";
    return { src: "all clients", steps: [`Read ${plural(D.clients.length, "client workspace")}`, "Checked alerts, health and trials", "Worked out monthly revenue at list price"],
      blocks: [{ p: `${D.partner.name} runs **${plural(D.clients.length, "workspace")}** with ${fmt(D.clients.reduce((a, c) => a + c.seats, 0))} seats and **${plural(cs.reduce((a, x) => a + x.al, 0), "open Shield alert")}**. Monthly revenue is about €${fmt(mrr)} at list price, €${fmt(mrr * D.partner.margin)} of it your margin.` },
        { h: leader === true ? "Where to look this week" : "Needs attention first" }, { ol: cs.slice(0, 3).map((x) => `**${x.c.name}**: ${why(x)}.`) },
        { table: { name: "Clients by attention", cols: [{ k: "name", l: "Client" }, { k: "seats", l: "Seats", n: 1 }, { k: "alerts", l: "Alerts", n: 1 }, { k: "stage", l: "Where they are" }, { k: "mrr", l: "€ a month", n: 1 }], rows: cs.map((x) => ({ name: x.c.name, seats: x.c.seats, alerts: x.al, stage: x.c.stage, mrr: x.c.trial ? 0 : clientMRR(x.c) })) } },
        { cta: [[`Open ${first.name}`, `ws:${first.id}`], ["All clients", "#/partner"]] }],
      follow: ["Open alerts across all clients", "Revenue by client", "Licence usage"] };
  };
  ANS.report = (def) => {
    if (def.prod && !has(def.prod)) return notIn(def.prod);
    const out = W.runReport(def.key, isAll() ? "all" : "ws"), top = out.rows[0], k = out.chart ? out.chart[1] : null;
    return { src: "reports", steps: [`Ran ${def.name} for ${isAll() ? "every client" : D.org.name}`, `Got ${plural(out.rows.length, "row")}`],
      blocks: [{ p: `**${def.name}**: ${def.d.charAt(0).toLowerCase() + def.d.slice(1).replace(/\.$/, "")}.${top && k ? ` Top: **${top[out.cols[0].k]}** at ${(+top[k]).toLocaleString("en-GB")}${out.chart[2]}.` : ""}` },
        ...((out.chartItems || out.chart) && out.rows.length ? [{ bars: (out.chartItems || out.rows.map((r) => [r[out.chart[0]], r[out.chart[1]], `${(+r[out.chart[1]]).toLocaleString("en-GB")}${out.chart[2]}`])).slice(0, 8) }] : []),
        ...(out.rows.length ? [{ table: { name: def.name, cols: out.cols, rows: out.rows } }] : [{ p: "No rows for this workspace." }]), { cta: [["Open the full report", `#/reports/${def.key}`]] }],
      follow: ["Summary for leadership", "Who has admin access?"] };
  };
  ANS.fallback = (q) => {
    const s = ctxFor().sugs.map((x) => x[1]);
    return { src: "your workspace data", steps: ["Looked for the closest match in your data"],
      blocks: [{ p: `I can answer from everything in ${orgName()}'s dashboard (billing, tasks, Monitor, teams and hours, processes, knowledge, ${has("s") ? "Shield, " : ""}people, groups, settings and the audit log) and make changes after you confirm. I didn't find a direct match${q ? ` for "${q}"` : ""}. Try one of these, or ask "what can you do?":` }, { ul: s }],
      follow: s.slice(0, 3) };
  };

  /* ── Charts (Chart.js) ─────────────────────────────── */
  // Categorical colours in fixed order (dataviz palette, validated): one hue for a single series.
  const PAL = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17"];
  const CHART_SRC = "https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js";
  let chartLib = null;
  const loadChart = () => chartLib || (chartLib = new Promise((res, rej) => {
    if (window.Chart) return res(window.Chart);
    const sc = document.createElement("script"); sc.src = CHART_SRC; sc.async = true;
    sc.onload = () => (window.Chart ? res(window.Chart) : rej()); sc.onerror = () => { chartLib = null; rej(); };
    document.head.appendChild(sc);
  }));
  // A chart spec: { title, sub, labels, series: [{ n, v }], unit, stacked, horiz }. The same spec renders the
  // canvas, its table and its CSV, and it is kept in the answer so charts come back after a reload.
  function chartSpec(q) {
    const t = q.toLowerCase(), B = D.blueprint;
    if (!isAll() && has("s") && /alert|shield|risk|securit/.test(t)) {
      const team = {}; openF().forEach((f) => { const d = (emp(f.emp) || {}).dept || "Other"; team[d] = (team[d] || 0) + 1; });
      const e = Object.entries(team).sort((a, b) => b[1] - a[1]);
      return { title: "Open Shield alerts by team", sub: `${plural(openF().length, "open alert")} at ${D.org.name}`, labels: e.map((x) => x[0]), series: [{ n: "Open alerts", v: e.map((x) => x[1]) }], unit: "", horiz: true };
    }
    if (!isAll() && has("s") && /tool|chatgpt|claude|copilot|session/.test(t)) {
      const ts = D.security.tools.slice().sort((a, b) => b.sessions - a.sessions).slice(0, 10);
      return { title: "AI tools by sessions a week", sub: `${plural(D.security.tools.length, "AI tool")} seen by Barry Shield`, labels: ts.map((x) => x.name), series: [{ n: "Sessions a week", v: ts.map((x) => x.sessions) }], unit: "", horiz: true };
    }
    if (!A.isClient() && (isAll() || /client|revenue|portfolio/.test(t))) {
      const cs = D.clients.filter((c) => !c.trial).map((c) => [c.name, clientMRR(c)]).sort((a, b) => b[1] - a[1]);
      return { title: "Monthly revenue by client", sub: `List price, ${D.partner.name}'s clients`, labels: cs.map((x) => x[0]), series: [{ n: "€ a month", v: cs.map((x) => x[1]) }], unit: "€", horiz: true };
    }
    if (!has("m")) return null;
    if (/ai could|automat|potential|take first|ai take|could go/.test(t) && B.ready) {
      const tr = teamReady().sort((a, b) => b[2] - a[2]);
      return { title: "Hours observed and what AI could take, by team", sub: `${fmt(B.observed)} hours a week observed · ${fmt(B.ready)} could go to AI`, labels: tr.map((x) => x[0]),
        series: [{ n: "Hours observed", v: tr.map((x) => x[2]) }, { n: "Could go to AI", v: tr.map((x) => x[1]) }], unit: "h", horiz: true };
    }
    const ts = B.teams.slice().sort((a, b) => b[1] - a[1]), kinds = B.rules.slice(0, PAL.length);
    return { title: "Where the week goes, by team", sub: `${fmt(B.observed)} hours of work observed last week, split by how rule-bound the work is`, labels: ts.map((x) => x[0]),
      series: kinds.map((k, i) => ({ n: k[1], v: ts.map((x) => Math.round((x[1] * (x[2][i] || 0)) / 100)) })), unit: "h", stacked: true, horiz: true };
  }
  const specTable = (C) => ({ name: C.title, cols: [{ k: "l", l: "" }, ...C.series.map((x, i) => ({ k: "s" + i, l: x.n, n: 1 }))],
    rows: C.labels.map((l, r) => Object.assign({ l }, ...C.series.map((x, i) => ({ ["s" + i]: x.v[r] })))) });
  const unitFmt = (u) => (v) => (u === "€" ? `€${fmt(v)}` : u ? `${fmt(v)} ${u}` : fmt(v));
  // Chart colours follow the dashboard's Light / Dark / Auto setting; light keeps the original values.
  const chartInk = () => {
    const root = getComputedStyle(document.documentElement), v = (n) => root.getPropertyValue(n).trim();
    return root.colorScheme === "dark"
      ? { gap: v("--bg"), text: v("--ink-600"), tick: v("--ink-500"), grid: "rgba(244,241,237,.08)", tip: v("--paper-300") }
      : { gap: "#fff", text: "#5C5650", tick: "#9A938A", grid: "rgba(34,31,29,.06)", tip: "#221F1D" };
  };
  function chartConfig(C) {
    const many = C.series.length > 1, f = unitFmt(C.unit), font = getComputedStyle(document.body).fontFamily, K = chartInk();
    return {
      type: "bar",
      data: { labels: C.labels, datasets: C.series.map((x, i) => ({ label: x.n, data: x.v, backgroundColor: PAL[i % PAL.length], borderColor: K.gap, borderWidth: C.stacked ? { right: 2, left: 0, top: 0, bottom: 0 } : 0,
        borderRadius: C.stacked ? 0 : 4, borderSkipped: false, maxBarThickness: 22, categoryPercentage: many && !C.stacked ? 0.7 : 0.8, barPercentage: 0.9 })) },
      options: {
        indexAxis: C.horiz ? "y" : "x", responsive: true, maintainAspectRatio: false, animation: reduce ? false : { duration: 600 },
        font: { family: font },
        plugins: {
          legend: { display: many, position: "bottom", labels: { boxWidth: 10, boxHeight: 10, padding: 14, font: { family: font, size: 12 }, color: K.text } },
          tooltip: { backgroundColor: K.tip, padding: 10, cornerRadius: 8, titleFont: { family: font, weight: "600" }, bodyFont: { family: font }, callbacks: { label: (c) => ` ${c.dataset.label}: ${f(c.parsed[C.horiz ? "x" : "y"])}` } }
        },
        scales: {
          [C.horiz ? "x" : "y"]: { stacked: !!C.stacked, beginAtZero: true, grid: { color: K.grid }, border: { display: false }, ticks: { color: K.tick, font: { family: font, size: 11 }, callback: (v) => f(v) } },
          [C.horiz ? "y" : "x"]: { stacked: !!C.stacked, grid: { display: false }, border: { display: false }, ticks: { autoSkip: false, color: K.text, font: { family: font, size: 12 } } }
        }
      }
    };
  }
  // Draw every chart that hasn't been drawn yet under root. If Chart.js can't load, show the table instead.
  function hydrate(root) {
    $$("canvas[data-chart]:not([data-done])", root).forEach((cv) => {
      cv.dataset.done = "1";
      let C; try { C = JSON.parse(cv.dataset.chart); } catch { return; }
      loadChart().then((Chart) => { new Chart(cv, chartConfig(C)).$barry = C; })
        .catch(() => { const box = cv.closest(".ep-chart-box"); if (box) box.outerHTML = `<p class="ep-fine">The chart library couldn't load, so here is the table.</p>${tableHTML(specTable(C), true)}`; });
    });
  }
  // Redraw open charts in the new colours when the appearance changes (the setting, or the device in Auto).
  const rethemeCharts = () => { if (!window.Chart) return; Object.values(window.Chart.instances || {}).forEach((ch) => {
    if (!ch.$barry) return; const cfg = chartConfig(ch.$barry); ch.options = cfg.options; ch.data.datasets.forEach((d, i) => { d.borderColor = cfg.data.datasets[i].borderColor; }); ch.update("none"); }); };
  window.addEventListener("barry:theme", rethemeCharts);
  if (window.matchMedia) window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", rethemeCharts);
  const chartHeight = (C) => Math.max(200, Math.min(460, (C.horiz ? C.labels.length * (C.series.length > 1 && !C.stacked ? 38 : 32) : 220) + (C.series.length > 1 ? 56 : 16)));

  ANS.chart = (q) => {
    const C = chartSpec(q);
    if (!C) return ANS.fallback(q);
    const trend = /trend|over time|line|month|weekly|history/.test(q.toLowerCase());
    return { src: "your workspace data", steps: ["Picked the data that fits the question", `Grouped it into ${plural(C.labels.length, "bar")}`, "Drew the chart"],
      blocks: [{ p: `${trend ? "There isn't weekly history in this workspace yet, so here is the latest week instead. " : ""}**${C.title}.** ${C.sub}.` }, { chart: C },
        { note: "Hover a bar for exact numbers. Open it in split view to see it bigger, with the table." }],
      follow: ["Turn this into a spreadsheet", "Write a leadership summary document", "What can AI take first?"] };
  };

  /* ── Documents ─────────────────────────────────────── */
  // A file is a document (blocks, shown as a page) or a spreadsheet (a table, shown as a grid).
  ANS.doc = (q) => {
    const t = q.toLowerCase(), sheet = /sheet|excel|xlsx|spreadsheet|csv|table/.test(t);
    if (sheet) {
      const C = has("m") && !isAll() ? null : chartSpec(q);
      const T = C ? specTable(C) : has("m") ? ANS.time().blocks.find((b) => b.table).table : ANS.table().blocks.find((b) => b.table).table;
      const file = { kind: "sheet", name: `${T.name}.xlsx`, table: { name: T.name, cols: T.cols, rows: T.rows } };
      return { src: "your workspace data", steps: ["Collected the rows", `Built a sheet with ${plural(T.rows.length, "row")}`],
        blocks: [{ p: `Here is **${esc(T.name)}** as a spreadsheet. It opens on the right; download it as CSV for Excel or Google Sheets.` }, { file }],
        follow: ["Build me a graph", "Write a leadership summary document"] };
    }
    const L = ANS.leader(), blocks = L.blocks.filter((b) => !b.table && !/ready to paste/.test(b.p || ""));
    const name = `${isAll() ? D.partner.name : D.org.name} leadership summary.docx`;
    const C = has("m") && !isAll() ? chartSpec("hours") : null;
    const file = { kind: "doc", name, title: `${isAll() ? D.partner.name : D.org.name}: the week in Barry`, date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
      blocks: [...blocks, ...(C ? [{ h: "Where the week goes" }, { chart: C }] : [])] };
    return { src: "your workspace data", steps: L.steps.concat(["Wrote the document"]),
      blocks: [{ p: `I wrote **${esc(name.replace(/\.docx$/, ""))}**. It opens on the right. Edit the wording there, then download it for Word.` }, { file }],
      follow: ["Turn this into a spreadsheet", "Build me a graph", "Review our security feed"] };
  };

  /* ── Every admin area: answers from Billing, Tasks, Rollout, groups, audit, knowledge, processes, agents, MCP, settings ── */
  const BB = () => window.BARRY_BILLING, PL = () => window.BARRY_PLANS, TK = () => window.BARRY_TASKS, ADM = () => (W && W.admin) || null;
  const eur = (n, dp = 0) => (PL() ? PL().money(n, dp) : `€${fmt(n)}`);
  const ppl = (n) => (n < 10 ? "under 10 people" : `${fmt(n)} people`);
  ANS.billing = () => {
    if (isAll()) return ANS.clients();
    const B = BB(), P = PL(); if (!B || !P) return ANS.fallback("billing");
    const pl = B.planNow(), u = B.usage(), q = pl.q;
    if (pl.k === "shield") return { src: "Billing", steps: ["Read the plan"], blocks: [{ p: `${D.org.name} is on **Barry Shield** for ${fmt(pl.seats)} seats: **${eur(q.total, 2)} a month**. There are no usage-based charges.` }, { cta: [["Open Billing", "#/plan"]] }], follow: ["Add Barry Monitor"] };
    const rows = [{ i: `${pl.n} seats`, n: pl.seats - pl.max, e: q.std }, ...(P.vpack(pl.voice) ? [{ i: `Voice Agent · ${P.vpack(pl.voice).n}`, n: 1, e: q.vp }] : []), ...(pl.rlOn && q.pk ? [{ i: `RL and Agents · ${P.pkg(pl.pkg).n}`, n: 1, e: q.pk }] : []), ...(pl.shield ? [{ i: "Barry Shield", n: pl.seats, e: q.sh }] : []), { i: "Usage-based charges, forecast", n: 1, e: Math.round(u.forecast) }];
    const margin = D.partner && D.partner.margin && !A.isClient();
    return { src: "Billing", steps: ["Read the plan and seats", "Worked out this month's usage", "Checked the limits"],
      blocks: [{ p: `${D.org.name} is on **${pl.n}${P.vpack(pl.voice) ? " + Voice Agent" : ""}${pl.rlOn ? " + RL and Agents" : ""}${pl.api ? " + API" : ""}${pl.shield ? " + Barry Shield" : ""}** for ${fmt(pl.seats)} seats${pl.max ? ` (${fmt(pl.max)} Max)` : ""}: **${eur(q.total, 2)} a month**${pl.yearly ? ", billed annually" : ""}, ${eur(q.perSeat, 2)} per seat on average. AI models are ${pl.byok ? "their own keys, with no usage limits" : "included, with fair-use limits"}.` },
        { table: { name: `${D.org.name} plan and charges`, cols: [{ k: "i", l: "Item" }, { k: "n", l: "Quantity", n: 1 }, { k: "e", l: "€ a month", n: 1 }], rows } },
        { h: "This month" },
        { ul: [pl.byok ? "Extra usage isn't needed with their own keys." : pl.extra ? `Extra usage: ${eur(u.extraUsed)} of the ${eur(pl.cap)} cap.` : "Extra usage is off: people stop at their limit.",
          P.vpack(pl.voice) ? `Voice Agent: ${fmt(u.minutes)} of ${fmt(u.freeMin)} minutes in the pack.` : "Voice Agent isn't added.",
          ...(pl.rlOn ? [`Agent and simulation runs: ${fmt(u.runs)} of ${fmt(u.runsIncluded)}.`] : []),
          `Credits: ${eur(B.credits().balance)} left of ${eur(B.credits().pool)} this month (${eur(B.credits().included)} included with ${pl.n}). Automatic top-up is ${B.credits().auto ? "on, below 20%" : "off"}.`,
          ...(pl.byok ? [] : [`${fmt(u.atLimit)} ${u.atLimit === 1 ? "person is" : "people are"} at their limit.`]),
          `Credits used are on pace for about ${eur(u.forecast)} this month, at each model's API price.`] },
        ...(margin ? [{ note: `Partner view: you pay Barry ${eur(q.total * (1 - D.partner.margin), 2)} a month at your ${D.partner.tier} discount.` }] : []),
        { cta: [["Open Billing", "#/plan"], ...(A.isClient() ? [] : [["Partner pricing", "#/billing"]])] }],
      follow: [pl.yearly ? "Switch to monthly billing" : "Switch to annual billing", pl.extra ? "Set the extra usage cap to €2,500" : "Turn on extra usage", "Build me a graph"] };
  };
  const TKN = { call: "Calls with Barry", upload: "Document requests", question: "Questions", context: "Context checks" };
  ANS.tasks = () => {
    const T = TK(); if (!T || !T.list) return ANS.fallback("tasks");
    const ts = T.list(), open = ts.filter((t) => t.status === "open"), done = ts.filter((t) => t.status !== "open"), sug = T.suggestions().slice(0, 3);
    const kinds = Object.entries(TKN).map(([k, n]) => [n, open.filter((t) => t.kind === k).length]).filter((x) => x[1]);
    return { src: "Tasks", steps: [`Read ${plural(ts.length, "task")}`, "Checked what Barry suggests next"],
      blocks: [{ p: `**${plural(open.length, "open task")}** ${open.length === 1 ? "is" : "are"} waiting on people in the Barry app, and ${plural(done.length, "task")} ${done.length === 1 ? "is" : "are"} done. Automatic task collection is **${T.auto() ? "on" : "off"}**.` },
        ...(kinds.length ? [{ bars: kinds.map(([n, c]) => [n, c, plural(c, "task")]) }] : []),
        ...(open.length ? [{ table: { name: "Open tasks", cols: [{ k: "id", l: "Task" }, { k: "title", l: "What" }, { k: "team", l: "Team" }, { k: "to", l: "Sent to" }, { k: "due", l: "Due" }], rows: open.map((t) => ({ id: t.id, title: t.title, team: t.team, to: ppl(t.people || 0), due: t.due || "" })) } }] : []),
        ...(sug.length ? [{ h: "Suggested next" }, { ol: sug.map((x) => `**${x.title}** · ${x.kind} · ${x.team}, ${ppl(x.people || 0)}`) }] : []),
        { cta: [["Open Tasks", "#/tasks"]] }],
      follow: [...(sug.length ? ["Run the first suggestion"] : []), T.auto() ? "Turn off automatic task collection" : "Turn on automatic task collection", "Create a task"] };
  };
  ANS.rollout = () => {
    if (!has("m")) return notIn("m");
    const R = window.BARRY_ROLLOUT, a = ADM(); if (!R || !a) return ANS.coverage();
    const nd = R.notDeployed(), mr = a.monitorRows(), live = mr.rows.filter((r) => r.ver), vers = {};
    live.forEach((r) => { vers[r.ver] = (vers[r.ver] || 0) + 1; });
    const st = {}; nd.forEach((x) => { st[x.st[1]] = (st[x.st[1]] || 0) + 1; });
    const upd = mr.rows.filter((r) => r.st === "update").length, paused = mr.rows.filter((r) => r.st === "paused").length;
    return { src: "Barry Monitor", steps: ["Read laptops and versions", "Listed seats without Barry yet"],
      blocks: [{ p: `Barry Monitor is live on **${fmt(D.org.seatsLive)} of ${fmt(D.org.seats)} laptops**. **${plural(nd.length, "seat")}** ${nd.length === 1 ? "isn't" : "aren't"} deployed yet${nd.length ? `: ${Object.entries(st).map(([k, n]) => `${n} ${k.toLowerCase()}`).join(", ")}` : ""}. In the sample, ${live.filter((r) => r.latest).length} of ${live.length} run the latest version (v${mr.latest}); ${upd} need an update and ${paused} ${paused === 1 ? "is" : "are"} paused.` },
        { bars: Object.entries(vers).sort((x, y) => (x[0] < y[0] ? 1 : -1)).map(([v, n]) => [`v${v}${v === mr.latest ? " (latest)" : ""}`, n, plural(n, "laptop")]) },
        ...(nd.length ? [{ table: { name: "Not deployed yet", cols: [{ k: "id", l: "Pseudonym" }, { k: "team", l: "Team" }, { k: "laptop", l: "Laptop" }, { k: "st", l: "Status" }, { k: "do", l: "What to do" }], rows: nd.map((x) => ({ id: x.id, team: x.team, laptop: x.laptop, st: x.st[1], do: x.st[2] })) } }] : []),
        { cta: [["Open Rollout", "#/rollout/pending"], ["Monitor settings", "#/settings/monitor"]] }],
      follow: [...(upd ? ["Push the Monitor update"] : []), ...(nd.length ? ["Remind everyone not deployed"] : []), "Where does the week go?"] };
  };
  ANS.groups = () => {
    const a = ADM(); if (!a || isAll()) return ANS.members("group");
    const gs = a.groups(), rows = gs.map((g) => ({ g: g.name, k: g.dept ? "Department · Barry app" : g.source === "Custom" ? "Custom" : g.source, n: g.members.length }));
    return { src: "People", steps: [`Read ${plural(gs.length, "group")}`], blocks: [{ p: `${D.org.name} has **${plural(gs.filter((g) => g.dept).length, "department group")}**, filled by the team each person picks in the Barry app, and ${plural(gs.filter((g) => !g.dept).length, "custom group")}.` },
      { table: { name: "Groups", cols: [{ k: "g", l: "Group" }, { k: "k", l: "Kind" }, { k: "n", l: "Members", n: 1 }], rows } }, { cta: [["Open Groups", "#/settings/people/groups"]] }],
      follow: ["Who has admin access?", "Which invites are still pending?"] };
  };
  ANS.audit = () => {
    const a = ADM(); if (!a || isAll()) return ANS.fallback("audit");
    const rows = a.auditRows().slice(0, 15).map((e) => ({ when: e[0], who: e[1], what: e[2], cat: e[3], sev: e[4] }));
    return { src: "the audit log", steps: ["Read the latest audit events"], blocks: [{ p: `The last **${plural(rows.length, "event")}** in ${D.org.name}'s audit log. ${rows.filter((r) => r.sev !== "info").length} are warnings or critical.` },
      { table: { name: "Audit log", cols: [{ k: "when", l: "When" }, { k: "who", l: "Who" }, { k: "what", l: "What" }, { k: "cat", l: "Category" }, { k: "sev", l: "Severity" }], rows } }, { cta: [["Open the audit log", "#/settings/audit"]] }],
      follow: ["Who has admin access?", "Summary for leadership"] };
  };
  ANS.knowledge = () => {
    const K = D.knowledge || [], kb = D.kb || {};
    return { src: "the Knowledge Base", steps: [`Read ${plural(K.length, "knowledge area")}`, "Checked recent changes"],
      blocks: [{ p: `The Knowledge Base is on **${kb.live || "v1"}**${kb.draft ? `, with ${kb.draft} in draft` : ""}, updated ${kb.updated || "recently"}. It holds ${K.map((k) => `${k.count} (${k.name.toLowerCase()})`).join(", ")}.` },
        ...((kb.changes || []).length ? [{ h: "Recent changes" }, { ul: kb.changes.slice(0, 5).map((c) => `**${c[1]}:** ${c[2]} · ${c[4]}`) }] : []),
        { cta: [["Open the Knowledge Base", "#/knowledge"]] }], follow: ["Which processes are mapped?", "What does Barry still need to know?"] };
  };
  ANS.processes = () => {
    if (!has("m")) return notIn("m");
    const ps = (D.processes || []).filter((p) => p.status === "analysed");
    return { src: "Process Intelligence", steps: [`Read ${plural(ps.length, "mapped process", "mapped processes")}`],
      blocks: [{ p: `**${plural(ps.length, "process", "processes")}** ${ps.length === 1 ? "is" : "are"} mapped from real work at ${D.org.name}.` },
        { table: { name: "Mapped processes", cols: [{ k: "n", l: "Process" }, { k: "t", l: "Team" }, { k: "r", l: "Runs a week", n: 1 }, { k: "m", l: "Minutes each", n: 1 }, { k: "a", l: "AI could take %", n: 1 }], rows: ps.map((p) => ({ n: p.name, t: p.team, r: p.runs, m: p.avg, a: p.auto })) } },
        { cta: [["Open Process Intelligence", "#/process"]] }], follow: ["What can AI take first?", "Build me a graph"] };
  };
  ANS.agents = () => {
    if (!has("r")) return notIn("r");
    const ag = D.agents || [], live = A.liveAgents ? A.liveAgents() : 0;
    return { src: "RL and Agents", steps: [`Read ${plural(ag.length, "agent")}`, "Checked scores against the 0.85 pass mark"],
      blocks: [{ p: `**${plural(live, "agent")}** at work and ${plural(ag.length, "agent")} built. ${ag.filter((a) => a.score >= 0.85).length} pass the 0.85 mark.` },
        { table: { name: "Agents", cols: [{ k: "n", l: "Agent" }, { k: "s", l: "Status" }, { k: "sc", l: "Score", n: 1 }, { k: "r", l: "Practice runs", n: 1 }], rows: ag.map((a) => ({ n: a.name, s: a.status, sc: a.score, r: a.runs })) } },
        { cta: [["Open Agents", "#/agents"], ["Simulation", "#/environments"]] }], follow: ["What can AI take first?", "Summary for leadership"] };
  };
  ANS.mcp = () => {
    const m = D.mcp || {}, keys = (W && W.ws().keys) || [];
    return { src: "MCP Server", steps: ["Read the MCP server and keys"], blocks: [{ p: `${D.org.name}'s MCP server is at \`${m.url || "—"}\`, with ${plural((m.tools || []).length, "tool")}: ${(m.tools || []).slice(0, 6).join(", ")}${(m.tools || []).length > 6 ? " and more" : ""}.${keys.length ? ` ${plural(keys.length, "key")} ${keys.length === 1 ? "is" : "are"} active.` : ""}` },
      { cta: [["Open MCP Server", "#/settings/mcp"]] }], follow: ["Open the audit log", "Who has admin access?"] };
  };
  ANS.settings = () => {
    const a = ADM(); if (!a || isAll()) return ANS.fallback("settings");
    const L = a.link(), po = a.portal(), c = D.clients.find((x) => x.id === W.dataWs()) || {}, sso = W.ws().sso || {};
    return { src: "Settings", steps: ["Read workspace settings"], blocks: [{ p: `Settings for **${D.org.name}**:` },
      { ul: [`Invite link is **${L.on ? "on" : "off"}**; new members join as ${W.TIER[a.defaultTier()]}.`,
        `Client portal is **${po.on ? "open" : "closed"}**${po.on ? `, showing ${a.SECTIONS.filter(([k]) => po.sections[k]).map((x) => x[1]).join(", ")}` : ""}.`,
        `Sign-in: ${sso.on ? "SSO with Microsoft Entra ID" : po.sso || "email"}${sso.require ? ", required for everyone" : ""}.`,
        ...(c.teams && c.teams.length ? [`Teams set up in onboarding: ${c.teams.join(", ")}.`] : []),
        ...(c.invites && c.invites.length ? [`Invited in onboarding: ${c.invites.map((r) => r.email).join(", ")}.`] : [])] },
      { cta: [["Open Settings", "#/settings/general"]] }],
      follow: [L.on ? "Turn off the invite link" : "Turn on the invite link", "Who has admin access?", "Open the audit log"] };
  };
  ANS.help = () => ({ src: "what I can do", steps: ["Listed what Ember can read and change"], blocks: [
    { p: `I can answer from everything in ${orgName()}'s dashboard, and make changes after you confirm them.` },
    { h: "Ask about" }, { ul: ["Billing: Barry Core, add-ons, credits, extra usage, Voice minutes", "Tasks and suggestions", "Barry Monitor: who's live, versions, who isn't deployed", "Teams, hours and what AI can take", "Processes, the Knowledge Base and agents", "Shield alerts, AI tools and the policy grade", "People, groups, admins, invites and the audit log", "Settings and the MCP server"] },
    { h: "Ask me to do" }, { ul: ["Open any page: \"open billing\", \"go to the audit log\"", "Plan and add-ons: \"switch to annual billing\", \"add the Voice Agent with 5,000 minutes\", \"turn on the API\", \"buy €500 of credits\"", "People: \"invite ana@acme.example as admin\"", "Settings: \"turn off the invite link\", \"close the client portal\"", "Work: \"run the first suggestion\", \"push the Monitor update\"", "Charts and documents: \"build me a graph\", \"write a leadership summary document\""] },
    { note: "Every change asks for your OK first and is written to the audit log. I can't reveal names (that needs your DPO) or delete anything." }],
    follow: ["Open billing", "Who isn't deployed yet?", "Run the first suggestion"] });

  /* ── Open any page ── */
  const NAV = [
    [/audit/, "#/settings/audit", "the audit log"], [/mcp/, "#/settings/mcp", "MCP Server"], [/access tier|tiers/, "#/settings/tiers", "access tiers"],
    [/portal/, "#/settings/portal", "the client portal settings"], [/sso|sign-?in|security settings/, "#/settings/security", "security and sign-in"],
    [/monitor settings|settings.*monitor|versions?/, "#/settings/monitor", "Barry Monitor settings"], [/invites?/, "#/settings/people/invites", "invites"],
    [/groups?|departments?/, "#/settings/people/groups", "groups"], [/members?|people/, "#/settings/people/members", "members"],
    [/general settings|workspace settings/, "#/settings/general", "general settings"], [/my account|your account|account/, "#/settings/account", "your account"],
    [/partner pricing|margin/, "#/billing", "partner pricing", () => !A.isClient()], [/billing|plan|invoice/, "#/plan", "Billing"],
    [/rollout|deploy|not installed/, "#/rollout/pending", "Rollout"], [/clients|portfolio/, "#/partner", "your clients", () => !A.isClient()],
    [/reports?/, "#/reports", "Reports"], [/tasks?/, "#/tasks", "Tasks"], [/blueprint/, "#/blueprint", "the Blueprint"], [/process/, "#/process", "Process Intelligence"],
    [/knowledge/, "#/knowledge", "the Knowledge Base"], [/simulation|environment/, "#/environments", "Simulation"], [/agents?/, "#/agents", "Agents"], [/forecast/, "#/forecast", "the Forecast"],
    [/ai tools/, "#/security/tools", "AI tools"], [/policy/, "#/security/policy", "the AI policy"], [/alerts?|shield|security/, "#/security", "Barry Shield"],
    [/settings/, "#/settings/general", "Settings"], [/home|dashboard/, "#/home", "Home"]
  ];
  function navFor(t) {
    if (!/^(please )?(open|go to|goto|take me to|navigate to|bring up|jump to|show (me )?the .+ (page|settings|tab))\b/.test(t)) return null;
    const rest = t.replace(/^(please )?(open|go to|goto|take me to|navigate to|bring up|jump to|show (me )?)\s*(the )?/, "");
    return NAV.find(([re, , , ok]) => re.test(rest) && (!ok || ok())) || null;
  }

  /* ── Changes, each confirmed in the chat first ── */
  const pending = {}; let aid = 0;
  const TIERS_RE = /\b(owner|admin|analyst|manager|member)\b/;
  const ordinal = (t) => { const m = t.match(/\b(first|top|1st|second|2nd|third|3rd|fourth|4th|fifth|5th|sixth|6th)\b/) || t.match(/\bsuggestion (\d+)\b|#(\d+)/); if (!m) return null; const w = { first: 0, top: 0, "1st": 0, second: 1, "2nd": 1, third: 2, "3rd": 2, fourth: 3, "4th": 3, fifth: 4, "5th": 4, sixth: 5, "6th": 5 }[m[1]]; return w != null ? w : +(m[1] || m[2]) - 1; };
  const offWord = (t) => /\b(off|disable|stop|remove|close|hide|turn off|switch off|don'?t)\b/.test(t);
  function actionFor(t, raw) {
    const B = BB(), P = PL(), a = ADM();
    const plan = (patch, label, done) => B && !isAll() ? { label, run: () => { B.setPlan(patch, done); return done; } } : null;
    if (/reveal|show (real )?names|unmask|de-?anonymi/.test(t)) return { refuse: "I can't reveal names. That needs your data protection officer's approval and is logged, so use the Reveal names switch on the page; it asks for the DPO's OK." };
    if (/\b(delete|remove|revoke)\b.*\b(member|person|user|people|guest|invite|workspace|report|key)\b/.test(t)) return { refuse: "I don't delete anything from chat. Open the page and do it there, where you can see exactly what goes.", cta: [["Open members", "#/settings/people/members"]] };
    if (B && !isAll()) {
      const pl = B.planNow();
      const pk2 = /\b(barry plus|plus plan|to plus)\b/.test(t) ? "plus" : /\b(barry core|core plan|to core)\b/.test(t) ? "core" : null;
      if (pk2 && /switch|change|move|upgrade|downgrade|put/.test(t)) return pl.k === pk2 ? { info: `${D.org.name} is already on ${P.plan(pk2).n}.` } : plan({ k: pk2 }, `Move ${D.org.name} to **${P.plan(pk2).n}** (${eur(P.bandPrice(pk2, 0, { annual: pl.yearly }), 2)} per seat, ${eur(P.includedCredits(pk2, pl.seats))} of credits a month).${pk2 === "core" ? " Core is headless analytics over MCP: the Barry app, AI models, Voice, RL and the model API switch off." : " Plus adds the Barry app, advanced monitoring and Barry Ember, with 5x the credits."}`, `Moved to ${P.plan(pk2).n}`);
      if (/(auto|automatic)\w*[ -]?top[ -]?up/.test(t) && /on|off|enable|disable|turn|stop/.test(t)) { const on = !offWord(t) && !/\bstop\b/.test(t); return { label: `Turn **automatic top-up ${on ? "on" : "off"}**${on ? ": credits top up when the balance falls below 20%" : ""}.`, run: () => { const st = JSON.parse(localStorage.getItem("barry.billing.v1") || "{}"), c = B.client(), cr = B.credits(); st[c.id] = st[c.id] || {}; st[c.id].credits = Object.assign({ bought: cr.bought }, st[c.id].credits, { auto: on }); localStorage.setItem("barry.billing.v1", JSON.stringify(st)); return `Automatic top-up ${on ? "on" : "off"}`; } }; }
      if (/\bvoice\b/.test(t) && /add|turn on|enable|remove|turn off|disable|drop|pack|minutes|change|switch/.test(t)) {
        if (offWord(t) || /\b(remove|drop)\b/.test(t)) return !P.vpack(pl.voice) ? { info: "The Voice Agent isn't added." } : plan({ voice: "off" }, "Remove the **Voice Agent** add-on. Voice calls with Barry stop.", "Voice Agent removed");
        const m = t.match(/(\d[\d,]*)\s*k?\s*min/), n = m ? parseInt(m[1].replace(/,/g, "")) * (/\dk/.test(t) ? 1000 : 1) : 0;
        const pk = P.voice.packs.find((x) => x.min === n) || P.voice.packs.find((x) => x.popular);
        return pl.voice === pk.k ? { info: `The Voice Agent pack is already ${pk.n}.` } : plan({ voice: pk.k }, `Set the **Voice Agent** to **${pk.n} a month** (${eur(pk.price)}), then ${eur(P.voice.over, 2)} a minute from credits.`, `Voice Agent: ${pk.n} a month`);
      }
      if (/\b(api|mcp)\b/.test(t) && /add|turn on|enable|remove|turn off|disable/.test(t) && !/limit/.test(t)) { const on = !offWord(t) && !/\bremove\b/.test(t); return pl.api === on ? { info: `The API and MCP add-on is already ${on ? "on" : "off"}.` } : plan({ api: on }, on ? "Add **API and MCP**: no fee, tokens are paid from credits at each model's API price." : "Remove **API and MCP**. API keys stop working.", on ? "API and MCP added" : "API and MCP removed"); }
      const buy = t.match(/\b(buy|add|top up|purchase)\b[^\d€]*€?\s?([\d,]+)\s*(k)?\s*(of\s*)?credits?/); if (buy) { const v = Math.round(parseFloat(buy[2].replace(/,/g, "")) * (buy[3] ? 1000 : 1)); if (v > 0) return { label: `Buy **${eur(v)} of credits** for ${D.org.name}. They pay for usage at each model's API price.`, run: () => { const st = JSON.parse(localStorage.getItem("barry.billing.v1") || "{}"), c = B.client(), cr = B.credits(); st[c.id] = st[c.id] || {}; st[c.id].credits = Object.assign({}, st[c.id].credits, { bought: cr.bought + v }); localStorage.setItem("barry.billing.v1", JSON.stringify(st)); return `${eur(v)} of credits added`; } }; }
      if (/annual|yearly/.test(t) && /bill|switch|move|pay/.test(t)) return pl.yearly ? { info: "Billing is already annual." } : plan({ yearly: true }, "Switch to **annual billing**: 20% off seats and Shield.", "Switched to annual billing");
      if (/monthly/.test(t) && /bill|switch|move|pay/.test(t)) return !pl.yearly ? { info: "Billing is already monthly." } : plan({ yearly: false }, "Switch to **monthly billing**.", "Switched to monthly billing");
      if (/own (model )?keys|byok|bring your own/.test(t)) return plan({ byok: !offWord(t), max: offWord(t) ? pl.max : 0 }, offWord(t) ? "Switch back to **AI models included**." : "Use **your own model keys**: a cheaper seat, no usage limits, and every seat becomes Standard.", offWord(t) ? "AI models included again" : "Now using your own model keys");
      if (/\bshield\b/.test(t) && /add|turn on|enable|switch on|remove|turn off|disable|drop/.test(t)) { const on = !offWord(t) && !/\bdrop\b/.test(t); return pl.shield === on ? { info: `Barry Shield is already ${on ? "on" : "off"}.` } : plan({ shield: on }, `${on ? "Add" : "Remove"} **Barry Shield** for every seat (${eur(P.shieldPrice(pl.yearly), 2)} per seat a month).`, on ? "Barry Shield added" : "Barry Shield removed"); }
      if (/\b(rl|agents package|rl and agents)\b/.test(t) && /add|turn on|enable|remove|turn off|disable|package|upgrade/.test(t)) { const on = !offWord(t), pk = /100\s?k|100,000|\bscale\b/.test(t) ? "scale" : /40\s?k|40,000|\bbusiness\b/.test(t) ? "business" : (pl.rlOn ? pl.pkg : "business"); return plan({ rl: on, pkg: pk }, on ? `Turn on **RL and Agents** with the ${P.pkg(pk).n} package (${P.pkg(pk).price ? eur(P.pkg(pk).price) + " a month" : "included"}).` : "Remove **RL and Agents**. Simulations and agents switch off.", on ? `RL and Agents on (${P.pkg(pk).n})` : "RL and Agents removed"); }
      if (/extra usage/.test(t) && !/cap|limit to|up to/.test(t) && /turn|switch|enable|disable|allow|stop|on\b|off\b/.test(t)) { const on = !offWord(t); return plan({ extra: on }, on ? "Turn **extra usage on**: people keep working after their limit, billed by usage up to the cap." : "Turn **extra usage off**: people stop at their limit.", on ? "Extra usage on" : "Extra usage off"); }
      const cap = t.match(/(?:cap|limit)[^\d€]*€?\s?([\d,.]+)\s*(k)?/); if (cap && /extra|usage|cap/.test(t)) { const v = Math.round(parseFloat(cap[1].replace(/,/g, "")) * (cap[2] ? 1000 : 1)); if (v > 0) return plan({ cap: v, extra: true }, `Set the **extra usage cap to ${eur(v)} a month**.`, `Extra usage cap set to ${eur(v)}`); }
      if (/\bmax seats?\b|\bmax seat\b/.test(t)) return { info: "There are no Max seats any more: every seat on a plan is the same. When someone uses up their seat's allowance, **extra usage** lets them keep going, paid per use from credits up to your monthly cap. Ask me to \"turn on extra usage\" or \"set the extra usage cap to €500\"." };
    }
    if (a && !isAll()) {
      const em = (raw.match(/[^\s,;<>"']+@[^\s,;<>"']+\.[a-z]{2,}/gi) || []);
      if (/\binvite\b/.test(t) && em.length) { const tier = (t.match(TIERS_RE) || [0, "member"])[1]; return { label: `Invite ${em.join(", ")} as **${W.TIER[tier]}**.`, run: () => { const sent = a.invite(em, tier); return sent.length ? `Invite sent to ${sent.join(", ")}` : "They're already in the workspace"; } }; }
      const tierM = t.match(/make\s+(.+?)\s+(?:an?\s+)?(owner|admin|analyst|manager|member)\b/); if (tierM) { const m = a.findMember(tierM[1]); if (!m) return { info: `I couldn't find "${tierM[1]}" in ${D.org.name}'s members.` }; return { label: `Change **${m.email}** to **${W.TIER[tierM[2]]}**.`, run: () => { a.setTier(m, tierM[2]); return `${m.email} is now ${W.TIER[tierM[2]]}`; } }; }
      if (/invite link/.test(t) && /on|off|enable|disable|turn|switch/.test(t)) { const on = !offWord(t); return { label: `Turn the **invite link ${on ? "on" : "off"}**.`, run: () => { a.setLink(on); return `Invite link ${on ? "on" : "off"}`; } }; }
      const dt = t.match(/new members (?:join )?(?:as )?(owner|admin|analyst|manager|member)/); if (dt) return { label: `New members join as **${W.TIER[dt[1]]}**.`, run: () => { a.setDefaultTier(dt[1]); return `New members join as ${W.TIER[dt[1]]}`; } };
      if (/portal/.test(t)) {
        const sec = a.SECTIONS.find(([k, n]) => t.includes(k) || t.includes(n.toLowerCase().split(" ")[0]) && k !== "home");
        if (sec && /show|hide|turn|add|remove/.test(t)) { const on = !offWord(t) && !/hide/.test(t); return { label: `${on ? "Show" : "Hide"} **${sec[1]}** in the client portal.`, run: () => { a.setPortalSection(sec[0], on); return `${sec[1]} ${on ? "shown" : "hidden"} in the portal`; } }; }
        if (/open|close|on|off|enable|disable/.test(t)) { const on = !/close|off|disable/.test(t); return { label: `${on ? "Open" : "Close"} **${D.org.name}'s client portal**.${on ? "" : " Their people can't sign in while it's closed."}`, run: () => { a.setPortal(on); return `Client portal ${on ? "open" : "closed"}`; } }; }
      }
      if (/push|send|install/.test(t) && /update/.test(t) && /monitor|laptop|update/.test(t)) { const rows = a.monitorRows().rows.filter((r) => r.st === "update"); if (!rows.length) return { info: "Every laptop in the sample is on the latest Barry Monitor version." }; return { label: `Push the **Barry Monitor update** to ${plural(rows.length, "laptop")} (${rows.map((r) => r.id).join(", ")}).`, run: () => { a.audit(`Pushed the Barry Monitor update to ${plural(rows.length, "laptop")}`); return `Update sent to ${plural(rows.length, "laptop")}. It installs at the next restart`; } }; }
      if (/remind/.test(t) && /deploy|install|not (yet )?(installed|deployed)|rollout|laptop/.test(t)) { const nd = window.BARRY_ROLLOUT ? window.BARRY_ROLLOUT.notDeployed() : []; return { label: `Send an install reminder to the **${plural(nd.length, "seat")}** not deployed yet.`, run: () => { a.audit(`Sent install reminders to ${plural(nd.length, "seat")}`); return `Reminders sent to ${plural(nd.length, "seat")}`; } }; }
    }
    const AP = window.BARRY_APP, ap = AP && AP.steps && t.match(/\bapprove\b.*?\b(blueprint|process|simulation|agents?|go-?live)/);
    if (ap) {
      const i = /blue/.test(ap[1]) ? 0 : /process/.test(ap[1]) ? 1 : /simul/.test(ap[1]) ? 2 : 3, st = AP.steps(), s = st[i];
      if (s.state === "done") return { info: `${s.label} is already approved.` };
      if (s.state === "locked") return { info: `${s.label} opens after ${st[i - 1].label} is approved.`, cta: [[`Open ${st[i - 1].label}`, st[i - 1].href]] };
      if (!s.built) return { info: `${s.label} isn't built yet, so there's nothing to approve. Open it to build it first.`, cta: [[`Open ${s.label}`, s.href]] };
      return { label: `**${s.approve}**${st[i + 1] ? `. This opens ${st[i + 1].label}` : ""}.`, run: () => (AP.approveStep(i) ? `${s.label} approved` : `${s.label} couldn't be approved`) };
    }
    const T = TK();
    if (T && /task collection|automatic tasks|auto(matic)? collection/.test(t) && /on|off|enable|disable|turn|switch|stop|allow/.test(t)) { const on = !offWord(t); return { label: `Turn **automatic task collection ${on ? "on" : "off"}**. ${on ? "Barry sends a task when it needs context." : "Tasks are sent by hand only."}`, run: () => { T.setAuto(on); return `Automatic task collection ${on ? "on" : "off"}`; } }; }
    if (T && /\b(run|send|start)\b/.test(t) && /suggest/.test(t)) { const sg = T.suggestions(), i = ordinal(t); const x = i != null ? sg[i] : sg.find((y) => y.title.toLowerCase().split(/\W+/).filter((w) => w.length > 4).some((w) => t.includes(w))); if (!x) return { info: "I couldn't tell which suggestion. Say \"run the first suggestion\", or open Tasks." }; return { label: `Run **${x.title}**: ${x.kind.toLowerCase()} for ${ppl(x.people || 0)} in ${x.team}, sent through the Barry app.`, run: () => { const r = T.runSuggestion(x.i); return r ? `${r.id} sent to ${r.to}` : "That suggestion has already been sent"; } }; }
    return null;
  }
  function actionAnswer(act) {
    if (act.refuse) return { src: "what I'm allowed to change", steps: ["Checked whether chat can make this change"], blocks: [{ p: act.refuse }, ...(act.cta ? [{ cta: act.cta }] : [])], follow: ["What can you do?"] };
    if (act.info) return { src: "your workspace", steps: ["Checked the current setting"], blocks: [{ p: act.info }, ...(act.cta ? [{ cta: act.cta }] : [])], follow: ["What can you do?"] };
    const id = `a${++aid}`; pending[id] = act;
    return { src: "your workspace", steps: ["Worked out the change", "Checked who can make it"], blocks: [{ p: `I'll make this change: ${act.label}` }, { confirm: id }, { note: "It's written to the audit log as made via Barry Ember." }], follow: [] };
  }
  function answer(q) {
    const t = q.toLowerCase().trim();
    if (/^(help|what can you (do|change|answer)|what can i ask)/.test(t)) return ANS.help();
    if (openDoc && openDoc.kind === "report" && /\b(stand(s)? out|standout|summar|explain|leader|takeaway|insight|notice|top|highest|lowest|biggest|most|least|this report|the report)/.test(t)) return ANS.onReport(t);
    const act = actionFor(t, q); if (act) return actionAnswer(act);
    const nav = navFor(t); if (nav) { setTimeout(() => { location.hash = nav[1]; }, 900); return { src: "the dashboard", steps: [`Found ${nav[2]}`], blocks: [{ p: `Opening **${nav[2]}**.` }], follow: ctxFor().sugs.slice(0, 2).map((x) => x[1]) }; }
    if (/\b(graph|chart|plot|visuali[sz]e|diagram)/.test(t)) return ANS.chart(t);
    if (/\b(document|docx|word doc|memo|spreadsheet|excel|xlsx|sheet)\b|write (me )?(a|an|the) /.test(t)) return ANS.doc(t);
    const def = W && W.REPORTS.find((r) => t.includes(r.name.toLowerCase()) && (!r.partner || !A.isClient()));
    if (def) return ANS.report(def);
    const DATA = [
      ["billing", /\b(billing|our plan|the plan|which plan|what plan|invoices?|bill|costs?|price|pricing|paying|pay for|extra usage|budget|max seats?|subscription|at their limit)\b|how much (do|does|are|will) (we|they|i|it) (pay|cost)|what (are|do) we pay/],
      ["tasks", /\btasks?\b|suggest(ion|ed)|interview|document request|automatic (task )?collection|waiting on people/],
      ["rollout", /deploy|rollout|not installed|isn'?t (deployed|installed)|aren'?t (deployed|installed)|versions?|who is live|who'?s live|monitoring now/],
      ["groups", /\bgroups?\b|\bdepartments?\b/],
      ["audit", /\baudit\b|\blog\b|who changed|recent changes to settings/],
      ["knowledge", /knowledge|playbook|glossary|what does barry (still )?(need|know)/],
      ["processes", /which processes|processes|process map|workflows?|mapped/],
      ["agents", /\bagents?\b.*(status|score|live|built|at work)|which agents|simulation|environments?/],
      ["mcp", /\bmcp\b|api key|connector|integration/],
      ["settings", /settings|invite link|portal|sso|sign-?in|default tier|onboarding|set ?up/]
    ];
    const dh = DATA.find(([k, re]) => re.test(t) && (k !== "billing" || !/\b(seat|licen)s? (unused|free)/.test(t)));
    if (dh) return ANS[dh[0]](t);
    const R = [
      ["clients", /client|portfolio|workspaces|across|msp|revenue|margin/, () => !A.isClient()],
      ["leader", /summary|leadership|board|exec|brief|overview|update for|tl;?dr/],
      ["grade", /grade|policy|rule|raise|improve|complian|posture/],
      ["risk", /most at risk|riskiest|who is (at )?risk|which (people|person|employees)|who.*(alert|risk)/],
      ["tools", /\btools?\b|chatgpt|claude|copilot|gemini|cursor|unapproved|shadow|extension/],
      ["secfeed", /security|feed|alert|threat|what happened|incident|shield|phish|what matters/],
      ["members", /member|invite|tier|role|admin|access|who can|group|seat|licen|pending|unused|guest/],
      ["coverage", /monitor|coverage|update|paused|laptop|install|collect|issue/],
      ["table", /export|table|csv|list (every|all)|everyone/],
      ["automation", /ai could|automat|potential|take first|agent|hours back|save time|process|quick win|ai take/],
      ["time", /hours|time|where.*(go|week)|team|department|workload|busiest|focus/]
    ];
    const hit = R.find(([, re, ok]) => re.test(t) && (!ok || ok()));
    if (!hit) return ANS.fallback(q);
    if (hit[0] === "clients" && !isAll() && !/client|portfolio|workspaces|msp|revenue|margin/.test(t)) return ANS.secfeed();
    return ANS[hit[0]](t);
  }

  /* ── Rendering ─────────────────────────────────────── */
  const tables = {}; let tid = 0;
  const cellOf = (r, c) => esc(typeof r[c.k] === "number" ? r[c.k].toLocaleString("en-GB") : r[c.k]);
  const tableHTML = (T, all) => `<div class="ep-table"><table><thead><tr>${T.cols.map((c) => `<th class="${c.n ? "r" : ""}">${esc(c.l)}</th>`).join("")}</tr></thead><tbody>${T.rows.map((r, i) => `<tr${!all && i >= 8 ? ' class="more" hidden' : ""}>${T.cols.map((c) => `<td class="${c.n ? "r" : ""}">${cellOf(r, c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const FT = { doc: ["DOC", "Word document"], sheet: ["XLS", "Spreadsheet"], chart: ["CHART", "Chart"], report: ["REPORT", "Report"] };
  function blockHTML(b) {
    if (b.confirm) return `<div class="ep-confirm" data-a="${b.confirm}"><button class="btn btn-sm btn-primary" data-ep="act-do" data-a="${b.confirm}">${icon("check", 13)} Do it</button><button class="btn btn-sm" data-ep="act-no" data-a="${b.confirm}">Cancel</button></div>`;
    if (b.chart) {
      const C = b.chart, json = esc(JSON.stringify(C));
      return `<div class="ep-chart"><div class="ep-chart-h"><b>${esc(C.title)}</b><small>${esc(C.sub)}</small></div>
        <div class="ep-chart-box" style="height:${chartHeight(C)}px"><canvas data-chart="${json}" role="img" aria-label="${esc(C.title)}"></canvas></div>
        <div class="ep-tacts"><button class="btn btn-sm" data-ep="open-chart" data-chart="${json}">${icon("arrow", 13)} Open in split view</button><button class="btn btn-sm" data-ep="csv-chart" data-chart="${json}">${icon("download", 13)} Export CSV</button></div></div>`;
    }
    if (b.file) {
      const F = b.file, id = `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, c = chat();
      (c.files = c.files || {})[id] = F; persist();
      const meta = F.kind === "sheet" ? `${FT.sheet[1]} · ${plural(F.table.rows.length, "row")}` : `${FT.doc[1]} · ${F.date}`;
      return `<div class="ep-file" data-ep="open-file" data-f="${id}" role="button" tabindex="0"><span class="ep-ft ${F.kind}">${FT[F.kind][0]}</span><span class="ep-file-t"><b>${esc(F.name)}</b><small>${esc(meta)}</small></span>
        <button class="btn btn-sm" data-ep="dl-file" data-f="${id}">${icon("download", 13)} Download</button></div>`;
    }
    if (b.p) return `<p>${md(b.p)}</p>`;
    if (b.h) return `<h4>${esc(b.h)}</h4>`;
    if (b.ul) return `<ul>${b.ul.map((x) => `<li>${md(x)}</li>`).join("")}</ul>`;
    if (b.ol) return `<ol>${b.ol.map((x) => `<li>${md(x)}</li>`).join("")}</ol>`;
    if (b.note) return `<p class="ep-fine">${md(b.note)}</p>`;
    if (b.bars) { const max = Math.max(1, ...b.bars.map((x) => +x[1] || 0)); return `<ul class="ep-bars">${b.bars.map(([l, v, d]) => `<li><span title="${esc(l)}">${esc(l)}</span><i><b style="width:${((+v || 0) / max) * 100}%"></b></i><em>${esc(d)}</em></li>`).join("")}</ul>`; }
    if (b.cta) return `<div class="ep-cta">${b.cta.map(([l, h]) => (h.startsWith("ws:") ? `<button class="btn btn-sm" data-ep="ws" data-id="${esc(h.slice(3))}">${esc(l)} ${icon("arrow", 13)}</button>` : `<a class="btn btn-sm" href="${h}">${esc(l)} ${icon("arrow", 13)}</a>`)).join("")}</div>`;
    if (b.table) {
      const id = `t${++tid}`, T = b.table; tables[id] = T;
      const acts = `<div class="ep-tacts"><button class="btn btn-sm" data-ep="sheet" data-t="${id}">${icon("arrow", 13)} Open as spreadsheet</button><button class="btn btn-sm" data-ep="csv" data-t="${id}">${icon("download", 13)} Export CSV</button>${W && !T.noSave ? `<button class="btn btn-sm" data-ep="save" data-t="${id}">${icon("doc", 13)} Save as report</button>` : ""}</div>`;
      if (T.hidden) return acts;
      const cell = (r, c) => esc(typeof r[c.k] === "number" ? r[c.k].toLocaleString("en-GB") : r[c.k]);
      return `<div class="ep-table"><table><thead><tr>${T.cols.map((c) => `<th class="${c.n ? "r" : ""}">${esc(c.l)}</th>`).join("")}</tr></thead><tbody>${T.rows.map((r, i) => `<tr${i >= 8 ? ' class="more" hidden' : ""}>${T.cols.map((c) => `<td class="${c.n ? "r" : ""}">${cell(r, c)}</td>`).join("")}</tr>`).join("")}</tbody></table>
        ${T.rows.length > 8 ? `<button class="ep-more" data-ep="more">Show all ${T.rows.length} rows</button>` : ""}</div>${acts}`;
    }
    return "";
  }

  /* ── Conversation store ────────────────────────────── */
  const KEY = "barry.ember.v1";
  const all = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  const chat = () => all[wsKey()] || (all[wsKey()] = { title: "", turns: [] });
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* private mode */ } };

  /* ── DOM ───────────────────────────────────────────── */
  const sendIco = `<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 16V4M5 9l5-5 5 5"/></svg>`;
  const spark = `<svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 2.5l1.6 4.4 4.4 1.6-4.4 1.6L10 14.5l-1.6-4.4L4 8.5l4.4-1.6zM15.5 12.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>`;
  const pencil = `<svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4.5l3 3L7 16H4v-3z"/></svg>`;
  document.body.insertAdjacentHTML("beforeend", `
    <div class="ember-dock" id="ember-dock">
      <div class="ed-sugs" id="ed-sugs" role="list" aria-label="Suggested questions"></div>
      <form class="ed-box" id="ed-form" autocomplete="off">
        <span class="ed-ai" aria-hidden="true"><span class="barry-orb" data-orb data-orb-state="live"></span></span>
        <textarea id="ed-in" rows="1" aria-label="Ask ${MODEL}"></textarea>
        <div class="ed-row"><div class="ed-src" id="ed-src"></div><button class="ed-send" type="submit" aria-label="Send">${sendIco}</button></div>
      </form>
      <div class="ed-foot" id="ed-foot">Powered by <b>${curModel().n}</b> · <kbd>⌘J</kbd></div>
    </div>
    <aside class="ember-panel" id="ember-panel" aria-label="${MODEL}" hidden>
      <header class="ep-head"><span class="ep-badge" aria-hidden="true"><span class="barry-orb" data-orb data-orb-state="live"></span></span><span class="ep-title" id="ep-title"></span>
        <button class="ep-ic" data-ep="rename" title="Rename" aria-label="Rename chat">${pencil}</button>
        <button class="ep-ic" data-ep="new" title="New chat" aria-label="New chat">${icon("plus", 15)}</button>
        <button class="ep-ic" data-ep="close" title="Close" aria-label="Close chat">${icon("x", 15)}</button></header>
      <div class="ep-body" id="ep-body" aria-live="polite"></div>
      <form class="ep-form" id="ep-form" autocomplete="off">
        <textarea id="ep-in" rows="1" placeholder="Ask a follow-up…" aria-label="Ask a follow-up"></textarea>
        <div class="ed-row">${window.BARRY_LOGO && window.BARRY_LOGO.url() ? `<span class="ep-co" title="${esc(D.org.name)}"><img src="${window.BARRY_LOGO.url()}" alt="${esc(D.org.name)} logo"></span>` : ""}<div class="ed-src" id="ep-src"></div><button type="button" class="ep-model" data-ember-model aria-haspopup="menu" title="Change model"><span class="mdl-n">${modelLabel()}</span>${icon("down", 13)}</button><button class="ed-send" type="submit" aria-label="Send">${sendIco}</button></div>
      </form>
      <div class="ep-note" id="ep-note"></div>
    </aside>`);
  const dock = $("#ember-dock"), panel = $("#ember-panel"), edIn = $("#ed-in"), epIn = $("#ep-in"), body = $("#ep-body");
  document.body.classList.add("has-ember");
  /* ── Split view: a document, spreadsheet or chart opens on the right of the chat ── */
  document.body.insertAdjacentHTML("beforeend", `<section class="ember-doc" id="ember-doc" aria-label="Document" hidden>
      <div class="edc-resize" data-edc-resize title="Drag to resize"></div>
      <header class="edc-head"><span class="ep-ft" id="edc-ft"></span><div class="edc-t"><b id="edc-name"></b><small id="edc-meta"></small></div>
        <div class="edc-seg" id="edc-seg"></div>
        <button class="btn btn-sm" data-ep="edc-dl">${icon("download", 13)} Download</button>
        <button class="ep-ic" data-ep="edc-close" title="Close" aria-label="Close document">${icon("x", 15)}</button></header>
      <div class="edc-body" id="edc-body"></div>
    </section>`);
  const docEl = $("#ember-doc");
  let openDoc = null; // { kind, name, ... , id? }
  const colName = (i) => { let r = "", n = i + 1; while (n > 0) { const m = (n - 1) % 26; r = String.fromCharCode(65 + m) + r; n = Math.floor((n - 1) / 26); } return r; };
  function sheetHTML(T) {
    const rows = [T.cols.map((c) => c.l), ...T.rows.map((r) => T.cols.map((c) => r[c.k]))];
    return `<div class="edc-sheet"><table><thead><tr><th class="rn"></th>${T.cols.map((_, i) => `<th>${colName(i)}</th>`).join("")}</tr></thead><tbody>
      ${rows.map((r, ri) => `<tr class="${ri ? "" : "hdr"}"><th class="rn">${ri + 1}</th>${r.map((v, ci) => `<td class="${ri && typeof v === "number" ? "num" : ""}">${esc(typeof v === "number" ? v.toLocaleString("en-GB") : v == null ? "" : v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  function renderDoc() {
    const F = openDoc; if (!F) return;
    $("#edc-ft").className = `ep-ft ${F.kind}`; $("#edc-ft").textContent = FT[F.kind][0];
    $("#edc-name").textContent = F.name;
    $("#edc-meta").textContent = F.kind === "report" ? `${F.scope} · last full week · ${plural(F.out.rows.length, "row")}` : F.kind === "sheet" ? `${FT.sheet[1]} · ${plural(F.table.rows.length, "row")} · ${plural(F.table.cols.length, "column")}` : F.kind === "chart" ? `${FT.chart[1]} · ${F.spec.sub}` : `${FT.doc[1]} · ${F.date}`;
    $("#edc-seg").innerHTML = F.kind === "chart" ? `<div class="edc-tabs"><button class="${F.view !== "table" ? "on" : ""}" data-ep="edc-view" data-v="chart">Chart</button><button class="${F.view === "table" ? "on" : ""}" data-ep="edc-view" data-v="table">Table</button></div>` : "";
    if (F.kind === "report") $("#edc-seg").innerHTML = F.canSave ? `<button class="btn btn-sm" data-wa="rep-save" data-key="${esc(F.key)}">${icon("clock", 13)} Save and schedule</button>` : "";
    const b = $("#edc-body");
    if (F.kind === "report") b.innerHTML = reportHTML(F);
    else if (F.kind === "sheet") b.innerHTML = sheetHTML(F.table);
    else if (F.kind === "chart") b.innerHTML = `<div class="edc-chart">${F.view === "table" ? tableHTML(specTable(F.spec), true) : `<div class="ep-chart-h"><b>${esc(F.spec.title)}</b><small>${esc(F.spec.sub)}</small></div><div class="ep-chart-box big"><canvas data-chart="${esc(JSON.stringify(F.spec))}" role="img" aria-label="${esc(F.spec.title)}"></canvas></div>${tableHTML(specTable(F.spec), true)}`}</div>`;
    else b.innerHTML = `<div class="edc-page"><article class="edc-paper" contenteditable="true" spellcheck="true" aria-label="Document text"><h1>${esc(F.title)}</h1><p class="edc-date">${esc(F.date)} · ${esc(MODEL)}</p>${F.blocks.map((x) => x.chart ? `<div class="ep-chart-box" style="height:${chartHeight(x.chart)}px"><canvas data-chart="${esc(JSON.stringify(x.chart))}" role="img" aria-label="${esc(x.chart.title)}"></canvas></div>` : blockHTML(x)).join("")}</article></div>`;
    hydrate(b); b.scrollTop = 0;
    $$(".ep-file").forEach((c) => c.classList.toggle("open", !!F.id && c.dataset.f === F.id));
  }
  function showDoc(F) {
    if (!F) return;
    openDoc = F; docEl.hidden = false; document.body.classList.add("ember-split"); renderDoc();
  }
  function openFile(id) { const F = (chat().files || {})[id]; if (!F) { A.toast("Ask again to open this file. Files from an earlier chat aren't kept"); return; } showDoc(Object.assign({ id }, F)); }
  /* ── Reports run in the chat ─────────────────────────
     Running a report (Reports page, a link, or a saved report) opens a chat of its own: the chat on the left,
     the report beside it on the right, inside the main chat window. Questions about it are answered from it. */
  const repBars = (out) => (out.chartItems || (out.chart ? out.rows.map((r) => [r[out.chart[0]], r[out.chart[1]], `${(+r[out.chart[1]]).toLocaleString("en-GB")}${out.chart[2]}`]) : [])).slice(0, 10);
  function reportHTML(F) {
    const bars = repBars(F.out);
    return `<div class="edc-report"><p class="edc-rep-d">${esc(F.d)}</p>
      ${bars.length ? `<section class="edc-rep-card"><span class="edc-rep-k">At a glance</span>${blockHTML({ bars })}</section>` : ""}
      <section class="edc-rep-card flush">${F.out.rows.length ? tableHTML({ name: F.name, cols: F.out.cols, rows: F.out.rows }, true) : `<p class="edc-rep-empty">No rows for ${esc(F.scope)}.</p>`}</section>
      <p class="edc-rep-fine">${plural(F.out.rows.length, "row")}. Exports are logged in Settings › Security and sign-in.</p></div>`;
  }
  async function openReport(key, savedId) {
    if (!W || busy) return;
    const sv = savedId && W.ws().saved.find((x) => x.id === savedId);
    const def = sv && sv.snapshot ? { key: "ember", name: sv.name, d: "Saved from a Barry Ember answer.", ic: "spark" } : (W.REPORTS || []).find((r) => r.key === key);
    if (!def) { A.toast("That report isn't available"); return; }
    if (def.prod && !has(def.prod)) { A.toast(`${def.name} needs Barry ${W.PROD[def.prod]}`); return; }
    const scope = isAll() ? "all clients" : orgName(), out = sv && sv.snapshot ? sv.snapshot : W.runReport(def.key, isAll() ? "all" : "ws");
    fresh(); T = null; B = null;
    const F = { kind: "report", name: def.name, d: def.d, key: def.key, scope: isAll() ? "All clients" : orgName(), out, canSave: !sv && def.key !== "ember" && !isAll() };
    showDoc(F);
    const bars = repBars(out), top = bars.slice().sort((x, y) => (+y[1] || 0) - (+x[1] || 0))[0];
    await say("", `<p>Here's <b>${esc(def.name)}</b> for <b>${esc(scope)}</b>, last full week: ${plural(out.rows.length, "row")}. It's open on the right.</p>
      ${top ? `<p>Top: <b>${esc(String(top[0]))}</b>, ${esc(String(top[2]))}.</p>` : ""}
      <p>Ask me anything about it, or start here:</p>
      <div class="ep-follow">${["What stands out in this report?", "Summarise it for leadership"].map((f) => `<button class="ed-sug" data-ember-ask="${esc(f)}">${icon("arrow", 13)}${esc(f)}</button>`).join("")}</div>`, def.name);
  }
  // A question about the open report: the top rows and, for leadership, a short summary. Team-level, names hidden.
  ANS.onReport = (t) => {
    const F = openDoc, out = F.out, rows = out.rows, cols = out.cols, lab = cols[0] && cols[0].k;
    const k = out.chart ? out.chart[1] : (cols.find((c) => c.n) || {}).k, kl = k ? ((l) => (/^[A-Z][a-z]/.test(l) ? l.charAt(0).toLowerCase() + l.slice(1) : l))((cols.find((c) => c.k === k) || {}).l || "") : "", unit = out.chart ? out.chart[2] : "";
    const v = (r) => `${(+r[k] || 0).toLocaleString("en-GB")}${unit}`;
    const ranked = k ? rows.slice().sort((a, b) => (/lowest|least/.test(t) ? (+a[k] || 0) - (+b[k] || 0) : (+b[k] || 0) - (+a[k] || 0))) : rows.slice();
    const top = ranked.slice(0, 3), total = k && unit !== "%" ? rows.reduce((s2, r) => s2 + (+r[k] || 0), 0) : null;
    if (!rows.length) return { src: "the open report", steps: [`Read ${F.name}`], blocks: [{ p: `**${F.name}** has no rows for ${F.scope}, so there's nothing to compare yet.` }], follow: [] };
    const lead = /leader|summar|brief|exec/.test(t);
    return { src: "the open report", steps: [`Read ${F.name}`, `Compared ${plural(rows.length, "row")}`],
      blocks: lead
        ? [{ p: `**${F.name}**, ${F.scope}, last full week:` }, { ul: [`${plural(rows.length, "row")} in the report.`, ...(k ? [`Highest ${kl}: **${top[0][lab]}** at ${v(top[0])}.`] : []), ...(total != null ? [`Total ${kl}: ${total.toLocaleString("en-GB")}${unit}.`] : []), ...(top[1] && k ? [`Next: ${top.slice(1).map((r) => `${r[lab]} (${v(r)})`).join(", ")}.`] : [])] }, { note: "Team-level figures only. Names stay hidden." }]
        : [{ p: `What stands out in **${F.name}**${k ? `, by ${kl}` : ""}:` }, { ol: top.map((r) => `**${r[lab]}**${k ? `: ${v(r)}` : ""}`) }, ...(total != null ? [{ p: `Across all ${plural(rows.length, "row")}: ${total.toLocaleString("en-GB")}${unit} in total.` }] : [])],
      follow: lead ? ["What stands out in this report?"] : ["Summarise it for leadership"] };
  };
  function closeDoc() { openDoc = null; docEl.hidden = true; document.body.classList.remove("ember-split"); $$(".ep-file.open").forEach((c) => c.classList.remove("open")); }
  function downloadDoc(F) {
    const save = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
    if (F.kind === "sheet") { download(F.table); return A.toast(`${F.table.name} downloaded as CSV`); }
    if (F.kind === "report") { download({ name: F.name, cols: F.out.cols, rows: F.out.rows }); return A.toast(`${F.name} downloaded as CSV`); }
    if (F.kind === "chart") { download(specTable(F.spec)); return A.toast(`${F.spec.title} downloaded as CSV`); }
    // A Word-readable file: the page as HTML (Word opens .doc files written this way). Edits made in the pane are kept.
    const paper = $(".edc-paper"), html = paper ? paper.innerHTML.replace(/<canvas[^>]*><\/canvas>/g, "") : "";
    save(new Blob([`<html><head><meta charset="utf-8"><title>${esc(F.title)}</title></head><body style="font-family:Calibri,Arial,sans-serif">${html}</body></html>`], { type: "application/msword" }), F.name.replace(/\.docx$/, ".doc"));
    A.toast(`${F.name.replace(/\.docx$/, ".doc")} downloaded`);
  }
  // Drag the pane's left edge to resize it.
  docEl.addEventListener("pointerdown", (ev) => {
    if (!ev.target.closest("[data-edc-resize]")) return;
    ev.preventDefault(); document.body.classList.add("edc-resizing");
    const move = (e) => { const w = Math.max(380, Math.min(window.innerWidth * 0.7, window.innerWidth - e.clientX)); document.documentElement.style.setProperty("--edc-w", w + "px"); };
    const up = () => { document.body.classList.remove("edc-resizing"); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  });


  const srcChips = () => ctxFor().src.map(([ic, l]) => { const on = srcOn[l] !== false; return `<button type="button" class="ed-chip${on ? " on" : ""}" data-ep="src" data-l="${esc(l)}" aria-pressed="${on}">${icon(ic, 13)}${esc(l)}</button>`; }).join("");
  function refreshContext() {
    const c = ctxFor();
    $("#ed-sugs").innerHTML = c.sugs.map(([ic, q]) => `<button type="button" class="ed-sug" role="listitem" data-ember-ask="${esc(q)}">${icon(ic, 14)}${esc(q)}</button>`).join("");
    $("#ed-src").innerHTML = srcChips(); $("#ep-src").innerHTML = srcChips();
    edIn.placeholder = dock.classList.contains("open") ? `Ask about ${orgName()}'s ${c.topic}, or "${c.sugs[0][1].toLowerCase().replace(/\?$/, "")}"…` : c.sugs[0][1];
    $("#ep-note").innerHTML = `Answers use ${esc(orgName())}'s data · ${esc(curModel().n)} · names stay hidden`;
    // A client can have Ember switched off in their portal settings.
    const off = A.isClient() && W && W.ws().portal && W.ws().portal.sections.ember === false;
    if (off && !panel.hidden) closePanel();
    dock.hidden = off || !panel.hidden;
  }
  const autosize = (ta) => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 160) + "px"; };
  function openDock() { if (dock.classList.contains("open")) return; dock.classList.add("open"); refreshContext(); }
  function closeDock() { if (edIn.value.trim()) return; dock.classList.remove("open"); refreshContext(); }
  function openPanel() { panel.hidden = false; document.body.classList.add("ember-open"); dock.hidden = true; dock.classList.remove("open"); renderTitle(); }
  function closePanel() { closeDoc(); panel.hidden = true; document.body.classList.remove("ember-open"); dock.hidden = false; refreshContext(); }
  const renderTitle = () => { $("#ep-title").textContent = chat().title || "New chat"; };
  function renderHistory() {
    body.innerHTML = chat().turns.map((t) => `<div class="ep-q">${esc(t.q)}</div><div class="ep-a">${t.html}</div>`).join("")
      || `<div class="ep-empty"><span class="barry-orb" data-orb data-orb-state="live"></span><b>Ask anything about ${esc(orgName())}</b><span>Ember answers from the same data as your dashboard.</span></div>`;
    hydrate(body); body.scrollTop = body.scrollHeight;
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
  // Follow new text only while you're at the bottom. Scroll up and it stops pulling you down;
  // scroll back to the bottom (or ask something new) and it follows again.
  let follow = true;
  const atBottom = () => body.scrollHeight - body.scrollTop - body.clientHeight < 48;
  const stick = () => { if (follow) body.scrollTop = body.scrollHeight; };
  body.addEventListener("scroll", () => { follow = atBottom(); }, { passive: true });
  body.addEventListener("wheel", (e) => { if (e.deltaY < 0) follow = false; }, { passive: true });
  let busy = false;

  // Everything the admin can see, as one snapshot for the hosted model. Pseudonyms, roles and teams only:
  // no names or emails of employees or admins go out.
  function adminContext() {
    const safe = (f) => { try { return f(); } catch { return null; } };
    const B = BB(), T = TK(), a = ADM(), R = window.BARRY_ROLLOUT;
    return {
      workspace: orgName(), view: A.isClient() ? "client" : "partner", page: A.page, products: W ? D.clients.filter((c) => c.id === W.dataWs()).map((c) => c.products)[0] : null,
      billing: safe(() => { const pl = B.planNow(), u = B.usage(); return { plan: pl.n, seats: pl.seats, monthlyEUR: pl.q.total, perSeatEUR: pl.q.perSeat, annual: pl.yearly, ownKeys: pl.byok, shield: pl.shield, rl: pl.rlOn ? pl.pkg : null, extraUsage: { on: pl.extra, capEUR: pl.cap, usedEUR: Math.round(u.extraUsed) }, voiceMinutes: { used: Math.round(u.minutes), included: u.freeMin === Infinity ? "unlimited" : u.freeMin }, simulationRuns: pl.rlOn ? { used: Math.round(u.runs), included: u.runsIncluded } : null, usageForecastEUR: Math.round(u.forecast) }; }),
      monitor: safe(() => ({ live: D.org.seatsLive, seats: D.org.seats, notDeployed: R ? R.notDeployed().length : null, latestVersion: R ? R.latest : null, sample: a ? a.monitorRows().rows.map((r) => ({ id: r.id, team: r.team, status: r.stl, version: r.ver || null })) : null })),
      blueprint: has("m") ? safe(() => ({ observedHours: D.blueprint.observed, aiCouldTakeHours: D.blueprint.ready, teams: D.blueprint.teams.map((x) => ({ team: x[0], hours: x[1] })) })) : null,
      processes: has("m") ? safe(() => D.processes.filter((p) => p.status === "analysed").map((p) => ({ name: p.name, team: p.team, runsPerWeek: p.runs, minutes: p.avg, aiPercent: p.auto, people: p.people }))) : null,
      security: has("s") ? safe(() => ({ openAlerts: openF().map((f) => ({ id: f.id, sev: f.sev, title: f.title, person: f.emp, team: (emp(f.emp) || {}).dept })), grade: grade()[0], tools: D.security.tools.map((x) => ({ name: x.name, status: x.status, users: x.users, sessions: x.sessions })) })) : null,
      people: safe(() => W.insightRows().map((r) => ({ id: r.e.id, team: r.team, tier: r.tier, monitor: r.status, hours: r.hours, aiPercent: r.potential, alerts: r.alerts }))),
      members: safe(() => { const ms = a.members(); return { total: ms.length, byTier: Object.fromEntries(Object.keys(W.TIER).map((k) => [k, ms.filter((m) => m.tier === k).length])), invitesPending: ms.filter((m) => m.status === "invited").length, maxSeats: ms.filter((m) => m.seat === "max").length }; }),
      groups: safe(() => a.groups().map((g) => ({ name: g.name, department: !!g.dept, members: g.members.length }))),
      tasks: safe(() => ({ automatic: T.auto(), open: T.list().filter((x) => x.status === "open").map((x) => ({ id: x.id, kind: x.kind, title: x.title, team: x.team, people: x.people })), done: T.list().filter((x) => x.status !== "open").length, suggestions: T.suggestions() })),
      knowledge: safe(() => ({ version: D.kb.live, areas: D.knowledge.map((k) => ({ name: k.name, count: k.count, state: k.state })) })),
      agents: has("r") ? safe(() => D.agents.map((x) => ({ name: x.name, status: x.status, score: x.score }))) : null,
      settings: safe(() => ({ inviteLink: a.link().on, defaultTier: a.defaultTier(), portal: { open: a.portal().on, sections: a.portal().sections } })),
      audit: safe(() => a.auditRows().slice(0, 10).map((e) => ({ when: e[0], what: e[2], category: e[3], severity: e[4] }))),
      reports: W ? W.REPORTS.map((r) => r.name) : null
    };
  }
  async function remote(q) {
    const url = window.BARRY_EMBER_ENDPOINT; if (!url) return null;
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q, model: { provider: curModel().p, id: curModel().id, effort: curModel().e ? mdl.effort : null }, workspace: orgName(), page: A.page, history: chat().turns.slice(-6).map((t) => t.q), context: adminContext() }) });
      if (!r.ok) return null; const j = await r.json(); if (!j || !j.answer) return null;
      return { src: "your workspace data", steps: [`Asked ${curModel().n}`], follow: [],
        blocks: String(j.answer).split(/\n{2,}/).map((p) => (/^\s*[-*] /.test(p) ? { ul: p.split(/\n/).map((x) => x.replace(/^\s*[-*]\s*/, "")).filter(Boolean) } : { p })) };
    } catch { return null; }
  }
  async function ask(q) {
    q = String(q || "").trim(); if (!q || busy) return;
    // "Create a task" and "build a report" start the step-by-step builders.
    // Any wording works: "can you help me start a task", "set up a task for Finance", "make me a report on alerts".
    if (/\b(start|create|make|build|set ?up|new|send( out)?|launch|draft|write|raise|add|kick off)\b[^.?!]{0,32}\btasks?\b/i.test(q) && !/\b(automatic|auto|collection|show|list|open tasks|chase|how many|status|suggest)/i.test(q)) { startTaskBuilder(q); return; }
    if (/\b(create|make|build|set ?up|new|draft|write|design|start|put together)\b[^.?!]{0,32}\breports?\b/i.test(q) && !/\b(run|schedule|export|show|list|delete|remove)\b/i.test(q)) { startBuilder(q); return; }
    busy = true; openPanel();
    const c = chat();
    if (!c.turns.length) { c.title = q.length > 60 ? q.slice(0, 57) + "…" : q; renderTitle(); body.innerHTML = ""; }
    body.insertAdjacentHTML("beforeend", `<div class="ep-q">${esc(q)}</div><div class="ep-a streaming"></div>`);
    const out = body.lastElementChild; follow = true; stick();
    const res = (await remote(q)) || answer(q);
    const lab = (ctxFor().src.find(([, l]) => srcOn[l] !== false) || [0, res.src])[1];
    out.innerHTML = `<div class="ep-status"><i class="barry-orb" data-orb data-orb-state="thinking"></i><span>Reviewing ${/^your /i.test(lab) ? esc(lab.toLowerCase()) : `your ${esc(lab.toLowerCase())}`}…</span></div><ul class="ep-steps"></ul>`;
    const st = $(".ep-steps", out);
    for (const s of res.steps) { await sleep(380); st.insertAdjacentHTML("beforeend", `<li>${icon("check", 12)}${esc(s)}</li>`); stick(); }
    await sleep(280);
    out.innerHTML = `<details class="ep-trace"><summary>Reviewed ${esc(res.src)} · ${plural(res.steps.length, "step")}</summary><ul>${res.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></details>`;
    for (const b of res.blocks) {
      const html = blockHTML(b); if (!html) continue;
      if ((b.p || b.ul || b.ol) && !reduce) { // type text out, then swap in the formatted block
        const el = document.createElement("div"); el.className = "ep-blk"; out.appendChild(el);
        const plain = html.replace(/<\/li>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
        for (let i = 0; i < plain.length; i += 5) { el.textContent = plain.slice(0, i); if (i % 40 === 0) stick(); await sleep(9); }
        el.innerHTML = html;
      } else { out.insertAdjacentHTML("beforeend", `<div class="ep-blk fade">${html}</div>`); hydrate(out); await sleep(110); }
      stick();
      // A new document or spreadsheet opens beside the chat, like the Barry app.
      if (b.file) { const card = $$(".ep-file", out).pop(); if (card) openFile(card.dataset.f); }
    }
    if (res.follow && res.follow.length) out.insertAdjacentHTML("beforeend", `<div class="ep-follow">${res.follow.map((f) => `<button class="ed-sug" data-ember-ask="${esc(f)}">${icon("arrow", 13)}${esc(f)}</button>`).join("")}</div>`);
    out.classList.remove("streaming"); stick();
    c.turns.push({ q, html: out.innerHTML }); c.turns = c.turns.slice(-20); persist();
    busy = false; epIn.focus();
  }
  function download(T) {
    const cell = (v) => { const s = String(v == null ? "" : v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const csv = [T.cols.map((c) => cell(c.l)), ...T.rows.map((r) => T.cols.map((c) => cell(r[c.k])))].map((r) => r.join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `${T.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ── Custom report builder ─────────────────────────────
     Three questions (what, grouped by, what to leave out), then a table you can save to Reports. */
  const avg = (k) => (rs) => Math.round((rs.reduce((a, r) => a + r[k], 0) / Math.max(1, rs.length)) * 10) / 10;
  const sum = (k) => (rs) => rs.reduce((a, r) => a + r[k], 0);
  const cnt = (rs) => rs.length;
  function sources() {
    const wsOpt = isAll() ? [["ws", "Workspace"]] : [], dss = () => (isAll() ? W.allIds().map(W.dataset) : [null]);
    return [
      { k: "people", l: "People and their week", ic: "people", ok: !!W, by: [["team", "Team"], ["tier", "Access tier"], ["status", "Monitor status"], ...wsOpt],
        flt: [["all", "Everyone"], ["issue", "Only people with a Monitor issue", (r) => r.status !== "Collecting"], ["alerts", "Only people with open alerts", (r) => r.alerts > 0]],
        rows: () => W.insightRows().map((r) => ({ team: r.team, tier: r.tier, status: r.status, ws: r.ws, hours: r.hours, focus: r.focus, potential: r.potential, alerts: r.alerts })),
        m: [{ k: "n", l: "People", f: cnt }, { k: "h", l: "Hours a week", f: avg("hours") }, { k: "fo", l: "Focus a day", f: avg("focus") }, { k: "p", l: "AI could take %", f: (rs) => Math.round(avg("potential")(rs)) }, { k: "a", l: "Open alerts", f: sum("alerts") }], chart: ["p", "%"] },
      { k: "alerts", l: "Shield alerts", ic: "shield", ok: has("s"), by: [["team", "Team"], ["sev", "Severity"], ["tool", "AI tool"], ...wsOpt],
        flt: [["all", "Every open alert"], ["high", "Only critical and high", (r) => /Critical|High/.test(r.sev)]],
        rows: () => dss().flatMap((ds) => { const E = ds ? ds.employees : D.employees; return (ds ? ds.findings : D.security.findings).filter((f) => f.state !== "resolved").map((f) => ({ team: (E.find((e) => e.id === f.emp) || {}).dept || "Other", sev: f.sev[0].toUpperCase() + f.sev.slice(1), tool: f.tool, ws: ds ? ds.client.name : D.org.name })); }),
        m: [{ k: "n", l: "Open alerts", f: cnt }], chart: ["n", ""] },
      { k: "tools", l: "AI tools in use", ic: "spark", ok: has("s") && !isAll(), by: [["tool", "Tool"], ["status", "Approval status"], ["account", "Sign-in"]],
        flt: [["all", "Every tool"], ["un", "Only unapproved or blocked", (r) => /Unapproved|Blocked/.test(r.status)]],
        rows: () => D.security.tools.map((t) => ({ tool: t.name, status: t.status[0].toUpperCase() + t.status.slice(1), account: t.account, users: t.users, sessions: t.sessions })),
        m: [{ k: "u", l: "People", f: sum("users") }, { k: "s", l: "Sessions a week", f: sum("sessions") }], chart: ["s", ""] },
      { k: "members", l: "Members and access", ic: "lock", ok: !!W, by: [["tier", "Access tier"], ["status", "Status"], ["type", "Member or guest"], ...wsOpt],
        flt: [["all", "Everyone"], ["inv", "Only pending invites", (r) => r.status === "Invited"]],
        rows: () => (isAll() ? W.allIds() : [W.dataWs()]).flatMap((id) => W.ws(id).members.map((m) => ({ tier: W.TIER[m.tier], status: m.status === "invited" ? "Invited" : "Active", type: m.guest ? "Guest" : "Member", ws: W.wsName(id) }))),
        m: [{ k: "n", l: "People", f: cnt }], chart: ["n", ""] }
    ].filter((x) => x.ok);
  }
  let B = null; // { step: "src" | "by" | "flt" | "done", src, by, flt, out, id }
  const chips = (kind, opts) => `<div class="eb-chips">${opts.map(([v, l, ic]) => `<button class="ed-sug" data-eb="${kind}" data-v="${esc(v)}">${ic ? icon(ic, 14) : ""}${esc(l)}</button>`).join("")}</div>`;
  async function say(q, html, title) {
    openPanel();
    const c = chat(); if (!c.turns.length) { c.title = title || "Custom report"; renderTitle(); body.innerHTML = ""; }
    if (q) body.insertAdjacentHTML("beforeend", `<div class="ep-q">${esc(q)}</div>`);
    body.insertAdjacentHTML("beforeend", `<div class="ep-a streaming"><div class="ep-status"><i class="barry-orb" data-orb data-orb-state="thinking"></i><span>Thinking…</span></div></div>`);
    const out = body.lastElementChild; follow = true; stick(); await sleep(450);
    out.innerHTML = html; out.classList.remove("streaming"); out.classList.add("eb-turn"); stick();
    c.turns.push({ q: q || "", html }); c.turns = c.turns.slice(-20); persist();
  }
  // The builders carry on in the chat that's open, under the person's own words.
  function startBuilder(q) {
    if (busy) return; T = null;
    B = { step: "src" };
    const src = sources();
    say(typeof q === "string" && q ? q : "Build a custom report", `<p>Let's build a report for <b>${esc(orgName())}</b>. I'll ask three quick questions. <b>What should it show?</b></p>${chips("src", src.map((x) => [x.k, x.l, x.ic]))}<p class="ep-fine">Or type what you need, for example "alerts by severity".</p>`);
  }
  const srcOf = () => sources().find((x) => x.k === B.src);
  function pick(kind, v, label) {
    if (!B) { A.toast("Start the report builder again from Reports"); return; }
    if (kind === "src") { B.src = v; B.step = "by"; const S = srcOf(); return say(label, `<p>Good, <b>${esc(S.l.toLowerCase())}</b>. <b>How should I group it?</b></p>${chips("by", S.by)}`); }
    if (kind === "by") { B.by = v; B.step = "flt"; const S = srcOf(); return say(label, `<p>Grouped by <b>${esc(label.toLowerCase())}</b>. <b>Anything to leave out?</b></p>${chips("flt", S.flt.map(([k, l]) => [k, l]))}`); }
    if (kind === "flt") { B.flt = v; return build(label); }
  }
  function build(q) {
    const S = srcOf(), byL = S.by.find((x) => x[0] === B.by)[1], F = S.flt.find((x) => x[0] === B.flt) || S.flt[0];
    const rows = S.rows().filter(F[2] || (() => true)), g = {};
    rows.forEach((r) => { const k = r[B.by] == null ? "Other" : r[B.by]; (g[k] = g[k] || []).push(r); });
    const outRows = Object.entries(g).map(([k, rs]) => Object.assign({ g: k }, ...S.m.map((m) => ({ [m.k]: m.f(rs) })))).sort((a, b) => b[S.chart[0]] - a[S.chart[0]] || b[S.m[0].k] - a[S.m[0].k]);
    const name = `${S.l} by ${byL.toLowerCase()}${F[0] === "all" ? "" : ` (${F[1].replace(/^Only /, "").toLowerCase()})`}`;
    B.out = { name, cols: [{ k: "g", l: byL }, ...S.m.map((m) => ({ k: m.k, l: m.l, n: 1 }))], rows: outRows }; B.step = "done";
    const ck = S.chart[0], top = outRows[0];
    const html = outRows.length
      ? [{ p: `Here is **${name}** for ${orgName()}: ${outRows.length} ${outRows.length === 1 ? "row" : "rows"} from ${rows.length} records.${top ? ` Highest: **${top.g}** with ${(+top[ck]).toLocaleString("en-GB")}${S.chart[1]} ${S.m.find((m) => m.k === ck).l.replace(/ %$/, "").replace(/^(?!AI)./, (c) => c.toLowerCase())}.` : ""}` },
          { bars: outRows.slice(0, 8).map((r) => [r.g, r[ck], `${(+r[ck]).toLocaleString("en-GB")}${S.chart[1]}`]) },
          { table: { name, cols: B.out.cols, rows: outRows, noSave: true } }].map(blockHTML).join("")
        + `<div class="eb-save"><button class="btn btn-primary btn-sm" data-eb="save">${icon("doc", 14)} Save report</button><button class="btn btn-sm" data-eb="regroup">Change grouping</button><button class="btn btn-sm btn-ghost" data-eb="restart">Start over</button></div>`
      : `<p>Nothing matches that filter right now, so the report would be empty.</p>${chips("flt", S.flt.map(([k, l]) => [k, l]))}`;
    return say(q, html);
  }
  function saveBuilt() {
    if (!B || !B.out) { A.toast("Build the report first"); return; }
    if (B.id) { A.toast("Already saved to Reports"); return; }
    B.id = W.saveReport(B.out.name, B.out.cols, B.out.rows);
    say("Save report", `<p>Saved to Reports as <b>${esc(B.out.name)}</b>. It's in <b>Saved and scheduled</b>.</p><p><b>Should I email it on a schedule?</b></p>${chips("sched", [["weekly", "Weekly to Leadership"], ["monthly", "Monthly to me"], ["none", "No, just keep it"]])}<div class="ep-cta"><a class="btn btn-sm" href="#/reports/saved/${B.id}">Open the report ${icon("arrow", 13)}</a></div>`);
    if (/^#\/reports\/?$/.test(location.hash)) window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
  function schedule(v, label) {
    if (!B || !B.id) { A.toast("Save the report first"); return; }
    if (v !== "none") W.scheduleReport(B.id, v === "weekly" ? "Weekly · Monday 08:00" : "Monthly · 1st", v === "weekly" ? "Leadership" : "Just me");
    say(label, v === "none" ? "<p>Done. It stays in Reports and you can schedule it there any time.</p>" : `<p>Done. <b>${esc(B.out.name)}</b> goes ${v === "weekly" ? "to Leadership every Monday at 08:00" : "to you on the 1st of each month"}, as a PDF with the CSV attached.</p>`);
    if (/^#\/reports\/?$/.test(location.hash)) window.dispatchEvent(new HashChangeEvent("hashchange"));
    B.step = "end";
  }
  /* ── Custom task: three quick questions, then a task ready to send (the full editor stays one click away) ── */
  let T = null; // { step: "kind" | "who" | "topic" | "ready" | "end", kind, team, topics, task, id }
  const TB = () => window.BARRY_TASKS && window.BARRY_TASKS.builder;
  const TKINDS = [["collect", "Upload a document", "upload"], ["ask", "Answer a few questions", "help"], ["call", "Talk it through with Barry", "agent"], ["pulse", "A monthly check-in", "clock"]];
  const tsay = (q, html) => say(q, html, "Custom task");
  function startTaskBuilder(q) {
    if (busy || !TB()) return;
    B = null; T = { step: "kind" };
    tsay(typeof q === "string" && q ? q : "Build a custom task", `<p>Let's set up a task for <b>${esc(orgName())}</b>. Three quick questions. <b>What should people do?</b></p>${chips("tk-kind", TKINDS.filter((k) => k[0] !== "call" || !window.BARRY_FEATURE || window.BARRY_FEATURE("calls")))}<p class="ep-fine">Or type what you want to find out, for example "how Finance handles invoices with no PO number".</p>`);
  }
  function askWho(q) {
    T.step = "who";
    tsay(q, `<p>${esc(TB().kindName(T.kind))}. <b>Who should get it?</b></p>${chips("tk-who", TB().teams().map((x) => [x.v, `${x.l} · about ${x.n}`, "people"]))}<p class="ep-fine">They get a notification and the task in the Barry app.</p>`);
  }
  function askTopic(q) {
    T.step = "topic"; T.topics = TB().topics(T.team, T.kind);
    tsay(q, `<p><b>${esc(T.team)}</b>. <b>What should Barry find out?</b> These come from what Barry Monitor saw.</p>${chips("tk-topic", T.topics.map((x, i) => [String(i), x.l]))}<p class="ep-fine">Or type it in your own words.</p>`);
  }
  function readyTask(q, topic) {
    const t = (T.task = TB().make(T.kind, T.team, topic)); T.step = "ready";
    const tone = TB().toneOf(t);
    tsay(q, `<p>Here's the task. It goes to <b>${esc(T.team)}</b> (about ${t.people} people) in the Barry app, due in 5 days.</p>
      <div class="eb-task"><span class="barry-orb" data-orb data-orb-tone="${tone}"></span><div><b>${esc(t.title)}</b><small>${esc(TB().kindName(T.kind))}${t.cadence ? ` · repeats ${esc(t.cadence)}` : ""} · ${esc(t.procName)}</small></div></div>
      ${t.doc ? `<p class="ep-fine">Asks each person to upload <b>${esc(t.doc)}</b>.</p>` : `<ol class="eb-tq">${(t.questions || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ol>`}
      <div class="eb-save"><button class="btn btn-primary btn-sm" data-eb="tk-send">${icon("arrow", 14)} Send the task</button><button class="btn btn-sm" data-eb="tk-edit">Edit in the full editor</button><button class="btn btn-sm btn-ghost" data-eb="tk-restart">Start over</button></div>`);
  }
  function sendTask() {
    if (!T || !T.task) { A.toast("Build the task first"); return; }
    if (T.id) { A.toast(`Already sent as ${T.id}`); return; }
    const t = TB().send(T.task); T.id = t.id; T.step = "end";
    tsay("Send the task", `<p>Sent. <b>${esc(T.team)}</b> has it in the Barry app now, as <b>${esc(t.id)}</b>. Answers go to the Knowledge Base, and I'll tell you when they come in.</p><div class="ep-cta"><a class="btn btn-sm" href="#/tasks/${t.id}">Open ${esc(t.id)} ${icon("arrow", 13)}</a></div>`);
    if (/^#\/tasks\/?$/.test(location.hash)) window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
  function taskPick(kind, v, label) {
    if (!T) { A.toast("Start the task builder again from Tasks"); return; }
    if (kind === "tk-kind") { T.kind = v; return askWho(label); }
    if (kind === "tk-who") { T.team = v; return askTopic(label); }
    if (kind === "tk-topic") { const tp = (T.topics || [])[+v]; if (tp) readyTask(label, tp); }
  }
  // Typed text while building a task: the kind and team from the words, anything else becomes the topic.
  function taskTyped(q) {
    if (!T || T.step === "end" || T.step === "ready") return false;
    const t = q.toLowerCase();
    if (T.step === "kind") {
      T.kind = /\b(month|week|pulse|check-in|regular)/.test(t) ? "pulse" : /\b(upload|collect|document|form|checklist|file|template)/.test(t) ? "collect" : /\b(call|talk|walk me|explain)/.test(t) && (!window.BARRY_FEATURE || window.BARRY_FEATURE("calls")) ? "call" : "ask";
      const team = TB().teams().find((x) => t.includes(x.v.toLowerCase()));
      if (team && q.length > 25) { T.team = team.v; readyTask(q, { l: q.replace(/[.?!]+$/, "") }); return true; }
      if (team) { T.team = team.v; askTopic(q); return true; }
      T.typed = q; askWho(q); return true;
    }
    if (T.step === "who") { const team = TB().teams().find((x) => t.includes(x.v.toLowerCase())); if (!team) return false; T.team = team.v; if (T.typed) readyTask(q, { l: T.typed.replace(/[.?!]+$/, "") }); else askTopic(q); return true; }
    if (T.step === "topic") { readyTask(q, { l: q.replace(/[.?!]+$/, "") }); return true; }
    return false;
  }

  // Typed text while building: match it to the choices on offer, or hand it to the normal answers.
  function builderTyped(q) {
    if (taskTyped(q)) return true;
    if (!B || B.step === "end") return false;
    const t = q.toLowerCase(), S = B.src && srcOf();
    if (/^save\b/.test(t) && B.step === "done") { saveBuilt(); return true; }
    if (B.step === "src") {
      const hit = sources().find((x) => (x.k === "alerts" && /alert|risk|shield|security/.test(t)) || (x.k === "tools" && /tool|chatgpt|copilot|claude/.test(t)) || (x.k === "members" && /member|invite|tier|access|admin/.test(t)) || (x.k === "people" && /people|employee|hour|team|monitor|week|focus/.test(t)));
      if (!hit) return false;
      B.src = hit.k; const by = hit.by.find(([k, l]) => t.includes(l.toLowerCase()) || t.includes(k));
      if (by) { B.by = by[0]; B.step = "flt"; say(q, `<p><b>${esc(hit.l)}</b>, grouped by <b>${esc(by[1].toLowerCase())}</b>. <b>Anything to leave out?</b></p>${chips("flt", hit.flt.map(([k, l]) => [k, l]))}`); return true; }
      B.step = "by"; say(q, `<p>Good, <b>${esc(hit.l.toLowerCase())}</b>. <b>How should I group it?</b></p>${chips("by", hit.by)}`); return true;
    }
    if (B.step === "by") { const by = S.by.find(([k, l]) => t.includes(l.toLowerCase()) || t.includes(k)); if (!by) return false; B.by = by[0]; B.step = "flt"; say(q, `<p>Grouped by <b>${esc(by[1].toLowerCase())}</b>. <b>Anything to leave out?</b></p>${chips("flt", S.flt.map(([k, l]) => [k, l]))}`); return true; }
    if (B.step === "flt") { const f = S.flt.find(([k, l]) => t.includes(l.toLowerCase().replace(/^only /, ""))) || (/no|none|every|all|nothing/.test(t) ? S.flt[0] : null); if (!f) return false; B.flt = f[0]; build(q); return true; }
    return false;
  }

  /* ── Events ────────────────────────────────────────── */
  edIn.addEventListener("focus", openDock);
  edIn.addEventListener("input", () => autosize(edIn));
  epIn.addEventListener("input", () => autosize(epIn));
  const submit = (ta) => (ev) => { ev.preventDefault(); const q = ta.value; if (!q.trim()) return; ta.value = ""; autosize(ta); if (ta === edIn) { edIn.blur(); dock.classList.remove("open"); } if (!builderTyped(q.trim())) ask(q); };
  $("#ed-form").addEventListener("submit", submit(edIn));
  $("#ep-form").addEventListener("submit", submit(epIn));
  [edIn, epIn].forEach((ta) => ta.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); ta.form.requestSubmit(); } }));
  $("#ed-form").addEventListener("click", (ev) => { if (!ev.target.closest("button")) edIn.focus(); });
  document.addEventListener("click", (ev) => {
    if (dock.classList.contains("open") && !ev.target.closest("#ember-dock")) closeDock();
    if (ev.target.closest("[data-ember-build]")) { ev.preventDefault(); dock.classList.remove("open"); startBuilder(); return; }
    if (ev.target.closest("[data-ember-task]")) { ev.preventDefault(); dock.classList.remove("open"); startTaskBuilder(); return; }
    const eb = ev.target.closest("[data-eb]");
    if (eb) {
      const k = eb.dataset.eb, lab = eb.textContent.trim();
      if (/^tk-(kind|who|topic)$/.test(k)) taskPick(k, eb.dataset.v, lab);
      else if (k === "tk-send") sendTask();
      else if (k === "tk-edit") { if (T && T.task) { closePanel(); TB().edit(T.task); } }
      else if (k === "tk-restart") startTaskBuilder();
      else if (k === "save") saveBuilt();
      else if (k === "sched") schedule(eb.dataset.v, lab);
      else if (k === "restart") startBuilder();
      else if (k === "regroup") { if (B && B.src) { B.step = "by"; B.id = null; const S = srcOf(); say("Change grouping", `<p><b>How should I group it?</b></p>${chips("by", S.by)}`); } }
      else pick(k, eb.dataset.v, lab);
      return;
    }
    const askBtn = ev.target.closest("[data-ember-ask]");
    if (askBtn) { ev.preventDefault(); edIn.value = ""; dock.classList.remove("open"); ask(askBtn.dataset.emberAsk); return; }
    const el = ev.target.closest("[data-ep]"); if (!el) return;
    const k = el.dataset.ep;
    if (k === "close") closePanel();
    if (k === "new") { closeDoc(); B = null; T = null; all[wsKey()] = { title: "", turns: [] }; persist(); renderTitle(); renderHistory(); epIn.focus(); }
    if (k === "rename") { const t = $("#ep-title"); t.contentEditable = "true"; t.focus(); document.getSelection().selectAllChildren(t); }
    if (k === "src") { const l = el.dataset.l, on = srcOn[l] === false; srcOn[l] = on; $$("[data-ep='src']").forEach((b) => { if (b.dataset.l === l) { b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); } }); }
    if (k === "more") { $$("tr.more", el.parentElement).forEach((r) => { r.hidden = false; }); el.remove(); }
    if (k === "csv" || k === "save") {
      const T = tables[el.dataset.t]; if (!T) { A.toast("Ask again to export this table. Answers from an earlier visit are kept as text"); return; }
      if (k === "csv") { download(T); A.toast(`${T.name} exported`); }
      else if (W) { location.hash = W.saveSnapshot(T.name, T.cols, T.rows); A.toast(`Saved "${T.name}" to Reports`); }
    }
    if (k === "ws" && W) W.switchTo(el.dataset.id, "#/home");
    if (k === "open-file") { if (ev.target.closest("[data-ep='dl-file']")) return; openFile(el.dataset.f); }
    if (k === "dl-file") { ev.stopPropagation(); const F = (chat().files || {})[el.dataset.f]; if (!F) return A.toast("Ask again to download this file"); if (!openDoc || openDoc.id !== el.dataset.f) openFile(el.dataset.f); downloadDoc(openDoc); }
    if (k === "open-chart") { try { const C = JSON.parse(el.dataset.chart); showDoc({ kind: "chart", name: C.title, spec: C, view: "chart" }); } catch { /* bad spec */ } }
    if (k === "csv-chart") { try { const C = JSON.parse(el.dataset.chart); download(specTable(C)); A.toast(`${C.title} exported`); } catch { /* bad spec */ } }
    if (k === "sheet") { const T = tables[el.dataset.t]; if (!T) return A.toast("Ask again to open this table"); showDoc({ kind: "sheet", name: `${T.name}.xlsx`, table: T }); }
    if (k === "act-do" || k === "act-no") {
      const act = pending[el.dataset.a], box = el.closest(".ep-confirm"), ans = el.closest(".ep-a");
      if (!act) { A.toast("Ask again to make this change. Changes from an earlier visit aren't kept"); return; }
      delete pending[el.dataset.a];
      let msg = "Cancelled. Nothing changed.";
      if (k === "act-do") { try { msg = act.run() || "Done"; } catch (e) { msg = "That didn't work. Try it on the page instead."; } A.toast(msg); }
      if (box) box.outerHTML = `<p class="ep-done ${k === "act-do" ? "ok" : ""}">${icon(k === "act-do" ? "check" : "x", 13)} ${esc(msg)}</p>`;
      const all2 = $$(".ep-a", body), i = all2.indexOf(ans), c = chat(); if (ans && i >= 0 && c.turns[i]) { c.turns[i].html = ans.innerHTML; persist(); }
      if (k === "act-do") setTimeout(() => window.dispatchEvent(new HashChangeEvent("hashchange")), 50); // redraw the page with the change
      return;
    }
    if (k === "edc-close") closeDoc();
    if (k === "edc-dl" && openDoc) downloadDoc(openDoc);
    if (k === "edc-view" && openDoc) { openDoc.view = el.dataset.v; renderDoc(); }
  });
  document.addEventListener("keydown", (ev) => { const card = ev.target.closest && ev.target.closest(".ep-file"); if (card && (ev.key === "Enter" || ev.key === " ") && ev.target === card) { ev.preventDefault(); openFile(card.dataset.f); } });
  $("#ep-title").addEventListener("blur", (ev) => { ev.target.contentEditable = "false"; chat().title = ev.target.textContent.trim().slice(0, 80) || chat().title; persist(); renderTitle(); });
  $("#ep-title").addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); ev.target.blur(); } });
  document.addEventListener("keydown", (ev) => {
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "j") { ev.preventDefault(); if (!panel.hidden) epIn.focus(); else { openDock(); edIn.focus(); } }
    if (ev.key === "Escape") {
      if (dock.classList.contains("open")) { edIn.value = ""; edIn.blur(); closeDock(); }
      else if (openDoc && !docEl.contains(document.activeElement)) closeDoc();
      else if (!panel.hidden && panel.contains(document.activeElement)) closePanel();
    }
  });
  window.addEventListener("barry:route", refreshContext);
  renderTitle(); renderHistory(); refreshContext();
  // Start a new conversation, like the + button (Home's search box uses this). Does nothing mid-answer.
  function fresh() { if (busy) return false; B = null; T = null; all[wsKey()] = { title: "", turns: [] }; persist(); renderTitle(); renderHistory(); return true; }
  /* Model menu: opens from any [data-ember-model] button (the side panel, and the question box on Home). */
  let menu = null, more = false;
  const menuRows = (list) => list.map((m) => `<button type="button" class="mm-row${m.p === mdl.p && m.id === mdl.id ? " on" : ""}" role="menuitemradio" aria-checked="${m.p === mdl.p && m.id === mdl.id}" data-mm="${m.p}|${m.id}"><span class="mm-n">${esc(m.n)}${m.d ? `<small>${esc(m.d)}</small>` : ""}</span>${m.p === "barry" ? '<span class="mm-tag">Default</span>' : ""}${m.p === mdl.p && m.id === mdl.id ? icon("check", 14) : ""}</button>`).join("");
  function menuHTML() {
    const m = curModel();
    return `<div class="mm-h">Model</div>${menuRows(MODELS.filter((x) => x.f))}
      <button type="button" class="mm-row mm-more" data-mm="more" aria-expanded="${more}"><span class="mm-n">More models</span>${icon("down", 13)}</button>
      ${more ? `<div class="mm-extra">${menuRows(MODELS.filter((x) => !x.f))}</div>` : ""}
      ${m.e ? `<div class="mm-sep"></div><div class="mm-h">Effort</div><div class="mm-eff" role="radiogroup" aria-label="Effort">${EFFORTS.map(([k, l]) => `<button type="button" role="radio" aria-checked="${mdl.effort === k}" class="${mdl.effort === k ? "on" : ""}" data-mm-eff="${k}">${l}</button>`).join("")}</div>` : ""}
      <p class="mm-fine">Every model gets pseudonyms, roles and teams only. ${window.BARRY_EMBER_ENDPOINT ? "" : "In this demo answers are worked out in the browser; with the backend connected, questions go to the model you pick."}</p>`;
  }
  function placeMenu(anchor) {
    const r = anchor.getBoundingClientRect(), h = menu.offsetHeight, w = menu.offsetWidth;
    const up = r.top - h - 8 > 8 && (r.bottom + h + 8 > innerHeight || r.top > innerHeight / 2);
    menu.style.top = (up ? r.top - h - 8 : r.bottom + 8) + "px";
    menu.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + "px";
  }
  function openMenu(anchor) {
    if (!menu) { menu = document.createElement("div"); menu.className = "mm"; menu.setAttribute("role", "menu"); document.body.appendChild(menu); }
    menu.innerHTML = menuHTML(); menu.hidden = false; menu._a = anchor; placeMenu(anchor);
    $$("[data-ember-model]").forEach((b) => b.setAttribute("aria-expanded", String(b === anchor)));
  }
  const closeMenu = () => { if (menu) menu.hidden = true; $$("[data-ember-model]").forEach((b) => b.setAttribute("aria-expanded", "false")); };
  function setModel(next, quiet) {
    mdl = Object.assign({}, mdl, next); try { localStorage.setItem(MKEY, JSON.stringify(mdl)); } catch { /* private mode */ }
    $$("[data-ember-model] .mdl-n").forEach((n) => { n.innerHTML = modelLabel(); });
    const f = $("#ed-foot"); if (f) f.innerHTML = `Powered by <b>${esc(curModel().n)}</b> · <kbd>⌘J</kbd>`;
    refreshContext();
    if (!quiet) A.toast(`Ember now uses ${curModel().n}${curModel().e ? ` · ${effortName()} effort` : ""}`);
  }
  document.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-ember-model]");
    if (btn) { ev.preventDefault(); ev.stopPropagation(); if (menu && !menu.hidden && menu._a === btn) closeMenu(); else openMenu(btn); return; }
    if (!menu || menu.hidden) return;
    if (!menu.contains(ev.target)) { closeMenu(); return; }
    const row = ev.target.closest("[data-mm]"), eff = ev.target.closest("[data-mm-eff]");
    if (row && row.dataset.mm === "more") { more = !more; menu.innerHTML = menuHTML(); placeMenu(menu._a); return; }
    if (row) { const [p, id] = row.dataset.mm.split("|"); setModel({ p, id }); menu.innerHTML = menuHTML(); placeMenu(menu._a); if (!MODELS.find((m) => m.p === p && m.id === id).e) closeMenu(); return; }
    if (eff) { setModel({ effort: eff.dataset.mmEff }); menu.innerHTML = menuHTML(); placeMenu(menu._a); }
  }, true);
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && menu && !menu.hidden) { ev.stopImmediatePropagation(); closeMenu(); } }, true);
  window.addEventListener("resize", closeMenu); window.addEventListener("hashchange", closeMenu);
  $$("[data-ember-model] .mdl-n").forEach((n) => { n.innerHTML = modelLabel(); }); // Home may have drawn before Ember loaded

  window.BARRY_EMBER = { ask, report: openReport, open: openPanel, close: closePanel, build: startBuilder, buildTask: startTaskBuilder, fresh, modelLabel, model: () => ({ provider: curModel().p, id: curModel().id, name: curModel().n, effort: curModel().e ? mdl.effort : null }) };
})();
