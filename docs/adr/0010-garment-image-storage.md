# 0010. Garment Photos: Client Downscale + Private Supabase Storage

- **Date**: 2026-11-29
- **Category**: Engineering & Product
- **Status**: Accepted (resolves Open Decision #5)

## Context

0.2.0 saves garments with their photos. Phone photos are 3–12 MB (sometimes HEIC), Vercel Server Actions accept ~1 MB bodies, and the free Supabase tier has 1 GB of storage. Photos show the user's belongings and sometimes their room, so they must not be public.

## Options Considered

1. **Client downscale + private bucket (Option A)**: reuse the ≤1280px JPEG already made for the AI request; store it in a private bucket; show it with short-lived signed URLs. No extra cost or latency.
2. **Background removal on upload (Option B)**: cleaner grid, but adds an extra model call or a large client bundle and slows down saving.

## Decision

**Option A.**

- The `/add` form keeps the downscaled JPEG (`downscaleForAI`, longest edge ≤1280px, ≤900 KB) and sends the same blob to `saveGarmentAction`. The original photo never leaves the phone.
- Private bucket `garments` (1 MB limit, JPEG/PNG/WebP only). Object key `<user_id>/<garment_id>.jpg`. Storage RLS lets a signed-in user read, insert and delete only under their own `user_id` folder.
- The server uploads first, then inserts the row; if the insert fails it removes the object. Deleting a garment removes the row and the photo (hard delete).
- Pages show photos through `createSignedUrls` (1 hour TTL), generated server-side per request.
- Schema: `supabase/migrations/20261129000000_init.sql` (applied in the SQL editor). It also revokes Supabase's default `ALL` privileges (which include RLS-bypassing `TRUNCATE`) and grants `authenticated` only CRUD; `anon` gets nothing.

## Consequences

- ~150–400 KB per garment, so the free tier holds a few thousand photos.
- Grid tiles load full 1280px images; add Supabase image transforms or a thumbnail if the grid feels slow.
- Background removal can be added later as an optional step without changing storage.
