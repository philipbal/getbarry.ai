# Group B · Enterprise architects and operating-model designers

Simulated personas, not real interviews. Ten archetypes, first person, each reacting to the material in `experimental/` (`blueprint.html`, `blueprint.js`, `data.js` blueprint block, `app.js` recommendations and roadmap) and to what the Barry Monitor API actually returns.

---

## B1 · TOGAF enterprise architect, telco, 19 years

**What a company is:** a set of business capabilities, realised by people, processes, information and technology, and changed under governance.

**My blueprint (9 layers, in order):** Motivation (drivers, goals, objectives) → Capabilities → Value streams → Business processes → Organisation units and roles → Information (data entities) → Application components → Technology platforms → Principles, standards and governance. The relationships I care about: *capability realised by* application, *process reads/writes* data entity, *application hosted on* platform, *goal realised by* capability. Those four edges are what let me do impact analysis.

**Page one:**
1. Application-to-capability coverage = capabilities with at least one supporting application ÷ all capabilities (EA repository).
2. Application redundancy = capabilities served by more than one application ÷ capabilities (repository, confirmed by usage).
3. End-of-life exposure = applications on out-of-support technology ÷ applications (CMDB).
4. Data-owner coverage = critical data entities with a named owner ÷ critical data entities (data catalogue).
5. Run cost per capability = Σ (licence + infrastructure + support FTE cost) allocated to the capability (finance, CMDB).

**Verdict:** Keep "How it's built": the eight `LAYERS` are the closest thing to an ArchiMate view in the product, and "Confidence by layer" with an 80% publish bar is good practice. Keep "Tools and cost". Cut "Orchestrator" as a company entity; it is a solution component of your agent runtime, not part of the enterprise. The 11-entity "Company map" is a solution metamodel dressed as an enterprise one. Missing: Capability, Information (data entity) and Technology. Without capabilities nothing in the Blueprint survives a reorganisation.

**What Monitor can honestly support:** the application layer as *used* (hours, sequences, which apps co-occur in a department), and redundancy evidence (the Slack/Teams and HubSpot/Salesforce overlaps). Needs a connector: CMDB or EA repository for the application inventory and lifecycle, HR for org units, finance for cost. Never from metadata: capabilities, principles, data ownership, target state.

**Scores:** completeness 4 · measurability 5 · usefulness 5

---

## B2 · Business architect, capability maps and value streams (BIZBOK), insurance, 14 years

**What a company is:** a set of value streams that deliver value to stakeholders, each stage enabled by stable capabilities.

**My blueprint (9):** Strategy and objectives → Stakeholders → Value streams and stages → Capabilities (L1 to L3) → Information concepts → Organisation units → Products and services → Policies → Initiatives. The cross-maps matter more than the layers: value-stream stage × capability, capability × organisation unit (the heat map), initiative × capability gap.

**Page one:**
1. Capability maturity gap = Σ (target − current maturity) × strategic weight (assessment, refreshed yearly).
2. Value-stream lead time = median time from triggering stakeholder request to value delivered (ticketing, ERP case data).
3. Stage cycle time = median time from stage entry to exit, per value-stream stage (system-of-record timestamps).
4. Capability effort share = hours on applications mapped to a capability ÷ all observed hours (Monitor, via an app-to-capability map).
5. Initiative alignment = initiatives addressing a prioritised capability gap ÷ all initiatives (portfolio tool).

**Verdict:** Keep "Objective" as the root entity and the idea behind "Objective alignment"; keep "How work flows". But your "Skill" entity is doing a capability's job badly: "Update ticket status" is an activity, not a capability. Rename or add a real Capability entity above it. Cut "Context switching" from page one; a board does not act on switches per hour. Missing: Value stream, Capability, Stakeholder, Information concept. Your "Intent → Orchestrator" chain is solution design and belongs in step 2 or 3.

