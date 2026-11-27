# Database Schema

MongoDB (Atlas) accessed through Mongoose. Every collection has `createdAt` and `updatedAt` timestamps. Enum values live in `backend/src/config/constants.ts`.

## Entity relationships

```mermaid
erDiagram
    USER ||--o{ RESERVATION : "books"
    USER ||--o{ PAYMENT : "is billed"
    USER ||--o{ COMPLAINT : "submits"
    USER ||--o{ VISITOR : "registers"
    FACILITY ||--o{ RESERVATION : "is reserved in"
    FACILITY |o--o{ COMPLAINT : "may concern"
    RESERVATION |o--o| PAYMENT : "booking fee"
    STAFF |o--o{ COMPLAINT : "is assigned"
    STAFF |o--o{ VISITOR : "hosts"

    USER {
        ObjectId _id
        string name
        string email UK
        string password "bcrypt hash, select:false"
        enum role "student | admin"
        string studentId UK "sparse, NBU######"
        string phone
        string faculty
        File avatar
        bool isActive
    }
    FACILITY {
        ObjectId _id
        string name
        string code UK
        enum category
        string building
        string location
        string description
        number capacity
        string[] amenities
        string openingTime "HH:mm"
        string closingTime "HH:mm"
        number hourlyRate "0 = free"
        bool isAvailable
        File image
        ObjectId createdBy FK
    }
    RESERVATION {
        ObjectId _id
        string reference UK "RSV-XXXXXX"
        ObjectId user FK
        ObjectId facility FK
        string date "YYYY-MM-DD"
        string startTime
        string endTime
        number startMinutes
        number endMinutes
        string purpose
        number attendees
        enum status
        string adminNote
        ObjectId reviewedBy FK
        ObjectId payment FK
    }
    STAFF {
        ObjectId _id
        string staffId UK "STF####"
        string title
        string firstName
        string lastName
        string jobTitle
        enum department
        string email UK
        string phone
        string office
        string bio
        File photo
        bool isActive
    }
    PAYMENT {
        ObjectId _id
        string reference UK "PAY-XXXXXXXX"
        ObjectId student FK
        ObjectId reservation FK "optional"
        enum type
        string description
        number amount
        string currency "USD"
        date dueDate
        date paidAt
        enum status
        enum method
        string notes
    }
    COMPLAINT {
        ObjectId _id
        string ticketNo UK "MNT-/CMP-XXXXXX"
        ObjectId user FK
        enum type "Maintenance | Complaint"
        enum category
        string title
        string description
        string location
        ObjectId facility FK "optional"
        enum priority
        File[] attachments "max 3"
        enum status
        ObjectId assignedTo FK "Staff"
        string adminResponse
        History[] history
        date resolvedAt
    }
    VISITOR {
        ObjectId _id
        string passCode UK "VIS-XXXXXX"
        ObjectId registeredBy FK
        string visitorName
        string phone
        string email
        string idNumber
        string purpose
        enum hostType "Self | Staff | Department"
        ObjectId hostStaff FK
        enum hostDepartment
        string visitDate "YYYY-MM-DD"
        string expectedArrival "HH:mm"
        string vehicleNumber
        enum status
        date checkInAt
        date checkOutAt
    }
```

`File` is an embedded sub-document `{ url, publicId }`. `publicId` is the Cloudinary ID (or `local:<file>` in development, `seed:<id>` for sample images) and is used to delete the old file when an image is replaced.

## Collections

### users
| Field | Type | Rules |
|---|---|---|
| name | String | required, ≤ 80 |
| email | String | required, **unique**, lowercased |
| password | String | required, ≥ 8, bcrypt-hashed in a `pre('save')` hook, never returned |
| role | `student` \| `admin` | default `student`; public registration always creates `student` |
| studentId | String | **unique (sparse)**, uppercase, format `NBU` + 6 digits |
| phone, faculty | String | optional |
| avatar | File | optional |
| isActive | Boolean | default true; inactive users cannot sign in |

### facilities
| Field | Type | Rules |
|---|---|---|
| name, building | String | required |
| code | String | required, **unique**, uppercase |
| category | enum | Library, Laboratory, Lecture Hall, Sports, Auditorium, Cafeteria, Meeting Room, Study Space |
| capacity | Number | required, ≥ 1 |
| openingTime / closingTime | `HH:mm` | default 08:00 / 20:00; closing must be after opening |
| hourlyRate | Number | ≥ 0; when > 0, approved bookings create a Payment |
| isAvailable | Boolean | unavailable facilities cannot be booked |
| amenities | [String] | |
| image | File | |

