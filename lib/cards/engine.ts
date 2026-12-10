// Deterministic card math. No AI: every number shown in the tools comes from here.
import { GST_RATE, inr, pct, round2 } from './format.ts';
import { type CardDoc, type IndexCard, SPEND_CATEGORIES, type SpendCategory } from './types.ts';

export type SpendProfile = Partial<Record<SpendCategory, number>>;

export const CATEGORY_LABEL: Record<SpendCategory, string> = {
  online: 'Online shopping',
  dining: 'Dining and food delivery',
  groceries: 'Groceries',
  travel: 'Travel (flights, hotels, cabs)',
  fuel: 'Fuel',
  utilities: 'Bills and recharges',
  entertainment: 'Movies and OTT',
  other: 'Everything else',
};

/** Slim index row for one full card (written to public/data/index.json at build time). */
export function toIndexCard(card: CardDoc): IndexCard {
  const rates: Partial<Record<SpendCategory, number>> = {};
  for (const r of card.rewards.rates) {
    if (r.pct === null) continue;
    rates[r.category] = Math.max(rates[r.category] ?? 0, r.pct);
  }
  return {
    id: card.id,
    name: card.name,
    issuerId: card.issuerId,
    issuerName: card.issuerName,
    type: card.type,
    networks: card.networks,
    status: card.status,
    confidence: card.confidence,
    joiningInr: card.fees.joiningInr,
    annualInr: card.fees.annualInr,
    waiverSpendInr: card.fees.waiverSpendInr,
    forexPct: card.fees.forexPct,
    interestMonthlyPct: card.interest.monthlyPct,
    basePct: card.rewards.basePct,
    rates,
    pointValueInr: card.rewards.pointValueInr,
    rewardCurrency: card.rewards.currency,
    loungeDomestic: card.lounge.domestic,
    loungeInternational: card.lounge.international,
    loungeRailway: card.lounge.railway,
    upi: card.features.upi,
    minIncomeInr: card.eligibility.minIncomeInr,
  };
}

/** Reward rate for a category: the category rate if known, else the base rate, else null. */
export function rateFor(card: Pick<IndexCard, 'rates' | 'basePct'>, category: SpendCategory): number | null {
  return card.rates[category] ?? card.basePct ?? null;
}

export function hasRewardData(card: Pick<IndexCard, 'rates' | 'basePct'>): boolean {
  return card.basePct !== null || Object.keys(card.rates).length > 0;
}

export interface CategoryLine {
  readonly category: SpendCategory;
  readonly yearlySpend: number;
  readonly ratePct: number;
  readonly yearlyReward: number;
}

export interface CardValue {
  readonly card: IndexCard;
  readonly lines: readonly CategoryLine[];
  readonly yearlySpend: number;
  readonly yearlyReward: number;
  /** Annual fee plus GST, or 0 when the yearly spend meets the waiver spend. */
  readonly yearlyFee: number;
  readonly feeWaived: boolean;
  readonly loungeValue: number;
  readonly net: number;
  readonly effectivePct: number;
}

export interface ValueOptions {
  /** Lounge visits you would use each year (domestic). */
  readonly loungeVisitsUsed?: number;
  /** What one lounge visit is worth to you, in rupees. */
  readonly loungeVisitValue?: number;
}

/** Yearly value of a card for a monthly spend profile. Returns null when the card has no reward data. */
export function cardValue(card: IndexCard, monthly: SpendProfile, opts: ValueOptions = {}): CardValue | null {
  if (!hasRewardData(card)) return null;
  const lines: CategoryLine[] = [];
  let yearlySpend = 0;
  let yearlyReward = 0;
  for (const category of SPEND_CATEGORIES) {
    const m = monthly[category] ?? 0;
    if (!(m > 0)) continue;
    const ratePct = rateFor(card, category) ?? 0;
    const spend = m * 12;
    const reward = round2((spend * ratePct) / 100);
    lines.push({ category, yearlySpend: spend, ratePct, yearlyReward: reward });
    yearlySpend += spend;
    yearlyReward += reward;
  }
  const fee = card.annualInr ?? 0;
  const feeWaived = fee > 0 && card.waiverSpendInr !== null && yearlySpend >= card.waiverSpendInr;
  const yearlyFee = feeWaived ? 0 : round2(fee * (1 + GST_RATE));
  const visitsAvailable =
    card.loungeDomestic === null ? 0 : card.loungeDomestic < 0 ? Infinity : card.loungeDomestic;
  const loungeValue = round2(
    Math.min(opts.loungeVisitsUsed ?? 0, visitsAvailable) * Math.max(0, opts.loungeVisitValue ?? 0),
  );
  const net = round2(yearlyReward + loungeValue - yearlyFee);
  return {
    card,
    lines,
    yearlySpend,
    yearlyReward: round2(yearlyReward),
    yearlyFee,
    feeWaived,
    loungeValue,
    net,
    effectivePct: yearlySpend > 0 ? round2((net / yearlySpend) * 100) : 0,
  };
}

