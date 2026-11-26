/**
 * CampusFlow design tokens - see DESIGN_SYSTEM.md.
 * Palette derived from the reference designs: deep university purple, lavender surfaces,
 * white rounded cards and a warm orange accent for highlights and progress.
 */
export const colors = {
  primary: '#5B2A86',
  primaryDark: '#3F1C61',
  primaryLight: '#7B4BAF',
  primarySoft: '#EFE7F8',
  primaryMuted: '#D9C8EC',
  accent: '#F2994A',
  accentSoft: '#FDEBDC',

  background: '#F5F2FA',
  surface: '#FFFFFF',
  surfaceAlt: '#FAF8FD',
  border: '#E8E2F0',
  divider: '#F0ECF5',

  text: '#1D1730',
  textSecondary: '#5E5873',
  textMuted: '#9A94AD',
  textOnPrimary: '#FFFFFF',

  success: '#1F9D63',
  successSoft: '#E3F6EC',
  warning: '#D98A12',
  warningSoft: '#FDF1DC',
  danger: '#D93F4C',
  dangerSoft: '#FCE7E9',
  info: '#2F7DE1',
  infoSoft: '#E4EFFC',
  neutral: '#6F6A80',
  neutralSoft: '#EEECF2',

  overlay: 'rgba(29, 23, 48, 0.45)',
} as const;

export const gradients = {
  primary: ['#7B4BAF', '#5B2A86', '#46206A'] as const,
  welcome: ['#8A5BC0', '#6A36A0'] as const,
  accent: ['#F6B26B', '#F2994A'] as const,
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
    shadowColor: '#3F1C61',
    shadowOpacity: 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#3F1C61',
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
  accent: { fg: '#C46A1C', bg: colors.accentSoft },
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
