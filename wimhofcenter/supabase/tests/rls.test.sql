-- Row-level security and rule tests. Run against a freshly seeded database:
--   npm run test:db
-- Everything runs in one transaction and is rolled back at the end.
\set ON_ERROR_STOP on
begin;

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

create function pg_temp.as_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
end $$;

create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then
    raise exception 'FAIL: %', label;
  end if;
  raise notice 'ok  %', label;
end $$;

-- expects the statement to fail
create function pg_temp.fails(stmt text, label text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    raise notice 'ok  % (%)', label, sqlerrm;
    return;
  end;
  raise exception 'FAIL: % (statement succeeded)', label;
end $$;

grant execute on all functions in schema pg_temp to anon, authenticated;

-- fixtures (as postgres): a participant, a pending application, a draft retreat of Maya
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token)
values
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-a000-000000000101', 'authenticated',
   'authenticated', 'pia@example.com', '', now(), '{}', '{}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-a000-000000000102', 'authenticated',
   'authenticated', 'paul@example.com', '', now(), '{}', '{}', now(), now(), '', '', '', '');

insert into public.retreats (id, instructor_id, title, starts_on, duration_days, capacity, price_cents, description, status)
values ('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000013',
        'Maya draft', current_date + 70, 2, 1, 50000, 'Draft text', 'draft');

-- ── anon
select pg_temp.as_anon();
select pg_temp.check((select count(*) from public.retreats) = 3, 'anon sees only the 3 approved retreats');
select pg_temp.check((select count(*) from public.instructors) = 3, 'anon sees the 3 approved instructors');
select pg_temp.fails('select * from public.applications', 'anon cannot read applications');
select pg_temp.fails('select * from public.registrations', 'anon cannot read registrations');
select pg_temp.fails('select * from public.profiles', 'anon cannot read profiles');
select pg_temp.fails($$select public.register_for_retreat((select id from public.retreats limit 1), 'X Y', '+4912345', true, true)$$,
  'anon cannot register');
select pg_temp.fails($$select public.submit_application('A B','a@b.cd','NL',2::smallint,'x',1::smallint,1,'https://v','m',null)$$,
  'anon cannot call submit_application directly');
reset role;

-- ── participant Pia
select pg_temp.as_user('00000000-0000-4000-a000-000000000101');
select pg_temp.check((select count(*) from public.profiles) = 1, 'participant sees only own profile');
select pg_temp.check((select count(*) from public.applications) = 0, 'participant sees no applications');
select pg_temp.check((select count(*) from public.retreats) = 3, 'participant sees approved retreats only');
update public.profiles set role = 'admin' where id = '00000000-0000-4000-a000-000000000101';
select pg_temp.check((select role from public.profiles where id = '00000000-0000-4000-a000-000000000101') = 'participant',
  'participant cannot make themselves admin');
select pg_temp.fails($$select public.house_calendar(current_date, current_date + 10)$$, 'participant cannot read the house calendar');
select pg_temp.fails($$insert into public.retreats (instructor_id, title, starts_on, duration_days, capacity, price_cents, description)
  values ('00000000-0000-4000-a000-000000000101', 'Mine', current_date + 90, 2, 5, 100, 'x')$$, 'participant cannot create retreats');
select pg_temp.fails($$select public.register_for_retreat((select id from public.retreats where slug = 'winter-immersion'), 'Pia P', '+4912345', false, true)$$,
  'registration needs the health confirmation');
select pg_temp.check((select status from public.register_for_retreat(
  (select id from public.retreats where slug = 'winter-immersion'), 'Pia Participant', '+49 170 0000101', true, true)) = 'confirmed',
  'participant registers → confirmed');
select pg_temp.check((select count(*) from public.registrations) = 1, 'participant sees own registration');
update public.registrations set paid_status = 'paid';
select pg_temp.check((select paid_status from public.registrations limit 1) = 'unpaid', 'participant cannot mark as paid');
reset role;

