# Group E · People analytics, workforce planning and AI transformation

Simulated personas, not real interviews. Each is an archetype with a role, sector and years of experience. They reviewed `blueprint.html`, `blueprint.js` (entities `E`, `EDGES`, metrics `M`, `LAYERS`, BI tabs), the `blueprint` demo data in `data.js` and the recommendations, posture and roadmap in `app.js`, plus what the Barry Monitor API actually returns.

---

## 1. People-analytics lead, collaboration and organisational network analysis (14 years, global pharma)

**What a company is:** a network of people passing information and decisions to each other; the org chart is the formal skeleton, the network is how work actually moves.

**My blueprint, in order:** (1) Objectives; (2) Org units and roles; (3) Collaboration ties between teams (who works with whom, how often, through which channel); (4) Activities; (5) Processes and hand-offs; (6) Load and focus; (7) Outcomes. The relationships that matter: team-to-team ties → hand-offs → cycle time. Bottlenecks are people-shaped before they are system-shaped.

**Page one:**
- Collaboration hours per person = (meeting + email + chat hours) ÷ people. M365/Slack metadata; Monitor gives the app-time half.
- Focus time = active time in uninterrupted blocks ≥ 25 min ÷ active time. Monitor.
- Silo index = cross-team ties ÷ all ties, per team. Calendar and mail metadata connector.
- Hand-offs per case. Monitor + ticketing case ids.
- After-hours collaboration share. Monitor + calendar.

**Verdict:** Keep "Focus and meetings", "Context switching", the hand-offs column in "How work flows" and the k ≥ 10 rule. The "Company map" is a map of Barry's ontology, not of the company: no edge connects one team to another. Cut the "Agent" definition "A person today, an AI agent tomorrow"; it tells 412 people they are a placeholder. Missing: a Relationship or Tie entity. "Orchestrator" assumes a planner; in reality coordination is distributed across people.

**What Monitor supports:** time in Outlook, Teams and Slack, switching, focus blocks and after-hours share are honest metadata. Who talks to whom needs a Microsoft Graph or Slack metadata connector, aggregated to team-to-team edges with k ≥ 10 at both ends. Advice quality, trust and influence never come from metadata.

**Scores:** completeness 5 · measurability 5 · usefulness 6

---

## 2. Strategic workforce planner (16 years, telecoms and utilities)

**What a company is:** a portfolio of capabilities that has to be supplied in the right number, mix, cost and place to deliver a three-year strategy.

**My blueprint:** (1) Objectives and strategy; (2) Demand drivers: volumes and units of work, with forecasts; (3) Tasks and activities; (4) Human skills; (5) Roles and job families; (6) Supply: headcount, FTE, attrition, mobility; (7) Cost; (8) Scenarios and actions: build, buy, borrow, bot. The relationship that matters is volume × hours per unit → FTE demand, set against attrition-adjusted supply.

**Page one:**
- FTE demand = Σ(forecast volume × hours per unit) ÷ productive hours per FTE. Monitor hours + ticketing/ERP volumes + forecast.
- Supply gap = FTE demand − projected FTE supply, per job family, 12 and 36 months. HRIS.
- Attrition rate = leavers in 12 months ÷ average headcount. HRIS.
- Cost per unit = process hours × loaded cost ÷ units. Monitor + finance.
- Redeployment rate = freed hours reassigned to named work ÷ freed hours. Plan tracking.

**Verdict:** Keep "Plan and return", "Where freed hours go" and its note that unassigned hours disappear, and the "From potential to realistic" ladder. Cut "€9.3M worth a year" as the headline: 4,200 h × €48 × 46 is capacity, not cash, unless I stop hiring or exit roles, and the realistic year-1 figure is 829 h. Missing: roles and job families (Workday is connected, yet no role layer appears), human skills (your "Skill" is a machine capability), demand forecasts and multi-year scenarios.

**What Monitor supports:** hours per process and per activity, the best time-use input I have ever had. Volumes, roles, cost and attrition need HRIS, ERP and ticketing connectors. Future demand and strategic choices never come from metadata.

