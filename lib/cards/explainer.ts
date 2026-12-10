// Deterministic fee and reward explainers for a card. Built from the card record alone (no AI).
import { CATEGORY_LABEL, forexCost } from './engine.ts';
import { inr, pct, visits, withGst } from './format.ts';
import type { CardDoc } from './types.ts';

export interface CardExplainer {
  readonly fees: string;
  readonly rewards: string;
  readonly travel: string;
  readonly watchOut: string;
}

/** Plain-English fee, reward, travel and watch-out paragraphs for one card. */
export function explainCard(card: CardDoc): CardExplainer {
  const f = card.fees;
  const feeParts: string[] = [];
  if (f.joiningInr === 0 && f.annualInr === 0) {
    feeParts.push(`${card.name} has no joining fee and no annual fee in our record.`);
  } else {
    if (f.joiningInr !== null) {
      feeParts.push(
        f.joiningInr === 0
          ? 'The joining fee is ₹0.'
          : `The joining fee is ${inr(f.joiningInr)} before GST (${inr(withGst(f.joiningInr))} with 18% GST).`,
      );
    }
    if (f.annualInr !== null) {
      feeParts.push(
        f.annualInr === 0
          ? 'The annual fee is ₹0.'
          : `The annual fee is ${inr(f.annualInr)} before GST (${inr(withGst(f.annualInr))} with 18% GST).`,
      );
    }
  }
  if (f.waiverSpendInr !== null && f.annualInr && f.annualInr > 0) {
    feeParts.push(
      `Spend ${inr(f.waiverSpendInr)} in a card year (about ${inr(f.waiverSpendInr / 12)} a month) to waive the annual fee.`,
    );
  } else if (f.waiverText) {
    feeParts.push(`Fee waiver note: ${f.waiverText}`);
  }
  if (feeParts.length === 0) {
    feeParts.push(
      'Joining and annual fees are not recorded for this card yet. Check the issuer’s fee schedule.',
    );
  }

  const r = card.rewards;
  const rewardParts: string[] = [];
  if (r.basePct !== null) {
    rewardParts.push(
      `The base return is about ${pct(r.basePct)} (${r.currency ?? 'rewards'}), or roughly ${inr(r.basePct * 100)} back on ₹10,000 of regular spend.`,
    );
  } else if (r.baseText) {
    rewardParts.push(`Base earn rate: ${r.baseText}`);
  } else {
    rewardParts.push('No base reward rate is recorded for this card.');
  }
  const topRates = r.rates.filter((x) => x.pct !== null).sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0));
  if (topRates.length > 0) {
    const bits = topRates
      .slice(0, 3)
      .map((x) => `${pct(x.pct)} on ${CATEGORY_LABEL[x.category].toLowerCase()}`);
    rewardParts.push(`Higher earn rates recorded: ${bits.join(', ')}.`);
  }
  if (r.pointValueInr !== null) {
    rewardParts.push(`Each reward unit is valued around ₹${r.pointValueInr}.`);
  }
  if (r.expiry) {
    rewardParts.push(`Points expiry: ${r.expiry}.`);
  }

  const travelParts: string[] = [];
  if (card.lounge.domestic !== null || card.lounge.international !== null || card.lounge.railway !== null) {
    travelParts.push(
      `Lounge access: domestic ${visits(card.lounge.domestic).toLowerCase()}, international ${visits(card.lounge.international).toLowerCase()}${card.lounge.railway !== null ? `, railway ${visits(card.lounge.railway).toLowerCase()}` : ''}.`,
    );
  }
  if (f.forexPct !== null) {
    const sample = forexCost(100_000, 1, f.forexPct);
    travelParts.push(
      `Foreign currency markup is ${pct(f.forexPct)} plus 18% GST on the markup — about ${inr(sample.markupInr + sample.gstInr)} extra on ₹1,00,000 of foreign spend.`,
    );
  }
  if (travelParts.length === 0) {
    travelParts.push('No lounge access or foreign currency markup is recorded for this card.');
  }

  const watchParts: string[] = [];
  if (card.interest.monthlyPct !== null) {
    watchParts.push(
      `Revolving credit costs ${pct(card.interest.monthlyPct)} a month (${pct(card.interest.annualPct ?? card.interest.monthlyPct * 12)} a year) plus 18% GST on interest. Pay the full bill every month to avoid finance charges.`,
    );
  }
  if (card.status === 'discontinued' || card.status === 'closed-to-new') {
    watchParts.push(`Status: ${card.status.replaceAll('-', ' ')}. New applications may not be accepted.`);
  }
  if (card.confidence === 'low') {
    watchParts.push(
      'This record has not been verified against the issuer’s current fee schedule. Check the bank’s MITC or KFS before applying.',
    );
  } else if (card.lastVerified) {
    watchParts.push(
      `Last checked on ${card.lastVerified}. Issuers change fees and caps with 30 days’ notice, so confirm current terms with ${card.issuerName}.`,
    );
  }
  if (watchParts.length === 0) {
    watchParts.push('Always confirm the latest Key Fact Statement (KFS) and MITC on the issuer’s website.');
  }

  return {
    fees: feeParts.join(' '),
    rewards: rewardParts.join(' '),
    travel: travelParts.join(' '),
    watchOut: watchParts.join(' '),
  };
}
