-- 0.8.0 in-app account & data deletion (ADR 0015).
-- Allows an authenticated user to permanently delete ONLY their own auth.users row without
-- storing an RLS-bypassing sb_secret_ key in the app (preserving ADR 0008).
-- All public tables (profiles, garments, garment_drafts, purchase_checks) reference
-- auth.users(id) with ON DELETE CASCADE, so their rows are removed atomically.
-- Storage objects in the private `garments` bucket must be removed via the Storage API first
-- (Supabase blocks direct SQL deletes on storage.objects).

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
