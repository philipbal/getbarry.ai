# Group C · Process mining and operational excellence

Ten simulated experts. They are personas built from roles, not real people or real interviews. Each reviewed `blueprint.html`, `blueprint.js` (entities `E`, `EDGES`, metrics `M`, `LAYERS`, BI tabs), the `blueprint` demo data in `data.js` and the recommendations, posture and roadmap code in `app.js`, against what the Barry Monitor API actually returns today.

Layer codes used for the counts in the synthesis: **CASE** cases / business objects / work items · **EVT** timestamped activities or steps · **PROC** process hierarchy or value streams · **SYS** systems and applications · **ORG** teams, roles and capacity · **VAR** variants, exceptions and rules · **WAIT** hand-offs, queues and waiting · **OUT** outcomes, quality and service levels · **COST** cost and unit economics · **VOL** volume and demand · **CUST** customer and requirements · **CTRL** controls · **TASK** desktop tasks · **AUTO** automation portfolio · **RCA** root causes and problems · **KNOW** knowledge.

---

## C1 · Process-mining lead, consumer goods and manufacturing, 14 years (object-centric process mining)

**What a company is:** a set of business objects (orders, deliveries, invoices, payments) whose lifecycles are interlocked by events, and the company's performance is how those lifecycles interact.

**Ideal blueprint, in order:** (1) Business objects and their relations, an order to n deliveries to m invoices [CASE]; (2) Events with timestamp, activity and every object they touch [EVT]; (3) Systems of record that emit them [SYS]; (4) Variants and conformance against a reference model [VAR]; (5) Waiting time between objects, the order waiting on the invoice [WAIT]; (6) Outcome KPIs per object type [OUT]; (7) Actions written back: automations and alerts [AUTO]. The relationship that matters most is object-to-object. A flat "case" hides the fact that one refund ticket touches an order, a credit note and an email thread.

**Page one:**
- Throughput time = median(last event − first event) per object type · ERP/ticketing event logs
- Touchless rate = objects with zero manual events ÷ all objects · ERP change logs, user type
- Rework rate = objects with any activity repeated ÷ all objects · event logs
- Conformance fitness = token-replay fitness against the reference model · event log plus model
- On-time rate = objects completed by due date ÷ all objects · ERP dates

**Verdict:** Keep "How work flows", "Rework rate" and "Process conformance", but the formula "runs on the happy path ÷ all runs" is happy-path share, not conformance. Call it what it is. Keep the "84% of cases joined" figure and move it to the top of the flow tab. Cut "Intent" and "Memory" from the step-1 model, and "Forecast accuracy": those describe agents you will build, not the company you observed. Missing: an object model, and the waiting time between objects. Order exceptions, refunds and invoices are three processes in the table but one object graph in reality.

**What Monitor can support:** desktop-side activity sequences and touch time per object type, but only where the window title carries an ID. Needs a connector: object identity, state changes, due dates, amounts, waiting time. Never from metadata: object state, and which object a generic "Outlook · Inbox" minute belonged to.

**Scores:** completeness 5 · measurability 3 · usefulness 6

---

## C2 · Task-mining specialist, insurance claims and BPO, 11 years (desktop telemetry)

**What a company is:** thousands of people running micro-routines between screens. The process is what the system of record sees. The work is what the desktop sees.

**Ideal blueprint, in order:** (1) Teams and roles [ORG]; (2) Applications and screens [SYS]; (3) UI events: focus, clicks, switches [EVT]; (4) Tasks, meaning recurring micro-routines clustered from events [TASK]; (5) Task variants [VAR]; (6) Case link, the business key the task was working on [CASE]; (7) Automation candidates with evidence [AUTO]. Task-to-case is the relationship that makes the rest credible.

**Page one:**
- Repetition index = task instances matching a frequent step sequence ÷ all task instances · Monitor (already in the org metrics)
- Median handling time per task instance · Monitor
- App switches per task instance (not per hour) · Monitor focus events
- Swivel-chair share = hours in sequences alternating between two apps ÷ all hours · Monitor
- Automation-candidate hours = Σ hours on tasks with high repetition and at most three apps · Monitor automation opportunities

