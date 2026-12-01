# Current Status & Next Steps

- **Last Updated**: 2026-12-01
- **Current Version**: **v0.9.2** (see `CHANGELOG.md`, roadmap in [ADR 0009](adr/0009-versioning-and-roadmap.md); deployed)
- **Current Phase**: **Pre-1.0 Engineering Complete (0.9.2)** — Core loop (0.1–0.7), QA speed & reliability patch (0.7.4), account deletion + offline PWA shell (0.8.0), saved looks + AI outfit director (0.9.0), Gemini 400 schema hotfix (0.9.1), and wardrobe QoL polish (photo replace, saved garment AI re-label, closet search/season filter/archive, looks grid edit & AI customize, garment-look cleanup, AI error differentiation in 0.9.2); **next: real-phone check & paid Gemini tier → `v1.0.0`**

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
- [x] **v0.9.2 — Photo replace, saved garment AI re-label, closet search/season/archive & looks polish** (no DB migration required)
  - **Photo replacement**: added `Change photo` (`사진 변경`) on `/closet/[id]` (`GarmentDetailClient`) and `/closet/review/[id]` (`ReviewDraft`), opening `ImageCropperModal` with `FULL_CROP` so users can snap or pick a new photo, crop/rotate if desired, and replace it in-place without deleting the garment.
  - **Saved garment AI re-label**: added `relabelGarmentAction` (`src/app/[lang]/closet/actions.ts`), downloading the garment's current photo and running `labelGarment` non-destructively into the edit form (available inside Edit mode and via a one-tap prompt right after replacing a photo).
  - **Closet search, season filter & archive**: added `filterClosetItems` (`src/domain/closet.ts` + `closet.test.ts`), search input + season pills + reset CTA in `ClosetGrid`, `listArchivedGarments` (`src/server/data.ts`), `setGarmentArchivedAction` (`src/app/[lang]/closet/actions.ts`), Archive/Restore controls on `/closet/[id]`, and a collapsible `Archived` drawer in `ClosetShell`.
  - **Looks & garment linkage**: enabled direct edit on Grid cards in `LooksView`, added `Customize` (`수정 후 저장`) prefilling `OutfitBuilder` from `AiOutfitsPanel`, added `listOutfitsForGarment` + `Included looks` links on `/closet/[id]` (opening `/closet?tab=looks&edit=<id>`), and added `planOutfitCleanupForDeletedGarment` in `deleteGarmentAction` with an armed-delete warning.
  - **Error & cache polish**: separated `AIErrorCode` into `rate_limited` (429), `bad_request` (400/403), and `upstream` (5xx/network) in `src/ai/gemini.ts` + `labelErrors`; added missing `revalidatePath("/[lang]/gaps", "page")` to `saveCheckToClosetAction`.
- [x] **v0.9.1 — Fix AI look suggestions Gemini 400 schema limit & photo edit labels** (deployed, no DB migration required)
  - Diagnosed via Vercel Runtime Logs (`icn1` Seoul region confirmed!): embedding random v4 garment UUIDs inside `z.enum` + nested array/string bounds in `outfitSuggestionPlanJsonSchema` triggered `Gemini 400: too many states for serving`.
  - Replaced `outfitSuggestionPlanJsonSchema` with a lean state-safe schema (`z.array(z.string())` without large UUID enums or length bounds) while keeping strict real-closet UUID filtering, deduplication, anchor enforcement, and length clamping in `parseOutfitSuggestionPlan`; also fixed `MockProvider.suggestOutfits` category prefix matching (`startsWith`). Verified live against `gemini-3.5-flash-lite` with 30 random UUIDs (1.87s `200 OK`).
