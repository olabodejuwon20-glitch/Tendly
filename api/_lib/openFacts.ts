import type { ItemCategory, NutritionPer100g } from '../../src/types/tendly.ts';

export interface ServerOpenFactsResult {
  barcode: string;
  item_name: string;
  brand: string | null;
  category: ItemCategory;
  source: string;
  raw_ingredients: string[];
  materials: string[];
  recycling_code: string | null;
  nutrition_per_100g: NutritionPer100g | null;
  warnings: string[];
  image_url: string | null;
  ai_summary: string;
}

function splitIngredientsText(text: string): string[] {
  return text
    .replace(/\[|\]|\(|\)/g, ',')
    .split(/[,;•\n]+/)
    .map((s) => s.replace(/^[\s.:*-]+|[\s.:*-]+$/g, '').trim())
    .filter((s) => s.length > 1 && s.length < 120);
}

function cleanOffTag(tag: string): string {
  return tag.replace(/^[a-z]{2}:/, '').replace(/[-_]+/g, ' ').trim();
}

function detectRecyclingFromTags(tags: string[]): string | null {
  const joined = tags.join(' ').toLowerCase();
  if (joined.includes('pvc') || joined.includes('03')) return '#3';
  if (joined.includes('polystyrene') || joined.includes('06') || /\bps\b/.test(joined)) return '#6';
  if (joined.includes('polycarbonate') || joined.includes('07')) return '#7';
  if (joined.includes('polypropylene') || joined.includes('05') || /\bpp\b/.test(joined)) return '#5';
  if (joined.includes('ldpe') || joined.includes('04')) return '#4';
  if (joined.includes('hdpe') || joined.includes('02')) return '#2';
  if (joined.includes('pet') || joined.includes('01')) return '#1';
  return null;
}

export async function lookupOpenFactsBarcode(barcode: string): Promise<ServerOpenFactsResult | null> {
  const cleanBarcode = barcode.replace(/\D/g, '');
  if (!cleanBarcode) return null;

  const endpoints: { url: string; source: string; defaultCategory: ItemCategory }[] = [
    {
      url: `https://world.openfoodfacts.org/api/v2/product/${cleanBarcode}.json`,
      source: 'Open Food Facts',
      defaultCategory: 'food',
    },
    {
      url: `https://world.openbeautyfacts.org/api/v2/product/${cleanBarcode}.json`,
      source: 'Open Beauty Facts',
      defaultCategory: 'product',
    },
    {
      url: `https://world.openproductsfacts.org/api/v2/product/${cleanBarcode}.json`,
      source: 'Open Products Facts',
      defaultCategory: 'material',
    },
  ];

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint.url, {
        headers: { 'User-Agent': 'TendlyWeb/1.0 (https://tendly-sable.vercel.app)' },
      });
      if (!res.ok) continue;

      const data = await res.json();
      if (data?.status !== 1 || !data?.product) continue;

      const product = data.product as Record<string, unknown>;
      const itemName =
        (product.product_name_en as string) ||
        (product.product_name as string) ||
        (product.generic_name as string) ||
        `Product ${cleanBarcode}`;

      const brand = (product.brands as string) || null;
      const ingredientsText =
        (product.ingredients_text_en as string) ||
        (product.ingredients_text as string) ||
        '';

      let rawIngredients = ingredientsText ? splitIngredientsText(ingredientsText) : [];
      if (rawIngredients.length === 0 && Array.isArray(product.ingredients)) {
        rawIngredients = (product.ingredients as Array<Record<string, unknown>>)
          .map((item) => String(item.text ?? '').trim())
          .filter(Boolean);
      }

      const allergenTags = Array.isArray(product.allergens_tags)
        ? (product.allergens_tags as string[]).map(cleanOffTag)
        : [];
      for (const allergen of allergenTags) {
        if (allergen && !rawIngredients.some((i) => i.toLowerCase().includes(allergen.toLowerCase()))) {
          rawIngredients.push(allergen);
        }
      }

      const tracesTags = Array.isArray(product.traces_tags)
        ? (product.traces_tags as string[]).map(cleanOffTag).filter(Boolean)
        : [];
      const warnings: string[] = [];
      if (tracesTags.length > 0) {
        warnings.push(`May contain traces of ${tracesTags.join(', ')}.`);
      }

      const packagingTags = Array.isArray(product.packaging_tags)
        ? (product.packaging_tags as string[]).map(cleanOffTag).filter(Boolean)
        : [];
      const recyclingCode = detectRecyclingFromTags(packagingTags);

      const nutriments = (product.nutriments as Record<string, unknown>) || {};
      const sodiumGrams = typeof nutriments['sodium_100g'] === 'number' ? nutriments['sodium_100g'] : null;
      const saltGrams = typeof nutriments['salt_100g'] === 'number' ? nutriments['salt_100g'] : null;
      const sugarsGrams = typeof nutriments['sugars_100g'] === 'number' ? nutriments['sugars_100g'] : null;
      const addedSugarsGrams =
        typeof nutriments['added-sugars_100g'] === 'number' ? nutriments['added-sugars_100g'] : null;
      const caloriesKcal =
        typeof nutriments['energy-kcal_100g'] === 'number' ? nutriments['energy-kcal_100g'] : null;

      const nutritionPer100g: NutritionPer100g | null =
        sodiumGrams !== null || saltGrams !== null || sugarsGrams !== null || caloriesKcal !== null
          ? {
              sugars_g: sugarsGrams,
              added_sugars_g: addedSugarsGrams,
              sodium_mg: sodiumGrams !== null ? Math.round(sodiumGrams * 1000) : null,
              salt_g: saltGrams,
              calories_kcal: caloriesKcal !== null ? Math.round(caloriesKcal) : null,
            }
          : null;

      return {
        barcode: cleanBarcode,
        item_name: itemName.trim(),
        brand: brand ? brand.split(',')[0].trim() : null,
        category: endpoint.defaultCategory,
        source: endpoint.source,
        raw_ingredients: rawIngredients,
        materials: packagingTags,
        recycling_code: recyclingCode,
        nutrition_per_100g: nutritionPer100g,
        warnings,
        image_url: (product.image_front_small_url as string) || (product.image_front_url as string) || null,
        ai_summary: `Matched barcode ${cleanBarcode} via ${endpoint.source}.`,
      };
    } catch (err) {
      console.error(`OpenFacts lookup failed for ${endpoint.source}:`, err);
    }
  }

  return null;
}
