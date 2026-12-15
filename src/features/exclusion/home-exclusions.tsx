// ホームの「検索から外すお店」(フェーズ13)。除外ルールの画面を開かずに、チェーン店のオンオフと
// キーワードの追加・削除ができる。保存は除外ルールの画面と同じ処理(rules-context、keyword-adder)を使う。
// 削除のあとの「取り消す」のバーは、画面が出す(useRemoveWithUndo の undoBar)
import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, View } from 'react-native';

import { Button } from '@/components/button';
import { DisclosureRow, Section, ToggleRow } from '@/components/grouped-list';
import { Icon } from '@/components/icon';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import type { KeywordRule } from '@/lib/exclusion';
import { minTouchSize, radius, spacing, useColors } from '@/theme';

import { useKeywordAdder } from './keyword-adder';
import { useExclusionRules } from './rules-context';

/** キーワードのルールを、追加した順に並べたチップ。× でルールを削除する */
function KeywordChips({
  rules,
  onRemove,
  onEmptied,
}: {
  rules: KeywordRule[];
  onRemove: (rule: KeywordRule) => void;
  /** 最後のチップを消したとき。フォーカスの移し先を呼び出し側が決める */
  onEmptied: () => void;
}) {
  const colors = useColors();
  const chips = useRef(new Map<string, ComponentRef<typeof Pressable>>());
  if (rules.length === 0) return null;

  // 消したチップにあったフォーカスが行き場を失わないよう、となりのチップ(なければ追加の行)に移す
  function remove(rule: KeywordRule, index: number) {
    const next = rules[index + 1] ?? rules[index - 1];
    onRemove(rule);
    requestAnimationFrame(() => {
      const target = next ? chips.current.get(next.id) : undefined;
      if (target) target.focus();
      else onEmptied();
    });
  }

  return (
    <View
      accessibilityRole="list"
      accessibilityLabel="除外しているキーワード"
      style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.sm }}
    >
      {rules.map((rule, index) => (
        <Pressable
          key={rule.id}
          ref={(node) => {
            if (node) chips.current.set(rule.id, node);
            else chips.current.delete(rule.id);
          }}
          accessibilityRole="button"
          accessibilityLabel={`キーワード「${rule.value}」の除外を削除`}
          onPress={() => remove(rule, index)}
          // 見た目のチップは低く、押せる領域は 48 の高さにする(ChipGroup と同じ)
          style={{ minHeight: minTouchSize, justifyContent: 'center', maxWidth: '100%' }}
        >
          {({ pressed }) => (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.xs,
                minHeight: 36,
                paddingLeft: spacing.md,
                paddingRight: spacing.sm,
                paddingVertical: spacing.xs,
                borderRadius: radius.full,
                backgroundColor: pressed ? colors.placeholder : colors.tintContainer,
              }}
            >
              <ThemedText
                variant="headline"
                style={{ color: colors.onTintContainer, flexShrink: 1 }}
              >
                {rule.value}
              </ThemedText>
              <Icon name="close" size={18} color={colors.onTintContainer} />
            </View>
          )}
        </Pressable>
      ))}
    </View>
  );
}

export function HomeExclusions({ onRemoveKeyword }: { onRemoveKeyword: (rule: KeywordRule) => void }) {
  const router = useRouter();
  const colors = useColors();
  const { rules, loaded, saveFailed, setChainEnabled } = useExclusionRules();
  const keyword = useKeywordAdder();
  const [adding, setAdding] = useState(false);
  const addRow = useRef<ComponentRef<typeof View>>(null);
  const chainOn = rules.some((r) => r.type === 'chain' && r.enabled);
  // 追加した順(ルールの順)。除外ルールの画面は新しい順だが、ここは並びが動かないほうが見やすい
  const keywords = rules.filter((r): r is KeywordRule => r.type === 'keyword');

  return (
    <View style={{ gap: spacing.sm }}>
      <ThemedText
        variant="sectionTitle"
        accessibilityRole="header"
        style={{ paddingHorizontal: spacing.md }}
      >
        検索から外すお店
      </ThemedText>
      {saveFailed ? (
        <ThemedText selectable style={{ color: colors.error }} accessibilityLiveRegion="polite">
          除外ルールを端末に保存できませんでした。アプリを閉じるまでは使えますが、次に開いたときには残っていません。
        </ThemedText>
      ) : null}
      <Section>
        <ToggleRow
          label="チェーン店を外す"
          value={chainOn}
          // 端末から読み込む前に押すと、保存してあるルールの状態がわからないので待つ
          disabled={!loaded}
          onValueChange={setChainEnabled}
        />
        <View>
          <DisclosureRow
            ref={addRow}
            label="除外キーワードを追加"
            expanded={adding}
            onPress={() => setAdding((open) => !open)}
          />
          {adding ? (
            <View
              style={{
                paddingHorizontal: spacing.md,
                paddingBottom: spacing.md,
                gap: spacing.sm,
              }}
            >
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm }}>
                <View style={{ flexGrow: 1, flexBasis: 160 }}>
                  <TextField
                    label="除外するキーワード"
                    hideLabel
                    placeholder="例: 焼肉、食べ放題"
                    value={keyword.value}
                    onChangeText={keyword.onChangeText}
                    onSubmitEditing={keyword.onSubmitEditing}
                    returnKeyType="done"
                    submitBehavior="submit"
                    autoFocus
                  />
                </View>
                <Button title="追加" variant="secondary" onPress={keyword.add} />
              </View>
              {keyword.error ? (
                <ThemedText selectable style={{ color: colors.error }} accessibilityLiveRegion="polite">
                  {keyword.error}
                </ThemedText>
              ) : null}
            </View>
          ) : null}
        </View>
      </Section>
      <KeywordChips
        rules={keywords}
        onRemove={onRemoveKeyword}
        onEmptied={() => addRow.current?.focus()}
      />
      <ThemedText variant="footnote" style={{ paddingHorizontal: spacing.md }}>
        除外設定は次の検索にも使います。
      </ThemedText>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="除外ルールを管理"
        accessibilityHint="登録した店、キーワード、チェーン店の一覧を管理します"
        onPress={() => router.push('/rules')}
        style={({ pressed }) => ({
          minHeight: minTouchSize,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: spacing.md,
          gap: spacing.sm,
          borderRadius: radius.md,
          backgroundColor: pressed ? colors.placeholder : undefined,
        })}
      >
        <ThemedText style={{ flex: 1, color: colors.tint }}>除外ルールを管理</ThemedText>
        <Icon name="chevron" color={colors.tint} />
      </Pressable>
    </View>
  );
}
