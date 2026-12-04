-- The house sleeps 20.
--   1. beds as a house setting; no retreat takes more participants than there are beds
--   2. a public calendar: when the house is free, which retreat is on, who teaches it
--   3. direct booking: a participant joins a retreat without signing in first
--   4. the application carries the instructor's profile (phone, links, bio, portrait)

-- ───────────────────────────────────────────── 1. beds

create table public.house_settings (
  id boolean primary key default true check (id),
  beds smallint not null default 20 check (beds between 1 and 200),
  updated_at timestamptz not null default now()
);
insert into public.house_settings (id) values (true) on conflict do nothing;

create trigger house_settings_updated_at before update on public.house_settings
  for each row execute function public.set_updated_at();

create or replace function public.house_beds()
returns smallint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select beds from public.house_settings where id), 20)::smallint;
$$;

alter table public.house_settings enable row level security;
create policy "house settings: everyone reads" on public.house_settings for select to anon, authenticated
  using (true);
create policy "house settings: admin edits" on public.house_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
revoke all on public.house_settings from anon, authenticated;
grant select on public.house_settings to anon, authenticated;
grant update (beds) on public.house_settings to authenticated;
grant all on public.house_settings to service_role;

-- every retreat, whoever writes it: one bed per participant
create or replace function public.check_retreat_beds()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_beds smallint := public.house_beds();
begin
  if (tg_op = 'INSERT' or new.capacity is distinct from old.capacity) and new.capacity > v_beds then
    raise exception 'The house sleeps %. A retreat takes at most % participants.', v_beds, v_beds
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger retreats_beds before insert or update of capacity on public.retreats
  for each row execute function public.check_retreat_beds();

-- ───────────────────────────────────────────── 2. the public house calendar

