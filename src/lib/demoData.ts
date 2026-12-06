import type {
  AIMessage,
  CaregiverMember,
  ChildProfile,
  ItemCategory,
  NutritionPer100g,
  ScanMethod,
  ScanResult,
} from '../types/tendly';
import { evaluateProductSafety } from './safetyEngine';

function monthsAgoIsoDate(monthsAgo: number): string {
  const date = new Date();
  date.setUTCMonth(date.getUTCMonth() - monthsAgo);
  return date.toISOString().slice(0, 10);
}

function hoursAgoIso(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();
}

export const DEMO_PARENT_ID = 'demo-parent-001';

export const INITIAL_DEMO_CHILDREN: ChildProfile[] = [
  {
    id: 'demo-child-leo',
    parent_id: DEMO_PARENT_ID,
    name: 'Leo',
    birth_date: monthsAgoIsoDate(14),
    allergies: ['dairy', 'peanuts', 'red_40'],
    sensitivities: ['pvc', 'bpa', 'fragrance'],
    created_at: hoursAgoIso(720),
  },
  {
    id: 'demo-child-maya',
    parent_id: DEMO_PARENT_ID,
    name: 'Maya',
    birth_date: monthsAgoIsoDate(38),
    allergies: ['eggs'],
    sensitivities: ['parabens'],
    created_at: hoursAgoIso(600),
  },
];

export interface SampleScanPreset {
  id: string;
  label: string;
  subtitle: string;
  item_name: string;
  brand: string | null;
  category: ItemCategory;
  scan_method: ScanMethod;
  barcode?: string | null;
  raw_ingredients: string[];
  materials?: string[];
  recycling_code?: string | null;
  nutrition_per_100g?: NutritionPer100g | null;
  warnings?: string[];
  ai_summary: string;
}

export const SAMPLE_SCAN_PRESETS: SampleScanPreset[] = [
  {
    id: 'preset-yogurt',
    label: 'Strawberry Kids Yogurt',
    subtitle: 'Dairy + Red 40 + Cane Sugar check',
    item_name: 'Berry Swirl Toddler Yogurt',
    brand: 'SunnyMeadow',
    category: 'food',
    scan_method: 'barcode',
    barcode: '0011110854321',
    raw_ingredients: ['Cultured Grade A Milk', 'Strawberry puree', 'Cane sugar', 'Natural flavor', 'Red 40'],
    nutrition_per_100g: { sugars_g: 11, added_sugars_g: 6, sodium_mg: 55, calories_kcal: 95 },
    warnings: [],
    ai_summary: 'Dairy-based kids yogurt sweetened with cane sugar and colored with Red 40.',
  },
  {
    id: 'preset-oat-bites',
    label: 'Organic Banana Oat Bites',
    subtitle: 'Dairy-free, egg-free whole grain snack',
    item_name: 'Soft Banana Oat Bars',
    brand: 'LittleSprout',
    category: 'food',
    scan_method: 'ocr_label',
    raw_ingredients: ['Whole grain rolled oats', 'Banana puree', 'Sunflower oil', 'Cinnamon'],
    nutrition_per_100g: { sugars_g: 8, added_sugars_g: 0, sodium_mg: 25, calories_kcal: 140 },
    warnings: [],
    ai_summary: 'Simple oat and banana snack with zero added sugars or common allergens.',
  },
  {
    id: 'preset-grapes',
    label: 'Red Seedless Grapes',
    subtitle: 'Age-gated choking prep tip (<48m)',
    item_name: 'Organic Red Seedless Grapes',
    brand: 'FreshHarvest',
    category: 'food',
    scan_method: 'ocr_label',
    raw_ingredients: ['Red grapes'],
    nutrition_per_100g: { sugars_g: 16, added_sugars_g: 0, sodium_mg: 2, calories_kcal: 69 },
    warnings: [],
    ai_summary: 'Whole fruit requiring lengthwise quartering for toddlers under 48 months.',
  },
  {
    id: 'preset-wash',
    label: 'Calming Baby Wash',
    subtitle: 'Fragrance & paraben label scan',
    item_name: 'Gentle Lavender Baby Wash',
    brand: 'SoftCloud',
    category: 'product',
    scan_method: 'ocr_label',
    raw_ingredients: ['Water', 'Cocamidopropyl betaine', 'Glycerin', 'Fragrance', 'Methylparaben'],
    warnings: [],
    ai_summary: 'Topical baby wash listing undisclosed fragrance and methylparaben preservative.',
  },
  {
    id: 'preset-plate-pp5',
    label: 'Divided Toddler Plate (#5 PP)',
    subtitle: 'Food-safe plastic stamp scan',
    item_name: 'Suction Divided Toddler Plate',
    brand: 'NordicTot',
    category: 'material',
    scan_method: 'material_tag',
    raw_ingredients: [],
    materials: ['Polypropylene', 'Food-grade silicone suction ring'],
    recycling_code: '#5',
    warnings: ['BPA-free, phthalate-free, PVC-free'],
    ai_summary: 'Stamped #5 PP (Polypropylene) tableware labeled free of BPA and phthalates.',
  },
  {
    id: 'preset-toy-pvc3',
    label: 'Squeaky Bath Toy (#3 PVC)',
    subtitle: 'Plastic recycling code #3 check',
    item_name: 'Vinyl Floating Bath Duck',
    brand: 'SplashFun',
    category: 'material',
    scan_method: 'material_tag',
    raw_ingredients: [],
    materials: ['PVC', 'Polyvinyl Chloride'],
    recycling_code: '#3',
    warnings: ['Small parts detached cap warning'],
    ai_summary: 'Stamped #3 PVC vinyl bath toy with small parts advisory.',
  },
];

