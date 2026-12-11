---
type: Explanation
description: Decisions behind oriz-cards (rebuild 2026-12-11, grill round 21).
tags: [decisions]
generated:
  by: claude
  at: 2026-12-11
---

# Decisions

- Rebuilt from Astro to Next.js 16 static export in place, keeping git history (round 21: all apps in Next.js).
- Card picks, compare summaries, fee and reward explainers and statement categories are deterministic rules
  (round 21 no-AI swaps). AI only explains computed numbers, with the not-advice disclaimer (round 20 `ai_ymyl`).
- The statement categorizer reads CSV in the tab and its AI helper is `privacy="local"` (round 20 `ai_privacy`).
- Best-card ranking includes unchecked cards by default because only 3 checked cards carry a reward rate;
  each result shows its "Not checked yet" badge, and cards without a reward rate are counted, not guessed.
- Pre-render pages only for checked cards and credit cards to stay far under the 19,000-file cap; other cards
  load client-side from the per-issuer JSON.
- The kit fixed the search button "Ctrl K" hint (axe `label-content-name-mismatch`) and the AI "List" button name
  (layout 0.2.1, ai-settings 0.2.1). The app keeps no CSS or markup workaround for either.
