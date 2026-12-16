# Panel V2, group C: technical AI/ML people

Material read: `nav2.js` (GROUPS and LEARN), `home-v2.html`, `data-collection.html`, `blueprint.html`, `process-intelligence.html`, `rl-environments.html`, `ember.html`. The menu links to `agents.html`, but that page is not in the review set. For the Agents step, the panelists only had the home page's "Step 4 · Agents" tile and the "Approvals built in" table.

---

## 1. Head of AI platform, 2,000-person company

**What Barry is:** "A laptop sensor that estimates which work AI could do, then a vendor-run pipeline that builds, tests and hosts agents for it, plus a per-company model." I could explain it to a colleague, but I couldn't tell them where it sits next to the platform I already run.

**Journey:** Data collection holds up. It's MDM-pushed, team-level, with a 10-person floor, which I can take to my CISO. The story breaks at Blueprint: **"4,200 AI can take · €9.3M a year"**, together with the activity table ("Update ticket status, 42 h a week, Agent runs it"). The page never says how an activity gets classified as "Agent runs it" from app names and timing alone. Is it a model, a rules table, or a consultant? The hourly maths works (about €43/h), but the "AI can take" fraction is the number my CFO will attack, and there's no method behind it. The "Cautious Balanced Bold" toggle suggests the number is a dial setting, not a measurement. Later pages make this worse. The home FAQ says Barry "comes as two products, Barry Monitor and Barry RL", but the menu sells an app, Ember, Shield and MCP. Then Ember says **"custom model trained on your company's data"** without naming a base model, the hosting, or who owns the weights. If I leave, what do I take with me?

**Biggest unanswered question:** What is the architecture? Specifically, which components run in our tenant, which base model Ember uses, and whether we keep the process maps, environments and weights.

**Scores:** Clarity 7 · Credibility 4 · Relevance 7 · **Intent: Maybe**

---

## 2. ML engineer with reinforcement learning experience

**What Barry is:** "An eval harness for business-process agents, which they call RL." Yes, I could explain it, but I'd have to correct the label first.

**Journey:** The first two pages aren't my area, and they read cleanly. RL environments is where it breaks: **"Agents try the work many times in a safe copy, get graded on every try, and improve until they match your team."** Improve how? Nothing describes a policy update, a reward signal, or whether weights change. The headline chart is **"Without your rules 0.52 / With your rules 0.90"**. That's a context ablation, and adding rules to a prompt isn't reinforcement learning. The snippet `verifier: variance <= 2%` is a real programmatic check, and that's the most credible thing on the site. But one verifier on one field isn't a reward function for a multi-step task. **"Passed · 27 of 30 practice tasks checked"**: 27/30 has a 95% interval of roughly 0.74 to 0.97, which straddles the 0.85 pass mark. Then Ember says it "practises in your RL environments". So is RL fine-tuning happening per customer, on a few hundred cases? If it is, I'd like to see the reward design and the overfitting controls. If it isn't, stop calling it RL.

**Biggest unanswered question:** Does any training happen in these environments, and if so, what is the reward, what is the algorithm, and how are the eval tasks held out?

**Scores:** Clarity 6 · Credibility 3 · Relevance 5 · **Intent: No** (Maybe, if there were a technical write-up)

---

## 3. LLM application engineer

**What Barry is:** "A process-mining tool that writes a company knowledge base and puts a chat model on top." I could explain it, though I suspect the model part is mostly retrieval.

**Journey:** Data collection and Blueprint are fine as context. Process Intelligence breaks it: **"Knowledge Base. The rules, written down. Barry drafts the steps, rules and exceptions."** From what? The sensor never sees content, so it can't infer rules like a €250 refund limit from window timing. Those rules have to come from documents people upload, and the FAQ admits this halfway ("Procedures and playbooks you add go into the Knowledge Base"). Then Ember confirms my suspicion. The demo answer "€250… Playbook 131 · Refund handling · Process map" shows citations to source documents, which is RAG. Yet the page says **"custom model trained on your company's data"** and **"As your processes change, Ember updates."** Training a refund limit into the weights is the wrong design, because a policy change would mean retraining. If it's retrieval, say so. That's the good answer. "Connect it to Claude, ChatGPT… over MCP" also confuses things: MCP exposes tools and context, not a model.

