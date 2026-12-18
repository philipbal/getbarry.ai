# Round 1 · Group E · AI, data and governance analysts

**Question:** how should Barry evaluate a company and classify its work, in a framework of its own?
**Format:** ten simulated analysts. Each states a position, then the group debates the contested points and votes. **These are simulated personas, not real people or interviews.** Run on 16 Dec 2026 against `BRIEF-R1.md`.

The group starts from the previous panel's model: demand becomes outcomes through units of work, moved through processes by roles in systems, at a cost, under rules, towards objectives, and each figure carries a confidence. This group's job is the part that decides **who or what should do the work** and **what evidence lets that change**. Its members are the people who get called when an agent misbehaves, when a works council says no, or when a regulator asks who signed off.

---

## Part 1 · Positions

### E1 · AI-readiness analyst

**School:** task-based exposure. I lean on Autor, Levy and Murnane (routine vs non-routine, cognitive vs manual), Eloundou et al. 2023 (exposure to language models: none, direct, and exposure only with extra tooling) and Brynjolfsson, Mitchell and Rock's "suitability for machine learning" rubric.

**How to evaluate a company:**
1. Inventory processes and tasks: Monitor process flows plus the ticketing/ERP case types. Evidence: flows with at least 4 weeks of data and teams of 10 or more.
2. Score each task for exposure with a written rubric, not a vibe. Evidence: rubric answers per task, two raters, agreement reported.
3. Weight exposure by hours: Monitor focus time per process.
4. Find blockers: missing data, missing APIs, missing rules. Evidence: system catalogue and connector coverage.
5. Rank by exposed hours × feasibility, then hand the top ten to Simulation.

**How to classify work:**
- *Routine level:* scripted, patterned, judgement, novel. Monitor: repetition index, number of path variants per process.
- *Input form:* structured fields, documents and messages, conversation, physical world. Monitor: activity classification (form-based apps vs mail and docs vs calls).
- *Tool exposure:* direct, needs tooling, none. Rubric, checked against the apps in the flow.

**Autonomy:** I would set the starting level from exposure alone and let evidence move it up. High exposure plus structured input starts at "agent drafts".

**Metrics:**
- Exposed share of hours = Σ(hours on task × exposure weight) ÷ observed hours.
- Path variety = distinct variants covering 80% of cases ÷ cases (lower means more programmable).
- Readiness gap = exposed hours on tasks with a blocker ÷ exposed hours.

**Where I expect a fight:** I think a readiness score is worth showing before connectors are in, with a wide confidence band. A blank page loses the buyer.

---

### E2 · Human-in-the-loop systems designer

**School:** human factors. Parasuraman, Sheridan and Wickens (2000) split automation into four functions (gather information, analyse it, choose an action, carry it out), each with its own level. Bainbridge's "ironies of automation" (1983) and Lee and See (2004) on calibrated trust.

**How to evaluate a company:**
1. For each process, mark where a person notices, interprets, decides and acts. Evidence: process flow plus a 30-minute walk-through with the team.
2. Find where attention is already thin: long sequences with no review, high context switching. Monitor: context switches per hour, focus duration.
3. Find where the review is real and where it is rubber-stamped. Evidence: time spent on approval screens (Monitor) against reject rates (system of record).
4. Only then propose changes.

**How to classify work:** the four functions, each with a level. A task is not "automatable"; its *analysis* step may be while its *decision* step is not. Monitor sees the action step well (apps, clicks), the decision step barely (dwell on approval screens).

**Autonomy:** set the level per function, not per task. Promotion needs evidence that the human who remains can still take over: they have seen enough cases recently to stay competent, and the hand-back is tested.

**Metrics:**
- Rubber-stamp ratio = approvals completed in under N seconds ÷ approvals (Monitor dwell + system of record).
- Override rate = human changes to agent output ÷ agent outputs reviewed.
- Take-over readiness = staff who handled the task by hand in the last 30 days ÷ staff on the exception rota.

**Where I expect a fight:** "human in the loop" is often worse than no loop. A reviewer who approves 400 drafts a day in eight seconds each adds blame, not safety. I would rather sample properly than review everything badly.

---

### E3 · AI-agent evaluation analyst

