import Link from 'next/link';
import { ConfidenceBadge } from '@/components/cards/bits';
import { Badge } from '@/components/ui/primitives';
import { CATEGORY_LABEL } from '@/lib/cards/engine';
import { explainCard } from '@/lib/cards/explainer';
import { inr, NOT_KNOWN, pct, STATUS_LABEL, TYPE_SINGULAR, visits } from '@/lib/cards/format';
import { compareHref, issuerHref } from '@/lib/cards/paths';
import type { CardDoc } from '@/lib/cards/types';

function Row({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b py-2 text-sm last:border-b-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

function safeUrl(url: string | null): string | null {
  return url && /^https?:\/\//.test(url) ? url : null;
}

/** Full card view. Pure render: used by the static /c/<id>/ pages and the client /card/ page. */
export function CardDetail({ card }: { readonly card: CardDoc }) {
  const ex = explainCard(card);
  const links = [
    ['Product page', safeUrl(card.links.product)],
    ['Apply page', safeUrl(card.links.apply)],
    ['MITC', safeUrl(card.links.mitc)],
    ['Key Fact Statement', safeUrl(card.links.kfs)],
  ].filter((l): l is [string, string] => l[1] !== null);
  const sources = card.sources.map(safeUrl).filter((s): s is string => s !== null);

  return (
    <article className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{card.name}</h1>
        <p className="text-muted-foreground">
          {TYPE_SINGULAR[card.type]} by{' '}
          <Link className="underline hover:text-foreground" href={issuerHref(card.issuerId)}>
            {card.issuerName}
          </Link>
          {card.networks.length > 0 && ` on ${card.networks.join(', ')}`}.
        </p>
        <div className="flex flex-wrap gap-2">
          <ConfidenceBadge confidence={card.confidence} />
          <Badge variant="outline">{STATUS_LABEL[card.status]}</Badge>
          {card.lastVerified && <Badge variant="outline">Data date {card.lastVerified}</Badge>}
        </div>
        {card.summary && <p className="text-sm">{card.summary}</p>}
      </div>

      <section aria-labelledby="explain" className="space-y-3 rounded-xl border bg-card p-4 sm:p-6">
        <h2 id="explain" className="text-xl font-semibold">
          Fees and rewards in plain words
        </h2>
        <p className="text-sm">{ex.fees}</p>
        <p className="text-sm">{ex.rewards}</p>
        <p className="text-sm">{ex.travel}</p>
        <p className="text-sm text-muted-foreground">{ex.watchOut}</p>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="fees" className="rounded-xl border p-4">
          <h2 id="fees" className="mb-2 text-lg font-semibold">
            Fees (before 18% GST)
          </h2>
          <dl>
            <Row label="Joining fee" value={inr(card.fees.joiningInr)} />
            <Row label="Annual fee" value={inr(card.fees.annualInr)} />
            <Row label="Waived on yearly spend of" value={inr(card.fees.waiverSpendInr)} />
            <Row label="Add-on card fee" value={inr(card.fees.addOnInr)} />
            <Row label="Forex markup" value={pct(card.fees.forexPct)} />
            <Row label="Interest a month" value={pct(card.interest.monthlyPct)} />
          </dl>
        </section>
        <section aria-labelledby="rewards" className="rounded-xl border p-4">
          <h2 id="rewards" className="mb-2 text-lg font-semibold">
            Rewards and lounge
          </h2>
          <dl>
            <Row label="Reward type" value={card.rewards.currency ?? NOT_KNOWN} />
            <Row label="Base reward rate" value={pct(card.rewards.basePct)} />
            {card.rewards.rates
              .filter((r) => r.pct !== null)
              .slice(0, 6)
              .map((r) => (
                <Row key={`${r.category}-${r.text}`} label={CATEGORY_LABEL[r.category]} value={pct(r.pct)} />
              ))}
            <Row label="Domestic lounge" value={visits(card.lounge.domestic)} />
            <Row label="International lounge" value={visits(card.lounge.international)} />
            <Row label="Minimum income a year" value={inr(card.eligibility.minIncomeInr)} />
          </dl>
        </section>
      </div>

      {card.rewards.welcome && (
        <section aria-labelledby="welcome" className="space-y-1">
          <h2 id="welcome" className="text-lg font-semibold">
            Welcome benefit
          </h2>
          <p className="text-sm">{card.rewards.welcome}</p>
        </section>
      )}

      {card.benefits.length > 0 && (
        <section aria-labelledby="benefits" className="space-y-2">
          <h2 id="benefits" className="text-lg font-semibold">
            Benefits
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {card.benefits.slice(0, 12).map((b) => (
              <li key={`${b.category}-${b.title}`} className="rounded-lg border p-3 text-sm">
                <p className="font-medium">{b.title}</p>
                {b.description && <p className="mt-1 text-muted-foreground">{b.description}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap gap-3 text-sm">
        <Link className="font-medium underline" href={compareHref([card.id])}>
          Compare this card
        </Link>
        {links.map(([label, url]) => (
          <a key={label} className="underline" href={url} rel="noopener nofollow" target="_blank">
            {label}
          </a>
        ))}
      </div>

      {sources.length > 0 && (
        <section aria-labelledby="sources" className="space-y-1 text-xs text-muted-foreground">
          <h2 id="sources" className="text-sm font-semibold text-foreground">
            Sources
          </h2>
          <ul className="space-y-1">
            {sources.slice(0, 8).map((s) => (
              <li key={s} className="break-all">
                <a className="inline-block py-1 underline" href={s} rel="noopener nofollow" target="_blank">
                  {s}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
