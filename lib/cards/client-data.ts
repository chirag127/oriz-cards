'use client';

// Client-side fetch + in-memory cache for /cards/data/index.json and per-issuer full CardDoc files.
import { useEffect, useState } from 'react';
import { BASE_PATH } from '@/lib/site';
import type { CardDoc, CardIndexFile, IndexCard } from './types.ts';

let indexPromise: Promise<readonly IndexCard[]> | null = null;
const issuerCache = new Map<string, Promise<readonly CardDoc[]>>();

export function fetchCardIndex(): Promise<readonly IndexCard[]> {
  if (!indexPromise) {
    indexPromise = fetch(`${BASE_PATH}/data/index.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`Could not load card index (HTTP ${res.status})`);
        return res.json() as Promise<CardIndexFile>;
      })
      .then((data) => data.cards)
      .catch((err: unknown) => {
        indexPromise = null;
        throw err;
      });
  }
  return indexPromise;
}

export function fetchIssuerCards(issuerId: string): Promise<readonly CardDoc[]> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(issuerId)) {
    return Promise.reject(new Error('Invalid issuer id'));
  }
  const existing = issuerCache.get(issuerId);
  if (existing) return existing;
  const req = fetch(`${BASE_PATH}/data/cards/${issuerId}.json`)
    .then((res) => {
      if (!res.ok) throw new Error(`Could not load issuer cards (HTTP ${res.status})`);
      return res.json() as Promise<CardDoc[]>;
    })
    .catch((err: unknown) => {
      issuerCache.delete(issuerId);
      throw err;
    });
  issuerCache.set(issuerId, req);
  return req;
}

export function useCardIndex(): {
  readonly cards: readonly IndexCard[] | null;
  readonly error: string | null;
  readonly loading: boolean;
} {
  const [cards, setCards] = useState<readonly IndexCard[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchCardIndex()
      .then((data) => {
        if (active) setCards(data);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      active = false;
    };
  }, []);

  return { cards, error, loading: cards === null && error === null };
}
