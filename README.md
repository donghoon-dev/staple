# Staple

> *"Individuality is something you layer on only after mastering the fundamentals."*

**Staple** is a mobile-first Progressive Web App (PWA) personal wardrobe director designed around building a timeless, high-versatility foundation before chasing trends.

Snap photos of the clothes you own for instant structured labeling, check new items in the fitting room before buying to avoid duplicates, and get tailored fabric and silhouette recommendations based on your body profile and a timeless essentials matrix.

## Core Capabilities

1. **Body & Lifestyle Baseline**: Captures gender (`male` / `female`), height, weight, body traits, fabric sensitivities, and daily dress context (smart-casual office vs. relaxed everyday).
2. **Zero-Friction Closet Labeling**: Snap a garment photo (plus an optional quick note) to automatically extract category, neutral/color tone, material, weight, seasonality, fit, and staple mapping.
3. **Buy-or-Pass Fitting Room Checker**: Upload a photo or screenshot of an item you want to buy to check closet overlap, immediate outfit pairings with items you already own, and body/material suitability.
4. **Wardrobe Gap & Trend-Safe Advisor**: Audits your closet against a timeless Men's & Women's Essentials Matrix, prioritizing missing foundational pieces and wearable trends that integrate cleanly with your staples.

## Documentation & Agent Handoff

This repository is structured for **zero-context-loss continuity** across sessions and AI coding agents:

- **[AGENTS.md](AGENTS.md)**: Project domain rules (inherits workspace-wide standards from `../AGENTS.md`)
- **[docs/status.md](docs/status.md)**: **Start here** — current phase, human action items, and prioritized next tasks
- **[docs/README.md](docs/README.md)**: Full documentation index and open design decisions
- **[docs/product/concept.md](docs/product/concept.md)**: Product vision, core user flows, non-goals, and conceptual schema
- **[docs/product/essentials-matrix.md](docs/product/essentials-matrix.md)**: Timeless Men's (22 slots) & Women's (25 slots) capsule wardrobe matrix
- **[docs/adr/README.md](docs/adr/README.md)**: Architecture & Product Decision Records (ADRs)
