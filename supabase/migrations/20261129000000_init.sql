-- Staple 0.2.0 schema: profiles, garments, purchase_checks + private `garments` bucket.
-- Project settings (ADR 0008): auto-grant to API roles is OFF, so every table grants explicitly.
-- Columns mirror docs/product/domain-schema.md in snake_case. Applied via the Supabase SQL editor.

-- ───────────── profiles ─────────────
create table public.profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  gender      text not null check (gender in ('male', 'female')),
  height_cm   numeric(5,1) not null check (height_cm between 100 and 230),
  weight_kg   numeric(5,1) not null check (weight_kg between 30 and 250),
  body_traits jsonb not null default '{}'::jsonb,
  lifestyle   text not null check (lifestyle in ('business_formal', 'business_casual', 'smart_casual', 'relaxed_casual')),
  avoid_notes text not null default '' check (char_length(avoid_notes) <= 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ───────────── garments ─────────────
create table public.garments (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  image_path        text not null,
  title             text not null check (char_length(title) between 1 and 120),
  category_major    text not null check (category_major in ('outerwear', 'tops', 'bottoms', 'skirts_dresses', 'footwear', 'accessories')),
  category_minor    text not null check (char_length(category_minor) between 1 and 60),
  essential_slot_id text check (essential_slot_id ~ '^[MW]-[A-Z]+-[0-9]{2}$'),
  colors            jsonb not null,
  material          text not null check (char_length(material) between 1 and 120),
  weight_level      text not null check (weight_level in ('light', 'mid', 'heavy')),
  seasons           text[] not null check (cardinality(seasons) >= 1 and seasons <@ array['spring', 'summer', 'fall', 'winter']),
  fit               text not null check (fit in ('slim', 'regular', 'relaxed', 'wide')),
  role              text not null check (role in ('staple', 'sub_staple', 'accent')),
  memo              text check (char_length(memo) <= 1000),
  archived_at       timestamptz,
  created_at        timestamptz not null default now()
);
create index garments_user_created_idx on public.garments (user_id, created_at desc);

-- ───────────── purchase_checks (used from 0.3.0) ─────────────
create table public.purchase_checks (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid not null default auth.uid() references auth.users (id) on delete cascade,
  image_path              text not null,
  candidate_summary       text not null,
  verdict                 text not null check (verdict in ('strong_buy', 'conditional_buy', 'pass')),
  overlapping_garment_ids uuid[] not null default '{}',
  analysis_json           jsonb not null,
  final_action            text not null default 'undecided' check (final_action in ('bought', 'skipped', 'undecided')),
  created_at              timestamptz not null default now()
);
create index purchase_checks_user_created_idx on public.purchase_checks (user_id, created_at desc);

-- ───────────── RLS: owner-only ─────────────
alter table public.profiles enable row level security;
alter table public.garments enable row level security;
alter table public.purchase_checks enable row level security;

create policy "profiles: owner" on public.profiles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "garments: owner" on public.garments for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "purchase_checks: owner" on public.purchase_checks for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Explicit grants. Despite "auto-grant off", default privileges still gave anon/authenticated ALL
-- (incl. TRUNCATE, which bypasses RLS), so revoke first. `anon` gets nothing.
revoke all on public.profiles, public.garments, public.purchase_checks from anon, authenticated;
grant select, insert, update, delete on public.profiles, public.garments, public.purchase_checks to authenticated;

-- ───────────── Storage: private `garments` bucket, files under `<user_id>/…` ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('garments', 'garments', false, 1048576, array['image/jpeg', 'image/png', 'image/webp']);

create policy "garments bucket: owner read" on storage.objects for select to authenticated
  using (bucket_id = 'garments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "garments bucket: owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'garments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "garments bucket: owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'garments' and (storage.foldername(name))[1] = (select auth.uid())::text);