**Scores:** completeness 5 · measurability 4 · usefulness 7

---

## 3. Works-council and employee-privacy advocate, Germany (20 years, automotive supplier, now adviser to a group works council)

**What a company is:** a community of employees and an employer, bound by employment contracts, co-determination and the works agreements that say what technology may do to people.

**My blueprint:** (1) Purpose and legal basis (GDPR Art. 6 and 88, BDSG); (2) Data inventory: every field collected; (3) Works agreement terms; (4) Org units of 10 or more; (5) Work patterns at team level; (6) Workload and working time; (7) Access roles and the reveal log; (8) Employee voice and objections. The relationship that matters: purpose → permitted fields → permitted aggregation → permitted viewers.

**Page one:**
- Suppression compliance = cells shown with n < 10 ÷ cells shown (target 0). Barry's own render log.
- Reveal requests: requested, DPO-approved, logged (logged ÷ approved = 100%). DPO log.
- Field deviation = fields collected not listed in the agreement (target 0). Monitor schema vs. agreement.
- Retention compliance = records past deletion date ÷ records. Barry storage.
- After-hours share by team, read against rest-period rules (ArbZG). Monitor.

**Verdict:** Keep pseudonymisation, "Never by person", groups under 10 merged, "Known sources of error". Cut the "People by active hours a week" histogram: it is a distribution of individuals. Cut "Capacity balance" as defined: "Active hours per pseudonymised person" is individual performance data even if displayed by team. Cut "Who did this last time · super-user runs, pseudonymised": identifying super users is singling out. Missing: a governance layer for Barry itself, and a channel for employee objections. "Guardian" polices agents, not the monitoring.

**What Monitor supports:** team-level time, switching and after-hours, honestly. Window titles in "Raw activity" are content: subjects, file names, customer names. Under §87(1) no. 6 BetrVG, co-determination applies because the system is objectively capable of monitoring behaviour, whatever the intent. Under §80(3) the council may bring in an AI expert. Consent of individuals is never a valid basis in an employment relationship.

**Scores:** completeness 4 · measurability 6 · usefulness 4

---

## 4. Chief AI officer at a European retail bank (12 years in data and AI, 5 as CAIO)

**What a company is:** a regulated balance sheet that turns risk-controlled decisions into customer outcomes; AI is a new class of decision-maker that must be inventoried, validated and owned like any model.

**My blueprint:** (1) Objectives; (2) Value streams and processes; (3) Decisions, each with a risk tier; (4) AI use cases; (5) Models and agents inventory, with owners; (6) Controls: four-eyes, human oversight, limits; (7) Data lineage to systems of record; (8) Outcomes, losses and incidents; (9) Realised value. The relationship that matters: decision → risk tier → required control → who is accountable.

**Page one:**
- Realised value = benefit booked by finance ÷ benefit in the business case. Finance connector.
- Cost per unit, e.g. per mortgage application or per KYC review. Monitor + core banking.
- Human override rate = AI outputs changed or rejected ÷ AI outputs reviewed. Agent action log.
- AI-attributable incidents and operational losses, count and €. Op-risk register.
- Validation coverage = AI use cases in production with completed model-risk validation ÷ in production. Model inventory.

**Verdict:** Keep "What AI can take" with its five-way verdict and the posture selector; "Approve refunds above €250 · Keep it human" is the right instinct. Keep "Guardian" and "Forecast accuracy". Cut "€9.3M worth a year": in a bank freed capacity is not P&L until headcount or hiring plans move. Missing: a Decision entity with a risk tier, regulatory obligations (DORA, EBA outsourcing, AI Act Annex III for creditworthiness, with a FRIA), and data lineage. "Intent" is a nice idea, but my regulator asks for decisions and controls, not intents.

**What Monitor supports:** time on processes and the Excel workarounds around the core system, which is exactly where operational risk hides. Decisions, outcomes, losses and model validation need connectors and registers. Whether a decision was right never comes from metadata.

