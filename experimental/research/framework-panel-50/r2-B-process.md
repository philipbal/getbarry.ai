# Round 2 · Group B · Business architecture and process analysts

The same ten simulated analysts as round 1 (personas, not real people): B1 business architect (BIZBOK), B2 APQC benchmarking, B3 BPMN/DMN modeller, B4 Lean value-stream, B5 Six Sigma black belt, B6 object-centric process mining, B7 task mining, B8 queueing and capacity, B9 SIPOC and shared services (COSO, RACI), B10 the sceptic (evidence grading, TDABC). They read `DRAFT-v0.9.md`, their own `r1-B-process.md` and the other four groups' files. Run on 16 Dec 2026.

---

## 1 · Debate

**Where the draft beats our round-1 proposal.** B10 opened: "The four evidence grades are better than my four. 'Outcome-proven' as the top grade is exactly what I wanted, and coverage on every figure (E3) is measurement-validity discipline." B5 agreed and went further on P3: publishing label agreement (Cohen's kappa) is measurement system analysis applied to inferred labels, which our round 1 named but never made a rule. B9 accepted Group E's **cost per verified unit** over our plain cost per unit: dividing by units that passed the check is a COSO-style control built into the metric. B3 welcomed L7: an MCP permission scope per rung is the executable artefact he wanted, even if it is not BPMN. Everyone accepted Group E's *Ground rules* step and Group D's split of cash from capacity (V5), which is benefits realisation management done properly.

**Where it lost something.** Three losses, argued hard.

1. *The spine.* B6: "P1 makes the task the unit. We voted 7 of 10 for an object-centric process as the spine. A task with no case behind it cannot be costed, queued or outcome-graded; flattening invoices and orders into one case creates convergence and divergence errors (van der Aalst, OCEL 2.0)." B8 and B4 backed him: Little's law and value-stream maps only exist where objects move through steps. Group C's task focus (O*NET, Autor-Levy-Murnane) is right for *describing* work, wrong for *measuring* it. Compromise: classify the step (task) inside the process of a unit of work. B1 and B9 still want capability and service as roll-ups; the group agreed they are labels, which the draft already says.
2. *Outcomes before autonomy.* B10: "E2 lets a rung-2 verdict rest on grade B, joined desktop time with no outcome. A Simulation graded on metadata grades the agent on looking busy in the right order." We voted 9 of 10 for this in round 1 and still do. L5 must say the Simulation is graded on system-of-record outcomes, with the non-inferiority margin and sample size fixed first (B5, hypothesis testing).
3. *Redesign before proof.* B4: S1 puts *remove or redesign* before *prove*, but never says what is simulated. Train on today's flow and you teach today's waste (Lean). The Simulation must run the redesigned flow, graded against the current team on the same units.

**Items from other groups we now accept.** The per-stage ladder (Gather, Make sense, Decide, Act; Parasuraman, Sheridan and Wickens) from C and D: B3 sees it maps onto lanes and gateways. Group D's practical capacity at 80% and the 5% ledger reconciliation (Kaplan and Anderson). Group A's calibration score for past verdicts. Group E's rubber-stamp check (automation bias literature).

**Items we resist.** B10, B8 and B2 resist P2.7 *Where the know-how lives*: metadata cannot measure it without pointing at people, and Group C's own measures (look-ups per unit, concentration) drift toward individuals. B8 resists V4 as written: unused capacity outside the constraint does not raise throughput (theory of constraints), so it must be split. B5 and B9 resist the merged rung 3: sampling and exception routing are different control designs, so each step must state both. B2 resists the absence of any external comparison (APQC Open Standards Benchmarking): "a mirror, not a diagnosis." B9 resists that service levels appear nowhere on page one (SLA attainment, ITIL/BABOK service view) and wants segregation of duties stated, not implied.

**On the open questions.** Q2 split the room as in round 1: B1, B2, B9 and B8 want demand and promises framed first because Kingman's formula needs arrival variability before you can read a queue; B7 and B10 want data first to avoid confirmation bias. The group settled on *Frame first, as a one-page hypothesis, with the Monitor baseline starting the same week*. On Q4, B5 restated: sample size comes from a power calculation on the non-inferiority margin, and the margin tightens with stakes, so a fixed 200 is too many for trivial work and far too few for irreversible work.

---

## 2 · Votes

| Item | Accept | Amend | Reject | Exact wording change (amend/reject) |
|---|---|---|---|---|
| S1 | 4 | 6 | 0 | Step 4: "one process per object type (ticket, invoice, order, lead), with object interactions kept"; step 9: "prove the redesigned flow, graded on system-of-record outcomes against the current team on the same units". |
| S2 | 8 | 2 | 0 | "…sorted by effect on the constraint, then cost per verified unit, then service-level gap." |
| S3 | 10 | 0 | 0 | |
| P1 | 2 | 7 | 1 | "The unit classified is a step (task) in the process of a unit of work, with decisions tagged; capability, APQC code and service roll up from steps as labels." Reject (B9): classify services, not tasks. |
| P2 | 7 | 3 | 0 | Cut to six: drop P2.7 and fold P2.6 into P2.8 as "hand-offs per unit". |
| P2.1 | 8 | 2 | 0 | "Show variation (CV of handle time: < 0.3 / 0.3–0.8 / > 0.8) as its own read-out; take path variants from the event log where joined." |
| P2.2 | 6 | 4 | 0 | "Measured by share of gateways expressible as a decision table (DMN) and reversal rate; Monitor think time only as a hint." |
| P2.3 | 9 | 1 | 0 | Add level "mixed (forms plus documents)", measured by app-category share per unit. |
| P2.4 | 9 | 1 | 0 | "An automatic check counts only once its own error rate has been measured." |
| P2.5 | 8 | 2 | 0 | Add "control covering the step: none / detective / preventive or segregation of duties, from the COSO register." |
| P2.6 | 6 | 3 | 1 | "Hand-offs = role or team lane changes per case from the joined log; messaging and meeting time only as a supporting hint." Reject (B8): merge into P2.8. |
| P2.7 | 4 | 3 | 3 | "Measured only from documentation coverage and team-level look-ups per unit; grade D unless joined; never below team." Reject (B2, B8, B10): drop; not measurable from metadata without pointing at people. |
| P2.8 | 6 | 4 | 0 | "Two read-outs: Value (value-adding / required control / failure demand / waste) and Flow position (constraint / feeds it / slack, from the queueing model on joined data)." |
| P3 | 8 | 2 | 0 | "Hide below 0.6, mark 0.6–0.8 'provisional'; re-sample each quarter or when the process changes." |
| P4 | 10 | 0 | 0 | |
| L1 | 7 | 3 | 0 | "Rung 3 records, per step, both the sample rate and the exception rule." |
| L2 | 9 | 1 | 0 | "Remove or redesign is a recorded gate for every step (owner sign-off, no outcome loss) before any rung above 0." |
| L3 | 7 | 3 | 0 | "Stage rungs are set from the Simulation and the record, not Monitor alone; where stages can't be separated the task takes its lowest rung." |
| L4 | 10 | 0 | 0 | |
| L5 | 3 | 7 | 0 | To 2: "Simulation graded on system-of-record outcomes (grade A), non-inferiority margin and sample size fixed before the test, floor scaled by stakes (see Q4)." |
| L6 | 9 | 1 | 0 | "Out-of-control signal = a point beyond 3σ on a control chart set up before go-live." |
| L7 | 8 | 2 | 0 | "Capped action states its caps (amount, count, scope) per step, logged with the agent and model version." |
| L8 | 8 | 2 | 0 | Add "and segregation of duties holds: the agent that prepares an item cannot release it." |
| V1 | 9 | 1 | 0 | Add "with a band from the capacity cost rate and the join rate." |
| V2 | 8 | 2 | 0 | "N days fixed per process before the baseline; rolled throughput yield on page two." |
| V3 | 7 | 3 | 0 | Add "constraint utilisation (arrival rate × service time ÷ servers) and service-level attainment." |
| V4 | 6 | 4 | 0 | "Split into at the constraint and elsewhere; only the constraint share can raise throughput." |
| V5 | 9 | 1 | 0 | "Same baseline window and measurement method before and after." |
| V6 | 6 | 4 | 0 | Add "waste share, conformance rate and join rate." |
| E1 | 8 | 2 | 0 | "A figure takes the lowest grade of its inputs; model-inferred labels keep their source grade with the kappa shown." |
| E2 | 1 | 9 | 0 | "…and no verdict above rung 1 without grade A outcomes for quality, nor any per-process verdict while the join rate is under 60%." |
| E3 | 9 | 1 | 0 | "Join rate shown in bands: < 30% / 30–70% / > 70%." |
| R1 | 10 | 0 | 0 | |
| R2 | 10 | 0 | 0 | |
| R3 | 9 | 1 | 0 | "FTE may appear only as capacity in hours beside cost per unit, never as a headline or saving." |
| R4 | 10 | 0 | 0 | |
| R5 | 10 | 0 | 0 | |
| R6 | 10 | 0 | 0 | |
| R7 | 10 | 0 | 0 | |

---

## 3 · Open questions

**Q1. Eight dimensions or six?** Keep eight **7** · cut to six **3** (B2, B8, B10: drop P2.7, fold P2.6 into P2.8). The majority keeps eight but amends P2.7 and P2.8 as above.

**Q2. Start with Frame or Observe?** Frame first **7** (B1, B2, B3, B4, B5, B8, B9) · Observe first **3** (B6, B7, B10). Condition from the majority: the frame is one page, explicitly a hypothesis, and the Monitor baseline starts the same week after ground rules.

**Q3. Name for the whole framework.** *Operating map* **5** · *How the company runs* **2** · *Work ledger* **2** · *Company scan* **1**. Reason: "Company scan" is already Part 1's name; using it for the whole confuses the parts.

**Q4. 200 Simulation cases for every process, or scale with stakes?** Scale with stakes **7** · flat 200 **3** (B1, B2, B7). Proposal: sample size from a power calculation on a pre-set non-inferiority margin, with floors of 200 (undo in minutes), 400 (undo with effort) and 800 plus expert-named hard cases (hard to undo); irreversible work stays capped at rung 2 regardless.

---

## 4 · Gaps

1. **Service levels and demand pattern** (7 of 10: B1, B2, B4, B5, B6, B8, B9). The draft has no promise-kept measure and no arrival variability. Add SLA attainment (units within promise ÷ units) and demand pattern (steady / peaky with ca² > 1 / seasonal) to step 2 and page one; Kingman shows variability drives waiting as much as volume.
2. **Conformance and audit artefact** (6 of 10: B3, B5, B6, B9, B10, B4). Add a conformance rate per process (cases following the required control path ÷ cases, by conformance checking on the event log) and record every rung change as a versioned, signed process and decision model the control owner and auditor can read.
3. **External comparison** (6 of 10: B1, B2, B5, B8, B9, B7). Optional peer comparison by APQC PCF code on cost per verified unit, cycle time and first-time-right, graded D unless from a verified benchmark, shown as context and never as the target on its own.
