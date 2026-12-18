# Round 1 · Group C · Work design and task analysis

How should Barry evaluate a company and classify its work? Ten simulated senior analysts from the work-design and task-analysis schools. **Simulated personas, not real people.** Run on 16 Dec 2026 against `BRIEF-R1.md`.

Constraints everyone accepted before speaking: Monitor sees metadata only (focus, timing, clicks, switches; no content, keystrokes or screenshots); team-level results for groups of 10 or more, pseudonymised, nobody scored or ranked; Barry can prove a verdict in the Simulation before an agent goes live; nothing borrowed from Skan's names or structure.

---

## Positions

### C1 · Job and task analyst (O*NET generalised work activities)

**School.** Job analysis. I lean on the O*NET content model (generalised, intermediate and detailed work activities: GWA, IWA, DWA), Fine's functional job analysis (work as functions on Data, People and Things), and hierarchical task analysis.

**Evaluate.** (1) Pull roles and headcount from HR; map each role to an O*NET-SOC code. Evidence: job titles, descriptions. (2) Draft each role's task list from the O*NET task statements and DWAs, then have two team leads strike, add and reword. Evidence: a signed task list per role, 15–30 tasks. (3) Use Monitor to weight the list: which apps, sequences and durations correspond to which task. Evidence: app-to-task mapping, checked on a sample. (4) Join units of work from ticketing or ERP so every task has a "per what". (5) Roll tasks up through IWA and GWA so the company can be compared with public benchmarks.

**Classify.** Two dimensions. *Work object* (Fine): Data, People, Things; desktop work is mostly Data and People. *Data function level* from Fine's hierarchy: Compare → Copy → Compute → Compile → Analyse → Coordinate → Synthesise. Monitor measures it indirectly: copy and compare show as short alternating switches between two apps; compile shows as many sources feeding one; synthesise shows as long dwell in an authoring tool after many look-ups.

**Autonomy.** Decide at task level, never at role level. A task moves when its DWA is well specified and its observed signature is stable for four weeks.

**Three metrics.**
- Task time share = observed minutes on task *k* / total observed minutes, per team.
- Minutes per unit = task minutes / units of work completed (connector).
- Task concentration per role = Σ (share_k)² (a Herfindahl index; high means a narrow, specialised role).

**I believe** every Barry task should carry a public O*NET code, so a buyer can compare across companies and so an agent reading the Blueprint over MCP has a shared vocabulary. The others will say O*NET is American, occupational and too coarse for one company's work. It is coarse; that is why we add local tasks under it, not instead of it.

### C2 · Labour economist (task-based automation exposure)

**School.** The task approach. Autor, Levy and Murnane (2003): routine versus non-routine, cognitive versus manual. Acemoglu and Restrepo: displacement and reinstatement effects, and "so-so automation" that displaces work without raising productivity much. Eloundou et al. (2023): LLM exposure rubric, E0 (no exposure), E1 (direct: an LLM cuts time by half or more at equal quality), E2 (exposed only with extra tools or software built on the model).

