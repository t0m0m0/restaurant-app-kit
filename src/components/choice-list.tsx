// 選択肢を縦に並べ、1つを選ぶ画面の中身。エリア、範囲、予算の選択で使う
import type { ReactElement } from 'react';
import { FlatList, View } from 'react-native';

import { radius, readableContent, spacing, useColors } from '@/theme';

import { ChoiceRow } from './grouped-list';

export type Choice<T> = { key: string; label: string; value: T };

export function ChoiceList<T>({
  choices,
  selectedKey,
  onSelect,
  header,
  empty,
}: {
  choices: readonly Choice<T>[];
  selectedKey: string | undefined;
  onSelect: (value: T) => void;
  header?: ReactElement;
  empty?: ReactElement;
}) {
  const last = choices.length - 1;
  const colors = useColors();
  return (
    <FlatList
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readableContent, padding: spacing.md }}
      data={choices}
      keyExtractor={(c) => c.key}
      accessibilityRole="radiogroup"
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      renderItem={({ item, index }) => (
        <View
          style={{
            backgroundColor: colors.groupedRow,
            borderTopLeftRadius: index === 0 ? radius.md : 0,
            borderTopRightRadius: index === 0 ? radius.md : 0,
            borderBottomLeftRadius: index === last ? radius.md : 0,
            borderBottomRightRadius: index === last ? radius.md : 0,
            borderCurve: 'continuous',
            overflow: 'hidden',
          }}
        >
          <ChoiceRow
            label={item.label}
            selected={item.key === selectedKey}
            onPress={() => onSelect(item.value)}
          />
        </View>
      )}
      ItemSeparatorComponent={() => (
        <View style={{ backgroundColor: colors.groupedRow }}>
          <View style={{ height: 1, marginLeft: spacing.md, backgroundColor: colors.separator }} />
        </View>
      )}
    />
  );
}
