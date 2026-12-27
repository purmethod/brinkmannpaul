# Wim Hof Center · wimhofcenter.com

One house. Hand-picked instructors. Thursday to Sunday.

Next.js 16 (App Router, TypeScript) · Tailwind 4 · Vercel · Neon Postgres · Vercel Blob (private) · Stripe. Nothing else.
Its own Vercel project with root directory `wimhofcenter/`.

Built in-house: accounts and login, the house rules, file access, the mail sender. No auth service, no mail service.

## The flow

1. **Apply** (`/apply`). Two parts: *about you* (name, e-mail, a password, phone, country, portrait, bio, Instagram, website) and *your teaching* (level, certificate, experience, video, motivation, invitation code). The rule: Level 2+ **or** a valid invitation code; otherwise a kind “By invitation or Level 2+.” and nothing is stored. The application creates the applicant's account and signs them in; `/me` shows where it stands.
2. **Admin** (`/admin/applications`) approves → role `instructor`, public profile from the application (bio, links, portrait), **3 invitation codes** in the instructor's dashboard. Decline → the invitation code goes back to the instructor who gave it. After the decision the admin has a prepared letter (“Write to …”) that opens in their own mail.
3. **Weekends.** The house runs **Thursday to Sunday**: arrival Thursday, departure Sunday. Monday to Wednesday the house rests and is cared for. **20 beds = 17 participants + 3 instructors** (the number of beds is set in `/admin/weekends`; places = beds − 3).
4. **Participants** (home page `#weekends`, `/retreats`): “Join a Retreat” opens the calendar straight away; every weekend shows as open, full · waitlist, takes place or booked. **Sign up free** on the weekend page: name, e-mail, a password, phone, health confirmation, liability waiver. The account is made with the sign-up and this device is signed in; a known e-mail signs in first. Place 18 and on → waitlist. Cancel in `/me` → the first person waiting moves up by itself and gets an e-mail. Throttled per address and per connection.
5. **Full → instructors.** When the 17th place is taken, every approved instructor and the admin get an e-mail: “17 participants for 8–11 April. Who leads?”. In `/dashboard` → **Weekends to lead**, the first to take it on **leads it and sets the price**; two more can **join the team**. The lead and team see the participants.
6. **Pay.** Once a weekend is led, every participant gets an e-mail with the price and pays in `/me` on Stripe Checkout. Paid shows at once; the receipt comes from Stripe and the house. Price 0 → nothing to pay.
7. **Admin**: overview, **weekends** (calendar, sign-ups per weekend, free the lead while nobody has paid, cancel a weekend → everyone gets an e-mail, mark a weekend as **booked**, number of beds), sign-ups with payment status, CSV export, **mail** (the outbox: what was sent, what waits, send now), applications, instructors, **accounts** (`/admin/people`: a new password for someone who forgot theirs, shown once, passed on by the admin).
8. **Help build the center** (`/build`, third button on the home page):
   - **Share an idea**: name, e-mail, the idea, an optional link → `/admin/build`.
   - **Support the build**: €25 / €50 / €100 / €250 / €500 or any amount from €5, paid on Stripe Checkout. Support, not a tax-deductible donation.
   - **A place on the house**: a wooden plaque at the entrance (12), on the door (8) or along the stairs (24), €1,000 a place, up to 40 characters. Held for 35 minutes while the buyer pays; Stripe closes the checkout after 31. Paid → the text goes to review in `/admin/build`. Accepted texts appear on `/build` without name or e-mail.
   - A payment is recorded three ways, each once: the return page asks Stripe for its session, the signed webhook (`/api/stripe/webhook`, optional), and the admin's **Check payments with Stripe** for the last 7 days. Stripe sends the receipts.

**E-mail:** the site sends its own mails through any mailbox that speaks SMTP (`SMTP_URL`, `MAIL_FROM`; no mail service). Every mail goes into the outbox (`whc.mails`) with the change that causes it and is sent right after the response, retried up to 6 times with longer pauses. Without `SMTP_URL` the mails wait in `/admin/mail`. Everyone also sees their state where they sign in: guests in `/me`, instructors in `/dashboard`, the house in `/admin`.

## How it works