**Verdict:** Keep "Where the hours go", "Context switching" and the five-way verdict in "What AI can take", including "Automate with rules". Keep "Known sources of error"; "Metadata without content" is an honest line. Cut "Objective alignment": nothing on a desktop tells you which objective an hour served. Missing: the task layer and the case link. You jump from "Skill" (212 skills) to "Orchestrator" (146 workflows) with nothing in between. "AI-ready hours" at 34% should be built bottom-up from repetition, app count and variant spread, and say so.

**What Monitor can support:** honestly, most of my layers 1 to 5 and 7. The real API already returns repetition index, process flows and automation opportunities with evidence. Needs a connector: the case link (ticket or invoice IDs), unless titles expose them. Never from metadata: field-level actions, clipboard flows, whether the input was structured, and whether a decision followed a rule.

**Scores:** completeness 6 · measurability 6 · usefulness 6

---

## C3 · Lean Six Sigma master black belt, automotive supplier then shared services, 22 years

**What a company is:** a system of processes that turns customer requirements into outputs with variation, and quality is the discipline of shrinking that variation.

**Ideal blueprint, in order:** (1) Customer and critical-to-quality requirements [CUST]; (2) SIPOC per core process [PROC]; (3) Process steps classed value-adding or not [EVT]; (4) Defects and defect opportunities [OUT]; (5) Variation over time, on control charts [VAR]; (6) Root causes [RCA]; (7) Control plan [CTRL]; (8) Cost of poor quality [COST]. The relationship that matters: CTQ to defect. If you can't say what a defect is to the customer, you are measuring activity.

**Page one:**
- First-pass yield = units right first time ÷ units started · ticket reopens, ERP reversals
- DPMO = defects ÷ (units × opportunities) × 1,000,000 · defect log, ticketing
- Process cycle efficiency = value-add time ÷ lead time · Monitor touch time plus system timestamps
- Cost of poor quality = rework hours × loaded rate + write-offs + credits · Monitor, finance
- Cpk on cycle time = min(USL − μ, μ − LSL) ÷ 3σ · system timestamps against the SLA

**Verdict:** Keep "Rework rate" (rename it first-time-right), "flow efficiency" in "How work flows", and the day-1 baseline in "Plan and return": that is the Measure phase done properly. Keep "Remove the step", but put it first, not last, in the verdict ladder. Cut "AI-ready hours" from page one: you will automate waste. Cut "Objective alignment": it is top-down, not the voice of the customer. Missing: the customer, variation (every figure is an average; the sparkline noise is generated), and root cause.

**What Monitor can support:** touch time, which is the numerator of process cycle efficiency, and rework hours. Needs a connector: lead time, defects, reversals, credits. Never from metadata: what the customer counts as a defect.

**Scores:** completeness 4 · measurability 4 · usefulness 5

---

## C4 · APQC Process Classification Framework benchmarking analyst, benchmarking consultancy, 16 years

**What a company is:** a portfolio of standard processes, PCF categories 1 to 13, whose cost, cycle time and quality can be compared with peers.

**Ideal blueprint, in order:** (1) PCF level 1 categories; (2) level 2 process groups; (3) level 3 processes [PROC for 1 to 3]; (4) level 4 activities [EVT]; (5) FTE allocation by process [ORG]; (6) Volume drivers [VOL]; (7) Systems per process [SYS]; (8) Measures: cost-effectiveness, cycle time, efficiency, quality [OUT, COST]; (9) Peer cohort by industry and revenue band. The relationship that matters: activity to process code, so a number can be compared.

**Page one:**
- Total cost of a process group per €1,000 revenue = (personnel + systems + overhead + outsourced) ÷ revenue × 1,000 · finance, HR
- FTEs per process per €1 billion revenue · HR plus time allocation
- Cost per invoice processed = total AP cost ÷ invoices · ERP, finance
- Cycle time, invoice receipt to payment approval, in days · ERP
- Invoices processed without exception ÷ all invoices · ERP workflow

