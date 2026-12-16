# Panel V2 · Group D: security, privacy and IT infrastructure

Ten first-time visitors walked the V2 menu in order: Data collection, Blueprint, Process Intelligence, RL environments, Agents, Ember. A note for every persona: the menu's **Agents** item links to `agents.html`, which isn't among the pages. All ten found no Agents page. The only Agents content anyone saw was on the home page: the "Step 4 · Agents" tile, "Approvals built in" and "Bring your own agents".

---

## 1. CISO, 900-person healthcare provider (US)

**What Barry is:** "A desktop sensor that watches which apps my staff use, then sells me AI agents trained on what it saw." I could explain it, but I would present it to my team as an endpoint-telemetry vendor first and an AI vendor second.

**Journey:** It breaks on **Data collection**, at "Window titles, hashed if you choose." In my environment a window title often holds a patient name and MRN, such as an Epic chart or an Outlook subject line. Hashing is opt-in, so the default collects PHI. The same page says "Never what they type, see or say," then shows "Excel · tracker.xlsx" in the demo. A window title *is* what they see. Later the home page shows Shield flagging "ChatGPT, personal account 37 people · customer data pasted". You can't detect pasted customer data from metadata only, so one of those two claims is wrong. RL made it worse: "Agents work through past cases" means copies of real cases, and in my world that's PHI sitting in your environment. I saw nothing about a BAA, SOC 2 or HITRUST anywhere.

**Biggest unanswered question:** Will you sign a BAA, and what is the data-flow diagram showing exactly where PHI could enter (titles, past cases, Shield, Ember)?

**Scores:** Clarity 7 · Credibility 3 · Relevance 5 · **Intent: No.** I'd send a vendor-risk questionnaire, not take a meeting.

---

## 2. Data protection officer, EU (German parent company)

**What Barry is:** "Systematic monitoring of employees' computer use, aggregated by team, used to decide which work to automate." I could explain it. My colleague would hear "employee monitoring" and stop listening.

**Journey:** It breaks on **Data collection**, at "Shown by team. Never by person." That describes the *view*, not the processing. The page itself shows "412 of 430 laptops collecting" and promises you can "See who is collecting and which laptops need an update or are paused". So the data is collected per device, which means per person. Hashing a title is pseudonymisation, not anonymisation. I saw no lawful basis, no DPIA template, no retention period, no sub-processor list. "Nothing is installed until they agree" covers the works council, which helps, but that's §87 BetrVG, not GDPR. Then I found a contradiction. Data collection says "with your approval it helps train Barry Ember 1.1". The Ember source table shows "Process maps from Barry Monitor" as included with no approval mark. Which is it? RL also says "No scores, no ranking" in one place and shows "Your team 0.94" in another. That's a performance score for a group of identifiable people.

**Biggest unanswered question:** Where is the DPA, the DPIA and the retention schedule for the raw per-device event log, and is Ember training opt-in or not?

**Scores:** Clarity 7 · Credibility 4 · Relevance 8 · **Intent: Maybe.** I'll be pulled into this deal anyway, so I'd rather see the DPA early.

---

## 3. Endpoint / device management admin (Intune, Jamf)

**What Barry is:** "An app we push to every laptop that logs app and window activity, and it also happens to be an AI chat client." Easy to explain. Harder to justify.

**Journey:** Good start: "Microsoft Intune, Jamf, NinjaOne, Kaseya and more" is the right list. It breaks on **Data collection**, at "Monitor and AI in one app. The same app gives people Barry Ember, Claude and GPT to work with." I want a sensor, not a new AI chat client on 3,000 laptops that our AI policy hasn't approved. Can I deploy the Monitor headless, without the chat UI? On macOS, reading window titles needs Screen Recording or Accessibility consent. You don't mention a PPPC profile, system extension or MDM-managed consent at all. "Most companies roll it out in a day" tells me nothing about CPU, battery, signing, update channel, uninstall or VDI/Citrix. Then there's "paused". Can users pause it themselves? Is there tamper protection? Shield's "customer data pasted" also implies clipboard or browser inspection. That's a different permission class from "metadata only".

**Biggest unanswered question:** Can I get a signed, headless Monitor-only package with a published PPPC/MDM profile and a list of the OS permissions it requests?

