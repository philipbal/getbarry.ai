# What is a company blueprint? 50 BI experts · summary

Five groups of ten read Barry's Blueprint (`blueprint.html`, `blueprint.js`, the `blueprint` block in `data.js`, the recommendations and roadmap in `app.js`). Each expert gave their own ideal company blueprint, their page-one metrics and a verdict on Barry's. Full write-ups: `out-A-bi.md`, `out-B-architects.md`, `out-C-process.md`, `out-D-finance.md`, `out-E-people.md`. Brief: `BRIEF.md`. **Simulated personas, not real interviews.** Run on 16 Dec 2026.

## Scores for Barry's current Blueprint (1–10)

| Group | Completeness | Measurability | Usefulness |
|---|---|---|---|
| A · BI and analytics leaders | 4.8 | 4.8 | 5.1 |
| B · Enterprise architects | 4.6 | 4.8 | 5.7 |
| C · Process mining and op-ex | 4.7 | 4.4 | 5.9 |
| D · Finance and FP&A | 4.2 | 4.9 | 5.2 |
| E · People analytics and AI | 4.8 | 4.7 | 6.0 |
| **All 50** | **4.6** | **4.7** | **5.6** |

Useful in parts, incomplete as a model of a company, and the numbers are not yet defensible.

## What a company is (the consensus)

> A company is a system that turns **demand** into **outcomes** by moving **units of work** through **processes**, done by **roles** (people, and now agents) in **systems**, at a **cost**, under **rules**, towards **objectives**, and it should know how sure it is of each of those.

Every group started somewhere different (BI from metrics, architects from capabilities and roles, process people from the case, finance from cost objects, people analysts from teams and wellbeing), but they converge on the same ten layers. Barry's 11-entity graph (Objective → Intent → … → Guardian) describes **how an agent executes work**, not **what a company is**. 19 of 50 want Intent, Orchestrator and Memory out of step 1.

## The ten layers (named by how many of the 50)

| # | Layer | Named by | From Monitor alone? |
|---|---|---|---|
| 1 | Organisation, teams and roles (role separate from person and from AI agent) | 42 | Partly: teams via directory; rates need HR |
| 2 | Processes and activities (variants, hand-offs, waits) | 36 | Yes for desktop steps and time; cases need a join |
| 3 | Outcomes, quality and service levels | 34 | No: ticketing, ERP, CRM |
| 4 | Cost and value (rates by role, tools, ledger) | 29 | No: HR, finance |
| 5 | Systems and applications | 25 | **Yes** |
| 6 | Objectives and targets, with owners | 22 | No: OKRs, planning |
| 7 | Governance, controls and decision rights | 21 | Partly: sign-off steps; policies are documents |
| 8 | Units of work, cases and business objects | 20 | No: case ids from systems of record |
| 9 | Customers and demand (volume, promises) | 16 | No |
| 10 | Evidence: data coverage, baseline, confidence, realisation | 13 (+ all of D on realisation) | **Yes** for coverage and baseline |

Also raised: employee voice and experience (5, all E), sites and the workforce without laptops (6), capabilities (3, contested: "they rot").

## Page-one metrics (count of 50)

| Metric | Formula | Count | Source |
|---|---|---|---|
| Cost per unit of work | (process hours × rate by role + tool cost) ÷ units | **27** | Monitor + HR + system of record |
| First-time-right / rework | units redone within N days ÷ units | 15 | System of record |
| Cycle or lead time | median(case end − case start) | 11 | System of record (+ Monitor for touch time) |
| Effort allocation | hours on a process or category ÷ observed hours, teams ≥ 10 | 10 | **Monitor** |
| Output per FTE | units (or revenue) ÷ FTE | 8 | Connector |
| Realised benefit vs plan / freed hours redeployed | realised € ÷ planned €; freed hours in named new work ÷ freed hours | 7 | Monitor (hours) + ledger (€) |
| Licence utilisation | active seats in 30 days ÷ paid seats | 5 | Monitor + finance |
| Data coverage and freshness | observed device-days ÷ expected; hours since last event | 3 (A), echoed by C | **Monitor** |

Barry's own "AI-ready hours", "Objective alignment" and "Capacity balance" are on almost nobody's page one.

## Barry's Blueprint: keep, cut, add (count of 50)

