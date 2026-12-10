import { describe, expect, it } from 'vitest';
import { categorize, categoryFromMcc, categoryFromText } from '@/lib/cards/categorize';
import { parseStatementCsv, SAMPLE_STATEMENT_CSV, summarizeRows } from '@/lib/cards/statement';

describe('categorize', () => {
  it('matches merchant keywords', () => {
    expect(categoryFromText('SWIGGY INSTAMART')).toBe('dining');
    expect(categoryFromText('BigBasket order')).toBe('groceries');
    expect(categoryFromText('INDIAN OIL PETROL PUMP')).toBe('fuel');
    expect(categoryFromText('IRCTC e-ticket')).toBe('travel');
    expect(categoryFromText('Airtel postpaid')).toBe('utilities');
    expect(categoryFromText('BookMyShow')).toBe('entertainment');
    expect(categoryFromText('FLIPKART')).toBe('online');
    expect(categoryFromText('Local hardware shop')).toBeNull();
  });

  it('maps MCC codes and falls back to them', () => {
    expect(categoryFromMcc('5541')).toBe('fuel');
    expect(categoryFromMcc(5812)).toBe('dining');
    expect(categoryFromMcc('3005')).toBe('travel');
    expect(categoryFromMcc('abc')).toBeNull();
    expect(categorize('UNKNOWN MERCHANT', '5411')).toBe('groceries');
    expect(categorize('UNKNOWN MERCHANT', '9999')).toBeNull();
  });
});

describe('parseStatementCsv', () => {
  it('categorizes the sample and skips the credit row', () => {
    const s = parseStatementCsv(SAMPLE_STATEMENT_CSV);
    expect(s.rows).toHaveLength(9);
    expect(s.skippedCredits).toBe(1);
    expect(s.unmatchedCount).toBe(1);
    expect(s.byCategory.fuel).toBe(3200);
    expect(s.byCategory.online).toBe(11700);
    expect(s.months).toBe(1);
    expect(s.totalSpend).toBe(31710);
    expect(s.monthly.travel).toBe(7400);
  });

  it('finds the header after metadata lines and reads Debit columns with commas', () => {
    const csv = [
      'Statement for card XX1234',
      'Period,01/10/2026 to 30/11/2026',
      'Txn Date,Narration,Debit,Credit',
      '02/10/2026,ZOMATO,"1,250.50",',
      '05/11/2026,HPCL FUEL,2000,',
    ].join('\n');
    const s = parseStatementCsv(csv);
    expect(s.rows.map((r) => [r.category, r.amount])).toEqual([
      ['dining', 1250.5],
      ['fuel', 2000],
    ]);
    expect(s.months).toBe(2);
    expect(s.monthly.dining).toBe(625);
  });

  it('treats negative amounts as credits and returns nothing for empty input', () => {
    const s = parseStatementCsv('Date,Description,Amount\n2026-11-01,REFUND AMAZON,-500');
    expect(s.rows).toHaveLength(0);
    expect(s.skippedCredits).toBe(1);
    expect(parseStatementCsv('').rows).toHaveLength(0);
  });

  it('recomputes totals after a manual category change', () => {
    const s = parseStatementCsv(SAMPLE_STATEMENT_CSV);
    const edited = summarizeRows(
      s.rows.map((r) => (r.unmatched ? { ...r, category: 'groceries' as const, unmatched: false } : r)),
      s.skippedCredits,
    );
    expect(edited.unmatchedCount).toBe(0);
    expect(edited.byCategory.groceries).toBe(s.byCategory.groceries + 1800);
  });
});
