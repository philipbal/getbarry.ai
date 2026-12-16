# Panel V2 · Group A · Operations and line managers

Material read: `nav2.js` (menu), `home-v2.html`, `data-collection.html`, `blueprint.html`, `process-intelligence.html`, `rl-environments.html`, `ember.html`. The Agents step has no page in the material set, so "Agents" was judged from the menu line ("Only agents that passed go live.") and the home page Step 4 section, the "Bring your own agents" and "Approvals built in" cards.

---

## 1. Accounts payable manager, 40-person team, SAP

**What Barry is:** "A sensor on our laptops that works out where my team's time goes, then trains bots on copies of our invoices until they're good enough to post them." I could explain it to my controller. The demo is literally my job.

**Journey.** Data collection is fine: metadata, by team, works council first. Blueprint: "Match invoices to orders 29 h a week · Automate with rules" is right. Process Intelligence: "Approvals in Slack, not SAP" made me laugh, because that's us. **The story breaks at RL environments:** "Agents work through past cases in look-alike versions of your apps" and "SAP … rebuilt for practice." Two problems. First, a "past case" means the actual invoice PDF and the PO, and the Data collection page says Barry never sees content. So who hands over 1,284 invoices, and who signs that off? Second, our SAP has fifteen years of custom fields and a tolerance-key setup. I don't believe a look-alike reproduces that. Then Agents: "Entry · Posts invoices that match their order." How does it post into SAP? The home page says "No integration project," but posting is an integration. My SAP team will ask on day one.

**Biggest question:** How does the agent get the invoice data and write back into SAP, and who in IT has to build that?

**Scores:** Clarity 7 · Credibility 4 · Relevance 9 · **Intent: Yes.** The pilot only covers the Blueprint and it's cheap, so I'd take a meeting to see the process map. I wouldn't promise anything past that.

---

## 2. Customer service manager, 80 agents, Zendesk

**What Barry is:** "Software that watches which apps my agents use and tells me what AI could do instead." I could explain it, but I'd struggle to say why it beats what Zendesk already tells me.

**Journey.** Data collection makes me nervous for a different reason than legal: my agents already feel watched by our QA tools. "Clicks and timing" on every laptop will land badly in a team meeting, even if it's by team. **The story breaks at Blueprint:** "Draft customer replies 31 h a week · Agent leads, person signs off." Zendesk already knows exactly how many replies we draft, with handle time per ticket, and it sells me AI agents too. If Barry only sees "Zendesk · window title hashed" for two minutes, how does it know that was drafting a reply and not reading a macro or looking up an order? The Blueprint gives confident numbers ("3,890 h") and doesn't say how it labels the activity. Process Intelligence and RL are all invoices and SAP. Nothing about tickets, tone, CSAT or escalations. The "Your team 0.94" score means nothing to me without saying what's being scored on a customer reply.

**Biggest question:** What does Barry tell me that Zendesk Explore and Zendesk AI don't, and how is a "reply" graded?

**Scores:** Clarity 7 · Credibility 4 · Relevance 5 · **Intent: Maybe.** Only if they show me a support example, not invoices.

---

## 3. IT service desk manager, ServiceNow

**What Barry is:** "An endpoint agent plus an AI platform that mines our app usage into process maps and runs automation on top." I could explain it to my CIO. I'd also be the one deploying it, so I read it as the person who carries the risk.

**Journey.** **The story breaks at Data collection.** "One install, on every laptop … No integration project" and "Most companies roll it out in a day" are written for the buyer, not for me. An agent that logs "Clicks and timing" and window titles on every endpoint gets a security review: what privileges it runs with, where the data goes, retention, and SOC 2 or ISO 27001. None of that is on these pages. "Window titles, hashed if you choose" means the default is unhashed, and the demo shows "Excel · tracker.xlsx" and "Slack · #ap-approvals" in clear. Those are content. Later, "SAP, Zendesk, Outlook and the rest, rebuilt for practice": nobody rebuilds ServiceNow with our customisations. Then the menu lists ten items for what the FAQ calls "two products, Barry Monitor and Barry RL." Blueprint is labelled "Step 1 · Barry Monitor." I can't tell what's the sensor, the app or the SKU. ServiceNow already sells process mining and Now Assist, and that's the comparison my CIO will ask for.

**Biggest question:** Security pack: agent architecture, data flow, retention, certifications, and how agents write into live systems.

**Scores:** Clarity 5 · Credibility 4 · Relevance 5 · **Intent: Maybe.** Only a technical session with their security lead. Not a sales call.

---

## 4. HR operations manager, Workday

**What Barry is:** "A monitoring tool that maps work by team so AI can take over parts of it." I could explain it, and I'd be the one explaining it to the works council, which is my problem.