**Evaluate.** (1) Task inventory per role (C1's list is fine). (2) Rate each task E0/E1/E2 with the Eloundou rubric; two raters, or a model plus a human checker, with agreement reported. (3) Weight by observed time and by cost per hour from HR. (4) Separate exposure from adoption: exposure is what is possible, adoption is what the Simulation proves. (5) Forecast reinstatement: which new tasks appear (reviewing agents, handling exceptions, serving more demand).

**Classify.** *Routineness*: Routine / Mixed / Non-routine, measured by Monitor's repetition index and the entropy of step sequences. *Content*: Analytic / Interpersonal / Clerical, from app mix (spreadsheet and BI tools, email and calls and calendar, forms and ERP screens). *Exposure*: E0 / E1 / E2, from task statement plus tool profile.

**Autonomy.** E1 and routine go to the Simulation first. E2 waits for the tool to exist. E0 stays with people. Promotion needs a measured productivity gain, not only displaced hours, or it is so-so automation.

**Three metrics.**
- Time-weighted exposure = Σ (t_i × w_i) / Σ t_i, where w = 0, 0.5, 1 for E0, E2, E1.
- Routine task intensity, team level (Autor-Dorn) = ln(routine time) − ln(analytic time) − ln(interpersonal time).
- Reinstatement ratio = hours on new tasks / hours displaced, per quarter.

**I believe** Barry must report the reinstatement side, or it is a cost-cutting tool pretending to be a productivity tool. Several here will say a macro concept has no place on a product page.

### C3 · Cognitive task analyst

**School.** Cognitive task analysis (Crandall, Klein and Hoffman), the critical decision method, Rasmussen's skill-rule-knowledge framework, Klein's recognition-primed decision.

**Evaluate.** (1) Use Monitor to find hotspots: high-volume work with high variance in handle time. (2) For the top five, run critical decision method interviews with three to five experienced people per team: tough cases, cues they noticed, what a novice would miss. (3) Build a decision-requirements table: decision, cues, sources, common errors. (4) Feed the hard cases into the Simulation as named test cases.

**Classify.** Rasmussen's levels. *Skill-based*: fluent, short dwell, low variance, few app switches. *Rule-based*: recognisable branches in the process flow, each branch predicted by prior steps. *Knowledge-based*: long dwell, many sources, look-up loops to wikis, mail or old tickets, high variance. Monitor measures dwell, switch count, look-up loops and p90/p50 handle time; it cannot see the cue itself, so interviews fill that.

**Autonomy.** Rule-based work is the natural first candidate. Skill-based desktop work is often already fast and not worth it. Knowledge-based work gets AI assistance, not autonomy, until the Simulation includes the tail cases experts named, and the agent passes them.

**Three metrics.**
- Variance ratio = p90 handle time / p50 handle time, per unit type.
- Look-up rate = switches to reference sources per unit of work.
- Exception share = units leaving the main path / all units.

**I believe** metadata can find where cognition is hard, but not what it is; without interviews the Simulation will be built from the easy 80% and grade agents on the wrong test. The economist will say interviews do not scale. They scale fine on five hotspots.

### C4 · Decision analyst (Simon and Cynefin)

**School.** Simon's programmed versus non-programmed decisions; Snowden's Cynefin (Clear, Complicated, Complex, Chaotic, plus Confused); decision rights (RACI, and who holds the veto).

**Evaluate.** (1) List the decisions inside each process, not the tasks: approve, route, price, prioritise, reject. Evidence: branch points in process flows plus manager walk-through. (2) For each decision: frequency, stakes, reversibility, information needed, who holds the right. (3) Measure the cost of waiting for decisions: approval queues. (4) Check reversals from connectors (refunds, reopened tickets, credit notes).

**Classify.** *Structure*: Programmed / Semi-programmed / Non-programmed. Monitor proxy: branch predictability, how well the next step is predicted by the steps before it. *Domain*: Clear / Complicated / Complex / Chaotic; Clear shows stable predictability over months, Complex shows predictability that drifts. *Reversibility*: two-way door / costly to undo / irreversible or regulated, from connectors and the control register.

**Autonomy.** The unit of delegation is the decision. Levels: agent recommends; agent decides, person approves; agent decides, person may veto in a window; agent decides and reports. Promotion needs the agent's agreement with the team to reach the team's agreement with itself (two people deciding the same case), a reversal rate no worse, and a named decision owner.

**Three metrics.**
- Branch predictability = 1 − H(next step | context) / H(next step).
- Decision wait = time from "ready for decision" to decision, per unit.
- Reversal rate = decisions later undone / decisions made.

**I believe** tasks are the wrong unit for autonomy; a single task can hold one trivial and one irreversible decision. C1 will say decisions are invisible without tasks around them. True, so tag decisions inside tasks.

### C5 · Organisation designer (Galbraith and Mintzberg)

**School.** Galbraith's information-processing view: uncertainty creates information-processing load; you cope by creating slack, self-contained units, vertical information systems or lateral relations. Mintzberg's coordination mechanisms: mutual adjustment, direct supervision, standardisation of work, outputs, skills and norms. Thompson's interdependence: pooled, sequential, reciprocal.

**Evaluate.** (1) Map teams and the hand-offs between them from process flows. (2) Classify each hand-off by interdependence type. (3) Measure coordination load: messaging, meetings, waiting on others. (4) Ask whether the coordination mechanism matches the uncertainty: standardised work in an uncertain process produces exceptions; mutual adjustment in a certain process produces meetings. (5) Only then look at tasks.

**Classify.** *Interdependence*: Pooled / Sequential / Reciprocal, from hand-off structure; reciprocal shows as ping-pong between teams. *Coordination mechanism*: Standardised / Supervised / Mutual adjustment, from approval steps and calendar and messaging time. *Uncertainty*: Low / Medium / High, from exception share and variance.

**Autonomy.** An agent is standardisation of work processes in software. It fits where work is already coordinated by standardisation. In reciprocal work, an agent that cannot negotiate adds a hand-off. The best result is sometimes to remove the step or merge the hand-off, not to automate it.

**Three metrics.**
- Coordination share = (messaging + meetings tied to the process + hand-off wait) / total work time.
- Hand-offs per unit = team-to-team transfers / units completed.
- Ping-pong rate = units that return to a previous team / units.

**I believe** half the value Barry finds will be design, not automation: fewer hand-offs, a self-contained team. The economist will say that is not measurable as exposure. It is measurable as cycle time.

### C6 · Sociotechnical-systems analyst

**School.** Trist and Bamforth's coal studies; joint optimisation of the social and technical system; Cherns' principles (minimal critical specification, control variances at source, information to where action is, incompletion) as revised by Clegg (2000); Hackman and Oldham's job characteristics (variety, task identity, significance, autonomy, feedback).

**Evaluate.** (1) Map the technical flow and, next to it, who does what and how the team organises itself. (2) Find the key variances: where errors arise, where they are caught. (3) Judge the jobs left behind: does each role still have a whole piece of work and feedback? (4) Involve the team in designing the change; this is evidence, not courtesy, because they know the variances.

**Classify.** *Variance control*: At source / Downstream / Exported to another team or the customer; Monitor shows downstream correction as rework loops, connectors show it as reopens. *Task identity effect*: Moving this task leaves a role Whole / Fragmented / Hollowed out (only exceptions left). Monitor measures fragmentation by focus-block length and switch rate.

**Autonomy.** Joint optimisation. Do not move a task to an agent if what remains for the team is only exceptions, unless the job is redesigned. Promotion evidence includes the team's own review of the Simulation results.

**Three metrics.**
- Exported variance = errors caught downstream / all errors detected.
- Median focus block = median uninterrupted minutes in one task context.
- Residual job coherence = share of remaining task time that forms complete units after the change (simulated before promotion).

**I believe** the team should have a formal say in promotion. Others will call that slow and hard to govern. It is faster than a failed roll-out.

### C7 · Human-factors analyst (levels of automation)

**School.** Sheridan and Verplanck's ten levels; Parasuraman, Sheridan and Wickens (2000), who split automation into four stages (information acquisition, information analysis, decision selection, action implementation) with a level for each; Bainbridge's ironies of automation; Lee and See on calibrated trust.

**Evaluate.** (1) For candidate work, separate the four stages. (2) Measure current human performance on each: time, errors, missed signals. (3) Identify failure modes and how a human would notice them. (4) Design the human's job at the target level, including what they monitor.

**Classify.** For each stage, the current level and a target level, 1–10 compressed into five: Person / Suggest / Approve each / Veto window / Report only. Monitor shows the current human stage mix: gathering (many reads, many apps), analysing (dwell in sheets and BI), choosing (approval clicks), acting (form entry, system updates).

**Autonomy.** A profile, not one label. Typical: acquisition high, analysis high, decision medium, action low. Promotion evidence per stage: Simulation pass, a planted-fault test where humans must catch injected agent errors at a set rate, recovery time measured. Demotion triggers: override rate rising, faults missed, drift.

**Three metrics.**
- Override rate = human changes to agent output / agent outputs reviewed.
- Planted-fault catch rate = injected errors caught / injected errors.
- Recovery time = minutes from agent fault to correct state.

**I believe** some work should rotate back to people on purpose, so they keep the skill to take over. Workforce planning will call that waste. It is insurance.

### C8 · Knowledge-management analyst

**School.** Polanyi's tacit knowing; Nonaka and Takeuchi's SECI cycle (socialisation, externalisation, combination, internalisation); Boisot's information space (codified, abstract, diffused).

**Evaluate.** (1) Find where know-how lives for each task: system rules, documents, people. (2) Measure how widely it is spread across the team. (3) Find look-up behaviour as a sign of incomplete codification. (4) Treat building the Simulation as externalisation; the artefact it produces is a codified playbook.

**Classify.** *Codification*: In the system (rules, validation) / Written down / In many heads / In few heads. Monitor proxies: look-ups to wikis and documents per unit; docs connectors for existence of procedures. *Diffusion*: Spread / Clustered / Concentrated, as a team-level inequality of time on the task across ten or more pseudonymous people, reported as one number, never who.

**Autonomy.** Codify before you automate. A task "in few heads" cannot be promoted until the Simulation has been built with those people and its playbook is readable by the team. Promotion evidence includes a human-readable rule set the team signs.

**Three metrics.**
- Codification ratio = units handled without a reference look-up / all units.
- Know-how concentration = Gini of task time across team members (team of 10+, single figure).
- Onboarding time = weeks for a new joiner's minutes per unit to reach team median (team level).

**I believe** the playbook is worth more to the buyer than the agent. The others think that undersells the product. I think it is the part that survives a model change.

### C9 · Workforce-planning analyst (reskilling)

**School.** Strategic workforce planning; skills adjacency (O*NET skill and knowledge vectors); benefits realisation management; Acemoglu and Restrepo's reinstatement as the planning target.

**Evaluate.** (1) Current task portfolio per role, time-weighted. (2) Future portfolio after candidate tasks move. (3) Freed capacity per role, in hours and FTE. (4) Decide the fate of the hours: absorb demand growth, move to new tasks, reduce hiring or backfill, or not realised. (5) Reskilling paths from skill adjacency to roles with open demand. (6) Track realisation quarterly.

**Classify.** *Freed time fate*: Absorbed / Redeployed / Hiring avoided / Not realised. *Role exposure*: Low (<15% of time movable) / Medium / High (>50%). *Skill adjacency* to target roles: Near / Stretch / Far, from O*NET skill similarity.

**Autonomy.** Any move beyond "agent suggests" needs a plan for the freed hours first; otherwise the savings evaporate into slack and the people affected hear about it last.

**Three metrics.**
- Realisation rate = hours redeployed or demand absorbed / hours freed.
- Share of roles with >50% movable time.
- Reskilling lead time minus agent roll-out time (positive means people are left waiting).

**I believe** no promotion beyond "suggest" should happen without a people plan. Several will say that is HR's job, not the tool's. It is the tool's job to block the gap.

### C10 · Sceptic (activity classification is guesswork)

**School.** Measurement validity: construct validity, Goodhart and Campbell's law, the ecological fallacy, inter-rater reliability (Cohen's kappa).

