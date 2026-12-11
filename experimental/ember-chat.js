/* Barry Ember 1.1 — the chat bar at the bottom of every dashboard page.
   Loaded after app.js. A pill sits at the bottom of each page; focusing it opens a composer with
   questions for that page. Sending opens a panel on the right with the answer.

   Answers are worked out from the dashboard's own data (window.BARRY, BARRY_WS, BARRY_APP), so every
   number matches the page. When the hosted Ember model is ready, set window.BARRY_EMBER_ENDPOINT to a
   URL that takes POST { question, workspace, page, history } and returns { answer: "markdown" }.
   If that call fails, the local answer is used instead. */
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
    settings: { sugs: [["lock", "Who has admin access?"], ["people", "Which invites are still pending?"], ["coins", "How many seats are unused?"], ["shield", "Review our security feed"]], src: [["lock", "Members and access"]], topic: "members and access" },
    partner: { sugs: [["flag", "Which client needs attention first?"], ["shield", "Open alerts across all clients"], ["coins", "Revenue by client"], ["doc", "Summary for leadership"]], src: [["branch", "All clients"], ["shield", "Shield alerts"]], topic: "clients" },
    home: { sugs: [["doc", "Summary for leadership"], ["shield", "Review our security feed"], ["clock", "Where does the week go?"], ["spark", "What can AI take first?"]], src: [["blueprint", "Workspace data"], ["shield", "Shield alerts"]], topic: "workspace" }
  };
  function ctxFor() {
    const p = A.page;
    if (isAll() || (p === "partner" && !A.isClient())) return CTX.partner;
    if (p === "security") return has("s") ? CTX.security : CTX.home;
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
  const clientMRR = (c) => c.seats * ((c.products.includes("m") ? D.pricing.monitor : 0) + (c.products.includes("s") ? D.pricing.shield : 0)) + (c.products.includes("r") ? (c.id === "acme" && A.liveAgents ? A.liveAgents() : c.agents) * D.pricing.agent : 0);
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
    const B = D.blueprint, ts = B.teams.slice().sort((a, b) => b[1] - a[1]), kind = (m) => B.kinds[m.indexOf(Math.max(...m))][1].toLowerCase();
    return { src: "your Blueprint", steps: [`Added up ${fmt(B.observed)} observed hours`, "Split each team's week by kind of work"],
      blocks: [{ p: `**${fmt(B.observed)} hours** of work observed last week. ${ts[0][0]} carries the most (${fmt(ts[0][1])} h), mostly ${kind(ts[0][2])}.` },
        { bars: ts.map((t) => [t[0], t[1], `${fmt(t[1])} h`]) },
        { table: { name: "Where the week goes", cols: [{ k: "t", l: "Team" }, { k: "h", l: "Hours", n: 1 }, ...B.kinds.map((k, i) => ({ k: "k" + i, l: `${k[1]} %`, n: 1 }))], rows: ts.map((t) => Object.assign({ t: t[0], h: t[1] }, ...t[2].map((v, i) => ({ ["k" + i]: v })))) } }],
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
      blocks: [{ p: `I can answer questions about ${orgName()}'s ${[has("m") && "teams and hours", has("s") && "Shield alerts and AI tools", "people, access and reports"].filter(Boolean).join(", ")}. I didn't find a direct match${q ? ` for "${q}"` : ""}. Try one of these:` }, { ul: s }],
      follow: s.slice(0, 3) };
  };
  function answer(q) {
    const t = q.toLowerCase();
    const def = W && W.REPORTS.find((r) => t.includes(r.name.toLowerCase()) && (!r.partner || !A.isClient()));
    if (def) return ANS.report(def);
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
  function blockHTML(b) {
    if (b.p) return `<p>${md(b.p)}</p>`;
    if (b.h) return `<h4>${esc(b.h)}</h4>`;
    if (b.ul) return `<ul>${b.ul.map((x) => `<li>${md(x)}</li>`).join("")}</ul>`;
    if (b.ol) return `<ol>${b.ol.map((x) => `<li>${md(x)}</li>`).join("")}</ol>`;
    if (b.note) return `<p class="ep-fine">${md(b.note)}</p>`;
    if (b.bars) { const max = Math.max(1, ...b.bars.map((x) => +x[1] || 0)); return `<ul class="ep-bars">${b.bars.map(([l, v, d]) => `<li><span title="${esc(l)}">${esc(l)}</span><i><b style="width:${((+v || 0) / max) * 100}%"></b></i><em>${esc(d)}</em></li>`).join("")}</ul>`; }
    if (b.cta) return `<div class="ep-cta">${b.cta.map(([l, h]) => (h.startsWith("ws:") ? `<button class="btn btn-sm" data-ep="ws" data-id="${esc(h.slice(3))}">${esc(l)} ${icon("arrow", 13)}</button>` : `<a class="btn btn-sm" href="${h}">${esc(l)} ${icon("arrow", 13)}</a>`)).join("")}</div>`;
    if (b.table) {
      const id = `t${++tid}`, T = b.table; tables[id] = T;
      const acts = `<div class="ep-tacts"><button class="btn btn-sm" data-ep="csv" data-t="${id}">${icon("download", 13)} Export CSV</button>${W && !T.noSave ? `<button class="btn btn-sm" data-ep="save" data-t="${id}">${icon("doc", 13)} Save as report</button>` : ""}</div>`;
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
      <div class="ed-foot">Powered by <b>${MODEL}</b> · <kbd>⌘J</kbd></div>
    </div>
    <aside class="ember-panel" id="ember-panel" aria-label="${MODEL}" hidden>
      <header class="ep-head"><span class="ep-badge" aria-hidden="true"><span class="barry-orb" data-orb data-orb-state="live"></span></span><span class="ep-title" id="ep-title"></span>
        <button class="ep-ic" data-ep="rename" title="Rename" aria-label="Rename chat">${pencil}</button>
        <button class="ep-ic" data-ep="new" title="New chat" aria-label="New chat">${icon("plus", 15)}</button>
        <button class="ep-ic" data-ep="close" title="Close" aria-label="Close chat">${icon("x", 15)}</button></header>
      <div class="ep-body" id="ep-body" aria-live="polite"></div>
      <form class="ep-form" id="ep-form" autocomplete="off">
        <textarea id="ep-in" rows="1" placeholder="Ask a follow-up…" aria-label="Ask a follow-up"></textarea>
        <div class="ed-row"><div class="ed-src" id="ep-src"></div><button class="ed-send" type="submit" aria-label="Send">${sendIco}</button></div>
      </form>
      <div class="ep-note" id="ep-note"></div>
    </aside>`);
  const dock = $("#ember-dock"), panel = $("#ember-panel"), edIn = $("#ed-in"), epIn = $("#ep-in"), body = $("#ep-body");
  document.body.classList.add("has-ember");

  const srcChips = () => ctxFor().src.map(([ic, l]) => { const on = srcOn[l] !== false; return `<button type="button" class="ed-chip${on ? " on" : ""}" data-ep="src" data-l="${esc(l)}" aria-pressed="${on}">${icon(ic, 13)}${esc(l)}</button>`; }).join("");
  function refreshContext() {
    const c = ctxFor();
    $("#ed-sugs").innerHTML = c.sugs.map(([ic, q]) => `<button type="button" class="ed-sug" role="listitem" data-ember-ask="${esc(q)}">${icon(ic, 14)}${esc(q)}</button>`).join("");
    $("#ed-src").innerHTML = srcChips(); $("#ep-src").innerHTML = srcChips();
    edIn.placeholder = dock.classList.contains("open") ? `Ask about ${orgName()}'s ${c.topic}, or "${c.sugs[0][1].toLowerCase().replace(/\?$/, "")}"…` : c.sugs[0][1];
    $("#ep-note").innerHTML = `Answers use ${esc(orgName())}'s data · Powered by <b>${MODEL}</b>`;
    // A client can have Ember switched off in their portal settings.
    const off = A.isClient() && W && W.ws().portal && W.ws().portal.sections.ember === false;
    if (off && !panel.hidden) closePanel();
    dock.hidden = off || !panel.hidden;
  }
  const autosize = (ta) => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 160) + "px"; };
  function openDock() { if (dock.classList.contains("open")) return; dock.classList.add("open"); refreshContext(); }
  function closeDock() { if (edIn.value.trim()) return; dock.classList.remove("open"); refreshContext(); }
  function openPanel() { panel.hidden = false; document.body.classList.add("ember-open"); dock.hidden = true; dock.classList.remove("open"); renderTitle(); }
  function closePanel() { panel.hidden = true; document.body.classList.remove("ember-open"); dock.hidden = false; refreshContext(); }
  const renderTitle = () => { $("#ep-title").textContent = chat().title || "New chat"; };
  function renderHistory() {
    body.innerHTML = chat().turns.map((t) => `<div class="ep-q">${esc(t.q)}</div><div class="ep-a">${t.html}</div>`).join("")
      || `<div class="ep-empty"><span class="barry-orb" data-orb data-orb-state="live"></span><b>Ask anything about ${esc(orgName())}</b><span>Ember answers from the same data as your dashboard.</span></div>`;
    body.scrollTop = body.scrollHeight;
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

  async function remote(q) {
    const url = window.BARRY_EMBER_ENDPOINT; if (!url) return null;
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q, workspace: orgName(), page: A.page, history: chat().turns.slice(-6).map((t) => t.q) }) });
      if (!r.ok) return null; const j = await r.json(); if (!j || !j.answer) return null;
      return { src: "your workspace data", steps: [`Asked ${MODEL}`], follow: [],
        blocks: String(j.answer).split(/\n{2,}/).map((p) => (/^\s*[-*] /.test(p) ? { ul: p.split(/\n/).map((x) => x.replace(/^\s*[-*]\s*/, "")).filter(Boolean) } : { p })) };
    } catch { return null; }
  }
  async function ask(q) {
    q = String(q || "").trim(); if (!q || busy) return;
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
      } else { out.insertAdjacentHTML("beforeend", `<div class="ep-blk fade">${html}</div>`); await sleep(110); }
      stick();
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
  function startBuilder() {
    if (busy) return; T = null;
    if (chat().turns.length) { all[wsKey()] = { title: "", turns: [] }; persist(); renderHistory(); }
    B = { step: "src" };
    const src = sources();
    say("Build a custom report", `<p>Let's build a report for <b>${esc(orgName())}</b>. I'll ask three quick questions. <b>What should it show?</b></p>${chips("src", src.map((x) => [x.k, x.l, x.ic]))}<p class="ep-fine">Or type what you need, for example "alerts by severity".</p>`);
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
  function startTaskBuilder() {
    if (busy || !TB()) return;
    if (chat().turns.length) { all[wsKey()] = { title: "", turns: [] }; persist(); renderHistory(); }
    B = null; T = { step: "kind" };
    tsay("Build a custom task", `<p>Let's set up a task for <b>${esc(orgName())}</b>. Three quick questions. <b>What should people do?</b></p>${chips("tk-kind", TKINDS.filter((k) => k[0] !== "call" || !window.BARRY_FEATURE || window.BARRY_FEATURE("calls")))}<p class="ep-fine">Or type what you want to find out, for example "how Finance handles invoices with no PO number".</p>`);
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
    if (k === "new") { B = null; T = null; all[wsKey()] = { title: "", turns: [] }; persist(); renderTitle(); renderHistory(); epIn.focus(); }
    if (k === "rename") { const t = $("#ep-title"); t.contentEditable = "true"; t.focus(); document.getSelection().selectAllChildren(t); }
    if (k === "src") { const l = el.dataset.l, on = srcOn[l] === false; srcOn[l] = on; $$("[data-ep='src']").forEach((b) => { if (b.dataset.l === l) { b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); } }); }
    if (k === "more") { $$("tr.more", el.parentElement).forEach((r) => { r.hidden = false; }); el.remove(); }
    if (k === "csv" || k === "save") {
      const T = tables[el.dataset.t]; if (!T) { A.toast("Ask again to export this table. Answers from an earlier visit are kept as text"); return; }
      if (k === "csv") { download(T); A.toast(`${T.name} exported`); }
      else if (W) { location.hash = W.saveSnapshot(T.name, T.cols, T.rows); A.toast(`Saved "${T.name}" to Reports`); }
    }
    if (k === "ws" && W) W.switchTo(el.dataset.id, "#/home");
  });
  $("#ep-title").addEventListener("blur", (ev) => { ev.target.contentEditable = "false"; chat().title = ev.target.textContent.trim().slice(0, 80) || chat().title; persist(); renderTitle(); });
  $("#ep-title").addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); ev.target.blur(); } });
  document.addEventListener("keydown", (ev) => {
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "j") { ev.preventDefault(); if (!panel.hidden) epIn.focus(); else { openDock(); edIn.focus(); } }
    if (ev.key === "Escape") {
      if (dock.classList.contains("open")) { edIn.value = ""; edIn.blur(); closeDock(); }
      else if (!panel.hidden && panel.contains(document.activeElement)) closePanel();
    }
  });
  window.addEventListener("barry:route", refreshContext);
  renderTitle(); renderHistory(); refreshContext();
  // Start a new conversation, like the + button (Home's search box uses this). Does nothing mid-answer.
  function fresh() { if (busy) return false; B = null; T = null; all[wsKey()] = { title: "", turns: [] }; persist(); renderTitle(); renderHistory(); return true; }
  window.BARRY_EMBER = { ask, open: openPanel, close: closePanel, build: startBuilder, buildTask: startTaskBuilder, fresh };
})();
