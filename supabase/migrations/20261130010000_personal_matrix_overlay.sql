-- Staple 0.7.0 personal essentials matrix overlay (ADR 0014):
-- 1. Persist per-user overlay JSON (`hide`, `promote`, `custom`) on `profiles`.
--    Canonical M-* / W-* slot IDs remain immutable; existing RLS/grants on `profiles` apply automatically.
-- 2. Extend `garments.essential_slot_id` check constraint to accept collision-safe custom slot IDs (`U-<6-12 chars>`).

alter table public.profiles
  add column if not exists matrix_overlay jsonb not null default '{}'::jsonb;

alter table public.garments
  drop constraint if exists garments_essential_slot_id_check;

alter table public.garments
  add constraint garments_essential_slot_id_check
  check (essential_slot_id ~ '^([MW]-[A-Z]+-[0-9]{2}|U-[a-z0-9]{6,12})$');
