export const CARD_TYPES = ['credit', 'debit', 'prepaid', 'forex', 'corporate'] as const;
export type CardType = (typeof CARD_TYPES)[number];
export type Confidence = 'high' | 'medium' | 'low';
export type CardStatus = 'active' | 'invite-only' | 'closed-to-new' | 'discontinued' | 'unknown';

/** Spend buckets used by the best-card engine, the statement categorizer and the reward rates. */
export const SPEND_CATEGORIES = [
  'online',
  'dining',
  'groceries',
  'travel',
  'fuel',
  'utilities',
  'entertainment',
  'other',
] as const;
export type SpendCategory = (typeof SPEND_CATEGORIES)[number];

export interface RewardRate {
  readonly category: SpendCategory;
  /** Effective reward as a percent of spend; null when the source gives only text. */
  readonly pct: number | null;
  readonly text: string;
}

/**
 * One card as stored in data/cards/<issuer>.json. Amounts are in rupees and exclude GST.
 * Unknown values are null, never zero. Lounge visits are per year; -1 means unlimited.
 */
export interface CardDoc {
  readonly id: string;
  readonly name: string;
  readonly issuerId: string;
  readonly issuerName: string;
  readonly issuerKind: string | null;
  readonly type: CardType;
  readonly networks: readonly string[];
  readonly tier: string | null;
  readonly coBrand: string | null;
  readonly status: CardStatus;
  readonly confidence: Confidence;
  readonly lastVerified: string | null;
  /** `checked-2026` came from the 2026 source-checked dataset; `legacy` from the older catalog. */
  readonly origin: 'checked-2026' | 'legacy';
  /** True when gaps in a checked record were filled from the older catalog. */
  readonly filledFromLegacy: boolean;
  readonly fees: {
    readonly joiningInr: number | null;
    readonly annualInr: number | null;
    readonly waiverSpendInr: number | null;
    readonly waiverText: string | null;
    readonly forexPct: number | null;
    readonly addOnInr: number | null;
  };
  readonly interest: { readonly monthlyPct: number | null; readonly annualPct: number | null };
  readonly rewards: {
    readonly currency: string | null;
    readonly program: string | null;
    readonly basePct: number | null;
    readonly baseText: string | null;
    readonly rates: readonly RewardRate[];
    readonly pointValueInr: number | null;
    readonly welcome: string | null;
    readonly welcomeValueInr: number | null;
    readonly milestones: readonly string[];
    readonly expiry: string | null;
  };
  readonly lounge: {
    readonly domestic: number | null;
    readonly international: number | null;
    readonly railway: number | null;
    readonly programs: readonly string[];
    readonly notes: readonly string[];
  };
  readonly eligibility: {
    readonly minIncomeInr: number | null;
    readonly minAge: number | null;
    readonly maxAge: number | null;
    readonly minCreditScore: number | null;
    readonly notes: readonly string[];
  };
  readonly features: {
    readonly contactless: boolean | null;
    readonly upi: boolean | null;
    readonly international: boolean | null;
  };
  readonly insurance: readonly { readonly type: string; readonly coverInr: number | null }[];
  readonly benefits: readonly {
    readonly category: string;
    readonly title: string;
    readonly description: string | null;
  }[];
  readonly links: {
    readonly product: string | null;
    readonly apply: string | null;
    readonly mitc: string | null;
    readonly kfs: string | null;
  };
  readonly sources: readonly string[];
  readonly summary: string | null;
  readonly bestFor: readonly string[];
}

/** The slim per-card row in /cards/data/index.json that the browser tools fetch. */
export interface IndexCard {
  readonly id: string;
  readonly name: string;
  readonly issuerId: string;
  readonly issuerName: string;
  readonly type: CardType;
  readonly networks: readonly string[];
  readonly status: CardStatus;
  readonly confidence: Confidence;
  readonly joiningInr: number | null;
  readonly annualInr: number | null;
  readonly waiverSpendInr: number | null;
  readonly forexPct: number | null;
  readonly interestMonthlyPct: number | null;
  readonly basePct: number | null;
  readonly rates: Partial<Record<SpendCategory, number>>;
  readonly pointValueInr: number | null;
  readonly rewardCurrency: string | null;
  readonly loungeDomestic: number | null;
  readonly loungeInternational: number | null;
  readonly loungeRailway: number | null;
  readonly upi: boolean | null;
  readonly minIncomeInr: number | null;
}

export interface CardIndexFile {
  readonly version: 1;
  readonly count: number;
  readonly cards: readonly IndexCard[];
}
