// チェーン判定の、店の数のしきい値の選択画面
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ChoiceList } from '@/components/choice-list';
import { MessageState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { useExclusionRules } from '@/features/exclusion/rules-context';
import { spacing } from '@/theme';

const THRESHOLDS = [2, 3, 5, 10, 20, 50];

const choices = THRESHOLDS.map((n) => ({ key: String(n), label: `${n}店以上`, value: n }));

export default function ChainThresholdScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { rules, updateRule } = useExclusionRules();
  const rule = rules.find((r) => r.id === id);

  if (!rule || rule.type !== 'chain') {
    return (
      <MessageState
        title="ルールがありません"
        message="チェーン店の除外をまだオンにしていないか、読み込んでいません。"
        actionTitle="戻る"
        onAction={() => router.back()}
      />
    );
  }

  return (
    <ChoiceList<number>
      choices={choices}
      selectedKey={String(rule.threshold)}
      header={
        <ThemedText
          variant="subhead"
          style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.md }}
        >
          全国で同じブランド名の店がこの数以上あると、チェーン店とします。辞書にあるブランドは、店の数によらずチェーン店です。
        </ThemedText>
      }
      onSelect={(threshold) => {
        updateRule({ ...rule, threshold });
        router.back();
      }}
    />
  );
}
