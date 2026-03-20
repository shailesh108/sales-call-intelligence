-- Sales Call Intelligence — run in Supabase SQL Editor (includes admin / employee roles)

-- Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text,
  role       text not null default 'employee' check (role in ('admin', 'employee', 'customer')),
  created_at timestamptz default now()
);

-- Used in RLS policies instead of "EXISTS (SELECT … FROM profiles …)" to avoid 42P17 recursion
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

grant execute on function public.is_admin(uuid) to authenticated;
grant execute on function public.is_admin(uuid) to service_role;

alter table public.profiles enable row level security;

create policy "profiles_select"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin(auth.uid()));

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Only admins may change roles (via service role API or this policy)
create policy "profiles_update_admin"
  on public.profiles for update
  using (public.is_admin(auth.uid()));

create policy "profiles_update_self_non_role"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select pr.role from public.profiles pr where pr.id = auth.uid())
  );

-- New signups → profile row
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  r text;
begin
  r := coalesce(nullif(trim(new.raw_user_meta_data ->> 'role'), ''), 'employee');
  if r not in ('admin', 'employee', 'customer') then
    r := 'employee';
  end if;
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    r
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Calls
create table if not exists public.calls (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid references auth.users (id) on delete cascade,
  agent_user_id       uuid not null references auth.users (id) on delete restrict,
  agent_name          text not null,
  customer_name       text not null default '',
  customer_phone      text not null default '',
  customer_location   text not null default '',
  customer_email      text,
  audio_url           text not null,
  duration            int default 0,
  status              text default 'PENDING'
                      check (status in ('PENDING','TRANSCRIBING','ANALYSING','DONE','FAILED')),
  transcript          text,
  analysis            jsonb,
  overall_score       float,
  sentiment           text,
  agent_talk_pct      float,
  customer_talk_pct   float,
  keywords            text[] default '{}',
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

alter table public.calls enable row level security;

drop policy if exists "Users see own calls" on public.calls;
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
    or (
      exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role = 'customer'
      )
      and customer_email is not null
      and length(trim(customer_email)) > 0
      and lower(trim(customer_email)) = lower(trim(coalesce((auth.jwt() ->> 'email')::text, '')))
    )
  );

create policy "calls_insert"
  on public.calls for insert
  with check (
    (public.is_admin(auth.uid()) and user_id = auth.uid())
    or (auth.uid() = user_id and auth.uid() = agent_user_id)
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

-- Action items
create table if not exists public.action_items (
  id        uuid primary key default gen_random_uuid(),
  call_id   uuid references public.calls (id) on delete cascade,
  item      text not null,
  owner     text check (owner in ('agent', 'customer')),
  deadline  text,
  done      boolean default false
);

alter table public.action_items enable row level security;

drop policy if exists "Users see own action items" on public.action_items;
drop policy if exists "action_items_all" on public.action_items;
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

create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists calls_updated_at on public.calls;
create trigger calls_updated_at
  before update on public.calls
  for each row execute function public.update_updated_at();

-- Storage bucket
insert into storage.buckets (id, name, public)
values ('audio-recordings', 'audio-recordings', false)
on conflict (id) do nothing;

drop policy if exists "Auth users can upload audio" on storage.objects;
drop policy if exists "Auth users can read own audio" on storage.objects;
drop policy if exists "Admins read all audio" on storage.objects;

create policy "Auth users can upload audio"
  on storage.objects for insert
  with check (
    bucket_id = 'audio-recordings'
    and auth.role() = 'authenticated'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Auth users can read own audio"
  on storage.objects for select
  using (
    bucket_id = 'audio-recordings'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Admins read all audio"
  on storage.objects for select
  using (
    bucket_id = 'audio-recordings'
    and public.is_admin(auth.uid())
  );

create policy "Admins upload audio any folder"
  on storage.objects for insert
  with check (
    bucket_id = 'audio-recordings'
    and auth.role() = 'authenticated'
    and public.is_admin(auth.uid())
  );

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

create policy "Customer read call audio"
  on storage.objects for select
  using (
    bucket_id = 'audio-recordings'
    and exists (
      select 1
      from public.calls c
      where c.audio_url = name
        and c.customer_email is not null
        and length(trim(c.customer_email)) > 0
        and lower(trim(c.customer_email)) = lower(trim(coalesce((auth.jwt() ->> 'email')::text, '')))
        and exists (
          select 1 from public.profiles p
          where p.id = auth.uid() and p.role = 'customer'
        )
    )
  );

-- Promote your first admin (replace with your user id from auth.users):
-- update public.profiles set role = 'admin' where id = 'YOUR-USER-UUID';
