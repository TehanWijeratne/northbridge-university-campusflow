# API Documentation

Base URL: `http://localhost:5000/api` (development) or `https://<your-service>.onrender.com/api` (deployed).

## Conventions

- **Auth:** send `Authorization: Bearer <token>` (from login/register). 🔒 = any signed-in user, 👤 = students only, 🛡️ = administrators only.
- **Bodies:** JSON, except endpoints marked 📎, which accept `multipart/form-data` (text fields plus image files).
- **Success:** `{ "success": true, "message"?: string, "data": … }`
- **Error:** `{ "success": false, "message": string, "errors"?: { field: message } }`
- **Ownership:** students only ever see their own reservations, payments, requests and visitors. Asking for someone else's record by id returns **404**.

| Status | Meaning |
|---|---|
| 200 / 201 | OK / created |
| 400 | Validation failed or business rule broken (e.g. booking in the past) |
| 401 | Missing, invalid or expired token; wrong credentials |
| 403 | Signed in but wrong role, or account deactivated |
| 404 | Not found (or not yours) |
| 409 | Conflict: duplicate email/code/ID, overlapping booking, facility with upcoming bookings |
| 429 | Too many login or register attempts |
| 500 | Unexpected server error |

Images: JPEG, PNG, WEBP or HEIC, ≤ 5 MB each.

## Endpoint table

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/health` | public | API and database status, storage mode |
| **Auth** | | | |
| POST | `/auth/register` | public | Create a **student** account → `{ token, user }` |
| POST | `/auth/login` | public | Student or admin login → `{ token, user }` |
| POST | `/auth/logout` | 🔒 | Explicit sign-out (the client discards the token) |
| GET | `/auth/me` | 🔒 | Current user |
| PATCH | `/auth/me` 📎 | 🔒 | Update `name`, `phone`, `faculty`, file `avatar` |
| PATCH | `/auth/password` | 🔒 | `{ currentPassword, newPassword }` → new token |
| **Facilities** | | | |
| GET | `/facilities?search=&category=&available=true&building=` | 🔒 | List / search / filter |
| GET | `/facilities/:id` | 🔒 | Details |
| GET | `/facilities/:id/availability?date=YYYY-MM-DD` | 🔒 | Opening hours + booked slots that day |
| POST | `/facilities` 📎 | 🛡️ | Create (file `image`) |
| PUT | `/facilities/:id` 📎 | 🛡️ | Update (partial; new `image` replaces the old one) |
| DELETE | `/facilities/:id` | 🛡️ | Delete (409 if it has upcoming bookings) |
| **Reservations** | | | |
| GET | `/reservations?status=&facility=&date=&scope=upcoming\|past` | 🔒 | Own (student) / all (admin) |
| GET | `/reservations/:id` | 🔒 | Details |
| POST | `/reservations` | 👤 | Request a booking (status Pending) |
| PUT | `/reservations/:id` | 🔒 owner | Edit date, time, purpose or attendees while Pending |
| PATCH | `/reservations/:id/status` | 🛡️ | `{ status: Approved\|Rejected\|Completed, adminNote? }` |
| PATCH | `/reservations/:id/cancel` | 🔒 owner/admin | Cancel a Pending or Approved upcoming booking |
| DELETE | `/reservations/:id` | 🛡️ | Delete the record |
| **Staff** | | | |
| GET | `/staff?search=&department=&active=true` | 🔒 | Directory |
| GET | `/staff/departments` | 🔒 | Departments with staff counts |
| GET | `/staff/:id` | 🔒 | Profile |
| POST | `/staff` 📎 | 🛡️ | Create (file `photo`) |
| PUT | `/staff/:id` 📎 | 🛡️ | Update |
| DELETE | `/staff/:id` | 🛡️ | Delete (unassigns their complaints) |
| **Payments** (simulated) | | | |
| GET | `/payments?status=&type=&search=&student=` | 🔒 | Own / all |
| GET | `/payments/summary` | 🔒 | Totals by status (+ collected by type) |
| GET | `/payments/:id` | 🔒 | Details |
| POST | `/payments` | 🛡️ | Create a record for a student |
| PUT | `/payments/:id` | 🛡️ | Update (status Paid sets `paidAt`) |
| DELETE | `/payments/:id` | 🛡️ | Delete |
| POST | `/payments/:id/pay` | 👤 owner | `{ method: Card\|Bank Transfer }`; marks Paid, no money moves |
| **Complaints & maintenance** | | | |
| GET | `/complaints?status=&type=&category=&priority=&search=&open=true` | 🔒 | Own / all |
| GET | `/complaints/:id` | 🔒 | Details with history |
| POST | `/complaints` 📎 | 👤 | Submit (up to 3 files named `attachments`) |
| PUT | `/complaints/:id` 📎 | 🔒 owner | Edit while Submitted; may add photos (max 3 total) |
| PATCH | `/complaints/:id/manage` | 🛡️ | `{ status?, assignedTo?, adminResponse?, priority? }` |
| DELETE | `/complaints/:id` | 🔒 | Owner while Submitted, or admin |
| **Visitors** | | | |
| GET | `/visitors?status=&date=&search=&scope=today\|upcoming` | 🔒 | Own / all |
| GET | `/visitors/pass/:code` | 🛡️ | Gate lookup by pass code |
| GET | `/visitors/:id` | 🔒 | Details |
| POST | `/visitors` | 🔒 | Register (student → Pending, admin → Approved) |
| PUT | `/visitors/:id` | 🔒 | Edit (student while Pending; admin before check-in) |
| PATCH | `/visitors/:id/review` | 🛡️ | `{ status: Approved\|Rejected, adminNote? }` |
| PATCH | `/visitors/:id/check-in` | 🛡️ | Approved visits, on the visit date |
| PATCH | `/visitors/:id/check-out` | 🛡️ | Checked-in visitors |
| DELETE | `/visitors/:id` | 🔒 | Owner while Pending, or admin |
| **News & Events** | | | |
| GET | `/news?type=News\|Event&scope=upcoming\|past&category=&search=&limit=` | 🔒 | Published posts (admins also see drafts). News newest first; upcoming events soonest first |
| GET | `/news/:id` | 🔒 | Details (drafts return 404 for students) |
| POST | `/news` 📎 | 🛡️ | Create (file `image`). Events need `eventDate`; `endTime` must be after `startTime` |
| PUT | `/news/:id` 📎 | 🛡️ | Update / publish / unpublish (`isPublished`); a new `image` replaces the old one |
| DELETE | `/news/:id` | 🛡️ | Delete (also deletes the Cloudinary image) |
| **Dashboards & users** | | | |
| GET | `/dashboard/student` | 👤 | Upcoming bookings, counts, payments due, featured facilities |
| GET | `/dashboard/admin` | 🛡️ | Campus counts, payment totals, 7-day bookings, recent items |
| GET | `/users?role=student&search=` | 🛡️ | List users (e.g. to pick a student for a payment) |
| PATCH | `/users/:id/status` | 🛡️ | `{ isActive }`: activate or deactivate a student |

## Examples

### Register
```http
POST /api/auth/register
Content-Type: application/json

