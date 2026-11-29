import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { AppState, Platform } from 'react-native';

import { useTheme } from '@/theme';

// React Native ではアプリが前面に戻ったことを TanStack Query に伝える。古い検索結果を取り直すため
if (Platform.OS !== 'web') {
  focusManager.setEventListener((setFocused) => {
    const subscription = AppState.addEventListener('change', (status) => setFocused(status === 'active'));
    return () => subscription.remove();
  });
}

export default function RootLayout() {
  const { scheme, colors } = useTheme();
  // 店舗データのキャッシュはメモリ上だけ。24時間以内に破棄する規約より十分短くする
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 5 * 60 * 1000, gcTime: 30 * 60 * 1000, retry: 1 } },
      }),
  );
  const navTheme = scheme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        value={{
          ...navTheme,
          colors: { ...navTheme.colors, background: colors.background, card: colors.background, text: colors.text, primary: colors.accent },
        }}
      >
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
          <Stack.Screen name="index" options={{ title: 'お店を探す' }} />
          <Stack.Screen name="area" options={{ title: 'エリアを選ぶ' }} />
          <Stack.Screen name="results" options={{ title: '検索結果' }} />
          <Stack.Screen name="shop/[id]" options={{ title: '店舗の詳細' }} />
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
