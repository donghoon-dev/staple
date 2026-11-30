# 0015. In-App Account Deletion (SQL RPC) and Minimal Offline PWA Shell

- **Date**: 2026-11-30
- **Category**: Engineering & Product
- **Status**: Accepted

## Context

Two final engineering requirements remained before `v1.0.0` readiness ([ADR 0009](0009-versioning-and-roadmap.md)):

1. **In-app account & data deletion**: The privacy policy previously instructed users to open a GitHub issue or email support to delete their account and closet data. Users should be able to permanently wipe their account, profile, garments, drafts, purchase checks, and private photos directly inside Profile.
2. **Offline PWA shell**: Opening the installed home-screen PWA without connectivity previously showed the browser's generic network error screen.

For account deletion, [ADR 0008](0008-supabase-google-auth.md) explicitly keeps `sb_secret_…` (the RLS-bypassing service key) out of the app and Vercel environment variables.

## Options Considered

### Account Deletion Backend
1. **Postgres `SECURITY DEFINER` RPC (`public.delete_my_account()`) + owner-scoped Storage cleanup (Chosen)**
   - *Pros*: Preserves ADR 0008's zero-secret-key invariant — no service/admin key in `.env.local` or Vercel. The function deletes only `auth.users where id = auth.uid()` (cascading `profiles`, `garments`, `garment_drafts`, `purchase_checks`), while Storage objects under `<user_id>/...` are cleaned first via the user's own RLS-scoped Storage client.
   - *Cons*: Requires applying one small SQL migration (`supabase/migrations/20261130030000_delete_my_account.sql`).
2. **Server-only `SUPABASE_SECRET_KEY` + `auth.admin.deleteUser`**
   - *Pros*: No SQL migration.
   - *Cons*: Breaks ADR 0008 by placing an RLS-bypassing admin key in Vercel env vars.
3. **Data-only wipe (no `auth.users` deletion)**
   - *Pros*: No migration or secret key.
   - *Cons*: Leaves the `auth.users` identity/email behind in Supabase Auth.

### Offline Service Worker Scope
1. **Minimal navigation-only offline fallback (`public/sw.js` + `public/offline.html`) (Chosen)**
   - Pre-caches only `/offline.html`, `/icon.svg`, and `/icons/icon-192.png`. Network-first for `GET` document navigations (excluding `/auth/*`); falls back to `/offline.html` only when offline. Never caches authenticated HTML, Server Actions, API responses, or private signed Storage URLs.
2. **Full runtime page/image caching**
   - Rejected for now: risks serving stale auth state, leaking private garment photos across sign-out/account deletion, or conflicting with Next.js App Router RSC payloads.

## Decision

- Implement **Option 1** for account deletion:
  - Migration `supabase/migrations/20261130030000_delete_my_account.sql` adds `public.delete_my_account()` (`security definer`, `set search_path = ''`, `revoke all from public, anon`, `grant execute to authenticated`).
  - `deleteAccountAction()` in `src/app/[lang]/profile/actions.ts` recursively lists and removes all files under `<user_id>/` in the private `garments` bucket (merged with DB `image_path` rows) before calling `rpc("delete_my_account")`, signing out, and redirecting to `/sign-in?deleted=1` (which also clears `staple:*` `localStorage` recommendation caches).
  - Profile renders a two-step confirmation with an explicit acknowledgement checkbox (`DeleteAccount`). Privacy policy effective date updated to `2026-11-30`.
- Implement **Option 1** for the offline shell:
  - Self-contained bilingual `public/offline.html` + `public/sw.js`, registered via `ServiceWorkerRegister` in the root layout, excluded from `src/proxy.ts`, and served with `Cache-Control: no-cache, no-store, must-revalidate` via `next.config.ts`.

## Consequences

- Owner must apply `supabase/migrations/20261130030000_delete_my_account.sql` in the Supabase SQL Editor before deploying `v0.8.0` so the in-app delete button works in production.
- No new Vercel environment variables or secrets are introduced.
- Offline navigation gracefully explains the offline state in Korean/English without interfering with online freshness or signed URL privacy.
