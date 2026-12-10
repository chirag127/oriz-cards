'use client';

import { useEffect, useState } from 'react';
import { CardDetail } from '@/components/cards/CardDetail';
import { Alert } from '@/components/ui/primitives';
import { fetchIssuerCards } from '@/lib/cards/client-data';
import type { CardDoc } from '@/lib/cards/types';

/** Client page for cards without a pre-rendered page: /card/?id=<id>&issuer=<issuer>. */
export default function CardView() {
  const [card, setCard] = useState<CardDoc | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const id = q.get('id') ?? '';
    const issuer = q.get('issuer') ?? '';
    if (!id || !issuer) {
      setError('Pick a card from the screener to see its details.');
      return;
    }
    fetchIssuerCards(issuer)
      .then((list) => {
        const found = list.find((c) => c.id === id);
        if (found) {
          setCard(found);
          document.title = `${found.name} fees and rewards | Oriz Cards`;
        } else setError('This card was not found.');
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  if (card) return <CardDetail card={card} />;
  return (
    <div className="space-y-3">
      <h1 className="text-3xl font-bold tracking-tight">Card details</h1>
      {error ? <Alert>{error}</Alert> : <p className="text-sm text-muted-foreground">Loading card…</p>}
    </div>
  );
}
