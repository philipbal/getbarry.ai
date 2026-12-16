/* Barry — Tasks: how Barry gets the context it can't see.
   When Process Intelligence needs more information it raises a task for the people who do the work:
   upload a document Barry Monitor saw being filled in, answer questions about a step, or explain how
   they handle a case. People get the task in the Barry app (Tasks tab, with a notification). Their
   answers go to the Knowledge Base, are mapped to the process in its knowledge map, and are used to
   build simulation tasks.
   Demo: tasks live in localStorage "barry.tasks.v1", shared with the Barry app when it is opened from
   the same server (apps/barry-desktop/web). Loaded before app.js; registers #/tasks. */
(() => {
  const D = window.BARRY;
  const { icon } = window.BARRY_ICONS;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let ctx = null;

  /* ── Store, shared with the Barry app ──────────────── */
  const KEY = "barry.tasks.v1";
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  let st = read();
  if (!st || !Array.isArray(st.tasks)) st = { tasks: [], seen: [], auto: true };
  { const have = new Set(st.tasks.map((t) => t.id).concat(st.removed || [])); st.tasks = JSON.parse(JSON.stringify((D.tasks || []).filter((t) => !have.has(t.id)))).concat(st.tasks); }
  // Fill in details added to the seeds since this browser last saved (who completed it, transcript, apps).
  (D.tasks || []).forEach((seed) => { const t = st.tasks.find((x) => x.id === seed.id); if (t && t !== seed && seed.answer && t.status === seed.status) t.answer = Object.assign({}, seed.answer, t.answer); });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* private mode */ } };
  const byId = (id) => st.tasks.find((t) => t.id === id);
  const openCount = () => st.tasks.filter((t) => t.status === "open").length;
  const nextId = () => `T-${Math.max(2000, ...st.tasks.map((t) => +t.id.slice(2) || 0)) + 1}`;
  const procOf = (id) => (D.processes || []).find((p) => p.id === id);
  const KIND = { upload: ["Upload a document", "upload"], question: ["Answer questions", "help"], context: ["Explain a step", "book"], call: ["Call with Barry", "agent"] };
  const whoTo = (t) => (t.audience && t.audience.length
    ? `${t.audience.map((a) => { const e = a.type === "person" && (D.employees || []).find((x) => x.id === a.name); return e ? (ctx && ctx.state.showNames ? e.name : e.id) : a.type === "group" ? `the ${a.name} group` : a.name; }).join(", ")}${t.audience.length > 1 || t.audience[0].type !== "person" ? ` (about ${t.people} ${t.people === 1 ? "person" : "people"})` : ""}`
    : `${t.people < 10 ? "under 10 people" : `${t.people} people`} in ${t.team}`);
  const bare = (name) => String(name).replace(/\.[a-z0-9]+$/i, "");

  // A finished task feeds the Knowledge Base and the process's knowledge map. Done once per task.
  function settle() {
    let changed = false;
    st.tasks.filter((t) => t.status === "done" && !t.result).forEach((t) => {
      const sim = (t.feeds || []).includes("Simulation"), ans = t.answer || {};
      t.result = t.kind === "call" ? `Call transcript added to knowledge base ${D.kb.draft} as context for ${t.procName}${sim ? ", turned into simulation checks" : ""}`
        : t.kind === "upload" ? `Added to knowledge base ${D.kb.draft}, mapped to ${t.procName}${sim ? ", ready for its simulation" : ""}`
        : `Added to knowledge base ${D.kb.draft} as context for ${t.procName}${sim ? ", turned into simulation checks" : ""}`;
      D.kb.changes.unshift(["new", t.kind === "upload" ? "Documents" : "Playbooks", t.kind === "upload" ? `${((ans.files || [])[0] || { name: t.doc }).name} uploaded for ${t.procName}` : `${t.kind === "call" ? "Call transcript" : "Answers"} about ${String(t.step).toLowerCase()} in ${t.procName}`, `Task ${t.id} · ${ans.emp || ans.by || "an employee"}${t.kind === "call" ? " · in Calls and transcripts" : ""}`, "just now"]);
      changed = true;
    });
    if (changed) save();
  }
  save(); settle();

  // Who is signed in: Elena (client view) or Sam (partner view). Every task raised from the dashboard is started by them.
  const me = () => { const u = ctx && ctx.isClient && ctx.isClient() ? D.clientUser : D.partnerUser; return { name: u.name, role: u.role, initials: u.initials }; };
  function raise(task) {
    const t = Object.assign({ id: nextId(), raised: "just now", raisedTs: Date.now(), due: "in 5 days", status: "open", source: "Process Intelligence", feeds: ["Knowledge Base", "Simulation"], startedBy: me() }, task);
    if (!t.tools) { const p = procOf(t.proc); t.tools = [...new Set([t.app, ...((p && p.km && p.km.systems) || [])].filter((x) => x && x !== "Internal KB"))].slice(0, 5); }
    st.tasks.unshift(t); save();
    ctx.toast(`Task sent to ${whoTo(t)} through the Barry app`);
    return t;
  }

  /* ── On process pages ──────────────────────────────── */
  // Documents Barry Monitor saw being filled in during this process.
  function docStatus(d) {
    if (d[5] === "kb") return ["kb", ctx.pill("live", "In knowledge base")];
    const t = (d[5] && byId(d[5])) || st.tasks.find((x) => x.kind === "upload" && x.doc === d[0]);
    if (!t) return ["none", ctx.pill("new", "Not in knowledge base")];
    if (t.status === "done") return ["done", ctx.pill("live", "Received"), t];
    return ["asked", ctx.pill("building", "Requested"), t];
  }
  function docsCard(p) {
    const ds = (D.docsSeen || {})[p.id] || [];
    if (!ds.length) return "";
    return `<section class="card tk-docs">
      <div class="tk-head"><span class="eyebrow">Documents seen being filled in</span><h3>What people open and fill in during ${esc(p.name)}</h3>
        <p class="muted">Barry Monitor reads file names in window titles, never what's inside. A document that isn't in the knowledge base is a gap: ask the people who use it to upload it, and it's mapped to this process.</p></div>
      <div class="tbl-scroll"><table class="table"><thead><tr><th>Document</th><th>Step</th><th class="right">Seen last week</th><th>Status</th><th class="right"></th></tr></thead><tbody>
      ${ds.map((d) => { const [k, pl, t] = docStatus(d); return `<tr>
        <td><div class="tk-doc"><span class="tk-file">${esc(d[0].split(".").pop().toUpperCase())}</span><span><b>${esc(d[0])}</b><small>${esc(d[1])}</small></span></div></td>
        <td class="muted">${esc(d[2])}</td><td class="right num">${d[3]}× <small class="muted">· ${d[4] < 10 ? "under 10" : d[4]} people</small></td><td>${pl}</td>
        <td class="right">${k === "none" ? `<button class="btn btn-sm btn-primary" data-tk="ask-doc" data-proc="${p.id}" data-doc="${esc(d[0])}">${icon("upload", 14)} Ask for it</button>` : t ? `<a class="btn btn-sm" href="#/tasks/${t.id}">${t.id}</a>` : ""}</td></tr>`; }).join("")}
      </tbody></table></div></section>`;
  }
  // Questions Process Intelligence has about paths it can't explain from clicks alone.
  function askCard(p) {
    const vs = (p.variants || []).filter((v) => v[1] >= 10);
    if (!vs.length) return "";
    return `<section class="card tk-docs">
      <div class="tk-head"><span class="eyebrow">Questions Barry has</span><h3>Paths Barry can see but can't explain</h3>
        <p class="muted">Barry Monitor sees what people do, not why. Ask the people who take these paths, in the Barry app. Their answers become rules in the knowledge base and checks in the simulation.</p></div>
      <ul class="tk-q">${vs.map((v) => { const t = st.tasks.find((x) => x.proc === p.id && x.step === v[0] && x.kind !== "upload"); return `<li>
        <span class="tk-qt">${icon("help", 15)}<span><b>Why do ${v[1]} runs go to “${esc(v[0])}”?</b><small>${Math.round((v[1] / p.runs) * 100)}% of runs · ${v[2]} min each${v[3] ? " · people decide this today" : ""}</small></span></span>
        ${t ? `<a class="btn btn-sm" href="#/tasks/${t.id}">${t.status === "done" ? "Answered" : "Asked"} · ${t.id}</a>` : `<button class="btn btn-sm" data-tk="ask-q" data-proc="${p.id}" data-step="${esc(v[0])}" data-runs="${v[1]}">${icon("help", 14)} Ask the team</button>`}</li>`; }).join("")}</ul></section>`;
  }
  // The knowledge map shows documents people uploaded through tasks.
  function withDocs(p) {
    const extra = st.tasks.filter((t) => t.proc === p.id && t.kind === "upload" && t.status === "done").map((t) => bare(((t.answer || {}).files || [])[0] ? t.answer.files[0].name : t.doc));
    const docs = [...new Set([...p.km.docs, ...extra])];
    return docs.length === p.km.docs.length ? p : Object.assign({}, p, { km: Object.assign({}, p.km, { docs }) });
  }

  /* ── Task glyphs: one quiet line icon per kind; a call shows Barry's orb ── */
  const GLYPH = {
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z"/><path d="M14 3.5V8h4.5"/><path d="M12 17.5v-6"/><path d="m9.5 14 2.5-2.5 2.5 2.5"/></svg>',
    question: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.1A8 8 0 1 1 20 12z"/><path d="M10 9.6a2.1 2.1 0 1 1 3 1.9c-.6.3-1 .8-1 1.5"/><circle cx="12" cy="15.6" r=".5" fill="currentColor"/></svg>',
    context: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6.5" r="1.6"/><circle cx="6" cy="12" r="1.6"/><circle cx="6" cy="17.5" r="1.6"/><path d="M10.5 6.5h8M10.5 12h8M10.5 17.5h5"/></svg>',
    remind: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
    declined: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M7 17 17 7"/></svg>'
  };
  const TR = (n) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.1A8 8 0 1 1 20 12z"/><path d="M8.5 10.5h7M8.5 13.5h4.5"/></svg>`;
  const TONE = { upload: "amber", collect: "amber", question: "sky", ask: "sky", call: "barry", context: "violet", pulse: "sage" };
  const toneOf = (t) => (t && t.loopKind === "pulse" ? "sage" : TONE[t && t.kind] || "sky");
  const orb = (tone, live) => `<span class="barry-orb"${live ? " data-orb" : ""} data-orb-tone="${tone}"></span>`;
  const glyph = (kind, extra = "", live = false) => (TONE[kind]
    ? `<span class="tk-ic k-orb k-${kind}${extra}">${orb(TONE[kind], live && !/k-soft/.test(extra))}</span>`
    : `<span class="tk-ic k-${kind}${extra}">${GLYPH[kind] || GLYPH.question}</span>`);

  /* ── Who did it, where, and when ────────────────────── */
  const empOf = (id) => (D.employees || []).find((e) => e.id === id);
  const showNames = () => !!(ctx && ctx.state.showNames);
  const whoName = (e) => (showNames() ? esc(e.name) : e.id);
  const personLink = (a) => { const e = a && empOf(a.emp); return e ? `<a href="#/tasks" class="fd-link fd-person" data-tk="person" data-emp="${e.id}">${whoName(e)}</a><span class="fd-role"> · ${esc(e.role)}, ${esc(e.dept)}</span>` : `<b>${esc((a && a.by) || "Someone")}</b>`; };
  const envOf = (t) => (D.environments || []).find((e) => (e.workflows || []).includes(t.procName));
  const appsOf = (t) => (t.answer && t.answer.apps) || ((procOf(t.proc) || {}).km || {}).systems || [];
  const procLink = (t) => { const p = procOf(t.proc); return p ? `<a class="fd-link" href="#/process/${p.id}">${esc(p.name)}</a>` : esc(t.procName || ""); };
  const stepLink = (t) => { const p = procOf(t.proc); return t.step ? (p ? `<a class="fd-link fd-step" href="#/process/${p.id}/knowledge">${esc(t.step)}</a>` : esc(t.step)) : ""; };
  const taskLink = (t) => `<a class="fd-link" href="#/tasks/${t.id}">${esc(t.title)}</a>`;
  const envLink = (env) => env ? `<a class="fd-link" href="#/environments/${env.id}">${esc(env.title)}</a>` : "";
  const hasTranscript = (t) => !!(t && t.status === "done" && t.answer && Array.isArray(t.answer.transcript) && t.answer.transcript.length);
  const minutesOf = (t) => (t.answer || {}).minutes || +String((t.answer || {}).via || "").replace(/\D+(\d+)\D*$/, "$1") || t.duration || 0;

  // Events carry labels like "today 10:05", "yesterday", "Mon" or "last week"; a timestamp wins when there is one.
  const WD = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  function age(label, ts) {
    if (ts) return Math.max(0, (Date.now() - ts) / 864e5);
    const s = String(label || "").toLowerCase(), hm = s.match(/(\d{1,2}):(\d{2})/), mins = hm ? +hm[1] * 60 + +hm[2] : 720;
    if (!s || /just now|min ago/.test(s)) return 0;
    if (/^today/.test(s)) return (1440 - mins) / 1440 / 10;
    if (/^yesterday/.test(s)) return 1 + (1440 - mins) / 1440 / 10;
    if (/last week/.test(s)) return 7.5;
    const wd = WD.findIndex((d) => s.startsWith(d));
    if (wd >= 0) { const back = (new Date().getDay() - wd + 7) % 7 || 7; return Math.max(2, back) + (1440 - mins) / 1440 / 10; }
    return 10;
  }
  const dayGroup = (d) => (d < 1 ? "Today" : d < 2 ? "Yesterday" : d < 7 ? "Earlier this week" : "Older");
  const VERB = { upload: "upload", question: "answer", context: "explain", call: "talk to Barry about" };

  function events() {
    const ev = [];
    st.tasks.forEach((t) => {
      const a = t.answer || {};
      if (t.status === "done") ev.push({ t, type: "done", d: age(a.at, a.ts), when: a.at });
      if (t.status === "declined") ev.push({ t, type: "declined", d: age(a.at, a.ts), when: a.at });
      if (t.reminded) ev.push({ t, type: "remind", d: age(t.reminded, t.remindedTs), when: t.reminded });
      ev.push({ t, type: "raised", d: age(t.raised, t.raisedTs), when: t.raised });
    });
    return ev.sort((x, y) => x.d - y.d);
  }
  const chip = (t) => `<span class="fd-chip">${esc(t)}</span>`;
  function tagLine(t) {
    const a = t.answer || {}, env = envOf(t), e = empOf(a.emp);
    return `<div class="fd-tags">${e ? `<a href="#/tasks" class="fd-chip k-emp" data-tk="person" data-emp="${e.id}">${icon("person", 12)}${whoName(e)}</a>` : ""}
      ${procOf(t.proc) ? `<a class="fd-chip k-proc" href="#/process/${t.proc}">${icon("branch", 12)}${esc(t.procName)}</a>` : ""}
      ${env ? `<a class="fd-chip k-env" href="#/environments/${env.id}">${icon("cube", 12)}${esc(env.title)}</a>` : ""}
      ${appsOf(t).slice(0, 3).map(chip).join("")}</div>`;
  }
  function feedItem(x) {
    const { t, type } = x, a = t.answer || {}, open = t.status === "open";
    let line = "", extra = "";
    if (type === "done") {
      const files = a.files || [];
      line = t.kind === "call" ? `${personLink(a)} talked to Barry for ${minutesOf(t) || "a few"} min about ${stepLink(t)} in ${procLink(t)}`
        : t.kind === "upload" ? `${personLink(a)} uploaded ${files.length ? files.map((f) => `<a class="fd-link" href="#/knowledge">${esc(f.name)}</a>`).join(", ") : esc(t.doc)} for ${stepLink(t)} in ${procLink(t)}`
        : t.kind === "context" ? `${personLink(a)} explained ${stepLink(t)} in ${procLink(t)}`
        : `${personLink(a)} answered ${taskLink(t)} in ${procLink(t)}`;
      const summary = a.text || (a.answers || []).filter(Boolean)[0];
      extra = `${summary ? `<blockquote class="fd-quote">${esc(summary)}</blockquote>` : ""}
        <div class="fd-acts">${hasTranscript(t) ? `<button class="fd-btn" data-tk="transcript" data-id="${t.id}">${TR(13)} Read transcript · ${a.transcript.length} turns</button>` : ""}
          <a class="fd-btn" href="#/tasks/${t.id}">Task ${t.id}</a>
          ${t.result ? `<span class="fd-res">${icon("check", 13)} Saved to the <a class="fd-link" href="#/knowledge">Knowledge Base</a>${/simulation/i.test(t.result) && envOf(t) ? ` and ${envLink(envOf(t))}` : ""}</span>` : ""}</div>
        ${tagLine(t)}`;
    } else if (type === "declined") {
      line = `${personLink(a)} said ${taskLink(t)} isn't something they do`;
      extra = a.reason ? `<blockquote class="fd-quote">${esc(a.reason)}</blockquote>` : "";
    } else if (type === "remind") {
      line = `You reminded ${esc(whoTo(t))} about ${taskLink(t)}`;
    } else {
      const sb = starter(t);
      line = `<b>${esc(sb.name)}</b>${sb.user && sb.via ? ` <span class="muted">(suggested by ${esc(sb.via)})</span>` : ""} asked ${esc(whoTo(t))} to ${VERB[t.kind] || "help with"} ${t.kind === "upload" ? `<b>${esc(t.doc)}</b>` : taskLink(t)} for ${stepLink(t)} in ${procLink(t)}`;
      extra = open ? `<div class="fd-acts"><span class="fd-wait">${icon("clock", 13)} Waiting · due ${esc(t.due)}</span><a class="fd-btn" href="#/tasks/${t.id}">Task ${t.id}</a>
        <button class="fd-btn" data-tk="remind" data-id="${t.id}">Remind</button><button class="fd-btn fd-quiet" data-tk="cancel" data-id="${t.id}">Cancel task</button></div>` : "";
    }
    const ic = type === "remind" ? glyph("remind", " k-soft") : type === "declined" ? glyph("declined", " k-soft") : glyph(t.kind, type === "raised" ? " k-soft" : "");
    return `<article class="fd-item fd-${type}${type === "raised" && open ? " fd-open" : ""}">${ic}
      <div class="fd-body"><p class="fd-line">${line}</p><div class="fd-meta">${esc(x.when || "")} · ${esc(t.loopKind && LOOP_KINDS[t.loopKind] ? LOOP_KINDS[t.loopKind].label : KIND[t.kind][0])}${t.cadence ? ` · repeats ${esc(t.cadence)}` : ""}</div>${extra}</div></article>`;
  }

  /* ── Tasks page: a log of what happened ─────────────── */
  const ui = { filter: "all", kind: "all", sugPage: 0 };
  // One task, compact: the why, the questions, the facts, and the actions. Shown under its row.
  function detail(t) {
    const p = procOf(t.proc), ans = t.answer || {};
    const facts = [
      ["Started by", (() => { const s = starter(t); return s.user ? `${esc(s.name)}${s.role ? `, ${esc(s.role)}` : ""}${s.via ? ` · suggested by ${esc(s.via)}` : ""} · ${esc(t.raised || "")}` : `${esc(s.name)}, on its own · ${esc(t.raised || "")}`; })()],
      t.goal && ["Finds out", esc(t.goal)],
      ["Sent to", `${esc(whoTo(t))}${t.cadence ? ` · repeats ${esc(t.cadence)}` : ""}`],
      t.tools && t.tools.length && ["Tools", t.tools.map(esc).join(", ")],
      t.status === "done" && ["Completed by", `${personLink(ans)}${ans.channel ? ` · ${esc(ans.channel)}` : ""}`],
      ["Goes to", (t.feeds || []).map(esc).join(" · ")]].filter(Boolean);
    const qs = t.questions ? `<ol class="at-qs">${t.questions.map((q, i) => `<li>${esc(q)}${ans.answers && ans.answers[i] ? `<blockquote>${esc(ans.answers[i])}</blockquote>` : ""}</li>`).join("")}</ol>` : "";
    return `<div class="at-x" id="tk-${t.id}">
      ${t.why ? `<p class="at-why">${esc(t.why)}</p>` : ""}
      <div class="at-cols"><div>
        ${t.kind === "upload" ? `<p class="tk-line">${icon("doc", 14)} Asks for <b>${esc(t.doc)}</b>${t.app ? `, seen in ${esc(t.app)}` : ""}</p>` : ""}
        ${qs ? `<span class="at-k">${t.questions.length} ${t.questions.length === 1 ? "question" : "questions"}${t.kind === "call" ? ` · ${t.duration || 12}-minute call` : ""}</span>${qs}` : ""}
        ${t.prompt ? `<p class="tk-line">${icon("book", 14)} ${esc(t.prompt)}</p>` : ""}
        ${ans.text ? `<blockquote>${esc(ans.text)}</blockquote>` : ""}
        ${ans.files && ans.files.length ? `<div class="tk-files">${ans.files.map((f) => `<span class="tk-doc"><span class="tk-file">${esc(f.name.split(".").pop().toUpperCase())}</span><span><b>${esc(f.name)}</b><small>${f.size ? `${Math.max(1, Math.round(f.size / 1024))} KB · ` : ""}${esc((f.tags || ans.tags || []).slice(0, 4).join(", "))}</small></span></span>`).join("")}</div>` : ""}
      </div><dl class="at-facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl></div>
      ${t.background ? `<details class="at-brief"><summary>Briefing for Barry · staff never see it</summary><p>${esc(t.background)}</p></details>` : ""}
      ${t.status === "done" ? tagLine(t) : ""}
      <div class="fd-acts">${hasTranscript(t) ? `<button class="fd-btn" data-tk="transcript" data-id="${t.id}">${TR(13)} Read transcript</button>` : ""}
        ${t.status === "open" ? `<button class="fd-btn" data-tk="remind" data-id="${t.id}">Remind</button><button class="fd-btn fd-quiet" data-tk="cancel" data-id="${t.id}">Cancel task</button>` : ""}
        ${p ? `<a class="fd-btn" href="#/process/${p.id}/knowledge">Knowledge map ${icon("arrow", 13)}</a>` : ""}
        ${t.status === "done" && t.result ? `<span class="fd-res">${icon("check", 13)} ${esc(t.result)}</span>` : ""}</div></div>`;
  }
  const MANUAL = /^(you|an admin)$/i;
  const starter = (t) => t.startedBy
    ? { user: true, name: t.startedBy.name, role: t.startedBy.role, initials: t.startedBy.initials, via: t.source && !MANUAL.test(t.source) ? t.source : "" }
    : MANUAL.test(t.source || "") ? { user: true, name: "An admin", initials: "A", via: "" } : { user: false, name: t.source || "Process Intelligence" };
  const starterHTML = (t) => { const s = starter(t); return s.user
    ? `<span class="at-av" aria-hidden="true">${esc(s.initials)}</span><span class="at-sb"><b>${esc(s.name)}</b>${s.via ? `<small>from ${esc(s.via)}</small>` : s.role ? `<small>${esc(s.role)}</small>` : ""}</span>`
    : `<span class="barry-orb at-pi" data-orb-tone="${s.name === "Simulation" ? "violet" : "sky"}" aria-hidden="true"></span><span class="at-sb"><b>${esc(s.name)}</b><small>On its own</small></span>`; };
  const kindLabel = (t) => (t.loopKind && LOOP_KINDS[t.loopKind] ? LOOP_KINDS[t.loopKind].label : KIND[t.kind][0]);
  function atRow(t, open) {
    const status = t.status === "done" ? ctx.pill("live", "Done") : t.status === "declined" ? ctx.pill("draft", "Not for them") : "";
    return `<div class="at-item${open ? " on" : ""}"><a class="at-row" data-id="${t.id}" href="${open ? "#/tasks" : `#/tasks/${t.id}`}" aria-expanded="${open}">
      <span class="tk-ic k-orb">${orb(toneOf(t), true)}</span><span class="at-t"><b>${esc(t.title)}</b><small>${esc(kindLabel(t))} · ${t.id}${t.procName ? ` · ${esc(t.procName)}${t.step && t.step !== t.procName ? ` › ${esc(t.step)}` : ""}` : ""}</small></span>
      <span class="at-by" title="Started by">${starterHTML(t)}</span>
      <span class="at-who">${icon("people", 13)}${esc(whoTo(t))}</span>
      <span class="at-due">${t.status === "open" ? `${t.cadence ? `<em>${esc(t.cadence)}</em>` : ""}due ${esc(t.due)}` : status}</span>${icon("down", 15)}</a>
      ${open ? detail(t) : ""}</div>`;
  }
  function activeCard(focus) {
    const open = st.tasks.filter((t) => t.status === "open").sort((a, b) => (+b.id.slice(2) || 0) - (+a.id.slice(2) || 0));
    const one = focus && focus.status !== "open" ? `<section class="card at">${atRow(focus, true)}</section>` : "";
    return `${one}<section class="card at"><div class="at-head"><b>Active tasks</b><span class="at-n">${open.length}</span><span class="muted">Waiting on people in the Barry app. Open one to see its questions.</span></div>
      ${open.length ? `<div class="at-cols-h" aria-hidden="true"><span></span><span>Task</span><span>Started by</span><span>Sent to</span><span>Due</span><span></span></div>` : ""}
      ${open.map((t) => atRow(t, focus === t)).join("") || `<p class="muted at-none">Nothing waiting. Barry has what it needs for now.</p>`}</section>`;
  }
  function page(id) {
    if (id === "new") return newTaskPage();
    const all = st.tasks, done = all.filter((t) => t.status === "done"), focus = id && byId(id);
    const ev = events().filter((x) => (ui.kind === "all" || x.t.kind === ui.kind)
      && (ui.filter === "all" || (ui.filter === "done" ? x.type === "done" || x.type === "declined" : x.type === "raised" && x.t.status === "open")));
    let last = "";
    const items = ev.map((x) => { const g = dayGroup(x.d), h = g !== last ? `<h3 class="fd-day">${g}</h3>` : ""; last = g; return h + feedItem(x); }).join("");
    return `${ctx.topbar([[D.org.name, "#/home"], ["Tasks", "#/tasks"], ...(focus ? [[focus.id]] : [])])}
    <div class="page">
      <div class="page-head rep-head"><div><span class="eyebrow">Process Intelligence · Tasks</span><h1>Tasks</h1>
        <p>Barry asks your people what it can't see in their work. Answers go to the knowledge base.</p></div>
        <div class="actions"><label class="toggle tk-auto"><input type="checkbox" data-tk="auto" ${st.auto !== false ? "checked" : ""}><span class="sw"></span> Allow automatic task collection</label></div></div>
      <section class="card rep-custom tk-custom">${orb("barry", true)}
        <div><b>Custom task</b><p>Tell Barry what you need to find out. It asks three quick questions in the chat on the right, sets up the task, and sends it to the Barry app.</p></div>
        <span class="tk-custom-acts"><a class="btn" href="#/tasks/new">Full editor</a><button class="btn btn-primary" data-ember-task>${icon("plus", 15)} Build a custom task</button></span>
      </section>
      ${presetsHTML()}
      ${activeCard(focus)}
      <p class="tk-stats muted">${done.length} completed by ${new Set(done.map((t) => (t.answer || {}).emp).filter(Boolean)).size || done.length} people · ${done.filter(hasTranscript).length} call ${done.filter(hasTranscript).length === 1 ? "transcript" : "transcripts"} in the knowledge base · ${done.filter((t) => (t.feeds || []).includes("Simulation")).length} answers became simulation checks</p>
      <div class="toolbar">
        <div class="chips">${[["all", "Everything"], ["done", "Completed", done.length + all.filter((t) => t.status === "declined").length], ["open", "Waiting", openCount()]].map(([k, l, n]) => `<button class="chip ${ui.filter === k ? "on" : ""}" data-tk="filter" data-v="${k}">${l}${n != null ? `<span class="c">${n}</span>` : ""}</button>`).join("")}</div>
        <div class="chips">${[["all", "Every kind"], ["upload", "Documents"], ["question", "Questions"], ["call", "Calls"], ["context", "Explain a step"]].map(([k, l]) => `<button class="chip ${ui.kind === k ? "on" : ""}" data-tk="kind" data-v="${k}">${l}</button>`).join("")}</div>
      </div>
      <div class="fd-feed">${items || `<div class="card empty" style="min-height:160px"><p>${ui.filter === "open" ? "Nothing waiting. Barry has what it needs for now." : "Nothing here yet."}</p></div>`}</div>
      <p class="muted ws-fine">Tasks go to the people Barry saw doing the work. Completed tasks are credited to a pseudonym; names show only after a DPO-approved reveal, and every reveal is logged. People can say a task isn't for them.</p>
    </div>`;
  }

  /* ── Knowledge Base: calls and transcripts ──────────── */
  function callsCard() {
    const calls = st.tasks.filter(hasTranscript).sort((x, y) => age((x.answer || {}).at, (x.answer || {}).ts) - age((y.answer || {}).at, (y.answer || {}).ts));
    return `<section class="section" id="kb-calls">
      <div class="section-head"><h2>Calls and transcripts</h2><p>Every conversation people had with the Barry – Task Agent, tagged by who took part, the process and the simulation it feeds</p></div>
      ${calls.length ? `<div class="card kb-calls">${calls.map((t) => { const a = t.answer, e = empOf(a.emp), env = envOf(t); return `<div class="kc-row">
        ${glyph("call")}
        <div class="kc-main"><button class="kc-title" data-tk="transcript" data-id="${t.id}">${esc(t.title)}</button>
          <small>${esc(a.channel || "Barry app")} · ${minutesOf(t) || "–"} min · ${a.transcript.length} turns · ${esc(a.at || "")}</small>
          <div class="fd-tags">${e ? `<a href="#/knowledge" class="fd-chip k-emp" data-tk="person" data-emp="${e.id}">${icon("person", 12)}${whoName(e)}</a>` : ""}<a class="fd-chip k-proc" href="#/process/${t.proc}">${icon("branch", 12)}${esc(t.procName)} › ${esc(t.step)}</a>${env ? `<a class="fd-chip k-env" href="#/environments/${env.id}">${icon("cube", 12)}${esc(env.title)}</a>` : ""}${appsOf(t).slice(0, 3).map(chip).join("")}</div></div>
        <span class="kc-acts"><button class="btn btn-sm" data-tk="transcript" data-id="${t.id}">${TR(14)} Transcript</button><a class="btn btn-sm btn-ghost" href="#/tasks/${t.id}">${t.id}</a></span></div>`; }).join("")}</div>`
        : `<div class="card empty" style="min-height:110px"><p>No calls yet. When someone talks a task through with Barry, the transcript lands here.</p></div>`}
      <p class="muted ws-fine">Transcripts are stored against a pseudonym. Names show only after a DPO-approved reveal.</p></section>`;
  }

  /* ── Modals: transcript and person ─────────────────── */
  function modal(title, body, foot = "") {
    close();
    document.body.insertAdjacentHTML("beforeend", `<div class="wsm-scrim" data-tk="close"></div><div class="wsm wsm-wide" role="dialog" aria-modal="true" aria-labelledby="tk-m">
      <div class="wsm-head"><h2 id="tk-m">${title}</h2><button class="x" data-tk="close" aria-label="Close">${icon("x", 16)}</button></div>
      <div class="wsm-body">${body}</div>${foot ? `<div class="wsm-foot">${foot}</div>` : ""}</div>`);
    $(".wsm .x").focus();
  }
  function openTranscript(id) {
    const t = byId(id); if (!hasTranscript(t)) return;
    const a = t.answer, e = empOf(a.emp), who = e ? whoName(e) : "Employee";
    modal(esc(t.title), `<p class="muted">${esc(a.channel || "Barry app")} · ${minutesOf(t) || "–"} min · ${esc(a.at || "")} · ${esc(a.via || "Barry – Task Agent")}</p>
      ${tagLine(t)}
      ${a.text ? `<div class="tr-sum"><span class="eyebrow">Summary saved to the knowledge base</span><p>${esc(a.text)}</p></div>` : ""}
      <ol class="tr-list">${a.transcript.map(([w, x]) => `<li class="${w === "barry" ? "b" : "p"}"><span>${w === "barry" ? "Barry" : who}</span><p>${esc(x)}</p></li>`).join("")}</ol>`,
      `<a class="btn btn-sm" href="#/tasks/${t.id}" data-tk="close">Task ${t.id}</a><a class="btn btn-sm" href="#/process/${t.proc}/knowledge" data-tk="close">Knowledge map</a>`);
  }
  function openPerson(empId) {
    const e = empOf(empId); if (!e) return;
    const mine = st.tasks.filter((t) => (t.answer || {}).emp === e.id && t.status !== "open");
    modal(whoName(e), `<p class="muted">${esc(e.role)} · ${esc(e.dept)} · ${showNames() ? "Name revealed with DPO approval, this view is logged" : "Pseudonymised. Names show only after a DPO-approved reveal"}</p>
      <div class="grid g-3" style="margin:12px 0 16px">${ctx.kpi("Tasks completed", mine.filter((t) => t.status === "done").length, "through the Barry app")}${ctx.kpi("Calls with Barry", mine.filter(hasTranscript).length, "transcripts logged")}${ctx.kpi("Main apps", (e.apps || []).length, (e.apps || []).join(", "))}</div>
      <span class="eyebrow">What they sent Barry</span>
      ${mine.length ? `<ul class="pp-list">${mine.map((t) => `<li>${glyph(t.kind)}<div><a class="fd-link" href="#/tasks/${t.id}" data-tk="close">${esc(t.title)}</a><small>${esc(t.procName)} › ${esc(t.step)} · ${esc((t.answer || {}).at || "")}</small></div>${hasTranscript(t) ? `<button class="fd-btn" data-tk="transcript" data-id="${t.id}">Transcript</button>` : ""}</li>`).join("")}</ul>` : '<p class="muted">Nothing completed yet.</p>'}
      <p class="muted ws-fine">Shown to credit what they taught Barry. Never used to score or rank anyone.</p>`);
  }

  /* ── New task: say what Barry should find out, pick who, and the agent sets it up ──
     Works like Feedback Labs' loop composer: a plain-words brief, a live guess at the kind of loop while you
     type, then a drafted loop to check and send. The drafting runs in experimental/agent-helper.mjs, which
     calls OpenAI with Barry Chat's key; without it a starter draft is made here so the flow still works. */
  const HELPER = "http://127.0.0.1:8790";
  const LOOP_KINDS = {
    collect: { label: "Collect documents", line: "People upload a form, checklist or file", task: "upload", glyph: "upload" },
    ask: { label: "Ask questions", line: "A few questions, answered once", task: "question", glyph: "question" },
    call: { label: "Call with Barry", line: "Barry talks it through by voice", task: "call", glyph: "call" },
    pulse: { label: "Pulse", line: "The same check, on a schedule", task: "question", glyph: "context" }
  };
  const lp = { brief: "", who: [], guess: null, guessing: false, chosen: "auto", busy: false, draft: null, timer: 0, last: "", helper: null };
  const depts = () => [...new Set([...(D.employees || []).map((e) => e.dept), ...(D.processes || []).map((p) => p.team)])].filter(Boolean);
  const deptSize = (d) => Math.max(0, ...(D.processes || []).filter((p) => p.team === d).map((p) => p.people || 0)) || (D.employees || []).filter((e) => e.dept === d).length || 5;
  function customGroups() { const W = window.BARRY_WS; try { return W && !W.isAll() ? W.ws().groups.filter((g) => g.source === "Custom") : []; } catch { return []; } }
  function audienceOptions() {
    return [
      ...depts().map((d) => ({ type: "department", name: d, label: d, sub: `Department · about ${deptSize(d)} people`, n: deptSize(d) })),
      ...customGroups().map((g) => ({ type: "group", name: g.name, label: g.name, sub: `Group · ${g.members.length} people`, n: g.members.length })),
      ...(D.employees || []).map((e) => ({ type: "person", name: e.id, label: whoName(e), sub: `${e.role}, ${e.dept}`, n: 1 }))
    ];
  }
  const findOpt = (a) => audienceOptions().find((o) => o.type === a.type && o.name.toLowerCase() === String(a.name).toLowerCase())
    || audienceOptions().find((o) => o.name.toLowerCase() === String(a.name).toLowerCase());
  const headcount = (who) => who.reduce((s, a) => s + ((findOpt(a) || {}).n || 1), 0);
  function catalog() {
    return {
      org: D.org.name,
      processes: (D.processes || []).filter((p) => p.status === "analysed").map((p) => ({ id: p.id, name: p.name, team: p.team, steps: (p.steps || []).map((s) => (Array.isArray(s) ? s[0] : s)).slice(0, 8), tools: ((p.km || {}).systems || []).filter((x) => x !== "Internal KB") })),
      departments: depts(), groups: customGroups().map((g) => g.name),
      people: (D.employees || []).map((e) => ({ id: e.id, role: e.role, dept: e.dept })) // pseudonyms only, never names
    };
  }
  async function helper(path, body) {
    const r = await fetch(HELPER + path, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {});
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || `The agent helper returned ${r.status}`);
    return d;
  }

  const chipFor = (a, i, act = "lp-who-x") => { const o = findOpt(a); return `<span class="lp-chip k-${a.type}${o ? "" : " miss"}" title="${esc(o ? o.sub : "Not found in this workspace")}">${icon(a.type === "person" ? "person" : "people", 12)}${esc(o ? o.label : a.name)}<button data-tk="${act}" data-i="${i}" aria-label="Remove ${esc(o ? o.label : a.name)}">${icon("x", 11)}</button></span>`; };
  /* ── New task: the guide on the left, Barry's chat on the right ──
     Laid out like Tervel's "Create with AI": big numbered sections in cards, a chat that fills them in. */
  const blankDraft = () => ({ kind: "", title: "", goal: "", why: "", background: "", process: "none", step: "", questions: [], documents: [], tools: [], cadence: "none", minutes: 0, audience: [], due_days: 5, model: "" });
  const HELLO = `<p>Tell me what you want to find out and who should get it. I'll fill in the guide on the left: the kind of task, who gets it, the questions and the documents to collect.</p><p>You can also fill it in yourself, and ask me to change anything.</p>`;
  const SUGS = ["Find out how Finance handles invoices with no PO number, and collect any checklist they use.",
    "Every month, check how confident Customer Service feels about refunds over €250.",
    "Talk to Operations about why support tickets go to tier 2."];
  const FINE = "Enter to send · Shift+Enter for a new line";
  const resetNew = () => Object.assign(lp, { brief: "", typed: "", guess: null, last: "", draft: null, msgs: null, kindPicked: false, busy: false });
  function ensure() { if (!lp.draft) lp.draft = blankDraft(); if (!lp.msgs) lp.msgs = [{ who: "barry", html: HELLO }]; return lp.draft; }

  const listEd = (id, items, ph) => `<ol class="lb-list" id="${id}">${(items.length ? items : [""]).map((q) => `<li><input class="set-input" value="${esc(q)}" placeholder="${esc(ph)}"><button class="icon-btn" data-tk="lb-row-x" aria-label="Remove">${icon("x", 14)}</button></li>`).join("")}</ol>
    <button class="fd-btn" data-tk="lb-row-add" data-list="${id}" data-ph="${esc(ph)}">${icon("plus", 12)} Add</button>`;
  const lbWhoHTML = () => `${lp.draft.audience.map((a, i) => chipFor(a, i, "lb-who-x")).join("")}<span class="lp-add"><input id="lb-who-in" placeholder="Tag people, groups or departments" autocomplete="off" aria-label="Who gets it"><span class="lp-sug" id="lb-sug" hidden></span></span>`;
  const listVals = (id) => $$(`#${id} input`).map((i) => i.value.trim()).filter(Boolean);

  // What counts as done for each of the eight sections; drives the ticks and "Setup n of 8".
  const checks = (d) => [
    !!d.goal.trim(), d.audience.length > 0, !!d.kind, !!(d.title.trim() && d.why.trim()),
    !!d.kind && (d.kind === "collect" || d.questions.length > 0), !!d.kind && (d.kind !== "collect" || d.documents.length > 0),
    d.tools.length > 0, !!d.background.trim()];
  const progText = (d) => { const n = checks(d).filter(Boolean).length; return `Setup ${n} of 8 · ${n === 8 ? "Ready to send" : n === 0 ? "Start in the chat" : "Keep going"}`; };
  function chips(d) {
    const n = headcount(d.audience), min = d.minutes || (d.kind === "call" ? 12 : d.kind ? 4 : 0);
    const cad = d.cadence && d.cadence !== "none" ? d.cadence[0].toUpperCase() + d.cadence.slice(1) : "Once";
    return `<span class="tg-chip">${icon("clock", 14)}${min ? `~${min} min each` : "Time not set"}</span>
      <span class="tg-chip">${icon("people", 14)}${d.audience.length ? `About ${n} ${n === 1 ? "person" : "people"}` : "Nobody yet"}</span>
      <span class="tg-chip">${icon("flag", 14)}Due in ${d.due_days || 5} days · ${cad}</span>`;
  }
  const canCall = () => !window.BARRY_FEATURE || window.BARRY_FEATURE("calls");
  const kindsHTML = (d) => Object.entries(LOOP_KINDS).map(([k, v]) => {
    const on = d.kind === k, guessed = !d.kind && lp.guess && lp.guess.kind === k;
    if (k === "call" && !canCall()) return `<div class="lp-kind locked" aria-disabled="true">${glyph(v.glyph)}<b>${v.label}</b><small>${v.line}</small>${window.BARRY_LOCK("calls")}</div>`;
    return `<button type="button" role="radio" aria-checked="${on}" class="lp-kind${on ? " on" : ""}${guessed ? " guess" : ""}" data-tk="tg-kind" data-v="${k}">${on || guessed ? `<span class="lp-pick">${on ? "Chosen" : "Barry's pick"}</span>` : ""}${glyph(v.glyph)}<b>${v.label}</b><small>${v.line}</small></button>`;
  }).join("");
  const sec = (n, ok, title, sub, body) => `<section class="tg-sec${ok ? " ok" : ""}" id="tg-s${n}">
    <button type="button" class="tg-sh" data-tk="tg-fold" aria-expanded="true">${icon("down", 16)}<span class="tg-n">${ok ? icon("check", 13) : n}</span><span class="tg-st"><b>${title}</b><small>${sub}</small></span></button>
    <div class="tg-card">${body}</div></section>`;

  function guideHTML(d) {
    const ok = checks(d), p = procOf(d.process), ps = (D.processes || []).filter((x) => x.status === "analysed");
    const note = d.offline ? `<p class="lb-note">${icon("alert", 14)} Starter draft. Barry's agent helper isn't running, so this was filled in from your words only. Run <code>node experimental/agent-helper.mjs</code> for a full draft.</p>`
      : d.model ? `<p class="lb-note ok">${icon("check", 14)} Filled in by Barry with ${esc(d.model)}. Change anything before you send.</p>` : "";
    return `<div class="tg-bar"><span class="tg-bar-t">Task guide</span><span class="tg-saved">Not sent yet</span><button class="btn btn-primary btn-sm" data-tk="lb-send">Send the task ${icon("arrow", 14)}</button></div>
    <div class="tg-doc">
      <div class="tg-chips" id="tg-chips">${chips(d)}</div>
      <input class="tg-title" id="lb-title" value="${esc(d.title)}" placeholder="Untitled task" aria-label="Task title">
      ${note}
      ${sec(1, ok[0], "What Barry will find out", "One or two sentences. Barry keeps every conversation on this.",
        `<textarea class="set-input" id="lb-goal" rows="2" placeholder="e.g. Understand how Customer Service decides a ticket goes to tier 2.">${esc(d.goal)}</textarea>`)}
      ${sec(2, ok[1], "Who gets it", "People, groups or departments. They get a notification and a task in the Barry app.",
        `<div class="lb-who" id="lb-who">${lbWhoHTML()}</div><small class="muted">People show by pseudonym unless names are revealed.</small>`)}
      ${sec(3, ok[2], "Kind and timing", "How people answer in the Barry app, and how often.",
        `<div class="lp-rail" id="tg-kinds" role="radiogroup" aria-label="Kind of task">${kindsHTML(d)}</div>
        <div class="lb-row tg-gap"><label class="set-field"><span>Repeats</span><select class="ws-select" id="lb-cad">${["none", "daily", "weekly", "monthly", "quarterly"].map((c) => `<option value="${c}"${c === (d.cadence || "none") ? " selected" : ""}>${c === "none" ? "Once" : c[0].toUpperCase() + c.slice(1)}</option>`).join("")}</select></label>
        <label class="set-field"><span>Due in</span><select class="ws-select" id="lb-due">${[2, 3, 5, 7, 14].map((n) => `<option value="${n}"${n === (d.due_days || 5) ? " selected" : ""}>${n} days</option>`).join("")}</select></label></div>`)}
      ${sec(4, ok[3], "The task people see", "Shown under the title on the task card in the Barry app.",
        `<label class="set-field"><span>Why Barry is asking</span><textarea class="set-input" id="lb-why" rows="2" placeholder="e.g. We want to make handoffs between teams clearer for everyone.">${esc(d.why)}</textarea></label>
        <div class="lb-row"><label class="set-field"><span>Process</span><select class="ws-select" id="lb-proc"><option value="none">Not about one process</option>${ps.map((x) => `<option value="${x.id}"${p && x.id === p.id ? " selected" : ""}>${esc(x.name)} · ${esc(x.team)}</option>`).join("")}</select></label>
        <label class="set-field"><span>Step or topic</span><input class="set-input" id="lb-step" value="${esc(d.step || "")}" placeholder="e.g. Escalate to tier 2"></label></div>`)}
      ${sec(5, ok[4], "Questions Barry asks", "One at a time. Barry follows up when an answer is vague.", listEd("lb-qs", d.questions || [], "Add a question"))}
      ${sec(6, ok[5], "Documents to collect", "Barry asks for these in the chat and saves them to the Knowledge Base, tagged.", listEd("lb-docs", d.documents || [], "e.g. Refund approval form.docx"))}
      ${sec(7, ok[6], "Tools Barry confirms", "Barry says which tools it saw and asks if there are any others.",
        `<input class="set-input" id="lb-tools" value="${esc((d.tools || []).join(", "))}" placeholder="SAP, Excel, Outlook">`)}
      ${sec(8, ok[7], "Briefing for Barry", "Barry reads this before every conversation. Staff never see it.",
        `<textarea class="set-input" id="lb-bg" rows="3" placeholder="The situation, who Barry is talking to, anything to handle with care.">${esc(d.background)}</textarea>`)}
      <div class="tg-end"><span class="muted">People are sent tasks by pseudonym; names show only after a DPO-approved reveal.</span><button class="btn btn-primary" data-tk="lb-send">Send the task ${icon("arrow", 14)}</button></div>
    </div>`;
  }

  const logHTML = () => lp.msgs.map((m) => m.who === "me" ? `<div class="tg-m me">${esc(m.text)}</div>`
    : `<div class="tg-m barry"><span class="tg-who">${m.think ? '<span class="barry-orb" data-orb data-orb-state="thinking"></span>' : '<span class="barry-orb"></span>'}Barry</span>${m.html}${m.changes && m.changes.length ? `<ul class="tg-changes">${m.changes.map((c) => `<li>${icon("check", 12)}${esc(c)}</li>`).join("")}</ul>` : ""}</div>`).join("");
  const sugsHTML = () => lp.msgs.some((m) => m.who === "me") ? "" : `<span class="tg-sk">Suggestions</span>${SUGS.map((s) => `<button type="button" class="tg-sug" data-tk="tg-sug" data-q="${esc(s)}"><span>${esc(s)}</span>${icon("arrow", 13)}</button>`).join("")}`;
  const chatHTML = () => `<aside class="tg-chat" aria-label="Create with Barry">
      <header class="tg-ch"><span class="barry-orb" data-orb></span><div class="tg-cht"><b>Create with Barry</b><small id="tg-prog">${progText(lp.draft)}</small></div><button type="button" class="btn btn-sm" data-tk="tg-new">${icon("plus", 14)} New</button></header>
      <div class="tg-log" id="tg-log" aria-live="polite">${logHTML()}</div>
      <div class="tg-sugs" id="tg-sugs">${sugsHTML()}</div>
      <div class="tg-foot"><div class="tg-ask"><textarea id="tg-in" rows="2" placeholder="Describe the task or a change…" aria-label="Tell Barry what to set up or change"></textarea><button type="button" class="lp-send" data-tk="tg-say" aria-label="Send">${icon("arrow", 16)}</button></div>
        <p class="tg-fine" id="tg-hint">${FINE}</p></div>
    </aside>`;
  function newTaskPage() {
    ensure();
    setTimeout(() => { const l = $("#tg-log"); if (l) l.scrollTop = l.scrollHeight; }, 0);
    return `${ctx.topbar([[D.org.name, "#/home"], ["Tasks", "#/tasks"], ["New task"]])}
    <div class="tg" id="tg"><div class="tg-main" id="tg-main">${guideHTML(lp.draft)}</div>${chatHTML()}</div>`;
  }

  function syncDraft() {
    const d = lp.draft; if (!d || !$("#lb-goal")) return d;
    const v = (id) => ($("#" + id) || {}).value || "";
    return Object.assign(d, { title: v("lb-title"), goal: v("lb-goal"), why: v("lb-why"), process: v("lb-proc") || "none", step: v("lb-step"), cadence: v("lb-cad") || "none",
      due_days: +v("lb-due") || 5, background: v("lb-bg"), questions: listVals("lb-qs"), documents: listVals("lb-docs"), tools: v("lb-tools").split(",").map((x) => x.trim()).filter(Boolean) });
  }
  function paintMeta() {
    const d = lp.draft; if (!d) return;
    const c = $("#tg-chips"); if (c) c.innerHTML = chips(d);
    const p = $("#tg-prog"); if (p) p.textContent = progText(d);
    checks(d).forEach((ok, i) => { const s = $(`#tg-s${i + 1}`); if (!s) return; s.classList.toggle("ok", ok); s.querySelector(".tg-n").innerHTML = ok ? icon("check", 13) : String(i + 1); });
  }
  function paintGuide() { const m = $("#tg-main"); if (m) { m.innerHTML = guideHTML(lp.draft); m.scrollTop = 0; } paintMeta(); }
  function paintChat() {
    const l = $("#tg-log"); if (l) { l.innerHTML = logHTML(); l.scrollTop = l.scrollHeight; }
    const s = $("#tg-sugs"); if (s) s.innerHTML = sugsHTML();
    const b = $(".tg-ask .lp-send"); if (b) b.disabled = lp.busy;
    paintMeta();
  }
  function lbWhoPaint() { const w = $("#lb-who"); if (w) w.innerHTML = lbWhoHTML(); paintMeta(); }

  // What Barry changed, said back in the chat like Feedback Labs' "✓" list.
  function diff(a, b) {
    const out = [], L = { kind: "the kind of task", title: "the title", goal: "what Barry will find out", why: "why Barry is asking", step: "the step", background: "Barry's briefing" };
    for (const k in L) if (b[k] && (a[k] || "") !== b[k]) out.push(`${a[k] ? "Changed" : "Filled in"} ${L[k]}`);
    [["questions", "question"], ["documents", "document to collect", "documents to collect"], ["tools", "tool"]].forEach(([k, one, many]) => {
      if (b[k].length && a[k].join("|") !== b[k].join("|")) out.push(`${a[k].length ? "Updated" : "Added"} ${b[k].length} ${b[k].length === 1 ? one : many || one + "s"}`); });
    if (b.audience.length && a.audience.length !== b.audience.length) out.push(`Tagged ${b.audience.map((x) => (findOpt(x) || { label: x.name }).label).join(", ")}`);
    if (b.cadence && b.cadence !== "none" && a.cadence !== b.cadence) out.push(`Set it to repeat ${b.cadence}`);
    return out;
  }
  async function tgSay(raw) {
    const text = String(raw || "").trim(); if (text.length < 4 || lp.busy) return false;
    const d = syncDraft() || ensure(), first = !lp.brief, before = JSON.parse(JSON.stringify(d));
    lp.msgs.push({ who: "me", text }, { who: "barry", think: true, html: `<p class="tg-thinking">${first ? "Setting up your task" : "Making that change"}…</p>` });
    lp.busy = true; paintChat();
    const brief = first ? text : `${lp.brief}\nThen the admin asked: ${text}`;
    let nd = null;
    try {
      nd = await helper("/loop/draft", { brief: brief + (d.audience.length ? `\nSend it to: ${d.audience.map((a) => `${a.type} ${a.name}`).join(", ")}` : ""), kind: lp.kindPicked ? d.kind : undefined, catalog: catalog() });
      lp.helper = true;
    } catch (err) {
      lp.helper = false;
      if (first) nd = Object.assign(localDraft(text, lp.kindPicked ? d.kind : null), { offline: true });
    }
    lp.busy = false; lp.msgs.pop();
    if (!nd) {
      lp.msgs.push({ who: "barry", html: `<p>My drafting helper isn't running, so I can't make that change for you. Edit it in the guide, or start the helper with <code>node experimental/agent-helper.mjs</code>.</p>` });
      paintChat(); return true;
    }
    lp.brief = brief;
    const aud = d.audience.length ? d.audience : (nd.audience || []).filter(findOpt).map((a) => ({ type: findOpt(a).type, name: findOpt(a).name }));
    lp.draft = Object.assign(blankDraft(), nd, { audience: aud, brief });
    if (lp.kindPicked) lp.draft.kind = d.kind;
    const changes = diff(before, lp.draft);
    lp.msgs.push({ who: "barry", changes, html: nd.offline
      ? `<p>I filled in a starter draft from your words. My drafting helper isn't running, so it's simpler than usual. Check every section before you send.</p>`
      : `<p>${first ? "Done. I've filled in the guide from your brief." : "Done. I've updated the guide."} Check the questions, then send it.</p>` });
    paintGuide(); paintChat();
    return true;
  }
  function tgGuess() {
    clearTimeout(lp.timer);
    const text = (lp.typed || "").trim(), h = $("#tg-hint");
    if (text.length < 15 || text === lp.last || (lp.draft && lp.draft.goal)) { if (h && !text) h.textContent = FINE; return; }
    lp.timer = setTimeout(async () => {
      lp.last = text; if (h) h.innerHTML = `<span class="lp-think"><span class="barry-orb" data-orb data-orb-state="thinking"></span>Reading</span>`;
      try { lp.guess = await helper("/loop/classify", { brief: text, catalog: catalog() }); lp.helper = true; }
      catch { lp.guess = localGuess(text); lp.helper = false; }
      const g = lp.guess, hh = $("#tg-hint");
      if (hh) hh.innerHTML = `Sounds like <b>${LOOP_KINDS[g.kind].label.toLowerCase()}</b>${g.cadence && g.cadence !== "none" ? `, <b>${g.cadence}</b>` : ""}. Enter to send.`;
      const r = $("#tg-kinds"); if (r && lp.draft) r.innerHTML = kindsHTML(lp.draft);
    }, 800);
  }
  // A plain fallback when the helper isn't running: read the brief's own words.
  function localGuess(text) {
    const t = text.toLowerCase(), cad = /\b(daily|every day)\b/.test(t) ? "daily" : /\b(weekly|every week)\b/.test(t) ? "weekly" : /\b(monthly|every month)\b/.test(t) ? "monthly" : /\b(quarterly|every quarter)\b/.test(t) ? "quarterly" : "none";
    const kind = cad !== "none" || /track|over time/.test(t) ? "pulse" : /\b(collect|upload|copy of|checklist|form|template|spreadsheet|document)\b/.test(t) ? "collect" : /\b(why|how do|walk (me )?through|understand|explain|talk)\b/.test(t) ? "call" : "ask";
    const audience = audienceOptions().filter((o) => o.type !== "person" && t.includes(o.name.toLowerCase())).map((o) => ({ type: o.type, name: o.name }));
    const p = (D.processes || []).find((x) => t.includes(x.name.toLowerCase()) || t.includes(x.id));
    return { kind, cadence: cad, reason: "Read from the words in your brief.", audience, process: p ? p.id : "none" };
  }
  function localDraft(text, kind) {
    const g = localGuess(text), k = kind || g.kind, p = procOf(g.process) || (D.processes || []).find((x) => g.audience.some((a) => a.name === x.team));
    const docs = (text.match(/\b([A-Z][\w ]{2,40}(?:form|checklist|template|matrix|policy|spreadsheet))\b/g) || []).slice(0, 2);
    const first = text.split(/[.?!]/)[0];
    return { kind: k, title: first.slice(0, 70), goal: text, why: `Barry would like your help with this: ${first}.`, background: `The admin wrote: "${text}". Keep it short and friendly.`,
      process: p ? p.id : "none", step: p && p.steps && p.steps[0] ? (Array.isArray(p.steps[0]) ? p.steps[0][0] : p.steps[0]) : "",
      questions: k === "pulse" ? ["How has this gone for you this week?", "What would make it easier?"] : ["Walk me through how you do this today.", "What makes it harder than it should be?", "What would someone new need to know?"],
      documents: k === "collect" ? (docs.length ? docs : ["The document you use for this"]) : docs, tools: p ? ((p.km || {}).systems || []).filter((x) => x !== "Internal KB") : [],
      cadence: g.cadence, minutes: k === "call" ? 12 : 4, audience: g.audience, due_days: 5, model: "" };
  }

  function lbSend() {
    const d = syncDraft(); if (!d) return;
    const kind = d.kind, p = procOf(d.process), qs = d.questions, docs = d.documents, title = d.title.trim();
    const err = !title && !d.goal.trim() ? "Tell Barry what to find out first, in the chat or in step 1."
      : !d.audience.length ? "Tag at least one person, group or department in step 2."
      : !kind ? "Pick the kind of task in step 3." : !title ? "Give the task a title at the top."
      : kind === "collect" && !docs.length ? "Name at least one document to collect in step 6." : kind !== "collect" && !qs.length ? "Add at least one question in step 5." : "";
    if (err) { ctx.toast(err); return; }
    if (kind === "call" && !canCall()) { ctx.toast("Calls with Barry aren't in this plan. Pick another kind of task, or change plan in Billing."); return; }
    const dept = d.audience.find((a) => a.type === "department"), person = d.audience.find((a) => a.type === "person");
    const team = dept ? dept.name : p ? p.team : person && empOf(person.name) ? empOf(person.name).dept : "your team";
    const t = raise({
      kind: LOOP_KINDS[kind].task, loop: `L-${String(Date.now()).slice(-4)}`, loopKind: kind, ...(d.cadence !== "none" ? { cadence: d.cadence } : {}),
      proc: p ? p.id : "", procName: p ? p.name : (d.step.trim() || "General"), team, people: headcount(d.audience), audience: d.audience,
      step: d.step.trim() || (p ? p.name : "General"), title, why: d.why.trim(), goal: d.goal.trim(), background: d.background.trim(), brief: d.brief || lp.brief,
      questions: qs, ...(docs.length ? { doc: docs[0], docs } : {}), tools: d.tools,
      ...(kind === "call" ? { duration: d.minutes || 12, slots: ["Now", "Today 16:00", "Tomorrow 10:30", "Fri 09:00"] } : {}),
      due: `in ${d.due_days || 5} days`, source: "You", feeds: ["Knowledge Base", ...(p ? ["Knowledge map", "Simulation"] : [])]
    });
    resetNew();
    location.hash = `#/tasks/${t.id}`;
  }

  // Tagging: a small search over people, groups and departments under the input.
  function sugFor(input, box, taken) {
    if (!box) return;
    const q = input.value.trim().toLowerCase();
    const opts = audienceOptions().filter((o) => !taken.some((a) => a.type === o.type && a.name === o.name) && (!q || o.label.toLowerCase().includes(q) || o.name.toLowerCase().includes(q) || o.sub.toLowerCase().includes(q))).slice(0, 7);
    box.hidden = !opts.length;
    box.innerHTML = opts.map((o) => `<button data-tk="lb-who-add" data-type="${o.type}" data-name="${esc(o.name)}">${icon(o.type === "person" ? "person" : "people", 13)}<span><b>${esc(o.label)}</b><small>${esc(o.sub)}</small></span></button>`).join("");
  }
  document.addEventListener("input", (ev) => {
    const el = ev.target;
    if (el.id === "tg-in") { lp.typed = el.value; tgGuess(); }
    if (el.id === "lb-who-in" && lp.draft) sugFor(el, $("#lb-sug"), lp.draft.audience);
    else if (el.closest && el.closest("#tg-main")) { syncDraft(); paintMeta(); }
  });
  document.addEventListener("focusin", (ev) => { if (ev.target.id === "lb-who-in" && lp.draft) sugFor(ev.target, $("#lb-sug"), lp.draft.audience); });
  document.addEventListener("focusout", (ev) => { if (ev.target.id === "lb-who-in") setTimeout(() => { const b = $("#lb-sug"); if (b && !b.contains(document.activeElement)) b.hidden = true; }, 180); });
  document.addEventListener("keydown", (ev) => {
    if (ev.target.id === "tg-in" && ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
      ev.preventDefault(); const v = ev.target.value; if (lp.busy || v.trim().length < 4) return; ev.target.value = ""; lp.typed = ""; tgSay(v);
    }
    if (ev.target.id === "lb-who-in" && ev.key === "Enter") { ev.preventDefault(); const first = $("#lb-sug button"); if (first) first.click(); }
  });
  function loopClick(k, el) {
    if (k === "tg-say") { const i = $("#tg-in"); if (i && !lp.busy && i.value.trim().length >= 4) { const v = i.value; i.value = ""; lp.typed = ""; tgSay(v); } }
    else if (k === "tg-sug") tgSay(el.dataset.q);
    else if (k === "tg-kind") { syncDraft(); lp.draft.kind = el.dataset.v; lp.kindPicked = true; const r = $("#tg-kinds"); if (r) r.innerHTML = kindsHTML(lp.draft); paintMeta(); }
    else if (k === "tg-fold") { const s = el.closest(".tg-sec"), f = s.classList.toggle("folded"); el.setAttribute("aria-expanded", String(!f)); }
    else if (k === "tg-new") { resetNew(); refresh(); }
    else if (k === "lb-who-add") { lp.draft.audience.push({ type: el.dataset.type, name: el.dataset.name }); lbWhoPaint(); const i = $("#lb-who-in"); if (i) i.focus(); }
    else if (k === "lb-who-x") { lp.draft.audience.splice(+el.dataset.i, 1); lbWhoPaint(); }
    else if (k === "lb-row-x") { const li = el.closest("li"); if (li.parentElement.children.length > 1) li.remove(); else li.querySelector("input").value = ""; syncDraft(); paintMeta(); }
    else if (k === "lb-row-add") { $(`#${el.dataset.list}`).insertAdjacentHTML("beforeend", `<li><input class="set-input" placeholder="${esc(el.dataset.ph)}"><button class="icon-btn" data-tk="lb-row-x" aria-label="Remove">${icon("x", 14)}</button></li>`); $(`#${el.dataset.list} li:last-child input`).focus(); }
    else if (k === "lb-send") lbSend();
    else return false;
    return true;
  }

  /* ── Ready-made tasks: from what Barry saw, and from the chat builder ── */
  function raiseDoc(p, docName) {
    const d = ((D.docsSeen || {})[p.id] || []).find((x) => x[0] === docName);
    const t = raise({ kind: "upload", loopKind: "collect", proc: p.id, procName: p.name, team: p.team, people: d ? d[4] : Math.max(3, Math.round(p.people * 0.4)), step: d ? d[2] : p.name, doc: docName, app: d ? d[1] : "", title: `Upload the ${bare(docName)}`,
      why: d ? `Barry Monitor saw a document called “${bare(docName)}” filled in ${d[3]} times last week during ${p.name}, at the ${d[2]} step. It isn't in the knowledge base yet, so agents can't follow it.` : `Barry needs ${docName} to map ${p.name}.`,
      feeds: ["Knowledge Base", "Knowledge map", "Simulation"] });
    if (d) d[5] = t.id;
    return t;
  }
  function raiseQ(p, step, n) {
    return raise({ kind: "question", loopKind: "ask", proc: p.id, procName: p.name, team: p.team, people: Math.max(3, Math.round(p.people * 0.4)), step,
      title: `Why do runs go to “${step}”?`, why: `${n} of ${p.runs} runs of ${p.name} last week took the “${step}” path. Barry can see that it happens, not why.`,
      questions: [`When do you take the “${step}” path instead of the usual one?`, "Is there a rule or a limit behind it?", "What would an agent need to know to do it the way you do?"] });
  }
  const SLOTS = ["Now", "Today 16:00", "Tomorrow 10:30", "Fri 09:00"];
  const callFor = (p) => ({ kind: "call", loopKind: "call", proc: p.id, procName: p.name, team: p.team, people: Math.max(3, Math.round(p.people * 0.3)), step: p.name,
    title: `12-minute call with Barry about ${p.name}`, why: `Barry has mapped ${p.name} from observed work. A short call fills the gaps: the exceptions, the rules and who decides.`,
    questions: ["Walk me through a normal run, start to finish.", "What happens when something doesn't fit?", "Who do you go to when you're stuck?"], duration: 12, slots: SLOTS });
  const pulseFor = (p) => ({ kind: "question", loopKind: "pulse", cadence: "monthly", proc: p.id, procName: p.name, team: p.team, people: Math.max(3, Math.round(p.people * 0.4)), step: p.name,
    title: `Monthly check-in on ${p.name}`, why: `Two quick questions each month, so Barry notices when ${p.name} changes.`,
    questions: ["What changed in how you do this since last month?", "What got harder or slower?"] });
  let SUG = [];
  function suggestions() {
    const ps = (D.processes || []).filter((p) => p.status === "analysed"), seen = (f) => st.tasks.some(f), docs = [], asks = [], calls = [], pulses = [];
    ps.forEach((p) => {
      ((D.docsSeen || {})[p.id] || []).forEach((d) => { if (!d[5] && !seen((t) => t.kind === "upload" && t.doc === d[0])) docs.push({ k: "collect", tone: "amber", people: d[4] || Math.max(3, Math.round(p.people * 0.4)), title: `Collect the ${bare(d[0])}`, d: `Seen filled in ${d[3]} times last week at “${d[2]}”, in ${p.name}. It isn't in the Knowledge Base yet.`, team: p.team, run: () => raiseDoc(p, d[0]) }); });
      (p.variants || []).filter((v) => v[1] >= 10).forEach((v) => { if (!seen((t) => t.proc === p.id && t.step === v[0] && t.kind !== "upload")) asks.push({ k: "ask", tone: "sky", people: Math.max(3, Math.round(p.people * 0.4)), title: `Why runs go to “${v[0]}”`, d: `${v[1]} of ${p.runs} runs of ${p.name} took this path last week. Barry can see it, not why.`, team: p.team, run: () => raiseQ(p, v[0], v[1]) }); });
      if (canCall() && !seen((t) => t.proc === p.id && t.kind === "call")) calls.push({ k: "call", tone: "barry", people: Math.max(3, Math.round(p.people * 0.3)), title: `Talk through ${p.name}`, d: `A 12-minute call with ${p.team} to fill the gaps in the knowledge map.`, team: p.team, run: () => raise(callFor(p)) });
      if (!seen((t) => t.proc === p.id && t.loopKind === "pulse")) pulses.push({ k: "pulse", tone: "sage", people: Math.max(3, Math.round(p.people * 0.4)), title: `Monthly check-in on ${p.name}`, d: `Two questions to ${p.team} each month, so Barry notices when the work changes.`, team: p.team, run: () => raise(pulseFor(p)) });
    });
    const out = [], lists = [docs, asks, calls, pulses];
    for (let i = 0; lists.some((l) => l.length); i = (i + 1) % 4) if (lists[i].length) out.push(lists[i].shift());
    return (SUG = out);
  }
  const KIND_NAME = { collect: "Collect documents", ask: "Ask questions", call: "Call with Barry", pulse: "Pulse" };
  const SUG_PER = 6;
  // How many people a suggestion goes to: the same number the task gets when it's run. Under 10 stays vague,
  // like everywhere else in Tasks.
  const pplChip = (n) => (n ? `<span class="tk-ppl" title="People this task goes to">${icon("people", 13)}${n < 10 ? "Under 10" : n} ${n === 1 ? "person" : "people"}</span>` : "");
  function sugGrid() {
    const pages = Math.max(1, Math.ceil(SUG.length / SUG_PER));
    ui.sugPage = Math.min(Math.max(0, ui.sugPage), pages - 1);
    const from = ui.sugPage * SUG_PER;
    return SUG.slice(from, from + SUG_PER).map((x, n) => { const i = from + n; return `<section class="card card-pad rep tk-pre"><div class="tk-pre-top">${orb(x.tone, true)}${pplChip(x.people)}</div><b>${esc(x.title)}</b><p>${esc(x.d)}</p>
        <div class="rep-foot"><button class="btn btn-sm btn-primary" data-tk="preset" data-i="${i}">Run ${icon("arrow", 14)}</button><span class="tk-kindtag t-${x.tone}">${KIND_NAME[x.k]} · ${esc(x.team)}</span></div></section>`; }).join("");
  }
  function sugNav() {
    const pages = Math.ceil(SUG.length / SUG_PER); if (pages < 2) return "";
    const from = ui.sugPage * SUG_PER + 1, to = Math.min(SUG.length, from + SUG_PER - 1);
    return `<span class="tk-sug-nav"><span class="tk-sug-count">${from}–${to} of ${SUG.length}</span><button class="icon-btn tk-sug-arrow prev" data-tk="sug-page" data-d="-1" aria-label="Previous suggestions" ${ui.sugPage === 0 ? "disabled" : ""}>${icon("chevron", 16)}</button><button class="icon-btn tk-sug-arrow" data-tk="sug-page" data-d="1" aria-label="More suggestions" ${ui.sugPage >= pages - 1 ? "disabled" : ""}>${icon("chevron", 16)}</button></span>`;
  }
  function presetsHTML() {
    const list = suggestions();
    if (!list.length) return "";
    return `<div class="section-head tk-sug-head"><h2>Suggested by Barry</h2><p>From what Barry Monitor saw last week. Run one and it goes straight to the Barry app.</p><span id="tk-sug-nav">${sugNav()}</span></div>
      <div class="grid g-3 rep-grid tk-pre-grid" id="tk-sug-grid">${sugGrid()}</div>`;
  }

  /* Helpers for the chat task builder in ember-chat.js: who can get a task, what it can be about, and the task itself. */
  const builder = {
    teams: () => depts().map((d) => ({ v: d, l: d, n: deptSize(d) })).sort((a, b) => b.n - a.n).slice(0, 6),
    topics(team, kind) {
      const ps = (D.processes || []).filter((p) => p.team === team && p.status === "analysed"), out = [];
      ps.forEach((p) => {
        if (kind === "collect") ((D.docsSeen || {})[p.id] || []).forEach((d) => out.push({ l: bare(d[0]), proc: p.id, doc: d[0], step: d[2] }));
        else (p.variants || []).filter((v) => v[1] >= 10).forEach((v) => out.push({ l: `Why runs go to “${v[0]}”`, proc: p.id, step: v[0], runs: v[1] }));
        out.push({ l: kind === "collect" ? `Any checklist or form used in ${p.name}` : `How ${team} handles ${p.name}`, proc: p.id, step: p.name });
      });
      return out.slice(0, 5);
    },
    make(kind, team, topic) {
      // Typed requests start with a verb ("Collect the checklist…"); the task's own wording supplies that.
      const text = topic.proc ? topic.l : topic.l.replace(/^(please\s+)?(collect|upload|get|gather|request|ask(\s+(for|about))?|find\s+out(\s+about)?|check(\s+on)?|talk(\s+to\s+\S+)?(\s+about)?)\s+/i, "").replace(/^./, (c) => c.toUpperCase());
      const p = topic.proc ? procOf(topic.proc) : (D.processes || []).find((x) => x.team === team), step = topic.step || (p ? p.name : "General");
      const base = { proc: p ? p.id : "", procName: p ? p.name : "General", team, people: deptSize(team), audience: [{ type: "department", name: team }], loopKind: kind, step, goal: text, source: "You", feeds: ["Knowledge Base", ...(p ? ["Knowledge map", "Simulation"] : [])] };
      const qs = topic.runs ? [`When do you take the “${topic.step}” path instead of the usual one?`, "Is there a rule or a limit behind it?", "What would an agent need to know to do it the way you do?"]
        : [`Walk me through ${/^how /i.test(text) ? text.replace(/^how [^ ]+ /i, "how you ").replace(/\.$/, "") : `how you handle ${text.toLowerCase().replace(/\.$/, "")}`}.`, "What makes it harder than it should be?", "What would someone new need to know?"];
      if (kind === "collect") { const doc = topic.doc || (/^(the|any|a|an)\s/i.test(text) ? text.replace(/^(any|a|an)\s/i, "The ") : `The ${text.replace(/^./, (c) => c.toLowerCase())}`); return Object.assign(base, { kind: "upload", doc, title: topic.doc ? `Upload the ${bare(doc)}` : `Upload ${doc.replace(/^The /, "the ")}`, why: `Barry needs this to map ${p ? p.name : "the work"} properly. It goes to the Knowledge Base, tagged.` }); }
      if (kind === "pulse") return Object.assign(base, { kind: "question", cadence: "monthly", title: `Monthly check-in: ${text}`, why: "Two quick questions each month, so Barry notices when the work changes.", questions: ["What changed in how you do this since last month?", "What got harder or slower?"] });
      if (kind === "call" && canCall()) return Object.assign(base, { kind: "call", duration: 12, slots: SLOTS, title: `12-minute call with Barry: ${text}`, why: `Barry can see the work but not the reasons. A short call fills the gaps.`, questions: qs });
      return Object.assign(base, { kind: "question", title: topic.runs ? `Why do runs go to “${topic.step}”?` : text.replace(/[.?]*$/, "?"), why: "Barry can see that it happens, not why. A few short answers fill the gap.", questions: qs });
    },
    send: (task) => raise(Object.assign({}, task)),
    // Open the full editor with this task filled in, to change the questions or anything else.
    edit(task) {
      resetNew();
      lp.draft = Object.assign(blankDraft(), { kind: task.loopKind, title: task.title, goal: task.goal || "", why: task.why || "", process: task.proc || "none", step: task.step || "", questions: task.questions || [], documents: task.doc ? [task.doc] : [], cadence: task.cadence || "none", minutes: task.duration || 0, audience: task.audience || [] });
      lp.kindPicked = true; lp.brief = task.goal || task.title;
      lp.msgs = [{ who: "barry", html: "<p>I brought this over from the chat. Change anything here, or tell me what to change.</p>" }];
      location.hash = "#/tasks/new";
    },
    toneOf, kindName: (k) => KIND_NAME[k]
  };

  /* ── Raise a task ──────────────────────────────────── */
  const close = () => $$(".wsm, .wsm-scrim").forEach((x) => x.remove());
  function openNew() {
    close();
    const ps = (D.processes || []).filter((p) => p.status === "analysed");
    document.body.insertAdjacentHTML("beforeend", `<div class="wsm-scrim" data-tk="close"></div><div class="wsm" role="dialog" aria-modal="true" aria-labelledby="tk-t">
      <div class="wsm-head"><h2 id="tk-t">Raise a task</h2><button class="x" data-tk="close" aria-label="Close">${icon("x", 16)}</button></div>
      <div class="wsm-body">
        <label class="set-field"><span>What do you need?</span><select class="ws-select" id="tk-kind">${Object.entries(KIND).map(([k, [l]]) => `<option value="${k}">${l}</option>`).join("")}</select></label>
        <label class="set-field"><span>Process</span><select class="ws-select" id="tk-proc">${ps.map((p) => `<option value="${p.id}">${esc(p.name)} · ${esc(p.team)}</option>`).join("")}</select></label>
        <label class="set-field"><span>Step</span><input class="set-input" id="tk-step" placeholder="For example: Issue refund"></label>
        <label class="set-field" id="tk-doc-f"><span>Document name</span><input class="set-input" id="tk-doc" placeholder="For example: Refund approval form.docx"><small>People see this name in the Barry app and upload the file under it.</small></label>
        <label class="set-field" id="tk-q-f" hidden><span>Questions, one per line</span><textarea class="set-input" id="tk-q" rows="3" placeholder="What makes you escalate a ticket?"></textarea></label>
        <p class="muted ws-fine">Sent to the people Barry saw doing this step, through the Barry app. You see how many, never who.</p><p class="am-err" id="tk-err" role="alert"></p></div>
      <div class="wsm-foot"><button class="btn btn-sm" data-tk="close">Cancel</button><button class="btn btn-primary btn-sm" data-tk="send">Send task</button></div></div>`);
    $("#tk-kind").focus();
  }
  function syncKind() { const k = $("#tk-kind").value; $("#tk-doc-f").hidden = k !== "upload"; $("#tk-q-f").hidden = k === "upload"; $("#tk-q-f > span").textContent = k === "context" ? "What should they explain?" : k === "call" ? "What should Barry ask on the call? One per line" : "Questions, one per line"; }
  function sendNew() {
    const kind = $("#tk-kind").value, p = procOf($("#tk-proc").value), step = $("#tk-step").value.trim(), doc = $("#tk-doc").value.trim(), q = $("#tk-q").value.split("\n").map((x) => x.trim()).filter(Boolean);
    const err = !step ? "Say which step this is about." : kind === "upload" && !doc ? "Give the document a name, so people know which file to upload." : kind !== "upload" && !q.length ? (kind === "context" ? "Say what they should explain." : kind === "call" ? "Write at least one thing Barry should ask." : "Write at least one question.") : "";
    if (err) { $("#tk-err").textContent = err; return; }
    const base = { kind, proc: p.id, procName: p.name, team: p.team, people: Math.max(3, Math.round(p.people * 0.4)), step, source: "an admin" };
    const t = raise(kind === "upload" ? Object.assign(base, { doc, title: `Upload the ${bare(doc)}`, why: `Barry needs ${doc} to map the ${step} step of ${p.name}.`, feeds: ["Knowledge Base", "Knowledge map", "Simulation"] })
      : kind === "call" ? Object.assign(base, { title: `15-minute call with Barry about ${step.toLowerCase()}`, why: `Barry needs to talk through the ${step} step of ${p.name}. A Barry agent asks the questions on a short call.`, questions: q, duration: 15, slots: ["Now", "Today 16:00", "Tomorrow 10:30", "Fri 09:00"] })
      : kind === "context" ? Object.assign(base, { title: `Explain how you handle ${step.toLowerCase()}`, why: `Barry needs to understand the ${step} step of ${p.name}.`, prompt: q.join(" ") })
      : Object.assign(base, { title: q[0].replace(/\?*$/, "?"), why: `Barry needs context on the ${step} step of ${p.name}.`, questions: q }));
    close(); location.hash = `#/tasks/${t.id}`;
  }

  /* ── Events ────────────────────────────────────────── */
  // Active task rows open and close in place: no re-render, so the page keeps its scroll position.
  document.addEventListener("click", (ev) => {
    const row = ev.target.closest(".at-row"); if (!row || ev.metaKey || ev.ctrlKey) return;
    ev.preventDefault();
    const item = row.closest(".at-item"), t = byId(row.dataset.id), wasOpen = item.classList.contains("on");
    $$(".at-item.on").forEach((x) => { if (x.closest(".at") === item.closest(".at")) { x.classList.remove("on"); const d = $(".at-x", x); if (d) d.remove(); const r = $(".at-row", x); r.setAttribute("aria-expanded", "false"); r.setAttribute("href", `#/tasks/${r.dataset.id}`); } });
    if (!wasOpen && t) { item.classList.add("on"); item.insertAdjacentHTML("beforeend", detail(t)); row.setAttribute("aria-expanded", "true"); row.setAttribute("href", "#/tasks"); }
    const crumb = $(".topbar .here"); if (crumb && /^T-/.test(crumb.textContent)) crumb.textContent = !wasOpen && t ? t.id : "Tasks";
    history.replaceState(null, "", !wasOpen && t ? `#/tasks/${t.id}` : "#/tasks");
  });
  const refresh = () => { const y = window.scrollY; ctx.route(); window.scrollTo(0, y); };
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-tk]"); if (!el || el.matches("input")) return;
    const k = el.dataset.tk;
    if (k === "lp-focus") { const b = $("#tg-in"); if (b) b.focus(); return; }
    if (loopClick(k, el)) return;
    if (k === "close") close();
    else if (k === "new") openNew();
    else if (k === "send") sendNew();
    else if (k === "filter" || k === "kind") { ui[k] = el.dataset.v; if (/^#\/tasks\/T-/.test(location.hash)) location.hash = "#/tasks"; else refresh(); }
    else if (k === "remind") { const t = byId(el.dataset.id); t.reminded = "just now"; t.remindedTs = Date.now(); save(); ctx.toast(`Reminder sent to ${whoTo(t)} in the Barry app`); refresh(); }
    else if (k === "transcript") { ev.preventDefault(); openTranscript(el.dataset.id); }
    else if (k === "person") { ev.preventDefault(); openPerson(el.dataset.emp); }
    else if (k === "cancel") {
      const t = byId(el.dataset.id); if (el.dataset.confirm !== "1") { el.dataset.confirm = "1"; el.textContent = "Confirm cancel"; el.classList.add("confirm"); return; }
      st.tasks = st.tasks.filter((x) => x !== t); st.removed = [...(st.removed || []), t.id]; save(); ctx.toast(`Task ${t.id} cancelled`); refresh();
    } else if (k === "ask-doc") { raiseDoc(procOf(el.dataset.proc), el.dataset.doc); refresh(); }
    else if (k === "ask-q") { raiseQ(procOf(el.dataset.proc), el.dataset.step, +el.dataset.runs); refresh(); }
    else if (k === "sug-page") {
      ui.sugPage += +el.dataset.d;
      const g = $("#tk-sug-grid"), n = $("#tk-sug-nav"); if (g) g.innerHTML = sugGrid(); if (n) n.innerHTML = sugNav();
    } else if (k === "preset") {
      const x = SUG[+el.dataset.i]; if (!x) return;
      const t = x.run(); ctx.toast(`${t.id} sent to ${whoTo(t)} in the Barry app`); refresh();
    }
  });
  document.addEventListener("change", (ev) => {
    if (ev.target.id === "tk-kind") syncKind();
    if (ev.target.dataset && ev.target.dataset.tk === "auto") { st.auto = ev.target.checked; save(); ctx.toast(st.auto ? "Automatic task collection is on. Barry sends a task when it needs context." : "Automatic task collection is off. Tasks are sent by hand only."); }
  });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && $(".wsm [data-tk]")) close(); });
  // Answers sent from the Barry app (open in another tab on the same server) arrive here.
  window.addEventListener("storage", (ev) => {
    if (ev.key !== KEY) return;
    const before = new Set(st.tasks.filter((t) => t.status !== "open").map((t) => t.id));
    st = read() || st;
    const fresh = st.tasks.filter((t) => t.status !== "open" && !before.has(t.id));
    settle();
    if (fresh.length && ctx) ctx.toast(`${fresh[0].id} ${fresh[0].status === "done" ? "answered" : "declined"} in the Barry app: ${fresh[0].title}`);
    if (ctx && /^#\/(tasks|process)/.test(location.hash)) refresh();
    else { const n = $(".nav a[data-nav='#/tasks'] .count"); if (n) { n.textContent = openCount(); n.hidden = !openCount(); } }
  });

  (window.BARRY_EXT = window.BARRY_EXT || []).push((c) => { ctx = c; c.pages.tasks = (id) => page(id); c.TITLES.tasks = "Tasks"; });
  // For Barry Ember: read the tasks, the suggestions and switch automatic collection (each with the same effect as the page).
  window.BARRY_TASKS = { openCount, docsCard, askCard, withDocs, callsCard, glyph, builder,
    list: () => st.tasks, auto: () => st.auto !== false, setAuto: (on) => { st.auto = !!on; save(); },
    suggestions: () => suggestions().map((x, i) => ({ i, title: x.title, kind: KIND_NAME[x.k], team: x.team, people: x.people })),
    runSuggestion: (i) => { if (!SUG.length) suggestions(); const x = SUG[i]; if (!x) return null; const t = x.run(); return { id: t.id, to: whoTo(t), title: x.title }; } };
})();
