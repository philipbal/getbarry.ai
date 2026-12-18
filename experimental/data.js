/* Demonstration data for the experimental Barry dashboard.
   Everything here is synthetic. "Acme Corp" is a placeholder organisation. */
window.BARRY = {
  org: { name: "Acme Corp", initials: "AC", seats: 430, seatsLive: 412, pilotDay: 18, pilotDays: 30 },
  // Signed-in demo user, shown at the bottom of the sidebar
  user: { name: "Jamie Rivera", initials: "JR", email: "jamie.rivera@acme.example", role: "Admin" },

  // The partner (MSP) that resells and runs Barry for its clients. Acme is one of its clients.
  // products: m = Barry Monitor, r = Barry RL, s = Barry Shield. hours = hours a week AI could take; agents = agents live.
  partner: { name: "Northwind IT", initials: "NW", tier: "Gold", margin: 0.30, logo: "#1F4E79",
    /* Partner tiers by seats under management. Placeholder terms until the partner programme is decided. */
    tiers: [["Registered", "any size", 0.20], ["Silver", "250+ seats", 0.25], ["Gold", "750+ seats", 0.30], ["Platinum", "3,000+ seats", 0.35]] },
  /* Open Shield alerts at the partner's other clients, for the cross-client queue. Acme's come from security.findings. */
  clientAlerts: [["fenwick", "high", "Policy documents pasted into a personal ChatGPT account", "today 10:12"], ["orbis", "high", "CAD export uploaded to an unapproved AI tool", "today 09:40"],
    ["brightwell", "medium", "Personal Claude account used on a client matter", "yesterday"], ["orbis", "medium", "New AI browser extension with page access", "yesterday"], ["kestrel", "low", "Unapproved AI note-taker joined a call", "2 days ago"]],
  partnerUser: { name: "Sam Okoro", initials: "SO", role: "Northwind IT", email: "sam.okoro@northwind.example" },
  clientUser: { name: "Elena Brooks", initials: "EB", role: "COO", email: "elena.brooks@acme.example" },
  /* List prices in € a month. Placeholder figures until pricing is decided. Per seat, no size steps; Barry RL per live agent. */
  pricing: { monitor: 9, shield: 4, agent: 450 },
  clients: [
    { id: "acme", name: "Acme Corp", initials: "AC", seats: 430, products: ["m", "r", "s"], hours: 4200, alerts: 6, agents: 5, health: "ok", stage: "Agents live", qbr: "12 Dec", credits: 2400, cap: 5000 },
    { id: "brightwell", name: "Brightwell Legal", initials: "BL", seats: 38, products: ["s"], hours: 0, alerts: 2, agents: 0, health: "ok", stage: "Shield only", qbr: "9 Jan", credits: 0, cap: 0 },
    { id: "kestrel", name: "Kestrel Logistics", initials: "KL", seats: 186, products: ["m", "s"], hours: 1610, alerts: 1, agents: 0, health: "ok", stage: "Mapping processes", qbr: "18 Dec", credits: 3100, cap: 10000 },
    { id: "mapleton", name: "Mapleton Dental Group", initials: "MD", seats: 64, products: ["s"], hours: 0, alerts: 0, agents: 0, health: "update", stage: "Shield only", qbr: "6 Jan", credits: 0, cap: 0 },
    { id: "orbis", name: "Orbis Engineering", initials: "OE", seats: 252, products: ["m", "r", "s"], hours: 2290, alerts: 3, agents: 2, health: "ok", stage: "Agents live", qbr: "15 Jan", credits: 18800, cap: 30000 },
    { id: "harlow", name: "Harlow & Finch Accountants", initials: "HF", seats: 22, products: ["m", "s"], hours: 190, alerts: 0, agents: 0, health: "ok", stage: "Building the Blueprint", qbr: "20 Jan", credits: 400, cap: 5000 },
    { id: "fenwick", name: "Fenwick Insurance Brokers", initials: "FI", seats: 58, products: ["s"], hours: 0, alerts: 4, agents: 0, health: "trial", stage: "Shield assessment · day 9 of 14", qbr: "Findings ready 19 Dec", credits: 0, cap: 0, trial: true }
  ],

  // Barry Shield: its own light installer, sold and deployed without Barry Monitor.
  shield: {
    version: "1.6.0", devices: 418, of: 430, browsers: 402,
    installers: [
      ["Microsoft Intune", "Win32 app package, silent install"],
      ["NinjaOne", "Script and policy, ready to import"],
      ["N-able N-central", "Automation policy, silent install"], ["ConnectWise RMM", "Script deployment, silent install"], ["Datto RMM", "Component for Datto RMM"],
      ["ConnectWise Automate", "Script with your client token"],
      ["Kaseya VSA", "Agent procedure"],
      ["Jamf Pro", "Signed macOS package and profile"],
      ["Browser policy", "Chrome and Edge extension, pushed by policy"],
      ["Manual", "MSI for Windows, PKG for macOS"]
    ]
  },

  mcp: {
    url: "https://mcp.getbarry.ai/acme/mcp",
    tools: ["search_workflows", "get_process_map", "get_aop", "rank_automations", "query_kb", "list_environments",
            "get_environment", "run_task", "get_trace", "field_lookup",
            "get_employee_stats", "explain_metric"]
  },

  // How the blueprint works: observe → blueprint → operating procedure → environment → run & trace
  stages: [
    { key: "observe", n: "01", title: "Observe", icon: "observe",
      body: "Barry Monitor, a light sensor on every laptop, records real work across every app: the shortcuts, the exceptions and the judgement calls no SOP ever wrote down.",
      out: "412 / 430 seats · 2.4M events", pct: 96, state: "done" },
    { key: "blueprint", n: "02", title: "Blueprint", icon: "blueprint",
      body: "Events are cleaned and stitched into one living map of the company: every process, handoff and workaround, with runs and time on each step.",
      out: "146 workflows mapped", pct: 81, state: "done" },
    { key: "aop", n: "03", title: "Operating procedure", icon: "aop",
      body: "Thousands of observed runs become an Agent Operating Procedure: the decision logic, how exceptions get handled and the best path, taken from evidence instead of workshops.",
      out: "34 playbooks · 41 exceptions", pct: 70, state: "done" },
    { key: "environment", n: "04", title: "Environment", icon: "environment",
      body: "Barry builds an RL environment of the company: simulated apps, tasks and verifiers from real runs, plus your knowledge base. Agents are set up in config: skills, approvals, guardrails and system access.",
      out: "4 environments · 290 tasks", pct: 64, state: "active" },
    { key: "run", n: "05", title: "Run & trace", icon: "run",
      body: "Agents run on a durable workflow engine. Every action links back to the human work it learned from, and they keep improving as Barry Monitor keeps observing.",
      out: "2 agents in evaluation", pct: 22, state: "next" }
  ],

  packages: [
    { key: "intelligence", name: "Intelligence", img: "assets/img/pkg-intelligence.jpg", status: "Active",
      line: "A living blueprint of how work actually gets done, across every team and app.",
      items: ["Context graph of every workflow and handoff", "Process maps with runs, time and variants", "Company brain over MCP for Claude, ChatGPT and Cursor"],
      metric: ["146", "workflows mapped"], href: "#/blueprint", cta: "Open blueprint" },
    { key: "analytics", name: "Analytics", img: "assets/img/pkg-analytics.jpg", status: "Active",
      line: "Where the hours go, who carries the load, and what is ready to automate.",
      items: ["Productivity and focus by team and person", "Automation potential ranked by hours back", "Executive summaries and ROI reports"],
      metric: ["1,284 h", "a month automatable"], href: "#/employees", cta: "View analytics" },
    { key: "security", name: "Security", img: "assets/img/pkg-security.jpg", status: "Active",
      line: "What people do inside their AI tools, which apps hold company access, and who owns every script.",
      items: ["Risky activity inside AI tools, flagged as it happens", "AI tools, third-party app access and local scripts, each with an owner", "Usage measured against your AI policy"],
      metric: ["12", "AI tools found"], href: "#/security", cta: "Open AI Security" },
    { key: "automation", name: "AI Automation", img: "assets/img/pkg-automation.jpg", status: "Building",
      line: "Your company as an RL environment, so agents learn on reality before they touch it.",
      items: ["A crew of agents drafted from how each team works", "Practised in a simulation, proven before go-live", "Approvals and limits set in settings, not code"],
      metric: ["4", "environments"], href: "#/crew", cta: "Open your crew" }
  ],

  sources: [
    { name: "Barry Monitor", kind: "Laptop capture · macOS + Windows", color: "#221F1D", abbr: "B", status: "live", rate: "1,940 / min", note: "412 of 430 seats" },
    { name: "Zendesk", kind: "Support", color: "#1F5F4E", abbr: "Z", status: "live", rate: "312 / min", note: "Tickets, macros, SLAs" },
    { name: "Salesforce", kind: "CRM", color: "#1F7FC4", abbr: "SF", status: "live", rate: "188 / min", note: "Cases, accounts" },
    { name: "SAP S/4HANA", kind: "ERP", color: "#2563A8", abbr: "SAP", status: "live", rate: "141 / min", note: "AP, GL, vendors" },
    { name: "Microsoft 365", kind: "Email + calendar metadata", color: "#C2502A", abbr: "M", status: "live", rate: "520 / min", note: "Subjects hashed" },
    { name: "HubSpot", kind: "Marketing + sales", color: "#E8663D", abbr: "H", status: "syncing", rate: "64 / min", note: "Field mapping 9 / 14" },
    { name: "Workday", kind: "HRIS", color: "#E19A2B", abbr: "W", status: "paused", rate: "—", note: "Awaiting admin consent" }
  ],

  // Events per hour, last 24h (thousands), oldest first; last bar is the current hour
  eventsPerHour: [22, 14, 9, 6, 5, 7, 18, 61, 118, 152, 164, 158, 121, 139, 160, 149, 137, 110, 72, 44, 33, 29, 26, 41],

  feedTemplates: [
    { who: "EMP-A41", dept: "Customer Service", act: "updated ticket status", app: "Zendesk", wf: "Updating service tickets" },
    { who: "EMP-C07", dept: "Finance", act: "matched invoice to PO", app: "SAP", wf: "Invoice reconciliation" },
    { who: "EMP-B19", dept: "Sales", act: "enriched lead record", app: "HubSpot", wf: "Lead enrichment" },
    { who: "EMP-A12", dept: "Customer Service", act: "escalated case to tier 2", app: "Salesforce", wf: "Case escalation" },
    { who: "EMP-D33", dept: "Operations", act: "resolved order exception", app: "SAP", wf: "Order exceptions" },
    { who: "Agent · svc-desk-v4", dept: "Environment", act: "refund held for human checkpoint", app: "acme-service-desk", wf: "Refund handling", agent: true },
    { who: "EMP-C22", dept: "Finance", act: "approved time entries", app: "Excel", wf: "Time-entry approval" },
    { who: "EMP-E04", dept: "HR", act: "provisioned new-hire account", app: "Okta", wf: "New-hire onboarding" },
    { who: "EMP-A08", dept: "Customer Service", act: "applied refund macro", app: "Zendesk", wf: "Refund handling" },
    { who: "Agent · fin-ops-v3", dept: "Environment", act: "reconciled 14 invoices · 1 flagged", app: "acme-finance-ops", wf: "Invoice reconciliation", agent: true }
  ],

  departments: ["Customer Service", "Finance", "Sales", "Operations", "HR", "Engineering"],

  employees: [
    { id: "EMP-A41", name: "Maya Lindqvist", dept: "Customer Service", role: "Senior agent", hours: 38.2, focus: 4.6, monitor: ["2.4.1", "connected", "1 min ago"], apps: ["Zendesk", "Salesforce", "Outlook"], potential: 72, super: true, wf: ["Updating service tickets", "Refund handling", "Case escalation"] },
    { id: "EMP-A12", name: "Jon Okafor", dept: "Customer Service", role: "Tier 2 agent", hours: 36.5, focus: 3.9, monitor: ["2.4.1", "connected", "just now"], apps: ["Salesforce", "Zendesk", "Jira"], potential: 64, super: true, wf: ["Case escalation", "Updating service tickets"] },
    { id: "EMP-A08", name: "Priya Raman", dept: "Customer Service", role: "Agent", hours: 35.1, focus: 3.2, monitor: ["2.4.1", "connected", "3 min ago"], apps: ["Zendesk", "Outlook"], potential: 81, super: false, wf: ["Refund handling", "Updating service tickets"] },
    { id: "EMP-C07", name: "Lukas Brandt", dept: "Finance", role: "AP specialist", hours: 39.4, focus: 5.1, monitor: ["2.4.0", "update", "12 min ago"], apps: ["SAP", "Excel", "Outlook"], potential: 77, super: true, wf: ["Invoice reconciliation", "Vendor onboarding"] },
    { id: "EMP-C22", name: "Sofia Marin", dept: "Finance", role: "Controller", hours: 41.0, focus: 4.4, monitor: ["2.4.1", "connected", "2 min ago"], apps: ["Excel", "SAP", "Teams"], potential: 58, super: true, wf: ["Time-entry approval", "Month-end close"] },
    { id: "EMP-B19", name: "Ethan Cole", dept: "Sales", role: "SDR", hours: 37.8, focus: 2.7, monitor: ["2.4.1", "connected", "just now"], apps: ["HubSpot", "LinkedIn", "Gmail"], potential: 69, super: false, wf: ["Lead enrichment", "Meeting booking"] },
    { id: "EMP-B03", name: "Hana Sato", dept: "Sales", role: "Account executive", hours: 42.3, focus: 3.1, monitor: ["2.3.8", "update", "1 h ago"], apps: ["Salesforce", "Gmail", "Zoom"], potential: 41, super: true, wf: ["Quote preparation", "Pipeline updates"] },
    { id: "EMP-D33", name: "Marco Rossi", dept: "Operations", role: "Ops analyst", hours: 38.9, focus: 4.0, monitor: ["2.4.1", "connected", "6 min ago"], apps: ["SAP", "Excel", "Slack"], potential: 66, super: false, wf: ["Order exceptions", "Inventory checks"] },
    { id: "EMP-D11", name: "Amara Diallo", dept: "Operations", role: "Logistics lead", hours: 40.6, focus: 3.6, monitor: ["2.4.1", "paused", "yesterday"], apps: ["SAP", "Outlook", "Slack"], potential: 52, super: false, wf: ["Carrier booking", "Order exceptions"] },
    { id: "EMP-E04", name: "Noah Fischer", dept: "HR", role: "People ops", hours: 34.7, focus: 3.8, monitor: ["2.4.1", "connected", "4 min ago"], apps: ["Workday", "Okta", "Slack"], potential: 74, super: false, wf: ["New-hire onboarding", "Leave requests"] },
    { id: "EMP-F02", name: "Lena Novak", dept: "Engineering", role: "Platform engineer", hours: 39.9, focus: 5.6, monitor: ["2.4.0", "update", "25 min ago"], apps: ["GitHub", "Jira", "VS Code"], potential: 23, super: false, wf: ["Incident triage", "Release notes"] },
    { id: "EMP-F09", name: "Omar Haddad", dept: "Engineering", role: "Support engineer", hours: 38.1, focus: 4.2, monitor: ["2.4.1", "connected", "just now"], apps: ["Jira", "Zendesk", "Datadog"], potential: 47, super: false, wf: ["Bug reproduction", "Incident triage"] }
  ],

  environments: [
    { id: "acme-service-desk", title: "Service desk", status: "live", version: "v4", tasks: 128, verified: 112, pass: 0.91, built: "2 h ago",
      apps: [["Zendesk", "#1F5F4E", "Z"], ["Salesforce", "#1F7FC4", "SF"], ["Outlook", "#C2502A", "M"], ["Internal KB", "#5F5850", "KB"]],
      workflows: ["Updating service tickets", "Refund handling", "Case escalation"], agents: 2, hoursBack: 92.8 },
    { id: "acme-finance-ops", title: "Finance operations", status: "live", version: "v3", tasks: 86, verified: 71, pass: 0.87, built: "yesterday",
      apps: [["SAP S/4HANA", "#2563A8", "SAP"], ["Excel", "#2E7D4F", "X"], ["Outlook", "#C2502A", "M"], ["Coupa", "#2B4C7E", "C"]],
      workflows: ["Invoice reconciliation", "Time-entry approval", "Vendor onboarding"], agents: 1, hoursBack: 61.5 },
    { id: "acme-sales-ops", title: "Sales operations", status: "building", version: "v2", progress: 68, tasks: 54, verified: 19, pass: null, built: "building · 68%",
      apps: [["HubSpot", "#E8663D", "H"], ["Salesforce", "#1F7FC4", "SF"], ["Gmail", "#C7301F", "G"]],
      workflows: ["Lead enrichment", "Pipeline updates", "Quote preparation"], agents: 0, hoursBack: 38.0 },
    { id: "acme-hr-onboarding", title: "HR onboarding", status: "draft", version: "v1", tasks: 22, verified: 0, pass: null, built: "draft",
      apps: [["Workday", "#E19A2B", "W"], ["Okta", "#221F1D", "O"], ["Slack", "#4A4356", "S"]],
      workflows: ["New-hire onboarding", "Leave requests"], agents: 0, hoursBack: 17.2 }
  ],

  // Agents configured inside an environment: configuration, not code
  agents: [
    { id: "svc-desk-v4", env: "acme-service-desk", name: "Service desk", model: "claude-sonnet-5-5", status: "evaluation", score: 0.91, runs: 3120,
      learnedFrom: "354 runs/wk of 'Updating service tickets' by 6 super users",
      skills: ["Ticket triage", "Reply drafting", "Refund handling", "Account lookup"],
      access: [["Zendesk", "read + write"], ["Salesforce", "read"], ["Outlook", "draft only"], ["Internal KB", "read"]],
      approvals: [["Refund above €250", "Service lead", true], ["Escalate to tier 2", "Tier 2 queue", true], ["Send first reply to VIP account", "Account owner", false]],
      guardrails: [["Never close a ticket without a customer reply", true], ["Never change SLA tier", true], ["Stop after 3 failed tool calls", true], ["Redact card numbers in drafts", true]] },
    { id: "svc-triage-v1", env: "acme-service-desk", name: "Ticket triage", model: "claude-haiku-5-5", status: "training", score: 0.78, runs: 840,
      learnedFrom: "Tier 1 triage across 3 queues",
      skills: ["Ticket triage", "Duplicate detection"],
      access: [["Zendesk", "read + tag"], ["Internal KB", "read"]],
      approvals: [["Merge tickets", "Queue owner", true]],
      guardrails: [["Never reply to customers", true], ["Stop after 3 failed tool calls", true]] },
    { id: "fin-ops-v3", env: "acme-finance-ops", name: "Finance operations", model: "claude-sonnet-5-5", status: "evaluation", score: 0.88, runs: 1460,
      learnedFrom: "212 runs/wk of 'Invoice reconciliation' by 2 super users",
      skills: ["Invoice matching", "PO lookup", "Variance check"],
      access: [["SAP S/4HANA", "read + post drafts"], ["Excel", "read"], ["Outlook", "draft only"]],
      approvals: [["Variance above 2%", "AP lead", true], ["New vendor bank details", "Controller", true]],
      guardrails: [["Never post a payment", true], ["Never change vendor master data", true], ["Stop after 3 failed tool calls", true]] }
  ],

  // Crews: the agents Barry drafts per team from repeated paths in observed work.
  // Each member ships inside one of the agents above (agent), so its status follows the process.
  // autonomy: alone | limit (asks above a limit) | send (asks before it sends)
  crews: [
    { key: "ap", name: "Accounts payable", team: "Finance", process: "invoices", env: "acme-finance-ops", owner: "AP lead", people: 9, hours: 45.6,
      members: [
        { key: "intake", name: "Intake", role: "Reads & files", agent: "fin-ops-v3", tools: ["Outlook", "Microsoft 365"], autonomy: "alone", score: 0.94, hours: 14.2,
          does: "Reads the supplier inbox, saves each invoice and opens a case.", learned: "The same 4-step inbox path, 31 times a day per specialist",
          signals: [["Runs", "31 / day"], ["Same path", "96%"], ["Steps", "4"]] },
        { key: "entry", name: "Entry", role: "Posts invoices", agent: "fin-ops-v3", tools: ["SAP", "Excel"], autonomy: "limit", limit: "variance above 2%", score: 0.88, hours: 21.6,
          does: "Matches each invoice to its order and posts the draft in SAP.", learned: "212 SAP entries a week, 9 out of 10 rule-based",
          signals: [["Runs", "212 / wk"], ["Same path", "90%"], ["App switches", "2.4 / min"]] },
        { key: "chaser", name: "Chaser", role: "Follows up", agent: "fin-ops-v3", tools: ["Teams", "Outlook"], autonomy: "send", score: 0.91, hours: 9.8,
          does: "Asks buyers for missing order numbers and follows up after a day.", learned: "Invoices without an order wait 1.8 days for a reply",
          signals: [["Follow-ups", "26 / wk"], ["Avg wait", "1.8 days"], ["Re-asked", "58%"]] }
      ],
      human: { name: "AP specialist", keeps: "Price mismatches over the limit, supplier calls and the final say on payments.", why: "23 different paths in 30 days: judgement, not rules" },
      activity: [["intake", "filed 12 invoices from the supplier inbox"], ["entry", "matched INV-2288 to its order"], ["chaser", "asked a buyer for a missing order number"],
        ["entry", "posted 9 drafts in SAP"], ["intake", "opened 4 new cases"], ["chaser", "followed up on 3 open requests"], ["entry", "paused one invoice: variance above 2%"]],
      queue: [{ id: "ap-1", who: "entry", title: "wants to post 3 invoices", why: "Variance above 2% · INV-2291, INV-2304, INV-2310" },
        { id: "ap-2", who: "chaser", title: "wants to message a supplier", why: "First contact with this vendor · missing order on INV-2296" }],
      report: { tasks: 1842, approvals: 64, redos: 11 } },
    { key: "desk", name: "Service desk", team: "Customer Service", process: "ticket-updates", env: "acme-service-desk", owner: "Service lead", people: 59, hours: 92.8,
      members: [
        { key: "triage", name: "Triage", role: "Sorts & tags", agent: "svc-triage-v1", tools: ["Zendesk"], autonomy: "alone", score: 0.78, hours: 28.4,
          does: "Tags, routes and merges incoming tickets across three queues.", learned: "Tier 1 triage across 3 queues, 1,100 tickets a week",
          signals: [["Runs", "1,100 / wk"], ["Same path", "81%"], ["Steps", "3"]] },
        { key: "reply", name: "Reply", role: "Drafts answers", agent: "svc-desk-v4", tools: ["Zendesk", "Salesforce"], autonomy: "send", score: 0.91, hours: 41.0,
          does: "Drafts the reply from the procedure and the account, for a person to send.", learned: "354 ticket updates a week by 6 super users",
          signals: [["Runs", "354 / wk"], ["Same path", "89%"], ["Avg time", "17.6 min"]] },
        { key: "refunds", name: "Refunds", abbr: "Rf", role: "Issues credits", agent: "svc-desk-v4", tools: ["Zendesk", "Salesforce"], autonomy: "limit", limit: "refunds above €250", score: 0.9, hours: 23.4,
          does: "Applies refunds under the policy limit and logs the reason.", learned: "128 refunds a week, 74% under the policy limit",
          signals: [["Runs", "128 / wk"], ["Under limit", "74%"], ["Avg time", "12.4 min"]] }
      ],
      human: { name: "Senior agent", keeps: "Escalations, VIP accounts and refunds above the policy limit.", why: "Escalations took 14 different paths in 30 days" },
      activity: [["triage", "tagged 22 tickets Billing"], ["reply", "drafted 8 replies from playbook 114"], ["refunds", "applied a partial refund under the limit"],
        ["triage", "merged 3 duplicate tickets"], ["reply", "attached a KB article to 5 drafts"], ["refunds", "held one refund above €250"]],
      queue: [{ id: "desk-1", who: "refunds", title: "wants to refund 2 customers", why: "Above €250 · duplicate charge on both" },
        { id: "desk-2", who: "reply", title: "wants to send 6 replies", why: "First replies on VIP accounts" }],
      report: { tasks: 6120, approvals: 212, redos: 38 } }
  ],

  // Centralised knowledge base pushed into environments
  knowledge: [
    { ico: "map", name: "Process maps", desc: "Observed paths, variants and timings per workflow", count: "3 maps", state: "synced" },
    { ico: "doc", name: "Playbooks", desc: "Decision logic, exception handling and best path from observed runs", count: "34 playbooks", state: "synced" },
    { ico: "shield", name: "Approvals and limits", desc: "Checkpoints, spend limits and never-do rules", count: "12 rules", state: "changed" },
    { ico: "fields", name: "Field mappings", desc: "Zendesk, Salesforce and Outlook fields used in each step", count: "86 fields", state: "synced" },
    { ico: "alert", name: "Exception catalogue", desc: "Edge cases seen in production and how people resolved them", count: "41 cases", state: "new" },
    { ico: "book", name: "Glossary", desc: "Product names, queues, tiers and internal acronyms", count: "212 terms", state: "synced" }
  ],

  tasks: [
    { name: "Update ticket status after customer reply", wf: "Updating service tickets", status: "verified", v: ["v2", "v3"], grader: "state-diff" },
    { name: "Apply partial refund under policy limit", wf: "Refund handling", status: "verified", v: ["v3", "v4"], grader: "policy + state" },
    { name: "Escalate SLA-breaching case to tier 2", wf: "Case escalation", status: "revision", v: ["v4"], grader: "rubric" },
    { name: "Merge duplicate tickets from same requester", wf: "Updating service tickets", status: "ready", v: ["v1"], grader: "state-diff" },
    { name: "Draft reply from AOP-114 and attach KB article", wf: "Updating service tickets", status: "verified", v: ["v2"], grader: "LLM judge + rubric" },
    { name: "Refund above limit routes to human checkpoint", wf: "Refund handling", status: "verified", v: ["v4"], grader: "policy" },
    { name: "Reassign ticket when agent is out of office", wf: "Case escalation", status: "ready", v: ["v1"], grader: "state-diff" }
  ],

  builds: [
    { v: "v4", note: "Pushed knowledge base: +3 guardrails, exception catalogue draft", when: "Today, 07:12", tasks: 128, pass: "0.91", cur: true },
    { v: "v3", note: "Added refund handling workflow and Salesforce sim", when: "28 Nov, 16:40", tasks: 104, pass: "0.88" },
    { v: "v2", note: "Verifiers rewritten from observed end states", when: "21 Nov, 11:05", tasks: 76, pass: "0.79" },
    { v: "v1", note: "First build from the 'Updating service tickets' blueprint", when: "17 Nov, 09:30", tasks: 41, pass: "0.62" }
  ],

  files: [
    { name: ".barry", dir: true, children: [{ name: "blueprint.lock" }, { name: "sources.yaml" }] },
    { name: "Dockerfile.barry" },
    { name: "SOURCE-MANIFEST.json" },
    { name: "env.py" },
    { name: "tasks.py" },
    { name: "agents", dir: true, children: [{ name: "svc-desk-v4.yaml" }, { name: "svc-triage-v1.yaml" }] },
    { name: "knowledge", dir: true, open: true, children: [
      { name: "process_maps", dir: true, children: [{ name: "updating_service_tickets.json" }, { name: "refund_handling.json" }, { name: "case_escalation.json" }] },
      { name: "aops", dir: true, children: [{ name: "AOP-114_ticket_update.md" }, { name: "AOP-131_refunds.md" }] },
      { name: "guardrails.yaml", isNew: true },
      { name: "field_map.yaml" }
    ] },
    { name: "sims", dir: true, children: [{ name: "zendesk", dir: true, children: [{ name: "server.py" }, { name: "seed.sql" }] }, { name: "salesforce", dir: true, children: [{ name: "server.py" }] }, { name: "outlook", dir: true, children: [{ name: "server.py" }] }] },
    { name: "verifier", dir: true, children: [{ name: "state_diff.py" }, { name: "policy.py" }, { name: "rubrics.yaml" }] },
    { name: "pyproject.toml" },
    { name: "requirements.lock" }
  ],

  // Tiny markup: <k> keyword, <s> string, <c> comment. Lines starting "#" are comments.
  fileContents: {
    "env.py": [
      "# acme-service-desk · v4 · built by Barry from the company blueprint",
      "from barry_env import Environment, Sim, KnowledgeBase",
      "",
      "env = Environment(",
      "    name=<s>\"acme-service-desk\"</s>,",
      "    sims=[Sim(<s>\"zendesk\"</s>), Sim(<s>\"salesforce\"</s>), Sim(<s>\"outlook\"</s>)],",
      "    knowledge=KnowledgeBase(<s>\"knowledge/\"</s>),   <c># maps, AOPs, guardrails, field map</c>",
      "    seed=<s>\"sims/zendesk/seed.sql\"</s>,            <c># pseudonymised from 18 days of capture</c>",
      ")",
      "",
      "<k>@env.tool</k>",
      "<k>def</k> lookup_aop(step: str) -> str:",
      "    <s>\"\"\"Return the procedure the company's super users follow for this step.\"\"\"</s>",
      "    <k>return</k> env.knowledge.aop_for(step)"
    ],
    "tasks.py": [
      "# Tasks are generated from observed runs of each workflow",
      "from barry_env import task, verify",
      "",
      "<k>@task</k>(workflow=<s>\"Updating service tickets\"</s>, runs_observed=354)",
      "<k>def</k> update_status_after_reply(ctx):",
      "    ticket = ctx.sims.zendesk.ticket(status=<s>\"pending\"</s>, has_reply=<k>True</k>)",
      "    <k>return</k> ctx.prompt(<s>f\"Customer replied on #{ticket.id}. Update it per AOP-114.\"</s>)",
      "",
      "<k>@verify</k>(update_status_after_reply)",
      "<k>def</k> _check(ctx, ticket):",
      "    <k>return</k> ticket.status == <s>\"open\"</s> <k>and</k> <s>\"replied\"</s> <k>in</k> ticket.tags"
    ],
    "svc-desk-v4.yaml": [
      "# Agent configuration: no code, edited from the Agents tab",
      "agent: svc-desk-v4",
      "model: claude-sonnet-5-5",
      "learned_from: <s>updating_service_tickets</s>   <c># 354 runs/wk, 6 super users</c>",
      "skills: [ticket_triage, reply_drafting, refund_handling, account_lookup]",
      "access:",
      "  zendesk: read_write",
      "  salesforce: read",
      "  outlook: draft_only",
      "approvals:",
      "  - when: refund.amount > 250",
      "    by: service_lead",
      "  - when: escalate_tier_2",
      "    by: tier_2_queue",
      "guardrails: knowledge/guardrails.yaml"
    ],
    "guardrails.yaml": [
      "# Pushed in v4 from the central knowledge base",
      "refund_limit_eur: 250          <c># above this a person approves</c>",
      "never:",
      "  - close_ticket_without_customer_reply",
      "  - change_sla_tier",
      "stop_after_failed_tool_calls: 3",
      "redact: [card_number, iban]"
    ]
  },

  // Blueprint example (from the live pitch): updating service tickets
  processMap: {
    name: "Updating service tickets",
    common: { title: "Common path for ticket updates", runs: 354, avg: "17.6 min", total: "103.8 h/wk" },
    steps: [
      { t: "Read customer reply", runs: 354, avg: "2.2 min" },
      { t: "Look up account in Salesforce", runs: 331, avg: "4.1 min" },
      { t: "Draft reply from playbook 114", runs: 298, avg: "6.3 min" },
      { t: "Review and send", runs: 298, avg: "3.4 min", human: true }
    ],
    variants: [
      { t: "Check for duplicate ticket", runs: 79, avg: "8.1 min" },
      { t: "Apply refund macro", runs: 41, avg: "5.2 min" },
      { t: "Escalate to tier 2", runs: 34, avg: "3.6 min", human: true }
    ],
    envTasks: [
      { name: "read_reply", code: "sims.zendesk.ticket(has_reply=True)" },
      { name: "account_lookup", code: "sims.salesforce.account(ticket.requester)" },
      { name: "draft_from_aop", code: "kb.aop('AOP-114') → verifier: rubric" },
      { name: "human_checkpoint", code: "approvals.require('review_draft_reply')" }
    ],
    aop: {
      id: "AOP-114", runs: 354, people: 59, supers: 6,
      logic: ["If the reply contains an order number, look up the account first", "If the requester has an open ticket from the last 7 days, merge before replying", "If the customer asks for money back, follow AOP-131 Refund handling"],
      exceptions: [["Duplicate ticket", "22%"], ["Refund requested", "12%"], ["SLA at risk, escalate", "10%"]],
      ideal: "Read → Look up → Draft from template → Review → Send",
      saved: "Super users finish in 11.4 min against a 17.6 min average"
    }
  }
  ,
  // Process catalogue: every process Barry has analysed and uploaded.
  // steps / variants: [what happens, runs a week, minutes, human?]; tasks: [environment task, code]
  // km: the knowledge map of the process; env: its own RL environment; company: the company environment it links into.
  processes: [
    { id: "ticket-updates", name: "Updating service tickets", team: "Customer Service", analysed: "2 Dec", status: "analysed", runs: 354, avg: 17.6, auto: 89, people: 59, supers: 6,
      apps: ["Zendesk", "Salesforce", "Outlook"], company: "acme-service-desk",
      env: { id: "proc-ticket-updates", status: "live", version: "v4", tasks: 46, verified: 41, pass: 0.91 },
      steps: [["Read customer reply", 354, 2.2], ["Look up account in Salesforce", 331, 4.1], ["Draft reply from playbook 114", 298, 6.3], ["Review and send", 298, 3.4, true]],
      variants: [["Check for duplicate ticket", 79, 8.1], ["Apply refund macro", 41, 5.2], ["Escalate to tier 2", 34, 3.6, true]],
      tasks: [["read_reply", "sims.zendesk.ticket(has_reply=True)"], ["account_lookup", "sims.salesforce.account(ticket.requester)"], ["draft_from_aop", "kb.aop('AOP-114') → verifier: rubric"], ["human_checkpoint", "approvals.require('review_draft_reply')"]],
      km: { systems: ["Zendesk", "Salesforce", "Outlook", "Internal KB"], roles: ["Service desk agent", "Tier 2 agent", "Service lead"], docs: ["Playbook 114 · Ticket updates", "Playbook 131 · Refund handling", "SLA policy"], data: ["Ticket", "Account", "Order number", "SLA tier"] } },
    { id: "refunds", name: "Refund handling", team: "Customer Service", analysed: "2 Dec", status: "analysed", runs: 128, avg: 12.4, auto: 74, people: 31, supers: 3,
      apps: ["Zendesk", "Salesforce", "SAP"], company: "acme-service-desk",
      env: { id: "proc-refunds", status: "live", version: "v3", tasks: 48, verified: 42, pass: 0.88 },
      steps: [["Read refund request", 128, 1.8], ["Check order and payment in SAP", 121, 3.9], ["Apply refund macro", 104, 2.6], ["Approve refunds above €250", 37, 2.9, true]],
      variants: [["Partial refund", 22, 4.4], ["Replacement instead of refund", 14, 6.1], ["Fraud check", 6, 9.5, true]],
      tasks: [["check_order", "sims.sap.order(ticket.order_id)"], ["apply_refund", "sims.zendesk.macro('refund', amount<=250)"], ["approval_gate", "approvals.require('refund_over_250')"]],
      km: { systems: ["Zendesk", "SAP", "Salesforce"], roles: ["Service desk agent", "Service lead"], docs: ["Playbook 131 · Refund handling", "Refund policy", "Fraud checklist"], data: ["Order", "Payment", "Refund amount"] } },
    { id: "escalation", name: "Case escalation", team: "Customer Service", analysed: "1 Dec", status: "analysed", runs: 120, avg: 9.8, auto: 54, people: 22, supers: 2,
      apps: ["Zendesk", "Jira", "Slack"], company: "acme-service-desk",
      env: { id: "proc-escalation", status: "building", version: "v2", tasks: 34, verified: 29, pass: null },
      steps: [["Detect SLA risk", 120, 1.2], ["Gather case history", 120, 3.1], ["Choose tier 2 owner", 98, 2.4, true], ["Brief specialist in Jira", 98, 3.1]],
      variants: [["VIP account fast lane", 18, 4.0, true], ["Reopen after escalation", 11, 6.2]],
      tasks: [["sla_watch", "sims.zendesk.sla(breach_in<'2h')"], ["case_brief", "kb.template('escalation_brief') → verifier: rubric"], ["owner_checkpoint", "approvals.require('assign_tier2')"]],
      km: { systems: ["Zendesk", "Jira", "Slack"], roles: ["Tier 2 agent", "Team lead"], docs: ["Escalation matrix", "SLA policy"], data: ["Ticket", "SLA tier", "Jira issue"] } },
    { id: "invoices", name: "Invoice reconciliation", team: "Finance", analysed: "29 Nov", status: "analysed", runs: 212, avg: 14.2, auto: 84, people: 9, supers: 2,
      apps: ["Outlook", "Excel", "SAP"], company: "acme-finance-ops",
      env: { id: "proc-invoices", status: "live", version: "v3", tasks: 30, verified: 27, pass: 0.9 },
      steps: [["Download statement from AP inbox", 212, 1.6], ["Match lines to POs in Excel", 212, 6.8], ["Post matched invoices in SAP", 188, 3.1], ["Explain exceptions", 46, 2.7, true]],
      variants: [["Missing purchase order", 31, 8.2], ["Price variance over tolerance", 24, 5.6, true]],
      tasks: [["match_lines", "sims.excel.match(statement, sap.po_lines)"], ["post_invoice", "sims.sap.post(invoice, matched=True)"], ["variance_gate", "approvals.require('variance_over_2pct')"]],
      km: { systems: ["Outlook", "Excel", "SAP"], roles: ["AP specialist", "Controller"], docs: ["AP matching rules", "Tolerance policy"], data: ["Invoice", "Purchase order", "Vendor"] } },
    { id: "time-entry", name: "Time-entry approval", team: "Finance", analysed: "29 Nov", status: "analysed", runs: 640, avg: 3.1, auto: 98, people: 14, supers: 1,
      apps: ["SAP", "Excel", "Teams"], company: "acme-finance-ops",
      env: { id: "proc-time-entry", status: "live", version: "v2", tasks: 36, verified: 32, pass: 0.95 },
      steps: [["Open weekly timesheet", 640, 0.6], ["Check hours against project codes", 640, 1.4], ["Approve or return", 640, 1.1]],
      variants: [["Overtime above 10 h", 52, 3.4, true], ["Wrong project code", 38, 2.2]],
      tasks: [["check_codes", "sims.sap.timesheet(week).validate(codes)"], ["approve", "sims.sap.approve(timesheet)"], ["overtime_gate", "approvals.require('overtime_over_10h')"]],
      km: { systems: ["SAP", "Excel", "Teams"], roles: ["Controller", "Team manager"], docs: ["Overtime policy", "Project code list"], data: ["Timesheet", "Project code", "Employee ID"] } },
    { id: "vendors", name: "Vendor onboarding", team: "Finance", analysed: "28 Nov", status: "analysed", runs: 38, avg: 26.0, auto: 64, people: 6, supers: 1,
      apps: ["Outlook", "DocuSign", "SAP"], company: "acme-finance-ops",
      env: { id: "proc-vendors", status: "draft", version: "v1", tasks: 20, verified: 12, pass: null },
      steps: [["Read vendor form", 38, 4.0], ["Check tax and bank details", 38, 7.0], ["Create vendor in SAP", 36, 6.0], ["Approve new vendor", 36, 5.0, true]],
      variants: [["Missing tax ID", 9, 11.0], ["Foreign bank account", 5, 8.5, true]],
      tasks: [["read_form", "kb.extract('vendor_form') → verifier: fields"], ["create_vendor", "sims.sap.vendor.create(form)"], ["vendor_gate", "approvals.require('new_vendor')"]],
      km: { systems: ["Outlook", "DocuSign", "SAP"], roles: ["AP specialist", "Procurement lead"], docs: ["Vendor policy", "KYC checklist"], data: ["Vendor", "Bank account", "Tax ID"] } },
    { id: "leads", name: "Lead enrichment", team: "Sales", analysed: "27 Nov", status: "analysed", runs: 418, avg: 6.4, auto: 76, people: 18, supers: 2,
      apps: ["HubSpot", "LinkedIn", "Gmail"], company: "acme-sales-ops",
      env: { id: "proc-leads", status: "building", version: "v2", tasks: 22, verified: 9, pass: null },
      steps: [["Open new lead in HubSpot", 418, 0.8], ["Research company and role", 418, 3.2], ["Fill firmographic fields", 401, 1.6], ["Assign owner", 401, 0.8]],
      variants: [["Duplicate lead", 61, 2.4], ["Enterprise routing", 33, 2.0, true]],
      tasks: [["research", "sims.web.company(lead.domain) → verifier: fields"], ["fill_fields", "sims.hubspot.contact.update(fields)"], ["route_owner", "sims.hubspot.assign(rules.territory)"]],
      km: { systems: ["HubSpot", "LinkedIn", "Gmail"], roles: ["SDR", "Sales manager"], docs: ["ICP definition", "Territory rules"], data: ["Lead", "Company", "Owner"] } },
    { id: "pipeline", name: "Pipeline updates", team: "Sales", analysed: "27 Nov", status: "analysed", runs: 260, avg: 5.2, auto: 62, people: 21, supers: 3,
      apps: ["Salesforce", "Gmail", "Zoom"], company: "acme-sales-ops",
      env: { id: "proc-pipeline", status: "building", version: "v1", tasks: 18, verified: 6, pass: null },
      steps: [["Review last call notes", 260, 1.9], ["Update stage and amount", 260, 1.6], ["Log next step", 248, 1.7]],
      variants: [["Stage regression", 29, 3.3, true], ["Close date slip", 44, 1.8]],
      tasks: [["read_notes", "kb.notes(call.id) → verifier: rubric"], ["update_stage", "sims.salesforce.opportunity.update(stage, amount)"], ["next_step", "sims.salesforce.task.create(next_step)"]],
      km: { systems: ["Salesforce", "Gmail", "Zoom"], roles: ["Account executive", "Sales manager"], docs: ["Stage definitions", "Forecast rules"], data: ["Opportunity", "Contact", "Call notes"] } },
    { id: "quotes", name: "Quote preparation", team: "Sales", analysed: "26 Nov", status: "analysed", runs: 72, avg: 18.5, auto: 58, people: 11, supers: 2,
      apps: ["Salesforce", "Excel", "DocuSign"], company: "acme-sales-ops",
      env: { id: "proc-quotes", status: "draft", version: "v1", tasks: 14, verified: 4, pass: null },
      steps: [["Pull products and price book", 72, 4.2], ["Build quote in Excel", 72, 8.1], ["Discount approval", 31, 3.6, true], ["Send for signature", 66, 2.6]],
      variants: [["Custom terms", 12, 9.0, true], ["Multi-currency quote", 9, 5.5]],
      tasks: [["price_lookup", "sims.salesforce.pricebook(products)"], ["build_quote", "sims.excel.quote(template='Q-2026')"], ["discount_gate", "approvals.require('discount_over_15pct')"]],
      km: { systems: ["Salesforce", "Excel", "DocuSign"], roles: ["Account executive", "Deal desk"], docs: ["Price book", "Discount policy"], data: ["Quote", "Product", "Discount"] } },
    { id: "onboarding", name: "New-hire onboarding", team: "HR", analysed: "25 Nov", status: "analysed", runs: 14, avg: 95.0, auto: 58, people: 5, supers: 1,
      apps: ["Workday", "Okta", "Slack"], company: "acme-hr-onboarding",
      env: { id: "proc-onboarding", status: "draft", version: "v1", tasks: 14, verified: 0, pass: null },
      steps: [["Create worker in Workday", 14, 18], ["Provision accounts in Okta", 14, 32], ["Add to Slack channels", 14, 9], ["Welcome call", 14, 36, true]],
      variants: [["Contractor onboarding", 4, 41], ["Rehire", 2, 28]],
      tasks: [["create_worker", "sims.workday.worker.create(offer)"], ["provision", "sims.okta.assign(groups=role.groups)"], ["channels", "sims.slack.invite(channels=team.defaults)"]],
      km: { systems: ["Workday", "Okta", "Slack"], roles: ["People ops", "IT admin", "Hiring manager"], docs: ["Onboarding checklist", "Access matrix"], data: ["Worker", "Role", "Account"] } },
    { id: "leave", name: "Leave requests", team: "HR", analysed: "25 Nov", status: "analysed", runs: 86, avg: 4.1, auto: 81, people: 5, supers: 0,
      apps: ["Workday", "Slack"], company: "acme-hr-onboarding",
      env: { id: "proc-leave", status: "draft", version: "v1", tasks: 8, verified: 0, pass: null },
      steps: [["Read request", 86, 0.9], ["Check balance in Workday", 86, 1.4], ["Approve or decline", 86, 1.8, true]],
      variants: [["Negative balance", 7, 3.9, true], ["Overlapping team leave", 11, 2.6]],
      tasks: [["balance", "sims.workday.leave.balance(worker)"], ["decide", "approvals.require('leave_request')"]],
      km: { systems: ["Workday", "Slack"], roles: ["People ops", "Team manager"], docs: ["Leave policy"], data: ["Leave request", "Balance", "Worker"] } },
    { id: "order-exceptions", name: "Order exceptions", team: "Operations", analysed: "24 Nov", status: "analysed", runs: 96, avg: 22.5, auto: 61, people: 12, supers: 1,
      apps: ["SAP", "Excel", "Slack"], company: null, env: null,
      steps: [["Spot blocked order in SAP", 96, 3.5], ["Find the root cause", 96, 9.0], ["Fix order data", 81, 6.0], ["Notify customer service", 81, 4.0]],
      variants: [["Credit block", 24, 7.5, true], ["Stock shortage", 19, 11.0]],
      tasks: [["find_blocked", "sims.sap.orders(status='blocked')"], ["fix_order", "sims.sap.order.update(fields)"], ["notify", "sims.slack.post('#cs-orders')"]],
      km: { systems: ["SAP", "Excel", "Slack"], roles: ["Ops analyst", "Logistics lead"], docs: ["Exception codes", "Credit policy"], data: ["Sales order", "Customer", "Stock"] } },
    { id: "month-end", name: "Month-end close", team: "Finance", analysed: "today", status: "analysing", progress: 64, apps: ["SAP", "Excel"], people: 4 }
  ],

  // Used by the "Upload analysis" demo button on the Process Intelligence list
  uploadSample: { id: "carrier-booking", name: "Carrier booking", team: "Operations", analysed: "today", status: "analysing", progress: 0, runs: 144, avg: 8.6, auto: 72, people: 7, supers: 1,
    apps: ["SAP", "Outlook", "Slack"], company: null, env: null,
    steps: [["Read shipment request", 144, 1.4], ["Compare carrier rates", 144, 3.2], ["Book in carrier portal", 138, 2.6], ["Confirm in SAP", 138, 1.4]],
    variants: [["Urgent same-day shipment", 21, 4.8, true], ["Oversized freight", 9, 7.1]],
    tasks: [["rate_compare", "sims.carriers.rates(shipment) → verifier: cheapest_on_time"], ["book", "sims.carrier_portal.book(rate)"], ["confirm", "sims.sap.delivery.update(tracking)"]],
    km: { systems: ["SAP", "Outlook", "Carrier portal"], roles: ["Logistics lead", "Ops analyst"], docs: ["Carrier contracts", "Shipping SLA"], data: ["Shipment", "Rate", "Tracking number"] } }
  ,
  /* Rollout forecast: agents run on the simulated work in each process environment,
     then the simulation is calibrated against shadow runs in the live systems.
     sim0 = agent without Barry context, sim = same agent with company context,
     real = predicted success in live systems, band = ± range, shadow = shadow runs, seen = observed real success */
  forecast: {
    ran: "today 06:10", episodes: 1642, shadowRuns: 1390, gap: 1.4, hoursPerFte: 37.5,
    byProcess: {
      "ticket-updates": { sim0: 0.58, sim: 0.91, real: 0.88, band: 0.03, shadow: 412, seen: 0.87, check: "Refund above €250" },
      "refunds":        { sim0: 0.49, sim: 0.88, real: 0.84, band: 0.03, shadow: 268, seen: 0.85, check: "Refund above €250" },
      "escalation":     { sim0: 0.41, sim: 0.79, real: 0.73, band: 0.06, shadow: 0, check: "Tier 2 accepts the case" },
      "invoices":       { sim0: 0.52, sim: 0.90, real: 0.87, band: 0.03, shadow: 190, seen: 0.86, check: "Variance above 2%" },
      "time-entry":     { sim0: 0.71, sim: 0.95, real: 0.93, band: 0.02, shadow: 520, seen: 0.94, check: "None, spot checks weekly" },
      "vendors":        { sim0: 0.33, sim: 0.74, real: 0.65, band: 0.10, shadow: 0, check: "Bank details change" },
      "leads":          { sim0: 0.55, sim: 0.84, real: 0.79, band: 0.06, shadow: 0, check: "Enterprise leads" },
      "pipeline":       { sim0: 0.44, sim: 0.77, real: 0.71, band: 0.07, shadow: 0, check: "Stage moves to Closed" },
      "quotes":         { sim0: 0.37, sim: 0.72, real: 0.63, band: 0.10, shadow: 0, check: "Discount above 15%" },
      "onboarding":     { sim0: 0.28, sim: 0.66, real: 0.56, band: 0.12, shadow: 0, check: "Contract and payroll" },
      "leave":          { sim0: 0.60, sim: 0.86, real: 0.79, band: 0.09, shadow: 0, check: "Leave over 10 days" }
    }
  }
  ,
  /* Blueprint: the Work ledger for Acme. Observed work, vital signs, work profile, hand-over ladder, value and track record */
  blueprint: {
    observed: 12360, ready: 4200, hourCost: 48, weeks: 46, baselineDay: "day 1 · 16 Nov",
    /* What Barry Monitor itself returns, in the shape of the Barry MCP org metrics (get_org_metrics, get_data_quality).
       Rates are calibrated from a real 30-day Monitor pilot (organisation-level means of its six working days with
       metrics, Dec 2026), anonymised and applied to Acme's demo headcount. No names, titles or per-person data. */
    monitor: {
      algorithm: "deterministic-local-v1",
      quality: { employees: 412, active: 408, coverage: 99.1, freshness: "fresh", daysWithData: 14, daysExpected: 18, gap: "4 working days with no metrics yet" },
      avg: { repetition: 3.5, concentration: 52.6, automation: 58.6, focus: 25.4, switches: 24.9 },
      // daily trend: [day, repetition %, tool concentration %, automation score, focus block min, switches/h]
      trend: [["Thu", 3.72, 46.0, 67.5, 28.4, 23.2], ["Fri", 3.57, 50.5, 67.0, 27.6, 23.5], ["Mon", 2.68, 66.9, 29.6, 12.4, 20.6], ["Tue", 5.33, 55.0, 47.4, 25.6, 20.3], ["Wed", 3.48, 50.7, 70.2, 25.3, 28.1], ["Thu", 2.43, 46.6, 70.0, 33.2, 34.0]],
      // activity classification, share of classified time
      mix: [["Productivity apps", 76.0], ["Communication", 9.0], ["Browser", 8.4], ["Documents", 4.1], ["Spreadsheets", 2.9]],
      // what the classifier still counts as work tools but isn't: the shell and file dialogs
      noise: [["File Explorer", 19.5], ["File dialogs", 15.5]]
    },
    /* The company model the 50-expert panel converged on (research/blueprint-panel-50/SUMMARY.md).
       [key, layer, what it holds, source M = Monitor · C = connector · M+C, status live|partial|missing, headline metric, value, named by (of 50)] */
    company: [
      ["org", "Teams and roles", "Teams of 10 or more, roles and what each role costs an hour. A role is not a person, and an AI agent is a different kind of actor.", "M+C", "live", "Teams of 10+ observed", "6 of 6", 42],
      ["process", "Processes and activities", "What people do, step by step: variants, hand-offs and waiting.", "M+C", "partial", "Hours traced to a mapped process", "32%", 36],
      ["outcome", "Outcomes and quality", "What the work produces: first-time-right, cycle time, service levels.", "C", "partial", "Rework in mapped processes", "10%", 34],
      ["cost", "Cost and value", "Hours times the rate for each role, plus tools. Capacity value is not cash.", "M+C", "partial", "Cost per ticket update", "€4.74", 29],
      ["systems", "Systems and apps", "Which apps carry the work, for how long, and how often people switch between them.", "M", "live", "Apps carrying 95% of hours", "21 of 67", 25],
      ["objective", "Objectives and targets", "What the company is trying to achieve, with an owner and a target for each.", "C", "partial", "Objectives with an owner", "11 of 14", 22],
      ["governance", "Rules and decision rights", "Who may decide what, approval limits, and the policy AI must follow.", "M+C", "partial", "Approval rules in force", "12", 21],
      ["unit", "Units of work", "The ticket, invoice, order or lead each process moves. Joins desktop time to a result.", "C", "live", "Cases joined to a system record", "84%", 20],
      ["demand", "Customers and demand", "How much work arrives, when, and what was promised.", "C", "missing", "Volume against promise", "Not connected", 16],
      ["evidence", "Evidence and confidence", "How sure Barry is of each figure: coverage, baseline and gaps.", "M", "live", "Laptops reporting", "99%", 13]
    ],
    /* Business intelligence for the Blueprint. Every figure ties back to 12,360 observed h/wk on 412 laptops,
       €48 an hour fully loaded and 46 working weeks. Team-level only: cells under 10 people are never shown. */
    bi: {
      // [team, people, h/wk, bands [<30, 30–40, >40 h], switches/h, focus %, meeting h/person/wk, after-hours %, AI-ready h/wk, rework %, conformance %, knowledge %, attrition % (12 mo), weekly AI users %]
      teams: [["Customer Service", 128, 3890, [38, 66, 24], 28.6, 18, 2.1, 6, 1598, 17, 58, 62, 24, 72],
        ["Finance", 64, 2210, [12, 39, 13], 22.0, 38, 4.4, 11, 862, 9, 71, 71, 9, 61],
        ["Sales", 82, 2240, [23, 45, 14], 27.0, 24, 5.6, 12, 605, 12, 49, 44, 18, 70],
        ["Operations", 58, 1940, [12, 37, 9], 24.0, 33, 4.0, 8, 718, 15, 66, 58, 12, 50],
        ["HR", 36, 1060, [7, 26, 3], 20.9, 35, 6.0, 7, 233, 8, 61, 49, 8, 50],
        ["Engineering", 44, 1020, [8, 26, 10], 19.0, 52, 4.8, 14, 184, 11, 55, 63, 11, 82]],
      // [app, h/wk, category, paid seats, active in 30 days, € per seat a month]. Hours add up to 12,360.
      apps: [["Outlook", 1900, "Email & messaging", 430, 418, 36], ["Slack", 740, "Email & messaging", 430, 301, 13.5], ["Teams chat", 310, "Email & messaging"],
        ["Teams meetings", 1110, "Meetings"], ["Zoom", 560, "Meetings", 120, 46, 19],
        ["Zendesk", 1360, "Core business systems", 140, 131, 115], ["SAP S/4HANA", 740, "Core business systems", 95, 88, 150], ["Workday", 310, "Core business systems"],
        ["Salesforce", 980, "CRM & sales", 110, 86, 165], ["HubSpot", 250, "CRM & sales", 40, 22, 90],
        ["Excel", 940, "Productivity & documents"], ["Word", 370, "Productivity & documents"], ["Google Drive", 250, "Productivity & documents"], ["PowerPoint", 185, "Productivity & documents"], ["Notion", 185, "Productivity & documents", 60, 21, 18],
        ["Jira", 250, "Engineering"], ["VS Code", 200, "Engineering"], ["GitHub", 170, "Engineering"],
        ["Web research", 555, "Browser & other"], ["Internal portals", 310, "Browser & other"], ["Other", 190, "Browser & other"],
        ["ChatGPT Enterprise", 260, "AI tools", 250, 214, 55], ["Claude Team", 160, "AI tools", 120, 96, 28], ["Microsoft Copilot", 75, "AI tools", 200, 180, 28.1], ["GitHub Copilot", 0, "AI tools", 40, 28, 18]],
      appsInUse: 67, appsFor95: 21,
      overlaps: [["Slack", "Teams chat", "two chat tools; 41% of people use both every week"], ["Zoom", "Teams meetings", "two meeting tools; Zoom seats are 38% used"], ["HubSpot", "Salesforce", "two CRMs; Sales re-keys leads from HubSpot"], ["Notion", "Google Drive", "two places for documents; Notion seats are 35% used"]],
      // process id: [volume a week, process h/wk, cycle time, flow efficiency %, rework %, hand-offs per case, exception %, € per unit, unit]
      flow: { "ticket-updates": [18330, 1810, "26 h", 13, 9, 1.3, 8, 4.74, "ticket update"], refunds: [1650, 341, "31 h", 18, 6, 2.4, 19, 9.92, "refund"],
        escalation: [1100, 180, "3.4 days", 6, 14, 3.1, 31, 7.85, "escalation"], invoices: [1200, 245, "9.6 days", 15, 4, 2.2, 18, 9.80, "invoice"],
        "time-entry": [4100, 212, "1.2 days", 41, 11, 1.0, 6, 2.48, "time entry"], vendors: [12, 42, "6.5 days", 8, 10, 3.6, 27, 168, "new vendor"],
        leads: [2600, 233, "3.2 h to first reply", 26, 13, 1.4, 12, 4.30, "lead"], pipeline: [3900, 338, "2.1 days behind", 35, 7, 1.1, 9, 4.16, "update"],
        quotes: [160, 147, "2.8 days", 11, 16, 2.7, 24, 44.10, "quote"], "order-exceptions": [2400, 360, "1.9 days", 20, 15, 2.9, 44, 7.20, "exception"],
        onboarding: [3, 30, "ready on day 5", 5, 12, 5.2, 35, 480, "new hire"], leave: [260, 18, "0.8 days", 30, 3, 1.2, 7, 3.32, "request"] },
      processCoverage: 32,
      // AI potential ladder, h/wk: what the work could technically allow, what is ready today, what is realistic in year 1
      ai: { technical: 7045, ready: 4200, realistic: 829, liveSuccess: 0.82, rampY1: 0.24, adoptionUsers: 272, adoptionPct: 66 },
      cost: { turnover: [1300000, 5300000], attrition: 16 },
      ret: { investmentY1: 540000, redeploy: [["Escalations and complex cases", 45], ["Backlog", 25], ["Training and coaching", 10], ["Not yet assigned", 20]] },
      coverage: { classified: 89, caseJoin: 84, events: "2.4M", connectors: [["HR system", "Workday", true], ["Ticketing", "Zendesk", true], ["ERP", "SAP S/4HANA", true], ["CRM", "Salesforce", true], ["Sign-in", "Okta", true], ["Calendar", "Microsoft 365", false], ["Finance", "Revenue and payroll totals", true], ["Licences and spend", "not connected", false]] }
    },
    /* Work ledger (research/framework-panel-50/FRAMEWORK-v1.0.md): Barry's own way of evaluating a company.
       Team mix by how rule-bound the work is (dimension 2 of the work profile), share of each team's observed hours. */
    rules: [["rule", "Written rule", "#26245A", "a rule anyone can follow, written down"], ["known", "Known exceptions", "#524FC0", "a rule with exceptions people know"],
      ["judge", "Judgement", "#8F8DE2", "weighing context and trade-offs"], ["novel", "Novel", "#D4D3F5", "no precedent; worked out each time"]],
    teams: [["Customer Service", 3890, [38, 34, 18, 10]], ["Finance", 2210, [46, 30, 18, 6]], ["Sales", 2240, [24, 36, 28, 12]],
      ["Operations", 1940, [42, 32, 20, 6]], ["HR", 1060, [28, 34, 28, 10]], ["Engineering", 1020, [22, 30, 26, 22]]],
    hidden: [["61%", "of work happens outside the system of record", "Outlook, Excel and Slack carry most of it"],
      ["38%", "of senior agents' time goes to tier-1 tickets", "The quickest win: AI takes tier 1, they keep escalations"],
      ["41", "exception paths observed, 12 never documented", "Mostly in refunds and order exceptions"],
      ["6", "processes use Excel as a workaround", "Copying between SAP and a spreadsheet"]],
    /* Each task profiled on six dimensions, with a hand-over rung per stage.
       p: [how repeatable, how rule-bound, how checkable, what's at stake, who else it needs, where the know-how lives], each level 0–3
       st: target rung for [gather, make sense, decide, act] · at: rung live today (headline) · status: proven | proof | notyet | remove
       grade: evidence grade A–D · doer: who builds or does it · legal: EU AI Act tier · input: input form · gate: what the next rung still needs */
    activities: [
      { n: "Update ticket status", proc: "ticket-updates", h: 42, p: [0, 0, 0, 0, 0, 0], st: [3, 3, 3, 3], at: 3, status: "proven", grade: "A", doer: "Agent", legal: "minimal", input: "structured", gate: "Rung 4 needs a time-to-stop drill and 6 weeks at rung 3 within tolerance (week 4 now)" },
      { n: "Draft customer replies", proc: "ticket-updates", h: 31, p: [1, 1, 1, 1, 0, 1], st: [3, 3, 2, 2], at: 2, status: "proven", grade: "A", doer: "Agent", legal: "transparency", input: "documents and messages", gate: "Rung 3 needs a planted-error check: reviewers send 97% of drafts unchanged" },
      { n: "Classify and route tickets", proc: "ticket-updates", h: 18, p: [0, 1, 0, 0, 1, 0], st: [3, 3, 3, 3], at: 2, status: "proof", grade: "A", doer: "Agent", legal: "minimal", input: "documents and messages", gate: "Shadow week 2 of 4 for rung 3 · override rate 4% against a 5% tolerance" },
      { n: "Approve time entries", proc: "time-entry", h: 24, p: [0, 0, 0, 0, 2, 0], st: [4, 4, 4, 4], at: 3, status: "proof", grade: "A", doer: "Rule", legal: "minimal", input: "structured", gate: "Rung 4: time-to-stop drill passed · week 5 of 6 at rung 3 within tolerance" },
      { n: "Re-key timesheets into SAP", proc: "time-entry", h: 6, p: [0, 0, 0, 0, 0, 0], st: [0, 0, 0, 0], at: 0, status: "remove", grade: "A", doer: "Removed", legal: "minimal", input: "structured", gate: "Removed 2 Dec: Workday now posts to SAP directly" },
      { n: "Match invoices to purchase orders", proc: "invoices", h: 29, p: [0, 0, 0, 1, 1, 0], st: [3, 3, 3, 3], at: 3, status: "proven", grade: "A", doer: "Rule", legal: "minimal", input: "structured", gate: "Rung 4 needs stakes 'undo in minutes': variances above 2% go to a person" },
      { n: "Chase missing invoice data", proc: "invoices", h: 11, p: [1, 1, 2, 0, 3, 1], st: [2, 2, 2, 2], at: 1, status: "proof", grade: "A", doer: "Agent", legal: "minimal", input: "documents and messages", gate: "Simulation passed on 312 cases · owner on record still missing" },
      { n: "Approve refunds under €250", proc: "refunds", h: 14, p: [0, 0, 1, 1, 0, 0], st: [3, 3, 3, 3], at: 2, status: "proof", grade: "A", doer: "Agent", legal: "minimal", input: "structured", gate: "Shadow week 3 of 4 · agreement 92% against the team's own 90%" },
      { n: "Approve refunds above €250", proc: "refunds", h: 6, p: [1, 2, 2, 2, 2, 1], st: [2, 2, 1, 1], at: 1, status: "proven", grade: "A", doer: "Agent", legal: "minimal", input: "structured", gate: "Held at rung 1: judgement on money that is hard to get back" },
      { n: "Enrich new leads", proc: "leads", h: 26, p: [0, 1, 1, 0, 0, 1], st: [3, 3, 3, 3], at: 1, status: "proof", grade: "B", doer: "Agent", legal: "minimal", input: "mixed", gate: "Rung 2 needs a Simulation pass: 186 of 200 cases run" },
      { n: "Update pipeline stages", proc: "pipeline", h: 15, p: [1, 1, 2, 1, 1, 2], st: [2, 2, 2, 2], at: 1, status: "proof", grade: "B", doer: "Agent", legal: "minimal", input: "structured", gate: "Rules live across systems and are unwritten: playbook in review with Sales" },
      { n: "Escalate complex cases", proc: "escalation", h: 12, p: [2, 2, 2, 2, 3, 3], st: [1, 1, 0, 0], at: 1, status: "proof", grade: "C", doer: "Agent", legal: "minimal", input: "conversation", gate: "Know-how is in people: agent gathers context only until the escalation playbook is written and signed" },
      { n: "Build quotes", proc: "quotes", h: 14, p: [2, 2, 2, 1, 2, 2], st: [2, 2, 1, 1], at: 0, status: "proof", grade: "C", doer: "Agent", legal: "minimal", input: "mixed", gate: "Rung 1 needs data use agreed with Sales · scheduled for 18 Dec" },
      { n: "Check vendor bank details", proc: "vendors", h: 4, p: [1, 1, 2, 3, 2, 1], st: [1, 0, 0, 0], at: 0, status: "notyet", grade: "B", doer: "Person", legal: "minimal", input: "documents and messages", gate: "Irreversible and a key control: a person decides; an agent may gather once a compensating control is tested" },
      { n: "Coordinate new-hire setup", proc: "onboarding", h: 13, p: [1, 1, 1, 1, 3, 2], st: [2, 2, 1, 2], at: 0, status: "proof", grade: "D", doer: "Agent", legal: "minimal", input: "documents and messages", gate: "Grade D: 14 runs a week, not yet joined to Workday · no verdict above rung 1" },
      { n: "Shortlist job applicants", proc: "onboarding", h: 8, p: [1, 2, 2, 2, 1, 2], st: [1, 0, 0, 0], at: 0, status: "notyet", grade: "D", doer: "Person", legal: "high-risk", input: "documents and messages", gate: "EU AI Act Annex III: held until human oversight (Art. 14) and deployer duties (Art. 26) are in place" },
      { n: "Resolve order exceptions", proc: "order-exceptions", h: 20, p: [2, 1, 2, 1, 3, 2], st: [2, 2, 1, 1], at: 0, status: "notyet", grade: "B", doer: "Agent", legal: "minimal", input: "mixed", gate: "Remove failure demand first: 44% of exceptions come from two suppliers' bad data" },
      { n: "Copy order data between SAP and Excel", proc: "order-exceptions", h: 9, p: [0, 0, 0, 0, 0, 0], st: [0, 0, 0, 0], at: 0, status: "remove", grade: "B", doer: "Removed", legal: "minimal", input: "structured", gate: "Redesign signed off 11 Dec: the SAP exception report replaces the spreadsheet" }
    ],
    /* Label agreement: the team labels a sample, Barry publishes kappa. [team, sampled episodes, kappa] */
    labels: [["Customer Service", 50, 0.78], ["Finance", 44, 0.82], ["Sales", 40, 0.64], ["Operations", 38, 0.69], ["HR", 30, 0.57], ["Engineering", 32, 0.61]],
    /* The constraint (theory of constraints): where throughput is decided */
    constraint: { proc: "escalation", name: "Tier-2 escalations", perWeek: 1100, wip: 740, util: 94, flowEff: 6, waitDays: 3.4, sla: 71, slaTarget: "2 working days", handoffs: 3.1 },
    /* Capacity, h/wk: paid hours, practical capacity at 80%, and freed hours by status */
    capacity: { paid: 16480, practicalPct: 80, atConstraint: 0, removed: 15 },
    /* The ten steps of the company scan, with where Acme stands */
    scan: [["Ground rules", "done", "DPIA signed 2 Nov · works agreement signed 9 Nov"], ["Frame", "done", "14 objectives, 11 with an owner · first guess at the constraint: tier-2 escalations"],
      ["Observe", "done", "18 days · 408 of 412 laptops · 12% of work estimated off the laptop"], ["Map", "active", "12 processes · 84% of cases joined to a system record"],
      ["Measure flow and cost", "done", "Baseline locked 16 Nov · constraint confirmed at 94% utilisation"], ["Profile the work", "active", "18 tasks profiled · label agreement 0.71, provisional"],
      ["Remove or redesign", "active", "2 steps removed, 15 h/wk · failure demand found in order exceptions"], ["Decide who does it", "active", "18 tasks with a target rung · 12 owners on record"],
      ["Prove it", "active", "4 proven · 10 in proof · 1,390 shadow runs"], ["Bank and hold", "active", "Benefits register: 5 items · month 2 of 12"]],
    /* Benefits register: one row per opportunity. Capacity fate in h/wk: [absorbed, redeployed, hiring avoided, not realised].
       Planned cash is after a 40% reference-class haircut; realised cash needs the ledger, which is not connected. */
    benefits: [
      { n: "Ticket status updates at rung 3", proc: "ticket-updates", owner: "Head of Customer Service", path: "Hiring avoided", mech: "2 open tier-1 roles not backfilled", cash: 62000, h: 32, fate: [9, 14, 4, 5] },
      { n: "Time-entry approvals at rung 3", proc: "time-entry", owner: "Finance operations lead", path: "Overtime cut", mech: "Month-end overtime in payroll", cash: 18000, h: 21, fate: [19, 0, 0, 2] },
      { n: "Invoice matching by rules", proc: "invoices", owner: "Accounts payable manager", path: "Contractor cut", mech: "Temporary AP contractor ends in March", cash: 41000, h: 22, fate: [4, 8, 0, 10] },
      { n: "Timesheet re-keying removed", proc: "time-entry", owner: "Finance operations lead", path: "Capacity only", mech: "Hours moved to month-end close", cash: 0, h: 6, fate: [0, 6, 0, 0] },
      { n: "Draft replies at rung 2, hours to escalations", proc: "ticket-updates", owner: "Head of Customer Service", path: "Redeploy", mech: "Senior agents move to tier-2 escalations, the constraint", cash: 0, h: 14, fate: [0, 6, 0, 8] }
    ],
    /* Revenue per employee: the measure the business is run on. Rolling 12 months from the finance system (revenue and headcount totals only). */
    revenue: { last12: 61800000, fte: 412, base: ["FY2025", 145000], trend: [["Q4 25", 145000], ["Q1 26", 146200], ["Q2 26", 147900], ["Q3 26", 149100], ["Now", 150000]], target: 160000 },
    /* Observed hours by what the work does for the customer (value role from the Work ledger), h/wk */
    valueRole: [["Serves customers", 4700, "work a customer sees or pays for"], ["Runs the business", 5070, "back-office work the company needs"], ["Required control", 1110, "checks and approvals the rules demand"], ["Failure demand and waste", 1480, "work that exists because something went wrong earlier"]],
    reinstated: 21, // new-task hours agents created (reviews, exceptions), h/wk
    /* Change in the headline unit cost since day 1, split so only efficiency is credited to a change */
    bridge: { metric: "Cost per resolved ticket", from: 6.6, to: 6.1, volume: -0.08, mix: 0.03, efficiency: -0.45 },
    /* Track record: each verdict logged as a dated forecast before proof, then scored. p = stated probability, hit = 1 or 0 */
    track: [
      { v: "Time-entry approvals reach 94% first-time-right at rung 3", by: "1 Dec", p: 0.85, hit: 1, got: "94%" },
      { v: "Ticket status updates: override rate under 5% in shadow", by: "28 Nov", p: 0.8, hit: 1, got: "3.1%" },
      { v: "Refunds under €250: live within 3 pts of the simulation", by: "8 Dec", p: 0.75, hit: 1, got: "88% vs 85%" },
      { v: "Draft replies: reviewers edit fewer than 20% of drafts", by: "10 Dec", p: 0.65, hit: 1, got: "14%" },
      { v: "Invoice matching gives 30 h/wk back by mid-December", by: "15 Dec", p: 0.7, hit: 0, got: "22 h, 12 h realised" },
      { v: "Lead enrichment passes the Simulation at grade B", by: "10 Dec", p: 0.6, hit: 0, got: "186 of 200 cases run" }
    ]
  }
  ,
  /* Central knowledge base: versions, where each part comes from, pending changes, documents */
  /* Security: what Barry Monitor sees about AI use, from metadata only (app, destination, data class, volume).
     Prompt and file content is never stored; flagged events keep a redacted excerpt. */
  security: {
    policy: { name: "AI Acceptable Use Policy", version: "v2.1", owner: "Sofia Marin", updated: "14 Oct" },
    // sev: critical | high | medium | low · state: open | investigating | resolved
    findings: [
      { id: "SEC-1042", sev: "critical", state: "open", at: "today 09:12", emp: "EMP-B19", area: "scripts", rule: "p6",
        title: "Python script emails a customer export to a personal Gmail",
        summary: "lead_sync.py runs every hour, reads the latest HubSpot contacts export and sends it to a personal Gmail address over SMTP.",
        tool: "ChatGPT (personal)", data: "2,140 contacts · names, emails, phone numbers", dest: "smtp.gmail.com → personal address",
        steps: [["08:58", "HubSpot export saved", "contacts_2024-12-04.csv · 2,140 rows"], ["09:01", "Script written in ChatGPT, personal account", "lead_sync.py · 64 lines, copied to ~/scripts"], ["09:04", "Scheduled with cron", "runs at minute 0 of every hour"], ["09:12", "Attachment sent to smtp.gmail.com", "3.4 MB · recipient outside acme.com"]] },
      { id: "SEC-1039", sev: "high", state: "open", at: "today 08:31", emp: "EMP-A08", area: "activity", rule: "p2",
        title: "Customer card details pasted into a personal ChatGPT account",
        summary: "Three Zendesk ticket threads with card last-four digits and home addresses were pasted into chatgpt.com while signed in with a personal account.",
        tool: "ChatGPT (personal)", data: "3 tickets · card last-4, addresses", dest: "chatgpt.com · personal account, no SSO",
        steps: [["08:24", "Copied from Zendesk", "ticket #48211, #48230, #48244"], ["08:26", "Pasted into chatgpt.com", "signed in as a personal account"], ["08:31", "Reply copied back into Zendesk", "redacted excerpt kept: \u201cRefund to card ending ••••\u201d"]] },
      { id: "SEC-1036", sev: "high", state: "investigating", at: "yesterday", emp: "EMP-D33", area: "access", rule: "p5",
        title: "Lovable app can read the whole company Google Drive",
        summary: "An inventory dashboard built in Lovable was connected to Google Workspace with full Drive access and published on a public lovable.app address.",
        tool: "Lovable", data: "Drive · all files the user can open", dest: "stock-pulse.lovable.app · public link",
        steps: [["Mon 14:02", "Signed in to Lovable with company Google account", ""], ["Mon 14:05", "Granted scope drive (all files) and gmail.readonly", ""], ["Mon 16:40", "App published to a public URL", "stock-pulse.lovable.app"], ["Yesterday", "stock_check.py starts posting SAP stock levels to the app", "every 30 minutes"]] },
      { id: "SEC-1033", sev: "medium", state: "open", at: "yesterday", emp: "EMP-F02", area: "activity", rule: "p4",
        title: "Source code uploaded to Gemini on a personal account",
        summary: "A zip of the billing-service repository was uploaded to gemini.google.com to ask for a refactor. Gemini is not an approved coding tool.",
        tool: "Gemini (personal)", data: "billing-service.zip · 412 files", dest: "gemini.google.com · personal account",
        steps: [["16:11", "Repository zipped", "billing-service · main branch"], ["16:13", "Uploaded to gemini.google.com", "personal account"]] },
      { id: "SEC-1031", sev: "medium", state: "open", at: "Tue", emp: "EMP-F09", area: "activity", rule: "p4",
        title: "Production API key pasted into an AI coding chat",
        summary: "A Datadog API key appeared in a Cursor chat prompt while debugging an alert. The key is still active.",
        tool: "Cursor", data: "1 secret · Datadog API key", dest: "Cursor chat",
        steps: [["11:40", "Copied from Datadog settings", "API key, production org"], ["11:41", "Pasted into Cursor chat", "redacted excerpt kept: \u201cDD_API_KEY=••••c91\u201d"]] },
      { id: "SEC-1027", sev: "medium", state: "investigating", at: "Mon", emp: "EMP-C22", area: "access", rule: "p7",
        title: "AI note-taker joined a Q4 forecast call without consent",
        summary: "Otter.ai has calendar access and joined an internal Finance call automatically. Two participants were external.",
        tool: "Otter.ai", data: "1 meeting · 52 min recording and transcript", dest: "otter.ai",
        steps: [["Mon 10:00", "Otter.ai joined \u201cQ4 forecast review\u201d", "invited through calendar access"], ["Mon 10:52", "Transcript shared to all invitees", "including 2 external addresses"]] },
      { id: "SEC-1022", sev: "low", state: "resolved", at: "28 Nov", emp: "EMP-B03", area: "access", rule: "p5",
        title: "Bolt.new project held a Salesforce access token",
        summary: "A quote calculator built in Bolt.new stored a Salesforce token in its source. The token was rotated and the project deleted.",
        tool: "Bolt.new", data: "1 token · Salesforce", dest: "bolt.new project",
        steps: [["28 Nov", "Token found in project source", ""], ["28 Nov", "Token rotated by IT", ""], ["29 Nov", "Project deleted by owner", ""]] }
    ],
    // status: approved | tolerated | unapproved | blocked · account: how people sign in
    tools: [
      { id: "chatgpt-ent", name: "ChatGPT Enterprise", logo: "openai", kind: "Chat assistant", status: "approved", account: "Company SSO", users: 214, sessions: 3120, trend: 6, depts: ["Customer Service", "Sales", "Operations", "HR"], top: ["EMP-A41", "EMP-B19", "EMP-D33"] },
      { id: "m365-copilot", name: "Microsoft Copilot", logo: "microsoft", kind: "Office assistant", status: "approved", account: "Company SSO", users: 180, sessions: 1940, trend: 3, depts: ["Finance", "HR", "Operations"], top: ["EMP-C22", "EMP-E04", "EMP-D11"] },
      { id: "claude", name: "Claude Team", logo: "claude", kind: "Chat assistant", status: "approved", account: "Company SSO", users: 96, sessions: 1210, trend: 14, depts: ["Engineering", "Sales", "Finance"], top: ["EMP-F02", "EMP-C07", "EMP-B03"] },
      { id: "gh-copilot", name: "GitHub Copilot", logo: "github", kind: "Coding", status: "approved", account: "Company SSO", users: 28, sessions: 860, trend: 2, depts: ["Engineering"], top: ["EMP-F02", "EMP-F09"] },
      { id: "cursor", name: "Cursor", logo: "cursor", kind: "Coding", status: "tolerated", account: "Mixed", users: 14, sessions: 410, trend: 22, depts: ["Engineering"], top: ["EMP-F09", "EMP-F02"] },
      { id: "perplexity", name: "Perplexity", kind: "Search", status: "tolerated", account: "Personal accounts", users: 22, sessions: 290, trend: 9, depts: ["Sales", "Operations"], top: ["EMP-B03", "EMP-B19"] },
      { id: "chatgpt-personal", name: "ChatGPT (personal)", logo: "openai", kind: "Chat assistant", status: "unapproved", account: "Personal accounts", users: 37, sessions: 520, trend: 18, depts: ["Customer Service", "Sales", "Finance"], top: ["EMP-A08", "EMP-B19", "EMP-C07"] },
      { id: "gemini-personal", name: "Gemini (personal)", kind: "Chat assistant", status: "unapproved", account: "Personal accounts", users: 9, sessions: 96, trend: 4, depts: ["Engineering", "Operations"], top: ["EMP-F02", "EMP-D33"] },
      { id: "lovable", name: "Lovable", kind: "App builder", status: "unapproved", account: "Company Google account", users: 6, sessions: 74, trend: 50, depts: ["Operations", "Sales"], top: ["EMP-D33", "EMP-B19"] },
      { id: "bolt", name: "Bolt.new", kind: "App builder", status: "unapproved", account: "Personal accounts", users: 4, sessions: 38, trend: 33, depts: ["Sales", "Operations"], top: ["EMP-B03"] },
      { id: "otter", name: "Otter.ai", kind: "Meeting notes", status: "unapproved", account: "Company Microsoft account", users: 11, sessions: 64, trend: 10, depts: ["Finance", "Sales", "HR"], top: ["EMP-C22", "EMP-B03"] },
      { id: "deepl", name: "DeepL", kind: "Translation", status: "approved", account: "Company SSO", users: 40, sessions: 230, trend: -4, depts: ["Customer Service", "HR"], top: ["EMP-A12", "EMP-E04"] }
    ],
    // OAuth grants people gave third-party web apps on company accounts
    grants: [
      { id: "g1", app: "Lovable", to: "Google Workspace", logo: "googledrive", scopes: ["Drive · all files", "Gmail · read"], emp: "EMP-D33", granted: "Mon", used: "2 h ago", risk: "high", status: "active", approved: false },
      { id: "g2", app: "ChatGPT (personal)", to: "Google Drive", logo: "googledrive", scopes: ["Drive · read files"], emp: "EMP-A08", granted: "21 Nov", used: "today", risk: "high", status: "active", approved: false },
      { id: "g3", app: "n8n Cloud", to: "Gmail", logo: "gmail", scopes: ["Gmail · send as user", "HubSpot · contacts"], emp: "EMP-B19", granted: "12 Nov", used: "1 h ago", risk: "high", status: "active", approved: false },
      { id: "g4", app: "Otter.ai", to: "Microsoft 365", logo: "microsoft", scopes: ["Calendar · read all", "Meetings · join"], emp: "EMP-C22", granted: "3 Nov", used: "Mon", risk: "medium", status: "active", approved: false },
      { id: "g5", app: "Bolt.new", to: "GitHub · acme org", logo: "github", scopes: ["Repositories · read and write"], emp: "EMP-F02", granted: "19 Nov", used: "yesterday", risk: "medium", status: "active", approved: false },
      { id: "g6", app: "Zapier", to: "Salesforce", logo: "salesforce", scopes: ["Full API access"], emp: "EMP-B03", granted: "2 Oct", used: "today", risk: "medium", status: "active", approved: true },
      { id: "g7", app: "Cursor", to: "GitHub · acme org", logo: "github", scopes: ["Repositories · read"], emp: "EMP-F09", granted: "8 Sep", used: "today", risk: "low", status: "active", approved: true },
      { id: "g8", app: "Claude Team", to: "Google Drive", logo: "googledrive", scopes: ["Drive · selected files"], emp: "EMP-C07", granted: "1 Oct", used: "today", risk: "low", status: "active", approved: true },
      { id: "g9", app: "Notion AI", to: "Slack", logo: "slack", scopes: ["Channels · read public"], emp: "EMP-E04", granted: "15 Sep", used: "3 days ago", risk: "low", status: "active", approved: true }
    ],
    // Scripts and automations found on laptops and in personal cloud accounts, with their owners
    scripts: [
      { id: "s1", name: "lead_sync.py", kind: "Python script", where: "Laptop · cron, hourly", emp: "EMP-B19", reads: "HubSpot export", sends: "smtp.gmail.com (personal)", built: "ChatGPT (personal)", runs: 168, risk: "critical", reviewed: false, finding: "SEC-1042" },
      { id: "s2", name: "stock_check.py", kind: "Python script", where: "Laptop · scheduled task", emp: "EMP-D33", reads: "SAP GUI scripting", sends: "stock-pulse.lovable.app", built: "Lovable", runs: 336, risk: "high", reviewed: false, finding: "SEC-1036" },
      { id: "s3", name: "ticket_tagger.user.js", kind: "Browser userscript", where: "Chrome · on Zendesk", emp: "EMP-A41", reads: "Open Zendesk ticket", sends: "api.openai.com (personal key)", built: "ChatGPT Enterprise", runs: 610, risk: "medium", reviewed: false, proc: "ticket-updates" },
      { id: "s4", name: "LinkedIn → HubSpot enrich", kind: "n8n workflow", where: "n8n Cloud · every 15 min", emp: "EMP-B19", reads: "LinkedIn profiles", sends: "HubSpot · contacts", built: "n8n", runs: 672, risk: "medium", reviewed: false, proc: "leads" },
      { id: "s5", name: "invoice_match.xlsm", kind: "Excel macro", where: "Laptop · on open", emp: "EMP-C07", reads: "SAP AP export", sends: "Finance shared drive", built: "Claude Team", runs: 42, risk: "low", reviewed: true, proc: "invoices" },
      { id: "s6", name: "release-notes.sh", kind: "Git hook", where: "Laptop · on push", emp: "EMP-F02", reads: "Commit messages", sends: "Claude API (company key)", built: "Claude Team", runs: 31, risk: "low", reviewed: true },
      { id: "s7", name: "Leave request reminder", kind: "Power Automate flow", where: "Microsoft 365 · daily", emp: "EMP-E04", reads: "Workday leave requests", sends: "Teams", built: "Microsoft Copilot", runs: 5, risk: "low", reviewed: true }
    ],
    // Each rule of the policy, measured against what Barry Monitor sees this week
    rules: [
      { id: "p1", rule: "Use approved AI tools for company work", measure: "AI sessions in approved or tolerated tools", ok: 91, events: 792, tab: "tools" },
      { id: "p2", rule: "No customer personal data in AI tools without an enterprise agreement", measure: "Prompts with customer data that stayed in approved tools", ok: 97, events: 6, tab: "activity" },
      { id: "p3", rule: "Sign in to AI tools with company SSO", measure: "AI users signing in with SSO", ok: 84, events: 59, tab: "tools" },
      { id: "p4", rule: "No source code or secrets outside approved coding tools", measure: "Code and secret events in approved tools", ok: 93, events: 2, tab: "activity" },
      { id: "p5", rule: "IT approves any app before it gets access to company data", measure: "Third-party grants approved by IT", ok: 44, events: 5, tab: "access" },
      { id: "p6", rule: "Scripts that move company data have an owner and a review", measure: "Scripts reviewed", ok: 43, events: 4, tab: "scripts" },
      { id: "p7", rule: "AI note-takers only join with every participant's consent", measure: "Recorded meetings with consent", ok: 88, events: 1, tab: "access" }
    ],
    // Weekly AI sessions by the status of the tool used (last 8 weeks)
    weeks: [
      ["14 Oct", 5200, 380, 210], ["21 Oct", 5480, 410, 260], ["28 Oct", 5610, 450, 330], ["4 Nov", 5900, 470, 420],
      ["11 Nov", 6120, 520, 560], ["18 Nov", 6350, 560, 640], ["25 Nov", 6610, 610, 720], ["2 Dec", 7360, 700, 792]
    ],
    // Things Barry Monitor sees that the policy does not cover yet
    gaps: [
      ["Apps published to public URLs", "Lovable and Bolt.new apps built on company data can be shared with anyone. The policy says nothing about publishing."],
      ["Personal API keys in scripts", "Two scripts call AI APIs with keys paid for personally, outside company billing and logging."],
      ["AI-written scripts on laptops", "Scripts generated by AI tools run on schedules with no owner sign-off. Rule 6 only covers scripts IT knows about."]
    ],
    patterns: [
      { k: "Personal accounts fill the gaps", v: "+18%", d: "Personal ChatGPT use rises on days the Enterprise workspace hits its message cap. 7 of 10 sessions start within an hour of a cap notice.", tab: "tools" },
      { k: "Copy from the CRM, paste into AI", v: "64%", d: "of customer-data events start in Zendesk or HubSpot and end in a chat window. Customer Service and Sales carry the most risk.", tab: "activity" },
      { k: "App builders are spreading outside Engineering", v: "2 → 10", d: "people used Lovable or Bolt.new in the last four weeks, none of them engineers. Most connected a company account to do it.", tab: "access" },
      { k: "Scripts copy the work Barry already mapped", v: "3 of 7", d: "scripts automate a mapped process: ticket updates, invoice reconciliation and lead enrichment. Review them, then turn the safe ones into agents.", tab: "scripts" },
      { k: "Risky use happens after hours", v: "58%", d: "of unapproved sessions happen between 18:00 and 22:00, mostly from home networks, when people finish work they could not do in approved tools.", tab: "activity" },
      { k: "Prompts are getting bigger", v: "2.4×", d: "The average paste into an AI tool grew from 1.1k to 2.6k characters since October. Bigger pastes carry more customer data.", tab: "activity" }
    ]
  },

  /* Tasks Barry raises for employees when it needs more information: a document to upload, questions to
     answer, or a step to explain. They reach people in the Barry app. Shared with the app through
     localStorage "barry.tasks.v1" in this demo; the same seed lives in apps/barry-desktop/web/data.js. */
  tasks: [{"id": "T-2043", "kind": "call", "proc": "invoices", "procName": "Invoice reconciliation", "team": "Finance", "people": 9, "step": "Handle exceptions", "duration": 15, "title": "15-minute call with Barry about invoice exceptions", "why": "18% of invoices leave the usual path, and people handle them in three different ways. It's quicker to talk it through than to write it down, so a Barry agent would like to ask you a few questions on a call.", "questions": ["When an invoice doesn't match its purchase order, what do you check first?", "Who do you ask when the amount is different, and is there a limit you can approve yourself?", "What happens to an invoice that has no PO number at all?", "Which exceptions do you think an agent could handle without you?"], "slots": ["Now", "Today 16:00", "Tomorrow 10:30", "Fri 09:00"], "due": "Thu 12 Dec", "raised": "today 10:05", "source": "Process Intelligence", "feeds": ["Knowledge Base", "Simulation"], "status": "open", "tools": ["Outlook", "Excel", "SAP"]}, {"id": "T-2041", "kind": "upload", "proc": "refunds", "procName": "Refund handling", "team": "Customer Service", "people": 12, "step": "Issue refund", "doc": "Refund approval form.docx", "app": "Word", "title": "Upload the Refund approval form", "why": "Barry Monitor saw a document called “Refund approval form” filled in 41 times last week during Refund handling, at the Issue refund step. It isn't in the knowledge base yet, so agents can't follow it.", "due": "Fri 13 Dec", "raised": "today 09:12", "source": "Process Intelligence", "feeds": ["Knowledge Base", "Knowledge map", "Simulation"], "status": "open", "tools": ["Word", "Zendesk", "SAP", "Salesforce"]}, {"id": "T-2038", "kind": "question", "proc": "ticket-updates", "procName": "Updating service tickets", "team": "Customer Service", "people": 18, "step": "Escalate to tier 2", "title": "Why do tickets go to tier 2?", "why": "34 of 354 ticket updates last week left the usual path and were escalated to tier 2. Barry can see that it happens, not why.", "questions": ["What makes you escalate a ticket to tier 2 instead of solving it yourself?", "Is there a rule or a limit behind it, such as an amount, a customer tier or a topic?", "What do you always add to the ticket when you escalate it?"], "due": "Mon 16 Dec", "raised": "today 08:40", "source": "Process Intelligence", "feeds": ["Knowledge Base", "Simulation"], "status": "open", "tools": ["Zendesk", "Salesforce", "Outlook"]}, {"id": "T-2035", "kind": "upload", "proc": "vendors", "procName": "Vendor onboarding", "team": "Finance", "people": 6, "step": "Collect bank details", "doc": "Vendor onboarding checklist.xlsx", "app": "Excel", "title": "Upload the Vendor onboarding checklist", "why": "Every vendor onboarding last week opened a spreadsheet called “Vendor onboarding checklist” at the Collect bank details step. Barry needs the current version to map the steps.", "due": "Tue 17 Dec", "raised": "yesterday", "source": "Process Intelligence", "feeds": ["Knowledge Base", "Knowledge map"], "status": "open", "tools": ["Excel", "Outlook", "DocuSign", "SAP"]}, {"id": "T-2031", "kind": "context", "proc": "invoices", "procName": "Invoice reconciliation", "team": "Finance", "people": 9, "step": "Match to PO", "title": "Explain how you match an invoice with no PO number", "why": "18% of invoices have no PO number. People then spend about 9 minutes in SAP and Outlook before matching them. Your steps become the rule an agent follows.", "prompt": "Walk through what you do, step by step. Which screens do you open, what do you search for, and who do you ask?", "due": "Wed 18 Dec", "raised": "yesterday", "source": "Simulation", "feeds": ["Knowledge Base", "Simulation"], "status": "open", "tools": ["Outlook", "Excel", "SAP"]}, {"id": "T-2027", "kind": "upload", "proc": "quotes", "procName": "Quote preparation", "team": "Sales", "people": 8, "step": "Apply discount", "doc": "Quote discount matrix.xlsx", "app": "Excel", "title": "Upload the Quote discount matrix", "why": "Seen in 38 quotes last week at the Apply discount step.", "due": "Tue 10 Dec", "raised": "Mon", "source": "Process Intelligence", "feeds": ["Knowledge Base", "Knowledge map", "Simulation"], "status": "done", "answer": {"files": [{"name": "Quote discount matrix.xlsx", "size": 48211}], "at": "yesterday 16:40", "by": "a Sales account manager", "emp": "EMP-B03", "channel": "Upload in the Barry app", "apps": ["Excel", "Salesforce"], "tags": ["Quote preparation", "Apply discount", "Sales"]}, "result": "Added to knowledge base v5, mapped to Quote preparation, used in 12 simulation tasks", "tools": ["Excel", "Salesforce", "DocuSign"]}, {"id": "T-2022", "kind": "question", "proc": "order-exceptions", "procName": "Order exceptions", "team": "Operations", "people": 12, "step": "Contact customer", "title": "Which order exceptions can be closed without the customer?", "why": "44% of order exceptions wait on a customer reply.", "questions": ["Which exceptions do you close without contacting the customer?"], "due": "Mon 9 Dec", "raised": "last week", "source": "Process Intelligence", "feeds": ["Knowledge Base", "Simulation"], "status": "done", "answer": {"answers": ["Address typos where the postcode matches, and split deliveries under €50. Everything else needs the customer."], "at": "Mon 10:05", "by": "an Operations analyst", "emp": "EMP-D33", "channel": "Answered in the Barry app", "apps": ["SAP", "Outlook"], "tags": ["Order exceptions", "Contact customer", "Operations"]}, "result": "Added as 2 rules to the exception catalogue, used in 9 simulation tasks", "tools": ["SAP", "Excel", "Slack"]}, {"id": "T-2019", "kind": "call", "proc": "escalation", "procName": "Case escalation", "team": "Customer Service", "people": 14, "step": "Assign tier 2 owner", "duration": 15, "title": "Call with Barry about who owns an escalated case", "why": "Escalated cases wait 3.4 hours on average before a tier 2 owner picks them up. Barry can see the wait, not how people decide who takes the case.", "questions": ["How do you decide who on tier 2 takes an escalated case?", "What makes a case urgent enough to skip the queue?", "What does the owner need in the ticket before they start?"], "due": "Fri 6 Dec", "raised": "Mon", "source": "Process Intelligence", "feeds": ["Knowledge Base", "Simulation"], "status": "done", "answer": {"text": "Tier 2 owners are picked by product area first, then by who has the fewest open escalations. Enterprise customers and anything with a breached SLA skip the queue. The owner needs the customer tier, the steps already tried and the Jira link before they start.", "answers": ["By product area first, then whoever has the fewest open escalations in the Zendesk view.", "Enterprise customers and any ticket where the SLA has already been breached.", "The customer tier, what tier 1 already tried, and the Jira issue link."], "transcript": [["barry", "Hi, I'm Barry. Before we start, have a quick read of the task instructions on the left of your screen. I'd like to ask you about assigning a tier 2 owner in case escalation. Ready?"], ["you", "Yes, ready."], ["barry", "Great. How do you decide who on tier 2 takes an escalated case?"], ["you", "We go by product area first. Then whoever has the fewest open escalations in the Zendesk view takes it."], ["barry", "So product area, then the lightest queue. Is there a case that jumps the queue?"], ["you", "Enterprise customers always do, and anything where the SLA is already breached."], ["barry", "Got it. What does the owner need in the ticket before they start?"], ["you", "The customer tier, what tier 1 already tried, and the Jira link if there is one."], ["barry", "Thanks. Here's what I have: owners are picked by product area and then the lightest queue, enterprise and breached-SLA cases skip the queue, and the ticket needs the tier, the steps tried and the Jira link. Is that right?"], ["you", "Yes, that's it."], ["barry", "Saved to the knowledge base. Thanks for your time."]], "tags": ["Case escalation", "Assign tier 2 owner", "Customer Service", "Zendesk", "Jira", "SLA policy", "Barry – Task Agent"], "at": "Wed 14:20", "by": "a Tier 2 agent", "emp": "EMP-A12", "channel": "Voice call in the Barry app", "minutes": 6, "apps": ["Zendesk", "Jira", "Slack"], "via": "Barry – Task Agent, 6 min"}, "result": "Call transcript added to knowledge base v5 as context for Case escalation, turned into 3 simulation checks", "tools": ["Zendesk", "Jira", "Slack"]}],
  // Documents Barry Monitor saw being filled in during a process: [file name, app, step, times last week, people, status]
  // status: "kb" = already in the knowledge base, a task id = requested, null = not requested yet
  docsSeen: {"refunds": [["Refund approval form.docx", "Word", "Issue refund", 41, 12, "T-2041"], ["Refund policy v7.pdf", "Acrobat", "Check policy", 128, 31, "kb"]], "ticket-updates": [["Zendesk macro list.xlsx", "Excel", "Draft reply", 86, 22, null], ["SLA policy.pdf", "Acrobat", "Check SLA", 210, 59, "kb"]], "vendors": [["Vendor onboarding checklist.xlsx", "Excel", "Collect bank details", 9, 6, "T-2035"]], "invoices": [["Invoice exceptions log.xlsx", "Excel", "Match to PO", 57, 9, null]], "quotes": [["Quote discount matrix.xlsx", "Excel", "Apply discount", 38, 8, "T-2027"]], "order-exceptions": [["Carrier claim form.pdf", "Acrobat", "Raise claim", 22, 7, null]], "escalation": [["Escalation matrix.xlsx", "Excel", "Pick tier 2 queue", 31, 14, "kb"]], "leads": [["Lead scoring sheet.xlsx", "Excel", "Score lead", 64, 15, null]]},

  kb: {
    live: "v4", draft: "v5", updated: "today 09:40",
    envKb: { "acme-service-desk": "v4", "acme-finance-ops": "v3", "acme-sales-ops": "v4", "acme-hr-onboarding": "v4" },
    source: { "Process maps": "Observed", "Playbooks": "Observed", "Approvals and limits": "Your team + documents",
      "Field mappings": "Connected systems", "Exception catalogue": "Observed", "Glossary": "Documents + systems" },
    changes: [["new", "Playbooks", "Refund handling marked as best practice", "Jon Okafor", "today"], 
      ["changed", "Approvals and limits", "Refund approval limit raised from 200 to €250", "Refund policy v7.pdf", "today"],
      ["new", "Exception catalogue", "9 exception paths added from order exceptions", "Observed by Barry Monitor", "today"],
      ["new", "Exception catalogue", "Duplicate invoice sent through the vendor portal", "Observed by Barry Monitor", "yesterday"]
    ],
    sources: [["capture", "Observed work", "Process maps, operating procedures and exceptions, from Barry Monitor", "2.4M events"],
      ["doc", "Your documents", "Policies, playbooks and SLAs you upload or connect", "48 files"],
      ["fields", "Connected systems", "Field mappings and entities read from system schemas", "5 systems"],
      ["person", "Your team", "Approvals, spend limits and never-do rules set by admins", "3 admins"]],
    // Documents people uploaded or connected. Tags say which processes, agents and RL environments
    // pull a document in as context.
    docs: [
      { id: "doc-01", name: "Refund policy v7.pdf", size: "412 KB", by: "Sofia Marin", role: "Controller", at: "today 09:12", src: "Uploaded", section: "Approvals and limits", state: "new",
        tags: { process: ["refunds"], agent: ["svc-desk-v4"], env: ["acme-service-desk"] } },
      { id: "doc-02", name: "SLA handbook 2026.pdf", size: "1.8 MB", by: "Jon Okafor", role: "Tier 2 agent", at: "12 Nov", src: "SharePoint", section: "Approvals and limits", state: "synced",
        tags: { process: ["ticket-updates", "escalation"], agent: ["svc-desk-v4", "svc-triage-v1"], env: ["acme-service-desk"] } },
      { id: "doc-03", name: "Tier 2 escalation playbook.docx", size: "96 KB", by: "Jon Okafor", role: "Tier 2 agent", at: "3 Nov", src: "Uploaded", section: "Playbooks", state: "synced",
        tags: { process: ["escalation"], agent: ["svc-desk-v4"], env: [] } },
      { id: "doc-04", name: "Vendor onboarding checklist.xlsx", size: "54 KB", by: "Lukas Brandt", role: "AP specialist", at: "28 Oct", src: "SharePoint", section: "Playbooks", state: "synced",
        tags: { process: ["vendors"], agent: [], env: ["acme-finance-ops"] } },
      { id: "doc-05", name: "Product and queue glossary.pdf", size: "640 KB", by: "Maya Lindqvist", role: "Senior agent", at: "21 Oct", src: "Confluence", section: "Glossary", state: "synced",
        tags: { process: [], agent: ["svc-triage-v1"], env: ["acme-service-desk"] } },
      { id: "doc-06", name: "Invoice matching rules 2026.pdf", size: "280 KB", by: "Sofia Marin", role: "Controller", at: "18 Oct", src: "Google Drive", section: "Approvals and limits", state: "synced",
        tags: { process: ["invoices"], agent: [], env: ["acme-finance-ops"] } },
      { id: "doc-07", name: "Month-end close calendar.xlsx", size: "38 KB", by: "Sofia Marin", role: "Controller", at: "14 Oct", src: "SharePoint", section: "Playbooks", state: "synced",
        tags: { process: ["month-end"], agent: [], env: [] } },
      { id: "doc-08", name: "Quote approval matrix.pdf", size: "120 KB", by: "Hana Sato", role: "Account executive", at: "9 Oct", src: "Google Drive", section: "Approvals and limits", state: "synced",
        tags: { process: ["quotes"], agent: [], env: ["acme-sales-ops"] } },
      { id: "doc-09", name: "New hire onboarding guide.pdf", size: "2.1 MB", by: "Noah Fischer", role: "People ops", at: "2 Oct", src: "Confluence", section: "Playbooks", state: "synced",
        tags: { process: ["onboarding"], agent: [], env: ["acme-hr-onboarding"] } },
      { id: "doc-10", name: "Carrier exceptions handbook.pdf", size: "760 KB", by: "Amara Diallo", role: "Logistics lead", at: "27 Sep", src: "Uploaded", section: "Exception catalogue", state: "synced",
        tags: { process: [], agent: [], env: [] } }
    ],
    history: [["v4", "2 Dec", 6], ["v3", "24 Nov", 4], ["v2", "12 Nov", 9]],
    // Best practice people chose to put in the knowledge base: one person's way of doing a process,
    // or a whole process that works well. Only these become procedures, rules and exceptions.
    practices: [
      { id: "bp-01", kind: "employee", emp: "EMP-A41", proc: "ticket-updates", by: "Sofia Marin", at: "18 Nov", note: "Fastest clean resolutions, no reopened tickets", state: "synced" },
      { id: "bp-02", kind: "employee", emp: "EMP-C07", proc: "invoices", by: "Sofia Marin", at: "24 Nov", note: "Catches duplicate invoices before posting", state: "synced" },
      { id: "bp-03", kind: "process", proc: "refunds", by: "Jon Okafor", at: "today 08:50", note: "Low rework, approvals respected on every run", state: "new" }
    ]
  }
};
