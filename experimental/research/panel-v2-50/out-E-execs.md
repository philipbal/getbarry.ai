# Panel V2 · Group E · Executives and buyers

Material read: `nav2.js`, `home-v2.html`, `data-collection.html`, `blueprint.html`, `process-intelligence.html`, `rl-environments.html`, `ember.html` (visible text only). There is no Agents page in the material, so the Agents step is judged from the menu line ("Only agents that passed go live.") and the Step 4, approvals and "Hours you can check" blocks on the home page.

---

## 1. CEO, 400-person company (wholesale distribution)

**What Barry is:** "A tracker on our laptops that works out which jobs AI could do, tests AI agents on a copy of those jobs and switches on the ones that pass." Yes, I could explain it; the home hero does it in one line.

**Journey.** Data collection is fine. "Metadata only" and "Shown by team. Never by person." are what I would need to say to staff. **It breaks at Blueprint:** "4,200 AI can take · €9.3M worth a year". That is the number I would repeat to my board, and nothing says how "AI can take" is decided from window names and timing. Who decided that "Draft customer replies" is "Agent leads, person signs off": a model, or a consultant? The "Cautious Balanced Bold" toggle makes it feel like I can turn the number up. I'm also unsure what I'd buy after the pilot. Blueprint is labelled "Step 1 · Barry Monitor", Process Intelligence is "Step 2 · Barry Monitor", and the home FAQ says "two products, Barry Monitor and Barry RL". In RL, "look-alike versions of your apps" sounds like real work on our ERP, even though the home page promises "No integration project". At Agents, every example is a demo ("Figures are demonstration data for a sample company."). Ember's demo answers a refund-limit question that our wiki already answers.

**Biggest unanswered question:** What does a full year cost for 400 people once RL and agents are added, and can I speak to a CEO of a company our size who has agents live?

**Scores:** Clarity 7 · Credibility 5 · Relevance 7 · **Intent: Yes** (the pilot is cheap enough to just find out).

---

## 2. COO, mid-size insurer

**What Barry is:** "A desktop sensor plus process mining that shows which claims and policy work AI could handle, then rehearses agents on old cases before letting them loose." Yes, I could explain it.

**Journey.** **It breaks at Data collection:** "Window titles, hashed if you choose." In claims and policy admin, the window title holds the claim number and the policyholder's name. "If you choose" means they are stored in clear by default, and the demo even shows "Excel · tracker.xlsx" unhashed. So "Never what they type, see or say" is not quite true, because a window title is something people see. In RL, "past cases you choose to share" means real claim files, some with health data, leaving our perimeter. Then Ember's source table lists "Emails, chats and screenshots" under "Needs approval", which contradicts "never" everywhere else. RL says agents "pass only when they match your team", but the widget shows 0.90 against a team score of 0.94. In claims, four points is a lot of leakage. Every worked example is invoice reconciliation. There is no claims or underwriting case, and no insurer is named anywhere.

**Biggest unanswered question:** Where exactly do the past cases used for RL live, who at Barry can see them, and how do I explain an agent's claims decision to an auditor or regulator (outsourcing register, DORA, AI Act)?

**Scores:** Clarity 7 · Credibility 5 · Relevance 8 · **Intent: Maybe**

---

## 3. CFO, manufacturer (sceptical of AI ROI)

**What Barry is:** "Software that measures where office hours go and claims AI could save €9.3M of them." I can explain it, cynically.

**Journey.** Data collection is fine. **It breaks at Blueprint:** "€9.3M worth a year" and "Valued at your own hourly cost, so finance can check the sums." I can check the multiplication (4,200 h × 52 weeks is about €42 an hour). I cannot check the 4,200 hours. Hours freed are not cash unless I cut headcount or avoid hiring, and the site never makes that distinction. "Hours you can check · Invoice entry, before 42 h · With AI agents 6 h" is measured by Monitor, so it shows people spent less time in SAP, not that AP cost fell. In RL, "Passed · 27 of 30 practice tasks checked" is a tiny sample, and the agent passes at 0.90 while the team scores 0.94. On pricing, "From $500 a month for up to 50 seats" is in dollars, while the savings are in euros. Barry RL and Shield are "added when you are ready" with no price, so the expensive half is unpriced. And the footer says it plainly: "Figures are demonstration data for a sample company."

**Biggest unanswered question:** What is the three-year total cost for about 250 office seats with RL and agents, and which customer's finance team signed off a saving it actually banked?