**Scores:** completeness 6 · measurability 3 · usefulness 7

---

## 5. AI governance and EU AI Act lead (9 years, previously privacy counsel, insurance group)

**What a company is:** a deployer, and sometimes a provider, of AI systems, each with an intended purpose, a risk class, obligations and one accountable owner.

**My blueprint:** (1) AI system inventory, including sanctioned and shadow tools; (2) Intended purpose and risk class (prohibited, Annex III high-risk, transparency, minimal); (3) Use cases mapped to processes; (4) Decisions affected; (5) Affected persons, workers included; (6) Controls: risk management, human oversight (Art. 14), deployer duties (Art. 26); (7) Logs, monitoring and incidents; (8) AI literacy (Art. 4).

**Page one:**
- Inventory coverage = AI systems with owner and risk class ÷ AI systems detected. Shield + register.
- High-risk documentation completeness = high-risk systems with complete file (and FRIA where required) ÷ high-risk systems.
- Human-oversight coverage = high-risk decisions with a qualified reviewer ÷ high-risk decisions. Action log.
- AI literacy = staff trained ÷ staff using AI weekly. LMS + Monitor.
- Shadow AI share = time in unsanctioned AI tools ÷ all AI tool time. Monitor.

**Verdict:** Keep the team-level, no-scoring design, "Guardian", Barry Shield and the "AI tools" category in "Where the hours go"; shadow AI is measurable today. Removing "Agents staying within limits" from step 1 was a mistake: oversight belongs on page one from day one. Cut "Capacity balance" and the person histogram: Annex III point 4(b) lists AI that monitors and evaluates the performance and behaviour of workers as high-risk, and per-person active hours with a "healthy" label drifts toward it. Missing: a risk class on every "What AI can take" verdict, and Barry's own classification. Art. 26(7) requires informing workers' representatives before deploying high-risk AI at work.

**What Monitor supports:** AI-tool usage, shadow AI, adoption by team. Risk class, purpose and oversight need registers and the agent log. Whether a system is lawful never comes from metadata.

**Scores:** completeness 5 · measurability 4 · usefulness 6

---

## 6. HR business partner for a 300-person contact centre (11 years, utilities and outsourced service)

**What a company is:** for my floor, a promise to customers kept by people on shifts, and it breaks first where tenure is shortest.

**My blueprint:** (1) Customer demand by channel and interval; (2) Queues and routing; (3) Advisers by team and tenure band; (4) Schedules, occupancy and load; (5) Handling activities, including after-call work; (6) Skills and coaching; (7) Quality and customer outcomes; (8) People outcomes: attrition, absence, eNPS. The relationship that matters: tenure → proficiency → first-contact resolution → repeat demand → load → attrition. It is a loop.

**Page one:**
- Cost per resolved contact = (handling hours × loaded cost) ÷ contacts resolved. Monitor + ticketing.
- First-contact resolution = 1 − contacts with a repeat within 7 days ÷ contacts. Ticketing.
- Occupancy = handling time ÷ logged-in available time. WFM/telephony.
- Time to proficiency = weeks until a new hire reaches team-median resolution rate. Ticketing + HRIS, tenure cohorts of 10 or more.
- 90-day attrition = leavers within 90 days of start ÷ starters. HRIS.

**Verdict:** Keep "Cost per ticket", "Rework rate" (my reopen rate), "Attrition by team" and "Where freed hours go". Customer Service at 24% attrition is the real story, and it sits on a separate tab from the €9.3M. Cut "Capacity balance": a 30–40 h "healthy band" means nothing for rostered staff. Cut "Context switching" as a fault for my team: switching between Zendesk, Salesforce and Outlook is the job until the systems are joined. Missing: tenure, schedules, telephony and a quarterly eNPS pulse. A 2023 field study of about 5,000 support agents found AI help raised resolutions per hour by 14%, and most for novices. That is a proficiency effect, so tenure belongs in the model.

