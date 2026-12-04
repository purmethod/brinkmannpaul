# Wim Hof Center · wimhofcenter.com

One house. Hand-picked instructors. Retreats by invitation.

Next.js 16 (App Router, TypeScript) · Tailwind 4 · Vercel · Vercel Blob (private) · Stripe. Nothing else.
Its own Vercel project with root directory `wimhofcenter/`.

Everything is built in-house: accounts and login, data, files, rules. No database server, no auth service, no mail service.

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

- **Data:** one JSON document, `data/db.json`, in the private Vercel Blob store connected to the project (`src/lib/db/`). Every change is a compare-and-swap on the document's ETag: read, apply the rule, write only if nobody wrote in between, else repeat. That keeps the last bed and the last place on the house from going to two people. The rules are plain TypeScript in `src/lib/db/rules.ts` (seats, waitlist, one group at a time, closed days, beds, invitations, plaques).
- **Backups:** the first change of each day writes `backups/db-YYYY-MM-DD.json` to the same store, kept 30 days.
- **Files:** certificates, portraits and covers in the same private store, served by `/files/…` after a check: portraits and covers of approved instructors are public, everything from an application only for the admin.
- **Login:** e-mail and password. Passwords are salted scrypt hashes; the login is an HTTP-only cookie signed with a key kept in the document, valid 30 days. A new password ends every older login. Sign-in, booking, applying and setup are throttled (hashes only, `data/limits.json`).
- **Locally and in tests** the store is a folder (`STORE_DIR`).

## What Paul fills in himself

All in `src/content/site.ts` and `public/`:

| What | Where |
| --- | --- |
| Hero video (ice, breath, fog) | `public/media/hero.mp4` → `site.heroVideo` (h264, muted, ~10 s loop, < 4 MB) |
| Logo | done: `brand/wim-hof-center-logo.svg` (official). The header sets the same wordmark in type; the iPhone icon and the share image are `src/app/apple-icon.png` and `src/app/opengraph-image.png` |
| Images of the house | `public/house/…jpg` → `house.heroImage`, `house.rooms[].image` |
| Texts of the house, pillars | `src/content/site.ts` |
| Waiver, privacy, imprint (drafts) | `src/app/waiver`, `src/app/privacy`, `src/app/imprint` |

Until a file is set, a quiet placeholder shows. No stock photography.

## Local

```bash
npm install
cp .env.example .env.local        # STORE_DIR=.data, ADMIN_SETUP_CODE=…
STORE_DIR=.data npm run seed      # demo: admin@example.com, lena@, tomasz@, maya@example.com · password "demo-password"
npm run dev
```

## Tests

```bash
npm test                                   # 34 checks: rules, waitlist, plaques, store under load, passwords, logins
STORE_DIR=.data-e2e npm run seed           # a fresh folder for each run
node e2e/stripe-mock.cjs &                 # a stand-in for the Stripe API on :12111
npm run build && npm start                 # with .env.local: STORE_DIR=.data-e2e, ADMIN_SETUP_CODE, STRIPE_* for the mock
node e2e/flow.cjs                          # 44 steps: apply → approve → retreat → booking → waitlist → promotion, files, passwords, setup
node e2e/build.cjs                         # 36 steps: idea → support → a place on the house → return page, webhook, admin check → review
```

## Production

1. Vercel: project `wimhofcenter`, root directory `wimhofcenter`, domain `wimhofcenter.com`.
2. Vercel → Storage: a **private** Blob store, connected to the project (sets `BLOB_READ_WRITE_TOKEN`).
3. Variables: `ADMIN_SETUP_CODE` (a long random code), `STRIPE_SECRET_KEY`; optional `STRIPE_WEBHOOK_SECRET` with a webhook to `https://wimhofcenter.com/api/stripe/webhook` and the four events in `.env.example`.
4. Open `https://wimhofcenter.com/setup` once: setup code, name, e-mail, password → the house's admin. The page is gone afterwards.
