create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  pin_code text not null,
  role text not null check (role in ('admin', 'reception')),
  must_change_pin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists users_username_lower_key on public.users (lower(username));

create table if not exists public.internal_login_attempts (
  username text primary key,
  failed_attempts integer not null default 0,
  locked_until timestamptz
);

create table if not exists public.patients (
  id text primary key,
  name text not null,
  phone text not null default '',
  created_at timestamptz not null default now(),
  data jsonb not null default '{}'::jsonb
);

create table if not exists public.appointments (
  id text primary key,
  patient_id text not null references public.patients(id) on delete cascade,
  date timestamptz not null,
  status text not null default 'scheduled',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.treatments (
  id text primary key,
  patient_id text references public.patients(id) on delete cascade,
  notes text not null default '',
  price numeric(12, 2) not null default 0,
  created_at timestamptz not null default now(),
  data jsonb not null default '{}'::jsonb
);

create table if not exists public.app_records (
  id text primary key,
  collection text not null,
  value jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists appointments_patient_id_idx on public.appointments(patient_id);
create index if not exists treatments_patient_id_idx on public.treatments(patient_id);
create index if not exists app_records_collection_id_idx on public.app_records(collection, id);

alter table public.users enable row level security;
alter table public.internal_login_attempts enable row level security;
alter table public.patients enable row level security;
alter table public.appointments enable row level security;
alter table public.treatments enable row level security;
alter table public.app_records enable row level security;

revoke all on public.users from anon, authenticated;
revoke all on public.internal_login_attempts from anon, authenticated;
revoke all on public.patients from anon, authenticated;
revoke all on public.appointments from anon, authenticated;
revoke all on public.treatments from anon, authenticated;
revoke all on public.app_records from anon, authenticated;

grant select, insert, update, delete on public.users to service_role;
grant select, insert, update, delete on public.internal_login_attempts to service_role;
grant select, insert, update, delete on public.patients to service_role;
grant select, insert, update, delete on public.appointments to service_role;
grant select, insert, update, delete on public.treatments to service_role;
grant select, insert, update, delete on public.app_records to service_role;

create or replace function public.verify_internal_pin(p_username text, p_pin text)
returns table(user_id uuid, username text, role text, must_change_pin boolean, locked_until timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_username text := lower(trim(p_username));
  login_attempt public.internal_login_attempts%rowtype;
  matched_user public.users%rowtype;
  new_failures integer;
  new_lock timestamptz;
begin
  if normalized_username !~ '^[a-z0-9._-]{3,30}$' or p_pin !~ '^[0-9]{4}$' then
    return query select null::uuid, null::text, null::text, null::boolean, null::timestamptz;
    return;
  end if;

  insert into public.internal_login_attempts(username, failed_attempts)
  values (normalized_username, 0)
  on conflict (username) do nothing;

  select * into login_attempt
  from public.internal_login_attempts
  where internal_login_attempts.username = normalized_username
  for update;

  if login_attempt.locked_until is not null and login_attempt.locked_until > now() then
    return query select null::uuid, null::text, null::text, null::boolean, login_attempt.locked_until;
    return;
  end if;

  select * into matched_user
  from public.users as u
  where lower(u.username) = normalized_username;

  if matched_user.id is not null
    and extensions.crypt(p_pin, matched_user.pin_code) = matched_user.pin_code then
    delete from public.internal_login_attempts where internal_login_attempts.username = normalized_username;
    return query select matched_user.id, matched_user.username, matched_user.role,
      matched_user.must_change_pin, null::timestamptz;
    return;
  end if;

  new_failures := login_attempt.failed_attempts + 1;
  new_lock := null;
  if new_failures >= 5 then
    new_failures := 0;
    new_lock := now() + interval '15 minutes';
  end if;

  update public.internal_login_attempts
  set failed_attempts = new_failures, locked_until = new_lock
  where internal_login_attempts.username = normalized_username;

  return query select null::uuid, null::text, null::text, null::boolean, new_lock;
end;
$$;

create or replace function public.hash_internal_pin(p_pin text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_pin !~ '^[0-9]{4}$' then
    raise exception 'PIN must contain exactly four digits';
  end if;
  return extensions.crypt(p_pin, extensions.gen_salt('bf', 12));
end;
$$;

revoke all on function public.verify_internal_pin(text, text) from public, anon, authenticated;
revoke all on function public.hash_internal_pin(text) from public, anon, authenticated;
grant execute on function public.verify_internal_pin(text, text) to service_role;
grant execute on function public.hash_internal_pin(text) to service_role;

insert into public.users(username, pin_code, role, must_change_pin)
values
  ('admin', extensions.crypt('1234', extensions.gen_salt('bf', 12)), 'admin', true),
  ('reception', extensions.crypt('0000', extensions.gen_salt('bf', 12)), 'reception', true)
on conflict (lower(username)) do nothing;
