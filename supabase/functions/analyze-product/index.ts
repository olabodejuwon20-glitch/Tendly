import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { lookupOpenFactsBarcode } from '../_shared/openFacts.ts';
import { evaluateProductSafety } from '../_shared/safetyEngine.ts';
import type { ChildProfile, ItemCategory, NutritionPer100g, ScanMethod } from '../_shared/types.ts';

interface AnalyzeRequest {
  mode: ScanMethod;
  barcode?: string;
  imageBase64?: string;
  mimeType?: string;
  manualText?: string;
  itemNameHint?: string;
  categoryHint?: ItemCategory;
  recyclingCodeHint?: string;
  childId?: string;
  childProfile?: {
    id?: string;
    name?: string;
    birth_date?: string;
    age_months?: number;
    allergies: string[];
    sensitivities: string[];
  };
  persist?: boolean;
}

interface GeminiExtractedLabel {
  item_name: string;
  brand: string | null;
  category: ItemCategory;
  ingredients: string[];
  materials: string[];
  recycling_code: string | null;
  nutrition_per_100g: NutritionPer100g | null;
  warnings: string[];
  ai_summary: string;
}

async function extractWithGeminiVision(params: {
  apiKey: string;
  imageBase64?: string;
  mimeType?: string;
  manualText?: string;
  mode: ScanMethod;
}): Promise<GeminiExtractedLabel> {
  const parts: Array<Record<string, unknown>> = [
    {
      text:
        params.mode === 'material_tag'
          ? 'Extract product name, brand, materials, plastic recycling code (#1 to #7), and safety/age warnings from this product tag or plastic stamp. Do NOT evaluate whether it is safe for a child—only extract factual label entities.'
          : 'Extract product name, brand, category (food, product, or material), full ingredients list, materials, plastic recycling code (#1-#7 if visible), nutrition per 100g (sugars_g, added_sugars_g, sodium_mg, salt_g, calories_kcal), and label warnings from this label. Do NOT determine a safety verdict—only extract exact facts.',
    },
  ];

  if (params.manualText) {
    parts.push({ text: `Label text provided:\n${params.manualText}` });
  }

  if (params.imageBase64) {
    const cleanBase64 = params.imageBase64.replace(/^data:[^;]+;base64,/, '');
    parts.push({
      inlineData: {
        mimeType: params.mimeType || 'image/jpeg',
        data: cleanBase64,
      },
    });
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${params.apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            required: ['item_name', 'category', 'ingredients', 'materials', 'warnings', 'ai_summary'],
            properties: {
              item_name: { type: 'STRING' },
              brand: { type: 'STRING', nullable: true },
              category: { type: 'STRING', enum: ['food', 'product', 'material'] },
              ingredients: { type: 'ARRAY', items: { type: 'STRING' } },
              materials: { type: 'ARRAY', items: { type: 'STRING' } },
              recycling_code: { type: 'STRING', nullable: true },
              nutrition_per_100g: {
                type: 'OBJECT',
                nullable: true,
                properties: {
                  sugars_g: { type: 'NUMBER', nullable: true },
                  added_sugars_g: { type: 'NUMBER', nullable: true },
                  sodium_mg: { type: 'NUMBER', nullable: true },
                  salt_g: { type: 'NUMBER', nullable: true },
                  calories_kcal: { type: 'NUMBER', nullable: true },
                },
              },
              warnings: { type: 'ARRAY', items: { type: 'STRING' } },
              ai_summary: { type: 'STRING' },
            },
          },
        },
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini Vision extraction failed (${response.status}): ${errText}`);
  }

  const payload = await response.json();
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini Vision returned an empty response.');
  }

  return JSON.parse(rawText) as GeminiExtractedLabel;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const body = (await req.json()) as AnalyzeRequest;
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY') ?? '';

    const authHeader = req.headers.get('Authorization') ?? '';
    const userClient =
      supabaseUrl && supabaseAnonKey
        ? createClient(supabaseUrl, supabaseAnonKey, {
            global: { headers: authHeader ? { Authorization: authHeader } : {} },
          })
        : null;

    const serviceClient =
      supabaseUrl && supabaseServiceKey ? createClient(supabaseUrl, supabaseServiceKey) : null;

    let authenticatedUserId: string | null = null;
    let resolvedChild: ChildProfile | null = null;

    if (userClient && authHeader) {
      const { data: userData } = await userClient.auth.getUser();
      authenticatedUserId = userData?.user?.id ?? null;

      if (authenticatedUserId && body.childId) {
        const { data: childRow, error: childErr } = await userClient
          .from('children')
          .select('*')
          .eq('id', body.childId)
          .single();
        if (childErr || !childRow) {
          return jsonResponse({ error: 'Child profile not found or unauthorized.' }, 403);
        }
        resolvedChild = childRow as ChildProfile;
      }
    }

    const safetySubject = resolvedChild ?? body.childProfile;
    if (!safetySubject) {
      return jsonResponse({ error: 'A childId or childProfile is required.' }, 400);
    }

    let extracted: {
      item_name: string;
      brand: string | null;
      category: ItemCategory;
      raw_ingredients: string[];
      materials: string[];
      recycling_code: string | null;
      nutrition_per_100g: NutritionPer100g | null;
      warnings: string[];
      ai_summary: string;
      barcode?: string | null;
      image_url?: string | null;
      source?: string;
    };

    if (body.mode === 'barcode') {
      const cleanBarcode = (body.barcode ?? '').replace(/\D/g, '');
      if (!cleanBarcode) {
        return jsonResponse({ error: 'Valid numeric barcode is required.' }, 400);
      }

      // 1. Check products_cache first
      let cached: Record<string, unknown> | null = null;
      if (serviceClient) {
        const { data: cacheRow } = await serviceClient
          .from('products_cache')
          .select('*')
          .eq('barcode', cleanBarcode)
          .maybeSingle();

        if (cacheRow) {
          const ageMs = Date.now() - new Date(String(cacheRow.fetched_at)).getTime();
          if (ageMs < 30 * 24 * 60 * 60 * 1000) {
            cached = cacheRow;
          }
        }
      }

      if (cached) {
        extracted = {
          item_name: String(cached.item_name),
          brand: (cached.brand as string) ?? null,
          category: (cached.category as ItemCategory) ?? 'food',
          raw_ingredients: (cached.raw_ingredients as string[]) ?? [],
          materials: (cached.materials as string[]) ?? [],
          recycling_code: (cached.recycling_code as string) ?? null,
          nutrition_per_100g: (cached.nutrition_per_100g as NutritionPer100g) ?? null,
          warnings: (cached.warnings as string[]) ?? [],
          image_url: (cached.image_url as string) ?? null,
          barcode: cleanBarcode,
          source: `${String(cached.source ?? 'cache')} (cached)`,
          ai_summary: `Loaded verified product metadata for barcode ${cleanBarcode}.`,
        };
      } else {
        const offProduct = await lookupOpenFactsBarcode(cleanBarcode);
        if (!offProduct) {
          return jsonResponse(
            {
              error: 'Barcode not found in Open Food Facts / Open Beauty Facts. Try OCR Label Scan instead.',
              code: 'BARCODE_NOT_FOUND',
            },
            404
          );
        }

        if (serviceClient) {
          await serviceClient.from('products_cache').upsert({
            barcode: offProduct.barcode,
            item_name: offProduct.item_name,
            brand: offProduct.brand,
            category: offProduct.category,
            source: offProduct.source,
            raw_ingredients: offProduct.raw_ingredients,
            materials: offProduct.materials,
            recycling_code: offProduct.recycling_code,
            nutrition_per_100g: offProduct.nutrition_per_100g,
            warnings: offProduct.warnings,
            image_url: offProduct.image_url,
            fetched_at: new Date().toISOString(),
          });
        }

        extracted = {
          ...offProduct,
          barcode: offProduct.barcode,
        };
      }
    } else {
      // Mode B: OCR Label & Material Tag Scanner
      if (!body.imageBase64 && !body.manualText && !body.recyclingCodeHint) {
        return jsonResponse({ error: 'Provide an image, label text, or recycling code.' }, 400);
      }

      if (geminiApiKey && (body.imageBase64 || body.manualText)) {
        const ocr = await extractWithGeminiVision({
          apiKey: geminiApiKey,
          imageBase64: body.imageBase64,
          mimeType: body.mimeType,
          manualText: body.manualText,
          mode: body.mode,
        });

        extracted = {
          item_name: body.itemNameHint || ocr.item_name || 'Scanned Item',
          brand: ocr.brand ?? null,
          category: body.categoryHint || ocr.category || (body.mode === 'material_tag' ? 'material' : 'food'),
          raw_ingredients: ocr.ingredients ?? [],
          materials: ocr.materials ?? [],
          recycling_code: body.recyclingCodeHint || ocr.recycling_code || null,
          nutrition_per_100g: ocr.nutrition_per_100g ?? null,
          warnings: ocr.warnings ?? [],
          ai_summary: ocr.ai_summary || 'Label extracted via Tendly Vision OCR.',
          source: 'gemini-vision-ocr',
        };
      } else {
        // Fallback when only text/recycling code hint is provided without Gemini key
        const tokens = (body.manualText ?? '')
          .split(/[,;\n]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        extracted = {
          item_name: body.itemNameHint || 'Manual Label Check',
          brand: null,
          category: body.categoryHint || (body.mode === 'material_tag' ? 'material' : 'food'),
          raw_ingredients: body.mode === 'material_tag' ? [] : tokens,
          materials: body.mode === 'material_tag' ? tokens : [],
          recycling_code: body.recyclingCodeHint ?? null,
          nutrition_per_100g: null,
          warnings: [],
          ai_summary: 'Evaluated label tokens directly through Tendly deterministic rules.',
          source: 'manual-rule-check',
        };
      }
    }

    // 3. Deterministic Rule Evaluation (Server-Side)
    const evaluation = evaluateProductSafety(
      {
        item_name: extracted.item_name,
        brand: extracted.brand,
        category: extracted.category,
        ingredients: extracted.raw_ingredients,
        materials: extracted.materials,
        recycling_code: extracted.recycling_code,
        nutrition_per_100g: extracted.nutrition_per_100g,
        warnings: extracted.warnings,
      },
      safetySubject
    );

    const logRecord = {
      child_id: resolvedChild?.id ?? body.childProfile?.id ?? 'demo-child',
      parent_id: resolvedChild?.parent_id ?? authenticatedUserId ?? 'demo-parent',
      item_name: extracted.item_name,
      brand: extracted.brand,
      category: extracted.category,
      scan_method: body.mode,
      verdict: evaluation.verdict,
      triggered_flags: evaluation.triggered_flags,
      raw_ingredients: extracted.raw_ingredients,
      materials: extracted.materials,
      recycling_code: extracted.recycling_code,
      nutrition_per_100g: extracted.nutrition_per_100g,
      warnings: extracted.warnings,
      prep_tips: evaluation.prep_tips,
      ai_summary: extracted.ai_summary,
      barcode: extracted.barcode ?? null,
      image_url: extracted.image_url ?? null,
    };

    if (body.persist !== false && userClient && resolvedChild && authenticatedUserId) {
      const { data: savedLog, error: insertErr } = await userClient
        .from('scan_logs')
        .insert(logRecord)
        .select('*')
        .single();

      if (insertErr) {
        return jsonResponse({ error: `Failed to persist scan log: ${insertErr.message}` }, 500);
      }

      return jsonResponse({
        ...savedLog,
        source: extracted.source,
        age_months: evaluation.age_months,
      });
    }

    return jsonResponse({
      id: crypto.randomUUID(),
      ...logRecord,
      source: extracted.source,
      age_months: evaluation.age_months,
      created_at: new Date().toISOString(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected server error';
    return jsonResponse({ error: message }, 500);
  }
});
