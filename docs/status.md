# Current Status & Next Steps

- **Last Updated**: 2026-11-29
- **Current Version**: **v0.1.0** (see `CHANGELOG.md`, roadmap in [ADR 0009](adr/0009-versioning-and-roadmap.md); next release 0.2.0 = sign-in + saved closet)
- **Current Phase**: **Phase 1 In Progress** — Steps 1–3 done (PWA shell, domain types, AI layer, verified against real Gemini); deployed to Vercel; **next: real-phone check, then Step 4 (Supabase; console + Google sign-in configured)**

---

## 1. Completed

### Phase 0
- [x] Product spec, naming, ADRs `0001`–`0005`, Essentials Matrix v1 (Men 22 / Women 25), shared `AGENTS.md`, GitHub remote.

### Phase 1
- [x] **Step 1 — Next.js PWA shell**
  - Next.js 16.4 (App Router, `cacheComponents`, Turbopack), React 19.3, Tailwind v4, TypeScript, npm.
  - `src/app/manifest.ts`, icons generated from `scripts/icon.svg` (`npm run icons` → `public/icons/*`, `src/app/apple-icon.png`, `src/app/icon.svg`).
  - Mobile layout with safe-area insets + fixed bottom nav (`src/components/bottom-nav.tsx`): `/closet`, `/check`, `/add` (center +), `/gaps`, `/profile`. `/` → `/closet` via `redirects()` in `next.config.ts`.
  - `src/components/photo-capture.tsx`: "Take photo" (`capture="environment"`) + "From library" with blob preview.
  - Pages are UI placeholders except `/gaps` (live Tier 1 audit) and `/add` (AI labeling, see Step 3).