**School:** offline and online evaluation as in machine learning practice: held-out test sets, shadow mode, canary releases, A/B tests, repeated-trial reliability (the "pass on every one of k tries" measure used in agent benchmarks), inter-rater agreement (Cohen's kappa).

**How to evaluate a company:**
1. Define the unit of work and what "correct" means for it. Evidence: the system of record's outcome (resolved, not reopened, paid correctly).
2. Measure the team's baseline on that definition, including how often two competent people disagree. Evidence: rework and reopen rates, a double-marked sample.
3. Build the Simulation from observed sequences, systems and case content from connectors (Monitor gives the shape, not the content).
4. Grade the agent offline, then in shadow on live cases, then on a small live slice.

**How to classify work:**
- *Check-ability:* checked automatically, checked by a person in under a minute, checked only by a later outcome, not checkable.
- *Ground truth delay:* immediate, days, months.
- *Baseline agreement:* team-to-team agreement high, medium, low.
Monitor contributes little here directly; connectors carry outcomes.

**Autonomy:** a step up requires the agent to beat the lower bound of the team's interval offline, then match it in shadow on at least a few hundred live cases, with every failure classified by severity.

**Metrics:**
- Grade gap = agent pass rate − team pass rate, with 95% interval (Wilson).
- Repeat reliability = share of cases the agent gets right on all k runs.
- Shadow agreement = agent decisions matching the final human decision ÷ shadow cases, against team-to-team agreement.

**Where I expect a fight:** the Simulation proves capability, not safety. It is the exam, not the probation. Barry should never let a Simulation grade alone promote anything that acts on live systems.

---

### E4 · EU AI Act risk analyst

**School:** Regulation (EU) 2024/1689. Article 5 prohibitions (including emotion recognition at work), Article 6 and Annex III (point 4: AI used in employment, task allocation based on individual behaviour, and monitoring or evaluating workers is high-risk), Article 14 human oversight, Article 26 deployer duties (including informing workers' representatives before a high-risk system goes into use at work), Article 4 AI literacy.

**How to evaluate a company:**
1. Establish roles: who is provider, who is deployer, for each AI system including Barry itself. Evidence: contracts, system inventory.
2. Tier each planned agent use by what it does and to whom. Evidence: use description, affected persons.
3. Tier Barry's own use. Monitor stays out of Annex III 4 only if it never evaluates or allocates work to individuals. Team-level, 10 or more, no scoring is the design that keeps it there.
4. Map obligations per tier and check readiness. The high-risk dates have been shifting with the Commission's simplification package; plan as if they apply.

**How to classify work:** a *legal ceiling* per task: prohibited, high-risk (Annex III), transparency duty (people interact with an AI or receive generated content), minimal. Not measured by Monitor; set from the use description and the data the task touches (connector schemas tell you if personal data is present).

**Autonomy:** the tier caps the level. Prohibited means no agent. High-risk means a human with authority and competence oversees every decision unless a conformity route is complete. The cap is a hard rule in the product, not a recommendation.

**Metrics:**
- Inventory coverage = agent uses with a tier and owner ÷ agent uses running.
- High-risk exposure = units of work in Annex III tasks handled with agent involvement ÷ all agent-handled units.
- Oversight completeness = high-risk decisions with a recorded human review ÷ high-risk decisions.

**Where I expect a fight:** Barry should refuse to generate a recommendation at all for prohibited uses, even in a "what if" view. Others will call that paternalistic.

---

### E5 · AI management-system analyst (ISO/IEC 42001, NIST AI RMF)

**School:** management systems. ISO/IEC 42001:2023 (an AI management system with Annex A controls, including AI impact assessment and lifecycle), ISO/IEC 23894 for AI risk, ISO/IEC 42005 for impact assessment, and the NIST AI RMF's four functions: Govern, Map, Measure, Manage.

**How to evaluate a company:**
1. **Govern:** is there an AI policy, a named owner, a risk appetite in writing? Evidence: documents and minutes.
2. **Map:** list AI uses and their context. Evidence: inventory; Monitor's app list exposes shadow AI tools in use.
3. **Measure:** for each use, which tests exist and how often they run. Evidence: eval records.
4. **Manage:** incidents, changes, retirements. Evidence: an incident log with time to detect and fix.
5. Score maturity per function and show the gap to the level their stated appetite needs.

**How to classify work:** I classify the *control environment* around work, not the work itself: no control, informal, documented, tested, independently audited. Monitor sees whether a review step exists in the flow; documents show whether it is designed; logs show whether it ran.

**Autonomy:** a use can only rise as far as its weakest management function allows. Strong evals with no incident process stay low.

**Metrics:**
- Unregistered AI use = hours in AI tools not in the inventory ÷ hours in AI tools (Monitor, team level).
- Time to detect = median(incident detected − incident started).
- Control test rate = controls tested in the last quarter ÷ controls designed.

**Where I expect a fight:** the framework should be auditable against 42001 from day one, so the Blueprint becomes evidence in a certification audit. Some will say that is too heavy for a first purchase.

---

### E6 · Decision-rights and RACI analyst

**School:** decision rights and control. RACI and Bain's RAPID, COSO 2013 control activities and segregation of duties, Simon's programmed and non-programmed decisions.

**How to evaluate a company:**
1. List the decisions inside each process, not just the steps. Evidence: approval steps in flows (Monitor sees time on approval screens), policy documents, delegation-of-authority matrix.
2. For each decision, record who recommends, who decides, who must agree, who is told. Evidence: HR roles and the authority matrix.
3. Find decisions with no owner, two owners, or an owner who never looks. Evidence: approval timing and escalation records.
4. Check segregation: the person who prepares is not the person who approves.

**How to classify work:**
- *Decision type:* programmed (rule exists), semi-programmed (rule plus judgement), non-programmed.
- *Authority needed:* any team member, role-holder, manager, executive or board.
- *Separation needed:* none, four-eyes, independent function.
Monitor sees the approval wait; HR gives the role; policies give the rule.

**Autonomy:** an agent can be the one who does the work. It can never be the one who answers for it. Each step up needs a named accountable role that has accepted the agent's limits in writing, and an agent may never both prepare and approve the same item.

**Metrics:**
- Decision latency = median(decision taken − item ready for decision).
- Owner coverage = decisions with exactly one accountable role ÷ decisions.
- Separation breaches = items prepared and approved by the same actor (person or agent) ÷ items.

**Where I expect a fight:** the accountable owner is not a classification dimension; it is a gate. No owner, no level above "agent suggests". Some will want it as one input among many.

---

### E7 · Data-quality and lineage analyst

**School:** data management. DAMA-DMBOK quality dimensions (completeness, timeliness, accuracy, consistency, validity, uniqueness), lineage standards such as OpenLineage, and the old rule that you cannot manage what you have not measured the measuring of.

**How to evaluate a company:**
1. **Coverage first:** which teams, devices and days are observed; which systems are connected. Evidence: Monitor data-quality endpoint, connector sync logs.
2. **Joins:** what share of observed time can be tied to a case, a role and a cost. Evidence: join rates.
3. **Lineage:** every figure on screen links to its sources, transforms and date.
4. Grade each figure A to D. Only then show it.

**How to classify work:** I add one dimension the others forget: *how well we can see it*. Levels: observed and joined to cases; observed, not joined; partly observed (off-laptop work, meetings); not observed. Monitor measures the first three directly; calendar fills in meetings.

**Autonomy:** no agent should be promoted on evidence graded below B. Simulation built from a team with 40% coverage is a simulation of 40% of a team.

**Metrics:**
- Coverage = observed device-days ÷ expected device-days (HR headcount × working days).
- Join rate = observed minutes attributed to a case ÷ observed minutes in that process.
- Freshness = hours since last event, per source.

**Where I expect a fight:** I would hide a figure graded D rather than show it with a caveat. Buyers screenshot numbers and drop the caveat.

---

### E8 · Privacy analyst (German works councils)

**School:** German labour and data-protection law in practice. Section 87(1) no. 6 of the Works Constitution Act (co-determination on technical systems *suited* to monitor behaviour or performance; the Federal Labour Court has long held that suitability is enough, intent is not needed), sections 90 and 111 on planning and major operational changes, GDPR Articles 5, 25, 35 and 88, and the 2023 CJEU ruling (C-34/21) that narrowed national employee-data clauses.

**How to evaluate a company:**
1. Before any data: purpose limitation, a DPIA, and in Germany a works agreement that fixes what is collected, the aggregation floor, retention, who may see what, and that no performance conclusions are drawn about individuals.
2. Collect metadata only. Aggregate at team level, 10 or more, pseudonymised.
3. Show the works council the same Blueprint the board sees.
4. Any change in autonomy that changes jobs is consulted before it ships.

**How to classify work:** *people affected*: none; employees' own data; decisions about employees; decisions about customers or citizens. From the system catalogue and connector schemas, never from content.

**Autonomy:** a step up that changes how people work (task removal, new monitoring of agent-assisted output, shift patterns) is a co-determination matter. The promotion evidence includes the signed agreement or the documented consultation.

**Metrics:**
- Floor compliance = reports where every cell has 10 or more people ÷ reports produced.
- Reveal log = named reveals approved by the DPO ÷ reveal requests, with reasons.
- Redeployment = freed hours moved into named new work ÷ freed hours.

**Where I expect a fight:** Barry should ship a template works agreement and make the German deployment refuse to start without one marked as signed. Sales will call that friction. It is the only way in.

---

### E9 · MCP and agent-integration analyst

**School:** context engineering for agents. The Model Context Protocol's split into resources (read), tools (act) and prompts; scoped authorisation; the practical rule that agents fail on missing or stale context more often than on reasoning.

**How to evaluate a company:**
1. Treat the Blueprint as the company's *context contract*: what any agent may know about how work is done here.
2. Check each part for freshness, provenance and scope. Evidence: timestamps, sources, the confidence grade from E7.
3. Check which agents already read it and what they do with it. Evidence: MCP call logs per client.
4. Check that the access scopes match the privacy rules: no agent sees cells under 10.

**How to classify work:** for agents the useful dimension is *context needed*: one system; several systems with documented rules; several systems with undocumented rules; tacit knowledge held by people. Monitor measures it through tool concentration and app switches per unit of work; calendar density hints at the people part.

**Autonomy:** each level needs a matching permission: read only, draft (write to a sandbox), act with a ceiling (amount, count, scope), act. The level lives in the MCP server, not in a slide. An agent asking for a tool above its level gets refused and logged.

**Metrics:**
- Context freshness = Blueprint facts within their refresh window ÷ facts served.
- Scope violations = refused out-of-level tool calls ÷ tool calls.
- Context gaps = agent escalations citing missing information ÷ escalations.

**Where I expect a fight:** the autonomy level should be machine-readable and enforced through the MCP permissions Barry issues, even for agents Barry did not build. Others will say Barry cannot police other vendors' agents. It can refuse to give them tools.

---

### E10 · The sceptic

**School:** accountability. Matthias's "responsibility gap" (2004), Elish's "moral crumple zone" (2019: the nearest human absorbs blame for an automated failure), Bainbridge again, and twenty years of watching maturity models get filled in by the team being measured.

**How to evaluate a company:** ask four questions per agent use before any classification.
1. When it fails, who is told, within how long? Evidence: alerting config and an incident drill.
2. Who has the authority to stop it, and have they done it once? Evidence: a stop-switch test log.
3. How is the damage undone? Evidence: a rehearsed rollback.
4. Who pays (budget, customer credit, regulatory)? Evidence: the owner's signature.

**How to classify work:** one dimension matters most: *cost of a mistake*. Undone in minutes; undone with effort; hard to undo; cannot be undone, or harms a person. Monitor cannot see this. Finance, legal and the process owner can.

**Autonomy:** levels are theatre unless each one binds to a named person, a stop test, an undo test and a cost owner. Above "agent drafts", a level without those four is not a level, it is a hope.

**Metrics:**
- Time to stop = median(failure detected − agent halted), from drills and incidents.
- Undo rate = agent errors fully reversed ÷ agent errors.
- Oversight cost = review and exception hours × rate ÷ agent-handled units, which goes into cost per unit.

**Where I expect a fight:** most "savings" from agents disappear once oversight hours are counted honestly. I want them counted on page one.

---

## Part 2 · Discussion

**E1:** We agree on a lot. Where we do not is whether the levels are global or per step, and whether the risk tier is a cap or an input.

**E2:** Per function, for me. "Agent reads the invoice and extracts fields" can run alone; "agent decides to pay it" cannot, in the same task.

**E6:** Per decision, then. A process step that contains no decision barely needs a level.

**E9:** Whatever we pick, it must map onto permissions. A level an MCP server cannot enforce is not real.

**E10:** And it must bind to a person. Agreed with E6 that the owner is a gate.

**E4:** The tier is a cap. If you let it be "one input with a weight", someone tunes the weight.

**E1:** The cap is right for prohibited and high-risk. For transparency-tier work it should not cap anything; it adds a disclosure duty.

**E3:** On proof: I will not accept a Simulation pass as enough for live action. Shadow first. A Simulation built from metadata and historical cases has never seen next month's odd cases.

**E1:** Shadow runs cost time. For "agent drafts, person signs every one", the person is the shadow.

**E3:** Fair. Simulation is enough to reach drafting. Not beyond.

**E7:** And a Simulation built on a team with poor coverage should not count. I want a coverage threshold on the Simulation itself.

**E8:** On showing numbers early: in Germany you cannot show anything before the works agreement anyway. Elsewhere I side with E7. A readiness score with no joins is a guess with a decimal point.

**E1:** Then show the work map without scores and say what is missing. Buyers accept "we need your ticketing system" more than a blank page.

**E5:** That is an evidence-grade rule, and it belongs in the management system.

**E10:** One more. What about work that should simply stop? Half the "automate this" list is reports nobody reads.

**E2:** That is a redesign decision, not a level. Keep it out of the ladder so it is not treated as the top rung.

**E9:** Agreed. Put it as a separate outcome: "stop or redesign".

**E1:** And deterministic scripts? A rule engine is not an agent.

**E6:** That is *how* it is built, not *who answers for it*. A script that pays invoices still needs an owner and a stop switch. Same ladder, different build.

---

## Part 3 · Contested questions and votes

| # | Question | For | Against | Vote |
|---|---|---|---|---|
| 1 | Is the legal risk tier a **hard cap** on autonomy (not a weighted input)? | E4, E5, E6, E8, E10: weights get tuned; the law does not negotiate. | E1, E3: transparency-tier work shouldn't be capped; the cap is blunt. Resolved by capping only prohibited (no agent) and high-risk (person decides each case unless conformity is complete). | **Hard cap for prohibited and high-risk: 9 of 10** (E1 against) |
| 2 | Can a **Simulation grade alone** promote an agent to act on live systems? | E1: shadow runs slow time-to-value. | E3, E7, E10 and others: capability is not safety; live distributions drift. Compromise: Simulation is enough to reach drafting; anything that acts needs a shadow run. | **Simulation alone is not enough beyond drafting: 9 of 10** (E1 against) |
| 3 | Is a **named accountable owner** a gate (no owner, no level above suggesting) rather than a scoring dimension? | E6, E10, E4, E8, E9: an unowned agent is the failure mode. | E1, E5: owners can be assigned later in rollout; 42001 tracks it as a control. | **Gate: 8 of 10** |
| 4 | Should Barry **show readiness figures before connectors** (with a wide band) rather than only the work map? | E1, E9: buyers need a first number; label it. | E7, E8, E3, E10, E5, E6: numbers travel without caveats. Agreed: show the map and evidence grade, withhold any figure below grade C. | **Withhold below grade C: 7 of 10** (E1, E9, E2 for showing) |
| 5 | Is **"stop or redesign"** a separate outcome, not the top autonomy level? | All except E1, who would keep it as the endpoint. | | **Separate outcome: 9 of 10** |
| 6 | Should a German deployment **refuse to start** without a works agreement marked as signed? | E8, E4, E5, E6, E10, E2: co-determination applies to systems merely suited to monitor. | E1, E9, E3, E7: make it a blocking checklist item, not a hard lock, because some firms have no works council. Resolved: hard lock where a council exists; documented attestation where none does. | **Hard lock where a council exists: 6 of 10** |

---

## Part 4 · Consensus framework from this group

### (a) Evaluation method, in steps

1. **Set the ground rules.** Purpose, DPIA, works agreement where applicable, Barry's own AI Act position (team level, 10 or more, no scoring keeps Monitor out of Annex III 4). Evidence: signed documents.
2. **Grade the evidence.** Coverage, join rate to cases, freshness, per team and source. Every later figure carries this grade (A to D). Evidence: Monitor data-quality endpoint, connector logs.
3. **Map the work.** Processes, units of work, decisions inside them, roles and systems. Evidence: process flows, system of record, HR roles, authority matrix.
4. **Profile each task** on the six dimensions below.
5. **Name owners.** One accountable role per decision; separation where required.
6. **Set the ceiling and the starting level.** Legal tier caps; profile proposes.
7. **Prove it.** Simulation, then shadow run, then a limited live slice, each graded against the team baseline with intervals.
8. **Run and review.** Live monitoring, drills, demotion on drift or incident; quarterly review of every level.

### (b) Work-classification dimensions ("Work profile")

| Dimension | Levels | Measured by |
|---|---|---|
| **Rule clarity** (Simon; Cynefin) | Written rule · Known pattern · Judgement · Novel | Monitor repetition index, path variants per process; ticket categories |
| **Input form** (Autor et al.) | Structured fields · Documents and messages · Conversation · Physical | Monitor activity classification and app types |
| **Context needed** (Galbraith) | One system · Several, rules written · Several, rules unwritten · Held by people | Monitor tool concentration, app switches per unit; calendar density |
| **Check-ability** | Automatic check · Quick human check · Only by later outcome · Not checkable | Review steps in flows; reopen/rework from system of record |
| **Cost of a mistake** | Undo in minutes · Undo with effort · Hard to undo · Irreversible or harms a person | Owner, finance, legal; not Monitor |
| **People affected** (AI Act, GDPR) | None · Personal data · Decisions about people (high-risk) · Prohibited | System catalogue, connector schemas, DPIA register |

Plus a seventh, shown on every task: **how well we can see it** (observed and joined · observed only · partly observed · not observed).

### (c) Autonomy model ("Hand-over ladder") with promotion evidence

Set per decision or step, never per whole process.

| Level | Meaning | To reach it |
|---|---|---|
| **0 · People only** | No agent | Default; forced by prohibited tier |
| **1 · Agent suggests** | Agent informs; person does the work | Data use permitted; tier allows; evidence grade B or better |
| **2 · Agent drafts, person signs each** | Nothing leaves without a person | Named accountable owner (gate); Simulation grade at or above the team's lower bound on held-out cases |
| **3 · Agent acts within limits, person handles exceptions and samples** | Ceilings on amount, count, scope | Shadow run on live cases matching team agreement; rubber-stamp check passed; stop and undo tested; consultation done where jobs change; not high-risk |
| **4 · Agent runs it, owner answers for it** | Monitored, with stop switch | Several weeks at level 3 with live error rate inside tolerance (with interval); time-to-stop drill passed; quarterly review |

Separately: **Stop or redesign** (the work should not exist), and **build choice** (script or model), which does not change the level. **Demotion** is automatic on drift, a severe incident or an expired review. Each level maps to an MCP permission scope (read, sandbox write, capped act, act).

### (d) Page-one metrics

1. **Cost per verified unit** = (people hours × rate + review and exception hours × rate + agent and tool cost) ÷ units that passed the quality check.
2. **Escape rate, team vs agent** = defects found after release ÷ units released, each with a 95% interval.
3. **Owner coverage** = decisions with one accountable role and a tested stop and undo ÷ decisions where agents take part.
4. **Evidence grade** = coverage (observed ÷ expected device-days) × join rate, shown per team and per figure.
5. **Oversight load** = review hours ÷ agent-handled units, with rubber-stamp ratio beside it.

### (e) Names

Work profile (classification) · Hand-over ladder (autonomy) · Proof steps (Simulation, shadow run, live slice) · Evidence grade (confidence) · Owner on record (accountability gate) · Legal ceiling (risk tier) · Stop or redesign (removal outcome).

---

## Part 5 · What this group rejects outright

- Any individual score, rank or "productivity" figure, and any cell under 10 people, including in agent context served over MCP.
- Emotion, sentiment or stress inference from Monitor data (prohibited at work under Article 5).
- A single "% automatable" or "hours × rate = savings" figure without oversight cost and without confidence.
- Promoting an agent to live action on a Simulation grade alone.
- An agent as the accountable party, or an agent both preparing and approving the same item.
- Risk appetite presented as a slider the buyer picks for effect. Appetite is a written, owned decision.
- Capturing content to improve classification.
- Readiness figures shown below evidence grade C.
