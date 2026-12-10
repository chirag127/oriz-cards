import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/shell/Breadcrumbs';
import { getIssuers } from '@/lib/cards/loader';
import { issuerHref } from '@/lib/cards/paths';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Indian card issuers and banks',
  description:
    'Every Indian bank, small finance bank, payments bank and card issuer in the Oriz Cards catalog, with credit, debit, prepaid and forex card counts.',
  pathname: '/issuers/',
});

export default function IssuersPage() {
  const issuers = getIssuers();
  return (
    <>
      <Breadcrumbs
        items={[
          { label: 'Oriz', href: 'https://oriz.in/' },
          { label: 'Cards', href: '/' },
          { label: 'Issuers', href: '/issuers/' },
        ]}
      />
      <h1 className="text-3xl font-bold tracking-tight">Indian card issuers</h1>
      <p className="text-muted-foreground">
        {issuers.length} issuers. The number is the cards we list; checked cards were compared with the
        issuer’s own pages.
      </p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {issuers.map((iss) => (
          <li key={iss.id}>
            <Link
              href={issuerHref(iss.id)}
              className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted"
            >
              <span className="font-medium">{iss.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {iss.total} cards{iss.verified > 0 && `, ${iss.verified} checked`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
