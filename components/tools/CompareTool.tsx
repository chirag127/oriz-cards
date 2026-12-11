'use client';

import { XIcon } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { LoadState } from '@/components/cards/bits';
import { CardPicker } from '@/components/cards/CardPicker';
import { AiPanel } from '@/components/tools/AiPanel';
import { Button } from '@/components/ui/button';
import { useCardIndex } from '@/lib/cards/client-data';
import { bestColumns, type CompareRow, compareRows, compareSummary, MAX_COMPARE } from '@/lib/cards/engine';
import { inr, NOT_KNOWN, pct, visits } from '@/lib/cards/format';
import { cardHref, compareHref } from '@/lib/cards/paths';
import { parseCompareIds } from '@/lib/cards/screener';

export interface PairLink {
  readonly title: string;
  readonly ids: readonly string[];
  readonly summary: string;
}

function show(row: CompareRow, v: number | string | boolean | null): string {
  if (v === null) return NOT_KNOWN;
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'string') return v;
  if (row.format === 'inr') return inr(v);
  if (row.format === 'pct') return pct(v);
  if (row.format === 'visits') return visits(v);
  return String(v);
}

export default function CompareTool({ pairs }: { readonly pairs: readonly PairLink[] }) {
  const { cards, error, loading } = useCardIndex();
  const [ids, setIds] = useState<string[]>([]);
  const [onlyDiff, setOnlyDiff] = useState(false);

  useEffect(() => {
    setIds(parseCompareIds(window.location.search));
  }, []);

  const update = (next: string[]) => {
    setIds(next);
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${next.length ? `?cards=${next.join(',')}` : ''}`,
    );
  };

  const byId = useMemo(() => new Map((cards ?? []).map((c) => [c.id, c])), [cards]);
  const picked = ids.map((id) => byId.get(id)).filter((c) => c !== undefined);
  const rows = useMemo(() => compareRows(picked), [picked]);
  const shown = onlyDiff
    ? rows.filter((r) => new Set(r.values.map((v) => JSON.stringify(v))).size > 1)
    : rows;
  const summary = picked.length >= 2 ? compareSummary(picked) : '';
  const context =
    picked.length >= 2
      ? rows.map((r) => `${r.label}: ${r.values.map((v) => show(r, v)).join(' | ')}`).join('\n')
      : '';

  return (
    <div className="space-y-4">
      <LoadState error={error} loading={loading} />
      {ids.length < MAX_COMPARE && (
        <CardPicker
          cards={cards}
          label={`Add a card (${ids.length} of ${MAX_COMPARE})`}
          exclude={ids}
          onPick={(c) => update([...ids, c.id])}
        />
      )}

      {picked.length === 0 && pairs.length > 0 && (
        <section aria-labelledby="pairs" className="space-y-2">
          <h2 id="pairs" className="text-lg font-semibold">
            Popular pairs
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {pairs.map((p) => (
              <li key={p.title} className="rounded-lg border p-3 text-sm">
                <Link
                  className="font-medium underline"
                  href={compareHref(p.ids)}
                  onClick={() => setIds([...p.ids])}
                >
                  {p.title}
                </Link>
                <p className="mt-1 text-xs text-muted-foreground">{p.summary}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {picked.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} />
              Show differences only
            </label>
            <Button variant="ghost" size="sm" onClick={() => update([])}>
              Clear all
            </Button>
          </div>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full min-w-[36rem] text-sm" data-testid="compare-table">
              <caption className="sr-only">Card comparison</caption>
              <thead>
                <tr className="border-b bg-muted/50">
                  <th scope="col" className="p-2 text-left">
                    Feature
                  </th>
                  {picked.map((c) => (
                    <th key={c.id} scope="col" className="p-2 text-left align-top">
                      <Link className="hover:underline" href={cardHref(c)}>
                        {c.name}
                      </Link>
                      <button
                        type="button"
                        className="ml-1 inline-flex align-middle text-muted-foreground hover:text-foreground"
                        aria-label={`Remove ${c.name}`}
                        onClick={() => update(ids.filter((x) => x !== c.id))}
                      >
                        <XIcon className="size-3.5" aria-hidden="true" />
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((row) => {
                  const best = bestColumns(row);
                  return (
                    <tr key={row.label} className="border-b last:border-b-0">
                      <th scope="row" className="p-2 text-left font-normal text-muted-foreground">
                        {row.label}
                      </th>
                      {row.values.map((v, i) => (
                        <td
                          key={picked[i]?.id ?? i}
                          className={best.includes(i) ? 'bg-secondary p-2 font-semibold' : 'p-2'}
                        >
                          {row.label === 'Data checked' ? (v ? 'Checked' : 'Not checked') : show(row, v)}
                          {best.includes(i) && <span className="sr-only"> (best)</span>}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {summary && (
            <p className="text-sm" data-testid="compare-summary">
              {summary}
            </p>
          )}
          {context && (
            <AiPanel
              feature="cards.compare"
              title="Explain this comparison (optional AI)"
              instruction="You explain a side-by-side comparison of Indian cards in plain English, in under 120 words."
              context={context}
              label="Explain"
            />
          )}
        </>
      )}
    </div>
  );
}
