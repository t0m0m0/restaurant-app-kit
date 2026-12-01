// 説明の段落を、グループ化したリストの中に並べる。収益について、プライバシーポリシーで使う
import { View } from 'react-native';

import { spacing } from '@/theme';

import { ThemedText } from './themed-text';

export function Paragraphs({ items }: { items: string[] }) {
  return (
    <View
      style={{
        gap: spacing.sm,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm + spacing.xs,
      }}
    >
      {items.map((text) => (
        <ThemedText key={text} selectable>
          {text}
        </ThemedText>
      ))}
    </View>
  );
}
