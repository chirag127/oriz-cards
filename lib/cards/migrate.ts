// Maps the two old card datasets into one CardDoc shape (lib/cards/types.ts).
// - Checked 2026 records: oriz-in data/cards (schema v1.1, every record has source URLs).
// - Legacy records: oriz-cards data/cards.json plus the per-file copies (no verifier, shown as "not checked").
// Run by scripts/migrate-cards.ts once; the output is committed under data/cards/.
import { categoryFromText } from './categorize.ts';
import { round2, slugify } from './format.ts';
import {
  CARD_TYPES,
  type CardDoc,
  type CardStatus,
  type CardType,
  type Confidence,
  type RewardRate,
} from './types.ts';

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Obj => (isObj(v) ? v : {});
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const numOrNull = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const boolOrNull = (v: unknown): boolean | null => (typeof v === 'boolean' ? v : null);
const strings = (v: unknown): string[] =>
  arr(v)
    .map(str)
    .filter((s): s is string => s !== null);

const NETWORK_FIX: Record<string, string> = {
  dinersclub: 'Diners',
  diners: 'Diners',
  mastercard: 'Mastercard',
  visa: 'Visa',
  rupay: 'RuPay',
  amex: 'Amex',
  discover: 'Discover',
  jcb: 'JCB',
  unionpay: 'UnionPay',
};

export function normalizeNetwork(name: string): string {
  return NETWORK_FIX[name.toLowerCase().replace(/[^a-z]/g, '')] ?? name;
}

/** Loose key for matching the same card across datasets. */
export function matchKey(issuer: string, name: string): string {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/\([^)]*\)/g, ' ')
      .replace(
        /\b(bank|credit|debit|prepaid|card|cards|india|limited|ltd|of|the|co-op|co-operative|cooperative)\b/g,
        ' ',
      )
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  return `${clean(issuer)}|${clean(name)}`;
}

/** Issuer key used to map a legacy bank name onto a checked issuer id. */
export function issuerKey(name: string): string {
  return matchKey(name, '').replace(/\|$/, '');
}

const PERIOD_PER_YEAR: Record<string, number> = {
  day: 365,
  month: 12,
  'statement-cycle': 12,
  'calendar-quarter': 4,
  'calendar-half-year': 2,
  'calendar-year': 1,
  'card-year': 1,
};

/** Lounge visits a year from a v1.1 lounge entry: -1 unlimited, null unknown. */
export function checkedVisits(access: unknown): number | null {
  if (!isObj(access)) return null;
  if (access.unlimited === true) return -1;
  const visits = numOrNull(access.visits);
  if (visits === null) return null;
  const period = obj(access.period);
  const mult = PERIOD_PER_YEAR[String(period.per ?? '')];
  if (mult === undefined) return visits;
  const count = numOrNull(period.count) ?? 1;
  return round2((visits * mult) / (count > 0 ? count : 1));
}

/** Lounge visits a year from a legacy lounge entry. */
export function legacyVisits(access: unknown): number | null {
  if (!isObj(access)) return null;
  const perYear = numOrNull(access.frequencyPerYear);
  const count = numOrNull(access.count);
  const freq = String(access.frequency ?? '').toLowerCase();
  if (perYear !== null && perYear !== 0) return perYear < 0 ? -1 : perYear;
  if (count !== null && count < 0) return -1;
  if (/unlimited/.test(freq)) return -1;
  if (/not available|not included|n\/a|none/.test(freq)) return 0;
  if (count === null) return perYear;
  if (/quarter/.test(freq)) return count * 4;
  if (/month/.test(freq)) return count * 12;
  if (/half/.test(freq)) return count * 2;
  return count;
}

function stripTags(text: string | null): string | null {
  if (!text) return null;
  const out = text.replace(/\[(VERIFIED|LIKELY|GUESS)\]\s*/g, '').trim();
  return out || null;
}

function toType(raw: unknown): CardType | null {
  const t = String(raw ?? '').toLowerCase();
  if (t === 'travel') return 'forex';
  return (CARD_TYPES as readonly string[]).includes(t) ? (t as CardType) : null;
}

