# Documentation Index

Documentation is treated with the same rigor as source code. Any change to product behavior, data schemas, or domain rules must update the relevant docs in the **same commit**.

## Contents

| Document | Description |
|---|---|
| [status.md](status.md) | **Current status, human action items, and next steps.** Start here when resuming work |
| [product/concept.md](product/concept.md) | Vision, target users, 4 core features, non-goals, and conceptual data schema |
| [product/naming.md](product/naming.md) | Naming rationale (`Staple`) and evaluated alternatives |
| [product/domain-schema.md](product/domain-schema.md) | App-layer domain enums, shapes, and gap/duplicate rules (mirrors `src/domain/`) |
| [product/ai-layer.md](product/ai-layer.md) | AI layer: provider interface, Gemini/mock adapters, env selection, output guarantees (mirrors `src/ai/`) |
| [product/essentials-matrix.md](product/essentials-matrix.md) | Timeless Men's & Women's Essentials Matrix (Tier 1 & Tier 2 slots, colors, fabrics) |
| [adr/README.md](adr/README.md) | Architecture & Product Decision Records (technical and business/product rationale) |
| [journal.md](journal.md) | Chronological work log |

## Open Decisions

Once decided, record a numbered ADR under `docs/adr/` and strike/remove the item here.

1. ~~Project Name~~: Finalized as **`Staple`** (`staple`). ([naming.md](product/naming.md))
2. ~~Client Platform~~: Finalized as a mobile-first Next.js PWA. ([ADR 0002](adr/0002-nextjs-pwa.md))
3. ~~Shared Agent Rules~~: Extracted workspace-wide workflow rules to `/Users/a1234/workspace/AGENTS.md` with standalone fallback in `AGENTS.md`. ([ADR 0005](adr/0005-documentation-first-handoff.md))
4. **Initial Auth Method (Supabase Auth)**:
   - *Option A (Recommended)*: Google OAuth from Day 1 — zero password management and immediate multi-user readiness.
   - *Option B*: Email Magic Link / password auth alongside OAuth.
5. **Garment Image Processing Pipeline** (storage side; AI requests already downscale client-side per [ADR 0006](adr/0006-ai-layer-implementation.md)):
   - *Option A (Recommended for MVP)*: Client-side resize/compression (e.g., max 1280px WebP/JPEG) stored in a private Supabase Storage bucket with signed URLs. Fast and zero extra cost.
   - *Option B*: Automatic background removal (cutout) on upload. Cleaner grid visuals, but adds latency/bundle weight or API cost.
6. ~~Hosting~~: Vercel (Hobby). ([ADR 0007](adr/0007-vercel-hosting.md))
