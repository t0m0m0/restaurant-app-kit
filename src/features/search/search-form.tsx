// 検索の条件のフォーム(フェーズ13、18)。「今回の条件」の区画の中身で、場所、距離かエリア、予算上限、絞り込みを並べる。
// ホーム、検索結果から開く条件の変更のシート(フェーズ14)、広い画面の検索結果の左で同じものを使う。
// 除外の設定はここに置かない(除外は検索ごとの条件ではなく、変えても探し直さない)。
// 「この条件で探す」のボタンは、置く場所が画面ごとに違うので、ここには入れない
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { FieldButton, FieldRow } from '@/components/field-row';
import { NavigationRow } from '@/components/grouped-list';
import { SegmentedButtons } from '@/components/segmented-buttons';
import { SelectField } from '@/components/select-field';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { RANGE_METERS } from '@/lib/api-types';
import { BUDGET_LIMIT_OPTIONS } from '@/lib/budget';
import { summarizeConditions } from '@/lib/condition-summary';
import { MAX_KEYWORD_LENGTH } from '@/lib/search-conditions';
import { radius, spacing, useColors } from '@/theme';

import { AreaDropdowns } from './area-dropdowns';
import { useSearchConditions, type PlaceMode } from './conditions';
import { formatBudgetLimit, formatRange } from './format';
import { useMasterNames } from './master-names';

export const CONDITIONS_TITLE = '今回の条件';

const modeSegments = [
  { value: 'current' as PlaceMode, label: '現在地の近く' },
  { value: 'area' as PlaceMode, label: 'エリアを選ぶ' },
];

const rangeChoices = RANGE_METERS.map((meters) => ({
  key: String(meters),
  label: formatRange(meters),
  value: meters,
}));

const budgetChoices = [
  { key: 'none', label: formatBudgetLimit(null), value: null },
  ...BUDGET_LIMIT_OPTIONS.map((yen) => ({ key: String(yen), label: formatBudgetLimit(yen), value: yen })),
];

function countLabel(count: number): string {
  return count === 0 ? '指定なし' : `${count}件`;
}

/** キーワード(絞り込み)、ジャンル、こだわりを1つの開閉する欄にまとめる。閉じていても検索に使う */
function MoreFilters() {
  const router = useRouter();
  const colors = useColors();
  const { filters, updateFilters } = useSearchConditions();
  const [open, setOpen] = useState(false);
  const names = useMasterNames(filters);
  // 予算は上の行にあるので要約に入れない
  const summary = summarizeConditions({ budgetLimit: null, filters }, { includeBudget: false, names });

  return (
    <View style={{ gap: spacing.xs }}>
      <FieldRow label="絞り込み">
        <FieldButton
          label="絞り込み"
          value={summary === '' ? undefined : summary}
          placeholder="店名・ジャンル・こだわり"
          expanded={open}
          onPress={() => setOpen((v) => !v)}
        />
      </FieldRow>
      {open ? (
        <View
          style={{
            borderWidth: 1,
            borderColor: colors.outline,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            overflow: 'hidden',
          }}
        >
          <View
            style={{ padding: spacing.sm + spacing.xs, gap: spacing.xs }}
          >
            <TextField
              label="キーワード"
              hideLabel
              placeholder="探したいキーワード"
              accessibilityHint="店名、住所、駅名などで探します。空白で区切ると、すべての語を含む店に絞ります"
              value={filters.keyword}
              maxLength={MAX_KEYWORD_LENGTH}
              returnKeyType="done"
              onChangeText={(keyword) => updateFilters({ keyword })}
            />
            <ThemedText variant="footnote">
              店名、住所、駅名などで探します。空白で区切ると、すべての語を含む店に絞ります。
            </ThemedText>
          </View>
          <View style={{ height: 1, backgroundColor: colors.separator }} />
          <NavigationRow
            label="ジャンル"
            value={countLabel(filters.genres.length)}
            onPress={() => router.push({ pathname: '/filters/[kind]', params: { kind: 'genre' } })}
          />
          <View style={{ height: 1, backgroundColor: colors.separator }} />
          <NavigationRow
            label="こだわり"
            value={countLabel(filters.flags.length)}
            accessibilityHint="個室、飲み放題、禁煙席などを選びます"
            onPress={() => router.push('/filters/flags')}
          />
        </View>
      ) : null}
    </View>
  );
}

export function SearchForm({
  title = true,
  onModeChange,
}: {
  /** 見出しを出すか。シートでは題名の帯に出すので出さない */
  title?: boolean;
  onModeChange?: (mode: PlaceMode) => void;
}) {
  const conditions = useSearchConditions();
  const { mode, range, budgetLimit } = conditions;
  return (
    <View style={{ gap: spacing.sm + 2 }}>
      {title ? (
        <ThemedText
          variant="heading"
          accessibilityRole="header"
          aria-level={2}
          style={{ paddingBottom: spacing.xs }}
        >
          {CONDITIONS_TITLE}
        </ThemedText>
      ) : null}
      <FieldRow label="場所">
        <SegmentedButtons
          label="探す場所"
          segments={modeSegments}
          value={mode}
          onSelect={(next) => {
            conditions.setMode(next);
            onModeChange?.(next);
          }}
        />
      </FieldRow>
      {mode === 'area' ? (
        <AreaDropdowns />
      ) : (
        <FieldRow label="距離">
          <SelectField
            label="現在地からの距離"
            choices={rangeChoices}
            value={range}
            onSelect={conditions.setRange}
          />
        </FieldRow>
      )}
      <FieldRow label="予算上限">
        <SelectField
          label="予算の上限(1人)"
          choices={budgetChoices}
          value={budgetLimit}
          onSelect={conditions.setBudgetLimit}
        />
      </FieldRow>
      <MoreFilters />
    </View>
  );
}