**What Monitor can honestly support:** effort by department and application, which I can roll up to capabilities once someone maps apps to capabilities. Needs connectors: case data for lead and cycle time; HR for organisation units. Never from metadata: maturity, stakeholder value, which capabilities are strategic.

**Scores:** completeness 4 · measurability 4 · usefulness 5

---

## B3 · Operating-model partner, strategy consultancy, 22 years

**What a company is:** a set of choices about where to play and how to win, translated into how work, decisions and money flow.

**My blueprint (8):** Strategy and value proposition → Value-chain processes → Organisation and roles → Locations and sourcing → Information and systems → Suppliers and partners → Management system (governance, decision rights, planning, KPIs, incentives) → Economics (cost-to-serve). That is the operating-model canvas. The relationship that matters most is strategy → management system: who decides, on what cadence, with which numbers.

**Page one:**
1. Cost-to-serve per unit = fully loaded cost of a process ÷ units delivered (finance + system of record).
2. SG&A as % of revenue (finance).
3. Revenue per FTE = revenue ÷ FTE (finance, HR).
4. Decision cycle time = median days from proposal to decision for the top ten decision types (governance logs, workflow tools).
5. Strategic spend share = spend on strategic priorities ÷ discretionary spend (finance, portfolio).

**Verdict:** Keep "Cost per ticket", but generalise it to cost per unit for every process; the flow table already has € per unit. Keep "Plan and return" and "What AI can take": the cautious/balanced/bold posture is the right executive conversation. Cut "Intent", "Orchestrator" and "Memory" from anything a leadership team sees, and cut "Forecast accuracy" from step 1: it measures Barry's simulator, not the company. Cut, or reframe, "€9.3M worth a year": 4,200 h × €48 × 46 weeks is a capacity figure, not cash. No CFO will accept it until the roadmap says which hours are redeployed, which are released and which roles change. Missing: locations, sourcing, suppliers, revenue, decision rights.

**What Monitor can honestly support:** effort by team, which is the denominator of cost-to-serve. Needs connectors: finance (cost, revenue), HR (FTE, roles, locations), case systems (units). Never from metadata: strategy, decision quality, incentives, whether a saving becomes cash.

**Scores:** completeness 4 · measurability 3 · usefulness 6

---

## B4 · Ontology and knowledge-graph architect (digital twin of the organisation), manufacturing, 12 years

**What a company is:** a typed, time-varying graph of actors, things, events and commitments, where every fact carries its source and its time.

**My blueprint (8):** Actors, roles and org units → Systems and resources → Events (raw, timestamped) → Activities and processes (aggregations of events) → Business objects and cases (ticket, invoice, order) → Commitments (objectives, SLAs, policies) → States and outcomes → Provenance and time. Critical edges: event *about* business object (the case join), actor *plays* role, outcome *fulfils* commitment, and provenance on every edge.

**Page one:**
1. Entity resolution rate = events joined to a business object ÷ events (Monitor + connectors; your `caseJoin` is 84%).
2. Classification coverage = events mapped to an ontology class ÷ events (classifier; your `classified` is 89%).
3. Graph freshness = median age of the last update, per entity type (pipeline metadata).
4. Edge confidence = edges with provenance and confidence above threshold ÷ edges.
5. Competency-question coverage = defined business questions the graph can answer ÷ defined questions.

**Verdict:** Keep the "Company map" and the labelled `EDGES` ("expressed as", "planned by", "adds up to"); keep "Context". But this is a metamodel loop of 11 nodes, not an instance graph: I cannot query "which invoices waited on which team". Missing: Event, Business object/Case and Role as first-class entities, plus time and versioning. "Agent" for both a person and an AI is fine ontologically only if Role sits between them. "Skill" versus "Activity" is ambiguous; pick one.

**What Monitor can honestly support:** the event layer, cleanly: app, window, duration, timestamp, plus department-level process flows. Window titles can sometimes carry a ticket or invoice ID, but using them drifts toward content and needs a privacy review. Needs connectors: business objects, roles, commitments. Never from metadata: why an event happened, or whether a commitment was kept.

