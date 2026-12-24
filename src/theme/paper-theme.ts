// React Native Paper のテーマ。色は colors.ts の palette から作る。
// Paper は色の値を計算に使う(押したときの重ねる色など)ので、Web でも CSS 変数ではなく値を渡す
import { configureFonts, MD3LightTheme, type MD3Theme } from 'react-native-paper';

import { palette } from './colors';
import { fontFamily } from './fonts';

export const paperTheme: MD3Theme = {
  ...MD3LightTheme,
  fonts: configureFonts({ config: { fontFamily } }),
  colors: {
    ...MD3LightTheme.colors,
    primary: palette.tint,
    onPrimary: palette['on-tint'],
    primaryContainer: palette['tint-container'],
    onPrimaryContainer: palette['on-tint-container'],
    secondary: palette['secondary-label'],
    onSecondary: '#ffffff',
    secondaryContainer: palette['tint-container'],
    onSecondaryContainer: palette['on-tint-container'],
    tertiary: '#6a5e2f',
    onTertiary: '#ffffff',
    tertiaryContainer: palette['tertiary-container'],
    onTertiaryContainer: palette['on-tertiary-container'],
    error: palette.error,
    onError: '#ffffff',
    errorContainer: '#ffdad6',
    onErrorContainer: '#93000a',
    background: palette.background,
    onBackground: palette.label,
    surface: palette.background,
    onSurface: palette.label,
    surfaceVariant: palette['grouped-row'],
    onSurfaceVariant: palette['secondary-label'],
    outline: palette.outline,
    outlineVariant: palette.separator,
    inverseSurface: palette.label,
    inverseOnSurface: palette.background,
    inversePrimary: palette['tint-container'],
    elevation: {
      level0: 'transparent',
      level1: palette.card,
      level2: palette['grouped-row'],
      level3: palette['grouped-row'],
      level4: palette['grouped-row'],
      level5: palette.placeholder,
    },
  },
};
