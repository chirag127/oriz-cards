import {
  type BreadcrumbItem,
  breadcrumbListJsonLd,
  buildMetadata,
  type FaqItem,
  faqPageJsonLd,
  type HowToStepInput,
  howToJsonLd,
  type JsonLdObject,
  type SiteConfig,
  webApplicationJsonLd,
} from '@chirag127/seo';
import type { Metadata } from 'next';

export const BASE_PATH = '/cards';
export const SITE_URL = 'https://oriz.in/cards/';

export const SITE: SiteConfig = {
  name: 'Oriz Cards',
  url: SITE_URL,
  tagline:
    'Free Indian card tools: finder, compare, best card for your spend, rewards, fee waiver, lounge, forex and statement tools.',
  description:
    'Compare 2,900+ Indian credit, debit, prepaid and forex cards in your browser. Filter cards, find the best card for your monthly spend, calculate reward value, track fee waivers, check lounge access, estimate forex and interest costs, and categorize CSV statements locally with zero uploads.',
  locale: 'en_IN',
  icons: {
    icon: [{ url: `${BASE_PATH}/favicon.svg`, type: 'image/svg+xml' }],
  },
  manifest: `${BASE_PATH}/manifest.webmanifest`,
};

export const YMYL_DISCLAIMER =
  'Information only, not financial advice. Card fees, reward caps, lounge rules and interest rates change often. Confirm current terms in the issuer’s Key Fact Statement (KFS) and MITC before applying.';

export interface Crumb {
  readonly label: string;
  readonly href: string;
}

export interface HowToStep {
  readonly title: string;
  readonly text: string;
}

export function absoluteUrl(pathname: string): string {
  const clean = pathname.replace(/^\/+/, '');
  return new URL(clean, SITE_URL).href;
}

export function buildPageMetadata(input: {
  readonly title: string;
  readonly description: string;
  readonly pathname: string;
  readonly noindex?: boolean;
}): Metadata {
  const relPath = input.pathname === '/' ? '' : input.pathname.replace(/^\/+/, '');
  return buildMetadata({
    site: SITE,
    page: {
      title: input.title,
      description: input.description,
      path: relPath,
      noindex: input.noindex,
      trailingSlash: 'always',
    },
  });
}

export function buildToolJsonLd(params: {
  readonly name: string;
  readonly description: string;
  readonly pathname: string;
  readonly howToTitle: string;
  readonly steps: readonly HowToStep[];
  readonly faqs: readonly FaqItem[];
  readonly crumbs: readonly Crumb[];
}): readonly JsonLdObject[] {
  const url = absoluteUrl(params.pathname);
  const breadcrumbItems: BreadcrumbItem[] = params.crumbs.map((c) => ({
    name: c.label,
    url: c.href.startsWith('http') ? c.href : absoluteUrl(c.href),
  }));
  const howToSteps: HowToStepInput[] = params.steps.map((s) => ({
    name: s.title,
    text: s.text,
  }));

  return [
    webApplicationJsonLd({
      name: `${params.name} — ${SITE.name}`,
      description: params.description,
      url,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Any (Web Browser)',
      price: '0',
      priceCurrency: 'INR',
    }),
    howToJsonLd({
      name: params.howToTitle,
      description: params.description,
      url,
      tools: [`${params.name} by Oriz`],
      steps: howToSteps,
    }),
    faqPageJsonLd(params.faqs),
    breadcrumbListJsonLd(breadcrumbItems),
  ];
}

export type { FaqItem };
