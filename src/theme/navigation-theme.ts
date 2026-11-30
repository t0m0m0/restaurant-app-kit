// 画面遷移(ヘッダーと画面の背景)の色。
// iOS と Android は OS のライト/ダークで DefaultTheme と DarkTheme を切り替える。
// Web はサーバーがHTMLを作るときに外観がわからず、useColorScheme() がライトを返す。
// そのまま使うとダークのブラウザで色がずれるので、CSS 変数(web-color-style.web.tsx)で受け、
// ライトとダークの切り替えは prefers-color-scheme に任せる。
import { DarkTheme, DefaultTheme, type Theme } from 'expo-router/react-navigation';

const webNavigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    primary: 'var(--tint)',
    background: 'var(--background)',
    card: 'var(--grouped-row)',
    text: 'var(--label)',
    border: 'var(--separator)',
    notification: 'var(--error)',
  },
};

export function navigationTheme(scheme: 'light' | 'dark' | null | undefined): Theme {
  if (process.env.EXPO_OS === 'web') return webNavigationTheme;
  return scheme === 'dark' ? DarkTheme : DefaultTheme;
}
