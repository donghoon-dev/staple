# 0006. AI Layer Implementation: REST Gemini Adapter, Dev Mock, Schema-Gated Output

- **Date**: 2026-11-29
- **Category**: Engineering
- **Status**: Accepted

## Context

ADR 0004 chose Gemini behind a provider-agnostic interface with a full-closet JSON snapshot. Implementing it (Phase 1, Step 3) raised smaller choices: how to call Gemini, how to work locally before a `GEMINI_API_KEY` exists, how to keep LLM output from leaking invalid data into the app, and how to get 3–5 MB phone photos past the 1 MB Server Action body limit.

## Options Considered

1. **Transport**: `@google/genai` SDK vs. plain `fetch` to the REST `generateContent` endpoint.
2. **No-key behavior**: fail hard everywhere vs. offline mock in development only.
3. **Output safety**: trust constrained decoding vs. constrained decoding *plus* Zod re-validation and post-normalization.
4. **Photo size**: raise `serverActions.bodySizeLimit` vs. client-side downscale before upload.

## Decision

1. **REST via `fetch`** (`src/ai/gemini.ts`): one endpoint, no extra dependency, easy to read and mirror for other vendors. Uses `responseMimeType: application/json` + `responseJsonSchema` generated from the Zod schemas (slot enum narrowed to the user's gender). Models come from `GEMINI_MODEL`, a comma-separated list tried in order (default `gemini-3.8-flash, gemini-3.5-flash, gemini-3.5-flash-lite` — Flash tier per ADR 0004). Each model gets one retry on 429/503; 404/429/5xx/timeout (20s) falls through to the next model; other errors fail fast.
2. **`MockProvider` when no key in non-production**, or when `AI_PROVIDER=mock`. Production without a key throws a `config` error; the UI shows a "Mock AI" banner so fake tags are never mistaken for real ones.
3. **Belt and braces**: every adapter's text passes through `src/ai/output.ts` → Zod validation, cross-gender slot IDs nulled, and purchase `overlaps` / `outfitPairings` referencing unknown garment IDs dropped.
4. **Client-side downscale for AI requests** (`src/lib/downscale-image.ts`): longest edge ≤ 1280 px, JPEG, ≤ 900 KB. Fewer vision tokens, stays under the default limit without widening the DoS surface. This covers the *AI request only*; what gets persisted is still Open Decision #5.

## Consequences

- Swapping/adding a vendor = one new adapter class implementing `WardrobeAIProvider`; prompts and validation are shared.
- The UI can be built and exercised end-to-end without any API key.
- REST shape changes in Gemini must be tracked manually (no SDK typings).
- Model retirement is real: on 2026-11-29 `gemini-2.5-flash` was still listed but returned 404 "no longer available to new users", and the newest Flash models were intermittently overloaded (503/hangs) on the free tier. The fallback chain absorbs both; worst-case latency is ~25–45s, so revisit the order (or move to the paid tier) if this persists.
- The UI badge shows the model that actually answered (`gemini:<model>`).
- **2026-11-29 update — model order flipped to lite first** (`gemini-3.5-flash-lite, gemini-3.5-flash, gemini-3.8-flash`). Measured on the free tier: `3.8-flash` and `3.5-flash` returned 503 (high demand) or hit a 40s timeout, while `3.5-flash-lite` answered in ~1s every time. The ~30–40s labeling seen in 0.1/0.2 was fall-through waiting, not model work. Label quality of lite must be checked with real photos; to prefer a larger model again, set `GEMINI_MODEL` without a code change.
