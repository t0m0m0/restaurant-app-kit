import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { ThemeProvider } from 'expo-router/react-navigation';
import { useState } from 'react';
import { Appearance } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';

import { SiteHeaderTitle } from '@/components/site-header-title';
import { WebHeaderTitle } from '@/components/web-document-title';
import { ChainVerdictsProvider } from '@/features/chain/chain-context';
import { ExclusionRulesProvider } from '@/features/exclusion/rules-context';
import { SearchConditionsProvider } from '@/features/search/conditions';
import { prefetchAppConfig } from '@/features/shop/config';
import { PAGES } from '@/lib/seo';
import { WebColorStyle, navigationTheme, paperTheme, useColors } from '@/theme';

if (process.env.EXPO_OS !== 'web') {
  Appearance.setColorScheme('light');
}

// ヘッダーの題名は OS の書体の太字。Web と Android の標準は太さが足りず、本文と見分けにくい
const headingStyle = { fontWeight: '700' } as const;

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
                        title: PAGES.index.title,
                        // アプリ名のあとに小さい文字で説明を添える。iOS の大きいタイトルは
                        // 文字の大きさを分けられないので、通常のヘッダーにする。
                        // Web は上の headerTitle(WebHeaderTitle)が同じ見出しを出す
                        ...(process.env.EXPO_OS === 'web'
                          ? {}
                          : { headerTitle: (props) => <SiteHeaderTitle {...props} /> }),
                      }}
                    />
                    <Stack.Screen name="area/[level]" options={{ title: PAGES['area/[level]'].title }} />
                    <Stack.Screen name="filters/[kind]" options={{ title: PAGES['filters/[kind]'].title }} />
                    <Stack.Screen name="filters/flags" options={{ title: PAGES['filters/flags'].title }} />
                    <Stack.Screen name="results" options={{ title: PAGES['results'].title }} />
                    <Stack.Screen name="edit-conditions" options={{ title: PAGES['edit-conditions'].title }} />
                    <Stack.Screen name="shop/[id]" options={{ title: PAGES['shop/[id]'].title }} />
                    <Stack.Screen name="exclusions/index" options={{ title: PAGES['exclusions/index'].title }} />
                    <Stack.Screen name="exclusions/[rule]" options={{ title: PAGES['exclusions/[rule]'].title }} />
                    <Stack.Screen name="rules/index" options={{ title: PAGES['rules/index'].title }} />
                    <Stack.Screen name="rules/keywords" options={{ title: PAGES['rules/keywords'].title }} />
                    <Stack.Screen name="rules/shops" options={{ title: PAGES['rules/shops'].title }} />
                    <Stack.Screen name="rules/brand-dictionary" options={{ title: PAGES['rules/brand-dictionary'].title }} />
                    <Stack.Screen name="about" options={{ title: PAGES['about'].title }} />
                    <Stack.Screen name="licenses" options={{ title: PAGES['licenses'].title }} />
                    <Stack.Screen name="about-revenue" options={{ title: PAGES['about-revenue'].title }} />
                    <Stack.Screen name="privacy" options={{ title: PAGES['privacy'].title }} />
                    <Stack.Screen name="support" options={{ title: PAGES['support'].title }} />
                    <Stack.Screen name="+not-found" options={{ title: PAGES['+not-found'].title }} />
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
