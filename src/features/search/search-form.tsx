// 検索の条件のフォーム(フェーズ13)。上から「場所と予算」「検索から外すお店」「さらに絞り込む」。
// ホームと、検索結果から開く条件の変更の画面(フェーズ14)で同じものを使う。
// 「この条件で探す」のボタンは画面の下に固定するので、ここには入れない(bottom-action.tsx)
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { DropdownRow } from '@/components/dropdown-row';
import { DisclosureRow, NavigationRow, Section } from '@/components/grouped-list';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { HomeExclusions } from '@/features/exclusion/home-exclusions';
import { RANGE_METERS } from '@/lib/api-types';
import { BUDGET_LIMIT_OPTIONS } from '@/lib/budget';
import { summarizeConditions, type MasterNames } from '@/lib/condition-summary';
import type { KeywordRule } from '@/lib/exclusion';
import { MAX_KEYWORD_LENGTH } from '@/lib/search-conditions';
import { spacing } from '@/theme';

import { AreaDropdowns } from './area-dropdowns';
import { useSearchConditions, type PlaceMode } from './conditions';
import { formatBudgetLimit, formatRange } from './format';
import { useMasters } from './queries';

const modeChoices = [
  { key: 'current', label: '現在地の近く', value: 'current' as PlaceMode },
  { key: 'area', label: 'エリアを選ぶ', value: 'area' as PlaceMode },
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

/** 場所と予算を1つのグループにまとめる。エリアは大・中・小の段階選択を、探す場所と予算の行の間に置く */
function PlaceAndBudget({ onModeChange }: { onModeChange?: (mode: PlaceMode) => void }) {
  const conditions = useSearchConditions();
  const { mode, range, budgetLimit } = conditions;

  const modeRow = (
    <DropdownRow
      key="mode"
      label="探す場所"
      accessibilityLabel="探す場所"
      choices={modeChoices}
      value={mode}
      onSelect={(next) => {
        conditions.setMode(next);
        onModeChange?.(next);
      }}
    />
  );
  const budgetRow = (
    <DropdownRow
      key="budget"
      label="予算上限(1人)"
      accessibilityLabel="予算の上限(1人)"
      choices={budgetChoices}
      value={budgetLimit}
      onSelect={conditions.setBudgetLimit}
    />
  );

  if (mode === 'area') {
    return <AreaDropdowns title="場所と予算" before={[modeRow]} after={[budgetRow]} />;
  }
  return (
    <Section title="場所と予算">
      {modeRow}
      <DropdownRow
        label="距離"
        accessibilityLabel="現在地からの距離"
        choices={rangeChoices}
        value={range}
        onSelect={conditions.setRange}
      />
      {budgetRow}
    </Section>
  );
}

/** 要約に使うマスタの名前。選んでいる種類のマスタだけを取る(取れていなければ件数で出る) */
function useMasterNames(enabled: { genre: boolean }): MasterNames {
  const genre = useMasters('genre', enabled.genre);
  return useMemo(
    () => ({
      genre: genre.data
        ? Object.fromEntries(genre.data.items.map((item) => [item.code, item.name]))
        : undefined,
    }),
    [genre.data],
  );
}

/** キーワード(絞り込み)、ジャンル、こだわりを1つの開閉する行にまとめる。閉じていても検索に使う */
function MoreFilters() {
  const router = useRouter();
  const { filters, updateFilters } = useSearchConditions();
  const [open, setOpen] = useState(false);
  const names = useMasterNames({ genre: filters.genres.length > 0 });
  // 予算は「場所と予算」にあるので要約に入れない
  const summary = summarizeConditions({ budgetLimit: null, filters }, { includeBudget: false, names });
  const label = summary === '' ? '店名・ジャンル・こだわり' : summary;

  return (
    <Section title="さらに絞り込む">
      <View>
        <DisclosureRow
          label={label}
          accessibilityLabel={summary === '' ? label : `絞り込み、${summary}`}
          expanded={open}
          onPress={() => setOpen((v) => !v)}
        />
        {open ? (
          <View style={{ gap: spacing.sm, paddingBottom: spacing.xs }}>
            <View style={{ paddingHorizontal: spacing.md, gap: spacing.xs }}>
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
              <ThemedText variant="footnote" style={{ paddingHorizontal: spacing.xs }}>
                店名、住所、駅名などで探します。空白で区切ると、すべての語を含む店に絞ります。
              </ThemedText>
            </View>
            <NavigationRow
              label="ジャンル"
              value={countLabel(filters.genres.length)}
              onPress={() => router.push({ pathname: '/filters/[kind]', params: { kind: 'genre' } })}
            />
            <NavigationRow
              label="こだわり"
              value={countLabel(filters.flags.length)}
              accessibilityHint="個室、飲み放題、禁煙席などを選びます"
              onPress={() => router.push('/filters/flags')}
            />
          </View>
        ) : null}
      </View>
    </Section>
  );
}

export function SearchForm({
  onModeChange,
  onRemoveKeyword,
}: {
  onModeChange?: (mode: PlaceMode) => void;
  /** 除外キーワードのチップの × で呼ぶ。画面の useRemoveWithUndo の remove を渡す */
  onRemoveKeyword: (rule: KeywordRule) => void;
}) {
  return (
    <>
      <PlaceAndBudget onModeChange={onModeChange} />
      <HomeExclusions onRemoveKeyword={onRemoveKeyword} />
      <MoreFilters />
    </>
  );
}
