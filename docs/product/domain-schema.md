# Domain Schema (App Layer)

Source of truth: [`src/domain/schemas.ts`](../../src/domain/schemas.ts) (Zod 4). App layer uses camelCase; future DB columns use snake_case equivalents (see [concept.md §5](concept.md#5-conceptual-data-model)).

## Enums

| Name | Values |
|---|---|
| Gender | `male`, `female` |
| Season | `spring`, `summer`, `fall`, `winter` |
| CategoryMajor | `outerwear`, `tops`, `bottoms`, `skirts_dresses`, `footwear`, `accessories` |
| WeightLevel | `light`, `mid`, `heavy` |
| Fit | `slim`, `regular`, `relaxed`, `wide` |
| GarmentRole | `staple`, `sub_staple`, `accent` |
| ColorTone | `light_neutral`, `dark_neutral`, `warm`, `cool` |
| Lifestyle | `business_formal`, `business_casual`, `smart_casual`, `relaxed_casual` |
| PurchaseVerdict | `strong_buy`, `conditional_buy`, `pass` |
| FinalAction | `bought`, `skipped`, `undecided` |

## Shapes

- **Profile**: `userId`, `gender`, `heightCm` (100–230), `weightKg` (30–250), `bodyTraits { shoulders?, lowerBody?, neck?, temperature?, notes? }`, `lifestyle`, `avoidNotes`, `matrixOverlay { hide[], promote[], custom[] }`, timestamps.
- **MatrixOverlay** (`src/domain/matrix.ts`, persisted on `profiles.matrix_overlay`): per-user overlay layered on top of immutable canonical `M-*` / `W-*` slots — `hide` (standard slot IDs skipped from gap/recommendations), `promote` (standard Tier 2 IDs lifted to Tier 1), `custom` (up to 20 user-defined slots with collision-safe `U-[a-z0-9]{6,12}` IDs).
- **GarmentLabel** (AI labeling output): `title`, `categoryMajor`, `categoryMinor`, `essentialSlotId` (canonical `M-*`/`W-*` or personal `U-*` slot ID, or `null`), `colors { primary, secondary[], tone }`, `material`, `weightLevel` (`null` for `footwear` / `accessories`), `seasons[]`, `fit` (`null` for `footwear` / `accessories`), `role`, optional `confidence` (0–1).
- **Garment**: GarmentLabel (minus `confidence`) + `id`, `userId`, `imagePath`, `memo`, `price` (optional, ≤40 chars), `purchasedOn` (optional ISO `YYYY-MM-DD`), `archivedAt`, `createdAt`.
- **PurchaseAnalysis** (AI Buy-or-Pass output): `verdict`, `verdictReason`, `candidate` (GarmentLabel), `duplicateWarning`, `overlaps[{ garmentId, reason }]`, `outfitPairings[{ garmentIds[], description }]` (≤3), `bodyFabricAssessment`.
- **PurchaseCheck**: `id`, `userId`, `imagePath`, `candidateSummary`, `verdict`, `overlappingGarmentIds[]`, `analysis`, `finalAction`, `createdAt`.
- **RecommendationPlan** (`v0.6.0`): `summary`, `items[{ slotId, headline, whyNow, fitSpec, fabricSpec, colorSpec, checkHint, outfitPairings[] }]`.
- **MatrixProposal** (`v0.7.0`): structured AI diff (`summary`, `hide[{ slotId, reason }]`, `promote[{ slotId, reason }]`, `addCustom[]`) applied selectively by the user.

## Rules Implemented (`src/domain/gaps.ts`, `src/domain/matrix.ts`)

- Season by month (northern hemisphere): Mar–May spring, Jun–Aug summer, Sep–Nov fall, Dec–Feb winter.
- Effective matrix (`resolveEffectiveMatrix`): removes hidden standard slots, lifts promoted Tier 2 slots to Tier 1, and appends personal `U-*` slots; hidden standard slots remain readable on existing garments (`findEffectiveSlot`).
- Gap report: Tier 1 and Tier 2 slots ordered missing-in-season → missing-off-season → owned; archived garments ignored.
- Duplicate risk: ≥2 active garments in the same slot (canonical or custom) with the same normalized primary color; `M-TOP-01` / `W-TOP-01` exempt. (Color "family" is approximated by exact primary color for now.)

## Drafts (ADR 0011)

- **GarmentDraft** (`src/server/rows.ts`, table `garment_drafts`): `id` (becomes the garment id), `imagePath`, `memo`, `status` (`queued` → `labeling` → `ready` | `failed`), `label` (GarmentLabel or null), `provider`, `error` (AI error code such as `upstream` / `invalid_output` / `unknown`, translated at display; rows from before 0.4.0 may hold English text), `attempts`, `createdAt`. Drafts never feed Closet, Gap & Guide or prompts until confirmed.