Index: `{ category, isAvailable }`.

### reservations
| Field | Type | Rules |
|---|---|---|
| reference | String | unique, `RSV-XXXXXX` |
| user → users, facility → facilities | ObjectId | required |
| date | `YYYY-MM-DD` | campus-local date (stored as a string to avoid time-zone shifts) |
| startTime / endTime | `HH:mm` | end after start, ≤ 8 h, within opening hours |
| startMinutes / endMinutes | Number | minutes since midnight, used for overlap queries |
| status | enum | Pending → Approved / Rejected; Approved → Completed / Cancelled / Rejected; Pending → Cancelled |
| payment → payments | ObjectId | set when a paid booking is approved |

Indexes: `{ facility, date, status }` (conflict checks) and `{ user, createdAt }`.
**Conflict rule:** a new booking clashes with an existing *Pending* or *Approved* booking for the same facility and date when `new.start < existing.end AND new.end > existing.start`. Back-to-back bookings are allowed.

### staff
`staffId` (unique, `STF####`), `title`, `firstName`, `lastName`, `jobTitle`, `department` (enum of 10 departments), `email` (unique), `phone`, `office`, `bio`, `photo`, `isActive`. A virtual `fullName` is included in JSON. Index: `{ department, lastName }`.

### payments *(simulated)*
`reference` (unique), `student → users`, `reservation → reservations` (optional), `type` (Tuition, Facility Booking, Library Fine, Accommodation, Exam Fee, Other), `description`, `amount ≥ 0`, `currency`, `dueDate`, `paidAt`, `status` (Pending, Paid, Overdue, Refunded), `method` (Card, Bank Transfer, Cash, Scholarship), `notes`.
Pending payments past their due date are set to **Overdue** whenever payments are read. Index: `{ student, status, dueDate }`.

### complaints
`ticketNo` (unique, `MNT-` for maintenance, `CMP-` for complaints), `user`, `type`, `category` (Electrical, Plumbing, IT & Network, Furniture, Cleaning, Safety, Noise, Academic, Other), `title`, `description`, `location`, `facility?`, `priority` (Low/Medium/High), `attachments` (≤ 3 Files), `status` (Submitted, Under Review, In Progress, Resolved, Rejected), `assignedTo → staff`, `adminResponse`, `resolvedAt`, and `history[]` = `{ status, note, changedBy → users, at }` (an audit trail of every change).
Indexes: `{ user, createdAt }`, `{ status, priority }`.

### visitors
`passCode` (unique, `VIS-XXXXXX`), `registeredBy → users`, visitor details (`visitorName`, `phone`, `email`, `idNumber`, `vehicleNumber`), `purpose`, host (`hostType` = Self / Staff / Department, `hostStaff → staff`, `hostDepartment`), `visitDate`, `expectedArrival`, `status` (Pending, Approved, Rejected, Checked In, Checked Out), `adminNote`, `reviewedBy`, `checkInAt`, `checkOutAt`.
Students' registrations start as **Pending**; admin registrations are **Approved** immediately. Check-in is only allowed for Approved visits on the visit date.
Indexes: `{ visitDate, status }`, `{ registeredBy, createdAt }`.

### news *(News & Events)*
| Field | Type | Rules |
|---|---|---|
| type | `News` \| `Event` | required |
| title | String | required, 3–120 |
| summary | String | required, 10–280; shown on cards |
| content | String | ≤ 5000 |
| category | enum | Campus, Academic, Sports, Clubs & Societies, Careers, Wellbeing |
| image | File | optional; stored in Cloudinary `campusflow/news/` |
| eventDate | `YYYY-MM-DD` | **required for events**; cleared for news |
| startTime / endTime | `HH:mm` | optional; end after start |
| location | String | events |
| isPublished | Boolean | default true; students only ever see published posts |
| createdBy → users | ObjectId | the admin who posted it |

Indexes: `{ type, isPublished, eventDate }`, `{ createdAt: -1 }`.

## Sample data

`npm run populate` adds 10 facilities, 8 upcoming events and 8 news articles without touching existing records.

`npm run seed -- --yes` (or `npm run dev:memory`) loads: 1 admin, 5 students, 12 facilities, 17 staff across 10 departments, 11 reservations (every status), 10 payments, 6 complaints (with history), 6 visitors and 8 news posts and events (4 news, 3 upcoming events, 1 past event). Dates are relative to the current day, so the demo always shows upcoming items.
