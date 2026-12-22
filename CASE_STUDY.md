# Shifaa Lab — Portfolio Case Study

**A bilingual-ready, Arabic-first laboratory website with a real booking engine, patient portal and staff back office.**

- **Role:** Product design, frontend engineering, API design, data modelling, QA
- **Stack:** React 19 · TypeScript · Vite · Express 5 · Prisma · SQLite · JWT · Zod
- **Year:** 2026
- **Status:** Portfolio demo — not a production clinical system

---

## The brief

Most clinic websites stop at a hero image and a contact form. I wanted to build the part patients actually need after that: a catalogue they can understand, a booking flow that respects their time, and a private place to read results. The staff side had to be equally real, because a booking that cannot become a sample and a released result is only theatre.

The starting point was a single-page React demo backed by `localStorage`. It looked the part but could not authenticate anyone, isolate patient data, validate a booking on the server, or survive a refresh on a second device. My goal was to turn it into a coherent product without discarding its visual identity: warm paper tones, sage and deep green, crimson actions, and an Arabic RTL layout.

## Constraints

- Keep the existing brand, typography and colour language.
- Preserve Arabic RTL as the primary experience.
- No mock data standing in for failed API calls.
- Every mutation must be validated and authorised on the server.
- The demo must be honest: one discreet disclosure, no fake trust badges, no invented testimonials.
- It had to work on a 320 px phone and a 1920 px desktop, in light and dark themes.
- Ship with reproducible setup, seed data, tests and documentation.

## What I built

### Patient experience

1. **Catalogue** — search and category filtering over a database-backed test list. Each test expands to show preparation, fasting guidance, specimen, turnaround time and price. Booking links carry the selected test into the flow.
2. **Three-step booking** — choose a branch and tests or packages, enter contact details, review a server-priced summary, then receive a reference number. Dates are limited to the next 180 days; duplicate submissions within two minutes return the existing reference instead of creating a second booking.
3. **Branches and offers** — services, opening hours and tappable phone numbers; package contents are itemised rather than hidden behind marketing copy.
4. **Patient portal** — registration and login, profile, booking history, and released results. Results are never exposed through an order-number lookup; the server checks ownership on every result and PDF request.
5. **Contact** — validated message form persisted to the database and triaged in the staff inbox.

### Staff experience

- Dashboard with booking, order, sample, result and message counts plus recent activity.
- Booking status management and one-click conversion into a lab order, creating a patient record when the booking was anonymous.
- Sample registration and status progression.
- Result authoring, approval, release and PDF upload.
- Catalogue CRUD for tests, branches and offers, with soft deletion so historical bookings remain readable.
- Patient directory, contact inbox, staff accounts and an audit log.
- Role-aware navigation backed by server-side guards for `ADMIN`, `MANAGER`, `RECEPTIONIST`, `TECHNICIAN` and `REVIEWER`.

## Design approach

The original concept was called a “lab notebook”: paper-like surfaces, restrained colour and a clinical but human tone. I kept that system and extended it instead of replacing it.

- **One job per screen.** The home page offers three explicit paths — book, find a branch, read a result — instead of a wall of claims.
- **Editorial illustration over stock photography.** The hero uses a custom still life of sample tubes, which keeps the brand distinctive and avoids implying a real facility.
- **Plain, specific Arabic.** Copy explains what happens next and what to bring. Developer-facing language, invented statistics and generic “trusted by thousands” patterns were removed.
- **Quiet interaction.** Status colours, focus rings, hover lift and a single mobile drawer. No decorative animation that competes with the booking task.
- **Accessible defaults.** Semantic landmarks, labelled fields, visible focus, 44 px touch targets, status text in addition to colour, and dark theme colours tuned for contrast.

The palette, spacing and components live in one token-driven stylesheet, so the public site and admin share the same visual grammar without a heavy UI dependency.

## Architecture decisions

### Real API, not local storage

The demo now has an Express API with Prisma models for users, patients, branches, tests, offers, bookings, orders, samples, results, notifications, messages and audit events. The frontend fetches through a typed wrapper with explicit loading, empty and error states. A failed request shows a retry path; it never silently swaps in seed data.

### Server-side truth for money and availability

The client sends test and offer IDs, never prices. The API resolves active records, calculates the total, validates the branch, and stores item snapshots so historical bookings stay readable if a price later changes.

### Ownership at the query level

Patient endpoints filter by the authenticated patient ID inside the database query, not after fetching. The result detail and report handlers use `findFirst` with both record ID and patient ID, which makes an IDOR attempt indistinguishable from a missing record. A smoke test registers a second patient and asserts a 404 on another patient’s result.