**Verdict:** Keep "Where the hours go" and "How work flows". Keep "Cost per ticket" as a concept, but the formula is labour only, "(hours on the process × €48 fully loaded) ÷ tickets resolved", while the method page benchmarks it against APQC's $6.00 median per invoice, which is total cost. Apples and pears. Cut "Orchestrator", "Agent" and "Skill" as step-1 vocabulary; no benchmark maps to them, nor to the "five kinds of work". Cut the "€9.3M worth a year" headline until the cost base is complete. Add PCF codes on every process, a revenue denominator and a peer cohort.

**What Monitor can support:** time allocation of FTEs to processes. That is the hardest input in any benchmark; we normally get it from surveys that are wrong by 20 points. Needs a connector: volumes, revenue, non-labour cost. Never from metadata: revenue and outsourced cost.

**Scores:** completeness 4 · measurability 5 · usefulness 6

---

## C5 · Shared-services centre director, P2P and O2C, multinational centre in Central Europe, 18 years

**What a company is:** a set of end-to-end transactional flows that turn commitments into cash and back, run under service levels for internal customers.

**Ideal blueprint, in order:** (1) Service catalogue and internal customers [CUST]; (2) End-to-end processes: P2P, O2C, R2R [PROC]; (3) Transactions with document IDs [CASE]; (4) Volume and demand forecast [VOL]; (5) Teams, FTEs and locations [ORG]; (6) Systems: ERP, OCR, workflow [SYS]; (7) Exceptions with root-cause codes [VAR, RCA]; (8) SLAs [OUT]; (9) Controls, SOX [CTRL]; (10) Cost and chargeback [COST].

**Page one:**
- Cost per transaction = (people + systems + facilities) ÷ transactions · finance, ERP
- Transactions per FTE a month · ERP, HR
- SLA attainment = transactions within SLA ÷ all (on-time supplier payment is my P2P SLA) · ERP timestamps
- Touchless rate = transactions with no manual touch ÷ all · ERP workflow
- Exception rate = transactions routed to an exception queue ÷ all · workflow

**Verdict:** Keep "How work flows". Volume, cycle time, hand-offs, exceptions and cost per unit in one table is the page my COO reads. Keep the "Pay 98% of suppliers on time" objective example; that is an SLA. "61% of work happens outside the system of record" rings true; in a centre that is email chasing. Cut "Capacity balance": in shared services capacity is volume × standard time, not hours logged in a 30 to 40 hour band. Cut "Company map" from the leadership view. Add SLAs, productivity per FTE, document IDs on every transaction, the full cost base and controls.

**What Monitor can support:** handling time per transaction type where the window shows a document type, and the Outlook and Excel time around exceptions. Needs a connector: volumes, SLA timestamps, touchless flags, cost. Never from metadata: payment-terms compliance, cash effect, segregation of duties.

**Scores:** completeness 5 · measurability 4 · usefulness 7

---

## C6 · Contact-centre workforce-management analyst, telco and utilities, 12 years

**What a company is:** a queueing system: demand arrives in intervals, and having the right skill available in the right interval decides both service and cost.

**Ideal blueprint, in order:** (1) Demand by channel per 15-minute interval [VOL]; (2) Contact reasons as work items [CASE]; (3) Handling-time components: talk, hold, after-contact work; (4) Skills and routing [ORG]; (5) Schedules and shrinkage [ORG]; (6) Queues and service level [WAIT]; (7) Resolution quality [OUT]; (8) Cost per contact [COST]. The relationship that matters: interval demand to scheduled skill.

**Page one:**
- Service level = contacts answered within X seconds ÷ contacts offered · ACD/telephony
- AHT = (talk + hold + after-contact work) ÷ contacts handled · ACD plus Monitor for after-contact work
- Shrinkage = (paid hours − available hours) ÷ paid hours · WFM, HR, Monitor meeting time
- Occupancy = handling time ÷ available time · ACD, WFM
- FCR = contacts with no repeat in 7 days ÷ contacts · ticketing, CRM

**Verdict:** Keep "Focus and meetings": meeting hours a person is my shrinkage input. Keep "Capacity and people" and "Cost per ticket". Cut "Context switching" as a target with a 9/h goal: a service agent at 13.1 switches an hour is doing the job, not failing at it. Cut, or rename, "Forecast accuracy": to anyone in WFM it means volume forecast against actual, not simulated against live agent success. Missing: interval-level demand (the API already has an hourly productivity series), occupancy and queues.