**What Monitor supports:** after-call work in apps, tool-switching per contact, softphone focus time. Talk time, queues and outcomes need ACD/WFM and ticketing. Empathy and call quality never come from metadata.

**Scores:** completeness 6 · measurability 5 · usefulness 7

---

## 7. Employee-experience and wellbeing researcher (15 years, organisational psychology, focus time and burnout)

**What a company is:** a system of job demands and job resources; sustained demand without recovery turns into exhaustion, then absence, then exits.

**My blueprint (job demands-resources):** (1) Teams of 10 or more; (2) Job demands: workload, fragmentation, meetings; (3) Job resources: autonomy, uninterrupted time, support; (4) Recovery: evenings, weekends, leave taken; (5) Experience, measured by survey; (6) Health outcomes: absence, exits; (7) Performance outcomes. The relationship that matters: demands × lack of recovery → exhaustion, buffered by resources.

**Page one:**
- Deep-focus share = active time in blocks ≥ 60 min ÷ active time. Monitor. The 25-minute threshold in "Focus and meetings" is too short for deep work.
- After-hours and weekend share = activity outside agreed hours ÷ all activity, per team. Monitor.
- Meeting hours per person per week. Monitor + calendar.
- Exhaustion index = team mean on a short validated burnout scale, quarterly. Survey.
- Sickness absence rate = days absent ÷ scheduled days. HRIS.

**Verdict:** Keep the team-level-only rule, and keep "Focus and meetings", "After hours" and "Context switching" as team-level demand indicators. Cut "Capacity balance": "healthy band, 30 to 40 hours" is a normative claim with no evidence behind it; laptop-active hours are not working hours, let alone strain. Cut the "People by active hours a week" histogram for the same reason. Missing: any experience or resources layer. The model has "Feedback" from shadow runs, but no feedback from people. Finance's 38% focus beside 11% after-hours tells you nothing until you ask how people feel.

**What Monitor supports:** fragmentation, focus blocks, after-hours and meeting load, all honest at team level, and better than self-report for timing. Absence needs HRIS. Exhaustion, autonomy and support never come from metadata; anything that claims otherwise is guessing.

**Scores:** completeness 5 · measurability 6 · usefulness 6

---

## 8. Change-management lead for AI rollouts (13 years, consulting, then in-house at an insurer)

**What a company is:** a set of habits owned by people; a blueprint is worth nothing until the people in it change how they work and choose to keep doing so.

**My blueprint:** (1) Objectives and the case for change; (2) Impacted groups by team and role, with sponsors and managers; (3) Change impact per activity: what changes, how much; (4) Readiness: awareness, desire, knowledge, ability; (5) Adoption: usage and proficiency; (6) Benefits realised; (7) Reinforcement and feedback loops.

**Page one:**
- Active adoption = weekly users of sanctioned AI tools ÷ licensed users, per team. Monitor + licences.
- Depth of use = AI-assisted time on target activities ÷ time on those activities. Monitor.
- Readiness index = team mean of a four-item pulse (ADKAR-style). Survey.
- Time to proficiency = weeks from go-live to stable use and stable cycle time. Monitor + ticketing.
- Hours redeployed = freed hours in named new work ÷ freed hours planned. Plan tracking with team leads.

**Verdict:** Keep "weekly AI users" in "AI-ready hours and AI use by team" and "Where freed hours go"; the line "Hours that aren't given a new job tend to disappear" is the truest sentence on the page. Keep the posture selector: cautious, balanced, bold is a real leadership conversation. Cut the "Agent" framing "A person today, an AI agent tomorrow" and soften "What AI can take": both kill desire before awareness has started. Missing: impacted groups, sponsors, a change-impact rating per activity and a readiness pulse. The "Plan and return" phases list processes, not people.

**What Monitor supports:** adoption and depth by team, before and after go-live, which is better evidence than licence counts. Readiness needs a pulse survey. Whether people believe in the change never comes from metadata.

**Scores:** completeness 4 · measurability 6 · usefulness 7

---

## 9. Labour economist, task-based automation exposure (18 years, academic and public-policy research)

