// Server-only build-time loader for data/cards/*.json. Never import this from a 'use client' component.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { compareSummary, toIndexCard } from './engine.ts';
import type { CardDoc, CardType, IndexCard } from './types.ts';

const CARDS_DIR = resolve(process.cwd(), 'data', 'cards');

let cached: CardDoc[] | null = null;

export function loadAllCards(dir = CARDS_DIR): CardDoc[] {
  if (cached && dir === CARDS_DIR) return cached;
  if (!existsSync(dir)) return [];
  const cards: CardDoc[] = [];
  for (const file of readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort((a, b) => a.localeCompare(b))) {
    const raw = JSON.parse(readFileSync(join(dir, file), 'utf8')) as CardDoc[];
    cards.push(...raw);
  }
  cards.sort((a, b) => a.issuerName.localeCompare(b.issuerName, 'en') || a.name.localeCompare(b.name, 'en'));
  if (dir === CARDS_DIR) cached = cards;
  return cards;
}

export function getCardById(id: string): CardDoc | undefined {
  return loadAllCards().find((c) => c.id === id);
}

/** Checked cards (high or medium confidence) get their own pre-rendered SEO detail page. */
export function getVerifiedCards(): CardDoc[] {
  return loadAllCards().filter((c) => c.confidence !== 'low');
}

export interface IssuerInfo {
  readonly id: string;
  readonly name: string;
  readonly kind: string | null;
  readonly total: number;
  readonly verified: number;
  readonly byType: Record<CardType, number>;
}

export function getIssuers(): IssuerInfo[] {
  const map = new Map<string, IssuerInfo>();
  for (const c of loadAllCards()) {
    let entry = map.get(c.issuerId);
    if (!entry) {
      entry = {
        id: c.issuerId,
        name: c.issuerName,
        kind: c.issuerKind,
        total: 0,
        verified: 0,
        byType: { credit: 0, debit: 0, prepaid: 0, forex: 0, corporate: 0 },
      };
      map.set(c.issuerId, entry);
    }
    (entry as { total: number }).total += 1;
    (entry.byType as Record<CardType, number>)[c.type] += 1;
    if (c.confidence !== 'low') (entry as { verified: number }).verified += 1;
  }
  return [...map.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'en'));
}

export function getCardsByIssuer(issuerId: string): CardDoc[] {
  return loadAllCards().filter((c) => c.issuerId === issuerId);
}

export interface PopularPair {
  readonly title: string;
  readonly ids: readonly [string, string];
  readonly summary: string;
}

/** Build-time comparison summaries for popular Indian credit card pairs found in the catalog. */
export function getPopularPairs(): PopularPair[] {
  const all = loadAllCards();
  const find = (pattern: RegExp) =>
    all.find((c) => c.type === 'credit' && pattern.test(`${c.issuerName} ${c.name}`));

  const candidates: readonly [string, RegExp, RegExp][] = [
    ['HDFC Millennia vs SBI Cashback', /hdfc.*millennia/i, /sbi.*cashback/i],
    ['HDFC Regalia Gold vs Axis Atlas', /hdfc.*regalia gold/i, /axis.*atlas/i],
    [
      'Amazon Pay ICICI vs Flipkart Axis',
      /amazon pay.*icici|icici.*amazon pay/i,
      /flipkart.*axis|axis.*flipkart/i,
    ],
    ['HDFC Infinia vs ICICI Emeralde Private', /hdfc.*infinia/i, /icici.*emeralde/i],
    ['SBI SimplyCLICK vs SBI SimplySAVE', /sbi.*simplyclick/i, /sbi.*simplysave/i],
    [
      'Amex Membership Rewards vs Amex Platinum Travel',
      /american express.*membership rewards/i,
      /american express.*platinum travel/i,
    ],
    ['HDFC Swiggy vs Axis Airtel', /hdfc.*swiggy|swiggy.*hdfc/i, /axis.*airtel|airtel.*axis/i],
    ['IDFC First Millennia vs Kotak 811', /idfc.*millennia/i, /kotak.*811/i],
  ];

  const pairs: PopularPair[] = [];
  for (const [title, reA, reB] of candidates) {
    const a = find(reA);
    const b = find(reB);
    if (!a || !b || a.id === b.id) continue;
    const rows: IndexCard[] = [toIndexCard(a), toIndexCard(b)];
    pairs.push({ title, ids: [a.id, b.id], summary: compareSummary(rows) });
  }
  return pairs;
}