**What Monitor can support:** after-contact work in the ticketing tool, off-phone desktop time and team-level shrinkage from meetings and training. Adherence per person would breach Barry's own rules; team level only. Needs a connector: ACD, WFM schedules, contact volumes. Never from metadata: customer satisfaction or what was said.

**Scores:** completeness 4 · measurability 5 · usefulness 6

---

## C7 · RPA and automation CoE lead, retail banking, 10 years (has killed failed bots)

**What a company is:** a stack of legacy systems glued together by people, and automation pays only where the glue is stable.

**Ideal blueprint, in order:** (1) Process inventory with owners [PROC]; (2) Volume and handling time [VOL]; (3) Input structure: structured, semi-structured, free text; (4) Rules and exceptions [VAR]; (5) Systems and interfaces, API or screen [SYS]; (6) Process stability: screen and rule changes a quarter; (7) Automation portfolio: bots, agents, status [AUTO]; (8) Run results and maintenance [OUT]; (9) Realised benefit against cost [COST]. The relationship that matters: stability to maintenance cost. Every bot I killed died there.

**Page one:**
- Run success = runs completed without a person stepping in ÷ runs · orchestrator logs
- Realised hours = baseline handling hours − current handling hours at the same volume, against the business case · Monitor plus volumes
- Cost per automated transaction = (licences + infrastructure + maintenance hours × rate) ÷ runs · finance, CoE time
- Maintenance ratio = maintenance hours a year ÷ build hours · CoE tracker
- Process stability = screen or rule changes a quarter per process · change calendar, release notes

**Verdict:** Keep "Plan and return" and the line "Modelled value only counts once it shows up in the hours". That is the best sentence in the product. Keep the five-way verdict, especially "Automate with rules" and "Remove the step". Cut the "€9.3M worth a year" headline: it is 4,200 ready hours × €48 × 46 weeks, while your own ladder says 829 hours are realistic in year 1, which is €1.83M. I have watched programmes sold on the bigger number get cancelled at the first review. Cut "Forecast accuracy" from step 1; it belongs to steps 3 and 4. Add stability, input structure and maintenance cost.

**What Monitor can support:** the before-and-after handling-time baseline that CoEs never have, and repetition evidence. Needs a connector: orchestrator logs, volumes, exception reasons. Never from metadata: whether the screen changes next release, or whether the input is structured.

**Scores:** completeness 5 · measurability 5 · usefulness 7

---

## C8 · Value-stream mapping coach, insurance administration and healthcare back office, 15 years

**What a company is:** a handful of value streams that deliver something a customer will pay for; everything else supports them or is waste.

**Ideal blueprint, in order:** (1) Customer and demand, takt [CUST, VOL]; (2) Five to ten end-to-end value streams [PROC]; (3) Process blocks with owners and process time [EVT, ORG]; (4) Queues and waits between blocks [WAIT]; (5) Information flow: systems and triggers [SYS]; (6) Waste, the eight kinds; (7) Future state and improvement backlog. The relationship that matters: the wait between two blocks, which is where 80 to 95% of lead time lives.

