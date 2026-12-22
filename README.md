# Shifaa Lab · شفاء لاب

A fully **Arabic-first, RTL laboratory website and operations demo** for a fictional medical lab in Egypt. It pairs a patient-facing marketing site and booking journey with a real authenticated patient portal and a role-based staff back office.

> **Demo notice:** every clinic, branch, price, booking, sample and result in this repository is fictional. The application does not provide medical care, and its results must never be used for health decisions.

![Home page](docs/screenshots/home-light.png)

## What is included

### Public site

- **Home** — editorial hero, quick paths for booking / finding a branch / checking results, popular tests and packages.
- **Test catalogue** — live search, category filter, expandable preparation details, price and turnaround time, direct booking links.
- **Branches** — four fictional branches with addresses, opening hours, phone links and services.
- **Offers** — bundled test packages with itemised contents.
- **Booking** — three-step flow (branch and tests → patient details → review), server-side price calculation, duplicate-submission guard, validation and a printable reference number.
- **Contact** — validated message form stored in the database and answered from the admin inbox.
- **Patient portal** — registration, login, profile, booking history, released results and authenticated PDF report downloads.
- **Results** — deliberately requires a patient login instead of exposing records through an order-number lookup.

### Staff back office (`/admin`)

- Dashboard metrics and recent bookings.
- Booking status management and conversion into a lab order.
- Order and sample lifecycle tracking.
- Result authoring, review, approval, release and PDF upload.
- Test, branch and offer management (create, edit, soft-delete).
- Patient directory, contact inbox, staff accounts and audit log.
- Server-enforced role permissions (`ADMIN`, `MANAGER`, `RECEPTIONIST`, `TECHNICIAN`, `REVIEWER`).

<table>
  <tr>
    <td><img src="docs/screenshots/tests-light.png" alt="Test catalogue" /></td>
    <td><img src="docs/screenshots/admin-dashboard-light.png" alt="Admin dashboard" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/portal-light.png" alt="Patient portal" /></td>
    <td><img src="docs/screenshots/home-dark.png" alt="Dark theme" /></td>
  </tr>
</table>

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, React Router, Tailwind CSS v4, custom CSS design tokens, Lucide icons |
| Backend | Node.js, Express 5, TypeScript, Zod |
| Data | Prisma ORM, SQLite for the demo (PostgreSQL-ready schema) |
| Auth | JWT bearer tokens, bcrypt password hashing, role middleware |
| Files | Multer disk storage with PDF type and size validation |
| Docs | Markdown, screenshots, English portfolio case study |

No UI component framework is used; the interface is built from a small set of accessible primitives and one token-driven stylesheet. The visual identity — warm paper, sage, deep green and crimson actions — is preserved from the original concept.

## Repository structure

```
.
├── src/                     React application
│   ├── components/          Layout, shared UI primitives
│   ├── context/             Session and catalogue state
│   ├── pages/               Public pages
│   ├── pages/admin/         Back-office modules
│   ├── utils/               API client, formatting, validation
│   └── styles.css           Design tokens and responsive styles
├── server/                  Express API
│   ├── prisma/              Schema, migration and seed
│   ├── scripts/             API smoke test
│   └── src/                 Routes, middleware, libraries
├── docs/screenshots/        Portfolio screenshots
├── CASE_STUDY.md            Portfolio case study
  └── vercel.json              Vercel frontend and Express function routing
```

## Getting started

### Requirements

- Node.js 20.19+ or 22.12+
- npm 10+
- Two terminals (frontend and API)

### 1. Install

```bash
# repository root
npm install

cd server
npm install
```

### 2. Configure the API

```bash
cd server
cp .env.example .env
```

Set a unique `JWT_SECRET` (16+ characters). The default SQLite URL works out of the box.

### 3. Create and seed the database

```bash
cd server
npm run db:setup
```

This runs `prisma generate`, applies the migration, and seeds four branches, twelve tests, three offers, staff accounts, a demo patient, a demo booking, a sample and one released result.

### 4. Run both processes

```bash
# terminal 1
cd server
npm run dev          # http://localhost:4000

# terminal 2 (repository root)
npm run dev          # http://localhost:5173
```

The Vite dev server proxies `/api` and `/uploads` to `VITE_API_TARGET` (default `http://localhost:4000`).

### 5. Optional: frontend environment

```bash
cp .env.example .env
```

| Variable | Purpose |
| --- | --- |
| `VITE_PORT` | Vite dev/preview port (default `5173`) |
| `VITE_API_TARGET` | Backend used by the dev proxy (default `http://localhost:4000`) |
| `VITE_API_URL` | Optional API origin; leave empty for the same-origin Vercel API |

### Backend environment

