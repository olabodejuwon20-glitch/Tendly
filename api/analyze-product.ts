import { evaluateProductSafety } from '../src/lib/safetyEngine.ts';
import type { ChildProfile, ItemCategory, NutritionPer100g, ScanMethod } from '../src/types/tendly.ts';
import { AIProviderError, runLiveLabelExtraction } from './_lib/aiClient.ts';
import { lookupOpenFactsBarcode } from './_lib/openFacts.ts';

interface AnalyzeBody {
  mode: ScanMethod;
  barcode?: string;
  imageBase64?: string;
  mimeType?: string;
  manualText?: string;
  itemNameHint?: string;
  categoryHint?: ItemCategory;
  recyclingCodeHint?: string;
  childProfile: ChildProfile;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parseManualTokens(text: string): string[] {
  return text
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204 });
    }
    if (request.method !== 'POST') {
      return json({ error: 'Method not allowed' }, 405);
    }

    try {
      const body = (await request.json()) as AnalyzeBody;
      if (!body.childProfile) {
        return json({ error: 'childProfile is required.' }, 400);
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
        source: string;
      } | null = null;

      if (body.mode === 'barcode') {
        const cleanBarcode = (body.barcode ?? '').replace(/\D/g, '');
        if (!cleanBarcode) {
          return json({ error: 'Please enter a valid numeric barcode.' }, 400);
        }

        const offProduct = await lookupOpenFactsBarcode(cleanBarcode);
        if (!offProduct) {
          return json(
            {
              error: `Barcode ${cleanBarcode} was not found in Open Food Facts or Open Beauty Facts. Try Label OCR Scan instead.`,
              code: 'BARCODE_NOT_FOUND',
            },
            404
          );
        }

        extracted = {
          ...offProduct,
          barcode: offProduct.barcode,
        };
      } else {
        if (!body.imageBase64 && !body.manualText?.trim() && !body.recyclingCodeHint) {
          return json({ error: 'Provide a label photo, text, or plastic recycling code.' }, 400);
        }

        if (body.imageBase64) {
          const { extracted: ocr, model } = await runLiveLabelExtraction({
            mode: body.mode,
            imageBase64: body.imageBase64,
            mimeType: body.mimeType,
            manualText: body.manualText,
          });

          extracted = {
            item_name: body.itemNameHint?.trim() || ocr.item_name || 'Scanned Item',
            brand: ocr.brand ?? null,
            category: body.categoryHint || ocr.category || (body.mode === 'material_tag' ? 'material' : 'food'),
            raw_ingredients: ocr.ingredients ?? [],
            materials: ocr.materials ?? [],
            recycling_code: body.recyclingCodeHint || ocr.recycling_code || null,
            nutrition_per_100g: ocr.nutrition_per_100g ?? null,
            warnings: ocr.warnings ?? [],
            ai_summary: ocr.ai_summary,
            source: `Tendly Vision OCR (${model})`,
          };
        } else {
          // Try AI parsing for complex prose labels; cleanly fall back to deterministic token splitting
          if (body.manualText && body.manualText.trim().length > 20 && !body.manualText.includes(',')) {
            try {
              const { extracted: ocr, model } = await runLiveLabelExtraction({
                mode: body.mode,
                manualText: body.manualText,
              });
              extracted = {
                item_name: body.itemNameHint?.trim() || ocr.item_name || 'Scanned Label Item',
                brand: ocr.brand ?? null,
                category: body.categoryHint || ocr.category || (body.mode === 'material_tag' ? 'material' : 'food'),
                raw_ingredients: ocr.ingredients ?? [],
                materials: ocr.materials ?? [],
                recycling_code: body.recyclingCodeHint || ocr.recycling_code || null,
                nutrition_per_100g: ocr.nutrition_per_100g ?? null,
                warnings: ocr.warnings ?? [],
                ai_summary: ocr.ai_summary,
                source: `Tendly Live Extractor (${model})`,
              };
            } catch (err) {
              console.error('Optional text AI extraction fallback triggered:', err);
            }
          }

          if (!extracted) {
            const tokens = parseManualTokens(body.manualText ?? '');
            const category: ItemCategory =
              body.categoryHint ?? (body.mode === 'material_tag' ? 'material' : 'food');
            const itemName =
              body.itemNameHint?.trim() ||
              (body.recyclingCodeHint ? `Plastic Item (${body.recyclingCodeHint})` : 'Scanned Label Item');

            extracted = {
              item_name: itemName,
              brand: null,
              category,
              raw_ingredients: category === 'material' ? [] : tokens,
              materials: category === 'material' ? tokens : [],
              recycling_code: body.recyclingCodeHint ?? null,
              nutrition_per_100g: null,
              warnings: [],
              ai_summary: `Evaluated ${tokens.length || 1} label entities through Tendly deterministic rules.`,
              source: 'Tendly Deterministic Engine',
            };
          }
        }
      }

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
        body.childProfile
      );

      return json({
        id: crypto.randomUUID(),
        child_id: body.childProfile.id,
        parent_id: body.childProfile.parent_id,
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
        source: extracted.source,
        age_months: evaluation.age_months,
        created_at: new Date().toISOString(),
      });
    } catch (error) {
      console.error('analyze-product failed:', error);
      if (error instanceof AIProviderError) {
        return json(
          {
            error: error.message,
            code: error.code,
            actionUrl: error.actionUrl,
          },
          error.status
        );
      }
      return json(
        { error: error instanceof Error ? error.message : 'Unexpected analysis error' },
        500
      );
    }
  },
};
