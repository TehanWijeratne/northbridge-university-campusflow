# Testing Report

This report lists only tests that were actually run, with their actual results. Anything **not** tested is listed at the end.

## Latest verification: 30 November 2026 (release clean-up)

Environment: Windows 11, Node.js 24.14, Expo SDK 58.

| Check | Method | Result |
|---|---|---|
| Installed dependencies | `npm ls --depth=0` (backend and mobile) | Pass: no missing or invalid packages |
| API tests | `npm test` (Vitest + Supertest, in-memory MongoDB) | Pass: **52 / 52** |
| API type check and build | `npm run typecheck`, `npm run build` | Pass |
| Unused code | `tsc --noUnusedLocals --noUnusedParameters` (backend), `tsc --noUnusedLocals` (mobile) | Pass after removing two unused exports |
| Mobile static checks | `npm run typecheck`, `npm run lint`, `npx expo-doctor` | Pass: 0 errors, 0 lint findings, 20 / 20 doctor checks |
| Mobile production bundles | `expo export --platform android` and `--platform web` | Pass |
| Live API smoke test | `npm run dev:memory`: health; student and admin sign-in; wrong password (401); no token (401); student blocked from `/users` (403); all seven module lists for both roles (200); sign-up with a non-university email refused (400), university email accepted (201) | Pass |
| Sample-data script | `npm run populate -- --dry-run` against Atlas (read-only) | Pass: all 26 sample items already present, nothing changed |
| Atlas and Cloudinary | `/api/health` of the local API using the project's `.env` | `database: connected`, `storage: cloudinary` |
| Physical phone | Expo Go on Android, by the project owner | Works |
| Dependency audit | `npm audit --omit=dev` | Backend: 0 vulnerabilities. Mobile: 3 moderate, all `minimatch` inside Expo's build tooling (`@expo/fingerprint`), not shipped in the app; npm's only fix is a breaking Expo change |

Not run: an Android or iOS production build (EAS), and anything on Render (not deployed). No Cloudinary upload was made in this run; the upload path was last verified on 27 November.

## Previous verification: 27 November 2026

Environment: Windows 11, Node.js 24.14, Expo SDK 58. Atlas and Cloudinary are the project's real (development) accounts.

| Check | Method | Result |
|---|---|---|
| API tests | `npm test` (Vitest + Supertest, in-memory MongoDB) | Pass: **40 / 40** |
| API type check and build | `npm run typecheck`, `npm run build` | Pass |
| Atlas connection and Cloudinary | Compiled API (`node dist/server.js`, `NODE_ENV=production`) against Atlas; `/api/health` | Pass: `database: connected`, `storage: cloudinary` |
| Cloudinary upload | Test image uploaded through the API's storage service, then deleted | Pass |
| Booking flow against Atlas | Scripted API flow: student registration, facility list and detail, booking request (Pending), overlapping / past / over-capacity requests refused, history with status, admin approve and reject with a reason, events and news lists and detail, role checks | Pass: **37 / 37** |
| Security checks against Atlas (read-only) | Generic message for a wrong password; unsigned and wrongly signed tokens refused; students blocked (403) from six admin endpoints; students see only their own reservations; no password hashes in user lists; production errors carry no stack trace | Pass: **21 / 21** |
| Mobile static checks | `tsc --noEmit`, `expo lint`, `expo-doctor` | Pass: 0 errors, 0 lint findings, 20 / 20 doctor checks |
| Mobile bundle | `expo export --platform android` | Pass |
| Mobile screens | Web build at 390×844 and 1440×900, both roles, sample data and Atlas data | Rendered; reviewed by eye |
| Dependency audit | `npm audit --omit=dev` | Backend: 0 vulnerabilities. Mobile: 3 moderate, all `minimatch` inside Expo's build tooling (`@expo/fingerprint`), not shipped in the app; npm's only fix downgrades Expo to SDK 52 |

Not run: a physical phone with Expo Go, an Android or iOS production build, and anything on Render (not deployed).

## Earlier run: 26 November 2026

Environment: Windows 11, Node.js 24.14, Expo SDK 58, in-memory MongoDB 8.2 (mongodb-memory-server). The sections below are from this run.

## Summary

| Layer | Method | Result |
|---|---|---|
| Backend API | 52 automated tests (Vitest + Supertest + in-memory MongoDB): `npm test` | Pass: **52 / 52 passed** |
| Production start | `npm run build`, then `node dist/server.js` with `NODE_ENV=production` against a local MongoDB (see section 4) | Pass: starts; health, auth, rate limit, CORS and seeding checks passed |
| Backend API | Manual smoke test with `curl` against `npm run dev:memory` | Pass: all checks behaved as expected |
| Backend build | `npm run build` (tsc), then load `dist/app.js` | Pass: compiles and loads |
| Mobile static checks | `tsc --noEmit`, ESLint (`eslint-config-expo`, including React Compiler hook rules), `expo-doctor` | Pass: 0 type errors, 0 lint findings, 20/20 doctor checks |
| Mobile bundle | `expo export --platform web` | Pass: all 40+ routes bundle |
| Mobile UI (web build) | Screenshots of 35 screens in headless Microsoft Edge at 390×844 (phone), plus 10 key screens at 1440×900 (desktop), both roles, against the live dev API | Pass: every screen rendered, 0 page or console errors (after the fixes below) |
| Mobile UI end-to-end (web build) | Scripted user flows in headless Edge (typing, tapping, confirm dialogs, file picker) | Pass: **26 / 26** automated checks on fresh sample data (details below) |

