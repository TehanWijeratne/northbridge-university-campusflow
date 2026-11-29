# Project Status

_Last updated: 27 November 2026_

## Summary

All seven modules are implemented in the API and the mobile app, for both the student and administrator roles. The API has been run locally against MongoDB Atlas with Cloudinary image storage. Nothing has been deployed to a public server yet, and no production mobile build exists.

## Implemented

**API (Node.js, Express 5, MongoDB)**

- Layered structure: config, models, validation, middleware, controllers, services, routes.
- JWT authentication (HS256), bcrypt password hashing, role-based authorisation and ownership checks on every protected route. Admin accounts can only be created with `npm run create-admin`.
- Modules:
  - **Facilities**, with photos
  - **Reservations**: conflict detection, opening hours, capacity, status workflow, automatic completion of past bookings
  - **Staff**, with photos
  - **Simulated payments**: summaries, overdue detection, automatic billing for paid facility bookings, refunds on cancellation
  - **Maintenance & complaints**: photos, staff assignment, status history
  - **Visitors**: approval, pass codes, gate lookup, check-in and check-out
  - **News & events**: drafts, upcoming and past events
- Student and admin dashboards, and activation or deactivation of student accounts.
- Consistent JSON errors with per-field messages from Zod. No internal details or stack traces in production.
- Cloudinary image storage (memory upload, no temp files), with a local-disk fallback for development.
- Helmet (with HSTS), HTTPS enforced in production, CORS limited to listed origins, rate-limited sign-in and registration, university-email-only sign-up without account enumeration, admin IDs hidden from students, escaped search input, request size limits.
- Startup checks: the API refuses to start without a `JWT_SECRET` of at least 32 characters (outside tests), and production also requires `MONGODB_URI`. Connection strings and secrets are redacted from logs.
- Scripts:
  - `create-admin`: create the administrator or reset its password
  - `populate`: adds sample content, idempotent, never deletes
  - `seed`: a destructive reset; needs `--yes` and passwords from `.env`
  - `dev:memory`: in-memory database with sample data

**Mobile app (React Native, Expo SDK 58)**

- Onboarding, welcome, sign-in and registration with validation and a password-strength meter.
- **Student screens:**
  - home with a "Next up" card
  - facility browsing and detail, booking with live availability
  - bookings calendar and list, payments with simulated checkout
  - maintenance and complaint requests with photos, visitor passes, staff directory
  - news and events, profile and password change
- **Admin screens:**
  - home with "Needs your approval" and inline Approve / Reject
  - management screens for facilities, reservations, staff, payments, requests and news
  - visitor desk with pass lookup and check-in / check-out
  - student accounts
- Loading, empty, error and success states throughout. Toasts and confirmation dialogs work the same on iOS, Android and web.
- Shared filter sheet, one add-button style, and status colours that meet WCAG AA contrast.
- Responsive layout: bottom tabs on phones, sidebar on tablets and desktop browsers.
- Sessions stored in the device keychain or keystore, with automatic sign-out when a token expires.
- Separate development and production API settings. A production build never falls back to `localhost`.

## Verified

| What | How | Result |
|---|---|---|
| API test suite | `npm test` (Vitest + Supertest, in-memory MongoDB) | 52 / 52 passed |
| API type check and build | `npm run typecheck`, `npm run build` | Pass |
| MongoDB Atlas | API started locally against Atlas; `/api/health` | Connected |
| Cloudinary | Upload and delete of a test image; 26 sample images uploaded and loading | Pass |
| End-to-end against Atlas | Scripted API flow: sign-in, facilities, booking request, overlap / past / capacity rejection, admin approve and reject, role checks, events, news | 37 / 37 checks passed |
| Mobile static checks | `tsc --noEmit`, ESLint, `expo-doctor` | Pass (0 errors, 20 / 20 doctor checks) |
| Mobile bundle | `expo export --platform android` | Bundles |
| Mobile screens | Web build at 390×844 and 1440×900 | Rendered and reviewed |

## Not verified yet

- **Render deployment:** the service hasn't been created, so the live health check, cold starts and graceful `SIGTERM` shutdown are untested online.
- **A real device:** the app hasn't been tested on a phone through Expo Go against this setup. Screens were reviewed in the web build, which uses the same components.
- **Production builds:** no Android or iOS production build has been made. See the deployment guide for what that needs.

## Outstanding before a public release

| Task | Notes |
|---|---|
| Remove or keep test data in Atlas | See [Test data](#test-data-in-the-connected-database) below |
| Deploy the API to Render | [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) |
| App icon and splash artwork | `mobile/assets` still contains Expo's default images |
| Android release build | Needs EAS configuration, signing, and the hosted API URL; see the deployment guide |

## Test data in the connected database

Sample facilities, events and news were added with `npm run populate`. Testing the booking flow against Atlas also created:

- a student account named **CampusFlow Demo Student** (`demo.student@student.northbridge.edu`)
- two reservations: an approved Computer Laboratory A booking and a rejected Boardroom 01 booking

Their purpose fields start with "Demo:". They are kept for demonstrations; remove them before inviting real users.

## Known limitations

- **Booking race condition:** the overlap check and the insert are separate operations, so two identical requests at the same instant could both be accepted. Admin approval re-checks for conflicts. A transaction or slot lock would close the gap.
- **Time zones:** dates and times are campus-local strings, and "today" follows the server clock. Set `TZ` on the host.
- **Lazy status updates:** "Overdue" payments and "Completed" reservations are updated when lists are read, not on a schedule.
- **Account-wide sign-out:** signing out or changing the password invalidates every token of the account, so it also signs out the user's other devices.
- **No notifications:** there are no push or email notifications.
- **No self-service password reset.**
- **Free Render plan:** it sleeps when idle, so the first request after a pause can take 30–60 seconds.
- **Ageing sample events:** their dates are set relative to the day `populate` runs, so they move to "past" over time.
