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

- **Profile**: `userId`, `gender`, `heightCm` (100–230), `weightKg` (30–250), `bodyTraits { shoulders?, lowerBody?, neck?, temperature?, notes? }`, `lifestyle`, `avoidNotes`, timestamps.
- **GarmentLabel** (AI labeling output): `title`, `categoryMajor`, `categoryMinor`, `essentialSlotId` (known slot ID or `null`), `colors { primary, secondary[], tone }`, `material`, `weightLevel`, `seasons[]`, `fit`, `role`, optional `confidence` (0–1).
- **Garment**: GarmentLabel (minus `confidence`) + `id`, `userId`, `imagePath`, `memo`, `price` (optional, ≤40 chars), `purchasedOn` (optional ISO `YYYY-MM-DD`), `archivedAt`, `createdAt`.
- **PurchaseAnalysis** (AI Buy-or-Pass output): `verdict`, `verdictReason`, `candidate` (GarmentLabel), `duplicateWarning`, `overlaps[{ garmentId, reason }]`, `outfitPairings[{ garmentIds[], description }]` (≤3), `bodyFabricAssessment`.
- **PurchaseCheck**: `id`, `userId`, `imagePath`, `candidateSummary`, `verdict`, `overlappingGarmentIds[]`, `analysis`, `finalAction`, `createdAt`.

## Rules Implemented (`src/domain/gaps.ts`)

- Season by month (northern hemisphere): Mar–May spring, Jun–Aug summer, Sep–Nov fall, Dec–Feb winter.
- Gap report: Tier 1 slots ordered missing-in-season → missing-off-season → owned; archived garments ignored.
- Duplicate risk: ≥2 active garments in the same slot with the same normalized primary color; `M-TOP-01` / `W-TOP-01` exempt. (Color "family" is approximated by exact primary color for now.)

## Drafts (ADR 0011)

- **GarmentDraft** (`src/server/rows.ts`, table `garment_drafts`): `id` (becomes the garment id), `imagePath`, `memo`, `status` (`queued` → `labeling` → `ready` | `failed`), `label` (GarmentLabel or null), `provider`, `error` (AI error code such as `upstream` / `invalid_output` / `unknown`, translated at display; rows from before 0.4.0 may hold English text), `attempts`, `createdAt`. Drafts never feed Closet, Gap & Guide or prompts until confirmed.
