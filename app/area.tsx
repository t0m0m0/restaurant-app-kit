// エリア選択画面。大エリア → 中エリア →(任意で)小エリア の順に選ぶ。
import { useQuery } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Row, StateMessage, Text } from '@/components/ui';
import { fetchAreas, type AreaLevel } from '@/client/api';
import { updateSearchState } from '@/client/search-state';
import type { Area } from '@/lib/types';
import { space, useTheme } from '@/theme';

const TITLES: Record<AreaLevel, string> = { large: '大エリア', middle: '中エリア', small: '小エリア' };

export default function AreaScreen() {
  const { colors } = useTheme();
  const [large, setLarge] = useState<Area | null>(null);
  const [middle, setMiddle] = useState<Area | null>(null);

  const level: AreaLevel = !large ? 'large' : !middle ? 'middle' : 'small';
  const parent = level === 'middle' ? large?.code : level === 'small' ? middle?.code : undefined;

  const query = useQuery({
    queryKey: ['areas', level, parent ?? null],
    queryFn: ({ signal }) => fetchAreas(level, parent, signal),
    staleTime: 24 * 60 * 60 * 1000 - 60 * 1000,
  });

  function choose(area: Area | null) {
    if (level === 'large') return setLarge(area);
    if (level === 'middle') return setMiddle(area);
    if (large && middle) {
      updateSearchState({ mode: 'area', area: { large, middle, small: area } });
      router.back();
    }
  }

  function back() {
    if (middle) setMiddle(null);
    else if (large) setLarge(null);
    else router.back();
  }

  const breadcrumb = [large?.name, middle?.name].filter(Boolean).join(' › ');

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: `${TITLES[level]}を選ぶ` }} />
      <View style={{ padding: space.lg, gap: space.sm, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Text variant="footnote" tone="secondary">
          {`手順 ${level === 'large' ? 1 : level === 'middle' ? 2 : 3} / 3`}
        </Text>
        {breadcrumb ? <Text accessibilityLabel={`選んだエリア: ${breadcrumb}`}>{breadcrumb}</Text> : null}
        {large ? <Button variant="secondary" label="ひとつ前に戻る" onPress={back} /> : null}
        {level === 'small' ? (
          <Button label={`${middle?.name ?? ''}全体で探す`} accessibilityHint="小エリアを選ばずに、この中エリア全体を検索します" onPress={() => choose(null)} />
        ) : null}
      </View>

      {query.isPending ? (
        <StateMessage title="読み込み中" />
      ) : query.isError ? (
        <StateMessage
          title="エリアを読み込めませんでした"
          message={query.error.message}
          action={<Button variant="secondary" label="もう一度読み込む" onPress={() => query.refetch()} />}
        />
      ) : (
        <FlatList
          data={query.data.areas}
          keyExtractor={(area) => area.code}
          renderItem={({ item }) => <Row title={item.name} onPress={() => choose(item)} />}
          ListEmptyComponent={<StateMessage title={`${TITLES[level]}がありません`} />}
        />
      )}
    </SafeAreaView>
  );
}
