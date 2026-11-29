// デザインの土台になるトークン。画面はここの値だけを使う。
import { Platform } from 'react-native';

/**
 * 色。ライトとダークで同じキーを持つ。
 * 文字と背景の組み合わせは WCAG 2.1 AA(通常の文字 4.5:1 以上)を満たす値にしてある。
 */
export const palette = {
  light: {
    background: '#FFFFFF',
    surface: '#F4F4F6',
    surfacePressed: '#E4E4E9',
    border: '#7E7E88',
    text: '#111114',
    textSecondary: '#55555E',
    accent: '#B3261E',
    accentPressed: '#8C1D17',
    onAccent: '#FFFFFF',
    link: '#0B57D0',
    danger: '#B3261E',
    selected: '#FBE9E7',
    selectedBorder: '#B3261E',
  },
  dark: {
    background: '#000000',
    surface: '#1C1C1F',
    surfacePressed: '#2C2C31',
    border: '#7A7A85',
    text: '#F5F5F7',
    textSecondary: '#B4B4BC',
    accent: '#FF8A80',
    accentPressed: '#FFB3AD',
    onAccent: '#1A0000',
    link: '#8AB4F8',
    danger: '#FF8A80',
    selected: '#3A1F1D',
    selectedBorder: '#FF8A80',
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type Colors = (typeof palette)[ColorScheme];

/** 余白(4の倍数) */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

/**
 * 文字サイズ。端末の文字サイズ設定に追従させるため、固定の高さは付けない(allowFontScaling は既定のまま)。
 */
export const typography = {
  largeTitle: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 24, fontWeight: '400' },
  callout: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
} as const;

export type TypographyVariant = keyof typeof typography;

/** タップ領域の最小サイズ。iOS は 44pt、Android は 48dp */
export const minTouchSize = Platform.OS === 'android' ? 48 : 44;
