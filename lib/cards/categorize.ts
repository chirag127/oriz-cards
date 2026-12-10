import type { SpendCategory } from './types.ts';

/**
 * Keyword rules, checked in order. The first rule whose keyword appears in the text wins.
 * Used for statement lines and for the reward-rate text in the card data. No AI.
 */
const RULES: readonly (readonly [SpendCategory, readonly string[]])[] = [
  [
    'fuel',
    [
      'fuel',
      'petrol',
      'diesel',
      'hpcl',
      'bpcl',
      'iocl',
      'indian oil',
      'bharat petroleum',
      'hindustan petroleum',
      'shell ',
      'nayara',
      'jio-bp',
      'jio bp',
    ],
  ],
  [
    'travel',
    [
      'travel',
      'flight',
      'airline',
      'airways',
      'air india',
      'indigo',
      'spicejet',
      'akasa',
      'vistara',
      'irctc',
      'railway',
      'makemytrip',
      'mmt',
      'goibibo',
      'cleartrip',
      'yatra',
      'ixigo',
      'easemytrip',
      'hotel',
      'marriott',
      'taj ',
      'oyo',
      'airbnb',
      'booking.com',
      'agoda',
      'uber',
      'ola ',
      'rapido',
      'redbus',
      'smartbuy',
      'travel edge',
      'metro',
    ],
  ],
  [
    'dining',
    [
      'dining',
      'restaurant',
      'swiggy',
      'zomato',
      'eatsure',
      'dominos',
      "domino's",
      'pizza',
      'mcdonald',
      'kfc',
      'starbucks',
      'cafe',
      'food',
      'burger',
      'biryani',
      'dineout',
      'eazydiner',
    ],
  ],
  [
    'groceries',
    [
      'grocery',
      'groceries',
      'bigbasket',
      'blinkit',
      'zepto',
      'instamart',
      'dmart',
      'd-mart',
      'reliance fresh',
      'more retail',
      'jiomart',
      'supermarket',
      'departmental',
      'nature basket',
      "spencer's",
      'spencers',
      'kirana',
    ],
  ],
  [
    'utilities',
    [
      'utility',
      'utilities',
      'electricity',
      'water bill',
      'gas bill',
      'broadband',
      'recharge',
      'postpaid',
      'prepaid mobile',
      'airtel',
      'jio ',
      'vodafone',
      ' vi ',
      'bsnl',
      'tata power',
      'adani electricity',
      'bescom',
      'msedcl',
      'bill pay',
      'billpay',
      'bill payment',
      'dth',
      'tata play',
      'telecom',
      'insurance premium',
      'lic ',
    ],
  ],
  [
    'entertainment',
    [
      'movie',
      'movies',
      'entertainment',
      'bookmyshow',
      'pvr',
      'inox',
      'cinepolis',
      'netflix',
      'hotstar',
      'prime video',
      'spotify',
      'sonyliv',
      'zee5',
      'ott',
      'gaming',
      'steam',
    ],
  ],
  [
    'online',
    [
      'online',
      'amazon',
      'flipkart',
      'myntra',
      'ajio',
      'nykaa',
      'meesho',
      'tata cliq',
      'tatacliq',
      'snapdeal',
      'e-commerce',
      'ecommerce',
      'shopping',
      'shoppers stop',
      'lifestyle',
      'croma',
      'reliance digital',
      'apple.com',
      'google play',
      'paytm mall',
    ],
  ],
];

/** Merchant Category Code ranges (Visa/Mastercard MCC list) mapped to the spend buckets. */
const MCC_RANGES: readonly (readonly [number, number, SpendCategory])[] = [
  [3000, 3350, 'travel'],
  [3351, 3500, 'travel'],
  [3501, 3999, 'travel'],
  [4111, 4131, 'travel'],
  [4411, 4411, 'travel'],
  [4511, 4511, 'travel'],
  [4722, 4722, 'travel'],
  [7011, 7011, 'travel'],
  [5541, 5542, 'fuel'],
  [5983, 5983, 'fuel'],
  [5811, 5814, 'dining'],
  [5411, 5411, 'groceries'],
  [5422, 5422, 'groceries'],
  [5441, 5451, 'groceries'],
  [5499, 5499, 'groceries'],
  [4812, 4816, 'utilities'],
  [4899, 4900, 'utilities'],
  [7832, 7832, 'entertainment'],
  [7841, 7841, 'entertainment'],
  [7991, 7999, 'entertainment'],
  [5310, 5311, 'online'],
  [5399, 5399, 'online'],
  [5651, 5699, 'online'],
  [5732, 5734, 'online'],
  [5964, 5969, 'online'],
];

/** Category from an MCC (4 digits), or null when the code is unknown. */
export function categoryFromMcc(mcc: string | number | null | undefined): SpendCategory | null {
  const code = typeof mcc === 'number' ? mcc : Number.parseInt(String(mcc ?? ''), 10);
  if (!Number.isInteger(code)) return null;
  for (const [from, to, category] of MCC_RANGES) {
    if (code >= from && code <= to) return category;
  }
  return null;
}

/** Category from free text (merchant name, statement narration, reward note), or null when no rule matches. */
export function categoryFromText(text: string | null | undefined): SpendCategory | null {
  const hay = ` ${String(text ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')} `;
  for (const [category, words] of RULES) {
    if (words.some((word) => hay.includes(word))) return category;
  }
  return null;
}

/** Text rules first, then the MCC. Returns null when neither matches. */
export function categorize(
  text: string | null | undefined,
  mcc?: string | number | null,
): SpendCategory | null {
  return categoryFromText(text) ?? categoryFromMcc(mcc);
}
