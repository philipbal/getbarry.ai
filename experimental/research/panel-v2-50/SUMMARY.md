# V2 story test · 50 personas · summary

Five groups of ten read the V2 pages in menu order (Data collection → Blueprint → Process Intelligence → RL environments → Agents → Ember). Full write-ups: `out-A-managers.md`, `out-B-ctos.md`, `out-C-technical.md`, `out-D-security.md`, `out-E-execs.md`. Simulated personas, not real interviews.

## Scores (1–10)

| Group | Clarity | Credibility | Relevance | Yes / Maybe / No |
|---|---|---|---|---|
| A · Operations managers | 6.8 | 3.9 | 5.2 | 2 / 5 / 3 |
| B · CTOs and CIOs | 6.8 | 4.0 | 5.0 | 2 / 4 / 4 |
| C · AI and ML engineers | 6.8 | 3.7 | 5.9 | 1 / 6 / 3 |
| D · Security, privacy, IT | 7.2 | 4.2 | 6.7 | 2 / 6 / 2 |
| E · Executives and buyers | 6.8 | 4.8 | 6.3 | 2 / 6 / 2 |
| **All 50** | **6.9** | **4.1** | **5.8** | **9 / 27 / 14** |

The story is clear (6.9). It fails on credibility (4.1).

## Where the story first breaks (50 people)

| Page | First break for |
|---|---|
| Data collection | 19 |
| RL environments | 13 |
| Blueprint | 9 |
| Process Intelligence | 7 |
| Ember | 1 |
| Agents | 1 |

## The story breaks, ranked (groups that raised each)

1. **"Metadata only" is contradicted** (all 5 groups). Window titles are "hashed if you choose" and the demo shows `tracker.xlsx` and `#ap-approvals`; Shield shows "customer data pasted"; RL uses "past cases you choose to share"; Ember's table lists "Emails, chats and screenshots · Needs approval" while its FAQ says never.
2. **Agents has no page and no proof** (all 5; Security 10/10). How agents sign in, their permissions, logging, kill switch, who is accountable. Footer says all figures are demonstration data.
3. **RL environments hide the real work** (all 5). "SAP, Zendesk, Outlook and the rest, rebuilt for practice" vs "No integration project"; "dry runs in your real systems" vs "nothing reaches your real systems"; where past cases come from.
4. **Scores do not add up** (A, B, C, E). "Pass only when they match your team" vs agent 0.90, team 0.94, pass mark 0.85; "27 of 30" is tiny; the same 0.52/0.90/0.94 is credited to "your rules" on one page and to Ember on another (tested on what it trained on).
5. **Ember is undefined** (C 9/10, A, D). No base model, fine-tune vs retrieval, hosting, deletion; consent rules differ between pages; "full intelligence across the board" reads as a slogan.
6. **Process maps from metadata alone** (C 7/10, B, E). No case IDs; labels like "Chase supplier by email" need content; "drafts the rules" from app usage.
7. **No security or compliance proof** (D 9/10, B, A). SOC 2 / ISO 27001, DPA, sub-processors, retention, encryption, AI Act position.
8. **Blueprint value has no method** (A, B, C, E). "4,200 h · €9.3M a year".
9. **Every example is invoices** (A, E).
10. **Product names disagree** (all, minor). FAQ "two products" vs a ten-item menu; Blueprint badged "Barry Monitor".
11. **"Never by person" vs per-laptop status** (D, A).
12. **Laptop-only**: VDI, Citrix, floor staff without laptops (A, B, C).
13. **Pricing stops at the pilot; dollars vs euros** (E).

## What works and should not change
Recorded / never-recorded list · works council before install · team-only views (10+) · "Written down vs what really happens" (+3 steps) · the Blueprint's five-way verdict including "Keep it human" · the approvals table · 30-day baseline · the $500 pilot · model agnostic · MCP · the `verifier:` line in practice tasks.
