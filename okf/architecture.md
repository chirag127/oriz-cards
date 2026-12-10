---
type: Explanation
description: Routes, build pipeline, data files and hosting of oriz-cards.
tags: [architecture]
generated:
  by: claude
  at: 2026-12-11
---

# Architecture

## Routes (under `/cards/`)

- `/` home, `/finder/`, `/compare/`, `/pick/`, `/lounge/`, `/rewards/`, `/fee-waiver/`, `/forex/`,
  `/interest/`, `/statement/`: tool pages built by `components/shell/ToolPage.tsx` with WebApplication, HowTo,
  FAQPage and BreadcrumbList JSON-LD. Tool copy lives in `lib/cards/registry.ts`.
- `/c/<id>/`: pre-rendered page for every checked card and every credit card (about 1,400 pages).
- `/card/?id=<id>&issuer=<issuer>`: client page for the other cards, read from `/cards/data/cards/<issuer>.json`.
- `/issuers/` and `/issuers/<issuer>/`: one page per issuer.
- `/privacy/`, `/sitemap.xml`, `404.html`.

## Build

1. `scripts/build-data.ts` reads `data/cards/*.json` and writes `public/data/index.json` (slim index, about
   76 KB gzip) and `public/data/cards/<issuer>.json`.
2. `next build --webpack` exports to `out/`.
3. `scripts/postbuild.ts` flattens RSC segment files, checks every asset URL carries `/cards`, runs Pagefind into
   `out/pagefind/`, and fails above 19,000 files (about 8,550 today).
4. `scripts/check-budget.ts` checks 220 KB gzip first-load JS per page (largest is `/statement/`, about 204 KB).

## Hosting

Worker `oriz-cards`, static assets only, `assets.base_path` `/cards`, `workers_dev: true`. GitHub Actions
`deploy.yml` deploys on push to main with the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets.
