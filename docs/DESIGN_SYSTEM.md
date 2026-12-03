# Design System

All tokens live in `mobile/src/theme/index.ts`. Components never use raw hex values except tinted icon colours defined next to them.

The visual direction follows the Northbridge University identity (the official logo board): **Midnight Navy** `#0F223D`, **Heritage Crimson** `#8A1C2A`, **Scholarly Gold** `#B89242` and **Limestone Slate** `#5A6470` on white. White surfaces sit on a cool off-white background, with rounded cards and soft navy-tinted shadows. The white bottom bar shows the active tab as a filled navy icon on a soft navy indicator, and buttons and toggles are pill-shaped. A **gold highlight** is used sparingly: for the one call to action on a navy surface, "today" markers, event date tiles, notification counts and key numbers on navy. Navy, not gold, marks everything selected.

## Colour

| Token | Hex | Use |
|---|---|---|
| `primary` | `#0F223D` | Midnight Navy: buttons, active tab, selected chips and segments, links |
| `primaryDark` | `#091629` | Gradient end, dark overlays |
| `primaryLight` | `#1B3459` | Gradient start |
| `primarySoft` | `#E8ECF3` | Icon tiles, soft buttons, active-tab indicator |
| `primaryMuted` | `#C5CEDC` | Dashed upload borders, outlines |
| `accent` | `#B89242` | Scholarly Gold highlight. **Fill only** (always with navy `onAccent` text, 5.5:1), or as text/keyline on navy. Never text on white |
| `accentSoft` / `accentInk` | `#F6EFDD` / `#7A5A14` | Soft gold background / readable dark-gold text and icons that pair with it (5.5:1) |
| `crimson` | `#8A1C2A` | Heritage Crimson: links on the auth screens, the "Flow" in the wordmark, avatar colours |
| `background` | `#F5F6F8` | Screen background |
| `surface` | `#FFFFFF` | Cards, inputs, sheets |
| `border` / `divider` | `#E2E6EC` / `#EEF0F4` | Hairlines, segmented track |
| `text` / `textSecondary` / `textMuted` | `#111827` / `#475569` / `#5F6E84` | Text hierarchy (all three pass 4.5:1 on white and on the background) |
| `iconMuted` | `#94A3B8` | Decorative icons only (chevrons); never text |
| `success` | `#147A3A` (+ soft `#E6F6EC`) | Approved, Paid, Resolved, Available |
| `warning` | `#B45309` (+ soft `#FEF3DC`) | Pending, Submitted, amounts due |
| `danger` | `#B91C1C` (+ soft `#FDE8E8`) | Rejected, Overdue, High priority, destructive actions |
| `info` | `#0E7490` (+ soft `#E0F4F9`) | Completed, Under Review, maintenance (teal, so it never clashes with navy) |
| `neutral` | `#64748B` (+ soft `#EEF1F5`) | Cancelled, Checked Out, disabled |

Gradients: `primary` (`#1B3459 → #0F223D → #091629`) for hero cards and passes; `welcome` (`#1B3459 → #0F223D`) for the home banner.

The `university` object in the theme holds extra values for the signed-out screens: a navy-to-parchment top wash, the filled input colours, and a serif face (Georgia) for the "NORTHBRIDGE UNIVERSITY" eyebrow.

**Status colours are centralised** in `statusTone`, so a status reads the same everywhere. For example, `Pending` is always amber and `Approved` is always green, in every module.

## Typography

Font: **Poppins** (Google Fonts, loaded with `@expo-google-fonts/poppins`), a geometric sans similar to the references.

| Style | Font / size / line height | Use |
|---|---|---|
| `display` | SemiBold 26/34 | Welcome headline |
| `h1` | SemiBold 22/30 | Page titles |
| `h2` | SemiBold 18/26 | Section and detail titles |
| `h3` | SemiBold 15/22 | Card titles, section headers |
| `body` / `bodyMedium` | Regular or Medium 14/21 | Body text, list titles |
| `small` / `smallMedium` | 12/18 | Secondary lines |
| `caption` | Medium 11/15 | Meta, timestamps |
| `label` | Medium 13/18 | Form labels |

## Spacing, radius, elevation

- Spacing scale: `xxs 2 · xs 4 · sm 8 · md 12 · lg 16 · xl 20 · xxl 24 · xxxl 32`. Screens use a 16 px gutter and 16 px gaps between blocks.
- Radius: `sm 8` (chips) · `md 12` (inputs, buttons, slots) · `lg 16` (cards) · `xl 20` (hero cards, dialogs) · `pill`.
- Shadows: `card` (soft navy-tinted, elevation 2) and `raised` (sheets, toasts, dialogs).
- Touch targets ≥ 40 px (buttons 50 px, small buttons 38 px, chips 36 px plus spacing).