{ "name": "Nia Thompson", "email": "nia.t@student.northbridge.edu", "password": "Campus2026",
  "studentId": "NBU250777", "faculty": "Faculty of Computing" }
```
```json
201 { "success": true, "message": "Welcome to CampusFlow!",
      "data": { "token": "eyJhbGciOi…", "user": { "_id": "…", "name": "Nia Thompson", "role": "student", "studentId": "NBU250777", … } } }
```
Validation failure:
```json
400 { "success": false, "message": "Enter your full name",
      "errors": { "name": "Enter your full name", "email": "Enter a valid email address",
                  "password": "Password must be at least 8 characters", "studentId": "Student ID must look like NBU240123" } }
```

### Create a reservation
```http
POST /api/reservations
Authorization: Bearer <student token>

{ "facility": "6b07…13ec", "date": "2026-11-30", "startTime": "10:00", "endTime": "12:00",
  "purpose": "Group study", "attendees": 4 }
```
```json
201 { "success": true, "message": "Reservation request submitted",
      "data": { "reference": "RSV-24K7QX", "status": "Pending", "date": "2026-11-30", "startTime": "10:00", "endTime": "12:00",
                "facility": { "name": "Kepler Computing Lab A", … }, "user": { "name": "Peter Jackson", … }, … } }
```
Overlap:
```json
409 { "success": false, "message": "Kepler Computing Lab A is already booked 10:00-12:00 on that day. Please choose another time.",
      "errors": { "startTime": "Time slot unavailable" } }
```

### Create a facility with an image (multipart)
```bash
curl -X POST $API/facilities -H "Authorization: Bearer $ADMIN" \
  -F name="Media Production Suite" -F code=KEP-MED -F category=Laboratory \
  -F building="Kepler Science Centre" -F capacity=12 -F amenities="Green screen, Mac Studio" \
  -F openingTime=09:00 -F closingTime=18:00 -F image=@suite.jpg
```
Multipart values are strings: numbers and booleans are coerced, and `amenities` accepts a comma list or a JSON array.

### Manage a complaint
```http
PATCH /api/complaints/:id/manage
Authorization: Bearer <admin token>

{ "status": "In Progress", "assignedTo": "<staffId>", "adminResponse": "Electrician on the way" }
```
Each change appends to `history` (`{ status, note, changedBy, at }`).

### Error: wrong role
```json
403 { "success": false, "message": "You do not have permission to perform this action" }
```
