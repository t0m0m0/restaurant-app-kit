import { ZenKakuGothicNew_900Black } from '@expo-google-fonts/zen-kaku-gothic-new/900Black';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { ThemeProvider } from 'expo-router/react-navigation';
import { useEffect, useState } from 'react';
import { Appearance } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';

import { SiteHeaderTitle } from '@/components/site-header-title';
import { SITE_NAME } from '@/components/site-name';
import { WebHeaderTitle } from '@/components/web-document-title';
import { ChainVerdictsProvider } from '@/features/chain/chain-context';
import { ExclusionRulesProvider } from '@/features/exclusion/rules-context';
import { SearchConditionsProvider } from '@/features/search/conditions';
import { prefetchAppConfig } from '@/features/shop/config';
import {
  WebColorStyle,
  fonts,
  headingFontName,
  navigationTheme,
  paperTheme,
  useColors,
} from '@/theme';

if (process.env.EXPO_OS !== 'web') {
  Appearance.setColorScheme('light');
  // 見出しの書体を読み込むまでスプラッシュを出しておく
  SplashScreen.preventAutoHideAsync();
}

// 見出しの書体は1ウェイトだけなので、太さは書体に任せる
const headingStyle = { fontFamily: fonts.heading, fontWeight: 'normal' } as const;

// 店舗データはメモリにだけ持ち、端末に保存しない。ガイドラインの「24時間以内に破棄」より短くしている
function createQueryClient() {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5,
        gcTime: 1000 * 60 * 30,
        retry: 1,
      },
    },
  });
  prefetchAppConfig(client);
  return client;
}

export default function RootLayout() {
  const [queryClient] = useState(createQueryClient);
  const colors = useColors();
  const [fontsLoaded, fontError] = useFonts({ [headingFontName]: ZenKakuGothicNew_900Black });
  const fontsSettled = fontsLoaded || fontError != null;

  useEffect(() => {
    if (fontsSettled && process.env.EXPO_OS !== 'web') SplashScreen.hideAsync();
  }, [fontsSettled]);

  // 読み込みに失敗したときは、OS の書体のまま出す
  if (!fontsSettled && process.env.EXPO_OS !== 'web') return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PaperProvider theme={paperTheme}>
        <ThemeProvider value={navigationTheme}>
          <WebColorStyle />
          <QueryClientProvider client={queryClient}>
            <ExclusionRulesProvider>
              <ChainVerdictsProvider>
                <SearchConditionsProvider>
                  <Stack
                    screenOptions={{
                      headerBackButtonDisplayMode: 'minimal',
                      headerTitleStyle: headingStyle,
                      headerLargeTitleStyle: headingStyle,
                      contentStyle: { backgroundColor: colors.background },
                      // Web ではヘッダーのタイトルをページの title にも使う
                      headerTitle:
                        process.env.EXPO_OS === 'web'
                          ? (props) => <WebHeaderTitle {...props} />
                          : undefined,
                    }}
                  >
                    <Stack.Screen
                      name="index"
                      options={{
                        title: SITE_NAME,
                        // アプリ名のあとに小さい文字で説明を添える。iOS の大きいタイトルは
                        // 文字の大きさを分けられないので、通常のヘッダーにする。
                        // Web は上の headerTitle(WebHeaderTitle)が同じ見出しを出す
                        ...(process.env.EXPO_OS === 'web'
                          ? {}
                          : { headerTitle: (props) => <SiteHeaderTitle {...props} /> }),
                      }}
                    />
                    <Stack.Screen name="area/[level]" options={{ title: 'エリア' }} />
                    <Stack.Screen name="filters/[kind]" options={{ title: '絞り込み' }} />
                    <Stack.Screen name="filters/flags" options={{ title: 'こだわり' }} />
                    <Stack.Screen name="results" options={{ title: '検索結果' }} />
                    <Stack.Screen name="shop/[id]" options={{ title: '店舗詳細' }} />
                    <Stack.Screen name="exclusions/index" options={{ title: '除外の内訳' }} />
                    <Stack.Screen name="exclusions/[rule]" options={{ title: '除外した店' }} />
                    <Stack.Screen name="rules/index" options={{ title: '除外ルール' }} />
                    <Stack.Screen name="rules/keywords" options={{ title: '除外するキーワード' }} />
                    <Stack.Screen name="rules/shops" options={{ title: '除外した店' }} />
                    <Stack.Screen name="rules/brand-dictionary" options={{ title: 'チェーン店' }} />
                    <Stack.Screen name="about" options={{ title: 'このアプリについて' }} />
                    <Stack.Screen name="licenses" options={{ title: 'ライセンス' }} />
                    <Stack.Screen name="about-revenue" options={{ title: '収益について' }} />
                    <Stack.Screen name="privacy" options={{ title: 'プライバシーポリシー' }} />
                    <Stack.Screen name="support" options={{ title: '問い合わせ' }} />
                    <Stack.Screen name="+not-found" options={{ title: 'ページが見つかりません' }} />
                  </Stack>
                </SearchConditionsProvider>
              </ChainVerdictsProvider>
            </ExclusionRulesProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </PaperProvider>
    </GestureHandlerRootView>
  );
}
