# Round 1 · Group B · Business architecture and process analysts

Ten simulated senior analysts (personas, not real people) answer `BRIEF-R1.md`: how should Barry evaluate a company and classify its work? Run on 16 Dec 2026. Each states a position; the group then debates and votes.

Shared ground rules they all accepted before starting: Monitor sees metadata only (app and window focus, timing, clicks, switches); every figure is shown for teams of 10 or more, pseudonymised; nobody is scored.

---

## Part 1 · Positions

### B1 · Business architect (BIZBOK)

**School.** BIZBOK capability maps, value streams and the information map; Porter's value chain for the top level.

**Evaluating a company.**
1. List the value streams: each starts from a trigger stakeholder and ends in a value item (order fulfilled, claim paid). Evidence: interviews, CRM/ERP object types.
2. Build a capability map to level 3 (what the company must be able to do, not how). Evidence: org chart, HR job families, system inventory.
3. Cross-map value-stream stages to capabilities. This is where you see which capability carries which stage.
4. Heat-map capabilities by observed effort and system concentration from Monitor (tool concentration, focus duration) and by cost from HR rates.
5. Tie each hot capability to an objective with an owner.

**Classifying work.** (a) *Capability role*: differentiating / core operational / supporting. Measured by mapping process to capability, then effort share from Monitor. (b) *Value-stream contribution*: direct (moves the value item) / enabling / none. (c) *Business object changed*: which information concept (customer, order, invoice) the work creates or updates, from connectors.

**Autonomy.** Decide per capability per stage. Differentiating capabilities stay human-led longer, however repetitive, because they carry the brand. Supporting capabilities move first. Promotion needs a value-stream lead-time improvement, not a task time saving.

**Three metrics.**
- Capability effort share = observed hours mapped to capability ÷ total observed hours.
- Value-stream lead time = median(value item delivered − trigger received).
- Cost per value item = Σ stage costs ÷ value items delivered.

**I'll be disputed on.** The capability map should be the spine of the blueprint. Processes change every quarter; capabilities last for years, so that is what an executive steers by.

---

### B2 · APQC PCF benchmarking analyst

**School.** APQC Process Classification Framework (levels 1–5: category, process group, process, activity, task), Open Standards Benchmarking, cost-to-serve.

**Evaluating a company.**
1. Code every observed process to a PCF element at level 3, activity at level 4. Evidence: Monitor process flows plus a short analyst review.
2. Split operating categories (1.0–6.0) from management and support (7.0–13.0).
3. Normalise volumes: invoices, tickets, hires, orders, from connectors.
4. Compare each coded process with peer benchmarks (cost per transaction, FTE per €1bn revenue, cycle time), quartile by quartile.
5. Prioritise where the company sits in the bottom quartile and the volume is high.

**Classifying work.** (a) *PCF code and level*, which makes any company comparable to any other. (b) *Category*: operating / management and support. (c) *Transaction intensity*: low / medium / high units per FTE per day, from connectors over Monitor-attributed hours.

**Autonomy.** I take a portfolio view: benchmark leaders show what is already automated in a process. If top-quartile peers run accounts payable at 3 touches per invoice, a 9-touch team has a known gap and the target level is known too.

**Three metrics.**
- Cost per transaction = (process hours × loaded rate + tool cost) ÷ transactions.
- FTE per unit of scale = FTE on PCF process ÷ (revenue €bn or transactions ÷ 1,000).
- Benchmark gap = (company value − peer median) ÷ peer median, per PCF element.

**I'll be disputed on.** Buyers' first question is "how do we compare?". A blueprint without external benchmarks is a mirror, not a diagnosis.

---

### B3 · BPMN process modeller

**School.** BPMN 2.0 and DMN; Simon's programmed vs non-programmed decisions.

**Evaluating a company.**
1. Agree the process scope and start/end events with the process owner.
2. Draft the as-is model from discovered flows (Monitor + event logs), then validate it in a walkthrough. Evidence: process flows, interview.
3. Mark every gateway: what decides the branch, and is that decision written down anywhere? Evidence: policies, ERP rule tables.
4. Extract decisions into DMN tables where possible. If a decision cannot be written as a table, it is a judgement.
5. Model the to-be with task types changed.

