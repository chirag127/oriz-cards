'use client';

import {
  type AiFeature,
  type AiSettingsStore,
  createAiSettingsStore,
  createSettingsClient,
} from '@chirag127/ai-settings';
import type { AiClient } from '@chirag127/oz-ai';

/**
 * Every optional AI helper in Oriz Cards, with its privacy floor. Helpers that see the user's own money
 * numbers (spend, balance) skip services that may log prompts (`no-log`); the statement helper sees bank
 * statement lines and stays on the device (`local`). The comparison only uses public card data.
 */
export const AI_FEATURES = [
  { id: 'cards.compare', label: 'Explain a card comparison' },
  { id: 'cards.pick', label: 'Explain best-card results for your spend', floor: 'no-log' },
  { id: 'cards.rewards', label: 'Explain reward math for your spend', floor: 'no-log' },
  { id: 'cards.interest', label: 'Explain the cost of your card balance', floor: 'no-log' },
  { id: 'cards.statement', label: 'Suggest categories for statement lines', floor: 'local' },
] as const satisfies readonly AiFeature[];

export type AiFeatureId = (typeof AI_FEATURES)[number]['id'];

export function aiFeature(id: AiFeatureId): AiFeature {
  const feature = AI_FEATURES.find((f) => f.id === id);
  if (!feature) throw new Error(`Unknown AI feature ${id}`);
  return feature;
}

let cachedStore: AiSettingsStore | null = null;
let cachedClient: (AiClient & { dispose(): void }) | null = null;

/** Shared browser singleton for @chirag127/ai-settings store, synced with localStorage. */
export function getAiSettingsStore(): AiSettingsStore {
  if (!cachedStore) {
    cachedStore = createAiSettingsStore();
  }
  return cachedStore;
}

/** Shared browser singleton for @chirag127/oz-ai client backed by the settings store (default chain). */
export function getAiClient(): AiClient {
  if (!cachedClient) {
    cachedClient = createSettingsClient(getAiSettingsStore());
  }
  return cachedClient;
}
