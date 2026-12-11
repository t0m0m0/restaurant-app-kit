// 除外ルールの管理。キーワードの追加と削除、除外した店の一覧と削除、チェーン店の除外の設定。
// ルールごとの詳細の画面は作らず、削除はこの一覧の各行でする。削除の直後に「取り消す」のバーを出す。キーワードと店にオンオフはない(チェーン店だけオンオフがある)。
// キーワードと除外した店は新しい順で数件だけ出し、全件は「すべてのキーワード」「すべての除外した店」の画面で見る。
// 設定画面なので店舗データは出さない(除外した店はユーザーが付けたラベルで出す)。クレジットも出さない
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { AccessibilityInfo, ScrollView, View } from 'react-native';

import { Button } from '@/components/button';
import { NavigationRow, Section } from '@/components/grouped-list';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ChainRuleSections } from '@/features/chain/chain-rule-form';
import {
  KEYWORD_PREVIEW_COUNT,
  KeywordRuleRow,
  useKeywordRules,
} from '@/features/exclusion/keyword-rows';
import { useRemoveWithUndo } from '@/features/exclusion/remove-with-undo';
import { SHOP_PREVIEW_COUNT, ShopRuleRow, useShopRules } from '@/features/exclusion/shop-rows';
import { newRuleId, useExclusionRules } from '@/features/exclusion/rules-context';
import {
  createKeywordRule,
  normalizeText,
  type ChainRule,
} from '@/lib/exclusion';
import { pageMetadata } from '@/lib/seo';
import { readableContent, spacing, useColors, useScrollBottomInset } from '@/theme';

function EmptyRow({ text }: { text: string }) {
  return (
    <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm + spacing.xs }}>
      <ThemedText variant="subhead">{text}</ThemedText>
    </View>
  );
}

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('rules/index');
}

export default function RulesScreen() {
  const router = useRouter();
  const bottomInset = useScrollBottomInset();
  const colors = useColors();
  const { rules, setEnabled, addRule, saveFailed } = useExclusionRules();
  const [keyword, setKeyword] = useState('');
  const [keywordError, setKeywordError] = useState<string | null>(null);

  const keywords = useKeywordRules();
  const shops = useShopRules();
  const { remove, undoBar, visible } = useRemoveWithUndo();
  const chainRule = rules.find((r): r is ChainRule => r.type === 'chain');

  function addKeyword() {
    const value = keyword.trim();
    let error: string | null = null;
    if (normalizeText(value) === '') {
      error = '除外するキーワードを入力してください';
    } else if (keywords.some((r) => normalizeText(r.value) === normalizeText(value))) {
      error = `「${value}」はもう追加しています`;
    }
    setKeywordError(error);
    if (error) {
      AccessibilityInfo.announceForAccessibility(error);
      return;
    }
    addRule(createKeywordRule(newRuleId(), value));
    setKeyword('');
    AccessibilityInfo.announceForAccessibility(`「${value}」を含む店を除外します`);
  }

  // チェーン除外のルールは1つだけ。初めてオンにしたときに作る
  function setChainEnabled(enabled: boolean) {
    if (chainRule) {
      setEnabled(chainRule.id, enabled);
    } else if (enabled) {
      addRule({ id: newRuleId(), type: 'chain', enabled: true });
    }
  }

  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          ...readableContent,
          padding: spacing.md,
          // 取り消しのバーが最後の行を隠さないように、バーのぶん空ける(検索結果と同じ)
          paddingBottom: spacing.md + (visible ? 120 : 0) + bottomInset,
          gap: spacing.lg,
        }}
      >
        {saveFailed ? (
          <ThemedText selectable style={{ color: colors.error }} accessibilityLiveRegion="polite">
            除外ルールを端末に保存できませんでした。アプリを閉じるまでは使えますが、次に開いたときには残っていません。
          </ThemedText>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          <TextField
            label="除外するキーワード"
            placeholder="例: 居酒屋、もつ鍋"
            value={keyword}
            onChangeText={(t) => {
              setKeyword(t);
              if (keywordError) setKeywordError(null);
            }}
            // 空のまま確定キーを押したときは、キーボードを閉じるだけにする
            onSubmitEditing={() => (normalizeText(keyword) === '' ? undefined : addKeyword())}
            returnKeyType="done"
            submitBehavior="blurAndSubmit"
          />
          {keywordError ? (
            <ThemedText selectable style={{ color: colors.error, paddingHorizontal: spacing.md }}>
              {keywordError}
            </ThemedText>
          ) : null}
          <Button title="キーワードを追加" variant="secondary" onPress={addKeyword} />
        </View>
        <Section
          title="キーワードで除外"
        >
          {keywords.length === 0 ? <EmptyRow text="まだありません" /> : null}
          {keywords.slice(0, KEYWORD_PREVIEW_COUNT).map((rule) => (
            <KeywordRuleRow key={rule.id} rule={rule} onDelete={remove} />
          ))}
          {keywords.length > KEYWORD_PREVIEW_COUNT ? (
            <NavigationRow
              label="すべてのキーワード"
              value={`${keywords.length}件`}
              onPress={() => router.push('/rules/keywords')}
            />
          ) : null}
        </Section>

        <Section title="除外した店">
          {shops.length === 0 ? <EmptyRow text="まだありません" /> : null}
          {shops.slice(0, SHOP_PREVIEW_COUNT).map((rule) => (
            <ShopRuleRow key={rule.id} rule={rule} onDelete={remove} />
          ))}
          {shops.length > SHOP_PREVIEW_COUNT ? (
            <NavigationRow
              label="すべての除外した店"
              value={`${shops.length}件`}
              onPress={() => router.push('/rules/shops')}
            />
          ) : null}
        </Section>

        <ChainRuleSections rule={chainRule} onEnabledChange={setChainEnabled} />
      </ScrollView>
      {undoBar}
    </>
  );
}