**What a company is:** a bundle of tasks assigned to occupations at a wage, with technology shifting the line between labour and capital one task at a time, displacing some tasks and creating new ones.

**My blueprint:** (1) Occupations and roles; (2) Task inventory; (3) Task attributes: routine vs. non-routine, cognitive vs. interpersonal, AI exposure; (4) Time allocation per task; (5) Technology in use and its complementarity; (6) Wages and labour cost; (7) Output; (8) Reallocation: new tasks created. The relationship that matters is displacement versus reinstatement.

**Page one:**
- Exposure-weighted hours = Σ(hours on task × exposure score) ÷ total hours. Monitor time + task exposure rubric.
- Augmentation share = exposed hours rated "AI assists" or "agent + sign-off" ÷ exposed hours.
- Output per hour = units ÷ hours, per process. Monitor + systems of record.
- Labour cost per unit = process hours × wage by role ÷ units. Monitor + HRIS.
- Reinstatement rate = hours in new tasks ÷ hours displaced. Re-observation.

**Verdict:** Keep the "From potential to realistic" ladder (7,045 technical → 4,200 ready → 829 realistic): it is the most honest chart in the product. Keep the five kinds of work, though they should map to the routine/non-routine literature. Cut "€9.3M worth a year" built on the 4,200: the published exposure studies measure technical feasibility, not adoption, and your own ladder says year one is about a fifth of that. "AI-ready hours" at 34% has the same problem. Missing: occupations and wages by role. A uniform €48 erases exactly the distributional question: whose tasks move?

**What Monitor supports:** time-use by app and activity, far better than surveys. But an app is not a task: Excel time can be reconciliation or modelling. Task labels need a classifier plus validation. Wages and output need connectors. Wider labour-market effects never come from one firm's metadata.

**Scores:** completeness 5 · measurability 5 · usefulness 6

---

## 10. Sceptic: productivity monitoring destroys trust (22 years, former HR director in professional services, now researcher on workplace surveillance)

**What a company is:** a web of trust and discretionary effort; the most valuable work is what people choose to give, and no sensor can see it.

**My blueprint:** (1) Purpose; (2) Trust and voice; (3) Teams; (4) Outcomes customers and owners care about; (5) Processes, last; (6) Governance: who may see what, and who decided. The relationship that matters: trust → discretionary effort → outcomes. Monitoring cuts the first link.

**Page one:**
- Trust in data use = share agreeing "I trust how my work data is used". Survey.
- Voluntary attrition, especially regretted leavers. HRIS.
- Team outcome KPI: one customer or quality measure each team chooses. Systems of record.
- Opt-out and objection rate = formal objections or opt-out requests ÷ people covered. Works council or DPO log.
- Staff-led improvements adopted = improvements proposed by staff and implemented, per quarter. Improvement log.

**Verdict:** Keep the boundaries: metadata only, team-level only, "Does it rate people? No", "Known sources of error". Cut "Context switching" and "Capacity balance" from page one: they are productivity monitoring in a new coat, and the moment a manager sees switches per hour it becomes a target. Cut the "Company map" ontology, which leadership will not read. The "Agent" line "A person today, an AI agent tomorrow" will be in a union newsletter within a week. Missing: a published rule on who may see what, employees seeing their own team's data first, and a trust measure Barry is accountable to.

**What Monitor supports:** honestly, where time goes at team level and the Excel workarounds, which are useful for fixing systems. Everything I care about (trust, effort, judgement) needs surveys or never comes from metadata. A sensor on every laptop is a signal in itself, whatever its privacy settings.

**Scores:** completeness 3 · measurability 3 · usefulness 4

---

## Group synthesis

**Layers this group agrees on (named by n of 10):**
- Org units, roles and teams of 10 or more: 9
- Activities and tasks (time allocation): 6
- Outcomes and KPIs (business, customer, people): 7
- Objectives and strategy: 5
- Processes and hand-offs: 5
- Employee voice and experience (survey): 5
- Load, wellbeing and recovery: 4
- Governance, controls and legal basis: 4
- Cost and value: 4
- Also named: human skills 3, AI system inventory 3, decisions with a risk tier 2, adoption and literacy 2, collaboration network 1.