export interface RankFilters {
  readonly types?: readonly IndexCard['type'][];
  readonly maxAnnualFee?: number | null;
  readonly includeUnchecked?: boolean;
  readonly maxIncome?: number | null;
  readonly openOnly?: boolean;
}

export interface RankResult {
  readonly ranked: CardValue[];
  readonly considered: number;
  readonly noRewardData: number;
}

/** Rules engine for "best card for my spend": filter, value every card, sort by net yearly value. */
export function rankCards(
  cards: readonly IndexCard[],
  monthly: SpendProfile,
  filters: RankFilters = {},
  opts: ValueOptions = {},
): RankResult {
  let considered = 0;
  let noRewardData = 0;
  const ranked: CardValue[] = [];
  for (const card of cards) {
    if (filters.types && filters.types.length > 0 && !filters.types.includes(card.type)) continue;
    if (!filters.includeUnchecked && card.confidence === 'low') continue;
    if (filters.openOnly && (card.status === 'discontinued' || card.status === 'closed-to-new')) continue;
    if (filters.maxAnnualFee != null && (card.annualInr === null || card.annualInr > filters.maxAnnualFee))
      continue;
    if (filters.maxIncome != null && card.minIncomeInr !== null && card.minIncomeInr > filters.maxIncome)
      continue;
    considered += 1;
    const value = cardValue(card, monthly, opts);
    if (!value) {
      noRewardData += 1;
      continue;
    }
    ranked.push(value);
  }
  ranked.sort((a, b) => b.net - a.net || a.card.name.localeCompare(b.card.name, 'en'));
  return { ranked, considered, noRewardData };
}

/** Template "why" sentence for a ranked card. Built from the numbers only. */
export function whyText(v: CardValue): string {
  const top = [...v.lines].sort((a, b) => b.yearlyReward - a.yearlyReward)[0];
  const parts = [
    `${v.card.name} returns about ${inr(v.yearlyReward)} a year on ${inr(v.yearlySpend)} of spend`,
  ];
  if (top && top.yearlyReward > 0) {
    parts.push(`mostly from ${CATEGORY_LABEL[top.category].toLowerCase()} at ${pct(top.ratePct)}`);
  }
  let fee: string;
  if (v.feeWaived)
    fee = `the annual fee is waived because your yearly spend passes ${inr(v.card.waiverSpendInr)}`;
  else if (v.yearlyFee > 0) fee = `the annual fee with GST costs ${inr(v.yearlyFee)}`;
  else
    fee =
      v.card.annualInr === null
        ? 'the annual fee is not known, so it is counted as zero'
        : 'it has no annual fee';
  const lounge = v.loungeValue > 0 ? `, lounge visits add ${inr(v.loungeValue)}` : '';
  return `${parts.join(', ')}; ${fee}${lounge}. Net value: ${inr(v.net)} a year (${pct(v.effectivePct)} of spend).`;
}

// ---------- Reward value calculator ----------

export interface RewardValueInput {
  readonly spend: number;
  /** Reward units earned per `perSpend` rupees. */
  readonly units: number;
  readonly perSpend: number;
  /** Rupee value of one unit (point, mile, coin). */
  readonly valuePerUnit: number;
  readonly multiplier?: number;
}

export interface RewardValueResult {
  readonly unitsEarned: number;
  readonly valueInr: number;
  readonly returnPct: number;
}

export function rewardValue(i: RewardValueInput): RewardValueResult {
  if (!(i.perSpend > 0) || !(i.spend >= 0)) return { unitsEarned: 0, valueInr: 0, returnPct: 0 };
  const unitsEarned = round2(Math.floor(i.spend / i.perSpend) * i.units * (i.multiplier ?? 1));
  const valueInr = round2(unitsEarned * i.valuePerUnit);
  return { unitsEarned, valueInr, returnPct: i.spend > 0 ? round2((valueInr / i.spend) * 100) : 0 };
}

// ---------- Fee waiver tracker ----------

export interface WaiverInput {
  readonly annualFee: number;
  readonly waiverSpend: number;
  readonly spentSoFar: number;
  /** Whole months left in the card year (0 to 12). */
  readonly monthsLeft: number;
}

export interface WaiverResult {
  readonly remaining: number;
  readonly perMonthNeeded: number;
  readonly progressPct: number;
  readonly met: boolean;
  readonly feeWithGst: number;
}