-- stretches of days: public retreats with their instructor, other taken days without names,
-- closed days without the reason
create or replace function public.house_schedule(p_from date, p_to date)
returns table (
  kind text,
  starts_on date,
  ends_on date,
  retreat_slug text,
  retreat_title text,
  instructor_name text,
  instructor_slug text,
  places_left integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_to < p_from or p_to - p_from > 400 then
    raise exception 'Range too long.' using errcode = '22023';
  end if;
  return query
    select s.k, s.a, s.b, s.rs, s.rt, s.iname, s.islug, s.left_
    from (
      select 'retreat'::text as k, r.starts_on as a, r.ends_on as b, r.slug as rs, r.title as rt,
             i.display_name as iname, i.slug as islug, greatest(r.capacity - r.seats_taken, 0) as left_
      from public.retreats r
      join public.instructors i on i.id = r.instructor_id
      where r.status = 'approved' and r.starts_on <= p_to and r.ends_on >= p_from
      union all
      select 'reserved'::text, hb.starts_on, hb.ends_on, null, null, null, null, null::integer
      from public.house_bookings hb
      where hb.status in ('requested', 'confirmed') and hb.starts_on <= p_to and hb.ends_on >= p_from
      union all
      select 'closed'::text, hk.starts_on, hk.ends_on, null, null, null, null, null::integer
      from public.house_blocks hk
      where hk.starts_on <= p_to and hk.ends_on >= p_from
    ) s
    order by s.a, s.k desc;
end;
$$;

revoke all on function public.house_schedule(date, date) from public;
grant execute on function public.house_schedule(date, date) to anon, authenticated;

-- ───────────────────────────────────────────── 3. booking a place

-- one implementation for both ways in: signed in (register_for_retreat) and
-- direct booking through the server (register_for_retreat_as, service role only)
create or replace function public.register_for_retreat_as(
  p_user_id uuid,
  p_retreat_id uuid,
  p_full_name text,
  p_phone text,
  p_health_confirmed boolean,
  p_waiver_accepted boolean
)
returns table (registration_id uuid, status public.registration_status, waitlist_position integer, is_new boolean)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  r public.retreats;
  existing public.registrations;
  mail text;
  taken integer;
  next_status public.registration_status;
  reg_id uuid;
  fresh boolean := true;
begin
  if p_user_id is null then
    raise exception 'Sign in to join a retreat.' using errcode = '28000';
  end if;
  if not coalesce(p_health_confirmed, false) or not coalesce(p_waiver_accepted, false) then
    raise exception 'Please confirm your health and accept the waiver.' using errcode = '23514';
  end if;
  if char_length(trim(coalesce(p_full_name, ''))) < 2 then
    raise exception 'Please enter your full name.' using errcode = '23514';
  end if;

  select * into r from public.retreats where id = p_retreat_id and retreats.status = 'approved' for update;
  if r.id is null then
    raise exception 'This retreat is not open for registration.' using errcode = 'P0002';
  end if;
  if r.starts_on <= current_date then
    raise exception 'Registration for this retreat has closed.' using errcode = '22023';
  end if;

  select email into mail from auth.users where id = p_user_id;
  if mail is null then
    raise exception 'Account not found.' using errcode = 'P0002';
  end if;

  select * into existing from public.registrations g
    where g.retreat_id = p_retreat_id and g.user_id = p_user_id;

  if existing.id is not null and existing.status <> 'cancelled' then
    reg_id := existing.id;
    next_status := existing.status;
    fresh := false;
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
        (p_retreat_id, p_user_id, trim(p_full_name), lower(mail), trim(p_phone), true, true, next_status,
         case when r.price_cents = 0 then 'waived'::public.paid_status else 'unpaid'::public.paid_status end,
         case when next_status = 'confirmed' then now() end)
      returning id into reg_id;
    end if;

    -- fill in the profile, never overwrite it
    update public.profiles set
      full_name = coalesce(full_name, trim(p_full_name)),
      phone = coalesce(phone, trim(p_phone))
    where id = p_user_id;
  end if;

  return query
    select reg_id, next_status,
      case when next_status = 'waitlisted' then (
        select count(*)::integer from public.registrations g
        where g.retreat_id = p_retreat_id and g.status = 'waitlisted'
          and g.created_at <= (select created_at from public.registrations where id = reg_id))
      end,
      fresh;
end;
$$;

revoke all on function public.register_for_retreat_as(uuid, uuid, text, text, boolean, boolean) from public, anon, authenticated;
grant execute on function public.register_for_retreat_as(uuid, uuid, text, text, boolean, boolean) to service_role;

-- signed in: the same, for oneself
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
begin
  if auth.uid() is null then
    raise exception 'Sign in to join a retreat.' using errcode = '28000';
  end if;
  return query
    select x.registration_id, x.status, x.waitlist_position
    from public.register_for_retreat_as(auth.uid(), p_retreat_id, p_full_name, p_phone,
                                        p_health_confirmed, p_waiver_accepted) x;
end;
$$;

-- ───────────────────────────────────────────── 4. the application carries the profile

alter table public.applications
  add column phone text check (phone is null or char_length(phone) between 5 and 40),
  add column website text check (website is null or website ~* '^https?://'),
  add column instagram text check (instagram is null or char_length(instagram) <= 80),
  add column bio text check (bio is null or char_length(bio) <= 1000),
  add column photo_path text;

drop function public.submit_application(text, text, text, smallint, text, smallint, integer, text, text, text);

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
  p_referral_code text,
  p_phone text default null,
  p_website text default null,
  p_instagram text default null,
  p_bio text default null,
  p_photo_path text default null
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
     sessions_led, video_url, motivation, referral_code, phone, website, instagram, bio, photo_path)
  values
    (trim(p_full_name), lower(trim(p_email)), trim(p_country), p_cert_level, p_certificate_path,
     p_years_experience, p_sessions_led, trim(p_video_url), trim(p_motivation), code_row.code,
     nullif(trim(p_phone), ''), nullif(trim(p_website), ''), nullif(trim(p_instagram), ''),
     nullif(trim(p_bio), ''), p_photo_path)
  returning id into app_id;

  if code_row.code is not null then
    update public.referral_codes set used_by_application = app_id, used_at = now()
      where referral_codes.code = code_row.code;
  end if;

  return query select app_id, 'pending'::text;
end;
$$;

revoke all on function public.submit_application(text, text, text, smallint, text, smallint, integer, text, text, text, text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.submit_application(text, text, text, smallint, text, smallint, integer, text, text, text, text, text, text, text, text)
  to service_role;

-- approve: what the applicant wrote becomes their public profile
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
    full_name = coalesce(full_name, a.full_name),
    phone = coalesce(phone, a.phone)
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
    (id, slug, display_name, country, cert_level, years_experience, sessions_led, video_url,
     bio, instagram, website, status, approved_at)
  values
    (p_user_id, candidate, a.full_name, a.country, a.cert_level, a.years_experience, a.sessions_led,
     a.video_url, left(a.bio, 2000), a.instagram, a.website, 'approved', now())
  on conflict (id) do update set
    status = 'approved', approved_at = now(), cert_level = excluded.cert_level,
    years_experience = excluded.years_experience, sessions_led = excluded.sessions_led,
    bio = coalesce(public.instructors.bio, excluded.bio),
    instagram = coalesce(public.instructors.instagram, excluded.instagram),
    website = coalesce(public.instructors.website, excluded.website);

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