**Biggest unanswered question:** Is Ember a fine-tune, a RAG layer over a third-party model, or both? Which base model is it, and what happens when a playbook changes?

**Scores:** Clarity 7 · Credibility 4 · Relevance 6 · **Intent: Maybe**

---

## 4. Data architect

**What Barry is:** "An endpoint agent that emits app-focus events, which they aggregate into team-level process maps." Yes, I could explain it.

**Journey:** It breaks on the first page. The hero says **"Never what they type, see or say,"** and the live sample shows **"Excel · tracker.xlsx"** and **"Slack · #ap-approvals"** in clear. File names and channel names are exactly what people see, and they're often sensitive ("Q3_layoffs.xlsx"). "Window titles, hashed if you choose" means the default is unhashed. That's the opposite of what the hero promises. Hashing also kills the signal that Process Intelligence needs, and the page doesn't admit that trade-off. The bigger gap is browsers. Most of our work is SaaS in Chrome, where the app name is "Chrome". To tell Salesforce from personal browsing you need the URL or domain, which would contradict "Personal apps and browsing" being excluded. Nothing covers the schema, retention, export (can I land the events in our warehouse?), or whether the 10-person floor is enforced on raw data or only in the UI.

**Biggest unanswered question:** What does the event schema look like, how are browser-based apps identified without URLs, and where does the k-anonymity threshold sit: storage, API or UI?

**Scores:** Clarity 7 · Credibility 4 · Relevance 6 · **Intent: Maybe**

---

## 5. MLOps lead

**What Barry is:** "A pipeline from observed work to graded agents to production, with a per-tenant model." Yes, I could explain it.

**Journey:** The earlier pages are fine for me. RL environments breaks on a contradiction: **"Nothing reaches your real systems"** versus **"Forecast first. See what an agent would do in your real systems… Dry runs in your real systems send nothing."** A dry run in SAP needs credentials and either read access or a simulation mode. Which is it? Then the Agents step shows "Live" badges and an approve button on the home page, but no dedicated page I could read. There's nothing on monitoring after go-live, drift when the process changes, rollback, or re-certification. On Ember, **"As your processes change, Ember updates. Every version is kept"** is the right instinct. But who triggers retraining, and what eval gate must a new version pass before agents switch to it? Is the gate the same 30 tasks? A per-tenant model also means per-tenant serving, which is a lot of infrastructure for "from $500 a month".

**Biggest unanswered question:** What's the lifecycle after "passed"? I'm asking about production monitoring, regression evals on each Ember version, rollback, and who owns the on-call.

**Scores:** Clarity 7 · Credibility 4 · Relevance 6 · **Intent: Maybe**

---

## 6. AI researcher, agents and evals

**What Barry is:** "A vendor that builds bespoke agent benchmarks from a company's processes and reports pass rates." I could explain it, but I couldn't vouch for it.

**Journey:** It breaks at RL environments: **"Your team 0.94"**. How is a human team scored on the same grader? On which cases, judged by whom? If the "team" score comes from historical outcomes, those outcomes are the labels the agent is graded against, so the team should score near 1.0 by construction. **"27 of 30"** is far too small to certify anything. Then Ember makes it much worse. It's **"trained on your process maps, approved knowledge and RL results"** and reports **"0.90 test lab score"**. If the model trains on RL results and is then scored in the same environments, that's train/test leakage. The numbers are also identical on both pages: 0.52 / 0.90 / 0.94 for "invoice reconciliation with your rules" and for "Ember with your context". That reads as one demo number reused, and readers will notice. "+38 pts" is an absolute difference with no variance and no baseline model named.

**Biggest unanswered question:** How are tasks split between training and evaluation, how is the human baseline measured, and what's the sample size and variance behind a "pass"?

**Scores:** Clarity 6 · Credibility 3 · Relevance 5 · **Intent: No**

---

## 7. Solutions architect at a systems integrator

**What Barry is:** "A discovery sensor plus an agent factory, with a partner programme I could resell." Yes, I could explain it to my practice lead.

