# Project Architecture

## System overview

```mermaid
flowchart LR
    subgraph Device["Phone (Expo Go / app build)"]
        UI["React Native screens<br/>(Expo Router)"]
        AX["Axios client<br/>+ JWT interceptor"]
        SS[("expo-secure-store<br/>JWT token")]
        UI --> AX
        AX <--> SS
    end

    subgraph Host["Render"]
        API["Express 5 REST API<br/>/api/*"]
        MW["Middleware chain<br/>helmet · cors · rate-limit<br/>protect · authorize · multer · zod"]
        CTRL["Controllers + services"]
        API --> MW --> CTRL
    end

    DB[("MongoDB Atlas<br/>7 collections")]
    CDN[("Cloudinary<br/>images")]

    AX -- "HTTPS JSON / multipart" --> API
    CTRL -- Mongoose --> DB
    CTRL -- "upload_stream" --> CDN
    UI -- "image URLs" --> CDN
```

- The **mobile app** never talks to the database directly. Every read and write goes through the REST API.
- The **API** is stateless: authentication is carried by a JWT in the `Authorization: Bearer …` header, so it can run on any host and scale horizontally.
- **Images** are streamed from memory to Cloudinary. The database stores only `{ url, publicId }`. Without Cloudinary credentials (development), files go to `backend/uploads/`.

## Request lifecycle (example: student books a facility)

```mermaid
sequenceDiagram
    participant App as Mobile app
    participant API as Express
    participant Auth as protect / authorize
    participant Val as validateBody (Zod)
    participant Svc as reservation.service
    participant DB as MongoDB

    App->>API: POST /api/reservations {facility, date, startTime, endTime, purpose}
    API->>Auth: verify JWT, load user, require role = student
    Auth->>Val: validate + coerce body
    Val->>Svc: validateSlot()
    Svc->>DB: facility exists & available? capacity? opening hours?
    Svc->>DB: findConflict(facility, date, start<end', end>start', status ∈ Pending/Approved)
    alt overlap found
        Svc-->>App: 409 "…already booked 14:00-16:00…"
    else free
        API->>DB: Reservation.create(status: Pending)
        API-->>App: 201 { success, data: reservation }
    end
```

When an admin **approves** a booking for a facility with an hourly rate, `createBookingPayment()` adds a linked `Payment` record. Cancelling or rejecting the booking voids that payment, or marks it *Refunded* if it was already paid.

## Backend structure (`backend/src`)

| Folder | Responsibility |
|---|---|
| `config/` | Environment loading (`env.ts`), MongoDB connection, shared enums (`constants.ts`) |
| `models/` | Mongoose schemas: User, Facility, Reservation, Staff, Payment, Complaint, Visitor |
| `validation/` | Zod request schemas plus helpers for multipart forms (string → number/boolean/array) |
| `middleware/` | `auth.ts` (protect, authorize, adminOnly), `validate.ts`, `upload.ts` (Multer), `error.ts` (404 + central error handler) |
| `controllers/` | One file per module; thin HTTP handlers |
| `services/` | Business logic shared between controllers: reservation rules and conflicts, file storage |
| `routes/` | All routers and the middleware order for each route |
| `utils/` | `ApiError`, JWT helpers, response envelope, code generators, safe regex search |
| `scripts/` | `create-admin`, `populate` (non-destructive sample content), `seed` (destructive reset), `dev:memory`, sample data |

**Error handling.** Controllers simply `throw ApiError.notFound()` (etc.). Express 5 forwards async errors to `errorHandler`, which also translates Mongoose validation, cast and duplicate-key errors and Multer errors into consistent responses:

```json
{ "success": false, "message": "Enter a valid email address", "errors": { "email": "Enter a valid email address" } }
```

**Security measures.** bcrypt (12 rounds) password hashing; `password` excluded from queries and JSON; JWT expiry; role checks on every admin route; ownership checks (students get `404` for other students' records); Helmet headers; rate-limited login/register; sign-up limited to university email domains, with one non-revealing message for taken emails/IDs and constant-time rejection of unknown emails; HTTPS enforced in production (HSTS via Helmet); CORS limited to listed origins; administrators' IDs hidden from students; search input regex-escaped; body size limits; file type and size validation (JPEG/PNG/WEBP/HEIC, 5 MB); secrets only via environment variables.

## Mobile structure (`mobile/src`)

```
app/                      ← Expo Router: every file is a screen
  _layout.tsx             ← fonts, splash, providers, role-based Stack.Protected guards
  onboarding / welcome / login / register
  (student)/(tabs)/       ← Home · Facilities · Bookings · Services · Profile
  (student)/book, new-request, new-visitor, payments, requests, visitors, directory
  admin/(tabs)/           ← Dashboard · Facilities · Bookings · Manage · Profile
  admin/facility-form, staff, staff-form, payments, payment-form, requests, visitors, visitor-form, students
  facility/[id], reservation/[id], payment/[id], request/[id], visitor/[id], staff/[id]   ← shared detail screens
screens/                  ← screens shared by both roles (adapt their actions to the role)
components/ui/            ← design-system primitives (Button, Card, Badge, TextField, DateField, Sheet…)
components/cards.tsx      ← domain cards (FacilityCard, ReservationTimelineItem, PaymentRow…)
components/AuthShell.tsx  ← signed-out layout (single column on phones, split view on desktop)
components/AppTabs.tsx    ← bottom tab bar on phones, SideNav sidebar on tablet/desktop
api/                      ← axios client, typed endpoint functions, shared TS types
context/                  ← AuthContext (session), FeedbackContext (toasts + confirm dialogs)
hooks/useApi.ts           ← loading / error / refresh state, refetch on screen focus
lib/                      ← formatting, client-side validation, secure token storage, responsive layout helpers
theme/                    ← design tokens
```

**Navigation and roles.** The root `Stack` wraps each area in `Stack.Protected guard={…}`:

- signed out → `onboarding` (first launch on the device only), `welcome`, `login`, `register`
- `role === 'student'` → `(student)` group
- `role === 'admin'` → `admin` group
- signed in (any role) → shared detail screens

**Responsive layout.** Each navigator wraps its screens through `screenLayout` (`lib/layout.tsx`). On screens 900 px and wider, tab screens are capped at 1120 px next to a sidebar, and detail and form screens become a centred 760 px panel. Phones are unchanged.

When the session changes (login, logout, or an expired token returning 401), the guards flip and Expo Router redirects automatically.

**State.** Server data is fetched per screen through `useApi` (no global cache). It refetches silently when a screen regains focus, so lists update after edits. The only global state is the authenticated user (`AuthContext`).

**Session persistence.** The JWT is stored in the device keychain/keystore through `expo-secure-store` (or `sessionStorage` in the web preview, so it is cleared when the tab closes). On launch the app restores it and verifies it with `GET /api/auth/me`.
