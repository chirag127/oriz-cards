'use client';

import { useState } from 'react';
import { NumberField, Stat } from '@/components/cards/bits';
import { CardPicker } from '@/components/cards/CardPicker';
import { useCardIndex } from '@/lib/cards/client-data';
import { feeWaiver } from '@/lib/cards/engine';
import { inr, pct } from '@/lib/cards/format';

export default function FeeWaiverTool() {
  const { cards } = useCardIndex();
  const [annualFee, setAnnualFee] = useState(2500);
  const [waiverSpend, setWaiverSpend] = useState(300000);
  const [spent, setSpent] = useState(120000);
  const [monthsLeft, setMonthsLeft] = useState(5);
  const [source, setSource] = useState('');

  const r = feeWaiver({ annualFee, waiverSpend, spentSoFar: spent, monthsLeft });
  const worth = r.met
    ? `You have met the target. The ${inr(r.feeWithGst)} fee (with GST) should be waived at renewal.`
    : `Spend ${inr(r.perMonthNeeded)} a month for ${monthsLeft} months to save ${inr(r.feeWithGst)} (fee plus 18% GST). Only chase it if that spend would happen anyway.`;

  return (
    <div className="space-y-5">
      <CardPicker
        cards={cards}
        label="Prefill from a card (optional)"
        filter={(c) => c.waiverSpendInr !== null && (c.annualInr ?? 0) > 0}
        onPick={(c) => {
          setAnnualFee(c.annualInr ?? 0);
          setWaiverSpend(c.waiverSpendInr ?? 0);
          setSource(c.name);
        }}
      />
      {source && <p className="text-xs text-muted-foreground">Prefilled from {source}.</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <NumberField
          id="fw-fee"
          label="Annual fee (₹, before GST)"
          value={annualFee}
          step={100}
          onChange={setAnnualFee}
        />
        <NumberField
          id="fw-target"
          label="Waiver spend in a card year (₹)"
          value={waiverSpend}
          step={10000}
          onChange={setWaiverSpend}
        />
        <NumberField
          id="fw-spent"
          label="Spent so far this card year (₹)"
          value={spent}
          step={5000}
          onChange={setSpent}
        />
        <NumberField
          id="fw-months"
          label="Months left before renewal"
          value={monthsLeft}
          min={0}
          onChange={setMonthsLeft}
        />
      </div>
      <div
        className="h-3 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Progress to fee waiver"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(r.progressPct)}
      >
        <div className="h-full bg-primary transition-[width]" style={{ width: `${r.progressPct}%` }} />
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Progress" value={pct(r.progressPct)} testId="fw-progress" />
        <Stat label="Still to spend" value={inr(r.remaining)} testId="fw-remaining" />
        <Stat label="Needed a month" value={inr(r.perMonthNeeded)} testId="fw-monthly" />
        <Stat label="Fee saved with GST" value={inr(r.feeWithGst)} />
      </div>
      <p className="text-sm" data-testid="fw-advice">
        {worth}
      </p>
    </div>
  );
}
