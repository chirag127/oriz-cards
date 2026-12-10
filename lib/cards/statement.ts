// Parses a credit or debit card CSV statement locally in the browser and categorizes each debit row
// using keyword and MCC rules (no AI). Rows that no rule matches stay marked as uncategorized so the
// user can pick a category or run an optional local-only AI pass.
import Papa from 'papaparse';
import { categorize } from './categorize.ts';
import type { SpendProfile } from './engine.ts';
import { round2 } from './format.ts';
import { SPEND_CATEGORIES, type SpendCategory } from './types.ts';

export interface StatementRow {
  readonly index: number;
  readonly date: string;
  readonly description: string;
  readonly amount: number;
  readonly mcc: string | null;
  readonly category: SpendCategory;
  /** True when neither keyword rules nor MCC matched and the row fell back to `other`. */
  readonly unmatched: boolean;
}

export interface StatementSummary {
  readonly rows: readonly StatementRow[];
  readonly totalSpend: number;
  readonly byCategory: Record<SpendCategory, number>;
  readonly unmatchedCount: number;
  readonly skippedCredits: number;
  /** Estimated monthly spend per bucket (divided by the number of distinct YYYY-MM months found, min 1). */
  readonly months: number;
  readonly monthly: SpendProfile;
}

const DATE_COLS = ['date', 'txn date', 'transaction date', 'value date', 'posting date'];
const DESC_COLS = [
  'description',
  'narration',
  'merchant',
  'particulars',
  'details',
  'transaction details',
  'remarks',
];
const DEBIT_COLS = ['debit', 'withdrawal', 'dr', 'debit amount', 'withdrawal amt', 'spend'];
const AMOUNT_COLS = ['amount', 'txn amount', 'transaction amount', 'inr', 'value'];
const TYPE_COLS = ['type', 'dr/cr', 'cr/dr', 'debit/credit', 'indicator'];
const MCC_COLS = ['mcc', 'merchant category', 'category code'];

function findColumn(headers: readonly string[], candidates: readonly string[]): number {
  const lower = headers.map((h) => h.trim().toLowerCase());
  for (const cand of candidates) {
    const exact = lower.indexOf(cand);
    if (exact >= 0) return exact;
  }
  for (const cand of candidates) {
    const partial = lower.findIndex((h) => h.includes(cand));
    if (partial >= 0) return partial;
  }
  return -1;
}

function parseAmount(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[₹,\s]/g, '').replace(/(?:dr|cr)$/i, '');
  const n = Number.parseFloat(cleaned);
  return Number.isFinite(n) ? n : null;
}

function isCreditRow(rawAmount: string, typeVal: string): boolean {
  const t = typeVal.trim().toLowerCase();
  if (t === 'cr' || t === 'credit' || t === 'c') return true;
  if (/\bcr\b/i.test(rawAmount)) return true;
  return false;
}

function monthKey(dateStr: string): string | null {
  const iso = /^(\d{4})[-/](\d{1,2})/.exec(dateStr);
  if (iso) return `${iso[1]}-${iso[2]?.padStart(2, '0')}`;
  const dmy = /^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/.exec(dateStr);
  if (dmy) {
    const year = dmy[3]?.length === 2 ? `20${dmy[3]}` : dmy[3];
    return `${year}-${dmy[2]?.padStart(2, '0')}`;
  }
  return null;
}

