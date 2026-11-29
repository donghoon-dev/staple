# 0004. Gemini API (Provider-Agnostic Adapter) & Full Wardrobe Snapshot Context

- **Date**: 2026-11-29
- **Category**: Engineering
- **Status**: Accepted

## Context

1. Core workflows require fast, accurate multimodal vision + structured JSON output.
2. Personal usage costs should stay at or near $0 by leveraging Google AI Studio's Free Tier or the monthly $10 API credit included with Google AI Pro subscriptions.
3. Holistic gap analysis (*"You own four dark coats but no light knitwear"*) requires seeing the entire wardrobe at once.

## Options Considered

- **AI Integration**: Hardcode one vendor SDK vs. wrap behind a clean `WardrobeAIProvider` interface starting with Gemini API.
- **Closet Context Strategy**: Vector RAG top-K retrieval vs. injecting the user's full structured wardrobe JSON snapshot.

## Decision

1. **Use Gemini API behind a provider-agnostic interface**: Official `GEMINI_API_KEY` handles multimodal labeling and purchase checks at minimal/zero out-of-pocket cost, while keeping future swaps to Claude or OpenAI trivial.
2. **Inject Full Wardrobe JSON Snapshot (No Vector RAG)**: A typical personal wardrobe (30–200 items) serializes to roughly 2,000–8,000 tokens of compact JSON—well within modern context windows and cheap on Flash/Pro-tier models. Passing the complete closet snapshot + body profile + gender Essentials Matrix enables accurate whole-closet reasoning that top-K RAG misses.

## Consequences

- Eliminates vector embedding infrastructure and sync bugs.
- Wardrobe prompt serializer should strip verbose fields (URLs, timestamps) to keep token usage lean as closets grow.