**Scores:** completeness 5 · measurability 6 · usefulness 4

---

## B5 · Organisation design lead (spans, layers, RACI), retail, 16 years

**What a company is:** a structure of roles with decision rights, grouped to execute a strategy at an affordable cost.

**My blueprint (8):** Strategy and design criteria → Work (activities grouped into processes) → Roles → Organisation units and reporting lines → Spans and layers → Decision rights (RACI) → Interfaces and hand-offs between units → Capacity and people cost. The relationship that matters: work → role → unit. If work crosses units more than it stays inside one, the boundaries are drawn wrong.

**Page one:**
1. Average span of control = direct reports ÷ managers (HRIS).
2. Layers = maximum reporting depth from CEO to front line (HRIS).
3. Manager time on coordination = manager hours in meetings, email and chat ÷ manager hours (Monitor + HRIS role flag, only for manager groups of 10 or more).
4. Decision clarity = key decisions with exactly one Accountable ÷ key decisions (RACI review).
5. Hand-offs per case = unit boundaries crossed per case (system of record + Monitor).

**Verdict:** Keep "Where the hours go", "Capacity and people" and "Focus and meetings", and the hand-offs column in "How work flows" (escalations at 3.1, onboarding at 5.2 per case are design findings, not process findings). Rename "Capacity balance": a 30 to 40 hour "healthy band" sounds like a judgement on people, and active laptop hours are not working hours. Missing: Role as an entity (your "Agent" collapses person, role and AI), reporting lines, spans and layers, decision rights. "Guardian" covers AI approvals but not who decides what among humans.

**What Monitor can honestly support:** meeting and collaboration load by team, fragmentation, active-hour distributions at team level. Needs a connector: HRIS for reporting lines, roles, grades, cost; calendar for meeting composition. Never from metadata: decision rights, accountability, whether a role is well designed.

**Scores:** completeness 4 · measurability 4 · usefulness 6

---

## B6 · IT portfolio manager (applications to capabilities), public sector and insurance, 15 years

**What a company is:** a portfolio of investments in capabilities, run through applications whose cost must match the value they enable.

**My blueprint (8):** Business units and owners → Capabilities → Applications → Usage (users, hours) → Contracts and licences → Data and integrations → Lifecycle and technical risk → Total cost of ownership. Key edges: application *supports* capability, contract *covers* application, application *integrates with* application.

**Page one:**
1. Licence utilisation = users active in 30 days ÷ paid seats (Monitor + contract register).
2. Redundant applications = capabilities served by more than one application with overlapping users (repository + Monitor).
3. TCO per capability = Σ application TCO allocated by capability (finance, CMDB).
4. Cost per active hour = annual application TCO ÷ annual active hours (finance + Monitor).
5. TIME mix = spend in Tolerate / Invest / Migrate / Eliminate ÷ total application spend (portfolio assessment).

**Verdict:** Keep "Tools and cost": seats against active-in-30-days, the overlaps (Zoom seats 38% used, Notion 35%), and "apps for 95% of hours" are the most bankable numbers in the product. Keep "Where the hours go". Cut "Forecast accuracy" from the Blueprint. Fix two credibility gaps: the demo shows € per seat while the "Finance and licences" connector reads "not connected", and `data.js` carries two app-hour tables that disagree (Outlook 2,480 h in one, 1,900 h in another). Missing: capability mapping, contract renewal dates, integrations, unsanctioned tools.

**What Monitor can honestly support:** usage per application, active users, co-use and overlap, discovery of tools nobody bought centrally. Needs connectors: contract and licence register, finance, CMDB. Never from metadata: business criticality, technical health, contract terms.

**Scores:** completeness 5 · measurability 7 · usefulness 7

---

## B7 · COO-office transformation lead, logistics, 18 years

**What a company is:** a network of flows (orders, goods, exceptions) where labour hours are the throttle on service level and cost.

