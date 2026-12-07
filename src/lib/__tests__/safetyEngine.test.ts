import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculateAgeMonths, evaluateProductSafety } from '../safetyEngine';
import type { ChildSafetySubject } from '../safetyEngine';

const currentDir = dirname(fileURLToPath(import.meta.url));

const referenceDate = new Date('2026-12-06T12:00:00Z');

const infant8m: ChildSafetySubject = {
  name: 'Noah',
  age_months: 8,
  allergies: ['dairy'],
  sensitivities: ['fragrance', 'pvc'],
};

const toddler14m: ChildSafetySubject = {
  name: 'Leo',
  age_months: 14,
  allergies: ['dairy', 'peanuts', 'red_40'],
  sensitivities: ['pvc', 'bpa', 'fragrance'],
};

const preschool38m: ChildSafetySubject = {
  name: 'Maya',
  age_months: 38,
  allergies: ['eggs', 'wheat'],
  sensitivities: ['parabens'],
};

const child54m: ChildSafetySubject = {
  name: 'Eli',
  age_months: 54,
  allergies: [],
  sensitivities: [],
};

describe('calculateAgeMonths', () => {
  it('computes exact months accounting for day of month', () => {
    expect(calculateAgeMonths('2025-10-06', referenceDate)).toBe(14);
    expect(calculateAgeMonths('2025-10-15', referenceDate)).toBe(13);
    expect(calculateAgeMonths('2026-11-20', referenceDate)).toBe(0);
    expect(calculateAgeMonths('invalid-date', referenceDate)).toBe(0);
  });
});

describe('Age-based food safety rules', () => {
  it('flags honey as AVOID under 12 months and clears it at 14 months', () => {
    const food = {
      item_name: 'Oat & Honey Graham Bites',
      category: 'food' as const,
      ingredients: ['Oat flour', 'Raw honey', 'Sunflower oil'],
    };

    const infantResult = evaluateProductSafety(food, infant8m);
    expect(infantResult.verdict).toBe('AVOID');
    expect(infantResult.triggered_flags.some((f) => f.code === 'HONEY_UNDER_12M')).toBe(true);

    const toddlerResult = evaluateProductSafety(food, toddler14m);
    expect(toddlerResult.triggered_flags.some((f) => f.code === 'HONEY_UNDER_12M')).toBe(false);
  });

  it('does not trigger false positive on honeydew melon for infants', () => {
    const result = evaluateProductSafety(
      {
        item_name: 'Organic Honeydew Puree',
        category: 'food',
        ingredients: ['Organic honeydew melon', 'Water'],
      },
      infant8m
    );
    expect(result.verdict).toBe('SAFE');
    expect(result.triggered_flags).toHaveLength(0);
  });

  it('flags added sugar as AVOID under 12m and CAUTION between 12-23m', () => {
    const pouch = {
      item_name: 'Berry Breakfast Pouch',
      category: 'food' as const,
      ingredients: ['Strawberries', 'Cane sugar', 'Rice flour'],
    };

    const under12 = evaluateProductSafety(pouch, infant8m);
    expect(under12.verdict).toBe('AVOID');
    expect(under12.triggered_flags.some((f) => f.code === 'ADDED_SUGAR_UNDER_12M')).toBe(true);

    const toddler = evaluateProductSafety(pouch, toddler14m);
    expect(toddler.verdict).toBe('CAUTION');
    expect(toddler.triggered_flags.some((f) => f.code === 'ADDED_SUGAR_UNDER_24M')).toBe(true);
  });

  it('flags high sodium under 12m as AVOID (>=400mg/100g)', () => {
    const result = evaluateProductSafety(
      {
        item_name: 'Salted Cheddar Crackers',
        category: 'food',
        ingredients: ['Corn meal', 'Sea salt'],
        nutrition_per_100g: { sodium_mg: 480 },
      },
      infant8m
    );

    expect(result.verdict).toBe('AVOID');
    expect(result.triggered_flags.some((f) => f.code === 'HIGH_SODIUM_UNDER_12M')).toBe(true);
  });

  it('flags non-modifiable choking hazards as AVOID under 48m and clears at 54m', () => {
    const popcorn = {
      item_name: 'White Cheddar Popcorn',
      category: 'food' as const,
      ingredients: ['Popcorn', 'Sunflower oil'],
    };

    const toddlerResult = evaluateProductSafety(popcorn, preschool38m);
    expect(toddlerResult.verdict).toBe('AVOID');
    expect(toddlerResult.triggered_flags.some((f) => f.code === 'CHOKING_HAZARD_UNDER_48M')).toBe(true);

    const olderResult = evaluateProductSafety(popcorn, child54m);
    expect(olderResult.verdict).toBe('SAFE');
  });

  it('flags modifiable choking foods (grapes) as CAUTION with quartering prep tip under 48m', () => {
    const result = evaluateProductSafety(
      {
        item_name: 'Red Seedless Grapes',
        category: 'food',
        ingredients: ['Grapes'],
      },
      preschool38m
    );

    expect(result.verdict).toBe('CAUTION');
    expect(result.triggered_flags.some((f) => f.code === 'CHOKING_MODIFIABLE_UNDER_48M')).toBe(true);
    expect(result.prep_tips.some((t) => t.toLowerCase().includes('quarter'))).toBe(true);
  });
});

