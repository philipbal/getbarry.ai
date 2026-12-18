# Round 1 · Group D · Finance and performance analysts

How should Barry evaluate a company and classify its work? Ten simulated finance and performance analysts. **Simulated personas, not real people.** Run on 16 Dec 2026 against `BRIEF-R1.md`.

Ground rules every analyst accepted at the start: Barry Monitor sees metadata only (focus, timing, clicks, app switches); every figure is team-level, groups of 10 or more, pseudonymised; nobody is scored. Connectors (HR, ticketing/ERP/CRM, finance, calendar) supply rates, units, outcomes and spend.

---

## Part 1 · Positions

### D1 · Time-driven activity-based costing analyst

**School.** Kaplan and Anderson's TDABC (2004, 2007); the practical-capacity principle; Cooper and Kaplan's cost hierarchy (unit, batch, customer, sustaining).

**How to evaluate a company.**
1. List the resource pools (teams, with what they cost in full: pay, on-costs, space, IT, licences). Evidence: HR and general ledger.
2. Set practical capacity for each pool: paid hours less breaks, training, meetings that are not work. Default 80% of paid hours, then calibrate with Monitor's observed active time. Evidence: HR contracts, calendar, Monitor.
3. Capacity cost rate = pool cost ÷ practical hours.
4. Build time equations per process: base time + Σ(driver × increment), e.g. invoice = 3 min + 4 min if foreign + 9 min if disputed. Evidence: Monitor process flows give time per variant; ERP gives the driver flags.
5. Cost every unit of work, customer and product. Reconcile to the ledger within 5%, or the model is wrong.
6. Report used vs unused capacity. That gap is the real automation pool.

**How to classify work.** By *cost behaviour*: (a) **Driver** – volume, batch, customer, sustaining; (b) **Time shape** – fixed time / time with known add-ons / open-ended (variance of time per unit from Monitor); (c) **Capacity type** – people time, system time, waiting.

**Autonomy.** Whatever doer gives the lowest cost per unit at the agreed quality. An agent's capacity cost rate (credits per hour of work) goes into the same equation. Promote when simulated cost per unit beats the team's with quality inside tolerance.

**Three metrics.**
- Cost per unit = Σ(time per unit × capacity cost rate) + direct tool cost.
- Unused capacity € = (practical hours − Σ unit time × volume) × rate.
- Time-equation fit = 1 − |modelled hours − observed hours| ÷ observed hours.

**Disputed belief.** Never count a saving unless used capacity falls *and* somebody decides to remove supply. Freed time is unused capacity until then, and unused capacity is a cost, not a benefit.

---

### D2 · Cost-to-serve analyst

**School.** Cost-to-serve (Braithwaite and Samakh); customer profitability ("whale curve", Kaplan and Narayanan); Porter's value chain for where the cost sits.

**How to evaluate a company.**
1. Segment demand: customers, channels, order types. Evidence: CRM.
2. Trace every service activity to the segment that triggered it: orders, changes, complaints, returns, chasing. Evidence: ticketing case ids joined to Monitor process time.
3. Cost to serve per segment = activity cost ÷ segment volume.
4. Plot the whale curve: cumulative profit by customer, ranked.
5. Find the failure demand (Seddon): work caused by the firm's own mistakes. That is the first work to remove, not automate.

**How to classify work.** (a) **Value demand vs failure demand** – from ticket reason codes; (b) **Who triggers it** – customer, internal, regulator; (c) **Serve intensity** – touches per case (Monitor: app switches and hand-offs per case).

**Autonomy.** Remove failure demand first; automate value demand second; never automate a complaint you could prevent. An agent earns a customer-facing step only when the simulation shows equal resolution rate and no rise in repeat contact.

**Three metrics.**
- Cost to serve per segment = Σ activity cost for segment ÷ units for segment.
- Failure-demand share = failure-demand cases ÷ all inbound cases.
- Touches per case = hand-offs + reopenings per case.

