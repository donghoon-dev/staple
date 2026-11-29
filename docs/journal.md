# Work Journal

## 2026-11-29

- Initialized **Staple** (`/Users/a1234/workspace/staple`) and linked GitHub remote (`donghoon-dev/staple`).
- Authored core product specification (`docs/product/concept.md`), naming record (`docs/product/naming.md`), and foundational ADRs (`0001`–`0005`).
- Created Men's (22 slots) and Women's (25 slots) Timeless Essentials Matrix (`docs/product/essentials-matrix.md`).
- Extracted workspace-wide documentation and cross-agent handoff standards to `/Users/a1234/workspace/AGENTS.md` and translated all repository documentation into English.
- **Phase 1 started**: scaffolded Next.js 16 PWA shell (manifest, icons, bottom nav, camera capture), codified the 47-slot Essentials Matrix and Zod domain schemas, added gap/duplicate rules with Vitest tests. Build/lint verification pending at session end (see `status.md` §2).
- **Phase 1 Step 3**: confirmed `npm run build` passes from a clean `.next` (earlier Turbopack failure did not reproduce; config unchanged). Built provider-agnostic AI layer (`src/ai/`: interface, Gemini REST adapter, dev mock, prompts, closet snapshot, Zod-gated output; ADR 0006). Wired `/add` to auto-labeling with client-side downscale and an editable tag-review UI; verified end-to-end in the browser with the mock provider. Moved `/` → `/closet` redirect into `next.config.ts` (page-level `redirect()` failed dev prerender validation).
- Created AI Studio project `staple` + API key (stored only in git-ignored `.env.local`). First real Gemini runs: `gemini-2.5-flash` 404 for new users, newest Flash models overloaded on free tier → default switched to a fallback list (`3.8-flash → 3.5-flash → 3.5-flash-lite`) with retry/20s timeout; real labeling verified. Owner chose **Vercel** for hosting (ADR 0007).
- Deployed to Vercel (https://staple-rose.vercel.app). First deploy lacked `GEMINI_API_KEY` (not saved during import) → added as Secret env var + redeploy; production `/add` labeling verified. Moved the autonomous-commit policy from tool-local memory into workspace/project `AGENTS.md` (handoff rule).
- Created Supabase project `staple` (Seoul) and Google OAuth client `staple-supabase`; enabled the Google provider and URL config.
- Decided login is required, Google only (ADR 0008). Public Supabase values in `.env.local` and Vercel.
- Shipped v0.1.0 polish: `/privacy`, in-app release notes (`/changelog`, ADR 0009 milestone SemVer + roadmap to 1.0), small-screen layout fixes.
- Deployed v0.1.0 (`/privacy`, `/changelog` live), filled Google Branding and published the OAuth consent screen to production; Supabase public env vars saved in Vercel.
- **v0.2.0 (Step 4)**: chose client downscale + private Storage for photos (ADR 0010). Applied the initial schema via the Supabase SQL editor; found default privileges granted ALL (incl. TRUNCATE) to `anon`/`authenticated`, revoked and re-granted CRUD only. Added Google sign-in, auth proxy, profile editing, saving garments and the real closet grid; Gap & Guide uses stored garments.
- **v0.3.0**: measured Gemini on the free tier (3.8/3.5-flash 503 or 40s timeouts, 3.5-flash-lite ~1s) and put lite first. Owner asked for non-blocking labeling: added a `garment_drafts` queue labeled in `after()` (ADR 0011), multi-photo Add, Needs review row, review page and ready toasts. Roadmap shifted: Buy or Pass → 0.4.0, body guidance → 0.5.0.
- **v0.4.0**: owner wanted Korean without losing English. Chose cookie locale + proxy rewrite into an internal `[lang]` root segment (ADR 0012) so URLs stay the same and pages stay prerenderable per language. Translated every screen, the matrix (overlay), privacy policy and release notes; new AI labels follow the UI language. Roadmap shifted: Buy or Pass → 0.5.0, body guidance → 0.6.0.

## 2026-11-30

- Owner asked about Gemini cost and photo storage. Estimated ~3 KRW per tag on the paid tier; noted free-tier limits are unpublished. Confirmed photos already go up as ≤1280px JPEGs (ADR 0010), so the urgent-looking storage issue is a measurement task, not missing code. Logged storage check, token logging and a possible Drive backup in `status.md` §4 for a later session.
- Reviewed the owner's idea of keeping only tiny thumbnails in Supabase and linking detail views to user Google Drive files. Agreed to keep Supabase Storage as the sole primary store (with ~1024px WebP tuning available when needed) and defer **opt-in Google Drive wardrobe backup/export** (`drive.file`) to post-core backlog so OAuth refresh tokens and external-app navigation do not slow down `v0.5.0` ([ADR 0013](adr/0013-keep-supabase-primary-defer-drive-backup.md)).