describe('Allergen and artificial dye matching', () => {
  it('matches hidden dairy ingredients like whey and casein', () => {
    const result = evaluateProductSafety(
      {
        item_name: 'Oat Smoothie Bar',
        category: 'food',
        ingredients: ['Rolled oats', 'Whey protein isolate', 'Banana'],
      },
      toddler14m
    );

    expect(result.verdict).toBe('AVOID');
    expect(result.triggered_flags.some((f) => f.code === 'ALLERGEN_DAIRY')).toBe(true);
  });

  it('matches peanut, soy, egg, wheat, and Red 40 dye allergens', () => {
    const dyeResult = evaluateProductSafety(
      {
        item_name: 'Fruit Punch Drops',
        category: 'food',
        ingredients: ['Water', 'Pear juice', 'FD&C Red 40'],
      },
      toddler14m
    );
    expect(dyeResult.verdict).toBe('AVOID');
    expect(dyeResult.triggered_flags.some((f) => f.code === 'ALLERGEN_RED_40')).toBe(true);

    const wheatEggResult = evaluateProductSafety(
      {
        item_name: 'Homestyle Pancakes',
        category: 'food',
        ingredients: ['Enriched wheat flour', 'Whole eggs', 'Water'],
      },
      preschool38m
    );
    expect(wheatEggResult.verdict).toBe('AVOID');
    expect(wheatEggResult.triggered_flags.some((f) => f.code === 'ALLERGEN_WHEAT')).toBe(true);
    expect(wheatEggResult.triggered_flags.some((f) => f.code === 'ALLERGEN_EGGS')).toBe(true);

    const soyChild: ChildSafetySubject = {
      name: 'Sam',
      age_months: 30,
      allergies: ['soy'],
      sensitivities: [],
    };
    const soyResult = evaluateProductSafety(
      {
        item_name: 'Crispy Veggie Squares',
        category: 'food',
        ingredients: ['Rice flour', 'Soy lecithin'],
      },
      soyChild
    );
    expect(soyResult.verdict).toBe('AVOID');
    expect(soyResult.triggered_flags.some((f) => f.code === 'ALLERGEN_SOY')).toBe(true);

    const treeNutChild: ChildSafetySubject = {
      name: 'Nia',
      age_months: 52,
      allergies: ['tree_nuts'],
      sensitivities: [],
    };
    const offNutsTag = evaluateProductSafety(
      {
        item_name: 'Hazelnut Cocoa Spread',
        category: 'food',
        ingredients: ['sugar', 'palm oil', 'milk', 'nuts'],
      },
      treeNutChild
    );
    expect(offNutsTag.verdict).toBe('AVOID');
    expect(offNutsTag.triggered_flags.some((f) => f.code === 'ALLERGEN_TREE_NUTS')).toBe(true);
  });

  it('flags precautionary cross-contact warnings as CAUTION rather than SAFE', () => {
    const result = evaluateProductSafety(
      {
        item_name: 'Sunbutter Oat Bites',
        category: 'food',
        ingredients: ['Oats', 'Sunflower seed butter'],
        warnings: ['May contain traces of peanuts and tree nuts.'],
      },
      toddler14m
    );

    expect(result.verdict).toBe('CAUTION');
    expect(result.triggered_flags.some((f) => f.code === 'ALLERGEN_TRACE_PEANUTS')).toBe(true);
  });
});