**Disputed belief.** Average cost per unit is misleading; only the distribution by segment matters. The FP&A modeller will say averages are what the board reads.

---

### D3 · FP&A driver-tree modeller

**School.** Driver-based planning; DuPont-style value-driver trees; Goldratt's throughput accounting for which branch matters.

**How to evaluate a company.**
1. Start at the P&L line the CFO cares about (operating cost, gross margin, revenue per head).
2. Decompose into drivers until a leaf is something a team controls: cost = volume × cost per unit; cost per unit = time per unit × rate + tool cost per unit.
3. Attach a data source and a confidence to every leaf (Monitor, HR, ERP, assumption).
4. Run sensitivities: which leaf moves the top line most per 1% change?
5. Plan the change on those leaves only, and track actuals against them monthly.

**How to classify work.** By its place in the tree: (a) **Lever weight** – € moved at the top per 10% change in the leaf; (b) **Controllability** – team / function / external; (c) **Data grade** – measured, joined, estimated.

**Autonomy.** Classify per leaf, not per task: if automating moves the leaf and the leaf moves the top line, it's in scope. Promotion evidence is the leaf's value in the simulation and then in two consecutive monthly actuals.

**Three metrics.**
- Volume per FTE = units ÷ FTE (by process).
- Cost per unit (as D1).
- Forecast accuracy of the tree = 1 − |planned − actual| ÷ actual on the top line.

**Disputed belief.** One tree, one top-line number, owned by finance. Operations-led classifications that do not roll up to the P&L are decoration.

---

### D4 · Benefits-realisation manager

**School.** Benefits realisation management (Bradley; Ward and Daniel); the UK Green Book's split between cash-releasing and non-cash-releasing benefits; MSP benefits maps.

**How to evaluate a company.**
1. Baseline before anything changes: units, time, cost per unit, quality, for at least 4 weeks. Evidence: Monitor plus the system of record.
2. Write a benefits map: change → capability → outcome → benefit, each with an owner.
3. Classify each benefit: cash-releasing, capacity-releasing, quality, risk, or experience.
4. Name the realisation mechanism for capacity: hiring avoided, contractors cut, overtime cut, licences cancelled, or redeployed to named work.
5. Track planned vs realised monthly for 12 months; stop reporting a benefit that has no owner.

**How to classify work.** (a) **Benefit type** – cash / capacity / quality / risk; (b) **Realisation path** – how freed hours become money or output, and who decides; (c) **Lag** – months from go-live to realisation.

**Autonomy.** Who does it is secondary to whether the benefit is bankable. Promotion evidence: simulation shows the capacity; a named owner commits to the realisation mechanism before go-live.

**Three metrics.**
- Realisation rate = realised € ÷ planned € (cash and capacity reported separately).
- Redeployment rate = freed hours in named new work ÷ freed hours.
- Benefit lag = months from go-live to 80% of plan.

**Disputed belief.** Capacity benefits are real and worth reporting, even if they never turn into cash. The sceptic will say that is how business cases lie.

---

### D5 · Management accountant in shared services

**School.** Shared-services cost allocation and chargeback; APQC Process Classification Framework for benchmarking; Lean's 8 wastes to strip work out before allocating it.

**How to evaluate a company.**
1. Map services to APQC level-3 processes so benchmarks exist (e.g. 8.2.2 "Process accounts payable"). Evidence: process flows mapped to PCF codes.
2. Build a service catalogue with a unit for each service (invoice, hire, ticket, journal).
3. Cost each unit (TDABC rates) and compare to APQC Open Standards Benchmarking quartiles.
4. Find waste in the flows: rework loops, waiting, re-keying between systems (Monitor: same data across two apps, repeat paths).
5. Set chargeback prices per unit and show consumers what they use.

**How to classify work.** (a) **Standard vs bespoke** – share of cases on the main variant; (b) **Waste type** – the 8 wastes, with re-keying and over-processing found in metadata; (c) **Control point** – is it a sign-off or reconciliation that audit relies on.

