# Group D · Finance, FP&A and performance management

Simulated personas, not real interviews. Ten archetypes, each senior and opinionated. Figures quoted from Barry's demo ("Acme Corp", 412 people, 12,360 h/wk) were recomputed from `data.js` and `blueprint.js`.

**The sums the panel worked from (recomputed):**

| Figure in the demo | Formula | Result |
|---|---|---|
| Marketing headline "worth a year" | 4,200 AI-ready h × €48 × 46 | €9.27M |
| "Cost of work" tile | 12,360 h × €48 × 46 | €27.29M (€66.2k per observed head, 30.0 h/wk each) |
| "Realistic in year 1" | 4,200 × 0.82 live success × 0.24 ramp = 829 h × €48 × 46 | €1.83M |
| "Worth" on *What AI can take*, Balanced | 196 h back from the 274 h/wk activity table × €48 × 46 | €0.43M |
| ROI tile | (€1.83M − €0.54M) ÷ €0.54M; payback €0.54M ÷ (€1.83M ÷ 12) | 2.4×, 3.5 months |
| Idle licences | Σ (paid − active seats) × €/seat × 12 | €185k of €1.20M SaaS spend (15%) |
| Cost per ticket | *Outcome* entity and metric: €6.10. Flow table: 1,810 h × €48 ÷ 18,330 tickets | €6.10 vs €4.74 |
| Cost per refund | Trace: €7.40 → €2.90, "€214k a year". Flow table: 341 h × €48 ÷ 1,650 | €7.40 vs €9.92; (7.40 − 2.90) × 1,650 × 46 = €342k, not €214k |

So one demo shows €9.3M, €1.83M and €0.43M for "what AI is worth", and two figures each for cost per ticket and cost per refund. Every expert below reacted to this.

---

## 1. CFO, 600-person engineering and consulting services firm (22 years in finance, 9 as CFO)

**What a company is:** a portfolio of client contracts that turns paid hours into billed fees at a margin, and fees into cash.

**Ideal blueprint:** (1) Strategy and targets → (2) Clients and contracts → (3) Service lines and projects → (4) People, roles and rate cards → (5) Time: paid, available, billable → (6) Activities and processes → (7) Revenue, margin and cash → (8) Controls. The edge that matters most is time → project → invoice. Hours that never reach an invoice are leakage.

**Page one:**
1. Billable utilisation = billable h ÷ available h (PSA, HRIS)
2. Realisation = fees billed ÷ (billable h × standard rate) (PSA, ERP)
3. Gross margin per delivery FTE = (fees − delivery staff cost) ÷ average delivery FTE (ERP, HRIS)
4. Lock-up days = (WIP + receivables) ÷ fees per day (ERP)
5. Overhead per fee-earner = (support staff + tools + occupancy) ÷ fee-earning FTE (GL)

**Verdict:** Keep *Where the hours go*, *Capacity and people* and *Tools and cost*. The process table in *How work flows* is good because it prices a unit. Cut the *Agent* entity as written: it puts people and AI agents in one box, and I budget them on different lines. Demote *Forecast accuracy* and *Context switching* from the leadership page. What's missing is the revenue side: no client, no project, no margin. My test of the €48 × 46 method is the "Cost of work" tile. €27.3M is €66.2k per head, but at 30.0 observed hours per person, not the 37.5 I pay for. Connect finance and reconcile it to the payroll line before you show me anything else. Price consultants and back office at their own rates, not one €48, and show which hours become cash: leakage recovered, hires avoided. Next to that, €9.3M would be a third of my staff cost "worth" saving. I'd never put that in front of my board.

**Monitor:** Monitor can honestly show time in tools by team, and that's the useful part for me. It's a check on time sheets: hours worked versus hours recorded is revenue leakage, and that's actual cash. Billable status, rates, fees and WIP need the PSA and ERP. Monitor metadata will never show whether the client valued the work.

**Scores:** completeness 4 · measurability 5 · usefulness 5

---

## 2. FP&A lead, builds driver-based models (12 years, B2B services and SaaS)

**What a company is:** a set of volume drivers, multiplied by work content and unit rates, constrained by capacity.

**Ideal blueprint:** (1) Targets → (2) Demand drivers: tickets, invoices, leads, orders → (3) Work content: hours per unit by process → (4) Capacity: FTE × productive hours → (5) Cost rates by role → (6) Unit cost → (7) Plan and forecast versions → (8) Variance: volume, rate, efficiency, mix. Every number on the page should be a node in one driver tree I can flex.

