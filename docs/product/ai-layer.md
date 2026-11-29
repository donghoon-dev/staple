# AI Layer (`src/ai/`)

Implements [ADR 0004](../adr/0004-gemini-api-and-full-wardrobe-context.md) and [ADR 0006](../adr/0006-ai-layer-implementation.md). Server-only: never import `src/ai/index.ts` or `gemini.ts` from client components.

## Files

| File | Role |
|---|---|
| `provider.ts` | `WardrobeAIProvider` interface (`labelGarment`, `analyzePurchase`), `AIImage`, typed `AIError` (`config` / `upstream` / `invalid_output` / `invalid_input`) |
| `index.ts` | `getAIProvider()` factory (`server-only`) |
| `gemini.ts` | Gemini REST adapter with constrained JSON output |
| (locale) | `LabelGarmentInput.locale`: with `ko`, `labelGarmentPrompt` asks for `title` / `categoryMinor` / `material` in Korean; enums and colors stay English ([ADR 0012](../adr/0012-korean-first-i18n.md)) |
| `mock.ts` | Deterministic offline provider (guesses from the memo, ignores the image) |
| `prompts.ts` | System/user prompts; `matrixDigest(gender)` = one line per slot |
| `snapshot.ts` | `toClosetSnapshot` / `toProfileSnapshot`: strip image paths, timestamps, user IDs; drop archived; memo ≤ 140 chars |
| `output.ts` | `parseModelJson`, `parseGarmentLabel`, `parsePurchaseAnalysis`, per-gender JSON Schemas |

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
1. parses as `GarmentLabelSchema` / `PurchaseAnalysisSchema` (else `AIError("invalid_output")`);
2. has `essentialSlotId` from the user's gender matrix or `null`;
3. (purchase) only references garment IDs present in the closet snapshot.

## Wiring

- **F2 Add garment** (`/add`): `PhotoCapture` → `downscaleForAI` (≤1280px JPEG, ≤900KB) → `labelGarmentAction` (`src/app/add/actions.ts`) → `LabelReview` editable tags. Save is disabled until Step 4 (Supabase).
- **F3 Buy or Pass**: `analyzePurchase` is implemented in both providers but not wired to `/check` yet (needs persisted closet + profile from Step 4).
