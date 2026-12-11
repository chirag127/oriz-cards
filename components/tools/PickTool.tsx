'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ConfidenceBadge, LoadState, NumberField } from '@/components/cards/bits';
import { AiPanel } from '@/components/tools/AiPanel';
import { useCardIndex } from '@/lib/cards/client-data';
import { CATEGORY_LABEL, rankCards, type SpendProfile, whyText } from '@/lib/cards/engine';
import { inr } from '@/lib/cards/format';
import { cardHref, compareHref } from '@/lib/cards/paths';
import { SPEND_CATEGORIES } from '@/lib/cards/types';

const DEFAULT_SPEND: SpendProfile = {
  online: 8000,
  dining: 4000,
  groceries: 6000,
  travel: 3000,
  fuel: 3000,
  utilities: 3000,
  entertainment: 1000,
  other: 5000,
};

export default function PickTool() {
  const { cards, error, loading } = useCardIndex();
  const [spend, setSpend] = useState<SpendProfile>(DEFAULT_SPEND);
  const [maxFee, setMaxFee] = useState(5000);
  const [includeUnchecked, setIncludeUnchecked] = useState(true);
  const [openOnly, setOpenOnly] = useState(true);
  const [visitsUsed, setVisitsUsed] = useState(0);
  const [visitValue, setVisitValue] = useState(1000);

  // The statement tool hands over its monthly totals in the query string (?online=8000&dining=...).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const next: SpendProfile = {};
    let found = false;
    for (const cat of SPEND_CATEGORIES) {
      const n = Number.parseFloat(q.get(cat) ?? '');
      if (Number.isFinite(n) && n >= 0) {
        next[cat] = n;
        found = true;
      }
    }
    if (found) setSpend(next);
  }, []);

  const result = useMemo(
    () =>
      cards
        ? rankCards(
            cards,
            spend,
            { types: ['credit'], maxAnnualFee: maxFee, includeUnchecked, openOnly },
            { loungeVisitsUsed: visitsUsed, loungeVisitValue: visitValue },
          )
        : null,
    [cards, spend, maxFee, includeUnchecked, openOnly, visitsUsed, visitValue],
  );
  const top = result?.ranked.slice(0, 10) ?? [];
  const monthlyTotal = SPEND_CATEGORIES.reduce((s, c) => s + (spend[c] ?? 0), 0);

  return (
    <div className="space-y-6">
      <LoadState error={error} loading={loading} />
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold">Your monthly spend (₹)</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SPEND_CATEGORIES.map((cat) => (
            <NumberField
              key={cat}
              id={`spend-${cat}`}
              label={CATEGORY_LABEL[cat]}
              value={spend[cat] ?? 0}
              step={500}
              onChange={(n) => setSpend((prev) => ({ ...prev, [cat]: n }))}
            />
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Total {inr(monthlyTotal)} a month, {inr(monthlyTotal * 12)} a year.
        </p>
      </fieldset>
      <fieldset className="grid gap-3 sm:grid-cols-3">
        <legend className="mb-2 text-sm font-semibold">Filters</legend>
        <NumberField
          id="pick-maxfee"
          label="Maximum annual fee (₹, before GST)"
          value={maxFee}
          step={500}
          onChange={setMaxFee}
        />
        <NumberField
          id="pick-visits"
          label="Domestic lounge visits you use a year"
          value={visitsUsed}
          onChange={setVisitsUsed}
        />
        <NumberField
          id="pick-visit-value"
          label="Value of one lounge visit (₹)"
          value={visitValue}
          step={100}
          onChange={setVisitValue}
        />
      </fieldset>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={includeUnchecked}
            onChange={(e) => setIncludeUnchecked(e.target.checked)}
          />
          Include cards not checked yet
        </label>
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} />
          Hide discontinued cards
        </label>
      </div>

      {result && (
        <section aria-labelledby="pick-results" className="space-y-3">
          <h2 id="pick-results" className="text-xl font-semibold">
            Top cards for this spend
          </h2>
          <p className="text-sm text-muted-foreground" data-testid="pick-meta">
            Ranked {result.ranked.length} credit cards; {result.noRewardData} more matched the filters but
            have no recorded reward rate, so they are left out instead of guessed. Category rates apply to the
            whole category; monthly caps and partner-only conditions are not applied, so check the card page.
          </p>
          <ol className="space-y-3" data-testid="pick-list">
            {top.map((v, i) => (
              <li key={v.card.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="font-semibold">
                    {i + 1}.{' '}
                    <Link className="hover:underline" href={cardHref(v.card)}>
                      {v.card.name}
                    </Link>
                    <span className="block text-xs font-normal text-muted-foreground">
                      {v.card.issuerName}
                    </span>
                  </p>
                  <div className="text-right">
                    <p className="text-lg font-semibold">{inr(v.net)}</p>
                    <p className="text-xs text-muted-foreground">net a year</p>
                  </div>
                </div>
                <p className="mt-2 text-sm">{whyText(v)}</p>
                <div className="mt-2">
                  <ConfidenceBadge confidence={v.card.confidence} />
                </div>
              </li>
            ))}
          </ol>
          {top.length >= 2 && (
            <Link
              className="text-sm font-medium underline"
              href={compareHref(top.slice(0, 4).map((v) => v.card.id))}
            >
              Compare the top 4
            </Link>
          )}
          {top.length > 0 && (
            <AiPanel
              feature="cards.pick"
              title="Explain these results (optional AI)"
              instruction="You explain why the computed net yearly values differ between these Indian credit cards, in under 120 words."
              context={top
                .slice(0, 5)
                .map((v) => whyText(v))
                .join('\n')}
              label="Explain"
            />
          )}
        </section>
      )}
    </div>
  );
}
