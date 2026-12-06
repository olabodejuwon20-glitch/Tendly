# Tendly — Intelligent Parenting Companion (MVP)

**Tendly** (*Care smarter. Grow together.*) provides instant, deterministic safety verification for toddler food, personal care products, toys, and household materials—paired with an age- and allergy-aware AI assistant.

## Key Capabilities

- **Tendly Grow (Child Profiles):** Multi-child switcher (`Leo`, `Maya`, `+ Add Child`) with exact age-in-months (`age_months`) calculation, allergies, dietary triggers, and material/chemical sensitivities.
- **Tendly Scan:**
  - **Mode A — Barcode Lookup:** Live camera scanner (`@zxing/browser`) + manual UPC/EAN lookup querying Open Food Facts, Open Beauty Facts, and Open Products Facts (with Supabase `products_cache`).
  - **Mode B — Label OCR & Material Tag Scanner:** Photo upload/camera capture + plastic recycling code (`#1`–`#7`) selector powered by Gemini Vision OCR (`analyze-product` Edge Function) and deterministic rule evaluation.
- **Deterministic Safety Engine (`src/lib/safetyEngine.ts`):**
  - AI extracts entities; TypeScript rules deterministically decide `SAFE`, `CAUTION`, or `AVOID`.
  - Covers age-gated food rules (`<12m` honey, added sugar, high sodium; `<48m` choking shapes & prep tips), allergen synonym matching (Dairy, Peanuts, Tree Nuts, Eggs, Soy, Wheat/Gluten, Sesame, Fish, Shellfish, Red 40/dyes), and material/chemical rules (`#3 PVC`, `#6 PS`, `#7 PC/BPA`, phthalates, parabens, synthetic fragrance, sulfates).
- **Safety History & Trends:** Child-scoped `Today Timeline`, `Yesterday Timeline`, category filters (`All`, `Food`, `Products`, `Materials`), search, and 7-day Safe Rate visualization.
- **Tendly AI:** Contextual assistant (`tendly-ai-chat` Edge Function) grounded in the active child's profile and optional attached `ScanResult` via 1-tap **"Ask Tendly AI about this item"**.
- **Installable Web App (PWA):** Includes Web App Manifest (`public/manifest.webmanifest`), Service Worker (`public/sw.js`), high-res Forest Green icons (`192x192`, `512x512`, `maskable`, Apple Touch Icon), and in-app install prompt (`beforeinstallprompt` + iOS Safari Add to Home Screen).

## Quick Start (Local Demo Mode)

```bash
npm install
npm run dev
```

Tendly boots immediately into an interactive local demo workspace with live Open Food Facts barcode lookups and full deterministic safety checks—no API keys required to explore.

## Full Stack Setup (Supabase + Gemini)

1. Copy `.env.example` to `.env` and fill in your Supabase project credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
2. Push the PostgreSQL schema & Row-Level Security policies:
   ```bash
   supabase link --project-ref your-project-ref
   supabase db push
   ```
3. Set Edge Function secrets and deploy `analyze-product` and `tendly-ai-chat`:
   ```bash
   supabase secrets set GEMINI_API_KEY=your-gemini-api-key
   supabase functions deploy analyze-product
   supabase functions deploy tendly-ai-chat
   ```

## Deploy to Vercel

Tendly includes [vercel.json](vercel.json) configured for Vite SPA routing and PWA service worker / manifest headers:

```bash
vercel login
vercel --prod
```

## Scripts

- `npm run dev` — Start Vite dev server
- `npm run typecheck` — Run strict TypeScript check (`tsc --noEmit`)
- `npm test` — Run deterministic `safetyEngine` unit tests via Vitest
- `npm run build` — Build production bundle
