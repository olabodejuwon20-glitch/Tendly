import type { ModelMessage } from 'ai';
import { calculateAgeMonths, evaluateProductSafety } from '../src/lib/safetyEngine.ts';
import type { ChildProfile, ScanResult } from '../src/types/tendly.ts';
import { AIProviderError, runLiveChatCompletion } from './_lib/aiClient.ts';

interface ChatBody {
  childProfile: ChildProfile;
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  scanContext?: ScanResult | null;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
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
      const body = (await request.json()) as ChatBody;
      if (!body.message?.trim()) {
        return json({ error: 'Message content is required.' }, 400);
      }
      if (!body.childProfile) {
        return json({ error: 'childProfile is required.' }, 400);
      }

      const child = body.childProfile;
      const ageMonths = calculateAgeMonths(child.birth_date);

      // Re-verify scanContext deterministically on the server so AI guidance never drifts
      let scanBlock = 'No specific scanned item is attached to this turn.';
      if (body.scanContext) {
        const evalResult = evaluateProductSafety(
          {
            item_name: body.scanContext.item_name,
            brand: body.scanContext.brand,
            category: body.scanContext.category,
            ingredients: body.scanContext.raw_ingredients,
            materials: body.scanContext.materials,
            recycling_code: body.scanContext.recycling_code,
            nutrition_per_100g: body.scanContext.nutrition_per_100g,
            warnings: body.scanContext.warnings,
          },
          child
        );

        scanBlock = `ATTACHED SCAN CONTEXT (verified server-side):
- Item: ${body.scanContext.item_name}${body.scanContext.brand ? ` (${body.scanContext.brand})` : ''}
- Category: ${body.scanContext.category} via ${body.scanContext.scan_method}
- Deterministic Verdict: ${evalResult.verdict}
- Triggered Safety Flags: ${
          evalResult.triggered_flags.length
            ? evalResult.triggered_flags.map((f) => `[${f.severity}] ${f.code}: ${f.reason}`).join(' | ')
            : 'None'
        }
- Ingredients / Materials: ${
          [...(body.scanContext.raw_ingredients ?? []), ...(body.scanContext.materials ?? [])].join(', ') ||
          'None extracted'
        }
- Recycling Code: ${body.scanContext.recycling_code ?? 'N/A'}
- Deterministic Prep Tips: ${evalResult.prep_tips.join(' | ') || 'None'}`;
      }

      const instructions = `You are Tendly AI, an intelligent, calm, evidence-based parenting safety companion ("Care smarter. Grow together.").

ACTIVE CHILD PROFILE:
- Name: ${child.name}
- Exact Age: ${ageMonths} months (DOB: ${child.birth_date})
- Allergies & Dietary Restrictions: ${child.allergies.length ? child.allergies.join(', ') : 'None listed'}
- Material & Chemical Sensitivities: ${child.sensitivities.length ? child.sensitivities.join(', ') : 'None listed'}

${scanBlock}

CORE ACCURACY & SAFETY RULES:
1. Never contradict the deterministic verdict. If an item is AVOID due to an age gate (<12m honey, <12m added sugar, high sodium), choking hazard (<48m), allergen match, or unsafe plastic/chemical (#3 PVC, #6 PS, #7 PC/BPA, phthalates, parabens), clearly explain why and provide practical, supermarket-ready alternatives that are 100% free of ${child.name}'s allergies and sensitivities.
2. Tailor every developmental, nutrition, choking-prep, and product recommendation precisely to ${ageMonths} months.
3. Answer directly and accurately—never invent product ingredients that were not extracted. If an ingredient list is missing or incomplete, clearly state what was not verified on the label.
4. Keep formatting crisp, empathetic, and easy to scan on a phone (short paragraphs + concise bullet points with **bold** highlights).
5. Include a brief reminder to consult ${child.name}'s pediatrician for medical or allergy guidance when relevant.`;

      const messages: ModelMessage[] = [
        ...(body.history ?? []).slice(-10).map((turn) => ({
          role: turn.role,
          content: turn.content,
        })),
        { role: 'user', content: body.message.trim() },
      ];

      const { text, model } = await runLiveChatCompletion({
        instructions,
        messages,
      });

      return json({
        role: 'assistant',
        content: text,
        model,
        mode: 'live',
      });
    } catch (error) {
      console.error('tendly-ai-chat failed:', error);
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
        { error: error instanceof Error ? error.message : 'Unexpected chat error' },
        500
      );
    }
  },
};