**Evaluate.** (1) State coverage first: share of work time Monitor sees, and what is off-laptop (calls, paper, phones, shop floor). (2) Validate every inferred label against a labelled sample: team-level walk-through or consented experience sampling, 30–50 episodes per team. (3) Publish the confusion matrix and agreement. (4) Use classification only to pick candidates; let the Simulation decide.

**Classify.** Two layers. *Observed signature*, which is facts: app category, tempo, sequence, dwell, switch pattern. *Inferred work type*, which is a guess with a confidence: shown only if agreement on the sample is at least substantial (kappa ≥ 0.6). A spreadsheet in focus for 40 minutes could be compiling, analysing, waiting or avoiding work.

**Autonomy.** The Simulation is the only evidence that matters. Promotion criteria must be set before the test, not after.

**Three metrics.**
- Label agreement = Cohen's kappa between inferred and sampled labels.
- Coverage = observed work minutes / contracted work minutes (team level).
- Unit join rate = Monitor episodes linked to a unit of work / all episodes.

**I believe** "activity classification" should not appear on page one at all; show observed signatures and let people label them. Most of the group will want inferred labels with confidence. I can live with that if the confidence is real.

---

## Discussion

**C10 opened:** "Before you classify anything, tell me how you will know you're wrong." **C1:** "By checking the task list against a labelled sample, as you say. But a task list from public statements gives you a prior the sample corrects." **C2:** "The prior is the point. Exposure research gives every task a rating before Barry sees a click." **C3:** "And it rates the textbook task, not the tail. The Eloundou rubric is about whether the task could be done, not whether these exceptions could." **C4:** "Which is why I want decisions as the unit." **C1:** "Decisions sit inside tasks. Tag them; don't replace the list."

