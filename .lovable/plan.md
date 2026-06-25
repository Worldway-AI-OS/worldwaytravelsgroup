
# Jettly Clone — Build Plan

A functional private-jet charter marketplace modeled on jettly.com: public marketing site, member portal (request charters, receive quotes, book empty legs, chat, pay), operator portal (list aircraft & empty legs, quote requests, chat), and an admin console (approve operators, moderate). Visuals and copy scraped from jettly.com via Firecrawl.

## Phase 1 — Asset & content scrape
- Enable the **Firecrawl** connector.
- Scrape jettly.com: home, how-it-works, members, operators, empty legs, about, pricing/membership, contact. Capture markdown, images, branding (colors/fonts/logo).
- Save copy to `src/content/jettly/*.md`; upload images via `lovable-assets`.

## Phase 2 — Backend (Lovable Cloud)
Enable Lovable Cloud. Schema:

- `profiles` (id → auth.users, full_name, phone, company, avatar_url, created_at)
- `user_roles` (user_id, role enum: `member` | `operator` | `admin`) + `has_role()` SECURITY DEFINER
- `operators` (id, owner_id, company_name, country, status: pending/approved/rejected, docs_url, bio)
- `aircraft` (id, operator_id, model, tail_number, year, seats, range_nm, base_airport, photos[])
- `charter_requests` (id, member_id, from_airport, to_airport, depart_at, return_at, pax, notes, status: open/quoted/booked/cancelled)
- `quotes` (id, request_id, operator_id, aircraft_id, price_usd, valid_until, notes, status: pending/accepted/declined/withdrawn)
- `empty_legs` (id, operator_id, aircraft_id, from_airport, to_airport, depart_at, seats, price_usd, status)
- `bookings` (id, member_id, source: quote|empty_leg, ref_id, total_usd, stripe_session_id, status)
- `conversations` (id, request_id, member_id, operator_id) + `messages` (id, conversation_id, sender_id, body, created_at) — realtime
- Storage buckets: `aircraft-photos`, `operator-docs`, `avatars`.
- RLS on all tables (members see own; operators see own + open requests; admin via `has_role`); GRANTs per Lovable rules.
- Trigger: auto-create profile + default `member` role on signup.

## Phase 3 — Auth
- Email/password only, two signup routes: `/signup/member` and `/signup/operator` (operator inserts `operators` row with status=pending).
- Integration-managed `_authenticated/` gate; role-gated `_authenticated/_operator/` and `_authenticated/_admin/` layouts.
- Login at `/auth`, forgot/reset password pages.

## Phase 4 — Marketing site (public routes)
`/`, `/how-it-works`, `/members`, `/operators`, `/empty-legs` (public read-only listing), `/about`, `/contact`. Each with own `head()` metadata. Use scraped copy + images.

## Phase 5 — Member portal (`/_authenticated/app/*`)
- Dashboard, "Request a charter" wizard (route, dates, pax), Requests list & detail with incoming quotes, Empty-legs browse + book, Bookings, Messages, Profile.

## Phase 6 — Operator portal (`/_authenticated/operator/*`)
- Dashboard, Aircraft CRUD, Empty-legs CRUD, Open requests feed, Submit/withdraw quotes, Messages, Company profile.

## Phase 7 — Admin (`/_authenticated/admin/*`)
- Operator approval queue, users list, all requests/bookings, basic moderation.

## Phase 8 — Messaging
- Realtime per-request conversations (Supabase Realtime on `messages`).

## Phase 9 — Payments (Stripe seamless)
- Run `recommend_payment_provider`, then `enable_stripe_payments`.
- Checkout server fn creates session for accepted quote or empty-leg booking; webhook at `/api/public/webhooks/stripe` marks `bookings.status='paid'`.

## Phase 10 — Polish & SEO
- Sitemap, robots, OG images per route, 404/error boundaries on every loader, responsive QA.

## Technical notes
- TanStack Start + TanStack Query loader pattern; all DB access via `createServerFn` with `requireSupabaseAuth`; public reads via server publishable client.
- Design tokens (colors/fonts) seeded from Firecrawl `branding` output into `src/styles.css`.
- No Edge Functions; webhooks via `src/routes/api/public/*`.

## Scope caveats
This is large — expect multiple build turns. Phases 1–4 land first (visible site + auth + scraped content), then portals, then messaging, then payments.
