# Oriz Cards: agent instructions

Free Indian card tools at `oriz.in/cards/`: card screener, compare, best card for your spend, lounge
finder, reward value, fee waiver, forex markup, minimum-due interest and a CSV statement categorizer.
Everything runs in the browser. Read `okf/index.md` first.

## Stack

- Next.js 16.5.1 App Router, `output: 'export'`, `trailingSlash: true`, `basePath: '/cards'`, webpack build.
- React 19, Tailwind 4, shadcn-style components on Base UI, Lucide icons.
- Shell, SEO, consent, ads and AI come from oriz-kit tarballs in `vendor/` (`file:` dependencies).
- Hosting: one static-assets-only Cloudflare Worker `oriz-cards` (`wrangler.jsonc`, `assets.base_path` `/cards`,
  no `main`, `not_found_handling: 404-page`). Previews on workers.dev only.

## Commands

| Job | Command | Healthy output (tail) |
| --- | --- | --- |
| Install | `pnpm install --frozen-lockfile` | `Done in ...` |
| Type-check | `pnpm typecheck` | no output, exit 0 |
| Lint | `pnpm lint` | `Checked N files in ...ms. No fixes applied.` |
| Unit tests | `pnpm test` | `Test Files  3 passed (3)` |
| Build | `pnpm build` | `postbuild: N output files (limit 19000), no unprefixed /_next/ URLs.` |
| JS budget | `pnpm check:budget` | `Budget OK (limit 220 KB gzip per page, N pages)` |
| End-to-end | `pnpm test:e2e` | `21 passed` |
| Preview | `pnpm preview` | serves `out/` at `http://127.0.0.1:4325/cards/` |

Run `pnpm build` before `pnpm check:budget` and `pnpm test:e2e`. On Windows run pnpm through `cmd /c` if
PowerShell resolves the wrong shim.

## Rules

- Card data lives in `data/cards/<issuer>.json` (CardDoc, `lib/cards/types.ts`). Unknown values are `null`,
  never 0. `scripts/build-data.ts` writes `public/data/` (ignored by git) before each build.
- No AI picks cards or categories: card picks, compare summaries, explainers and statement categories come from
  rules in `lib/cards/`. Optional AI only explains numbers the tool already computed, with the not-advice note.
  Each helper passes a `feature` id from `AI_FEATURES` in `lib/ai.ts`, which sets its privacy floor:
  compare `any`; pick, rewards and interest `no-log` (they see the user's spend or balance); statement `local`.
  The user can only make a floor stricter on oriz.in/settings/.
- Keep every page at or under 220 KB gzip first-load JS and the build under 19,000 files.
- Unchecked (low confidence) cards are marked "Not checked yet" and their pages are `noindex`.
- Deploy only to workers.dev. Do not add oriz.in routes here.
- OKF notes in `okf/`. Update in place. Never create `log.md` or `CLAUDE.md`.