-- ── participant Paul fills the last seat of a 1-seat retreat, Pia goes to the waitlist
update public.retreats set status = 'approved' where id = '00000000-0000-4000-b000-000000000001';
select pg_temp.as_user('00000000-0000-4000-a000-000000000102');
select pg_temp.check((select status from public.register_for_retreat('00000000-0000-4000-b000-000000000001', 'Paul P', '+49 170 0000102', true, true)) = 'confirmed',
  'first registration takes the only seat');
reset role;
select pg_temp.as_user('00000000-0000-4000-a000-000000000101');
select pg_temp.check((select status from public.register_for_retreat('00000000-0000-4000-b000-000000000001', 'Pia P', '+49 170 0000101', true, true)) = 'waitlisted',
  'second registration goes to the waitlist');
select pg_temp.check((select seats_taken = 1 and waitlist_count = 1 from public.retreats where id = '00000000-0000-4000-b000-000000000001'),
  'seat and waitlist counters are right');
select pg_temp.fails($$select public.cancel_registration((select id from public.registrations g where g.user_id = '00000000-0000-4000-a000-000000000102' limit 1))$$,
  'participant cannot cancel someone else''s registration');
reset role;
select pg_temp.as_user('00000000-0000-4000-a000-000000000102');
select pg_temp.check((select count(*) from public.cancel_registration(
  (select id from public.registrations where retreat_id = '00000000-0000-4000-b000-000000000001'))) = 1,
  'cancelling the seat promotes one person from the waitlist');
reset role;
select pg_temp.check((select status from public.registrations
  where user_id = '00000000-0000-4000-a000-000000000101' and retreat_id = '00000000-0000-4000-b000-000000000001') = 'confirmed',
  'Pia moved up from the waitlist');

-- ── instructor Lena
select pg_temp.as_user('00000000-0000-4000-a000-000000000011');
select pg_temp.check((select count(*) from public.retreats where instructor_id <> '00000000-0000-4000-a000-000000000011' and status <> 'approved') = 0,
  'instructor does not see other instructors'' unpublished retreats');
select pg_temp.check((select count(*) from public.registrations) = 0, 'Lena sees no participants of other instructors');
select pg_temp.check((select count(*) from public.referral_codes) = 3, 'instructor sees own 3 referral codes');
select pg_temp.check((select count(*) from public.house_bookings where instructor_id <> '00000000-0000-4000-a000-000000000011') = 0,
  'instructor sees only own bookings');
select pg_temp.check((select count(*) from public.house_calendar(current_date, current_date + 60) where state = 'booked') > 0,
  'instructor sees booked days in the house calendar');
select pg_temp.check((select count(*) from public.house_calendar(current_date, current_date + 60) where state = 'blocked') = 4,
  'instructor sees the 4 blocked days');
update public.instructors set status = 'rejected', cert_level = 3, headline = 'New line' where id = '00000000-0000-4000-a000-000000000011';
select pg_temp.check((select status = 'approved' and headline = 'New line' from public.instructors where id = '00000000-0000-4000-a000-000000000011'),
  'instructor edits own profile but not status');
update public.instructors set headline = 'hijack' where id = '00000000-0000-4000-a000-000000000012';
select pg_temp.check((select headline <> 'hijack' from public.instructors where id = '00000000-0000-4000-a000-000000000012'),
  'instructor cannot edit another instructor');
select pg_temp.fails($$insert into public.retreats (instructor_id, title, starts_on, duration_days, capacity, price_cents, description, status)
  values ('00000000-0000-4000-a000-000000000011', 'Self approved', current_date + 120, 2, 5, 100, 'x', 'approved')$$,
  'instructor cannot publish a retreat themselves');
select pg_temp.fails($$insert into public.retreats (instructor_id, title, starts_on, duration_days, capacity, price_cents, description)
  values ('00000000-0000-4000-a000-000000000011', 'On Tomasz''s dates', current_date + 50, 2, 5, 100, 'x')$$,
  'instructor cannot take dates already held by someone else');
select pg_temp.fails($$insert into public.retreats (instructor_id, title, starts_on, duration_days, capacity, price_cents, description)
  values ('00000000-0000-4000-a000-000000000011', 'In maintenance', current_date + 36, 2, 5, 100, 'x')$$,
  'instructor cannot book blocked days');
