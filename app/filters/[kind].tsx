// ジャンル、クレジットカード、特集の選択画面。マスタから複数選べる
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { AccessibilityInfo, FlatList, View } from 'react-native';

import { Button } from '@/components/button';
import { ChoiceRow } from '@/components/grouped-list';
import { LoadingState, MessageState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { errorMessage } from '@/features/search/api';
import { useSearchConditions } from '@/features/search/conditions';
import { useMasters } from '@/features/search/queries';
import { MASTER_KINDS, type MasterKind } from '@/lib/api-types';
import { MAX_CODES, type SearchFilters } from '@/lib/search-conditions';
import { radius, readableContent, spacing, useColors, useScrollBottomInset } from '@/theme';

type CodeField = 'genres' | 'creditCards' | 'specials';

const KINDS: Record<MasterKind, { title: string; field: CodeField; note?: string }> = {
  genre: { title: 'ジャンル', field: 'genres' },
  credit_card: { title: 'クレジットカード', field: 'creditCards' },
  special: {
    title: '特集',
    field: 'specials',
    note: '特集は、ホットペッパーが「記念日におすすめ」「飲み放題が安い」のようにお店をまとめたものです。選んだ特集すべてに当てはまる店だけを探します。',
  },
};

function isKind(value: unknown): value is MasterKind {
  return (MASTER_KINDS as readonly unknown[]).includes(value);
}

export default function MasterChoiceScreen() {
  const params = useLocalSearchParams<{ kind: string }>();
  const kind: MasterKind = isKind(params.kind) ? params.kind : 'genre';
  const { title, field, note } = KINDS[kind];
  const { filters, updateFilters } = useSearchConditions();
  const { data, error, isLoading, refetch } = useMasters(kind);
  const colors = useColors();
  const bottomInset = useScrollBottomInset();
  const selected = filters[field];

  const atLimit = selected.length >= MAX_CODES;

  // iOS は accessibilityLiveRegion が効かないので、上限に達したことを読み上げで伝える
  useEffect(() => {
    if (atLimit) {
      AccessibilityInfo.announceForAccessibility(
        `上限の${MAX_CODES}件に達しました。ほかを選ぶには選択を外してください`,
      );
    }
  }, [atLimit]);

  function toggle(code: string) {
    // 上限を超えて選べないようにする。タッチだけでなく、キーボードでも止める
    if (!selected.includes(code) && selected.length >= MAX_CODES) return;
    const next = selected.includes(code) ? selected.filter((c) => c !== code) : [...selected, code];
    updateFilters({ [field]: next } as Partial<SearchFilters>);
  }

  const header = <Stack.Screen options={{ title }} />;

  if (data === undefined) {
    return (
      <>
        {header}
        {error ? (
          <MessageState
            title={`${title}を読み込めませんでした`}
            message={errorMessage(error)}
            actionTitle="再読み込み"
            onAction={() => refetch()}
          />
        ) : isLoading ? (
          <LoadingState label={`${title}を読み込んでいます`} />
        ) : null}
      </>
    );
  }

  const last = data.items.length - 1;

  return (
    <>
      {header}
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readableContent,
          padding: spacing.md,
          paddingBottom: spacing.md + bottomInset,
        }}
        data={data.items}
        keyExtractor={(item) => item.code}
        ListHeaderComponent={
          <View style={{ gap: spacing.sm, paddingBottom: spacing.md }}>
            {note ? <ThemedText variant="footnote">{note}</ThemedText> : null}
            <ThemedText
              variant="footnote"
              accessibilityLiveRegion="polite"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {atLimit
                ? `${selected.length}件を選んでいます。上限の${MAX_CODES}件に達したので、ほかを選ぶには選択を外してください`
                : `${selected.length}件を選んでいます(最大${MAX_CODES}件)`}
            </ThemedText>
            <Button
              title="選択を解除"
              variant="secondary"
              disabled={selected.length === 0}
              onPress={() => updateFilters({ [field]: [] } as Partial<SearchFilters>)}
            />
          </View>
        }
        ListEmptyComponent={<MessageState title={`選べる${title}がありません`} />}
        renderItem={({ item, index }) => {
          const checked = selected.includes(item.code);
          return (
            <View
              style={{
                backgroundColor: colors.groupedRow,
                borderTopLeftRadius: index === 0 ? radius.md : 0,
                borderTopRightRadius: index === 0 ? radius.md : 0,
                borderBottomLeftRadius: index === last ? radius.md : 0,
                borderBottomRightRadius: index === last ? radius.md : 0,
                borderCurve: 'continuous',
                overflow: 'hidden',
                // 上限に達したら、選んでいない行は押せないことを見た目でも示す
                opacity: atLimit && !checked ? 0.4 : 1,
              }}
            >
              <ChoiceRow
                label={item.name}
                role="checkbox"
                selected={checked}
                disabled={atLimit && !checked}
                onPress={() => toggle(item.code)}
              />
            </View>
          );
        }}
        ItemSeparatorComponent={() => (
          <View style={{ backgroundColor: colors.groupedRow }}>
            <View style={{ height: 1, marginLeft: spacing.md, backgroundColor: colors.separator }} />
          </View>
        )}
      />
    </>
  );
}
