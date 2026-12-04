-- Wim Hof Center · schema, rules and row-level security
-- One house. Hand-picked instructors. Retreats by invitation.
--
-- Flow
--   1. applications      instructors apply (no account), admin approves or rejects
--   2. instructors       approved applicants get an account, a public profile and 3 referral codes
--   3. house_bookings    instructors hold dates in the house (one group at a time)
--   4. retreats          instructors create a retreat inside their dates, admin approves → public
--   5. registrations     participants sign up; seats are limited, then waitlist
--
-- Every table has RLS. Writes that need atomic checks go through security-definer
-- functions (register, cancel, approve, occupancy); no client can bypass them.

create extension if not exists unaccent with schema extensions;

-- ───────────────────────────────────────────── enums

create type public.app_role as enum ('admin', 'instructor', 'participant');
create type public.instructor_status as enum ('pending', 'approved', 'rejected');
create type public.booking_status as enum ('requested', 'confirmed', 'declined', 'cancelled');
create type public.retreat_status as enum ('draft', 'pending', 'approved', 'rejected', 'cancelled');
create type public.registration_status as enum ('confirmed', 'waitlisted', 'cancelled');
-- Phase 2 (Stripe): prepared, not wired.
create type public.paid_status as enum ('unpaid', 'pending', 'paid', 'refunded', 'waived');

-- ───────────────────────────────────────────── helpers

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- true when the statement comes straight from an API client (anon / authenticated),
-- false inside security-definer functions and for the service role.
create or replace function public.is_client_call()
returns boolean
language sql
stable
set search_path = ''
as $$
  select current_user in ('anon', 'authenticated');
$$;

