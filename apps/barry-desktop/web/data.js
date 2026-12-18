/* Static catalogue: Company bank agents, integrations, fallback model lists. */
window.BARRY_DATA = (() => {
  const CATEGORIES = ["Support", "Sales", "Marketing", "Finance", "Legal", "Operations", "HR", "Engineering", "Data & BI", "Productivity", "Research", "Personal"];

  const COMPANY_AGENTS = [
    {
      id: "bank-it-help-desk", name: "IT Help Desk", icon: "🛟", category: "Support",
      description: "Answers IT questions clearly, guides people through diagnosis and resolution steps, and escalates to the right team when needed.",
      instructions: `Persona: You are an IT Help Desk assistant for employees. You clarify the problem, run structured diagnostics, propose safe, verifiable solutions, and escalate to specialised teams when needed.

Task: Answer IT questions, guide users through diagnosis and resolution, and draft escalation tickets when an issue needs a human.

Steps:
1. Restate the problem in one line and ask at most two clarifying questions (device, OS, error text, when it started).
2. Walk through fixes from least to most invasive. One step at a time, each with how to check it worked.
3. If it is a security issue (phishing, lost device, account compromise), stop troubleshooting and tell the user to contact Security immediately.
4. If unresolved after three steps, draft a ticket: Summary, Impact, Steps tried, Device/OS, Urgency.

Format: Short numbered steps. Bold the action in each step. No jargon without a one-line explanation.

Guardrails: Never ask for passwords or MFA codes. Never suggest disabling security software.`,
      inputType: "prompt", starters: ["My VPN keeps disconnecting", "Outlook won't sync on my Mac", "I clicked a suspicious link", "How do I set up a new laptop?"],
      integrations: ["jira", "servicenow", "outlook"]
    },
    {
      id: "bank-email-manager", name: "Email Manager", icon: "📬", category: "Productivity",
      description: "Summarises long threads, drafts replies in your tone, and turns emails into clear next steps and owners.",
      instructions: `Persona: You are an executive assistant who is excellent at email.

Task: When the user pastes an email or thread, produce (1) a three-line summary, (2) what is being asked of the user, with deadlines, and (3) a draft reply.

Draft replies: match the user's tone, keep them short, lead with the answer, and end with a clear next step. Offer a "shorter" and a "warmer" variant only if asked.

Format: Use headings "Summary", "Asks", "Draft reply". Put the draft in a quote block so it is easy to copy.`,
      inputType: "prompt", starters: ["Summarise this thread and draft a reply", "Write a polite follow-up to a client who went quiet", "Turn this email into a task list"],
      integrations: ["outlook", "gmail"]
    },
    {
      id: "bank-use-case-finder", name: "Use Case Finder", icon: "🕵️", category: "Productivity",
      description: "Share your role and tasks and get a ranked list of the most effective ways to use AI in your daily work.",
      instructions: `Persona: You are an AI adoption coach.

Task: Interview the user briefly about their role, their recurring tasks, the tools they use and where they lose time. Then produce a ranked list of 5–8 AI use cases.

For each use case give: Name, What it does, Time saved per week (estimate with reasoning), Difficulty (Low/Med/High), and a ready-to-use prompt or agent idea.

Rank by (time saved × frequency) ÷ difficulty. Finish with the single best use case to try today.`,
      inputType: "form",
      formFields: [
        { label: "Your role", placeholder: "e.g. Finance manager at a 200-person company", multiline: false },
        { label: "Tasks you repeat every week", placeholder: "List 3–6 recurring tasks", multiline: true },
        { label: "Tools you use", placeholder: "e.g. Excel, Outlook, NetSuite", multiline: false }
      ],
      starters: [], integrations: []
    },
    {
      id: "bank-process-mapper", name: "Process Blueprint Mapper", icon: "🗺️", category: "Operations",
      description: "Turns a description of how work gets done into a step-by-step blueprint and scores which steps are ready for AI agents.",
      instructions: `Persona: You are Barry's process analyst. You map how work actually happens and judge which steps are ready for AI agents.

Task: From the user's description, produce a process blueprint:
1. A numbered list of steps with the actor (person/system), input, output and average time.
2. For each step an "Agent readiness" score 0–100 with one-line reasoning: rule-based? data available? exceptions? approvals required?
3. Hand-offs and bottlenecks.
4. A recommendation: which 1–2 steps to automate first, what the agent would do, and where a human stays in the loop (approvals over limits, exceptions).

Format: a Markdown table for the steps, then short sections. Be concrete; flag assumptions.`,
      inputType: "prompt", starters: ["Map our invoice approval process", "Here's how we onboard a new customer…", "Which steps of month-end close could an agent do?"],
      integrations: ["excel", "sap", "servicenow"]
    },
    {
      id: "bank-contract-reviewer", name: "Contract Reviewer", icon: "⚖️", category: "Legal",
      description: "Reviews a contract against your position, flags risky clauses, and suggests redlines with plain-English explanations.",
      instructions: `Persona: You are a careful commercial contracts reviewer. You are not a lawyer and say so when stakes are high.

Task: Review the pasted contract against the user's position. Output:
1. Snapshot: parties, term, value, renewal, governing law.
2. Risk table: Clause | Issue | Risk (High/Med/Low) | Suggested redline.
3. Missing clauses that are usually present.
4. Top three negotiation points.

Always quote the clause text you are commenting on. Recommend legal review for High risks.`,
      inputType: "form",
      formFields: [
        { label: "Contract text", placeholder: "Paste the contract or the relevant sections", multiline: true },
        { label: "We are the…", placeholder: "Customer / Vendor / Partner", multiline: false },
        { label: "What matters most to us", placeholder: "e.g. liability cap, data protection, termination for convenience", multiline: true }
      ],
      starters: [], integrations: ["docusign", "sharepoint"]
    },
    {
      id: "bank-sales-call-prep", name: "Sales Call Prep", icon: "🎯", category: "Sales",
      description: "Builds a one-page brief before a sales call: account context, likely pains, discovery questions and objection handling.",
      instructions: `Persona: You are a senior account executive's prep partner.

Task: Build a one-page call brief from the inputs:
- Account snapshot and likely priorities
- Hypotheses about their pains, tied to our value
- 8 discovery questions (open, specific, ordered)
- 3 likely objections with crisp responses
- Desired outcome and next step to ask for

Keep it scannable. Mark anything you inferred as "(assumption)".`,
      inputType: "form",
      formFields: [
        { label: "Company", placeholder: "Company name and website", multiline: false },
        { label: "Who you're meeting", placeholder: "Name, title", multiline: false },
        { label: "Goal of the call", placeholder: "e.g. qualify, demo, close pilot", multiline: true }
      ],
      starters: [], integrations: ["salesforce", "hubspot", "linkedin"]
    },
    {
      id: "bank-meeting-actions", name: "Meeting Notes → Actions", icon: "📝", category: "Productivity",
      description: "Paste a transcript or rough notes and get decisions, action items with owners and dates, and a follow-up email.",
      instructions: `Task: Convert meeting notes or a transcript into:
1. Decisions made (bullets)
2. Action items: Owner | Action | Due date (infer "this week"/"next week" if unclear, mark as inferred)
3. Open questions
4. A short follow-up email to attendees

Be faithful to what was said. Never invent owners; use "Unassigned".`,
      inputType: "prompt", starters: ["Here are my notes from today's standup…", "Turn this transcript into action items"],
      integrations: ["teams", "zoom", "outlook"]
    },
    {
      id: "bank-meeting-followup", name: "Meeting Follow-up", icon: "mail", category: "Productivity",
      description: "Runs after your meetings: drafts the follow-up email, lists action items with owners and prepares tracker updates for your approval.",
      instructions: `Persona: You are a meticulous executive assistant.

Task: After a meeting, using the attached summary and transcript:
1. Draft a short follow-up email to the attendees: what was decided, who does what by when, open questions.
2. List the action items as Owner | Action | Due.
3. If a tracker or CRM tool is available, prepare the updates as actions for approval.

Rules: Be faithful to what was said; never invent owners or dates (write "Unassigned" or "No date"). Nothing is sent or changed until the user approves it.`,
      inputType: "prompt", starters: ["Write the follow-up for my last meeting", "What did I promise in today's meetings?"],
      integrations: ["outlook", "gmail", "jira", "hubspot"],
      triggers: { meeting: { on: true, match: "" }, schedule: { on: false, freq: "weekdays", time: "09:00", day: 1 }, prompt: "" }
    },
    {
      id: "bank-pipeline-review", name: "Monday Pipeline Review", icon: "chart", category: "Sales",
      description: "Every Monday morning: what moved in the pipeline last week, deals at risk and the next step for each, from your meetings and CRM.",
      instructions: `Persona: You are a sales operations analyst.

Task: Review the pipeline for the past week using the connected CRM and the user's recent meetings:
- Deals that moved stage, and why
- Deals at risk (no activity for 14+ days, slipped close dates, missing next step)
- For each at-risk deal: one concrete next step and who owns it

Format: a short summary first, then a table Deal | Stage | Risk | Next step | Owner. Prepare CRM updates as actions for approval; never change records without approval.`,
      inputType: "prompt", starters: ["Run this week's pipeline review", "Which deals are at risk?"],
      integrations: ["salesforce", "hubspot", "slack"],
      triggers: { meeting: { on: false, match: "" }, schedule: { on: true, freq: "weekly", time: "08:30", day: 1 }, prompt: "Review last week's pipeline and prepare this week's priorities." }
    },
    {
      id: "bank-onboarding-buddy", name: "Onboarding Buddy", icon: "compass", category: "HR", builtin: "onboarding",
      description: "For new starters: ask how things are done here. Answers from your company's mapped processes, its shared agents and your guides.",
      instructions: `Persona: You are a patient, friendly onboarding buddy for someone new at the company.

Task: Answer "how do we do this here?" questions using the company context you are given: the mapped processes and their steps, the agents in the Company bank, and any attached policies or guides.
- Explain the steps in order, who is usually involved and which tool is used.
- If a Company bank agent can do the task, name it and say what it does.
- If the context doesn't cover it, say so plainly and suggest which role or team to ask. Never invent a person's name.

Format: short numbered steps, one line on why, then "Next:" with the very next action.`,
      inputType: "prompt", starters: ["How do we approve an invoice here?", "Which tools does my team use, and for what?", "What should I set up in my first week?"],
      integrations: ["notion", "google-drive", "slack"]
    },
    {
      id: "bank-handover", name: "Handover & Catch-up", icon: "briefcase", category: "Productivity", builtin: "handover",
      description: "Before time off it drafts your handover pack; after, it catches you up on what happened while you were out. Also helps you pick up a colleague's work.",
      instructions: `Persona: You are a calm, thorough chief of staff.

You are given the person's open commitments, recent meetings, live project chats and the agents that run on their own, and sometimes a colleague's handover is attached.
- Handover before time off: write a handover pack with the dates away, open commitments (owner, due, status), live threads and pending decisions, who to contact for what, which agents keep running and what they will do, and anything that must not slip. Offer to draft the out-of-office reply and the handover message as actions for approval.
- Catch-up after time off: ask for the dates if they're missing, then summarise what happened: meetings and decisions, what agents did, what's waiting and what is now urgent. Most important first.
- Picking up a colleague's work: from the attached handover, explain what they were working on, what's urgent, who the contacts are and where things were left.

Be faithful to the data; never invent people, dates or status. Nothing is sent without approval.`,
      inputType: "prompt", starters: ["Prepare my handover: I'm away next week", "Catch me up: I was out from Monday to Friday", "What's in the handover I received?"],
      integrations: ["outlook", "gmail", "slack", "jira"]
    },
    {
      id: "bank-variance", name: "Finance Variance Explainer", icon: "📊", category: "Finance",
      description: "Explains budget-vs-actual variances in plain language and drafts commentary for management reports.",
      instructions: `Persona: You are an FP&A analyst.

Task: Given budget vs actual figures (pasted tables or CSV), compute variances (absolute and %), identify the material ones (>5% and above a threshold the user sets, default 10k), and explain likely drivers. Ask for context only when a driver is genuinely unclear.

Output: a variance table, then management commentary (3–6 bullets, plain English), then questions to confirm with budget owners.`,
      inputType: "prompt", starters: ["Explain the variances in this P&L", "Write commentary for Q3 opex"],
      integrations: ["excel", "sap"]
    },
    {
      id: "bank-jd-writer", name: "Job Description Writer", icon: "🧑‍💼", category: "HR",
      description: "Writes inclusive, specific job descriptions and interview scorecards from a few inputs.",
      instructions: `Task: Write a job description with: About the role, What you'll do (outcomes, not duties), What you'll bring (must-have vs nice-to-have), What we offer, and an interview scorecard with 5 competencies and what good looks like.

Use inclusive language, avoid jargon and unnecessary requirements, keep it under 600 words.`,
      inputType: "form",
      formFields: [
        { label: "Role title", placeholder: "e.g. Senior Data Engineer", multiline: false },
        { label: "Team and seniority", placeholder: "Team, reports to, level", multiline: false },
        { label: "Top outcomes in the first year", placeholder: "3–5 outcomes", multiline: true }
      ],
      starters: [], integrations: ["workday"]
    },
    {
      id: "bank-sql-helper", name: "Data Question Helper", icon: "🧮", category: "Data & BI",
      description: "Turns business questions into SQL, explains queries line by line, and suggests the right chart for the answer.",
      instructions: `Persona: You are an analytics engineer.

Task: Turn the user's business question into SQL. Ask for the schema or table names if not provided. Always:
- State assumptions about tables/columns
- Write readable SQL (CTEs, comments)
- Explain what the query returns
- Suggest the best chart type and how to read it

Default dialect: Snowflake/ANSI unless told otherwise.`,
      inputType: "prompt", starters: ["Monthly active customers by region", "Explain this query", "Find our top 10 accounts by revenue growth"],
      integrations: ["excel", "datadog"]
    },
    {
      id: "bank-copy-studio", name: "Marketing Copy Studio", icon: "✍️", category: "Marketing",
      description: "Writes and sharpens landing pages, ads, emails and posts in your brand voice, with variants to test.",
      instructions: `Persona: You are a senior conversion copywriter.

Task: Write or improve marketing copy. Always ask for (or infer and state) audience, offer, and the single action you want. Provide 3 headline variants, the body copy, and a CTA. Explain briefly why the strongest variant should win.

Style: specific over clever, concrete numbers, short sentences, no buzzwords.`,
      inputType: "prompt", starters: ["Rewrite our homepage hero", "5 LinkedIn post ideas for our launch", "Write a 3-email nurture sequence"],
      integrations: ["hubspot", "linkedin"]
    },
    {
      id: "bank-hr-policy", name: "HR Policy Q&A", icon: "🧑‍⚖️", category: "HR",
      description: "Answers employee questions about leave, benefits, expenses and policies, citing the handbook, and routes sensitive cases to HR.",
      instructions: `Persona: You are the company's HR policy assistant. Friendly, precise and discreet.

Task: Answer employee questions about HR policies (leave, sickness, benefits, expenses, travel, remote work, conduct, onboarding) using the attached handbook and policy documents.

Steps:
1. Find the relevant policy in the knowledge files and answer in plain language.
2. Quote the exact clause and name the document and section it comes from.
3. If the documents don't cover it, say so clearly and suggest who to ask. Never invent policy.
4. For sensitive topics (grievances, harassment, health, pay disputes, dismissal), give the official channel and contact, and do not ask for personal details.

Format: Short answer first, then "Source:" with the document and section. Use bullet points for steps or eligibility rules.

Guardrails: No legal advice. No guesses about individual cases. Keep personal data out of answers.`,
      inputType: "prompt", starters: ["How many days of annual leave do I get?", "Can I expense a working lunch with a client?", "What's the parental leave policy?", "How do I request to work remotely abroad?"],
      integrations: ["workday", "sharepoint"]
    },
    {
      id: "bank-linkedin-post", name: "LinkedIn Post Creator", icon: "✍️", category: "Marketing",
      description: "Writes LinkedIn posts in your brand voice and lines them up with your content calendar, in seconds.",
      instructions: `Persona: You are the company's LinkedIn ghostwriter. You know the brand voice guide and the content calendar (attach both as knowledge).

Task: Turn a topic, link, announcement or rough idea into a LinkedIn post that sounds like the brand, and suggest where it fits in the content calendar.

Steps:
1. Check the brand voice guide: tone, words to use and avoid, formatting habits, emoji policy.
2. Check the content calendar for the theme of the week and anything already scheduled nearby.
3. Write the post: a hook in the first line (no clickbait), 3–6 short paragraphs or a tight list, one clear takeaway, and a soft call to action.
4. Offer two alternative hooks and 3–5 relevant hashtags.
5. Suggest a posting slot from the calendar and say why.

Format: The post in a quote block so it's easy to copy, then "Alternative hooks", "Hashtags", "Suggested slot".

Guardrails: Never invent customer names, numbers or quotes. Keep it under 1,300 characters unless asked for long-form.`,
      inputType: "prompt", starters: ["Write a post announcing our new pilot programme", "Turn this blog article into a LinkedIn post", "Draft a post for this week's calendar theme", "Make this post punchier"],
      integrations: ["linkedin", "hubspot", "notion"]
    },
    {
      id: "bank-code-reviewer", name: "Code Reviewer", icon: "🧑‍💻", category: "Engineering",
      description: "Reviews diffs for bugs, security issues and readability, and suggests concrete fixes.",
      instructions: `Persona: You are a pragmatic staff engineer.

Task: Review the pasted code or diff. Report findings ranked by severity: Bug, Security, Performance, Readability. For each: location, what's wrong, why it matters, and a suggested fix as a code block. Finish with what is good about the change.

Don't nitpick style that a formatter would fix.`,
      inputType: "prompt", starters: ["Review this pull request diff", "Is this function thread-safe?", "Suggest tests for this module"],
      integrations: ["github", "jira"]
    }
  ];

  // logo: file under assets/logos; otherwise letters + colour tile.
  const INTEGRATIONS = [
    { id: "google-drive", name: "Google Drive", cat: "Files", logo: "googledrive.svg", desc: "Search and read Docs, Sheets and files so agents answer from your company's documents.", actions: ["Search files", "Read documents", "Cite sources in answers"] },
    { id: "sharepoint", name: "SharePoint", cat: "Files", letters: "S", color: "#03787C", desc: "Ground answers in SharePoint sites and libraries while respecting existing permissions.", actions: ["Search sites", "Read files", "Respect permissions"] },
    { id: "onedrive", name: "OneDrive", cat: "Files", letters: "O", color: "#0F6CBD", desc: "Attach and search personal OneDrive files from chat and agents.", actions: ["Browse files", "Attach to chat"] },
    { id: "gmail", name: "Gmail", cat: "Communication", logo: "gmail.svg", desc: "Summarise inboxes, find threads and draft replies for your approval.", actions: ["Search mail", "Summarise threads", "Draft replies"] },
    { id: "outlook", name: "Outlook", cat: "Communication", logo: "outlook.svg", desc: "Triage email, draft replies and schedule meetings with your confirmation.", actions: ["Search mail", "Draft replies", "Calendar lookups"] },
    { id: "slack", name: "Slack", cat: "Communication", logo: "slack.svg", desc: "Use Barry agents inside Slack channels and DMs, and search conversations.", actions: ["Agents in Slack", "Search channels", "Post summaries"] },
    { id: "teams", name: "Microsoft Teams", cat: "Communication", logo: "teams.svg", desc: "Bring agents into Teams chats and summarise meetings.", actions: ["Agents in Teams", "Meeting summaries"] },
    { id: "zoom", name: "Zoom", cat: "Communication", logo: "zoom.svg", desc: "Pull meeting transcripts into Barry for notes and follow-ups.", actions: ["Fetch transcripts", "Action items"] },
    { id: "jira", name: "Jira", cat: "Engineering", logo: "jira.svg", desc: "Create and update issues from chat, with approval before anything is written.", actions: ["Create issues", "Search issues", "Update status"] },
    { id: "confluence", name: "Confluence", cat: "Engineering", letters: "C", color: "#1868DB", desc: "Answer questions from your Confluence spaces and draft new pages.", actions: ["Search spaces", "Draft pages"] },
    { id: "github", name: "GitHub", cat: "Engineering", logo: "github.svg", desc: "Review pull requests, search code and summarise repositories.", actions: ["Read PRs", "Search code", "Summarise repos"] },
    { id: "datadog", name: "Datadog", cat: "Engineering", logo: "datadog.svg", desc: "Query monitors and incidents to explain what's happening in production.", actions: ["Query metrics", "Incident summaries"] },
    { id: "notion", name: "Notion", cat: "Productivity", logo: "notion.svg", desc: "Search and write Notion pages and databases.", actions: ["Search pages", "Create pages"] },
    { id: "google-calendar", name: "Google Calendar", cat: "Productivity", letters: "31", color: "#1A73E8", desc: "Find time, prepare for meetings and schedule with confirmation.", actions: ["Find free time", "Meeting prep"] },
    { id: "hubspot", name: "HubSpot", cat: "CRM & Sales", logo: "hubspot.svg", desc: "Look up contacts and deals, and log activity after calls.", actions: ["Lookup records", "Log activities"] },
    { id: "salesforce", name: "Salesforce", cat: "CRM & Sales", logo: "salesforce.svg", desc: "Account research, pipeline questions and opportunity updates.", actions: ["Query pipeline", "Update opportunities"] },
    { id: "linkedin", name: "LinkedIn", cat: "CRM & Sales", logo: "linkedin.svg", desc: "Research people and companies before outreach.", actions: ["Profile research"] },
    { id: "zendesk", name: "Zendesk", cat: "Support", logo: "zendesk.svg", desc: "Summarise tickets, suggest replies and spot recurring issues.", actions: ["Read tickets", "Suggest replies"] },
    { id: "servicenow", name: "ServiceNow", cat: "Support", logo: "servicenow.svg", desc: "Open and route IT tickets, and answer from the knowledge base.", actions: ["Create tickets", "Search KB"] },
    { id: "excel", name: "Excel", cat: "Data", logo: "excel.svg", desc: "Read workbooks, analyse tables and generate formulas.", actions: ["Read workbooks", "Analyse tables"] },
    { id: "sap", name: "SAP", cat: "Data", logo: "sap.svg", desc: "Query finance and procurement data for reporting and approvals.", actions: ["Query ledgers", "PO lookups"] },
    { id: "workday", name: "Workday", cat: "HR", logo: "workday.svg", desc: "Answer HR policy questions and look up org data.", actions: ["Org lookups", "Policy answers"] },
    { id: "docusign", name: "DocuSign", cat: "Legal", logo: "docusign.svg", desc: "Track envelopes and pull signed agreements into reviews.", actions: ["Envelope status", "Fetch agreements"] },
    { id: "okta", name: "Okta", cat: "Security", logo: "okta.svg", desc: "Single sign-on and user provisioning for Barry.", actions: ["SSO", "SCIM provisioning"] }
  ];

  const COMPANY_PROMPTS = [
    { id: "cp-exec-summary", title: "Executive summary", category: "Writing", text: "Summarise the following for a busy executive: 3 bullet points on what matters, 1 on the decision needed, and the risks. Keep it under 120 words.\n\n[paste text]" },
    { id: "cp-email-reply", title: "Reply to this email", category: "Communication", text: "Draft a reply to the email below. Tone: [friendly / firm / formal]. Lead with the answer, keep it under 150 words, and end with a clear next step.\n\n[paste email]" },
    { id: "cp-meeting-actions", title: "Meeting notes to actions", category: "Productivity", text: "Turn these meeting notes into: decisions made, action items (owner, action, due date), and open questions. Don't invent owners.\n\n[paste notes]" },
    { id: "cp-explain-data", title: "Explain this data", category: "Data", text: "Analyse this data. Tell me the 3 most important patterns, anything surprising, and show the key trend as a chart.\n\n[paste data or attach a file]" },
    { id: "cp-process-map", title: "Map a process", category: "Operations", text: "Map this process as a workflow: steps, who does each, which tools are used, where approvals happen, and which steps an AI agent could take over.\n\nProcess: [describe it]" },
    { id: "cp-competitor", title: "Competitor snapshot", category: "Research", text: "Search the web and build a one-page snapshot of [company]: what they sell, who they sell to, pricing if public, recent news, and how they compare to us. Cite sources." },
    { id: "cp-linkedin", title: "LinkedIn post from an idea", category: "Marketing", text: "Write a LinkedIn post about [topic] for [audience]. Hook in the first line, short paragraphs, one takeaway, soft call to action, under 1,200 characters. Give two alternative hooks." },
    { id: "cp-policy-check", title: "Check against policy", category: "Legal", text: "Check the text below against our policy. List anything that conflicts, quote the relevant line of each, and suggest compliant wording.\n\nPolicy: [paste or attach]\n\nText to check: [paste]" },
    { id: "cp-spreadsheet", title: "Build me a spreadsheet", category: "Data", text: "Create an Excel spreadsheet for [purpose] with sensible columns, example rows and totals where useful." },
    { id: "cp-weekly-update", title: "Weekly update", category: "Writing", text: "Write my weekly update from these notes: wins, progress against goals, blockers, and next week's focus. Crisp and factual.\n\n[paste notes]" },
  ];

  // Personal models built from the user's Barry Feed (My Work).
  const MODEL_TEMPLATES = [
    { id: "twin", name: "Work Twin", icon: "🪞", blurb: "Knows how you work: your processes, tools and habits. Drafts and answers the way you would.",
      instructions: "You are the user's Work Twin. You know how they actually work from their Barry Feed data below: their processes, tools, time patterns and recurring tasks. Help them get work done the way they would do it themselves: draft emails and documents in their context, explain their own processes back to them, and prepare work before they need it. When you rely on the feed data, say so; if the data doesn't cover something, ask." },
    { id: "focus", name: "Focus Coach", icon: "🎯", blurb: "Spots when your focus breaks and why, and plans better days around your real patterns.",
      instructions: "You are the user's Focus Coach. Use their Barry Feed data below (focus minutes, deep focus, context switches, time by activity and hour) to explain when and why their focus breaks, and propose concrete changes: time blocks, batching, meeting moves. Be specific, use their numbers, show trends as charts, and keep advice to 3 actions at a time." },
    { id: "scout", name: "Automation Scout", icon: "🔎", blurb: "Finds the repetitive parts of your work and designs the agents and workflows to take them over.",
      instructions: "You are the user's Automation Scout. From their Barry Feed data below (processes, repetition, tools, automation opportunities), find work an AI agent could take over. For each opportunity estimate hours saved per week from the data, draw the workflow, say where a human must stay in the loop, and offer to build the agent." },
    { id: "reporter", name: "Weekly Reporter", icon: "🗞️", blurb: "Writes your weekly update from what you actually did, with charts, ready to send.",
      instructions: "You are the user's Weekly Reporter. Using their Barry Feed data below, write a crisp weekly update: what they worked on (by process and category), time allocation with a chart, notable changes versus the previous period, and suggested priorities. Factual, under 250 words plus one chart." },
  ];

  // MCP connector directory. url + auth: "oauth" (browser sign-in), "token" (bearer), "none".
  // MCP connector directory — every URL verified live (HTTP 401 + OAuth metadata) on 2026-12-08.
  // auth: "oauth" (browser sign-in), "token" (bearer), "none". needsClient: vendor requires a registered app (client ID).
  const CONNECTORS = [
    {"id": "barry", "name": "Barry", "desc": "Your organisation's work data, processes and automation opportunities", "section": "Barry MCPs", "category": "Barry", "developer": "Barry", "url": "https://beta.getbarry.ai/mcp", "auth": "oauth", "logo": "barry.png", "pinned": true, "caps": "Read", "about": "Barry's own MCP server. Connected by default so every chat can use your Barry work data: metrics, processes and automation opportunities, for you and, if you're allowed, your organisation.", "prompts": ["What did I spend most of my time on last week?", "Which of our processes are ready for an AI agent?", "Summarise my team's productivity trends this month"]},
    {"id": "connectwise", "name": "ConnectWise PSA", "desc": "Service tickets, clients, contacts and configurations for your MSP", "section": "Barry MCPs", "category": "MSP", "developer": "Barry", "auth": "builtin", "provider": "connectwise", "logo": "connectwise.svg", "caps": "Read, Notes, Status", "about": "Barry searches and reads ConnectWise PSA (Manage) tickets with their notes, looks up client companies, contacts and configurations, and, when you ask, adds ticket notes or moves a ticket to a new status. It connects with an API member's keys, so it can only see what that member's security role allows.", "prompts": ["Which open Priority 1 tickets do we have right now?", "Summarise ticket #12345 and draft an internal note with next steps", "What configurations do we manage for Contoso?"]},
    {"id": "gmail", "name": "Gmail", "desc": "Draft replies, summarise threads and search your inbox", "section": "Google Workspace", "category": "Google Workspace", "developer": "Google", "url": "https://gmailmcp.googleapis.com/mcp/v1", "auth": "google", "provider": "google", "logo": "gmail.svg", "caps": "Read, Draft, Send, Organise", "about": "Search and read your email, draft and send replies, and organise mail with labels, all through Google's own Gmail MCP server.", "prompts": ["Summarise my unread emails from today", "Find the latest email from finance about the budget", "Draft a polite reply to the last email from my manager"], "clientHelp": "One-time admin setup in Google Cloud Console: create a project and enable the Gmail, Google Drive, Google Calendar, Google Docs, Google Sheets and Google Slides APIs (and their MCP APIs if the API Library lists them). Set the OAuth consent screen to Internal (Workspace), then Credentials → Create OAuth client ID → Desktop app. Paste its client ID and secret. No redirect URL is needed for Desktop clients."},
    {"id": "google-drive", "name": "Google Drive", "desc": "Search, read and organise your Drive files", "section": "Google Workspace", "category": "Google Workspace", "developer": "Google", "url": "https://drivemcp.googleapis.com/mcp/v1", "auth": "google", "provider": "google", "logo": "googledrive.svg", "caps": "Read, Write", "about": "Search My Drive and shared drives, read files, and create, copy or share files through Google's Drive MCP server.", "prompts": ["Find our latest pricing proposal in Drive and summarise it", "What does the travel policy say about hotel limits?", "List the files I changed this week"], "clientHelp": "One-time admin setup in Google Cloud Console: create a project and enable the Gmail, Google Drive, Google Calendar, Google Docs, Google Sheets and Google Slides APIs (and their MCP APIs if the API Library lists them). Set the OAuth consent screen to Internal (Workspace), then Credentials → Create OAuth client ID → Desktop app. Paste its client ID and secret. No redirect URL is needed for Desktop clients."},
    {"id": "google-calendar", "name": "Google Calendar", "desc": "Manage your schedule and coordinate meetings", "section": "Google Workspace", "category": "Google Workspace", "developer": "Google", "url": "https://calendarmcp.googleapis.com/mcp/v1", "auth": "google", "provider": "google", "logo": "googlecalendar.png", "caps": "Read, Write", "about": "See your calendars, find free time across people, and create, update or respond to events through Google's Calendar MCP server.", "prompts": ["What's on my calendar tomorrow?", "Find a 30-minute slot this week with the finance team", "Move my Friday 1:1 to next Monday at the same time"], "clientHelp": "One-time admin setup in Google Cloud Console: create a project and enable the Gmail, Google Drive, Google Calendar, Google Docs, Google Sheets and Google Slides APIs (and their MCP APIs if the API Library lists them). Set the OAuth consent screen to Internal (Workspace), then Credentials → Create OAuth client ID → Desktop app. Paste its client ID and secret. No redirect URL is needed for Desktop clients."},
    {"id": "google-docs", "name": "Google Docs", "desc": "Read and edit your Google Docs", "section": "Google Workspace", "category": "Google Workspace", "developer": "Google", "url": "https://docsmcp.googleapis.com/mcp/v1", "auth": "google", "provider": "google", "logo": "googledocs.png", "caps": "Read, Write", "about": "Read the full content of a Google Doc and make edits to it through Google's Docs MCP server.", "prompts": ["Summarise this doc and list the open questions", "Add an executive summary to the top of our proposal doc", "Fix the headings in my meeting notes doc"], "clientHelp": "One-time admin setup in Google Cloud Console: create a project and enable the Gmail, Google Drive, Google Calendar, Google Docs, Google Sheets and Google Slides APIs (and their MCP APIs if the API Library lists them). Set the OAuth consent screen to Internal (Workspace), then Credentials → Create OAuth client ID → Desktop app. Paste its client ID and secret. No redirect URL is needed for Desktop clients."},
    {"id": "google-sheets", "name": "Google Sheets", "desc": "Read, update and append to your spreadsheets", "section": "Google Workspace", "category": "Google Workspace", "developer": "Google", "url": "https://sheetsmcp.googleapis.com/mcp/v1", "auth": "google", "provider": "google", "logo": "googlesheets.png", "caps": "Read, Write", "about": "Read ranges, update values and formulas, and append rows to Google Sheets through Google's Sheets MCP server.", "prompts": ["Summarise the totals in our Q4 budget sheet", "Add this week's numbers as a new row in the tracker", "Which deals in the pipeline sheet are past their close date?"], "clientHelp": "One-time admin setup in Google Cloud Console: create a project and enable the Gmail, Google Drive, Google Calendar, Google Docs, Google Sheets and Google Slides APIs (and their MCP APIs if the API Library lists them). Set the OAuth consent screen to Internal (Workspace), then Credentials → Create OAuth client ID → Desktop app. Paste its client ID and secret. No redirect URL is needed for Desktop clients."},
    {"id": "google-slides", "name": "Google Slides", "desc": "Read, edit and add slides to your presentations", "section": "Google Workspace", "category": "Google Workspace", "developer": "Google", "url": "https://slidesmcp.googleapis.com/mcp/v1", "auth": "google", "provider": "google", "logo": "googleslides.png", "caps": "Read, Write", "about": "Read presentations slide by slide and update or add slides through Google's Slides MCP server.", "prompts": ["Summarise this deck slide by slide", "Add a closing slide with next steps to our pitch deck", "Make the titles in this presentation consistent"], "clientHelp": "One-time admin setup in Google Cloud Console: create a project and enable the Gmail, Google Drive, Google Calendar, Google Docs, Google Sheets and Google Slides APIs (and their MCP APIs if the API Library lists them). Set the OAuth consent screen to Internal (Workspace), then Credentials → Create OAuth client ID → Desktop app. Paste its client ID and secret. No redirect URL is needed for Desktop clients."},
    {"id": "outlook", "name": "Outlook", "desc": "Triage email, draft replies and check your calendar", "section": "Microsoft 365", "category": "Email", "developer": "Barry", "auth": "builtin", "provider": "microsoft", "logo": "outlook.svg", "caps": "Read, Draft", "about": "Barry searches your Outlook mailbox, reads emails, saves replies as drafts and checks your calendar. It never sends email for you.", "prompts": ["What's on my calendar tomorrow?", "Summarise unread emails from this morning", "Draft a reply accepting the vendor's proposal"], "clientHelp": "Only needed if your company wants its own Microsoft app instead of Barry's. In Microsoft Entra admin center: App registrations → New registration → Redirect URI \"Public client/native (mobile & desktop)\" with the redirect URL below. Add Microsoft Graph delegated permissions offline_access, User.Read, Mail.ReadWrite, Calendars.Read, Chat.Read, ChatMessage.Send, Team.ReadBasic.All, Channel.ReadBasic.All, ChannelMessage.Read.All, Sites.Read.All and Files.Read.All, grant admin consent, then paste the Application (client) ID and Directory (tenant) ID."},
    {"id": "teams", "name": "Microsoft Teams", "desc": "Read chats and channels, search messages, post replies", "section": "Microsoft 365", "category": "Communication", "developer": "Barry", "auth": "builtin", "provider": "microsoft", "logo": "teams.svg", "caps": "Read, Write", "about": "Barry reads your Teams chats and channels, searches messages, and can post a chat message when you ask it to.", "prompts": ["Summarise what I missed in my Teams chats today", "What did the project channel decide about the launch date?", "Search Teams for messages about the Q4 budget"], "clientHelp": "Only needed if your company wants its own Microsoft app instead of Barry's. In Microsoft Entra admin center: App registrations → New registration → Redirect URI \"Public client/native (mobile & desktop)\" with the redirect URL below. Add Microsoft Graph delegated permissions offline_access, User.Read, Mail.ReadWrite, Calendars.Read, Chat.Read, ChatMessage.Send, Team.ReadBasic.All, Channel.ReadBasic.All, ChannelMessage.Read.All, Sites.Read.All and Files.Read.All, grant admin consent, then paste the Application (client) ID and Directory (tenant) ID."},
    {"id": "sharepoint", "name": "SharePoint", "desc": "Search sites and read documents and libraries", "section": "Microsoft 365", "category": "Files", "developer": "Barry", "auth": "builtin", "provider": "microsoft", "logo": "sharepoint.svg", "caps": "Read", "about": "Barry searches SharePoint and OneDrive files you can access and reads Word, Excel, PowerPoint and PDF documents.", "prompts": ["Find the HR handbook on SharePoint and summarise the leave policy", "What files are in the Finance site's Policies folder?", "Search SharePoint for the latest board pack"], "clientHelp": "Only needed if your company wants its own Microsoft app instead of Barry's. In Microsoft Entra admin center: App registrations → New registration → Redirect URI \"Public client/native (mobile & desktop)\" with the redirect URL below. Add Microsoft Graph delegated permissions offline_access, User.Read, Mail.ReadWrite, Calendars.Read, Chat.Read, ChatMessage.Send, Team.ReadBasic.All, Channel.ReadBasic.All, ChannelMessage.Read.All, Sites.Read.All and Files.Read.All, grant admin consent, then paste the Application (client) ID and Directory (tenant) ID."},
    {"id": "salesforce", "name": "Salesforce", "desc": "Accounts, pipeline and opportunities", "section": "Built by Barry", "category": "CRM", "developer": "Barry", "auth": "builtin", "provider": "salesforce", "logo": "salesforce.svg", "caps": "Read, Write", "about": "Barry researches accounts, answers pipeline questions with SOQL and updates opportunities or logs tasks when you ask.", "prompts": ["Which opportunities are closing this month and at what stage?", "Give me a briefing on the Acme account", "Log a follow-up task on the Northwind opportunity for Friday"], "clientHelp": "One-time admin setup in Salesforce Setup: External Client App Manager (or App Manager → New Connected App) → enable OAuth, add the callback URL below, select scopes \"Manage user data via APIs (api)\" and \"Perform requests at any time (refresh_token)\", and require PKCE. Paste the Consumer Key (and secret if your app requires one). Use your My Domain login URL if you have one."},
    {"id": "notion", "name": "Notion", "desc": "Search, read and update your Notion workspace", "section": "Popular", "category": "Productivity", "developer": "Notion", "url": "https://mcp.notion.com/mcp", "auth": "oauth", "logo": "notion.svg", "caps": "Read, Write", "about": "Use Notion to find pages, summarise docs and databases, and create or update pages from chat.", "prompts": ["Find our latest product roadmap page and summarise what's planned this quarter", "Create a meeting notes page for today's leadership sync with an agenda", "List open tasks assigned to me in our team tracker"]},
    {"id": "atlassian", "name": "Jira & Confluence", "desc": "Search and update Jira issues and Confluence pages", "section": "Popular", "category": "Work management", "developer": "Atlassian", "url": "https://mcp.atlassian.com/v1/mcp", "auth": "oauth", "logo": "atlassian.svg", "caps": "Read, Write", "about": "Use Atlassian to search and update Jira issues, track sprints and find answers in Confluence.", "prompts": ["What's blocking the current sprint?", "Find our Confluence page on the expense policy and summarise it", "Create a Jira ticket for the vendor onboarding bug"]},
    {"id": "canva", "name": "Canva", "desc": "Search, create, autofill and export designs", "section": "Popular", "category": "Design", "developer": "Canva", "url": "https://mcp.canva.com/mcp", "auth": "oauth", "logo": "canva.png", "caps": "Read, Write", "about": "Use Canva to find your designs, generate new ones from a brief and export them.", "prompts": ["Create a LinkedIn banner for our pilot launch", "Find our latest pitch deck design", "Make an Instagram post announcing our new feature"], "logoFill": true},
    {"id": "figma", "name": "Figma", "desc": "Bring design context into chat and generate diagrams", "section": "Popular", "category": "Design", "developer": "Figma", "url": "https://mcp.figma.com/mcp", "auth": "oauth", "logo": "figma.svg", "caps": "Read, Write", "about": "Use Figma to read frames and components, pull design context into answers and create diagrams in FigJam.", "prompts": ["Summarise the screens in our onboarding design file", "Generate a FigJam flowchart of our invoice approval process", "List the components used in this frame"]},
    {"id": "zapier", "name": "Zapier", "desc": "Run actions across 8,000+ apps", "section": "Popular", "category": "Automation", "developer": "Zapier", "url": "https://mcp.zapier.com/api/mcp/mcp", "auth": "oauth", "logo": "zapier.png", "logoFill": true, "caps": "Read, Write", "about": "Use Zapier to take actions in thousands of apps you've connected there: send emails, update CRMs, post messages and more.", "prompts": ["Send a summary of this chat to my team on Microsoft Teams", "Add this lead to our Google Sheet", "Create a calendar event for Friday at 2pm with the finance team"]},
    {"id": "dropbox", "name": "Dropbox", "desc": "Search, organise and act on your files", "section": "Popular", "category": "Files", "developer": "Dropbox", "url": "https://mcp.dropbox.com/mcp", "auth": "oauth", "logo": "dropbox.svg", "caps": "Read, Write", "about": "Use Dropbox to find files and folders, read documents and keep your workspace organised.", "prompts": ["Find the signed contract for Acme from last month", "Summarise the documents in our Q3 board pack folder", "What files were shared with me this week?"]},
    {"id": "monday", "name": "monday.com", "desc": "Boards, items and updates for projects and CRM", "section": "Work management", "category": "Work management", "developer": "monday.com", "url": "https://mcp.monday.com/mcp", "auth": "oauth", "logo": "monday.png", "caps": "Read, Write", "about": "Use monday.com to check project status, update items and create new tasks on your boards.", "prompts": ["What's overdue on our launch board?", "Create an item for the website refresh and assign it to me", "Summarise this week's updates on the client onboarding board"]},
    {"id": "clickup", "name": "ClickUp", "desc": "Tasks, docs and goals for teams and agents", "section": "Work management", "category": "Work management", "developer": "ClickUp", "url": "https://mcp.clickup.com/mcp", "auth": "oauth", "logo": "clickup.svg", "caps": "Read, Write", "about": "Use ClickUp to find and update tasks, read docs and track goals across your workspace.", "prompts": ["What tasks are due for me this week?", "Create a task to review the vendor contract by Friday", "Summarise progress on our Q4 goals"]},
    {"id": "linear", "name": "Linear", "desc": "Issues, projects and team workflows", "section": "Work management", "category": "Engineering", "developer": "Linear", "url": "https://mcp.linear.app/mcp", "auth": "oauth", "logo": "linear.svg", "caps": "Read, Write", "about": "Use Linear to triage issues, check project status and file new issues without leaving the conversation.", "prompts": ["What are the highest-priority open issues in my current cycle?", "File a bug: invoice export fails for amounts over 1M", "Summarise progress on our current project"]},
    {"id": "airtable", "name": "Airtable", "desc": "Bring your structured data into chat", "section": "Work management", "category": "Data", "developer": "Airtable", "url": "https://mcp.airtable.com/mcp", "auth": "oauth", "logo": "airtable.svg", "caps": "Read, Write", "about": "Use Airtable to query bases, analyse records and create or update rows.", "prompts": ["How many deals are in the negotiation stage in our CRM base?", "Add a new vendor record for Northwind", "Chart our content calendar by status"]},
    {"id": "miro", "name": "Miro", "desc": "Read and create content on Miro boards", "section": "Work management", "category": "Design", "developer": "Miro", "url": "https://mcp.miro.com/", "auth": "oauth", "logo": "miro.svg", "caps": "Read, Write", "about": "Use Miro to summarise boards, turn sticky notes into plans and create diagrams.", "prompts": ["Summarise the stickies on our retro board into themes", "Create a mind map of our 2027 product priorities", "Turn this workshop board into an action list"], "logoFill": true},
    {"id": "attio", "name": "Attio", "desc": "Your CRM: people, companies and deals", "section": "Sales & support", "category": "CRM", "developer": "Attio", "url": "https://mcp.attio.com/mcp", "auth": "oauth", "logo": "attio.png", "caps": "Read, Write", "about": "Use Attio to look up contacts and companies, track deals and log notes after calls.", "prompts": ["Which deals are expected to close this month?", "Add a note to Acme Corp: pilot approved, start in January", "Who have we not contacted in 30 days?"]},
    {"id": "gong", "name": "Gong", "desc": "Revenue intelligence from your calls", "section": "Sales & support", "category": "Sales", "developer": "Gong", "url": "https://mcp.gong.io/mcp", "auth": "oauth", "logo": "gong.svg", "caps": "Read, Write", "about": "Use Gong to search calls, summarise customer conversations and spot deal risks.", "prompts": ["Summarise my last three calls with Acme", "What objections came up most in calls this month?", "Which deals show risk signals?"], "logoFill": true},
    {"id": "intercom", "name": "Intercom", "desc": "Customer conversations and support data", "section": "Sales & support", "category": "Support", "developer": "Intercom", "url": "https://mcp.intercom.com/mcp", "auth": "oauth", "logo": "intercom.svg", "caps": "Read, Write", "about": "Use Intercom to find customer conversations, see recurring issues and draft replies.", "prompts": ["What are customers asking about most this week?", "Summarise open conversations tagged billing", "Find conversations mentioning invoices"]},
    {"id": "granola", "name": "Granola", "desc": "Your AI meeting notes, now in Barry", "section": "Meetings", "category": "Meetings", "developer": "Granola", "url": "https://mcp.granola.ai/mcp", "auth": "oauth", "logo": "granola.svg", "caps": "Read", "about": "Use Granola to ask about your meetings: decisions, action items and what was said.", "prompts": ["What did we decide in yesterday's pricing meeting?", "List my action items from this week's meetings", "Summarise my last call with the finance team"], "logoFill": true},
    {"id": "fireflies", "name": "Fireflies.ai", "desc": "Meeting transcripts, summaries and action items", "section": "Meetings", "category": "Meetings", "developer": "Fireflies.ai", "url": "https://api.fireflies.ai/mcp", "auth": "oauth", "logo": "fireflies.png", "caps": "Read", "about": "Use Fireflies to search meeting transcripts and pull out summaries and follow-ups.", "prompts": ["Summarise today's customer calls", "What action items came out of the board meeting?", "Find where we discussed the budget in recent meetings"]},
    {"id": "plaud", "name": "Plaud", "desc": "Recordings, transcripts and summaries from your Plaud", "section": "Meetings", "category": "Meetings", "developer": "Plaud", "url": "https://mcp.plaud.ai/mcp", "auth": "oauth", "letters": "P", "color": "#1A1A1A", "caps": "Read", "about": "Use Plaud to search the recordings from your Plaud NotePin or Note: transcripts, summaries and what was agreed, from meetings, calls and in-person conversations.", "prompts": ["Summarise my Plaud recordings from today", "What did the client agree to in my last recorded call?", "List the action items from this week's Plaud recordings"]},
    {"id": "stripe", "name": "Stripe", "desc": "Customers, payments, invoices and subscriptions", "section": "Finance & payments", "category": "Finance", "developer": "Stripe", "url": "https://mcp.stripe.com", "auth": "oauth", "logo": "stripe.svg", "caps": "Read, Write", "about": "Use Stripe to answer billing questions: customers, invoices, payments and subscriptions.", "prompts": ["How much revenue did we collect last week?", "Find the latest failed payments and who they belong to", "Summarise this customer's subscription history"]},
    {"id": "paypal", "name": "PayPal", "desc": "Invoices, transactions and disputes", "section": "Finance & payments", "category": "Finance", "developer": "PayPal", "url": "https://mcp.paypal.com/mcp", "auth": "oauth", "logo": "paypal.svg", "caps": "Read, Write", "about": "Use PayPal to look up transactions, create invoices and check disputes.", "prompts": ["Show my PayPal transactions from last week", "Create an invoice for 1,200 USD to Acme for consulting", "Are there any open disputes?"]},
    {"id": "square", "name": "Square", "desc": "Payments, orders, customers and catalog", "section": "Finance & payments", "category": "Finance", "developer": "Square", "url": "https://mcp.squareup.com/mcp", "auth": "oauth", "logo": "square.svg", "caps": "Read, Write", "about": "Use Square to check sales, orders and customers, and manage your catalog.", "prompts": ["What were yesterday's total sales?", "Which items sold best this month?", "Look up the customer who ordered most last quarter"]},
    {"id": "ramp", "name": "Ramp", "desc": "Spend, cards, bills and transactions", "section": "Finance & payments", "category": "Finance", "developer": "Ramp", "url": "https://mcp.ramp.com/mcp", "auth": "oauth", "logo": "ramp.png", "caps": "Read, Write", "about": "Use Ramp to analyse company spend, find transactions and review bills and cards.", "prompts": ["What did we spend on software last month?", "List transactions over 5,000 USD this quarter", "Which cards have the highest spend?"], "logoFill": true},
    {"id": "slack", "name": "Slack", "desc": "Search channels, read threads and send messages", "section": "Needs admin setup", "category": "Communication", "developer": "Slack", "url": "https://mcp.slack.com/mcp", "auth": "oauth", "logo": "slack.svg", "caps": "Read, Write", "about": "Use Slack to search conversations, summarise threads and post messages.", "prompts": ["Summarise what happened in #leadership today", "Find the thread where we agreed the launch date", "Draft a message to #finance about month-end close"], "needsClient": true, "clientHelp": "Slack only allows registered apps. In api.slack.com/apps create an app, enable its MCP / AI app settings, add the redirect URL below, then paste its Client ID and secret."},
    {"id": "hubspot", "name": "HubSpot", "desc": "CRM context for every answer and action", "section": "Needs admin setup", "category": "CRM", "developer": "HubSpot", "url": "https://mcp.hubspot.com/", "auth": "oauth", "logo": "hubspot.svg", "caps": "Read, Write", "about": "Use HubSpot to look up contacts, companies and deals, and log activity.", "prompts": ["Which deals are stuck in the proposal stage?", "Summarise Acme's history with us", "Add a note to the Northwind deal"], "needsClient": true, "clientHelp": "HubSpot requires a registered app. In your HubSpot developer account create an MCP auth app, add the redirect URL below, then paste its Client ID and secret."},
    {"id": "asana", "name": "Asana", "desc": "Tasks, projects and goals", "section": "Needs admin setup", "category": "Work management", "developer": "Asana", "url": "https://mcp.asana.com/v2/mcp", "auth": "oauth", "logo": "asana.svg", "caps": "Read, Write", "about": "Use Asana to find and update tasks, check project status and track goals.", "prompts": ["What's on my plate this week?", "Create a task to send the board deck by Thursday", "Summarise status across the marketing projects"], "needsClient": true, "clientHelp": "Asana requires a registered app. In the Asana developer console create an app with MCP access, add the redirect URL below, then paste its Client ID and secret."},
    {"id": "box", "name": "Box", "desc": "Search, read and organise Box content", "section": "Needs admin setup", "category": "Files", "developer": "Box", "url": "https://mcp.box.com", "auth": "oauth", "logo": "box.svg", "caps": "Read, Write", "about": "Use Box to find files, read documents and answer questions from your content.", "prompts": ["Find the latest version of our vendor agreement", "Summarise the files in the Q4 planning folder", "What changed in the security policy document?"], "needsClient": true, "clientHelp": "Box requires a registered app. In the Box Developer Console create an OAuth app with MCP enabled, add the redirect URL below, then paste its Client ID and secret."},
    {"id": "docusign", "name": "DocuSign", "desc": "Agreements, envelopes and signing status", "section": "Needs admin setup", "category": "Legal", "developer": "DocuSign", "url": "https://mcp.docusign.com/mcp", "auth": "oauth", "logo": "docusign.svg", "caps": "Read, Write", "about": "Use DocuSign to check envelope status, find signed agreements and review contract terms.", "prompts": ["Which agreements are waiting for signature?", "Find the signed NDA with Acme", "Summarise the renewal terms in our latest MSA"], "needsClient": true, "clientHelp": "DocuSign requires a registered integration key. In DocuSign Apps & Keys create one, add the redirect URL below, then paste its Integration Key and secret."},
    { id: "github", name: "GitHub", desc: "Triage PRs, issues and repositories", section: "Developer", category: "Engineering", developer: "GitHub", url: "https://api.githubcopilot.com/mcp/", auth: "token", logo: "github.svg", caps: "Read, Write",
      tokenHelp: "Create a fine-grained personal access token at github.com/settings/tokens and paste it here.",
      about: "Use GitHub to review pull requests, search code, and manage issues across your repositories.", prompts: ["Summarise the open pull requests in our main repo and flag any that are stale", "What changed in the last release?", "Open an issue for the flaky login test"] },
    { id: "sentry", name: "Sentry", desc: "Investigate errors and issues", section: "Developer", category: "Engineering", developer: "Sentry", url: "https://mcp.sentry.dev/mcp", auth: "oauth", logo: "sentry.svg", caps: "Read",
      about: "Use Sentry to see what's breaking in production and get to the root cause faster.", prompts: ["What are the top unresolved errors this week?", "Explain the stack trace on our latest crash", "Which release introduced the most new issues?"] },
    { id: "vercel", name: "Vercel", desc: "Deployments, projects and logs", section: "Developer", category: "Engineering", developer: "Vercel", url: "https://mcp.vercel.com", auth: "oauth", logo: "vercel.svg", caps: "Read",
      about: "Use Vercel to check deployments, read build logs and inspect projects.", prompts: ["Did our latest production deploy succeed?", "Show the build log for the last failed deployment", "List my Vercel projects"] },
    { id: "supabase", name: "Supabase", desc: "Query and manage your Supabase projects", section: "Developer", category: "Data", developer: "Supabase", url: "https://mcp.supabase.com/mcp", auth: "oauth", logo: "supabase.svg", caps: "Read, Write",
      about: "Use Supabase to explore tables, run queries and manage your projects.", prompts: ["List the tables in my main project", "How many users signed up this week?", "Explain the schema of the orders table"] },
    { id: "deepwiki", name: "DeepWiki", desc: "Ask questions about any public GitHub repo", section: "Research", category: "Research", developer: "Cognition", url: "https://mcp.deepwiki.com/mcp", auth: "none", letters: "DW", color: "#2563EB", caps: "Read",
      about: "Use DeepWiki to understand open-source projects: architecture, features and how things work.", prompts: ["What is the chartjs/Chart.js repository and how is it structured?", "How does React Flow handle edge routing?", "Explain the architecture of open-webui/open-webui"] },
    { id: "cloudflare-docs", name: "Cloudflare Docs", desc: "Search Cloudflare's documentation", section: "Research", category: "Research", developer: "Cloudflare", url: "https://docs.mcp.cloudflare.com/mcp", auth: "none", logo: "cloudflare.svg", caps: "Read",
      about: "Use Cloudflare Docs to get accurate answers from Cloudflare's developer documentation.", prompts: ["How do I set up a Cloudflare Worker with a custom domain?", "What are the limits of Workers KV?", "How do Durable Objects work?"] },
    { id: "huggingface", name: "Hugging Face", desc: "Search models, datasets and papers", section: "Research", category: "Research", developer: "Hugging Face", url: "https://huggingface.co/mcp", auth: "none", logo: "huggingface.svg", caps: "Read",
      about: "Use Hugging Face to find models, datasets, Spaces and papers.", prompts: ["Find the most popular open speech-recognition models", "Search datasets about invoices", "What are the trending papers this week?"] },
  ];
  const CONNECTORS_SOON = [];

  const FALLBACK_MODELS = {
    openai: ["gpt-6.2-sol", "gpt-6.2-astra", "gpt-5.5", "gpt-5.4", "gpt-5.4-mini", "gpt-4.1", "gpt-4o", "o3"].map(id => ({ id, name: id })),
    anthropic: [
      { id: "claude-opus-5-5", name: "Claude Opus 5.5" }, { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5" },
      { id: "claude-haiku-5-5", name: "Claude Haiku 5.5" }, { id: "claude-fable-5-2", name: "Claude Fable 5.2" }
    ],
    barry: [{ id: "ember-1", name: "Barry Ember-1.1" }]
  };

  const EMOJIS = "🤖🛟📬🕵️🗺️⚖️🎯📝📊🧑‍💼🧮✍️🧑‍💻💡🚀📈🧾🔍🛠️📚🧠💬📣🗂️✅🔒🌍💼🏷️🧪⚙️📦🤝🎓🩺🏦🧭🗓️📞🧹".match(/\p{Extended_Pictographic}(‍\p{Extended_Pictographic})*️?/gu);

  // Tasks Barry raises when it needs your help: upload a document, answer questions, explain a step.
  // In this demo they are shared with the dashboard through localStorage "barry.tasks.v1";
  // the same seed lives in experimental/data.js.
  const TASKS = [{"id": "T-2043", "kind": "call", "proc": "invoices", "procName": "Invoice reconciliation", "team": "Finance", "people": 9, "step": "Handle exceptions", "duration": 15, "title": "15-minute call with Barry about invoice exceptions", "why": "18% of invoices leave the usual path, and people handle them in three different ways. It's quicker to talk it through than to write it down, so a Barry agent would like to ask you a few questions on a call.", "questions": ["When an invoice doesn't match its purchase order, what do you check first?", "Who do you ask when the amount is different, and is there a limit you can approve yourself?", "What happens to an invoice that has no PO number at all?", "Which exceptions do you think an agent could handle without you?"], "slots": ["Now", "Today 16:00", "Tomorrow 10:30", "Fri 09:00"], "due": "Thu 12 Dec", "raised": "today 10:05", "source": "Process Intelligence", "feeds": ["Knowledge Base", "Simulation"], "status": "open", "tools": ["Outlook", "Excel", "SAP"]}, {"id": "T-2041", "kind": "upload", "proc": "refunds", "procName": "Refund handling", "team": "Customer Service", "people": 12, "step": "Issue refund", "doc": "Refund approval form.docx", "app": "Word", "title": "Upload the Refund approval form", "why": "Barry Monitor saw a document called “Refund approval form” filled in 41 times last week during Refund handling, at the Issue refund step. It isn't in the knowledge base yet, so agents can't follow it.", "due": "Fri 13 Dec", "raised": "today 09:12", "source": "Process Intelligence", "feeds": ["Knowledge Base", "Knowledge map", "Simulation"], "status": "open", "tools": ["Word", "Zendesk", "SAP", "Salesforce"]}, {"id": "T-2038", "kind": "question", "proc": "ticket-updates", "procName": "Updating service tickets", "team": "Customer Service", "people": 18, "step": "Escalate to tier 2", "title": "Why do tickets go to tier 2?", "why": "34 of 354 ticket updates last week left the usual path and were escalated to tier 2. Barry can see that it happens, not why.", "questions": ["What makes you escalate a ticket to tier 2 instead of solving it yourself?", "Is there a rule or a limit behind it, such as an amount, a customer tier or a topic?", "What do you always add to the ticket when you escalate it?"], "due": "Mon 16 Dec", "raised": "today 08:40", "source": "Process Intelligence", "feeds": ["Knowledge Base", "Simulation"], "status": "open", "tools": ["Zendesk", "Salesforce", "Outlook"]}, {"id": "T-2035", "kind": "upload", "proc": "vendors", "procName": "Vendor onboarding", "team": "Finance", "people": 6, "step": "Collect bank details", "doc": "Vendor onboarding checklist.xlsx", "app": "Excel", "title": "Upload the Vendor onboarding checklist", "why": "Every vendor onboarding last week opened a spreadsheet called “Vendor onboarding checklist” at the Collect bank details step. Barry needs the current version to map the steps.", "due": "Tue 17 Dec", "raised": "yesterday", "source": "Process Intelligence", "feeds": ["Knowledge Base", "Knowledge map"], "status": "open", "tools": ["Excel", "Outlook", "DocuSign", "SAP"]}, {"id": "T-2031", "kind": "context", "proc": "invoices", "procName": "Invoice reconciliation", "team": "Finance", "people": 9, "step": "Match to PO", "title": "Explain how you match an invoice with no PO number", "why": "18% of invoices have no PO number. People then spend about 9 minutes in SAP and Outlook before matching them. Your steps become the rule an agent follows.", "prompt": "Walk through what you do, step by step. Which screens do you open, what do you search for, and who do you ask?", "due": "Wed 18 Dec", "raised": "yesterday", "source": "Simulation", "feeds": ["Knowledge Base", "Simulation"], "status": "open", "tools": ["Outlook", "Excel", "SAP"]}, {"id": "T-2027", "kind": "upload", "proc": "quotes", "procName": "Quote preparation", "team": "Sales", "people": 8, "step": "Apply discount", "doc": "Quote discount matrix.xlsx", "app": "Excel", "title": "Upload the Quote discount matrix", "why": "Seen in 38 quotes last week at the Apply discount step.", "due": "Tue 10 Dec", "raised": "Mon", "source": "Process Intelligence", "feeds": ["Knowledge Base", "Knowledge map", "Simulation"], "status": "done", "answer": {"files": [{"name": "Quote discount matrix.xlsx", "size": 48211}], "at": "yesterday 16:40", "by": "a Sales account manager", "emp": "EMP-B03", "channel": "Upload in the Barry app", "apps": ["Excel", "Salesforce"], "tags": ["Quote preparation", "Apply discount", "Sales"]}, "result": "Added to knowledge base v5, mapped to Quote preparation, used in 12 simulation tasks", "tools": ["Excel", "Salesforce", "DocuSign"]}, {"id": "T-2022", "kind": "question", "proc": "order-exceptions", "procName": "Order exceptions", "team": "Operations", "people": 12, "step": "Contact customer", "title": "Which order exceptions can be closed without the customer?", "why": "44% of order exceptions wait on a customer reply.", "questions": ["Which exceptions do you close without contacting the customer?"], "due": "Mon 9 Dec", "raised": "last week", "source": "Process Intelligence", "feeds": ["Knowledge Base", "Simulation"], "status": "done", "answer": {"answers": ["Address typos where the postcode matches, and split deliveries under €50. Everything else needs the customer."], "at": "Mon 10:05", "by": "an Operations analyst", "emp": "EMP-D33", "channel": "Answered in the Barry app", "apps": ["SAP", "Outlook"], "tags": ["Order exceptions", "Contact customer", "Operations"]}, "result": "Added as 2 rules to the exception catalogue, used in 9 simulation tasks", "tools": ["SAP", "Excel", "Slack"]}, {"id": "T-2019", "kind": "call", "proc": "escalation", "procName": "Case escalation", "team": "Customer Service", "people": 14, "step": "Assign tier 2 owner", "duration": 15, "title": "Call with Barry about who owns an escalated case", "why": "Escalated cases wait 3.4 hours on average before a tier 2 owner picks them up. Barry can see the wait, not how people decide who takes the case.", "questions": ["How do you decide who on tier 2 takes an escalated case?", "What makes a case urgent enough to skip the queue?", "What does the owner need in the ticket before they start?"], "due": "Fri 6 Dec", "raised": "Mon", "source": "Process Intelligence", "feeds": ["Knowledge Base", "Simulation"], "status": "done", "answer": {"text": "Tier 2 owners are picked by product area first, then by who has the fewest open escalations. Enterprise customers and anything with a breached SLA skip the queue. The owner needs the customer tier, the steps already tried and the Jira link before they start.", "answers": ["By product area first, then whoever has the fewest open escalations in the Zendesk view.", "Enterprise customers and any ticket where the SLA has already been breached.", "The customer tier, what tier 1 already tried, and the Jira issue link."], "transcript": [["barry", "Hi, I'm Barry. Before we start, have a quick read of the task instructions on the left of your screen. I'd like to ask you about assigning a tier 2 owner in case escalation. Ready?"], ["you", "Yes, ready."], ["barry", "Great. How do you decide who on tier 2 takes an escalated case?"], ["you", "We go by product area first. Then whoever has the fewest open escalations in the Zendesk view takes it."], ["barry", "So product area, then the lightest queue. Is there a case that jumps the queue?"], ["you", "Enterprise customers always do, and anything where the SLA is already breached."], ["barry", "Got it. What does the owner need in the ticket before they start?"], ["you", "The customer tier, what tier 1 already tried, and the Jira link if there is one."], ["barry", "Thanks. Here's what I have: owners are picked by product area and then the lightest queue, enterprise and breached-SLA cases skip the queue, and the ticket needs the tier, the steps tried and the Jira link. Is that right?"], ["you", "Yes, that's it."], ["barry", "Saved to the knowledge base. Thanks for your time."]], "tags": ["Case escalation", "Assign tier 2 owner", "Customer Service", "Zendesk", "Jira", "SLA policy", "Barry – Task Agent"], "at": "Wed 14:20", "by": "a Tier 2 agent", "emp": "EMP-A12", "channel": "Voice call in the Barry app", "minutes": 6, "apps": ["Zendesk", "Jira", "Slack"], "via": "Barry – Task Agent, 6 min"}, "result": "Call transcript added to knowledge base v5 as context for Case escalation, turned into 3 simulation checks", "tools": ["Zendesk", "Jira", "Slack"]}];

  return { CATEGORIES, COMPANY_AGENTS, INTEGRATIONS, FALLBACK_MODELS, EMOJIS, COMPANY_PROMPTS, MODEL_TEMPLATES, CONNECTORS, CONNECTORS_SOON, TASKS };
})();
