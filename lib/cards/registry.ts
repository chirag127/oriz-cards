// Server-side registry of all Oriz Cards tools, groups, SEO steps and FAQs.
import type { FaqItem, HowToStep } from '@/lib/site';

export type CardToolGroupId = 'discover' | 'calculators' | 'statements';

export interface CardToolGroup {
  readonly id: CardToolGroupId;
  readonly title: string;
  readonly description: string;
}

export type CardToolSlug =
  | 'finder'
  | 'compare'
  | 'pick'
  | 'lounge'
  | 'rewards'
  | 'fee-waiver'
  | 'forex'
  | 'interest'
  | 'statement';

export interface CardToolMeta {
  readonly slug: CardToolSlug;
  readonly group: CardToolGroupId;
  readonly name: string;
  readonly shortName: string;
  readonly tagline: string;
  readonly description: string;
  readonly howToTitle: string;
  readonly hasAi?: boolean;
  readonly localOnlyAi?: boolean;
  readonly steps: readonly HowToStep[];
  readonly faqs: readonly FaqItem[];
  readonly related: readonly CardToolSlug[];
}

export const CARD_TOOL_GROUPS: readonly CardToolGroup[] = [
  {
    id: 'discover',
    title: 'Find & compare cards',
    description:
      'Search 2,900+ Indian cards, compare fees and benefits side by side, and match cards to your spend.',
  },
  {
    id: 'calculators',
    title: 'Card calculators',
    description:
      'Calculate point values, annual fee waivers, forex markup with GST, and minimum-due interest.',
  },
  {
    id: 'statements',
    title: 'Statements & catalog',
    description: 'Categorize bank and card CSV statements privately on your device.',
  },
];

