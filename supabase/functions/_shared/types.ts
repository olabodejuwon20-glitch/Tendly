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
  birth_date: string;
  allergies: string[];
  sensitivities: string[];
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
