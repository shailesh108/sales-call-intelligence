-- Assign each call to an employee (agent) so they see "their" customer calls.
-- Run after schema.sql / migration_fix_profiles_rls_recursion.sql

alter table public.calls
  add column if not exists agent_user_id uuid references auth.users (id) on delete restrict;

-- Backfill: treat existing uploader as the agent
update public.calls
set agent_user_id = user_id
where agent_user_id is null;

alter table public.calls
  alter column agent_user_id set not null;

-- RLS: employees see calls where they are the assigned agent OR they uploaded; admins see all
drop policy if exists "calls_select" on public.calls;
drop policy if exists "calls_insert" on public.calls;
drop policy if exists "calls_update" on public.calls;
drop policy if exists "calls_delete" on public.calls;

create policy "calls_select"
  on public.calls for select
  using (
    public.is_admin(auth.uid())
    or auth.uid() = user_id
    or auth.uid() = agent_user_id
  );

-- Admin uploads on behalf of org (user_id = admin); employee uploads for self (both ids match)
create policy "calls_insert"
  on public.calls for insert
  with check (
    (
      public.is_admin(auth.uid())
      and user_id = auth.uid()
    )
    or (
      auth.uid() = user_id
      and auth.uid() = agent_user_id
    )
  );

create policy "calls_update"
  on public.calls for update
  using (
    public.is_admin(auth.uid())
    or auth.uid() = user_id
    or auth.uid() = agent_user_id
  );

create policy "calls_delete"
  on public.calls for delete
  using (
    public.is_admin(auth.uid())
    or auth.uid() = user_id
    or auth.uid() = agent_user_id
  );

-- Action items follow call access (unchanged logic, already uses call visibility)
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
        and (
          public.is_admin(auth.uid())
          or c.user_id = auth.uid()
          or c.agent_user_id = auth.uid()
        )
    )
  );

create policy "action_items_insert"
  on public.action_items for insert
  with check (
    exists (
      select 1
      from public.calls c
      where c.id = call_id
        and (
          public.is_admin(auth.uid())
          or c.user_id = auth.uid()
          or c.agent_user_id = auth.uid()
        )
    )
  );

create policy "action_items_update"
  on public.action_items for update
  using (
    exists (
      select 1
      from public.calls c
      where c.id = call_id
        and (
          public.is_admin(auth.uid())
          or c.user_id = auth.uid()
          or c.agent_user_id = auth.uid()
        )
    )
  );

create policy "action_items_delete"
  on public.action_items for delete
  using (
    exists (
      select 1
      from public.calls c
      where c.id = call_id
        and (
          public.is_admin(auth.uid())
          or c.user_id = auth.uid()
          or c.agent_user_id = auth.uid()
        )
    )
  );

-- Storage: admin may upload into any user folder (assigning audio to an employee)
drop policy if exists "Admins upload audio any folder" on storage.objects;

create policy "Admins upload audio any folder"
  on storage.objects for insert
  with check (
    bucket_id = 'audio-recordings'
    and auth.role() = 'authenticated'
    and public.is_admin(auth.uid())
  );

-- Employees can read audio for calls assigned to them (path = agent_user_id/...)
drop policy if exists "Employee read assigned call audio" on storage.objects;

create policy "Employee read assigned call audio"
  on storage.objects for select
  using (
    bucket_id = 'audio-recordings'
    and exists (
      select 1
      from public.calls c
      where c.audio_url = name
        and c.agent_user_id = auth.uid()
    )
  );
