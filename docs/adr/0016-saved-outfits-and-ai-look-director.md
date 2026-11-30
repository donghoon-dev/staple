# 0016. Saved Go-To Outfits (`outfits`) and AI Look Director (v0.9.0)

- **Date**: 2026-11-30
- **Category**: Product & Engineering
- **Status**: Accepted

## Context

Users already upload cropped garment photos with category, color, fabric, fit, and season tags. On mornings when they want zero decision fatigue ("what should I wear today?"), browsing individual garments is still one step removed from picking a ready-to-wear outfit. The owner requested a saved go-to lookbook where favorite combinations can be stored and quickly selected, paired with an AI outfit director that suggests wearable combinations from the user's real closet and lets them save suggestions in one tap.

## Options Considered

1. **Dedicated 6th bottom-nav tab (`/looks`)**
   - *Pros*: Separate top-level URL.
   - *Cons*: Crowds the 5-tab mobile bottom nav (especially on 320px–375px screens) and splits "what I own" from "how I wear what I own".
2. **2-tab Closet (`Pieces` / `Looks`) + `public.outfits` table + text-only AI `suggestOutfits` (Chosen)**
   - *Pros*: Keeps the 5-tab bottom nav intact; zero extra Storage cost because outfits reference existing `garments` UUIDs; vertical flat-lay layout (`tops -> bottoms/skirts_dresses -> footwear`, with `outerwear` and `accessories` in a side column) turns existing cropped garment photos into a clean lookbook without image-generation latency or cost; `user_id references auth.users (id) on delete cascade` integrates automatically with `delete_my_account()` ([ADR 0015](0015-in-app-account-deletion-and-offline-shell.md)).
   - *Cons*: Requires one small SQL migration (`supabase/migrations/20261130040000_outfits.sql`).

## Decision

- Add `public.outfits` (`id`, `user_id`, `name`, `garment_ids uuid[]`, `seasons text[]`, `occasion`, `memo`, `source: 'manual' | 'ai'`, timestamps) with owner-only RLS and `ON DELETE CASCADE` on `auth.users(id)`.
- Render outfits with a reusable `<OutfitBoard />` flat-lay component (`src/components/outfit-board.tsx`) driven by pure slot arrangement (`arrangeOutfitSlots` in `src/domain/outfits.ts`).
- Add `suggestOutfits` to `WardrobeAIProvider`, `GeminiProvider`, and `MockProvider` (constrained JSON referencing only real closet UUIDs, optional `anchorGarmentId`, cached in `localStorage` via deterministic `outfitSuggestionStateKey`).
- Host `Pieces` and `Looks` under `/closet` (`ClosetShell`), supporting `?tab=looks&ai=1&anchor=<id>` so garment detail pages can launch anchor-garment outfit suggestions directly.
- Keep all copy calm, restrained, and emoji-free across Korean and English (also refining Korean `살까 말까` → `구매 판단`).

## Consequences

- Owner must apply `supabase/migrations/20261130040000_outfits.sql` in Supabase SQL Editor before pushing `v0.9.0`.
- Deleting a garment from the closet never breaks saved outfits: `<OutfitBoard />` simply omits missing garment IDs gracefully.
- 2026-11-30 (`v0.9.1`): embedding random v4 garment UUIDs as a `z.enum` inside nested array bounds in Gemini's `responseJsonSchema` hit Gemini's FSM state limit (`HTTP 400: too many states for serving`). Switched `outfitSuggestionPlanJsonSchema` to a lean string/array schema and kept strict closet-UUID filtering and length clamping inside `parseOutfitSuggestionPlan`.