insert into public.retreats (instructor_id, title, starts_on, duration_days, capacity, price_cents, description)
  values ('00000000-0000-4000-a000-000000000011', 'Spring Breath', current_date + 100, 3, 8, 90000, 'Spring');
select pg_temp.check((select r.status = 'pending' and b.status = 'requested' and b.ends_on = current_date + 102
  from public.retreats r join public.house_bookings b on b.id = r.booking_id where r.title = 'Spring Breath'),
  'new retreat waits for review and holds its 3 days');
select pg_temp.fails($$update public.retreats set status = 'approved' where title = 'Spring Breath'$$,
  'instructor cannot approve own retreat');
reset role;
select pg_temp.check((select status from public.retreats where title = 'Spring Breath') = 'pending',
  'instructor update to approved was refused');

-- Lena sees the participants of her own retreat only
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-a000-000000000103', 'authenticated',
   'authenticated', 'ola@example.com', '', now(), '{}', '{}', now(), now(), '', '', '', '');
select pg_temp.as_user('00000000-0000-4000-a000-000000000103');
select public.register_for_retreat((select id from public.retreats where slug = 'three-days-of-cold-and-breath'), 'Ola O', '+48 600 000 103', true, true);
reset role;
select pg_temp.as_user('00000000-0000-4000-a000-000000000011');
select pg_temp.check((select count(*) from public.registrations) = 1, 'Lena sees exactly the participant of her retreat');
reset role;
select pg_temp.as_user('00000000-0000-4000-a000-000000000012');
select pg_temp.check((select count(*) from public.registrations where retreat_id = (select id from public.retreats where slug = 'three-days-of-cold-and-breath')) = 0,
  'Tomasz cannot see Lena''s participants');
reset role;

-- ── applications: the rule "Level 2+ or invitation"
select pg_temp.check((select outcome from public.submit_application('Level One', 'one@example.com', 'NL', 1::smallint, 'p', 1::smallint, 2, 'https://v', 'm', null)) = 'declined',
  'level 1 without a code is declined');
select pg_temp.check((select outcome from public.submit_application('Level One', 'one@example.com', 'NL', 1::smallint, 'p', 1::smallint, 2, 'https://v', 'm', 'WH-NOPE-0000')) = 'declined',
  'level 1 with an unknown code is declined');
select pg_temp.check((select outcome from public.submit_application('Level One', 'one@example.com', 'NL', 1::smallint, 'p', 1::smallint, 2, 'https://v', 'm', 'wh-lena-0001')) = 'pending',
  'level 1 with a valid code is accepted for review');
select pg_temp.check((select outcome from public.submit_application('Other', 'other@example.com', 'NL', 1::smallint, 'p', 1::smallint, 2, 'https://v', 'm', 'WH-LENA-0001')) = 'declined',
  'a used code does not work twice');
select pg_temp.check((select outcome from public.submit_application('Level Two', 'two@example.com', 'DE', 2::smallint, 'p', 3::smallint, 20, 'https://v', 'm', null)) = 'pending',
  'level 2 without a code is accepted for review');
select pg_temp.check((select outcome from public.submit_application('Level Two', 'two@example.com', 'DE', 2::smallint, 'p', 3::smallint, 20, 'https://v', 'm', null)) = 'duplicate',
  'one pending application per email');

-- non-admin cannot approve
select pg_temp.as_user('00000000-0000-4000-a000-000000000011');
select pg_temp.fails($$select public.approve_application((select id from public.applications limit 1), '00000000-0000-4000-a000-000000000101')$$,
  'instructor cannot approve applications');
reset role;

-- ── admin
select pg_temp.as_user('00000000-0000-4000-a000-000000000001');
select pg_temp.check((select count(*) from public.applications) = 2, 'admin sees all applications');
select pg_temp.check((select count(*) from public.registrations) >= 3, 'admin sees all registrations');
select public.reject_application((select id from public.applications where email = 'one@example.com'));
select pg_temp.check((select used_by_application is null from public.referral_codes where code = 'WH-LENA-0001'),
  'rejection gives the invitation code back');