- [x] **v0.9.0 — Saved looks, AI outfit suggestions & editorial copy polish** ([ADR 0016](adr/0016-saved-outfits-and-ai-look-director.md), deployed)
  - Migration `supabase/migrations/20261130040000_outfits.sql` (applied): creates `public.outfits` (`id`, `user_id` with `ON DELETE CASCADE`, `name`, `garment_ids uuid[]`, `seasons`, `occasion`, `memo`, `source`, timestamps) with owner-only RLS and explicit `authenticated` CRUD grants.
  - Pure outfit layout & state helpers (`src/domain/outfits.ts` + `outfits.test.ts`): `arrangeOutfitSlots` (vertical body-order flat-lay with automatic 2-column side slot for outerwear/accessories), `canSuggestOutfits`, `pickNextOutfit` (non-repeating quick pick), and `outfitSuggestionStateKey`.
  - AI outfit director (`suggestOutfits` across `WardrobeAIProvider`, `GeminiProvider`, `MockProvider`, `prompts.ts`, `output.ts`) + Server Actions (`src/server/outfit-actions.ts`: `createOutfitAction`, `updateOutfitAction`, `deleteOutfitAction`, `suggestOutfitsAction`) + DB row mappers (`src/server/rows.ts`).
  - Closet 2-tab UI (`ClosetShell` → `내 옷` / `룩`): reusable `<OutfitBoard />` (`src/components/outfit-board.tsx`), `LooksView` (season/occasion filters, emoji-free `오늘의 착장` quick-pick, Large/Grid toggle), `OutfitBuilder` (live flat-lay preview + category garment picker + edit/two-step delete), `AiOutfitsPanel` (cached AI combinations, optional anchor garment selector, one-tap `내 룩에 저장`), and garment detail CTA (`이 옷으로 룩 제안받기` → `/closet?tab=looks&ai=1&anchor=<id>`).
  - Editorial Korean copy polish: refined `살까 말까` → `구매 판단`, `사세요` → `구매 추천`, `샀어요/안 샀어요` → `구매함/건너뜀`, and kept all UI copy calm and emoji-free.
- [x] **v0.8.0 — In-app account deletion, offline PWA shell & Gemini usage logging** ([ADR 0015](adr/0015-in-app-account-deletion-and-offline-shell.md), deployed)
  - Migration `supabase/migrations/20261130030000_delete_my_account.sql` (applied): adds `public.delete_my_account()` (`security definer`, `set search_path = ''`, granted only to `authenticated`) to delete `auth.users where id = auth.uid()` without introducing an `sb_secret_` key (preserving ADR 0008).
  - Recursive owner-scoped storage cleanup (`src/server/storage-cleanup.ts` + unit tests in `storage-cleanup.test.ts`) removes all files under `<user_id>/...` (including `checks/`) before invoking `delete_my_account()`, then signs out and redirects to `/sign-in?deleted=1` (clearing `staple:*` localStorage caches).
  - Two-step `DeleteAccount` UI on `/profile` with explicit acknowledgement checkbox; Privacy Policy updated (`2026-11-30`) in both English and Korean.
  - Minimal offline PWA shell: bilingual `public/offline.html` + navigation-only `public/sw.js` (never caches auth HTML, Server Actions, `/auth/*`, or signed Storage URLs), registered via `ServiceWorkerRegister`, excluded from `src/proxy.ts`, with `no-cache` headers on `/sw.js` in `next.config.ts`.
  - Server-side `usageMetadata` token logging added to `src/ai/gemini.ts` (model + prompt/output/thinking/total tokens, zero PII/photo data).
- [x] **v0.7.4 — QA speed & reliability patch** (deployed)
  - **Co-located Seoul region**: added `vercel.json` (`"regions": ["icn1"]`) so Vercel functions run in Seoul alongside Supabase (`ap-northeast-2`) instead of default `iad1` ([ADR 0007](adr/0007-vercel-hosting.md)).
  - **DraftWatcher & background queue reliability**: stopped polling on every route change and on public routes (`/privacy`, `/changelog`), eliminated unconditional double `router.refresh()` on `/closet`, added failed-draft toast notifications, added stale-`labeling` (>180s) auto-recovery in `summarizeDraftStatus` (`src/server/rows.ts`, `src/server/draft-actions.ts`), and replaced premature `notifyDraftsChanged()` on relabel with `<ActiveDraftsPing />` (`src/components/active-drafts-ping.tsx`) in `DraftsRow`.
  - **Performance optimizations**: `/check` signs only check photos and garments referenced in recent verdicts (plus newly referenced garments returned from `analyzePurchaseAction`); `/add` uploads up to 3 staged photos in parallel; `ImageCropperModal` caches fetched remote blobs once per session and fetches with `{ mode: "cors", cache: "no-store" }` to avoid iOS Safari CORS cache errors.
  - **Bug & mobile UX fixes**: converted `ProfileForm` inputs to controlled state + added `revalidatePath` in `saveProfileAction`, `confirmDraftAction`, `discardDraftAction`, `relabelDraftAction`, `replaceDraftPhotoAction`, `replaceGarmentPhotoAction` (`/gaps`), and `deleteGarmentAction`; preserved uncropped original photo in `PhotoCapture` (`/check`); keyed `RecommendationsSection` by #1 candidate ID so matrix edits keep the new top card expanded; hid `BottomNav` on `/privacy` & `/changelog` and replaced hardcoded `/profile` back links with `HistoryBackLink`; switched `LanguageSwitch` to 44px-compliant buttons + direct cookie write to prevent `net::ERR_ABORTED` reload races; added `word-break: keep-all` in `globals.css`; used `useId()` in `GarmentMetaFields`.
