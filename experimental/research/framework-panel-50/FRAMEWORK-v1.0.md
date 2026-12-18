# Work ledger · Barry's framework for evaluating a company · v1.0

Agreed by a simulated panel of 50 business analysts in two rounds (16 Dec 2026). Round 1: five groups of ten proposed frameworks from their own schools (`r1-*.md`). Round 2: all 50 debated and voted on a merged draft (`DRAFT-v0.9.md`, votes in `r2-*.md`). **Simulated personas, not real people.** Every item below passed with a clear majority; the vote is given where it was contested.

Groups: **A** strategy and business models · **B** business architecture and process · **C** work design and task analysis · **D** finance and performance · **E** AI, data and governance.

---

## What a company is

A company turns **demand** into **outcomes** by moving **units of work** (tickets, invoices, orders, leads) through **processes**, done by **roles**, which can be people or agents, in **systems**, at a **cost**, under **rules**, towards **objectives**. A good evaluation also says **how sure** it is of each of those.

## The framework at a glance

| Part | Question it answers | Replaces in today's Blueprint |
|---|---|---|
| 1 · **Company scan** | How do we evaluate this company? | "Built from 30 days of real work" (no method) |
| 2 · **Work profile** | What kind of work is this task? | The five kinds of work |
| 3 · **Hand-over ladder** | Who or what should do it, and what proves it? | The six end states and the three postures |
| 4 · **Vital signs** | What does leadership see first? | AI-ready hours, € worth a year |
| 5 · **Evidence grade** | How sure are we? | One "Confidence 87%" |
| 6 · **Track record** | Were Barry's past verdicts right? | Nothing |
| 7 · **Rules** | What Barry never does | Scattered privacy notes |

Ordering work: by bottleneck and evidence (**proven · in proof · not yet**), not calendar phases. There is no company-wide AI posture (S3: 50 of 50).

