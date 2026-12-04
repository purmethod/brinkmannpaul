-- Help build the center.
--   1. ideas: anyone can send one; only the admin reads them
--   2. a place on the house: small wooden plaques at the entrance, on the door and along the stairs,
--      a fixed number per spot, paid through Stripe; held for a short while during checkout
--   3. support: any amount, paid through Stripe, recorded when the payment arrives
-- Everything is written by the server (service role) after it has checked the input and the
-- payment. Clients only read what is public (places left, the names on the house).

-- ───────────────────────────────────────────── 1. ideas

create table public.ideas (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null check (char_length(email) between 3 and 254),
  idea text not null check (char_length(idea) between 10 and 2000),
  link text check (link is null or char_length(link) <= 500),
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at timestamptz not null default now()
);
create index ideas_created_idx on public.ideas (created_at desc);

alter table public.ideas enable row level security;
create policy "ideas: admin reads" on public.ideas for select to authenticated
  using ((select public.is_admin()));
create policy "ideas: admin marks" on public.ideas for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
revoke all on public.ideas from anon, authenticated;
grant select on public.ideas to authenticated;
grant update (status) on public.ideas to authenticated;
grant all on public.ideas to service_role;

-- ───────────────────────────────────────────── 2. a place on the house

create table public.plaque_spots (
  key text primary key check (key ~ '^[a-z][a-z-]{1,29}$'),
  label text not null check (char_length(label) between 2 and 60),
  description text not null default '' check (char_length(description) <= 200),
  places smallint not null check (places between 0 and 500),
  price_cents integer not null default 100000 check (price_cents between 100 and 10000000),
  sort smallint not null default 0
);

-- the number of places per spot is set by the admin
insert into public.plaque_spots (key, label, description, places, sort) values
  ('entrance', 'The entrance', 'Beside the way in. The first thing everyone sees.', 12, 1),
  ('door', 'The door', 'On the door itself. Touched by every hand that enters.', 8, 2),
  ('stairs', 'The stairs', 'Along the stairs, one step at a time.', 24, 3)
on conflict (key) do nothing;

alter table public.plaque_spots enable row level security;
create policy "plaque spots: everyone reads" on public.plaque_spots for select to anon, authenticated
  using (true);
create policy "plaque spots: admin edits" on public.plaque_spots for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
revoke all on public.plaque_spots from anon, authenticated;
grant select on public.plaque_spots to anon, authenticated;
grant update (places, price_cents) on public.plaque_spots to authenticated;
grant all on public.plaque_spots to service_role;

create table public.plaques (
  id uuid primary key default gen_random_uuid(),
  spot text not null references public.plaque_spots (key),
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null check (char_length(email) between 3 and 254),
  inscription text not null check (char_length(inscription) between 1 and 60),
  note text check (note is null or char_length(note) <= 1000),
  -- held: in checkout · paid: money arrived, text in review · approved: text accepted
  -- installed: on the house · expired: checkout not finished · cancelled: by the admin
  status text not null default 'held'
    check (status in ('held', 'paid', 'approved', 'installed', 'expired', 'cancelled')),
  held_until timestamptz,
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'eur',
  stripe_session_id text unique,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index plaques_spot_status_idx on public.plaques (spot, status);
create index plaques_created_idx on public.plaques (created_at desc);

create trigger plaques_updated_at before update on public.plaques
  for each row execute function public.set_updated_at();

alter table public.plaques enable row level security;
create policy "plaques: admin reads" on public.plaques for select to authenticated
  using ((select public.is_admin()));
create policy "plaques: admin reviews" on public.plaques for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
revoke all on public.plaques from anon, authenticated;
grant select on public.plaques to authenticated;
grant update (status, inscription) on public.plaques to authenticated;
grant all on public.plaques to service_role;

-- a place counts as taken once paid, or while someone is paying for it
create or replace function public.plaque_is_taken(p_status text, p_held_until timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_status in ('paid', 'approved', 'installed') or (p_status = 'held' and p_held_until > now());
$$;

-- public: how many places each spot has left
create or replace function public.plaque_places()
returns table (key text, label text, description text, places integer, places_left integer, price_cents integer)
language sql
stable
security definer
set search_path = ''
as $$
  select s.key, s.label, s.description, s.places::integer,
    greatest(s.places - count(p.id) filter (where public.plaque_is_taken(p.status, p.held_until)), 0)::integer,
    s.price_cents
  from public.plaque_spots s
  left join public.plaques p on p.spot = s.key
  group by s.key
  order by s.sort, s.key;
$$;
revoke all on function public.plaque_places() from public;
grant execute on function public.plaque_places() to anon, authenticated, service_role;

-- public: the texts on the house, once the admin has accepted them (no names, no e-mails)
create or replace function public.plaque_wall()
returns table (spot_label text, inscription text)
language sql
stable
security definer
set search_path = ''
as $$
  select s.label, p.inscription
  from public.plaques p
  join public.plaque_spots s on s.key = p.spot
  where p.status in ('approved', 'installed')
  order by s.sort, coalesce(p.paid_at, p.created_at);
$$;
revoke all on function public.plaque_wall() from public;
grant execute on function public.plaque_wall() to anon, authenticated, service_role;

-- server only: hold a place for the length of a checkout. One at a time per spot, so two
-- buyers can never take the last place together.
create or replace function public.reserve_plaque(
  p_spot text,
  p_full_name text,
  p_email text,
  p_inscription text,
  p_note text default null,
  p_minutes integer default 35
)
returns table (outcome text, plaque_id uuid, amount_cents integer, spot_label text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_spot public.plaque_spots;
  v_taken integer;
  v_id uuid;
begin
  select * into v_spot from public.plaque_spots s where s.key = p_spot for update;
  if not found then
    return query select 'unknown'::text, null::uuid, null::integer, null::text;
    return;
  end if;

  select count(*) into v_taken from public.plaques p
  where p.spot = p_spot and public.plaque_is_taken(p.status, p.held_until);
  if v_taken >= v_spot.places then
    return query select 'full'::text, null::uuid, null::integer, v_spot.label;
    return;
  end if;

  insert into public.plaques (spot, full_name, email, inscription, note, status, held_until, amount_cents)
  values (p_spot, trim(p_full_name), lower(trim(p_email)), trim(p_inscription), nullif(trim(coalesce(p_note, '')), ''),
          'held', now() + make_interval(mins => greatest(p_minutes, 1)), v_spot.price_cents)
  returning id into v_id;

  return query select 'held'::text, v_id, v_spot.price_cents, v_spot.label;
end;
$$;
revoke all on function public.reserve_plaque(text, text, text, text, text, integer) from public, anon, authenticated;
grant execute on function public.reserve_plaque(text, text, text, text, text, integer) to service_role;

-- ───────────────────────────────────────────── 3. support

create table public.contributions (
  id uuid primary key default gen_random_uuid(),
  stripe_session_id text not null unique,
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'eur',
  email text,
  full_name text,
  created_at timestamptz not null default now()
);
create index contributions_created_idx on public.contributions (created_at desc);

alter table public.contributions enable row level security;
create policy "contributions: admin reads" on public.contributions for select to authenticated
  using ((select public.is_admin()));
revoke all on public.contributions from anon, authenticated;
grant select on public.contributions to authenticated;
grant all on public.contributions to service_role;