function toStatus(raw: unknown): CardStatus {
  const s = String(raw ?? '');
  return (
    (['active', 'invite-only', 'closed-to-new', 'discontinued', 'unknown'] as const).find((x) => x === s) ??
    'unknown'
  );
}

function toConfidence(raw: unknown): Confidence {
  return raw === 'high' || raw === 'medium' ? raw : 'low';
}

function ratesFromText(entries: readonly { text: string; pct: number | null }[]): RewardRate[] {
  const out: RewardRate[] = [];
  for (const { text, pct } of entries) {
    const category = categoryFromText(text);
    if (!category) continue;
    out.push({ category, pct, text });
  }
  return out;
}

/** A checked 2026 record (schema v1.1) as a CardDoc. Returns null for records without a usable type. */
export function fromChecked(raw: unknown): CardDoc | null {
  const c = obj(raw);
  const identity = obj(c.identity);
  const issuer = obj(identity.issuer);
  const meta = obj(c.meta);
  const type = toType(identity.type);
  const id = str(c.id);
  const name = str(identity.name);
  const issuerId = str(issuer.id);
  if (!type || !id || !name || !issuerId) return null;

  const fees = arr(c.fees).map(obj);
  const fee = (kind: string) => fees.find((f) => f.kind === kind);
  const annual = fee('annual') ?? fee('renewal');
  const waiver = obj(annual?.waiver);
  const rewards = obj(c.rewards);
  const base = obj(rewards.baseRate);
  const lounge = obj(c.lounge);
  const elig = obj(c.eligibility);
  const income = obj(elig.income);
  const age = obj(elig.age);
  const features = obj(c.features);
  const interest = obj(c.interest);
  const docs = obj(c.documents);
  const editorial = obj(c.editorial);
  const welcome = obj(rewards.welcome);
  const expiry = numOrNull(rewards.expiryMonths);
  // Coin programs (Scapia) quote coin percents; the note gives the rupee value ("about 2% value").
  const baseEffective = numOrNull(base.effectivePct);
  const baseValue = valueBackPct(str(base.notes));
  const coinRatio = baseValue !== null && baseEffective ? baseValue / baseEffective : null;

  return {
    id,
    name,
    issuerId,
    issuerName: str(issuer.name) ?? issuerId,
    issuerKind: str(issuer.kind),
    type,
    networks: arr(identity.network)
      .map((n) => str(obj(n).scheme))
      .filter((s): s is string => s !== null)
      .map(normalizeNetwork),
    tier: str(identity.tier),
    coBrand: str(obj(identity.coBrand).partner),
    status: toStatus(meta.status),
    confidence: toConfidence(meta.confidence),
    lastVerified: str(meta.lastVerified),
    origin: 'checked-2026',
    filledFromLegacy: false,
    fees: {
      joiningInr: numOrNull(obj(fee('joining')?.amount).inr),
      annualInr: numOrNull(obj(annual?.amount).inr),
      waiverSpendInr: numOrNull(waiver.spendThresholdInr),
      waiverText: str(waiver.condition),
      forexPct: numOrNull(fee('forex-markup')?.pct),
      addOnInr: numOrNull(obj(fee('add-on')?.amount).inr),
    },
    interest: { monthlyPct: numOrNull(interest.monthlyPct), annualPct: numOrNull(interest.annualPct) },
    rewards: {
      currency: str(rewards.currency),
      program: str(rewards.program),
      basePct: saneReward(baseValue ?? baseEffective),
      baseText: str(base.notes),
      rates: ratesFromText(
        arr(rewards.accelerated)
          .map(obj)
          .map((r) => {
            const eff = numOrNull(r.effectivePct);
            const scaled = coinRatio !== null && eff !== null ? round2(eff * coinRatio) : eff;
            return {
              text: [str(r.category), str(r.notes)].filter(Boolean).join(': '),
              pct: saneReward(valueBackPct(str(r.notes)) ?? scaled),
            };
          })
          .filter((r) => r.text),
      ),
      pointValueInr:
        arr(rewards.redemption)
          .map((r) => numOrNull(obj(r).valuePerUnitInr))
          .find((v) => v !== null) ?? null,
      welcome: str(welcome.reward),
      welcomeValueInr: numOrNull(welcome.valueInr),
      milestones: arr(rewards.milestones)
        .map((m) => str(obj(m).reward))
        .filter((s): s is string => s !== null),
      expiry: expiry === null ? null : `${expiry} months`,
    },
    lounge: {
      domestic: checkedVisits(lounge.domestic),
      international: checkedVisits(lounge.international),
      railway: checkedVisits(lounge.railway),
      programs: ['domestic', 'international', 'railway']
        .map((k) => str(obj(lounge[k]).program))
        .filter((s): s is string => s !== null),
      notes: ['domestic', 'international', 'railway']
        .map((k) => str(obj(lounge[k]).spendCondition))
        .filter((s): s is string => s !== null),
    },
    eligibility: {
      minIncomeInr: numOrNull(income.salariedPerYearInr) ?? numOrNull(income.selfEmployedPerYearInr),
      minAge: numOrNull(age.salariedMin) ?? numOrNull(age.selfEmployedMin),
      maxAge: numOrNull(age.salariedMax) ?? numOrNull(age.selfEmployedMax),
      minCreditScore: numOrNull(elig.minCreditScore),
      notes: [str(elig.notes)].filter((s): s is string => s !== null),
    },
    features: {
      contactless: boolOrNull(features.contactless),
      upi: boolOrNull(features.upiLinkable),
      international: boolOrNull(features.internationalUsage),
    },
    insurance: arr(c.insurance)
      .map(obj)
      .map((i) => ({ type: str(i.type) ?? 'other', coverInr: numOrNull(i.coverInr) })),
    benefits: arr(c.benefits)
      .map(obj)
      .map((b) => ({
        category: str(b.category) ?? 'other',
        title: str(b.title) ?? '',
        description: str(b.description),
      }))
      .filter((b) => b.title),
    links: {
      product: str(docs.productPage),
      apply: str(docs.applyUrl),
      mitc: str(docs.mitc),
      kfs: str(docs.kfs),
    },
    sources: arr(meta.sources)
      .map((s) => str(obj(s).url))
      .filter((s): s is string => s !== null),
    summary: stripTags(str(editorial.summary)),
    bestFor: strings(editorial.bestFor),
  };
}

