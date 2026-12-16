# Panel B: CTOs and CIOs (10 personas)

Material read: `nav2.js` (GROUPS, LEARN), `home-v2.html`, `data-collection.html`, `blueprint.html`, `process-intelligence.html`, `rl-environments.html`, `ember.html`. The Agents step (`agents.html`) is not in the material, so for that step each persona sees only the menu line ("Only agents that passed go live.") and the Step 4 block and FAQ on the home page.

---

## 1. CTO, 300-person SaaS company

**What Barry is:** "A sensor on every laptop that logs which apps people use, works out what AI could take over, then tests and runs agents for it." I could explain it to a colleague in outline. I could not defend it to my engineers.

**Journey:** The story breaks on **Data collection**, in the first screen. The headline says "Never what they type, see or say". Right under it, the live feed shows "Excel · tracker.xlsx" and "Slack · #ap-approvals", and the list says "Window titles, hashed if you choose". At a SaaS company almost all work happens in a browser. A window title is the page title: the Linear ticket name, the customer in Salesforce, the Google Doc name. That *is* what people see, and it is collected by default. "Personal apps and browsing" are excluded, but how do you tell personal browsing from work browsing when everything runs in Chrome? Put "Clicks and timing" together with "on every laptop" and I get a Slack revolt within an hour. Later pages make it worse. Ember lists "Emails, chats and screenshots" as "Needs approval", and Shield on the home page knows "customer data pasted". So you do see content. The only part that fits us is MCP: "Connect Claude, ChatGPT, Cursor or your own agents". I would rather point our agents at our real staging than at "look-alike versions of your apps".

**Biggest unanswered question:** What exactly does the sensor capture from a browser tab (URL, title, page content)? Is hashing on by default? Can I exclude engineering completely?

**Scores:** Clarity 7 · Credibility 4 · Relevance 3 · **Intent: No**

---

## 2. CIO, 2,000-person manufacturer

**What Barry is:** "Barry measures where office time goes with a laptop sensor, puts a euro figure on what AI could take, then builds and tests agents for those processes." Yes, I could explain it.

**Journey:** Data collection is fine. Intune is listed, results are by team, and "Nothing is installed until they agree" matters for our German plants. The story breaks on **Blueprint**: "4,200 AI can take · €9.3M worth a year", sitting next to a "Cautious · Balanced · Bold" toggle. If a number moves when you drag a slider, it is an assumption, not a measurement. How does app-and-window metadata decide that an activity is "Agent runs it" and not "Keep it human"? My CFO will ask for the method in the first minute, and the page doesn't give one. I also have 2,000 people but only about 700 laptops. The shop floor is invisible to the sensor, which is fine, but say so. Then on RL environments: "SAP, Zendesk, Outlook and the rest, rebuilt for practice." Our SAP ECC has 20 years of Z-transactions and custom screens. I don't believe a look-alike SAP behaves like ours until I see it. "Approvals in Slack, not SAP" is a nice detail, though we use Teams.

**Biggest unanswered question:** How is "AI can take" classified per activity? And at an earlier customer, how close did the Blueprint estimate come to what agents actually delivered?

**Scores:** Clarity 7 · Credibility 4 · Relevance 6 · **Intent: Maybe**

---

## 3. CIO, 600-person retailer on Microsoft 365

**What Barry is:** "An app with a built-in work sensor that maps how office teams work, plus an AI chat workspace and agents, sold as a way to find and prove automation." I could explain it, but I'd have to explain why it isn't a second Copilot.

**Journey:** Data collection starts well, with "Microsoft Intune" listed first. It breaks on the same page at "Inside the Barry app · Monitor and AI in one app. The same app gives people Barry Ember, Claude and GPT to work with." We already pay for Microsoft 365 Copilot. I won't roll out a second AI chat app to 250 head-office staff, and the menu line "Barry Ember and every leading AI model, in one app" makes Barry sound like a Copilot competitor. That turns a cheap pilot into a political fight. It also overlaps with Viva Insights, and Shield overlaps with Purview. The Blueprint gets one thing right: "Valued at your own hourly cost, so finance can check the sums." My store staff are on tills, not laptops, so the Blueprint covers head office only. Agents has no page. The home page says "Connect your own · Claude, ChatGPT, Copilot", which is the right answer for me, but it's one line.

**Biggest unanswered question:** Can I run Monitor, Blueprint and Process Intelligence without deploying the chat app? And what does Barry give me that Viva Insights, Copilot Studio and Purview don't?

**Scores:** Clarity 7 · Credibility 5 · Relevance 6 · **Intent: Yes** (a 30-minute call; at "$500 a month for up to 50 seats" with Intune deployment, the pilot is cheap to try)