**Scores:** Clarity 8 · Credibility 5 · Relevance 8 · **Intent: Maybe.** I'd take it if the deployment guide exists.

---

## 4. Identity and access lead

**What Barry is:** "Process discovery that ends with AI agents acting in SAP and Outlook on our behalf." I could explain it. I can't explain whose identity those agents use.

**Journey:** Data collection gave me just two words, "SSO sign-in". No SCIM and no roles. Blueprint and Process Intelligence are fine. It breaks on **RL environments**, at "Forecast first. See what an agent would do in your real systems before anything goes live." A dry run against real systems needs credentials. Whose? A service account, delegated OAuth, a user's token? The same page then says "Connect Claude, ChatGPT, Cursor or your own agents over MCP, to the whole blueprint or one environment." The home page's MCP config shows a URL and a `"scope": "finance-ops"` field, but no authentication at all. Next, Agents has no page. "Approvals built in" is a good idea, and I like that "Change vendor bank details" goes to a person. But who approves, through what channel, and is it logged with their identity? I saw nothing on non-human identities, least privilege or segregation of duties.

**Biggest unanswered question:** How does each live agent authenticate to SAP and Outlook, how is it scoped and rotated, and how does MCP access get authorised and revoked?

**Scores:** Clarity 7 · Credibility 4 · Relevance 6 · **Intent: Maybe.** Only with an architect on the call.

---

## 5. IT operations manager (mid-market, 1,500 staff)

**What Barry is:** "We install a sensor, get a report on where time goes, then Barry builds and tests agents and turns them on." Yes, I could pitch that internally in two minutes.

**Journey:** Data collection reads well, and it's the first vendor page I've seen that names my RMM tools. "Status per laptop" is something my helpdesk will actually use. Blueprint's "€9.3M worth a year" is a big number for demo data, but it says it's valued "at your own hourly cost", so fine. The story breaks for me on **RL environments**, at "SAP, Zendesk, Outlook and the rest, rebuilt for practice." Who rebuilds them, and who keeps them in step when SAP gets patched? It also quietly contradicts "No integration project" on the home page. Agents that post invoices in SAP *are* an integration project, and that step has no page to explain it. I also don't love the idea of "past cases you choose to share" leaving our estate. I can't tell from these pages where they go.

**Biggest unanswered question:** What does my team actually own after go-live: connectors, agent credentials, sim maintenance, incident handling? And what's the support model?

**Scores:** Clarity 8 · Credibility 5 · Relevance 7 · **Intent: Yes.** The 30-day pilot at "$500 a month for up to 50 seats" is cheap enough to find out.

---

## 6. Cloud architect

**What Barry is:** "A SaaS that ingests endpoint telemetry, builds process models, hosts simulated copies of our apps, and fine-tunes a per-customer model." I can explain the components. I can't draw the architecture.

**Journey:** It breaks on **Data collection**, at "EU or US hosting". That's the entire infrastructure story on the page. Which cloud? Single- or multi-tenant? Encryption at rest, BYOK, private connectivity? `https://mcp.getbarry.ai/acme` suggests a shared multi-tenant endpoint. RL is where it really falls apart: "look-alike versions of your apps" running where, seeded with which copies of our data, isolated how? Ember says it's "trained for one company", but never says what base model it starts from, where the weights live, or whether we can delete the model and its training data. The home page sells "Barry Ember, Claude and GPT" side by side, so Anthropic and OpenAI are sub-processors for chats. That isn't stated.

**Biggest unanswered question:** Is there a reference architecture showing tenancy, data flows, regions, sub-processors and where Ember is trained and served?

**Scores:** Clarity 7 · Credibility 4 · Relevance 5 · **Intent: Maybe.**

---

## 7. Compliance officer, EU AI Act focus

**What Barry is:** "An AI system that monitors how employees work and recommends which tasks to hand to AI agents, plus a custom model." I could explain it. I'd also immediately flag it for classification.

**Journey:** Data collection is careful: team-level views, a 10-person floor, works council first. It breaks on **Blueprint**, at "What each activity should become", followed by "Pick a cautious, balanced or bold AI posture." That's an AI system that monitors workers and feeds decisions about their work. Annex III point 4 is exactly about monitoring and evaluating workers and allocating tasks. "Team level only" may argue it out of scope, but the site never makes that argument. RL then scores "Your team 0.94" against the agents, and "No scores, no ranking" elsewhere doesn't square with that. Ember says "Full intelligence across the board". Is Barry a GPAI provider, or a downstream modifier of someone else's model? There's no word on Article 26 deployer duties, worker information, or technical documentation. The positives are real: "Approvals built in" maps to human oversight, and "Every agent action is logged" maps to record-keeping.

