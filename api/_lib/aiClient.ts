import { generateText, Output, type ModelMessage } from 'ai';
import { z } from 'zod';
import type { ItemCategory, NutritionPer100g, ScanMethod } from '../../src/types/tendly.js';

export const GATEWAY_CHAT_MODEL = process.env.AI_GATEWAY_MODEL || 'google/gemini-3.6-flash';

const ExtractedLabelSchema = z.object({
  item_name: z.string(),
  brand: z.string().nullable().default(null),
  category: z.enum(['food', 'product', 'material']),
  ingredients: z.array(z.string()).default([]),
  materials: z.array(z.string()).default([]),
  recycling_code: z.string().nullable().default(null),
  nutrition_per_100g: z
    .object({
      sugars_g: z.number().nullable().optional(),
      added_sugars_g: z.number().nullable().optional(),
      sodium_mg: z.number().nullable().optional(),
      salt_g: z.number().nullable().optional(),
      calories_kcal: z.number().nullable().optional(),
    })
    .nullable()
    .default(null),
  warnings: z.array(z.string()).default([]),
  ai_summary: z.string(),
});

export interface ExtractedLabelOutput {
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

export class AIProviderError extends Error {
  status: number;
  code: string;
  actionUrl?: string;

  constructor(message: string, status = 502, code = 'AI_UNAVAILABLE', actionUrl?: string) {
    super(message);
    this.name = 'AIProviderError';
    this.status = status;
    this.code = code;
    this.actionUrl = actionUrl;
  }
}

function classifyAiError(err: unknown): AIProviderError {
  const message = err instanceof Error ? err.message : String(err);
  const urlMatch = message.match(/https:\/\/vercel\.com\/\S+/);
  const cleanActionUrl = urlMatch?.[0]?.replace(/[.,;)]+$/, '');

  if (/customer_verification_required|credit card|insufficient|balance|402/i.test(message)) {
    return new AIProviderError(
      'Vercel AI Gateway requires account verification or AI credits before serving live LLM requests.',
      402,
      'AI_GATEWAY_VERIFICATION_REQUIRED',
      cleanActionUrl
    );
  }
  if (/unauthenticated|unauthorized|401|403|oidc|api key/i.test(message)) {
    return new AIProviderError(
      'Live AI credentials are not configured yet (enable Vercel AI Gateway OIDC/credits or set GEMINI_API_KEY).',
      401,
      'AI_AUTH_REQUIRED',
      cleanActionUrl
    );
  }
  return new AIProviderError(message || 'Live AI request failed.', 502, 'AI_UNAVAILABLE');
}

async function callDirectGeminiChat(params: {
  apiKey: string;
  instructions: string;
  messages: ModelMessage[];
}): Promise<string> {
  const contents = params.messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: typeof m.content === 'string' ? m.content : JSON.stringify(m.content) }],
  }));

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${params.apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: params.instructions }] },
        contents,
        generationConfig: { temperature: 0.35, maxOutputTokens: 800 },
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new AIProviderError(`Direct Gemini API failed (${response.status}): ${errText}`, response.status);
  }

  const data = await response.json();
  const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!replyText) {
    throw new AIProviderError('Gemini returned an empty response.', 502);
  }
  return String(replyText);
}

async function callDirectGeminiVisionExtract(params: {
  apiKey: string;
  promptText: string;
  imageBase64?: string;
  mimeType?: string;
}): Promise<ExtractedLabelOutput> {
  const parts: Array<Record<string, unknown>> = [{ text: params.promptText }];
  if (params.imageBase64) {
    parts.push({
      inlineData: {
        mimeType: params.mimeType || 'image/jpeg',
        data: params.imageBase64.replace(/^data:[^;]+;base64,/, ''),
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
    throw new AIProviderError(`Gemini Vision failed (${response.status}): ${errText}`, response.status);
  }

  const payload = await response.json();
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new AIProviderError('Gemini Vision returned an empty payload.', 502);
  }

  return ExtractedLabelSchema.parse(JSON.parse(rawText));
}

export async function runLiveChatCompletion(params: {
  instructions: string;
  messages: ModelMessage[];
}): Promise<{ text: string; model: string }> {
  try {
    const { text } = await generateText({
      model: GATEWAY_CHAT_MODEL,
      instructions: params.instructions,
      messages: params.messages,
      temperature: 0.35,
      maxOutputTokens: 800,
    });
    return { text, model: GATEWAY_CHAT_MODEL };
  } catch (gatewayErr) {
    console.error('Vercel AI Gateway chat failed:', gatewayErr);
    const directKey = process.env.GEMINI_API_KEY;
    if (directKey) {
      const text = await callDirectGeminiChat({
        apiKey: directKey,
        instructions: params.instructions,
        messages: params.messages,
      });
      return { text, model: 'gemini-2.5-flash' };
    }
    throw classifyAiError(gatewayErr);
  }
}

export async function runLiveLabelExtraction(params: {
  mode: ScanMethod;
  imageBase64?: string;
  mimeType?: string;
  manualText?: string;
}): Promise<{ extracted: ExtractedLabelOutput; model: string }> {
  const promptText =
    params.mode === 'material_tag'
      ? 'Extract the item_name, brand, category ("material" or "product"), materials list, plastic recycling_code (#1 to #7 if visible), and any safety or small-parts warnings from this product tag/stamp or text. Do NOT evaluate whether it is safe for a child—only extract factual entities.'
      : 'Extract item_name, brand, category ("food", "product", or "material"), full ingredients list, materials list, plastic recycling_code (#1 to #7 if visible), nutrition_per_100g (sugars_g, added_sugars_g, sodium_mg, salt_g, calories_kcal), and label warnings. Do NOT evaluate a safety verdict—only extract exact label facts.';

  const contentParts: Array<
    | { type: 'text'; text: string }
    | { type: 'file'; mediaType: string; data: string }
  > = [{ type: 'text', text: promptText }];

  if (params.manualText?.trim()) {
    contentParts.push({ type: 'text', text: `Label text provided:\n${params.manualText.trim()}` });
  }

  if (params.imageBase64) {
    contentParts.push({
      type: 'file',
      mediaType: params.mimeType || 'image/jpeg',
      data: params.imageBase64.replace(/^data:[^;]+;base64,/, ''),
    });
  }

  try {
    const { output } = await generateText({
      model: GATEWAY_CHAT_MODEL,
      output: Output.object({ schema: ExtractedLabelSchema }),
      messages: [{ role: 'user', content: contentParts }],
      temperature: 0.1,
    });
    return { extracted: output, model: GATEWAY_CHAT_MODEL };
  } catch (gatewayErr) {
    console.error('Vercel AI Gateway Vision OCR failed:', gatewayErr);
    const directKey = process.env.GEMINI_API_KEY;
    if (directKey) {
      const fullPrompt = params.manualText?.trim()
        ? `${promptText}\n\nLabel text provided:\n${params.manualText.trim()}`
        : promptText;
      const extracted = await callDirectGeminiVisionExtract({
        apiKey: directKey,
        promptText: fullPrompt,
        imageBase64: params.imageBase64,
        mimeType: params.mimeType,
      });
      return { extracted, model: 'gemini-2.5-flash' };
    }
    throw classifyAiError(gatewayErr);
  }
}