create or replace function public.slugify(value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select trim(both '-' from regexp_replace(lower(extensions.unaccent(coalesce(value, ''))), '[^a-z0-9]+', '-', 'g'));
$$;

-- ───────────────────────────────────────────── profiles

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text check (char_length(full_name) <= 120),
  phone text check (char_length(phone) <= 40),
  role public.app_role not null default 'participant',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index profiles_email_key on public.profiles (lower(email));

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- new auth user → profile
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, lower(new.email), nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- clients may edit their name and phone, never their role or email
create or replace function public.guard_profile()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_client_call() and not public.is_admin() then
    new.role := old.role;
    new.email := old.email;
  end if;
  new.id := old.id;
  return new;
end;
$$;

create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile();

-- ───────────────────────────────────────────── instructors

create table public.instructors (
  id uuid primary key references public.profiles (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  display_name text not null check (char_length(display_name) between 2 and 120),
  country text check (char_length(country) <= 80),
  cert_level smallint not null check (cert_level between 1 and 3),
  years_experience smallint check (years_experience between 0 and 80),
  sessions_led integer check (sessions_led between 0 and 100000),
  headline text check (char_length(headline) <= 140),
  bio text check (char_length(bio) <= 2000),
  photo_path text,
  instagram text check (char_length(instagram) <= 80),
  website text check (website is null or website ~* '^https?://'),
  video_url text check (video_url is null or video_url ~* '^https?://'),
  status public.instructor_status not null default 'approved',
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger instructors_updated_at before update on public.instructors
  for each row execute function public.set_updated_at();

create or replace function public.is_approved_instructor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.instructors where id = (select auth.uid()) and status = 'approved'
  );
$$;

-- instructors edit their profile; status, level, slug and history stay with the admin
create or replace function public.guard_instructor()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_client_call() and not public.is_admin() then
    new.status := old.status;
    new.slug := old.slug;
    new.cert_level := old.cert_level;
    new.approved_at := old.approved_at;
    new.years_experience := old.years_experience;
    new.sessions_led := old.sessions_led;
  end if;
  new.id := old.id;
  return new;
end;
$$;

create trigger instructors_guard before update on public.instructors
  for each row execute function public.guard_instructor();

-- ───────────────────────────────────────────── applications

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  country text not null check (char_length(country) between 2 and 80),
  cert_level smallint not null check (cert_level between 1 and 3),
  certificate_path text not null,
  years_experience smallint not null check (years_experience between 0 and 80),
  sessions_led integer not null check (sessions_led between 0 and 100000),
  video_url text not null check (video_url ~* '^https?://'),
  motivation text not null check (char_length(motivation) between 1 and 500),
  referral_code text,
  status public.instructor_status not null default 'pending',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  instructor_id uuid references public.instructors (id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index applications_one_pending_per_email
  on public.applications (lower(email)) where status = 'pending';
create index applications_status_idx on public.applications (status, created_at desc);

-- ───────────────────────────────────────────── referral codes (3 per approved instructor)

create table public.referral_codes (
  code text primary key check (code ~ '^[A-Z0-9-]{6,32}$'),
  instructor_id uuid not null references public.instructors (id) on delete cascade,
  used_by_application uuid references public.applications (id) on delete set null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index referral_codes_instructor_idx on public.referral_codes (instructor_id);

create or replace function public.new_referral_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select 'WH-' || upper(substr(md5(gen_random_uuid()::text), 1, 4)) || '-'
              || upper(substr(md5(gen_random_uuid()::text), 1, 4));
$$;

-- ───────────────────────────────────────────── house: blocks and bookings

create table public.house_blocks (
  id uuid primary key default gen_random_uuid(),
  starts_on date not null,
  ends_on date not null,
  note text check (char_length(note) <= 200),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);

create table public.house_bookings (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references public.instructors (id) on delete cascade,
  starts_on date not null,
  ends_on date not null,
  status public.booking_status not null default 'requested',
  note text check (char_length(note) <= 500),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on >= starts_on),
  check (ends_on - starts_on <= 30),
  -- one group in the house at a time
  constraint house_bookings_no_overlap
    exclude using gist (daterange(starts_on, ends_on, '[]') with &&)
    where (status in ('requested', 'confirmed'))
);

create index house_bookings_instructor_idx on public.house_bookings (instructor_id);

create trigger house_bookings_updated_at before update on public.house_bookings
  for each row execute function public.set_updated_at();

-- client rules (runs as the caller, so it knows a client from the database's own code)
create or replace function public.guard_booking()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_client_call() or public.is_admin() then
    return new;
  end if;
  if not public.is_approved_instructor() or new.instructor_id is distinct from auth.uid() then
    raise exception 'Only instructors of the house book the house.' using errcode = '42501';
  end if;
  if tg_op = 'INSERT' then
    if new.status <> 'requested' then
      raise exception 'A booking starts as a request.' using errcode = '42501';
    end if;
    if new.starts_on <= current_date then
      raise exception 'Choose dates from tomorrow on.' using errcode = '22023';
    end if;
    new.decided_at := null;
  else
    -- instructors may only withdraw a booking
    if new.status <> 'cancelled' or old.status not in ('requested', 'confirmed')
       or new.starts_on <> old.starts_on or new.ends_on <> old.ends_on
       or new.instructor_id <> old.instructor_id then
      raise exception 'You can only withdraw a booking.' using errcode = '42501';
    end if;
    if exists (select 1 from public.retreats r
               where r.booking_id = old.id and r.status in ('pending', 'approved')) then
      raise exception 'Withdraw the retreat on these dates first.' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create trigger house_bookings_a_guard before insert or update on public.house_bookings
  for each row execute function public.guard_booking();

-- house rules for every booking, whoever writes it
create or replace function public.check_booking()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status in ('requested', 'confirmed') and exists (
    select 1 from public.house_blocks b
    where daterange(b.starts_on, b.ends_on, '[]') && daterange(new.starts_on, new.ends_on, '[]')
  ) then
    raise exception 'The house is closed on some of these days.';
  end if;

  if tg_op = 'UPDATE' and new.status is distinct from old.status
     and new.status in ('confirmed', 'declined', 'cancelled') then
    new.decided_at := now();
  end if;
  return new;
end;
$$;

create trigger house_bookings_check before insert or update on public.house_bookings
  for each row execute function public.check_booking();

create or replace function public.check_block()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.house_bookings k
    where k.status = 'confirmed'
      and daterange(k.starts_on, k.ends_on, '[]') && daterange(new.starts_on, new.ends_on, '[]')
  ) then
    raise exception 'A confirmed retreat is in the house on these days.' using errcode = '23P01';
  end if;
  return new;
end;
$$;

create trigger house_blocks_check before insert or update on public.house_blocks
  for each row execute function public.check_block();

-- ───────────────────────────────────────────── retreats

create table public.retreats (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references public.instructors (id) on delete cascade,
  booking_id uuid references public.house_bookings (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 3 and 120),
  starts_on date not null,
  duration_days smallint not null check (duration_days between 1 and 14),
  ends_on date generated always as (starts_on + (duration_days - 1)) stored,
  capacity smallint not null check (capacity between 1 and 60),
  price_cents integer not null check (price_cents between 0 and 10000000),
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  summary text check (char_length(summary) <= 280),
  description text not null check (char_length(description) between 1 and 5000),
  program text check (char_length(program) <= 5000),
  cover_path text,
  status public.retreat_status not null default 'pending',
  review_note text check (char_length(review_note) <= 500),
  seats_taken integer not null default 0,
  waitlist_count integer not null default 0,
  submitted_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index retreats_public_idx on public.retreats (status, starts_on);
create index retreats_instructor_idx on public.retreats (instructor_id, starts_on);

create trigger retreats_updated_at before update on public.retreats
  for each row execute function public.set_updated_at();

-- client rules for retreats (runs as the caller)
create or replace function public.guard_retreat()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_client_call() or public.is_admin() then
    return new;
  end if;

  if not public.is_approved_instructor() or new.instructor_id is distinct from auth.uid() then
    raise exception 'Only instructors of the house create retreats.' using errcode = '42501';
  end if;

  if tg_op = 'INSERT' then
    if new.status not in ('draft', 'pending') then
      raise exception 'A new retreat is a draft or waits for review.' using errcode = '42501';
    end if;
    if new.starts_on <= current_date then
      raise exception 'Choose dates from tomorrow on.' using errcode = '22023';
    end if;
    new.slug := null;
    new.seats_taken := 0;
    new.waitlist_count := 0;
    new.approved_at := null;
    new.review_note := null;
    return new;
  end if;

  -- system fields stay as they are
  new.instructor_id := old.instructor_id;
  new.slug := old.slug;
  new.seats_taken := old.seats_taken;
  new.waitlist_count := old.waitlist_count;
  new.approved_at := old.approved_at;
  new.review_note := old.review_note;
  new.booking_id := old.booking_id;

  if new.status is distinct from old.status
     and (old.status = 'approved' or new.status in ('approved', 'rejected')) then
    raise exception 'Only the house can change the status of this retreat.' using errcode = '42501';
  end if;

  if old.status = 'approved' and (
       new.starts_on <> old.starts_on or new.duration_days <> old.duration_days
    or new.capacity <> old.capacity or new.price_cents <> old.price_cents
    or new.currency <> old.currency) then
    raise exception 'Dates, seats and price of a public retreat are changed by the house.'
      using errcode = '42501';
  end if;

  if new.starts_on <> old.starts_on and new.starts_on <= current_date then
    raise exception 'Choose dates from tomorrow on.' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger retreats_a_guard before insert or update on public.retreats
  for each row execute function public.guard_retreat();

-- slug + keep the house booking in step with the retreat's dates
create or replace function public.prepare_retreat()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  bk public.house_bookings;
  base text;
  candidate text;
  n integer := 1;
  v_end date;
begin
  -- generated columns are not computed yet in a BEFORE trigger
  v_end := new.starts_on + (new.duration_days - 1);

  if tg_op = 'INSERT' and (new.slug is null or new.slug = '') then
    base := public.slugify(new.title || ' ' || to_char(new.starts_on, 'Mon YYYY'));
    candidate := base;
    while exists (select 1 from public.retreats where slug = candidate) loop
      n := n + 1;
      candidate := base || '-' || n;
    end loop;
    new.slug := candidate;
  end if;

  if new.status = 'pending' and (tg_op = 'INSERT' or old.status is distinct from 'pending') then
    new.submitted_at := now();
  end if;
  if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
    new.approved_at := now();
  end if;

  -- the house: a retreat in draft, review or public holds its days
  if new.status in ('draft', 'pending', 'approved') then
    if new.booking_id is not null then
      select * into bk from public.house_bookings
        where id = new.booking_id and instructor_id = new.instructor_id;
    end if;

    if bk.id is not null and bk.status in ('requested', 'confirmed')
       and bk.starts_on <= new.starts_on and bk.ends_on >= v_end then
      null; -- covered
    elsif bk.id is not null and bk.status = 'requested' and not exists (
      select 1 from public.retreats r where r.booking_id = bk.id and r.id <> new.id
        and r.status in ('draft', 'pending', 'approved')
    ) then
      update public.house_bookings
        set starts_on = new.starts_on, ends_on = v_end
        where id = bk.id;
    else
      bk := null;
      select * into bk from public.house_bookings
        where instructor_id = new.instructor_id
          and status in ('requested', 'confirmed')
          and starts_on <= new.starts_on and ends_on >= v_end
        order by status desc
        limit 1;
      if bk.id is null then
        insert into public.house_bookings (instructor_id, starts_on, ends_on, status)
          values (new.instructor_id, new.starts_on, v_end, 'requested')
          returning * into bk;
      end if;
      new.booking_id := bk.id;
    end if;
  end if;

  return new;
exception
  when exclusion_violation then
    raise exception 'These dates are no longer free in the house.' using errcode = '23P01';
end;
$$;

create trigger retreats_prepare before insert or update on public.retreats
  for each row execute function public.prepare_retreat();

-- after review: confirm or release the house
create or replace function public.sync_booking_after_retreat()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.booking_id is null then
    return new;
  end if;
  if new.status = 'approved' then
    update public.house_bookings set status = 'confirmed'
      where id = new.booking_id and status = 'requested';
  elsif new.status in ('rejected', 'cancelled')
        and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    update public.house_bookings
      set status = case when new.status = 'rejected' then 'declined'::public.booking_status
                        else 'cancelled'::public.booking_status end
      where id = new.booking_id
        and status in ('requested', 'confirmed')
        and not exists (
          select 1 from public.retreats r
          where r.booking_id = new.booking_id and r.id <> new.id
            and r.status in ('draft', 'pending', 'approved'));
  end if;
  return new;
end;
$$;

create trigger retreats_sync_booking after insert or update of status, booking_id on public.retreats
  for each row execute function public.sync_booking_after_retreat();

-- ───────────────────────────────────────────── registrations

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  retreat_id uuid not null references public.retreats (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null,
  phone text not null check (char_length(phone) between 5 and 40),
  health_confirmed boolean not null check (health_confirmed),
  waiver_accepted boolean not null check (waiver_accepted),
  status public.registration_status not null,
  paid_status public.paid_status not null default 'unpaid',
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (retreat_id, user_id)
);

create index registrations_retreat_idx on public.registrations (retreat_id, status, created_at);
create index registrations_user_idx on public.registrations (user_id);

create trigger registrations_updated_at before update on public.registrations
  for each row execute function public.set_updated_at();

-- seats and waitlist are counted by the database, never by a client
create or replace function public.refresh_retreat_counts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid uuid := coalesce(new.retreat_id, old.retreat_id);
begin
  update public.retreats r set
    seats_taken = (select count(*) from public.registrations g
                   where g.retreat_id = rid and g.status = 'confirmed'),
    waitlist_count = (select count(*) from public.registrations g
                      where g.retreat_id = rid and g.status = 'waitlisted')
  where r.id = rid;
  return null;
end;
$$;

create trigger registrations_counts after insert or update or delete on public.registrations
  for each row execute function public.refresh_retreat_counts();

-- sign up for a retreat: seat if one is free, else waitlist. Atomic (row lock).
create or replace function public.register_for_retreat(
  p_retreat_id uuid,
  p_full_name text,
  p_phone text,
  p_health_confirmed boolean,
  p_waiver_accepted boolean
)
returns table (registration_id uuid, status public.registration_status, waitlist_position integer)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  uid uuid := auth.uid();
  r public.retreats;
  existing public.registrations;
  mail text;
  taken integer;
  next_status public.registration_status;
  reg_id uuid;
begin
  if uid is null then
    raise exception 'Sign in to join a retreat.' using errcode = '28000';
  end if;
  if not coalesce(p_health_confirmed, false) or not coalesce(p_waiver_accepted, false) then
    raise exception 'Please confirm your health and accept the waiver.' using errcode = '23514';
  end if;

  select * into r from public.retreats where id = p_retreat_id and retreats.status = 'approved' for update;
  if r.id is null then
    raise exception 'This retreat is not open for registration.' using errcode = 'P0002';
  end if;
  if r.starts_on <= current_date then
    raise exception 'Registration for this retreat has closed.' using errcode = '22023';
  end if;

  select email into mail from auth.users where id = uid;

  select * into existing from public.registrations g
    where g.retreat_id = p_retreat_id and g.user_id = uid;

  if existing.id is not null and existing.status <> 'cancelled' then
    reg_id := existing.id;
    next_status := existing.status;
  else
    select count(*) into taken from public.registrations g
      where g.retreat_id = p_retreat_id and g.status = 'confirmed';
    next_status := case when taken < r.capacity then 'confirmed' else 'waitlisted' end;

    if existing.id is not null then
      update public.registrations set
        full_name = trim(p_full_name), phone = trim(p_phone), email = lower(mail),
        health_confirmed = true, waiver_accepted = true,
        status = next_status,
        paid_status = case when r.price_cents = 0 then 'waived'::public.paid_status else 'unpaid'::public.paid_status end,
        confirmed_at = case when next_status = 'confirmed' then now() end,
        cancelled_at = null, created_at = now()
      where id = existing.id;
      reg_id := existing.id;
    else
      insert into public.registrations
        (retreat_id, user_id, full_name, email, phone, health_confirmed, waiver_accepted, status,
         paid_status, confirmed_at)
      values
        (p_retreat_id, uid, trim(p_full_name), lower(mail), trim(p_phone), true, true, next_status,
         case when r.price_cents = 0 then 'waived'::public.paid_status else 'unpaid'::public.paid_status end,
         case when next_status = 'confirmed' then now() end)
      returning id into reg_id;
    end if;

    update public.profiles set
      full_name = coalesce(full_name, trim(p_full_name)),
      phone = coalesce(phone, trim(p_phone))
    where id = uid;
  end if;

  return query
    select reg_id, next_status,
      case when next_status = 'waitlisted' then (
        select count(*)::integer from public.registrations g
        where g.retreat_id = p_retreat_id and g.status = 'waitlisted'
          and g.created_at <= (select created_at from public.registrations where id = reg_id))
      end;
end;
$$;

-- move people up from the waitlist while seats are free; returns who moved up
create or replace function public.promote_waitlist_internal(p_retreat_id uuid)
returns setof uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.retreats;
  free integer;
begin
  select * into r from public.retreats where id = p_retreat_id for update;
  select r.capacity - count(*) into free from public.registrations
    where retreat_id = p_retreat_id and status = 'confirmed';
  if r.id is null or free <= 0 or r.status <> 'approved' then
    return;
  end if;
  return query
    update public.registrations g set status = 'confirmed', confirmed_at = now()
    where g.id in (
      select id from public.registrations
      where retreat_id = p_retreat_id and status = 'waitlisted'
      order by created_at
      limit free
    )
    returning g.id;
end;
$$;

-- for the admin, e.g. after raising the capacity
create or replace function public.promote_waitlist(p_retreat_id uuid)
returns setof uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  return query select * from public.promote_waitlist_internal(p_retreat_id);
end;
$$;

-- cancel a registration (own, or any for the admin); frees the seat for the waitlist
create or replace function public.cancel_registration(p_registration_id uuid)
returns table (promoted_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  g public.registrations;
begin
  select * into g from public.registrations where id = p_registration_id;
  if g.id is null or (g.user_id <> auth.uid() and not public.is_admin()) then
    raise exception 'Registration not found.' using errcode = 'P0002';
  end if;
  if g.status = 'cancelled' then
    return;
  end if;
  perform 1 from public.retreats where id = g.retreat_id for update;
  update public.registrations set status = 'cancelled', cancelled_at = now() where id = g.id;
  if g.status = 'confirmed' then
    return query select * from public.promote_waitlist_internal(g.retreat_id);
  end if;
end;
$$;

-- ───────────────────────────────────────────── house calendar for instructors

-- day by day: open, blocked, held (a request), booked. No names: instructors
-- only see that a day is taken, and whether it is theirs.
create or replace function public.house_calendar(p_from date, p_to date)
returns table (day date, state text, mine boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (public.is_admin() or public.is_approved_instructor()) then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  if p_to < p_from or p_to - p_from > 400 then
    raise exception 'Range too long.' using errcode = '22023';
  end if;
  return query
    select d::date,
      case
        when exists (select 1 from public.house_blocks b where d::date between b.starts_on and b.ends_on) then 'blocked'
        when k.status = 'confirmed' then 'booked'
        when k.status = 'requested' then 'held'
        else 'open'
      end,
      coalesce(k.instructor_id = auth.uid(), false)
    from generate_series(p_from, p_to, interval '1 day') d
    left join lateral (
      select hb.status, hb.instructor_id from public.house_bookings hb
      where hb.status in ('requested', 'confirmed') and d::date between hb.starts_on and hb.ends_on
      limit 1
    ) k on true
    order by 1;
end;
$$;

-- ───────────────────────────────────────────── review (admin)

create or replace function public.submit_application(
  p_full_name text,
  p_email text,
  p_country text,
  p_cert_level smallint,
  p_certificate_path text,
  p_years_experience smallint,
  p_sessions_led integer,
  p_video_url text,
  p_motivation text,
  p_referral_code text
)
returns table (application_id uuid, outcome text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  code_row public.referral_codes;
  v_code text := nullif(upper(trim(coalesce(p_referral_code, ''))), '');
  app_id uuid;
begin
  if v_code is not null then
    select rc.* into code_row from public.referral_codes rc
      join public.instructors i on i.id = rc.instructor_id and i.status = 'approved'
      where rc.code = v_code and rc.used_by_application is null
      for update of rc;
  end if;

  -- the rule: Level 2+, or invited by an instructor of the house
  if p_cert_level < 2 and code_row.code is null then
    return query select null::uuid, 'declined'::text;
    return;
  end if;

  if exists (select 1 from public.applications where lower(email) = lower(trim(p_email)) and status = 'pending') then
    return query select null::uuid, 'duplicate'::text;
    return;
  end if;
  if exists (select 1 from public.instructors i join public.profiles p on p.id = i.id
             where lower(p.email) = lower(trim(p_email))) then
    return query select null::uuid, 'member'::text;
    return;
  end if;

  insert into public.applications
    (full_name, email, country, cert_level, certificate_path, years_experience,
     sessions_led, video_url, motivation, referral_code)
  values
    (trim(p_full_name), lower(trim(p_email)), trim(p_country), p_cert_level, p_certificate_path,
     p_years_experience, p_sessions_led, trim(p_video_url), trim(p_motivation), code_row.code)
  returning id into app_id;

  if code_row.code is not null then
    update public.referral_codes set used_by_application = app_id, used_at = now()
      where referral_codes.code = code_row.code;
  end if;

  return query select app_id, 'pending'::text;
end;
$$;

-- approve: the applicant's account (created by the server) becomes an instructor
create or replace function public.approve_application(p_application_id uuid, p_user_id uuid)
returns table (instructor_slug text, codes text[])
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.applications;
  base text;
  candidate text;
  n integer := 1;
  new_codes text[] := '{}';
  c text;
begin
  if not public.is_admin() then
    raise exception 'Only the house approves.' using errcode = '42501';
  end if;
  select * into a from public.applications where id = p_application_id for update;
  if a.id is null or a.status <> 'pending' then
    raise exception 'This application is not waiting for review.' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id and lower(email) = lower(a.email)) then
    raise exception 'Account and application do not match.' using errcode = '23514';
  end if;

  update public.profiles set
    role = case when role = 'admin' then role else 'instructor'::public.app_role end,
    full_name = coalesce(full_name, a.full_name)
  where id = p_user_id;

  select slug into candidate from public.instructors where id = p_user_id;
  if candidate is null then
    base := public.slugify(a.full_name);
    if base = '' then base := 'instructor'; end if;
    candidate := base;
    while exists (select 1 from public.instructors where slug = candidate) loop
      n := n + 1;
      candidate := base || '-' || n;
    end loop;
  end if;

  insert into public.instructors
    (id, slug, display_name, country, cert_level, years_experience, sessions_led, video_url, status, approved_at)
  values
    (p_user_id, candidate, a.full_name, a.country, a.cert_level, a.years_experience, a.sessions_led,
     a.video_url, 'approved', now())
  on conflict (id) do update set
    status = 'approved', approved_at = now(), cert_level = excluded.cert_level,
    years_experience = excluded.years_experience, sessions_led = excluded.sessions_led;

  -- three invitations to pass on
  while coalesce(array_length(new_codes, 1), 0) < 3 loop
    c := public.new_referral_code();
    begin
      insert into public.referral_codes (code, instructor_id) values (c, p_user_id);
      new_codes := new_codes || c;
    exception when unique_violation then
      null;
    end;
  end loop;

  update public.applications set
    status = 'approved', reviewed_by = auth.uid(), reviewed_at = now(), instructor_id = p_user_id
  where id = a.id;

  return query select candidate, new_codes;
end;
$$;

create or replace function public.reject_application(p_application_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only the house decides.' using errcode = '42501';
  end if;
  update public.applications set status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now()
    where id = p_application_id and status = 'pending';
  if not found then
    raise exception 'This application is not waiting for review.' using errcode = 'P0002';
  end if;
  -- the invitation goes back to the instructor who gave it
  update public.referral_codes set used_by_application = null, used_at = null
    where used_by_application = p_application_id;
end;
$$;

-- ───────────────────────────────────────────── row-level security

alter table public.profiles enable row level security;
alter table public.instructors enable row level security;
alter table public.applications enable row level security;
alter table public.referral_codes enable row level security;
alter table public.house_blocks enable row level security;
alter table public.house_bookings enable row level security;
alter table public.retreats enable row level security;
alter table public.registrations enable row level security;

-- profiles
create policy "profiles: own or admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles: edit own or admin" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

-- instructors: the public sees approved instructors only
create policy "instructors: public approved" on public.instructors for select to anon, authenticated
  using (status = 'approved' or id = (select auth.uid()) or (select public.is_admin()));
create policy "instructors: edit own or admin" on public.instructors for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

-- applications: only the admin reads and decides (inserts run on the server)
create policy "applications: admin reads" on public.applications for select to authenticated
  using ((select public.is_admin()));
create policy "applications: admin decides" on public.applications for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- referral codes: each instructor sees their own three
create policy "referral codes: own or admin" on public.referral_codes for select to authenticated
  using (instructor_id = (select auth.uid()) or (select public.is_admin()));

-- house blocks: visible to instructors of the house, managed by the admin
create policy "house blocks: instructors read" on public.house_blocks for select to authenticated
  using ((select public.is_admin()) or (select public.is_approved_instructor()));
create policy "house blocks: admin writes" on public.house_blocks for insert to authenticated
  with check ((select public.is_admin()));
create policy "house blocks: admin edits" on public.house_blocks for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "house blocks: admin removes" on public.house_blocks for delete to authenticated
  using ((select public.is_admin()));

-- house bookings: own requests (others appear in house_calendar() without names)
create policy "bookings: own or admin" on public.house_bookings for select to authenticated
  using (instructor_id = (select auth.uid()) or (select public.is_admin()));
create policy "bookings: approved instructors request" on public.house_bookings for insert to authenticated
  with check (instructor_id = (select auth.uid()) and (select public.is_approved_instructor()));
create policy "bookings: withdraw own, admin decides" on public.house_bookings for update to authenticated
  using ((instructor_id = (select auth.uid()) and (select public.is_approved_instructor())) or (select public.is_admin()))
  with check ((instructor_id = (select auth.uid()) and (select public.is_approved_instructor())) or (select public.is_admin()));

-- retreats: approved ones are public, instructors see only their own
create policy "retreats: public approved, own, admin" on public.retreats for select to anon, authenticated
  using (status = 'approved' or instructor_id = (select auth.uid()) or (select public.is_admin()));
create policy "retreats: approved instructors create" on public.retreats for insert to authenticated
  with check (instructor_id = (select auth.uid()) and (select public.is_approved_instructor()));
create policy "retreats: edit own or admin" on public.retreats for update to authenticated
  using ((instructor_id = (select auth.uid()) and (select public.is_approved_instructor())) or (select public.is_admin()))
  with check ((instructor_id = (select auth.uid()) and (select public.is_approved_instructor())) or (select public.is_admin()));
create policy "retreats: delete own drafts" on public.retreats for delete to authenticated
  using ((instructor_id = (select auth.uid()) and status = 'draft' and seats_taken = 0) or (select public.is_admin()));

-- registrations: own, the instructor of that retreat, the admin
create policy "registrations: own, instructor, admin" on public.registrations for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.is_admin())
    or retreat_id in (select id from public.retreats where instructor_id = (select auth.uid()))
  );
create policy "registrations: admin edits" on public.registrations for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ───────────────────────────────────────────── grants

revoke all on all tables in schema public from anon, authenticated;
grant select on public.instructors, public.retreats to anon;
grant select, update on public.profiles to authenticated;
grant select, update on public.instructors to authenticated;
grant select, update on public.applications to authenticated;
grant select on public.referral_codes to authenticated;
grant select, insert, update, delete on public.house_blocks to authenticated;
grant select, insert, update on public.house_bookings to authenticated;
grant select, insert, update, delete on public.retreats to authenticated;
grant select, update on public.registrations to authenticated;
grant all on all tables in schema public to service_role;

revoke all on function public.submit_application(text, text, text, smallint, text, smallint, integer, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_application(text, text, text, smallint, text, smallint, integer, text, text, text) to service_role;

revoke all on function public.promote_waitlist_internal(uuid) from public, anon, authenticated;
revoke all on function public.new_referral_code() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

revoke all on function public.register_for_retreat(uuid, text, text, boolean, boolean) from public, anon;
grant execute on function public.register_for_retreat(uuid, text, text, boolean, boolean) to authenticated;
revoke all on function public.cancel_registration(uuid) from public, anon;
grant execute on function public.cancel_registration(uuid) to authenticated;
revoke all on function public.promote_waitlist(uuid) from public, anon;
grant execute on function public.promote_waitlist(uuid) to authenticated;
revoke all on function public.house_calendar(date, date) from public, anon;
grant execute on function public.house_calendar(date, date) to authenticated;
revoke all on function public.approve_application(uuid, uuid) from public, anon;
grant execute on function public.approve_application(uuid, uuid) to authenticated;
revoke all on function public.reject_application(uuid) from public, anon;
grant execute on function public.reject_application(uuid) to authenticated;

-- ───────────────────────────────────────────── storage (private buckets)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('certificates', 'certificates', false, 10485760,
    array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']),
  ('media', 'media', false, 6291456,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

-- certificates: written by the server, read only by the admin
create policy "certificates: admin reads" on storage.objects for select to authenticated
  using (bucket_id = 'certificates' and (select public.is_admin()));

-- media: <instructor id>/<file>. Readable for approved instructors' files (signed URLs),
-- writable by the instructor in their own folder.
create policy "media: read" on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'media' and (
      (storage.foldername(name))[1] in (select id::text from public.instructors where status = 'approved')
      or (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.is_admin())
    )
  );
create policy "media: upload own" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'media'
    and (((storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_approved_instructor()))
         or (select public.is_admin()))
  );
create policy "media: replace own" on storage.objects for update to authenticated
  using (bucket_id = 'media' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())))
  with check (bucket_id = 'media' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
create policy "media: remove own" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));

-- ───────────────────────────────────────────── login throttle (server only)

create table public.login_requests (
  id bigint generated always as identity primary key,
  email_hash text not null,
  created_at timestamptz not null default now()
);
create index login_requests_idx on public.login_requests (email_hash, created_at desc);
alter table public.login_requests enable row level security;
-- no policies: only the service role touches this table
