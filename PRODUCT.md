# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

One Expo / React Native app for iOS and Android (Expo Go in development), with one shared CampusFlow look rather than per-OS design languages. It respects each platform's conventions (safe areas, back behaviour, keyboard). The same code also runs in a desktop browser, where it switches to a sidebar layout and a split sign-in screen.

## Users

Two audiences with equal priority (confirmed 2026-11-27):

- **Students** of Northbridge University, mostly on their phones, doing short tasks between classes: booking a campus facility, checking or paying a (simulated) fee, reporting a maintenance problem, registering a visitor, reading campus news and events.
- **Administrators** (campus staff), on phones or at a desk in the browser, working through queues: approving or rejecting bookings, handling complaints, assigning staff, checking visitors in and out at the gate, managing facilities, staff, payments and news.

Admin accounts are created by script only; there is no public admin sign-up.

## Product Purpose

CampusFlow puts campus services in one app, so students don't chase offices and admins don't juggle spreadsheets. Success: a student completes a task in a few taps without asking anyone, and an admin clears a queue quickly without missing anything.

## Operating Context

- Students: one-handed phone use, often in a hurry, sometimes on weak connections.
- Admins: repeated queue work (approve, reject, assign, check in); at the gate, a visitor is looked up by pass code.
- The backend is an Express API on MongoDB Atlas, with images in Cloudinary, deployed to Render (not live yet).

## Capabilities and Constraints

- Seven modules: Facilities, Reservations, Staff, Payments (simulated), Maintenance & Complaints, Visitors, News & Events. Each has student and admin views (see README.md, Features).
- Reservation conflicts are shown before booking; a booking can't exceed 8 hours or fall outside opening hours.
- Payments are **simulated**: never imply real money, real cards or a real payment provider.
- Images: up to 5 MB, JPEG/PNG/WEBP/HEIC; complaints take up to 3 photos.
- Light mode only (`userInterfaceStyle: light`); portrait orientation.
- Stack (existing): Expo SDK 58, React Native 0.88, Expo Router, TypeScript, Poppins via @expo-google-fonts.

## Brand Commitments

- Name: **CampusFlow by Northbridge University**.
- Confirmed: keep the current identity, which is blue and white with a lime highlight used sparingly. This work refines it; it does not replace it (2026-11-27).
- Superseded on 2026-11-30: the whole app now uses the Northbridge University identity from the official logo board (navy, crimson, gold, slate, and the crest), at the user's request. The current tokens live in `mobile/src/theme/index.ts` and `docs/DESIGN_SYSTEM.md`.

## Evidence on Hand

- Screenshots: `docs/screenshots/`.
- Northbridge University is **fictional**. All people, buildings and records are invented sample data (`backend/src/scripts/seedData.ts`). Never present them as real, and never invent statistics, testimonials or partner logos.
- Open: no final app icon artwork yet.

## Product Principles

1. **Task first.** Every screen leads with the next thing the user can do, not decoration.
2. **Status is always visible.** Pending, approved, overdue and similar states read at a glance and look the same in every module.
3. **Both roles matter equally.** Admin screens get the same care as student screens.
4. **Honest system.** No fake urgency and no implied real payments; errors say what happened and what to do next, never internal server detail.
5. **Familiar over clever.** It's a tool used daily, so it relies on known mobile patterns and precise details.

## Accessibility & Inclusion

No formal standard has been set. Working floor: readable contrast (gold is a fill behind navy text, never text on white), touch targets of at least 44 pt, and status never conveyed by colour alone.