**Classifying work.** BPMN task types already form a classification: *manual task* (off-system) / *user task* (a person in a system) / *business rule task* (DMN) / *script or service task* (machine). Add (b) *decision expressibility*: fully tabular / tabular with exceptions / judgement. Monitor measures (a) by system focus vs gaps and (b) partly by variant spread after each gateway.

**Autonomy.** An end state is a change of task type in an executable model. User task → user task with agent suggestion → service task with a human approval user task → service task with an escalation boundary event. You can read the control design straight off the diagram.

**Three metrics.**
- Decision expressibility = gateways with a DMN table ÷ total gateways.
- Variant concentration = cases on top 3 variants ÷ all cases.
- Hand-offs per case = mean lane changes per case.

**I'll be disputed on.** Every autonomy change should be shipped as a BPMN/DMN artefact, because otherwise the auditor has nothing to sign.

---

### B4 · Lean value-stream mapping analyst

**School.** Lean value-stream mapping, the 8 wastes (defects, overproduction, waiting, unused talent, transport, inventory, motion, extra processing), flow efficiency.

**Evaluating a company.**
1. Walk one value stream end to end; draw current state with process boxes, data boxes and a timeline.
2. Measure touch time per step (Monitor, joined to the case) and lead time (system of record).
3. Tag waste on each step and between steps.
4. Draw the future state: remove, combine, then simplify.
5. Only then ask what to automate.

**Classifying work.** (a) *Value*: value-adding (customer would pay) / required non-value (control, law) / waste. (b) *Waste type* from metadata: *motion* ≈ app switches per unit; *waiting* ≈ idle gaps in the case timeline; *extra processing* ≈ the same app pair visited repeatedly per unit (re-keying); *defects* ≈ reopen and rework loops from ticketing. (c) *Flow state*: flowing / batched / queued.

**Autonomy.** The first level is **remove the step**. An agent that does waste faster is a faster waste. Nothing goes to Simulation until it has passed a "can we delete it?" check.

**Three metrics.**
- Flow efficiency = touch time ÷ lead time.
- Switch load = app switches ÷ unit of work.
- Waste share = hours on steps tagged waste ÷ process hours.

**I'll be disputed on.** Simulate the future-state map, not the current one. Training agents on today's work teaches them today's waste.

---

### B5 · Six Sigma black belt

**School.** DMAIC, critical-to-quality trees, rolled throughput yield, statistical process control, measurement system analysis.

**Evaluating a company.**
1. Define CTQs per process with the customer of the process (accuracy, time, completeness).
2. Validate the measurement system: is the Monitor/connector data repeatable? Check coverage and that the same work gets the same label.
3. Baseline first-time-right, rolled throughput yield and variation for at least 4 weeks.
4. Analyse sources of variation (team, shift, variant, input channel).
5. Improve, then hold the gain with control charts.

**Classifying work.** (a) *Variation*: coefficient of variation of touch time per unit — stable (< 0.3) / patterned (0.3–0.8) / erratic (> 0.8). (b) *Quality*: first-time-right ≥ 95% / 80–95% / < 80%, from ticketing reopen or ERP correction. (c) *Standardisation*: share of cases on the dominant variant.

**Autonomy.** Promotion is a hypothesis test. Agent vs team on the same units in Simulation: first-time-right non-inferior to the team within a pre-agreed margin, one-sided 95%, with the sample size stated up front. After go-live a p-chart on defects; one out-of-control signal demotes the agent one level automatically.

**Three metrics.**
- First-time-right = units with no rework or reopen in N days ÷ units.
- Rolled throughput yield = Π first-pass yield of each step.
- Variation = σ(touch time per unit) ÷ μ(touch time per unit).

**I'll be disputed on.** Low variation in handle time is the best single proxy for "this work is rule-bound and an agent can do it".

---

### B6 · Process-mining analyst (van der Aalst, object-centric)

**School.** Process discovery, conformance checking and enhancement; object-centric event logs (OCEL 2.0).

**Evaluating a company.**
1. Extract event logs from systems of record, per object type (order, item, invoice, ticket), not per flattened case. This avoids convergence and divergence errors.
2. Discover the process per object type and the interactions between them.
3. Check conformance against the reference model or policy: fitness, deviations.
4. Enrich with Monitor: desktop activity attached to objects by time-window and user-team correlation, giving touch time and app use per step.
5. Report bottlenecks, rework and deviations with case counts.