**Journey.** **The story breaks at Data collection.** The page says "Shown by team. Never by person." Then, three cards later: "Status per laptop · See who is collecting and which laptops need an update or are paused." So someone can see per person who's paused the sensor. That's exactly the question a works council asks, and the page answers it both ways. "Clicks and timing" is also more than "which apps," and "if you choose" on hashing puts the privacy decision on me. On Ember the FAQ says it's trained on "Never email, chat or message content," but the table right above lists "Emails, chats and screenshots · Needs approval." Which is it? If I tell staff "never" and the product says "with approval," I lose trust I can't get back. For my own team, HR is "1,460 h" in a demo bar with no HR example, and Workday doesn't appear among the look-alike apps.

**Biggest question:** A DPIA template and a straight answer on per-person visibility, including admin views.

**Scores:** Clarity 7 · Credibility 4 · Relevance 3 · **Intent: No.** Not for my own team. I'd expect a request from Finance or IT and would want the privacy pack before any meeting.

---

## 5. Sales operations manager, HubSpot

**What Barry is:** "A back-office automation platform that measures time in apps and replaces the boring bits with AI agents." Yes, I could explain it, but I'd say "for finance."

**Journey.** Data collection: my reps live on their phones and in HubSpot's mobile app. A laptop sensor sees maybe half their day. **The story breaks at Blueprint:** "Sales · 2,240 h" shows up as a bar, and every activity under "What each activity should become" is tickets, invoices, customer replies and vendor bank details. Not one sales motion: no CRM hygiene, quoting, handoffs or lead routing. Then "4,200 AI can take · €9.3M worth a year" is a big round number with no method beyond "Valued at your own hourly cost." Who decided 36% of observed hours are AI-able? That's the number my CRO would ask about, and the page can't defend it. Process Intelligence and RL are invoice reconciliation again. "HubSpot" never appears. By RL I'd stopped reading for myself.

**Biggest question:** Does this work for revenue teams at all, and how is "AI can take" calculated?

**Scores:** Clarity 7 · Credibility 4 · Relevance 3 · **Intent: No.**

---

## 6. Logistics manager, 3PL, 200 staff

**What Barry is:** "A laptop tracker that finds office work AI can do and tests bots on it before they're used." I can explain it, but it covers maybe a quarter of my people.

**Journey.** **The story breaks at Data collection:** "Barry Monitor on every laptop." About 150 of my 200 staff are on the floor with RF scanners, forklifts and shared terminals in the dock office. No laptops, logins shared between shifts. The Blueprint of "every hour" would be the 50 people in customer service, transport planning and billing, and the page never says that. For that office team it is relevant: booking emails, carrier portals, re-keying from customer spreadsheets into the WMS. But the RL page's "SAP, Zendesk, Outlook and the rest, rebuilt for practice" doesn't mention a WMS, TMS or carrier portal. I don't believe a look-alike of a customer's EDI portal is realistic. "No integration project" also worries me: in logistics, everything is integration. The Agents section ("Posts invoices that match their order") doesn't say how an agent would book a slot in a carrier portal it doesn't own.

**Biggest question:** Does it work on shared terminals and with WMS/TMS and third-party portals, or only Microsoft and SAP desktops?

**Scores:** Clarity 7 · Credibility 4 · Relevance 4 · **Intent: Maybe.** A short call for the office side only.

---

## 7. Insurance claims team lead (12 handlers)

**What Barry is:** "It maps how my handlers work and trains AI agents on old claims until they score close to us." I could explain it to my manager.

**Journey.** Data collection: "10+ people per view" means my team of 12 just clears the bar, and two leavers would break it. Blueprint's five categories, from "Agent runs it" to "Keep it human," are a sensible way to talk about claims. **The story breaks at RL environments:** "pass only when they match your team" sits next to "With your rules 0.90 · Your team 0.94 · pass mark 0.85 · Passed." So it doesn't match my team. It's four points worse and passes anyway. Which is it? And "27 of 30 practice tasks checked": thirty claims is one afternoon for one handler. I'd want thousands, split by claim type, with the three failures shown, because in claims the failures are the complaints and the regulator letters. "Agents work through past cases" also means claim files with medical and personal data, which contradicts "Never content" without explaining how it's allowed. The home page's approvals table is reassuring ("Refund above €250 · Asks a person"), but I need to know who's accountable when an agent settles a claim wrong.

**Biggest question:** What is the score made of, on how many cases, and can I see where the agent failed?

**Scores:** Clarity 7 · Credibility 3 · Relevance 6 · **Intent: Maybe.**

---

## 8. Bank operations manager, payments

