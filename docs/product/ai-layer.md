# AI Layer (`src/ai/`)

Implements [ADR 0004](../adr/0004-gemini-api-and-full-wardrobe-context.md) and [ADR 0006](../adr/0006-ai-layer-implementation.md). Server-only: never import `src/ai/index.ts` or `gemini.ts` from client components.

## Files

| File | Role |
|---|---|
| `provider.ts` | `WardrobeAIProvider` interface (`labelGarment`, `analyzePurchase`, `recommendEssentials`, `proposeMatrixOverlay`), `AIImage`, typed `AIError` (`config` / `upstream` / `invalid_output` / `invalid_input`) |
| `index.ts` | `getAIProvider()` factory (`server-only`) |
| `gemini.ts` | Gemini REST adapter with constrained JSON output (supports multimodal + text-only calls) |
| (locale) | `LabelGarmentInput.locale`, `AnalyzePurchaseInput.locale`, `RecommendEssentialsInput.locale`, and `ProposeMatrixInput.locale`: with `ko`, prompts ask for human-readable fields in natural Korean; enums, colors, slot IDs, and garment UUIDs stay unchanged ([ADR 0012](../adr/0012-korean-first-i18n.md)) |
| `mock.ts` | Deterministic offline provider (guesses from the memo, ignores the image) |
| `prompts.ts` | System/user prompts; `matrixDigest(gender, overlay)` = one line per active slot (canonical + promoted + custom `U-*`) |
| `snapshot.ts` | `toClosetSnapshot` / `toProfileSnapshot`: strip image paths, timestamps, user IDs; drop archived; memo ≤ 140 chars |
| `output.ts` | `parseModelJson`, `parseGarmentLabel`, `parsePurchaseAnalysis`, `parseRecommendationPlan`, `parseMatrixProposal`, dynamic constrained JSON Schemas |

## Provider selection (env)

| Env | Effect |
|---|---|
| `AI_PROVIDER=mock` | Always use `MockProvider` |
| `GEMINI_API_KEY` set | `GeminiProvider` over `GEMINI_MODEL` — comma-separated fallback list (default `gemini-3.5-flash-lite,gemini-3.5-flash,gemini-3.8-flash`) |
| no key, `NODE_ENV≠production` | `MockProvider` (UI shows a "Mock AI" banner) |
| no key, production | `AIError("config")` |

See `.env.example`. Keys live only in `.env.local` (git-ignored) and Vercel env vars. AI Studio project: `staple` (key `staple-local`); currently **free tier** — free-tier prompts may be used by Google to improve products, so link billing (AI Pro's $10/month Cloud credit) before sending real closet/body data.

## Resilience

Per model: one retry after 1s on 429/503. Then fall through to the next model on 404 / 429 / 5xx / network error / 20s timeout. Non-transient errors (e.g. 400) fail immediately. Covered by `src/ai/gemini.test.ts` (mocked `fetch`).

## Output guarantees

Whatever the model returns, callers receive data that:
1. parses as `GarmentLabelSchema` / `PurchaseAnalysisSchema` / `RecommendationPlanSchema` / `MatrixProposalSchema` (else `AIError("invalid_output")`);
2. has `essentialSlotId` / `slotId` restricted to the user's effective matrix (canonical + personal overlay, or requested candidate slots for recommendations, or eligible standard slots for matrix diffs);
3. (purchase & recommendations) only references garment IDs present in the closet snapshot.

## Wiring

- **F2 Add garment** (`/add`): multi-photo `AddPhotos` → `downscaleForAI` (≤1280px JPEG, ≤900KB) → `uploadGarmentPhotoAction` (`src/server/draft-actions.ts`) → background `processLabelQueue` (`src/server/label-queue.ts`, passing `profile.matrixOverlay`) → `/closet/review/[id]` (`LabelReview`).
- **F3 Buy or Pass** (`/check`, v0.5.0): `PhotoCapture` + optional note (or pre-filled spec from `/gaps`) → `downscaleForAI` → `analyzePurchaseAction` (`src/server/check-actions.ts`) with `toProfileSnapshot` + `toClosetSnapshot` + `profile.matrixOverlay` + locale → persists photo (`<user_id>/checks/<id>.jpg`) and verdict (`purchase_checks`), displays overlaps & clickable closet outfit pairings, records `final_action`, or promotes directly to `garments`.
- **F4 Personalized Recommendations** (`/gaps`, v0.6.0): deterministic candidate ranking (`rankRecommendationCandidates` in `src/domain/gaps.ts` over `resolveEffectiveMatrix`) → on-demand `generateRecommendationsAction` (`src/server/recommendation-actions.ts`) → text-only `recommendEssentials` with `toProfileSnapshot` + `toClosetSnapshot` + `profile.matrixOverlay` + `season` + `locale` → cached client-side per deterministic `recommendationStateKey` and linked directly to `/check?slot=…&note=…`.
- **F5 Personal Essentials Matrix** (`/gaps`, v0.7.0): direct hide/promote/custom `U-*` editor (`MatrixEditor` → `saveMatrixOverlayAction`) + on-demand `proposeMatrixOverlayAction` (`src/server/matrix-actions.ts`) → text-only `proposeMatrixOverlay` returning a structured diff (`hide` / `promote` / `addCustom`) that the user selectively checks and applies.
