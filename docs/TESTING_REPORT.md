# Testing Report

Date of last run: 26 Nov 2026 · Environment: Windows 11, Node.js 24.14, Expo SDK 58, in-memory MongoDB 8.2 (mongodb-memory-server).

This report lists only tests that were actually run, with their actual results. Anything **not** tested is listed at the end.

## Summary

| Layer | Method | Result |
|---|---|---|
| Backend API | 34 automated tests (Vitest + Supertest + in-memory MongoDB): `npm test` | ✅ **34 / 34 passed** |
| Backend API | Manual smoke test with `curl` against `npm run dev:memory` | ✅ all checks behaved as expected |
| Backend build | `npm run build` (tsc), then load `dist/app.js` | ✅ compiles and loads |
| Mobile static checks | `tsc --noEmit`, ESLint (`eslint-config-expo`, including React Compiler hook rules), `expo-doctor` | ✅ 0 type errors, 0 lint findings, 20/20 doctor checks |
| Mobile bundle | `expo export --platform web` | ✅ all 40+ routes bundle |
| Mobile UI (web build) | Screenshots of 32 screens in headless Microsoft Edge at 390×844, both roles, against the live dev API | ✅ every screen rendered, 0 page or console errors (after the fixes below) |
| Mobile UI end-to-end (web build) | Scripted user flows in headless Edge (typing, tapping, confirm dialogs, file picker) | ✅ 21 / 23 automated checks; the 2 misses were test-timing issues, verified manually (details below) |

## 1. Backend automated tests (`backend/tests/api.test.mts`)

Run: `cd backend && npm test` → `Test Files 1 passed · Tests 34 passed`.

| Area | What is verified |
|---|---|
| Authentication | Register returns a JWT and a hashed password that is never returned; `role: admin` in the body is ignored (always student); duplicate email → 409; per-field validation errors → 400; wrong password → 401; no or garbage token → 401; `/auth/me` works with a token; students get 403 on admin routes; profile update with avatar upload; change password (wrong current → 400, new password works for login) |
| Facilities | List / search / category / availability filters; admin create with **multipart image upload** (amenities parsed, code uppercased); non-image upload rejected (400); closing before opening rejected; update and delete; delete blocked (409) when upcoming bookings exist |
| Reservations | Create (Pending); **overlap → 409, back-to-back allowed**; past date, outside opening hours, over capacity, end before start, unavailable facility → 400; students only see their own (other student's id → 404); owner edits a pending booking; approval of a paid facility **auto-creates a $30 payment** (2 h × $15) and cancelling removes it; invalid transitions → 400; student cannot approve (403); availability endpoint excludes rejected bookings |
| Staff | Department filter, search, `fullName` virtual, department counts; admin CRUD with photo upload; duplicate email → 409 |
| Payments | Students see only their payments and summary; admin creates a record; another student cannot pay it (404); owner's simulated payment → Paid + `paidAt`; paying twice → 400; refund; delete; invalid input → 400 |
| Complaints | Submit with **2 photo attachments** (ticket `MNT-…`); admin assigns staff, sets status and response → history `[Submitted, In Progress]`; student cannot edit or withdraw once in progress; resolve sets `resolvedAt`; validation, ownership and role checks |
| Visitors | Host validation (Staff host without staff → 400); student registration → Pending with `VIS-` pass; check-in before approval → 400; approve → pass lookup → check-in → check-out; admin registration is pre-approved; student cannot review (403) |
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
| 1 | Signed-out `/` redirects to the welcome screen | ✅ |
| 2 | Login with empty form shows field errors | ✅ |
| 3 | Wrong password shows the server error banner | ✅ |
| 4 | Correct login → student home ("Welcome back, Peter") | ✅ |
| 5 | Facility search filters the list | ✅ |
| 6 | Facility detail opens, "Book this facility" | ✅ |
| 7 | Booking: cost summary for a paid facility | ⚠️ automated text match missed; **screenshot confirms** the footer shows "Sat, 28 Nov · 2:00 PM–3:00 PM · $15" |
| 8 | Booking: purpose is required | ✅ |
| 9 | Booking submitted → reservation detail shows Pending | ✅ |
| 10 | Maintenance request: photo picked through the file chooser, thumbnail shown | ✅ |
| 11 | Request submitted, ticket `MNT-…` shown | ✅ |
| 12 | Uploaded photo rendered on the detail page | ⚠️ screenshot was taken during the screen transition; **verified via API**: attachment URL stored and served (`200 image/jpeg`, 19 462 bytes) |
| 13 | Visitor registration → pending pass | ✅ |
| 14 | Simulated payment → "Payment successful" | ✅ |
| 15 | Sign out (confirm dialog) → welcome | ✅ |
| 16 | Admin login (Administrator tab) → dashboard | ✅ |
| 17–18 | Admin approves the booking (with note) → booking-fee payment appears | ✅ ✅ |
| 19–21 | Admin approves visitor → check-in → check-out | ✅ ✅ ✅ |
| 22–23 | Facility form: validation errors, then successful create → detail | ✅ ✅ |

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

## Not tested (honest gaps)

- **Native iOS and Android**: the UI was exercised on the **web build** only. Expo Go on a physical device or emulator has not been run in this environment. Native-specific behaviour (SecureStore, the native image picker, keyboard avoidance, safe areas, Android back button) is implemented with the documented Expo APIs but **is not yet verified on a device**.
- **MongoDB Atlas, Cloudinary and Render/Railway**: no credentials were available, so the hosted deployment, Cloudinary uploads and Atlas connection have not been tested. The code paths exist; local disk and in-memory MongoDB were used instead.
- Load and concurrency testing: not done (see the race-condition note in PROJECT_STATUS.md).
- Accessibility audit with a screen reader: not done.
