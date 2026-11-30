# Architecture & Product Decision Records (ADR)

Both engineering architecture choices and product/business decisions live here so any human or AI agent can understand *why* the system is shaped the way it is—months later or in a brand-new session.

## Conventions

- File naming: `NNNN-short-kebab-title.md` (monotonically increasing).
- Never delete reversed decisions; mark the old record `Superseded by NNNN` and add a new ADR.
- Categories: `Engineering`, `Product`, or `Engineering & Product`.
- Template: [template.md](template.md)

## Index

| ID | Title | Category | Status |
|---|---|---|---|
| [0001](0001-essentials-first-philosophy.md) | Essentials-First Philosophy and Gender-Inclusive Timeless Matrix | Product | Accepted |
| [0002](0002-nextjs-pwa.md) | Mobile-First Next.js PWA Architecture | Engineering & Product | Accepted |
| [0003](0003-multi-user-ready-schema.md) | Multi-User Ready Data Isolation (`user_id` + RLS) from Day 1 | Engineering & Product | Accepted |
| [0004](0004-gemini-api-and-full-wardrobe-context.md) | Gemini API (Provider-Agnostic Adapter) & Full Wardrobe Snapshot Context | Engineering | Accepted |
| [0005](0005-documentation-first-handoff.md) | Documentation-First Workflow & Workspace-Shared `AGENTS.md` | Engineering & Product | Accepted |
| [0006](0006-ai-layer-implementation.md) | AI Layer Implementation: REST Gemini Adapter, Dev Mock, Schema-Gated Output | Engineering | Accepted |
| [0007](0007-vercel-hosting.md) | Host the PWA on Vercel | Engineering | Accepted |
| [0008](0008-supabase-google-auth.md) | Supabase Auth with Google Sign-In (Login Required) | Engineering & Product | Accepted |
| [0009](0009-versioning-and-roadmap.md) | Milestone SemVer, In-App Release Notes, and the Road to 1.0 | Product & Engineering | Accepted |
| [0010](0010-garment-image-storage.md) | Garment Photos: Client Downscale + Private Supabase Storage | Engineering & Product | Accepted |
| [0011](0011-background-labeling-queue.md) | Background Labeling with a Drafts Queue | Engineering & Product | Accepted |
| [0012](0012-korean-first-i18n.md) | Korean-First UI with an English Switch (Cookie Locale + `[lang]` Root Segment) | Engineering & Product | Accepted |
| [0013](0013-keep-supabase-primary-defer-drive-backup.md) | Keep Supabase as Primary Photo Storage; Defer Optional Google Drive Backup | Engineering & Product | Accepted |
| [0014](0014-recommendations-and-personal-matrix.md) | Personalized Recommendations (0.6.0) and Overlay-Based Personal Matrix (0.7.0) | Product & Engineering | Accepted |
| [0015](0015-in-app-account-deletion-and-offline-shell.md) | In-App Account Deletion (SQL RPC) and Minimal Offline PWA Shell | Engineering & Product | Accepted |
| [0016](0016-saved-outfits-and-ai-look-director.md) | Saved Go-To Outfits (`outfits`) and AI Look Director (v0.9.0) | Product & Engineering | Accepted |
