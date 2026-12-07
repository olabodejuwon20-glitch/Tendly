import type {
  ChildProfile,
  NutritionPer100g,
  SafetyEvaluationInput,
  SafetyEvaluationOutput,
  SafetyFlag,
  ScanVerdict,
} from '../../src/types/tendly.js';

export interface ChildSafetySubject {
  name?: string;
  birth_date?: string;
  age_months?: number;
  allergies: string[];
  sensitivities: string[];
}

const ALLERGEN_SYNONYMS: Record<string, { label: string; patterns: string[] }> = {
  dairy: {
    label: 'Dairy / Milk',
    patterns: [
      'milk',
      'whole milk',
      'skim milk',
      'nonfat milk',
      'milk powder',
      'milkfat',
      'whey',
      'casein',
      'caseinate',
      'sodium caseinate',
      'lactose',
      'butter',
      'buttermilk',
      'cream',
      'cheese',
      'yogurt',
      'yoghurt',
      'ghee',
      'kefir',
      'dairy',
    ],
  },
  peanuts: {
    label: 'Peanuts',
    patterns: [
      'peanut',
      'peanuts',
      'peanut butter',
      'peanut flour',
      'peanut oil',
      'arachis',
      'arachis oil',
      'groundnut',
    ],
  },
  tree_nuts: {
    label: 'Tree Nuts',
    patterns: [
      'almond',
      'almonds',
      'cashew',
      'cashews',
      'walnut',
      'walnuts',
      'pecan',
      'pecans',
      'hazelnut',
      'hazelnuts',
      'filbert',
      'pistachio',
      'pistachios',
      'macadamia',
      'brazil nut',
      'pine nut',
      'praline',
      'marzipan',
      'tree nut',
      'tree nuts',
      'nuts',
    ],
  },
  eggs: {
    label: 'Eggs',
    patterns: [
      'egg',
      'eggs',
      'egg white',
      'egg yolk',
      'dried egg',
      'albumin',
      'ovalbumin',
      'mayonnaise',
      'meringue',
      'lysozyme',
    ],
  },
  soy: {
    label: 'Soy',
    patterns: [
      'soy',
      'soya',
      'soybean',
      'soybeans',
      'soy lecithin',
      'soya lecithin',
      'soy protein',
      'tofu',
      'edamame',
      'tempeh',
      'miso',
      'tamari',
    ],
  },
  wheat: {
    label: 'Wheat / Gluten',
    patterns: [
      'wheat',
      'wheat flour',
      'whole wheat',
      'enriched wheat',
      'durum',
      'semolina',
      'spelt',
      'farro',
      'kamut',
      'couscous',
      'bulgur',
      'gluten',
      'vital wheat gluten',
      'barley',
      'rye',
      'malt',
      'triticale',
    ],
  },
  gluten: {
    label: 'Gluten',
    patterns: ['gluten', 'wheat', 'barley', 'rye', 'malt', 'triticale', 'spelt', 'semolina', 'durum'],
  },
  sesame: {
    label: 'Sesame',
    patterns: ['sesame', 'sesame seed', 'sesame oil', 'tahini', 'halvah', 'sesamol'],
  },
  fish: {
    label: 'Fish',
    patterns: ['fish', 'salmon', 'tuna', 'cod', 'tilapia', 'haddock', 'pollock', 'anchovy', 'sardine', 'fish sauce'],
  },
  shellfish: {
    label: 'Shellfish',
    patterns: ['shellfish', 'shrimp', 'prawn', 'crab', 'lobster', 'crayfish', 'clam', 'mussel', 'oyster', 'scallop'],
  },
  red_40: {
    label: 'Red 40 / Artificial Dyes',
    patterns: [
      'red 40',
      'red no. 40',
      'red no 40',
      'fd&c red 40',
      'fd&c red no. 40',
      'allura red',
      'e129',
      'yellow 5',
      'yellow no. 5',
      'tartrazine',
      'e102',
      'yellow 6',
      'sunset yellow',
      'e110',
      'blue 1',
      'brilliant blue',
      'e133',
      'blue 2',
      'red 3',
      'erythrosine',
      'artificial color',
      'artificial colors',
      'artificial colour',
      'artificial dye',
    ],
  },
};

const ADDED_SUGAR_PATTERNS = [
  'added sugar',
  'added sugars',
  'cane sugar',
  'organic cane sugar',
  'sugar',
  'brown sugar',
  'raw sugar',
  'powdered sugar',
  'corn syrup',
  'high fructose corn syrup',
  'high-fructose corn syrup',
  'hfcs',
  'glucose syrup',
  'rice syrup',
  'brown rice syrup',
  'agave',
  'agave nectar',
  'maple syrup',
  'molasses',
  'sucrose',
  'fructose',
  'dextrose',
  'maltose',
  'invert sugar',
  'coconut sugar',
];