select pg_temp.fails($$select public.approve_application((select id from public.applications where email = 'two@example.com'), '00000000-0000-4000-a000-000000000101')$$,
  'approval needs the account of the applicant');
reset role;
-- the server creates the account for two@example.com, then the admin approves
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-a000-000000000104', 'authenticated',
   'authenticated', 'two@example.com', '', now(), '{}', '{}', now(), now(), '', '', '', '');
select pg_temp.as_user('00000000-0000-4000-a000-000000000001');
select pg_temp.check((select array_length(codes, 1) = 3 and instructor_slug = 'level-two'
  from public.approve_application((select id from public.applications where email = 'two@example.com'), '00000000-0000-4000-a000-000000000104')),
  'approval creates the instructor with 3 codes');
update public.retreats set status = 'approved' where title = 'Spring Breath';
select pg_temp.check((select b.status = 'confirmed' from public.retreats r join public.house_bookings b on b.id = r.booking_id
  where r.title = 'Spring Breath'), 'approving a retreat confirms its house booking');
select pg_temp.fails($$insert into public.house_blocks (starts_on, ends_on) values (current_date + 101, current_date + 101)$$,
  'admin cannot block days of a confirmed retreat');
insert into public.house_blocks (starts_on, ends_on, note) values (current_date + 200, current_date + 201, 'Family');
reset role;
select pg_temp.as_user('00000000-0000-4000-a000-000000000011');
delete from public.house_blocks;
reset role;
select pg_temp.check((select count(*) from public.house_blocks) = 2, 'instructor cannot remove blocks');

-- a revoked instructor can no longer create retreats
update public.instructors set status = 'rejected' where id = '00000000-0000-4000-a000-000000000013';
select pg_temp.as_user('00000000-0000-4000-a000-000000000013');
select pg_temp.fails($$insert into public.retreats (instructor_id, title, starts_on, duration_days, capacity, price_cents, description)
  values ('00000000-0000-4000-a000-000000000013', 'After revoke', current_date + 150, 2, 5, 100, 'x')$$,
  'revoked instructor cannot create retreats');
reset role;
select pg_temp.as_anon();
select pg_temp.check((select count(*) from public.instructors where slug = 'maya-lindqvist') = 0, 'revoked instructor disappears from the public');
reset role;

select pg_temp.as_user('00000000-0000-4000-a000-000000000104');
select pg_temp.check((select role from public.profiles where id = '00000000-0000-4000-a000-000000000104') = 'instructor',
  'approved applicant now has the instructor role');
reset role;

-- storage: certificates are private, media readable only for approved instructors
select pg_temp.as_anon();
select pg_temp.check((select count(*) from storage.objects where bucket_id = 'certificates') = 0, 'anon cannot list certificates');
reset role;

-- ── beds, the public house calendar, direct booking
select pg_temp.as_anon();
select pg_temp.check((select beds from public.house_settings) = 20, 'anon reads the number of beds (20)');
select pg_temp.check((select instructor_name = 'Lena Vos' and places_left between 0 and 12
  from public.house_schedule(current_date, current_date + 60) where retreat_slug = 'three-days-of-cold-and-breath'),
  'house calendar shows a public retreat with its instructor and free places');
select pg_temp.check((select count(*) from public.house_schedule(current_date, current_date + 60) where kind = 'closed') = 1,
  'house calendar shows closed days');
select pg_temp.check((select bool_and(retreat_title is null and instructor_name is null)
  from public.house_schedule(current_date, current_date + 400) where kind <> 'retreat'),
  'reserved and closed days carry no names');
select pg_temp.fails($$select * from public.house_schedule(current_date, current_date + 800)$$, 'house calendar refuses huge ranges');
select pg_temp.fails($$select * from public.register_for_retreat_as('00000000-0000-4000-a000-000000000101',
  (select id from public.retreats where slug = 'winter-immersion'), 'Pia', '+31 6 1234 5678', true, true)$$,
  'anon cannot book on anyone''s behalf');
select pg_temp.fails($$update public.house_settings set beds = 30$$, 'anon cannot change the beds');
reset role;

