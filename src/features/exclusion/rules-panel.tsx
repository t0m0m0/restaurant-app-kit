// 「いつも除外するお店」の区画(フェーズ13、15、18)。ホーム、検索結果から開くシート、広い画面の検索結果の左に置く。
// チェーン店のオンオフ、キーワードの追加と削除をここでし、ブランドの一覧と個別に除外した店の一覧はここから開く。
// 削除のあとの「取り消す」のバーは、画面が出す(useRemoveWithUndo の undoBar)
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { BRAND_NAMES } from '@/features/chain/dictionary';
import type { ExclusionBreakdown, KeywordRule } from '@/lib/exclusion';
import { spacing, useColors } from '@/theme';

import { useKeywordAdder } from './keyword-adder';
import { RulesPanelView } from './rules-panel-view';
import { useExclusionRules } from './rules-context';

export function RulesPanel({
  breakdown,
  onRemoveKeyword,
  title,
  boxed,
}: {
  /** この検索で当たった件数。検索結果から開いたときだけ渡し、ルールの横に件数を出す */
  breakdown?: ExclusionBreakdown;
  onRemoveKeyword: (rule: KeywordRule) => void;
  title?: boolean;
  boxed?: boolean;
}) {
  const router = useRouter();
  const colors = useColors();
  const { rules, loaded, saveFailed, setChainEnabled } = useExclusionRules();
  const input = useKeywordAdder();
  const [adding, setAdding] = useState(false);
  const counts = useMemo(
    () => (breakdown ? new Map(breakdown.byRule.map((b) => [b.rule.id, b.count])) : undefined),
    [breakdown],
  );
  const chain = rules.find((r) => r.type === 'chain');

  return (
    <RulesPanelView
      title={title}
      boxed={boxed}
      chain={{
        on: chain?.enabled === true,
        // 端末から読み込む前に押すと、保存してあるルールの状態がわからないので待つ
        disabled: !loaded,
        brandCount: BRAND_NAMES.length,
        excludedCount: counts ? (chain ? (counts.get(chain.id) ?? 0) : 0) : undefined,
      }}
      onChainChange={setChainEnabled}
      onOpenBrands={() => router.push('/rules/brand-dictionary')}
      keywords={rules.filter((r): r is KeywordRule => r.type === 'keyword')}
      keywordCounts={counts}
      onRemoveKeyword={onRemoveKeyword}
      adding={adding}
      onToggleAdd={() => setAdding((open) => !open)}
      input={input}
      shopRuleCount={rules.filter((r) => r.type === 'shop_id').length}
      onOpenShops={() => router.push('/rules/shops')}
      notice={
        saveFailed ? (
          <ThemedText
            variant="subhead"
            selectable
            style={{ color: colors.error, paddingTop: spacing.xs }}
            accessibilityLiveRegion="polite"
          >
            除外ルールを端末に保存できませんでした。アプリを閉じるまでは使えますが、次に開いたときには残っていません。
          </ThemedText>
        ) : null
      }
    />
  );
}