**Autonomy.** Standardise, then automate, then charge back at the new unit cost. A control step can be automated only with a compensating control and an evidence trail.

**Three metrics.**
- Cost per transaction vs APQC median.
- Main-variant share = cases on the top variant ÷ all cases.
- Re-keying hours share = hours copying between systems ÷ observed hours.

**Disputed belief.** Map everything to APQC first. Others will call it slow and generic; I call it the only way to compare.

---

### D6 · Performance analyst, SaaS unit economics

**School.** SaaS unit economics (CAC, LTV, gross margin, payback); the "rule of 40"; contribution-margin thinking from cohort analysis.

**How to evaluate a company.**
1. Define the revenue unit (customer, seat, transaction) and the cohort.
2. Split every cost into cost of service (what scales with each unit) vs growth vs overhead. Evidence: GL and team mapping.
3. Compute contribution per unit and its trend by cohort.
4. Attribute team time to those buckets using Monitor process flows (support, onboarding, sales ops).
5. Ask which work scales with revenue and which doesn't. Automation that breaks the link between headcount and revenue matters; everything else is tidying.

**How to classify work.** (a) **Scaling behaviour** – grows with customers / with revenue / fixed; (b) **Margin bucket** – cost of service / growth / G&A; (c) **Marginal cost after automation** – near-zero / per-credit / per-person.

**Autonomy.** Agents for anything whose marginal cost per unit falls when agents do it and quality holds, priced at real model-API cost per unit. Promote when the simulated marginal cost and error rate beat the team and the credit cost is stable over 4 weeks.

**Three metrics.**
- Cost to serve per customer per month = cost of service ÷ active customers.
- Headcount elasticity = % change in service FTE ÷ % change in customers.
- Agent cost per unit = credits consumed × credit price ÷ units completed.

**Disputed belief.** Headcount elasticity is the single best number for "AI transformation". If it is not falling, nothing happened.

---

### D7 · Procurement and spend analyst

**School.** Spend cube analysis; Kraljic portfolio matrix; transaction-cost economics (Williamson): make, buy or ally, now extended to "build an agent, buy an agent, hire a person".

**How to evaluate a company.**
1. Build the spend cube: supplier × category × business unit. Evidence: AP and finance connector.
2. Add tool spend to work: licences against active use (Monitor: apps opened in 30 days by team).
3. Find overlapping tools doing the same job (Monitor: tool concentration and switches between similar apps).
4. Price external labour (contractors, BPO) per unit and compare with internal and agent cost per unit.
5. Rank sourcing decisions by € at stake and switching cost.

**How to classify work.** (a) **Asset specificity** – how firm-specific the knowledge is (high = keep in-house or own agent); (b) **Frequency** – repetition index; (c) **Measurability of output** – can the outcome be checked without redoing it.

**Autonomy.** Williamson's logic: frequent, measurable, low-specificity work goes to whoever is cheapest (outsourcer, vendor agent, own agent). Specific and hard-to-measure work stays with people or owned agents. Evidence to move: a price per unit and a measurable acceptance test.

**Three metrics.**
- Licence utilisation = active seats in 30 days ÷ paid seats.
- Cost per unit by sourcing option (internal, external, agent).
- Tool overlap € = spend on tools with > 70% shared usage pattern.

**Disputed belief.** Barry should show licence waste on page one. It is the fastest real cash anyone will find, faster than any agent.

---

### D8 · Internal-audit analyst

**School.** COSO Internal Control–Integrated Framework (2013); three lines model (IIA 2020); NIST AI RMF and ISO/IEC 42001 for AI controls; EU AI Act risk tiers.

**How to evaluate a company.**
1. Identify the objectives and risks for each process (COSO: control environment, risk assessment, control activities, information, monitoring).
2. Find the key controls: approvals, segregation of duties, reconciliations. Evidence: process flows showing sign-off steps; ERP approval logs.
3. Test design and operating effectiveness on a sample; note where controls are done by habit with no evidence.
4. Map each AI use to an EU AI Act tier and ISO 42001 control set.
5. Rate the evidence behind every Barry figure: observed, joined, estimated.

