-- 0.9.0 My Looks & AI Outfit Director (ADR 0016):
-- Stores user-saved go-to outfit combinations referencing existing garments (zero extra photo storage).
-- Automatically cascades on auth.users deletion (compatible with delete_my_account() from 0.8.0).

create table public.outfits (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  garment_ids uuid[] not null check (cardinality(garment_ids) between 1 and 8),
  seasons     text[] not null check (cardinality(seasons) >= 1 and seasons <@ array['spring', 'summer', 'fall', 'winter']),
  occasion    text not null default 'daily' check (occasion in ('daily', 'work', 'weekend', 'smart')),
  memo        text check (char_length(memo) <= 500),
  source      text not null default 'manual' check (source in ('manual', 'ai')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index outfits_user_created_idx on public.outfits (user_id, created_at desc);

alter table public.outfits enable row level security;
create policy "outfits: owner" on public.outfits for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.outfits from anon, authenticated;
grant select, insert, update, delete on public.outfits to authenticated;
