# Current Status & Next Steps

- **Last Updated**: 2026-11-29
- **Current Phase**: **Phase 0 Complete (Product Spec, ADRs, Essentials Matrix, GitHub Repo)** → **Ready for Phase 1 (Next.js PWA Scaffolding)**

---

## 1. Completed

- [x] Defined product philosophy (*fundamentals before individuality*), 4 core features, non-goals, and conceptual data model ([product/concept.md](product/concept.md))
- [x] Finalized project name: **`Staple`** ([product/naming.md](product/naming.md))
- [x] Recorded initial Architecture & Product Decision Records (`ADR 0001`–`0005`) ([adr/README.md](adr/README.md))
- [x] Authored timeless Men's (22 slots) and Women's (25 slots) Essentials Matrix v1 with color and fabric guidelines ([product/essentials-matrix.md](product/essentials-matrix.md))
- [x] Extracted shared cross-project rules into `/Users/a1234/workspace/AGENTS.md` and linked `staple/AGENTS.md`
- [x] Initialized Git repository and connected remote (`https://github.com/donghoon-dev/staple.git`)

---

## 2. Human Action Items

1. **Prepare Gemini API Key (`GEMINI_API_KEY`)**:
   - Generate an API key in [Google AI Studio](https://aistudio.google.com/) (either Free Tier or linked to the monthly $10 Google AI Pro credit so personal photos are excluded from model training). Needed once we wire up Step 3 below.
2. **Confirm Backend Rollout Timing (Supabase)**:
   - Decide whether to create a free-tier Supabase project right away for Phase 1, or scaffold the UI + repository interface with a local mock adapter first and connect Supabase in Step 4.
3. **Review Open Decisions**:
   - Confirm preferences on Auth method and garment image handling in [docs/README.md](README.md#open-decisions).

---

## 3. Next Engineering Steps (Phase 1 MVP)

Any agent picking up from this point should proceed in this order:

1. **Step 1 — Scaffold Next.js (App Router, TypeScript, Tailwind CSS) + Mobile PWA Shell**
   - Mobile bottom navigation (`Closet` / `Check Buy` / `Add (+)` / `Gap & Guide` / `Profile`)
   - Configure `manifest.webmanifest`, icons, and mobile camera capture ergonomics
2. **Step 2 — Codify Domain Types & Essentials Matrix**
   - Translate [product/essentials-matrix.md](product/essentials-matrix.md) into strongly typed TypeScript constants (`src/data/essentials-matrix.ts`) and Zod schemas
3. **Step 3 — Implement Provider-Agnostic AI Layer & Gemini Multimodal Prompts**
   - Garment photo + quick memo → structured label extraction JSON
   - Candidate item photo + body profile + full closet snapshot JSON → Buy-or-Pass verdict, duplicate detection, and outfit pairings
   - Body profile + full closet snapshot JSON + Essentials Matrix → missing staple prioritization & body-appropriate fabric/silhouette advice
4. **Step 4 — Wire Up Supabase (`profiles`, `garments`, `purchase_checks` + Private Storage + RLS)**
