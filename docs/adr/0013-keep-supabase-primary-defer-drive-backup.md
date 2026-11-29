# 0013. Keep Supabase as Primary Photo Storage; Defer Optional Google Drive Backup

- **Date**: 2026-11-30
- **Category**: Engineering & Product
- **Status**: Accepted

## Context

The owner proposed storing only tiny thumbnails in Supabase Storage and uploading detail/full-resolution garment photos to the user's own Google Drive (via Google OAuth, linking out to Drive from the garment detail screen). Two goals motivated the idea:

1. Stretching the 1 GB free Supabase Storage limit.
2. Keeping a durable, user-owned archive of wardrobe photos in Google Drive.

Neither goal is urgent right now, and core roadmap features (`v0.5.0` Buy or Pass `/check`, real-phone verification) are still ahead.

## Options Considered

1. **Tiny thumbnail in Supabase + required detail photo in Google Drive (external link)**
   - *Pros*: Near-zero server storage (~15–30 KB per garment); full-resolution photos (including care labels and weave detail) live in the user's Drive.
   - *Cons*:
     - **OAuth token lifecycle**: Supabase Auth only returns Google's `provider_token` (~1 hour TTL) on initial sign-in and does not auto-refresh it, requiring either frequent Google re-auth prompts or encrypted server-side `refresh_token` storage and renewal.
     - **AI pipeline friction**: Background Gemini labeling ([ADR 0011](0011-background-labeling-queue.md)) needs ~1024px detail to read fabric texture, which a tiny thumbnail lacks.
     - **Mobile UX & reliability**: Tapping a garment to inspect detail bounces the user out of the PWA into Google Drive; multi-photo uploads become slower and prone to partial failures; reorganizing or deleting files in Drive breaks app links.
2. **Keep Supabase Storage primary (tune WebP compression when needed) + defer optional Google Drive backup**
   - *Pros*: Keeps every view, zoom, and background AI label fast and self-contained inside the PWA; leaves the Google OAuth consent screen on basic scopes (`In production` without re-review); switching client downscale from 1280px JPEG (~150–400 KB) to ~1024px WebP (~50–90 KB) already stretches 1 GB to ~10,000–20,000 garments; durable Drive archiving can be added later as a non-blocking opt-in feature.
   - *Cons*: Original multi-megabyte camera files are not archived to Drive yet unless the user already keeps them in their phone's photo library.

## Decision

**Option 2.**

- Keep the private Supabase `garments` bucket ([ADR 0010](0010-garment-image-storage.md)) as the single primary store for grid, detail, and AI labeling images. Reject the thumbnail-only + external Drive link split.
- Stay focused on the core roadmap first (`v0.5.0` Buy or Pass `/check` and real-phone verification).
- When addressing storage headroom, tune client-side downscaling (e.g., ~1024px WebP) before introducing external storage providers.
- Keep **opt-in Google Drive backup / export** (`drive.file` scope — either bulk export of stored garments + metadata to a `Staple/` Drive folder, or optional background original archiving from Profile settings) as a post-core enhancement so Drive failures or expired tokens never block daily app use.

## Consequences

- No Google OAuth scope or consent-screen changes are needed right now ([ADR 0008](0008-supabase-google-auth.md)).
- Stored downscaled photos in Supabase remain available for a future one-click "Back up closet to Google Drive" or ZIP export feature at any time.
