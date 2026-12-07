import type { AIMessage, ChildProfile, ItemCategory } from '../types/tendly';

function monthsAgoIsoDate(monthsAgo: number): string {
  const date = new Date();
  date.setUTCMonth(date.getUTCMonth() - monthsAgo);
  return date.toISOString().slice(0, 10);
}

function hoursAgoIso(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();
}

export const LOCAL_PARENT_ID = 'local-parent-001';

export const INITIAL_STARTER_CHILDREN: ChildProfile[] = [
  {
    id: 'starter-child-leo',
    parent_id: LOCAL_PARENT_ID,
    name: 'Leo',
    birth_date: monthsAgoIsoDate(14),
    allergies: ['dairy', 'peanuts', 'red_40'],
    sensitivities: ['pvc', 'bpa', 'fragrance'],
    created_at: hoursAgoIso(1),
  },
  {
    id: 'starter-child-maya',
    parent_id: LOCAL_PARENT_ID,
    name: 'Maya',
    birth_date: monthsAgoIsoDate(38),
    allergies: ['eggs'],
    sensitivities: ['parabens'],
    created_at: hoursAgoIso(1),
  },
];

export interface LiveBarcodeExample {
  id: string;
  barcode: string;
  label: string;
  subtitle: string;
  category: ItemCategory;
}

/** Verified live barcodes resolved via Open Food Facts on /api/analyze-product */
export const LIVE_BARCODE_EXAMPLES: LiveBarcodeExample[] = [
  {
    id: 'live-nutella',
    barcode: '3017620422003',
    label: 'Nutella Hazelnut Spread',
    subtitle: 'Live Open Food Facts lookup · Hazelnuts + milk check',
    category: 'food',
  },
  {
    id: 'live-skyr',
    barcode: '3033490004743',
    label: 'Danone Skyr Yogurt',
    subtitle: 'Live Open Food Facts lookup · Dairy protein check',
    category: 'food',
  },
  {
    id: 'live-cruesli',
    barcode: '3168930010265',
    label: 'Quaker Cruesli Mixed Nuts',
    subtitle: 'Live Open Food Facts lookup · Tree nuts & grains',
    category: 'food',
  },
  {
    id: 'live-whole-wheat',
    barcode: '3228857000166',
    label: 'Harrys 100% Whole Wheat',
    subtitle: 'Live Open Food Facts lookup · Wheat & bread ingredients',
    category: 'food',
  },
  {
    id: 'live-cocacola',
    barcode: '5449000000996',
    label: 'Coca-Cola Original',
    subtitle: 'Live Open Food Facts lookup · Added sugar & caffeine check',
    category: 'food',
  },
];

export function buildInitialMessages(children: ChildProfile[]): AIMessage[] {
  const firstChild = children[0];
  if (!firstChild) return [];
  return [
    {
      id: `welcome-${firstChild.id}`,
      child_id: firstChild.id,
      scan_log_id: null,
      role: 'assistant',
      content: `Hi! I'm Tendly AI, tuned to **${firstChild.name}**'s profile (${firstChild.allergies.join(', ') || 'no listed allergies'} and age-specific safety rules). Scan any barcode or label, or ask me a real-time question anytime.`,
      created_at: new Date().toISOString(),
    },
  ];
}
