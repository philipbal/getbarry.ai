# Blueprint panel · Group A · BI and analytics leaders

Simulated personas, not real interviews. Ten archetypes, each speaking in the first person. All of them read `blueprint.html`, `blueprint.js` (entities `E`, `EDGES`, the nine metrics in `M`, `LAYERS`, the BI tabs), the `blueprint` demo data in `data.js` and the recommendations, posture and roadmap code in `app.js`.

Names used below are the exact ones in the product. The 11 entities are Objective, Intent, Context, Orchestrator, Agent, Skill, Result, Outcome, Feedback, Memory and Guardian. The nine metrics are Objective alignment, Context switching, Process conformance, Capacity balance, AI-ready hours, Rework rate, Cost per ticket, Forecast accuracy and Knowledge coverage. The tabs are Overview, Where the hours go, How work flows, Focus and meetings, Capacity and people, Tools and cost, What AI can take, Plan and return, Company map and How it's built.

---

## A1 · Head of BI, 2,000-person insurer (18 years)

**What a company is:** a book of policies and claims moving through processes, each at a cost per unit, measured against a loss ratio and an expense ratio.

**My blueprint:**
1. Lines of business and products
2. Customers and policies
3. Business events (quote, bind, claim, renewal)
4. Processes
5. Organisation units and roles
6. Systems
7. Cost
8. Targets and KPIs

The relationship that matters most is event → process → cost. If I can't count claims, I can't price the hours spent on them.

**Page one:**
- **Cost per claim:** (claims-process hours × loaded rate) ÷ claims closed. Hours come from Monitor, the rate from HR or finance, closed claims from the claims system.
- **Claims cycle time:** median(closed − notified), from the claims system.
- **First-time-right:** 1 − claims reopened within 30 days ÷ claims closed. Claims system.
- **Effort by process:** hours on the process ÷ all observed hours. Monitor plus a process mapping.
- **Straight-through rate:** claims with no human touch ÷ all claims. Claims system plus Monitor.

**Verdict:** Keep "Cost per ticket", but rename it cost per unit and let me pick the unit. Keep "How work flows", because the flow table with volume, cycle time, hand-offs and exception % is the most BI-literate thing in the product. Keep "Rework rate", and "What AI can take", because the five end states map cleanly to our delegated-authority limits. Cut "Orchestrator" and "Memory" as company entities: they describe your agent runtime, not my company. Cut the "€9.3M worth a year" headline. My CFO will ask why the Outcome card itself says €1.83M. Missing: product or line of business, the customer, and a conformed time dimension. Volumes need to be a first-class entity, not a column in `flow`.

**What Monitor can support:** hours by team, app and category; app sequences; switching. Volumes, cycle time and reopen rates need a connector to the claims system. Monitor can never give me loss ratio, or tell me *why* a claim was reopened.

**Scores:** completeness 5 · measurability 4 · usefulness 6

---

## A2 · Analytics engineer, semantic layers and metric stores (9 years, dbt-style)

**What a company is:** a set of entities with a declared grain, joined by keys, with every metric defined once and reused everywhere.

**My blueprint:**
1. Sources
2. Organisation: team, role, pseudonymous person, with history kept as SCD2
3. Application catalogue with category
4. Activity event fact, at one grain per focus interval
5. Case, the unit of work
6. Process, as a dimension
7. Date spine
8. Metric definitions
9. Exposures (the tabs)

The join that matters is activity event → case. Everything with a euro sign depends on it.

**Page one:**
- **Active hours:** Σ focus_duration per team-week, for teams of 10 or more. Monitor.
- **Switch rate:** focus changes ÷ active hours. Monitor.
- **Case-join coverage:** events joined to a case ÷ all events. Monitor plus system of record (the demo says 84%).
- **Cost per unit:** (Σ hours on process × rate) ÷ units completed. Monitor, HR cost and system of record.
- **Licence utilisation:** seats active in 30 days ÷ paid seats. Monitor plus a finance or licence source.

**Verdict:** Keep the metric objects in `M`. Each has a formula (`f`), a data source, a baseline and a target, and that is metric-store thinking. Keep "Context switching", because it is the one metric Monitor computes end to end. Keep "Cost per ticket" as the template for a generic cost per unit. Keep "Where the hours go". Cut "Objective alignment" until the objective → process mapping is a declared, versioned table; as it stands, 71% can't be audited. Cut "Intent" and "Orchestrator" from step 1, since nothing populates them before Process Intelligence. Move "Forecast accuracy" to step 3. Missing: declared grain, the case as a declared entity with its own key, metric versioning and a data-quality view. The confidence bars in "How it's built" are numbers, not definitions.

