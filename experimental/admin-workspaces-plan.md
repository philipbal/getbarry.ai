# Admin, client portal, MSP workspaces and Ember chat: plan

Scope: the experimental dashboard (`dashboard.html`). Built in `workspace.js`, `ember-chat.js` and
`workspace.css`, with small hooks in `app.js`. Everything runs on demo data.

## 1. People (admin): employee data, analysis and reports

Who: workspace Owners, Admins and Analysts. Route `#/people`, tabs:

| Tab | What it does |
|---|---|
| Insights | One table of every employee: team, groups, access tier, products, Monitor status, hours a week, focus hours, share of work AI could take, open Shield alerts, main apps. Filter by team, group and status; search; sort any column. KPI tiles on top. Export CSV. |
| Members | Everyone in the workspace (Notion-style): access tier dropdown, groups, products, status (Active, Invited), last active. "Add members" with emails, tier, groups and products. Invite link with on/off and copy. |
| Groups | Teams from the HR system plus custom groups (Leadership, Data protection, Pilot squad). Create groups, add or remove people. Groups drive report filters and who sees what. |
| Invites | Pending invites: resend, revoke, change tier before acceptance. |

Reports (`#/reports`):

- Report library: Workforce summary, Monitor coverage, AI adoption by team, Shield risk by team, Licence usage, Access review (who can see what).
- Run any report for one workspace or for all clients (MSP). Output is a table plus a chart, exportable as CSV.
- Save and schedule: weekly or monthly email to a person or group. Saved reports list with owner, schedule and last run.
- Any Ember chat answer with a table can be saved as a report.

Privacy guardrails stay on (decided 11 Dec 2026; they are promises on the Privacy page): names are pseudonymised until an
admin reveals them with DPO approval (logged), reports group by team, and there is no productivity
score or ranking of individuals. Per-person rows show work patterns, not a score.

## 2. Settings and the client portal

Route `#/settings`, with a left-hand settings menu like Notion:

- **General**: workspace name, domain, time zone, data region.
- **People**: the same Members, Guests, Groups and Invites tabs as above. Guests are the MSP's technicians and outside auditors.
- **Client portal**: portal on/off and address; co-branding with the MSP logo; which sections the client's people can open; the table of employees invited to the portal with their **tier**, status, who invited them and last sign-in; bulk invite from Entra ID or Google Workspace; the client's plan and seats per product.
- **Access tiers**: Owner, Admin, Analyst, Manager, Member, with a matrix of what each can do.
- **Security and sign-in**: SSO, SCIM sync, invite-link domains, 2FA, audit log of name reveals and exports.

## 3. MSP: many workspaces in one dashboard

- Workspace switcher at the top of the sidebar (like Notion's): "All clients", then every client workspace with seats and an alert badge, a check on the current one, and "Add workspace".
- Switching swaps the data in the dashboard to that client: org, people, teams, Shield alerts, members, groups and reports. Pages for products the client does not have show "Not in this client's plan".
- "All clients" mode: the portfolio page, People and Reports across every client, with a Workspace column and filter.
- Client view stays locked to one workspace; clients never see the switcher.

## 4. Barry Ember 1.1 chat bar on every screen

- A pill at the bottom of every page. Focus opens a larger composer with suggested questions for the current page and source chips.
- Sending opens a panel on the right, like Sentinel: the question, a "Reviewing your data…" status, then a streamed answer with tables, bar charts and follow-up suggestions. Ask follow-ups, start a new chat, close.
- Answers are worked out from the dashboard's own data (people, teams, alerts, rules, clients, members), so the numbers match the page. Answer tables export as CSV or save as a report.
- "Powered by Barry Ember 1.1" under the composer. When the real Ember endpoint exists, set `window.BARRY_EMBER_ENDPOINT`; the panel posts the question plus workspace context to it and falls back to the local answers if it fails.

## Later (not built yet)

- Real backend: members, invites, groups and reports are kept in the browser for this demo.
- Per-client progress through the four steps (today every workspace shares the same step progress).
- Email delivery for scheduled reports, SCIM sync, SSO.
