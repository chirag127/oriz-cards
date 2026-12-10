import { breadcrumbListJsonLd, JsonLd } from '@chirag127/seo';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CardDetail } from '@/components/cards/CardDetail';
import { Breadcrumbs } from '@/components/shell/Breadcrumbs';
import { Alert } from '@/components/ui/primitives';
import { inr } from '@/lib/cards/format';
import { getCardById, loadAllCards } from '@/lib/cards/loader';
import { hasStaticPage, issuerHref } from '@/lib/cards/paths';
import { absoluteUrl, buildPageMetadata, YMYL_DISCLAIMER } from '@/lib/site';

export const dynamicParams = false;

export function generateStaticParams(): { id: string }[] {
  return loadAllCards()
    .filter(hasStaticPage)
    .map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const card = getCardById(id);
  if (!card) return {};
  const fee = card.fees.annualInr === null ? '' : ` Annual fee ${inr(card.fees.annualInr)} before GST.`;
  return buildPageMetadata({
    title: `${card.name} fees, rewards and lounge`,
    description: `${card.name} by ${card.issuerName}: joining and annual fee, fee waiver, reward rate, forex markup and lounge access in plain words.${fee}`,
    pathname: `/c/${card.id}/`,
    noindex: card.confidence === 'low',
  });
}

export default async function CardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const card = getCardById(id);
  if (!card) notFound();
  const crumbs = [
    { label: 'Oriz', href: 'https://oriz.in/' },
    { label: 'Cards', href: '/' },
    { label: card.issuerName, href: issuerHref(card.issuerId) },
    { label: card.name, href: `/c/${card.id}/` },
  ];
  return (
    <>
      <JsonLd
        data={breadcrumbListJsonLd(
          crumbs.map((c) => ({
            name: c.label,
            url: c.href.startsWith('http') ? c.href : absoluteUrl(c.href),
          })),
        )}
      />
      <Breadcrumbs items={crumbs} />
      <CardDetail card={card} />
      <Alert className="mt-6 text-muted-foreground">{YMYL_DISCLAIMER}</Alert>
    </>
  );
}
