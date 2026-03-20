-- Fix: infinite recursion (42P17) on profiles — policies must not SELECT profiles
-- inside another profiles policy. Run once in SQL Editor after schema exists.

create or replace function public.is_admin(check_uid uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = check_uid
      and p.role = 'admin'
  );
$$;

comment on function public.is_admin(uuid) is
  'RLS-safe admin check; SECURITY DEFINER avoids recursion on public.profiles';

grant execute on function public.is_admin(uuid) to authenticated;
grant execute on function public.is_admin(uuid) to service_role;

-- profiles
drop policy if exists "profiles_select" on public.profiles;
drop policy if exists "profiles_update_admin" on public.profiles;

create policy "profiles_select"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin(auth.uid()));

create policy "profiles_update_admin"
  on public.profiles for update
  using (public.is_admin(auth.uid()));

-- calls
drop policy if exists "calls_select" on public.calls;
drop policy if exists "calls_insert" on public.calls;
drop policy if exists "calls_update" on public.calls;
drop policy if exists "calls_delete" on public.calls;

create policy "calls_select"
  on public.calls for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

create policy "calls_insert"
  on public.calls for insert
  with check (auth.uid() = user_id or public.is_admin(auth.uid()));

create policy "calls_update"
  on public.calls for update
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

create policy "calls_delete"
  on public.calls for delete
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

-- action_items
drop policy if exists "action_items_select" on public.action_items;
drop policy if exists "action_items_insert" on public.action_items;
drop policy if exists "action_items_update" on public.action_items;
drop policy if exists "action_items_delete" on public.action_items;

create policy "action_items_select"
  on public.action_items for select
  using (
    exists (
      select 1
      from public.calls c
      where c.id = call_id
        and (c.user_id = auth.uid() or public.is_admin(auth.uid()))
    )
  );

create policy "action_items_insert"
  on public.action_items for insert
  with check (
    exists (
      select 1
      from public.calls c
      where c.id = call_id
        and (c.user_id = auth.uid() or public.is_admin(auth.uid()))
    )
  );

create policy "action_items_update"
  on public.action_items for update
  using (
    exists (
      select 1
      from public.calls c
      where c.id = call_id
        and (c.user_id = auth.uid() or public.is_admin(auth.uid()))
    )
  );

create policy "action_items_delete"
  on public.action_items for delete
  using (
    exists (
      select 1
      from public.calls c
      where c.id = call_id
        and (c.user_id = auth.uid() or public.is_admin(auth.uid()))
    )
  );

-- storage
drop policy if exists "Admins read all audio" on storage.objects;

create policy "Admins read all audio"
  on storage.objects for select
  using (
    bucket_id = 'audio-recordings'
    and public.is_admin(auth.uid())
  );