## 1. Backend automated tests (`backend/tests/api.test.mts`)

Run: `cd backend && npm test` → `Test Files 1 passed · Tests 52 passed`.

| Area | What is verified |
|---|---|
| Authentication | Register returns a JWT and a hashed password that is never returned; `role: admin` in the body is ignored (always student); duplicate email → 409; per-field validation errors → 400; wrong password → 401; no or garbage token → 401; `/auth/me` works with a token; students get 403 on admin routes; profile update with avatar upload; change password (wrong current → 400, new password works for login) |
| Facilities | List / search / category / availability filters; admin create with **multipart image upload** (amenities parsed, code uppercased); non-image upload rejected (400); closing before opening rejected; update and delete; delete blocked (409) when upcoming bookings exist |
| Reservations | Create (Pending); **overlap → 409, back-to-back allowed**; past date, outside opening hours, over capacity, end before start, unavailable facility → 400; students only see their own (other student's id → 404); owner edits a pending booking; approval of a paid facility **auto-creates a $30 payment** (2 h × $15) and cancelling removes it; invalid transitions → 400; student cannot approve (403); availability endpoint excludes rejected bookings |
| Staff | Department filter, search, `fullName` virtual, department counts; admin CRUD with photo upload; duplicate email → 409 |
| Payments | Students see only their payments and summary; admin creates a record; another student cannot pay it (404); owner's simulated payment → Paid + `paidAt`; paying twice → 400; refund; delete; invalid input → 400 |
| Complaints | Submit with **2 photo attachments** (ticket `MNT-…`); admin assigns staff, sets status and response → history `[Submitted, In Progress]`; student cannot edit or withdraw once in progress; resolve sets `resolvedAt`; validation, ownership and role checks |
| Visitors | Host validation (Staff host without staff → 400); student registration → Pending with `VIS-` pass; check-in before approval → 400; approve → pass lookup → check-in → check-out; admin registration is pre-approved; student cannot review (403) |
| News & Events | Published news newest first; upcoming events sorted by date and never in the past; admin creates an event **with an image upload**; students get 403 on create; events without a date → 400 (`eventDate` error); end before start → 400; news posts drop event fields; drafts are hidden from students (404) until published; update and delete |
| Security | Log redaction removes MongoDB credentials and secret env values (`redact()`); `/api/health` contains no configuration values |
| Dashboards & errors | Admin and student dashboards return data, 7-day series has 7 entries; unknown route → 404; malformed ObjectId → 400 |

## 2. Manual API smoke test (curl, dev server)

| Check | Result |
|---|---|
| `GET /api/health` | `{"status":"ok","database":"connected","storage":"local-disk"}` |
| Wrong password | `401 Incorrect email or password` |
| No token on `/facilities` | `401` |
| Student → `/dashboard/admin` | `403` |
| Search `lab` | returns labs (and facilities with "lab" in their description) |
| Overlapping booking (15:00–17:00 vs existing 14:00–16:00) | `409 "…already booked 14:00-16:00 on that day…"` |
| Adjacent booking 16:00–17:00 | `201 Pending` |
| Invalid registration | `400` with 4 field errors |
| Multipart facility + JPEG | `201`, image served from `/uploads/…` |
| Multipart facility + JSON file as image | `400 Only JPEG, PNG, WEBP or HEIC images are allowed` |

## 3. Mobile UI end-to-end (headless Edge, web build)

Script: `flow.js` (kept outside the repo). It drives the real UI against the running API.

| # | Flow / check | Result |
|---|---|---|
| 1–4 | First launch shows onboarding → Next shows slide 2 → Skip lands on welcome → onboarding not shown again after reload | Pass |
| 5 | Login with empty form shows field errors | Pass: |
| 6 | Wrong password shows the server error banner | Pass: |
| 7 | Correct login → student home ("Welcome back, Peter") | Pass: |
| 8 | Facility search filters the list | Pass: |
| 9 | Facility detail opens, "Book this facility" | Pass: |
| 10 | Booking: cost summary for a paid facility ($15) | Pass: |
| 11 | Booking: purpose is required | Pass: |
| 12 | Booking submitted → reservation detail shows Pending | Pass: |
| 13 | Maintenance request: photo picked through the file chooser, thumbnail shown | Pass: |
| 14 | Request submitted, ticket `MNT-…` shown | Pass: |
| 15 | Uploaded photo rendered on the detail page | Pass: |
| 16 | Visitor registration → pending pass | Pass: |
| 17 | Simulated payment → "Payment successful" | Pass: |
| 18 | Sign out (confirm dialog) → welcome | Pass: |
| 19 | Admin login (Administrator tab) → dashboard | Pass: |
| 20–21 | Admin approves the booking (with note) → booking-fee payment appears | Pass: Pass: |
| 22–24 | Admin approves visitor → check-in → check-out | Pass: Pass: Pass: |
| 25–26 | Facility form: validation errors, then successful create → detail | Pass: Pass: |

The onboarding "Get started" button was also checked separately: it lands on the registration screen.

Earlier runs reported two misses (checks 10 and 15). These were in the test script, not the app: it read a hidden copy of the text from the previous screen, and it counted images before they had downloaded. The script now waits for visible text and for the image, and both checks pass.

### Defects found by UI testing and fixed

| Defect | Fix |
|---|---|
| Signed-out users opening `/` saw "Unmatched Route" | Moved auth screens out of a route group; `redirectTo="/welcome"` on the student guard |
| "UNIVERSITY" text overflowed the 40 px logo | Word mark only shown on crests ≥ 50 px |
| Tab bar labels clipped at the bottom | Taller bar and fixed item height |
| Empty-state buttons left-aligned | Centred |
| Timeline end time unformatted ("16:00") | Shows "to 4:00 PM" |
| Photo remove button had no accessible role | Added `accessibilityRole="button"` |
| ESLint (React Compiler rules): 18 errors (setState in effects, refs read during render) | Edit forms now initialise state from props (keyed loader + form); booking duration and start are derived values; Animated value created with `useState` |
| `npm test` failed when the shell used a lowercase drive letter (`d:\`) on Windows (Vite loaded modules twice) | `tests/run.mjs` launches Vitest from a normalised path |
| A second dev API silently failed to bind port 5000 | Explicit `EADDRINUSE` error and exit |
| Onboarding "Skip" briefly showed the welcome screen, then jumped to the login screen | Navigate first, then save the "onboarding seen" flag (saving it first removed the screen mid-navigation) |
| Home timeline showed only times ("2:00 PM"), so future bookings looked like they were today | Day label added ("Tomorrow", "Sat, 28 Nov") |
| "Forgot password" message used a different support email from the rest of the app | Uses the single `BRAND.supportEmail` setting |
| Welcome screen "Create a student account" button was blue text on dark blue (unreadable) | White text on that background |

## 4. Production build check (local stand-in for Render)

The compiled server (`dist/server.js`) was started with `NODE_ENV=production`, a random 96-character `JWT_SECRET` and a **local** MongoDB, because Atlas credentials stay with the owner.

| Check | Result |
|---|---|
| `MONGODB_URI` missing in production | Pass: refuses to start: "MONGODB_URI is required in production (Render dashboard > …)" |
| Wrong credentials / unreachable DB (URI containing a fake password) | Pass: fails with a hint; **the password does not appear anywhere in the output** |
| Cloudinary not configured | Pass: startup warning that images would be lost on redeploy |
| Normal start | Pass: logs host and database only, `listening on port 5055` |
| `GET /api/health` | Pass: `status ok, database connected, environment production` |
| Protected route without token | Pass: 401 |
| Login behind a proxy (`X-Forwarded-For`) | Pass: rate-limit headers present (`30-in-15min`) |
| Error responses in production | Pass: no stack traces |
| CORS preflight | Pass: `Access-Control-Allow-Origin` returned |
| `npm run seed -- --yes` without `SEED_STUDENT_PASSWORD` | Pass: refused |
| Seeded students on a real database: no fixed password | Pass: `npm run seed` refuses to run without `SEED_STUDENT_PASSWORD` |
| News API on the production build | Pass: upcoming events returned in date order |
| Graceful shutdown on `SIGTERM` | Note: not testable on Windows (no SIGTERM); first confirmed on Render |

## Not tested (honest gaps)

- **Native iOS and Android**: the UI was exercised on the **web build** only. Expo Go on a physical device or emulator has not been run in this environment. Native-specific behaviour (SecureStore, the native image picker, keyboard avoidance, safe areas, Android back button) is implemented with the documented Expo APIs but **is not yet verified on a device**.
- **MongoDB Atlas, Cloudinary and Render**: the credentials stay with the project owner, so the live deployment, real Cloudinary uploads and the Atlas connection have **not** been tested yet. The production build was verified locally instead (section 4). Re-run the DEPLOYMENT_GUIDE checklist after deploying.
- Load and concurrency testing: not done (see the race-condition note in PROJECT_STATUS.md).
- Accessibility audit with a screen reader: not done.