export const CARD_TOOLS: readonly CardToolMeta[] = [
  {
    slug: 'finder',
    group: 'discover',
    name: 'Card Screener & Finder',
    shortName: 'Card screener',
    tagline:
      'Filter 2,900+ Indian credit, debit, prepaid, forex and corporate cards by fee, network, lounge and RuPay UPI.',
    description:
      'Search and filter over 2,900 Indian credit, debit, prepaid, forex and corporate cards across 211 issuers by annual fee, network, lounge access, RuPay UPI support and verification status.',
    howToTitle: 'How to filter Indian cards',
    steps: [
      {
        title: 'Search or pick filters',
        text: 'Type a bank or card name, or narrow by card type, network, annual fee band and lounge access.',
      },
      {
        title: 'Sort by what matters',
        text: 'Sort results by lowest annual fee, lowest forex markup, highest base reward rate or most lounge visits.',
      },
      {
        title: 'Inspect or compare',
        text: 'Open any card’s fee and reward breakdown, or select up to 4 cards to compare side by side.',
      },
    ],
    faqs: [
      {
        question: 'Why do some cards show "Not known" for fees or rewards?',
        answer:
          'We never guess or show zero for missing numbers. If a fee or reward rate has not been recorded for a card, it appears as "Not known".',
      },
      {
        question: 'What does "Checked only" filter do?',
        answer:
          'It shows only cards whose details have been checked against the issuer’s own product page, MITC or Key Fact Statement.',
      },
      {
        question: 'Does the screener work offline or upload my filters?',
        answer:
          'All filtering runs inside your browser on a static JSON index. Nothing you type is sent to a server.',
      },
    ],
    related: ['compare', 'pick', 'lounge'],
  },
  {
    slug: 'compare',
    group: 'discover',
    name: 'Compare Cards Side by Side',
    shortName: 'Compare cards',
    tagline:
      'Compare up to 4 Indian cards row by row with best-value highlights, diff mode and shareable URLs.',
    description:
      'Compare up to four Indian credit, debit, prepaid or forex cards side by side across joining fee, annual fee, waiver spend, forex markup, interest rate, category rewards and lounge access.',
    howToTitle: 'How to compare cards side by side',
    hasAi: true,
    steps: [
      {
        title: 'Pick 2 to 4 cards',
        text: 'Search the catalog to add up to 4 cards, or open one of the popular Indian credit card pairs.',
      },
      {
        title: 'Highlight differences',
        text: 'Toggle "Show differences only" to focus on fees, rewards and lounge numbers that actually differ.',
      },
      {
        title: 'Read the summary',
        text: 'Review the automatic row-by-row summary and share the URL query string to revisit the same comparison.',
      },
    ],
    faqs: [
      {
        question: 'How are the "Best" highlights chosen?',
        answer:
          'Lower numbers win for fees, waiver spend, forex markup, interest and income; higher numbers win for reward rates and lounge visits. Ties are not marked as a sole winner.',
      },
      {
        question: 'Are fees shown before or after GST?',
        answer:
          'Issuers quote joining and annual fees before 18% GST. Both the base fee and GST note are shown clearly.',
      },
      {
        question: 'Does the optional AI explainer give financial advice?',
        answer:
          'No. If you click it, it only rephrases the computed comparison rows in plain language and does not recommend what you should apply for.',
      },
    ],
    related: ['finder', 'pick', 'rewards'],
  },
  {
    slug: 'pick',
    group: 'discover',
    name: 'Best Card for Your Spend',
    shortName: 'Best card by spend',
    tagline: 'Enter your monthly spend by category and rank Indian cards by deterministic net yearly value.',
    description:
      'Deterministic rules engine that computes annual rewards, GST-adjusted annual fee, waiver eligibility and optional lounge value for your monthly Indian rupee spend profile.',
    howToTitle: 'How to rank cards by your spend',
    hasAi: true,
    steps: [
      {
        title: 'Enter monthly spend',
        text: 'Fill in your monthly rupees across online shopping, dining, groceries, travel, fuel, bills, movies and other spend.',
      },
      {
        title: 'Set filters and lounge value',
        text: 'Choose card types, maximum annual fee, and how many domestic lounge visits you actually use.',
      },
      {
        title: 'Inspect the net yearly value',
        text: 'See each card’s gross rewards, fee after waiver check, and a plain-English reason built strictly from the numbers.',
      },
    ],
    faqs: [
      {
        question: 'Does this tool use AI to rank cards?',
        answer:
          'No. Ranking uses pure deterministic math over recorded base and category reward rates, annual fees with 18% GST, and waiver thresholds.',
      },
      {
        question: 'Why are some cards excluded from the ranking?',
        answer:
          'Cards with no recorded reward percentage are excluded from net-value ranking and counted separately so unknown rates are never treated as 0% or guessed.',
      },
      {
        question: 'Can I import my real spend from a statement?',
        answer:
          'Yes. Run your CSV through the Statement Categorizer first, then click "Find best cards for this spend" to prefill your monthly profile.',
      },
    ],
    related: ['statement', 'compare', 'rewards'],
  },
  {
    slug: 'lounge',
    group: 'discover',
    name: 'Lounge Access Finder',
    shortName: 'Lounge access',
    tagline:
      'Find Indian cards by domestic airport, international airport and railway lounge visits per year.',
    description:
      'Filter Indian credit, debit, prepaid and forex cards with complimentary domestic airport, international airport and railway lounge visits, sorted by annual visits and fee.',
    howToTitle: 'How to find cards with lounge access',
    steps: [
      {
        title: 'Set visit minimums',
        text: 'Pick the minimum domestic or international visits you need per year, or require railway lounge access.',
      },
      {
        title: 'Cap the annual fee',
        text: 'Filter for lifetime-free cards or set a maximum annual fee before GST.',
      },
      {
        title: 'Verify spend conditions',
        text: 'Open a card’s detail view to check whether recent quarterly spend conditions apply before travelling.',
      },
    ],
    faqs: [
      {
        question: 'How are quarterly lounge limits shown?',
        answer:
          'Quarterly limits are converted to yearly visits (for example, 2 per quarter = 8 a year) so cards are comparable on one scale.',
      },
      {
        question: 'Do banks attach spend conditions to lounge visits?',
        answer:
          'Many Indian banks now require a minimum spend in the previous quarter for domestic lounge entry. Always check the issuer’s latest lounge circular.',
      },
    ],
    related: ['finder', 'compare', 'forex'],
  },
  {
    slug: 'rewards',
    group: 'calculators',
    name: 'Reward Value Calculator',
    shortName: 'Reward value',
    tagline: 'Convert credit card points, miles or NeuCoins into rupees and effective cashback percentage.',
    description:
      'Calculate reward points earned, rupee value and effective return percentage for any Indian credit card spend, with catalog presets for point value and base rates.',
    howToTitle: 'How to calculate reward point value',
    hasAi: true,
    steps: [
      {
        title: 'Pick a card or enter custom rules',
        text: 'Load a card from the catalog or enter your spend, points earned per slab and rupee value per point.',
      },
      {
        title: 'Apply category multipliers',
        text: 'Set a 2x, 5x or 10x multiplier for accelerated dining, travel or portal bookings.',
      },
      {
        title: 'Check effective return %',
        text: 'Compare the true rupee return across statement credit, vouchers and air-mile transfer valuations.',
      },
    ],
    faqs: [
      {
        question: 'Why does point value change by redemption option?',
        answer:
          'One reward point may be worth ₹0.25 as statement credit, ₹0.50 on vouchers, or ₹1.00 on flights and hotel transfers. Test each value here.',
      },
      {
        question: 'How are partial slabs rounded?',
        answer:
          'Most Indian issuers award points per completed slab (floor(spend / slab) × points). This calculator follows the completed-slab rule.',
      },
    ],
    related: ['pick', 'fee-waiver', 'compare'],
  },
  {
    slug: 'fee-waiver',
    group: 'calculators',
    name: 'Annual Fee Waiver Tracker',
    shortName: 'Fee waiver tracker',
    tagline: 'Track how much spend you need each month to waive your credit card’s annual fee plus 18% GST.',
    description:
      'Calculate remaining spend, monthly pace needed, progress percentage and GST-inclusive annual fee saved for any Indian credit card fee waiver target.',
    howToTitle: 'How to track your annual fee waiver',
    steps: [
      {
        title: 'Select your card or enter figures',
        text: 'Prefill from any card with a recorded fee waiver spend, or enter the annual fee and waiver threshold directly.',
      },
      {
        title: 'Enter spent so far and months left',
        text: 'Add your card-year spend to date and how many billing months remain before renewal.',
      },
      {
        title: 'Check if chasing the waiver makes sense',
        text: 'Compare the extra monthly spend needed against the annual fee + 18% GST you save.',
      },
    ],
    faqs: [
      {
        question: 'Does GST apply if the annual fee is waived?',
        answer: 'No. When the annual fee is waived, the 18% GST on that fee is also not charged.',
      },
      {
        question: 'Which transactions usually do not count toward fee waivers?',
        answer:
          'Rent payments, wallet loads, cash advances, EMI fees, fuel and government payments are commonly excluded. Check your card’s MITC.',
      },
    ],
    related: ['rewards', 'pick', 'interest'],
  },
  {
    slug: 'forex',
    group: 'calculators',
    name: 'Forex Markup & GST Calculator',
    shortName: 'Forex markup',
    tagline: 'Calculate the true rupee cost of international card spends including forex markup and 18% GST.',
    description:
      'Estimate base INR amount, foreign currency markup, 18% GST on the markup and total cost for international credit, debit or forex card transactions.',
    howToTitle: 'How to calculate forex markup cost',
    steps: [
      {
        title: 'Enter foreign amount and rate',
        text: 'Enter the amount in USD, EUR, GBP or another currency along with the network exchange rate in rupees.',
      },
      {
        title: 'Pick a card or markup %',
        text: 'Load any card’s forex markup from the catalog or enter a custom percentage (0% to 3.5%).',
      },
      {
        title: 'Compare against zero-forex cards',
        text: 'See the exact rupee savings compared to a 0% forex card and a standard 3.5% card.',
      },
    ],
    faqs: [
      {
        question: 'Why is GST charged on forex markup?',
        answer:
          'Card issuers charge 18% GST on the foreign currency conversion markup (for example, 3.5% markup becomes 4.13% total extra cost).',
      },
      {
        question: 'Should I pay in local currency or INR abroad?',
        answer:
          'Always choose the local currency. Paying in INR triggers Dynamic Currency Conversion (DCC), which typically adds a worse exchange rate plus DCC markup.',
      },
    ],
    related: ['lounge', 'finder', 'compare'],
  },
  {
    slug: 'interest',
    group: 'calculators',
    name: 'Minimum Due Interest Calculator',
    shortName: 'Minimum due cost',
    tagline: 'See how many months and how much interest + 18% GST paying only the minimum due really costs.',
    description:
      'Month-by-month Indian credit card revolving balance payoff calculator showing total finance charges, 18% GST on interest, months to clear, and savings from paying a fixed higher amount.',
    howToTitle: 'How to estimate revolving credit cost',
    hasAi: true,
    steps: [
      {
        title: 'Enter unpaid balance and rate',
        text: 'Enter the statement balance and your card’s monthly interest rate (commonly 3.0% to 3.75% per month in India).',
      },
      {
        title: 'Review minimum-due payoff',
        text: 'See how long paying 5% minimum due takes and how much interest plus 18% GST accumulates.',
      },
      {
        title: 'Test a higher fixed payment',
        text: 'Enter a fixed monthly payment to see how many months and rupees you save by clearing the balance faster.',
      },
    ],
    faqs: [
      {
        question: 'Do new purchases get an interest-free period if I pay only the minimum due?',
        answer:
          'No. Under standard Indian card terms, carrying any unpaid balance revokes the interest-free grace period on new purchases until the full balance is cleared.',
      },
      {
        question: 'Is GST charged on credit card interest?',
        answer:
          'Yes. Finance charges on credit cards attract 18% GST in India, which compounds the effective cost of revolving debt.',
      },
    ],
    related: ['fee-waiver', 'rewards', 'finder'],
  },
  {
    slug: 'statement',
    group: 'statements',
    name: 'Statement Spend Categorizer',
    shortName: 'Statement categorizer',
    tagline:
      'Drop a credit or debit card CSV to categorize spends with merchant and MCC rules. Files never leave your device.',
    description:
      'Browser-only Indian card statement CSV categorizer using deterministic merchant keywords and Visa/Mastercard MCC ranges, with optional local-only on-device AI fallback for unmatched rows.',
    howToTitle: 'How to categorize a card statement privately',
    hasAi: true,
    localOnlyAi: true,
    steps: [
      {
        title: 'Drop a CSV or load the sample',
        text: 'Upload a bank or credit card CSV export (or test with the built-in synthetic sample). Nothing is uploaded.',
      },
      {
        title: 'Review keyword and MCC matches',
        text: 'Adjust any row’s category in place. Credits and bill payments are skipped automatically.',
      },
      {
        title: 'Send monthly totals to the picker',
        text: 'Click "Find best cards for this spend" to rank Indian cards against your actual monthly category breakdown.',
      },
    ],
    faqs: [
      {
        question: 'Does my statement CSV ever leave my browser?',
        answer:
          'No. CSV parsing and keyword/MCC categorization run 100% in JavaScript inside your browser tab.',
      },
      {
        question: 'What happens if I use the optional AI helper on unmatched rows?',
        answer:
          'Statement categorization enforces privacy="local": it only allows on-device AI (Chrome built-in AI or a cached WebLLM model) and never sends statement lines to cloud providers.',
      },
      {
        question: 'Which CSV columns are recognized?',
        answer:
          'Common Indian bank export headers for Date, Description/Narration/Merchant, Debit/Amount, DR/CR Type and MCC are detected automatically, even with a few metadata lines at the top.',
      },
    ],
    related: ['pick', 'rewards', 'fee-waiver'],
  },
];

export function toolHref(slug: CardToolSlug): string {
  return `/${slug}/`;
}

export function getCardTool(slug: CardToolSlug): CardToolMeta {
  const found = CARD_TOOLS.find((t) => t.slug === slug);
  if (!found) throw new Error(`Unknown card tool: ${slug}`);
  return found;
}

export function getRelatedCardTools(slug: CardToolSlug): CardToolMeta[] {
  const tool = getCardTool(slug);
  return tool.related.map((s) => getCardTool(s));
}
