-- Customer fields on calls + customer role + RLS + storage read for customers.
--
-- HOW TO RUN (pick one):
--   A) Supabase Dashboard → SQL Editor → New query → paste this entire file → Run
--      (Safe to re-run: uses IF NOT EXISTS / DROP IF EXISTS where appropriate.)
--   B) From the repo: npm run db:migrate-customer  (requires DATABASE_URL in .env.local)
--

-- 1) Profile role: add customer
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('admin', 'employee', 'customer'));

-- 2) Signup: honor user_metadata.role = 'customer'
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

-- 3) Calls: customer contact + portal link (email must match auth user email)
alter table public.calls
  add column if not exists customer_name text not null default '',
  add column if not exists customer_phone text not null default '',
  add column if not exists customer_location text not null default '',
  add column if not exists customer_email text;

comment on column public.calls.customer_email is
  'If set (lowercase), users with role customer and matching login email may SELECT this call.';

update public.calls
set
  customer_name = coalesce(nullif(trim(customer_name), ''), 'Customer'),
  customer_phone = coalesce(customer_phone, ''),
  customer_location = coalesce(customer_location, '')
where true;

-- Optional: backfill display name for legacy rows that still have empty customer_name
update public.calls
set customer_name = 'Customer'
where nullif(trim(customer_name), '') is null;

drop policy if exists "calls_select" on public.calls;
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

-- 4) Storage: customers can play audio for calls linked to their email
drop policy if exists "Customer read call audio" on storage.objects;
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