**Biggest unanswered question:** What is Barry's own AI Act classification of Monitor, Blueprint, agents and Ember, and what documentation do you give us as the deployer?

**Scores:** Clarity 7 · Credibility 4 · Relevance 8 · **Intent: Maybe.**

---

## 8. Security operations (SOC) lead

**What Barry is:** "A new endpoint agent plus autonomous agents that read our inboxes and post to our ERP." To my SOC, that's a new attack surface and a new log source.

**Journey:** Data collection: a sensor that logs every window on every laptop is a high-value target, and nothing covers its hardening. Shield's "customer data pasted" contradicts "Never what they type". It breaks hard on **RL environments**, at "read_invoice sims.outlook.inbox(has_pdf=True)". Invoice PDFs are attacker-controlled input. An agent "graded against your team" on past cases is tested for accuracy, not adversarial input. Nothing mentions prompt injection, BEC-style invoice fraud, or red-teaming. Credit where due: "Change vendor bank details" asks a person, which is the right instinct. Agents has no page, so I can't tell whether "every action logged" reaches my SIEM (Sentinel, Splunk), whether there's a kill switch, or how Shield alerts get to us.

**Biggest unanswered question:** How are live agents protected against prompt injection from inbound documents, and can I stream agent actions and Shield alerts into our SIEM with a kill switch?

**Scores:** Clarity 7 · Credibility 3 · Relevance 5 · **Intent: No.** Not until there's a security whitepaper.

---

## 9. Technical lead at a managed service provider

**What Barry is:** "Something I push through NinjaOne to my clients' laptops that tells them what to automate, then I resell the agents." Very easy to explain. It's written for people like me.

**Journey:** The RMM list ("NinjaOne", "Kaseya VSA", "Datto RMM", "ConnectWise") and "Partner and client views included" got my attention fast. It first wobbles on **Data collection**, at "10+ people per view". Most of my clients have 20 to 80 staff, and teams of three or four. If views need 10+ people, does a five-person finance team show up at all? It also makes me the processor in the middle. I need a three-party DPA, and I need to know who holds client data and who answers when a client's DPO calls. Product count confused me: the FAQ says "two products, Barry Monitor and Barry RL, with Barry Shield on the side", but the menu shows six or more things. What exactly am I reselling?

**Biggest unanswered question:** How does the 10-person floor work for SMB clients, and what does the partner contract say about data processing roles and multi-tenant admin?

**Scores:** Clarity 8 · Credibility 6 · Relevance 9 · **Intent: Yes.**

---

## 10. Enterprise architect

**What Barry is:** "Task mining from desktop telemetry, plus a simulation-and-agent layer, plus a custom LLM, plus a chat client." I could explain it. My first question would be why we need all four from one startup.

**Journey:** Data collection and Blueprint are clear. It breaks on **Process Intelligence**, at "Barry joins app and window events into cases by their order and timing, then groups similar cases into a process." Without content you have no case ID. How do you know which SAP window belongs to which invoice when hashed titles hide the invoice number? The "1,284 runs" precision suggests you do know, which suggests you read more than metadata. Celonis builds cases from ERP event logs. I need to see how this complements that or replaces it. "No integration project" doesn't fit with agents that act in SAP. "No lock-in" doesn't fit with a proprietary Ember sitting in the middle of every agent ("Barry RL agents run on Ember"). Product sprawl is real too: Barry app, Monitor, Blueprint, PI, RL, Agents, Ember, Shield, MCP.

**Biggest unanswered question:** How accurate is case reconstruction from metadata alone, and where does Barry sit next to our existing process mining, RPA and Copilot estate?

**Scores:** Clarity 6 · Credibility 4 · Relevance 6 · **Intent: Maybe.**

---

## Group synthesis

**Where the story fails, ranked**