---

## 4. CTO, 150-person fintech

**What Barry is:** "Process mining from desktop telemetry, then an eval harness for agents on replicas of your apps, then hosted agents." I could explain it, more precisely than the site does.

**Journey:** Data collection is acceptable. The story breaks on **Process Intelligence**: "Barry joins app and window events into cases by their order and timing, then groups similar cases into a process." Real process mining needs a case ID. My KYC analysts keep six cases open across tabs at once. Order and timing alone can't tell which Outlook window belongs to which case unless you read content, and with titles hashed you can't. Yet the demo shows "Match to purchase order · 1,102 runs", which implies case-level linking. "Barry drafts the steps, rules and exceptions" makes it worse, because rules aren't in metadata. On RL: "Agents work through past cases". Past cases are customer PII. What gets copied, where, under which DPA? And "RL" here is really an eval harness. "Improve until they match your team" suggests weight updates, but no one says what is being trained. Last, Ember and RL show the same 0.52 / 0.90 / 0.94, once as "Without your rules" and once as "Without your context". That looks like one demo number reused, and it costs credibility.

**Biggest unanswered question:** How do you rebuild a case without case IDs, and what exactly leaves our environment when you build an RL environment from past cases?

**Scores:** Clarity 6 · Credibility 3 · Relevance 5 · **Intent: Maybe** (a technical deep-dive, not a sales call)

---

## 5. CIO, hospital group

**What Barry is:** "A monitoring agent for staff computers that maps admin work and then runs AI agents to do some of it." I could explain it. I couldn't get it past our privacy office.

**Journey:** The story breaks on **Data collection**. First, "Barry Monitor on every laptop": our clinical staff use shared workstations with tap-badge login, and much of the work runs in Epic over Citrix. Second, "Window titles, hashed if you choose": an Epic window title contains a patient name and record number. If hashing is optional, you have collected PHI on day one. Hashing must be the default, or not optional at all. The page says nothing about HIPAA, a BAA, or health data as a special category under GDPR for our EU sites. Further on, Ember lists "Emails, chats and screenshots · Needs approval". "Needs approval" means it can happen, while the FAQ on the same page says "never screenshots". The home page's Shield alert, "customer data pasted", implies content inspection. On relevance, revenue cycle, scheduling and prior authorisation could be real wins. But every example is invoices and refunds, so the site isn't speaking to me.

**Biggest unanswered question:** Is hashing on by default? How is PHI handled, will you sign a BAA, and does the sensor work on shared VDI and kiosk workstations?

**Scores:** Clarity 6 · Credibility 3 · Relevance 3 · **Intent: No**

---

## 6. Group CTO, insurer

**What Barry is:** "Barry maps back-office processes from desktop telemetry, builds test copies to grade AI agents against our staff, and runs the ones that pass." Yes, I'd explain it that way.

**Journey:** Data collection raises a worry I park: claims staff work in Guidewire and mainframe screens through Citrix, so the sensor may see only "Citrix Workspace". Blueprint and Process Intelligence tell a good story. "+3 steps nobody wrote down" is exactly what my ops heads want to see. The story breaks on **RL environments**. The headline says agents "pass only when they match your team", but the tile shows "Your team 0.94 · pass mark 0.85 · Passed · 27 of 30 practice tasks". So an agent nine points below my team passes. Thirty tasks is not a sample I can take to a model risk committee for claims decisions. What is the score: accuracy, or cost-weighted error? A wrong claim payment is not the same as a slow one. "Who sets the pass mark? Your process owner." is the right answer, but the default contradicts the headline. Agents has no page, so I can't see liability, rollback, or what "every action logged" contains. And the same 0.52 / 0.90 / 0.94 shows up again on the Ember page.

**Biggest unanswered question:** How is the score defined, on how many cases, how are errors weighted by severity, and is there an audit pack for our model risk and conduct teams?

**Scores:** Clarity 7 · Credibility 4 · Relevance 7 · **Intent: Maybe**

---

## 7. CIO, EU public-sector agency

**What Barry is:** "A US company's desktop sensor that maps how civil servants work so AI agents can take over parts of it." I could explain it. That sentence alone would end the conversation internally.