export function feeWaiver(i: WaiverInput): WaiverResult {
  const remaining = Math.max(0, round2(i.waiverSpend - i.spentSoFar));
  const months = Math.max(0, Math.floor(i.monthsLeft));
  return {
    remaining,
    perMonthNeeded: remaining === 0 ? 0 : months > 0 ? round2(remaining / months) : remaining,
    progressPct: i.waiverSpend > 0 ? Math.min(100, round2((i.spentSoFar / i.waiverSpend) * 100)) : 100,
    met: remaining === 0,
    feeWithGst: round2(Math.max(0, i.annualFee) * (1 + GST_RATE)),
  };
}

// ---------- Forex markup cost ----------

export interface ForexResult {
  readonly baseInr: number;
  readonly markupInr: number;
  readonly gstInr: number;
  readonly totalInr: number;
  readonly extraPct: number;
}

/** Cost of a foreign spend: base amount, the markup, and 18% GST charged on the markup. */
export function forexCost(foreignAmount: number, rateInr: number, markupPct: number): ForexResult {
  const baseInr = round2(Math.max(0, foreignAmount) * Math.max(0, rateInr));
  const markupInr = round2((baseInr * Math.max(0, markupPct)) / 100);
  const gstInr = round2(markupInr * GST_RATE);
  const totalInr = round2(baseInr + markupInr + gstInr);
  return {
    baseInr,
    markupInr,
    gstInr,
    totalInr,
    extraPct: baseInr > 0 ? round2(((totalInr - baseInr) / baseInr) * 100) : 0,
  };
}

// ---------- Minimum due interest cost ----------

export interface InterestInput {
  readonly balance: number;
  /** Monthly finance charge, for example 3.75. */
  readonly monthlyRatePct: number;
  /** Minimum due as a percent of the balance, for example 5. */
  readonly minDuePct: number;
  /** Floor of the minimum due in rupees, for example 200. */
  readonly minDueFloor: number;
  /** Fixed payment each month instead of the minimum (0 = pay only the minimum). */
  readonly fixedPayment?: number;
}

export interface InterestResult {
  readonly months: number;
  readonly totalInterest: number;
  readonly totalGst: number;
  readonly totalPaid: number;
  /** True when payments never clear the balance within 50 years. */
  readonly neverEnds: boolean;
}

/** Month-by-month payoff: interest and GST on interest are added, then the payment is taken. */
export function payoff(i: InterestInput): InterestResult {
  let balance = Math.max(0, i.balance);
  let months = 0;
  let totalInterest = 0;
  let totalGst = 0;
  let totalPaid = 0;
  const rate = Math.max(0, i.monthlyRatePct) / 100;
  while (balance > 0.5 && months < 600) {
    const interest = balance * rate;
    const gst = interest * GST_RATE;
    balance += interest + gst;
    totalInterest += interest;
    totalGst += gst;
    const minimum = Math.max(i.minDueFloor, (balance * i.minDuePct) / 100);
    const payment = Math.min(balance, Math.max(minimum, i.fixedPayment ?? 0));
    if (payment <= interest + gst && months > 0 && payment < balance) {
      return {
        months: 600,
        totalInterest: round2(totalInterest),
        totalGst: round2(totalGst),
        totalPaid: round2(totalPaid),
        neverEnds: true,
      };
    }
    balance -= payment;
    totalPaid += payment;
    months += 1;
  }
  return {
    months,
    totalInterest: round2(totalInterest),
    totalGst: round2(totalGst),
    totalPaid: round2(totalPaid),
    neverEnds: months >= 600,
  };
}

// ---------- Lounge finder ----------

export interface LoungeFilters {
  readonly minDomestic: number;
  readonly minInternational: number;
  readonly railway: boolean;
  readonly maxAnnualFee: number | null;
  readonly includeUnchecked: boolean;
  readonly types: readonly IndexCard['type'][];
}

const visitScore = (v: number | null) => (v === null ? 0 : v < 0 ? 1000 : v);

export function loungeCards(cards: readonly IndexCard[], f: LoungeFilters): IndexCard[] {
  return cards
    .filter((c) => f.types.length === 0 || f.types.includes(c.type))
    .filter((c) => f.includeUnchecked || c.confidence !== 'low')
    .filter(
      (c) =>
        (c.loungeDomestic ?? 0) !== 0 || (c.loungeInternational ?? 0) !== 0 || (c.loungeRailway ?? 0) !== 0,
    )
    .filter((c) => visitScore(c.loungeDomestic) >= f.minDomestic)
    .filter((c) => visitScore(c.loungeInternational) >= f.minInternational)
    .filter((c) => !f.railway || (c.loungeRailway ?? 0) !== 0)
    .filter((c) => f.maxAnnualFee === null || (c.annualInr !== null && c.annualInr <= f.maxAnnualFee))
    .sort(
      (a, b) =>
        visitScore(b.loungeDomestic) +
          visitScore(b.loungeInternational) -
          (visitScore(a.loungeDomestic) + visitScore(a.loungeInternational)) ||
        (a.annualInr ?? Infinity) - (b.annualInr ?? Infinity) ||
        a.name.localeCompare(b.name, 'en'),
    );
}

