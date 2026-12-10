import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Privacy policy',
  description:
    'How Oriz Cards handles your data: calculators and the statement categorizer run in your browser.',
  pathname: '/privacy/',
});

export default function PrivacyPage() {
  return (
    <article className="max-w-3xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Privacy policy</h1>
        <p className="text-muted-foreground">
          Oriz Cards runs in your browser. The card screener, compare tool, calculators and statement
          categorizer do not send what you type or the files you open to any server.
        </p>
      </div>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">1. Statements stay on your device</h2>
        <p className="text-sm text-muted-foreground">
          A CSV you drop into the statement categorizer is read in this browser tab, categorized with keyword
          and merchant category code rules, and dropped when you close the tab. We do not store or upload it.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">2. Card data</h2>
        <p className="text-sm text-muted-foreground">
          The card catalog is a static file downloaded from this site. Filters and spend numbers are computed
          in your browser.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">3. Optional AI</h2>
        <p className="text-sm text-muted-foreground">
          AI explain buttons do nothing until you click one and accept the once-per-device consent. They send
          only the numbers the tool computed to the AI service you choose in Settings. The statement helper is
          local only: it runs with on-device AI and never uses a cloud service.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">4. Analytics and ads</h2>
        <p className="text-sm text-muted-foreground">
          Cloudflare Web Analytics counts page views without cookies. Other analytics and ads load only after
          you accept them in the consent banner, and never inside AI answer panels.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">5. Not financial advice</h2>
        <p className="text-sm text-muted-foreground">
          Card details come from issuer pages and older research. Records marked “Not checked yet” have not
          been compared with the issuer. Always confirm terms in the issuer’s Key Fact Statement and MITC.
        </p>
      </section>
    </article>
  );
}
