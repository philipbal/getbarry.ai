# Round 1 · Group A · Strategy and business-model analysts

How should Barry evaluate a company and classify its work? Ten simulated senior analysts (personas, not real people) from the strategy and business-model schools. Brief: `BRIEF-R1.md`. Run on 16 Dec 2026.

Ground rules they accepted before starting: Monitor sees metadata only (focus, timing, clicks, switches), teams of 10 or more, pseudonymised, nobody scored or ranked; connectors add HR, ticketing/ERP/CRM, finance and calendar; Barry's edge is that a verdict can be tested in a Simulation against the team before it goes live.

---

## Part 1 · Positions

### A1 · Value-chain and activity-system strategist

**School:** Porter's value chain (1985), activity systems and fit (Porter, "What is strategy?", 1996), cost drivers.

**Evaluate a company:**
1. Split activities into primary (inbound, operations, outbound, marketing and sales, service) and support (infrastructure, HR, technology, procurement). Evidence: org directory and process flows mapped to activities.
2. Attach cost to each activity: people time × role rate plus tool and spend. Evidence: Monitor hours by process, HR rates, finance ledger.
3. Find the cost drivers for each activity (volume, variety, rework, hand-offs). Evidence: ticketing/ERP volumes, variant counts.
4. Map the linkages: where one activity's output is another's input, and where hand-offs cluster. Evidence: process-flow transitions across teams.
5. Mark the activities that carry the company's differentiation: the few that customers pay for and rivals find hard to copy.

**Classify work:** *Chain position* (primary / support); *Strategic weight* (distinctive / parity / commodity: from the strategy frame, confirmed by margin data); *Linkage density* (low / medium / high: cross-team transitions per unit from process flows).

**Autonomy:** commodity support work goes first and can go furthest; distinctive work is redesigned with agents assisting, never handed over first, because fit is the moat and you only break it once.

**Metrics:**
- Support-to-primary effort ratio = support hours ÷ primary hours (Monitor, by team).
- Activity cost per unit = (hours × rate + tool cost) ÷ units, per activity.
- Hand-off density = cross-team transitions ÷ completed units.

**I believe, others will dispute:** Barry should refuse to recommend agent ownership of distinctive activities in year one, even if the Simulation says the agent is better.

---

### A2 · Business-model and value-proposition analyst

