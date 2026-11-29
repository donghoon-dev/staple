# Staple — Project Rules (All AI Tools)

This is the single project-level instruction file for all AI coding agents (`CLAUDE.md` simply points here).

## 1. Shared Workspace Rules (Mandatory First Read)

Read **[../AGENTS.md](../AGENTS.md)** (`/Users/a1234/workspace/AGENTS.md`) first for workspace-wide rules on repository self-containment, documentation-first commits, ADR governance, secret hygiene, and commit conventions.

> **Standalone Clone Fallback**: If `../AGENTS.md` is not present (e.g., cloned standalone in CI or a cloud environment), strictly follow these rules:
> 1. Read `docs/status.md` first, then `docs/README.md` and `docs/adr/README.md`.
> 2. Update `docs/` (`status.md`, `journal.md`, specs, and `docs/adr/` for technical or product/business decisions) **in the same commit** as code changes.
> 3. Escalate non-trivial backend/security/cost decisions to the user with options + recommendation (`docs/README.md` → Open Decisions).
> 4. Never commit secrets/API keys. Commit autonomously in small logical units at natural checkpoints (ask before pushing). English imperative subject; optional body of short `-` bullets with meaningful content only; **no** `Co-Authored-By` or AI footers.

---

## 2. Staple Domain Rules

- **What This Is**: A mobile-first PWA wardrobe director that auto-labels clothing photos, evaluates potential purchases ("Buy or Pass") against the user's existing closet, and fills wardrobe gaps using timeless Men's & Women's essentials matrices tailored to the user's body profile.
- **Target Audience**: Built primarily for daily personal use by the creator, but architected from Day 1 for multi-user isolation (`user_id` + RLS) and gender-inclusive essentials (`male` / `female`).
- **Core Product Philosophy**:
  > *"Individuality is something you layer on only after mastering the fundamentals."*
  - Every AI prompt and recommendation must prioritize:
    1. Filling missing timeless essentials ([docs/product/essentials-matrix.md](docs/product/essentials-matrix.md))
    2. Preventing duplicate or low-versatility purchases
    3. Matching fabric weight, drape, and silhouette to the user's height, weight, and body traits
    4. Recommending current trends **only** when they blend effortlessly into existing staples
- **Immutable Slot IDs**: Never rename existing `M-*` or `W-*` slot IDs in `docs/product/essentials-matrix.md` once garments reference them via `essential_slot_id`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