**What Barry is:** "An endpoint monitoring tool plus an AI agent platform that claims it can automate operations once agents pass a test." I could explain it, then list why our second line of defence would block it.

**Journey.** **The story breaks at Data collection:** "Window titles, hashed if you choose." In payments, window titles hold customer names, beneficiary names and sometimes IBANs. "If you choose" means the default leaks personal data into a vendor's cloud. The demo itself shows "Excel · tracker.xlsx" in clear. "EU or US hosting" isn't enough. I need DORA ICT third-party terms, an outsourcing register entry, SOC 2 Type II, pen tests and exit plans, and none of these pages mention any of it. After that it gets worse. "pass mark 0.85" for anything touching payments is not a control; my error tolerance is effectively zero, and four-eyes is a regulatory requirement, not a setting. Ember: "Full intelligence across the board" is marketing, and "Keeps learning … Ember updates" is a model-risk nightmare: a model that changes monthly needs revalidation each time. The FAQ's "Never email" against the table's "Emails, chats and screenshots · Needs approval" is a contradiction a regulator would find. One good sign: "Change vendor bank details · Asks a person."

**Biggest question:** Your regulatory pack: DORA, model risk governance for Ember, audit trail format, and default data handling.

**Scores:** Clarity 6 · Credibility 3 · Relevance 3 · **Intent: No.**

---

## 9. Procurement manager, manufacturer

**What Barry is:** "A tool that maps how purchasing and finance work across our apps and then puts AI agents on the repetitive steps." I could explain it to my plant controller.

**Journey.** Data collection and Blueprint read well. "Check vendor bank details · Keep it human" tells me someone thought about fraud. **The story breaks at Process Intelligence:** "Chase supplier by email" and "+3 steps nobody wrote down." Most of my team's day is Outlook: chasing confirmations, delivery dates and price changes. Barry sees "Outlook · Inbox · 2 min 10 s" and nothing else. How does it know which PO that email belonged to, or that it was a chase and not a newsletter? "Barry joins app and window events into cases by their order and timing" sounds like guessing. Real process mining that I've seen uses the PO number as the case ID from SAP tables. If the windows are hashed and the email isn't read, I don't see how a case is built. Ember then says it's trained on "your company's data," but the table says email "Needs approval" and the FAQ says "Never email." If email is excluded, it misses most of procurement.

**Biggest question:** How do you link Outlook and SAP activity into one PO case without reading content, and how accurate is it?

**Scores:** Clarity 7 · Credibility 4 · Relevance 6 · **Intent: Maybe.**

---

## 10. Shared services director, 300 FTE across 4 countries

**What Barry is:** "A work-intelligence and agent platform: measure where shared-services hours go, prove agents on safe copies, run the ones that pass, and measure savings against a baseline." I could explain it to my CFO. It's the clearest pitch in this space that I've seen in a while.

**Journey.** Data collection gets a lot right: works council first, "10+ people per view," EU hosting. With four councils in four countries that matters. Blueprint's "cautious, balanced, bold" postures and "Valued at your own hourly cost" are what I'd take to the board. Process Intelligence's "Written down vs what really happens" is the slide I'd steal. **The story breaks at RL environments:** "look-alike versions of your apps" and "SAP, Zendesk, Outlook and the rest, rebuilt for practice." Who builds the look-alike of our SAP, with four country configurations? How long does it take, and is it in the $500? And "past cases you choose to share" is a content-sharing decision that the privacy story on the first page never sets up. I need to know what data crosses that line. Agents has no real substance here: who runs them in production, how they authenticate, and who's liable. I'd also be compared against KYP.ai, Soroco and Celonis, and the pages don't say why Barry is different. Product naming ("two products, Barry Monitor and Barry RL," yet Blueprint says "Step 1 · Barry Monitor" and there's Ember, Shield and the app) will confuse procurement.

**Biggest question:** What does it take, in time, people and cost, to go from an approved process map to a live agent in our SAP, per country?

**Scores:** Clarity 8 · Credibility 5 · Relevance 8 · **Intent: Yes.**

---

## Group synthesis

**Where the story fails, ranked (count = personas out of 10 who hit it anywhere in the journey)**