export function buildInitialDemoScans(children: ChildProfile[]): ScanResult[] {
  const leo = children[0];
  const maya = children[1] ?? children[0];

  const seeds: Array<{ child: ChildProfile; preset: SampleScanPreset; hoursAgo: number; id: string }> = [
    { child: leo, preset: SAMPLE_SCAN_PRESETS[1], hoursAgo: 2, id: 'demo-scan-1' },
    { child: leo, preset: SAMPLE_SCAN_PRESETS[0], hoursAgo: 4, id: 'demo-scan-2' },
    { child: leo, preset: SAMPLE_SCAN_PRESETS[4], hoursAgo: 6, id: 'demo-scan-3' },
    { child: leo, preset: SAMPLE_SCAN_PRESETS[2], hoursAgo: 26, id: 'demo-scan-4' },
    { child: leo, preset: SAMPLE_SCAN_PRESETS[5], hoursAgo: 29, id: 'demo-scan-5' },
    { child: maya, preset: SAMPLE_SCAN_PRESETS[3], hoursAgo: 5, id: 'demo-scan-6' },
    { child: maya, preset: SAMPLE_SCAN_PRESETS[1], hoursAgo: 28, id: 'demo-scan-7' },
  ];

  return seeds.map(({ child, preset, hoursAgo, id }) => {
    const evalResult = evaluateProductSafety(
      {
        item_name: preset.item_name,
        brand: preset.brand,
        category: preset.category,
        ingredients: preset.raw_ingredients,
        materials: preset.materials,
        recycling_code: preset.recycling_code,
        nutrition_per_100g: preset.nutrition_per_100g,
        warnings: preset.warnings,
      },
      child
    );

    return {
      id,
      child_id: child.id,
      parent_id: child.parent_id,
      item_name: preset.item_name,
      brand: preset.brand,
      category: preset.category,
      scan_method: preset.scan_method,
      verdict: evalResult.verdict,
      triggered_flags: evalResult.triggered_flags,
      raw_ingredients: preset.raw_ingredients,
      materials: preset.materials,
      recycling_code: preset.recycling_code ?? null,
      nutrition_per_100g: preset.nutrition_per_100g ?? null,
      warnings: preset.warnings ?? [],
      prep_tips: evalResult.prep_tips,
      ai_summary: preset.ai_summary,
      barcode: preset.barcode ?? null,
      source: 'Tendly Verified Catalog',
      created_at: hoursAgoIso(hoursAgo),
    };
  });
}

export const INITIAL_DEMO_CAREGIVERS: CaregiverMember[] = [
  {
    id: 'demo-caregiver-1',
    owner_parent_id: DEMO_PARENT_ID,
    caregiver_email: 'alex.coparent@example.com',
    caregiver_user_id: null,
    role: 'caregiver',
    status: 'accepted',
    created_at: hoursAgoIso(240),
  },
];

export function buildInitialDemoMessages(children: ChildProfile[]): AIMessage[] {
  const leo = children[0];
  return [
    {
      id: 'demo-msg-1',
      child_id: leo.id,
      scan_log_id: null,
      role: 'assistant',
      content: `Hi! I'm Tendly AI. I'm tuned to ${leo.name}'s profile (${leo.allergies.join(', ') || 'no listed allergies'} and age-specific safety guidelines). Scan any label or ask me for safe snack swaps, choking-prep tips, or material guidance anytime.`,
      created_at: hoursAgoIso(3),
    },
  ];
}