**Journey:** It breaks at Data collection on **"No integration project."** That's true for the sensor, but the rest of the chain clearly needs one. RL environments promises **"SAP, Zendesk, Outlook and the rest, rebuilt for practice"**, built from "past cases". Past cases mean invoice PDFs, PO data and ticket bodies, so somebody has to extract them from ERP and CRM. That's an integration project, and probably my billable one. I'd rather the site said so than have my client hear "no integration" and then get my SOW. Citrix and VDI estates also aren't mentioned. A laptop sensor sees "Citrix Workspace" and nothing more. The home page FAQ's "two products, Barry Monitor and Barry RL" doesn't match the Platform menu, which will confuse procurement.

**Biggest unanswered question:** What's the real delivery effort from approved process map to a live agent? Who builds the look-alike apps, how long does one environment take, and what's the partner's role?

**Scores:** Clarity 7 · Credibility 5 · Relevance 8 · **Intent: Yes** (as a partner, not a buyer)

---

## 8. Staff engineer building internal agents

**What Barry is:** "Task discovery plus simulated sandboxes to test agents, with MCP access to the company map." I could explain it, and the MCP part is what I'd actually want.

**Journey:** Discovery is plausible, if fuzzy. It breaks at RL environments on **"Look-alike apps. Your tools, safely copied."** I've built sandboxes for two internal agents. A faithful SAP simulator, with its validation rules, partial postings and lock behaviour, is a multi-month project, and a toy one gives you sim-to-real gaps that make the 0.90 meaningless. The snippet `sims.sap.po(invoice.number)` looks like a mock returning a record, which is fine for a smoke test and not proof the agent will survive real SAP. I'd want to know how fidelity is measured. "Approvals in Slack, not SAP" was a nice catch upstream, but it means the sim also has to model Slack approvals. The home page says **"Barry builds and runs them"** and also "Connect your own…over MCP". As a builder I care about the second, but the RL page only gives it one line.

**Biggest unanswered question:** How faithful are the simulated apps, how is that fidelity measured against production, and can I run my own agent in them through an API, not only MCP?

**Scores:** Clarity 7 · Credibility 4 · Relevance 7 · **Intent: Maybe**

---

## 9. Data scientist who has used process mining (Celonis)

**What Barry is:** "Task mining from desktop metadata, sold as process mining." I could explain it, and I'd explain that distinction first.

**Journey:** It breaks at Process Intelligence on **"Barry joins app and window events into cases by their order and timing, then groups similar cases into a process."** Process mining needs a case ID. Celonis gets it from the ERP event log: the invoice number links "receive", "match" and "approve". Desktop events have no case ID. If an AP clerk works ten invoices interleaved with Slack, order and timing can't tell which SAP window belongs to which invoice, especially with titles hashed. So **"1,284 runs"** and **"Match to purchase order 1,102 runs · 2.1 min"** are claims I'd need validated. Activity labels like **"Chase supplier by email"** require knowing what the email was about, which the sensor says it never sees. Task-mining vendors use OCR and screenshots for exactly this reason. The "written down vs what really happens" panel is the right idea and nicely presented, but my experience is that conformance checking without system logs produces confident-looking noise. The page should also say whether it joins ERP logs where they exist.

**Biggest unanswered question:** How do you correlate events into cases without a case ID, how accurate is it against a ground-truth system log, and can you ingest SAP or Celonis event logs alongside?

