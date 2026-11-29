# Current Status & Next Steps

- **Last Updated**: 2026-11-29
- **Current Phase**: **Phase 1 In Progress** — Step 1 (PWA shell) and Step 2 (domain types + matrix) done; **next: Step 3 (AI layer)**

---

## 1. Completed

### Phase 0
- [x] Product spec, naming, ADRs `0001`–`0005`, Essentials Matrix v1 (Men 22 / Women 25), shared `AGENTS.md`, GitHub remote.

### Phase 1
- [x] **Step 1 — Next.js PWA shell**
  - Next.js 16.4 (App Router, `cacheComponents`, Turbopack), React 19.3, Tailwind v4, TypeScript, npm.
  - `src/app/manifest.ts`, icons generated from `scripts/icon.svg` (`npm run icons` → `public/icons/*`, `src/app/apple-icon.png`, `src/app/icon.svg`).
  - Mobile layout with safe-area insets + fixed bottom nav (`src/components/bottom-nav.tsx`): `/closet`, `/check`, `/add` (center +), `/gaps`, `/profile`. `/` redirects to `/closet`.
  - `src/components/photo-capture.tsx`: "Take photo" (`capture="environment"`) + "From library" with blob preview.
  - Pages are UI placeholders except `/gaps`, which renders a live Tier 1 audit from the matrix (empty closet, gender/season toggles).
- [x] **Step 2 — Domain types & matrix**
  - `src/data/essentials-matrix.ts`: all 47 slots typed (`EssentialSlotId` union, `getSlotsFor`, `isEssentialSlotId`, duplicate-exempt base tees).
  - `src/domain/schemas.ts`: Zod 4 schemas for Profile, GarmentLabel (AI output), Garment, PurchaseAnalysis/PurchaseCheck. See [product/domain-schema.md](product/domain-schema.md).
  - `src/domain/gaps.ts`: `seasonForDate`, `buildGapReport` (in-season missing first), `isDuplicateRisk` (matrix §4.2).
  - Vitest (`npm test`): 10 tests passing (matrix counts/ID integrity, gap ordering, duplicate rule, schema slot validation).

## 2. Verification State (Resume Here)

- `npm test` ✅ passing. `npm run lint` ✅ clean.
- `npm run build` ❌ **blocker to fix first**: Turbopack internal error while processing `src/app/globals.css` via the scaffolded `@tailwindcss/turbopack` loader rule in `next.config.ts` (`node process exited before we could connect … Failed to write app endpoint /page`). Try: run `npm run dev` to see if it reproduces; check `node_modules/next/dist/docs/` for the Tailwind setup in this Next version; try removing the `turbopack.rules["*.css"]` block and using `@tailwindcss/postcss` + `postcss.config.mjs` instead. (Local Node is v26.5 — also worth testing on Node 24 LTS.)
- Builds need network for `next/font/google` (Geist).
- `npx tsc --noEmit` errors with `Cannot find name 'LayoutProps'` until Next typegen runs; run `npm run build` (or `npx next typegen`) first, then typecheck.
- Not yet tested on a real phone (install to home screen, camera capture).

---

## 3. Human Action Items

1. **Prepare `GEMINI_API_KEY`** (Google AI Studio) — required for Step 3. Put it in `.env.local` (git-ignored; `.env.example` is allowed).
2. **Supabase timing** — create a free-tier project now, or keep a local mock repository until Step 4.
3. **Open Decisions** in [README.md](README.md#open-decisions): Auth method (#4), image pipeline (#5; `PhotoCapture` currently uploads nothing and does no resizing).

---

## 4. Next Engineering Steps

1. **Step 3 — Provider-agnostic AI layer** (`src/ai/`): `WardrobeAIProvider` interface + Gemini adapter (server-only), validate all model output with `GarmentLabelSchema` / `PurchaseAnalysisSchema`; compact closet snapshot serializer (strip URLs/timestamps, ADR 0004). Wire `/add` form (`src/app/add/add-garment-form.tsx`) to label extraction with a tag-review UI.
2. **Step 4 — Supabase**: `profiles`, `garments`, `purchase_checks` + private Storage + RLS (snake_case columns mirroring `domain-schema.md`). Replace the TODO in `src/app/gaps/gap-audit.tsx` with real profile gender + garments.
3. Real-device PWA check; optionally add offline/service worker later.