**How to classify work.** (a) **Consequence of error** – trivial / reversible / material / regulated; (b) **Control role** – none / supports a key control / is a key control; (c) **Evidence trail** – does the step leave a record a reviewer can test?

**Autonomy.** Levels follow Parasuraman, Sheridan and Wickens by stage (gather, analyse, decide, act). An agent can act alone only on work rated trivial or reversible, with a complete log. Promotion needs: simulation results, a live shadow period with a sampled audit, a named control owner, and segregation (the agent cannot approve its own output). Demotion is automatic when the sampled error rate breaches tolerance.

**Three metrics.**
- Control evidence rate = key-control executions with a testable record ÷ all executions.
- Exception rate = cases outside the main path ÷ all cases.
- Agent override rate = agent outputs changed by reviewer ÷ agent outputs sampled.

**Disputed belief.** Simulation is evidence of capability, never of control. Auditors will not sign off on a sandbox grade alone.

---

### D9 · Productivity economist

**School.** Labour productivity and total factor productivity (Solow); task-based models (Autor, Levy and Murnane 2003; Acemoglu and Restrepo 2019); exposure measures (Eloundou et al. 2023); Brynjolfsson's productivity J-curve.

**How to evaluate a company.**
1. Define output in real units (cases closed, orders shipped), not hours or revenue alone.
2. Measure inputs: labour hours (Monitor, HR), capital and tools (finance), agent compute (credits).
3. Compute output per hour by process and its trend; decompose change into volume, mix and efficiency.
4. Estimate task exposure: O*NET generalised work activities mapped to observed activity classification, plus Eloundou-style exposure.
5. Expect a J-curve: productivity dips during adoption. Measure for 2–4 quarters before judging.

**How to classify work.** (a) **Routine vs non-routine** × **cognitive vs manual** (ALM); (b) **Exposure** – none / tool-assisted / direct (Eloundou E0–E2); (c) **Complementarity** – does automating it raise the value of the rest of the job (augment) or remove it (displace).

**Autonomy.** Task by task, not job by job. Move a task up when observed output per hour rises with quality held; watch for the reinstatement effect (new tasks appearing).

**Three metrics.**
- Output per hour = units ÷ labour hours (by process, quality-adjusted).
- Multi-factor productivity = units ÷ (labour cost + tool cost + agent cost), indexed to baseline.
- Reinstatement share = hours on tasks that did not exist at baseline ÷ total hours.

**Disputed belief.** Cost per unit is a finance view; output per hour is the economic one. The cost people undercount quality and new tasks.

---

### D10 · The sceptic: hours saved never become cash

**School.** Ex-post evaluation of IT and automation programmes; Solow's paradox; the Green Book's optimism-bias adjustments; Flyvbjerg's reference-class forecasting.

**How to evaluate a company.**
1. Ignore the business case. Read the ledger: has headcount, contractor spend, overtime or licence spend fallen?
2. If not, ask where the freed hours went. Usually: meetings, email, scope creep, Parkinson's law.
3. Apply a reference-class haircut to every planned benefit (40–60% for automation programmes is common in public post-implementation reviews).
4. Only count benefits with a P&L line and an owner who will be held to it.

**How to classify work.** One dimension: **cash path** – can a saving here leave the building? Hiring freeze in a growing team; contractor or BPO spend; overtime; licences; none.

**Autonomy.** Indifferent to who does it. The only question is whether the cost line moves. Promotion evidence: a falling cost line after go-live, with volume held constant.

**Three metrics.**
- Cash conversion of benefit = Δ cash cost (volume-adjusted) ÷ claimed saving.
- Hours-to-headcount ratio = FTE reduction ÷ (freed hours ÷ annual hours per FTE).
- Freed-hours drift = share of freed hours absorbed by unscheduled work 3 months later (Monitor: activity mix).

