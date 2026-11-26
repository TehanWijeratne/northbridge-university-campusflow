# Design System

All tokens live in `mobile/src/theme/index.ts`. Components never use raw hex values except tinted icon colours defined next to them.

The visual direction is clean blue and white: white surfaces, a cool off-white background, rounded cards with soft shadows, a blue bottom bar with a white pill on the active tab, pill-shaped buttons and toggles, and a fresh **lime highlight** used sparingly (active toggle, "today" markers, notification badges, key numbers on blue).

## Colour

| Token | Hex | Use |
|---|---|---|
| `primary` | `#2563EB` | Brand blue: buttons, tab bar, selected chips, links |
| `primaryDark` | `#1E3A8A` | Shadows, dark overlays |
| `primaryLight` | `#3B82F6` | Gradient start |
| `primarySoft` | `#EAF1FE` | Icon tiles, soft buttons, logo halo |
| `primaryMuted` | `#C7D8FB` | Dashed upload borders, outlines |
| `accent` | `#C6F135` | Lime highlight. **Fill only** (always with dark `onAccent` text), never as text on white |
| `accentSoft` / `accentInk` | `#F2FBD5` / `#4D7C0F` | Soft lime background / readable green text and icons that pair with it |
| `background` | `#F5F8FD` | Screen background (auth screens use pure white) |
| `surface` | `#FFFFFF` | Cards, inputs, sheets |
| `border` / `divider` | `#E2E8F0` / `#EEF2F7` | Hairlines, segmented track |
| `text` / `textSecondary` / `textMuted` | `#0F172A` / `#475569` / `#94A3B8` | Text hierarchy |
| `success` | `#16A34A` (+ soft `#E6F6EC`) | Approved, Paid, Resolved, Available |
| `warning` | `#D97706` (+ soft `#FEF3DC`) | Pending, Submitted, amounts due |
| `danger` | `#DC2626` (+ soft `#FDE8E8`) | Rejected, Overdue, High priority, destructive actions |
| `info` | `#0891B2` (+ soft `#E0F4F9`) | Completed, Under Review, maintenance (teal, so it never clashes with the brand blue) |
| `neutral` | `#64748B` (+ soft `#EEF1F5`) | Cancelled, Checked Out, disabled |

Gradients: `primary` (`#3B82F6 → #2563EB → #1D4ED8`) for hero cards and passes; `welcome` (`#3B82F6 → #1D4ED8`) for the home banner.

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
- Shadows: `card` (soft blue-tinted, elevation 2) and `raised` (sheets, toasts, dialogs).
- Touch targets ≥ 40 px (buttons 50 px, small buttons 38 px, chips 36 px plus spacing).

## Components (`mobile/src/components`)

| Component | Notes |
|---|---|
| `Button` | Variants `primary`, `soft`, `outline`, `ghost`, `danger`, `accent`; `loading` shows a spinner and disables the button |
| `IconButton` | Round, with optional numeric badge (e.g. pending approvals) |
| `Card` | White, `lg` radius, optional `onPress` with a press-scale effect |
| `Badge` | Status pill; tone picked automatically from `statusTone` |
| `Chip` / `ChipRow` | Horizontal filter chips (reference: "Channels"); selected = solid blue |
| `Segmented` | Pill toggle; the active option is a lime pill with dark text (e.g. Student / Administrator) |
| `DateStrip` | Horizontally scrolling weekday pills, today highlighted, blue dots for days with bookings (lime when the day is selected) |
| `ReservationTimelineItem` | Time column + dot/line + card (reference: "Calendar & Events" timeline) |
| `TextField` | Label, icon, focus ring, inline error with icon, password show/hide, multiline |
| `SelectField` / `Sheet` | Bottom-sheet picker with optional search |
| `DateField` / `TimeField` | Custom calendar and time-slot pickers (same look on iOS, Android and web) |
| `ImageField` / `MultiImageField` | Dashed upload tile or round avatar; thumbnails with remove buttons |
| `EmptyState` / `ErrorState` / `LoadingState` | Every list and detail screen handles all three |
| `Banner` | Inline contextual message (info / warning / danger / success / accent) |
| Toasts + confirm dialogs | `useFeedback()`: branded, can include a text input (e.g. rejection reason) |

## Navigation pattern

- **Bottom tabs** (blue, floating, rounded top corners; the active tab has a white pill behind its icon):
  - Student: Home · Facilities · Bookings · Services · Profile
  - Admin: Dashboard · Facilities · Bookings · Manage · Profile
- **Stack screens** for details and forms. They have a centred title with a back chevron, and a sticky footer for the primary action.
- Destructive actions always ask for confirmation. Success and failure are always reported with a toast.

## Responsive layout (tablet & desktop web)

Breakpoints live in `mobile/src/lib/layout.tsx` (`wide` ≥ 900 px, `desktop` ≥ 1200 px). Phones are unaffected.

- **Signed-out screens** (`components/AuthShell.tsx`): split view. The form sits on the left (max 420 px), and a blue showcase panel with the campus photo and an illustrative app preview sits on the right.
- **Tabs** (`components/AppTabs.tsx`, `SideNav.tsx`): the bottom bar becomes a white left sidebar, and content is limited to 1120 px.
- **Detail and form screens**: centred 760 px panel with hairline side borders. This is applied once per navigator through `screenLayout`, so screens need no changes.
- **Facilities list**: 2 columns on tablet, 3 on desktop.

## Content and branding

- Name: **CampusFlow** · tagline "by Northbridge University". Crest: the "NB" monogram with a lime rule (`components/Brand.tsx`).
- Voice: friendly and direct ("You're booked!", "All caught up").
- Dates are shown relative where helpful ("Today", "Tomorrow"), and times in 12-hour format.
- Facility photos fall back to a blue gradient with the category icon when no image has been uploaded.

## Accessibility

Interactive elements expose `accessibilityRole`, labels and states (selected, disabled, busy). Errors and toasts use live regions. Primary and secondary text on white and blue surfaces is high-contrast. `textMuted` (`#94A3B8`) is used only for captions and placeholders, and is likely below WCAG AA for small text. Contrast has not been formally audited (see PROJECT_STATUS.md).
