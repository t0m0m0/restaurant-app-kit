// 「いつも除外するお店」の区画の見た目。値と操作はすべて外から受け取る(rules-panel.tsx がルールにつなぐ)。
// 藍の面の上に、チェーン店、キーワード、個別に除外した店の3つを並べる
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ToggleSwitch } from '@/components/toggle-switch';
import type { KeywordRule } from '@/lib/exclusion';
import { minTouchSize, radius, spacing, useColors } from '@/theme';

import { KeywordChips } from './keyword-chips';

export const RULES_TITLE = 'いつも除外するお店';

export type RulesPanelViewProps = {
  /** 見出しを出すか。シートでは題名の帯に出すので出さない */
  title?: boolean;
  /** 四方を囲む(広い画面で横に並べるとき)。しないときは画面の端まで広げる */
  boxed?: boolean;
  chain: { on: boolean; disabled: boolean; brandCount: number; excludedCount?: number };
  onChainChange: (on: boolean) => void;
  onOpenBrands: () => void;
  keywords: readonly KeywordRule[];
  /** ルールの id ごとの、この検索で当たった件数。検索結果から開いたときだけ渡す */
  keywordCounts?: ReadonlyMap<string, number>;
  onRemoveKeyword: (rule: KeywordRule) => void;
  adding: boolean;
  onToggleAdd: () => void;
  input: {
    value: string;
    error: string | null;
    onChangeText: (text: string) => void;
    onSubmitEditing: (e: { nativeEvent: { text: string } }) => void;
    add: () => void;
  };
  shopRuleCount: number;
  onOpenShops: () => void;
  /** 保存に失敗したときの案内など、見出しの下に出すもの */
  notice?: ReactNode;
};

export function RulesPanelView({
  title = true,
  boxed = false,
  chain,
  onChainChange,
  onOpenBrands,
  keywords,
  keywordCounts,
  onRemoveKeyword,
  adding,
  onToggleAdd,
  input,
  shopRuleCount,
  onOpenShops,
  notice,
}: RulesPanelViewProps) {
  const colors = useColors();
  return (
    <View
      style={{
        backgroundColor: colors.excludeContainer,
        paddingHorizontal: spacing.md,
        paddingTop: title ? spacing.sm + spacing.xs : 0,
        paddingBottom: spacing.sm,
        borderRadius: boxed ? radius.md : 0,
        borderCurve: 'continuous',
      }}
    >
      {title ? (
        <ThemedText
          variant="heading"
          accessibilityRole="header"
          aria-level={2}
          style={{ color: colors.exclude }}
        >
          {RULES_TITLE}
        </ThemedText>
      ) : null}
      {notice}

      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 72 }}>
        <PanelButton
          label={`チェーン店、${chain.brandCount.toLocaleString('ja-JP')}ブランドの一覧`}
          hint="チェーン店とするブランドの一覧を開きます"
          onPress={onOpenBrands}
          style={{ flex: 1, paddingVertical: spacing.sm }}
        >
          <ThemedText variant="cardTitle">チェーン店</ThemedText>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <ThemedText variant="footnote" style={{ color: colors.excludeSecondary, flexShrink: 1 }}>
              {`${chain.brandCount.toLocaleString('ja-JP')}ブランドの一覧`}
            </ThemedText>
            <Icon name="chevron" size={16} color={colors.excludeSecondary} />
          </View>
        </PanelButton>
        {chain.excludedCount === undefined ? null : (
          <ThemedText variant="headline" style={{ fontVariant: ['tabular-nums'] }}>
            {`${chain.excludedCount.toLocaleString('ja-JP')}件`}
          </ThemedText>
        )}
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="チェーン店を除外"
          accessibilityState={{ checked: chain.on, disabled: chain.disabled }}
          // Web では accessibilityState が aria 属性にならないので、直接渡す
          aria-checked={chain.on}
          aria-disabled={chain.disabled}
          disabled={chain.disabled}
          onPress={() => onChainChange(!chain.on)}
          style={{
            minWidth: 56 + spacing.sm,
            minHeight: minTouchSize,
            alignItems: 'flex-end',
            justifyContent: 'center',
            opacity: chain.disabled ? 0.4 : 1,
          }}
        >
          <ToggleSwitch value={chain.on} tone="exclude" />
        </Pressable>
      </View>

      <Rule />
      <View style={{ paddingTop: spacing.sm + spacing.xs, paddingBottom: spacing.sm, gap: spacing.xs }}>
        <ThemedText variant="cardTitle" accessibilityRole="header" aria-level={3}>
          キーワード
        </ThemedText>
        <KeywordChips
          rules={keywords}
          counts={keywordCounts}
          adding={adding}
          onRemove={onRemoveKeyword}
          onToggleAdd={onToggleAdd}
        />
        {adding ? (
          <View style={{ gap: spacing.xs, paddingBottom: spacing.xs }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm }}>
              <View style={{ flexGrow: 1, flexBasis: 160 }}>
                <TextField
                  label="除外するキーワード"
                  hideLabel
                  placeholder="例: 焼肉、食べ放題"
                  value={input.value}
                  onChangeText={input.onChangeText}
                  onSubmitEditing={input.onSubmitEditing}
                  returnKeyType="done"
                  submitBehavior="submit"
                  autoFocus
                />
              </View>
              <Button title="追加" variant="exclude" onPress={input.add} />
            </View>
            {input.error ? (
              <ThemedText
                variant="subhead"
                selectable
                style={{ color: colors.error }}
                accessibilityLiveRegion="polite"
              >
                {input.error}
              </ThemedText>
            ) : null}
          </View>
        ) : null}
      </View>

      <Rule />
      {/* 0件のときも出す。個別に除外した店をどこで見るかを伝えるため */}
      <PanelButton
        label={`個別に除外した店、${shopRuleCount === 0 ? 'なし' : `${shopRuleCount}件`}`}
        hint="個別に除外した店の一覧を開きます"
        onPress={onOpenShops}
        style={{
          minHeight: 56,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          alignContent: 'center',
          justifyContent: 'space-between',
          columnGap: spacing.sm,
        }}
      >
        <ThemedText variant="cardTitle" style={{ flexShrink: 1 }}>
          個別に除外した店
        </ThemedText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <ThemedText variant="headline" style={{ fontVariant: ['tabular-nums'] }}>
            {shopRuleCount === 0 ? 'なし' : `${shopRuleCount.toLocaleString('ja-JP')}件`}
          </ThemedText>
          <Icon name="chevron" color={colors.excludeSecondary} />
        </View>
      </PanelButton>
    </View>
  );
}

function PanelButton({
  label,
  hint,
  style,
  onPress,
  children,
}: {
  label: string;
  hint: string;
  style: object;
  onPress: () => void;
  children: ReactNode;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [
        { minHeight: minTouchSize, justifyContent: 'center' },
        style,
        pressed ? { backgroundColor: colors.excludePressed } : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

function Rule() {
  const colors = useColors();
  return <View style={{ height: 1, backgroundColor: colors.excludeSeparator }} />;
}
