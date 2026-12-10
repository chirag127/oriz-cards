'use client';

import { SearchIcon } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Input, Label } from '@/components/ui/fields';
import { Badge } from '@/components/ui/primitives';
import type { IndexCard } from '@/lib/cards/types';

interface CardPickerProps {
  readonly cards: readonly IndexCard[] | null;
  readonly label: string;
  readonly onPick: (card: IndexCard) => void;
  /** Only offer cards that pass this test (for example cards with a recorded forex markup). */
  readonly filter?: (card: IndexCard) => boolean;
  readonly exclude?: readonly string[];
  readonly placeholder?: string;
}

/** Search box that lists up to 8 matching cards from the index. */
export function CardPicker({ cards, label, onPick, filter, exclude = [], placeholder }: CardPickerProps) {
  const id = useId();
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!cards || words.length === 0) return [];
    return cards
      .filter((c) => !exclude.includes(c.id) && (!filter || filter(c)))
      .filter((c) => {
        const hay = `${c.name} ${c.issuerName}`.toLowerCase();
        return words.every((w) => hay.includes(w));
      })
      .slice(0, 8);
  }, [cards, query, filter, exclude]);

  return (
    <div className="space-y-1.5">
      <Label htmlFor={`${id}-q`}>{label}</Label>
      <div className="relative">
        <SearchIcon
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          id={`${id}-q`}
          type="search"
          className="pl-9"
          value={query}
          placeholder={cards ? (placeholder ?? 'Type a bank or card name') : 'Loading cards…'}
          disabled={!cards}
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
        />
      </div>
      {matches.length > 0 && (
        <ul className="divide-y rounded-md border" aria-label={`${label} results`}>
          {matches.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
                onClick={() => {
                  onPick(c);
                  setQuery('');
                }}
              >
                <span>
                  <span className="font-medium">{c.name}</span>
                  <span className="block text-xs text-muted-foreground">{c.issuerName}</span>
                </span>
                {c.confidence === 'low' && <Badge variant="outline">Not checked</Badge>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