**Name** (Q3, the closest vote of the panel): *Work ledger* 16 · *How the company runs* 15 · *Operating map* 14 · *Company scan* 5. *Work ledger* is used here, with *Company scan* as the name of the method in Part 1 (A's proposal). **Barry's team should make the final call.**

---

## Part 1 · Company scan: how Barry evaluates a company

Ten steps. *Ground rules* come first (50 of 50). *Frame* comes before *Observe* (Q2: 33 to 17), as a one-page hypothesis the data then tests, with the Monitor baseline starting the same week and covering every team of 10 or more whatever the frame says.

1. **Ground rules.** Purpose, data protection impact assessment, Barry's own EU AI Act position, and an AI use register. Where a works council exists, nothing is observed until a works agreement is signed; elsewhere, a documented attestation. *(E; theory: GDPR Art. 35, BetrVG §87(1)6, ISO/IEC 42001)*
2. **Frame.** Customer segments and cost-to-serve, objectives with owners, demand pattern (steady · peaky · seasonal) and service promises, strategic weight of each activity, and a first guess at the constraint. *(A, B; Porter value chain, balanced scorecard, theory of constraints)*
3. **Observe.** Barry Monitor baseline for 2–4 weeks; coverage per team of 10 or more; off-laptop share of work estimated per team and flagged. *(B, C, E)*
4. **Map.** One process per type of unit of work, with the interactions between objects kept (an order and its invoice). Desktop time joined to case ids, join rate shown. Every task linked to the process and unit it serves, so cost rolls up to the ledger. Roles from HR. Decisions tagged inside tasks, each with its accountable role from the delegation-of-authority matrix. Capability, APQC code and service kept as roll-up labels, not as the spine. *(B, D, E; object-centric process mining, BIZBOK, APQC PCF)*
5. **Measure flow and cost.** Touch and wait time, work in progress, Little's law, the bottleneck and its utilisation, service-level attainment. First-time-right and variation. Cost per unit by time-driven activity-based costing at practical capacity (80% of paid hours by default), reconciled to the ledger within 5%. Each process stage gets a **value role** (customer-facing · back stage · required control · failure demand or waste) and a **flow position** (constraint · feeds it · after it · slack), inherited by its tasks. The baseline is **locked** here, adjusted for volume and mix. *(A, B, D; Kaplan and Anderson, Lean, queueing theory)*
6. **Profile the work** on the six dimensions of Part 2, validated against a labelled sample (P3). Critical-decision interviews on the top five hotspots supply named hard cases to the Simulation. *(C; cognitive task analysis)*
7. **Remove or redesign first.** Failure demand, waste, redundant hand-offs and reversals are taken out before anything is automated. A recorded gate per step, signed by the process owner, with no loss of outcome. Reported as an outcome with its own cycle-time and cost evidence. *(all five)*
8. **Decide who does it.** A rung on the hand-over ladder per stage of the task; an owner on record; the legal ceiling; a named **benefit owner** and **cash path** (or "capacity only"); the change in roles, spans and sign-offs it implies. Each verdict is logged as a **dated forecast** (effect ± interval, by when). *(A, D, E)*
9. **Prove it.** Simulation, then shadow run, then a limited live slice. The redesigned flow is graded on system-of-record outcomes, against the current team, on the same units. *(all five)*
10. **Bank and hold.** A benefits register tracked monthly for 12 months against the locked baseline; cash and capacity reported apart; control charts; automatic demotion; re-proof after any change; and calibration of past verdicts (Part 6). *(A, B, C, D, E)*

**S2 · Ordering work.** Every opportunity is *proven* (grade A evidence from a live slice), *in proof* or *not yet*. Within each, sorted by effect on the constraint, then cost per verified unit, then service-level gap.

**S3 · No posture slider.** Risk sets the ceiling for a piece of work (Part 3), never a company-wide setting that scales the benefit.

---

## Part 2 · Work profile: how work is classified

**P1 · The unit.** The thing classified is a **task (step) within the process for one unit of work**, with the decisions inside it tagged. The observed episode stays the measured unit.

**P2 · Six dimensions** (Q1: six 30, eight 20). Monitor proposes a level, connectors and people confirm it, and every level carries an evidence grade.

| # | Dimension | Levels | Measured from | Theory |
|---|---|---|---|---|
| 1 | **How repeatable** | One main path · a few paths · many paths · one-off | Monitor: repetition index, sequence entropy, path variants, exception share, p90/p50 handle time | Autor-Levy-Murnane routine tasks; Six Sigma variation |
| 2 | **How rule-bound** | Written rule · rule with known exceptions · judgement · novel | Process owner's decision tag sets the level; Monitor flags candidates (approval dwell, branch predictability = 1 − H(next step \| context) ÷ H(next step), reversal rate) | Simon programmed vs non-programmed decisions; Cynefin; DMN |
| 3 | **How checkable** | Checked automatically · quick human check · only by later outcome · not checkable | Connectors: verifiers (an automatic check counts only once its own error rate is measured), QA sampling, outcome lag in days, the team's agreement with itself on a double-marked sample | Human-in-the-loop design; verification |
| 4 | **What's at stake** | Undo in minutes · undo with effort · hard to undo · irreversible | Reversal rate from connectors (refunds, reopens, credit notes); € materiality threshold set by finance; control covering the step (none · detective · preventive or segregation of duties, from the COSO register) | COSO; consequence-of-error analysis |
| 5 | **Who else it needs** | Alone · in sequence · by sign-off · back and forth | Hand-offs per unit and ping-pong rate from the joined log; approval depth; context switches per unit; messaging and meeting time only as a hint | Mintzberg coordination; Galbraith information processing; Thompson interdependence |
| 6 | **Where the know-how lives** | In one system · across systems, rules written · across systems, rules unwritten · in people | Knowledge-base coverage; Monitor look-ups to reference sources per unit. Concentration only as a band for teams of 20 or more, never from interviews about a person | Nonaka tacit/explicit knowledge |

**Beside every task (fields, not dimensions):**
- **legal tier**: prohibited · high-risk (Annex III) · transparency · minimal;
- **input form**: structured · mixed · documents and messages · conversation · physical. This comes from Monitor's app-category mix; physical work is not observable and is grade D;
- **value role** and **flow position**, inherited from the process stage (step 5);
- **evidence grade**;
- capability and APQC codes;
- public exposure ratings as grade-D labels.

**P3 · Labels are checked and published.** The team labels a sample of 30–50 episodes per team, and Barry publishes the confusion matrix and agreement score (kappa):
- **Below 0.6:** the label is shown as *unconfirmed* and excluded from verdicts. Its hours are costed as "unallocated", so the ledger still reconciles.
- **0.6 to 0.8:** the label is marked *provisional*.
- **Re-sampling:** every quarter, and after any process change.

**P4 · Exposure is a prior, not a verdict.** Public ratings (O*NET, Eloundou et al. 2023) may propose which tasks enter Simulation first and appear as grade-D context. They never produce a verdict, a forecast, headcount or a page-one figure.

**P5 · The classification must earn its place.** Each quarter, every dimension is tested for whether it predicts Simulation and live outcomes. One that hasn't predicted anything after four quarters is dropped. *(A, C)*

---

## Part 3 · Hand-over ladder: who or what does the work

**L1 · Five rungs** (50 of 50 on the shape).

| Rung | Name | What it means | MCP scope (L7) |
|---|---|---|---|
| 0 | **People only** | No agent involvement | none |
| 1 | **Agent suggests** | Gathers, prepares, recommends | read |
| 2 | **Agent drafts, a person approves each one** | Nothing leaves without a person | sandbox write |
| 3 | **Agent acts, a person samples and takes exceptions** | A veto window; the sample rate and the exception rule are recorded per step | capped action |
| 4 | **Agent runs it, the owner answers for it** | Works to an outcome contract (key result, guard-rails, budget) with a complete log | action |

**L2 · Off the ladder.**
- **Remove or redesign** is a recorded gate before any rung above 0.
- **Who builds or does the work** is chosen separately: a person, a rule or script, an agent, or an outside provider. The choice goes on cost per verified unit, including the cost to specify, monitor, correct and switch.
- **A rule or script that acts sits on the ladder too**, with the same owner, stop and undo gates.

**L3 · Per stage.** Each task has four stages: **Gather · Make sense · Decide · Act**.
- Each stage sits on its own rung.
- Decide is rated per tagged decision and takes the lowest of them. It needs grade B evidence or better, because Monitor sees decisions poorly.
- Stages that can't be separated take the task's lowest rung.
- The headline rung is the lower of Decide and Act.
- Cost per verified unit is reported per task, not split by stage.

*(Theory: Parasuraman, Sheridan and Wickens, four-stage model of automation)*

**L4 · Ceilings.**
- **Prohibited uses:** no verdict and no what-if.
- **EU AI Act Annex III high-risk work:** stops at rung 2 until Article 14 human-oversight and Article 26 deployer duties are complete.
- **Other irreversible or regulated work:** stops at rung 2 unless the control owner signs a risk assessment and a compensating control has been tested.
- **Work that isn't checkable:** stays at rung 1.
- **Work whose know-how is "in people":** stays at rung 1 until the team has written and signed a playbook.
- **Customer-facing work:** keeps a person the customer can reach, at every rung.

**L5 · Gates.** Work moves up one rung at a time, and the pass criteria and margin are written before the test (50 of 50 on one rung at a time).
- **To rung 1:**
  - data use is permitted;
  - the legal tier allows it;
  - evidence grade C or better.
- **To rung 2:**
  - an owner on record;
  - a dated forecast;
  - evidence grade B or better, with team coverage of at least 80%;
  - a Simulation pass graded on system-of-record outcomes, on cases the agent hasn't seen, including every hard case experts named;
  - quality, cycle time and cost per unit no worse than the team at the lower bound of a 95% interval;
  - repeat reliability over k runs;
  - every failure classified by severity;
  - a playbook the team has reviewed.
- **To rung 3:**
  - a live shadow period of at least 4 weeks, or a set number of units, with the override rate under tolerance;
  - agreement with the team at least the team's agreement with itself;
  - a planted-error check that reviewers aren't rubber-stamping;
  - tested stop and undo;
  - grade A outcome evidence;
  - workers' representatives informed (Art. 26), and consultation where jobs change;
  - the staff handling exceptions did the task by hand in the last 30 days;
  - a residual-job check: what's left for the team isn't only exceptions, or the job is redesigned;
  - the structure change signed by the line manager;
  - a benefit owner and cash path signed;
  - agent cost per unit stable within ±10% over the shadow period.
- **To rung 4:**
  - weeks at rung 3 within tolerance;
  - a passed time-to-stop drill;
  - stakes "undo in minutes" or "undo with effort" only;
  - an outcome contract.

**Simulation sample size scales with stakes** (Q4: 39 to 11):

| Stakes | Floor | Rule |
|---|---|---|
| Undo in minutes | 200 cases | Plus a minimum number of each expert-named hard case |
| Undo with effort | 400 | Non-inferiority power calculation sets n above the floor |
| Hard to undo | 800 | Power calculation; severe failures must be zero, with the 95% upper bound (about 3 ÷ n) under the written tolerance |
| Irreversible | Rung 2 ceiling (L4) | Same severe-failure bound before any exception is signed |

**L6 · Demotion is automatic, and change means re-proof.** Work moves down one rung on any of:
- a point beyond 3σ on a control chart set up before go-live;
- a rising override rate, or missed planted faults;
- a rising reversal rate, or input drift;
- agent cost per verified unit above the team's for two weeks;
- one severe incident;
- an expired quarterly review.

Any change of model, prompt, tool or vendor version sends the work back through its last gate. Each agent use logs time to detect, time to stop and undo rate. Each demotion is scored against the forecast that promoted the work.

**L7 · Rungs are permissions.** Each rung is an MCP permission scope, granted per task stage, for any agent Barry serves, other vendors' agents included.
- **Caps:** amount, count, scope and € per day.
- **Out-of-scope calls:** refused and logged.
- **Logging:** with the agent and model version.

**L8 · Accountability.** An agent is never the accountable party. Separation of duties holds: no actor, person or agent, both prepares and approves the same item, and an agent never approves another agent's output in place of a person.

---

## Part 4 · Vital signs: page one

Every figure shows its evidence grade with its coverage, e.g. "B · 64% joined".

**V1 · Cost per verified unit** (50 of 50)
= (people hours × role capacity cost rate + review, exception and oversight hours × rate + incident and undo cost + agent and tool cost + amortised Simulation and playbook build) ÷ units that passed the quality check.
Shown by customer segment and process variant (cost-to-serve), with its spread and a band from the cost rate and join rate.

**V2 · First-time-right**
= units not reworked, reopened or escaped within N days ÷ units. N is fixed per process from the outcome lag before the baseline. Agents and team side by side, with intervals; for agents, also repeat reliability (right on all k runs). Beside it, exported variance = errors caught downstream or by the customer ÷ all errors detected.

**V3 · Flow at the bottleneck**
= units a week through the constraint (and throughput € = units × contribution per unit), with:
- **constraint utilisation:** arrival × service time ÷ servers;
- **flow efficiency:** touch time ÷ lead time;
- **wait:** work in progress ÷ arrival rate;
- **service-level attainment;**
- **hand-offs per unit.**

A figure that fails the Little's law check drops one evidence grade.

**V4 · Unused capacity**
= practical hours − Σ(time per unit × units), in hours, split into at the constraint and elsewhere. Only the constraint share raises throughput. Each freed hour has a status: *removed · redeployed · not yet*. It is never a standalone headline. Any € figure is labelled *capacity*, never *saving*.

**V5 · Value realised**
- **Cash:** volume- and mix-adjusted change in cash cost ÷ planned cash benefit. The plan is shown after a reference-class haircut (default 40%), from a benefits register with an owner, P&L path, mechanism and lag for each item, tracked monthly for 12 months against the locked baseline.
- **Capacity, beside it, never added to cash:** freed hours split by fate (absorbed · redeployed · hiring avoided · not realised). Only hours moved into named new work count, agreed with the works council where one exists. Shown with the reinstatement ratio: new-task hours ÷ hours displaced.

**V6 · Page two**
- **Governance:** owner coverage and oversight load (review hours ÷ agent units, with the rubber-stamp ratio). Both move to page one once any work sits at rung 3 or above.
- **Licence utilisation:** active seats in 30 days ÷ paid seats.
- **Coordination share and approval depth.**
- **Exception load:** units off the main path, with p90/p50.
- **Codification ratio:** units handled without a look-up ÷ units.
- **Waste share, conformance rate and rolled throughput yield.**
- **Goal-linked effort share and quality-adjusted output per hour.**
- **Agent and tool spend:** its own resource pool, with credits at model-API price, licences, cost rate, spend cap and trend.
- **Headcount elasticity:** team-level, graded, only here.

---

## Part 5 · Evidence grade: how sure

**E1 · Four grades on every figure and verdict.** A figure takes the lowest grade of its inputs.

| Grade | Meaning | Condition |
|---|---|---|
| **A · Outcome-proven** | Joined to the system of record with an outcome | Cost figures also reconcile to the ledger within 5% |
| **B · Joined** | Desktop time joined to case ids | Case-join rate at least 70%, otherwise C |
| **C · Observed** | Barry Monitor only | Coverage shown |
| **D · Estimated** | Public task data, interviews, calendars | Never on page one; working view only |

**E2 · What each grade allows.**
- No € figure of any kind below grade B.
- No verdict above rung 1 below grade B.
- No promotion to rung 3 or above without grade A.
- No per-process verdict while the join rate is under 60%.
- Below grade C, Barry shows the work map and the data still missing, not a blank page. A labelled range may appear in the working view.

**E3 · Coverage everywhere.**
- observed ÷ expected device-days;
- case-join rate, in bands (under 30% · 30–70% · over 70%);
- label agreement;
- freshness;
- estimated off-laptop share per team;
- for cost figures, time-equation fit = 1 − |modelled − observed hours| ÷ observed hours;
- a lineage link from every figure to its sources, transforms and date.

---

## Part 6 · Track record: were Barry's verdicts right?

*(A gap, 8 of 10; folded in from V5, L6 and step 10)*
- Every verdict is a dated forecast (effect ± interval, by when), logged before proof.
- Barry publishes its calibration: the Brier score of past verdicts, and the gap between Simulation and live results.
- Each demotion is scored against the forecast that promoted the work.
- Versioned record: each rung change is a signed process and decision model (*B gap, 6 of 10*). The AI use register lists every use with owner and legal tier. It also shows the team-level share of time in AI tools not in the register (shadow AI), and a maturity check mapped to ISO/IEC 42001 and NIST AI RMF (Govern, Map, Measure, Manage) (*E gap, 7 of 10*).
- Optional peer benchmark by APQC code, as grade-D context only, never the target (*B gap, 6 of 10*).

---

## Part 7 · Rules: what Barry never does

All passed 46–50 of 50.

- **R1.** Hours × rate shown as cash or savings, or any total that adds capacity and cash.
- **R2.** Any score, ranking, cost or figure about an individual or a group under 10. This includes context served to agents, and any cell that can be derived by subtracting two published cells. A banded spread for a team of 20 or more is not a figure about an individual.
- **R3.** A single "% automatable" or "FTE saved" headline. FTE appears only as capacity in hours, beside cost per unit.
- **R4.** Promotion on a Simulation grade alone, or more than one rung at a time.
- **R5.** Automating failure demand instead of removing it.
- **R6.** A company-wide risk or posture slider, or calendar phases.
- **R7.** Capturing content. Inferring emotion, stress, sentiment or engagement (prohibited at work under EU AI Act Art. 5), or culture, values, style or skills, from metadata.

---

## What changes in Barry's Blueprint

| Today (mirrors Skan) | Work ledger |
|---|---|
| Five kinds of work: Execution, Comprehension, Creation, Decision, Communication | Six work-profile dimensions per task, with evidence grades and published label agreement |
| Six end states, from "Agent runs it" to "Remove the step" | Hand-over ladder rungs 0–4 per stage, plus *Remove or redesign* as a gate before it |
| Cautious, Balanced, Bold posture | No slider. Ceilings come from stakes, checkability, legal tier and know-how. |
| Four calendar phases | Proven · in proof · not yet, sorted by constraint and cost per verified unit |
| "€ worth a year" (hours × €48 × 46) | Cost per verified unit; value realised, cash and capacity apart; benefits register |
| "Confidence 87%" | Grade A–D on every figure, with coverage and lineage |
| A classification you have to trust | A track record: dated forecasts, Brier score, Simulation-to-live gap |

## What Barry Monitor supplies today, and what needs connectors

- **From Monitor alone:**
  - How repeatable (repetition index, path variants, p90/p50 handle time);
  - candidates for how rule-bound (approval dwell, branch predictability);
  - who else it needs (hand-offs, switches);
  - where the know-how lives (look-ups);
  - input form;
  - observed hours, coverage and freshness (evidence grade C);
  - unused capacity in hours.
- **Needs connectors:**
  - case ids for grade B;
  - outcomes and reversals for grade A, how checkable and what's at stake;
  - HR rates for cost per unit;
  - the ledger for value realised;
  - the control register and legal tier for ceilings.
- **Never from metadata:** whether a reviewer actually reviewed (that's what planted errors are for), intent, emotion, culture, and anything about a person.

## Theory behind it

- **Strategy and structure:** Porter (value chain); Kaplan and Norton (balanced scorecard); Goldratt (theory of constraints); Mintzberg (coordination mechanisms); Galbraith (information processing).
- **Process and flow:** van der Aalst (process mining, object-centric); Little's law and queueing theory; Lean and Six Sigma; APQC PCF; BIZBOK; DMN.
- **Work and decisions:** Simon (programmed decisions); Snowden (Cynefin); Autor, Levy and Murnane; Acemoglu and Restrepo (displacement and reinstatement); Eloundou et al. 2023; Nonaka (knowledge).
- **Socio-technical design:** Trist and Bamforth; Hackman and Oldham; Bainbridge (ironies of automation).
- **Automation levels:** Sheridan and Verplanck; Parasuraman, Sheridan and Wickens.
- **Cost and value:** Kaplan and Anderson (time-driven activity-based costing); benefits realisation management; reference-class forecasting; Brier score.
- **Governance:** COSO; EU AI Act (Art. 4, 5, 14, 26, Annex III); ISO/IEC 42001; NIST AI RMF; GDPR Art. 35; BetrVG §87.
