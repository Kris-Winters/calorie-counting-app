import type { TextStyle } from 'react-native';
import { Easing } from 'react-native-reanimated';

export const colors = {
  ink: '#101512',
  mute: '#9FA8A2',
  soft: '#EEF3EF',
  green: '#1E9E5A',
  greenSoft: '#E2F4E9',
  onGreen: '#FFFFFF',
  protein: '#EBA800',
  carbs: '#EE2B4F',
  fat: '#BE2BD6',
  danger: '#E5383B',
  flame: '#FF7A1F',
  surface: '#FFFFFF',
  page: '#FBFBF7',
  sheet: '#FBFAF6',
  divider: '#D3DAD5',
  grab: '#D3DCD6',
  chevron: '#C9D2CC',
  scrim: 'rgba(12, 40, 24, 0.3)',
} as const;

export const gradients = {
  page: 'linear-gradient(180deg, #F5FBF7 0%, #FBFBF7 55%, #FFF7F0 100%)',
  sheet: 'linear-gradient(180deg, #F7FCF9 0%, #FFF8F3 100%)',
} as const;

export const shadows = {
  card: '0 6px 22px rgba(30, 90, 60, 0.09), 0 0 0 1px rgba(16, 60, 36, 0.035)',
  go: '0 6px 16px rgba(30, 158, 90, 0.3)',
} as const;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  screen: 18,
  sheet: 16,
  sheetBottom: 18,
} as const;

export const radius = {
  pressed: 12,
  bubble: 18,
  bubbleTail: 6,
  card: 22,
  composer: 26,
  sheet: 32,
  full: 9999,
} as const;

export const sizes = {
  pill: 38,
  totals: 44,
  composer: 52,
  send: 38,
  sheetGap: 24,
  sheetHeader: 54,
  burgerDay: 62,
  burgerSheet: 64,
  grab: { width: 36, height: 5 },
  touch: 48,
} as const;

export const motion = {
  press: 120,
  fade: 200,
  sheetOpen: 300,
  sheetClose: 220,
  thinking: 900,
  sheetEasing: Easing.bezier(0.32, 0.72, 0, 1),
  outEasing: Easing.bezier(0.23, 1, 0.32, 1),
} as const;

const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const type = {
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.ink },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.ink },
  bodyMute: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.mute },
  valueMute: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.mute, ...tabular },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: colors.ink },
  time: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.77,
    color: colors.mute,
    textTransform: 'uppercase',
  },
  lineKcal: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.mute, ...tabular },
  chevron: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 20, color: colors.mute },
  itemChevron: { fontFamily: fonts.medium, fontSize: 18, lineHeight: 22, color: colors.chevron },
  totals: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.ink, ...tabular },
  totalsLetter: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16 },
  totalsUnit: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: colors.mute },
  link: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: colors.green },
  linkSmall: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, color: colors.green },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: colors.ink },
  introTitle: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 24, letterSpacing: -0.4, color: colors.ink },
  introText: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.mute },
  heading: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 26, letterSpacing: -0.44, color: colors.ink },
  section: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, color: colors.mute },
  bigNumber: { fontFamily: fonts.bold, fontSize: 34, lineHeight: 40, letterSpacing: -1, color: colors.ink, ...tabular },
  statValue: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: colors.ink, ...tabular },
  small: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: colors.mute },
  smallLabel: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: colors.mute },
  meta: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: colors.mute, ...tabular },
  metaLetter: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16 },
  itemName: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 18, color: colors.ink },
  value: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: colors.ink, ...tabular },
  close: { fontFamily: fonts.regular, fontSize: 20, lineHeight: 24, color: colors.ink },
  error: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.danger },
} as const satisfies Record<string, TextStyle>;
