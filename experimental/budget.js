/* HR costs and company financials: what every department costs, what the company earns, and what an hour of time is worth.
 *
 * HR costs come from a CSV (one row per employee and per department) or are typed in by hand, one line per
 * department (people, average salary, employer costs, weekly hours); both give the same department totals.
 *
 * One CSV, filled in from HR, payroll and finance, with two kinds of row (column row_type):
 *   employee   · employee_id, department, role, annual_salary_eur, employer_costs_pct, hours_per_week
 *   department · department, other_costs_eur (software, contractors, office, overheads a year),
 *                annual_budget_eur (the approved budget), target_margin_pct (mark-up used to price an hour)
 * A file without row_type is read as employee rows only, so the older salaries template still works.
 *
 *   staff cost a year      = Σ annual salary × (1 + employer costs %)
 *   hours worked a year    = Σ hours per week × working weeks (D.blueprint.weeks, 46)
 *   cost per hour          = (staff cost + other costs) ÷ hours worked        (fully loaded)
 *   price per hour         = cost per hour × (1 + target margin %)
 *   revenue per hour       = revenue, rolling 12 months ÷ (FTE × average hours a week × working weeks)
 *
 * The Blueprint's hourly cost (D.blueprint.hourCost) becomes the company's fully loaded cost per hour, and each
 * process is priced at its own department's rate.
 *
 * Privacy: read in this browser and sent nowhere. Only department totals are kept; individual rows are dropped
 * once added up, and name or email columns are ignored. A department under 10 people never shows its own staff
 * cost or rate: it is pooled with the other small departments, or uses the company rate.
 */
