---
type: Reference
description: Origin, merge rules and quality labels of the oriz-cards card catalog.
tags: [data, cards]
generated:
  by: claude
  at: 2026-12-11
---

# Card data

`data/cards/<issuer>.json` holds 2,936 cards from 216 issuers (1,302 credit, 1,072 debit, 414 prepaid, 99
corporate, 49 forex), migrated on 2026-12-11 by `scripts/migrate-cards.ts` with `lib/cards/migrate.ts`.

## Sources

- 1,900 "checked-2026" records from `oriz-in` `data/cards` (schema v1.1, every record has source URLs). 48 are
  high and 78 medium confidence (checked by a verifier); the rest are low.
- 1,036 "legacy" records from the old Astro `oriz-cards` repo (`data/cards.json`, `data/cards/**` and
  `data/cards/cards_stale_bak`; the largest copy of each id won). They are always low confidence.
- `oriz-finance-compare` holds bank account research only, no card data, so nothing came from it.

## Merge rules

- A legacy card matches a checked card by id or by a loose issuer plus name key. 275 matched.
- A low-confidence checked card gets empty fields filled from its legacy match (`filledFromLegacy: true`).
  Medium and high records are never mixed with legacy values.
- A legacy bank name maps onto a checked issuer id only when the id matches the name (shared token or initials,
  for example `sbi` for State Bank of India), so co-brand files like `phonepe` never absorb HDFC cards.

## Labels

"Not checked yet" is shown on every low-confidence card and its `/c/` page is `noindex`. Unknown values are
`null` and render as "Not known".
