# CampusFlow

A campus management app for **Northbridge University**, a fictional university. Students book facilities, pay fees, report maintenance problems, register visitors and follow campus news from one mobile app; administrators run the same services from an admin console in the same app.

The project is a React Native (Expo) client backed by a Node.js / Express REST API and MongoDB.

> Northbridge University and every person, building and record in the sample data are invented. Payments are **simulated**: no card details are collected and no money moves.

| Student home | Booking | Visitor pass | Admin home |
|---|---|---|---|
| ![Student home](docs/screenshots/student-home.png) | ![Booking](docs/screenshots/booking.png) | ![Visitor pass](docs/screenshots/visitor-pass.png) | ![Admin home](docs/screenshots/admin-dashboard.png) |

## Contents

- [Overview](#overview)
- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Roles and permissions](#roles-and-permissions)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Database](#database)
- [Image storage (Cloudinary)](#image-storage-cloudinary)
- [API overview](#api-overview)
- [Testing](#testing)
- [Deployment](#deployment)
- [Screenshots](#screenshots)
- [Security](#security)
- [Known limitations and future work](#known-limitations-and-future-work)
- [Documentation](#documentation)
- [Credits](#credits)
- [License](#license)

## Overview

Campus services are usually spread across offices, email threads and paper forms. CampusFlow puts them in one place:

- **Students** can see what's free and book it, keep track of fees, report something broken and follow it to completion, and get a pass for a visitor before they arrive.
- **Administrators** work through queues: approve or reject bookings and visitors, assign maintenance work to staff, check visitors in and out at the gate, and publish news and events.

### Objectives

- A clear separation between a typed REST API and a mobile client.
- Role-based access enforced on the server, not just hidden in the app.
- Realistic business rules: booking conflicts, opening hours, capacity and status workflows.
- A consistent, accessible interface on phones, tablets and desktop browsers, in the Northbridge University visual identity.

## Features

| Module | Students | Administrators |
|---|---|---|
| **Accounts** | Onboarding, university-email registration (first and last name, faculty) with a password-strength meter, sign-in with "Remember me", profile and photo, change password | Same profile tools. Admin accounts are created only with a server script |
| **1. Facilities** | Browse, search, filter by category or availability, view details and booked times | Create, edit and delete facilities with photo, hours, capacity, hourly rate and availability |
| **2. Reservations** | Pick a day and a free time slot, request a booking, edit or cancel it while pending, see history and status | Approve or reject (with a reason) from the queue or the detail screen; mark completed; delete |
| **3. Staff** | Directory with search and department filter | Add, edit and remove staff, with photos |
| **4. Payments** *(simulated)* | Balance, payment history, simulated checkout | Create and edit records, summaries by status and type; a paid facility booking is billed automatically when approved |
| **5. Maintenance & complaints** | Report with up to 3 photos, follow the status history, edit or withdraw while unreviewed | Filter the queue, assign staff, change status and priority, reply to the student |
| **6. Visitors** | Register a visitor (for yourself, a staff member or a department) and get a pass code | Approve or reject, look up a pass code at the gate, check in and out, register pre-approved visitors |
| **7. News & events** | News feed and upcoming or past events, with search | Publish, edit, unpublish and delete posts and events, with a cover photo |
| **Home** | "Next up" card (next booking or payment due), quick actions, summaries, news | "Needs your approval" list with inline Approve / Reject, campus totals, 7-day booking chart |

The app adapts to the screen: a bottom tab bar on phones, and a sidebar with width-limited content on tablets and desktop browsers.

## Technology stack

| Layer | Technologies |
|---|---|
| Mobile | React Native 0.88, Expo SDK 58, Expo Router, TypeScript, Axios, expo-secure-store, expo-image, expo-image-picker |
| API | Node.js 20+, Express 5, TypeScript, Zod 4 (validation), JSON Web Tokens, bcryptjs, Multer 2, Helmet, express-rate-limit |
| Database | MongoDB (MongoDB Atlas in hosted setups) with Mongoose 9 |
| Images | Cloudinary, with a local-disk fallback for development |
| Testing | Vitest, Supertest, mongodb-memory-server |
| Hosting | Render (blueprint in [`render.yaml`](render.yaml)) |

## Architecture

```
Expo app (iOS / Android / web)
        │  HTTPS, JSON or multipart/form-data, "Authorization: Bearer <JWT>"
        ▼
Express API  ── routes ─► protect (JWT) ─► role check ─► multer ─► Zod validation ─► controller ─► service
        │                                                                                    │
        ├── MongoDB (Mongoose models)                                                        └── Cloudinary (images)
        └── /api/health
```

- The API is layered: `routes` declare each endpoint with its middleware, `controllers` handle requests, `services` hold business rules shared between controllers (booking conflicts, billing, image storage), and `models` define the MongoDB collections.
- Every response uses the same envelope: `{ success, data }` or `{ success: false, message, errors? }`, where `errors` maps field names to messages that the app shows under the matching input.
- The mobile app calls the API only through `src/api/services.ts`. Navigation is role-based: Expo Router's protected stacks show the signed-out, student or admin screens depending on who is signed in.

More detail, including a request-flow diagram: [docs/PROJECT_ARCHITECTURE.md](docs/PROJECT_ARCHITECTURE.md).

## Roles and permissions

| | Student | Administrator |
|---|---|---|
| How the account is created | Self-registration in the app with a university email | `npm run create-admin` on the server only; there is no public admin sign-up |
| Own records (bookings, requests, visitors, payments) | Read and manage their own | Read and manage everyone's |
| Facilities, staff, news | Read only | Full create, edit, delete |
| Approvals, check-in, payment records, student accounts | No access | Full access |

Permissions are enforced by the API (`protect` and `authorize` middleware, plus ownership checks in the controllers); the app only hides controls a user can't use. The user's role and active status are read from the database on every request, not trusted from the token.

## Project structure

```
backend/
  src/
    config/        environment loading, MongoDB connection, shared constants
    controllers/   request handlers, one file per module
    middleware/    auth (JWT + roles), validation, uploads, error handling
    models/        Mongoose schemas
    routes/        all endpoints and their middleware
    services/      booking rules, billing, image storage
    validation/    Zod schemas
    scripts/       create-admin, populate, seed, in-memory dev server
    utils/
  tests/           API tests (Vitest + Supertest)
mobile/
  src/
    app/           screens and routes (Expo Router)
    screens/       screens shared by both roles
    components/    UI components and design-system primitives
    api/           API client, endpoint functions, types
    context/       auth session, toasts and dialogs
    hooks/         data-loading hook
    lib/           formatting, validation, storage, responsive layout
    theme/         design tokens
  assets/          app icons, splash image, university crest (brand/crest.svg)
docs/              architecture, schema, API reference, guides
  screenshots/     images used in this README
PRODUCT.md         product brief: users, goals and design principles
render.yaml        Render deployment blueprint for the API
LICENSE            MIT licence
```

## Getting started

### Prerequisites

- Node.js 20 or later and npm
- The **Expo Go** app on an Android or iOS phone, or an Android emulator / iOS simulator
- For a persistent setup: a MongoDB Atlas cluster and (optionally) a Cloudinary account

### 1. Clone and install

```bash
git clone https://github.com/TehanWijeratne/northbridge-university-campusflow.git
cd northbridge-university-campusflow
cd backend && npm install
cd ../mobile && npm install
```

### 2. Run the API

**Quick try-out, no accounts needed.** This starts the API on a temporary in-memory database filled with sample data. Everything is lost when it stops.

```bash
cd backend
npm run dev:memory          # http://localhost:5000
```

It works without a `.env` file. The console prints the sample admin and student email addresses. Their passwords are `ADMIN_PASSWORD` and `SEED_STUDENT_PASSWORD` from `backend/.env` if you have set them; otherwise random passwords are generated for that run and printed once in your terminal.

**With your own MongoDB (e.g. Atlas):**

```bash
cd backend
cp .env.example .env        # then fill in the values (see "Environment variables")
npm run create-admin        # creates the administrator from ADMIN_EMAIL / ADMIN_PASSWORD
npm run populate            # optional: adds 10 facilities, 8 events and 8 news articles
npm run dev                 # http://localhost:5000, reloads on changes
```

Check it with <http://localhost:5000/api/health>. It reports whether the database is connected and which image storage is in use.

### 3. Run the mobile app

```bash
cd mobile
npx expo start
```

Scan the QR code with Expo Go (Android) or the Camera app (iOS). The phone must be on the same Wi-Fi network as your computer. In development the app connects automatically to port 5000 on the computer running Expo, so no IP address needs to be configured. If Windows Firewall asks about Node.js, allow it on private networks.

Press `w` in the Expo terminal to open the web version instead.

### Demo accounts

The sample data contains one administrator (`admin@northbridge.edu`) and several students (for example `peter.jackson@student.northbridge.edu`). No passwords are published in this repository:

- With `npm run dev:memory`, the passwords come from `ADMIN_PASSWORD` and `SEED_STUDENT_PASSWORD` in your `backend/.env`, or are generated for that run and printed once in your terminal.
- With your own database, `npm run create-admin` creates the administrator from `ADMIN_EMAIL` / `ADMIN_PASSWORD`, and students register in the app with a `@student.northbridge.edu` email.

### Useful scripts

| Where | Command | What it does |
|---|---|---|
| backend | `npm run dev` | API with auto-reload, using `MONGODB_URI` |
| backend | `npm run dev:memory` | API with a temporary in-memory database and sample data |
| backend | `npm run build` / `npm start` | Compile to `dist/` / run the compiled API |
| backend | `npm test` | Automated API tests |
| backend | `npm run typecheck` | Type-check the API |
| backend | `npm run create-admin` | Create the administrator, or reset its password from `.env` |
| backend | `npm run populate` | Add sample facilities, events and news without deleting anything (`-- --dry-run` to preview) |
| backend | `npm run seed -- --yes` | **Deletes all CampusFlow data**, then loads the full sample dataset |
| mobile | `npx expo start` | Start the Expo dev server |
| mobile | `npm run typecheck` / `npm run lint` | Type-check / lint the app |

## Environment variables

Real values live only in git-ignored `.env` files locally, and in the Render dashboard when hosted. The committed templates contain placeholders only.

**`backend/.env`** (template: [`backend/.env.example`](backend/.env.example))

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection string. The database name defaults to `campusflow` if the URI has none |
| `JWT_SECRET` | Yes | Random string of at least 32 characters used to sign tokens. The API refuses to start without it (only `npm run dev:memory` and the tests generate a temporary one) |
| `JWT_EXPIRES_IN` | No | Token lifetime, default `7d` |
| `PORT` | No | Default `5000`. Render sets it automatically |
| `NODE_ENV` | No | `development` or `production` |
| `CORS_ORIGIN` | No | Allowed browser origins, comma-separated. `*` works in development only; production ignores it. The mobile app needs none |
| `STUDENT_EMAIL_DOMAINS` | No | Email domains allowed to sign up as students, comma-separated. Default `student.northbridge.edu` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | For hosted use | Image storage. Without them, images are saved to `backend/uploads` (development only) |
| `PUBLIC_BASE_URL` | No | Base URL for locally stored images |
| `DNS_SERVERS` | No | Comma-separated DNS servers for the `mongodb+srv` lookup, if your network's DNS refuses it |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | For scripts | Used by `create-admin` and `seed` |
| `SEED_STUDENT_PASSWORD` | For `seed` | Password given to the sample student accounts |

Generate a JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**`mobile/.env`** (optional; template: [`mobile/.env.example`](mobile/.env.example))

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_API_URL` | The hosted API, e.g. `https://<your-service>.onrender.com`. Required for production builds |
| `EXPO_PUBLIC_USE_PRODUCTION_API` | `true` makes a development build use the hosted API |
| `EXPO_PUBLIC_DEV_API_URL` | Overrides the automatically detected development API address |

Everything named `EXPO_PUBLIC_*` is compiled into the app and readable by anyone who has it, so only public URLs belong there, never keys or passwords. A full walkthrough is in [docs/ENVIRONMENT_SETUP.md](docs/ENVIRONMENT_SETUP.md).

## Database

MongoDB holds eight collections: `users`, `facilities`, `reservations`, `staff`, `payments`, `complaints`, `visitors` and `news` (news posts and events share one collection). The schema and relationships are documented in [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md).

To use MongoDB Atlas:

1. Create a cluster and a database user, and allow your IP address under **Network Access** (`0.0.0.0/0` for Render, which has no fixed IP on the free plan).
2. Copy the connection string from **Connect → Drivers**, replace `<db_password>` and paste it into `MONGODB_URI`. Special characters in the password, such as `@`, must be URL-encoded (`@` becomes `%40`).
3. Run `npm run create-admin`, then optionally `npm run populate`.

The startup log shows only the database host and name, never the credentials. If the connection fails, the error explains the most likely cause: authentication, network access, DNS or a malformed string.

## Image storage (Cloudinary)

Facility photos, staff photos, avatars, complaint attachments and news covers are uploaded as `multipart/form-data`. Multer keeps the file in memory (5 MB limit, JPEG / PNG / WEBP / HEIC only) and the API streams it to Cloudinary, then stores the URL and public ID on the record. Replacing or deleting a record removes its old image.

Set the three `CLOUDINARY_*` variables to enable it. The API secret stays on the server and is never sent to the app. Without Cloudinary, images are written to `backend/uploads`. That is fine locally, but on Render the disk is wiped on every deploy.

## API overview

Base URL: `/api`. Authentication uses `Authorization: Bearer <token>` from `/auth/login` or `/auth/register`.

| Area | Endpoints | Access |
|---|---|---|
| Health | `GET /health` | Public |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET/PATCH /auth/me`, `PATCH /auth/password` | Register and login are public and rate-limited |
| Facilities | `GET /facilities`, `GET /facilities/:id`, `GET /facilities/:id/availability`, `POST`, `PUT /:id`, `DELETE /:id` | Read: signed in. Write: admin |
| Reservations | `GET`, `GET /:id`, `POST`, `PUT /:id`, `PATCH /:id/cancel`, `PATCH /:id/status`, `DELETE /:id` | Students see their own; status changes and delete are admin only |
| Staff | `GET /staff`, `GET /staff/departments`, `GET /staff/:id`, `POST`, `PUT /:id`, `DELETE /:id` | Read: signed in. Write: admin |
| Payments | `GET`, `GET /summary`, `GET /:id`, `POST /:id/pay`, `POST`, `PUT /:id`, `DELETE /:id` | Students see and pay their own; records are admin only |
| Complaints | `GET`, `GET /:id`, `POST`, `PUT /:id`, `PATCH /:id/manage`, `DELETE /:id` | Students manage their own; `manage` is admin only |
| Visitors | `GET`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id`, `GET /pass/:code`, `PATCH /:id/review`, `/check-in`, `/check-out` | Students manage their own; gate actions are admin only |
| News & events | `GET /news`, `GET /news/:id`, `POST`, `PUT /:id`, `DELETE /:id` | Read: signed in (students see published posts only). Write: admin |
| Dashboards | `GET /dashboard/student`, `GET /dashboard/admin` | By role |
| Users | `GET /users`, `PATCH /users/:id/status` | Admin |

That's 56 endpoints plus the health check. Request and response examples for each one are in [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

## Testing

```bash
cd backend
npm test             # API tests against a temporary in-memory MongoDB
npm run typecheck
npm run build

cd ../mobile
npm run typecheck
npm run lint
npx expo-doctor      # checks the Expo project and dependency versions
```

The API tests cover authentication, role checks and each module's business rules: booking conflicts, opening hours and capacity, billing and refunds, the complaint workflow, visitor check-in, and news visibility. They never touch your real database. Results and manual checks are recorded in [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md).

## Deployment

The API is set up for **Render** using [`render.yaml`](render.yaml): Node 22, `backend` as the root directory, build with `npm ci --include=dev && npm run build`, start with `npm start`, health check at `/api/health`, and a generated `JWT_SECRET`. `MONGODB_URI` and the Cloudinary keys are entered in the Render dashboard.

**Status:** the API has been run and tested locally against MongoDB Atlas and Cloudinary. It has **not** yet been deployed to Render, and no production mobile build has been made. The steps, and what an Android release still needs, are in [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md).

## Screenshots

The app uses the Northbridge University identity throughout: Midnight Navy, Scholarly Gold and Heritage Crimson, with the official crest. The design tokens are in [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).

| Welcome | Onboarding | Sign in | Sign up |
|---|---|---|---|
| ![Welcome](docs/screenshots/welcome.png) | ![Onboarding](docs/screenshots/onboarding.png) | ![Sign in](docs/screenshots/login.png) | ![Sign up](docs/screenshots/register.png) |

| Facility | Payments | Maintenance request | Admin home |
|---|---|---|---|
| ![Facility](docs/screenshots/facility-detail.png) | ![Payments](docs/screenshots/payments.png) | ![Maintenance request](docs/screenshots/request-detail.png) | ![Admin home](docs/screenshots/admin-dashboard.png) |

| Desktop sign-in | Desktop home | Desktop admin console |
|---|---|---|
| ![Desktop sign-in](docs/screenshots/desktop-login.png) | ![Desktop home](docs/screenshots/desktop-home.png) | ![Desktop admin console](docs/screenshots/desktop-admin.png) |

Screenshots are from the web build at phone size (390×844) and desktop size (1440×900), using the fictional sample data (`npm run dev:memory`).

## Security

- **Passwords** are hashed with bcrypt (12 rounds) and never returned by the API.
- **Tokens:** JWTs are signed with HS256 and expire after 7 days by default. Each token carries the account's token version; signing out or changing the password raises it, which immediately invalidates every earlier token for that account. On phones tokens are stored in the device keychain or keystore (expo-secure-store).
- **Access control:** admin-only routes are enforced on the server, and students can only read or change their own records. Admin accounts can't be created through the API.
- **Validation:** every request body is checked with Zod, and search input is escaped before being used in regular expressions.
- **Uploads:** 5 MB maximum, image types only, at most 4 files per request. Locally stored files get their extension from the validated image type, and `/uploads` serves image files only, with `nosniff` and a sandboxing content-security policy.
- **Rate limiting:** sign-in and registration are rate-limited. Helmet sets security headers (including HSTS).
- **Sign-up:** only university email domains can register. Sign-up and sign-in never reveal whether an email or student ID is already in use, and an unknown email takes as long to reject as a wrong password.
- **Transport:** in production the API refuses plain-HTTP requests, and production app builds only accept an `https://` API address. CORS allows only the listed web origins (never `*` in production).
- **Privacy:** students never receive administrators' account IDs; staff references are reduced to a display name.
- **Tokens:** phones keep the sign-in token in the encrypted keychain/keystore; the web preview keeps it in `sessionStorage`, so it is cleared when the tab closes.
- **Errors:** responses never include stack traces or internal details in production. Logs strip connection strings and known secret values.
- **Secrets:** they stay in git-ignored `.env` files or the hosting dashboard, and the committed `.env.example` files contain placeholders only.

See [Known limitations](#known-limitations-and-future-work) for what isn't covered yet.

## Known limitations and future work

- **No publicly hosted backend:** the API runs locally (or against your own Atlas cluster). It is ready for Render but has not been deployed, so the app needs a computer running the API on the same network.
- **Booking race condition:** the overlap check and the insert are separate operations, so two identical requests at the same instant could both be accepted. Admin approval re-checks for conflicts. A transaction or slot lock would close the gap.
- **Signing out ends every session of the account:** the token version is per account, so signing out on one device also signs out the others.
- **Time zones:** dates and times are campus-local, and "today" follows the server clock. When hosting, set `TZ` to the campus time zone.
- **No scheduled jobs:** "Overdue" payments and "Completed" bookings are updated when lists are read, not on a schedule.
- **No password reset by email:** the app directs students to the IT service desk.
- **No push or email notifications.**
- **App icon and splash artwork** are still Expo's defaults.

Possible next steps: push notifications, QR-code visitor passes, a booking transaction lock, per-device sessions, pagination for large lists, offline caching and dark mode.

## Documentation

| Document | Contents |
|---|---|
| [Project status](docs/PROJECT_STATUS.md) | What is done, what is verified, what is outstanding |
| [Architecture](docs/PROJECT_ARCHITECTURE.md) | System diagram, request flow, folder structure |
| [Database schema](docs/DATABASE_SCHEMA.md) | Collections, fields and relationships |
| [API documentation](docs/API_DOCUMENTATION.md) | Every endpoint, with examples |
| [Design system](docs/DESIGN_SYSTEM.md) | Colours, typography, components, accessibility |
| [Environment setup](docs/ENVIRONMENT_SETUP.md) | Every variable and where to set it |
| [Deployment guide](docs/DEPLOYMENT_GUIDE.md) | Atlas, Cloudinary, Render and Android build steps |
| [GitHub setup](docs/GITHUB_SETUP.md) | Repository checks before pushing, and what to do if a secret leaks |
| [Testing report](docs/TESTING_REPORT.md) | What was tested, how, and the results |

## Credits

Photos in the sample data are from [Unsplash](https://unsplash.com) and used under the Unsplash License. Icons are Ionicons (via `@expo/vector-icons`), and the typeface is Poppins (Google Fonts, SIL Open Font License).

## License

Released under the [MIT License](LICENSE).
