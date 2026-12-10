import type { CardStatus, CardType, Confidence } from './types.ts';

const INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const NUM2 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export const NOT_KNOWN = 'Not known';

/**
 * GST on card fees, interest and charges is 18% (financial services, SAC heading 9971, CBIC rate notification
 * 11/2017-Central Tax (Rate), entry 15). Shown separately because issuers quote fees before GST.
 */
export const GST_RATE = 0.18;

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function inr(n: number | null | undefined): string {
  return n === null || n === undefined || !Number.isFinite(n) ? NOT_KNOWN : `₹${INR.format(Math.round(n))}`;
}

export function pct(n: number | null | undefined): string {
  return n === null || n === undefined || !Number.isFinite(n) ? NOT_KNOWN : `${NUM2.format(n)}%`;
}

export function num(n: number | null | undefined): string {
  return n === null || n === undefined || !Number.isFinite(n) ? NOT_KNOWN : NUM2.format(n);
}

export function withGst(n: number): number {
  return round2(n * (1 + GST_RATE));
}

/** Lounge visits a year: -1 is unlimited, 0 is none. */
export function visits(n: number | null | undefined): string {
  if (n === null || n === undefined) return NOT_KNOWN;
  if (n < 0) return 'Unlimited';
  if (n === 0) return 'None';
  return `${NUM2.format(n)} a year`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const TYPE_LABEL: Record<CardType, string> = {
  credit: 'Credit cards',
  debit: 'Debit cards',
  prepaid: 'Prepaid cards',
  forex: 'Forex and travel cards',
  corporate: 'Corporate cards',
};

export const TYPE_SINGULAR: Record<CardType, string> = {
  credit: 'Credit card',
  debit: 'Debit card',
  prepaid: 'Prepaid card',
  forex: 'Forex card',
  corporate: 'Corporate card',
};

export const STATUS_LABEL: Record<CardStatus, string> = {
  active: 'Open to new applicants',
  'invite-only': 'Invite only',
  'closed-to-new': 'Closed to new applicants',
  discontinued: 'Discontinued',
  unknown: 'Status not checked',
};

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  high: 'Checked: high confidence',
  medium: 'Checked: medium confidence',
  low: 'Not checked yet',
};

export const CONFIDENCE_HELP: Record<Confidence, string> = {
  high: 'A verifier checked this card against the issuer’s own pages.',
  medium: 'A verifier checked this card, but some details could not be confirmed.',
  low: 'Nobody has checked this card against the issuer yet. Confirm every detail with the issuer.',
};
