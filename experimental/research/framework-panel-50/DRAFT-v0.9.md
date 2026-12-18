# Draft v0.9 · How the company runs: Barry's framework

Merged from round 1 (`r1-A-strategy.md`, `r1-B-process.md`, `r1-C-workdesign.md`, `r1-D-finance.md`, `r1-E-ai-governance.md`). Each numbered item is put to a vote in round 2. In brackets: which round-1 groups proposed it (A strategy · B process · C work design · D finance · E AI governance).

The framework has five parts: **Company scan** (how Barry evaluates a company), **Work profile** (how it classifies work), **Hand-over ladder** (who or what should do it), **Vital signs** (what goes on page one) and **Evidence grade** (how sure Barry is). It replaces the borrowed five kinds of work, six end states, three postures and four phases.

---

## Part 1 · Company scan (the evaluation method)

**S1. Ten steps, in this order.** [A B C D E]
1. **Ground rules.** Purpose, data protection impact assessment, works agreement where a council exists, Barry's own EU AI Act position. Nothing is observed before this. [E]
2. **Frame.** Customer segments, objectives with owners, demand and service promises, and a first guess at the constraint. The frame is a hypothesis the data then tests. [A B]
3. **Observe.** Barry Monitor baseline for 2–4 weeks, coverage per team of 10 or more, work done off the laptop estimated and flagged. [B C E]
4. **Map.** One process per unit of work (ticket, invoice, order, lead). Desktop time joined to case ids; join rate shown. Roles from HR. Decisions tagged inside tasks. Capability and APQC code kept as labels, not as the spine. [A B C E]
5. **Measure flow and cost.** Touch and wait time, work in progress, Little's law, the bottleneck. First-time-right and variation. Cost per unit by time-driven activity-based costing at practical capacity (80% of paid hours by default), reconciled to the ledger within 5%. [A B D]
6. **Profile the work** on the dimensions in Part 2. [all]
7. **Remove or redesign first.** Failure demand, waste, redundant hand-offs and reversals are taken out before anything is automated. [all]
8. **Decide who does it.** A rung on the hand-over ladder per stage of the task, an accountable owner on record, and the legal ceiling. [all]
9. **Prove it.** Simulation, then shadow run, then a limited live slice, each against the team's own baseline with intervals. [all]
10. **Bank and hold.** Monthly realised against planned, cash and capacity reported apart, control charts, automatic demotion, and a score of how well past verdicts predicted reality. [A B C D]

**S2. Order work by the bottleneck and by evidence, not by calendar phase.** Every opportunity is *proven*, *in proof* or *not yet*, and sorted by its effect on the constraint and its cost per unit. [A B]

**S3. No company-wide AI posture setting.** Risk changes the ceiling for a piece of work (Part 3), never a slider that scales the benefit. [A B D E]

## Part 2 · Work profile (how work is classified)

**P1. The unit classified is a task, with the decisions inside it tagged.** [C, 7 of 10; B steps; E decisions]

**P2. Eight dimensions.** Each has levels, a measurement and a confidence. Monitor proposes a level; connectors and people confirm it.

| # | Dimension | Levels | Measured from |
|---|---|---|---|
| P2.1 | **How repeatable** | One main path · a few paths · many paths · one-off | Monitor: repetition index, sequence entropy, path variants, exception share, coefficient of variation of handle time [A B C D E] |
| P2.2 | **How rule-bound** | Written rule · rule with known exceptions · judgement · novel | Process owner + decision tags; Monitor: approval steps, reversal rate [B C D E] |
| P2.3 | **Input form** | Structured · documents and messages · conversation · physical | Monitor: app category (form, document, mail, call) [B D E] |
| P2.4 | **How checkable** | Checked automatically · quick human check · only by later outcome · not checkable | Connectors: verifiers, QA sampling, outcome lag [A E C] |
| P2.5 | **What's at stake** | Undo in minutes · undo with effort · hard to undo · irreversible, regulated or affects people | Control register, DPIA, EU AI Act tier [all] |
| P2.6 | **Who else it needs** | Alone · in sequence · back and forth | Monitor: hand-offs, messaging and meeting time tied to the process [A B C E] |
| P2.7 | **Where the know-how lives** | In the system · written down · in many heads · in few heads | Knowledge base coverage, sample interviews; never a named person [C E] |
| P2.8 | **Value and flow** | Value-adding · required control · failure demand or waste; and at the bottleneck · feeds it · slack | Process map, demand analysis [A B D] |

**P3. Label agreement is published.** Every inferred label is checked against a sample of 30–50 episodes per team; the agreement score (kappa) is shown, and labels below 0.6 are hidden. [C 9 of 10]

**P4. Exposure scores only set the order of investigation.** Public task-exposure ratings (O*NET, Eloundou et al.) never produce a verdict, a forecast or headcount on their own. [A C]

## Part 3 · Hand-over ladder (who or what does the work)

