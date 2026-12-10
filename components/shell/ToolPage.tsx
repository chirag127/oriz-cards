import { AdSlot } from '@chirag127/ads';
import { JsonLd } from '@chirag127/seo';
import { ArrowRightIcon, ShieldCheckIcon } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { type ReactNode, Suspense } from 'react';
import { Breadcrumbs } from '@/components/shell/Breadcrumbs';
import { Alert, Badge } from '@/components/ui/primitives';
import { type CardToolSlug, getCardTool, getRelatedCardTools, toolHref } from '@/lib/cards/registry';
import { buildPageMetadata, buildToolJsonLd, type Crumb, YMYL_DISCLAIMER } from '@/lib/site';

export function cardToolMetadata(slug: CardToolSlug): Metadata {
  const tool = getCardTool(slug);
  return buildPageMetadata({
    title: `${tool.name}: free Indian card tool`,
    description: tool.description,
    pathname: toolHref(slug),
  });
}

const AD_SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOL ?? '';

export function ToolPage({ slug, children }: { readonly slug: CardToolSlug; readonly children: ReactNode }) {
  const tool = getCardTool(slug);
  const pathname = toolHref(slug);
  const related = getRelatedCardTools(slug);
  const crumbs: readonly Crumb[] = [
    { label: 'Oriz', href: 'https://oriz.in/' },
    { label: 'Cards', href: '/' },
    { label: tool.name, href: pathname },
  ];
  const jsonLd = buildToolJsonLd({
    name: tool.name,
    description: tool.description,
    pathname,
    howToTitle: tool.howToTitle,
    steps: tool.steps,
    faqs: tool.faqs,
    crumbs,
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={crumbs} />

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{tool.name}</h1>
          <Badge variant="outline" className="gap-1">
            <ShieldCheckIcon className="size-3.5" aria-hidden="true" />
            Runs in your browser
          </Badge>
        </div>
        <p className="text-base text-muted-foreground sm:text-lg">{tool.tagline}</p>
      </div>

      <section
        aria-label={`${tool.name} workspace`}
        className="mt-6 rounded-xl border bg-card p-4 shadow-xs sm:p-6"
      >
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading tool…</p>}>
          {children}
        </Suspense>
      </section>

      <Alert className="mt-4 text-muted-foreground">{YMYL_DISCLAIMER}</Alert>

      <section aria-labelledby="how-to" className="mt-10 space-y-4">
        <h2 id="how-to" className="text-2xl font-semibold">
          {tool.howToTitle}
        </h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {tool.steps.map((step, index) => (
            <li key={step.title} className="rounded-lg border p-4">
              <p className="text-sm font-medium text-muted-foreground">Step {index + 1}</p>
              <h3 className="mt-1 font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="faq" className="mt-10 space-y-4">
        <h2 id="faq" className="text-2xl font-semibold">
          Frequently asked questions
        </h2>
        <div className="divide-y rounded-lg border">
          {tool.faqs.map((faq) => (
            <details key={faq.question} className="group p-4">
              <summary className="cursor-pointer list-none font-medium [&::-webkit-details-marker]:hidden">
                <span className="flex items-center justify-between gap-4">
                  {faq.question}
                  <span
                    aria-hidden="true"
                    className="text-muted-foreground transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-3 text-sm text-muted-foreground">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="related" className="mt-10 space-y-4">
        <h2 id="related" className="text-2xl font-semibold">
          Related card tools
        </h2>
        <ul className="grid gap-4 sm:grid-cols-3">
          {related.map((item) => (
            <li key={item.slug}>
              <Link
                href={toolHref(item.slug)}
                className="group flex h-full flex-col gap-1 rounded-lg border p-4 transition-colors hover:bg-muted"
              >
                <span className="flex items-center justify-between font-semibold">
                  {item.name}
                  <ArrowRightIcon
                    className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
                <span className="text-sm text-muted-foreground">{item.tagline}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {AD_SLOT && <AdSlot slot={AD_SLOT} />}
    </>
  );
}
