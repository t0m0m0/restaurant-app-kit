// ナビゲーションもライトに固定し、Web では本文と同じ CSS 変数を使う。
import { DefaultTheme, type Theme } from 'expo-router/react-navigation';

import { palette } from './colors';

const lightTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: palette.tint,
    background: palette.background,
    // ヘッダーは画面と同じ面にする(Material 3 のトップアプリバー)
    card: palette.background,
    text: palette.label,
    border: palette.separator,
    notification: palette.error,
  },
};

const webNavigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    primary: 'var(--tint)',
    background: 'var(--background)',
    card: 'var(--background)',
    text: 'var(--label)',
    border: 'var(--separator)',
    notification: 'var(--error)',
  },
};

export const navigationTheme = process.env.EXPO_OS === 'web' ? webNavigationTheme : lightTheme;