**Scores:** Clarity 6 · Credibility 4 · Relevance 5 · **Intent: No** (I'd forward it to the COO with a note).

---

## 4. Head of transformation, bank (two failed RPA programmes)

**What Barry is:** "Task mining plus an agent test harness: desktop telemetry finds the candidates, and agents are tested on simulated copies of our apps before go-live." Yes, and that sentence sounds like our 2019 RPA business case.

**Journey.** Data collection is fine on its own terms. **It breaks at Process Intelligence:** "Barry joins app and window events into cases by their order and timing." Process mining needs a case ID. Without the loan or invoice number, which sits in the window titles they offer to hash or in content they say they never read, you cannot tell 1,284 runs of one process from interleaved work on twenty. "Match to purchase order 1,102 runs" cannot be read from "SAP · window title hashed". Either they read more than they say, or the map is a guess. RL then hits the exact thing that killed our RPA: "SAP, Zendesk, Outlook and the rest, rebuilt for practice." Who rebuilds our core-banking screens every release? "Dry runs in your real systems send nothing" also sits badly next to "Nothing reaches your real systems". And "27 of 30 practice tasks" is not a test set I could take to model risk. Ember's "Emails, chats and screenshots" row adds to my doubt that this is really metadata only. There are no reference customers.

**Biggest unanswered question:** Show me a real process map built only from metadata with hashed titles, and tell me who maintains the look-alike apps after go-live and what it costs.

**Scores:** Clarity 7 · Credibility 3 · Relevance 7 · **Intent: Maybe**

---

## 5. VP customer operations, SaaS company

**What Barry is:** "It measures where my support team's hours go and builds AI agents that are tested against my team before they touch tickets." Yes, I could explain it.

**Journey.** Data collection is fine, and Blueprint lands. Customer Service is the biggest bar at "3,890 h", and "Update ticket status 42 h a week · Agent runs it" is exactly my team. **It breaks at Process Intelligence:** "Invoice reconciliation · Finance 1,284 runs". The moment I want to see a support process, the site switches to accounts payable and stays there: RL shows "Invoice reconciliation · v3", and the home-page agents are Intake, Entry and Chaser, all invoice work. Zendesk is named among the look-alike apps, but there is no support example anywhere. I already have an AI agent inside our helpdesk resolving tickets, and the site never says how Barry relates to it. Does it build customer-facing agents, or only back-office ones? "Graded every try · Against your team" doesn't help me either. I manage to CSAT and resolution rate, and a score of 0.90 with no definition means nothing to me.

**Biggest unanswered question:** How does a Barry agent compare with the AI agent already in our helpdesk, and what does 0.90 mean in CSAT or resolution terms?

**Scores:** Clarity 8 · Credibility 6 · Relevance 6 · **Intent: Maybe**

---

## 6. Chief people officer, company with a works council (Germany)

**What Barry is:** "An app on every laptop that logs which programs people use, so management can see which jobs AI can take." That is how my works council will phrase it, and that is the problem.

**Journey.** Credit first: "Nothing is installed until they agree" and "10+ people per view" are right. **But it breaks at Data collection:** "Status per laptop · See who is collecting and which laptops need an update or are paused." That is per device, so someone can see a named laptop. "Clicks and timing" is individual behavioural data before it is aggregated, and under co-determination law, being able to monitor people is enough to trigger it. "Window titles, hashed if you choose" should be hashed by default. At Blueprint, "4,200 h a week AI can take" will be read by the works council as 4,200 hours of jobs. "Take" is the wrong verb for my audience. At Ember, the "Source" table lists "Emails, chats and screenshots" with "Needs approval", which contradicts "Never what they type, see or say". If it is possible with approval, someone will ask for it. On the home page, Barry Shield reports "ChatGPT, personal account 37 people · customer data pasted". How do you know what was pasted without reading content?

**Biggest unanswered question:** Can I see a model works agreement, the retention period for raw per-laptop events, and who, at Barry and at our company, can access them before aggregation?

**Scores:** Clarity 7 · Credibility 5 · Relevance 8 · **Intent: Maybe**

---

## 7. Board member and AI advisor

**What Barry is:** "A pipeline from telemetry to process mining to simulated environments for agent evaluation, plus a fine-tuned model per company." I could explain it, but I'd put "RL" in quotation marks.

**Journey.** As concepts, Data collection, Blueprint and Process Intelligence pass; I would want the method later. **It breaks at RL environments:** "RL stands for reinforcement learning... graded on every try, and pass only when they match your team." What is shown is an evaluation harness, not RL training, and "improve until they match your team" never says what is updated. The numbers contradict the headline: the agent scores "0.90", the team "0.94", and the "pass mark" is "0.85". So it passes without matching the team, while the FAQ says "By default an agent must match your team's results." Ember reuses the same chart with a different cause. The home page has "Without your rules 0.52 / With your rules 0.90", and Ember has "Without your context 0.52 / With Ember 0.90". Is it the rules or the model? "Full intelligence across the board" means nothing. A refund-limit lookup looks like retrieval, not a custom model. The Ember source table lists "Emails, chats and screenshots", but the FAQ says "Never email, chat or message content". With only demo data, nothing is benchmarked.

**Biggest unanswered question:** What is Ember technically (base model, training method, retraining cadence), is the RL actual training or only evaluation, and what eval method sits behind 0.90?

**Scores:** Clarity 6 · Credibility 4 · Relevance 6 · **Intent: Maybe**

---

## 8. Head of procurement, buying software

**What Barry is:** "A desktop agent and an AI workspace, with a pilot priced per 50 seats. The rest is unpriced, and it may come with services." I could explain the pilot, but not what we would actually be buying.

**Journey.** **It breaks at Data collection:** "Private by design" and "Works council ready", yet there is no SOC 2, ISO 27001, DPA, sub-processor list or retention period, only "EU or US hosting". For software pushed to every laptop through Intune, my security review starts there, and the vendor is "Barry AI Inc." The product list doesn't hold together either. The home FAQ says "It comes as two products, Barry Monitor and Barry RL, with Barry Shield on the side", but the menu shows Barry app, Ember, Shield, Agents and MCP, and Blueprint and Process Intelligence are both badged "Barry Monitor". Pricing stops at "$500 a month for up to 50 seats"; RL and Shield are "added when you are ready", and Ember is "early access". "Barry builds and runs them" suggests services: fixed fee or time-and-materials? "Look-alike versions of your apps" raises licensing questions about copying SAP screens. And Ember's "Emails, chats and screenshots · Needs approval" is a line our DPO will circle. Nothing is referenceable: it's demo data only.

**Biggest unanswered question:** The full product and price list at 400 seats, plus SOC 2 Type II, a DPA and the sub-processor list, including which LLM providers see our data.

**Scores:** Clarity 5 · Credibility 5 · Relevance 5 · **Intent: Maybe** (only if a business sponsor brings it to me)

---

## 9. Private-equity operating partner

**What Barry is:** "A 30-day diagnostic that sizes AI savings by team, then a factory that builds and tests agents for the top processes." Yes, I'd pitch that to portfolio CEOs.

**Journey.** Blueprint is the hook: "Built from 30 days of real work, not workshops." That is cheaper and faster than a consulting diagnostic, and "Cautious Balanced Bold" maps onto a value-creation plan. Process Intelligence and RL are plausible. **It breaks at Agents:** the menu says "Only agents that passed go live", but every agent I see is a demo: "Figures are demonstration data for a sample company." I need the number of agents live at paying customers and the time from pilot to first agent in production. "Barry builds and runs them" sounds like a services bottleneck across twelve portfolio companies. Does each one need its own rebuilt SAP ("Look-alike apps... rebuilt for practice")? "Invoice entry, before 42 h · With AI agents 6 h" has to become FTEs or avoided hires inside a hold period, and RL and agent pricing is missing, so I can't model payback.

**Biggest unanswered question:** Across current customers, how many agents are in production, what is the median number of weeks from pilot start to the first live agent, and what EBITDA impact has been realised?

**Scores:** Clarity 8 · Credibility 5 · Relevance 8 · **Intent: Yes** (as a portfolio diagnostic, even before agents are proven)

---

## 10. Founder, 50-person creative agency

**What Barry is:** "Monitoring software for big companies that finds jobs AI can do and builds agents for them." I could explain it, but I wouldn't recommend it to peers.

**Journey.** Data collection already signals enterprise: "412 of 430 laptops collecting", "Works council ready", Intune and Jamf. My designers would read a laptop tracker as distrust, however strongly it says "metadata only". **It breaks at Blueprint:** "Customer Service 3,890 h · Sales · Finance · Operations · HR" and "€9.3M worth a year". None of that looks like my business. My hours are in Figma, Adobe and client calls, and they are billable. If Barry finds 20% that "AI can take", do I bill less? Nothing addresses that. Process Intelligence and RL (SAP, invoice matching) are someone else's problem. The price is the one thing that fits, "From $500 a month for up to 50 seats", but that's $6k a year for a report, and the Barry app with Claude and GPT overlaps the ChatGPT Team plan we already pay for. Ember needs Monitor first ("early access for companies already running Barry Monitor").

**Biggest unanswered question:** What would Barry actually find in a 50-person creative agency, and what do I get beyond ChatGPT Team for the same money?

**Scores:** Clarity 7 · Credibility 6 · Relevance 3 · **Intent: No**

---

## Group synthesis

**Where the story fails, ranked (count = personas of ten who hit it anywhere in their journey):**

1. **No real proof (Agents, and the footer on every page).** "Figures are demonstration data for a sample company." There are no named customers, no live-agent count and no realised saving. **7/10** (CEO, COO, CFO, transformation, board, procurement, PE). *Fix:* add one real customer result and the number of agents live in production, on Blueprint and Agents.
2. **The metadata-only promise is contradicted (Ember, home and Data collection).** Ember lists "Emails, chats and screenshots" under "Needs approval"; Shield knows "customer data pasted"; window titles are "hashed if you choose"; RL uses "past cases you choose to share". **5/10** (COO, transformation, CPO, board, procurement). *Fix:* say "never, not even with approval", hash titles by default, explain how Shield detects pasted data, and say what RL cases contain and where they are stored.
3. **RL scores contradict the pass rule (RL and Ember).** The page says "pass only when they match your team", but shows 0.90 against 0.94 with a 0.85 pass mark. The same 0.52→0.90 chart is credited to "your rules" on one page and "Ember" on another, with "27 of 30" tasks and no definition of the score. **5/10** (COO, CFO, transformation, VP CS, board). *Fix:* make the rule match the numbers ("passes the mark your process owner sets"), define the score, and show realistic sample sizes.
4. **Look-alike apps hide the real effort (RL).** "SAP, Zendesk, Outlook and the rest, rebuilt for practice" sits against "No integration project", and "Dry runs in your real systems" against "Nothing reaches your real systems". **4/10** (CEO, transformation, procurement, PE). *Fix:* say who builds and maintains the copies, how long it takes and what it costs.
5. **Pricing stops at the pilot (home).** "$500 a month for up to 50 seats", and RL and Shield are "added when you are ready". Prices are in $, savings in €. **4/10** (CEO, CFO, procurement, PE). *Fix:* show a priced 400-seat example that includes RL and agents, in one currency.
6. **The Blueprint value is unexplained (Blueprint).** "4,200 AI can take · €9.3M worth a year". **3/10** (CEO, CFO, agency). *Fix:* add one line on how "AI can take" is decided, and that hours become money only when the time is redeployed.
7. **Examples fit only the AP team (Process Intelligence, RL, home).** "Invoice reconciliation" appears at every step. **3/10** (COO, VP CS, agency). *Fix:* add a customer-service example and a regulated-industry example.
8. **Product naming doesn't add up (Blueprint, Process Intelligence, home FAQ).** Blueprint and PI are badged "Step 1 · Barry Monitor" and "Step 2 · Barry Monitor", while the FAQ says "two products". **2/10** (CEO, procurement). *Fix:* make the badges and the FAQ match the menu.
9. **"AI can take" reads as job cuts or surveillance (Blueprint, Data collection).** **2/10** (CPO, agency). *Fix:* say "hours AI can help with", and state what happens to the people whose hours are freed.
10. **No case ID with hashed titles (Process Intelligence).** "joins app and window events into cases by their order and timing". **1/10** (transformation). *Fix:* explain how cases are linked when titles are hashed.

**Step that loses the most people:** first breaks tie between Data collection (COO, CPO, procurement) and Blueprint (CEO, CFO, agency), with 3 each. **Blueprint costs more intent**: both "No" votes broke there. The most widely shared problem, missing proof, lands at Agents.

**What works and should not change:**
- The home hero sentence: "finds the work AI can take over, tests agents on a safe copy of it, and runs only the ones that pass." All ten could paraphrase it.
- The recorded vs never-recorded list, "Shown by team. Never by person." and "10+ people per view".
- "Written down vs what really happens · +3 steps nobody wrote down"
- The Blueprint activity verdicts, including "Keep it human".
- The approvals table: "Change vendor bank details" goes to a person.
- The 30-day pilot from $500.
- The works council stance, and being model agnostic.
