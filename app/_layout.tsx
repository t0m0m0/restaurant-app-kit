import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { ThemeProvider } from 'expo-router/react-navigation';
import { useState } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { WebHeaderTitle } from '@/components/web-document-title';
import { ChainVerdictsProvider } from '@/features/chain/chain-context';
import { ExclusionRulesProvider } from '@/features/exclusion/rules-context';
import { SearchConditionsProvider } from '@/features/search/conditions';
import { prefetchAppConfig } from '@/features/shop/config';
import { WebColorStyle, navigationTheme, useColors } from '@/theme';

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
  // Android ではテーマが変わったときに色を引き直すため、ここで購読する
  const scheme = useColorScheme();
  const [queryClient] = useState(createQueryClient);
  const colors = useColors();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={navigationTheme(scheme)}>
        <WebColorStyle />
        <QueryClientProvider client={queryClient}>
          <ExclusionRulesProvider>
            <ChainVerdictsProvider>
              <SearchConditionsProvider>
                <Stack
                  screenOptions={{
                    headerBackButtonDisplayMode: 'minimal',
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
                      title: 'お店を探す',
                      // 大きいタイトルは iOS の作法。Android と Web では通常のヘッダーにする
                      headerLargeTitleEnabled: process.env.EXPO_OS === 'ios',
                    }}
                  />
                  <Stack.Screen name="area/[level]" options={{ title: 'エリア' }} />
                  <Stack.Screen name="range" options={{ title: '範囲' }} />
                  <Stack.Screen name="budget" options={{ title: '予算の上限' }} />
                  <Stack.Screen name="results" options={{ title: '検索結果' }} />
                  <Stack.Screen name="shop/[id]" options={{ title: '店舗詳細' }} />
                  <Stack.Screen name="exclusions" options={{ title: '除外の内訳' }} />
                  <Stack.Screen name="rules/index" options={{ title: '除外ルール' }} />
                  <Stack.Screen name="rules/new-group" options={{ title: 'グループを作る' }} />
                  <Stack.Screen name="rules/[id]" options={{ title: 'ルールの編集' }} />
                  <Stack.Screen name="rules/chain-threshold" options={{ title: '店の数のしきい値' }} />
                  <Stack.Screen name="licenses" options={{ title: 'ライセンス' }} />
                  <Stack.Screen name="about-revenue" options={{ title: '収益について' }} />
                  <Stack.Screen name="privacy" options={{ title: 'プライバシーポリシー' }} />
                  <Stack.Screen name="support" options={{ title: '問い合わせ' }} />
                </Stack>
              </SearchConditionsProvider>
            </ChainVerdictsProvider>
          </ExclusionRulesProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