**My blueprint (8):** Customer promise and SLAs → Value streams (order-to-cash, procure-to-pay) → Processes and exceptions → Sites → Teams and shifts → Systems (TMS, WMS, ERP) → Volume drivers and demand → Unit cost. The relationship that matters: volume driver → hours. If I cannot say how hours move when volume moves 10%, I have a picture, not a model.

**Page one:**
1. Cost per order = (labour + systems cost of the flow) ÷ orders (finance + ERP).
2. OTIF = orders on time and in full ÷ orders (ERP, TMS).
3. Exception rate = exception cases ÷ orders (ERP, ticketing).
4. Touches per order = manual touches per case (system logs + Monitor).
5. Labour productivity = units ÷ paid hours (WMS + time and attendance).

**Verdict:** Keep "How work flows": volume, cycle time, flow efficiency, rework, hand-offs, exception % and € per unit in one row is the best thing in the Blueprint (order exceptions at 44% is exactly where I would start). Keep "What AI can take". Cut "Objective alignment" as a headline: 71% of hours "traced to an objective" depends on who drew the lines. Cut "Forecast accuracy" from step 1 and the €9.3M framing until it is phased against real volume. Missing: volume drivers, service level, sites, and the work that never touches a laptop. In logistics half my people are on a dock or in a cab; Monitor does not see them, and the Blueprint must say so on page one.

**What Monitor can honestly support:** office-side effort by team and app, app sequences per department, switching around exceptions. Needs connectors: ERP, TMS and WMS for orders, exceptions and OTIF; time and attendance for paid hours. Never from metadata: frontline work, physical flow, customer experience.

**Scores:** completeness 5 · measurability 5 · usefulness 7

---

## B8 · Target-operating-model designer, shared services and GBS, 13 years

**What a company is:** from a shared-services view, a set of services delivered to internal customers under SLAs at a unit price.

**My blueprint (9):** Service catalogue → Service customers (business units) → Processes L1 to L4 on a standard taxonomy (APQC PCF) → Delivery model (retain, centralise, offshore, outsource, automate) → Locations → Roles and FTE → Technology and automation → Governance (SLAs, chargeback) → Cost per transaction. The edge I need: process × delivery model, priced.

**Page one:**
1. Cost per transaction = process cost ÷ transactions, benchmarked to APQC (finance + ERP).
2. Transactions per FTE = monthly volume ÷ process FTE (ERP + HR).
3. SLA attainment = transactions within SLA ÷ transactions (ticketing, ERP).
4. First-time-right = 1 − (transactions reworked ÷ transactions) (system of record).
5. Touchless rate = transactions on the standard path with no manual touch ÷ transactions (ERP, process mining).

**Verdict:** Keep "Process conformance", "Rework rate", the € per unit column in "How work flows" and "Cost per ticket" (as cost per transaction). Keep "Knowledge coverage": every transition I have run failed or succeeded on written procedures. Keep the five-way verdict in "What AI can take", but it is half a delivery-model decision; add "standardise", "centralise" and "outsource" next to "agent runs it". Cut "Context switching" and "Forecast accuracy" from page one, and stop leading with "€9.3M worth a year": price hours per transaction, not €48 × 46 weeks. Missing: a Role entity priced by FTE, service catalogue, SLA, a standard process taxonomy (without it nobody can benchmark against peers), locations and sourcing.

**What Monitor can honestly support:** effort per process family by department, standard versus variant app sequences, repetition, deterministic automation candidates. Needs connectors: ERP and ticketing for volumes, SLAs and rework; HR for FTE and location. Never from metadata: service quality as the customer sees it, or whether a process should exist.

**Scores:** completeness 5 · measurability 5 · usefulness 7

---

## B9 · Solution architect, agentic AI platforms, 9 years (3 on agents)

**What a company is:** a set of goals decomposed into tasks that humans and agents execute through tools, under policy, with feedback.

