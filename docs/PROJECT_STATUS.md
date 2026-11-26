# Project Status

_Last updated: 26 Nov 2026_

## ✅ Completed

**Backend (Node.js + Express 5 + MongoDB)**
- Layered structure: config, models, validation, middleware, controllers, services, routes, utils, scripts
- JWT authentication, bcrypt hashing, protected routes, role-based authorisation, ownership checks
- Admin accounts only via `npm run create-admin` or the seed script (no public admin sign-up)
- All six modules with full CRUD and business rules:
  - Facilities (with image upload)
  - Reservations (conflict detection, opening hours, capacity, status workflow, auto-complete of past bookings)
  - Staff (with photo upload)
  - Payments (simulated: summaries, overdue detection, auto-billing for paid facility bookings, refunds on cancellation)
  - Complaints and maintenance (photos, staff assignment, status history)
  - Visitors (approval, pass codes, gate lookup, check-in and check-out)
- Student and admin dashboards; student account activation and deactivation
- Central error handling with consistent JSON and HTTP status codes; Zod validation with per-field errors
- Image storage through Cloudinary, with a local-disk fallback for development
- Security: Helmet, CORS, rate-limited auth, regex-escaped search, size limits
- Sample data for Northbridge University; in-memory dev server; production build; Render blueprint
- 34 automated API tests (all passing)

**Mobile (React Native + Expo SDK 58 + TypeScript)**
- Branded design system (Poppins, purple and orange palette, cards, chips, timeline, purple pill tab bar)
- Splash, welcome, login (Student / Administrator), registration with validation
- Student: home dashboard, facility browsing and detail, booking with live availability, bookings calendar and list, reservation detail (edit and cancel), services hub, payments (simulated checkout), requests (with photos), visitors (pass), staff directory, profile, edit profile (avatar), change password
- Admin: dashboard (stats and 7-day chart), facility management (with photos), reservation queue (approve and reject with notes), staff management (with photos), payment records (with summaries), complaint management (assign, status, respond), visitor desk (approve, pass lookup, check-in and check-out), student accounts
- Loading, empty, error and success states on every screen; branded toasts and confirmation dialogs
- Persistent sessions (SecureStore); automatic sign-out on an expired token
- Type check, ESLint and expo-doctor all clean

**Documentation:** README, architecture, database schema, API reference, design system, deployment guide, testing report (this folder).

## ⏳ Outstanding (needs your input or accounts)

| Task | What's needed |
|---|---|
| Deploy the API to Render or Railway | A GitHub repo plus a Render or Railway account. Steps in [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) |
| Connect MongoDB Atlas | Atlas connection string → `MONGODB_URI` |
| Persistent images in production | Cloudinary cloud name, API key and secret |
| Seed the hosted database / create the admin | Run `npm run seed -- --yes` or `npm run create-admin` with the Atlas URI |
| Test on a real phone with Expo Go | Run `npx expo start` and scan the QR code (not done in this environment; see Testing Report) |
| App icon and native splash artwork | `mobile/assets/*` are still the Expo template images. Replace them with Northbridge artwork (the native splash background is already brand purple) |

## 🐞 Known issues and limitations

- **Booking race condition:** the overlap check and the insert are two separate operations. Two students submitting the same free slot at the same instant could both succeed. Admin approval re-checks against *approved* bookings, which limits the impact. A full fix would use a MongoDB transaction or a slot-lock collection.
- **Time zones:** booking dates and times are stored as campus-local strings, and "today" and "past" are judged by the server clock. Set the host's `TZ` environment variable to the campus time zone in production.
- **Status automation is lazy:** "Overdue" payments and "Completed" reservations are updated when those lists are read, not by a scheduled job.
- **Logout is client-side:** JWTs stay valid until they expire (7 days by default). There is no server-side token revocation list.
- **No push or email notifications:** students see status changes when they open the app.
- **Local-disk uploads** (development fallback) are lost when the server redeploys. Use Cloudinary when hosting.
- **Seed image URLs** point to Unsplash and need internet access.
- **Web preview** is supported for convenience; the primary targets are iOS and Android.

## 💡 Possible next steps

Push notifications (Expo Notifications), QR code passes, a recurring job for overdue and completed statuses, a transaction-based booking lock, pagination on large lists, an offline cache, and dark mode.
