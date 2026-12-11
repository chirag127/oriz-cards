'use client';

import { useState } from 'react';
import { NumberField, Stat } from '@/components/cards/bits';
import { CardPicker } from '@/components/cards/CardPicker';
import { AiPanel } from '@/components/tools/AiPanel';
import { useCardIndex } from '@/lib/cards/client-data';
import { rewardValue } from '@/lib/cards/engine';
import { inr, num, pct } from '@/lib/cards/format';

const REDEMPTIONS = [
  { label: 'Statement credit', value: 0.25 },
  { label: 'Vouchers', value: 0.5 },
  { label: 'Flights or hotels portal', value: 1 },
] as const;

export default function RewardsTool() {
  const { cards } = useCardIndex();
  const [spend, setSpend] = useState(50000);
  const [units, setUnits] = useState(2);
  const [perSpend, setPerSpend] = useState(100);
  const [valuePerUnit, setValuePerUnit] = useState(0.25);
  const [multiplier, setMultiplier] = useState(1);
  const [source, setSource] = useState('');

  const r = rewardValue({ spend, units, perSpend, valuePerUnit, multiplier });

  return (
    <div className="space-y-5">
      <CardPicker
        cards={cards}
        label="Prefill from a card (optional)"
        filter={(c) => c.pointValueInr !== null && c.basePct !== null}
        onPick={(c) => {
          const value = c.pointValueInr ?? 0.25;
          setValuePerUnit(value);
          // basePct = units * value / perSpend * 100, so with perSpend 100: units = basePct / value.
          setPerSpend(100);
          setUnits(value > 0 ? Math.round(((c.basePct ?? 0) / value) * 100) / 100 : 0);
          setMultiplier(1);
          setSource(c.name);
        }}
      />
      {source && (
        <p className="text-xs text-muted-foreground">
          Prefilled from {source}. Check the issuer’s current earn rate.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <NumberField id="rw-spend" label="Spend (₹)" value={spend} step={1000} onChange={setSpend} />
        <NumberField
          id="rw-units"
          label="Points earned per slab"
          value={units}
          step={0.5}
          onChange={setUnits}
        />
        <NumberField
          id="rw-per"
          label="Slab size (₹)"
          value={perSpend}
          step={50}
          min={1}
          onChange={setPerSpend}
        />
        <NumberField
          id="rw-value"
          label="Value of one point (₹)"
          value={valuePerUnit}
          step={0.05}
          onChange={setValuePerUnit}
        />
        <NumberField
          id="rw-mult"
          label="Category multiplier (1x, 5x...)"
          value={multiplier}
          step={1}
          min={1}
          onChange={setMultiplier}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Points earned" value={num(r.unitsEarned)} testId="rw-units-out" />
        <Stat label="Rupee value" value={inr(r.valueInr)} testId="rw-value-out" />
        <Stat label="Effective return" value={pct(r.returnPct)} testId="rw-return-out" />
      </div>
      <section aria-labelledby="rw-redeem" className="space-y-2">
        <h2 id="rw-redeem" className="text-lg font-semibold">
          Same points, other redemptions
        </h2>
        <ul className="grid gap-2 sm:grid-cols-3">
          {REDEMPTIONS.map((opt) => {
            const alt = rewardValue({ spend, units, perSpend, valuePerUnit: opt.value, multiplier });
            return (
              <li key={opt.label} className="rounded-lg border p-3 text-sm">
                <p className="font-medium">{opt.label}</p>
                <p className="text-muted-foreground">
                  ₹{opt.value} a point: {inr(alt.valueInr)} ({pct(alt.returnPct)})
                </p>
              </li>
            );
          })}
        </ul>
      </section>
      <AiPanel
        feature="cards.rewards"
        title="Explain this reward math (optional AI)"
        instruction="You explain a credit card reward point calculation in plain English, in under 100 words."
        context={`Spend ₹${spend}; ${units} points per ₹${perSpend}; multiplier ${multiplier}x; point value ₹${valuePerUnit}. Points earned ${r.unitsEarned}; value ₹${r.valueInr}; effective return ${r.returnPct}%.`}
        label="Explain"
      />
    </div>
  );
}
