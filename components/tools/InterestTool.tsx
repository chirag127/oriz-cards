'use client';

import { useState } from 'react';
import { NumberField, Stat } from '@/components/cards/bits';
import { AiPanel } from '@/components/tools/AiPanel';
import { payoff } from '@/lib/cards/engine';
import { inr } from '@/lib/cards/format';

function months(n: number, never: boolean): string {
  if (never) return 'Never (payment too small)';
  const y = Math.floor(n / 12);
  const m = n % 12;
  return y > 0 ? `${y} yr ${m} mo` : `${m} mo`;
}

export default function InterestTool() {
  const [balance, setBalance] = useState(100000);
  const [rate, setRate] = useState(3.75);
  const [minPct, setMinPct] = useState(5);
  const [floor, setFloor] = useState(200);
  const [fixed, setFixed] = useState(10000);

  const min = payoff({ balance, monthlyRatePct: rate, minDuePct: minPct, minDueFloor: floor });
  const better = payoff({
    balance,
    monthlyRatePct: rate,
    minDuePct: minPct,
    minDueFloor: floor,
    fixedPayment: fixed,
  });
  const saved = Math.max(0, min.totalInterest + min.totalGst - (better.totalInterest + better.totalGst));

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <NumberField
          id="in-balance"
          label="Unpaid balance (₹)"
          value={balance}
          step={5000}
          onChange={setBalance}
        />
        <NumberField id="in-rate" label="Interest a month (%)" value={rate} step={0.05} onChange={setRate} />
        <NumberField
          id="in-min"
          label="Minimum due (% of balance)"
          value={minPct}
          step={0.5}
          onChange={setMinPct}
        />
        <NumberField
          id="in-floor"
          label="Minimum due floor (₹)"
          value={floor}
          step={50}
          onChange={setFloor}
        />
        <NumberField
          id="in-fixed"
          label="Your fixed payment (₹)"
          value={fixed}
          step={1000}
          onChange={setFixed}
        />
      </div>
      <section aria-labelledby="in-min-h" className="space-y-2">
        <h2 id="in-min-h" className="text-lg font-semibold">
          Paying only the minimum due
        </h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Time to clear" value={months(min.months, min.neverEnds)} testId="in-min-months" />
          <Stat label="Interest" value={inr(min.totalInterest)} testId="in-min-interest" />
          <Stat label="GST on interest" value={inr(min.totalGst)} />
          <Stat label="Total paid" value={inr(min.totalPaid)} />
        </div>
      </section>
      <section aria-labelledby="in-fixed-h" className="space-y-2">
        <h2 id="in-fixed-h" className="text-lg font-semibold">
          Paying {inr(fixed)} a month
        </h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat
            label="Time to clear"
            value={months(better.months, better.neverEnds)}
            testId="in-fixed-months"
          />
          <Stat label="Interest" value={inr(better.totalInterest)} />
          <Stat label="GST on interest" value={inr(better.totalGst)} />
          <Stat label="You save" value={inr(saved)} testId="in-saved" />
        </div>
      </section>
      <AiPanel
        feature="cards.interest"
        title="Explain this payoff (optional AI)"
        instruction="You explain the cost of revolving an Indian credit card balance in plain English, in under 100 words."
        context={`Balance ₹${balance}, interest ${rate}% a month plus 18% GST. Minimum due only: ${months(min.months, min.neverEnds)}, interest ₹${min.totalInterest}, GST ₹${min.totalGst}. Fixed ₹${fixed} a month: ${months(better.months, better.neverEnds)}, interest ₹${better.totalInterest}, saves ₹${saved}.`}
        label="Explain"
      />
    </div>
  );
}