**Classifying work.** (a) *Object type and lifecycle stage* the work moves. (b) *Path frequency*: happy path / common variant / rare exception. (c) *Conformance*: conforming / tolerated deviation / violation. All need the event log; Monitor adds touch time and system span.

**Autonomy.** An agent is a new resource in the event log. Its traces are conformance-checked exactly like a team's. Promotion: fitness ≥ team's, rework loops ≤ team's, on the same object mix.

**Three metrics.**
- Happy-path coverage = cases following the dominant variant ÷ cases.
- Rework rate = cases with a repeated activity ÷ cases.
- Throughput time = median(last event − first event) per object type.

**I'll be disputed on.** The blueprint's data model should be an object-centric event graph. Everything else (capabilities, PCF codes, teams) is a label on it.

---

### B7 · Task-mining analyst (desktop telemetry)

**School.** Task mining and robotic process mining (segmenting user-interaction logs into routines); Autor, Levy and Murnane's routine task content; Eloundou et al. on exposure.

**Evaluating a company.**
1. Run Monitor for 2–4 weeks; check device coverage and data quality per team.
2. Segment the stream into routines: recurring sequences of app/window focus with stable timing.
3. Cluster routines across the team (≥ 10 people) and label them with the analyst and team lead.
4. Attach volumes from connectors where possible; otherwise use routine counts.
5. Rank routines by frequency × duration × repetition.

**Classifying work.** (a) *Repetition*: one-off / recurring / routine (Monitor repetition index bands). (b) *App span*: 1 app / 2–3 / 4+ per routine instance. (c) *Input form*: structured systems (ERP, CRM forms) / mixed / free-form (email, documents, chat), inferred from app and window class, never content. (d) *Think time*: share of idle-in-focus gaps > 10 s within a routine, a proxy for judgement.

**Autonomy.** High repetition, low span, structured input → fixed script or workflow. High repetition, high span or mixed input → agent with approval. Low repetition with high think time → person, with assistance.

**Three metrics.**
- Routine share = hours in recurring routines ÷ observed hours.
- Switch rate = app switches per hour of focused work.
- Focus fragmentation = 1 − (mean focus block ÷ 25 minutes), capped at 0.

**I'll be disputed on.** Metadata alone classifies the *how* of work well enough to rank opportunities, without any content and before connectors exist.

---

### B8 · Queueing and capacity analyst

**School.** Little's law (L = λW), utilisation ρ = λ ÷ (c·μ), Kingman's approximation for waiting time, Goldratt's theory of constraints.

**Evaluating a company.**
1. Get arrival rates by hour and day from ticketing/ERP (λ, and its variability ca²).
2. Get service time per unit from Monitor touch time joined to cases (μ, and cs²).
3. Count servers per step (team headcount on that step, from HR).
4. Compute utilisation and predicted wait per step; compare with observed WIP and lead time to validate.
5. Find the constraint: the step with highest utilisation and the longest queue in front of it.

**Classifying work.** (a) *Flow position*: constraint / feeder / slack. (b) *Demand pattern*: steady / peaky (ca² > 1) / seasonal. (c) *Service variability*: cs² low / high. Kingman says waiting ≈ (ca² + cs²)/2 × ρ/(1−ρ) × service time, so variability matters as much as volume.

**Autonomy.** Automate the constraint first or not at all. Time saved at a non-constraint shows up as idle time, not throughput or cash. Agents are also elastic servers, so peaky demand is the other strong case.

**Three metrics.**
- Utilisation of the constraint = λ × mean service time ÷ servers.
- WIP and lead time, checked by Little: W = L ÷ λ.
- Throughput = units completed per week at the constraint.

**I'll be disputed on.** "Hours freed" is worth zero unless it is at the constraint or the hours are redeployed and you can show it.

---

### B9 · SIPOC and requirements analyst (shared services)

**School.** SIPOC, BABOK requirements, service catalogues and SLAs, RACI and decision rights, COSO internal control.

**Evaluating a company.**
1. Build the service catalogue: what each shared-service team delivers, to whom, at what SLA.
2. SIPOC each service: suppliers, inputs, process (5–7 steps), outputs, customers.
3. Record RACI and controls per step: who is accountable, which COSO control applies.
4. Measure volumes, SLA attainment and exceptions from ticketing.
5. Use Monitor for effort per service and for unrecorded work (effort without tickets).