**Page one:**
1. Hours per unit = process hours ÷ units completed (Monitor + ticketing/ERP)
2. Unit cost = hours per unit × role rate + tool cost per unit (Monitor, HRIS, GL)
3. Capacity gap = Σ(forecast volume × hours per unit) − productive hours available (plan, Monitor, HRIS)
4. Opex variance = volume + rate + efficiency effects (GL vs plan)
5. Benefit run-rate vs plan = realised € ÷ planned €, by month (benefits tracker, GL)

**Verdict:** *How work flows* is the best thing here. Volume, process h/wk and € per unit is a driver table already. Keep *Cost per ticket*, but make it a family of costs per unit. Rename *Forecast accuracy*: my CFO will read it as forecast accuracy for the P&L, not sim-to-live agent success. Missing: a driver tree with sensitivities, scenarios and time-phasing. On hours × €48 × 46: one flat rate and a flat 46-week run-rate is a spreadsheet stub, not a model. Rates should vary by team. The 0.82 × 0.24 haircut should be a month-by-month ramp. Net out the run costs: subscription, agent credits at model API prices, and the sign-off time that "Agent leads, person signs off" still uses. And the activity table only places 274 h/wk, so €9.3M has no bottom-up support.

**Monitor:** Monitor alone gives hours by process and team, plus the trend. Hours per unit needs a case join to the system of record (84% today). Volumes, rates and plan need connectors. Metadata alone can't tell you what the next quarter's demand will be.

**Scores:** completeness 5 · measurability 6 · usefulness 6

---

## 3. Activity-based costing and cost-to-serve specialist (18 years, distribution and logistics)

**What a company is:** resources consumed by activities, and activities consumed by customers, products and channels.

**Ideal blueprint (time-driven ABC):** (1) Resources: GL cost pools for people, licences and space → (2) Practical capacity per pool → (3) Activities → (4) Activity drivers: units, exceptions, hand-offs → (5) Cost objects: customers, products, channels → (6) Cost-to-serve and profitability → (7) Unused capacity. Resource → activity → cost object is the whole method.

**Page one:**
1. Capacity cost rate = cost of capacity supplied ÷ practical capacity minutes (GL, HRIS, Monitor)
2. Activity cost = minutes per activity × driver quantity × rate (Monitor + systems)
3. Unused capacity cost = (practical − used capacity) × rate
4. Exception cost share = cost on exception paths ÷ total process cost (Monitor process flows + case joins)
5. Cost to serve per customer = Σ driver quantity × activity rate (CRM/ERP)

**Verdict:** Monitor's time data is the resource-driver evidence I used to get from interviews and surveys. That alone justifies it. Keep *How work flows*, the exception % column and *Rework rate*. Fix *Cost per ticket*: the €6.10 shown on *Outcome* and the €4.74 in the flow table can't both be true. The bigger point is the TDABC one. Freeing hours creates unused capacity. It saves nothing until someone reduces the capacity supplied. Valuing 4,200 h at a fully loaded €48 also counts occupancy and management cost, which won't move. Use the cost of capacity supplied ÷ practical capacity, by department. Missing: cost objects and a tie-out to the GL.

**Monitor:** Monitor alone supports time per activity, exception paths and hand-offs. Cost pools need GL and HRIS. Customers and products need CRM/ERP. Metadata can't produce customer margin or price.

**Scores:** completeness 4 · measurability 6 · usefulness 6

---

## 4. Management accountant, discrete manufacturing (20 years, standard costing)

**What a company is:** a conversion process that turns material, labour and overhead into products at standard cost, where variances show where reality departs.

**Ideal blueprint:** (1) Products and BOMs → (2) Routings and work centres → (3) Standards: hours per unit → (4) Overhead pools and absorption → (5) Support functions (indirect labour) → (6) Actuals → (7) Variances → (8) Cost of quality.

**Page one:**
1. Indirect-to-direct ratio = indirect personnel cost ÷ direct labour cost (payroll, GL)
2. Support-process efficiency variance = (actual h − standard h × units) × standard rate (Monitor + standards)
3. Office cost of poor quality = rework h × rate + cost of reversed transactions (Monitor, ERP)
4. Overhead absorption rate = budgeted overhead ÷ budgeted direct labour hours (budget)
5. Order-to-invoice cycle time (ERP)