**Scores:** Clarity 7 · Credibility 3 · Relevance 6 · **Intent: Maybe** (I'd take a meeting to test it, sceptically)

---

## 10. Agent/prompt engineer at an AI-first startup

**What Barry is:** "Enterprise AI-adoption tooling with its own model and an MCP server." I could explain it, but it isn't for us.

**Journey:** Data collection, Blueprint and Process Intelligence are aimed at a 400-laptop finance department, not a 40-person team living in Cursor and Claude. That's a wrong-audience problem, not a broken story. The RL page's task snippet and verifier were the first thing that interested me. Ember is where it breaks: **"Full intelligence across the board."** That's a meaningless phrase, and it sits on the page that most needs specifics. "Barry Ember ember-1.1" appears in a model menu next to "Claude Opus 5.5" and "GPT-5.5", which invites a comparison, but there's no context window, no benchmark against those models, no latency or price, and no base model. "Keeps learning" with a "1.1 · Dec" changelog ("New: refund limits") reads like knowledge-base updates, not model releases. If Ember is a well-curated context layer, I'd use it through MCP over my own model, and the site should sell that honestly.

**Biggest unanswered question:** On a task I care about, how does Ember compare with Claude Opus 5.5 given the same retrieved context? If it doesn't win, why would I pick it in the model menu?

**Scores:** Clarity 7 · Credibility 3 · Relevance 3 · **Intent: No**

---

## Group synthesis

**Where the story fails, ranked by how many of the ten hit it (including later breaks, not just first ones):**

1. **Ember is never defined technically.** Page: ember.html. Quotes: "custom model trained on your company's data", "Full intelligence across the board". Hit by **9 of 10**. No base model, no fine-tune vs RAG, and the €250 answer with citations looks like retrieval. *Fix:* say plainly what Ember is (base model, what is trained, what is retrieved) and remove "full intelligence".
2. **"RL" is really evaluation, and the grader's ground truth is unexplained.** Page: rl-environments.html. Quotes: "improve until they match your team", "Without your rules 0.52 / With your rules 0.90". Hit by **8 of 10**. *Fix:* say whether anything is trained. If not, call it testing. Explain where "your team's results" come from.
3. **Eval numbers don't stand up.** Pages: rl-environments.html and ember.html. Quotes: "27 of 30 practice tasks", "Your team 0.94", the same 0.52/0.90/0.94 on both pages, "trained on… RL results" plus "0.90 test lab score". Hit by **7 of 10**. *Fix:* use different demo numbers per chart, show task counts and held-out splits, and state that Ember is never scored on tasks it trained on.
4. **Process maps from metadata alone.** Page: process-intelligence.html. Quotes: "joins app and window events into cases by their order and timing", "Chase supplier by email", "Barry drafts the steps, rules and exceptions". Hit by **7 of 10**. *Fix:* explain how cases are correlated, give an accuracy figure against system logs, and say rules come from uploaded documents.
5. **Look-alike apps and "past cases" hide real data and integration work.** Pages: rl-environments.html and data-collection.html. Quotes: "SAP, Zendesk, Outlook and the rest, rebuilt for practice", "No integration project", "Dry runs in your real systems send nothing". Hit by **6 of 10**. *Fix:* state what case data must be shared, who builds the environments, how long that takes, and how dry runs connect.
6. **Privacy claims conflict with the visuals.** Pages: home-v2.html and data-collection.html. Quotes: "Never what they type, see or say" next to "Excel · tracker.xlsx" and "#ap-approvals"; Shield's "customer data pasted" next to "Never what people type". Hit by **5 of 10**. *Fix:* make hashed titles the default in the sample, and explain how Shield detects pasting without reading content.
7. **No method behind the Blueprint numbers.** Page: blueprint.html. Quotes: "4,200 AI can take · €9.3M a year", "Agent runs it". Hit by **5 of 10**. *Fix:* add one line on how each activity is classified, and say the posture toggle changes the assumptions, not the data.
8. **Agents step has no substance, and the product names disagree.** Agents appear only as a home tile; the home FAQ says "two products, Barry Monitor and Barry RL"; Blueprint is labelled "Step 1 · Barry Monitor". Hit by **4 of 10**. *Fix:* cover monitoring, rollback and re-certification after go-live, and use one naming scheme everywhere.
9. **Browser and VDI work is invisible to an app-name sensor.** Page: data-collection.html. Hit by **3 of 10**. *Fix:* say how web apps and Citrix sessions are identified.

**The step that loses the most people:** RL environments. It's the first break for 4 of 10 (personas 2, 5, 6 and 8), and the rest hit it later. Ember is close behind: almost everyone who got that far broke there.

**What works and shouldn't change:**
- The plain, short copy. Every panelist could state what Barry does in one sentence (clarity 6 or 7 across the board).
- The "Written down vs what really happens" panel, with "+3 steps nobody wrote down".
- The five-way disposition table, including "Keep it human".
- The approvals table (agent alone vs asks a person).
- The practice-task snippet with a real `verifier:` line. Technical readers trusted that more than any chart.
- The explicit "never" list, the 10-person minimum per view, the works-council gate, staying model-agnostic, and MCP.
- The 30-day baseline for measuring hours saved.

The fixes are about adding precision to the technical claims, not changing the flow.