### Roles in middleware, not menus

Navigation hides links a user cannot use, but the API is the authority. Each mutation has a role gate, and the smoke suite verifies that a patient token gets 403 on admin routes and a receptionist cannot manage staff accounts. User lists select explicit fields, so password hashes cannot leak through an over-broad response.

### Uploads with two checks

Result PDFs are limited to 10 MB, filtered by MIME type, and then verified by reading the `%PDF-` magic bytes before the file is attached to a result. Downloads go through authenticated API routes, not a public static directory.

## Problems found and fixed

| Area | Original issue | Resolution |
| --- | --- | --- |
| Data | Everything lived in `localStorage`; no cross-device state | Prisma + SQLite, seeded migration, API-backed screens |
| Auth | Admin login accepted any input | JWT staff and patient auth, bcrypt hashes, session validation |
| Authorisation | No server-side ownership or role checks | Role middleware and patient-scoped queries; tested IDOR and 403 cases |
| Booking | Prices and availability trusted from the client | Server validates IDs, branch and date, recalculates totals, snapshots items |
| Results | Public order-number lookup exposed data | Login-only portal with per-patient queries |
| Forms | Inconsistent client-side validation | Shared validation plus Zod schemas on every endpoint |
| Abuse | No throttling | Rate limits on login, registration, booking and contact |
| Uploads | Unrestricted file handling | PDF-only, size cap, magic-byte check, authenticated download |
| Responsive | Header overflow at 320–375 px; search field collapsed | Mobile drawer actions, width-aware header, corrected flex rules |
| Dark theme | Low-contrast status and button colours | Dedicated dark tokens for actions and statuses |
| Accessibility | Amber status contrast failed WCAG AA | Retuned status palettes; axe audit now clean |
| Admin mobile | Drawer opened off-screen and blocked its own toggle | RTL-aware drawer positioning and overlay |
| Content | Generic AI-template copy and developer text | Rewritten patient-facing Arabic and a single demo disclosure |
| SEO | Invalid `robots.txt` | Correct robots file with private routes disallowed |

## Verification

I treated “it builds” as the minimum, not the finish line.

- **Build:** frontend production build and server compile/type-check pass. The production bundle was also served with `vite preview` against the compiled API and loaded without console errors.
- **API:** 38 smoke checks covering public data, booking, contact, authentication, role guards, patient isolation, catalogue CRUD, the full order → sample → result → release → PDF path, and security headers.
- **Responsive:** 12 viewport widths × 10 routes (public pages and the admin sign-in screen) — zero horizontal overflow, zero console errors.
- **Accessibility:** axe-core with WCAG 2.2 AA tags across 32 public/admin, light/dark combinations — zero violations.
- **Browser flows:** booking confirmation, contact submission, patient registration/login/portal, admin login, every admin route, mobile navigation, and catalogue create/update/archive.

Screenshots in [`docs/screenshots`](docs/screenshots) were captured from the running app, not mocked.

## Trade-offs

- **SQLite instead of PostgreSQL.** It keeps the demo a one-command setup. The Prisma schema is portable, but production would move to PostgreSQL for concurrency and managed backups.
- **Custom CSS instead of a component library.** This preserved the brand and kept the bundle small, at the cost of writing and testing primitives myself.
- **JWT in local storage.** Simple and adequate for a demo, but a production health application should prefer short-lived tokens with refresh rotation in secure, same-site cookies, plus revocation.
- **In-memory rate limiting.** Correct for a single process, insufficient behind a load balancer.
- **No payment or scheduling capacity.** The booking flow records intent; it does not reserve a finite slot or collect money.

## What I would do next

1. Move to PostgreSQL with row-level ownership checks and point-in-time recovery.
2. Replace local uploads with encrypted object storage and signed, short-lived URLs.
3. Add email/SMS verification and notification delivery with retries.
4. Introduce slot capacity, rescheduling and cancellation rules.
5. Add password reset, 2FA for staff and session revocation.
6. Generate result PDFs server-side from structured data instead of uploading them.
7. Add Playwright end-to-end tests and a CI pipeline running typecheck, build, smoke and axe checks.
8. Complete a clinical/legal review before any real patient data is processed.

## Reflection

The most valuable work was not the visual polish. It was making the demo behave like a system: a booking that becomes an order, an order that produces a sample and a result, a result that only its owner can read. Once those relationships were real, the interface had something honest to communicate — and the design could get out of the way.