// ---------- Compare ----------

export const MAX_COMPARE = 4;

export interface CompareRow {
  readonly label: string;
  readonly values: readonly (number | string | boolean | null)[];
  readonly better: 'higher' | 'lower' | null;
  readonly format: 'inr' | 'pct' | 'visits' | 'text';
}

/** Column indexes holding the best numeric value; empty when there is no clear best. */
export function bestColumns(row: CompareRow): number[] {
  if (!row.better) return [];
  const nums = row.values.map((v) =>
    typeof v === 'number' ? (row.format === 'visits' && v < 0 ? 1e9 : v) : null,
  );
  const known = nums.filter((n): n is number => n !== null);
  if (known.length < 2 || new Set(known).size < 2) return [];
  const target = row.better === 'higher' ? Math.max(...known) : Math.min(...known);
  return nums.flatMap((n, i) => (n === target ? [i] : []));
}

export function compareRows(cards: readonly IndexCard[]): CompareRow[] {
  const v = <T>(f: (c: IndexCard) => T) => cards.map(f);
  return [
    { label: 'Issuer', values: v((c) => c.issuerName), better: null, format: 'text' },
    { label: 'Card type', values: v((c) => c.type), better: null, format: 'text' },
    {
      label: 'Networks',
      values: v((c) => (c.networks.length ? c.networks.join(', ') : null)),
      better: null,
      format: 'text',
    },
    { label: 'Joining fee (before GST)', values: v((c) => c.joiningInr), better: 'lower', format: 'inr' },
    { label: 'Annual fee (before GST)', values: v((c) => c.annualInr), better: 'lower', format: 'inr' },
    {
      label: 'Annual fee waived on yearly spend of',
      values: v((c) => c.waiverSpendInr),
      better: 'lower',
      format: 'inr',
    },
    { label: 'Forex markup', values: v((c) => c.forexPct), better: 'lower', format: 'pct' },
    { label: 'Interest a month', values: v((c) => c.interestMonthlyPct), better: 'lower', format: 'pct' },
    { label: 'Base reward rate', values: v((c) => c.basePct), better: 'higher', format: 'pct' },
    ...SPEND_CATEGORIES.filter((cat) => cat !== 'other').map(
      (cat): CompareRow => ({
        label: `Reward on ${CATEGORY_LABEL[cat].toLowerCase()}`,
        values: v((c) => c.rates[cat] ?? null),
        better: 'higher',
        format: 'pct',
      }),
    ),
    { label: 'Reward type', values: v((c) => c.rewardCurrency), better: null, format: 'text' },
    {
      label: 'Domestic lounge visits',
      values: v((c) => c.loungeDomestic),
      better: 'higher',
      format: 'visits',
    },
    {
      label: 'International lounge visits',
      values: v((c) => c.loungeInternational),
      better: 'higher',
      format: 'visits',
    },
    { label: 'Railway lounge visits', values: v((c) => c.loungeRailway), better: 'higher', format: 'visits' },
    { label: 'Minimum income a year', values: v((c) => c.minIncomeInr), better: 'lower', format: 'inr' },
    { label: 'Data checked', values: v((c) => c.confidence !== 'low'), better: null, format: 'text' },
  ];
}

/** Template summary of a comparison, built from the rows only. */
export function compareSummary(cards: readonly IndexCard[]): string {
  if (cards.length < 2) return '';
  const rows = compareRows(cards);
  const wins = cards.map(() => 0);
  const notes: string[] = [];
  for (const row of rows) {
    const best = bestColumns(row);
    if (best.length !== 1) continue;
    const i = best[0] as number;
    wins[i] = (wins[i] ?? 0) + 1;
    if (
      ['Annual fee (before GST)', 'Forex markup', 'Base reward rate', 'Domestic lounge visits'].includes(
        row.label,
      )
    ) {
      notes.push(`${cards[i]?.name} has the best ${row.label.toLowerCase()}`);
    }
  }
  const lead = wins.indexOf(Math.max(...wins));
  const head = `${cards[lead]?.name} is ahead on ${wins[lead]} of the compared rows where a clear best exists.`;
  return notes.length > 0 ? `${head} ${notes.join('; ')}.` : head;
}