**School:** Business Model Canvas and Value Proposition Design (Osterwalder and Pigneur), jobs-to-be-done, service blueprinting (Shostack's line of visibility).

**Evaluate a company:**
1. Name the customer segments and the job each pays to get done. Evidence: CRM segments, revenue by segment.
2. Draw the service blueprint per segment: front stage (customer sees it), back stage, support processes. Evidence: process flows plus which apps are customer-facing (CRM, helpdesk, email to external domains as counts only).
3. Attach revenue streams and cost structure to each segment. Evidence: finance, CRM.
4. Compute cost-to-serve per segment and see which work actually earns money.

**Classify work:** *Visibility* (front stage / back stage / support: app category plus ticket channel); *Revenue link* (directly billed / enables a sale or renewal / no revenue link: CRM and billing connectors); *Promise* (under an SLA / internal target / no promise: ticketing SLA fields).

**Autonomy:** front-stage work needs a human the customer can reach, whatever the agent's grade; back-stage work is judged on cost and quality alone. Evidence to promote front-stage work: customer outcome (CSAT, repeat contact) no worse in a live shadow period.

**Metrics:**
- Cost-to-serve per segment = Σ(activity cost per unit × units consumed by segment) ÷ customers in segment.
- Gross margin per unit of work = (revenue per unit − cost per unit) ÷ revenue per unit.
- Revenue-linked effort share = hours on revenue-linked work ÷ observed hours.

**I believe, others will dispute:** the Blueprint should open on revenue streams and segments, not on processes. A process view without the customer tells you how to be efficient at the wrong things.

---

### A3 · Organisational-effectiveness analyst (McKinsey 7S)

**School:** 7S (Waterman, Peters and Phillips, 1980), Mintzberg's coordination mechanisms, Galbraith's information-processing view.

**Evaluate a company:**
1. Separate the hard S (strategy, structure, systems) from the soft S (shared values, style, staff, skills). Say plainly that metadata sees the hard S and almost none of the soft.
2. Structure: teams, spans, reporting lines. Evidence: HR connector.
3. Systems: which tools carry which processes and how concentrated they are. Evidence: Monitor tool concentration, process flows.
4. Coordination: how work is held together. Evidence: share of time in chat, email and meetings, approval steps, hand-offs.
5. Check the S's against each other for misfit (e.g. a strategy of speed with a structure of five sign-offs).

**Classify work:** *Coordination mechanism* (standardised process / standardised output / supervised / mutual adjustment): measured by variant concentration, approval steps in flows, and communication-app share during the work; *Information load* (low / medium / high: app switches and context switches per unit, Galbraith's proxy for uncertainty).

**Autonomy:** work held together by standardised process is ready for agents; work held together by mutual adjustment is not, until someone has standardised its outputs. Promotion evidence: a written output standard exists and the Simulation grades against it.

**Metrics:**
- Coordination load = (meeting + chat + email hours) ÷ observed hours, per team.
- Approval depth = median sign-off steps per completed unit.
- Information load = app switches per unit of work.

**I believe, others will dispute:** the biggest risk of agents is structural misfit, not model error. Every agent recommendation should come with the structure change it implies (spans, roles, sign-offs) or it will be quietly undone.

---

### A4 · Balanced-scorecard and strategy-map analyst

**School:** Balanced Scorecard and strategy maps (Kaplan and Norton), time-driven activity-based costing (Kaplan and Anderson, 2004), driver trees.

**Evaluate a company:**
1. Draw the strategy map: financial ← customer ← internal process ← learning and growth, with explicit cause-and-effect hypotheses.
2. Build time equations per process: time = β0 + β1·(driver 1) + β2·(driver 2). Evidence: Monitor touch time per case joined to case attributes from the system of record.
3. Compute the capacity cost rate per role. Evidence: HR cost, practical capacity.
4. Cost every unit of work and every customer from the equations.
5. Test the map's hypotheses against the data each quarter; drop the ones the data refutes.

**Classify work:** *Perspective served* (financial / customer / internal process / learning); *Indicator type* (leading / lagging); *Cost behaviour* (driven by volume / by complexity / fixed).

**Autonomy:** move work where the time equation is stable (low residual variance) and the driver is known; unstable equations mean you do not yet understand the work. Promotion evidence: agent's time equation in Simulation has lower cost per unit at equal quality.

**Metrics:**
- Capacity cost rate = cost of capacity supplied ÷ practical capacity (≈ 80% of paid hours).
- Cost per unit = Σ(time equation × capacity cost rate).
- Unused capacity cost = (practical capacity − capacity used) × capacity cost rate.

**I believe, others will dispute:** hours freed by agents are unused capacity, not savings. They are worth nothing until a manager removes them or fills them with named work; the page should show them as a cost, not a gain.

---

### A5 · OKR and goal-cascade practitioner

**School:** OKRs (Grove; Doerr), goal cascades and alignment, benefits realisation management.

**Evaluate a company:**
1. Collect current objectives and key results with owners. Evidence: OKR tool, planning docs.
2. Link initiatives and epics to key results. Evidence: ticketing connector (epic → KR tags), not hand-tracing.
3. Measure how much effort goes to goal work versus running the business. Evidence: Monitor hours joined to ticket tags at team level.
4. Check whether KRs move when effort moves. Evidence: KR history.

**Classify work:** *Goal link* (committed KR / aspirational KR / run-the-business / unlinked); *Outcome definability* (has a measurable result / has an output only / has neither).

**Autonomy:** an agent should receive an outcome contract (a key result, its guard-rails, its budget) rather than a task list. Promote when the agent meets its key result in Simulation and then live for a full cycle without breaching guard-rails.

**Metrics:**
- Goal-linked effort = hours on KR-linked work ÷ observed hours.
- KR yield = Δ key result ÷ hours invested in its initiatives.
- Unlinked effort = hours on unlinked work ÷ observed hours.

**I believe, others will dispute:** most of the value of agents is not in doing current tasks cheaper but in releasing effort from run-the-business to goal work, so the headline should be the shift in goal-linked effort.

---

### A6 · Theory-of-constraints analyst

**School:** Theory of constraints and the five focusing steps (Goldratt), throughput accounting, queueing theory and Little's law.

**Evaluate a company:**
1. Pick the value stream and its unit of work. Evidence: system of record.
2. Measure arrivals, work in progress and lead time per step. Evidence: ticketing timestamps; Monitor touch time.
3. Find the constraint: the step with the highest utilisation and the longest queue in front of it. Evidence: queue time from process flows plus WIP counts.
4. Exploit, subordinate, elevate, then look again (the constraint moves).

**Classify work:** *Place in the flow* (at the constraint / feeds the constraint / after the constraint / off the critical path); *Wait share* (touch time ÷ lead time: low / medium / high).

**Autonomy:** an agent at a non-constraint changes nothing the customer or P&L sees; an agent that relieves the constraint, or protects it from bad input, changes everything. Promotion evidence: Simulation shows throughput at the constraint rises, not just that a step got faster.

**Metrics:**
- Throughput = units completed per week (or revenue − truly variable cost per week).
- Flow efficiency = touch time ÷ lead time.
- Little's law check: WIP = arrival rate × lead time; if it does not hold, the data join is wrong.

**I believe, others will dispute:** an hour saved at a non-constraint is a mirage. "Hours freed" should never be a headline figure, anywhere.

---

### A7 · Corporate-development due-diligence analyst

**School:** operational due diligence, post-merger integration, process mining (van der Aalst) as a diligence tool.

**Evaluate a company:**
1. Compare the stated process (SOPs, org chart) with the observed one. Evidence: process flows, variant counts.
2. Find shadow work: spreadsheets, personal tools, re-keying between systems. Evidence: Monitor tool usage against the IT register.
3. Find concentration risk: work that only a few people can do. Evidence: aggregate spread of process hours across a team, never individuals.
4. Check that systems of record match reality: what share of observed work can be joined to a case.
5. Price the integration: which processes must change at day one.

**Classify work:** *Standardisation* (one dominant path / a few paths / many paths: share of cases in top three variants); *Record coverage* (fully in a system / partly / off-system: case-join rate); *Concentration* (broad / narrow: share of team hours carried by its top fifth, team ≥ 10, no names).

**Autonomy:** do not hand off-system or highly concentrated work to an agent until it has been brought into a system and documented, because the Simulation would be trained on one person's habits.

**Metrics:**
- Variant concentration = cases in top 3 variants ÷ all cases.
- Shadow-tool share = hours in tools outside the IT register ÷ observed hours.
- Case-join rate = observed work hours linked to a case ÷ observed work hours.

**I believe, others will dispute:** a buyer needs key-person risk, and an aggregate concentration index per team is allowed within the privacy rules. The privacy-minded will say even that is a back door to ranking.

---

### A8 · Transaction-cost and make-or-buy analyst

**School:** transaction-cost economics (Coase; Williamson), agency theory, levels of automation (Parasuraman, Sheridan and Wickens, 2000).

**Evaluate a company:**
1. List the units of work and their frequency. Evidence: system of record, Monitor repetition index.
2. Score each on asset specificity (how bespoke the knowledge and systems are), uncertainty (variance and exceptions) and measurability (can the output be checked).
3. Estimate the governance cost of each mode: specify, monitor, correct.
4. Pick the cheapest governance structure that keeps quality.

**Classify work:** *Frequency* (daily / weekly / rare: repetition index, case volume); *Specificity* (generic tools / company-specific systems / tacit: tool concentration on internal apps); *Uncertainty* (exception rate, variant entropy); *Checkability* (outcome checked automatically / by sample / by expert judgement / not checkable).

**Autonomy:** agents are a third governance mode, between hiring and outsourcing: cheap to run, costly to specify and monitor. The decision is make (people), buy (vendor), delegate (agent), or drop. Checkability decides: if you cannot grade the output, you cannot delegate it, however simple it looks. Promotion evidence: monitoring cost per unit falls (fewer reviews needed) while graded quality holds.

**Metrics:**
- Exception rate = units leaving the standard path ÷ units.
- Governance cost share = (review + approval + rework hours) ÷ total hours on the work.
- Checkable share = units with an automatic quality signal ÷ units.

**I believe, others will dispute:** task-type exposure scores (Eloundou et al.) are nearly useless for the verdict; checkability and governance cost decide it.

---

### A9 · Mid-market private-equity strategy analyst

**School:** value-creation planning, EBITDA bridges, operating leverage, 100-day plans.

**Evaluate a company:**
1. Baseline EBITDA and cost by function. Evidence: finance connector.
2. Unit economics: cost per unit of work and how it moves with volume. Evidence: 12–24 months of volumes and headcount.
3. Scalability: does cost grow slower than volume? Evidence: same.
4. Value-creation levers sized, owned and dated in a bridge. Evidence: owner sign-off.
5. Track run-rate realisation monthly.

**Classify work:** *Cost behaviour* (variable with volume / steps with hires / fixed); *P&L path* (cost removed / hire avoided against an approved plan / revenue capacity / no P&L effect).

**Autonomy:** whatever the agent does, it is only "done" when the P&L path is real: a role not backfilled, a hire not made from an approved plan, or measured extra volume. Promotion evidence: run-rate saving visible in the ledger for a quarter.

**Metrics:**
- Marginal cost per unit = Δ cost ÷ Δ units over 12 months.
- Revenue per FTE (people + agent-equivalent spend).
- Realisation = realised run-rate € ÷ planned run-rate €.

**I believe, others will dispute:** if a benefit is not in the EBITDA bridge within 12 months with a named owner, it should not appear on the page. Avoided hires count only against a hiring plan that existed before Barry.

---

### A10 · The sceptic

**School:** forecasting and calibration (Tetlock), the critique of management fads, base rates.

**Evaluate a company:** frameworks describe companies after the fact and predict nothing. So:
1. Make every verdict a forecast: "Agent at this level will cut cost per unit by X ± Y within Z weeks."
2. Log it before acting, with the evidence used.
3. Score it after: right, wrong, by how much.
4. Keep only the classification dimensions that, over many forecasts, actually separated successes from failures.

**Classify work:** minimal. Two dimensions until proven otherwise: *Variability* (from Monitor and variants) and *Checkability*. Everything else must earn its place by predictive value.

**Autonomy:** promotion only on evidence, never on category. Simulation grade against the team, then a live shadow, then a limited release, with demotion triggers written down in advance. The framework's own calibration is a published metric.

**Metrics:**
- Calibration (Brier score) = mean((forecast probability − outcome)²) over all logged verdicts.
- Simulation-to-live gap = live cost per unit ÷ simulated cost per unit.
- Realised ÷ predicted benefit.

**I believe, others will dispute:** Barry should not show a work taxonomy to the buyer at all. Classification is a cost, not a product; only the verdict and its track record matter.

---

## Part 2 · Discussion

**Q1. Start from the strategy frame or from observed work?**
A2, A1 and A5 want the customer, value proposition and objectives first: "otherwise you optimise the wrong stream" (A2). A10, A7 and A8 want observed work first because "the stated strategy is the least reliable document in the building" (A7). A6 sided with the strategists on one point: you must pick the value stream and its unit before measuring anything. A4 proposed a compromise: a one-page frame (who pays for what, objectives with owners, a guess at the constraint) written in an hour, then tested by the data, not trusted.
**Vote: a short frame first, then observed work, with the frame tested by the data: 7 of 10** (A7, A8, A10 against: observed first).

**Q2. Is "hours freed" a headline?**
A6: a mirage at non-constraints. A4: unused capacity until removed or redeployed. A9: only P&L paths count. A5 defended it as a signal of redeployable effort. Compromise: show freed hours only as unused capacity, with what happened to them.
**Vote: drop "hours freed" as a headline; lead with cost per unit and throughput: 9 of 10** (A5 against).

**Q3. What decides agent readiness: task type or checkability and variability?**
A8 and A10: checkability and observed variability decide; exposure scores are priors from occupational averages, not this company. A2 and A3 argued exposure (Eloundou et al.; Autor, Levy and Murnane) is still a useful first screen where there is no data. Agreed: exposure is a prior that sets the order of investigation; the verdict comes from checkability, variability and the Simulation grade.
**Vote: checkability and variability decide, exposure only as a prior: 8 of 10** (A2, A3 against).

**Q4. Key-person concentration within the privacy rules?**
A7: a buyer needs it, as a team-level spread statistic. A3 and A10: any concentration index lets a manager work out who the "top fifth" is in a team of ten. Compromise: only for teams of 20 or more, shown as a band (broad / narrow), never a number per person, never ranked.
**Vote: allow a banded team-level concentration, teams ≥ 20: 6 of 10** (A2, A3, A5, A10 against).

**Q5. Keep a classification at all?**
A10 wants none shown. Everyone else: the buyer and any agent reading the Blueprint over MCP need a shared vocabulary, but each dimension must be measurable from data and must change a decision.
**Vote: keep six dimensions or fewer, each measurable and decision-changing, and drop any that fail to predict after four quarters: 9 of 10** (A10 against).

---

## Part 3 · Consensus framework from Group A

**(a) Evaluation method**
1. **Frame** (one page): segments and what they pay for, objectives with owners, a guess at the constraint. Tested by the data, not trusted.
2. **Map**: value streams, primary vs support activities, the unit of work for each. Evidence: process flows + system of record; show the case-join rate.
3. **Measure flow and cost**: touch time, wait time, WIP, volume; time-driven cost per unit using role capacity cost rates (practical capacity ≈ 80%). Check Little's law.
4. **Find the constraint and the cost drivers.**
5. **Profile the work** on the six dimensions below.
6. **Decide who does it**: keep, delegate to an agent at a level, buy in, or drop.
7. **Prove it**: Simulation grade against the team, then live shadow; log each verdict as a dated forecast.
8. **Track payback and calibration**: realised vs predicted, P&L path, Brier score.

**(b) Work dimensions ("Work profile")**

| Dimension | Levels | Measured by |
|---|---|---|
| Value role | customer-facing / core back stage / support | process + app category, CRM/ticket channel |
| Place in the flow | at the constraint / feeds it / after it / off the critical path | queue time, WIP, utilisation |
| Repeatability | one main path / a few paths / many paths / one-off | repetition index, variant share, exception rate |
| Checkability | checked automatically / by sampling / by expert judgement / not checkable | outcome fields in system of record |
| Coordination | standardised / supervised (sign-offs) / mutual adjustment | approval steps, comms share, hand-offs per unit |
| Stakes | reversible / material / regulated or key control | COSO control register, EU AI Act tier |

**(c) Autonomy model ("Delegation ladder")** grounded in Sheridan–Verplanck and Parasuraman et al.:
1. **Keep with people**
2. **Agent prepares**, person decides and acts
3. **Agent acts, person approves each**
4. **Agent acts, person samples**
5. **Agent runs, person takes exceptions**

Off the ladder: **Drop the work** (eliminate the step) and **Buy it in** (vendor). Promotion is one rung at a time and needs: Simulation grade ≥ team baseline on quality, cycle time and cost per unit (lower confidence bound not worse); live shadow of at least 4 weeks or a set number of units with exceptions under threshold; control-owner sign-off where Stakes = regulated; a written demotion trigger. Regulated work stops at rung 3 unless a risk assessment says otherwise. Not checkable means it stays at rung 2 or below.

**(d) Page-one metrics**
- **Cost per unit of work** = Σ(touch time × role capacity cost rate + tool and agent cost) ÷ units completed.
- **Throughput at the constraint** = units through the constraint per week; plus **flow efficiency** = touch time ÷ lead time.
- **First-time right** = units not reopened or reworked within N days ÷ units.
- **Payback realised** = realised run-rate € (P&L path named) ÷ predicted €; with **calibration** (Brier score) of past verdicts.
- Freed hours appear only as **unused capacity cost** = idle practical capacity × cost rate.

**(e) Names**: the method is **"How the company runs"**; steps: *Frame, Map, Measure, Find the constraint, Work profile, Who does it, Proof, Payback*. Dimensions: *Value role, Place in the flow, Repeatability, Checkability, Coordination, Stakes*. Autonomy: *Delegation ladder*. Sequencing: by **proven / in proof / not yet**, ordered by effect on the constraint, not by calendar phases.

**What Group A rejects outright**
- Hours × rate presented as cash, and "hours freed" as a headline.
- A company-wide AI risk-appetite setting: autonomy is decided per unit of work, on evidence.
- Calendar phases that assume work matures on schedule.
- Verdicts from task-type exposure scores alone.
- Any per-person score, ranking or named key-person list.
- Inferring culture, values or style (7S soft elements) from metadata.
- Capability maps or taxonomies with no unit of work and no data behind them.
