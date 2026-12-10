// Filter, sort and URL-selection helpers for the card screener and compare tool.
import { MAX_COMPARE } from './engine.ts';
import type { CardType, IndexCard } from './types.ts';

export type FeeBand = 'any' | 'free' | '500' | '1500' | '5000' | 'waivable';
export type LoungeMode = 'any' | 'domestic' | 'international' | 'both';
export type SortKey = 'name' | 'annual' | 'joining' | 'forex' | 'lounge' | 'reward';

export interface ScreenerFilters {
  readonly q: string;
  readonly type: CardType | 'any';
  readonly issuer: string;
  readonly network: string;
  readonly fee: FeeBand;
  readonly lounge: LoungeMode;
  readonly upiOnly: boolean;
  readonly checkedOnly: boolean;
  readonly sort: SortKey;
}

export const DEFAULT_SCREENER: ScreenerFilters = {
  q: '',
  type: 'any',
  issuer: 'any',
  network: 'any',
  fee: 'any',
  lounge: 'any',
  upiOnly: false,
  checkedOnly: false,
  sort: 'name',
};

function nullLast(a: number | null, b: number | null, dir: 1 | -1): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return (a - b) * dir;
}

const loungeTotal = (c: IndexCard): number | null => {
  if (c.loungeDomestic === null && c.loungeInternational === null) return null;
  const d = c.loungeDomestic === null ? 0 : c.loungeDomestic < 0 ? 1000 : c.loungeDomestic;
  const i = c.loungeInternational === null ? 0 : c.loungeInternational < 0 ? 1000 : c.loungeInternational;
  return d + i;
};

function feeOk(c: IndexCard, fee: FeeBand): boolean {
  if (fee === 'any') return true;
  if (fee === 'waivable') return c.waiverSpendInr !== null || c.annualInr === 0;
  if (c.annualInr === null) return false;
  if (fee === 'free') return c.annualInr === 0;
  return c.annualInr <= Number(fee);
}

function loungeOk(c: IndexCard, lounge: LoungeMode): boolean {
  const dom = (c.loungeDomestic ?? 0) !== 0;
  const intl = (c.loungeInternational ?? 0) !== 0;
  if (lounge === 'any') return true;
  if (lounge === 'domestic') return dom;
  if (lounge === 'international') return intl;
  return dom && intl;
}

export function filterCards(cards: readonly IndexCard[], f: ScreenerFilters): IndexCard[] {
  const words = f.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const out = cards.filter((c) => {
    if (f.checkedOnly && c.confidence === 'low') return false;
    if (f.type !== 'any' && c.type !== f.type) return false;
    if (f.issuer !== 'any' && c.issuerId !== f.issuer) return false;
    if (f.network !== 'any' && !c.networks.includes(f.network)) return false;
    if (f.upiOnly && c.upi !== true) return false;
    if (!feeOk(c, f.fee)) return false;
    if (!loungeOk(c, f.lounge)) return false;
    if (words.length > 0) {
      const hay = `${c.name} ${c.issuerName} ${c.networks.join(' ')} ${c.rewardCurrency ?? ''}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });

  const byName = (a: IndexCard, b: IndexCard) => a.name.localeCompare(b.name, 'en');
  out.sort((a, b) => {
    let cmp = 0;
    if (f.sort === 'annual') cmp = nullLast(a.annualInr, b.annualInr, 1);
    else if (f.sort === 'joining') cmp = nullLast(a.joiningInr, b.joiningInr, 1);
    else if (f.sort === 'forex') cmp = nullLast(a.forexPct, b.forexPct, 1);
    else if (f.sort === 'lounge') cmp = nullLast(loungeTotal(a), loungeTotal(b), -1);
    else if (f.sort === 'reward') cmp = nullLast(a.basePct, b.basePct, -1);
    return cmp !== 0 ? cmp : byName(a, b);
  });
  return out;
}

/** Parses `?cards=id1,id2` into up to MAX_COMPARE clean card ids. */
export function parseCompareIds(search: string): string[] {
  const raw = new URLSearchParams(search).get('cards') ?? '';
  const ids = raw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s));
  return [...new Set(ids)].slice(0, MAX_COMPARE);
}