1. **Agents step has no page.** Menu item "Agents · Only agents that passed go live." links to a page that isn't there. **10 of 10** hit the gap, and **7** named the missing substance: agent identity, permissions, logging, kill switch. *Fix:* publish an Agents page covering how agents sign in, what they're allowed to do, where actions are logged, and how to stop one.
2. **Safety claims with no evidence (site-wide).** "Safe by default", "Private by design", "EU or US hosting" appear with no SOC 2/ISO 27001, DPA, sub-processors, retention or encryption. **9 of 10.** *Fix:* add a proof strip linking certifications, DPA, sub-processor list and retention policy on every page.
3. **RL environments use real data and real systems despite "safe copy".** Quotes: "past cases you choose to share", "Nothing reaches your real systems", "See what an agent would do in your real systems". **7 of 10.** *Fix:* say plainly which copied data the sims hold, where they run, and what read access dry runs need.
4. **Window titles collected by default, which contradicts "Never what they … see".** Quotes: "Window titles, hashed if you choose", "Excel · tracker.xlsx". **6 of 10.** *Fix:* hash titles by default and say so, or remove "see" from the promise.
5. **Shield detects pasted content, which contradicts metadata only.** Quote: "customer data pasted". **5 of 10.** *Fix:* explain that Shield is a separate, opt-in control and say what it inspects.
6. **MCP access with no visible authentication.** Quotes: "Give your own AI tools the company blueprint" and a config with no auth. **5 of 10.** *Fix:* show the OAuth/SSO step and the scopes in the snippet.
7. **Ember consent and training are unclear.** "with your approval it helps train Barry Ember" vs. process maps shown as included without approval. No base model, hosting or deletion stated. **5 of 10.** *Fix:* make one consistent consent statement and add a short Ember data sheet.
8. **"Never by person" vs. per-laptop status.** Quote: "See who is collecting … or are paused". **4 of 10.** *Fix:* separate device health (IT view) from work data (team view) in the copy.
9. **AI chat client bundled with the sensor.** Quote: "Monitor and AI in one app". **4 of 10.** *Fix:* offer and say "Monitor-only deployment available".
10. **"No scores, no ranking" vs. "Your team 0.94"**, plus the AI Act classification left unstated. **3 of 10.** *Fix:* call it a benchmark for the task, not the team, and publish an AI Act position.
11. **Process cases rebuilt from metadata alone are hard to believe.** Quote: "joins app and window events into cases by their order and timing". **3 of 10.** *Fix:* explain case matching and show an accuracy figure.
12. **Product count doesn't match.** "two products, Barry Monitor and Barry RL" vs. the menu. **3 of 10.** *Fix:* one product list, used everywhere.
13. **The 10-person floor breaks small clients.** Quote: "10+ people per view". **1 of 10.** *Fix:* explain the floor for small teams.

**The step that loses the most people:** **Data collection.** It was the first break for 5 of 10, because this audience reads the sensor page as a privacy contract and finds holes in it. **RL environments** is the second wall: the first break for 3, and the page where trust dropped furthest.

**What works and should not change:** the explicit recorded / never-recorded lists; "Nothing is installed until they agree" (works council); team-only views with a numeric floor; the approvals table, especially "Change vendor bank details" going to a person; naming real MDM/RMM tools; dry runs before go-live; "Your process owner" sets the pass mark; "your data is never used to train anyone else's model"; the cheap, bounded 30-day pilot.

---

## Score table

| Persona | Clarity | Credibility | Relevance | Intent | First break (page) |
|---|---|---|---|---|---|
| CISO, healthcare | 7 | 3 | 5 | No | Data collection |
| DPO, EU | 7 | 4 | 8 | Maybe | Data collection |
| Endpoint admin | 8 | 5 | 8 | Maybe | Data collection |
| Identity and access lead | 7 | 4 | 6 | Maybe | RL environments |
| IT operations manager | 8 | 5 | 7 | Yes | RL environments |
| Cloud architect | 7 | 4 | 5 | Maybe | Data collection |
| EU AI Act compliance | 7 | 4 | 8 | Maybe | Blueprint |
| SOC lead | 7 | 3 | 5 | No | RL environments |
| MSP technical lead | 8 | 6 | 9 | Yes | Data collection |
| Enterprise architect | 6 | 4 | 6 | Maybe | Process Intelligence |
| **Average** | **7.2** | **4.2** | **6.7** | 2 Yes · 6 Maybe · 2 No | |
