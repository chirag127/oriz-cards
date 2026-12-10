import { describe, expect, it } from 'vitest';
import {
  bestColumns,
  cardValue,
  compareRows,
  compareSummary,
  feeWaiver,
  forexCost,
  loungeCards,
  payoff,
  rankCards,
  rewardValue,
  whyText,
} from '@/lib/cards/engine';
import type { IndexCard } from '@/lib/cards/types';

function card(over: Partial<IndexCard> = {}): IndexCard {
  return {
    id: 'test-card',
    name: 'Test Card',
    issuerId: 'test-bank',
    issuerName: 'Test Bank',
    type: 'credit',
    networks: ['Visa'],
    status: 'active',
    confidence: 'high',
    joiningInr: 500,
    annualInr: 1000,
    waiverSpendInr: 200000,
    forexPct: 3.5,
    interestMonthlyPct: 3.75,
    basePct: 1,
    rates: {},
    pointValueInr: 0.25,
    rewardCurrency: 'points',
    loungeDomestic: 4,
    loungeInternational: 0,
    loungeRailway: null,
    upi: null,
    minIncomeInr: 300000,
    ...over,
  };
}

describe('cardValue', () => {
  it('adds category rewards, charges fee with 18% GST below the waiver spend', () => {
    const v = cardValue(card({ rates: { online: 5 } }), { online: 10000, other: 0 });
    expect(v).not.toBeNull();
    expect(v?.yearlySpend).toBe(120000);
    expect(v?.yearlyReward).toBe(6000);
    expect(v?.feeWaived).toBe(false);
    expect(v?.yearlyFee).toBe(1180);
    expect(v?.net).toBe(4820);
  });

  it('waives the fee when yearly spend meets the waiver spend', () => {
    const v = cardValue(card(), { other: 20000 });
    expect(v?.yearlySpend).toBe(240000);
    expect(v?.feeWaived).toBe(true);
    expect(v?.yearlyFee).toBe(0);
    expect(v?.net).toBe(2400);
  });

  it('values lounge visits up to the visits the card gives', () => {
    const v = cardValue(card(), { other: 1000 }, { loungeVisitsUsed: 10, loungeVisitValue: 500 });
    expect(v?.loungeValue).toBe(2000);
  });

  it('returns null when the card has no reward data', () => {
    expect(cardValue(card({ basePct: null, rates: {} }), { other: 1000 })).toBeNull();
  });
});

describe('rankCards', () => {
  const cards = [
    card({ id: 'a', name: 'A', basePct: 1 }),
    card({ id: 'b', name: 'B', basePct: 2, annualInr: 0 }),
    card({ id: 'c', name: 'C', basePct: null }),
    card({ id: 'd', name: 'D', basePct: 5, confidence: 'low' }),
    card({ id: 'e', name: 'E', basePct: 5, annualInr: 99999 }),
  ];

  it('sorts by net value, counts cards without reward data, hides unchecked by default', () => {
    const r = rankCards(cards, { other: 10000 }, { maxAnnualFee: 5000 });
    expect(r.ranked.map((v) => v.card.id)).toEqual(['b', 'a']);
    expect(r.noRewardData).toBe(1);
  });

  it('includes unchecked cards when asked', () => {
    const r = rankCards(cards, { other: 10000 }, { maxAnnualFee: 5000, includeUnchecked: true });
    expect(r.ranked[0]?.card.id).toBe('d');
  });

  it('writes a why sentence from the numbers', () => {
    const r = rankCards(cards, { online: 10000 }, { maxAnnualFee: 5000 });
    const text = whyText(r.ranked[0] as NonNullable<(typeof r.ranked)[number]>);
    expect(text).toContain('B returns about ₹2,400 a year');
    expect(text).toContain('it has no annual fee');
  });
});

describe('calculators', () => {
  it('rewardValue counts completed slabs only', () => {
    expect(rewardValue({ spend: 1050, units: 2, perSpend: 100, valuePerUnit: 0.25 })).toEqual({
      unitsEarned: 20,
      valueInr: 5,
      returnPct: 0.48,
    });
    expect(rewardValue({ spend: 1000, units: 1, perSpend: 0, valuePerUnit: 1 }).unitsEarned).toBe(0);
  });

  it('feeWaiver computes remaining and monthly pace', () => {
    const r = feeWaiver({ annualFee: 2500, waiverSpend: 300000, spentSoFar: 120000, monthsLeft: 5 });
    expect(r.remaining).toBe(180000);
    expect(r.perMonthNeeded).toBe(36000);
    expect(r.progressPct).toBe(40);
    expect(r.feeWithGst).toBe(2950);
    expect(feeWaiver({ annualFee: 500, waiverSpend: 1000, spentSoFar: 5000, monthsLeft: 2 }).met).toBe(true);
  });

  it('forexCost adds 18% GST on the markup', () => {
    const r = forexCost(1000, 85, 3.5);
    expect(r.baseInr).toBe(85000);
    expect(r.markupInr).toBe(2975);
    expect(r.gstInr).toBe(535.5);
    expect(r.totalInr).toBe(88510.5);
    expect(r.extraPct).toBe(4.13);
  });

  it('payoff: minimum due takes far longer than a fixed payment', () => {
    const min = payoff({ balance: 100000, monthlyRatePct: 3.75, minDuePct: 5, minDueFloor: 200 });
    const fixed = payoff({
      balance: 100000,
      monthlyRatePct: 3.75,
      minDuePct: 5,
      minDueFloor: 200,
      fixedPayment: 10000,
    });
    expect(min.neverEnds).toBe(false);
    expect(min.months).toBeGreaterThan(fixed.months * 5);
    expect(fixed.months).toBeGreaterThan(10);
    expect(fixed.months).toBeLessThan(15);
    expect(min.totalGst).toBeCloseTo(min.totalInterest * 0.18, 0);
  });

  it('payoff reports a payment that never clears the balance', () => {
    const r = payoff({ balance: 100000, monthlyRatePct: 5, minDuePct: 1, minDueFloor: 0 });
    expect(r.neverEnds).toBe(true);
  });
});

describe('lounge and compare', () => {
  it('loungeCards filters by visits and treats -1 as unlimited', () => {
    const list = loungeCards(
      [
        card({ id: 'x', loungeDomestic: 2 }),
        card({ id: 'y', loungeDomestic: -1 }),
        card({ id: 'z', loungeDomestic: 0, loungeInternational: 0 }),
      ],
      {
        minDomestic: 4,
        minInternational: 0,
        railway: false,
        maxAnnualFee: null,
        includeUnchecked: true,
        types: [],
      },
    );
    expect(list.map((c) => c.id)).toEqual(['y']);
  });

  it('bestColumns marks the lowest fee and ignores ties', () => {
    const rows = compareRows([card({ id: 'a', annualInr: 500 }), card({ id: 'b', annualInr: 1000 })]);
    const annual = rows.find((r) => r.label === 'Annual fee (before GST)');
    expect(annual && bestColumns(annual)).toEqual([0]);
    const tie = rows.find((r) => r.label === 'Forex markup');
    expect(tie && bestColumns(tie)).toEqual([]);
  });

  it('compareSummary names the card ahead on most rows', () => {
    const s = compareSummary([
      card({ id: 'a', name: 'Alpha', annualInr: 0, basePct: 2 }),
      card({ id: 'b', name: 'Beta', annualInr: 1000, basePct: 1 }),
    ]);
    expect(s).toContain('Alpha is ahead');
    expect(s).toContain('Alpha has the best annual fee');
  });
});
