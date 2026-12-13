import { Platform, TextStyle } from 'react-native';

export const fontFamilies = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  wordmark: Platform.select({
    ios: 'HelveticaNeue-Bold',
    android: 'Inter_700Bold',
    web: 'Arial, Helvetica, sans-serif',
    default: 'Inter_700Bold',
  }),
} as const;

export const typography: Record<string, TextStyle> = {
  wordmarkHero: {
    fontFamily: fontFamilies.wordmark,
    fontSize: 72,
    fontWeight: '700',
    lineHeight: 72,
    letterSpacing: -3.6,
  },
  wordmarkStandard: {
    fontFamily: fontFamilies.wordmark,
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 28,
    letterSpacing: -1.4,
  },
  heroHeading: {
    fontFamily: fontFamilies.bold,
    fontSize: 38,
    fontWeight: '700',
    lineHeight: 42,
    letterSpacing: -1.0,
  },
  pageHeading: {
    fontFamily: fontFamilies.bold,
    fontSize: 30,
    fontWeight: '700',
    lineHeight: 36,
    letterSpacing: -0.6,
  },
  sectionHeading: {
    fontFamily: fontFamilies.bold,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  cardHeading: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 19,
    fontWeight: '600',
    lineHeight: 25,
  },
  exerciseQuestion: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 31,
  },
  body: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
  },
  supporting: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 21,
  },
  button: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 20,
  },
  caption: {
    fontFamily: fontFamilies.medium,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  stat: {
    fontFamily: fontFamilies.bold,
    fontSize: 40,
    fontWeight: '700',
    lineHeight: 44,
    fontVariant: ['tabular-nums'],
  },
  label: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
    letterSpacing: 0.4,
  },
};

export type TypographyVariant = keyof typeof typography;