- [x] **v0.7.3 — Cleaner tabbed Gap & Guide (`/gaps`) UI** (deployed)
  - Split `GapAudit` (`src/app/[lang]/gaps/gap-audit.tsx`) into **Next buys** and **Checklist** tabs with compact season pills and matrix-customize shortcut.
  - Turned `RecommendationsSection` cards into scannable accordions (#1 expanded by default, #2–#4 collapsed with at most 2 signal tags, slot code tucked inside the expanded detail).
  - Replaced 3-line checklist cards with 1-line rows (`Missing / Owned / All` filters, owned garment thumbnails, and tap-to-expand guide/owned links/`Buy or Pass` CTA).
- [x] **v0.7.2 — Category-aware fit/weight & 90° photo rotation** (deployed)
  - Migration `supabase/migrations/20261130020000_nullable_fit_and_weight.sql`: drops `NOT NULL` on `garments.weight_level` and `garments.fit`.
  - Added `categoryHasFitAndWeight` (`src/domain/schemas.ts`): hides and nulls `fit` and `weightLevel` for `footwear` and `accessories` across AI normalization (`src/ai/output.ts`, `prompts.ts`, `snapshot.ts`, `mock.ts`), DB row mapping (`src/server/rows.ts`), `LabelReview`, `/closet/[id]`, and `/check` results.
  - Added 90° clockwise rotation (`renderRotatedPreview`, `cropImageForAI(..., turns)`, `nextQuarterTurn`, `rotatedDimensions` in `src/lib/downscale-image.ts`) and a `↻ 90°` button in `ImageCropperModal` (`src/components/image-cropper.tsx`).
- [x] **v0.7.1 — `/add` local staging grid & explicit AI send** (deployed)
  - Refactored `src/app/[lang]/add/add-photos.tsx` so newly snapped/selected photos stay locally in a 2-column staging grid (`status: "staged"`) until the user explicitly taps **Start AI labeling (N photos)**.
  - Each staged photo supports in-place **Crop** (always preserving the original uncropped blob for clean re-cropping) and **Remove (✕)**, plus one-tap retry for failed uploads; removed the redundant single-photo `Crop & add 1 photo` button.
- [x] **v0.7.0 — Personal essentials matrix overlay (`/gaps`)** ([ADR 0014](adr/0014-recommendations-and-personal-matrix.md), deployed)
  - Migration `supabase/migrations/20261130010000_personal_matrix_overlay.sql`: adds `profiles.matrix_overlay jsonb not null default '{}'::jsonb` and extends `garments.essential_slot_id` check constraint to accept `U-[a-z0-9]{6,12}` alongside canonical `M-*`/`W-*` IDs.
  - Pure overlay resolution (`src/domain/matrix.ts`): `normalizeMatrixOverlay`, `resolveEffectiveMatrix`, `resolveAllMatrixSlots`, `findEffectiveSlot`, `effectiveSlotText`, collision-safe `generateCustomSlotId` (`U-xxxxxx`), and `applyMatrixProposal`.
  - Dynamic effective-matrix wiring across `buildGapReport`, `rankRecommendationCandidates`, `recommendationStateKey` (v2 hash including overlay), `labelGarment` (`label-queue.ts`), `analyzePurchase` (`check-actions.ts`), `recommendEssentials` (`recommendation-actions.ts`), `LabelReview`, `/closet/[id]`, and `/check`.
  - Structured AI diff assistant (`proposeMatrixOverlay` in `WardrobeAIProvider` / `GeminiProvider` / `MockProvider`, `proposeMatrixOverlayAction` & `saveMatrixOverlayAction` in `src/server/matrix-actions.ts`) + full `/gaps` `MatrixEditor` UI (`src/app/[lang]/gaps/matrix-editor.tsx`) with direct hide/promote/custom CRUD, selective AI proposal apply, and two-step reset.
- [x] **v0.6.0 — Personalized recommendations (`/gaps` → `/check`)** ([ADR 0014](adr/0014-recommendations-and-personal-matrix.md), deployed)
  - Deterministic ranking (`rankRecommendationCandidates` in `src/domain/gaps.ts`) ranks missing Tier 1 & Tier 2 slots by tier, current/upcoming season, category balance (`category_gap`), lifestyle affinity (`lifestyle_match`), and complementary closet pairings (`versatile_pairings`), with single-category saturation capping.
  - Deterministic fingerprint (`recommendationStateKey`) hashes profile + active garments + season + locale across client & server so AI recommendations cache cleanly in `localStorage` without extra DB tables or redundant Gemini calls (with stale-state detection & on-demand refresh).
  - Text-only `recommendEssentials` added to `WardrobeAIProvider`, `GeminiProvider` (optional image in `generate()`), `MockProvider`, `prompts.ts`, and `output.ts` (`parseRecommendationPlan`, `recommendationPlanJsonSchema`) with `RecommendationPlanSchema` validation and closet-ID sanitization.
  - Server Action `generateRecommendationsAction` (`src/server/recommendation-actions.ts`), `/gaps` UI (`recommendations-section.tsx` + expandable Tier 2 checklist in `gap-audit.tsx`), and `/check` query-param pre-fill (`?slot=…&note=…` with dismissible target banner in `buy-or-pass.tsx`).
- [x] **v0.5.2 — Photo crop, optional price & purchase date**
  - Touch/mouse `ImageCropperModal` (`src/components/image-cropper.tsx`) + `cropImageForAI` (`src/lib/downscale-image.ts`) with corner handles, box drag, and 1-tap `Full / Upper / Lower / Shoes` presets.
  - Wired into `/check` (`PhotoCapture` `enableCrop`), `/add` (`Crop & add 1 photo`), `/closet/review/[id]` (`replaceDraftPhotoAction`), and `/closet/[id]` (`replaceGarmentPhotoAction`, uploads to a fresh storage path to work cleanly with INSERT+DELETE RLS and bust caches, then removes the previous file).
  - Optional `price` (free text + quick range chips) and `purchased_on` (native calendar `<input type="date">`) via `GarmentMetaFields` (`src/components/garment-meta-fields.tsx`), schema `supabase/migrations/20261130000000_garment_price_and_purchase_date.sql` (applied & deployed).
  - Closet grid cards now display the category label alongside the staple slot.
- [x] **v0.5.1 — Edit saved garments (`/closet/[id]`)**
  - Added in-place editing on `/closet/[id]` (`GarmentDetailClient` reusing `LabelReview` + note textarea) and `updateGarmentAction` (`src/app/[lang]/closet/actions.ts`, `garmentUpdateToRow` in `src/server/rows.ts`), revalidating Closet, detail, Gap & Guide, and Buy or Pass.
  - Added optional comma-separated secondary colors field to `LabelReview`.
  - Recorded roadmap & architecture for `0.6.0` Recommendations, `0.7.0` Personal Essentials Matrix overlay, and post-1.0 preset sharing/import ([ADR 0014](adr/0014-recommendations-and-personal-matrix.md), [ADR 0009](adr/0009-versioning-and-roadmap.md)).
- [x] **v0.5.0 — Buy or Pass (`/check`)**
  - `AnalyzePurchaseInput.locale`: `analyzePurchasePrompt` (`src/ai/prompts.ts`), `GeminiProvider`, and `MockProvider` now output natural Korean verdict reasons, overlap notes, outfit descriptions, body/fabric assessments, and candidate text when `locale === "ko"` (enums, colors, and garment UUIDs stay unchanged).
  - Persistence (`purchase_checks` table from initial migration): `PurchaseCheckRow` / `checkImagePath` (`<user_id>/checks/<id>.jpg`) / `purchaseCheckFromRow` / `purchaseCheckToRow` in `src/server/rows.ts`; `listPurchaseChecks` / `getPurchaseCheck` in `src/server/data.ts`.
  - Server Actions (`src/server/check-actions.ts`): `analyzePurchaseAction` (calls `analyzePurchase` with `toProfileSnapshot` + `toClosetSnapshot` + locale, uploads downscaled photo to private bucket, inserts `purchase_checks` row), `setCheckActionAction` (`undecided` / `bought` / `skipped`), `saveCheckToClosetAction` (copies photo into `garments` bucket root and inserts into `garments`, marks `bought`, redirects to `/closet/[id]`), `deleteCheckAction` (hard deletes row + storage photo).
  - `/check` UI (`src/app/[lang]/check/page.tsx`, `buy-or-pass.tsx`, `check-result.tsx`): profile-gated (`ProfileRequired`), `PhotoCapture` + optional note, structured verdict card (Strong Buy / Conditional Buy / Pass, duplicate & gap badges, candidate tags, clickable closet overlap & outfit pairing thumbnails, body/fabric fit, decision toggle, one-tap Add to closet, two-step delete), and recent checks history.
- [x] **v0.4.0 — Korean-first i18n** ([ADR 0012](adr/0012-korean-first-i18n.md))
  - Pages live under internal `src/app/[lang]/` (ko, en). `src/lib/supabase/proxy.ts` rewrites `/closet` → `/<staple-locale cookie or ko>/closet` (`localeRewritePath` in `src/i18n/locales.ts`, tested); `/auth/*`, internals and files are not rewritten. Public URLs, PWA `start_url` and OAuth `next` are unchanged.
  - `src/i18n/`: `dictionaries/en.ts` (shape) + `ko.ts` (typed `Dict`), `getT()`/`getLocale()` (server, `next/root-params`), `useT()`/`useLocale()`/`useAppPathname()` (client, via `I18nProvider` in the root layout), `getActionT()` (Server Actions read the cookie), `setLocaleAction`. Metadata via `generateMetadata`.
  - `src/components/language-switch.tsx` on Profile (About → Language) and sign-in; full reload after switching.
  - `src/data/essentials-matrix.ko.ts`: Korean item/fabric/tip for all 47 slots (test enforces coverage) + `colorName()` display map. Stored enums/colors stay English.
  - Labeling passes the locale to the prompt (Korean `title`/`categoryMinor`/`material`); `garment_drafts.error` now stores AI error codes. Draft server actions moved to `src/server/draft-actions.ts`.
  - Korean privacy policy (`privacy/policy-ko.tsx`, same policy as `policy-en.tsx`) and Korean release notes (`ReleaseNote.ko`, test checks item counts match).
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

- **v0.9.2 deployed**: `npm test` ✅ **78 tests across 13 files**. `npm run lint` ✅ (zero warnings). `npm run typecheck` ✅. `npm run build` ✅ (clean `.next`, 36/36 routes). Zero DB migrations required (`garments.archived_at` and `outfits` already exist). Pushed to `origin/main`.
- **v0.9.1 deployed**: `npm test` ✅ **74 tests across 12 files**. `npm run lint` ✅. `npm run typecheck` ✅. `npm run build` ✅ (2.4s, 36/36 routes). Verified live against `gemini-3.5-flash-lite` with 30 random v4 UUIDs (reproduced `400 too many states` on old schema; `200 OK` in 1.87s on new lean schema). Pushed to `origin/main` (no DB migration required).
- **v0.9.0 deployed**: migration `20261130040000_outfits.sql` applied in Supabase and pushed (`60caeac`) to `origin/main`; Vercel confirmed running in Seoul (`icn1`).
- **v0.8.0 deployed**: migration `20261130030000_delete_my_account.sql` applied in Supabase and pushed (`283a645`) to `origin/main`.
- **v0.7.4 deployed**: pushed (`afdb435`) to `origin/main` and auto-deployed on Vercel (Seoul `icn1` region).
- **Live browser QA on production (`v0.7.3`, 2026-11-30)**: checked `https://staple-rose.vercel.app` at 375×812 and 320×568 (zero horizontal overflow, zero console errors, manifest + 5 icons 200 OK). Identified `x-vercel-id: icn1::iad1`, signed-out `DraftWatcher` POSTs & `BottomNav` prefetches on `/privacy`/`/changelog`, `LanguageSwitch` reload abort race, and Korean mid-word wrapping — all fixed in `v0.7.4`. After pushing `v0.7.4`, verify `x-vercel-id` resolves in `icn1::icn1` on production.
- **v0.5.0 locally**: unit tests (AI prompt locale, `MockProvider` overlap/pairing/Korean output, `purchase_checks` row round-trip, changelog sync), lint, typecheck, and production build all pass; signed-in end-to-end check on `/check` (real Gemini + Supabase Storage + `purchase_checks` table) pending live browser/phone test.
- `/add` verified end-to-end in a desktop browser with the mock provider **and with real Gemini** (`.env.local` key; synthetic navy tee → "Plain Navy Crewneck T-Shirt", `M-TOP-01`, served by `gemini-3.5-flash` after `3.8-flash` was overloaded, ~30s).
- Free-tier Gemini is flaky right now (2.5-flash retired for new users; 3.8/3.7-flash 503 or hang; 3.5-flash-lite consistently ~1s). See ADR 0006 consequences.
- **Production**: https://staple-rose.vercel.app (Vercel project `staple`, team "donghoon's projects", Hobby; auto-deploys `main`). `GEMINI_API_KEY` set as a Secret env var. `/add` verified on production with real Gemini (~34s: `3.8-flash` failed, served by `3.5-flash`).
- **v0.4.0 locally** ✅ (dev server; signed-out pages in the built-in browser, signed-in in Chrome): Korean by default, English switch sets the cookie and `<html lang>`, sign-in/privacy/closet/detail/gaps/profile/add translated; a real Gemini label (flash-lite) came back in Korean ("행거" / "기타"), test draft discarded. Production ✅ (2026-11-29, deployed ~40s after push): `<html lang="ko">` by default, `staple-locale=en` cookie serves English, signed-in Closet and Gap & Guide in Korean. Not yet on a phone. Known gap: the review form's main-color field shows the stored English color (kept English for duplicate matching).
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
6. ~~Apply v0.5.2 migration in Supabase SQL Editor~~ ✅ applied & deployed (`20261130000000_garment_price_and_purchase_date.sql`).
7. ~~Apply v0.7.0 migration in Supabase SQL Editor~~ ✅ applied & deployed (`20261130010000_personal_matrix_overlay.sql`).
8. ~~Apply v0.7.2 migration in Supabase SQL Editor~~ ✅ applied & deployed (`20261130020000_nullable_fit_and_weight.sql`).
9. ~~Apply v0.8.0 migration in Supabase SQL Editor~~ ✅ applied & deployed (`20261130030000_delete_my_account.sql`).
10. ~~Apply v0.9.0 migration in Supabase SQL Editor~~ ✅ applied & deployed (`20261130040000_outfits.sql`).

---

## 4. Next Engineering Steps

1. **Real-phone check** on https://staple-rose.vercel.app: home-screen PWA install, iOS Google OAuth return into PWA (ADR 0008), airplane-mode offline shell check (`/sw.js` + `/offline.html`), Closet → Looks (manual builder, quick pick, AI suggestions), camera capture/HEIC, crop & 90° rotation on saved photos (iOS Safari CORS fix), labeling latency.
2. **Prompt check with real photos & v1.0.0 release**: label 3–5 real garments; tune `src/ai/prompts.ts` if slot matching/tone is off; switch Gemini project `staple` to paid tier; once verified on phone, stamp **`v1.0.0`**.
3. **Photo storage capacity check & optional WebP downscale** ([ADR 0010](adr/0010-garment-image-storage.md), [ADR 0013](adr/0013-keep-supabase-primary-defer-drive-backup.md); not urgent). Photos are already downscaled before upload (`src/lib/downscale-image.ts`, longest edge ≤1280px, JPEG ≤900 KB); only that JPEG is stored in the private `garments` bucket, never the original. To do when convenient:
   - Measure real stored sizes (Supabase dashboard → Storage → `garments`, or list object sizes) and estimate how many garments fit in the free 1 GB.
   - Switch client downscale to ~1024px WebP (~50–90 KB/photo) if tighter headroom is wanted; verify Gemini tag quality is unchanged.
   - Record the numbers here and in ADR 0010 consequences; a size change is a PATCH release.
4. **Review real Gemini token logs**: inspect Vercel server logs for `[gemini] usage ...` lines added in `v0.8.0` to confirm real cost per photo/recommendation/check.
5. **Post-1.0 backlog — Opt-in Google Drive wardrobe backup/export & matrix preset sharing** ([ADR 0013](adr/0013-keep-supabase-primary-defer-drive-backup.md), [ADR 0014](adr/0014-recommendations-and-personal-matrix.md)): Supabase stays primary for all in-app views (thumbnail-only + required Drive links rejected). Add an optional Profile action to export/back up closet photos + metadata to a `Staple/` folder in Google Drive (`drive.file` scope) or a downloadable archive, plus matrix preset sharing/import reusing `MatrixOverlaySchema`.
