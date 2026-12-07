import type {
  AIMessage,
  CaregiverMember,
  ChildProfile,
  ItemCategory,
  ScanMethod,
  ScanResult,
} from '../types/tendly';
import { lookupOpenFactsDirect } from './openFactsClient';
import { calculateAgeMonths, evaluateProductSafety } from './safetyEngine';
import { isSupabaseConfigured, supabase } from './supabase';

export interface AnalyzeScanPayload {
  mode: ScanMethod;
  child: ChildProfile;
  barcode?: string;
  imageBase64?: string;
  mimeType?: string;
  manualText?: string;
  itemNameHint?: string;
  categoryHint?: ItemCategory;
  recyclingCodeHint?: string;
  persist?: boolean;
}

export interface SendAIChatPayload {
  child: ChildProfile;
  message: string;
  history: AIMessage[];
  scanContext?: ScanResult | null;
}

function parseManualTokens(text: string): string[] {
  return text
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Generates deterministic, child-aware contextual guidance when running offline
 * or before Supabase Edge Functions + Gemini API secrets are deployed.
 */
function buildLocalContextualReply(payload: SendAIChatPayload): string {
  const { child, message, scanContext } = payload;
  const ageMonths = calculateAgeMonths(child.birth_date);
  const lowerMsg = message.toLowerCase();
  const allergiesText = child.allergies.length ? child.allergies.join(', ') : 'no listed allergies';

  if (scanContext) {
    const flagsSummary = scanContext.triggered_flags
      .map((f) => `- **${f.severity}** (${f.code}): ${f.reason}`)
      .join('\n');

    const safeSwaps: string[] = [];
    if (scanContext.category === 'food') {
      if (child.allergies.includes('dairy')) {
        safeSwaps.push('Unsweetened coconut or oat-milk yogurt fortified with calcium and vitamin D (check for zero added sugar).');
      } else {
        safeSwaps.push('Plain whole-milk Greek yogurt topped with mashed berries or ripe banana.');
      }
      if (child.allergies.includes('peanuts') || child.allergies.includes('tree_nuts')) {
        safeSwaps.push('Sunflower seed butter thinned thinly on whole-grain toast or oat strips.');
      }
      if (ageMonths < 12) {
        safeSwaps.push('Single-ingredient steamed fruit/veg purees or soft mashed avocado with no honey or added salt.');
      }
    } else if (scanContext.category === 'material') {
      safeSwaps.push('Tableware or teethers labeled **#5 PP (Polypropylene)**, **100% food-grade silicone**, **304 stainless steel**, or **tempered glass**.');
    } else {
      safeSwaps.push('Fragrance-free, paraben-free, sulfate-free washes certified for sensitive baby skin.');
    }

    const header =
      scanContext.verdict === 'AVOID'
        ? `For **${child.name}** (${ageMonths}m), Tendly flagged **${scanContext.item_name}** as **AVOID**.`
        : scanContext.verdict === 'CAUTION'
          ? `For **${child.name}** (${ageMonths}m), **${scanContext.item_name}** is rated **CAUTION**.`
          : `**${scanContext.item_name}** passed deterministic checks as **SAFE** for **${child.name}** (${ageMonths}m).`;

    return [
      header,
      flagsSummary ? `\n**Triggered checks:**\n${flagsSummary}` : '',
      scanContext.prep_tips.length
        ? `\n**Age-appropriate prep tips:**\n${scanContext.prep_tips.map((t) => `- ${t}`).join('\n')}`
        : '',
      `\n**Safer alternatives for ${child.name} (${allergiesText}):**\n${safeSwaps.map((s) => `- ${s}`).join('\n')}`,
      `\n*Note: Running in local guidance mode—connect Supabase + Gemini secrets to enable full conversational Tendly AI. Always consult ${child.name}'s pediatrician for medical or allergy advice.*`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  if (lowerMsg.includes('honey')) {
    return ageMonths < 12
      ? `At **${ageMonths} months**, **${child.name}** must avoid all honey (including cooked, baked, or pasteurized honey) until after 12 months due to infant botulism risk. Try mashed ripe banana or unsweetened applesauce for natural sweetness.`
      : `Since **${child.name}** is **${ageMonths} months** old (12m+), small amounts of honey are past the infant botulism window, though keeping added sweeteners minimal under 24 months is still ideal.`;
  }

  if (lowerMsg.includes('chok') || lowerMsg.includes('grape') || lowerMsg.includes('cut') || lowerMsg.includes('prep')) {
    return ageMonths < 48
      ? `At **${ageMonths} months** (under 48m), high-risk shapes like grapes, cherry tomatoes, and large berries should always be **quartered lengthwise** or smashed, and raw carrots/apples steamed soft. Skip popcorn, whole nuts, and sticky globs of nut butter.`
      : `At **${ageMonths} months**, ${child.name} is past the 48-month milestone, though sitting upright while eating and avoiding rushed snacking remains important.`;
  }

  if (lowerMsg.includes('plastic') || lowerMsg.includes('pvc') || lowerMsg.includes('bpa') || lowerMsg.includes('bottle') || lowerMsg.includes('plate')) {
    return `For **${child.name}**'s cups, plates, and toys, look for **#5 PP (Polypropylene)**, **#2 HDPE**, **#4 LDPE**, food-grade silicone, or stainless steel. Avoid **#3 PVC**, **#6 Polystyrene**, and **#7 Polycarbonate** (BPA/BPS), and skip heating food in plastic when possible.`;
  }

  return `Here's a quick check tailored to **${child.name}** (**${ageMonths}m**, allergies: ${allergiesText}):\n- **Food rule focus:** ${ageMonths < 12 ? 'No honey, no added sugars, and keep sodium very low.' : ageMonths < 24 ? 'Minimize added sugars and serve soft, quartered textures.' : 'Watch round/hard choking shapes until 48m and check ingredient labels for hidden allergens.'}\n- **Materials:** Prefer #5 PP, silicone, glass, or stainless steel; avoid #3 PVC, #6 PS, and #7 PC.\n\n*Running in local guidance mode—connect Supabase + Gemini API keys for open-ended Tendly AI conversations.*`;
}

export interface SendAIChatResult {
  content: string;
  mode: 'live' | 'supabase' | 'offline';
  model?: string;
}

export async function analyzeProductInput(
  payload: AnalyzeScanPayload,
  useSupabaseLive: boolean
): Promise<ScanResult> {
  if (useSupabaseLive && isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.functions.invoke('analyze-product', {
      body: {
        mode: payload.mode,
        childId: payload.child.id,
        childProfile: payload.child,
        barcode: payload.barcode,
        imageBase64: payload.imageBase64,
        mimeType: payload.mimeType,
        manualText: payload.manualText,
        itemNameHint: payload.itemNameHint,
        categoryHint: payload.categoryHint,
        recyclingCodeHint: payload.recyclingCodeHint,
        persist: payload.persist ?? true,
      },
    });

    if (!error && data && !data.error) {
      return data as ScanResult;
    }

    if (payload.mode === 'ocr_label' && payload.imageBase64 && !payload.manualText) {
      throw new Error(data?.error || error?.message || 'Vision OCR Edge Function unavailable.');
    }
  }

  // Primary live serverless path on Vercel (/api/analyze-product)
  try {
    const apiRes = await fetch('/api/analyze-product', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: payload.mode,
        barcode: payload.barcode,
        imageBase64: payload.imageBase64,
        mimeType: payload.mimeType,
        manualText: payload.manualText,
        itemNameHint: payload.itemNameHint,
        categoryHint: payload.categoryHint,
        recyclingCodeHint: payload.recyclingCodeHint,
        childProfile: payload.child,
      }),
    });

    const contentType = apiRes.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = (await apiRes.json()) as Record<string, unknown>;
      if (apiRes.ok) {
        const result = json as unknown as ScanResult;
        if (useSupabaseLive && supabase && payload.persist !== false) {
          const saved = await persistScanLogToSupabase(result);
          if (saved) return saved;
        }
        return result;
      }

      // Surface genuine product/AI errors cleanly without silently faking success
      if (apiRes.status !== 404 || json.code === 'BARCODE_NOT_FOUND') {
        const actionNote = typeof json.actionUrl === 'string' ? ` (${json.actionUrl})` : '';
        throw new Error(`${String(json.error || 'Analysis failed')}${actionNote}`);
      }
    }
  } catch (err) {
    // Only fall back on local static Vite dev where /api/* routes don't exist
    const isNetworkOrStaticFallback =
      err instanceof TypeError ||
      (err instanceof Error && /Failed to fetch|NetworkError/i.test(err.message));
    if (!isNetworkOrStaticFallback) {
      throw err;
    }
  }

  // Local / Demo Pipeline fallback when /api/* is unavailable (plain `vite dev`)
  if (payload.mode === 'barcode') {
    const cleanBarcode = (payload.barcode ?? '').replace(/\D/g, '');
    if (!cleanBarcode) {
      throw new Error('Enter a valid numeric barcode (UPC or EAN).');
    }

    const offProduct = await lookupOpenFactsDirect(cleanBarcode);
    if (!offProduct) {
      throw new Error(
        `No product record found for barcode ${cleanBarcode} in Open Food Facts or Open Beauty Facts. Try OCR Label Scan or a preset item.`
      );
    }

    const evaluation = evaluateProductSafety(
      {
        item_name: offProduct.item_name,
        brand: offProduct.brand,
        category: offProduct.category,
        ingredients: offProduct.raw_ingredients,
        materials: offProduct.materials,
        recycling_code: offProduct.recycling_code,
        nutrition_per_100g: offProduct.nutrition_per_100g,
        warnings: offProduct.warnings,
      },
      payload.child
    );

    const result: ScanResult = {
      id: crypto.randomUUID(),
      child_id: payload.child.id,
      parent_id: payload.child.parent_id,
      item_name: offProduct.item_name,
      brand: offProduct.brand,
      category: offProduct.category,
      scan_method: 'barcode',
      verdict: evaluation.verdict,
      triggered_flags: evaluation.triggered_flags,
      raw_ingredients: offProduct.raw_ingredients,
      materials: offProduct.materials,
      recycling_code: offProduct.recycling_code,
      nutrition_per_100g: offProduct.nutrition_per_100g,
      warnings: offProduct.warnings,
      prep_tips: evaluation.prep_tips,
      ai_summary: offProduct.ai_summary,
      barcode: offProduct.barcode,
      image_url: offProduct.image_url,
      source: offProduct.source,
      created_at: new Date().toISOString(),
    };

    if (useSupabaseLive && supabase && payload.persist !== false) {
      const saved = await persistScanLogToSupabase(result);
      if (saved) return saved;
    }

    return result;
  }

  // OCR Label or Material Tag local fallback
  const tokens = parseManualTokens(payload.manualText ?? '');
  const category: ItemCategory =
    payload.categoryHint ?? (payload.mode === 'material_tag' ? 'material' : 'food');

  if (payload.imageBase64 && tokens.length === 0 && !payload.recyclingCodeHint) {
    throw new Error(
      'Photo captured! To run automated Vision OCR on photos, configure Supabase + GEMINI_API_KEY, or enter label text / recycling code below for instant deterministic evaluation.'
    );
  }

  const itemName =
    payload.itemNameHint?.trim() ||
    (payload.recyclingCodeHint ? `Plastic Item (${payload.recyclingCodeHint})` : 'Scanned Label Item');

  const ingredients = category === 'material' ? [] : tokens;
  const materials = category === 'material' ? tokens : [];

  const evaluation = evaluateProductSafety(
    {
      item_name: itemName,
      category,
      ingredients,
      materials,
      recycling_code: payload.recyclingCodeHint ?? null,
    },
    payload.child
  );

  const result: ScanResult = {
    id: crypto.randomUUID(),
    child_id: payload.child.id,
    parent_id: payload.child.parent_id,
    item_name: itemName,
    brand: null,
    category,
    scan_method: payload.mode,
    verdict: evaluation.verdict,
    triggered_flags: evaluation.triggered_flags,
    raw_ingredients: ingredients,
    materials,
    recycling_code: payload.recyclingCodeHint ?? null,
    nutrition_per_100g: null,
    warnings: [],
    prep_tips: evaluation.prep_tips,
    ai_summary: `Evaluated ${tokens.length || 1} extracted label ${category === 'material' ? 'material/code' : 'ingredient'} tokens against ${payload.child.name}'s profile.`,
    source: 'Tendly Deterministic Engine',
    created_at: new Date().toISOString(),
  };

  if (useSupabaseLive && supabase && payload.persist !== false) {
    const saved = await persistScanLogToSupabase(result);
    if (saved) return saved;
  }

  return result;
}

