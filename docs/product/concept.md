# Product Concept & Specification

## 1. Vision & Philosophy

> *"Individuality is something you layer on only after mastering the fundamentals."*

Most people who stare at a full closet and feel they have "nothing to wear" do not suffer from a shortage of clothes—they suffer from **missing foundational connectors (staples)** and **repeated impulse purchases of similar items**.

**Staple** acts as an objective personal wardrobe director that answers three everyday questions without requiring deep fashion expertise:

1. **What do I actually own, and which foundational pieces am I missing?**
2. **Should I buy this item I am looking at right now—or do I already own something too similar?**
3. **Given my height, weight, and body shape, what fabrics, colors, and silhouettes should I look for next?**

---

## 2. Target Users & Multi-User Readiness

- **Primary User (MVP)**: The creator, using it actively on mobile at home and in fitting rooms.
- **Future Expansion**: Friends and broader users (both men and women). Every table, storage path, and domain matrix is isolated by `user_id` and parameterized by `gender` (`male` / `female`) from Day 1.

---

## 3. Four Core Features

### F1. Body & Lifestyle Profile
- **Gender**: `male` / `female` (determines which Essentials Matrix applies)
- **Physical Metrics**: Height (`cm`), weight (`kg`), and body traits (e.g., broad/narrow shoulders, developed thighs/lower body, neck length, heat/cold sensitivity)
- **Lifestyle Mix**: Primary dress environment (e.g., business-casual office vs. relaxed daily casual)
- **Avoidance Preferences**: Fabrics or silhouettes disliked by the user (e.g., scratchy wool against bare skin, overly tight fits)

### F2. Zero-Friction Photo Labeling (Closet Ingestion)
- **Input**: Smartphone camera photo (or gallery image) + optional free-text note (e.g., *"Heavy navy wool coat from last winter"*).
- **Automated Multimodal Extraction**:
  - `category_major` / `category_minor` (e.g., `outerwear` > `balmacaan_coat`)
  - `essential_slot_id`: Maps to a canonical slot in [essentials-matrix.md](essentials-matrix.md) (e.g., `M-OUT-03`), or `null` for non-staple statement items
  - `colors`: Primary color and neutral/warm/cool tone (e.g., `["navy", "dark-neutral"]`)
  - `material`: Estimated fabric and weave (e.g., `wool melton`, `oxford cotton`, `merino knit`)
  - `weight_level` & `seasons`: `light` | `mid` | `heavy`, plus applicable seasons (`spring`, `summer`, `fall`, `winter`)
  - `fit`: `slim` | `regular` | `relaxed` | `wide`
  - `role`: `staple` (core essential) | `sub_staple` (seasonal/situational essential) | `accent` (statement piece)
- **Review UX**: One-glance tag confirmation where the user taps only what needs tweaking before saving.

### F3. "Buy or Pass" Pre-Purchase Checker
- **Input**: Photo or store screenshot of a candidate item (+ optional fabric blend or price note).
- **Structured Verdict**:
  1. **Verdict Badge**: `Strong Buy (Fills Staple Gap)` | `Conditional Buy` | `Pass (Duplicate / Low Fit)`
  2. **Overlap Check**: Flags existing closet items sharing the same slot, color family, and season
  3. **Instant Outfit Pairings**: Lists 2–3 concrete outfits combining the candidate item with garments the user *already owns*
  4. **Body & Fabric Assessment**: Evaluates how the fabric drape, thickness, and cut interact with the user's height, weight, and body traits

### F4. Wardrobe Gap Audit & Advisor
- Displays completion progress against **Tier 1 Core Staples** for the user's gender and current season.
- Handles open-ended prompts (*"What should I buy for spring?"*, *"Recommend a basic top for me"*):
  1. **First priority**: Missing Tier 1 / seasonal Tier 2 staples, specifying ideal **fabric weight, weave, and silhouette** for the user's body shape.
  2. **Second priority**: Current trend items filtered strictly to pieces that pair effortlessly with the user's existing neutral foundation.

---

## 4. Non-Goals

- **No Social Feed**: No public closet bragging, follower counts, or social timelines.
- **No Affiliate Spam**: Focus on *what garment specification (fabric, cut, color) works best* rather than pushing sponsored shopping links.
- **No Manual Data-Entry Drudgery**: Never force mandatory fields like exact purchase date, SKU, or retail price just to register an item.

---

## 5. Conceptual Data Model

- `profiles`: `user_id (PK)`, `gender`, `height_cm`, `weight_kg`, `body_traits (JSONB)`, `lifestyle`, `avoid_notes`, `created_at`, `updated_at`
- `garments`: `id (PK)`, `user_id (FK)`, `image_path`, `title`, `category_major`, `category_minor`, `essential_slot_id`, `colors (JSONB)`, `material`, `weight_level`, `seasons (TEXT[])`, `fit`, `role`, `memo`, `archived_at`, `created_at`
- `purchase_checks`: `id (PK)`, `user_id (FK)`, `image_path`, `candidate_summary`, `verdict`, `overlapping_garment_ids (UUID[])`, `analysis_json (JSONB)`, `final_action (bought|skipped|undecided)`, `created_at`