1. **Metadata-only story vs content-hungry later steps** (5/10: AP, CS, Claims, Procurement, Shared services). Data collection: "Never what they type, see or say." RL: "Agents work through past cases." Blueprint: "Draft customer replies 31 h a week," with no explanation of how activity is labelled from metadata. PI: "joins app and window events into cases by their order and timing." *Fix:* Add one plain "What data each step needs" line to each page. Say that RL uses case records you export and approve, and say how activities and cases are identified.
2. **Agents step has no substance, and it contradicts "No integration project"** (5/10: AP, IT, Logistics, Claims, Shared services). Home: "Entry · Posts invoices that match their order" next to "Barry reads work across the apps your teams already use. No integration project." *Fix:* Say plainly that going live needs a connection to each system, list how it connects (API, RPA, MCP), name who builds it, and say who is accountable for an agent's mistake.
3. **Look-alike apps are not believable** (4/10: AP, IT, Logistics, Shared services). RL: "SAP, Zendesk, Outlook and the rest, rebuilt for practice." *Fix:* Say how a look-alike is built (from what, how long, who does it, cost), and show one with customised fields.
4. **Privacy wording undercuts itself** (4/10: CS, IT, HR, Bank). "Shown by team. Never by person." vs "Status per laptop · See who is collecting"; "Window titles, hashed if you choose"; the demo shows "tracker.xlsx" and "#ap-approvals" in clear. *Fix:* Make hashing the default, blur titles in the demo, and say who sees per-laptop status and why.
5. **Examples are all finance/invoices** (4/10: CS, HR, Sales, Logistics). *Fix:* Add one non-finance example per page (a support ticket, a sales handoff, a carrier booking).
6. **Ember data contradiction and vague claims** (3/10: HR, Bank, Procurement). Ember FAQ: "Never email, chat or message content" vs table "Emails, chats and screenshots · Needs approval"; "Full intelligence across the board." *Fix:* Pick one rule and use it on every page. Replace the slogan with what Ember does better and how that's measured.
7. **Score and pass mark don't add up** (3/10: CS, Claims, Bank). RL: "pass only when they match your team" vs "0.90 … Your team 0.94 · pass mark 0.85 · Passed · 27 of 30." *Fix:* Say "within X of your team," say what the score measures, and show a realistic case count and the failures.
8. **Headline value unproven** (2/10: CS, Sales). "4,200 AI can take · €9.3M worth a year." *Fix:* Show how "AI can take" is decided per activity.
9. **Product naming tangle** (2/10: IT, Shared services). "two products, Barry Monitor and Barry RL" vs ten menu items; "Step 1 · Barry Monitor." *Fix:* One line on what you buy versus what the steps are called.
10. **No security or compliance proof on these pages** (2/10: IT, Bank). *Fix:* A certification strip (SOC 2, ISO 27001, DORA terms) and a link to the security pack on Data collection.

**The step that loses the most people:** First breaks were Data collection 4 (IT, HR, Logistics, Bank), RL environments 3 (AP, Claims, Shared services), Blueprint 2 (CS, Sales) and Process Intelligence 1 (Procurement). Data collection loses the most people first, mostly risk owners and teams without laptops. RL environments loses the warmest buyers, the ones with relevance of 6 or more, and that's the more costly loss. RL is where "metadata only" meets "past cases" and "look-alike SAP," and the story stops adding up.

**What works and should not change:**
- The Blueprint's five-way verdict ("Agent runs it … Keep it human") and "Check vendor bank details · Keep it human." Several personas named these as signs of judgement.
- "Written down vs what really happens" and "Approvals in Slack, not SAP." This is instantly recognisable to AP, procurement and shared services.
- Works council first, by-team only, "10+ people per view," EU hosting.
- The approvals table ("Refund above €250 · Asks a person"; "Change vendor bank details").
- "Every hour saved is measured against your 30-day baseline" and the cheap, Blueprint-only pilot.
- The plain menu one-liners. Nobody was confused by the menu itself, only by product naming.

| Persona | Clarity | Credibility | Relevance | Intent | First break (page) |
|---|---|---|---|---|---|
| 1 AP manager, SAP | 7 | 4 | 9 | Yes | RL environments |
| 2 Customer service manager, Zendesk | 7 | 4 | 5 | Maybe | Blueprint |
| 3 IT service desk manager, ServiceNow | 5 | 4 | 5 | Maybe | Data collection |
| 4 HR operations manager, Workday | 7 | 4 | 3 | No | Data collection |
| 5 Sales operations manager, HubSpot | 7 | 4 | 3 | No | Blueprint |
| 6 Logistics manager, 3PL | 7 | 4 | 4 | Maybe | Data collection |
| 7 Insurance claims team lead | 7 | 3 | 6 | Maybe | RL environments |
| 8 Bank operations manager, payments | 6 | 3 | 3 | No | Data collection |
| 9 Procurement manager, manufacturer | 7 | 4 | 6 | Maybe | Process Intelligence |
| 10 Shared services director | 8 | 5 | 8 | Yes | RL environments |
| **Average** | **6.8** | **3.9** | **5.2** | 2 Yes · 5 Maybe · 3 No | |
