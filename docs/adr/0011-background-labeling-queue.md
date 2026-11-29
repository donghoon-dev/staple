# 0011. Background Labeling with a Drafts Queue

- **Date**: 2026-11-29
- **Category**: Engineering & Product
- **Status**: Accepted

## Context

In 0.2.0 the user waits on the Add screen while Gemini labels one photo (30–40s with the old model order), then saves, then starts the next garment. Filling a closet means dozens of photos, so the wait dominates the first-run experience. Leaving the screen loses the result, and on iOS a backgrounded PWA can drop the in-flight request. Free-tier Gemini also limits requests per minute, so labeling many photos at once fails.

## Options Considered

1. **Client keeps waiting, show a toast on completion**: small change, but the result still lives only in the open page; closing the app or a dropped request loses it.
2. **Server stores the photo first and labels in the background (`after()`), results land in a drafts table**: survives navigation and closing the app; batch upload becomes natural.
3. **Dedicated queue (Supabase Queues/pgmq, Vercel Queues, cron worker)**: most robust, but extra infrastructure for a single-user app.

## Decision

**Option 2**, with the drafts table acting as a small per-user queue.

- `garment_drafts` (`supabase/migrations/20261129010000_garment_drafts.sql`): `status` `queued → labeling → ready | failed`, the AI `label` (JSON), `memo`, `error`, `attempts`. Owner-only RLS, CRUD grant to `authenticated`.
- Upload (`/add`, several photos at once or camera shots in a row): the client downscales and uploads one photo at a time to the private bucket (same path rule as ADR 0010; the draft id becomes the garment id), inserts a `queued` draft and returns immediately.
- After the response, `after()` runs the queue worker for that user: it claims drafts through `claim_garment_draft()` (SQL, `for update skip locked`), at most **2 labeling at once**, labels each with the user's matrix, and stores `ready` or `failed`. A worker keeps claiming until the queue is empty or its time budget (~4 min, under the route's 300s `maxDuration`) runs out.
- Recovery: drafts stuck in `labeling` > 180s are re-queued on the next claim. Rate-limit/overload errors re-queue the draft (up to 3 attempts) after a short backoff; then it becomes `failed` with a **Try again** button (optionally with a note). Polling also kicks a worker when queued drafts have none running.
- Review: Closet shows a **Needs review** row (labeling shimmer / ready / failed). A ready draft opens the existing tag editor; **Save to closet** inserts the garment (same id and photo) and deletes the draft; **Discard** deletes the draft and photo.
- Feedback: a global watcher polls draft status every 3s only while drafts are queued or labeling, and shows a toast when labels are ready ("Review" link).
- The per-photo note moves to the review step ("Re-label with note"); uploads take no note so a batch stays one tap.

## Consequences

- Adding garments no longer blocks on AI; a batch of photos becomes "upload now, review later".
- Garment rows still only hold confirmed tags, so Closet, Gap & Guide and prompts never see unreviewed labels.
- Background work depends on Vercel keeping the function alive after the response (`after()` + `maxDuration`). If that proves unreliable, the polling kick is the fallback; a real queue (Option 3) is the next step.
- Two concurrent workers can briefly exceed the limit by one (count check is not locked). Acceptable for a personal app.