function legacyCharge(card: Obj, pattern: RegExp): number | null {
  const hit = arr(card.charges)
    .map(obj)
    .find((ch) => pattern.test(String(ch.label ?? '')));
  return hit ? numOrNull(hit.amount) : null;
}

function legacyCurrency(program: Obj): string | null {
  const text = `${str(program.name) ?? ''} ${str(program.earnRate) ?? ''}`.toLowerCase();
  if (!text.trim()) return null;
  if (/cash ?back/.test(text)) return 'cashback';
  if (/mile/.test(text)) return 'miles';
  if (/neucoin/.test(text)) return 'neucoins';
  return 'points';
}

/** Every percent number written in a text, smallest first ("1%–25%" gives [1, 25]). */
function percentsIn(text: string | null): number[] {
  if (!text) return [];
  return [...text.matchAll(/(\d+(?:\.\d+)?)\s*%/g)].map((m) => Number(m[1])).sort((a, b) => a - b);
}

/** Highest sane effective reward percent; anything above is a data error and becomes unknown. */
const MAX_REWARD_PCT = 25;

function saneReward(pct: number | null): number | null {
  return pct !== null && pct >= 0 && pct <= MAX_REWARD_PCT ? pct : null;
}

/** Rupee value percent written in a note, for example "(4% value back)" or "about 2% value". */
function valueBackPct(text: string | null): number | null {
  const m = text ? /(\d+(?:\.\d+)?)\s*%\s*value/i.exec(text) : null;
  return m ? Number(m[1]) : null;
}