**L1. Five rungs.** [A B C D E agree on the shape; names merged]
- **0 · People only**
- **1 · Agent suggests** (gathers, prepares, recommends)
- **2 · Agent drafts, a person approves each one**
- **3 · Agent acts, a person samples and takes exceptions** (a veto window)
- **4 · Agent runs it, the owner answers for it** (reports only)

**L2. Off the ladder.** **Remove or redesign** is decided first (step 7). Who builds or does the work (a person, a rule or script, an agent, an outside provider) is chosen separately, by cost per verified unit; it does not change the rung. [A B D E]

**L3. Per stage.** Each task has four stages: **Gather · Make sense · Decide · Act**. Each stage sits on its own rung. The headline rung is the lower of Decide and Act. [C D]

**L4. Ceilings.** Irreversible, regulated or high-risk work stops at rung 2 unless the control owner signs a risk assessment. Work that is not checkable stays at rung 1. Prohibited uses stay at 0. [all]

**L5. Gates. One rung at a time; pass criteria written before the test.**
- **To 1:** data use permitted, legal tier allows it, evidence grade C or better. [E]
- **To 2:** an owner on record; a Simulation pass on cases the agent has not seen, including hard cases experts named, at least 200 cases, with quality, cycle time and cost per unit no worse than the team at the lower bound of a 95% interval; a playbook the team has reviewed. [A B C D E]
- **To 3:** a live shadow period of at least 4 weeks (or a set number of units) with the override rate under tolerance; agreement with the team at least the team's agreement with itself; a planted-error check that the people reviewing are not rubber-stamping; tested stop and undo; consultation where jobs change; a signed plan for the freed hours and their cash path. [B C D E]
- **To 4:** weeks at rung 3 within tolerance, a passed time-to-stop drill, and low or reversible stakes only. [B D E]

**L6. Demotion is automatic.** One out-of-control signal, or two weeks over tolerance, moves the work down one rung. [A B C D E]

**L7. Each rung is an MCP permission scope** for any agent Barry serves: read · sandbox write · capped action · action. [E]

**L8. An agent is never the accountable party and never approves its own output.** [B D E]

## Part 4 · Vital signs (page one)

Every figure carries its evidence grade (Part 5).

**V1. Cost per verified unit** = (people hours × role capacity cost rate + review and exception hours × rate + tool and agent cost) ÷ units that passed the quality check. [all five]

**V2. First-time-right** = units not reworked, reopened or escaped within N days ÷ units; agents and team shown side by side with intervals. [A B D E]

**V3. Flow at the bottleneck** = units a week through the constraint, with flow efficiency (touch time ÷ lead time) and wait (work in progress ÷ arrival rate). [A B C]

**V4. Unused capacity** = practical hours − Σ(time per unit × units), in hours and in € labelled *capacity*, never *saving*. [A D C]

**V5. Value realised** = volume-adjusted change in cash cost ÷ planned cash benefit, with capacity realisation (freed hours redeployed or demand absorbed ÷ freed hours) beside it, never added to it. [A B C D]

**V6. Second-page signs:** owner coverage (decisions with one accountable owner and tested stop/undo ÷ decisions agents take part in), oversight load (review hours ÷ agent units, with the rubber-stamp ratio), coordination share, licence utilisation. [C D E]

## Part 5 · Evidence grade (how sure)

**E1. Four grades on every figure and verdict.** [B C D E]
- **A · Outcome-proven:** joined to the system of record with an outcome.
- **B · Joined:** desktop time joined to case ids.
- **C · Observed:** Barry Monitor only.
- **D · Estimated:** public task data, interviews or calendars.

**E2. Readiness and autonomy figures are not shown below grade C**, and no verdict above rung 1 rests on grade C alone. [B E]

**E3. Coverage is shown everywhere:** observed ÷ expected device-days, case-join rate, label agreement, freshness. [all]

## Part 6 · Rules (rejected outright by all five groups)

**R1.** Hours × rate shown as cash or savings; any total that adds capacity and cash.
**R2.** Any score, ranking, cost or figure about an individual, or a group under 10, including context served to agents.
**R3.** A single "% automatable" or "FTE saved" headline.
**R4.** Promotion on a Simulation grade alone, or more than one rung at a time.
**R5.** Automating failure demand instead of removing it.
**R6.** A company-wide risk or posture slider; calendar phases.
**R7.** Capturing content, or inferring emotion or culture from metadata.

## Open questions for round 2

**Q1.** Eight dimensions, or cut to six (A and C want six)? If six, which two go?
**Q2.** Should Part 1 start with *Frame* (strategy first, A 7 of 10) or *Observe* (data first, A minority, C, B)?
**Q3.** A name for the whole framework. Candidates: *How the company runs* · *Company scan* · *Operating map* · *Work ledger*.
**Q4.** Is 200 Simulation cases the right floor for every process, or should it scale with stakes (B: 6 of 10 for thresholds by consequence)?
