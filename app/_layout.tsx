import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { useState } from 'react';
import { useColorScheme } from 'react-native';

import { SearchConditionsProvider } from '@/features/search/conditions';
import { WebColorStyle, useColors } from '@/theme';

// 店舗データはメモリにだけ持ち、端末に保存しない。ガイドラインの「24時間以内に破棄」より短くしている
function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5,
        gcTime: 1000 * 60 * 30,
        retry: 1,
      },
    },
  });
}

export default function RootLayout() {
  // Android ではテーマが変わったときに色を引き直すため、ここで購読する
  const scheme = useColorScheme();
  const [queryClient] = useState(createQueryClient);
  const colors = useColors();

  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <WebColorStyle />
      <QueryClientProvider client={queryClient}>
        <SearchConditionsProvider>
          <Stack
            screenOptions={{
              headerBackButtonDisplayMode: 'minimal',
              contentStyle: { backgroundColor: colors.background },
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
          </Stack>
        </SearchConditionsProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