/**
 * Category reward percent from a legacy bonus entry. A percent written in the text wins (the
 * multiplier field then holds that percent, not a multiple). Otherwise base x multiplier, if sane.
 */
export function legacyRatePct(text: string, basePct: number | null, mult: number | null): number | null {
  const written = percentsIn(text).at(-1);
  const pct = written ?? (basePct !== null && mult !== null && mult >= 1 ? round2(basePct * mult) : null);
  return pct !== null && pct > 0 && pct <= MAX_REWARD_PCT ? pct : null;
}

const LEGACY_INSURANCE: readonly (readonly [string, string])[] = [
  ['accidentalDeathCover', 'personal-accident'],
  ['airAccidentCover', 'air-accident'],
  ['lostCardLiability', 'card-liability'],
  ['purchaseProtectionCover', 'purchase-protection'],
  ['baggageCover', 'lost-baggage'],
  ['travelInsuranceCover', 'medical-emergency-abroad'],
];

/** A legacy record as a CardDoc. `issuerIdFor` maps the bank name onto a checked issuer id when one exists. */
export function fromLegacy(raw: unknown, issuerIdFor: (bank: string) => string | null): CardDoc | null {
  const c = obj(raw);
  const id = str(c.id);
  const name = str(c.name);
  const bank = str(c.bank);
  const type = toType(c.cardType ?? c.type);
  if (!id || !name || !bank || !type) return null;

  const tx = obj(c.transactionCharges);
  const program = obj(c.rewardProgram);
  // Some legacy records store the top of a range ("1%–25% cashback") as the effective rate; use the low end.
  const rangeLow = percentsIn(str(program.earnRate))[0];
  const effective = numOrNull(program.effectiveCashbackPercent);
  const basePct = rangeLow !== undefined && effective !== null && effective > rangeLow ? rangeLow : effective;
  const waiver = arr(c.feeWaivers)
    .map(obj)
    .find((w) => (numOrNull(w.annualSpendRequired) ?? 0) > 0);
  const lounge = obj(c.loungeAccess);
  const elig = obj(c.eligibility);
  const ins = obj(c.insurance);
  const welcome = obj(c.welcomeBonus);
  const isCredit = type === 'credit' || type === 'corporate';
  const monthly = numOrNull(tx.interestRatePerMonth);
  const annualRate = numOrNull(tx.annualInterestRate);
  const salary = numOrNull(elig.minSalary);
  const quality = obj(c.dataQuality);

  return {
    id,
    name,
    issuerId: issuerIdFor(bank) ?? (slugify(bank.replace(/\([^)]*\)/g, '')) || slugify(bank)),
    issuerName: bank,
    issuerKind: null,
    type,
    networks: [str(c.network)].filter((s): s is string => s !== null).map(normalizeNetwork),
    tier: str(c.tier),
    coBrand: null,
    status: c.discontinued === true ? 'discontinued' : 'unknown',
    confidence: 'low',
    lastVerified: str(c.lastUpdated),
    origin: 'legacy',
    filledFromLegacy: false,
    fees: {
      joiningInr: legacyCharge(c, /joining/i) ?? legacyCharge(c, /issuance/i),
      annualInr: legacyCharge(c, /^annual/i),
      waiverSpendInr: waiver ? numOrNull(waiver.annualSpendRequired) : null,
      waiverText: waiver ? str(waiver.description) : null,
      forexPct: numOrNull(tx.currencyMarkupPercent),
      addOnInr: legacyCharge(c, /add-?on/i),
    },
    interest: {
      monthlyPct: isCredit && monthly ? monthly : null,
      annualPct: isCredit && annualRate ? annualRate : null,
    },
    rewards: {
      currency: legacyCurrency(program),
      program: str(program.name),
      basePct,
      baseText: str(program.earnRate),
      rates: arr(program.bonusCategories)
        .map(obj)
        .flatMap((b): RewardRate[] => {
          const text = [str(b.category), str(b.description)].filter(Boolean).join(': ');
          const category = categoryFromText(text);
          if (!category) return [];
          return [{ category, pct: legacyRatePct(text, basePct, numOrNull(b.multiplier)), text }];
        }),
      pointValueInr: numOrNull(program.pointValue),
      welcome: str(welcome.description),
      welcomeValueInr: numOrNull(welcome.valueNum) || null,
      milestones: arr(c.milestoneBonuses)
        .map((m) => str(obj(m).description))
        .filter((s): s is string => s !== null),
      expiry: str(program.pointsExpiry),
    },
    lounge: {
      domestic: legacyVisits(lounge.domestic),
      international: legacyVisits(lounge.international),
      railway: null,
      programs: strings(lounge.programs),
      notes: strings(lounge.conditions),
    },
    eligibility: {
      minIncomeInr: numOrNull(elig.minAnnualIncome) ?? (salary ? salary * 12 : null),
      minAge: numOrNull(elig.minAge),
      maxAge: numOrNull(elig.maxAge),
      minCreditScore: numOrNull(elig.minCreditScore),
      notes: strings(elig.notes),
    },
    features: {
      contactless: boolOrNull(c.contactless),
      upi: null,
      international: boolOrNull(c.internationalUsable),
    },
    insurance: LEGACY_INSURANCE.flatMap(([key, type]) => {
      const cover = numOrNull(ins[key]);
      return cover && cover > 0 ? [{ type, coverInr: cover }] : [];
    }),
    benefits: arr(c.benefits)
      .map(obj)
      .map((b) => ({
        category: str(b.category) ?? 'other',
        title: str(b.title) ?? '',
        description: str(b.description),
      }))
      .filter((b) => b.title),
    links: { product: null, apply: str(c.applyUrl), mitc: null, kfs: null },
    sources: strings(quality.sourceUrls),
    summary: str(c.description),
    bestFor: strings(c.bestFor),
  };
}

