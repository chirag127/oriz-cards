'use client';

import { useState } from 'react';
import { NumberField, Stat } from '@/components/cards/bits';
import { CardPicker } from '@/components/cards/CardPicker';
import { useCardIndex } from '@/lib/cards/client-data';
import { forexCost } from '@/lib/cards/engine';
import { inr, pct } from '@/lib/cards/format';

export default function ForexTool() {
  const { cards } = useCardIndex();
  const [amount, setAmount] = useState(1000);
  const [rate, setRate] = useState(85);
  const [markup, setMarkup] = useState(3.5);
  const [source, setSource] = useState('');

  const r = forexCost(amount, rate, markup);
  const zero = forexCost(amount, rate, 0);
  const standard = forexCost(amount, rate, 3.5);

  return (
    <div className="space-y-5">
      <CardPicker
        cards={cards}
        label="Load a card’s markup (optional)"
        filter={(c) => c.forexPct !== null}
        onPick={(c) => {
          setMarkup(c.forexPct ?? 0);
          setSource(`${c.name}: ${pct(c.forexPct)}`);
        }}
      />
      {source && <p className="text-xs text-muted-foreground">Loaded {source}.</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        <NumberField id="fx-amount" label="Foreign amount" value={amount} step={50} onChange={setAmount} />
        <NumberField
          id="fx-rate"
          label="Exchange rate (₹ per unit)"
          value={rate}
          step={0.1}
          onChange={setRate}
        />
        <NumberField
          id="fx-markup"
          label="Forex markup (%)"
          value={markup}
          step={0.25}
          onChange={setMarkup}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Base amount" value={inr(r.baseInr)} />
        <Stat label="Markup" value={inr(r.markupInr)} testId="fx-markup-out" />
        <Stat label="18% GST on markup" value={inr(r.gstInr)} testId="fx-gst-out" />
        <Stat label="Total cost" value={inr(r.totalInr)} testId="fx-total-out" />
      </div>
      <p className="text-sm">
        Real extra cost: {pct(r.extraPct)}. A zero-markup card would cost {inr(zero.totalInr)} (save{' '}
        {inr(r.totalInr - zero.totalInr)}); a standard 3.5% card costs {inr(standard.totalInr)}.
      </p>
      <p className="text-xs text-muted-foreground">
        Pay in the local currency when a terminal offers rupees. Dynamic currency conversion usually adds a
        worse rate.
      </p>
    </div>
  );
}
