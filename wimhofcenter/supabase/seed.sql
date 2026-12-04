-- Seed for local development and staging: 1 admin, 3 instructors, 3 retreats (2 ahead, 1 in the house now).
-- Demo people (example.com). Never run this on the production database.

do $$
declare
  admin_id uuid := '00000000-0000-4000-a000-000000000001';
  lena_id  uuid := '00000000-0000-4000-a000-000000000011';
  tomasz_id uuid := '00000000-0000-4000-a000-000000000012';
  maya_id  uuid := '00000000-0000-4000-a000-000000000013';
  u record;
begin
  for u in
    select * from (values
      (admin_id,  'admin@example.com',  'House Admin'),
      (lena_id,   'lena@example.com',   'Lena Vos'),
      (tomasz_id, 'tomasz@example.com', 'Tomasz Nowak'),
      (maya_id,   'maya@example.com',   'Maya Lindqvist')
    ) as t(id, email, full_name)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email, '', now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', u.full_name), now(), now(),
      '', '', '', ''
    ) on conflict (id) do nothing;

    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
            'email', now(), now(), now())
    on conflict do nothing;
  end loop;

  update public.profiles set role = 'admin' where id = admin_id;
  update public.profiles set role = 'instructor', phone = '+31 6 0000 0011' where id = lena_id;
  update public.profiles set role = 'instructor', phone = '+48 600 000 012' where id = tomasz_id;
  update public.profiles set role = 'instructor', phone = '+46 70 000 00 13' where id = maya_id;

  insert into public.instructors
    (id, slug, display_name, country, cert_level, years_experience, sessions_led, headline, bio, instagram, status, approved_at)
  values
    (lena_id, 'lena-vos', 'Lena Vos', 'Netherlands', 3, 9, 240,
     'Cold water, slow breath, a quiet mind.',
     'Lena has taught the method since its early days in the Netherlands. Her retreats are slow and precise: breath at dawn, ice at noon, long silence in between.',
     'lena.vos', 'approved', now()),
    (tomasz_id, 'tomasz-nowak', 'Tomasz Nowak', 'Poland', 2, 6, 120,
     'Mountains, snow and the breath that carries you through.',
     'Tomasz trained in the Karkonosze mountains and leads groups into the cold with calm and humour. He believes the body knows more than we allow it to.',
     null, 'approved', now()),
    (maya_id, 'maya-lindqvist', 'Maya Lindqvist', 'Sweden', 2, 4, 64,
     'From the Baltic to the ice bath.',
     'Maya brings a Nordic sense of simplicity to every session. Breath, cold and rest, nothing added.',
     'maya.lindqvist', 'approved', now())
  on conflict (id) do nothing;

  insert into public.referral_codes (code, instructor_id) values
    ('WH-LENA-0001', lena_id), ('WH-LENA-0002', lena_id), ('WH-LENA-0003', lena_id),
    ('WH-TOMA-0001', tomasz_id), ('WH-TOMA-0002', tomasz_id), ('WH-TOMA-0003', tomasz_id),
    ('WH-MAYA-0001', maya_id), ('WH-MAYA-0002', maya_id), ('WH-MAYA-0003', maya_id)
  on conflict do nothing;

  insert into public.retreats
    (instructor_id, slug, title, starts_on, duration_days, capacity, price_cents, currency, summary, description, program, status)
  values
    (lena_id, 'three-days-of-cold-and-breath', 'Three Days of Cold and Breath',
     current_date + 21, 3, 12, 129000, 'EUR',
     'Three days in the house: breath at dawn, the ice bath at noon, the heath at dusk.',
     'A small group, three days, one rhythm. We breathe before sunrise, walk the heath barefoot, and meet the cold every day, a little longer each time. Meals are simple and shared. Evenings are quiet.

No experience needed. Curiosity is.',
     'Day 1: Arrival, first breath session, introduction to the cold
Day 2: Dawn breathing, ice bath, heath walk, mindset
Day 3: Long breath session, final immersion, closing circle',
     'approved'),
    (tomasz_id, 'winter-immersion', 'Winter Immersion',
     current_date + 49, 4, 10, 159000, 'EUR',
     'Four days to go deeper: longer sessions, longer cold, longer silence.',
     'For those who know the basics and want more. Four days of breath work, daily cold exposure and long walks in the forest around the house.',
     'Day 1: Arrival and breath
Day 2: Cold, breath, forest
Day 3: The long session
Day 4: Integration and departure',
     'approved'),
    -- in the house right now, so "now in the house" has someone to show
    (maya_id, 'breath-at-first-light', 'Breath at First Light',
     current_date - 1, 3, 14, 98000, 'EUR',
     'Three slow days: breath before sunrise, the cold at noon, rest in the afternoon.',
     'A gentle start for those new to the method. Maya keeps the group small and the days unhurried.',
     'Day 1: Arrival, first breath
Day 2: Dawn breath, ice bath, forest walk
Day 3: Closing session and departure',
     'approved')
  on conflict (slug) do nothing;

  insert into public.house_blocks (starts_on, ends_on, note, created_by)
  values (current_date + 35, current_date + 38, 'Maintenance', admin_id);
end;
$$;