**Keep**
- "How work flows" process table: 17
- Cost per ticket, generalised to **cost per unit**: 14
- The five-way verdict in "What AI can take" (incl. *Keep it human*, *Remove the step*): 13
- "Tools and cost": 11
- "Where the hours go": 8
- Team-only, metadata-only, no-scoring stance: 5 (E), and nobody asked to loosen it

**Cut or move**
- "€9.3M worth a year" (hours × €48 × 46 as cash): **24**, including all 10 of finance
- Intent, Orchestrator, Memory (and "Company map") in the leadership view: 19
- "Forecast accuracy" in step 1 (it belongs to RL environments): 14
- "Capacity balance" and its 30–40 h "healthy band": 10
- "Objective alignment" (hand-traced, circular): 10
- "Context switching" on page one: 6

**Add**
- Unit of work, volume, demand and SLA, with a visible case-join rate: 15
- Rates by role (or marginal cost) and a Role entity separate from person and agent: 13
- Customer and revenue: 9
- A benefit type (capacity, avoidance, cash) and a path to cash per recommendation; realised vs modelled: 7
- Governance of Barry itself (legal basis, works agreement, AI Act class, reveal log), decision rights with a risk tier: 7
- Data quality and confidence ranges on every figure: 6
- Sites and staff without laptops: 6

## The demo disagrees with itself (found by B, C, D)

- "What AI can take" has three values: **€9.3M** (4,200 h, marketing), **€1.83M** (829 h realistic year 1), **€0.43M** (Balanced, activity table).
- Cost per ticket **€6.10** (metric) vs **€4.74** (flow table, which is per ticket *update*).
- Refund trace: **€7.40** per refund vs **€9.92** in the flow table; "€214k a year" where its own inputs give €342k.
- ROI tile sets €1.83M of capacity value against €0.54M of cash.
- Two app-hour tables (Outlook 2,480 h vs 1,900 h); the 2,480 table only feeds an unreachable legacy tab.
- "Process conformance" is computed as happy-path share, which is not conformance.

## What real Barry Monitor data says (Barry MCP, 16 Dec 2026)

Checked read-only through the Barry MCP connector. Only aggregates were read. No names, window titles or per-person data were pulled or stored, and the organisation is not named here.

- Of the organisations checked, one had a full 30-day window: 116 employees, 115 with activity, 1,786 activity blocks, 99.1% coverage, fresh.
- **Six working days with metrics (3–8 Dec)** give these organisation-level means: **24.9 app switches an hour**, **25.4 min average focus block**, **automation score 58.6**, **repetition index 3.5%**, **tool concentration 52.6%**. Activity mix: productivity apps 76%, communication 9%, browser 8%, documents 4%, spreadsheets 3%. About 2,970 classified hours.
- **API defects to fix in Barry Monitor (not in this repo):**
  1. The headline `Avg*` fields, `EmployeeCount` and the written `Summary` reflect only the **last day** in the window (a Sunday with 20 activity blocks: 0.55 switches/h, 0 min focus, 5.8% automation). The 14-day summary therefore says "focus 0h a day" when the six working days average 25 min.
  2. `get_productivity_series` returns no points for a window where `get_data_quality` reports 1,786 activities.
  3. No metrics for 9–12 Dec, but `DepartmentsWithGaps` is empty.
  4. `explorer` (19.5%) and `PickerHost` (15.5%, the Windows file dialog) are counted as top "tools", so OS shell time is classified as work.
  5. Process flows and automation opportunities timed out repeatedly (rate limits and timeouts), so neither could be read.
- **Privacy consequence:** 7 departments across about 20 tracked people a day means most departments are under 10. Only **organisation-level** figures can be shown for this customer. Team views must wait for coverage.
- Real switching (24.9/h) is about **2×** the demo's 11.4/h. The demo understated it.

## What the rebuild does with this

1. Puts the **ten-layer company model** at the top of the Blueprint, each layer marked *Monitor*, *Connector* or *not connected*, with its headline metric.
2. Re-ranks page one to the panel's metrics: **cost per unit, rework, cycle time, effort on mapped processes, AI-ready hours**. Forecast accuracy and capacity balance leave page one.
3. Adds **"What Barry Monitor measured"**: the real API's metric set (switching, focus blocks, repetition, tool concentration, automation score, activity mix, data quality), calibrated from the real pilot's rates and applied to the demo company. Every figure carries a coverage gate.
4. Replaces "€9.3M worth a year" with **hours first and gross capacity value labelled as such**, and fixes the inconsistencies above.