**My blueprint (9):** Goals → Tasks with done-conditions → Tools and APIs (system actions) → Data, context and permissions → Actors (humans and agents, with identities) → Orchestration and workflows → Evals and verifiers → Guardrails, policy and audit → Telemetry and feedback. Key edges: task *requires* tool, tool *needs* permission, run *checked by* verifier.

**Page one:**
1. Production task success = runs passing their verifier without human correction ÷ runs (agent logs).
2. Human intervention rate = runs with escalation or override ÷ runs (agent logs).
3. Cost per successful task = (model + tool + human review cost) ÷ successful tasks (billing, logs).
4. Tool coverage = activities whose system actions are callable over API or MCP ÷ activities (integration inventory + Monitor).
5. Sim-to-real gap = |simulated − live success|, weighted by runs (simulator, shadow runs).

**Verdict:** Keep the "Company map": "Intent", "Orchestrator", "Skill", "Result", "Guardian" and "Memory" is almost my reference architecture. Keep "Forecast accuracy" and "What AI can take". But "AI-ready hours" must be gated on tool coverage; the "58 callable over MCP today" figure is buried in the Skill card and should be a metric. Missing: a Tool/API entity, the business objects those tools act on, identity and permission scope, eval sets, and a Role between person and AI. "Agent" meaning both a person and an AI will confuse every security review.

**What Monitor can honestly support:** which apps a task touches and in what order, so I can list the APIs I will need, plus repetition and automation candidates. Needs connectors: system-of-record end states for verifiers, IAM for permissions. Never from metadata: the content an agent must read or write, or whether a decision was correct.

**Scores:** completeness 7 · measurability 4 · usefulness 5

---

## B10 · Sceptic: former head of enterprise architecture, now independent adviser, 25 years

**What a company is:** people making commitments to customers and to each other; every static model of that is a photograph that starts ageing the day it is printed.

**My blueprint (7, deliberately no capability map):** Customers and demand → Commitments (targets, SLAs) → Work as observed → Teams → Systems → Money → Change log (what moved since last month). Capability maps rot within a year because nobody's job is to maintain them. Only model what can be regenerated from source.

**Page one:**
1. Model freshness = blueprint elements regenerated from source in the last 30 days ÷ all elements.
2. Demand per team hour = incoming units ÷ team hours (ticketing + Monitor).
3. Cost per unit of demand = team cost ÷ units (finance + system of record).
4. Change since baseline = current − day-1 value, for the three KPIs the board chose.
5. Decision use = board or ExCo decisions last quarter that cited the Blueprint ÷ decisions taken (minutes).

**Verdict:** Keep what is observed: "Where the hours go", "Tools and cost", the day-1 baseline and "every team re-observed each month". That is the one thing here that will not rot. Cut the hand-curated parts: "Objective" (14 objectives, 71% of hours traced) will be stale the first time strategy shifts; "Intent" and "Memory" need humans to maintain them. Cut "Forecast accuracy" (it grades Barry, not the company), the "Company map" for leaders, and "€9.3M worth a year": hours times a rate is a hypothesis, not a saving. Missing: a freshness and confidence stamp on every number, and the demand side. And the demo is hand-written; until it runs on the real API, every figure is a claim.

**What Monitor can honestly support:** exactly the regenerable layer: hours, apps, flows, data quality and freshness. Needs connectors: demand and money. Never from metadata: commitments, and whether anyone uses the model.

**Scores:** completeness 3 · measurability 5 · usefulness 5

---

## Group synthesis

**Layers this group agrees on (of 10):** Organisation, roles and actors 10 · Objectives, strategy and commitments 8 · Processes and activities 8 · Applications and systems 8 · Governance, decision rights and policy 8 · Information and business objects 6 · Cost and economics 6 · Outcomes, KPIs and service levels 5 · Value streams and services 4 · Customers and demand 4 · Capabilities 3 · Locations and sourcing 3 · Technology lifecycle 2. Barry's model covers the top four, has governance only for AI ("Guardian"), and lacks a Role, a business object, demand and cost as first-class entities.