**Disputed belief.** Barry should not show a € figure for hours saved anywhere on the page. Everyone else wants it labelled; I want it gone.

---

## Part 2 · Discussion

**Q1. Should Barry show money for freed hours at all?**
D10 opened: "Every vendor shows 'hours × rate = €'. Finance teams ignore it, rightly." D1 agreed the multiplication is wrong but said the number exists: "Freed hours at the capacity cost rate is the value of unused capacity. It's real cost being paid for nothing. Show it as that." D4 added the Green Book split: cash-releasing vs non-cash-releasing, shown in separate columns, never summed. D9 sided with D1: showing nothing hides the economics. D10 held out.
**Vote: show freed capacity in hours and in € at capacity cost, labelled "capacity, not cash", in a separate column from cash; count as cash only what the ledger shows. 9 of 10** (D10 against: no € at all).

**Q2. What is the denominator for capacity?**
D1 wanted Kaplan's practical capacity (about 80% of paid hours). D9 wanted Monitor's observed active hours, since that is what the data actually says. D8 warned that observed hours miss off-device work (phone calls, paper, thinking), so any rate built on them overstates cost per hour. D3 proposed practical capacity as the default with Monitor used to calibrate and a confidence flag when observed coverage is below 70%.
**Vote: practical capacity (default 80% of paid hours), calibrated by Monitor, with coverage shown. 7 of 10** (D9, D6, D5 for observed hours with an off-device allowance).

**Q3. Which one number goes first: cost per unit, output per hour, or headcount elasticity?**
D1, D2, D3, D5, D7 for cost per unit (it carries rates, tools and agent credits in one figure and reconciles to the ledger). D9 for output per hour. D6 for headcount elasticity. D2 insisted it be shown by segment, not as one average; the group accepted a distribution beneath it.
**Vote: cost per unit of work first, with its distribution. 6 of 10.** Output per hour sits beside it (D9 accepted that, D6 did not).

**Q4. Is a simulation grade enough to promote work to an agent?**
D6: "The simulation is graded against the team on real cases. That's a better test than most firms run on new hires." D8: "It proves capability. Control is a separate question: who reviews, what's logged, can it approve itself." D10: "And it proves nothing about cash." Everyone accepted that the simulation is Barry's strongest evidence and the first gate, not the last.
**Vote: simulation is required but not sufficient; promotion also needs a live shadow period, a tested control and a named owner. 10 of 10.**

**Q5. Can Monitor metadata alone classify work?**
D5 and D9 said metadata gives strong signals for repetition, variant count and re-keying. D2 and D8 said consequence of error and value vs failure demand need the system of record. Agreement: metadata proposes, connectors confirm, and each classification carries its evidence grade.
**Vote: Monitor proposes the class, connectors confirm it, and every class shows its evidence grade. 8 of 10** (D9, D5 would accept Monitor-only classes above a high-confidence threshold).

---

## Part 3 · Consensus framework from Group D

### (a) Evaluation method: "Count, Cost, Trace, Choose, Prove, Bank"
1. **Count the work.** Units of work per process from the system of record, team time per process from Monitor (teams ≥ 10), observed coverage. Evidence: connectors + Monitor; coverage ≥ 70% or flagged.
2. **Cost the work.** Capacity cost rate per team = full cost ÷ practical hours; time equations per process variant; cost per unit; reconcile to the ledger within 5%. Evidence: HR, GL, process flows.
3. **Trace to outcomes and money.** Driver tree from P&L line to process leaf; cost by segment; value vs failure demand; cash path for each process. Evidence: CRM, ticketing, finance.
4. **Choose what changes.** Remove failure demand and waste first; then pick the doer with the lowest cost per unit at agreed quality and acceptable risk. Evidence: classification below.
5. **Prove it.** Simulation against the team baseline, then a live shadow period with sampled audit and a tested control.
6. **Bank it.** Monthly planned vs realised, cash and capacity reported separately, an owner per benefit, 12 months.

