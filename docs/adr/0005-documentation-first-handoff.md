# 0005. Documentation-First Workflow & Workspace-Shared `AGENTS.md`

- **Date**: 2026-11-29
- **Category**: Engineering & Product
- **Status**: Accepted

## Context

Development spans multiple sessions and potentially multiple AI agents (Antigravity/Gemini, Claude Code, Codex, Cursor). Context trapped in chat transcripts causes repeated onboarding friction. At the same time, repeating identical workflow instructions across every project under `/Users/a1234/workspace` creates drift.

## Decision

1. **Workspace Root Rules (`/Users/a1234/workspace/AGENTS.md`)**: Centralize universal workflow standards (repository self-containment, same-commit doc updates, ADR discipline, decision escalation, secret hygiene, and English commit conventions) at the parent workspace directory.
2. **Project `AGENTS.md` Reference + Standalone Fallback**: Keep `staple/AGENTS.md` focused on Staple's domain rules while explicitly referencing `../AGENTS.md`, accompanied by a concise fallback summary so standalone GitHub clones remain 100% self-explanatory.

## Consequences

- Shared habits are maintained in one place locally across all workspace projects while `donghoon-dev/staple` stays completely self-contained in English on GitHub.
