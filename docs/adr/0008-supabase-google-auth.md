# 0008. Supabase Auth with Google Sign-In (Login Required)

- **Date**: 2026-11-29
- **Category**: Engineering & Product
- **Status**: Accepted (resolves Open Decision #4)

## Context

Step 4 persists profiles, garments and purchase checks in Supabase with `user_id` + RLS ([ADR 0003](0003-multi-user-ready-schema.md)). RLS needs an authenticated user, so an auth method must be picked before any table exists. The owner already runs Supabase + Google sign-in in a sibling project (`hankkeut`) and wants the same setup.

## Options Considered

1. **Google OAuth via Supabase Auth**: no passwords to manage, one tap on a phone, and the setup is already familiar.
2. **Email magic link / one-time code**: works without a Google account, but needs email deliverability (Supabase's built-in SMTP is rate-limited) and is slower on mobile.
3. **Optional login (guest-first, as in hankkeut)**: rejected. Staple's core data (closet photos, body profile) lives server-side and AI calls cost money, so a guest mode would need a separate local store and still couldn't use the AI features safely.

## Decision

- **Supabase Auth + Google**, and **login is required** for every feature except the sign-in page.
- Supabase project `staple` (ref `wazkqsglzhjnktwnaidu`, region Seoul, free tier). Created with "auto-grant API access to new tables" **off** and "auto-enable RLS" **on**, so migrations must `grant` table access explicitly.
- Google OAuth client `staple-supabase` (Web) in Google Cloud project `staple` (`gen-lang-client-0990553692`), redirect URI `https://wazkqsglzhjnktwnaidu.supabase.co/auth/v1/callback`. The client secret lives only in Supabase's Google provider settings.
- Supabase URL configuration: Site URL `https://staple-rose.vercel.app`; redirect allow-list `https://staple-rose.vercel.app/**`, `http://localhost:3000/**`.
- The app uses only the **public** values: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (in `.env.local` and Vercel for Production, Preview and Development). The `sb_secret_…` key and the DB password are not used by the app and are not stored anywhere in the repo.

## Consequences

- The Google consent screen was published **In production** on 2026-11-29 (basic scopes, so no verification). Branding: home page `https://staple-rose.vercel.app`, privacy policy `https://staple-rose.vercel.app/privacy`, authorized domains `staple-rose.vercel.app` and `wazkqsglzhjnktwnaidu.supabase.co`. Adding a logo or sensitive scopes would trigger Google verification.
- The Email provider is still enabled by Supabase default. The UI exposes only Google; disable Email in Supabase if unused sign-ups become a concern.
- Vercel preview URLs are not in the redirect allow-list, so OAuth on previews falls back to the Site URL. Add a preview wildcard if preview logins are needed.
- To check on a real device: Google sign-in from the home-screen PWA on iOS must return into the PWA, not into Safari (same open question as hankkeut ADR 0008). If it fails, add email one-time-code login as a fallback.
