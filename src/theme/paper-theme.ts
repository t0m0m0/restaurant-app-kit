// React Native Paper のテーマ。色は colors.ts の palette から作る。
// Paper は色の値を計算に使う(押したときの重ねる色など)ので、Web でも CSS 変数ではなく値を渡す
import { MD3LightTheme, type MD3Theme } from 'react-native-paper';

import { palette } from './colors';

export const paperTheme: MD3Theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: palette.tint,
    onPrimary: palette['on-tint'],
    primaryContainer: palette['tint-container'],
    onPrimaryContainer: palette['on-tint-container'],
    secondary: '#77574d',
    onSecondary: '#ffffff',
    secondaryContainer: palette['secondary-container'],
    onSecondaryContainer: palette['on-secondary-container'],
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
    surfaceVariant: '#f5ded7',
    onSurfaceVariant: palette['secondary-label'],
    outline: palette.outline,
    outlineVariant: palette.separator,
    inverseSurface: palette['inverse-surface'],
    inverseOnSurface: palette['inverse-on-surface'],
    inversePrimary: palette['inverse-tint'],
    elevation: {
      level0: 'transparent',
      level1: palette.card,
      level2: palette['grouped-row'],
      level3: '#f7e4df',
      level4: '#f5e2dc',
      level5: palette.placeholder,
    },
  },
};