**Verdict:** Most of my cost is on the shop floor, where there's no laptop, so Barry sees only the 15–25% that is overhead. Within that, keep *Rework rate*, which is cost of quality for office work, and *Process conformance*, which is my standard routing. Add a standard hours per unit for each process so a variance means something. Cut *Context switching* from page one: I can't book it anywhere. On hours × €48 × 46: an absorption rate is not an avoidable cost. Take 20 minutes a week off 128 people and the overhead pool stays exactly where it was. Only the variable part, overtime or temps, moves in year 1.

**Monitor:** Monitor alone supports office process times, rework loops and conformance. Standards, BOMs and payroll need ERP/MES and HR. It can never see machines, OEE or the shop floor.

**Scores:** completeness 4 · measurability 4 · usefulness 4

---

## 5. Private-equity operating partner, 100-day value-creation plans (14 years, mid-market buyouts)

**What a company is:** an EBITDA bridge from entry to exit, plus the cash it throws off on the way.

**Ideal blueprint:** (1) Investment thesis → (2) EBITDA bridge levers: growth, price, gross margin, SG&A, working capital → (3) Initiatives → (4) Owners and milestones → (5) Baseline and leading KPIs → (6) Headcount and cost run-rate → (7) Cash.

**Page one:**
1. EBITDA run-rate delivered vs plan, by initiative (tracker, GL)
2. SG&A % of revenue (GL)
3. Revenue per FTE (ERP, HRIS)
4. FTE vs plan: hires avoided, leavers not backfilled (HRIS)
5. Cash conversion = operating cash flow ÷ EBITDA (GL)

**Verdict:** *Plan and return*, with a baseline locked on day 1 and a separate "Realised so far" line, is how I run a 100-day plan, so keep it. Thirty days to a diagnostic is fast enough for a 100-day plan. Change one sentence: modelled value counts when it shows up in the P&L, not in the hours. *Tools and cost* gives the only hard-cash number in the deck (€185k idle). Cut the *Company map* and the engineering entities (*Intent*, *Orchestrator*) from the leadership view. On hours × €48 × 46: show me the conversion path. Realistic year 1 is 829 h/wk, about 28 FTE at 30 observed hours. Customer Service alone loses about 31 people a year (24% of 128). Not backfilling some of them is a credible way to turn hours into EBITDA without layoffs. That chart, hours freed against leavers by team and valued at each team's own rate, would sell this to my investment committee. €9.3M won't.

**Monitor:** Monitor alone supports capacity by team, the baseline and realised hours. Attrition and the hiring plan need HRIS. EBITDA and cash need the GL. Metadata can't give revenue.

**Scores:** completeness 5 · measurability 5 · usefulness 7

---

## 6. Balanced-scorecard and OKR performance manager (16 years, telecoms and public sector)

**What a company is:** a strategy expressed as cause and effect, from learning and growth through internal processes and customers to financial results.

**Ideal blueprint:** (1) Mission and strategy → (2) Four perspectives: financial, customer, internal process, learning and growth → (3) Objectives linked by cause and effect → (4) Measures and targets, leading and lagging → (5) Initiatives → (6) Owners → (7) Review cadence and learning.

