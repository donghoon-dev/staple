# Current Status & Next Steps

- **Last Updated**: 2026-11-29
- **Current Version**: **v0.3.0** (see `CHANGELOG.md`, roadmap in [ADR 0009](adr/0009-versioning-and-roadmap.md); next release 0.4.0 = Buy or Pass)
- **Current Phase**: **Phase 1 In Progress** — Steps 1–4 done plus background labeling (0.3.0); **in progress: v0.3.1 Korean UI with English switch ([ADR 0012](adr/0012-korean-first-i18n.md))**, then 0.4.0 Buy or Pass

---

## 0. In Progress — v0.3.1 Korean-first i18n (Resume Here)

Owner request (2026-11-29): use the app in Korean, keep English switchable. Design in [ADR 0012](adr/0012-korean-first-i18n.md). Checklist (tick as each lands in a commit). Draft server actions moved to `src/server/draft-actions.ts` (outside `[lang]`). Version: a language switch is a user-visible feature → ship as **v0.4.0** and shift Buy or Pass to 0.5.0 (ADR 0009 table).

- [x] `src/i18n/` (locales, `en.ts` shape, `ko.ts` satisfies it, `getT()` server via `next/root-params`, `I18nProvider`/`useT()` client, `getActionLocale()` cookie for server actions, `setLocaleAction`)
- [x] Move all pages/layout under `src/app/[lang]/` (keep `auth/callback`, `manifest.ts`, icons at app root); root layout `generateStaticParams` → ko/en, `<html lang>`
- [x] `src/lib/supabase/proxy.ts`: rewrite unprefixed paths to `/<cookie locale or ko>/…`, skip `/auth`, never double-prefix; auth checks on the unprefixed path
- [x] Translate every screen + toasts + action errors; metadata via `generateMetadata`
- [x] Matrix Korean overlay `src/data/essentials-matrix.ko.ts` (+ test: every slot covered); `colorName()` display map
- [x] AI: pass locale to `labelGarmentPrompt` (title/categoryMinor/material in Korean; colors stay English); draft `error` stores the AI error code
- [x] Korean privacy policy + release notes; Profile → Language switch (also on sign-in)
- [ ] Tests/lint/tsc/build ✅ (37 tests, clean build: every page prerendered per locale). **Remaining**: browser check both languages, docs (`domain-schema.md`, `journal.md`), release v0.3.1 (CHANGELOG + changelog.ts + package.json)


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
- [x] **Step 4 — Supabase (v0.2.0)** ([ADR 0008](adr/0008-supabase-google-auth.md), [ADR 0010](adr/0010-garment-image-storage.md))
  - `src/lib/supabase/` (`@supabase/ssr` browser/server clients, env guard) + `src/proxy.ts`: refreshes the session and redirects signed-out visitors to `/sign-in?next=…` (public: `/sign-in`, `/auth/*`, `/privacy`, `/changelog`). `safeNext` blocks open redirects.
  - `/sign-in` (Google via `signInWithOAuth`) → `/auth/callback` (`exchangeCodeForSession`). Bottom nav hidden on auth pages. Sign out on Profile.
  - `src/server/`: `auth.ts` (`getSessionUser` via `getClaims`, `requireUser`), `data.ts` (`getProfile`, `listGarments`, `getGarment`, `signImageUrls`; per-request `cache`), `rows.ts` (snake_case ⇄ domain, Zod-validated, tested).
  - Schema `supabase/migrations/20261129000000_init.sql` applied via the SQL editor: `profiles`, `garments`, `purchase_checks` (owner-only RLS), private `garments` bucket with per-user folder policies. Default privileges gave `anon`/`authenticated` ALL (incl. TRUNCATE) despite auto-grant off → migration revokes, then grants CRUD to `authenticated` only.
  - `/profile` edit form (`saveProfileAction`, `?next=` return). `/add`, `/gaps` require a profile (`ProfileRequired`) and use its gender; labeling now requires login. Save uploads the downscaled JPEG then inserts the row (rollback on failure). `/closet` photo grid with category filters; `/closet/[id]` detail with two-step hard delete.
  - With `cacheComponents`, every session read sits inside `<Suspense>` in the page (no top-level awaits in layouts).
- [x] **v0.3.0 — Background labeling** ([ADR 0011](adr/0011-background-labeling-queue.md))
  - Model order flipped to `gemini-3.5-flash-lite` first (measured ~1s vs 503/timeouts for larger Flash; ADR 0006 update).
  - `garment_drafts` + `claim_garment_draft()` (`supabase/migrations/20261129010000_garment_drafts.sql`, applied). `src/server/label-queue.ts` worker runs in `after()` with the user's client (max 2 concurrent, retries busy errors up to 3 attempts, stale `labeling` > 180s re-queued). Root layout `maxDuration = 300`.
  - `src/app/drafts/actions.ts`: upload, status (polling + recovery kick), confirm (draft id → garment id, then next ready draft), discard, re-label with note.
  - `/add` (`add-photos.tsx`): multi-select / repeated camera shots, sequential downscale + upload. Old single-photo form and `labelGarmentAction` removed; `LabelReview` moved to `src/components/`.
  - Closet "Needs review" row (`drafts-row.tsx`), `/closet/review/[id]` (form keyed by draft id). Global `ToastHost` + `DraftWatcher` (polls every 3s only while drafts are queued/labeling, refreshes Closet, toasts ready count).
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