/** Parses CSV text into categorized spend rows. Credit/refund rows are skipped and counted. */
export function parseStatementCsv(csvText: string): StatementSummary {
  const parsed = Papa.parse<string[]>(csvText.trim(), { skipEmptyLines: 'greedy' });
  const matrix = parsed.data.filter((row) => row.some((cell) => cell.trim() !== ''));
  if (matrix.length < 2) {
    return summarizeRows([], 0);
  }

  // Some bank CSVs include 1-3 metadata lines before the real header; pick the first row that matches.
  let headerIdx = 0;
  for (let i = 0; i < Math.min(6, matrix.length - 1); i += 1) {
    const row = matrix[i] ?? [];
    if (
      findColumn(row, DESC_COLS) >= 0 &&
      (findColumn(row, DEBIT_COLS) >= 0 || findColumn(row, AMOUNT_COLS) >= 0)
    ) {
      headerIdx = i;
      break;
    }
  }
  const headers = matrix[headerIdx] ?? [];
  const dateCol = findColumn(headers, DATE_COLS);
  const descCol = findColumn(headers, DESC_COLS);
  const debitCol = findColumn(headers, DEBIT_COLS);
  const amountCol = debitCol >= 0 ? debitCol : findColumn(headers, AMOUNT_COLS);
  const typeCol = findColumn(headers, TYPE_COLS);
  const mccCol = findColumn(headers, MCC_COLS);

  const rows: StatementRow[] = [];
  let skippedCredits = 0;
  for (let i = headerIdx + 1; i < matrix.length; i += 1) {
    const cells = matrix[i] ?? [];
    const cell = (col: number, fallback: number): string => (cells[col >= 0 ? col : fallback] ?? '').trim();
    const description = descCol >= 0 ? cell(descCol, 1) : cell(1, 1) || cell(0, 0);
    const rawAmount = cell(amountCol, 2);
    const typeVal = typeCol >= 0 ? cell(typeCol, typeCol) : '';
    const amount = parseAmount(rawAmount);
    if (!description || amount === null || amount === 0) continue;
    // Negative amounts in a single-amount CSV are usually credits/refunds when positive is spend;
    // when a dedicated Debit column is used, positive numbers are spend.
    if (amount < 0 || isCreditRow(rawAmount, typeVal)) {
      skippedCredits += 1;
      continue;
    }
    const date = cell(dateCol, 0);
    const mcc = mccCol >= 0 ? cell(mccCol, mccCol) || null : null;
    const hit = categorize(description, mcc);
    rows.push({
      index: rows.length,
      date,
      description,
      amount: round2(amount),
      mcc,
      category: hit ?? 'other',
      unmatched: hit === null,
    });
  }
  return summarizeRows(rows, skippedCredits);
}

/** Recomputes totals and the monthly SpendProfile after the user edits a row's category. */
export function summarizeRows(rows: readonly StatementRow[], skippedCredits = 0): StatementSummary {
  const byCategory = Object.fromEntries(SPEND_CATEGORIES.map((c) => [c, 0])) as Record<SpendCategory, number>;
  const monthSet = new Set<string>();
  let totalSpend = 0;
  let unmatchedCount = 0;
  for (const row of rows) {
    byCategory[row.category] = round2((byCategory[row.category] ?? 0) + row.amount);
    totalSpend += row.amount;
    if (row.unmatched) unmatchedCount += 1;
    const mk = monthKey(row.date);
    if (mk) monthSet.add(mk);
  }
  const months = Math.max(1, monthSet.size);
  const monthly: SpendProfile = {};
  for (const cat of SPEND_CATEGORIES) {
    const val = byCategory[cat];
    if (val > 0) monthly[cat] = Math.round(val / months);
  }
  return {
    rows,
    totalSpend: round2(totalSpend),
    byCategory,
    unmatchedCount,
    skippedCredits,
    months,
    monthly,
  };
}

/** Sample Indian card statement CSV for the "Load sample" button (synthetic, no real data). */
export const SAMPLE_STATEMENT_CSV = `Date,Description,MCC,Amount,Type
2026-11-02,SWIGGY INSTAMART BENGALURU,5411,2450,DR
2026-11-04,AMAZON PAY INDIA ECOMMERCE,5399,6800,DR
2026-11-06,INDIAN OIL FUEL STATION,5541,3200,DR
2026-11-09,ZOMATO DINING ORDER,5812,1350,DR
2026-11-12,INDIGO AIRLINES TICKET,4511,7400,DR
2026-11-14,BESCOM ELECTRICITY BILL PAY,4900,2850,DR
2026-11-18,BOOKMYSHOW PVR CINEMAS,7832,960,DR
2026-11-21,FLIPKART ONLINE SHOPPING,5399,4900,DR
2026-11-24,LOCAL HARDWARE STORE,5251,1800,DR
2026-11-25,PAYMENT RECEIVED THANK YOU,,15000,CR`;
