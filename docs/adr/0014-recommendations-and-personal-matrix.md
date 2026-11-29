# 0014. Personalized Recommendations (0.6.0) and Overlay-Based Personal Matrix (0.7.0)

- **Date**: 2026-11-30
- **Category**: Product & Engineering
- **Status**: Accepted

## Context

After shipping Buy or Pass (`v0.5.0`), three product questions surfaced:

1. **No proactive recommendation**: Buy or Pass evaluates items the user brings to the app, while Gap & Guide only lists missing Tier 1 slots without prioritizing what to buy next or specifying body-tailored specs.
2. **Fixed Essentials Matrix**: Men's (22 slots) and Women's (25 slots) matrices are hardcoded. Users with specific lifestyles (e.g. remote casual vs. business formal) may find certain default Tier 1 staples irrelevant or want personal staple slots.
3. **Future presets & sharing**: As more users adopt Staple, popular wardrobe presets and importing/exporting customized matrices will be valuable.

## Options Considered

1. **Blank-slate AI-generated matrix per user**: Rejected. Contradicts the core philosophy ("fundamentals before individuality", [ADR 0001](0001-essentials-first-philosophy.md)), loses shared slot semantics, and breaks immutable `M-*` / `W-*` references on existing garments.
2. **Rule-only outfit counter for recommendations**: Rejected as sole engine. Naive category multiplication (`tops × bottoms`) counts mismatched styles (e.g., sporty hoodie + formal wool trousers) as valid outfits.
3. **Build community preset sharing before 1.0**: Rejected as premature while the app is still in single-owner validation.
4. **Phased hybrid (chosen)**:
   - `0.6.0` **Recommendations**: transparent rule-based candidate ranking + AI-generated body/fabric specs and real-closet outfit pairings, linking straight into `/check`.
   - `0.7.0` **Personal Essentials Matrix**: immutable standard matrix + per-user JSON overlay (`hide`, `promote`, `custom` slots with collision-safe `U-<id>` keys), editable directly or via structured AI diff proposals.
   - `Post-1.0` **Preset sharing & import**: reuse the exact JSON overlay schema.

## Decision

Adopt the phased roadmap (`0.5.0` Buy or Pass → `0.6.0` Recommendations → `0.7.0` Personal Matrix → `1.0.0` Daily-loop reliability → Post-1.0 Preset sharing & import) and update [ADR 0009](0009-versioning-and-roadmap.md).

### 1. Recommendations (`0.6.0`)
- **Ranking (deterministic rules in `src/domain/gaps.ts`)**: rank missing slots by season relevance, tier, category balance (e.g. tops-heavy vs. missing bottoms), and user lifestyle to pick the top 3–5 candidates.
- **Specs & pairings (AI, cached per closet/profile state)**: for the top candidates, Gemini generates specific **fit, fabric weight/weave, and color guidance** matched to the user's height, weight, body traits, and `avoidNotes`, plus **2–3 concrete outfits** with owned garments.
- **Loop closure**: each recommendation card links into `/check` (pre-filling the recommended spec as an optional note hint) so users flow seamlessly from `Gap → Recommendation → Buy or Pass`.

### 2. Personal Essentials Matrix (`0.7.0`)
- **Overlay model**: keep the canonical `M-*` / `W-*` slots immutable. Persist per-user overrides as a compact JSON overlay:
  - `baseGender`: `"male" | "female"`
  - `hide`: array of standard slot IDs hidden from the user's gap audit & recommendations (never deletes or invalidates existing `garments.essential_slot_id` rows)
  - `promote`: array of Tier 2 standard slot IDs promoted to Tier 1 priority
  - `custom`: array of user-defined slots using **short random IDs (`U-<6-char>`, e.g. `U-k3m9p2`)** rather than sequential `U-01` so future preset imports never collide across users
- **UX**: direct toggle controls (hide / promote / add custom slot) as the primary UI, plus an optional AI assistant where a short user prompt (e.g. lifestyle/style preference) returns a **structured diff proposal** that the user selectively checks and applies.
- **Schema & AI updates required in `0.7.0`**:
  - Supabase migration extending `garments.essential_slot_id` check constraint to accept `U-[a-z0-9]{6,12}` alongside `[MW]-[A-Z]+-[0-9]{2}`.
  - Dynamic slot enum injection into `GarmentLabel` / `PurchaseAnalysis` prompts and constrained JSON schemas using the user's effective (standard + overlay) matrix.

### 3. Preset Sharing & Import (`Post-1.0`)
- Defer public sharing and discovery until multi-user adoption exists after `1.0.0`.
- Because `0.7.0` stores customizations as a portable JSON overlay, curated starter presets (e.g., Remote Casual, Office Smart-Casual) and later user-shared presets require no storage redesign—a preset is simply a named overlay snapshot.

## Consequences

- `0.6.0` expands from static body-profile text into actionable, personalized recommendations connected to `/check`.
- `0.7.0` requires one DB migration (overlay storage + `essential_slot_id` check regex) and making `src/ai/output.ts` / `src/domain/schemas.ts` accept user-scoped custom slot IDs.
- Existing garments keep their canonical `M-*` / `W-*` slot IDs intact forever.
