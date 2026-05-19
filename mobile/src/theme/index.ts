export const palette = {
  // Core blacks
  black: '#000000',
  richBlack: '#050505',
  darkBg: '#0A0A0A',
  cardBg: '#111111',
  cardBgElevated: '#161616',
  surface: '#1A1A1A',
  surfaceHigh: '#222222',
  border: '#2A2A2A',
  borderLight: '#333333',

  // Whites
  white: '#FFFFFF',
  offWhite: '#F5F5F5',
  dimWhite: '#E0E0E0',
  muted: '#888888',
  mutedLight: '#666666',

  // Brand accent — electric white/silver gradient
  accent: '#FFFFFF',
  accentGold: '#C9A84C',
  accentSilver: '#9E9E9E',
  accentBlue: '#0EA5E9',
  accentPurple: '#A855F7',
  accentGreen: '#22C55E',

  // Semantic
  success: '#22C55E',
  error: '#EF4444',
  warning: '#F59E0B',
  info: '#3B82F6',

  // Gradients source colors
  gradStart: '#FFFFFF',
  gradMid: '#D4D4D4',
  gradEnd: '#888888',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
};

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  full: 9999,
};

export const typography = {
  // Display
  display1: { fontSize: 56, fontWeight: '900', letterSpacing: -2.5, lineHeight: 60 },
  display2: { fontSize: 44, fontWeight: '900', letterSpacing: -2, lineHeight: 48 },

  // Headings
  h1: { fontSize: 36, fontWeight: '800', letterSpacing: -1.5, lineHeight: 40 },
  h2: { fontSize: 28, fontWeight: '800', letterSpacing: -1, lineHeight: 32 },
  h3: { fontSize: 22, fontWeight: '700', letterSpacing: -0.5, lineHeight: 28 },
  h4: { fontSize: 18, fontWeight: '700', letterSpacing: -0.3, lineHeight: 24 },

  // Body
  bodyLg: { fontSize: 16, fontWeight: '400', letterSpacing: 0, lineHeight: 24 },
  body: { fontSize: 14, fontWeight: '400', letterSpacing: 0, lineHeight: 20 },
  bodySm: { fontSize: 12, fontWeight: '400', letterSpacing: 0, lineHeight: 16 },

  // Labels
  labelLg: { fontSize: 14, fontWeight: '600', letterSpacing: 0.5, lineHeight: 20 },
  label: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5, lineHeight: 16 },
  labelSm: { fontSize: 10, fontWeight: '600', letterSpacing: 1, lineHeight: 14 },

  // Price
  price: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  priceSm: { fontSize: 16, fontWeight: '700', letterSpacing: -0.3 },

  // Overline
  overline: { fontSize: 10, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase' as const },
};

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 8,
  },
  glow: {
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
};

export const darkTheme = {
  colors: {
    background: palette.darkBg,
    card: palette.cardBg,
    cardElevated: palette.cardBgElevated,
    surface: palette.surface,
    border: palette.border,
    text: palette.white,
    textSecondary: palette.muted,
    textTertiary: palette.mutedLight,
    primary: palette.white,
    accent: palette.accentBlue,
    success: palette.success,
    error: palette.error,
    warning: palette.warning,
    tabBar: palette.richBlack,
    tabBarBorder: palette.border,
    inputBg: palette.surface,
    placeholder: palette.mutedLight,
    overlay: 'rgba(0,0,0,0.85)',
    glass: 'rgba(255,255,255,0.05)',
    glassBorder: 'rgba(255,255,255,0.1)',
  },
  spacing,
  radius,
  typography,
  shadows,
};

export const lightTheme = {
  colors: {
    background: '#F5F5F5',
    card: '#FFFFFF',
    cardElevated: '#FAFAFA',
    surface: '#EEEEEE',
    border: '#E0E0E0',
    text: '#000000',
    textSecondary: '#555555',
    textTertiary: '#888888',
    primary: '#000000',
    accent: '#0EA5E9',
    success: palette.success,
    error: palette.error,
    warning: palette.warning,
    tabBar: '#FFFFFF',
    tabBarBorder: '#E0E0E0',
    inputBg: '#EEEEEE',
    placeholder: '#AAAAAA',
    overlay: 'rgba(0,0,0,0.5)',
    glass: 'rgba(255,255,255,0.8)',
    glassBorder: 'rgba(0,0,0,0.1)',
  },
  spacing,
  radius,
  typography,
  shadows,
};

export type Theme = typeof darkTheme;