| Variable | Default | Notes |
| --- | --- | --- |
| `NODE_ENV` | `development` | `production` enforces stronger secret checks |
| `PORT` | `4000` | API port |
| `DATABASE_URL` | — | Required; SQLite locally or PostgreSQL on Vercel |
| `JWT_SECRET` | — | Required; 16+ characters |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Comma-separated CORS allowlist |
| `UPLOAD_DIR` | `./uploads` | Local PDF storage only; Vercel uses private Blob storage |
| `REPORT_STORAGE` | `local` | Use `vercel-blob` on Vercel with a connected private Blob store |
| `SEED_ADMIN_EMAIL` | `admin@example.com` | Seed only |
| `SEED_ADMIN_PASSWORD` | `ChangeMe123!` | Seed only; rejected in production if unchanged |
| `SEED_PATIENT_EMAIL` | `patient@example.com` | Seed only |
| `SEED_PATIENT_PASSWORD` | `Patient123!` | Seed only |

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@example.com` | `ChangeMe123!` |
| Receptionist | `reception@example.com` | `Reception123!` |
| Patient | `patient@example.com` | `Patient123!` |

The seeded patient owns booking `BK-261201-A7K2Q` and released result `RES-261201-C2V6J`.

## Scripts

### Frontend

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite with an API proxy |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Preview the production build |

### Backend (`cd server`)

| Command | Description |
| --- | --- |
| `npm run dev` | Start the API with watch mode |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled API |
| `npm run typecheck` | Type-check without emitting |
| `npm run db:setup` | Generate client, apply migrations, seed |
| `npm run prisma:migrate` | Create a development migration |
| `npm run prisma:deploy` | Apply migrations in deployment |
| `npm run test:smoke` | Run the API smoke suite |

## Verification performed

Everything below was executed against the local build and a seeded database:

- `npm run build` (frontend) — **passes** (type-check + production bundle).
- `npm run build` + `npm run typecheck` (server) — **passes**.
- The production bundle was served with `vite preview` against the compiled API: the app loaded and `/api/public/tests` returned the seeded catalogue with no console errors.
- `npm run test:smoke` — **38/38 checks pass**: health, security headers, public catalogue, booking, contact, authentication, role guards, IDOR isolation, catalogue CRUD, order/sample/result lifecycle and PDF upload/download.
- Responsive audit across **320, 360, 375, 390, 430, 600, 768, 820, 1024, 1280, 1440 and 1920 px** on ten routes (public pages and the admin sign-in screen) — **no horizontal overflow and no console errors**.
- Axe-core WCAG 2.2 AA audit on **32 page/theme combinations** (public and admin, light and dark) — **zero violations**.
- Browser-tested flows: booking with confirmation, contact submission, patient login and portal, admin login, all admin routes, mobile navigation, admin catalogue create/update/archive.
- Light and dark themes verified on public pages, portal, admin dashboard and mobile layouts.

> Note: the API and frontend must both be running for end-to-end checks. The smoke test creates a booking, a contact message, a test record and a released result; reset the database with `cd server && npx prisma migrate reset` for a clean demo.

## Data model

`User` (staff), `Patient`, `Branch`, `Test`, `Offer`, `Booking`, `BookingItem`, `LabOrder`, `OrderItem`, `Sample`, `Result`, `ResultItem`, `Notification`, `ContactMessage` and `AuditLog`.

Key relationships: a booking belongs to a branch and optionally a patient; a booking can be converted into one lab order; an order has many samples and results; a released result is visible to its owning patient only. Test availability is modelled through `TestBranch`.

## Security and privacy behaviour

- Passwords hashed with bcrypt; login responses never include hashes.
- JWT sessions are validated against the current user/patient record on every request.
- Server-side role guards protect staff mutations; patient endpoints enforce ownership, including result and report downloads.
- Zod validation on public and admin inputs; Egyptian mobile numbers and dates are checked.
- Rate limiting on login, registration, booking and contact endpoints.
- CORS allowlist, security headers (`nosniff`, `DENY`, referrer policy, permissions policy), JSON body limit and upload limits.
- Uploaded reports must be PDFs (checked by MIME type and magic bytes) and are served through authenticated endpoints.
- Audit log records logins, bookings, catalogue changes and result lifecycle events.

## Deployment

This repository is a **fictional demo**. Both the React/Vite frontend and Express API run on Vercel. `/api/*` is handled by the Express serverless function; other paths are served by the Vite SPA. The backend uses a separate Neon PostgreSQL database and private Vercel Blob storage for report PDFs. These are managed data services; the entire application hosting remains on Vercel.

1. Connect the GitHub repository to Vercel and deploy from `main`.
2. Create a dedicated PostgreSQL database, then set `DATABASE_URL` in Vercel and apply `server/prisma/migrations` with `npm run prisma:deploy --prefix server`.
3. Set `NODE_ENV=production`, a unique `JWT_SECRET`, non-default `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`, `CLIENT_ORIGIN` to the Vercel origin, and `REPORT_STORAGE=vercel-blob`.
4. Connect a **private** Vercel Blob store to the project. Its environment variables are managed by Vercel.
5. Run `npm run prisma:seed --prefix server` once for fictional demo records, using the same production environment values.

The Vercel function has no persistent local filesystem. Patient report access is authenticated and checked against the record owner before a private Blob is streamed. The production app still needs a real operational review before any clinical use.

## Limitations

This is a **fictional concept demo**, not a clinical system. Known limitations:

- Local development uses SQLite and local disk uploads; the Vercel deployment uses PostgreSQL and private Blob storage.
- Rate limiting is in-memory and resets on restart; use Redis for multi-instance deployments.
- Notifications (booking confirmations, result availability) are recorded as `SIMULATED`; no email/SMS provider is connected.
- No payment collection, appointment capacity management, password reset, email verification, 2FA or session revocation.
- No clinical validation workflow beyond the demo approve/release states, no PDF generation service and no immutable audit trail.
- The seeded data, prices and result values are fictional and must be replaced by lab-approved content.
- Health-data deployments require legal review, consent handling, retention policies, encryption at rest and a data processing agreement.
- Frontend linting is not configured; TypeScript and production builds are the enforced checks.

## Portfolio material

- [Case study](CASE_STUDY.md) — problem, approach, decisions, measured results and next steps.
- Screenshots live in [`docs/screenshots`](docs/screenshots).

## License and attribution

Created as a portfolio demonstration. The Shifaa Lab name, copy, branches, prices and visual assets are fictional. Fonts are loaded from Google Fonts (Almarai).