select pg_temp.as_user('00000000-0000-4000-a000-000000000101');
select pg_temp.fails($$select * from public.register_for_retreat_as('00000000-0000-4000-a000-000000000102',
  (select id from public.retreats where slug = 'winter-immersion'), 'Paul', '+31 6 1234 5678', true, true)$$,
  'a participant cannot book for someone else');
update public.house_settings set beds = 5;
reset role;
select pg_temp.check((select beds from public.house_settings) = 20, 'a participant cannot change the beds');

select pg_temp.as_user('00000000-0000-4000-a000-000000000011');
select pg_temp.fails($$insert into public.retreats (instructor_id, title, starts_on, duration_days, capacity, price_cents, description)
  values ('00000000-0000-4000-a000-000000000011', 'Too big', current_date + 260, 2, 21, 100, 'x')$$,
  'no retreat takes more participants than the house has beds');
insert into public.retreats (instructor_id, title, starts_on, duration_days, capacity, price_cents, description)
  values ('00000000-0000-4000-a000-000000000011', 'Full house', current_date + 260, 2, 20, 100, 'x');
select pg_temp.check((select capacity = 20 from public.retreats where title = 'Full house'), 'a retreat can fill all 20 beds');
reset role;
select pg_temp.as_anon();
select pg_temp.check(not exists (select 1 from public.house_schedule(current_date, current_date + 400) where retreat_title = 'Full house')
  and exists (select 1 from public.house_schedule(current_date + 260, current_date + 261) where kind = 'reserved'),
  'a retreat in review shows only as taken days, without its name');
reset role;

select pg_temp.as_user('00000000-0000-4000-a000-000000000001');
update public.house_settings set beds = 18;
select pg_temp.check((select beds from public.house_settings) = 18, 'the admin sets the number of beds');
select pg_temp.fails($$update public.retreats set capacity = 19 where title = 'Full house'$$, 'capacity follows the new number of beds');
reset role;

-- direct booking runs on the server (service role)
set local role service_role;
select pg_temp.check((select status = 'confirmed' and is_new from public.register_for_retreat_as('00000000-0000-4000-a000-000000000102',
  (select id from public.retreats where slug = 'winter-immersion'), 'Paul Guest', '+31 6 1234 5678', true, true)),
  'direct booking holds a place');
select pg_temp.check((select not is_new from public.register_for_retreat_as('00000000-0000-4000-a000-000000000102',
  (select id from public.retreats where slug = 'winter-immersion'), 'Paul Guest', '+31 6 1234 5678', true, true)),
  'booking twice keeps one place');
select pg_temp.fails($$select * from public.register_for_retreat_as('00000000-0000-4000-a000-000000000102',
  (select id from public.retreats where slug = 'winter-immersion'), 'Paul Guest', '+31 6 1234 5678', false, true)$$,
  'direct booking needs the health statement');
reset role;
select pg_temp.check((select count(*) from public.registrations r join public.retreats t on t.id = r.retreat_id
  where t.slug = 'winter-immersion' and r.email = 'paul@example.com') = 1, 'one registration per person and retreat');

-- ───────────── help build the center: ideas, a place on the house, support

-- what everyone may see: places left and the accepted texts, nothing else
select pg_temp.as_anon();
select pg_temp.check((select count(*) from public.plaque_places()) = 3, 'everyone sees the three spots on the house');
select pg_temp.check((select places_left from public.plaque_places() where key = 'door') = 8, 'the door has eight places');
select pg_temp.check((select count(*) from public.plaque_wall()) = 0, 'no text is on the house yet');
select pg_temp.fails($$select * from public.reserve_plaque('door', 'Anon', 'anon@example.com', 'ANON')$$, 'a visitor cannot hold a place directly');
select pg_temp.fails($$insert into public.ideas (full_name, email, idea) values ('Anon', 'a@b.cd', 'An idea from outside')$$, 'a visitor cannot write ideas directly');
select pg_temp.fails($$insert into public.contributions (stripe_session_id, amount_cents) values ('cs_fake', 100)$$, 'a visitor cannot record support');
select pg_temp.fails($$update public.plaque_spots set places = 500$$, 'a visitor cannot change the number of places');
select pg_temp.fails($$select 1 from public.ideas$$, 'a visitor cannot read ideas');
select pg_temp.fails($$select 1 from public.plaques$$, 'a visitor cannot read who bought a place');
select pg_temp.fails($$select 1 from public.contributions$$, 'a visitor cannot read payments');
reset role;

