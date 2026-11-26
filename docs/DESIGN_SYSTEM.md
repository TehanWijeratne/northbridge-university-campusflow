# Design System

All tokens live in `mobile/src/theme/index.ts`. Components never use raw hex values except tinted icon colours defined next to them.

The visual direction comes from the reference designs: a deep university purple, lavender-white backgrounds, white rounded cards with soft shadows, a purple bottom bar with a white pill on the active tab, a gradient "Welcome back" banner, chip filters, a weekday strip with a timeline, and a warm orange accent for highlights and money.

## Colour

| Token | Hex | Use |
|---|---|---|
| `primary` | `#5B2A86` | Brand purple: buttons, tab bar, selected chips, links |
| `primaryDark` | `#3F1C61` | Gradients, shadows |
| `primaryLight` | `#7B4BAF` | Gradient start |
| `primarySoft` | `#EFE7F8` | Icon tiles, soft buttons, segmented background |
| `primaryMuted` | `#D9C8EC` | Dashed upload borders, outlines |
| `accent` | `#F2994A` | Orange highlight: prices, "Pay" button, today's bar in the chart, calendar dots |
| `accentSoft` | `#FDEBDC` | Accent backgrounds |
| `background` | `#F5F2FA` | Screen background (lavender white) |
| `surface` | `#FFFFFF` | Cards, inputs, sheets |
| `border` / `divider` | `#E8E2F0` / `#F0ECF5` | Hairlines |
| `text` / `textSecondary` / `textMuted` | `#1D1730` / `#5E5873` / `#9A94AD` | Text hierarchy |
| `success` | `#1F9D63` (+ soft `#E3F6EC`) | Approved, Paid, Resolved, Available |
| `warning` | `#D98A12` (+ soft `#FDF1DC`) | Pending, Submitted, Medium priority |
| `danger` | `#D93F4C` (+ soft `#FCE7E9`) | Rejected, Overdue, High priority, destructive actions |
| `info` | `#2F7DE1` (+ soft `#E4EFFC`) | Completed, Under Review, maintenance |
| `neutral` | `#6F6A80` (+ soft `#EEECF2`) | Cancelled, Checked Out, disabled |

Gradients: `primary` (`#7B4BAF → #5B2A86 → #46206A`) for hero cards and passes; `welcome` (`#8A5BC0 → #6A36A0`) for the home banner.

**Status colours are centralised** in `statusTone`, so a status reads the same everywhere. For example, `Pending` is always amber and `Approved` is always green, in every module.

## Typography

Font: **Poppins** (Google Fonts, loaded with `@expo-google-fonts/poppins`), a geometric sans similar to the references.

| Style | Font / size / line height | Use |
|---|---|---|
| `display` | Bold 26/34 | Welcome headline |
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
- Shadows: `card` (soft purple-tinted, elevation 2) and `raised` (sheets, toasts, dialogs).
- Touch targets ≥ 40 px (buttons 50 px, small buttons 38 px, chips 36 px plus spacing).

## Components (`mobile/src/components`)

| Component | Notes |
|---|---|
| `Button` | Variants `primary`, `soft`, `outline`, `ghost`, `danger`, `accent`; `loading` shows a spinner and disables the button |
| `IconButton` | Round, with optional numeric badge (e.g. pending approvals) |
| `Card` | White, `lg` radius, optional `onPress` with a press-scale effect |
| `Badge` | Status pill; tone picked automatically from `statusTone` |
| `Chip` / `ChipRow` | Horizontal filter chips (reference: "Channels"); selected = solid purple |
| `Segmented` | Two or three option toggle (reference: "Feed / Events") |
| `DateStrip` | Horizontally scrolling weekday pills, today highlighted, orange dots for days with bookings |
| `ReservationTimelineItem` | Time column + dot/line + card (reference: "Calendar & Events" timeline) |
| `TextField` | Label, icon, focus ring, inline error with icon, password show/hide, multiline |
| `SelectField` / `Sheet` | Bottom-sheet picker with optional search |
| `DateField` / `TimeField` | Custom calendar and time-slot pickers (same look on iOS, Android and web) |
| `ImageField` / `MultiImageField` | Dashed upload tile or round avatar; thumbnails with remove buttons |
| `EmptyState` / `ErrorState` / `LoadingState` | Every list and detail screen handles all three |
| `Banner` | Inline contextual message (info / warning / danger / success / accent) |
| Toasts + confirm dialogs | `useFeedback()`: branded, can include a text input (e.g. rejection reason) |

## Navigation pattern

- **Bottom tabs** (purple, floating, rounded top corners; the active tab has a white pill behind its icon):
  - Student: Home · Facilities · Bookings · Services · Profile
  - Admin: Dashboard · Facilities · Bookings · Manage · Profile
- **Stack screens** for details and forms. They have a centred title with a back chevron, and a sticky footer for the primary action.
- Destructive actions always ask for confirmation. Success and failure are always reported with a toast.

## Content and branding

- Name: **CampusFlow** · tagline "by Northbridge University". Crest: the "NB" monogram with an orange rule (`components/Brand.tsx`).
- Voice: friendly and direct ("You're booked!", "All caught up").
- Dates are shown relative where helpful ("Today", "Tomorrow"), and times in 12-hour format.
- Facility photos fall back to a purple gradient with the category icon when no image has been uploaded.

## Accessibility

Interactive elements expose `accessibilityRole`, labels and states (selected, disabled, busy). Errors and toasts use live regions. Primary and secondary text on white and purple surfaces is high-contrast. `textMuted` (`#9A94AD`) is used only for captions and placeholders, and is likely below WCAG AA for small text. Contrast has not been formally audited (see PROJECT_STATUS.md).
