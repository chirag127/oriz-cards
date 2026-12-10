// One-time migration of the old card datasets into data/cards/<issuer>.json (CardDoc shape).
// Usage: node scripts/migrate-cards.ts <checkedDir> <legacyRoot>
//   checkedDir: oriz-in data/cards (one JSON file per issuer, schema v1.1)
//   legacyRoot: old oriz-cards data/ (cards.json plus cards/**.json, including cards_stale_bak)
// For a legacy id found in several files, the largest record wins (most fields filled).
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { mergeDatasets } from '../lib/cards/migrate.ts';

const [checkedDir, legacyRoot] = process.argv.slice(2);
if (!checkedDir || !legacyRoot) {
  console.error('Usage: node scripts/migrate-cards.ts <checkedDir> <legacyRoot>');
  process.exit(1);
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = join(dir, e.name);
    if (e.isDirectory()) return walk(full);
    return e.name.endsWith('.json') ? [full] : [];
  });
}

const readList = (file: string): unknown[] => {
  const raw = JSON.parse(readFileSync(file, 'utf8')) as unknown;
  return Array.isArray(raw) ? raw : [raw];
};

const checked = walk(resolve(checkedDir)).flatMap(readList);

const legacyById = new Map<string, unknown>();
const legacyFiles = [join(resolve(legacyRoot), 'cards.json'), ...walk(join(resolve(legacyRoot), 'cards'))];
for (const file of legacyFiles) {
  for (const item of readList(file)) {
    const id = (item as { id?: unknown })?.id;
    if (typeof id !== 'string') continue;
    const prev = legacyById.get(id);
    if (!prev || JSON.stringify(item).length > JSON.stringify(prev).length) legacyById.set(id, item);
  }
}

const result = mergeDatasets(checked, [...legacyById.values()]);
const outDir = resolve(process.cwd(), 'data', 'cards');
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const byIssuer = new Map<string, typeof result.cards>();
for (const card of result.cards) {
  const list = byIssuer.get(card.issuerId) ?? [];
  list.push(card);
  byIssuer.set(card.issuerId, list);
}
for (const [issuer, cards] of byIssuer) {
  writeFileSync(join(outDir, `${issuer}.json`), `${JSON.stringify(cards, null, 1)}\n`);
}
console.log(
  `migrate: ${result.cards.length} cards, ${byIssuer.size} issuers; checked ${checked.length}, legacy ${legacyById.size}, ` +
    `matched ${result.matched}, legacy-only ${result.legacyOnly}, skipped ${result.skipped}.`,
);
