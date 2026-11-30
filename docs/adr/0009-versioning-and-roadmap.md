# 0009. Milestone SemVer, In-App Release Notes, and the Road to 1.0

- **Date**: 2026-11-29
- **Category**: Product & Engineering
- **Status**: Accepted

## Context

Staple is now deployed and used on a phone, and features will land one at a time. The owner wants a clear "what is v0.1" line and release notes readable inside the app. Library-style SemVer ("major = breaking API") has no meaning for an end-user PWA, so the numbers need a product definition.

## Options Considered

1. **Milestone SemVer (`MAJOR.MINOR.PATCH`)**: `0.x` while the core loop is built, `1.0.0` when it is complete. Clear feature grouping; the 1.0 line must be defined up front.
2. **CalVer (`YYYY.MM.DD`)**: no judgment needed, but it does not tell features from fixes and says nothing about readiness.

## Decision

**Milestone SemVer**, same scheme as the sibling project `hankkeut` (its ADR 0009).

- **MINOR** (`0.2.0`, `0.3.0` …): a user-visible feature or screen is added or changed.
- **PATCH** (`0.2.1` …): fixes, copy/layout polish, prompt tuning inside existing flows.
- **Single source of truth**: `package.json` `version` = top entry of `src/data/changelog.ts` = top section of `CHANGELOG.md`. `src/data/changelog.test.ts` fails `npm test` if they drift. Update all three in the commit that ships the change.
- In-app notes at **`/changelog`** ("What's new", linked from Profile → About with the current version).

### Roadmap

| Version | Scope | Maps to |
|---|---|---|
| **0.1.0** (shipped 2026-11-29) | Installable PWA shell with 5 tabs; AI auto-label preview on Add (editable tags, no save); Gap & Guide Tier 1 checklist; privacy policy; release notes | Phase 1 Steps 1–3 |
| **0.2.0** (shipped 2026-11-29) | Google sign-in (required), profile editing, save garments with photos → real Closet grid | Step 4 (ADR 0008, ADR 0010) |
| **0.3.0** (shipped 2026-11-29) | Add many photos at once, background labeling with a review queue, faster model order | ADR 0011, ADR 0006 update |
| **0.4.0** (shipped 2026-11-29) | Korean UI (default) with an English switch | ADR 0012 |
| **0.5.0** (shipped 2026-11-30) | Buy or Pass against the saved closet and profile | Wire `/check` to `analyzePurchase` |
| **0.6.0** (shipped 2026-11-30) | Personalized recommendations on Gap & Guide: prioritized next buys (rules) + body-tailored fabric/fit/color specs & closet pairings (AI) → linked to `/check` | [ADR 0014](0014-recommendations-and-personal-matrix.md) |
| **0.7.0** (shipped 2026-11-30) | Personal Essentials Matrix: hide/promote standard slots, add custom `U-<id>` slots via overlay, plus structured AI adjustment proposals | [ADR 0014](0014-recommendations-and-personal-matrix.md) |
| **0.8.0** (shipped 2026-11-30) | In-app account & data deletion (`delete_my_account` RPC + storage cleanup), minimal offline PWA shell (`/sw.js`, `/offline.html`), Gemini token usage server logging | [ADR 0015](0015-in-app-account-deletion-and-offline-shell.md) |
| **0.9.0** (shipped 2026-11-30) | Saved go-to outfits (`outfits` table + vertical flat-lay board + quick pick), AI look suggestions with anchor garment & one-tap save, refined editorial Korean copy | [ADR 0016](0016-saved-outfits-and-ai-look-director.md) |
| **1.0.0** | The daily loop (add → closet/looks → gaps/recommendations → buy or pass) is verified on a real phone: paid Gemini tier, acceptable latency, prompt quality tuned on real photos | — |
| **Post-1.0** | Matrix preset sharing & import (reusing 0.7.0 overlay schema), optional Google Drive backup/export ([ADR 0013](0013-keep-supabase-primary-defer-drive-backup.md)) | [ADR 0013](0013-keep-supabase-primary-defer-drive-backup.md), [ADR 0014](0014-recommendations-and-personal-matrix.md) |

## Consequences

- Every user-facing change needs a changelog line, so release notes never fall behind.
- 2026-11-29: background labeling was inserted as 0.3.0 after real use showed the 30s wait per photo; Buy or Pass and body guidance moved to 0.4.0 / 0.5.0.
- 2026-11-29: the owner asked for Korean; shipped as 0.4.0 (a language switch is a user-visible feature). Buy or Pass → 0.5.0, body guidance → 0.6.0.
- 2026-11-30: expanded 0.6.0 into full personalized recommendations, added 0.7.0 Personal Essentials Matrix (overlay), and placed preset sharing/import post-1.0 ([ADR 0014](0014-recommendations-and-personal-matrix.md)).
- The roadmap is a plan, not a contract; reorder by editing this table (and `docs/status.md`), not by silently skipping numbers.
- Privacy policy changes are listed in release notes (the policy promises this).