/**
 * Fills gaps in a not-yet-checked (low confidence) 2026 record from the matching legacy record.
 * Checked (medium or high) records are never mixed with legacy values.
 */
export function fillFromLegacy(checked: CardDoc, legacy: CardDoc): CardDoc {
  if (checked.confidence !== 'low') return checked;
  const pick = <T>(a: T | null, b: T | null): T | null => (a === null ? b : a);
  const fees = {
    joiningInr: pick(checked.fees.joiningInr, legacy.fees.joiningInr),
    annualInr: pick(checked.fees.annualInr, legacy.fees.annualInr),
    waiverSpendInr: pick(checked.fees.waiverSpendInr, legacy.fees.waiverSpendInr),
    waiverText: pick(checked.fees.waiverText, legacy.fees.waiverText),
    forexPct: pick(checked.fees.forexPct, legacy.fees.forexPct),
    addOnInr: pick(checked.fees.addOnInr, legacy.fees.addOnInr),
  };
  const r = checked.rewards;
  const l = legacy.rewards;
  const rewards = {
    currency: pick(r.currency, l.currency),
    program: pick(r.program, l.program),
    basePct: pick(r.basePct, l.basePct),
    baseText: pick(r.baseText, l.baseText),
    rates: r.rates.some((x) => x.pct !== null) ? r.rates : l.rates.length > 0 ? l.rates : r.rates,
    pointValueInr: pick(r.pointValueInr, l.pointValueInr),
    welcome: pick(r.welcome, l.welcome),
    welcomeValueInr: pick(r.welcomeValueInr, l.welcomeValueInr),
    milestones: r.milestones.length > 0 ? r.milestones : l.milestones,
    expiry: pick(r.expiry, l.expiry),
  };
  const lounge =
    checked.lounge.domestic === null && checked.lounge.international === null
      ? legacy.lounge
      : checked.lounge;
  const e = checked.eligibility;
  const eligibility = {
    minIncomeInr: pick(e.minIncomeInr, legacy.eligibility.minIncomeInr),
    minAge: pick(e.minAge, legacy.eligibility.minAge),
    maxAge: pick(e.maxAge, legacy.eligibility.maxAge),
    minCreditScore: pick(e.minCreditScore, legacy.eligibility.minCreditScore),
    notes: e.notes.length > 0 ? e.notes : legacy.eligibility.notes,
  };
  const next: CardDoc = {
    ...checked,
    fees,
    interest: {
      monthlyPct: pick(checked.interest.monthlyPct, legacy.interest.monthlyPct),
      annualPct: pick(checked.interest.annualPct, legacy.interest.annualPct),
    },
    rewards,
    lounge,
    eligibility,
    insurance: checked.insurance.length > 0 ? checked.insurance : legacy.insurance,
    benefits: checked.benefits.length > 0 ? checked.benefits : legacy.benefits,
    links: { ...checked.links, apply: pick(checked.links.apply, legacy.links.apply) },
    summary: pick(checked.summary, legacy.summary),
    bestFor: checked.bestFor.length > 0 ? checked.bestFor : legacy.bestFor,
  };
  return { ...next, filledFromLegacy: JSON.stringify(next) !== JSON.stringify(checked) };
}

