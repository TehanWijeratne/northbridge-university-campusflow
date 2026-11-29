import { Platform } from 'react-native';

/**
 * CampusFlow design tokens - see DESIGN_SYSTEM.md.
 * Northbridge University identity: Midnight Navy marks everything interactive and selected,
 * Scholarly Gold is the highlight (the one call to action on a navy surface, "today" markers,
 * event date tiles, new-item counts) and Heritage Crimson is the brand accent for links on the auth screens.
 * Gold is a fill with navy text or a keyline, never text on white (it fails contrast).
 */
export const colors = {
  primary: '#0F223D',
  primaryDark: '#091629',
  primaryLight: '#1B3459',
  primarySoft: '#E8ECF3',
  primaryMuted: '#C5CEDC',
  /** Scholarly Gold highlight - use as a fill with navy text (5.5:1), never as text on white. */
  accent: '#B89242',
  accentSoft: '#F6EFDD',
  /** Readable (AA) text/icon colour that pairs with the gold highlight. */
  accentInk: '#7A5A14',
  onAccent: '#0F223D',
  /** Heritage Crimson - brand accent. */
  crimson: '#8A1C2A',

  background: '#F5F6F8',
  surface: '#FFFFFF',
  surfaceAlt: '#F8F9FB',
  border: '#E2E6EC',
  divider: '#EEF0F4',

  text: '#111827',
  textSecondary: '#475569',
  /** Helper text, timestamps, placeholders: still >= 4.5:1 on white, background and soft fills. */
  textMuted: '#5F6E84',
  /** Decorative only (chevrons, dividers in icons) - never for text. */
  iconMuted: '#94A3B8',
  textOnPrimary: '#FFFFFF',

  // Status colours: the foreground is used as small (11-13px) text on its own soft fill,
  // so each pair is tuned to >= 4.5:1 contrast.
  success: '#147A3A',
  successSoft: '#E6F6EC',
  warning: '#B45309',
  warningSoft: '#FEF3DC',
  danger: '#B91C1C',
  dangerSoft: '#FDE8E8',
  info: '#0E7490',
  infoSoft: '#E0F4F9',
  neutral: '#475569',
  neutralSoft: '#EEF1F5',

  overlay: 'rgba(15, 34, 61, 0.5)',
} as const;

/**
 * Northbridge University identity palette (from the official logo board).
 * The main tokens above are built from it; these extra values are used on the signed-out screens.
 */
export const university = {
  navy: '#0F223D',
  navyLight: '#1B3459',
  crimson: '#8A1C2A',
  gold: '#B89242',
  slate: '#5A6470',
  /** Soft wash at the top of the auth screens. */
  wash: ['#E6EBF3', '#F3F1EA', '#FFFFFF'] as const,
  field: '#F5F6F8',
  fieldBorder: '#E6E9EE',
  serif: Platform.select({ ios: 'Georgia', android: 'serif', default: "Georgia, 'Times New Roman', serif" }),
} as const;

export const gradients = {
  primary: ['#1B3459', '#0F223D', '#091629'] as const,
  welcome: ['#1B3459', '#0F223D'] as const,
  accent: ['#D4B26A', '#B89242'] as const,
};

export const fonts = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
} as const;

export const type = {
  display: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 34, color: colors.text },
  h1: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 30, color: colors.text },
  h2: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 26, color: colors.text },
  h3: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.text },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 21, color: colors.text },
  small: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.textSecondary },
  smallMedium: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 18, color: colors.textSecondary },
  caption: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 15, color: colors.textMuted },
  label: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
} as const;

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 } as const;

export const shadow = {
  card: {
    shadowColor: '#0F223D',
    shadowOpacity: 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#0F223D',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
} as const;

/** Status -> colour mapping shared by every module so badges look consistent. */
export type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent';

export const toneColors: Record<Tone, { fg: string; bg: string }> = {
  primary: { fg: colors.primary, bg: colors.primarySoft },
  success: { fg: colors.success, bg: colors.successSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
  danger: { fg: colors.danger, bg: colors.dangerSoft },
  info: { fg: colors.info, bg: colors.infoSoft },
  neutral: { fg: colors.neutral, bg: colors.neutralSoft },
  accent: { fg: colors.accentInk, bg: colors.accentSoft },
};

export const statusTone: Record<string, Tone> = {
  // reservations / visitors
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
  Cancelled: 'neutral',
  Completed: 'info',
  'Checked In': 'primary',
  'Checked Out': 'neutral',
  // payments
  Paid: 'success',
  Overdue: 'danger',
  Refunded: 'info',
  // complaints
  Submitted: 'warning',
  'Under Review': 'info',
  'In Progress': 'primary',
  Resolved: 'success',
  // priority
  High: 'danger',
  Medium: 'warning',
  Low: 'neutral',
};