## Components (`mobile/src/components`)

| Component | Notes |
|---|---|
| `Button` | Variants `primary`, `soft`, `outline`, `ghost`, `danger`, `accent`; `loading` shows a spinner and disables the button |
| `IconButton` | Round, with optional numeric badge (e.g. pending approvals) |
| `Card` | White, `lg` radius, optional `onPress` with a press-scale effect |
| `Badge` | Status pill; tone picked automatically from `statusTone` |
| `Chip` / `ChipRow` | Horizontal filter chips; selected = solid navy |
| `Segmented` | Pill toggle on a light track; the active option is a raised white pill with navy text (e.g. Calendar / Queue) |
| `FilterButton` | "Filters" chip that opens a bottom sheet of secondary filters and shows how many are active; sits first in a `ChipRow` |
| `HeaderAdd` | The one "create" action in a list header: compact navy pill with a plus and a short verb ("New", "Book") |
| `ReservationQuickActions` / `VisitorQuickActions` | Approve / Reject / Check in / Check out directly on admin queue cards |
| `DateStrip` | Horizontally scrolling weekday pills, today highlighted, navy dots for days with bookings (gold when the day is selected) |
| `ReservationTimelineItem` | Time column + dot/line + card |
| `TextField` | Label, icon, focus ring, inline error with icon, password show/hide, multiline |
| `SelectField` / `Sheet` | Bottom-sheet picker with optional search |
| `DateField` / `TimeField` | Custom calendar and time-slot pickers (same look on iOS, Android and web) |
| `ImageField` / `MultiImageField` | Dashed upload tile or round avatar; thumbnails with remove buttons |
| `EmptyState` / `ErrorState` / `LoadingState` | Every list and detail screen handles all three |
| `Banner` | Inline contextual message (info / warning / danger / success / accent) |
| Toasts + confirm dialogs | `useFeedback()`: branded, can include a text input (e.g. rejection reason) |

## Navigation pattern

- **Bottom tabs** (white bar; the active tab shows a filled navy icon on a soft navy pill):
  - Student: Home · Facilities · Bookings · Services · Profile
  - Admin: Dashboard · Facilities · Bookings · Manage · Profile
- **Stack screens** for details and forms. They have a centred title with a back chevron, and a sticky footer for the primary action.
- Destructive actions always ask for confirmation. Success and failure are always reported with a toast.

## Responsive layout (tablet & desktop web)

Breakpoints live in `mobile/src/lib/layout.tsx` (`wide` ≥ 900 px, `desktop` ≥ 1200 px). Phones are unaffected.

- **Signed-out screens** (`components/AuthShell.tsx`): split view. The form sits on the left (max 420 px), and a navy showcase panel with the campus photo and an illustrative app preview sits on the right.
- **Tabs** (`components/AppTabs.tsx`, `SideNav.tsx`): the bottom bar becomes a white left sidebar, and content is limited to 1120 px.
- **Detail and form screens**: centred 760 px panel with hairline side borders. This is applied once per navigator through `screenLayout`, so screens need no changes.
- **Facilities list**: 2 columns on tablet, 3 on desktop.

## Content and branding

- Name: **CampusFlow** · tagline "by Northbridge University". Crest: the official full-colour Northbridge crest (`mobile/assets/brand/crest.svg`), shown on a navy rounded tile with a gold keyline (`CrestTile` / `Logo` in `components/Brand.tsx`).
- Voice: friendly and direct ("You're booked!", "All caught up").
- Dates are shown relative where helpful ("Today", "Tomorrow"), and times in 12-hour format.
- Facility photos fall back to a navy gradient with the category icon when no image has been uploaded.

## Accessibility

Interactive elements expose `accessibilityRole`, labels and states (selected, disabled, busy). Errors and toasts use live regions. Primary and secondary text on white and navy surfaces is high-contrast. All text colours, including `textMuted` and every status-badge colour on its soft fill, were checked on 2026-11-27 and meet WCAG AA (4.5:1) for small text. Filter chips and segments have a 44 pt touch area.

## Polish rules (unslop pass, 2026-12-03)
- Weights 400, 500 and 600 only; Poppins 700 is no longer loaded.
- Sentence case everywhere: no uppercase or letter-spaced small labels (the visitor pass code is the one exception).
- Icons take their text colour (navy or muted), never a status hue of their own.
- Home headers name the date, not a greeting.
- Gradients and scrims stay inside the navy ramp.
