# 0001. Essentials-First Philosophy and Gender-Inclusive Timeless Matrix

- **Date**: 2026-11-29
- **Category**: Product
- **Status**: Accepted

## Context

The creator wants a wardrobe tool rooted in the belief that *"individuality is layered on only after mastering the fundamentals"*—preventing impulse duplicates and guiding users who do not obsess over fashion toward high-versatility basics. While built for the creator first, it must support both men and women as future users join.

## Options Considered

1. **Unconstrained AI Stylist**: Rely purely on ad-hoc LLM fashion suggestions without a fixed domain rubric.
2. **Timeless Essentials Matrix Director**: Anchor wardrobe gap analysis and purchase evaluation on an explicit, trend-proof Men's & Women's Essentials Matrix.

## Decision

Adopt **Option 2**. Define canonical Men's and Women's staple matrices (`docs/product/essentials-matrix.md`) and lock AI evaluation priority to:
1. Filling missing foundational staples
2. Preventing duplicates and maximizing outfit compatibility with owned items
3. Matching fabric and silhouette to the user's physical traits
4. Introducing trends only when they blend effortlessly into neutral staples

## Consequences

- Gives non-expert users a concrete, unchanging checklist rather than inconsistent AI opinions.
- Stabilizes LLM outputs across models and sessions.
