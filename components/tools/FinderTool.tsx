'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ConfidenceBadge, LoadState } from '@/components/cards/bits';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/fields';
import { NativeSelect } from '@/components/ui/primitives';
import { useCardIndex } from '@/lib/cards/client-data';
import { MAX_COMPARE } from '@/lib/cards/engine';
import { inr, pct, TYPE_LABEL, visits } from '@/lib/cards/format';
import { cardHref, compareHref } from '@/lib/cards/paths';
import {
  DEFAULT_SCREENER,
  type FeeBand,
  filterCards,
  type LoungeMode,
  type ScreenerFilters,
  type SortKey,
} from '@/lib/cards/screener';
import { CARD_TYPES, type CardType } from '@/lib/cards/types';

const PAGE = 30;

export default function FinderTool() {
  const { cards, error, loading } = useCardIndex();
  const [f, setF] = useState<ScreenerFilters>(DEFAULT_SCREENER);
  const [limit, setLimit] = useState(PAGE);
  const [picked, setPicked] = useState<string[]>([]);
  const set = <K extends keyof ScreenerFilters>(key: K, value: ScreenerFilters[K]) => {
    setF((prev) => ({ ...prev, [key]: value }));
    setLimit(PAGE);
  };

  const issuers = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of cards ?? []) map.set(c.issuerId, c.issuerName);
    return [...map].sort((a, b) => a[1].localeCompare(b[1], 'en'));
  }, [cards]);
  const networks = useMemo(() => [...new Set((cards ?? []).flatMap((c) => c.networks))].sort(), [cards]);
  const results = useMemo(() => (cards ? filterCards(cards, f) : []), [cards, f]);

  const toggle = (id: string) =>
    setPicked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < MAX_COMPARE ? [...prev, id] : prev,
    );

  return (
    <div className="space-y-4">
      <LoadState error={error} loading={loading} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="finder-q">Search cards</Label>
          <Input
            id="finder-q"
            type="search"
            value={f.q}
            placeholder="Bank, card name, network or reward type"
            onChange={(e) => set('q', e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="finder-type">Card type</Label>
          <NativeSelect
            id="finder-type"
            className="w-full"
            value={f.type}
            onChange={(e) => set('type', e.target.value as CardType | 'any')}
          >
            <option value="any">All types</option>
            {CARD_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="finder-issuer">Issuer</Label>
          <NativeSelect
            id="finder-issuer"
            className="w-full"
            value={f.issuer}
            onChange={(e) => set('issuer', e.target.value)}
          >
            <option value="any">All issuers</option>
            {issuers.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="finder-network">Network</Label>
          <NativeSelect
            id="finder-network"
            className="w-full"
            value={f.network}
            onChange={(e) => set('network', e.target.value)}
          >
            <option value="any">All networks</option>
            {networks.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="finder-fee">Annual fee</Label>
          <NativeSelect
            id="finder-fee"
            className="w-full"
            value={f.fee}
            onChange={(e) => set('fee', e.target.value as FeeBand)}
          >
            <option value="any">Any fee</option>
            <option value="free">₹0 (lifetime free)</option>
            <option value="500">Up to ₹500</option>
            <option value="1500">Up to ₹1,500</option>
            <option value="5000">Up to ₹5,000</option>
            <option value="waivable">Free or waivable</option>
          </NativeSelect>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="finder-lounge">Lounge access</Label>
          <NativeSelect
            id="finder-lounge"
            className="w-full"
            value={f.lounge}
            onChange={(e) => set('lounge', e.target.value as LoungeMode)}
          >
            <option value="any">Any</option>
            <option value="domestic">Domestic</option>
            <option value="international">International</option>
            <option value="both">Both</option>
          </NativeSelect>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="finder-sort">Sort by</Label>
          <NativeSelect
            id="finder-sort"
            className="w-full"
            value={f.sort}
            onChange={(e) => set('sort', e.target.value as SortKey)}
          >
            <option value="name">Name</option>
            <option value="annual">Lowest annual fee</option>
            <option value="joining">Lowest joining fee</option>
            <option value="forex">Lowest forex markup</option>
            <option value="lounge">Most lounge visits</option>
            <option value="reward">Highest base reward</option>
          </NativeSelect>
        </div>
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={f.upiOnly} onChange={(e) => set('upiOnly', e.target.checked)} />
          RuPay on UPI only
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={f.checkedOnly}
            onChange={(e) => set('checkedOnly', e.target.checked)}
          />
          Checked cards only
        </label>
      </div>

      {cards && (
        <p className="text-sm text-muted-foreground" data-testid="finder-count" aria-live="polite">
          {results.length.toLocaleString('en-IN')} of {cards.length.toLocaleString('en-IN')} cards match.
        </p>
      )}
      {picked.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/50 p-3 text-sm">
          <span>
            {picked.length} selected to compare (up to {MAX_COMPARE}).
          </span>
          <Link className="font-medium underline" href={compareHref(picked)}>
            Compare now
          </Link>
          <Button variant="ghost" size="sm" onClick={() => setPicked([])}>
            Clear
          </Button>
        </div>
      )}

      <ul className="grid gap-3 md:grid-cols-2" aria-label="Matching cards">
        {results.slice(0, limit).map((c) => (
          <li key={c.id} className="flex flex-col gap-2 rounded-lg border p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <Link className="font-semibold hover:underline" href={cardHref(c)}>
                  {c.name}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {c.issuerName} · {TYPE_LABEL[c.type]}
                  {c.networks.length > 0 && ` · ${c.networks.join(', ')}`}
                </p>
              </div>
              <ConfidenceBadge confidence={c.confidence} />
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
              <div>
                <dt className="text-muted-foreground">Annual fee</dt>
                <dd className="font-medium">{inr(c.annualInr)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Forex</dt>
                <dd className="font-medium">{pct(c.forexPct)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Base reward</dt>
                <dd className="font-medium">{pct(c.basePct)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Lounge (dom.)</dt>
                <dd className="font-medium">{visits(c.loungeDomestic)}</dd>
              </div>
            </dl>
            <label className="inline-flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={picked.includes(c.id)}
                disabled={!picked.includes(c.id) && picked.length >= MAX_COMPARE}
                onChange={() => toggle(c.id)}
              />
              Add to compare
            </label>
          </li>
        ))}
      </ul>
      {results.length > limit && (
        <Button variant="outline" onClick={() => setLimit((n) => n + PAGE)}>
          Show {Math.min(PAGE, results.length - limit)} more
        </Button>
      )}
    </div>
  );
}