- [x] **v0.1.0 release polish**
  - `/privacy` (English policy covering Google account, profile, closet, Gemini processing, Supabase/Vercel storage, deletion via GitHub issue or consent-screen support email). Required for publishing the Google OAuth app.
  - Versioning (ADR 0009): `src/data/changelog.ts` + `CHANGELOG.md` + `package.json` kept in sync by `changelog.test.ts`; `/changelog` page; Profile → About links (What's new, Privacy policy). Shared `src/components/back-link.tsx`.
  - Mobile layout: photo area 4:3 capped at 50dvh, hidden chip scrollbar, no label wrapping, `touch-action: manipulation`; checked at 375px and 320px with no horizontal overflow.
- [x] **Step 2 — Domain types & matrix**
  - `src/data/essentials-matrix.ts`: all 47 slots typed (`EssentialSlotId` union, `getSlotsFor`, `isEssentialSlotId`, duplicate-exempt base tees).
  - `src/domain/schemas.ts`: Zod 4 schemas for Profile, GarmentLabel (AI output), Garment, PurchaseAnalysis/PurchaseCheck. See [product/domain-schema.md](product/domain-schema.md).
  - `src/domain/gaps.ts`: `seasonForDate`, `buildGapReport` (in-season missing first), `isDuplicateRisk` (matrix §4.2).
- [x] **Step 3 — Provider-agnostic AI layer** ([product/ai-layer.md](product/ai-layer.md), [ADR 0006](adr/0006-ai-layer-implementation.md))
  - `src/ai/`: `WardrobeAIProvider` interface, `GeminiProvider` (REST, constrained JSON, `server-only`, model fallback chain + retry), `MockProvider` (used when no key in dev or `AI_PROVIDER=mock`), prompts with gender matrix digest, compact closet/profile snapshot serializers, Zod-gated output parsing.
  - `/add`: photo → client downscale (`src/lib/downscale-image.ts`, ≤1280px JPEG) → `labelGarmentAction` server action → editable `LabelReview` (slot, colors, tone, weight, seasons, fit, role). Save button disabled until Step 4. Gender is a temporary toggle on the page.
  - `analyzePurchase` implemented in both providers but **not wired to `/check`** yet.
  - Shared `src/components/segmented.tsx` (extracted from `/gaps`). `.env.example` added.

## 2. Verification State (Resume Here)

- `npm test` ✅ 21 tests. `npm run lint` ✅. `npx tsc --noEmit` ✅. `npm run build` ✅ (clean `.next`; the earlier Turbopack CSS failure did not reproduce with no config change — if it returns, try `@tailwindcss/postcss` + `postcss.config.mjs` per `node_modules/next/dist/docs/01-app/01-getting-started/11-css.md`).
- `/add` verified end-to-end in a desktop browser with the mock provider **and with real Gemini** (`.env.local` key; synthetic navy tee → "Plain Navy Crewneck T-Shirt", `M-TOP-01`, served by `gemini-3.5-flash` after `3.8-flash` was overloaded, ~30s).
- Free-tier Gemini is flaky right now (2.5-flash retired for new users; 3.8/3.7-flash 503 or hang; 3.5-flash-lite consistently ~1s). See ADR 0006 consequences.
- **Production**: https://staple-rose.vercel.app (Vercel project `staple`, team "donghoon's projects", Hobby; auto-deploys `main`). `GEMINI_API_KEY` set as a Secret env var. `/add` verified on production with real Gemini (~34s: `3.8-flash` failed, served by `3.5-flash`).
- **Not yet verified**: real garment photos (prompt quality), real-phone camera/HEIC + home-screen install.
- Builds need network for `next/font/google` (Geist). Run `npm run dev` via `.claude/launch.json` (`dev`).

---

## 3. Human Action Items

1. ~~`GEMINI_API_KEY`~~ ✅ in `.env.local` (AI Studio project `staple`, key `staple-local`).
2. **Move the `staple` AI Studio project to the paid tier** before sending real photos/body data: claim the Google AI Pro $10/month Cloud credit (Google Developer Program), link the billing account to project `staple`, set a budget alert. Free-tier prompts may be used by Google to improve products.
3. ~~Vercel~~ ✅ deployed ([ADR 0007](adr/0007-vercel-hosting.md)). Env var changes need a **Redeploy** to take effect. `GEMINI_API_KEY` is set for Production and Preview.
4. ~~Supabase + Google sign-in~~ ✅ console setup done ([ADR 0008](adr/0008-supabase-google-auth.md)): project `staple` (ref `wazkqsglzhjnktwnaidu`, Seoul), Google provider enabled, URL config set, `NEXT_PUBLIC_SUPABASE_*` in `.env.local` and Vercel (all environments). Google consent screen is **In production** (Branding: home `https://staple-rose.vercel.app`, privacy `/privacy`, authorized domains `staple-rose.vercel.app` + Supabase ref domain), so any Google account can sign in.
5. **Open Decision #5** in [README.md](README.md#open-decisions): image storage pipeline (recommended: client resize + private Storage bucket).

---

## 4. Next Engineering Steps

1. **Real-phone check** on https://staple-rose.vercel.app: home-screen install, camera capture, HEIC handling, labeling latency.
   - If latency stays ~30s, reorder `GEMINI_MODEL` (e.g. `gemini-3.5-flash-lite` first) or move to the paid tier.
2. **Prompt check with real photos**: label 3–5 real garments; tune `src/ai/prompts.ts` if slot matching/tone is off; revisit model order if latency stays high.
3. **Step 4 — Supabase** (console ready, see Human Action Items 4): `@supabase/ssr` client + Google sign-in page + auth-required proxy, then `profiles`, `garments`, `purchase_checks` + private Storage + RLS (snake_case columns mirroring `domain-schema.md`). Enable Save on `/add`; replace the gender toggles/TODOs in `src/app/add/*` and `src/app/gaps/gap-audit.tsx` with real profile + garments. Needs Open Decision #5. Migrations must `grant` access explicitly (auto-grant is off).
4. **Wire `/check`** (Buy or Pass) to `analyzePurchase` with `toClosetSnapshot` + `toProfileSnapshot`.
5. Optionally add offline/service worker later.
