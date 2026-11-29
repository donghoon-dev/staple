# 0003. Multi-User Ready Data Isolation (`user_id` + RLS) from Day 1

- **Date**: 2026-11-29
- **Category**: Engineering & Product
- **Status**: Accepted

## Context

The creator is User #1, but friends and external users may onboard later. Retrofitting authentication and tenant isolation onto a single-user database + image bucket later is error-prone.

## Options Considered

1. **Single-User Local / Unscoped Database**: Hardcode a single closet with no `user_id` column.
2. **Multi-Tenant Schema from Day 1 (Supabase Auth + Postgres RLS + Private Storage)**: Scope every profile, garment, image path, and purchase check by `user_id`.

## Decision

Adopt **Option 2**. Every table and storage object path is partitioned by `user_id` with Row Level Security (RLS) enforced from the initial migration, running at $0 on Supabase's free tier during personal use.

## Consequences

- Zero schema migration pain when opening sign-ups to additional users.
- Garment and fitting-room photos stay protected in private storage buckets accessed via short-lived signed URLs.