**Journey:** Data collection has the rare good line: "Works council ready · Nothing is installed until they agree." It breaks on the same page at "Data stays in the EU or US region you choose", next to "© 2026 Barry AI Inc." EU hosting by a US entity doesn't answer sovereignty or US government access to data. Recording worker activity to decide which tasks to automate also sits close to the AI Act's high-risk category for worker management. The site never mentions the AI Act, a DPIA or a GDPR legal basis. "Start a 30-day pilot · From $500 a month" is not how we buy. We need a framework agreement or a tender, so "For IT partners" is closer to our route. On Ember, "Emails, chats and screenshots · Needs approval" contradicts "Never email, chat or message content, and never screenshots" on the same page. "Full intelligence across the board" reads as hype to my audience.

**Biggest unanswered question:** Which legal entity processes our data, where, and through which sub-processors? Do you have a DPIA template and an AI Act classification?

**Scores:** Clarity 7 · Credibility 4 · Relevance 4 · **Intent: No** (would revisit through an integrator on a framework)

---

## 8. CTO, logistics scale-up

**What Barry is:** "Barry watches how ops work on laptops, prices what AI can take, tests agents on replicas, then runs them." Yes. It is the clearest version of the pitch I've seen in this category.

**Journey:** Data collection is fine. The story breaks on **Blueprint**: "Every hour Barry Monitor saw, shown as team totals." Half my ops team's work is phone calls with drivers, WhatsApp, and handheld scanners in the yard. The Blueprint will count the hours spent in the TMS and Outlook and miss the rest, so "Where the hours go" really means "where the laptop hours go". Say that and I'll trust the rest more. Process Intelligence is the best page for me. "Written down vs what really happens" is our daily life. On RL: "Look-alike apps · SAP, Zendesk, Outlook and the rest". Our TMS is a niche vendor. Do you rebuild that, and how long does it take? Agents has no page. Our TMS has a poor API, so how does a live agent act in it: API, RPA, browser automation?

**Biggest unanswered question:** Which apps can you simulate today, how long does an environment for a niche TMS take, and how long from pilot to the first live agent?

**Scores:** Clarity 8 · Credibility 5 · Relevance 7 · **Intent: Yes**

---

## 9. CIO, 250-person law firm

**What Barry is:** "A desktop sensor that maps how staff spend time, then automates routine work with tested AI agents." I could explain it, and our general counsel would stop me halfway through.

**Journey:** The story breaks on **Data collection**, at the first visual. The page promises "Never what they type, see or say" above a feed showing "Excel · tracker.xlsx" and "Slack · #ap-approvals". In a law firm the window title is the matter: "Project Falcon – SPA draft v7.docx". That is client-confidential and sometimes privileged. "Hashed if you choose" has to become "always hashed". Our banking clients' outside counsel guidelines require us to list every third party that processes their data. Some of them would refuse a US vendor's sensor on fee-earner laptops. The home page's Shield alert, "37 people · customer data pasted", says you can see pastes. Ember's "Emails, chats and screenshots · Needs approval" is a row I could never show a GC. Billing, conflicts and intake would be real targets, but every example is invoices and refunds.

**Biggest unanswered question:** Can title capture be switched off entirely, or hashed by default rather than by choice? And what is left of the product if it is?

**Scores:** Clarity 7 · Credibility 4 · Relevance 4 · **Intent: No**

---

## 10. CDO/CIO, regional bank

**What Barry is:** "A workforce analytics sensor feeding process maps, an agent test bench and a custom model, sold as a safe path to AI agents." I could explain it, but not its architecture.

**Journey:** Data collection gets a question on hashing by default but is acceptable. Blueprint and Process Intelligence work as analytics. The story breaks on **RL environments**. First the page says "Nothing reaches your real systems". Then it says "Forecast first · Dry runs, nothing sent. See what an agent would do in your real systems before anything goes live." So it does connect to real systems. With what credentials? Read access to core banking? The home page also says "No integration project", which can't be true once agents run. Under DORA each of these is an ICT third-party arrangement that needs a register entry, an exit plan and a concentration check. None of that appears. Agents has no page. On Ember, "trained on your company" raises questions: on what base model, hosted where, and who can roll it back? "Every version is kept" is good. But "Emails, chats and screenshots · Needs approval" contradicts the FAQ, and "Full intelligence across the board" means nothing to model risk.

**Biggest unanswered question:** A one-page architecture: what runs where, what credentials agents hold in production, and the DORA and EBA outsourcing pack.

**Scores:** Clarity 6 · Credibility 4 · Relevance 5 · **Intent: Maybe**

---

## Scores at a glance

