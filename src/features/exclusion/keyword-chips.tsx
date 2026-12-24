// 除外しているキーワードの札と、「追加」の札。札を押すと、そのキーワードの除外を削除する
import { useRef, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import type { KeywordRule } from '@/lib/exclusion';
import { minTouchSize, radius, spacing, useColors } from '@/theme';

export function KeywordChips({
  rules,
  counts,
  adding,
  onRemove,
  onToggleAdd,
}: {
  /** 追加した順。並びが動かないほうが見やすい */
  rules: readonly KeywordRule[];
  /** ルールの id ごとの、この検索で当たった件数。検索結果から開いたときだけ渡す */
  counts?: ReadonlyMap<string, number>;
  /** 入力欄を開いているか */
  adding: boolean;
  onRemove: (rule: KeywordRule) => void;
  onToggleAdd: () => void;
}) {
  const colors = useColors();
  const chips = useRef(new Map<string, ComponentRef<typeof Pressable>>());
  const addChip = useRef<ComponentRef<typeof View>>(null);

  // 消した札にあったフォーカスが行き場を失わないよう、となりの札(なければ「追加」)に移す
  function remove(rule: KeywordRule, index: number) {
    const next = rules[index + 1] ?? rules[index - 1];
    onRemove(rule);
    requestAnimationFrame(() => {
      const target = next ? chips.current.get(next.id) : undefined;
      (target ?? addChip.current)?.focus();
    });
  }

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.sm }}>
      {rules.map((rule, index) => {
        const text = counts ? `${rule.value} ${counts.get(rule.id) ?? 0}件` : rule.value;
        return (
          <ChipButton
            key={rule.id}
            ref={(node) => {
              if (node) chips.current.set(rule.id, node);
              else chips.current.delete(rule.id);
            }}
            label={`${text}、このキーワードの除外を削除`}
            onPress={() => remove(rule, index)}
            filled
          >
            <ThemedText
              variant="headline"
              style={{ color: colors.onExclude, flexShrink: 1, fontVariant: ['tabular-nums'] }}
            >
              {text}
            </ThemedText>
            <Icon name="close" size={18} color={colors.onExclude} />
          </ChipButton>
        );
      })}
      <ChipButton ref={addChip} label="除外キーワードを追加" expanded={adding} onPress={onToggleAdd}>
        <Icon name={adding ? 'minus' : 'plus'} size={18} color={colors.exclude} />
        <ThemedText variant="headline" style={{ color: colors.exclude }}>
          追加
        </ThemedText>
      </ChipButton>
    </View>
  );
}

function ChipButton({
  label,
  filled = false,
  expanded,
  ref,
  onPress,
  children,
}: {
  label: string;
  /** 藍の面にする。しないときは白い面に枠線 */
  filled?: boolean;
  expanded?: boolean;
  ref?: Ref<ComponentRef<typeof View>>;
  onPress: () => void;
  children: ReactNode;
}) {
  const colors = useColors();
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded }}
      aria-expanded={expanded}
      onPress={onPress}
      // 見た目の札は低く、押せる領域は 48 の高さにする(ChipGroup と同じ)
      style={{ minHeight: minTouchSize, justifyContent: 'center', maxWidth: '100%' }}
    >
      {({ pressed }) => (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs + 2,
            minHeight: 38,
            paddingLeft: filled ? spacing.sm + spacing.xs : spacing.sm,
            paddingRight: filled ? spacing.sm : spacing.sm + spacing.xs,
            paddingVertical: spacing.xs,
            borderRadius: radius.sm,
            borderCurve: 'continuous',
            borderWidth: 1,
            borderColor: filled ? colors.exclude : colors.excludeOutline,
            backgroundColor: filled ? colors.exclude : colors.background,
            opacity: pressed ? 0.75 : 1,
          }}
        >
          {children}
        </View>
      )}
    </Pressable>
  );
}