**What Monitor can support:** an honest event fact at focus-interval grain, plus process flows by department. A connector is needed for case IDs, for cost and for paid seats. Monitor can never tell me what counts as "done" for a business.

**Scores:** completeness 6 · measurability 6 · usefulness 5

---

## A3 · Data platform architect, retailer (15 years)

**What a company is:** goods and orders flowing through stores, warehouses and channels, run on systems that each own part of the truth.

**My blueprint:**
1. Locations (stores, distribution centres, head office)
2. Organisation units
3. Systems of record and the data domains each owns
4. Business events (order, return, replenishment, order exception)
5. Processes
6. Workforce time
7. Cost
8. KPIs

The relationship that matters is which system owns which entity, and where work leaves it.

**Page one:**
- **Work outside the system of record:** hours in email, chat and spreadsheets ÷ all hours. Monitor.
- **Re-keying hours:** hours in A→B→A app sequences between two core systems. Monitor process flows.
- **Licence cost per active user:** licence spend ÷ users active in 30 days. Finance plus Monitor.
- **Cost per order exception:** exception hours × rate ÷ exceptions. Monitor, ERP and HR cost.
- **Data freshness:** hours since the last event per department. Monitor data-quality endpoint.

**Verdict:** Keep "Tools and cost", including the overlaps (Slack and Teams chat, HubSpot and Salesforce). Keep the "61% of work happens outside the system of record" line from "What the org chart doesn't show". Keep "Where the hours go" and "How work flows", where the exception rows show the re-keying. Cut "Company map" as a leadership view: an 11-node graph from "Objective" to "Guardian" doesn't help a COO. Missing: a location or site dimension, and an honest statement that store and warehouse staff without laptops are invisible. In retail that is most of the payroll. Also missing: a system-ownership layer. "Tools and cost" shows € per seat while the coverage card says "Finance and licences: not connected".

**What Monitor can support:** office and head-office work, sequences and re-keying. Volumes, sites and licence prices need connectors. Monitor can never see frontline, till or warehouse work.

**Scores:** completeness 5 · measurability 5 · usefulness 5

---

## A4 · BI lead, B2B SaaS scale-up (10 years)

**What a company is:** a revenue engine. Pipeline comes in, ARR comes out, and cost to serve sits in between.

**My blueprint:**
1. Objectives (OKRs)
2. Customers and accounts
3. Revenue (ARR, expansion, churn)
4. Funnel stages and processes
5. Teams
6. Tools
7. Cost (acquisition cost, cost to serve)
8. Outcome KPIs

The relationship that matters is account → revenue → cost to serve.

**Page one:**
- **Net revenue retention:** (starting ARR + expansion − contraction − churn) ÷ starting ARR. Billing.
- **CAC payback:** sales and marketing cost ÷ (new ARR × gross margin) × 12. CRM plus finance.
- **Cost to serve per account:** (customer-team hours × rate + tooling) ÷ active accounts. Monitor, HR and CRM.
- **Lead response time:** median(first touch − lead created). CRM.
- **Selling-time share:** account executives' hours in CRM and customer meetings ÷ account executives' active hours. Monitor plus calendar.

**Verdict:** Keep the "Objective" and "Outcome" entities and the "measured against" edge between them. Keep "Plan and return" and "Tools and cost": tool sprawl is real money at my company. Cut "Capacity balance". A 30–40 hour band reads like time tracking, and in SaaS hours are not output. Missing: revenue and the customer, entirely. Not one of the nine metrics touches revenue, so to my CEO this is a cost-cutting tool, not a company blueprint.

**What Monitor can support:** tool sprawl, and a rough share of admin versus customer time. It can't tell a customer call from an internal one without the calendar, and that connector shows as not connected. CRM and billing connectors are mandatory. Monitor can never give me NRR or pipeline quality.

**Scores:** completeness 4 · measurability 3 · usefulness 5

---

## A5 · Dashboard and visualisation lead, bank (14 years)

**What a company is:** a set of decisions made by people who need the right number at the right altitude, at the moment they decide.

**My blueprint:**
1. Audiences (board, executive committee, team leads)
2. The decisions each audience makes
3. KPIs
4. Drivers
5. Organisation units
6. Processes
7. Systems
8. Cost
9. Controls (four-eyes checks, approvals)

The relationship that matters is decision → KPI → view. Every chart answers one decision.