**Page-one metrics with agreement:**
- Cost per unit = process hours × loaded cost ÷ units: 4 (planner, CAIO, HRBP, economist)
- Redeployment of freed hours = freed hours in named new work ÷ freed hours: 3 (planner, change, economist as reinstatement)
- Attrition = leavers in 12 months (or within 90 days) ÷ headcount (or starters): 3
- After-hours share = activity outside agreed hours ÷ all activity, by team: 3
- Survey-based experience index (exhaustion, readiness, trust): 3
- Focus time (blocks ≥ 25 or ≥ 60 min ÷ active time): 2; meeting and collaboration hours per person: 2; human-override or oversight coverage: 2; time to proficiency: 2; AI tool use (adoption or shadow-AI share): 2

**Biggest disagreements:**
- Focus and switching: the ONA lead and wellbeing researcher want them on page one; the HRBP says switching is the job in a contact centre; the sceptic says any such metric becomes a target.
- Value: the planner and CAIO want booked or realised value; the economist wants exposure and reinstatement; the change lead wants adoption first.
- Granularity: the works council, AI Act lead and sceptic want per-person computation gone even when display is team-level. The planner and HRBP want role and tenure cuts, which means smaller cells.
- Survey data: five want it inside the blueprint; the CAIO and planner treat it as outside scope.

**Barry's Blueprint, with counts:**
- **Keep:** team-level, metadata-only, no-scoring stance (5); "Plan and return" / "Where freed hours go" (3); "Guardian" (2); "Focus and meetings" and "Context switching" (2, against 2 who cut switching); "From potential to realistic" ladder (2) and "What AI can take" verdict with posture (2).
- **Cut:** "Capacity balance" and its 30–40 h "healthy band" (5); "€9.3M worth a year" as hours × €48 × 46 (3); "People by active hours a week" histogram (3); "Agent: a person today, an AI agent tomorrow" (3); "Context switching" as a page-one metric (2).
- **Add:** employee voice and experience layer (5); roles, tenure and human skills (3); governance of Barry itself (legal basis, works agreement, AI Act class, reveal log) (3); decision entity with risk tier (2); realised rather than modelled value (2).

**Monitor alone versus connectors:** Monitor alone can honestly produce time by app and activity, focus blocks, switching, after-hours share, meeting time on the laptop, AI-tool adoption and shadow AI, process step sequences and workarounds, all at team level. Connectors are needed for roles, tenure, wages, attrition and absence (HRIS); volumes, outcomes, reopen rates and FCR (ticketing, ERP, CRM); collaboration ties and off-laptop meetings (calendar, mail, chat metadata); and realised value (finance). Never from metadata: trust, exhaustion, readiness, decision quality, lawfulness and future demand. Window titles in "Raw activity" are the boundary case: the works-council advocate treats them as content (subjects, file and customer names).

**Scores (1–10):**

| Expert | Completeness | Measurability | Usefulness |
|---|---|---|---|
| 1. People-analytics lead (ONA) | 5 | 5 | 6 |
| 2. Strategic workforce planner | 5 | 4 | 7 |
| 3. Works-council / privacy advocate, Germany | 4 | 6 | 4 |
| 4. Chief AI officer, bank | 6 | 3 | 7 |
| 5. AI governance and EU AI Act lead | 5 | 4 | 6 |
| 6. HRBP, 300-person contact centre | 6 | 5 | 7 |
| 7. EX and wellbeing researcher | 5 | 6 | 6 |
| 8. Change-management lead, AI rollouts | 4 | 6 | 7 |
| 9. Labour economist, task automation | 5 | 5 | 6 |
| 10. Sceptic on productivity monitoring | 3 | 3 | 4 |
| **Mean** | **4.8** | **4.7** | **6.0** |
