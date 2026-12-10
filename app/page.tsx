import { JsonLd } from '@chirag127/seo';
import { ArrowRightIcon } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Alert, Badge } from '@/components/ui/primitives';
import { getIssuers, getPopularPairs, loadAllCards } from '@/lib/cards/loader';
import { compareHref, issuerHref } from '@/lib/cards/paths';
import { CARD_TOOL_GROUPS, CARD_TOOLS, toolHref } from '@/lib/cards/registry';
import { absoluteUrl, buildPageMetadata, SITE, YMYL_DISCLAIMER } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: SITE.name,
  description: SITE.description ?? SITE.tagline ?? '',
  pathname: '/',
});

export default function HomePage() {
  const all = loadAllCards();
  const issuers = getIssuers();
  const pairs = getPopularPairs();
  const creditCount = all.filter((c) => c.type === 'credit').length;
  const checkedCount = all.filter((c) => c.confidence !== 'low').length;

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Oriz Indian Card Tools',
          itemListElement: CARD_TOOLS.map((tool, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: tool.name,
            url: absoluteUrl(toolHref(tool.slug)),
          })),
        }}
      />

      <section className="space-y-3 py-4 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Free Indian card tools in your browser
        </h1>
        <p className="mx-auto max-w-2xl text-base text-muted-foreground sm:text-lg">
          {all.length.toLocaleString('en-IN')} Indian credit, debit, prepaid, forex and corporate cards across{' '}
          {issuers.length} issuers ({creditCount.toLocaleString('en-IN')} credit cards, {checkedCount}{' '}
          source-checked). Every calculator and statement tool runs locally on your device.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/finder/"
            className="inline-flex h-10 items-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Open card screener
          </Link>
          <Link
            href="/pick/"
            className="inline-flex h-10 items-center rounded-md border bg-background px-5 text-sm font-medium hover:bg-muted"
          >
            Best card for my spend
          </Link>
        </div>
      </section>

      <div className="space-y-8">
        {CARD_TOOL_GROUPS.map((group) => {
          const items = CARD_TOOLS.filter((t) => t.group === group.id);
          return (
            <section key={group.id} aria-labelledby={`group-${group.id}`} className="space-y-3">
              <div>
                <h2 id={`group-${group.id}`} className="text-xl font-semibold tracking-tight">
                  {group.title}
                </h2>
                <p className="text-sm text-muted-foreground">{group.description}</p>
              </div>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((tool) => (
                  <li key={tool.slug}>
                    <Link
                      href={toolHref(tool.slug)}
                      className="group flex h-full flex-col gap-2 rounded-xl border bg-card p-5 shadow-xs transition-colors hover:bg-muted"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{tool.name}</span>
                        <ArrowRightIcon
                          className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="text-sm text-muted-foreground">{tool.tagline}</p>
                      {tool.localOnlyAi && (
                        <div className="mt-auto pt-1">
                          <Badge variant="outline">Local-only privacy</Badge>
                        </div>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        {pairs.length > 0 && (
          <section aria-labelledby="popular-pairs" className="space-y-3">
            <div>
              <h2 id="popular-pairs" className="text-xl font-semibold tracking-tight">
                Popular card comparisons
              </h2>
              <p className="text-sm text-muted-foreground">
                Quick side-by-side summaries built from our catalog data.
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {pairs.map((pair) => (
                <li key={pair.title} className="rounded-lg border p-4 text-sm">
                  <Link className="font-semibold hover:underline" href={compareHref(pair.ids)}>
                    {pair.title}
                  </Link>
                  <p className="mt-1 text-xs text-muted-foreground">{pair.summary}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="top-issuers" className="space-y-3">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="top-issuers" className="text-xl font-semibold tracking-tight">
              Major Indian banks and issuers
            </h2>
            <Link className="text-sm font-medium underline" href="/issuers/">
              All {issuers.length} issuers
            </Link>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
            {issuers.slice(0, 12).map((iss) => (
              <li key={iss.id}>
                <Link
                  href={issuerHref(iss.id)}
                  className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm hover:bg-muted"
                >
                  <span className="truncate font-medium">{iss.name}</span>
                  <span className="text-xs text-muted-foreground">{iss.total}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <Alert className="text-muted-foreground">{YMYL_DISCLAIMER}</Alert>
      </div>
    </>
  );
}
