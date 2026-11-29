// 検索画面。場所(現在地か、エリア)と予算の上限を選んで検索する。
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Choice, Section, Text } from '@/components/ui';
import { RADIUS_OPTIONS, updateSearchState, useSearchState } from '@/client/search-state';
import { BUDGET_LIMIT_OPTIONS } from '@/lib/budget';
import { space, useTheme } from '@/theme';

function yen(value: number): string {
  return `〜${value.toLocaleString('ja-JP')}円`;
}

export default function SearchScreen() {
  const { colors } = useTheme();
  const search = useSearchState();
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const areaLabel = search.area
    ? [search.area.large.name, search.area.middle.name, search.area.small?.name].filter(Boolean).join(' › ')
    : null;

  async function onSearch() {
    setError(null);
    const budget = search.maxBudget === null ? {} : { maxBudget: String(search.maxBudget) };

    if (search.mode === 'area') {
      if (!search.area) {
        setError('エリアを選んでください');
        return;
      }
      router.push({
        pathname: '/results',
        params: {
          mode: 'area',
          largeArea: search.area.large.code,
          middleArea: search.area.middle.code,
          ...(search.area.small ? { smallArea: search.area.small.code } : {}),
          ...budget,
        },
      });
      return;
    }

    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setError('現在地を使うには位置情報の利用を許可してください。エリアからも探せます');
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      router.push({
        pathname: '/results',
        params: {
          mode: 'location',
          lat: String(position.coords.latitude),
          lng: String(position.coords.longitude),
          radius: String(search.radius),
          ...budget,
        },
      });
    } catch {
      setError('現在地を取得できませんでした。もう一度お試しいただくか、エリアから探してください');
    } finally {
      setLocating(false);
    }
  }

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.xl }}>
        <Section title="場所">
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            <Choice label="現在地" selected={search.mode === 'location'} onPress={() => updateSearchState({ mode: 'location' })} />
            <Choice label="エリア" selected={search.mode === 'area'} onPress={() => updateSearchState({ mode: 'area' })} />
          </View>
        </Section>

        {search.mode === 'location' ? (
          <Section title="範囲">
            <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {RADIUS_OPTIONS.map((option) => (
                <Choice
                  key={option.value}
                  label={option.label}
                  accessibilityLabel={`現在地から${option.label}`}
                  selected={search.radius === option.value}
                  onPress={() => updateSearchState({ radius: option.value })}
                />
              ))}
            </View>
          </Section>
        ) : (
          <Section title="エリア">
            <Text tone={areaLabel ? 'primary' : 'secondary'}>{areaLabel ?? 'まだ選んでいません'}</Text>
            <Button
              variant="secondary"
              label={areaLabel ? 'エリアを選び直す' : 'エリアを選ぶ'}
              accessibilityHint="大エリア、中エリア、小エリアの順に選びます"
              onPress={() => router.push('/area')}
            />
          </Section>
        )}

        <Section title="予算の上限">
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            <Choice label="指定しない" selected={search.maxBudget === null} onPress={() => updateSearchState({ maxBudget: null })} />
            {BUDGET_LIMIT_OPTIONS.map((value) => (
              <Choice
                key={value}
                label={yen(value)}
                accessibilityLabel={`${value.toLocaleString('ja-JP')}円まで`}
                selected={search.maxBudget === value}
                onPress={() => updateSearchState({ maxBudget: value })}
              />
            ))}
          </View>
          <Text variant="footnote" tone="secondary">
            予算がわからないお店は、上限を指定しても表示します
          </Text>
        </Section>

        {error ? (
          <Text tone="danger" accessibilityRole="alert" accessibilityLiveRegion="assertive">
            {error}
          </Text>
        ) : null}

        <Button label="この条件で探す" loading={locating} onPress={onSearch} />
      </ScrollView>
    </SafeAreaView>
  );
}