**Page one:**
1. Objectives on track = objectives green ÷ all objectives (scorecard)
2. Key-result attainment = actual ÷ target, averaged per objective (owners' systems)
3. Leading-lagging coverage = lagging measures with a validated leading driver ÷ lagging measures
4. Initiative delivery = milestones met ÷ milestones due (PMO)
5. One customer measure, e.g. first-contact resolution or CSAT (ticketing, CRM)

**Verdict:** The loop *Objective* → … → *Outcome* → *Feedback* → *Memory* is a reasonable strategy-execution loop, and I'd keep it. *Knowledge coverage* maps to learning and growth. But *Objective alignment* (71% of hours "traced to an objective") is effort alignment, and it's circular: map a process to an objective and its hours count, whether or not the objective moves. There's no customer perspective at all, and no owners: the model even shows "3 with no owner". *Intent* and *Orchestrator* are build-time concepts and don't belong on a leadership scorecard. On €48 × 46: once hours carry a € figure, people will game the hours. Report attainment of outcomes and use hours as a diagnostic.

**Monitor:** Monitor alone supports process-side leading indicators: rework, conformance, focus. Targets, owners and customer outcomes need connectors and people. Metadata can never tell you why an objective matters.

**Scores:** completeness 5 · measurability 4 · usefulness 6

---

## 7. Procurement and SaaS-spend analyst (10 years, SaaS management)

**What a company is:** a portfolio of contracts: what's committed, what's used, and what can be renegotiated at renewal.

**Ideal blueprint:** (1) Vendors → (2) Contracts: term, renewal date, notice period, commit → (3) Products and entitlements → (4) Seats and pseudonymised users → (5) Usage → (6) Capability overlap → (7) Spend (AP, GL, cards) → (8) Policy and approved list.

**Page one:**
1. Licence utilisation = seats active in 30 days ÷ paid seats (Monitor + SSO + contract)
2. Recoverable idle spend = idle seats × unit price × months of term after the next renewal (CLM)
3. Overlap spend = spend on the smaller tool in each overlapping pair (AP + Monitor)
4. Unmanaged SaaS spend = spend outside a contract ÷ total SaaS spend (cards, expenses, Shield)
5. Renewal exposure = contract value renewing within 90 days without a usage review (CLM)

**Verdict:** *Tools and cost* is the most honest tab in the product. The €185k of idle seats (15% of €1.20M) and the four overlaps (Slack/Teams chat, Zoom/Teams, HubSpot/Salesforce, Notion/Drive) are exactly what I'd look for. Two corrections, though. "Idle × 12" isn't recoverable: you only get it back at renewal, above any commit floor, and bundled seats like Outlook in M365 can't be cut at all. And laptop "active in 30 days" misses mobile and web use on other devices. The tab admits prices are estimates, and the finance connector isn't connected. Add a contract entity with renewal dates. Also add the long tail: 67 apps in use, 21 of which cover 95% of hours. On €48 × 46: licence euros are real money and hours euros aren't. Put them side by side and the soft number borrows the hard one's credibility.

**Monitor:** Monitor alone supports desktop usage, overlap and shadow tools via window titles. Seat counts, prices and terms need contracts, SSO and AP. Metadata can't show a contract's notice period.

**Scores:** completeness 4 · measurability 7 · usefulness 6

---

## 8. Internal auditor (15 years, listed company and financial services, certified)

**What a company is:** a set of objectives exposed to risks, mitigated by controls whose operation can be evidenced.

**Ideal blueprint:** (1) Objectives → (2) Processes → (3) Risks → (4) Controls, key and non-key → (5) Control owners and segregation of duties → (6) Evidence and logs → (7) Exceptions and remediation → (8) Data lineage for every reported figure.

**Page one:**
1. Key-control effectiveness = controls tested effective ÷ controls tested (GRC)
2. Approval exception rate = approvals outside threshold or by the wrong role ÷ approvals (ERP, ticketing logs)
3. Open SoD conflicts (IAM, ERP)
4. Figure traceability = reported figures with source, formula, period and owner ÷ all reported figures (the model itself)
5. Agent audit-trail completeness = actions logged with an approver ÷ agent actions (action log)

**Verdict:** Keep *Guardian*, the *Decisions and policies* layer and "every action logged". The "M / M+C / C" source tags are a good start on lineage. But I audited the demo and it fails tie-out: €6.10 vs €4.74 per ticket, €7.40 vs €9.92 per refund, and a €214k refund saving that reproduces as €342k from its own inputs. "What AI is worth" appears as €9.3M on the marketing page, €1.83M on the dashboard and €0.43M in the activity table. "Confidence 87%" has no formula. A board pack with three numbers for one thing gets a finding. Keep *How work flows*: it's the one table where each € figure shows its inputs. Cut *Objective alignment* until its mapping rule can be audited. Add an owner to every objective and every figure, and connect finance so "Cost of work" ties to payroll.

**Monitor:** Monitor alone can evidence that a sequence happened, e.g. that the vendor-bank check opened the right system before approval. Thresholds and roles need ERP/IAM. Metadata can never prove that a reviewer actually read what they approved.

**Scores:** completeness 5 · measurability 5 · usefulness 5

---

## 9. Investor-relations analyst who explains productivity to the board (11 years, listed industrials and software)

**What a company is:** an equity story of growth, margin and capital returns that investors can check quarter by quarter.

**Ideal blueprint:** (1) Equity story and guidance → (2) Segments → (3) Revenue and margin → (4) Opex by function → (5) Headcount and productivity → (6) Capital allocation, including AI spend → (7) Defined, audited KPIs.

**Page one:**
1. Revenue per employee = revenue ÷ average FTE
2. Operating leverage = % change in revenue − % change in headcount (or opex)
3. Opex % of revenue, by function (GL)
4. Unit cost of key processes vs a disclosed peer benchmark (ERP + Barry)
5. Realised AI savings visible in reported opex, not modelled (GL)

**Verdict:** Boards and investors don't buy hours. They buy operating leverage: revenue growing faster than headcount. *Plan and return* could feed that story if it showed hours freed → hiring avoided, with realised savings tied to reported opex from the GL. Add a revenue layer, revenue per FTE and an operating-leverage bridge. Keep *Cost per ticket* and the benchmark notes, but don't compare an APQC dollar median with a euro figure without converting the currency. Cut the *Company map* from board material. On hours × €48 × 46: putting "€9.3M worth a year" in a deck is AI-washing, and regulators are now looking at AI claims. I'd show it only as hours and an internal capacity estimate, never as a saving.

**Monitor:** Monitor alone gives hours and process cost inputs, nothing an investor sees. Revenue, opex and headcount need the GL and HRIS. Metadata can't produce guidance or valuation.

**Scores:** completeness 3 · measurability 3 · usefulness 4

---

## 10. The sceptic: finance director, ex-Big Four benefits realisation (25 years)

**What a company is:** a cash machine. If something doesn't change cash in, cash out or capital tied up, it's a story.

**Ideal blueprint:** (1) P&L and cash lines → (2) Cost behaviour: fixed, variable, step → (3) Volumes → (4) Headcount and hiring plan → (5) Decisions that change cost: don't backfill, cancel, renegotiate → (6) Benefits register by type: cash, cost avoidance, capacity, quality → (7) Baseline and counterfactual → (8) GL reconciliation.

**Page one:**
1. Cash-releasing benefit = Σ(FTE removed or not backfilled × marginal cost) + cancelled contracts + overtime and contractor reduction (GL, HRIS)
2. Benefit conversion = cash-releasing € ÷ claimed hours-value €
3. FTE per 1,000 units, volume-adjusted vs baseline (HRIS + systems)
4. Unit cost vs baseline, adjusted for volume and mix
5. Cash payback = net investment ÷ monthly cash benefit after run costs

**Verdict on hours × €48 × 46, the method itself:** it isn't defensible as "worth". (a) Hours aren't cash: 42 h/wk of ticket updates spread over 128 people is 20 minutes each, and the time gets absorbed. (b) €48 is fully loaded, and rent, IT and managers don't shrink, so marginal cost is perhaps 70–80% of it. (c) ×46 assumes full run-rate from week one. (d) Nothing is netted: subscription, agent credits, sign-off time, exception handling. (e) There's no counterfactual: a 30-day baseline starting 16 Nov runs into the holidays, with no control group, and people behave differently once a sensor is installed. (f) Hours get double counted across *AI-ready hours*, *Rework rate* and *Context switching*. The ROI tile sets €1.83M of gross capacity against €0.54M of cash and gets 2.4× and 3.5 months. At a 30% cash conversion it's €0.55M, about 0.02× net and a 12-month payback. Keep *Plan and return*, *Realised return* and *Tools and cost*. Cut *Objective alignment* and the € headline. Add a benefit type to every recommendation.

**Monitor:** Monitor alone supports hours before and after, by team, which is a legitimate capacity measure. Cash needs the GL and HRIS. Metadata can never show a counterfactual.

**Scores:** completeness 3 · measurability 4 · usefulness 3

---

## Group synthesis

**Is hours × €48 × 46 defensible?** None of the ten accept it as "worth" or savings (10 of 10 would take "€9.3M worth a year" out). Eight would use it internally if it's relabelled *gross capacity value* and fixed. Two (IR, the sceptic) would take the € out of the headline altogether and report hours plus a separate cash-benefit line. The fixes they named:
- Rates by role or team (CFO, FP&A, ABC, PE): 4
- Marginal or capacity cost instead of a fully loaded rate (ABC, management accountant, sceptic): 3
- A named conversion path to cash, such as leakage, hires avoided, leavers not backfilled or capacity removed (CFO, ABC, PE, IR, sceptic): 5
- A time-phased ramp and netting of run costs (FP&A, sceptic): 2

The auditor, FP&A and the sceptic also showed that the demo answers the same question three ways: €9.3M, €1.83M and €0.43M.

**Layers this group agrees on** (counted from each expert's numbered list):
- Objectives, strategy and targets: 6
- People, roles, headcount and cost rates: 6
- Activities and processes: 6
- Baseline, plan, initiatives and realisation/variance: 6
- Financial outcomes (revenue, margin, EBITDA, cash): 6
- Customers, products, projects (revenue and cost objects): 5
- Cost pools and spend from the GL: 5
- Units of work and volume drivers: 4
- Capacity and utilisation: 3
- Controls, policy and risk: 3
- Contracts (client or vendor): 2

The relationship most of them named: resources (people × rate) → activities → units → outcome in €, compared against a locked baseline.

**Page-one metrics they agree on:**
- Cost per unit of work = (process hours × role rate + tool cost) ÷ units completed: 5
- Realised benefit vs plan = realised € (from the GL) ÷ planned €: 4
- Overhead intensity = SG&A or support cost ÷ revenue (or ÷ direct cost, or ÷ fee-earner): 4
- Revenue or gross margin per FTE = (revenue − direct cost) ÷ average FTE: 3
- Capacity utilisation and unused capacity = used ÷ practical capacity, with unused capacity × rate: 3
- Cost of rework and exceptions = rework or exception hours × rate ÷ total process cost: 3
- Headcount vs volume (operating leverage) = %Δ revenue or volume − %Δ FTE: 2
- Licence utilisation and recoverable idle spend = active ÷ paid seats; idle seats × price over the term after renewal: 1 (but 4 kept the tab)

**Biggest disagreements:**
- *Is Monitor time finance-grade?* The ABC specialist and the procurement analyst call it the best driver and usage data they've had. The manufacturing accountant (no laptops on the shop floor) and IR (nothing an investor sees) say it covers too little.
- *Should hours carry € at all?* The CFO, FP&A and the PE partner want € at better rates. The scorecard manager says priced hours get gamed, and the sceptic accepts € only for cash.
- *How to get to cash:* the PE partner would not backfill leavers. The sceptic says fragments of freed time get absorbed unless a specific decision (don't backfill, cancel, renegotiate) is logged against each one.
- *Objective alignment:* the scorecard manager keeps the *Objective* entity but calls the metric circular. The auditor and the sceptic would cut it.

**Barry's Blueprint, top 5:**

| Keep | n | Cut or demote | n | Add | n |
|---|---|---|---|---|---|
| *Tools and cost* (idle seats, overlaps) | 4 | "€9.3M worth a year" / hours × €48 × 46 as a value claim | 10 | Rates by role or team, or marginal cost, instead of a flat €48 | 6 |
| *How work flows* (volume, h, € per unit, exceptions) | 4 | *Objective alignment* (circular, unauditable) | 3 | A finance/GL connector, with "Cost of work" tied to payroll and opex | 5 |
| *Cost per ticket*, as a cost-per-unit family | 3 | *Intent* and *Orchestrator* in the leadership view | 2 | A benefit type (capacity / avoidance / cash) and conversion path per recommendation | 5 |
| *Plan and return*, with the day-1 baseline and *Realised return* | 3 | *Company map* in board material | 2 | A revenue, customer and cost-object layer | 4 |
| *Rework rate* | 2 | *Forecast accuracy* (clashes with the P&L forecast) and *Context switching* on page one | 2 each | Netting of run costs with a ramp; owners on objectives and figures | 2 each |

**Monitor alone versus connectors:** Monitor alone can produce hours by team, app and process, process times, exception paths, rework loops, conformance, desktop licence usage, tool overlap, and a before/after capacity baseline. Everything in euros or revenue needs a connector: rates and headcount (HRIS), cost pools and cash (GL), volumes and units (ticketing, ERP, CRM), contracts and prices (CLM, AP). Metadata can never produce revenue, customer value, a counterfactual, or proof that a person actually reviewed what they approved.

| Expert | Completeness | Measurability | Usefulness |
|---|---|---|---|
| CFO, services firm | 4 | 5 | 5 |
| FP&A, driver-based models | 5 | 6 | 6 |
| ABC / cost-to-serve | 4 | 6 | 6 |
| Management accountant, manufacturing | 4 | 4 | 4 |
| PE operating partner | 5 | 5 | 7 |
| Balanced scorecard / OKR | 5 | 4 | 6 |
| Procurement / SaaS spend | 4 | 7 | 6 |
| Internal auditor | 5 | 5 | 5 |
| Investor relations | 3 | 3 | 4 |
| Sceptic, benefits realisation | 3 | 4 | 3 |
| **Average** | **4.2** | **4.9** | **5.2** |
