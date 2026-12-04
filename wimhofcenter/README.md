# Wim Hof Center · wimhofcenter.com

One house. Hand-picked instructors. Retreats by invitation.

Next.js 16 (App Router, TypeScript) · Tailwind 4 · Supabase (Auth, Postgres, RLS, Storage) · Resend · Vercel.
Its own Vercel project with root directory `wimhofcenter/`.

## The flow

1. **Apply** (`/apply`): no account needed. Two parts: *about you* (name, e-mail, phone, country, portrait, bio, Instagram, website) and *your teaching* (level, certificate, experience, video, motivation, invitation code). Rule in the database: Level 2+ **or** a valid invitation code; otherwise a kind “By invitation or Level 2+.” and nothing is stored. Certificate and portrait go into the private bucket `certificates`.
2. **Admin** (`/admin/applications`) approves → the account is created, role `instructor`, public profile from the application (bio, links, portrait), **3 invitation codes**, welcome mail with a sign-in link. Decline → kind mail, the invitation code goes back to the instructor who gave it.
3. **Instructor** (`/dashboard`): books the whole house **by the day** in the house calendar (open / requested / booked / closed, one group at a time), or creates a retreat on the chosen days (title, date, days, places up to the number of beds, price, description, programme, image), participant list per retreat, profile with portrait.
4. **Admin** (`/admin/retreats`) approves → public, the days are confirmed. Send back with a note → days released.
5. **Participants** (`/retreats`): see who is in the house now, all open retreats with instructor, places and price, and the **house calendar** (free / retreat / taken / closed; tap a retreat day to open it). **Book directly** on the retreat page, no account first: name, e-mail, phone, health confirmation (contraindications from wimhofmethod.com), liability waiver. The place is held at once; the confirmation mail carries a sign-in link to `/me`. Full → waitlist. Cancel in `/me` → the first person waiting moves up and gets a mail. Direct booking is throttled per address and per connection.
6. **Admin**: calendar (close/open days, confirm or decline bookings, **number of beds**, default 20), all registrations, payment status, CSV export, revoke/restore instructors.

**Beds:** `house_settings.beds` (20). No retreat takes more participants than there are beds, enforced in the database for everyone.

Phase 2 (Stripe): `registrations.paid_status` (`unpaid | pending | paid | refunded | waived`) is in place; the admin sets it by hand until Stripe is wired.

## What Paul fills in himself

All in `src/content/site.ts` and `public/`:

| What | Where |
| --- | --- |
| Hero video (ice, breath, fog) | `public/media/hero.mp4` → `site.heroVideo` (h264, muted, ~10 s loop, < 4 MB) |
| Logo | done: `brand/wim-hof-center-logo.svg` (official). The header sets the same wordmark in type; the iPhone icon and the share image are `src/app/apple-icon.png` and `src/app/opengraph-image.png` |
| Images of the house in Stroe | `public/house/…jpg` → `house.heroImage`, `house.rooms[].image` |
| Texts of the house, the one sentence, pillars | `src/content/site.ts` |
| Waiver, privacy, imprint (drafts) | `src/app/waiver`, `src/app/privacy`, `src/app/imprint` |

Until a file is set, a quiet placeholder shows. No stock photography.

## Security

- RLS on every table. Instructors see only their own retreats, bookings and participants; other bookings appear in the calendar without names (`house_calendar()`). The public calendar (`house_schedule()`) names only public retreats; taken and closed days carry no names or reasons.
- Status, roles, seats and slugs are guarded by triggers: no client can approve itself, publish a retreat, change a role or the seat count.
- Seats and waitlist are decided atomically in `register_for_retreat()` (row lock).
- Private buckets only: `certificates` (admin reads via signed URL), `media` (portraits, retreat images; signed URLs for approved instructors).
- Sign-in links are created on the server (`generateLink`) and sent through Resend; 5 per address per 15 minutes.
- The service key is used only on the server, after the caller has been checked.

## Local

```bash
npm install
npx supabase start        # Docker; local Postgres, Auth, Storage
npm run db:reset          # migration + seed: 1 admin, 3 instructors, 2 retreats (example.com)
cp .env.example .env.local  # fill with the keys `npx supabase status` prints, MAIL_OUTBOX_DIR=.mail-outbox
npm run dev
```

Sign in as `admin@example.com`, `lena@example.com`, `tomasz@example.com`, `maya@example.com`; the link lands in `.mail-outbox/`.

## Tests

```bash
npm run db:reset && npm run test:db   # 76 RLS and rule checks, rolled back
npm run build && npm start            # with MAIL_OUTBOX_DIR=.mail-outbox
npm run db:reset && node e2e/flow.cjs # 31 steps: apply → approve → retreat → approve → direct booking → waitlist → promotion, calendar, beds
```

## Production

1. Supabase: new project (EU region). `npx supabase link --project-ref <ref>` then `npx supabase db push` (or paste `supabase/migrations/*.sql` into the SQL editor). **Do not run `seed.sql` in production.**
2. Resend: verify `wimhofcenter.com`, create an API key.
3. Vercel: project `wimhofcenter`, root directory `wimhofcenter`, the variables from `.env.example`, domain `wimhofcenter.com`.
4. Sign in once with the address in `ADMIN_EMAILS`: it becomes admin.