**Classifying work.** (a) *Input quality*: complete and structured / needs clarification / unstructured. (b) *Exception rate*: < 5% / 5–20% / > 20%, from ticketing. (c) *Control weight*: no control / detective control / preventive or segregation-of-duties control. (d) *Accountable owner*: named role or none.

**Autonomy.** An agent can be Responsible, never Accountable. Each level needs a named accountable role, the control that covers the agent, the SLA it must hold and a rollback. Segregation of duties still applies: the agent that prepares a payment cannot release it.

**Three metrics.**
- SLA attainment = units within SLA ÷ units.
- Exception rate = units routed outside the standard path ÷ units.
- Cost per service unit = (service hours × rate + tool cost) ÷ units.

**I'll be disputed on.** Classify services, not tasks. A buyer funds and contracts services; tasks are too fine to decide on.

---

### B10 · The sceptic

**School.** Evidence grading and measurement validity; Kaplan and Anderson's time-driven activity-based costing as a discipline of what can be costed.

**Evaluating a company.**
1. State what each data source can prove: Monitor proves where attention and time went; only a system of record proves what was done to which case, and with what result.
2. Measure the join: what share of desktop minutes can be attached to a case id?
3. Grade every figure: *observed* (Monitor alone), *joined* (Monitor + record), *inferred* (model), *assumed* (interview).
4. Refuse verdicts on ungraded figures.
5. Re-measure after change against the same baseline window.

**Classifying work.** Same dimensions as the others, plus (a) *evidence grade* per figure and (b) *join rate* per process: unjoined (< 30%) / partial (30–70%) / joined (> 70%).

**Autonomy.** Simulation built from metadata learns sequences of screens, not the content of decisions. An agent graded only against metadata is graded on looking busy in the right order. So the Simulation's grader must use outcomes from the system of record (approved, paid, reopened), and no step can be promoted past assisted without them.

**Three metrics.**
- Join rate = desktop minutes attributed to a case ÷ observed desktop minutes.
- Outcome coverage = units with a recorded outcome ÷ units.
- Confidence band on cost per unit, from the TDABC capacity rate and the join rate.

**I'll be disputed on.** Barry should show *no* per-process autonomy verdict until the join rate passes about 60%. Before that it shows effort and flow, labelled directional.

---

## Part 2 · Discussion

**Q1. What is the spine: capability, process/object, or service?**
B1 argued capabilities are stable and executive-facing. B6 replied that capabilities can't be measured: nothing in a log says "capability"; objects and events can. B9 wanted services because that is what gets funded. B2 noted PCF codes give comparability whichever spine is chosen. B4 and B8 sided with B6 because flow and queues only exist on objects moving through steps.
**Vote: object-centric process as the spine, with capability, PCF code and service as labels on it — 7 of 10** (against: B1, B2, B9).

**Q2. Can Monitor metadata alone classify work?**
B7: repetition, span, variation and think-time are all metadata. B10: they describe the *how*, not the *what* or the result; a routine with low variation can still have a 30% defect rate. B5 agreed with B10 that low variation is not enough without first-time-right. B5 withdrew his "low CV is the best single proxy" claim to "best proxy from metadata alone".
**Vote: Monitor alone may classify *how* work is done (repetition, variation, span, flow) — 9 of 10** (against: B10). **No autonomy verdict beyond "assisted" without system-of-record outcomes — 9 of 10** (against: B7).

**Q3. Remove before automate; simulate the current or the future state?**
B4 wants Simulation on the future-state map. B6 and B5: you can only grade an agent against a measured baseline, which is the current team. Compromise: every step must pass a "remove or merge?" check first; Simulation runs the redesigned flow, graded against the current team's measured outcomes on the same units.
**Vote: 8 of 10** (against: B7, who thinks the check slows quick wins; B2, who wants benchmark targets instead).

**Q4. Are freed hours a value?**
B8: only at the constraint, or if redeployed and shown. B2 and B9: CFOs still budget in FTE, so show hours. B10: show hours, but never as cash without the redeployment evidence.
**Vote: page one shows cost per unit and throughput at the constraint; freed hours appear only with a "redeployed / not yet" status — 7 of 10** (against: B2, B7, B9).

