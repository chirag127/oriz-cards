import type { CardType, Confidence } from './types.ts';

/**
 * Cards with a pre-rendered SEO page at /c/<id>/: every checked card and every credit card.
 * Other cards render client-side at /card/?id=<id>&issuer=<issuer> from the per-issuer JSON.
 */
export function hasStaticPage(card: { readonly type: CardType; readonly confidence: Confidence }): boolean {
  return card.confidence !== 'low' || card.type === 'credit';
}

export function cardHref(card: {
  readonly id: string;
  readonly issuerId: string;
  readonly type: CardType;
  readonly confidence: Confidence;
}): string {
  return hasStaticPage(card)
    ? `/c/${card.id}/`
    : `/card/?id=${encodeURIComponent(card.id)}&issuer=${encodeURIComponent(card.issuerId)}`;
}

export function issuerHref(issuerId: string): string {
  return `/issuers/${issuerId}/`;
}

export function compareHref(ids: readonly string[]): string {
  return ids.length > 0 ? `/compare/?cards=${ids.map(encodeURIComponent).join(',')}` : '/compare/';
}
