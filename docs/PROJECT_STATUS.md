# Project Status

_Last updated: 26 Nov 2026_

## ✅ Completed

**Backend (Node.js + Express 5 + MongoDB)**
- Layered structure: config, models, validation, middleware, controllers, services, routes, utils, scripts
- JWT authentication, bcrypt hashing, protected routes, role-based authorisation, ownership checks
- Admin accounts only via `npm run create-admin` or the seed script (no public admin sign-up)
- All six required modules, plus News & Events, with full CRUD and business rules:
  - Facilities (with image upload)
  - Reservations (conflict detection, opening hours, capacity, status workflow, auto-complete of past bookings)
  - Staff (with photo upload)
  - Payments (simulated: summaries, overdue detection, auto-billing for paid facility bookings, refunds on cancellation)
  - Complaints and maintenance (photos, staff assignment, status history)
  - Visitors (approval, pass codes, gate lookup, check-in and check-out)
  - **News & Events** (Module 7): news posts and dated events with a cover photo, drafts, upcoming or past filters, admin publishing
- Student and admin dashboards; student account activation and deactivation
- Central error handling with consistent JSON and HTTP status codes; Zod validation with per-field errors
- Image storage through Cloudinary, with a local-disk fallback for development
- Security: Helmet, CORS, rate-limited auth, regex-escaped search, size limits
- Sample data for Northbridge University; in-memory dev server; production build; Render blueprint
- 40 automated API tests (all passing)

**Mobile (React Native + Expo SDK 58 + TypeScript)**
- Branded design system (Poppins, blue and white palette with a lime highlight, pill buttons and toggles, cards, chips, timeline, blue pill tab bar)
- Splash, first-launch onboarding carousel (3 slides, Next / Skip), welcome, login (Student / Administrator toggle, "Remember me", forgot-password help), registration with validation and a password-strength meter
- Responsive web layout: split sign-in screens, sidebar navigation and width-limited content on tablets and desktop browsers; facility grid (2–3 columns)
- Home: category "story" tiles, quick actions, summary cards, upcoming-bookings timeline with day labels; bookings calendar with a large date header; profile stats strip
- Student: home dashboard, facility browsing and detail, booking with live availability, bookings calendar and list, reservation detail (edit and cancel), services hub, payments (simulated checkout), requests (with photos), visitors (pass), staff directory, profile, edit profile (avatar), change password
- Admin: dashboard (stats and 7-day chart), facility management (with photos), reservation queue (approve and reject with notes), staff management (with photos), payment records (with summaries), complaint management (assign, status, respond), visitor desk (approve, pass lookup, check-in and check-out), student accounts
- Loading, empty, error and success states on every screen; branded toasts and confirmation dialogs
- Persistent sessions (SecureStore); automatic sign-out on an expired token
- Type check, ESLint and expo-doctor all clean

**Deployment readiness (verified locally, not yet deployed)**
- MongoDB Atlas connection via `MONGODB_URI`, with a 15 s timeout, connection-event logs and hints for common Atlas errors
- Credentials are never logged: connection strings are redacted, startup logs show host and database name only, and production errors carry no stack traces
- Cloudinary upload service (official SDK, Multer memory storage, no temp files). A failed upload returns a clean `502 Image upload failed` and logs a redacted reason
- Production config checks: refuses to start without `MONGODB_URI` or `JWT_SECRET`; warns when Cloudinary is missing
- `PORT` from the environment, `trust proxy` for Render, CORS from `CORS_ORIGIN`, `/api/health`, and a `SIGTERM` handler for graceful shutdown
- `render.yaml` blueprint (Node 22, root `backend`, health check, generated `JWT_SECRET`, secrets as `sync: false`)
- The seed script requires `SEED_STUDENT_PASSWORD`, so a real database never gets the public dev password
- Mobile: separate development and production API URLs (`EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_USE_PRODUCTION_API`, `EXPO_PUBLIC_DEV_API_URL`); production never falls back to localhost; Profile shows the active server
- `.env` files are git-ignored, with commented `.env.example` templates for backend and mobile

**Documentation:** README, architecture, database schema, API reference, design system, **environment setup**, deployment guide, **GitHub setup**, testing report (this folder).

## ⏳ Outstanding (needs you: accounts and secrets stay on your side)

| # | Task | Status | How |
|---|---|---|---|
| 1 | Push code to GitHub | see [GITHUB_SETUP.md](GITHUB_SETUP.md) | Remote `origin` → `TehanWijeratne/northbridge-university-campusflow`, branch `main` |
| 2 | Create the Atlas cluster, user and network access | ⏳ you | [ENVIRONMENT_SETUP.md §1](ENVIRONMENT_SETUP.md) |
| 3 | Enter `MONGODB_URI`, `JWT_SECRET` and the Cloudinary keys in `backend/.env` and test locally | ⏳ you | `npm run dev` → `/api/health` shows `connected` and `cloudinary` |
| 4 | Create the Render service and enter the same secrets in the Render dashboard | ⏳ you | [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) steps 1–3 |
| 5 | Verify the live `/api/health` | ⏳ after step 4 | **Not deployed yet.** Nothing has been verified online |
| 6 | Create the admin or seed Atlas | ⏳ you | `npm run create-admin` or `npm run seed -- --yes` |
| 7 | Put the Render URL in `mobile/.env` and test on a real phone with Expo Go | ⏳ you | DEPLOYMENT_GUIDE step 5 |
| 8 | App icon and native splash artwork | open | `mobile/assets/*` are still Expo template images |

## 🐞 Known issues and limitations

- **Booking race condition:** the overlap check and the insert are two separate operations. Two students submitting the same free slot at the same instant could both succeed. Admin approval re-checks against *approved* bookings, which limits the impact. A full fix would use a MongoDB transaction or a slot-lock collection.
- **Time zones:** booking dates and times are stored as campus-local strings, and "today" and "past" are judged by the server clock. Render runs in UTC; set a `TZ` environment variable (e.g. `Asia/Colombo` or `Europe/London`) in Render to match the campus.
- **Status automation is lazy:** "Overdue" payments and "Completed" reservations are updated when those lists are read, not by a scheduled job.
- **Logout is client-side:** JWTs stay valid until they expire (7 days by default). There is no server-side token revocation list.
- **No push or email notifications:** students see status changes when they open the app.
- **Local-disk uploads** (development fallback) are lost when the server redeploys. Use Cloudinary when hosting; the server warns at startup if it isn't configured.
- **Free Render plan** sleeps after about 15 minutes idle, so the first request then takes 30–60 s.
- **Not yet verified online:** Atlas, Cloudinary uploads and Render have only been tested with local stand-ins (in-memory MongoDB, local disk). Graceful `SIGTERM` shutdown can't be tested on Windows.
- **Seed image URLs** point to Unsplash and need internet access.
- **Web preview** is supported for convenience; the primary targets are iOS and Android.

## 💡 Possible next steps

Push notifications (Expo Notifications), QR code passes, a recurring job for overdue and completed statuses, a transaction-based booking lock, pagination on large lists, an offline cache, and dark mode.