export interface MergeResult {
  readonly cards: CardDoc[];
  readonly matched: number;
  readonly legacyOnly: number;
  readonly skipped: number;
}

/** Merges both datasets. Checked records win; legacy records with no checked match are added as not checked. */
export function mergeDatasets(checkedRaw: readonly unknown[], legacyRaw: readonly unknown[]): MergeResult {
  let skipped = 0;
  const checked: CardDoc[] = [];
  for (const raw of checkedRaw) {
    const doc = fromChecked(raw);
    if (doc) checked.push(doc);
    else skipped += 1;
  }
  // Map a bank name onto a checked issuer id only when the id actually matches the bank name
  // (by token overlap or initials, e.g. sbi <= State Bank of India), so co-brand files like phonepe
  // or dmrc never capture unrelated HDFC/ICICI/Axis cards.
  const issuers = new Map<string, string>();
  for (const c of checked) {
    const key = issuerKey(c.issuerName);
    const idTokens = c.issuerId.split('-').filter((t) => t.length >= 2);
    const nameTokens = key.split(' ').filter(Boolean);
    const initials = c.issuerName
      .split(/[^a-zA-Z]+/)
      .filter((w) => w && !/^(of|the|and|for)$/i.test(w))
      .map((w) => w[0]?.toLowerCase() ?? '')
      .join('');
    const matches =
      idTokens.some((t) => nameTokens.includes(t)) ||
      (c.issuerId.length >= 2 && initials.startsWith(c.issuerId.replaceAll('-', '')));
    if (matches && !issuers.has(key)) issuers.set(key, c.issuerId);
  }
  const issuerIdFor = (bank: string) => issuers.get(issuerKey(bank)) ?? null;

  const byId = new Map(checked.map((c) => [c.id, c]));
  const byKey = new Map(checked.map((c) => [matchKey(c.issuerName, c.name), c.id]));
  const out = new Map(checked.map((c) => [c.id, c]));
  let matched = 0;
  let legacyOnly = 0;
  for (const raw of legacyRaw) {
    const legacy = fromLegacy(raw, issuerIdFor);
    if (!legacy) {
      skipped += 1;
      continue;
    }
    const hitId = byId.has(legacy.id) ? legacy.id : byKey.get(matchKey(legacy.issuerName, legacy.name));
    const hit = hitId ? out.get(hitId) : undefined;
    if (hit) {
      if (hit.origin === 'checked-2026') {
        out.set(hit.id, fillFromLegacy(hit, legacy));
        matched += 1;
      }
      continue;
    }
    if (out.has(legacy.id)) {
      skipped += 1;
      continue;
    }
    out.set(legacy.id, legacy);
    legacyOnly += 1;
  }
  const cards = [...out.values()].sort(
    (a, b) => a.issuerName.localeCompare(b.issuerName, 'en') || a.name.localeCompare(b.name, 'en'),
  );
  return { cards, matched, legacyOnly, skipped };
}
