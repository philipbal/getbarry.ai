# Round 2 · Group E · AI, data and governance analysts

**Task:** debate and vote on `DRAFT-v0.9.md`, per `BRIEF-R2.md`. Same ten analysts as `r1-E-ai-governance.md` (E1 AI-readiness, E2 human-in-the-loop design, E3 agent evaluation, E4 EU AI Act, E5 ISO/IEC 42001 and NIST AI RMF, E6 decision rights, E7 data quality and lineage, E8 privacy and works councils, E9 MCP integration, E10 the sceptic). **Simulated personas, not real people.** Run on 16 Dec 2026. Barry's constraints from `BRIEF-R1.md` hold throughout: metadata only, teams of 10 or more, Simulation before agents, nothing taken from Skan.

---

## 1 · Debate

**E2:** The draft took our biggest point. L3 sets a rung per stage (Gather, Make sense, Decide, Act), which is Parasuraman, Sheridan and Wickens. Group C got there on its own, so I count it as settled. My worry is the Decide rung. Monitor sees actions well and decisions hardly at all. A Decide rung resting on Monitor alone is a guess.

**E7:** That ties into my complaint. L5 lets work reach rung 1 on grade C, and E2 stops verdicts above rung 1 resting on grade C alone. Fine. But the draft never asks whether the Simulation itself was built from a team we could see. A team with 40% coverage gives you a Simulation of 40% of that team. In DAMA terms, completeness is a property of the test set as well as the report. To 2 needs grade B and a coverage floor.

