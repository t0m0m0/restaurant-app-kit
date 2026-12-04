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
import { DropdownRow } from '@/components/dropdown-row';
import { HeaderButton } from '@/components/header-button';
import { ChoiceRow, NavigationRow, Section } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import { useExclusionRules } from '@/features/exclusion/rules-context';
import { useSearchConditions } from '@/features/search/conditions';
import { formatBudgetLimit, formatRange } from '@/features/search/format';
import { getCurrentCoords } from '@/features/search/location';
import { newSearchId } from '@/features/search/use-filtered-search';
import { RANGE_METERS } from '@/lib/api-types';
import { BUDGET_LIMIT_OPTIONS } from '@/lib/budget';
import { readableContent, spacing, useColors } from '@/theme';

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

export default function SearchScreen() {
  const router = useRouter();
  const conditions = useSearchConditions();
  const colors = useColors();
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
  const { mode, range, largeArea, middleArea, smallArea, budgetLimit } = conditions;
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
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readableContent, padding: spacing.md, gap: spacing.lg }}
      >
        <Section title="場所" radioGroup>
          <ChoiceRow
            label="現在地の近く"
            selected={mode === 'current'}
            onPress={() => conditions.setMode('current')}
          />
          <ChoiceRow
            label="エリアを選ぶ"
            selected={mode === 'area'}
            onPress={() => {
              // 現在地のエラーはエリアで探すときには関係ないので消す
              setLocationError(null);
              conditions.setMode('area');
            }}
          />
        </Section>

        {mode === 'current' ? (
          <Section title="範囲">
            <DropdownRow
              label="現在地から"
              accessibilityLabel="現在地からの距離"
              choices={rangeChoices}
              value={range}
              onSelect={conditions.setRange}
            />
          </Section>
        ) : (
          <Section title="エリア" footer="小エリアを選ばなければ、中エリア全体から探します。">
            <NavigationRow
              label="大エリア"
              value={largeArea?.name}
              placeholder="選んでください"
              onPress={() => router.push({ pathname: '/area/[level]', params: { level: 'large' } })}
            />
            <NavigationRow
              label="中エリア"
              value={middleArea?.name}
              placeholder={largeArea ? '選んでください' : '先に大エリアを選ぶ'}
              disabled={!largeArea}
              onPress={() =>
                largeArea &&
                router.push({
                  pathname: '/area/[level]',
                  params: { level: 'middle', parent: largeArea.code },
                })
              }
            />
            <NavigationRow
              label="小エリア(任意)"
              value={smallArea?.name}
              placeholder={middleArea ? '指定しない' : '先に中エリアを選ぶ'}
              disabled={!middleArea}
              onPress={() =>
                middleArea &&
                router.push({
                  pathname: '/area/[level]',
                  params: { level: 'small', parent: middleArea.code },
                })
              }
            />
          </Section>
        )}

        <Section title="予算">
          <DropdownRow
            label="上限"
            accessibilityLabel="予算の上限"
            choices={budgetChoices}
            value={budgetLimit}
            onSelect={conditions.setBudgetLimit}
          />
        </Section>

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
      </ScrollView>
    </>
  );
}
