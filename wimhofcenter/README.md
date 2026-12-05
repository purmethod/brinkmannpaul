# Wim Hof Center · wimhofcenter.com

One house. Hand-picked instructors. Retreats by invitation.

Next.js 16 (App Router, TypeScript) · Tailwind 4 · Vercel · Neon Postgres · Vercel Blob (private) · Stripe. Nothing else.
Its own Vercel project with root directory `wimhofcenter/`.

Built in-house: accounts and login, the house rules, file access. No auth service, no mail service.

## The flow

1. **Apply** (`/apply`). Two parts: *about you* (name, e-mail, a password, phone, country, portrait, bio, Instagram, website) and *your teaching* (level, certificate, experience, video, motivation, invitation code). The rule: Level 2+ **or** a valid invitation code; otherwise a kind “By invitation or Level 2+.” and nothing is stored. The application creates the applicant's account and signs them in; `/me` shows where it stands.
2. **Admin** (`/admin/applications`) approves → role `instructor`, public profile from the application (bio, links, portrait), **3 invitation codes** in the instructor's dashboard. Decline → the invitation code goes back to the instructor who gave it. After the decision the admin has a prepared letter (“Write to …”) that opens in their own mail.
3. **Instructor** (`/dashboard`): signs in with the password chosen when applying. Books the whole house **by the day** in the house calendar (open / requested / booked / closed, one group at a time), or creates a retreat on the chosen days (title, date, days, places up to the number of beds, price, description, programme, image), participant list per retreat, profile with portrait, own password.
4. **Admin** (`/admin/retreats`) approves → public, the days are confirmed. Send back with a note → days released.
5. **Participants** (`/retreats`): who is in the house now, all open retreats, the **house calendar**. **Book directly** on the retreat page: name, e-mail, a password, phone, health confirmation, liability waiver. The account is made with the booking and this device is signed in; a known e-mail signs in first. Full → waitlist. Cancel in `/me` → the first person waiting moves up by itself. Throttled per address and per connection.
6. **Admin**: overview with what waits (applications, retreats, date requests, plaques, ideas), calendar (close/open days, confirm or decline bookings, **number of beds**, default 20), registrations, payment status, CSV export, instructors, **accounts** (`/admin/people`: a new password for someone who forgot theirs, shown once, passed on by the admin).
7. **Help build the center** (`/build`, third button on the home page):
   - **Share an idea**: name, e-mail, the idea, an optional link → `/admin/build`.
   - **Support the build**: €25 / €50 / €100 / €250 / €500 or any amount from €5, paid on Stripe Checkout. Support, not a tax-deductible donation.
   - **A place on the house**: a wooden plaque at the entrance (12), on the door (8) or along the stairs (24), €1,000 a place, up to 40 characters. Held for 35 minutes while the buyer pays; Stripe closes the checkout after 31. Paid → the text goes to review in `/admin/build`. Accepted texts appear on `/build` without name or e-mail.
   - A payment is recorded three ways, each once: the return page asks Stripe for its session, the signed webhook (`/api/stripe/webhook`, optional), and the admin's **Check payments with Stripe** for the last 7 days. Stripe sends the receipts.

**No e-mail is sent by the site.** Everyone sees their state where they sign in: applicants and guests in `/me`, instructors in `/dashboard`, the house in `/admin`.

## How it works

