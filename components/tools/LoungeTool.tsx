'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ConfidenceBadge, LoadState, NumberField } from '@/components/cards/bits';
import { Label } from '@/components/ui/fields';
import { NativeSelect } from '@/components/ui/primitives';
import { useCardIndex } from '@/lib/cards/client-data';
import { loungeCards } from '@/lib/cards/engine';
import { inr, TYPE_LABEL, visits } from '@/lib/cards/format';
import { cardHref } from '@/lib/cards/paths';
import { CARD_TYPES, type CardType } from '@/lib/cards/types';

export default function LoungeTool() {
  const { cards, error, loading } = useCardIndex();
  const [minDomestic, setMinDomestic] = useState(4);
  const [minInternational, setMinInternational] = useState(0);
  const [railway, setRailway] = useState(false);
  const [maxFee, setMaxFee] = useState<number | null>(null);
  const [includeUnchecked, setIncludeUnchecked] = useState(true);
  const [type, setType] = useState<CardType | 'any'>('credit');
  const [limit, setLimit] = useState(30);

  const list = useMemo(
    () =>
      cards
        ? loungeCards(cards, {
            minDomestic,
            minInternational,
            railway,
            maxAnnualFee: maxFee,
            includeUnchecked,
            types: type === 'any' ? [] : [type],
          })
        : [],
    [cards, minDomestic, minInternational, railway, maxFee, includeUnchecked, type],
  );

  return (
    <div className="space-y-4">
      <LoadState error={error} loading={loading} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <NumberField
          id="lounge-dom"
          label="Minimum domestic visits a year"
          value={minDomestic}
          onChange={setMinDomestic}
        />
        <NumberField
          id="lounge-intl"
          label="Minimum international visits a year"
          value={minInternational}
          onChange={setMinInternational}
        />
        <NumberField
          id="lounge-fee"
          label="Maximum annual fee (₹, 0 = no limit)"
          value={maxFee ?? 0}
          step={500}
          onChange={(n) => setMaxFee(n > 0 ? n : null)}
        />
        <div className="space-y-1.5">
          <Label htmlFor="lounge-type">Card type</Label>
          <NativeSelect
            id="lounge-type"
            className="w-full"
            value={type}
            onChange={(e) => setType(e.target.value as CardType | 'any')}
          >
            <option value="any">All types</option>
            {CARD_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={railway} onChange={(e) => setRailway(e.target.checked)} />
          Railway lounge needed
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={includeUnchecked}
            onChange={(e) => setIncludeUnchecked(e.target.checked)}
          />
          Include cards not checked yet
        </label>
      </div>
      <p className="text-sm text-muted-foreground" data-testid="lounge-count" aria-live="polite">
        {list.length} cards match.
      </p>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[36rem] text-sm">
          <caption className="sr-only">Cards with lounge access</caption>
          <thead>
            <tr className="border-b bg-muted/50 text-left">
              <th scope="col" className="p-2">
                Card
              </th>
              <th scope="col" className="p-2">
                Domestic
              </th>
              <th scope="col" className="p-2">
                International
              </th>
              <th scope="col" className="p-2">
                Railway
              </th>
              <th scope="col" className="p-2">
                Annual fee
              </th>
            </tr>
          </thead>
          <tbody>
            {list.slice(0, limit).map((c) => (
              <tr key={c.id} className="border-b last:border-b-0">
                <td className="p-2">
                  <Link className="font-medium hover:underline" href={cardHref(c)}>
                    {c.name}
                  </Link>
                  <span className="block text-xs text-muted-foreground">{c.issuerName}</span>
                  {c.confidence === 'low' && <ConfidenceBadge confidence={c.confidence} />}
                </td>
                <td className="p-2">{visits(c.loungeDomestic)}</td>
                <td className="p-2">{visits(c.loungeInternational)}</td>
                <td className="p-2">{visits(c.loungeRailway)}</td>
                <td className="p-2">{inr(c.annualInr)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length > limit && (
        <button
          type="button"
          className="text-sm font-medium underline"
          onClick={() => setLimit((n) => n + 30)}
        >
          Show more
        </button>
      )}
    </div>
  );
}