**E3:** I accept 200 cases as a floor (Group D's number). It shouldn't be the rule for everything, though. Sample size is a power calculation. Non-inferiority at a margin set by stakes, as Group B's Six Sigma view puts it. For irreversible work the useful bound is the rule of three. Zero severe failures in n cases puts the 95% upper bound near 3/n. So 200 clean cases still leaves about 1.5%, which is too much where a mistake harms a person. I also want repeat reliability over k runs, because agents fail in ways a single pass hides.

**E4:** L4 merges two things that need to stay apart. "Irreversible, regulated or high-risk stops at rung 2 unless the control owner signs a risk assessment" treats an Annex III use like a costly-to-undo invoice. Under Articles 14 and 26 the deployer's duties aren't waived by an internal signature. And "prohibited uses stay at 0" still lets Barry show a what-if for a prohibited use. I'd sooner it showed nothing.

**E8:** And P2.5 folds "affects people" into stakes. Under GDPR Article 35 and section 87(1) no. 6 of the Works Constitution Act, the legal tier is a ceiling, not a point on a reversibility scale. Keep it as its own field beside the task. Separately, step 1 says nothing is observed before ground rules. Good, but it should say plainly that where a works council exists, nothing starts without a signed agreement.

**E6:** L8 is half of COSO segregation of duties. "Never approves its own output" leaves a hole: agent A drafts and agent B approves, and no person sees it. The rule should be that nobody prepares and approves the same item, whether person or agent. I'd also add Group B's point to L2: a script that pays invoices is still on the ladder, with an owner and a stop switch.

**E10:** The draft puts oversight hours into V1, which is what I asked for. Owner coverage and the rubber-stamp ratio went to page two, though, and that is where Elish's moral crumple zone hides. Once anything sits at rung 3, those belong on page one. I'll take Group D's capacity-versus-cash split (V4, V5, R1) without reservation. It's the financial twin of our "no figure without a confidence".

**E9:** L7 survived, which I didn't expect. It needs the enforcement clause: out-of-scope calls refused and logged, for third-party agents too. And R2 should cover differencing. Two published cells of 12 and 11 can reveal a group of one.

**E5:** What's missing entirely is the management system. ISO/IEC 42001 and NIST AI RMF (Govern, Map, Measure, Manage) ask what happens when the vendor updates the model. Nothing in the draft re-runs a gate after a model or prompt change.

**E1:** I lost again on showing readiness early (E2), and I'll vote to reject it as written. On P4 I accept Group C's line that exposure only sets the order. I'll fight for input form, though. Autor, Levy and Murnane's best predictor shouldn't be cut.

**E3:** It isn't being cut. It's being measured under repeatability. Groups A and C both reached six dimensions independently. The work profile should describe the work. Value and flow describe where the work sits, and that's step 5's job (Goldratt).

---

## 2 · Votes

| Item | Accept | Amend | Reject | Change (one line, for amend or reject) |
|---|---|---|---|---|
| S1 | 4 | 6 | 0 | Step 1: "Where a works council exists, nothing is observed until a works agreement is signed; elsewhere a documented attestation." |
| S2 | 8 | 2 | 0 | "*Proven* means grade A evidence from a live slice, not a Simulation pass." |
| S3 | 10 | 0 | 0 | |
| P1 | 8 | 2 | 0 | "…with the decisions inside it tagged, each with its accountable role from the delegation-of-authority matrix." |
| P2 | 4 | 6 | 0 | "Six dimensions (input form becomes a signal under P2.1; value and flow move to step 5); legal tier and visibility recorded beside every task." |
| P2.1 | 7 | 3 | 0 | Add to measurement: "app-category mix (form, document, mail, call) as the input-form signal." |
| P2.2 | 8 | 2 | 0 | "Level set by the process owner's decision tag; Monitor only flags candidates (approval dwell, variants after a branch)." |
| P2.3 | 4 | 0 | 6 | Drop as a dimension; keep app category as a Monitor signal under P2.1. |
| P2.4 | 8 | 2 | 0 | Add to measurement: "outcome lag in days, and the team's agreement with itself on a double-marked sample." |
| P2.5 | 3 | 7 | 0 | Levels: "undo in minutes · undo with effort · hard to undo · irreversible"; the legal tier (prohibited · high-risk · transparency · minimal) is recorded beside it as a ceiling. |
| P2.6 | 9 | 1 | 0 | Add to measurement: "context switches per unit of work." |
| P2.7 | 6 | 4 | 0 | Levels: "in one system · across systems, rules written · across systems, rules unwritten · in people (team level only)." |
| P2.8 | 4 | 6 | 0 | Move out of the work profile into step 5 as a flow label on each step. |
| P3 | 8 | 2 | 0 | "…labelled by the team, not by Barry alone, and re-checked each quarter and after any process change." |
| P4 | 9 | 1 | 0 | "…may also propose which tasks enter Simulation first, never a rung." |
| L1 | 10 | 0 | 0 | |
| L2 | 7 | 3 | 0 | Add: "A rule or script that acts is on the ladder too, with the same owner, stop and undo gates." |
| L3 | 8 | 2 | 0 | Add: "The Decide rung needs grade B evidence or better, because Monitor sees decisions poorly." |
| L4 | 3 | 7 | 0 | "Annex III high-risk work stops at rung 2 until Article 14 oversight and Article 26 deployer duties are complete; a control owner's risk assessment lifts only non-Annex III irreversible or regulated work; prohibited uses get no verdict or what-if at all." |
| L5 | 2 | 8 | 0 | To 2 adds: "evidence grade B or better, observed coverage of the team ≥ 80%, repeat reliability over k runs, every failure classified by severity"; To 3 adds: "workers' representatives informed (Art. 26) and exception staff have done the task by hand in the last 30 days." |
| L6 | 8 | 2 | 0 | Add: "…or one severe incident, or an expired quarterly review." |
| L7 | 6 | 4 | 0 | Add: "Out-of-scope tool calls are refused and logged, for any agent, including other vendors' agents." |
| L8 | 6 | 4 | 0 | "…never approves its own output or another agent's in place of a person; no actor, person or agent, both prepares and approves the same item." |
| V1 | 9 | 1 | 0 | Add to the numerator: "incident and undo cost." |
| V2 | 8 | 2 | 0 | Add: "for agents, repeat reliability (right on all k runs) beside it." |
| V3 | 10 | 0 | 0 | |
| V4 | 10 | 0 | 0 | |
| V5 | 8 | 2 | 0 | "Capacity realisation counts only hours moved into named new work, agreed with the works council where one exists." |
| V6 | 4 | 6 | 0 | "Owner coverage and oversight load (with the rubber-stamp ratio) move to page one once any work sits at rung 3 or above." |
| E1 | 9 | 1 | 0 | "Grade D figures stay off page one; shown only in the working view." |
| E2 | 7 | 1 | 2 | Amend (E7): "no verdict above rung 1 rests on evidence below grade B." Reject (E1, E9): "readiness below grade C may appear as a labelled range in the working view, never on page one." |
| E3 | 8 | 2 | 0 | Add: "and a lineage link from every figure to its sources, transforms and date." |
| R1 | 10 | 0 | 0 | |
| R2 | 7 | 3 | 0 | Add: "…including any cell that can be derived by subtracting two published cells." |
| R3 | 10 | 0 | 0 | |
| R4 | 10 | 0 | 0 | |
| R5 | 10 | 0 | 0 | |
| R6 | 10 | 0 | 0 | |
| R7 | 8 | 2 | 0 | Add: "…including stress, sentiment or engagement (emotion recognition at work is prohibited, AI Act Art. 5)." |

---

## 3 · Open questions

**Q1. Eight or six dimensions?** Cut to six: **6**. Keep eight: **4** (E1, E2, E5, E9). The two that go are **P2.3 input form** (folded into P2.1 as a measured signal) and **P2.8 value and flow** (moved to step 5, since it describes position, not the work). The legal tier and visibility sit beside every task as fields, not dimensions: **9 of 10**.

**Q2. Frame first or Observe first?** Frame first, as a one-page hypothesis: **6**. Observe first: **4** (E3, E7, E9, E1). Ground rules come before both: **10 of 10**.

**Q3. Name.** *Work ledger* **5** (auditable, a ledger of verdicts against outcomes, fits "bank and hold"); *Company scan* **3**; *How the company runs* **1**; *Operating map* **1**.

**Q4. 200 Simulation cases for every process?** Scale with stakes: **8**. Fixed 200: **2** (E1, E9). Proposed rule: 200 is the floor. Above it, n comes from a pre-registered non-inferiority power calculation, with the margin set by P2.5. For hard-to-undo and irreversible work, the 95% upper bound on severe failures (about 3/n when none occur) must sit under the written tolerance.

---

## 4 · Gaps

1. **Re-proof on change, and an incident record.** A model, prompt, tool or vendor-version change sends the work back through the last gate. Every agent use keeps an incident log with time to detect, time to stop and undo rate. (ISO/IEC 42001 lifecycle; NIST AI RMF Manage.) **Backed by 9.**
2. **AI use register and management-system check.** An inventory of AI uses with owner and legal tier, plus the team-level share of time in AI tools that aren't in the register (shadow AI, seen by Monitor through app focus only). Also a Govern/Map/Measure/Manage maturity check mapped to 42001 controls, so the scan doubles as audit evidence. **Backed by 7.**
3. **Take-over competence and AI literacy.** For work at rung 3 or 4, the share of exception staff who have done the task by hand recently, a tested hand-back, and Article 4 AI-literacy training on record. (Bainbridge's ironies of automation; Lee and See on calibrated trust.) **Backed by 7.**
