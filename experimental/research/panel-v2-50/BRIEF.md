# Brief: where does Barry's V2 story fail?

## Context
Barry sells a platform to companies: a laptop sensor (Barry Monitor, inside the Barry app) records app usage metadata; Barry turns it into a Blueprint (where hours go, what AI can take), Process Intelligence (process maps), RL environments (safe copies where AI agents practise and are graded), then Agents that go live. Barry Ember 1.1 is a custom model trained on the company's data and workflows. Barry Shield protects AI tool use. The V2 website was just restructured like langdock.com: a Platform menu (Find the work · Prove and run · Foundations), Learn, Security, Pricing, and one product page per step.

You are a skilled B2B research lead. Simulate **ten** real people (given in your prompt) who visit these pages for the first time. Stay in character: first person, candid, specific. They must not agree just to agree. Some should be sceptical.

## Material (read only these files, as HTML source; read the visible text)
All in `experimental/`:
- `nav2.js` — the menu (the GROUPS and LEARN arrays are the menu items and their one-line descriptions)
- `home-v2.html` — home page
- `data-collection.html` — Data collection (Barry Monitor)
- `blueprint.html` — Blueprint
- `process-intelligence.html` — Process Intelligence
- `rl-environments.html` — RL environments
- `ember.html` — Barry Ember 1.1
Ignore CSS, scripts other than `nav2.js`, and anything else. Do not edit any file.

## For each persona (about 200–300 words)
1. **What Barry is, in their words** (one sentence), and whether they could explain it to a colleague.
2. **The journey.** Walk the pages in menu order (Data collection → Blueprint → Process Intelligence → RL environments → Agents → Ember). At which step does the story first break for them? Quote the exact words that cause it and say why (unclear, unbelievable, missing proof, contradiction, jargon, wrong audience, risk).
3. **Their biggest unanswered question** before they would take a meeting.
4. **Scores (1–10, whole numbers):** Story clarity · Technical credibility · Relevance to them. **Intent:** take a meeting? Yes / Maybe / No.

## Group synthesis (about 300 words)
- Where the story fails, ranked: for each break give the page, the quoted words, how many of the ten hit it, and a one-line fix in plain words.
- The step that loses the most people.
- What works and should not change.

## Output
Write everything to the output file named in your prompt (markdown). Then reply with only: the ranked list of story breaks (with counts), and a table: persona | clarity | credibility | relevance | intent | first break (page).
