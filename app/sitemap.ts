import type { MetadataRoute } from 'next';
import { getIssuers, loadAllCards } from '@/lib/cards/loader';
import { issuerHref } from '@/lib/cards/paths';
import { CARD_TOOLS, toolHref } from '@/lib/cards/registry';
import { absoluteUrl } from '@/lib/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const paths = [
    '/',
    ...CARD_TOOLS.map((t) => toolHref(t.slug)),
    '/issuers/',
    ...getIssuers().map((i) => issuerHref(i.id)),
    // Only checked cards are indexable; unchecked card pages carry noindex.
    ...loadAllCards()
      .filter((c) => c.confidence !== 'low')
      .map((c) => `/c/${c.id}/`),
    '/privacy/',
  ];
  return paths.map((path) => ({ url: absoluteUrl(path), lastModified }));
}