**Page one:**
- Lead time = Σ process time + Σ wait time · system timestamps
- Process time per block · Monitor touch time
- Flow efficiency = process time ÷ lead time · Monitor plus system timestamps
- Rolled %C&A = product of each block's share of work received complete and accurate · reopens, sampled checks
- WIP = throughput × lead time (Little's law) · ticketing/ERP open items

**Verdict:** Keep "flow efficiency" and the "Hand-offs" column in "How work flows"; escalations at 6% flow efficiency over 3.4 days is a real finding. Keep "Remove the step". Cut the "Company map": a value-stream map fits on one sheet, and eleven entities with "Intent", "Orchestrator" and "Memory" do not. Missing: wait time between hand-offs, demand and takt, and the customer. "ticket-updates" is an activity, not a value stream; twelve rows of mixed granularity do not make a map.

**What Monitor can support:** process time per block, which teams otherwise get by stopwatch for a week, and hand-off detection when the same case ID appears in another team's window. Needs a connector: lead time and wait (system open and close timestamps), WIP. Never from metadata: the customer's view of value.

**Scores:** completeness 4 · measurability 5 · usefulness 6

---

## C9 · ITSM and service-desk performance lead, managed services and enterprise IT, 13 years

**What a company is:** a portfolio of services consumed by users, kept within agreed levels by incident, request, problem and change practices.

**Ideal blueprint, in order:** (1) Services, configuration items and their users [CUST]; (2) Practices: incident, request, problem, change [PROC]; (3) Tickets [CASE]; (4) Assignment groups, tiers and reassignments [ORG, WAIT]; (5) Channels and tools [SYS]; (6) SLAs and experience levels [OUT]; (7) Knowledge articles, KCS [KNOW]; (8) Problems and known errors [RCA]; (9) Cost per ticket by tier and channel [COST]. The relationship that matters: recurring incident to problem record. Without it you optimise the cost of a ticket that shouldn't exist.

**Page one:**
- Cost per ticket = total desk cost (people, tools, facilities) ÷ tickets resolved · finance, ITSM tool
- FCR = tickets resolved at first contact ÷ tickets · ITSM tool
- MTTR = Σ(resolved − opened) ÷ tickets resolved · ITSM tool
- SLA compliance = tickets within SLA ÷ tickets · ITSM tool
- Shift-left rate = tickets resolved at level 0 or 1 ÷ all tickets · ITSM tool

**Verdict:** Keep "Cost per ticket", "Rework rate" (my reopen rate) and "Knowledge coverage", which lines up with KCS. Keep "How work flows". But your units disagree: "Cost per ticket" says €6.10 per resolved ticket, while the flow table shows €4.74 per "ticket update" on 18,330 updates a week. Updates are not tickets. And BMC's $15.56 is a full-cost figure; yours is laptop labour only. Cut "Agent" as one entity for people and AI, and "Capacity balance". Add the service a ticket is about, problem management and channel.

**What Monitor can support:** desktop handling time per ticket, tool-hopping during resolution, time in the knowledge base before a fix. Needs a connector: everything with a ticket state (Zendesk is connected in the demo). Never from metadata: priority, the user's experience, root cause.

**Scores:** completeness 5 · measurability 5 · usefulness 6

---

## C10 · The sceptic: audit-analytics lead in an insurer, former process-mining researcher, 20 years

**What a company is:** a set of commitments recorded in systems of record; anything not recorded there is inference, and should be labelled as such.

**Ideal blueprint, in order:** (1) Accountable units: legal entities and teams [ORG]; (2) Systems of record [SYS]; (3) Business objects with IDs [CASE]; (4) Recorded events with authoritative timestamps [EVT]; (5) Controls and segregation of duties [CTRL]; (6) Outcomes [OUT]; (7) Desktop effort, as an annotation with a confidence band [TASK]. Desktop data hangs off the case. It never defines it.

**Page one:**
- Case-join rate = desktop hours attributed to a case ID ÷ all desktop hours · Monitor plus systems of record
- Unattributed hours = 1 − process coverage · Monitor
- Event-log completeness = cases with both a start and an end event ÷ cases · systems of record
- Classification accuracy = correct labels ÷ labels in a hand-checked sample · audit sample
- Effort per case, with a 90% interval · Monitor plus case join

**Verdict:** The real API returns app, window, duration and timestamp. There is no case field. One Outlook minute can touch three tickets; two tickets can be open side by side. So: "84% of cases joined" and "Process coverage 32%" in the same product mean 68% of hours trace to no mapped process. "41 exception paths observed" cannot be seen without case state. "Process conformance" on window order is conformance of window order. "Objective alignment" at 71% has no source in Monitor at all. Keep "Known sources of error", "What the numbers are built on", the 80% bar to publish and the 200-run minimum: they are the most honest things here. Cut "Objective alignment", "Process conformance" (unless it comes from system logs) and "Forecast accuracy". Add confidence intervals and the case-join rate on page one.

**What Monitor can support:** effort by team, app and time; sequences; coverage. Needs a connector: every case, state and outcome. Never from metadata: reconstructed cases. A ticket number in a window title is the only bridge, it is fragile, and window titles can leak content.

**Scores:** completeness 5 · measurability 2 · usefulness 4

---

## Group synthesis

**Layers the group agrees on** (of ten): systems and applications **8**; outcomes, quality and service levels **8**; teams, roles and capacity **7**; cases or business objects **6**; timestamped activities **6**; process hierarchy or value streams **6**; cost and unit economics **6**; variants and exceptions **5**; volume and demand **5**; hand-offs, queues and waiting **4**; customer and requirements **4**; controls **3**; root causes **3**; automation portfolio **3**; desktop tasks **2**; knowledge **1**. Nobody named "Objective" as an entity; four put the customer where Barry puts it.

**Page-one metrics** (of ten):
- First-time-right, rework or FCR = units done right without repeat ÷ units · **6** (C1, C3, C4, C6, C8, C9)
- Cycle, lead or throughput time = Σ(end − start) ÷ units · **4**
- Unit cost = full process cost ÷ units · **4** (all four insist on full cost, not hours × rate)
- Handling or touch time per unit = active hours on the unit ÷ units · **4**
- SLA or on-time attainment = units within the promise ÷ units · **4**
- Touchless rate = units with no manual touch ÷ units · **2** (**4** if bot run success and shift-left are counted)
- Flow efficiency = touch time ÷ lead time · **2**
- Output per FTE · **2**

Barry's own "AI-ready hours", "Objective alignment" and "Capacity balance" appear on no one's page one.

**Biggest disagreements:**
1. Can metadata find cases? The task-mining specialist says yes, from repetition and titles, while the sceptic and the process-mining lead say no without system IDs.
2. Context switching. It is the task miner's signal of friction; to the workforce-management analyst it is a normal part of service work.
3. Hours or volume as capacity. WFM and the shared-services director want volume × standard time, not a 30 to 40 hour band.
4. Benchmarks. The APQC analyst wants peer cohorts; the value-stream coach and black belt want own-baseline only.
5. Automate first or remove waste first. The CoE lead and black belt want "Remove the step" before any AI verdict.

**Barry's Blueprint**
- **Keep:** "How work flows" table **6** · five-way verdict with "Remove the step" and "Automate with rules" **4** · "Rework rate" **3** · "Cost per ticket" as a concept **3** (labour-only caveat from 2 of them) · "Known sources of error" and data-coverage cards **3**
- **Cut:** agent-design entities ("Intent", "Orchestrator", "Memory", "Agent") from step 1 **4** · "Forecast accuracy" in the Blueprint **4** · the "AI-ready hours" or "€9.3M worth a year" headline **3** · "Objective alignment" **3** · "Capacity balance" band **2** and "Company map" for leadership **2**
- **Add:** case or object join, with the case-join rate shown **4** · demand, volume and SLA **3** · wait and queue time between hand-offs **3** · the customer **3** · full unit cost, not hours × €48 **3** (then a process taxonomy or value streams **2**, variation and confidence intervals **2**, root cause **2**)

**Monitor alone versus connectors.** Monitor alone can honestly produce touch and handling time by team, app and process, app sequences and repetition, switching, laptop meeting load, FTE time allocation (which the APQC analyst called the hardest benchmark input), automation-candidate evidence, before-and-after hour baselines and coverage. Everything with a case, state, wait, volume, SLA, defect, unit cost or revenue needs ticketing, ERP, ACD, finance or HR connectors. Metadata can never supply the customer's view, decision logic, input structure, root cause or reconstructed cases without IDs.

| Expert | Completeness | Measurability | Usefulness |
|---|---|---|---|
| C1 Process-mining lead | 5 | 3 | 6 |
| C2 Task-mining specialist | 6 | 6 | 6 |
| C3 Lean Six Sigma MBB | 4 | 4 | 5 |
| C4 APQC benchmarking analyst | 4 | 5 | 6 |
| C5 Shared-services director | 5 | 4 | 7 |
| C6 Contact-centre WFM analyst | 4 | 5 | 6 |
| C7 RPA/automation CoE lead | 5 | 5 | 7 |
| C8 Value-stream mapping coach | 4 | 5 | 6 |
| C9 ITSM/service-desk lead | 5 | 5 | 6 |
| C10 Sceptic | 5 | 2 | 4 |
| **Average** | **4.7** | **4.4** | **5.9** |