describe('Material, plastic recycling code, and chemical rules', () => {
  it('flags #3 PVC, #6 PS, and #7 PC/BPA as AVOID while keeping #5 PP SAFE', () => {
    const pvc = evaluateProductSafety(
      { item_name: 'Soft Bath Duck', category: 'material', recycling_code: '#3', materials: ['PVC'] },
      toddler14m
    );
    expect(pvc.verdict).toBe('AVOID');
    expect(pvc.triggered_flags.some((f) => f.code === 'PLASTIC_3_PVC')).toBe(true);

    const ps = evaluateProductSafety(
      { item_name: 'Takeout Foam Bowl', category: 'material', recycling_code: '#6', materials: ['Polystyrene'] },
      toddler14m
    );
    expect(ps.verdict).toBe('AVOID');
    expect(ps.triggered_flags.some((f) => f.code === 'PLASTIC_6_PS')).toBe(true);

    const pc = evaluateProductSafety(
      { item_name: 'Clear Sippy Cup', category: 'material', recycling_code: '#7', materials: ['Polycarbonate'] },
      toddler14m
    );
    expect(pc.verdict).toBe('AVOID');
    expect(pc.triggered_flags.some((f) => f.code === 'PLASTIC_7_PC_BPA')).toBe(true);

    const pp = evaluateProductSafety(
      { item_name: 'Toddler Divided Plate', category: 'material', recycling_code: '#5', materials: ['Polypropylene'] },
      toddler14m
    );
    expect(pp.verdict).toBe('SAFE');
    expect(pp.triggered_flags).toHaveLength(0);
  });

  it('flags phthalates, parabens, and synthetic fragrance accurately and ignores -free claims', () => {
    const washBad = evaluateProductSafety(
      {
        item_name: 'Bubbly Kids Wash',
        category: 'product',
        ingredients: ['Water', 'Cocamidopropyl betaine', 'Methylparaben', 'Fragrance', 'Dibutyl phthalate'],
      },
      toddler14m
    );
    expect(washBad.verdict).toBe('AVOID');
    expect(washBad.triggered_flags.some((f) => f.code === 'CHEM_PARABENS')).toBe(true);
    expect(washBad.triggered_flags.some((f) => f.code === 'CHEM_PHTHALATES')).toBe(true);
    expect(washBad.triggered_flags.some((f) => f.code === 'CHEM_FRAGRANCE_SENSITIVITY')).toBe(true);

    const washClean = evaluateProductSafety(
      {
        item_name: 'Gentle Baby Lotion (BPA-Free, Paraben-Free, Fragrance-Free)',
        category: 'product',
        ingredients: ['Water', 'Colloidal oatmeal', 'Glycerin', 'Shea butter'],
        warnings: ['Fragrance-free and phthalate-free formula.'],
      },
      toddler14m
    );
    expect(washClean.verdict).toBe('SAFE');
    expect(washClean.triggered_flags).toHaveLength(0);
  });

  it('ignores plant milks, non-dairy creams, and no-added-sugar claims', () => {
    const oatSnack = evaluateProductSafety(
      {
        item_name: 'Organic Oat Milk Smoothie (No Added Sugar)',
        category: 'food',
        ingredients: ['Oat milk', 'Banana puree', 'Coconut cream'],
      },
      infant8m
    );
    expect(oatSnack.verdict).toBe('SAFE');

    const rashCream = evaluateProductSafety(
      {
        item_name: 'Zinc Diaper Rash Cream',
        category: 'product',
        ingredients: ['Zinc oxide', 'Coconut oil', 'Shea butter'],
      },
      infant8m
    );
    expect(rashCream.verdict).toBe('SAFE');
  });

  it('stays in sync with supabase/functions/_shared/safetyEngine.ts and api/_lib/safetyEngine.ts', () => {
    const clientEngine = readFileSync(resolve(currentDir, '../safetyEngine.ts'), 'utf8')
      .replace(/from '\.\.\/types\/tendly';/, "from './types.ts';")
      .trim();
    const edgeEngine = readFileSync(
      resolve(currentDir, '../../../supabase/functions/_shared/safetyEngine.ts'),
      'utf8'
    ).trim();
    const vercelEngine = readFileSync(
      resolve(currentDir, '../../../api/_lib/safetyEngine.ts'),
      'utf8'
    )
      .replace(/from '\.\.\/\.\.\/src\/types\/tendly\.js';/, "from './types.ts';")
      .trim();

    expect(edgeEngine).toBe(clientEngine);
    expect(vercelEngine).toBe(clientEngine);
  });
});
