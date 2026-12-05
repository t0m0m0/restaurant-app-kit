// チェーン店(同梱のブランド辞書)の一覧。ブランド名を並べ、入力した文字で絞り込める。
// ブランドごとに、チェーン店として除外するか(オン)、検索結果に表示するか(オフ)を選べる。
// 辞書にブランドを足したり消したりはしない。店舗データは出さないのでクレジットも出さない
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, FlatList, View } from 'react-native';

import { NavigationRow, Section, ToggleRow } from '@/components/grouped-list';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { useChainVerdicts } from '@/features/chain/chain-context';
import { BRAND_DICTIONARY, BRAND_NAMES } from '@/features/chain/dictionary';
import { brandKey, searchBrands } from '@/lib/chain';
import { radius, readableContent, spacing, useColors, useScrollBottomInset } from '@/theme';

export default function BrandDictionaryScreen() {
  const router = useRouter();
  const colors = useColors();
  const bottomInset = useScrollBottomInset();
  const { records, setNotChain, saveFailed } = useChainVerdicts();
  const shownKeys = useMemo(
    () => new Set(records.filter((r) => r.notChain).map((r) => r.key)),
    [records],
  );
  const [query, setQuery] = useState('');
  // 辞書にないブランドも、店の数で外れて「検索結果に表示する」と訂正したものは末尾に出す。
  // この画面で訂正を取り消したものも、戻せるように残す
  const [keptKeys, setKeptKeys] = useState<string[]>([]);
  useEffect(() => {
    setKeptKeys((current) => {
      const keys = records
        .filter((r) => r.notChain && !BRAND_DICTIONARY.has(r.key) && !current.includes(r.key))
        .map((r) => r.key);
      return keys.length === 0 ? current : [...current, ...keys];
    });
  }, [records]);
  const extraNames = useMemo(
    () =>
      records
        .filter((r) => keptKeys.includes(r.key) && !BRAND_DICTIONARY.has(r.key))
        .map((r) => r.brand)
        .sort((a, b) => a.localeCompare(b, 'ja')),
    [records, keptKeys],
  );
  const brands = useMemo(
    () => [...searchBrands(BRAND_NAMES, query), ...searchBrands(extraNames, query)],
    [query, extraNames],
  );
  const filtering = query.trim() !== '';

  const countText = filtering
    ? `${BRAND_NAMES.length}ブランドのうち${brands.length}件`
    : `${BRAND_NAMES.length}ブランド`;

  // 件数の行の accessibilityLiveRegion は Android と Web でしか読まれないので、iOS では読み上げを頼む。
  // 1文字ごとに読まないよう、入力が止まってから読む。絞り込みを消して全件に戻ったときも読む。
  // 開いたときと、最後に読んだ件数から変わっていないときは読まない
  const announcedCount = useRef(countText);
  useEffect(() => {
    if (process.env.EXPO_OS !== 'ios' || countText === announcedCount.current) return;
    const timer = setTimeout(() => {
      announcedCount.current = countText;
      AccessibilityInfo.announceForAccessibility(countText);
    }, 600);
    return () => clearTimeout(timer);
  }, [countText]);

  function toggle(brand: string, exclude: boolean) {
    setNotChain(brand, !exclude);
    AccessibilityInfo.announceForAccessibility(
      exclude ? `${brand}を除外するとしました` : `${brand}を検索結果に表示するとしました`,
    );
  }

  return (
    <FlatList
      data={brands}
      extraData={shownKeys}
      keyExtractor={(name) => name}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{
        ...readableContent,
        padding: spacing.md,
        paddingBottom: spacing.md + bottomInset,
      }}
      ListHeaderComponent={
        <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
          {saveFailed ? (
            <ThemedText selectable style={{ color: colors.error }} accessibilityLiveRegion="polite">
              チェーンの判定結果を端末に保存できませんでした。アプリを閉じるまでは使えますが、次に開いたときには残っていません。
            </ThemedText>
          ) : null}
          <ThemedText variant="subhead" style={{ paddingHorizontal: spacing.md }}>
            店名から支店名を除いた名前の先頭の語(空白で区切った1語、2語…)が、ここにあるブランド名と同じ店は、店の数によらずチェーン店として外します。スイッチをオフにしたブランドは、外さずに検索結果に表示します。末尾には、辞書にないブランドで、店の数で外れたものを検索結果に表示すると訂正したものが並びます。
          </ThemedText>
          <TextField
            label="ブランド名で絞り込む"
            placeholder="例: ラーメン、すき家"
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
          {/* 絞り込むたびに件数が変わるので、スクリーンリーダーに知らせる */}
          <View accessibilityLiveRegion="polite" aria-live="polite">
            <ThemedText
              variant="footnote"
              style={{ paddingHorizontal: spacing.md, fontVariant: ['tabular-nums'] }}
            >
              {countText}
            </ThemedText>
          </View>
        </View>
      }
      renderItem={({ item, index }) => (
        <View
          style={{
            overflow: 'hidden',
            backgroundColor: colors.groupedRow,
            borderCurve: 'continuous',
            borderTopLeftRadius: index === 0 ? radius.md : 0,
            borderTopRightRadius: index === 0 ? radius.md : 0,
            borderBottomLeftRadius: index === brands.length - 1 ? radius.md : 0,
            borderBottomRightRadius: index === brands.length - 1 ? radius.md : 0,
          }}
        >
          <ToggleRow
            label={item}
            accessibilityLabel={`${item}を除外する`}
            value={!shownKeys.has(brandKey(item))}
            onValueChange={(v) => toggle(item, v)}
          />
        </View>
      )}
      ItemSeparatorComponent={() => (
        <View style={{ backgroundColor: colors.groupedRow }}>
          <View style={{ height: 1, marginLeft: spacing.md, backgroundColor: colors.separator }} />
        </View>
      )}
      ListEmptyComponent={
        <Section>
          <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm + spacing.xs }}>
            <ThemedText variant="subhead" selectable>
              「{query.trim()}」を含むブランドは辞書にありません。辞書にない店も、全国で同じ名前の店の数がしきい値以上ならチェーン店として外します。
            </ThemedText>
          </View>
        </Section>
      }
      ListFooterComponent={
        <View style={{ paddingTop: spacing.lg }}>
          <Section footer="OpenStreetMap の name-suggestion-index(BSD 3-Clause)から抜き出した日本の飲食店のブランド名に、Wikidata(CC0)と日本語版ウィキペディアのカテゴリから集めたチェーン店と、それらにないチェーン店を手で足しています。">
            <NavigationRow label="ライセンス" onPress={() => router.push('/licenses')} />
          </Section>
        </View>
      }
    />
  );
}
