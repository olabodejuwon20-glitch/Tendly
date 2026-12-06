export type ScanVerdict = 'SAFE' | 'CAUTION' | 'AVOID';

export type ItemCategory = 'food' | 'product' | 'material';

export type ScanMethod = 'barcode' | 'ocr_label' | 'material_tag';

export type FlagCategory = 'age_food' | 'allergen' | 'material_chemical' | 'choking';

export interface SafetyFlag {
  code: string;
  severity: Exclude<ScanVerdict, 'SAFE'>;
  category: FlagCategory;
  reason: string;
  matched_term?: string;
  prep_tip?: string;
}

export interface NutritionPer100g {
  sugars_g?: number | null;
  added_sugars_g?: number | null;
  sodium_mg?: number | null;
  salt_g?: number | null;
  calories_kcal?: number | null;
}

export interface ChildProfile {
  id: string;
  parent_id: string;
  name: string;
  birth_date: string; // YYYY-MM-DD
  allergies: string[];
  sensitivities: string[];
  avatar_accent?: string;
  created_at: string;
}

export interface SafetyEvaluationInput {
  item_name: string;
  brand?: string | null;
  category: ItemCategory;
  ingredients?: string[];
  materials?: string[];
  recycling_code?: string | null;
  nutrition_per_100g?: NutritionPer100g | null;
  warnings?: string[];
}

export interface SafetyEvaluationOutput {
  verdict: ScanVerdict;
  triggered_flags: SafetyFlag[];
  prep_tips: string[];
  age_months: number;
}

export interface ScanResult {
  id: string;
  child_id: string;
  parent_id: string;
  item_name: string;
  brand: string | null;
  category: ItemCategory;
  scan_method: ScanMethod;
  verdict: ScanVerdict;
  triggered_flags: SafetyFlag[];
  raw_ingredients: string[];
  materials?: string[];
  recycling_code?: string | null;
  nutrition_per_100g?: NutritionPer100g | null;
  warnings?: string[];
  prep_tips: string[];
  ai_summary: string;
  barcode?: string | null;
  image_url?: string | null;
  source?: string;
  created_at: string;
}

export interface AIMessage {
  id: string;
  child_id: string;
  scan_log_id: string | null;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface CaregiverMember {
  id: string;
  owner_parent_id: string;
  caregiver_email: string;
  caregiver_user_id: string | null;
  role: 'admin' | 'caregiver';
  status: 'pending' | 'accepted';
  created_at: string;
}

export type AppTab = 'home' | 'scan' | 'history' | 'ai';

export const COMMON_ALLERGIES: { id: string; label: string }[] = [
  { id: 'dairy', label: 'Dairy / Milk' },
  { id: 'peanuts', label: 'Peanuts' },
  { id: 'tree_nuts', label: 'Tree Nuts' },
  { id: 'eggs', label: 'Eggs' },
  { id: 'soy', label: 'Soy' },
  { id: 'wheat', label: 'Wheat / Gluten' },
  { id: 'sesame', label: 'Sesame' },
  { id: 'fish', label: 'Fish' },
  { id: 'shellfish', label: 'Shellfish' },
  { id: 'red_40', label: 'Red 40 / Artificial Dyes' },
];

export const COMMON_SENSITIVITIES: { id: string; label: string }[] = [
  { id: 'pvc', label: '#3 PVC Plastic' },
  { id: 'bpa', label: 'BPA / #7 Polycarbonate' },
  { id: 'phthalates', label: 'Phthalates' },
  { id: 'parabens', label: 'Parabens' },
  { id: 'fragrance', label: 'Synthetic Fragrance' },
  { id: 'sulfates', label: 'Sulfates (SLS/SLES)' },
  { id: 'essential_oils', label: 'Essential Oils' },
];
