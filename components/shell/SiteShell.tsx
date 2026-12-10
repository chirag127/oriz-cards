import type { NavGroup, SiteNav } from '@chirag127/layout';
import type { ReactNode } from 'react';
import { CARD_TOOL_GROUPS, CARD_TOOLS, toolHref } from '@/lib/cards/registry';
import { CardsShell } from './CardsShell';

const groups: NavGroup[] = CARD_TOOL_GROUPS.map((group) => ({
  title: group.title,
  defaultOpen: true,
  items: CARD_TOOLS.filter((tool) => tool.group === group.id).map((tool) => ({
    title: tool.shortName,
    href: toolHref(tool.slug),
  })),
}));

const NAV: SiteNav = {
  label: 'Card tools',
  items: [
    { title: 'All card tools', href: '/' },
    { title: 'Banks and issuers', href: '/issuers/' },
  ],
  groups,
  bottomItems: [{ title: 'Privacy', href: '/privacy/' }],
};

const BRAND_ICON = (
  <span
    className="grid size-7 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground"
    aria-hidden="true"
  >
    ₹
  </span>
);

export function SiteShell({ children }: { readonly children: ReactNode }) {
  const year = new Date().getFullYear();
  return (
    <CardsShell
      nav={NAV}
      brandIcon={BRAND_ICON}
      footer={{
        brandName: 'Oriz Cards',
        tagline:
          'Free Indian card tools that run in your browser. Information only, not financial advice. Confirm terms with the issuer.',
        columns: [
          {
            title: 'Popular tools',
            items: [
              { title: 'Card screener', href: '/finder/' },
              { title: 'Best card for your spend', href: '/pick/' },
              { title: 'Compare cards', href: '/compare/' },
              { title: 'Statement categorizer', href: '/statement/' },
            ],
          },
          {
            title: 'More',
            items: [
              { title: 'Privacy policy', href: '/privacy/' },
              { title: 'AI & account settings', href: 'https://oriz.in/settings/' },
              { title: 'Oriz home', href: 'https://oriz.in/' },
              { title: 'Source code (MIT)', href: 'https://github.com/chirag127/oriz-cards' },
            ],
          },
        ],
        bottom: `© ${year} Oriz by Chirag Singhal. Card data from issuer pages; unchecked records are marked.`,
      }}
    >
      {children}
    </CardsShell>
  );
}