- `npm test` ✅ 32 tests (v0.3.0). `npm run lint` ✅. `npx tsc --noEmit` ✅. `npm run build` ✅ (clean `.next`; the earlier Turbopack CSS failure did not reproduce with no config change — if it returns, try `@tailwindcss/postcss` + `postcss.config.mjs` per `node_modules/next/dist/docs/01-app/01-getting-started/11-css.md`).
- `/add` verified end-to-end in a desktop browser with the mock provider **and with real Gemini** (`.env.local` key; synthetic navy tee → "Plain Navy Crewneck T-Shirt", `M-TOP-01`, served by `gemini-3.5-flash` after `3.8-flash` was overloaded, ~30s).
- Free-tier Gemini is flaky right now (2.5-flash retired for new users; 3.8/3.7-flash 503 or hang; 3.5-flash-lite consistently ~1s). See ADR 0006 consequences.
- **Production**: https://staple-rose.vercel.app (Vercel project `staple`, team "donghoon's projects", Hobby; auto-deploys `main`). `GEMINI_API_KEY` set as a Secret env var. `/add` verified on production with real Gemini (~34s: `3.8-flash` failed, served by `3.5-flash`).
- **v0.3.0 locally** ✅ (Chrome, signed in): 3 photos at once → all uploaded and labeled by flash-lite within seconds; toast + auto-refreshing Needs review row; confirm moved to the next draft; re-label → queued → ready; discard and garment delete left storage with only the owner's real garment. Production ✅: 2 photos labeled in the background (after() on Vercel) within ~10s, ready toast shown, discards cleaned storage. Leaving Add mid-upload drops photos not yet uploaded (by design; the screen says so). Not yet checked on a phone.
- **v0.2.0 locally** ✅ with the owner signed in (Chrome, localhost): Google sign-in → `/closet`, profile save with `?next=/add`, add → Gemini label → save → grid with signed photo, Gap & Guide shows Owned ×1, detail page, delete removes the row and the storage object. Production: Google sign-in returns to `/profile` and loads the saved profile (2026-11-29). Not yet checked on a phone.
- Supabase server client calls `connection()` first: auth-js reads `Date.now()`, which Cache Components rejects during prerender.
- **Not yet verified**: real garment photos (prompt quality), real-phone camera/HEIC + home-screen install.
- Builds need network for `next/font/google` (Geist). Run `npm run dev` via `.claude/launch.json` (`dev`).

---

## 3. Human Action Items

1. ~~`GEMINI_API_KEY`~~ ✅ in `.env.local` (AI Studio project `staple`, key `staple-local`).
2. **Move the `staple` AI Studio project to the paid tier** before sending real photos/body data: claim the Google AI Pro $10/month Cloud credit (Google Developer Program), link the billing account to project `staple`, set a budget alert. Free-tier prompts may be used by Google to improve products.
3. ~~Vercel~~ ✅ deployed ([ADR 0007](adr/0007-vercel-hosting.md)). Env var changes need a **Redeploy** to take effect. `GEMINI_API_KEY` is set for Production and Preview.
4. ~~Supabase + Google sign-in~~ ✅ console setup done ([ADR 0008](adr/0008-supabase-google-auth.md)): project `staple` (ref `wazkqsglzhjnktwnaidu`, Seoul), Google provider enabled, URL config set, `NEXT_PUBLIC_SUPABASE_*` in `.env.local` and Vercel (all environments). Google consent screen is **In production** (Branding: home `https://staple-rose.vercel.app`, privacy `/privacy`, authorized domains `staple-rose.vercel.app` + Supabase ref domain), so any Google account can sign in.
5. ~~Open Decision #5~~ ✅ client downscale + private bucket ([ADR 0010](adr/0010-garment-image-storage.md)).

---

## 4. Next Engineering Steps

1. **Real-phone check** on https://staple-rose.vercel.app: home-screen install, camera capture, HEIC handling, labeling latency.
   - If latency stays ~30s, reorder `GEMINI_MODEL` (e.g. `gemini-3.5-flash-lite` first) or move to the paid tier.
2. **Prompt check with real photos**: label 3–5 real garments; tune `src/ai/prompts.ts` if slot matching/tone is off; revisit model order if latency stays high.
3. **Verify 0.2.0 on production + phone**: Google sign-in from the home-screen PWA on iOS (must return into the PWA, ADR 0008), profile save, add → save → closet grid → delete.
4. **Wire `/check`** (Buy or Pass) to `analyzePurchase` with `toClosetSnapshot` + `toProfileSnapshot`.
5. Optionally add offline/service worker later.