On autonomy, **C7** put the four-stage profile on the table. **C9:** "A buyer can't read four numbers per task." **C7:** "Then headline the lowest of decide and act, and show the rest on click." **C5** pushed for a separate outcome, "remove the step", where the work disappears through redesign, and **C6** added that the team must see the job that is left. **C8** wanted a readable playbook as a promotion requirement; **C10** agreed because it makes the agent's behaviour auditable.

### Contested questions and votes

1. **What is the unit of classification?** Task (from public task statements, adjusted locally) with decisions tagged inside it, versus decision-first, versus observed episode only. *Task with tagged decisions: 7. Decision-first: 2 (C4, C5). Episode only: 1 (C10).*
2. **Can inferred work types from metadata appear without a validated sample?** C2 argued exposure priors are enough to start. *No, every inferred label needs a measured agreement score and is hidden below kappa 0.6: 9. Priors suffice: 1 (C2).*
3. **One autonomy level per task, or a profile across stages?** *Four-stage profile with one headline level (lower of decide and act): 8. Single level: 2 (C1, C9).*
4. **Does promotion past "suggest" need a plan for freed hours and the team's review?** *Plan for freed hours required before the veto-window level: 7 (C3, C4, C10 against: "not the tool's gate"). Team review of Simulation results required: 6 (C1, C2, C4, C10 against).*
5. **Is the repetition index a valid measure of routineness on its own?** *No, combine with sequence entropy and exception share: 8. Yes: 2 (C1, C2).*

