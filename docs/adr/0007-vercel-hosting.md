# 0007. Host the PWA on Vercel

- **Date**: 2026-11-29
- **Category**: Engineering
- **Status**: Accepted

## Context

The PWA needs a public HTTPS origin: home-screen install, camera capture and service workers only work over HTTPS, and real-device testing (status.md) is blocked without it. Server Actions call Gemini with a server-only key, so the host must run Node server code and hold secrets as environment variables.

## Options Considered

1. **Vercel** — first-party Next.js host, zero-config App Router/Server Actions/`cacheComponents` support, preview deployment per branch, encrypted env vars. Hobby tier is free for personal, non-commercial use.
2. **Cloudflare / Netlify** — viable, but Next.js 16 features arrive via adapters and lag behind.
3. **Self-host (Docker/VPS)** — full control, but manual TLS, deploys and patching for a single-user app.

## Decision

Deploy on **Vercel** (owner's choice, 2026-11-29), starting on the Hobby tier. Production env vars: `GEMINI_API_KEY` (and optional `GEMINI_MODEL`), later Supabase keys. Never expose them with `NEXT_PUBLIC_`.

## Consequences

- Preview URLs per branch double as the real-device HTTPS test target.
- Hobby serverless functions have execution time limits; the Gemini adapter's per-attempt timeout (20s) and model fallback chain must stay within them — re-check if labeling latency grows.
- Hobby is non-commercial; revisit (Pro tier) if Staple is ever offered to other users commercially.
