import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { calculateAgeMonths } from '../_shared/safetyEngine.ts';
import type { ChildProfile, ScanResult } from '../_shared/types.ts';

interface ChatRequest {
  childId?: string;
  scanLogId?: string | null;
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  childProfile?: ChildProfile;
  scanContext?: ScanResult | null;
  model?: 'flash' | 'pro';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const body = (await req.json()) as ChatRequest;
    if (!body.message?.trim()) {
      return jsonResponse({ error: 'Message content is required.' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY') ?? '';

    const authHeader = req.headers.get('Authorization') ?? '';
    const userClient =
      supabaseUrl && supabaseAnonKey && authHeader
        ? createClient(supabaseUrl, supabaseAnonKey, {
            global: { headers: { Authorization: authHeader } },
          })
        : null;

    let child: ChildProfile | undefined = body.childProfile;
    let scanLog: ScanResult | null | undefined = body.scanContext;
    let canPersist = false;

    if (userClient) {
      const { data: userData } = await userClient.auth.getUser();
      if (userData?.user && body.childId) {
        const { data: childRow } = await userClient
          .from('children')
          .select('*')
          .eq('id', body.childId)
          .single();

        if (childRow) {
          child = childRow as ChildProfile;
          canPersist = true;
        }

        if (body.scanLogId) {
          const { data: scanRow } = await userClient
            .from('scan_logs')
            .select('*')
            .eq('id', body.scanLogId)
            .single();
          if (scanRow) {
            scanLog = scanRow as ScanResult;
          }
        }
      }
    }

    if (!child) {
      return jsonResponse({ error: 'Child profile context is required.' }, 400);
    }

    const ageMonths = calculateAgeMonths(child.birth_date);

    const scanContextPrompt = scanLog
      ? `
ATTACHED SCAN CONTEXT:
- Item: ${scanLog.item_name}${scanLog.brand ? ` (${scanLog.brand})` : ''}
- Category: ${scanLog.category} via ${scanLog.scan_method}
- Deterministic Verdict: ${scanLog.verdict}
- Triggered Safety Flags: ${JSON.stringify(scanLog.triggered_flags)}
- Ingredients / Materials: ${[...(scanLog.raw_ingredients ?? []), ...(scanLog.materials ?? [])].join(', ') || 'None extracted'}
- Recycling Code: ${scanLog.recycling_code ?? 'N/A'}
- Prep Tips: ${(scanLog.prep_tips ?? []).join(' | ') || 'None'}
`
      : 'No specific scanned item is attached to this turn.';

    const systemInstruction = `You are Tendly AI, a calm, reassuring, evidence-based parenting companion ("Care smarter. Grow together.").

ACTIVE CHILD PROFILE:
- Name: ${child.name}
- Exact Age: ${ageMonths} months (DOB: ${child.birth_date})
- Configured Allergies / Restrictions: ${child.allergies.length ? child.allergies.join(', ') : 'None listed'}
- Configured Material / Chemical Sensitivities: ${child.sensitivities.length ? child.sensitivities.join(', ') : 'None listed'}

${scanContextPrompt}

CORE SAFETY & TONE GUIDELINES:
1. Respect deterministic verdicts unconditionally. If an item's verdict is AVOID due to an infant rule (<12m honey, <12m added sugar, high sodium), choking hazard (<48m), allergen match, or unsafe plastic/chemical (#3 PVC, #6 PS, #7 PC/BPA, phthalates, parabens), NEVER advise overriding it as safe—instead explain why and suggest safer, age-appropriate alternatives free of ${child.name}'s triggers.
2. Tailor every developmental, food-prep, and product suggestion precisely to ${ageMonths} months.
3. Keep answers clear, warm, practical, and concise (bullet points when suggesting swaps or prep steps).
4. Include a brief reminder to consult ${child.name}'s pediatrician for personalized allergy or medical advice when relevant.`;

    if (!geminiApiKey) {
      return jsonResponse({ error: 'GEMINI_API_KEY is not configured in Supabase Edge Function secrets.' }, 503);
    }

    const modelName = body.model === 'pro' ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
    const contents = [
      ...(body.history ?? []).slice(-10).map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.content }],
      })),
      {
        role: 'user',
        parts: [{ text: body.message.trim() }],
      },
    ];

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 700,
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return jsonResponse({ error: `Tendly AI service error (${geminiRes.status}): ${errText}` }, 502);
    }

    const geminiData = await geminiRes.json();
    const replyText =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text ??
      'I could not generate a response right now. Please try again.';

    if (canPersist && userClient && body.childId) {
      await userClient.from('ai_messages').insert([
        {
          child_id: body.childId,
          scan_log_id: body.scanLogId ?? null,
          role: 'user',
          content: body.message.trim(),
        },
        {
          child_id: body.childId,
          scan_log_id: body.scanLogId ?? null,
          role: 'assistant',
          content: replyText,
        },
      ]);
    }

    return jsonResponse({
      role: 'assistant',
      content: replyText,
      child_id: child.id,
      scan_log_id: body.scanLogId ?? null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected chat error';
    return jsonResponse({ error: message }, 500);
  }
});
