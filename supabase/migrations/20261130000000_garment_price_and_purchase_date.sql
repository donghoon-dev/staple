-- Staple 0.5.2: optional price (exact or approximate) and purchase date on garments.
-- Apply via the Supabase SQL editor before deploying v0.5.2.

alter table public.garments
  add column if not exists price text check (char_length(price) <= 40),
  add column if not exists purchased_on date;