**Q5. What evidence promotes an agent?**
All accepted B5's design (pre-registered non-inferiority, sample size stated, control chart after go-live, automatic demotion) and B9's (named accountable role, control, rollback). Disagreement was on fixed numeric thresholds.
**Vote: statistical non-inferiority plus control owner for every promotion — 10 of 10. Same fixed thresholds for every process — 4 of 10 (rejected); thresholds set per process by consequence of error — 6 of 10.**

## Part 3 · Consensus framework from Group B

**(a) Evaluation method — "Company scan"**
1. **Scope demand**: list services and value streams, their volumes and promises (SLA) from connectors.
2. **Observe**: Monitor baseline 2–4 weeks; report device coverage and data quality per team (≥ 10).
3. **Join**: attach desktop time to units of work by case id; report join rate and evidence grade.
4. **Map**: discover the process per object type; label each step with capability, PCF code and service.
5. **Measure flow**: lead time, touch time, waits, WIP, utilisation; find the constraint.
6. **Measure quality and variation**: first-time-right, rework loops, coefficient of variation.
7. **Cost**: TDABC cost per unit (practical capacity rate by role + tools).
8. **Classify** each step on the work traits below.
9. **Redesign**: remove or merge before automating.
10. **Prove**: run the redesigned step in Simulation, graded on system-of-record outcomes against the team.
11. **Hold**: control charts after go-live; track realised vs planned per unit.

**(b) Work traits (dimensions and levels)**
| Trait | Levels | Measured by |
|---|---|---|
| Repetition | one-off / recurring / routine | Monitor repetition index |
| Variation | stable / patterned / erratic (CV < 0.3 / 0.3–0.8 / > 0.8) | Monitor touch time, joined |
| Input form | structured / mixed / free-form | app and window class; connectors |
| Decision | written rule / rule with exceptions / judgement | DMN coverage, variants after gateways, think time |
| Span | one system / few systems / many systems and hand-offs | app span, lane changes |
| Value | value-adding / required control / waste | Lean tagging + controls register |
| Flow position | constraint / feeder / slack | queueing model on joined data |
| Consequence of error | low / material but reversible / high or regulated | COSO controls, EU AI Act tier, owner |
| Evidence grade | observed / joined / outcome-proven | join rate, outcome coverage |

**(c) Autonomy — "Control ladder"** (who controls the step, separate from *how* it is built: script, workflow or model)
0. **Removed** — step deleted or merged. Evidence: owner sign-off, no outcome loss.
1. **Person** — done by people.
2. **Assisted** — agent suggests, person decides. Evidence: Monitor + traits.
3. **Approve each** — agent prepares, person approves every unit. Evidence: Simulation non-inferior on first-time-right, sample size stated, outcome data from the record, named accountable role.
4. **Sample check** — agent acts, person reviews a statistical sample. Evidence: ≥ N live units at level 3 with edit rate below target; stable control chart for 4 weeks; control and rollback documented.
5. **Exceptions only** — agent runs, escalates by rule. Evidence: sampled defect rate in control; consequence low or material-reversible.
High-consequence or regulated steps cap at level 3. One out-of-control signal demotes one level.

**(d) Page-one metrics — "Vital signs"**
- Cost per unit = (Σ role hours on process × capacity cost rate + tool cost) ÷ units completed.
- First-time-right = units with no rework or reopen within N days ÷ units completed.
- Flow efficiency = touch time ÷ lead time.
- Constraint throughput and wait = units per week at the constraint; W = WIP ÷ arrival rate.
- Evidence strength = joined minutes ÷ observed minutes, with outcome coverage.

**(e) Names**: Company scan (method), Work traits (dimensions), Control ladder (autonomy), Proof run (Simulation gate), Vital signs (metrics), Evidence grade (confidence). Sequencing is by **constraint first**, not by calendar phases.

## What Group B rejects outright
- Hours × rate presented as savings or cash.
- Automating a step before asking whether to remove it.
- Any autonomy verdict past "assisted" from desktop metadata alone.
- One company-wide "AI posture" slider; the level is set per step by evidence and consequence.
- Calendar-based phases instead of constraint- and evidence-based sequencing.
- Classifying work by cognitive verb alone, without flow, variation and consequence.
- Agents as "Accountable" in RACI, or any individual-level scoring or ranking.
