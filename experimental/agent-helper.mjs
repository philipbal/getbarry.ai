#!/usr/bin/env node
/* Barry agent helper — turns an admin's plain-words brief into a task loop for the Barry – Task Agent.
   The dashboard is a static page and can't hold an API key, so it calls this small local server, which
   calls OpenAI with the same key Barry Chat uses.

   Key: OPENAI_API_KEY if set, otherwise Barry's own key from the macOS Keychain (service
   "ai.barry.desktop", account "openai", the one saved in Barry › Settings). It's read when needed and kept
   in memory only; it is never written to disk or sent to the browser. macOS may ask once to allow access.

   Run:  node experimental/agent-helper.mjs        (listens on 127.0.0.1:8790)
   API:  GET  /health
         POST /loop/classify  { brief, catalog }  → { kind, cadence, reason, audience[], process }
         POST /loop/draft     { brief, kind?, catalog } → the loop draft (see DRAFT_SCHEMA)
   Only pages served from localhost / 127.0.0.1 may call it. Staff names are never sent: the catalog the
   dashboard sends holds pseudonyms, roles and teams only. */
import http from "node:http";
import { execFile } from "node:child_process";

const PORT = +(process.env.PORT || 8790);
const OPENAI = "https://api.openai.com/v1";

/* ── Key ─────────────────────────────────────────────── */
let cachedKey = null;
function keychainKey() {
  return new Promise((resolve) => {
    execFile("security", ["find-generic-password", "-s", "ai.barry.desktop", "-a", "openai", "-w"], { timeout: 60_000 },
      (err, out) => resolve(err ? null : String(out).trim() || null));
  });
}
async function apiKey() {
  if (cachedKey) return cachedKey;
  cachedKey = process.env.OPENAI_API_KEY || (await keychainKey());
  return cachedKey;
}

/* ── Models: the newest GPT for drafting, the newest GPT mini for the live guess (as Barry Chat picks them) ── */
let models = null;
function rank(id) {
  const m = String(id).match(/^gpt-(\d+)(?:\.(\d+))?(?:-([a-z]+))?$/);
  if (!m || /^(nano|pro|codex|chat|audio|realtime|search|image|transcribe|tts|preview|latest)$/.test(m[3] || "")) return null;
  return { fam: m[3] === "mini" ? "mini" : "main", score: +m[1] * 100 + (+m[2] || 0) + (m[3] && m[3] !== "mini" ? -0.1 : 0) };
}
async function pickModels(key) {
  if (models) return models;
  models = { main: "gpt-4o", mini: "gpt-4o-mini" };
  try {
    const r = await fetch(`${OPENAI}/models`, { headers: { Authorization: `Bearer ${key}` } });
    if (r.ok) {
      const ids = ((await r.json()).data || []).map((m) => m.id);
      const best = (fam) => ids.map((id) => ({ id, r: rank(id) })).filter((x) => x.r && x.r.fam === fam).sort((a, b) => b.r.score - a.r.score)[0];
      const main = best("main"), mini = best("mini");
      if (main) models.main = main.id;
      models.mini = mini ? mini.id : models.main;
    }
  } catch { /* keep the defaults */ }
  return models;
}

