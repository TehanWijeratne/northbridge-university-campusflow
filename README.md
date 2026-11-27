# CampusFlow by Northbridge University

**Northbridge University Campus Management System** — a full-stack mobile app that puts campus services for students and administrators in one place.

> Northbridge University is a **fictional** university. All people, buildings and records in the sample data are invented. Payments are **simulated**: no real money is processed.

| Onboarding | Sign in | Student home | Admin dashboard |
|---|---|---|---|
| ![](docs/screenshots/onboarding.png) | ![](docs/screenshots/login.png) | ![](docs/screenshots/student-home.png) | ![](docs/screenshots/admin-dashboard.png) |

On a desktop browser the same app switches to a split sign-in screen and a sidebar layout:

| Desktop sign-in | Desktop student home |
|---|---|
| ![](docs/screenshots/desktop-login.png) | ![](docs/screenshots/desktop-home.png) |

## Features

| Module | Students | Administrators |
|---|---|---|
| **Authentication** | First-launch onboarding, register (with password-strength meter), login with "Remember me", logout, edit profile and photo, change password | Login (accounts created by script only), same profile tools |
| **1. Facilities** | Browse, search and filter by category or availability; see booked slots per day | Create, edit and delete facilities, with photo upload, opening hours, capacity, hourly rate and availability |
| **2. Reservations** | Pick a day and time slot (conflicts are visible up front), request, edit while pending, cancel, see history | Approve, reject (with reason), mark completed, delete; calendar and queue views |
| **3. Staff** | Read-only staff directory with search and department filter | Full CRUD with profile photos; search and department filter |
| **4. Payments** *(simulated)* | Payment history, outstanding balance, simulated "pay now" | Create, edit and delete records; summaries by status and type; auto-billing when a paid facility booking is approved |
| **5. Maintenance & complaints** | Submit with up to 3 photos, track status timeline, edit or withdraw while unreviewed | Filter queue, assign to staff, change status and priority, respond (every change is logged in the history) |
| **6. Visitors** | Register visitors (to self, a staff member or a department), get a pass code | Approve or reject, look up by pass code, check in and check out at the gate, register pre-approved visitors |
| **7. News & Events** | News and Events tabs on Home, full feed with search, upcoming or past events, event details | Publish, edit, unpublish (draft) and delete posts and events, with a cover photo (Cloudinary) |
| **Dashboards** | Personal home: upcoming bookings timeline, payments due, open requests | Campus overview: fees, pending approvals, 7-day booking chart, latest requests |

## Tech stack

- **Mobile:** React Native 0.88 + Expo SDK 58, TypeScript, Expo Router (built on React Navigation), Axios, expo-secure-store, expo-image-picker
- **Backend:** Node.js, Express 5, TypeScript, Mongoose 9, Zod 4, JWT, bcryptjs, Multer 2, Cloudinary, Helmet, express-rate-limit
- **Database:** MongoDB Atlas (an in-memory MongoDB for local development and tests)
- **Hosting:** Render (blueprint in [`render.yaml`](render.yaml)) or Railway

## Repository layout

```
backend/   Express REST API (src/config, controllers, models, routes, middleware, services, utils, validation)
mobile/    Expo React Native app (src/app = screens/routes, src/components, src/screens, src/api …)
docs/      Project documentation + screenshots
render.yaml  One-click Render deployment for the API
```

## Quick start (local, no cloud accounts needed)

Requirements: Node.js 20 or later, and the **Expo Go** app on your phone (or an Android or iOS emulator).

```bash
# 1. API with a throwaway in-memory database pre-loaded with Northbridge sample data
cd backend
npm install
npm run dev:memory          # -> http://localhost:5000

# 2. Mobile app (in a second terminal)
cd mobile
npm install
npx expo start              # scan the QR code with Expo Go (same Wi-Fi as your computer)
```

In development the app connects automatically to port 5000 on the computer running Expo. Demo accounts for this **local in-memory mode only** (they're throwaway sample data, not real credentials; a real database seeded with `npm run seed` uses the passwords you choose):

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@northbridge.edu` | `Admin@12345` (in-memory mode only) |
| Student | `peter.jackson@student.northbridge.edu` | `Student@123` |

Other students: `aisha.rahman@…`, `lucas.moreau@…`, `meilin.tan@…`, `jordan.ellis@…` (all `@student.northbridge.edu`, password `Student@123`).

### Using MongoDB Atlas instead

```bash
cd backend
cp .env.example .env        # then fill in the values: see docs/ENVIRONMENT_SETUP.md
npm run populate            # SAFE: adds 10 facilities, 8 upcoming events and 8 news articles
                            # (images copied to Cloudinary); skips anything already there, deletes nothing.
                            # Add --dry-run to preview. Event dates are set relative to the day you run it.
npm run seed -- --yes       # WARNING: wipes CampusFlow collections, then loads sample data
                            # (demo students get SEED_STUDENT_PASSWORD, not Student@123)
npm run dev
```

To create an administrator without loading sample data, run `npm run create-admin` (it reads `ADMIN_EMAIL` and `ADMIN_PASSWORD`). Admin accounts **cannot** be created through the public API.

## Scripts

| Where | Command | What it does |
|---|---|---|
| backend | `npm run dev` | API with auto-reload, using `MONGODB_URI` |
| backend | `npm run dev:memory` | API + in-memory MongoDB + sample data |
| backend | `npm test` | 40 automated API tests (Vitest + Supertest + in-memory MongoDB) |
| backend | `npm run build` / `npm start` | Compile to `dist/` / run the compiled server |
| backend | `npm run seed -- --yes` | Reset the database and load sample data |
| backend | `npm run create-admin` | Create or reset an admin account |
| mobile | `npx expo start` | Start the Expo dev server |
| mobile | `npm run typecheck` / `npx eslint src` | Type-check / lint |

## Documentation

- [Project status](docs/PROJECT_STATUS.md): what's done, what's left, known issues
- [Architecture](docs/PROJECT_ARCHITECTURE.md): system diagram, request flow, folder structure
- [Database schema](docs/DATABASE_SCHEMA.md): collections, fields, relationships (ER diagram)
- [API documentation](docs/API_DOCUMENTATION.md): every endpoint, with request and response examples
- [Design system](docs/DESIGN_SYSTEM.md): colours, typography, components
- [Environment setup](docs/ENVIRONMENT_SETUP.md): every environment variable and exactly where to enter it (local `.env` files, Render)
- [Deployment guide](docs/DEPLOYMENT_GUIDE.md): MongoDB Atlas, Cloudinary, Render, pointing the app at the live API
- [GitHub setup](docs/GITHUB_SETUP.md): repository connection, pre-push security checks, what to do if a secret leaks
- [Testing report](docs/TESTING_REPORT.md): what was tested and the actual results

## Credits

Facility and campus photos are from [Unsplash](https://unsplash.com) (Unsplash License) and are hot-linked from the sample data. The visual direction is based on the reference designs provided for this project.