**Page one:**
- **Hours by process:** a stacked bar of process hours ÷ all hours, per team. Monitor.
- **Cost per unit trend:** weekly (hours × rate) ÷ units. Monitor, HR cost and system of record.
- **Rework:** items reopened or reversed within 14 days ÷ items closed. System of record.
- **Capacity at risk:** teams where more than 20% of people work over 40 hours ÷ all teams (n ≥ 10). Monitor.
- **Control adherence:** approvals done by the right role ÷ approvals required. Policy and workflow logs.

**Verdict:** Keep "Where the hours go". Keep "What AI can take": one answer per row from five end states is the clearest thing on the page. Keep "Rework rate" and "Cost per ticket", charted as a trend. Cut the tab count. Ten tabs is twice what an executive opens, so "Company map" and "How it's built" belong in an appendix. Cut the "€9.3M worth a year" hero, which has no range. Nine sparklines drawn from 30 days imply precision the data doesn't have. Missing: a stated decision for each view, and confidence ranges on every euro figure.

**What Monitor can support:** hours, sequences and overload bands. Units and control logs need connectors. Monitor can never say whether a decision was right.

**Scores:** completeness 6 · measurability 5 · usefulness 6

---

## A6 · KPI-tree and north-star metric consultant (20 years)

**What a company is:** one north-star outcome, broken into drivers that named teams can actually move.

**My blueprint:**
1. North star
2. Level-1 drivers
3. Level-2 operational drivers
4. Initiatives
5. Owning teams
6. Processes
7. Input measures (effort, time)
8. Guardrails

The relationship that matters is the mathematical link between parent and child, whether additive or multiplicative, with an owner at each node.

**Page one:**
- **North star:** contribution margin ÷ total paid hours. Finance plus HR.
- **Cost per unit:** process cost ÷ units. Monitor, HR cost and system of record.
- **Throughput per hour:** units completed ÷ process hours. System of record plus Monitor.
- **Cycle time:** median(end − start) per unit. System of record.
- **Quality:** 1 − rework rate. System of record.

**Verdict:** Keep "Objective", "Outcome" and the "measured against" loop, the closest thing here to a tree. Keep "Cost per ticket". Cut the 11-entity graph as the company model, and cut the flat list of nine. "Context switching" and "Knowledge coverage" are inputs, yet they sit beside "Cost per ticket" as if they were peers. Move "Forecast accuracy" out: it is a model-quality metric for step 3. Cut "Capacity balance" from page one. Missing: the tree itself. The graph is an agent pipeline (Intent → Orchestrator → Agent → Skill), not a driver tree. Each metric also needs a parent, an owner and a sensitivity, and each driver needs the unit of work it counts.

**What Monitor can support:** input measures only (effort, switching, focus). Outputs need connectors. Monitor can never produce the north star.

**Scores:** completeness 4 · measurability 4 · usefulness 5

---

## A7 · Data governance and master-data lead (16 years)

**What a company is:** a set of governed data domains, each with an owner, agreed definitions and quality rules.

**My blueprint:**
1. Business glossary
2. Data domains and owners
3. Organisation master (teams, roles, cost centres)
4. Application catalogue
5. Process catalogue
6. Lineage
7. Policies, consent and legal basis
8. Quality rules

The relationship that matters is metric → definition → owner → lineage to source.