async function chatJSON(which, system, user, name, schema) {
  const key = await apiKey();
  if (!key) throw Object.assign(new Error("No OpenAI key. Save one in Barry › Settings, or start the helper with OPENAI_API_KEY."), { code: "no_key" });
  const m = await pickModels(key);
  const r = await fetch(`${OPENAI}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: m[which],
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
      response_format: { type: "json_schema", json_schema: { name, strict: true, schema } }
    })
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error((body.error && body.error.message) || `OpenAI returned ${r.status}`), { code: "openai" });
  return { model: m[which], data: JSON.parse(body.choices?.[0]?.message?.content || "{}") };
}

/* ── What a loop is ──────────────────────────────────── */
const KINDS = {
  collect: "Collect documents: Barry asks the people who use a form, checklist, spreadsheet or policy to upload it. Best when the admin names documents or says collect / gather / get a copy.",
  ask: "Ask questions: a short set of written questions people answer in the Barry app, once. Best for one clear question set.",
  call: "Call with Barry: Barry talks it through with each person by voice in a 10-15 minute call and probes for detail. Best for why / how / walk me through / understand properly.",
  pulse: "Pulse: the same two or three quick questions repeated on a schedule to see a trend. Any stated cadence (daily, weekly, monthly, quarterly) or 'track over time' makes it a pulse."
};
const KIND_KEYS = Object.keys(KINDS);
const AUDIENCE = {
  type: "array",
  description: "Who should get it, as the admin named them: a person (their pseudonym, e.g. EMP-C07), a group or a department, matched to the catalog. Empty when the brief doesn't say.",
  items: { type: "object", additionalProperties: false, required: ["type", "name"], properties: { type: { type: "string", enum: ["person", "group", "department"] }, name: { type: "string" } } }
};
const CLASSIFY_SCHEMA = {
  type: "object", additionalProperties: false, required: ["kind", "cadence", "reason", "audience", "process"],
  properties: {
    kind: { type: "string", enum: KIND_KEYS },
    cadence: { type: "string", enum: ["none", "daily", "weekly", "monthly", "quarterly"] },
    reason: { type: "string", description: "One short plain sentence for the admin: what in the brief decided it. Call it a task, never a loop." },
    audience: AUDIENCE,
    process: { type: "string", description: "The id of the catalog process this is about, or none." }
  }
};
const DRAFT_SCHEMA = {
  type: "object", additionalProperties: false,
  required: ["kind", "title", "goal", "why", "background", "process", "step", "questions", "documents", "tools", "cadence", "minutes", "audience", "due_days"],
  properties: {
    kind: { type: "string", enum: KIND_KEYS },
    title: { type: "string", description: "The task title staff see in the Barry app, 4-9 words, plain." },
    goal: { type: "string", description: "What the admin wants to find out or collect, one sentence, for the admin." },
    why: { type: "string", description: "Shown to staff on the task: one or two friendly sentences on why Barry is asking. Never mentions scoring or performance." },
    background: { type: "string", description: "The briefing Barry – Task Agent reads before every conversation, never shown to staff: the situation, who it is talking to, what the admin already knows, what to handle with care. Two to four short sentences." },
    process: { type: "string", description: "Catalog process id this belongs to, or none." },
    step: { type: "string", description: "The step of the process it is about, in a few words, or the topic." },
    questions: { type: "array", description: "3-6 short questions, one thing each, answerable out loud. For a pulse, 2-3. Open with an open question. Do not include a question about tools: Barry always confirms tools itself.", items: { type: "string" } },
    documents: { type: "array", description: "Documents Barry should ask people to upload, named as people would recognise them (with a file extension when obvious). Empty if none.", items: { type: "string" } },
    tools: { type: "array", description: "Apps people probably use for this, from the catalog process or the brief. Barry confirms them with each person.", items: { type: "string" } },
    cadence: { type: "string", enum: ["none", "daily", "weekly", "monthly", "quarterly"] },
    minutes: { type: "integer", description: "Rough minutes it takes a person: 2-5 for questions, 10-15 for a call." },
    audience: AUDIENCE,
    due_days: { type: "integer", description: "Days until it is due, usually 3-7." }
  }
};
const SYSTEM = `You set up task loops for Barry, a workplace platform. An admin describes in their own words what they want to find out or collect from their staff. Barry – Task Agent then guides each person through the task in the Barry app, by voice or chat: it asks the questions one at a time, asks for files to be uploaded, confirms which tools they use, and saves the answers to the company knowledge base, tagged by person, process and simulation.

Kinds of loop:
${KIND_KEYS.map((k) => `- ${k}: ${KINDS[k]}`).join("\n")}

Admins call these tasks: in any text the admin or staff read, say task, never loop.

Rules: questions must be concrete and answerable by the person doing the work; never ask two things in one question; never ask for personal data, passwords or customer details; nothing is used to score or rank anyone. Match processes, groups, departments and people only to what is in the catalog; never invent people.`;

const catalogText = (c = {}) => [
  `Company: ${c.org || "the company"}`,
  `Processes: ${(c.processes || []).map((p) => `${p.id} = ${p.name} (${p.team}; steps: ${(p.steps || []).join(", ")}; apps: ${(p.tools || []).join(", ")})`).join(" | ")}`,
  `Departments: ${(c.departments || []).join(", ")}`,
  `Groups: ${(c.groups || []).join(", ")}`,
  `People (pseudonyms): ${(c.people || []).map((p) => `${p.id} (${p.role}, ${p.dept})`).join(", ")}`
].join("\n").slice(0, 9000);

/* ── HTTP ────────────────────────────────────────────── */
const okOrigin = (o) => /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(o || "");
function send(res, origin, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json", ...(okOrigin(origin) ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {}) });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on("data", (c) => { n += c.length; if (n > 64_000) { reject(new Error("Too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); } catch { reject(new Error("Bad JSON")); } });
  });
}

http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (req.method === "OPTIONS") {
    res.writeHead(okOrigin(origin) ? 204 : 403, okOrigin(origin) ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" } : {});
    return res.end();
  }
  if (origin && !okOrigin(origin)) return send(res, origin, 403, { error: "Only local pages can use the Barry agent helper." });
  try {
    if (req.method === "GET" && (req.url === "/health" || req.url === "/")) {
      const key = await apiKey();
      const m = key ? await pickModels(key) : null;
      if (req.url === "/" && !origin) { res.writeHead(200, { "Content-Type": "text/html" }); return res.end(`<!doctype html><meta charset="utf-8"><title>Barry agent helper</title><body style="font:15px system-ui;padding:32px;color:#2A2622"><h1 style="font-size:20px">Barry agent helper is running</h1><p>${key ? `Using Barry's OpenAI key. Drafts with <b>${m.main}</b>, guesses with <b>${m.mini}</b>.` : "No OpenAI key found. Save one in Barry › Settings, or start this with OPENAI_API_KEY."}</p><p>Leave this running while you use Tasks in the dashboard.</p></body>`); }
      return send(res, origin, 200, { ok: !!key, models: m });
    }
    if (req.method === "POST" && req.url === "/loop/classify") {
      const b = await readBody(req), brief = String(b.brief || "").slice(0, 2000);
      if (brief.trim().length < 8) return send(res, origin, 400, { error: "Brief too short" });
      const out = await chatJSON("mini", SYSTEM + "\n\nClassify the brief quickly. A stated cadence makes it a pulse.", `${catalogText(b.catalog)}\n\nBrief: ${brief}`, "loop_guess", CLASSIFY_SCHEMA);
      return send(res, origin, 200, { ...out.data, model: out.model });
    }
    if (req.method === "POST" && req.url === "/loop/draft") {
      const b = await readBody(req), brief = String(b.brief || "").slice(0, 4000);
      if (brief.trim().length < 8) return send(res, origin, 400, { error: "Brief too short" });
      const forced = KIND_KEYS.includes(b.kind) ? `\n\nThe admin chose the kind: ${b.kind}. Use it.` : "";
      const out = await chatJSON("main", SYSTEM + forced, `${catalogText(b.catalog)}\n\nWhat the admin wants to find out or collect:\n${brief}`, "loop_draft", DRAFT_SCHEMA);
      if (forced) out.data.kind = b.kind;
      return send(res, origin, 200, { ...out.data, model: out.model });
    }
    send(res, origin, 404, { error: "Not found" });
  } catch (err) {
    send(res, origin, err.code === "no_key" ? 503 : 502, { error: err.message, code: err.code || "error" });
  }
}).on("error", (err) => {
  if (err.code === "EADDRINUSE") { console.log(`Barry agent helper is already running on http://127.0.0.1:${PORT}. Nothing to do: the dashboard uses that one.`); process.exit(0); }
  throw err;
}).listen(PORT, "127.0.0.1", () => console.log(`Barry agent helper on http://127.0.0.1:${PORT}`));