const NON_MODIFIABLE_CHOKING_PATTERNS = [
  'popcorn',
  'hard candy',
  'lollipop',
  'jawbreaker',
  'cough drop',
  'chewing gum',
  'marshmallow',
  'marshmallows',
  'jelly cup',
  'whole peanut',
  'whole peanuts',
  'whole almond',
  'whole almonds',
  'whole cashew',
  'whole cashews',
  'whole walnut',
  'whole walnuts',
  'whole hazelnut',
  'whole nut',
  'whole nuts',
];

const MODIFIABLE_CHOKING_FOODS: { pattern: string; tip: string }[] = [
  {
    pattern: 'grape',
    tip: 'Quarter whole grapes lengthwise into small pieces before serving to children under 4 years.',
  },
  {
    pattern: 'grapes',
    tip: 'Quarter whole grapes lengthwise into small pieces before serving to children under 4 years.',
  },
  {
    pattern: 'cherry tomato',
    tip: 'Quarter cherry or grape tomatoes lengthwise before serving to children under 4 years.',
  },
  {
    pattern: 'cherry tomatoes',
    tip: 'Quarter cherry or grape tomatoes lengthwise before serving to children under 4 years.',
  },
  {
    pattern: 'hot dog',
    tip: 'Slice hot dogs lengthwise into narrow strips and then into small bite-sized pieces.',
  },
  {
    pattern: 'sausage',
    tip: 'Remove tough casings and slice sausages lengthwise into thin strips.',
  },
  {
    pattern: 'raw carrot',
    tip: 'Steam or cook carrots until soft enough to squish between fingers, or finely grate them.',
  },
  {
    pattern: 'raw apple',
    tip: 'Cook apples until soft, finely grate, or slice paper-thin for toddlers under 4 years.',
  },
  {
    pattern: 'blueberry',
    tip: 'Flatten or smash whole blueberries before serving to younger toddlers.',
  },
  {
    pattern: 'blueberries',
    tip: 'Flatten or smash whole blueberries before serving to younger toddlers.',
  },
  {
    pattern: 'raisin',
    tip: 'Plump raisins in warm water and chop finely, as sticky dried fruit clumps can pose a choking hazard.',
  },
  {
    pattern: 'raisins',
    tip: 'Plump raisins in warm water and chop finely, as sticky dried fruit clumps can pose a choking hazard.',
  },
  {
    pattern: 'peanut butter',
    tip: 'Spread nut or seed butters thinly on toast or thin with water/yogurt; avoid thick spoonfuls.',
  },
  {
    pattern: 'almond butter',
    tip: 'Spread nut or seed butters thinly on toast or thin with water/yogurt; avoid thick spoonfuls.',
  },
];

const SENSITIVITY_ALIASES: Record<string, string[]> = {
  pvc: ['pvc', 'polyvinyl chloride', '#3', 'plastic #3', 'vinyl'],
  bpa: ['bpa', 'bisphenol a', 'bisphenol-a', 'bps', 'bisphenol s', 'polycarbonate', '#7'],
  phthalates: ['phthalate', 'phthalates', 'dbp', 'dehp', 'dep', 'dinp', 'didp', 'bbp'],
  parabens: ['paraben', 'parabens', 'methylparaben', 'ethylparaben', 'propylparaben', 'butylparaben'],
  fragrance: ['fragrance', 'synthetic fragrance', 'parfum', 'perfume'],
  sulfates: ['sulfate', 'sulfates', 'sodium lauryl sulfate', 'sls', 'sodium laureth sulfate', 'sles'],
  essential_oils: ['essential oil', 'essential oils', 'lavender oil', 'tea tree oil', 'eucalyptus', 'peppermint oil', 'camphor'],
};

/**
 * Computes exact whole age in months from an ISO date string (YYYY-MM-DD).
 */
