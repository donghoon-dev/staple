# 0002. Mobile-First Next.js PWA Architecture

- **Date**: 2026-11-29
- **Category**: Engineering & Product
- **Status**: Accepted

## Context

Users need instant smartphone camera access both at home (cataloging garments) and inside retail fitting rooms (Buy-or-Pass checks).

## Options Considered

1. **Mobile-First Next.js PWA**: Deployed on the web, installable to the mobile home screen with direct camera input.
2. **Native Cross-Platform App (Expo / React Native)**: Full native binary via TestFlight / App Stores.
3. **No-Code / Raw Cloud Folder (Google Drive, GitHub Repo, or Notion + Chat UI)**: Manual file uploads and chat prompts without a custom app.

## Decision

Adopt **Option 1 (Next.js App Router PWA)**.
- Raw folders/Drive create too much mobile friction in fitting rooms and cannot scale to future users.
- Native builds introduce store review and build-pipeline overhead before validating daily personal utility.
- A PWA installs directly to iOS/Android home screens, triggers native mobile camera capture, deploys instantaneously, and shares operational familiarity with sibling workspace projects.

## Consequences

- Zero store-approval bottleneck for daily personal testing.
- Must implement client-side image resizing/compression so high-resolution phone photos upload quickly over cellular connections.