### (b) Work-classification dimensions ("Work profile")
| Dimension | Levels | How measured |
|---|---|---|
| **Repeat rate** | One-off / Weekly pattern / Daily routine / High-volume | Monitor repetition index, process-flow frequency; ticket volume |
| **Rule fit** | Fixed rules / Rules with known exceptions / Judgement | Main-variant share, variant count, time-per-unit variance (Monitor); exception codes (ERP) |
| **Input shape** | Structured system data / Mixed / Unstructured (email, documents, calls) | Tool concentration and app mix (Monitor); calendar for calls |
| **Cost of a mistake** | Trivial / Reversible / Material / Regulated | Control map (COSO), EU AI Act tier, finance thresholds; not from Monitor |
| **Cash path** | Avoided hire / Contractor or overtime cut / Licence cut / Redeploy to named work / None | HR plan, AP spend, licence data + Monitor usage |
| **Demand type** | Value demand / Failure demand | Ticket reason codes, reopen rates |

Every class shows its **evidence grade**: Observed (Monitor), Joined (Monitor + system of record), Estimated (assumption).

### (c) Autonomy model ("Who signs it off")
Per stage of the work (after Parasuraman, Sheridan and Wickens): **Gather → Weigh → Decide → Act**. Each stage sits on one rung:
1. **Person does it**
2. **Person with a helper** (tool suggests, person does)
3. **Agent proposes, person decides**
4. **Agent acts, person samples**
5. **Agent acts alone, audited**

The doer (script, agent, outsourcer, person) is chosen separately by cost per unit (transaction-cost logic). **Remove** is a separate verdict, taken before any rung.

**Promotion evidence, one rung at a time:** (1) simulation on ≥ 200 real cases with error rate at or below the team's (upper 95% bound) and cost per unit at or below the team's; (2) live shadow ≥ 4 weeks with sampled override rate under tolerance; (3) a designed and tested control, full log, no self-approval; (4) a named owner and a cash path signed before go-live. Rung 5 only for Trivial or Reversible cost of a mistake. **Demotion is automatic** when sampled error or override rate breaches tolerance for 2 consecutive weeks.

### (d) Page-one metrics (each with confidence and evidence grade)
- **Cost per unit of work** = (Σ team hours on process × capacity cost rate + tool cost + agent credits) ÷ units completed; shown with its distribution by segment.
- **Unused capacity** = practical hours − Σ(time per unit × units), in hours and € at capacity cost, labelled "capacity, not cash".
- **Cash realised vs plan** = volume-adjusted Δ cash cost (hires avoided, contractors, overtime, licences) ÷ planned cash benefit; capacity realisation (freed hours in named work ÷ freed hours) beside it, never added.
- **Output per hour** (quality-adjusted) = first-time-right units ÷ labour hours.
- **Licence utilisation** = active seats in 30 days ÷ paid seats.

### (e) Names
Method: **Count, Cost, Trace, Choose, Prove, Bank**. Classification: **Work profile** (Repeat rate, Rule fit, Input shape, Cost of a mistake, Cash path, Demand type). Autonomy: **Who signs it off** (five rungs over Gather, Weigh, Decide, Act) plus **Remove**. Evidence: **Observed / Joined / Estimated**. Benefits: **Capacity** vs **Cash**.

### What Group D rejects outright
- **Hours × average rate = cash saved**, and any total that adds capacity and cash together.
- **FTE-saved headlines** without a cash path and a named owner.
- **100%-of-paid-hours denominators** and rates built on observed hours without a coverage flag.
- **Risk-appetite sliders** that scale the benefit number up or down; risk changes the rung, not the saving.
- **Promoting work on a simulation grade alone**, or letting an agent approve its own output.
- **Automating failure demand** before removing it.
- **Any per-person score, ranking or cost**; teams of 10 or more only.
- **Multi-year NPV** with no monthly realisation tracking against a measured baseline.
