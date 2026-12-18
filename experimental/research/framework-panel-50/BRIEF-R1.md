# Round 1 brief: how should Barry evaluate a company and classify its work?

## Why this exists
Barry's Blueprint (step 1 of Blueprint → Process Intelligence → Simulation → Agents) currently mirrors Skan AI's Blueprint almost point for point: Skan's "Nature of Work" five categories (Execution, Comprehension, Creation, Decision, Communication), its six end states (fully agentic, rule-based automation, AI-led with human in the loop, human-led with AI assistance, fully human, process collapse), its three AI postures (Conservative, Moderate, Aggressive) and its four phases (Quick wins, Core automation, Complex workflows, Enterprise transformation). Barry needs **its own framework**, grounded in public theory and best practice, that is better for the buyer.

A previous panel of 50 BI experts agreed (see `../blueprint-panel-50/SUMMARY.md`): a company turns **demand** into **outcomes** by moving **units of work** through **processes**, done by **roles** (people and agents) in **systems**, at a **cost**, under **rules**, towards **objectives**, and it must know **how sure** it is of each. They wanted cost per unit, quality, cycle time and confidence on every figure, and rejected "hours × rate = cash".

## Barry's constraints (non-negotiable)
- **Data:** Barry Monitor records metadata only (app and window focus, timing, clicks, app switches; never content, keystrokes or screenshots). Real API today: org metrics (repetition index, tool concentration, automation score, focus duration, context switches, activity classification), process flows, automation opportunities, data quality. Connectors add HR (roles, rates), ticketing/ERP/CRM (units of work, outcomes), finance (spend), calendar.
- **Privacy:** team-level only, groups of 10 or more, pseudonymised, nobody scored or ranked. Names only through a DPO-approved, logged reveal.
- **Barry's edge:** agents practise in a **Simulation** (RL environment) built from observed work and are graded against the team before going live. Barry can therefore **prove** a verdict, not just classify it. The Blueprint is also given to any agent (Claude, ChatGPT, own agents) over MCP.
- **Originality:** do not reuse Skan's names or structure above. Build from public theory and say which.

## Your task
Simulate **ten** senior business analysts (archetypes in your prompt). They know the theory and have done the work. They argue, cite, and disagree where their schools do. First person, specific. Simulated personas, not real people. Run it as a **discussion**: each analyst states a position, then the group debates the contested points, then votes.

Theory and practice to draw on where relevant (not a checklist): Porter value chain; business model canvas; McKinsey 7S; balanced scorecard and OKRs; theory of constraints; BIZBOK capability maps and value streams; APQC Process Classification Framework; SIPOC; BPMN; Lean value-stream mapping and the 8 wastes; Six Sigma; process mining (van der Aalst) and object-centric process mining; queueing theory and Little's law; O*NET generalised work activities; task-based automation exposure (Autor, Levy and Murnane; Acemoglu and Restrepo; Eloundou et al. 2023); Cynefin; Simon's programmed vs non-programmed decisions; Galbraith's information-processing view; sociotechnical systems; Mintzberg's coordination mechanisms; transaction-cost economics; time-driven activity-based costing (Kaplan and Anderson); cost-to-serve; driver trees; benefits realisation management; levels of automation (Sheridan and Verplanck; Parasuraman, Sheridan and Wickens); human-in-the-loop design; RACI and decision rights; COSO internal control; EU AI Act risk tiers; ISO/IEC 42001; NIST AI RMF.

## Each analyst (about 250–350 words)
1. Their school and the 2–3 theories they lean on.
2. **How to evaluate a company:** the method, as ordered steps, and what evidence each step needs.
3. **How to classify work:** the dimensions they would use (not Skan's five categories), with each dimension's levels and how Monitor metadata (+ connectors) would measure it.
4. **End states / autonomy model:** how to decide who or what should do each piece of work, and what evidence moves it from one level to the next.
5. **The 3 metrics** that tell you most about how a company works, with formulas.
6. One thing they believe that others in the group will dispute.

## Group discussion and consensus (about 600 words)
- The 3–5 contested questions, the arguments on each side, and the vote (x of 10).
- **Consensus framework from this group:** (a) evaluation method in steps; (b) work-classification dimensions with levels; (c) autonomy model with promotion evidence; (d) page-one metrics with formulas; (e) names for each part that are plain English and not Skan's.
- What this group would reject outright.

## Output
Write everything to the file named in your prompt (markdown). Do not edit any other file. Then reply with only the group's consensus framework (a)–(e), the votes on contested questions, and what it rejects, in under 500 words.
