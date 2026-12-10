import type { Metadata } from 'next';
import { Suspense } from 'react';
import CardView from '@/components/tools/CardView';
import { Alert } from '@/components/ui/primitives';
import { buildPageMetadata, YMYL_DISCLAIMER } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Card details',
  description: 'Fees, rewards, lounge access and eligibility for one Indian card, loaded in your browser.',
  pathname: '/card/',
  noindex: true,
});

export default function CardDetailPage() {
  return (
    <>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading card…</p>}>
        <CardView />
      </Suspense>
      <Alert className="mt-6 text-muted-foreground">{YMYL_DISCLAIMER}</Alert>
    </>
  );
}