**Page one:**
- **Coverage:** observed device-days ÷ expected device-days. Monitor data-quality endpoint.
- **Freshness:** hours since the last event, per department. Monitor.
- **Metric ownership:** metrics with a named owner and a versioned definition ÷ all metrics. Catalogue.
- **Mapping coverage:** activity hours mapped to a process ÷ all hours (the demo's `processCoverage` is 32%). Monitor plus process catalogue.
- **Suppression rate:** cells suppressed for n < 10 ÷ cells requested. Barry query log.

**Verdict:** Keep the 10-person minimum and the pseudonymisation. Keep "How it's built", with its sources and its 80% confidence bar per layer. Keep "Guardian", but as a governance layer rather than a node in a work graph. Cut the "Agent" entity's framing: "A person today, an AI agent tomorrow" will not get past a works council. Cut "Capacity balance": a per-person hours band is individual measurement, even when it is aggregated afterwards. Missing: a glossary, owners, lineage, an application master, and a record of legal basis and DPIA.

**What Monitor can support:** coverage, freshness and an application catalogue built from raw activity. The organisation and cost-centre master needs the HR connector. Monitor can never supply legal basis or consent.

**Scores:** completeness 5 · measurability 7 · usefulness 4

---

## A8 · Self-service analytics lead, manufacturer (12 years)

**What a company is:** plants and functions where office work supports making product, and where people want answers without filing a BI ticket.

**My blueprint:**
1. Sites and plants
2. Functions
3. End-to-end processes (order-to-cash, procure-to-pay, plan-to-produce)
4. Roles
5. Applications
6. Activities
7. Cost
8. KPIs

The relationship that matters is site × process × hours, so a plant controller can filter it themselves.

**Page one:**
- **Hours by process per site:** process hours ÷ site hours. Monitor plus the HR site attribute.
- **Excel dependency:** Excel hours inside a process ÷ process hours. Monitor.
- **Licence utilisation:** active in 30 days ÷ paid seats. Monitor plus finance.
- **Context switching:** switches ÷ active hour. Monitor.
- **Hours per order:** order-to-cash hours ÷ orders. Monitor plus ERP.

**Verdict:** Keep "Where the hours go" and "Tools and cost" (the active-seat versus paid-seat columns). Keep the "6 processes use Excel as a workaround" finding, and "How work flows". Cut "Forecast accuracy" and "AI-ready hours" from page one: a controller can't self-serve or challenge either. Cut "Knowledge coverage", because nobody in my company could say what counts as a "current procedure". Missing: a standard process taxonomy (something like a process classification framework, not Acme-specific names), a site dimension, and plant workers without laptops. Analytics over MCP on Core is the right idea for self-service.

**What Monitor can support:** most of my page one. Orders and sites need ERP and HR connectors. Monitor can never see the shop floor.

**Scores:** completeness 6 · measurability 6 · usefulness 6

---

## A9 · BI lead, public-sector healthcare (13 years)

**What a company is:** a service with statutory duties, a fixed budget and patients. Value is outcomes per euro of public money, not profit.

**My blueprint:**
1. Mandate and statutory duties
2. Services and care pathways
3. Patients and patient activity (episodes)
4. Workforce (roles, grades)
5. Administrative processes
6. Systems
7. Budget and cost
8. Outcomes and equity

The relationship that matters is admin effort → time released to clinical care.

**Page one:**
- **Admin share of clinician time:** clinicians' hours in admin apps ÷ clinicians' observed hours. Monitor plus HR role.
- **Cost per episode:** episode-related staff cost ÷ episodes. Finance plus patient administration system.
- **Waiting time:** median(seen − referred). Patient administration system.
- **After-hours work:** active hours outside contracted hours ÷ active hours. Monitor plus rota.
- **Vacancy and turnover:** leavers ÷ average headcount. HR.

**Verdict:** Keep "Keep it human" in "What AI can take", the after-hours figure in "Capacity and people", and the 10-person minimum. Cut the "€9.3M worth a year" framing. We can't bank hours; we release time, so show hours released and where they go (the `redeploy` split is a good start). Cut the "Bold" posture as a default option for my sector. Cut the "Agent" entity's person-equals-AI framing. Missing: a clinical versus admin split, shared workstations (a per-laptop sensor breaks on smartcard-login shared PCs), equity, and union consultation.

**What Monitor can support:** admin time on personal laptops only. Patient activity needs the patient administration system or the electronic patient record. Monitor can never measure clinical outcomes.

**Scores:** completeness 4 · measurability 4 · usefulness 5

---

## A10 · Sceptical former BI market analyst, Gartner-style (22 years)

**What a company is:** to a vendor, a buyer that has been sold a "digital twin of the organisation" every five years. To me, organisation, process, systems, cost, outcomes and the change you made.

**My blueprint:**
1. Organisation
2. Processes
3. Systems
4. Cost
5. Outcomes
6. Change initiatives, each with a frozen baseline

The relationship that matters is baseline → intervention → measured delta.

**Page one:**
- **Realised hours back:** baseline process hours − current process hours, for live processes only. Monitor.
- **Cost per unit before and after:** (hours × rate) ÷ units at day 1 versus now. Monitor plus system of record.
- **AI adoption:** weekly AI-tool users ÷ seats. Monitor.
- **Licence waste:** (paid − active seats) × price. Finance plus Monitor.
- **Payback:** investment ÷ monthly realised value. Finance plus the above.

**Verdict:** Keep the day-1 baseline and "Plan and return". Keep the technical → ready → realistic ladder (7,045 → 4,200 → 829 h a week); it is the most honest number in the product. Keep "Where the hours go", "Tools and cost" and "Cost per ticket", but measured before and after. Cut the 11-entity graph and "Company map": "Objective → Intent → … → Guardian" is a vendor architecture drawn as a company model. Cut the "€9.3M" headline: it is built on 4,200 ready hours when your own year-1 figure is 829 hours, or about €1.83M. Cut "Objective alignment"; nobody can falsify 71%. Missing: classifier accuracy against labelled samples, and a frank comparison with task mining and workforce-analytics tools.

**What Monitor can support:** credible hour measurement and before/after deltas. Value needs finance. Monitor can never establish causality on its own.

**Scores:** completeness 3 · measurability 4 · usefulness 4

---

## Group synthesis

**Layers the group agrees on (out of 10):**

| Layer | Named by |
|---|---|
| Organisation, teams and roles | 10 |
| Processes | 10 |
| Systems and applications | 9 |
| Outcomes and KPIs | 8 |
| Cost | 7 |
| Cases or units of work | 4 |
| Activities and time use | 4 |
| Objectives or north star | 3 |
| Customers or service users | 3 |
| Governance and controls | 3 |
| Sites and locations | 2 |
| Metric definitions | 2 |
| Initiatives and change | 2 |

The relationship most of them lean on is process hours → unit of work → cost per unit; it sits behind the 9 who put cost per unit on page one. Only 3 put Objectives first, as Barry does. Most BI leaders build bottom-up from organisation, process and systems.

**Page-one metrics the group agrees on:**

| Metric | Formula | Named by |
|---|---|---|
| Cost per unit | (process hours × loaded rate + allocated licences) ÷ units completed | 9 |
| Effort allocation | hours on process or category ÷ all observed hours, per team of 10 or more | 6 |
| Cycle time | median(case end − case start) | 4 |
| Licence utilisation | seats active in 30 days ÷ paid seats | 4 |
| Rework / first-time-right | items reopened or reversed within N days ÷ items closed | 3 |
| Data coverage and freshness | observed device-days ÷ expected; hours since last event | 3 |

**Biggest disagreements:**
1. **Bottom-up or top-down.** The KPI-tree consultant (A6) and the SaaS lead (A4) want the tree to start from a north star or revenue. The governance lead (A7), the analytics engineer (A2) and the analyst (A10) say to start from what can be measured and owned.
2. **Euros or hours.** The insurer (A1) and the SaaS lead (A4) want euros. Healthcare (A9) refuses cashable euros, and A10 accepts euros only when realised.
3. **"Capacity balance".** Three want it cut as individual measurement. The bank (A5) and healthcare (A9) want overload and after-hours shown, at team level.
4. **Measurability of governance.** The governance lead (A7) scores it at 7; the SaaS lead (A4) scores it at 3 because revenue is absent.

**Barry's Blueprint, top 5:**

| | Item | Count |
|---|---|---|
| Keep | "Where the hours go" | 5 |
| Keep | "Cost per ticket", generalised to cost per unit | 5 |
| Keep | "Tools and cost" | 4 |
| Keep | "What AI can take", the five-way verdict | 3 |
| Keep | "How work flows" | 3 |
| Cut | Agent-runtime entities ("Intent", "Orchestrator", "Memory") and "Company map" as the company model | 6 |
| Cut | The "€9.3M worth a year" headline (vs 829 realistic h/wk ≈ €1.83M) | 4 |
| Cut | "Capacity balance" | 3 |
| Cut | "Forecast accuracy" in step 1 | 3 |
| Cut | "Objective alignment" | 2 |
| Cut | "Agent" person-equals-AI framing | 2 |
| Add | Data quality and confidence ranges (data-quality view, ranges, classifier accuracy, lineage) | 4 |
| Add | Unit of work and volume as a first-class entity | 3 |
| Add | Metric owners and versioned definitions | 3 |
| Add | Sites and the non-laptop workforce | 3 |
| Add | Customer and revenue | 2 |

**What Monitor can produce alone:**
- hours by team, app and category
- switching and focus
- after-hours work and overload bands
- app sequences and re-keying
- AI-tool adoption
- active seats
- coverage and freshness
- realised hour deltas against baseline

**What needs a connector:**
- units and cycle time (ticketing, ERP, CRM)
- loaded cost and paid seats (HR, finance)
- sites and roles (HR)
- objectives (OKR tool)
- revenue (CRM, billing)
- clinical or patient activity

**What metadata can never give:** outcome quality, customer value, causality, whether a decision was right, and any work done away from a laptop.