**Page-one metrics agreed (agreement is thin; that is itself a finding):**
- Cost per unit (5; B3, B7, B8, B10, plus B9 per agent task): fully loaded process cost ÷ units delivered.
- Service level / lead time against the promise (3; B2, B7, B8): units within SLA or on time ÷ units, or median request-to-delivery time.
- Exception or rework rate (3; B7, B8, B9 as human intervention): cases reworked, excepted or overridden ÷ cases.
- Output per FTE (3; B3, B7, B8): units (or revenue) ÷ FTE or paid hours.
- Two each: application redundancy (B1, B6), cost per capability (B1, B6), decision latency (B3, B5), strategic alignment of spend (B2, B3), hand-offs per case (B5, B7), model freshness (B4, B10).

**Biggest disagreements:**
- Capability maps: B1, B2 and B6 call them the missing spine; B10 says they rot within a year; B7 and B8 prefer value streams and a standard process taxonomy.
- The 11-entity graph: B9 and B4 like it (agent architecture, a start on an ontology); B1, B2, B3 and B10 call it solution plumbing that should not face a leadership team.
- "Forecast accuracy": essential for B9, out of step 1 for five others.
- "Objective alignment": B2 wants it as the root; B7 and B10 call it hand-drawn.

**Barry's Blueprint: top 5**
- Keep: "How work flows" table (4: B2, B5, B7, B8) · "What AI can take" five-way verdict (4: B3, B7, B8, B9) · "Where the hours go" (3: B5, B6, B10) · "Tools and cost" (3: B1, B6, B10) · "Cost per ticket", generalised to cost per unit (3: B3, B7, B8).
- Cut or move: "Forecast accuracy" out of step 1 (5: B3, B6, B7, B8, B10) · "Intent", "Orchestrator", "Memory" out of the leadership view (4: B1, B2, B3, B10) · "€9.3M worth a year" as a cash headline (4: B3, B7, B8, B10) · "Context switching" off page one (2: B2, B8) · "Objective alignment" as a hand-traced % (2: B7, B10).
- Add: Role, separate from person and AI agent (4: B4, B5, B8, B9) · business objects and data entities (4: B1, B2, B4, B9) · demand, volume and service level (3: B7, B8, B10) · capabilities (3: B1, B2, B6) · locations and sourcing (3: B3, B7, B8). Next: decision rights among people (2: B3, B5).

**Monitor alone versus connectors:** Monitor alone can produce the application layer as used (hours, categories, co-use, redundancy, active users), team-level effort, focus, meeting and switching load, department-level app sequences, repetition and automation candidates, and data coverage and freshness. That is the regenerable layer B10 trusts. Connectors are needed for roles, reporting lines and FTE (HR), units, cycle times, rework, exceptions and SLAs (ERP, CRM, ticketing), cost, revenue and licence contracts (finance), and the application inventory and lifecycle (CMDB). Never from metadata: objectives, capabilities, decision rights, causes, quality of judgement, customer experience, and any work done away from a laptop.

| Expert | Completeness | Measurability | Usefulness |
|---|---|---|---|
| B1 TOGAF enterprise architect | 4 | 5 | 5 |
| B2 Business architect (BIZBOK) | 4 | 4 | 5 |
| B3 Operating-model partner | 4 | 3 | 6 |
| B4 Ontology / knowledge-graph architect | 5 | 6 | 4 |
| B5 Org-design lead | 4 | 4 | 6 |
| B6 IT portfolio manager | 5 | 7 | 7 |
| B7 COO-office transformation lead | 5 | 5 | 7 |
| B8 Shared-services TOM designer | 5 | 5 | 7 |
| B9 Agentic AI solution architect | 7 | 4 | 5 |
| B10 Sceptic | 3 | 5 | 5 |
| **Average** | **4.6** | **4.8** | **5.7** |
