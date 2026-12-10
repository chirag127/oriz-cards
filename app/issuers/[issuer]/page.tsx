import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ConfidenceBadge } from '@/components/cards/bits';
import { Breadcrumbs } from '@/components/shell/Breadcrumbs';
import { inr, pct, TYPE_LABEL, visits } from '@/lib/cards/format';
import { getCardsByIssuer, getIssuers } from '@/lib/cards/loader';
import { cardHref, issuerHref } from '@/lib/cards/paths';
import { CARD_TYPES } from '@/lib/cards/types';
import { buildPageMetadata } from '@/lib/site';

export const dynamicParams = false;

export function generateStaticParams(): { issuer: string }[] {
  return getIssuers().map((i) => ({ issuer: i.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ issuer: string }>;
}): Promise<Metadata> {
  const { issuer } = await params;
  const info = getIssuers().find((i) => i.id === issuer);
  if (!info) return {};
  return buildPageMetadata({
    title: `${info.name} cards: fees and benefits`,
    description: `All ${info.total} ${info.name} credit, debit, prepaid and forex cards with annual fee, forex markup, reward rate and lounge access.`,
    pathname: issuerHref(info.id),
  });
}

export default async function IssuerPage({ params }: { params: Promise<{ issuer: string }> }) {
  const { issuer } = await params;
  const info = getIssuers().find((i) => i.id === issuer);
  if (!info) notFound();
  const cards = getCardsByIssuer(issuer);
  return (
    <>
      <Breadcrumbs
        items={[
          { label: 'Oriz', href: 'https://oriz.in/' },
          { label: 'Cards', href: '/' },
          { label: 'Issuers', href: '/issuers/' },
          { label: info.name, href: issuerHref(info.id) },
        ]}
      />
      <h1 className="text-3xl font-bold tracking-tight">{info.name} cards</h1>
      <p className="text-muted-foreground">
        {info.total} cards listed, {info.verified} checked against the issuer’s pages.
      </p>
      {CARD_TYPES.filter((t) => info.byType[t] > 0).map((t) => (
        <section key={t} aria-labelledby={`type-${t}`} className="mt-6 space-y-2">
          <h2 id={`type-${t}`} className="text-xl font-semibold">
            {TYPE_LABEL[t]} ({info.byType[t]})
          </h2>
          <ul className="grid gap-2 md:grid-cols-2">
            {cards
              .filter((c) => c.type === t)
              .map((c) => (
                <li key={c.id} className="rounded-lg border p-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <Link className="font-medium hover:underline" href={cardHref(c)}>
                      {c.name}
                    </Link>
                    <ConfidenceBadge confidence={c.confidence} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Annual fee {inr(c.fees.annualInr)} · Forex {pct(c.fees.forexPct)} · Lounge{' '}
                    {visits(c.lounge.domestic).toLowerCase()}
                  </p>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </>
  );
}