(function () {
  "use strict";
  const D = window.BARRY;
  if (!D || !D.blueprint) return;

  const MIN_GROUP = 10, DEFAULT_ONCOST = 25, MAX_BYTES = 5 * 1024 * 1024;
  const COLS = ["row_type", "department", "employee_id", "role", "annual_salary_eur", "employer_costs_pct", "hours_per_week", "other_costs_eur", "annual_budget_eur", "target_margin_pct"];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n, d = 0) => Number(n).toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });
  const eur = (n, d = 0) => `${n < 0 ? "−" : ""}€${fmt(Math.abs(n), d)}`;
  const eurK = (n) => (Math.abs(n) >= 1e6 ? `${n < 0 ? "−" : ""}€${fmt(Math.abs(n) / 1e6, 2)}M` : `${n < 0 ? "−" : ""}€${fmt(Math.abs(n) / 1000)}k`);
  const ic = (n, s) => (window.BARRY_ICONS ? window.BARRY_ICONS.icon(n, s) : "");
  const wsId = () => (window.BARRY_WS ? window.BARRY_WS.dataWs() : "acme");
  const key = () => `barry.pay.${wsId()}`;
  const WEEKS = () => D.blueprint.weeks || 46;
  const r2 = (x) => Math.round(x * 100) / 100;

  /* ── Stored summary: department totals only ──────────── */
  const load = () => { try { return JSON.parse(localStorage.getItem(key()) || "null"); } catch { return null; } };
  const save = (v) => { try { if (v) localStorage.setItem(key(), JSON.stringify(v)); else localStorage.removeItem(key()); } catch { /* storage full or blocked */ } };

  const sum = (list) => list.reduce((a, [, d]) => ({ ppl: a.ppl + d.ppl, cost: a.cost + d.cost, hours: a.hours + d.hours, other: a.other + (d.other || 0), budget: a.budget + (d.budget || 0) }), { ppl: 0, cost: 0, hours: 0, other: 0, budget: 0 });
  const loaded = (x) => (x.cost + (x.other || 0)) / x.hours;
  // Departments of 10+ keep their own figures; smaller ones are pooled so no one's pay can be worked out.
  function rates(s = load()) {
    if (!s || !s.depts) return null;
    const all = Object.entries(s.depts), tot = sum(all);
    if (!tot.hours || tot.ppl < MIN_GROUP) return null;
    // Rows with costs but no employees (say, Facilities) have no hours: their costs spread over the company rate.
    const big = all.filter(([, d]) => d.ppl >= MIN_GROUP), small = all.filter(([, d]) => d.ppl > 0 && d.ppl < MIN_GROUP), costOnly = all.filter(([, d]) => !d.ppl), pool = sum(small);
    const company = loaded(tot), poolOwn = pool.ppl >= MIN_GROUP && pool.hours > 0, poolRate = poolOwn ? loaded(pool) : company;
    const by = {}, price = {};
    big.forEach(([n, d]) => { const k = n.toLowerCase(); by[k] = loaded(d); if (d.margin != null) price[k] = by[k] * (1 + d.margin / 100); });
    small.forEach(([n, d]) => { const k = n.toLowerCase(); by[k] = poolRate; if (d.margin != null) price[k] = poolRate * (1 + d.margin / 100); });
    // Company price: hours-weighted over the departments that have a target margin.
    const priced = all.filter(([n, d]) => price[n.toLowerCase()] != null && d.hours), ph = priced.reduce((a, [, d]) => a + d.hours, 0);
    const companyPrice = ph ? priced.reduce((a, [n, d]) => a + price[n.toLowerCase()] * d.hours, 0) / ph : null;
    // Against budget: only the departments that have one, so a single budget isn't set against everyone's cost.
    const budgeted = all.filter(([, d]) => d.budget > 0), budgetCost = budgeted.reduce((a, [, d]) => a + d.cost + (d.other || 0), 0);
    return { company, companyPrice, priceShare: tot.hours ? ph / tot.hours : 0, by, price, tot, big, small, costOnly, pool, poolOwn, poolRate, budgetCost, budgetedAll: budgeted.length === all.length, budgetedN: budgeted.length };
  }
  const companyRate = () => { const r = rates(); return r ? r2(r.company) : null; };
  const rateFor = (team) => { const r = rates(); if (!r) return null; const v = r.by[String(team || "").toLowerCase()]; return r2(v == null ? r.company : v); };
  const priceFor = (team) => { const r = rates(); if (!r) return null; const v = r.price[String(team || "").toLowerCase()]; return v == null ? null : r2(v); };

  // Revenue per hour worked: what an hour of the company's time brings in (finance totals, no names).
  function revenuePerHour(r = rates()) {
    const rv = D.blueprint.revenue; if (!rv || !rv.last12 || !rv.fte) return null;
    const avgWeek = r && r.tot.ppl ? r.tot.hours / r.tot.ppl / WEEKS() : 40;
    return rv.last12 / (rv.fte * avgWeek * WEEKS());
  }

  /* ── The Blueprint's hourly cost follows the HR costs ─── */
  let base = D.blueprint.hourCost || 48;
  Object.defineProperty(D.blueprint, "hourCost", { configurable: true, enumerable: true, get: () => companyRate() || base, set: (v) => { base = v; } });

  /* ── Template ─────────────────────────────────────────── */
  function departments() {
    const bi = D.blueprint.bi, t = bi && bi.teams ? bi.teams.map((x) => x[0]) : [];
    if (t.length) return t;
    return (D.departments || []).map((d) => (typeof d === "string" ? d : d && d.name)).filter(Boolean);
  }
  function templateCsv() {
    const depts = departments().length ? departments() : ["Customer Service", "Finance"];
    const cell = (c) => (/[",;\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c));
    const rows = [
      ...depts.map((d) => ["department", d, "", "", "", "", "", "", "", ""]),
      ...depts.map((d, i) => ["employee", d, `EXAMPLE-${i + 1}`, "Example role", 52000, DEFAULT_ONCOST, 40, "", "", ""])
    ];
    return [COLS, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
  }
  function downloadTemplate() {
    const blob = new Blob(["﻿" + templateCsv()], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"), slug = String(D.org.name || "company").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    a.href = URL.createObjectURL(blob); a.download = `barry-hr-costs-template-${slug}.csv`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ── CSV reading ──────────────────────────────────────── */
  function splitCsv(text) {
    text = text.replace(/^﻿/, "");
    const first = text.split(/\r?\n/, 1)[0] || "", count = (ch) => first.split(ch).length - 1;
    const sep = count(";") > count(",") ? ";" : count("\t") > count(",") ? "\t" : ",";
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
      if (c === '"') q = true;
      else if (c === sep) { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += c;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((c) => c.trim() !== ""));
  }
  // "52,000" · "52.000,50" · "€ 52000" · "52 000" · "25%" → number; blank → NaN
  function num(v) {
    let s = String(v == null ? "" : v).replace(/[€$£%\s ']/g, "");
    if (!s) return NaN;
    const lc = s.lastIndexOf(","), ld = s.lastIndexOf(".");
    if (lc > -1 && ld > -1) s = lc > ld ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
    else if (lc > -1) s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    return Number(s);
  }
  const norm = (h) => String(h == null ? "" : h).trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  const ALIASES = {
    row_type: ["row_type", "type", "row", "kind"],
    employee_id: ["employee_id", "id", "employee", "emp_id", "staff_id", "pseudonym"],
    department: ["department", "dept", "team", "group", "cost_centre", "cost_center"],
    role: ["role", "job_title", "title", "position"],
    annual_salary_eur: ["annual_salary_eur", "annual_salary", "salary", "gross_salary", "base_salary", "salary_eur"],
    employer_costs_pct: ["employer_costs_pct", "employer_costs", "on_costs_pct", "oncosts", "on_costs", "employer_on_costs"],
    hours_per_week: ["hours_per_week", "weekly_hours", "contracted_hours", "hours"],
    other_costs_eur: ["other_costs_eur", "other_costs", "non_staff_costs", "non_staff_costs_eur", "overheads", "opex"],
    annual_budget_eur: ["annual_budget_eur", "annual_budget", "budget", "budget_eur"],
    target_margin_pct: ["target_margin_pct", "target_margin", "margin", "margin_pct", "markup", "markup_pct"]
  };
  const PERSONAL = /^(name|full_name|first_name|last_name|surname|email|e_mail|mail|phone|address|dob|date_of_birth|birth_date|national_id|ssn|iban)$/;

  function parse(text, file) {
    const rows = splitCsv(text);
    if (rows.length < 2) return { error: "The file has no rows under the header. Fill in one row per employee and one per department, then upload it again." };
    const head = rows[0].map(norm), col = {};
    Object.entries(ALIASES).forEach(([k, names]) => { const i = head.findIndex((h) => names.includes(h)); if (i > -1) col[k] = i; });
    const missing = ["department", "annual_salary_eur", "hours_per_week"].filter((k) => col[k] == null);
    if (missing.length) return { error: `The file needs these columns: ${missing.join(", ")}. Download the template to see the layout.` };
    const ignored = rows[0].filter((h, i) => PERSONAL.test(norm(h)) && !Object.values(col).includes(i)).map((h) => h.trim());
    const known = new Map(departments().map((d) => [d.toLowerCase(), d]));
    const depts = {}, problems = [], unknown = new Set(), seen = new Set();
    let used = 0, examples = 0, defaulted = 0, deptRows = 0;
    const get = (r, k) => (col[k] != null ? r[col[k]] : "");
    const deptOf = (raw) => { const d = known.get(raw.toLowerCase()) || raw; if (known.size && !known.has(raw.toLowerCase())) unknown.add(raw); return depts[d] || (depts[d] = { ppl: 0, cost: 0, hours: 0, other: 0, budget: 0 }); };
    rows.slice(1).forEach((r, i) => {
      const line = i + 2, type = norm(get(r, "row_type")) || "employee", deptRaw = String(get(r, "department") || "").trim();
      if (type.startsWith("dep")) {
        if (!deptRaw) { problems.push(`row ${line}: a department row with no department`); return; }
        const other = num(get(r, "other_costs_eur")), budget = num(get(r, "annual_budget_eur")), margin = num(get(r, "target_margin_pct"));
        if (isNaN(other) && isNaN(budget) && isNaN(margin)) return; // left blank: nothing to add
        if (!isNaN(other) && (other < 0 || other > 1e9)) { problems.push(`row ${line}: other costs should be euros a year`); return; }
        if (!isNaN(budget) && (budget < 0 || budget > 1e10)) { problems.push(`row ${line}: the budget should be euros a year`); return; }
        if (!isNaN(margin) && (margin < 0 || margin > 500)) { problems.push(`row ${line}: the target margin should be a percentage, such as 30`); return; }
        const d = deptOf(deptRaw); deptRows++;
        if (!isNaN(other)) d.other += other;
        if (!isNaN(budget)) d.budget += budget;
        if (!isNaN(margin)) d.margin = margin;
        return;
      }
      if (!type.startsWith("emp")) { problems.push(`row ${line}: row_type should be employee or department`); return; }
      const id = String(get(r, "employee_id") || "").trim();
      if (/^example/i.test(id)) { examples++; return; }
      if (id) { if (seen.has(id.toLowerCase())) { problems.push(`row ${line}: ${id} appears twice, only the first was counted`); return; } seen.add(id.toLowerCase()); }
      const sal = num(get(r, "annual_salary_eur")), hrs = num(get(r, "hours_per_week"));
      let on = num(get(r, "employer_costs_pct"));
      if (!deptRaw) { problems.push(`row ${line}: no department`); return; }
      if (!(sal > 0) || sal > 2000000) { problems.push(`row ${line}: the annual salary isn't a number in euros`); return; }
      if (!(hrs > 0) || hrs > 80) { problems.push(`row ${line}: hours per week should be between 1 and 80`); return; }
      if (!(on >= 0)) { on = DEFAULT_ONCOST; defaulted++; }
      if (on > 100) { problems.push(`row ${line}: employer costs should be a percentage, such as 25`); return; }
      const d = deptOf(deptRaw);
      d.ppl += 1; d.cost += sal * (1 + on / 100); d.hours += hrs * WEEKS(); used++;
    });
    if (!used) return { error: examples ? "Only the example employee rows are in the file. Replace them with your employees, then upload it again." : `No employee row could be used${problems.length ? `: ${problems.slice(0, 3).join("; ")}` : ""}.` };
    if (used < MIN_GROUP) return { error: `The file has ${used} ${used === 1 ? "person" : "people"}. Barry needs at least ${MIN_GROUP}, so no one's pay can be worked out from the result.` };
    // Departments with costs or a budget but no people can't have an hourly rate; they still count in the totals.
    Object.values(depts).forEach((d) => { d.cost = Math.round(d.cost); d.hours = Math.round(d.hours); d.other = Math.round(d.other); d.budget = Math.round(d.budget); });
    return { summary: { file: String(file || "budget.csv").slice(0, 120), at: Date.now(), used, deptRows, examples, defaulted, problems: problems.slice(0, 20), problemCount: problems.length, unknown: [...unknown], ignored, depts } };
  }

  /* ── HR costs by hand: one line per department ────────────────────────────
     For when there is no file to hand. Each line gives the same department totals a file does:
       staff cost = people × average salary × (1 + employer costs %)     hours = people × hours a week × working weeks
     The same rules apply: at least 10 people in all, and departments under 10 are pooled when shown. */
  let manualOpen = false, manualErr = "";
  const blankLine = () => ({ n: "", p: "", sal: "", on: String(DEFAULT_ONCOST), hrs: "40", other: "", budget: "", margin: "" });
  function manualLines() {
    const s = load();
    if (s && s.manual && Array.isArray(s.inputs) && s.inputs.length) return s.inputs;
    const bi = D.blueprint.bi, teams = bi && bi.teams ? bi.teams.map((t) => [t[0], t[1]]) : departments().map((n) => [n, ""]);
    return [...teams.map(([n, p]) => Object.assign(blankLine(), { n, p: p ? String(p) : "" })), blankLine()];
  }
  const PM_LABEL = { n: "Department", p: "People", sal: "Average salary", on: "Employer costs", hrs: "Hours a week", other: "Other costs", budget: "Budget", margin: "Margin" };
  const pmCell = (i, k, v, ph) => `<td><input class="pm-in${k === "n" ? " pm-name" : ""}" data-pm="${k}" data-i="${i}" value="${esc(v)}" placeholder="${ph}"${k === "n" ? "" : ' inputmode="decimal"'} aria-label="${PM_LABEL[k]}, line ${i + 1}"></td>`;
  const lineRow = (i, r) => `<tr>${pmCell(i, "n", r.n, "Department")}${pmCell(i, "p", r.p, "0")}${pmCell(i, "sal", r.sal, "52,000")}${pmCell(i, "on", r.on, "25")}${pmCell(i, "hrs", r.hrs, "40")}${pmCell(i, "other", r.other, "—")}${pmCell(i, "budget", r.budget, "—")}${pmCell(i, "margin", r.margin, "—")}</tr>`;
  function manualForm() {
    return `<div class="pay-manual" id="pay-manual">
      <div class="pm-head"><b>Enter HR costs by hand</b><small>One line per department: how many people, their average salary, employer costs and weekly hours. Leave the salary blank to leave a department out. Other costs, budget and margin are optional.</small></div>
      <div class="pay-table"><table class="table pm-table"><thead><tr><th>Department</th><th class="right">People</th><th class="right">Average salary <small>€ a year</small></th><th class="right">Employer costs <small>%</small></th><th class="right">Hours <small>a week</small></th><th class="right">Other costs <small>€ a year</small></th><th class="right">Budget <small>€ a year</small></th><th class="right">Margin <small>%</small></th></tr></thead>
        <tbody>${manualLines().map((r, i) => lineRow(i, r)).join("")}</tbody></table></div>
      ${manualErr ? `<p class="pay-err" role="alert">${esc(manualErr)}</p>` : ""}
      <div class="pay-foot"><button class="btn btn-sm btn-ghost" data-pay-manual-add>${ic("plus", 14)} Add a department</button><span class="pay-grow"></span><button class="btn btn-sm btn-ghost" data-pay-manual-cancel>Cancel</button><button class="btn btn-sm btn-primary" data-pay-manual-save>Save HR costs</button></div></div>`;
  }
  const readLines = () => [...document.querySelectorAll("#pay-manual tbody tr")].map((tr) => { const o = blankLine(); tr.querySelectorAll("[data-pm]").forEach((x) => { o[x.dataset.pm] = x.value.trim(); }); return o; });
  // Turn the typed lines into department totals, or say what to fix.
  function fromLines(lines) {
    const depts = {}, problems = []; let used = 0;
    lines.forEach((r) => {
      const n = r.n.trim(), p = num(r.p), sal = num(r.sal), onN = num(r.on), hrsN = num(r.hrs), other = num(r.other), budget = num(r.budget), margin = num(r.margin);
      const on = isNaN(onN) ? DEFAULT_ONCOST : onN, hrs = isNaN(hrsN) ? 40 : hrsN;
      if (isNaN(sal) && isNaN(other) && isNaN(budget)) return; // a line left blank
      if (!n) { problems.push("A line has figures but no department"); return; }
      if (!isNaN(sal)) {
        if (!(p >= 1) || p > 100000 || p % 1) { problems.push(`${n}: people should be a whole number`); return; }
        if (!(sal > 0) || sal > 2000000) { problems.push(`${n}: the average salary should be euros a year`); return; }
        if (on < 0 || on > 100) { problems.push(`${n}: employer costs should be a percentage, such as 25`); return; }
        if (!(hrs > 0) || hrs > 80) { problems.push(`${n}: hours a week should be between 1 and 80`); return; }
      }
      if (!isNaN(other) && other < 0) { problems.push(`${n}: other costs should be euros a year`); return; }
      if (!isNaN(budget) && budget < 0) { problems.push(`${n}: the budget should be euros a year`); return; }
      if (!isNaN(margin) && (margin < 0 || margin > 500)) { problems.push(`${n}: the margin should be a percentage, such as 30`); return; }
      const d = depts[n] || (depts[n] = { ppl: 0, cost: 0, hours: 0, other: 0, budget: 0 });
      if (!isNaN(sal)) { d.ppl += p; d.cost += Math.round(p * sal * (1 + on / 100)); d.hours += Math.round(p * hrs * WEEKS()); used += p; }
      if (!isNaN(other)) d.other += Math.round(other);
      if (!isNaN(budget)) d.budget += Math.round(budget);
      if (!isNaN(margin)) d.margin = margin;
    });
    if (problems.length) return { error: `${problems.slice(0, 3).join(". ")}.` };
    if (used < MIN_GROUP) return { error: `Add at least ${MIN_GROUP} people with an average salary, so no one's pay can be worked out.` };
    const known = new Set(departments().map((d) => d.toLowerCase()));
    return { summary: { manual: true, inputs: lines.filter((r) => r.n || r.sal || r.other || r.budget), file: "", at: Date.now(), used, deptRows: Object.keys(depts).length, examples: 0, defaulted: 0,
      problems: [], problemCount: 0, unknown: Object.keys(depts).filter((n) => known.size && !known.has(n.toLowerCase())), ignored: [], depts } };
  }
  function saveManual() {
    const out = fromLines(readLines());
    if (out.error) { manualErr = out.error; return rerender(); }
    save(out.summary); manualOpen = false; manualErr = ""; lastError = ""; rerender();
    const r = rates(); if (ctx && ctx.toast && r) ctx.toast(`HR costs saved for ${fmt(out.summary.used)} people · ${eur(r.company, 2)} an hour fully loaded`);
  }

  /* ── Views ────────────────────────────────────────────── */
  let lastError = "";
  const privacy = () => `<p class="pay-fine">${ic("eyeoff", 13)} Read in this browser and sent nowhere. Barry keeps only department totals and drops individual salaries once they are added up. Departments under ${MIN_GROUP} people are pooled. Leave names and emails out.</p>`;
  const steps = () => `<ol class="pay-steps">
      <li><span class="pay-n">1</span><div><b>Download the HR costs template</b><small>Your departments are filled in. Add a row per employee (salary, employer costs, weekly hours) and, on each department row, its other yearly costs, approved budget and target margin.</small></div>
        <button class="btn btn-sm" data-pay-template>${ic("download", 14)} Template (.csv)</button></li>
      <li><span class="pay-n">2</span><div><b>Upload the filled file</b><small>From HR, payroll and finance. A CSV saved from Excel works.</small></div>
        <label class="btn btn-sm btn-primary">Upload CSV<input type="file" accept=".csv,text/csv" data-pay-file hidden></label></li>
    </ol>
    <div class="pay-drop" data-pay-drop>Or drop the CSV here</div>
    ${lastError ? `<p class="pay-err" role="alert">${esc(lastError)}</p>` : ""}
    ${manualOpen ? manualForm() : `<div class="pay-alt"><span>No file to hand?</span><button class="btn btn-sm" data-pay-manual>${ic("plus", 14)} Enter figures by hand</button></div>`}`;
  const fileLine = (s) => `<div class="pay-foot"><span>${s.manual ? "Entered by hand" : `<span data-raw>${esc(s.file)}</span>`} · ${fmt(s.used)} people · ${s.manual ? `${Object.keys(s.depts).length} departments` : `${s.deptRows || 0} department row${s.deptRows === 1 ? "" : "s"}`} · ${new Date(s.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span><span class="pay-grow"></span>
      ${s.manual ? '<button class="btn btn-sm" data-pay-manual>Edit figures</button>' : ""}
      <label class="btn btn-sm">${s.manual ? "Upload a file" : "Replace file"}<input type="file" accept=".csv,text/csv" data-pay-file hidden></label>
      <button class="btn btn-sm btn-ghost" data-pay-template>${ic("download", 14)} Template</button>
      <button class="btn btn-sm btn-ghost" data-pay-remove>Remove</button></div>`;
  function notes(s) {
    const noPeople = Object.entries(s.depts).filter(([, d]) => !d.ppl).map(([n]) => n);
    return [
      s.examples ? `${s.examples} example row${s.examples === 1 ? " was" : "s were"} skipped.` : "",
      s.defaulted ? `${s.defaulted} employee row${s.defaulted === 1 ? " had" : "s had"} no employer costs, so ${DEFAULT_ONCOST}% was used.` : "",
      !s.deptRows && !s.manual ? "No department rows were filled in, so costs cover staff only and there is no budget or price yet." : "",
      s.manual ? "Entered by hand from department averages, so it is as accurate as those averages." : "",
      noPeople.length ? `No employees in ${esc(noPeople.join(", "))}, so ${noPeople.length === 1 ? "its" : "their"} costs count in the totals but have no hourly rate.` : "",
      ...(() => { const u = s.unknown.filter((n) => !noPeople.includes(n)); return [u.length ? `Not a Blueprint department, so its processes use the company rate: ${esc(u.join(", "))}.` : ""]; })(),
      (s.ignored || []).length ? `Ignored and not kept: ${esc(s.ignored.join(", "))}.` : "",
      s.problemCount ? `${s.problemCount} row${s.problemCount === 1 ? " was" : "s were"} left out: ${esc(s.problems.slice(0, 3).join("; "))}${s.problemCount > 3 ? "; …" : ""}.` : ""
    ].filter(Boolean);
  }
  const vsBudget = (budget, total) => (!budget ? "—" : Math.abs(budget - total) < 500 ? "On budget" : budget - total < 0 ? `<span class="pay-over">${eurK(total - budget)} over</span>` : `<span class="pay-under">${eurK(budget - total)} under</span>`);
  // The department table: cost against budget, and what an hour costs and should be priced at.
  function table(r) {
    const row = (label, d, rate, price, cls = "") => `<tr class="${cls}"><td>${label}</td><td class="right num">${d.ppl ? fmt(d.ppl) : "—"}</td><td class="right num">${d.cost ? eurK(d.cost) : "—"}</td><td class="right num">${d.other ? eurK(d.other) : "—"}</td>
        <td class="right num"><b>${eurK(d.cost + d.other)}</b></td><td class="right num">${d.budget ? eurK(d.budget) : "—"}</td><td class="right num">${vsBudget(d.budget, d.cost + d.other)}</td>
        <td class="right num"><b>${rate == null ? "—" : eur(rate, 2)}</b></td><td class="right num">${price == null ? (rate == null ? "—" : '<span class="muted">add a margin</span>') : `${eur(price, 2)}${d.margin != null ? ` <small>+${fmt(d.margin)}%</small>` : ""}`}</td></tr>`;
    const big = r.big.slice().sort((a, b) => loaded(b[1]) - loaded(a[1])).map(([n, d]) => row(esc(n), d, loaded(d), r.price[n.toLowerCase()] ?? null)).join("");
    const pool = r.small.length ? row(`${r.small.length} smaller department${r.small.length === 1 ? "" : "s"}, pooled <small>${esc(r.small.map(([n]) => n).join(", "))}${r.poolOwn ? "" : " · under 10 people, so priced at the company rate"}</small>`, r.pool, r.poolRate, null, "pay-pool") : "";
    const others = r.costOnly.map(([n, d]) => row(`${esc(n)} <small>no employees, so no hourly rate</small>`, d, null, null)).join("");
    const t = r.tot;
    return `<div class="pay-table"><table class="table"><thead><tr><th>Department</th><th class="right">People</th><th class="right">Staff cost</th><th class="right">Other costs</th><th class="right">Total cost</th><th class="right">Budget</th><th class="right">Against budget</th><th class="right">Cost per hour</th><th class="right">Price per hour</th></tr></thead>
      <tbody>${big}${pool}${others}</tbody>
      <tfoot><tr><td>${esc(D.org.name)}</td><td class="right num">${fmt(t.ppl)}</td><td class="right num">${eurK(t.cost)}</td><td class="right num">${t.other ? eurK(t.other) : "—"}</td><td class="right num">${eurK(t.cost + t.other)}</td><td class="right num">${t.budget ? eurK(t.budget) : "—"}</td>
        <td class="right num">${vsBudget(t.budget, r.budgetCost)}${t.budget && !r.budgetedAll ? `<small class="pay-sub">${r.budgetedN} with a budget</small>` : ""}</td><td class="right num">${eur(r.company, 2)}</td><td class="right num">${r.companyPrice == null ? "—" : eur(r.companyPrice, 2)}</td></tr></tfoot></table></div>`;
  }
  const how = () => `<p class="pay-how">Cost per hour is fully loaded: salaries, employer costs and the department's other costs, divided by hours worked (hours a week × ${WEEKS()} working weeks). Price per hour adds the department's target margin.</p>`;
  const noteList = (s) => { const n = notes(s); return n.length ? `<ul class="pay-notes">${n.map((x) => `<li>${x}</li>`).join("")}</ul>` : ""; };

  // On the build screen: one checklist of what the Blueprint needs, in the same list style as the
  // Knowledge Base. Monitor data, then HR costs (upload, enter by hand or skip), then financials (optional).
  // Each row takes a dropped CSV.
  function setup() {
    const s = load(), r = rates(s), st = finStats(), O = D.org;
    const skipped = !r && !!(s && s.skipped), hrOk = !!r || skipped;
    const mark = (state, n) => `<span class="bx-mark">${state === "is-done" ? ic("check", 12) : n}</span>`;
    const upload = (attr, primary) => `<label class="btn btn-sm${primary ? " btn-primary" : ""}">${ic("upload", 14)} Upload CSV<input type="file" accept=".csv,text/csv" ${attr} hidden></label>`;
    const date = (at) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

    const monitor = `<div class="bx-row is-done">${mark("is-done")}
        <div class="bx-main"><b>Barry Monitor is collecting</b><small>Day ${fmt(O.pilotDay)} of ${fmt(O.pilotDays)} · ${fmt(O.seatsLive)} laptops · enough data to build</small></div>
        <span class="bx-state">Ready</span></div>`;

    let hr;
    if (r) hr = `<div class="bx-row is-done" data-pay-drop>${mark("is-done")}
        <div class="bx-main"><b>HR costs</b><small>${s.manual ? "Entered by hand" : `<span data-raw>${esc(s.file)}</span>`} · ${fmt(Object.keys(s.depts).length)} departments · ${fmt(s.used)} people · ${eur(r.company, 2)} an hour fully loaded · ${date(s.at)}</small></div>
        <div class="bx-acts">${s.manual ? '<button class="btn btn-sm btn-ghost" data-pay-manual>Edit figures</button>' : ""}
          <label class="btn btn-sm btn-ghost">${s.manual ? "Upload a file" : "Replace"}<input type="file" accept=".csv,text/csv" data-pay-file hidden></label>
          <button class="btn btn-sm btn-ghost" data-pay-remove>Remove</button></div>
        ${manualOpen ? `<div class="bx-wide">${manualForm()}</div>` : `<details class="bx-more bx-foot"><summary>${ic("chevron", 12)} Cost per hour by department</summary>${table(r)}${how()}${noteList(s)}</details>`}
      </div>`;
    else if (skipped) hr = `<div class="bx-row is-skip" data-pay-drop>${mark("is-skip", "–")}
        <div class="bx-main"><b>HR costs skipped</b><small>Building on the €${fmt(base)} estimate. Cost figures stay estimates until you add them.</small></div>
        <div class="bx-acts"><button class="btn btn-sm" data-pay-remove>${ic("plus", 14)} Add HR costs</button></div></div>`;
    else hr = `<div class="bx-row is-now" data-pay-drop>${mark("is-now", 2)}
        <div class="bx-main"><b>Add your HR costs</b><small>The Blueprint prices every hour of work. With your HR costs it uses each department's real cost per hour, instead of a €${fmt(base)} average.</small></div>
        <div class="bx-acts"><button class="btn btn-sm btn-ghost" data-pay-template>${ic("download", 14)} Template</button>
          <button class="btn btn-sm btn-ghost" data-pay-manual>Enter by hand</button>${upload("data-pay-file", true)}</div>
        ${manualOpen ? `<div class="bx-wide">${manualForm()}</div>` : `<div class="bx-foot"><span>Fill in the template, then upload it or drop it on this row.</span><span class="bx-dot">·</span><button class="bx-link" data-pay-skip>Skip for now and use the €${fmt(base)} estimate</button></div>`}
      </div>`;
    if (lastError) hr = hr.replace(/<\/div>$/, `<p class="pay-err bx-foot" role="alert">${esc(lastError)}</p></div>`);

    let fin = st
      ? `<div class="bx-row is-done" data-fin-drop>${mark("is-done")}
        <div class="bx-main"><b>Company financials</b><small>${eurK(st.l12.rev)} revenue over the last 12 months${st.l12.op != null ? ` · ${eurK(st.l12.op)} operating profit (${pctTxt(st.om)})` : ""} · ${eurK(st.perFte)} per employee · <span data-raw>${esc(st.f.file)}</span></small></div>
        <div class="bx-acts"><label class="btn btn-sm btn-ghost">Replace<input type="file" accept=".csv,text/csv" data-fin-file hidden></label>
          <button class="btn btn-sm btn-ghost" data-fin-remove>Remove</button></div></div>`
      : `<div class="bx-row" data-fin-drop>${mark("", 3)}
        <div class="bx-main"><b>Add company financials <span class="bx-tag">Optional</span></b><small>Revenue, profit and headcount by month, quarter or year, so the Blueprint measures revenue and profit per employee and per hour from your own accounts.</small></div>
        <div class="bx-acts"><button class="btn btn-sm btn-ghost" data-fin-template>${ic("download", 14)} Template</button>${upload("data-fin-file", false)}</div></div>`;
    if (lastFinError) fin = fin.replace(/<\/div>$/, `<p class="pay-err bx-foot" role="alert">${esc(lastFinError)}</p></div>`);

    return `<section class="bx-setup" id="pay" aria-label="Before you build">
      <div class="bx-setup-h"><b>Before you build</b><span class="bx-count${hrOk ? " ok" : ""}"><i></i>${hrOk ? "Ready to build" : "1 step left"}</span></div>
      ${monitor}${hr}${fin}
      <p class="bx-fine">${ic("eyeoff", 13)} Read in this browser and sent nowhere. Barry keeps department and company totals only, pools departments under ${MIN_GROUP} people, and drops individual salaries once they are added up.</p>
    </section>`;
  }

  // In the built Blueprint: the Costs and financials tab — HR costs first, then the company financials.
  const tab = () => budgetTab() + finSection();
  function budgetTab() {
    const s = load(), r = rates(s);
    if (!r) return `<section class="section" style="margin-top:8px"><div class="card pay">
        <div class="pay-head"><div><h2>Add your HR costs</h2><p>${s && s.skipped ? `The Blueprint is using a €${fmt(base)} estimate for every hour.` : `Cost figures in the Blueprint use a €${fmt(base)} estimate until your HR costs are added.`} With them, every department gets its real cost per hour, its position against budget and a price per hour.</p></div></div>
        ${steps()}${privacy()}</div></section>`;
    const t = r.tot, total = t.cost + t.other, rph = revenuePerHour(r);
    const tile = (l, v, sub) => `<div class="card kpi"><span class="eyebrow">${l}</span><div class="v num">${v}</div><div class="d">${sub}</div></div>`;
    return `<section class="section" style="margin-top:8px">
      <div class="grid g-4">
        ${tile("Total cost a year", eurK(total), `${eurK(t.cost)} staff${t.other ? ` · ${eurK(t.other)} other` : ""}`)}
        ${tile("Against budget", vsBudget(t.budget, r.budgetCost), t.budget ? `budget ${eurK(t.budget)}${r.budgetedAll ? "" : ` · ${r.budgetedN} department${r.budgetedN === 1 ? "" : "s"} with a budget`}` : "add a budget for each department")}
        ${tile("Cost per hour", eur(r.company, 2), r.companyPrice != null ? `priced at ${eur(r.companyPrice, 2)} with margins` : "fully loaded, across the company")}
        ${tile("Revenue per hour worked", rph ? eur(rph, 2) : "—", rph ? `${eur(rph - r.company, 2)} above what the hour costs` : "connect finance to add revenue")}
      </div></section>
      ${manualOpen ? `<section class="section"><div class="card pay">${manualForm()}</div></section>` : ""}
      <section class="section"><div class="section-head"><h2>HR costs by department</h2><p>Cost against budget, and what an hour of each department's time costs and should be priced at</p></div>
        ${table(r)}${how()}
        ${r.companyPrice != null && r.priceShare < 0.999 ? `<p class="pay-how">The company price covers the ${fmt(r.priceShare * 100)}% of hours in departments with a target margin.</p>` : ""}
        ${noteList(s)}${fileLine(s)}
        ${lastError ? `<p class="pay-err" role="alert">${esc(lastError)}</p>` : ""}
        ${privacy()}</section>`;
  }

  /* ── Company financials ──────────────────────────────────────────────────────
     One row per period (a month, a quarter or a year) from the finance system: revenue, cost of sales,
     operating expenses, operating profit, net profit and headcount. Company totals only, no names.
       gross profit        = revenue − cost of sales
       operating profit    = as given, or revenue − cost of sales − operating expenses
       last 12 months      = the most recent 12 months of periods (scaled up to a year if fewer were given)
       revenue per FTE     = revenue in the last 12 months ÷ average FTE over them
       per hour worked     = ÷ (FTE × hours a year per FTE from the HR costs, or 40 a week × working weeks)
     With a file, the Blueprint's revenue per employee (D.blueprint.revenue) comes from it. */
  const FCOLS = ["period", "revenue_eur", "cost_of_sales_eur", "operating_expenses_eur", "operating_profit_eur", "net_profit_eur", "headcount_fte"];
  const FALIAS = {
    period: ["period", "month", "quarter", "year", "date", "fiscal_period"],
    revenue_eur: ["revenue_eur", "revenue", "turnover", "sales", "net_revenue", "income"],
    cost_of_sales_eur: ["cost_of_sales_eur", "cost_of_sales", "cogs", "cost_of_goods_sold", "direct_costs"],
    operating_expenses_eur: ["operating_expenses_eur", "operating_expenses", "opex", "overheads", "sg_a", "sga"],
    operating_profit_eur: ["operating_profit_eur", "operating_profit", "ebit", "operating_income"],
    net_profit_eur: ["net_profit_eur", "net_profit", "net_income", "profit_after_tax"],
    headcount_fte: ["headcount_fte", "fte", "headcount", "employees", "staff"]
  };
  const fkey = () => `barry.fin.${wsId()}`;
  const fload = () => { try { return JSON.parse(localStorage.getItem(fkey()) || "null"); } catch { return null; } };
  const fsave = (v) => { try { if (v) localStorage.setItem(fkey(), JSON.stringify(v)); else localStorage.removeItem(fkey()); } catch { /* storage full or blocked */ } };
  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const MLABEL = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  // "2026-03", "03/2026", "Mar 2026", "March-2026", "2026-Q1", "Q1 2026", "FY2025", "2025" → { start (month index), len, label }
  function period(raw) {
    const s = String(raw || "").trim().toLowerCase().replace(/\s+/g, " ");
    let m;
    if ((m = s.match(/^(\d{4})[-/.](\d{1,2})(?:[-/.]\d{1,2})?$/))) { const y = +m[1], mo = +m[2]; if (mo >= 1 && mo <= 12) return { start: y * 12 + mo - 1, len: 1, label: `${MLABEL[mo - 1]} ${y}` }; }
    if ((m = s.match(/^(\d{1,2})[-/.](\d{4})$/))) { const y = +m[2], mo = +m[1]; if (mo >= 1 && mo <= 12) return { start: y * 12 + mo - 1, len: 1, label: `${MLABEL[mo - 1]} ${y}` }; }
    if ((m = s.match(/^([a-z]{3})[a-z]*\.?[ -]?'?(\d{2}|\d{4})$/)) && MONTHS.includes(m[1])) { const y = m[2].length === 2 ? 2000 + +m[2] : +m[2], mo = MONTHS.indexOf(m[1]); return { start: y * 12 + mo, len: 1, label: `${MLABEL[mo]} ${y}` }; }
    if ((m = s.match(/^(\d{4})[ -]?q([1-4])$/))) return { start: +m[1] * 12 + (+m[2] - 1) * 3, len: 3, label: `Q${m[2]} ${m[1]}` };
    if ((m = s.match(/^q([1-4])[ -]?(\d{4})$/))) return { start: +m[2] * 12 + (+m[1] - 1) * 3, len: 3, label: `Q${m[1]} ${m[2]}` };
    if ((m = s.match(/^(?:fy ?)?(\d{4})$/))) return { start: +m[1] * 12, len: 12, label: `FY${m[1]}` };
    return null;
  }
  function finTemplate() {
    const now = new Date(), end = now.getFullYear() * 12 + now.getMonth() - 1; // the last full month
    const rows = Array.from({ length: 12 }, (_, i) => { const t = end - 11 + i, y = Math.floor(t / 12), mo = t % 12; return [`${y}-${String(mo + 1).padStart(2, "0")}`, "", "", "", "", "", ""]; });
    return [FCOLS, ...rows].map((r) => r.join(",")).join("\r\n") + "\r\n";
  }
  function downloadFinTemplate() {
    const blob = new Blob(["﻿" + finTemplate()], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"), slug = String(D.org.name || "company").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    a.href = URL.createObjectURL(blob); a.download = `barry-financials-template-${slug}.csv`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function parseFin(text, file) {
    const rows = splitCsv(text);
    if (rows.length < 2) return { error: "The file has no rows under the header. Fill in one row per month, quarter or year, then upload it again." };
    const head = rows[0].map(norm), col = {};
    Object.entries(FALIAS).forEach(([k, names]) => { const i = head.findIndex((h) => names.includes(h)); if (i > -1) col[k] = i; });
    const missing = ["period", "revenue_eur"].filter((k) => col[k] == null);
    if (missing.length) return { error: `The file needs these columns: ${missing.join(", ")}. Download the financials template to see the layout.` };
    const get = (r, k) => (col[k] != null ? num(r[col[k]]) : NaN), out = [], problems = [], seen = new Set();
    let blank = 0;
    rows.slice(1).forEach((r, i) => {
      const line = i + 2, p = period(r[col.period]), rev = get(r, "revenue_eur");
      if (!p) { problems.push(`row ${line}: "${String(r[col.period] || "").trim()}" isn't a period (use 2026-03, 2026-Q1 or FY2025)`); return; }
      if (isNaN(rev)) { blank++; return; } // a period not filled in yet
      if (rev < 0 || rev > 1e12) { problems.push(`row ${line}: revenue should be euros`); return; }
      if (seen.has(`${p.start}:${p.len}`)) { problems.push(`row ${line}: ${p.label} appears twice, only the first was counted`); return; }
      seen.add(`${p.start}:${p.len}`);
      const cos = get(r, "cost_of_sales_eur"), opex = get(r, "operating_expenses_eur"), op = get(r, "operating_profit_eur"), np = get(r, "net_profit_eur"), fte = get(r, "headcount_fte");
      out.push({ start: p.start, len: p.len, label: p.label, rev, cos: isNaN(cos) ? null : cos, opex: isNaN(opex) ? null : opex,
        op: !isNaN(op) ? op : !isNaN(cos) && !isNaN(opex) ? rev - cos - opex : null, np: isNaN(np) ? null : np, fte: fte > 0 ? fte : null });
    });
    if (!out.length) return { error: blank ? "No revenue is filled in yet. Add revenue for each period, then upload it again." : `No row could be used: ${problems.slice(0, 3).join("; ")}.` };
    if (new Set(out.map((x) => x.len)).size > 1) return { error: "The file mixes months, quarters and years. Use one kind of period." };
    out.sort((a, b) => a.start - b.start);
    return { fin: { file: String(file || "financials.csv").slice(0, 120), at: Date.now(), periods: out, blank, problems: problems.slice(0, 20), problemCount: problems.length } };
  }

  // Totals over the 12 months before month `end`, scaled up to a year when fewer months are covered.
  function window12(ps, end) {
    const inWin = ps.filter((p) => p.start >= end - 12 && p.start + p.len <= end), months = inWin.reduce((a, p) => a + p.len, 0);
    if (!months) return null;
    const k = 12 / months, add = (f) => (inWin.every((p) => p[f] != null) ? inWin.reduce((a, p) => a + p[f], 0) * k : null);
    const ftes = inWin.filter((p) => p.fte).map((p) => p.fte);
    return { months, rev: add("rev"), cos: add("cos"), op: add("op"), np: add("np"), fte: ftes.length ? ftes.reduce((a, b) => a + b, 0) / ftes.length : null, label: inWin[inWin.length - 1].label };
  }
  let revBase = D.blueprint.revenue || null;
  function finStats(f = fload()) {
    if (!f || !f.periods || !f.periods.length) return null;
    const ps = f.periods, last = ps[ps.length - 1], end = last.start + last.len;
    const l12 = window12(ps, end), p12 = window12(ps, end - 12), r = rates();
    const fte = (l12 && l12.fte) || (revBase && revBase.fte) || (r ? r.tot.ppl : null);
    if (!l12 || !fte) return null;
    const hoursPerFte = r && r.tot.ppl ? r.tot.hours / r.tot.ppl : 40 * WEEKS();
    const per = (w) => (w && w.rev != null ? w.rev / (w.fte || fte) : null);
    // Trend: revenue per FTE over a rolling 12 months, at the end of each of the last five periods.
    const trend = ps.slice(-5).map((p) => [p.label, Math.round(per(window12(ps, p.start + p.len)))]);
    const base = p12 ? [p12.label, Math.round(per(p12))] : trend[0];
    return { f, l12, p12, fte, hoursPerFte, perFte: per(l12), basePer: p12 ? per(p12) : null, trend, base, annualised: l12.months < 12,
      gm: l12.cos != null && l12.rev ? (l12.rev - l12.cos) / l12.rev : null, om: l12.op != null && l12.rev ? l12.op / l12.rev : null, nm: l12.np != null && l12.rev ? l12.np / l12.rev : null,
      growth: p12 && p12.rev ? l12.rev / p12.rev - 1 : null, revHour: l12.rev / (fte * hoursPerFte), opHour: l12.op != null ? l12.op / (fte * hoursPerFte) : null };
  }
  // The Blueprint's revenue per employee follows the uploaded financials; the target stays as set.
  Object.defineProperty(D.blueprint, "revenue", {
    configurable: true, enumerable: true,
    get: () => { const st = finStats(); return st ? Object.assign({}, revBase || {}, { last12: Math.round(st.l12.rev), fte: st.fte, base: st.base, trend: st.trend, source: "upload" }) : revBase; },
    set: (v) => { revBase = v; }
  });

  let lastFinError = "";
  const pctTxt = (x, d = 1) => (x == null ? "—" : `${x < 0 ? "−" : ""}${fmt(Math.abs(x) * 100, d)}%`);
  const finSteps = () => `<ol class="pay-steps">
      <li><span class="pay-n">1</span><div><b>Download the financials template</b><small>The last 12 months are filled in. Add revenue, cost of sales, operating expenses, profit and headcount for each. Quarters (2026-Q1) or years (FY2025) work too.</small></div>
        <button class="btn btn-sm" data-fin-template>${ic("download", 14)} Template (.csv)</button></li>
      <li><span class="pay-n">2</span><div><b>Upload the filled file</b><small>An export from your finance system or management accounts. Two years gives growth against last year.</small></div>
        <label class="btn btn-sm btn-primary">Upload CSV<input type="file" accept=".csv,text/csv" data-fin-file hidden></label></li>
    </ol>
    <div class="pay-drop" data-fin-drop>Or drop the CSV here</div>
    ${lastFinError ? `<p class="pay-err" role="alert">${esc(lastFinError)}</p>` : ""}`;
  const finFine = () => `<p class="pay-fine">${ic("eyeoff", 13)} Company totals only. Read in this browser and sent nowhere.</p>`;
  const finFoot = (f) => `<div class="pay-foot"><span><span data-raw>${esc(f.file)}</span> · ${f.periods.length} period${f.periods.length === 1 ? "" : "s"}, ${esc(f.periods[0].label)} to ${esc(f.periods[f.periods.length - 1].label)} · ${new Date(f.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span><span class="pay-grow"></span>
      <label class="btn btn-sm">Replace file<input type="file" accept=".csv,text/csv" data-fin-file hidden></label>
      <button class="btn btn-sm btn-ghost" data-fin-template>${ic("download", 14)} Template</button>
      <button class="btn btn-sm btn-ghost" data-fin-remove>Remove</button></div>`;
  const chg = (x) => (x == null ? "" : `<span class="${x < 0 ? "pay-over" : "pay-under"}">${x < 0 ? "down" : "up"} ${pctTxt(Math.abs(x))}</span>`);

  // The financials section of the Costs and financials tab.
  function finSection() {
    const st = finStats(), r = rates();
    const head = `<div class="section-head"><h2>Company financials</h2><p>Revenue and profit from your accounts, so every hour can be set against what it earns</p></div>`;
    if (!st) return `<section class="section">${head}<div class="card pay">
        <p class="pay-lede">${revBase && revBase.last12 ? `Revenue per employee in the Blueprint uses €${fmt(revBase.last12 / 1e6, 1)}M from the finance connector.` : "The Blueprint has no revenue yet."} Upload your financials to set it from your own accounts and add profit, margins and growth.</p>
        ${finSteps()}${finFine()}</div></section>`;
    const L = st.l12, f = st.f, tile = (l, v, sub) => `<div class="card kpi"><span class="eyebrow">${l}</span><div class="v num">${v}</div><div class="d">${sub}</div></div>`;
    const rowsHtml = f.periods.slice().reverse().map((p) => {
      const gm = p.cos != null && p.rev ? (p.rev - p.cos) / p.rev : null, om = p.op != null && p.rev ? p.op / p.rev : null, pf = (p.rev * (12 / p.len)) / (p.fte || st.fte);
      return `<tr><td>${esc(p.label)}</td><td class="right num">${eurK(p.rev)}</td><td class="right num">${pctTxt(gm)}</td><td class="right num">${p.op == null ? "—" : eurK(p.op)}</td><td class="right num">${pctTxt(om)}</td><td class="right num">${p.np == null ? "—" : eurK(p.np)}</td><td class="right num">${p.fte ? fmt(p.fte) : "—"}</td><td class="right num">${eurK(pf)}</td></tr>`;
    }).join("");
    const staffShare = r && L.rev ? r.tot.cost / L.rev : null;
    const notes = [
      st.annualised ? `Only ${L.months} of the last 12 months are in the file, so the 12-month figures are scaled up to a year.` : "",
      !L.fte ? `No headcount in the file, so per-employee figures use ${fmt(st.fte)} FTE.` : "",
      L.op == null ? "Operating profit needs operating_profit_eur, or both cost of sales and operating expenses, on every period." : "",
      f.blank ? `${f.blank} period${f.blank === 1 ? " has" : "s have"} no revenue yet and ${f.blank === 1 ? "was" : "were"} skipped.` : "",
      f.problemCount ? `${f.problemCount} row${f.problemCount === 1 ? " was" : "s were"} left out: ${esc(f.problems.slice(0, 3).join("; "))}${f.problemCount > 3 ? "; …" : ""}.` : ""
    ].filter(Boolean);
    return `<section class="section">${head}
      <div class="grid g-4">
        ${tile("Revenue, last 12 months", eurK(L.rev), st.growth != null ? `${chg(st.growth)} on the 12 months before` : "add last year's periods for growth")}
        ${tile("Operating profit", L.op == null ? "—" : eurK(L.op), st.om != null ? `${pctTxt(st.om)} operating margin${st.gm != null ? ` · ${pctTxt(st.gm)} gross` : ""}` : "add costs or operating profit")}
        ${tile("Revenue per employee", eurK(st.perFte), st.basePer ? `${chg(st.perFte / st.basePer - 1)} on ${esc(st.base[0])}` : "add last year's periods for the change")}
        ${tile("Profit per employee", L.op == null ? "—" : eurK(L.op / st.fte), st.nm != null ? `${pctTxt(st.nm)} net margin` : `${fmt(st.fte)} FTE on average`)}
      </div>
      <div class="card fin-hour">
        <div><span class="eyebrow">What an hour is worth</span><p>Each hour worked brings in <b>${eur(st.revHour, 2)}</b> of revenue${st.opHour != null ? ` and <b>${eur(st.opHour, 2)}</b> of operating profit` : ""}${r ? `, and costs <b>${eur(r.company, 2)}</b> fully loaded` : ""}.</p></div>
        <ul>
          <li><span>Revenue per hour</span><b>${eur(st.revHour, 2)}</b></li>
          ${r ? `<li><span>Cost per hour</span><b>${eur(r.company, 2)}</b></li>` : ""}
          ${st.opHour != null ? `<li><span>Profit per hour</span><b>${eur(st.opHour, 2)}</b></li>` : ""}
          ${staffShare != null ? `<li><span>Staff cost of revenue</span><b>${pctTxt(staffShare)}</b></li>` : ""}
        </ul>
      </div>
      <div class="pay-table"><table class="table"><thead><tr><th>Period</th><th class="right">Revenue</th><th class="right">Gross margin</th><th class="right">Operating profit</th><th class="right">Operating margin</th><th class="right">Net profit</th><th class="right">FTE</th><th class="right">Revenue per FTE</th></tr></thead>
        <tbody>${rowsHtml}</tbody></table></div>
      <p class="pay-how">Revenue per FTE is annualised for each period. Per-hour figures use ${fmt(st.fte)} FTE × ${fmt(st.hoursPerFte)} hours a year${r ? " from your HR costs" : " (40 hours a week)"}. The Blueprint's revenue per employee now comes from this file.</p>
      ${notes.length ? `<ul class="pay-notes">${notes.map((x) => `<li>${x}</li>`).join("")}</ul>` : ""}
      ${finFoot(f)}${lastFinError ? `<p class="pay-err" role="alert">${esc(lastFinError)}</p>` : ""}${finFine()}</section>`;
  }
  function readFin(file) {
    lastFinError = "";
    if (!file) return;
    if (!/\.csv$/i.test(file.name) && !/csv/.test(file.type)) { lastFinError = "That isn't a CSV file. In Excel, use File › Save As and pick CSV."; return rerender(); }
    if (file.size > MAX_BYTES) { lastFinError = "The file is over 5 MB. Export only the columns in the template."; return rerender(); }
    const rd = new FileReader();
    rd.onload = () => {
      const out = parseFin(String(rd.result || ""), file.name);
      if (out.error) { lastFinError = out.error; return rerender(); }
      fsave(out.fin); rerender();
      const st = finStats();
      if (ctx && ctx.toast && st) ctx.toast(`Financials added · ${eurK(st.l12.rev)} revenue over the last 12 months, ${eurK(st.perFte)} per employee`);
    };
    rd.onerror = () => { lastFinError = "The file couldn't be read. Save it again as CSV and retry."; rerender(); };
    rd.readAsText(file);
  }
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest && ev.target.closest("[data-fin-template],[data-fin-remove]");
    if (!el) return;
    if (el.hasAttribute("data-fin-template")) return downloadFinTemplate();
    lastFinError = ""; fsave(null); rerender();
  });
  document.addEventListener("change", (ev) => { const i = ev.target.closest && ev.target.closest("[data-fin-file]"); if (i && i.files && i.files[0]) { readFin(i.files[0]); i.value = ""; } });
  const finZone = (ev) => ev.target.closest && ev.target.closest("[data-fin-drop]");
  document.addEventListener("dragover", (ev) => { const z = finZone(ev); if (z) { ev.preventDefault(); z.classList.add("over"); } });
  document.addEventListener("dragleave", (ev) => { const z = finZone(ev); if (z) z.classList.remove("over"); });
  document.addEventListener("drop", (ev) => { const z = finZone(ev); if (!z) return; ev.preventDefault(); z.classList.remove("over"); readFin(ev.dataTransfer.files[0]); });

  /* ── Wiring ───────────────────────────────────────────── */
  let ctx = null;
  const rerender = () => { if (ctx) ctx.route(); };
  function readFile(f) {
    lastError = "";
    if (!f) return;
    if (!/\.csv$/i.test(f.name) && !/csv/.test(f.type)) { lastError = "That isn't a CSV file. In Excel, use File › Save As and pick CSV."; return rerender(); }
    if (f.size > MAX_BYTES) { lastError = "The file is over 5 MB. Export only the columns in the template."; return rerender(); }
    const rd = new FileReader();
    rd.onload = () => {
      const out = parse(String(rd.result || ""), f.name);
      if (out.error) { lastError = out.error; return rerender(); }
      save(out.summary); rerender();
      const r = rates();
      if (ctx && ctx.toast && r) ctx.toast(`HR costs added for ${fmt(out.summary.used)} people · ${eur(r.company, 2)} an hour fully loaded across ${D.org.name}`);
    };
    rd.onerror = () => { lastError = "The file couldn't be read. Save it again as CSV and retry."; rerender(); };
    rd.readAsText(f);
  }
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest && ev.target.closest("[data-pay-template],[data-pay-skip],[data-pay-remove],[data-pay-manual],[data-pay-manual-save],[data-pay-manual-cancel],[data-pay-manual-add]");
    if (!el) return;
    if (el.hasAttribute("data-pay-template")) return downloadTemplate();
    if (el.hasAttribute("data-pay-manual-save")) return saveManual();
    if (el.hasAttribute("data-pay-manual-add")) { const tb = document.querySelector("#pay-manual tbody"); if (tb) { tb.insertAdjacentHTML("beforeend", lineRow(tb.rows.length, blankLine())); tb.lastElementChild.querySelector("input").focus(); } return; }
    if (el.hasAttribute("data-pay-manual")) { manualOpen = true; manualErr = ""; return rerender(); }
    if (el.hasAttribute("data-pay-manual-cancel")) { manualOpen = false; manualErr = ""; return rerender(); }
    lastError = "";
    if (el.hasAttribute("data-pay-skip")) save({ skipped: true, at: Date.now() });
    if (el.hasAttribute("data-pay-remove")) save(null);
    rerender();
  });
  document.addEventListener("change", (ev) => { const i = ev.target.closest && ev.target.closest("[data-pay-file]"); if (i && i.files && i.files[0]) { readFile(i.files[0]); i.value = ""; } });
  const zone = (ev) => ev.target.closest && ev.target.closest("[data-pay-drop]");
  document.addEventListener("dragover", (ev) => { const z = zone(ev); if (z) { ev.preventDefault(); z.classList.add("over"); } });
  document.addEventListener("dragleave", (ev) => { const z = zone(ev); if (z) z.classList.remove("over"); });
  document.addEventListener("drop", (ev) => { const z = zone(ev); if (!z) return; ev.preventDefault(); z.classList.remove("over"); readFile(ev.dataTransfer.files[0]); });

  // Build screen: the checklist sits above the live feed, and the build waits for HR costs or a skip.
  (window.BARRY_EXT = window.BARRY_EXT || []).push((c) => {
    ctx = c;
    const inner = c.pages.blueprint;
    c.pages.blueprint = (...a) => {
      const html = inner(...a);
      if (!/id="gen-btn"[^>]*data-kind="bp"/.test(html)) return html;
      const s = load(), ok = !!(s && (s.skipped || rates(s)));
      const gated = ok ? html : html
        .replace(/<button([^>]*) id="gen-btn"/, '<button$1 id="gen-btn" disabled aria-describedby="gen-hint"')
        .replace(/(id="gen-btn"[\s\S]*?<\/button>)/, '$1<small class="bx-hint" id="gen-hint">Add HR costs, or skip that step, to build</small>');
      return gated.replace('<div class="listen card" id="listen">', `${setup()}<div class="listen card" id="listen">`);
    };
  });

  window.BARRY_PAY = { parse, fromLines, templateCsv, rates, companyRate, rateFor, priceFor, revenuePerHour, load, tab, parseFin, finTemplate, finStats, period, MIN_GROUP };
})();