-- the server holds places; the last one goes to one buyer only
set local role service_role;
update public.plaque_spots set places = 2 where key = 'door';
select pg_temp.check((select outcome = 'held' and amount_cents = 100000 from public.reserve_plaque('door', 'Ada One', 'ADA@example.com ', 'ADA ONE')), 'a place is held for the buyer at €1,000');
select pg_temp.check((select outcome = 'held' from public.reserve_plaque('door', 'Bo Two', 'bo@example.com', 'BO TWO')), 'the second place is held');
select pg_temp.check((select outcome = 'full' and plaque_id is null from public.reserve_plaque('door', 'Cy Three', 'cy@example.com', 'CY THREE')), 'a full spot holds no more places');
select pg_temp.check((select outcome = 'unknown' from public.reserve_plaque('roof', 'Di Four', 'di@example.com', 'DI')), 'an unknown spot is refused');
select pg_temp.check((select email = 'ada@example.com' from public.plaques where inscription = 'ADA ONE'), 'the e-mail is kept in lower case');
-- a checkout that ran out frees its place
update public.plaques set held_until = now() - interval '1 minute' where inscription = 'BO TWO';
select pg_temp.check((select places_left from public.plaque_places() where key = 'door') = 1, 'an unfinished checkout frees its place');
select pg_temp.check((select outcome = 'held' from public.reserve_plaque('door', 'Cy Three', 'cy@example.com', 'CY THREE')), 'the freed place can be held again');
update public.plaques set status = 'paid', paid_at = now() where inscription = 'ADA ONE';
insert into public.ideas (full_name, email, idea) values ('Eve Idea', 'eve@example.com', 'A sauna next to the ice bath.');
insert into public.contributions (stripe_session_id, amount_cents, email) values ('cs_test_1', 5000, 'eve@example.com');
select pg_temp.fails($$insert into public.contributions (stripe_session_id, amount_cents) values ('cs_test_1', 5000)$$, 'one payment is recorded once');
select pg_temp.fails($$insert into public.plaques (spot, full_name, email, inscription, amount_cents) values ('door', 'X', 'x@example.com', repeat('A', 61), 100000)$$, 'a text on the house has 60 characters at most');
reset role;

-- a participant reads none of it
select pg_temp.as_user('00000000-0000-4000-a000-000000000101');
select pg_temp.check((select count(*) from public.ideas) = 0 and (select count(*) from public.plaques) = 0
  and (select count(*) from public.contributions) = 0, 'a participant reads no ideas, plaques or payments');
select pg_temp.fails($$select * from public.reserve_plaque('door', 'P', 'p@example.com', 'P')$$, 'a participant cannot hold a place directly');
update public.plaques set status = 'approved';
reset role;
select pg_temp.check((select count(*) from public.plaques where status = 'approved') = 0, 'a participant cannot accept texts');

-- the admin reads and reviews
select pg_temp.as_user('00000000-0000-4000-a000-000000000001');
select pg_temp.check((select count(*) from public.ideas) = 1 and (select count(*) from public.contributions) = 1, 'the admin reads ideas and support');
update public.plaques set status = 'approved', inscription = 'ADA ONE · 2027' where inscription = 'ADA ONE';
update public.ideas set status = 'read';
update public.plaque_spots set places = 3 where key = 'door';
select pg_temp.fails($$update public.plaques set amount_cents = 1 where inscription = 'ADA ONE · 2027'$$, 'the admin cannot change what was paid');
reset role;
select pg_temp.as_anon();
select pg_temp.check((select array_agg(inscription) from public.plaque_wall()) = array['ADA ONE · 2027'], 'an accepted text appears on the wall, without the name or e-mail');
select pg_temp.check((select places_left from public.plaque_places() where key = 'door') = 1, 'the admin adds places to a spot');
reset role;

select 'all tests passed' as result;
rollback;
