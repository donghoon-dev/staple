-- 0.3.0 background labeling (ADR 0011): uploaded photos wait here until the AI labels them and
-- the owner confirms the tags. The table doubles as a tiny per-user job queue.

create table public.garment_drafts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  image_path  text not null,
  memo        text check (char_length(memo) <= 1000),
  status      text not null default 'queued' check (status in ('queued', 'labeling', 'ready', 'failed')),
  label       jsonb,
  provider    text,
  error       text,
  attempts    int not null default 0,
  started_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index garment_drafts_user_status_idx on public.garment_drafts (user_id, status, created_at);

alter table public.garment_drafts enable row level security;
create policy "garment_drafts: owner" on public.garment_drafts for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.garment_drafts from anon, authenticated;
grant select, insert, update, delete on public.garment_drafts to authenticated;

-- Claim the caller's oldest queued draft, keeping at most `p_max_active` labeling at once
-- (free-tier Gemini rate limits). Drafts stuck in `labeling` longer than `p_stale_seconds`
-- (a worker that died) are re-queued first. Runs as the caller, so RLS still applies.
create or replace function public.claim_garment_draft(p_max_active int default 2, p_stale_seconds int default 180)
returns setof public.garment_drafts
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    return;
  end if;

  update public.garment_drafts
     set status = 'queued', updated_at = now()
   where user_id = uid and status = 'labeling'
     and started_at < now() - make_interval(secs => p_stale_seconds);

  if (select count(*) from public.garment_drafts where user_id = uid and status = 'labeling') >= p_max_active then
    return;
  end if;

  return query
    update public.garment_drafts d
       set status = 'labeling', started_at = now(), attempts = d.attempts + 1, updated_at = now()
     where d.id = (
       select q.id from public.garment_drafts q
        where q.user_id = uid and q.status = 'queued'
        order by q.created_at
        limit 1
        for update skip locked
     )
    returning d.*;
end;
$$;

revoke all on function public.claim_garment_draft(int, int) from public, anon;
grant execute on function public.claim_garment_draft(int, int) to authenticated;