### Consensus framework from this group

**(a) Evaluation method**
1. **Coverage and scope.** Teams of 10+, roles from HR, observed share of work time, what is off-laptop. Evidence: HR connector, Monitor coverage.
2. **Task list.** Per role, from public task statements, adjusted by two team leads; decisions tagged inside tasks. Evidence: signed list.
3. **Weight and join.** Monitor time per task; units of work and outcomes from connectors. Evidence: app-to-task mapping, unit join rate.
4. **Validate.** Labelled sample per team (30–50 episodes); publish agreement; drop labels below kappa 0.6.
5. **Profile.** Score each task on the six dimensions below, with confidence.
6. **Coordination and decisions.** Hand-offs, interdependence, decision waits and reversals. Some work is redesigned, not automated.
7. **Hard cases.** Short expert interviews on the top hotspots; tail cases go into the Simulation.
8. **Set targets and people plan.** Target autonomy profile, freed hours and their fate.
9. **Prove, promote, watch.** Simulation grading against the team; promotion one level at a time; demotion triggers live.
10. **Realise.** Track freed hours to outcomes each quarter.

**(b) Work Profile: six dimensions**

| Dimension | Levels | Measured by |
|---|---|---|
| How repeatable (Autor-Levy-Murnane; Rasmussen) | Patterned / Variable / Novel | Repetition index, sequence entropy, p90/p50 handle time, exception share |
| How much judgement (Simon; Cynefin) | Rule-bound / Weighed / Open | Branch predictability, its drift over time, decision wait |
| Where the know-how lives (Nonaka; Boisot) | In the system / Written down / In many heads / In few heads | Look-ups per unit, team-level concentration figure, docs connector |
| Who else it needs (Thompson; Mintzberg) | Alone / In sequence / Back and forth | Hand-offs, ping-pong, messaging and meeting share |
| What AI can reach (Eloundou et al.) | Not reachable / Reachable with tools / Directly reachable | Task statement rating plus tool profile, two raters |
| What's at stake (COSO; EU AI Act) | Easy to undo / Costly to undo / Irreversible or regulated | Reversals from connectors, control register, AI Act tier |

Every cell carries a confidence: High, Medium or Low, from sample agreement, coverage and join rate.

**(c) Hand-over Ladder (autonomy model)**
Four stages per task (Parasuraman, Sheridan and Wickens): **Gather, Make sense, Decide, Act.** Each stage sits on one rung: **Person** → **Suggest** → **Approve each** → **Veto window** → **Report only**. Headline rung = the lower of Decide and Act. A separate outcome, **Redesign**, covers work removed by merging hand-offs or steps.

Promotion, one rung at a time, needs: a Simulation pass on held-out cases including the expert-named tail; agreement with the team at least equal to the team's agreement with itself; quality, cycle time and cost per unit no worse, with a 95% interval; a readable playbook the team has reviewed; at Veto window and above, a planted-fault catch rate set in advance and a plan for freed hours. "Irreversible or regulated" work stops at Approve each unless the control owner signs. Demotion is automatic on rising override rate, missed planted faults, or drift.

**(d) Page-one metrics**
- **Reachable time** = Σ (minutes_i × reach_i) / Σ minutes_i, with a confidence band.
- **Coordination share** = (hand-off wait + process messaging + process meetings) / total work time; with hand-offs per unit.
- **Exception load** = units leaving the main path / all units; with p90/p50 handle time.
- **Freed-hours realisation** = hours redeployed or demand absorbed / hours freed.
- **How sure**: coverage, unit join rate and label agreement (kappa), shown on every figure.

**(e) Names.** Work Profile (classification); Hand-over Ladder (autonomy); Gather / Make sense / Decide / Act (stages); Person / Suggest / Approve each / Veto window / Report only (rungs); Redesign (removed work); Proving Ground (the Simulation gate); Where the Hours Go (freed capacity); How Sure (evidence).

### What this group rejects outright
- Inferred activity labels with no published agreement score.
- One end-state label per task with no stages.
- Exposure presented as an automation forecast or as headcount saved.
- Hours × rate shown as cash.
- Any individual-level figure, including know-how concentration by person.
- Promoting more than one rung at a time, or setting pass criteria after the test.
- Skan's five work categories, six end states, three postures and four phases.