- **Data:** Postgres (Neon on Vercel, `DATABASE_URL`), real tables with keys, checks and foreign keys, all in the schema `whc` (`src/lib/db/pg.ts`). The tables are made on first use. The rules are plain TypeScript in `src/lib/db/rules.ts` (weekends, places, waitlist, lead and team, booked weekends, beds, outbox, invitations, plaques): a change takes the house's write lock, loads the data, applies the rule and writes back only the rows that changed, in one transaction. One change at a time keeps the last bed and the last place on the house from going to two people.
- **Backups:** Neon keeps its own history; on top, the first change of each day writes `backups/db-YYYY-MM-DD.json` to the private Blob store, kept 30 days.
  To go back to one: copy that file to `data/db.json` in the Blob store, then empty the database
  (`DROP SCHEMA whc CASCADE`) and redeploy. The first request rebuilds the tables and takes the copy
  over, login key included. Afterwards click "Connect Stripe" in the admin once more (its webhook secret lives outside
  the copy, in `whc.meta`). Neon's own point-in-time restore is the faster way when the plan offers it.
- **Files:** certificates, portraits and covers in the private Vercel Blob store, served by `/files/…` after a check: portraits and covers of approved instructors are public, everything from an application only for the admin.
- **Login:** e-mail and password. Passwords are salted scrypt hashes; the login is an HTTP-only cookie signed with a key kept in the database, valid 30 days. A new password ends every older login. Sign-in, sign-up, applying and setup are throttled (hashes only, table `whc.limits`).
- **Moving in:** an empty database takes over the data of the earlier Blob document store (`data/db.json`) once, login key included.
- **Locally and in tests** the files are a folder (`STORE_DIR`), the data any Postgres.

## What Paul fills in himself

All in `src/content/site.ts` and `public/`:

| What | Where |
| --- | --- |
| Hero clips (the climb, the drum, ice, breath) | `public/media/*.mp4` → `site.heroClips` (`{ src, poster? }`, h264, muted, 1–2 s each, < 2 MB). They play one after another; without clips the hero shows the breathing circle |
| Logo | done: the header sets it in type (the foundation over the Wim Hof Center). The share images (`src/app/opengraph-image.png`, every weekend, instructor and page picture) show that logo on the honeycomb, made from the running site by `brand/share/make.cjs`; the iPhone icon is the Instagram picture (`brand/instagram`). The old round badge (`brand/wim-hof-center-logo.svg`) is no longer used |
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
TEST_DATABASE_URL=postgres://localhost/whc_test npm test   # 46 checks: weekends, waitlist, lead and team, payment, mail, SMTP,
                                           # plaques, passwords, logins, files, and the database: round trip, sign-ups at once, throttle, takeover
                                           # (without TEST_DATABASE_URL the 7 database checks are skipped)
DATABASE_URL=postgres://localhost/whc_e2e npm run seed     # an empty database for each run (DROP SCHEMA whc CASCADE)
node e2e/stripe-mock.cjs &                 # a stand-in for the Stripe API on :12111
node e2e/smtp-sink.cjs &                   # a mailbox on :2525 that keeps what it gets (JSON on :2526/messages)
npm run build && npm start                 # with .env.local: DATABASE_URL, STORE_DIR=.data-e2e, ADMIN_SETUP_CODE, STRIPE_* for the mock, SMTP_URL=smtp://127.0.0.1:2525
node e2e/outage.cjs                        # 30 steps: the database stops → pages show the last good data → sign-ups kept, payments shown as paid → entered by the daily run, the next page view or one admin click
node e2e/flow.cjs                          # 132 steps: honeycomb home → language switch → apply → approve → calendar → free sign-up → full → instructors mailed → lead + team → pay → waitlist → admin
node e2e/build.cjs                         # 36 steps: idea → support → a place on the house → return page, webhook, admin check → review
```

## Production

1. Vercel: project `wimhofcenter`, root directory `wimhofcenter`, domain `wimhofcenter.com`.
2. `DATABASE_URL`: the team's **Neon** database (the one `cutcake` uses, us-east-1), copied as a sensitive variable; the house keeps to its own schema `whc`. The functions run in `iad1` (project setting), next to the database: a change takes several round trips, each one stays inside Virginia. If the Neon password is ever reset, copy the new `DATABASE_URL` again.
3. Vercel → Storage: a **private** Blob store, connected to the project (sets `BLOB_READ_WRITE_TOKEN`).
4. Variables: `ADMIN_SETUP_CODE` (a long random code), `STRIPE_SECRET_KEY`, `SMTP_URL` (e.g. `smtps://user:password@smtp.example.com:465`) and `MAIL_FROM` (`Wim Hof Center <hello@wimhofcenter.com>`); optional `STRIPE_WEBHOOK_SECRET` with a webhook to `https://wimhofcenter.com/api/stripe/webhook` and the four events in `.env.example`.
5. Open `https://wimhofcenter.com/admin` once: while the house has no admin it shows the setup (setup code, name, e-mail, password → the house's admin). Afterwards `/admin` asks for the sign-in.