export function calculateAgeMonths(birthDateIso: string, referenceDate: Date = new Date()): number {
  const parsed = new Date(`${birthDateIso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return 0;
  }

  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth();
  const refDay = referenceDate.getUTCDate();

  const birthYear = parsed.getUTCFullYear();
  const birthMonth = parsed.getUTCMonth();
  const birthDay = parsed.getUTCDate();

  let months = (refYear - birthYear) * 12 + (refMonth - birthMonth);
  if (refDay < birthDay) {
    months -= 1;
  }

  return Math.max(0, months);
}

export function formatAgeLabel(ageMonths: number): string {
  if (ageMonths < 12) {
    return `${ageMonths}m`;
  }
  const years = Math.floor(ageMonths / 12);
  const rem = ageMonths % 12;
  return rem === 0 ? `${years}y (${ageMonths}m)` : `${years}y ${rem}m`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

/**
 * Checks whether a term appears positively in text, ignoring negated claims
 * such as "bpa-free", "free of fragrance", "no added sugar", or "without parabens",
 * as well as known non-dairy/botanical compound phrases (e.g., shea butter, oat milk, honeydew).
 */
function hasPositiveMatch(text: string, term: string, category?: string): boolean {
  const lowerText = text.toLowerCase();
  const lowerTerm = term.toLowerCase().trim();
  if (!lowerTerm) return false;

  let sanitized = lowerText;
  if (lowerTerm === 'honey') {
    sanitized = sanitized.replace(/\bhoneydew\b/g, ' ');
  } else if (lowerTerm === 'butter') {
    sanitized = sanitized.replace(
      /\b(peanut|almond|cashew|walnut|pecan|hazelnut|pistachio|sunflower(\s+seed)?|seed|nut|sesame|cocoa|shea|mango|kokum|coconut|apple|pumpkin|cookie|body)\s+butter\b/g,
      ' '
    );
  } else if (lowerTerm === 'milk') {
    sanitized = sanitized.replace(
      /\b(almond|oat|soy|soya|coconut|rice|cashew|hemp|pea|flax|macadamia|hazelnut)\s+milk\b|\bmilk\s+thistle\b/g,
      ' '
    );
  } else if (lowerTerm === 'cream') {
    if (category && category !== 'food') {
      return false;
    }
    sanitized = sanitized.replace(/\b(coconut\s+cream|cream\s+of\s+tartar)\b/g, ' ');
  } else if (lowerTerm === 'nuts') {
    sanitized = sanitized.replace(/\b(soy|soya|tiger|corn|ground)\s+nuts\b/g, ' ');
  }

  const escaped = escapeRegExp(lowerTerm);
  const regex = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'gi');
  let match: RegExpExecArray | null;

  while ((match = regex.exec(sanitized)) !== null) {
    const start = match.index;
    const end = start + lowerTerm.length;

    const before = sanitized.slice(Math.max(0, start - 32), start);
    const after = sanitized.slice(end, Math.min(sanitized.length, end + 18));

    const negatedBefore = /(\bno added|\bno|\bwithout|\bfree of|\b0%|\bzero|\bnon-?)\s*[-:]?\s*$/.test(before);
    const negatedAfter = /^\s*[-:]?\s*(free|absent)\b/.test(after);

    if (!negatedBefore && !negatedAfter) {
      return true;
    }
  }

  return false;
}

function findFirstPositiveMatch(texts: string[], patterns: string[], category?: string): string | null {
  for (const text of texts) {
    for (const pattern of patterns) {
      if (hasPositiveMatch(text, pattern, category)) {
        return pattern;
      }
    }
  }
  return null;
}

function normalizeRecyclingCode(code?: string | null, texts: string[] = []): string | null {
  if (code) {
    const cleaned = code.trim().toUpperCase();
    const numMatch = cleaned.match(/#?\s*0?([1-7])\b/);
    if (numMatch) {
      return `#${numMatch[1]}`;
    }
    if (/\bPVC\b/.test(cleaned)) return '#3';
    if (/\bPS\b|POLYSTYRENE/.test(cleaned)) return '#6';
    if (/\bPC\b|POLYCARBONATE/.test(cleaned)) return '#7';
    if (/\bPP\b|POLYPROPYLENE/.test(cleaned)) return '#5';
    if (/\bLDPE\b/.test(cleaned)) return '#4';
    if (/\bHDPE\b/.test(cleaned)) return '#2';
    if (/\bPETE?\b/.test(cleaned)) return '#1';
  }

  const joined = texts.join(' ');
  const inlineCode = joined.match(/(?:recycling\s*code|plastic|resin|#)\s*#?0?([1-7])\b/i);
  if (inlineCode) {
    return `#${inlineCode[1]}`;
  }
  return null;
}

function extractSodiumMgPer100g(nutrition?: NutritionPer100g | null): number | null {
  if (!nutrition) return null;
  if (typeof nutrition.sodium_mg === 'number' && Number.isFinite(nutrition.sodium_mg)) {
    return nutrition.sodium_mg;
  }
  if (typeof nutrition.salt_g === 'number' && Number.isFinite(nutrition.salt_g)) {
    // Standard nutritional conversion: 1g salt ~= 400mg sodium
    return Math.round(nutrition.salt_g * 400);
  }
  return null;
}

function addUniqueFlag(flags: SafetyFlag[], nextFlag: SafetyFlag): void {
  if (!flags.some((f) => f.code === nextFlag.code)) {
    flags.push(nextFlag);
  }
}

/**
 * Deterministic safety evaluation engine.
 * AI/OCR only extracts entities; this engine deterministically assigns SAFE / CAUTION / AVOID.
 */
export function evaluateProductSafety(
  input: SafetyEvaluationInput,
  child: ChildProfile | ChildSafetySubject,
  referenceDate: Date = new Date()
): SafetyEvaluationOutput {
  const ageMonths =
    typeof (child as ChildSafetySubject).age_months === 'number'
      ? Math.max(0, (child as ChildSafetySubject).age_months!)
      : calculateAgeMonths(child.birth_date ?? '', referenceDate);

  const flags: SafetyFlag[] = [];
  const prepTips = new Set<string>();

  const ingredients = (input.ingredients ?? []).filter(Boolean);
  const materials = (input.materials ?? []).filter(Boolean);
  const warnings = (input.warnings ?? []).filter(Boolean);
  const primaryTexts = [input.item_name, ...ingredients, ...materials];
  const allTexts = [...primaryTexts, ...warnings];
  const recyclingCode = normalizeRecyclingCode(input.recycling_code, allTexts);

  // ------------------------------------------------------------------
  // 1. AGE-BASED FOOD RULES
  // ------------------------------------------------------------------
  if (input.category === 'food') {
    // < 12 months: Honey (infant botulism)
    if (ageMonths < 12) {
      const honeyMatch = findFirstPositiveMatch(primaryTexts, [
        'honey',
        'raw honey',
        'manuka honey',
        'honeycomb',
        'bee honey',
        'honey powder',
      ]);
      if (honeyMatch) {
        addUniqueFlag(flags, {
          code: 'HONEY_UNDER_12M',
          severity: 'AVOID',
          category: 'age_food',
          matched_term: honeyMatch,
          reason:
            'Contains honey, which is unsafe for infants under 12 months due to infant botulism risk (including cooked or baked honey).',
          prep_tip: 'Wait until after 12 months of age before introducing honey or honey-sweetened foods.',
        });
      }
    }

    // Added sugar rules (<12m AVOID, 12-23m CAUTION)
    const sugarMatch = findFirstPositiveMatch(ingredients.length ? ingredients : [input.item_name], ADDED_SUGAR_PATTERNS);
    const hasExplicitAddedSugarNutrition =
      typeof input.nutrition_per_100g?.added_sugars_g === 'number' &&
      input.nutrition_per_100g.added_sugars_g > 0;

    if (sugarMatch || hasExplicitAddedSugarNutrition) {
      if (ageMonths < 12) {
        addUniqueFlag(flags, {
          code: 'ADDED_SUGAR_UNDER_12M',
          severity: 'AVOID',
          category: 'age_food',
          matched_term: sugarMatch ?? `${input.nutrition_per_100g?.added_sugars_g}g added sugar`,
          reason:
            'Contains added sugars/syrups. Pediatric guidelines recommend avoiding added sugars for infants under 12 months.',
          prep_tip: 'Choose unsweetened whole foods or plain purees with no added syrups or cane sugar.',
        });
      } else if (ageMonths < 24) {
        addUniqueFlag(flags, {
          code: 'ADDED_SUGAR_UNDER_24M',
          severity: 'CAUTION',
          category: 'age_food',
          matched_term: sugarMatch ?? `${input.nutrition_per_100g?.added_sugars_g}g added sugar`,
          reason:
            'Contains added sugar. AAP recommends minimizing or avoiding added sugars for children under 24 months.',
          prep_tip: 'Serve sparingly or swap for plain yogurt/oats sweetened naturally with mashed ripe fruit.',
        });
      }
    } else if (
      ageMonths < 12 &&
      typeof input.nutrition_per_100g?.sugars_g === 'number' &&
      input.nutrition_per_100g.sugars_g >= 18
    ) {
      addUniqueFlag(flags, {
        code: 'HIGH_SUGAR_UNDER_12M',
        severity: 'CAUTION',
        category: 'age_food',
        matched_term: `${input.nutrition_per_100g.sugars_g}g sugars/100g`,
        reason: 'High sugar concentration per 100g for an infant under 12 months.',
        prep_tip: 'Offer in small portions alongside protein or healthy fats.',
      });
    }

    // Sodium / Salt rules
    const sodiumMg = extractSodiumMgPer100g(input.nutrition_per_100g);
    const explicitSalt = findFirstPositiveMatch(ingredients, ['salt', 'sea salt', 'table salt', 'sodium chloride']);

    if (ageMonths < 12) {
      if (sodiumMg !== null && sodiumMg >= 400) {
        addUniqueFlag(flags, {
          code: 'HIGH_SODIUM_UNDER_12M',
          severity: 'AVOID',
          category: 'age_food',
          matched_term: `${sodiumMg}mg sodium/100g`,
          reason:
            'High sodium level (>=400mg/100g) exceeds infant kidney capacity under 12 months.',
          prep_tip: 'Look for no-salt-added alternatives under 120mg sodium per 100g.',
        });
      } else if ((sodiumMg !== null && sodiumMg >= 120) || explicitSalt) {
        addUniqueFlag(flags, {
          code: 'SODIUM_UNDER_12M',
          severity: 'CAUTION',
          category: 'age_food',
          matched_term: sodiumMg !== null ? `${sodiumMg}mg sodium/100g` : explicitSalt ?? 'salt',
          reason:
            'Contains added salt or moderate sodium; infants under 12 months need very low sodium intake.',
          prep_tip: 'Keep portions small and balance the rest of the day with zero-salt whole foods.',
        });
      }
    } else if (ageMonths < 36 && sodiumMg !== null && sodiumMg >= 400) {
      addUniqueFlag(flags, {
        code: 'HIGH_SODIUM_TODDLER',
        severity: 'CAUTION',
        category: 'age_food',
        matched_term: `${sodiumMg}mg sodium/100g`,
        reason: 'High sodium concentration (>=400mg/100g) for a toddler under 3 years.',
        prep_tip: 'Limit serving size and pair with fresh low-sodium vegetables or fruit.',
      });
    }

    // Unpasteurized & Caffeine checks
    const unpasteurizedMatch = findFirstPositiveMatch(primaryTexts, ['unpasteurized', 'raw milk']);
    if (unpasteurizedMatch) {
      addUniqueFlag(flags, {
        code: 'UNPASTEURIZED_RISK',
        severity: 'AVOID',
        category: 'age_food',
        matched_term: unpasteurizedMatch,
        reason: 'Unpasteurized products carry foodborne illness risks for infants and young children under 5.',
      });
    }

    const caffeineMatch = findFirstPositiveMatch(primaryTexts, [
      'caffeine',
      'coffee',
      'espresso',
      'guarana',
      'green tea extract',
    ]);
    if (caffeineMatch) {
      addUniqueFlag(flags, {
        code: 'CAFFEINE_CHILD',
        severity: 'AVOID',
        category: 'age_food',
        matched_term: caffeineMatch,
        reason: 'Contains caffeine, which is not recommended for infants or young children.',
      });
    }

    // < 48 months: Choking hazards
    if (ageMonths < 48) {
      const hardChokingMatch = findFirstPositiveMatch(primaryTexts, NON_MODIFIABLE_CHOKING_PATTERNS);
      if (hardChokingMatch) {
        addUniqueFlag(flags, {
          code: 'CHOKING_HAZARD_UNDER_48M',
          severity: 'AVOID',
          category: 'choking',
          matched_term: hardChokingMatch,
          reason: `"${hardChokingMatch}" is a major choking hazard for children under 48 months.`,
          prep_tip: 'Avoid whole nuts, popcorn, marshmallows, and hard candies until age 4+.',
        });
      } else {
        for (const item of MODIFIABLE_CHOKING_FOODS) {
          if (hasPositiveMatch(primaryTexts.join(' | '), item.pattern)) {
            addUniqueFlag(flags, {
              code: 'CHOKING_MODIFIABLE_UNDER_48M',
              severity: 'CAUTION',
              category: 'choking',
              matched_term: item.pattern,
              reason: `Requires age-appropriate preparation to reduce choking risk for children under 48 months.`,
              prep_tip: item.tip,
            });
            break;
          }
        }
      }
    }
  }

  // Toy / product small parts choking hazard (<36m AVOID, 36-47m CAUTION)
  if (input.category !== 'food' && ageMonths < 48) {
    const smallPartsMatch = findFirstPositiveMatch(allTexts, [
      'small parts',
      'choking hazard',
      'not for children under 3',
      'under 36 months',
      'ages 3+',
      '3+ years',
    ]);
    if (smallPartsMatch) {
      if (ageMonths < 36) {
        addUniqueFlag(flags, {
          code: 'SMALL_PARTS_UNDER_36M',
          severity: 'AVOID',
          category: 'choking',
          matched_term: smallPartsMatch,
          reason: 'Label indicates small parts / choking hazard unsafe for children under 36 months.',
        });
      } else {
        addUniqueFlag(flags, {
          code: 'SMALL_PARTS_CHECK_UNDER_48M',
          severity: 'CAUTION',
          category: 'choking',
          matched_term: smallPartsMatch,
          reason: 'Contains small parts warning; supervise closely if child still mouths objects.',
        });
      }
    }
  }

  // ------------------------------------------------------------------
  // 2. DIRECT ALLERGEN & DIETARY MATCHING
  // ------------------------------------------------------------------
  for (const rawAllergy of child.allergies) {
    const key = normalizeToken(rawAllergy);
    const dictEntry = ALLERGEN_SYNONYMS[key];
    const patterns = dictEntry ? dictEntry.patterns : [rawAllergy.trim().toLowerCase()];
    const displayLabel = dictEntry ? dictEntry.label : rawAllergy.trim();

    const directMatch = findFirstPositiveMatch(primaryTexts, patterns, input.category);
    if (directMatch) {
      addUniqueFlag(flags, {
        code: `ALLERGEN_${key.toUpperCase()}`,
        severity: 'AVOID',
        category: 'allergen',
        matched_term: directMatch,
        reason: `Contains "${directMatch}", matching ${child.name ?? 'child'}'s ${displayLabel} profile.`,
      });
      continue;
    }

    // Check precautionary trace warnings
    const traceMatch = findFirstPositiveMatch(warnings, patterns, input.category);
    if (traceMatch) {
      addUniqueFlag(flags, {
        code: `ALLERGEN_TRACE_${key.toUpperCase()}`,
        severity: 'CAUTION',
        category: 'allergen',
        matched_term: traceMatch,
        reason: `Label warning mentions potential traces or cross-contact with ${displayLabel} ("${traceMatch}").`,
      });
    }
  }

  // ------------------------------------------------------------------
  // 3. MATERIAL, PLASTIC RECYCLING CODE & CHEMICAL RULES
  // ------------------------------------------------------------------
  const normalizedSensitivities = new Set(child.sensitivities.map(normalizeToken));

  // Plastic recycling codes #1-#7
  if (recyclingCode === '#3') {
    addUniqueFlag(flags, {
      code: 'PLASTIC_3_PVC',
      severity: 'AVOID',
      category: 'material_chemical',
      matched_term: '#3 PVC',
      reason:
        'Plastic #3 (PVC / Polyvinyl Chloride) frequently contains phthalates and vinyl chloride and is unsafe for teething, food contact, or heating.',
      prep_tip: 'Prefer #5 (PP), #2 (HDPE), #4 (LDPE), food-grade silicone, stainless steel, or glass.',
    });
  } else if (recyclingCode === '#6') {
    addUniqueFlag(flags, {
      code: 'PLASTIC_6_PS',
      severity: 'AVOID',
      category: 'material_chemical',
      matched_term: '#6 PS',
      reason:
        'Plastic #6 (Polystyrene / Styrofoam) can leach styrene, especially when exposed to warm, fatty, or acidic foods.',
      prep_tip: 'Avoid #6 foam/rigid polystyrene for toddler meals; switch to #5 PP, glass, or stainless steel.',
    });
  } else if (recyclingCode === '#7') {
    const explicitlyBpaFree = /\bbpa[-\s]?free\b/i.test(allTexts.join(' '));
    const hasBpaOrPc = Boolean(findFirstPositiveMatch(allTexts, ['polycarbonate', 'bpa', 'bisphenol a', 'bisphenol s']));
    if (explicitlyBpaFree && !hasBpaOrPc) {
      addUniqueFlag(flags, {
        code: 'PLASTIC_7_OTHER_CHECK',
        severity: 'CAUTION',
        category: 'material_chemical',
        matched_term: '#7 (Other)',
        reason:
          'Plastic #7 covers mixed resins. Although labeled BPA-free, verify it is free of BPS/BPF substitutes before heating.',
        prep_tip: 'Use for cold items only or opt for #5 PP, stainless steel, or glass.',
      });
    } else {
      addUniqueFlag(flags, {
        code: 'PLASTIC_7_PC_BPA',
        severity: 'AVOID',
        category: 'material_chemical',
        matched_term: '#7 PC / BPA',
        reason:
          'Plastic #7 often denotes Polycarbonate made with BPA/bisphenols, an endocrine disruptor unsuitable for baby/toddler items.',
        prep_tip: 'Choose clearly labeled #5 PP, #2 HDPE, glass, or food-grade silicone instead.',
      });
    }
  } else if (recyclingCode === '#1') {
    prepTips.add('Plastic #1 (PET) is intended for single cold use—avoid refilling, dishwashing, or microwaving.');
  } else if (recyclingCode === '#2' || recyclingCode === '#4' || recyclingCode === '#5') {
    prepTips.add(`Plastic ${recyclingCode} is widely regarded as food-safe for children; replace if heavily scratched or warped.`);
  }

  // Explicit PVC / PS / Polycarbonate mentions even without #code
  if (recyclingCode !== '#3') {
    const pvcMatch = findFirstPositiveMatch(allTexts, ['pvc', 'polyvinyl chloride']);
    if (pvcMatch) {
      addUniqueFlag(flags, {
        code: 'PLASTIC_3_PVC',
        severity: 'AVOID',
        category: 'material_chemical',
        matched_term: pvcMatch,
        reason: 'Contains PVC (Polyvinyl Chloride), which often uses phthalate plasticizers unsafe for young children.',
      });
    }
  }

  if (recyclingCode !== '#6') {
    const psMatch = findFirstPositiveMatch(allTexts, ['polystyrene', 'styrofoam']);
    if (psMatch) {
      addUniqueFlag(flags, {
        code: 'PLASTIC_6_PS',
        severity: 'AVOID',
        category: 'material_chemical',
        matched_term: psMatch,
        reason: 'Contains Polystyrene (#6 PS), which can leach styrene into food or drinks.',
      });
    }
  }

  // Chemical hazard checks
  const phthalateMatch = findFirstPositiveMatch(allTexts, SENSITIVITY_ALIASES.phthalates);
  if (phthalateMatch) {
    addUniqueFlag(flags, {
      code: 'CHEM_PHTHALATES',
      severity: 'AVOID',
      category: 'material_chemical',
      matched_term: phthalateMatch,
      reason: 'Contains phthalates, which are restricted in children’s products and personal care.',
    });
  }

  const parabenMatch = findFirstPositiveMatch(allTexts, SENSITIVITY_ALIASES.parabens);
  if (parabenMatch) {
    addUniqueFlag(flags, {
      code: 'CHEM_PARABENS',
      severity: 'AVOID',
      category: 'material_chemical',
      matched_term: parabenMatch,
      reason: 'Contains paraben preservatives linked to skin irritation and endocrine concerns.',
    });
  }

  const bpaMatch = findFirstPositiveMatch(allTexts, ['bpa', 'bisphenol a', 'bisphenol-a', 'bps', 'bisphenol s', 'polycarbonate']);
  if (bpaMatch) {
    addUniqueFlag(flags, {
      code: 'CHEM_BPA_BPS',
      severity: 'AVOID',
      category: 'material_chemical',
      matched_term: bpaMatch,
      reason: 'Contains BPA/BPS or polycarbonate resin; avoid for infant and toddler items.',
    });
  }

  const formaldehydeMatch = findFirstPositiveMatch(allTexts, [
    'formaldehyde',
    'dmdm hydantoin',
    'quaternium-15',
    'imidazolidinyl urea',
    'diazolidinyl urea',
  ]);
  if (formaldehydeMatch) {
    addUniqueFlag(flags, {
      code: 'CHEM_FORMALDEHYDE',
      severity: 'AVOID',
      category: 'material_chemical',
      matched_term: formaldehydeMatch,
      reason: 'Contains formaldehyde or a formaldehyde-releasing preservative.',
    });
  }

  const toxicMetalOrPfas = findFirstPositiveMatch(allTexts, ['pfas', 'ptfe', 'teflon', 'lead', 'cadmium', 'mercury']);
  if (toxicMetalOrPfas) {
    addUniqueFlag(flags, {
      code: 'CHEM_TOXIC_SUBSTANCE',
      severity: 'AVOID',
      category: 'material_chemical',
      matched_term: toxicMetalOrPfas,
      reason: `Contains "${toxicMetalOrPfas}", a persistent chemical or heavy metal unsafe for children.`,
    });
  }

  const fragranceMatch = findFirstPositiveMatch(allTexts, SENSITIVITY_ALIASES.fragrance);
  if (fragranceMatch) {
    const hasFragranceSensitivity = normalizedSensitivities.has('fragrance') || normalizedSensitivities.has('synthetic_fragrance');
    addUniqueFlag(flags, {
      code: hasFragranceSensitivity ? 'CHEM_FRAGRANCE_SENSITIVITY' : 'CHEM_SYNTHETIC_FRAGRANCE',
      severity: hasFragranceSensitivity ? 'AVOID' : 'CAUTION',
      category: 'material_chemical',
      matched_term: fragranceMatch,
      reason: hasFragranceSensitivity
        ? `Contains "${fragranceMatch}", matching ${child.name ?? 'child'}'s Fragrance sensitivity.`
        : 'Contains undisclosed fragrance/parfum, which can irritate sensitive baby and toddler skin.',
      prep_tip: 'Opt for fragrance-free, dermatologist-tested formulas when possible.',
    });
  }

  const sulfateMatch = findFirstPositiveMatch(allTexts, SENSITIVITY_ALIASES.sulfates);
  if (sulfateMatch) {
    const hasSulfateSensitivity = normalizedSensitivities.has('sulfates') || normalizedSensitivities.has('sls');
    addUniqueFlag(flags, {
      code: hasSulfateSensitivity ? 'CHEM_SULFATES_SENSITIVITY' : 'CHEM_SULFATES',
      severity: hasSulfateSensitivity ? 'AVOID' : 'CAUTION',
      category: 'material_chemical',
      matched_term: sulfateMatch,
      reason: hasSulfateSensitivity
        ? `Contains "${sulfateMatch}", matching ${child.name ?? 'child'}'s Sulfate sensitivity.`
        : 'Contains harsh sulfates (SLS/SLES) that may dry or irritate delicate skin.',
    });
  }

  const strongEssentialOilMatch = findFirstPositiveMatch(allTexts, ['eucalyptus', 'peppermint oil', 'camphor', 'tea tree oil']);
  const mildEssentialOilMatch = findFirstPositiveMatch(allTexts, ['essential oil', 'essential oils', 'lavender oil']);
  if (strongEssentialOilMatch && ageMonths < 24) {
    addUniqueFlag(flags, {
      code: 'ESSENTIAL_OIL_INFANT',
      severity: 'AVOID',
      category: 'material_chemical',
      matched_term: strongEssentialOilMatch,
      reason: `"${strongEssentialOilMatch}" is not recommended for infants and toddlers under 24 months.`,
    });
  } else if (strongEssentialOilMatch || mildEssentialOilMatch) {
    const matched = strongEssentialOilMatch ?? mildEssentialOilMatch!;
    const hasEoSensitivity = normalizedSensitivities.has('essential_oils');
    addUniqueFlag(flags, {
      code: hasEoSensitivity ? 'ESSENTIAL_OIL_SENSITIVITY' : 'ESSENTIAL_OIL_CAUTION',
      severity: hasEoSensitivity ? 'AVOID' : 'CAUTION',
      category: 'material_chemical',
      matched_term: matched,
      reason: hasEoSensitivity
        ? `Contains "${matched}", matching ${child.name ?? 'child'}'s Essential Oil sensitivity.`
        : 'Contains essential oils; patch-test carefully on young skin.',
    });
  }

  // Custom parent-configured sensitivities not already covered above
  for (const rawSensitivity of child.sensitivities) {
    const key = normalizeToken(rawSensitivity);
    if (['pvc', 'bpa', 'phthalates', 'parabens', 'fragrance', 'synthetic_fragrance', 'sulfates', 'sls', 'essential_oils'].includes(key)) {
      continue;
    }
    const customMatch = findFirstPositiveMatch(allTexts, [rawSensitivity.trim().toLowerCase()]);
    if (customMatch) {
      addUniqueFlag(flags, {
        code: `SENSITIVITY_${key.toUpperCase()}`,
        severity: 'AVOID',
        category: 'material_chemical',
        matched_term: customMatch,
        reason: `Contains "${customMatch}", matching ${child.name ?? 'child'}'s configured sensitivity (${rawSensitivity}).`,
      });
    }
  }

  // Collect prep tips from flags
  for (const flag of flags) {
    if (flag.prep_tip) {
      prepTips.add(flag.prep_tip);
    }
  }

  // Aggregate final deterministic verdict
  let verdict: ScanVerdict = 'SAFE';
  if (flags.some((f) => f.severity === 'AVOID')) {
    verdict = 'AVOID';
  } else if (flags.some((f) => f.severity === 'CAUTION')) {
    verdict = 'CAUTION';
  }

  return {
    verdict,
    triggered_flags: flags,
    prep_tips: Array.from(prepTips),
    age_months: ageMonths,
  };
}