export async function persistScanLogToSupabase(scan: ScanResult): Promise<ScanResult | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('scan_logs')
    .insert({
      child_id: scan.child_id,
      parent_id: scan.parent_id,
      item_name: scan.item_name,
      brand: scan.brand,
      category: scan.category,
      scan_method: scan.scan_method,
      verdict: scan.verdict,
      triggered_flags: scan.triggered_flags,
      raw_ingredients: scan.raw_ingredients,
      materials: scan.materials ?? [],
      recycling_code: scan.recycling_code ?? null,
      nutrition_per_100g: scan.nutrition_per_100g ?? null,
      warnings: scan.warnings ?? [],
      prep_tips: scan.prep_tips,
      ai_summary: scan.ai_summary,
      barcode: scan.barcode ?? null,
      image_url: scan.image_url ?? null,
    })
    .select('*')
    .single();

  if (error || !data) {
    return null;
  }
  return data as ScanResult;
}

export async function sendTendlyAIMessage(
  payload: SendAIChatPayload,
  useSupabaseLive: boolean
): Promise<SendAIChatResult> {
  if (useSupabaseLive && isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.functions.invoke('tendly-ai-chat', {
      body: {
        childId: payload.child.id,
        scanLogId: payload.scanContext?.id ?? null,
        message: payload.message,
        history: payload.history.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
        })),
        childProfile: payload.child,
        scanContext: payload.scanContext ?? null,
      },
    });

    if (!error && data?.content) {
      return { content: String(data.content), mode: 'supabase' };
    }
  }

  // Primary live serverless path on Vercel (/api/tendly-ai-chat)
  try {
    const apiRes = await fetch('/api/tendly-ai-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        childProfile: payload.child,
        message: payload.message,
        history: payload.history.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
        })),
        scanContext: payload.scanContext ?? null,
      }),
    });

    const contentType = apiRes.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = (await apiRes.json()) as Record<string, unknown>;
      if (apiRes.ok && typeof json.content === 'string') {
        return {
          content: json.content,
          mode: 'live',
          model: typeof json.model === 'string' ? json.model : undefined,
        };
      }

      // Surface auth / billing / provider errors clearly unless route itself doesn't exist locally
      if (apiRes.status !== 404) {
        const actionNote = typeof json.actionUrl === 'string' ? ` (${json.actionUrl})` : '';
        throw new Error(`${String(json.error || 'Tendly AI could not respond right now.')}${actionNote}`);
      }
    }
  } catch (err) {
    const isNetworkOrStaticFallback =
      err instanceof TypeError ||
      (err instanceof Error && /Failed to fetch|NetworkError/i.test(err.message));
    if (!isNetworkOrStaticFallback) {
      throw err;
    }
  }

  return {
    content: buildLocalContextualReply(payload),
    mode: 'offline',
  };
}

export async function fetchCaregiversFromSupabase(ownerParentId: string): Promise<CaregiverMember[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from('caregiver_members')
    .select('*')
    .eq('owner_parent_id', ownerParentId)
    .order('created_at', { ascending: false });
  return (data as CaregiverMember[]) ?? [];
}
