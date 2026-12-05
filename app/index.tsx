// 検索画面。場所(現在地とその範囲、またはエリア)と予算の上限を選ぶ
import { Stack, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Linking,
  ScrollView,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { Button } from '@/components/button';
import { ChipGroup } from '@/components/chip-group';
import { SegmentedButtons } from '@/components/segmented-buttons';
import { TextField } from '@/components/text-field';
import { HeaderButton } from '@/components/header-button';
import { NavigationRow, Section } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import { useExclusionRules } from '@/features/exclusion/rules-context';
import { AreaDropdowns } from '@/features/search/area-dropdowns';
import { useSearchConditions } from '@/features/search/conditions';
import { formatBudgetLimit, formatRange } from '@/features/search/format';
import { getCurrentCoords } from '@/features/search/location';
import { newSearchId } from '@/features/search/use-filtered-search';
import { RANGE_METERS } from '@/lib/api-types';
import { BUDGET_LIMIT_OPTIONS } from '@/lib/budget';
import { countFilters, filtersToRoute, MAX_KEYWORD_LENGTH } from '@/lib/search-conditions';
import { readableContent, spacing, useColors, useScrollBottomInset } from '@/theme';

const rangeChoices = RANGE_METERS.map((meters) => ({
  key: String(meters),
  label: formatRange(meters),
  value: meters,
}));

const budgetChoices = [
  { key: 'none', label: formatBudgetLimit(null), value: null },
  ...BUDGET_LIMIT_OPTIONS.map((yen) => ({ key: String(yen), label: formatBudgetLimit(yen), value: yen })),
];

// Web ではアプリから設定を開けないので、ブラウザでの許可を案内する
const LOCATION_ERRORS = {
  denied:
    process.env.EXPO_OS === 'web'
      ? '位置情報の利用が許可されていません。ブラウザのアドレスバーの横にあるサイトの設定で位置情報を許可するか、エリアを選んで探してください。'
      : '位置情報の利用が許可されていません。設定で許可するか、エリアを選んで探してください。',
  unavailable: '現在地を取得できませんでした。少し待ってから試すか、エリアを選んで探してください。',
} as const;

function countLabel(count: number): string {
  return count === 0 ? '指定なし' : `${count}件`;
}

export default function SearchScreen() {
  const router = useRouter();
  const conditions = useSearchConditions();
  const colors = useColors();
  const bottomInset = useScrollBottomInset();
  const { rules, loaded: rulesLoaded } = useExclusionRules();
  const enabledRules = rules.filter((r) => r.enabled).length;
  // 検索の前に、どのくらい外すかを見せる(デザイン案の「除外ルール 〇件がオン」)
  const rulesSummary = !rulesLoaded
    ? undefined
    : rules.length === 0
      ? 'まだありません'
      : enabledRules === 0
        ? 'すべてオフ'
        : `${enabledRules}件がオン`;
  const { mode, range, middleArea, smallArea, budgetLimit, filters } = conditions;
  const filterCount = countFilters(filters);
  const filterRoute = filtersToRoute(filters);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<'denied' | 'unavailable' | null>(null);

  const budgetParam = budgetLimit === null ? {} : { budget: String(budgetLimit) };

  async function search() {
    setLocationError(null);
    if (mode === 'area') {
      if (!middleArea) return;
      router.push({
        pathname: '/results',
        params: {
          middle_area: middleArea.code,
          ...(smallArea ? { small_area: smallArea.code } : {}),
          label: smallArea?.name ?? middleArea.name,
          ...budgetParam,
          ...filterRoute,
          search_id: newSearchId(),
        },
      });
      return;
    }

    setLocating(true);
    const result = await getCurrentCoords();
    setLocating(false);
    if (!result.ok) {
      setLocationError(result.reason);
      // iOS は accessibilityLiveRegion が効かないので、読み上げを明示する
      AccessibilityInfo.announceForAccessibility(LOCATION_ERRORS[result.reason]);
      return;
    }
    router.push({
      pathname: '/results',
      params: {
        lat: String(result.lat),
        lng: String(result.lng),
        range: String(range),
        label: `現在地から${formatRange(range)}`,
        ...budgetParam,
        ...filterRoute,
        search_id: newSearchId(),
      },
    });
  }

  const canSearch = mode === 'current' || middleArea !== undefined;

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <HeaderButton
              title="除外ルール"
              accessibilityHint="除外ルールの管理画面を開きます"
              onPress={() => router.push('/rules')}
            />
          ),
        }}
      />
      <ScrollView
        ref={scrollRef}
        automaticallyAdjustKeyboardInsets
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          ...readableContent,
          // 中身が短いときも画面の高さいっぱいに広げ、「このアプリについて」を一番下に置く
          flexGrow: 1,
          padding: spacing.md,
          paddingBottom: spacing.md + bottomInset,
          gap: spacing.lg,
        }}
      >
        <View style={{ gap: spacing.sm }}>
          <ThemedText
            variant="sectionTitle"
            accessibilityRole="header"
            style={{ paddingHorizontal: spacing.md }}
          >
            場所
          </ThemedText>
          <SegmentedButtons
            label="場所"
            value={mode}
            onSelect={(next) => {
              if (next === 'area') {
                // 現在地のエラーはエリアで探すときには関係ないので消す
                setLocationError(null);
                conditions.setMode('area');
              } else {
                conditions.setMode('current');
              }
            }}
            segments={[
              { value: 'current', label: '現在地の近く', icon: 'crosshairs-gps' },
              { value: 'area', label: 'エリアを選ぶ', icon: 'map-marker-outline' },
            ]}
          />
        </View>

        {mode === 'current' ? (
          <ChipGroup
            title="現在地からの距離"
            choices={rangeChoices}
            value={range}
            onSelect={conditions.setRange}
          />
        ) : (
          <AreaDropdowns />
        )}

        <ChipGroup
          title="予算の上限(1人)"
          choices={budgetChoices}
          value={budgetLimit}
          onSelect={conditions.setBudgetLimit}
        />

        <Section
          title="絞り込み"
          footer={
            filterCount === 0
              ? '指定しなければ、条件なしで探します。'
              : `${filterCount}件の条件で探します。`
          }
        >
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
          <NavigationRow
            label="クレジットカード"
            value={countLabel(filters.creditCards.length)}
            onPress={() =>
              router.push({ pathname: '/filters/[kind]', params: { kind: 'credit_card' } })
            }
          />
          <NavigationRow
            label="特集"
            value={countLabel(filters.specials.length)}
            accessibilityHint="ホットペッパーがまとめた特集で選びます"
            onPress={() => router.push({ pathname: '/filters/[kind]', params: { kind: 'special' } })}
          />
        </Section>

        <View style={{ gap: spacing.md }}>
          <TextField
            label="キーワード(店名、住所、駅名など。空白で区切るとすべてを含む店)"
            value={filters.keyword}
            maxLength={MAX_KEYWORD_LENGTH}
            returnKeyType="done"
            onChangeText={(keyword) => conditions.updateFilters({ keyword })}
          />
          <TextField
            label="宴会の人数(この人数より多く入れる店)"
            value={filters.partyCapacity === null ? '' : String(filters.partyCapacity)}
            keyboardType="number-pad"
            maxLength={4}
            returnKeyType="done"
            placeholder="指定なし"
            onChangeText={(text) => {
              const n = Number(text.replace(/\D/g, ''));
              conditions.updateFilters({ partyCapacity: n >= 1 ? n : null });
            }}
          />
          {filterCount > 0 ? (
            <Button
              title="絞り込みをすべて解除"
              variant="secondary"
              onPress={conditions.clearFilters}
            />
          ) : null}
        </View>

        <Section title="除外">
          <NavigationRow
            label="除外ルール"
            value={rulesSummary}
            accessibilityHint="除外ルールの管理画面を開きます"
            onPress={() => router.push('/rules')}
          />
        </Section>

        <View style={{ gap: spacing.sm }}>
          <Button
            title="この条件で探す"
            loading={locating}
            disabled={!canSearch}
            accessibilityHint={canSearch ? undefined : '中エリアを選ぶと探せます'}
            onPress={search}
          />
          {locationError ? (
            <View
              style={{ gap: spacing.sm }}
              accessibilityLiveRegion="polite"
              // 文字が大きいと、エラーがボタンの下の画面外に出て気づけない。出たら見える位置まで送る
              onLayout={() => scrollRef.current?.scrollToEnd({ animated: true })}
            >
              <ThemedText selectable style={{ color: colors.error }}>
                {LOCATION_ERRORS[locationError]}
              </ThemedText>
              {locationError === 'denied' && process.env.EXPO_OS !== 'web' ? (
                <Button
                  title="設定を開く"
                  variant="secondary"
                  onPress={() => Linking.openSettings()}
                />
              ) : null}
            </View>
          ) : null}
        </View>

        {/* アプリ全体の案内(収益、プライバシーポリシー、問い合わせ、ライセンス)への入口。
            検索の操作の邪魔をしないよう、余った高さを上に取って画面の一番下に置く */}
        <View style={{ marginTop: 'auto', paddingTop: spacing.xl }}>
          <Section>
            <NavigationRow
              label="このアプリについて"
              accessibilityHint="収益、プライバシーポリシー、問い合わせ、ライセンスの案内を開きます"
              onPress={() => router.push('/about')}
            />
          </Section>
        </View>
      </ScrollView>
    </>
  );
}