| Persona | Clarity | Credibility | Relevance | Intent | First break (page) |
|---|---|---|---|---|---|
| 1 CTO, SaaS 300 | 7 | 4 | 3 | No | Data collection |
| 2 CIO, manufacturer 2,000 | 7 | 4 | 6 | Maybe | Blueprint |
| 3 CIO, retailer on M365 | 7 | 5 | 6 | Yes | Data collection |
| 4 CTO, fintech 150 | 6 | 3 | 5 | Maybe | Process Intelligence |
| 5 CIO, hospital group | 6 | 3 | 3 | No | Data collection |
| 6 Group CTO, insurer | 7 | 4 | 7 | Maybe | RL environments |
| 7 CIO, EU public sector | 7 | 4 | 4 | No | Data collection |
| 8 CTO, logistics scale-up | 8 | 5 | 7 | Yes | Blueprint |
| 9 CIO, law firm 250 | 7 | 4 | 4 | No | Data collection |
| 10 CDO/CIO, regional bank | 6 | 4 | 5 | Maybe | RL environments |
| **Average** | **6.8** | **4.0** | **5.0** | 2 Yes · 4 Maybe · 4 No | |

---

## Group synthesis

**Where the story fails, ranked** (count = personas who hit the break anywhere in their journey):

1. **Ember: "Emails, chats and screenshots · Needs approval"**, while the FAQ on the same page says "never screenshots". Hit by 5 of 10 (1, 5, 7, 9, 10). It contradicts the core privacy promise. *Fix:* delete the row and use the same "never" everywhere.
2. **Data collection: "Never what they type, see or say"** next to "tracker.xlsx", "#ap-approvals" and "Window titles, hashed if you choose". Hit by 4 of 10 (1, 5, 9, 10). For browser work, legal and clinical work, the title *is* the content. *Fix:* hash titles by default, show hashed titles in the demo feed, and drop the word "see".
3. **No compliance proof on the journey.** The only proof is "EU or US hosting" and "SSO sign-in". Hit by 5 of 10 (4, 5, 7, 9, 10). *Fix:* add a proof strip on Data collection (certifications, DPA, sub-processors, legal entity, BAA and DORA notes) linking to Trust.
4. **Agents step: "Only agents that passed go live"**, with no page explaining how agents reach live systems; RL's "Dry runs… in your real systems" contradicts "Nothing reaches your real systems" and the home page's "No integration project". Hit by 4 of 10 (3, 6, 8, 10). *Fix:* add an Agents page that says how agents connect, which credentials they hold, how rollback works and what the audit log contains.
5. **RL: "SAP, Zendesk, Outlook and the rest, rebuilt for practice" / "past cases".** Hit by 4 of 10 (1, 2, 4, 8). Look-alike apps for customised or niche systems aren't believable, and where the case data comes from isn't stated. *Fix:* list the apps supported today, typical build time, and exactly what case data gets copied.
6. **Blueprint: "€9.3M worth a year" / "Every hour Barry Monitor saw".** Hit by 3 of 10 (2, 3, 8). No method is given, and work off the laptop is invisible. *Fix:* one line on how "AI can take" is classified, and state that the Blueprint covers laptop work only.
7. **Home Shield: "customer data pasted".** Hit by 3 of 10 (1, 5, 9). It implies content inspection. *Fix:* explain how Shield detects this, or change the example.
8. **RL scores: "pass only when they match your team"** against "pass mark 0.85" and "27 of 30", with the same 0.52 / 0.90 / 0.94 reused on Ember. Hit by 2 of 10 (4, 6). *Fix:* define the metric and sample size, make the default pass mark match the headline, and use different demo numbers on each page.
9. **"On every laptop"** when work runs on VDI or shared workstations. Hit by 2 of 10 (5, 6). *Fix:* add one line on Citrix, VDI and shared-login support.
10. **Process Intelligence: "joins app and window events into cases by their order and timing".** Hit by 1 of 10 (4), but fatal for technical buyers who know process mining. *Fix:* explain how cases are linked without case IDs.

**The step that loses the most people: Data collection.** It is the first break for 5 of 10, and for all 4 of the No votes. CIOs in regulated or confidential sectors (hospital, law, public sector), and SaaS CTOs worried about engineer culture, stop there. They never reach the stronger later pages.

**What works and should not change:**
- Plain-English copy and the one-line menu descriptions. Clarity averaged 6.8, and everyone could say what Barry is.
- "Shown by team. Never by person." with "10+ people per view", and "Nothing is installed until they agree".
- "Written down vs what really happens / +3 steps nobody wrote down".
- "Valued at your own hourly cost, so finance can check the sums".
- The device-management tool list and "Live in a day".
- The cheap pilot ("From $500 a month for up to 50 seats").
- Being model agnostic, and "Bring your own agents" over MCP.
- The approvals table (refund above €250, change vendor bank details).
- "Who sets the pass mark? Your process owner."