- **Data:** Postgres (Neon on Vercel, `DATABASE_URL`), real tables with keys, checks and foreign keys, all in the schema `whc` (`src/lib/db/pg.ts`). The tables are made on first use. The rules are plain TypeScript in `src/lib/db/rules.ts` (seats, waitlist, one group at a time, closed days, beds, invitations, plaques): a change takes the house's write lock, loads the data, applies the rule and writes back only the rows that changed, in one transaction. One change at a time keeps the last bed and the last place on the house from going to two people.
- **Backups:** Neon keeps its own history; on top, the first change of each day writes `backups/db-YYYY-MM-DD.json` to the private Blob store, kept 30 days.
- **Files:** certificates, portraits and covers in the private Vercel Blob store, served by `/files/…` after a check: portraits and covers of approved instructors are public, everything from an application only for the admin.
- **Login:** e-mail and password. Passwords are salted scrypt hashes; the login is an HTTP-only cookie signed with a key kept in the database, valid 30 days. A new password ends every older login. Sign-in, booking, applying and setup are throttled (hashes only, table `whc.limits`).
- **Moving in:** an empty database takes over the data of the earlier Blob document store (`data/db.json`) once, login key included.
- **Locally and in tests** the files are a folder (`STORE_DIR`), the data any Postgres.

## What Paul fills in himself

All in `src/content/site.ts` and `public/`:

| What | Where |
| --- | --- |
| Hero video (ice, breath, fog) | `public/media/hero.mp4` → `site.heroVideo` (h264, muted, ~10 s loop, < 4 MB) |
| Logo | done: `brand/wim-hof-center-logo.svg` (official). The header sets the same wordmark in type; the iPhone icon and the share image are `src/app/apple-icon.png` and `src/app/opengraph-image.png` |
| Images of the house | `public/house/…jpg` → `house.heroImage`, `house.rooms[].image` |
| Texts of the house, pillars | `src/content/site.ts` |
| Waiver, privacy, imprint (drafts) | `src/app/waiver`, `src/app/privacy`, `src/app/imprint` |

Until a file is set, the pages are laid out without that image: no empty frames, no placeholders. No stock photography.

## Local

```bash
npm install
cp .env.example .env.local        # DATABASE_URL=postgres://localhost/whc, STORE_DIR=.data, ADMIN_SETUP_CODE=…
DATABASE_URL=postgres://localhost/whc npm run seed   # demo: admin@example.com, lena@, tomasz@, maya@example.com · password "demo-password"
npm run dev
```

## Tests

```bash
TEST_DATABASE_URL=postgres://localhost/whc_test npm test   # 38 checks: rules, waitlist, plaques, passwords, logins, files,
                                           # and the database: round trip, 12 bookings at once for 3 places, order, throttle, takeover
                                           # (without TEST_DATABASE_URL the 7 database checks are skipped)
DATABASE_URL=postgres://localhost/whc_e2e npm run seed     # an empty database for each run (DROP SCHEMA whc CASCADE)
node e2e/stripe-mock.cjs &                 # a stand-in for the Stripe API on :12111
npm run build && npm start                 # with .env.local: DATABASE_URL, STORE_DIR=.data-e2e, ADMIN_SETUP_CODE, STRIPE_* for the mock
node e2e/flow.cjs                          # 44 steps: apply → approve → retreat → booking → waitlist → promotion, files, passwords, setup
node e2e/build.cjs                         # 36 steps: idea → support → a place on the house → return page, webhook, admin check → review
```

## Production

1. Vercel: project `wimhofcenter`, root directory `wimhofcenter`, domain `wimhofcenter.com`.
2. `DATABASE_URL`: the team's **Neon** database (the one `cutcake` uses, us-east-1), copied as a sensitive variable; the house keeps to its own schema `whc`. The functions run in `iad1` (project setting), next to the database: a change takes several round trips, each one stays inside Virginia. If the Neon password is ever reset, copy the new `DATABASE_URL` again.
3. Vercel → Storage: a **private** Blob store, connected to the project (sets `BLOB_READ_WRITE_TOKEN`).
4. Variables: `ADMIN_SETUP_CODE` (a long random code), `STRIPE_SECRET_KEY`; optional `STRIPE_WEBHOOK_SECRET` with a webhook to `https://wimhofcenter.com/api/stripe/webhook` and the four events in `.env.example`.
5. Open `https://wimhofcenter.com/setup` once: setup code, name, e-mail, password → the house's admin. The page is gone afterwards.
