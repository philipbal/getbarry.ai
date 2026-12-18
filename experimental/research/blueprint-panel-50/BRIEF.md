# Brief: what is a company blueprint? 50 BI experts

## Context
Barry sells a platform. A laptop sensor (Barry Monitor, inside the Barry app) records work **metadata only**: app and window focus, timing, clicks, app switches. Never content, keystrokes or screenshots. Privacy rules: team-level only, groups of 10 or more, people pseudonymised, nobody scored.

Barry turns this into a **Blueprint** (step 1 of 4: Blueprint → Process Intelligence → RL environments → Agents). Today the Blueprint is:
- an 11-entity "semantic graph of intelligent work": Objective → Intent → Context → Orchestrator → Agent → Skill → Result → Outcome → Feedback → Memory, with Guardian checking;
- nine metrics (objective alignment, context switching, process conformance, capacity balance, AI-ready hours, rework, cost per ticket, forecast accuracy, knowledge coverage);
- BI tabs: where the hours go (app categories), how work flows (process table), focus and meetings, capacity and people, tools and licence cost, what AI can take (a five-way verdict per activity: agent runs it / rules / agent + sign-off / AI assists / keep it human), plan and return, company map, how it's built (eight layers).
All figures are hand-written demo data for "Acme Corp" (412 people, 12,360 h/wk).

### What Barry Monitor actually returns today (the real API, per organisation)
- **Org metrics:** employee count, processed activities, average repetition index, tool concentration, automation score, average focus duration (minutes), average context switches, an activity classification breakdown, trends.
- **Productivity series:** daily or hourly.
- **Employee metrics:** per pseudonymised person (only usable aggregated to teams of 10 or more).
- **Process flows:** detected sequences of app steps, by department.
- **Automation opportunities:** deterministically detected, with evidence.
- **Data quality:** coverage %, freshness, departments with gaps.
- **Raw activity:** app, window, duration, timestamp (metadata).
It does **not** know objectives, revenue, cost, headcount by role, case outcomes or system-of-record states unless a connector (HR, ERP, CRM, ticketing, finance) is added.

## Material (read these files; do not edit any file)
All in `experimental/`:
- `blueprint.html` — the marketing page (read the visible text)
- `blueprint.js` — the model: entities `E`, edges `EDGES`, metrics `M`, `LAYERS`, and the BI tabs
- `data.js` lines 466–530 — the `blueprint` demo data
- `app.js` lines 629–780 — recommendations, posture and roadmap

## Your task
Simulate **ten** real-world BI experts (archetypes given in your prompt). They are senior, opinionated, and disagree with each other where their discipline does. Stay in character, first person, specific. Do not invent real named people; use a role, a sector and years of experience. Simulated personas, not real interviews.

### For each expert (about 250–350 words)
1. **What a company is**, in one sentence from their discipline's point of view.
2. **Their ideal company blueprint:** the 6–10 layers or entities they would model, in order, and the relationships that matter most.
3. **The 5 metrics they would put on page one**, each with a formula and the data source.
4. **Verdict on Barry's current Blueprint:** what to keep, what to cut, what is missing. Quote the exact entity, metric or tab name.
5. **What Barry Monitor metadata can honestly support** for their blueprint, what needs a connector, and what can never come from metadata.
6. **Scores (1–10, whole numbers):** completeness of Barry's model · measurability from Monitor data · usefulness to a leadership team.

### Group synthesis (about 400 words)
- The layers/entities this group agrees on (with how many of the ten named each).
- The page-one metrics this group agrees on (counts), with formulas.
- The biggest disagreements inside the group.
- Barry's Blueprint: top 5 keep / cut / add, with counts.
- What Monitor alone can produce versus what needs connectors.

## Output
Write everything to the output file named in your prompt (markdown). Then reply with only: (a) the agreed layers with counts, (b) the agreed page-one metrics with counts and formulas, (c) keep/cut/add with counts, (d) a table: expert | completeness | measurability | usefulness.
