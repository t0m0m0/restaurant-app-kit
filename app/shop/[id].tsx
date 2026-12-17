// 店舗詳細。店舗データは検索結果のキャッシュから取る。なければ店舗IDで1件取る。端末には保存しない
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  AccessibilityInfo,
  Linking,
  Platform,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { Card, Chip, Divider, Icon as PaperIcon } from 'react-native-paper';

import { Button } from '@/components/button';
import { CONTACT_FORM_BODY_ENTRY_ID, CONTACT_FORM_URL } from '@/components/contact';
import { CreditFooter, PhotoCredit } from '@/components/hotpepper-credit';
import { LoadingState, MessageState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { useChainVerdicts } from '@/features/chain/chain-context';
import { newRuleId, useExclusionRules } from '@/features/exclusion/rules-context';
import { ApiRequestError, errorMessage } from '@/features/search/api';
import { useShop } from '@/features/search/queries';
import { useAppConfig } from '@/features/shop/config';
import { BUDGET_UNKNOWN } from '@/features/shop/format';
import { isBudgetUnknown } from '@/lib/budget';
import { buildChainReportUrl, canReportChain } from '@/lib/chain';
import { createShopIdRule } from '@/lib/exclusion';
import { sendReserveTap } from '@/lib/analytics';
import { affiliateDisclosure, buildGoogleMapsLink, buildShopLink } from '@/lib/links';
import type { Shop } from '@/lib/shop';
import { pageMetadata } from '@/lib/seo';
import {
  palette,
  radius,
  readableContent,
  spacing,
  twoColumnMinWidth,
  useColors,
  useScrollBottomInset,
  wideReadableWidth,
} from '@/theme';

const INFO_ICONS = {
  ジャンル: 'silverware-fork-knife',
  '予算(ディナー)': 'cash',
  アクセス: 'walk',
  住所: 'map-marker-outline',
  営業時間: 'clock-outline',
  定休日: 'calendar-remove-outline',
} as const;

/** 店の情報の1行。Material 3 のリストの行のように、左にアイコン、上に項目名、下に値を置く */
function InfoItem({ label, value }: { label: keyof typeof INFO_ICONS; value?: string }) {
  if (!value) return null;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.md,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm + spacing.xs,
      }}
    >
      <PaperIcon source={INFO_ICONS[label]} size={24} color={palette['secondary-label']} />
      <View style={{ flex: 1, gap: spacing.xs }}>
        <ThemedText variant="footnote" accessibilityRole="header">
          {label}
        </ThemedText>
        <ThemedText selectable>{value}</ThemedText>
      </View>
    </View>
  );
}

/** 予約ボタンの近くに出す、広告であることの表記。文言は config で変えられる */
function AdDisclosure({ text }: { text: string }) {
  const colors = useColors();
  return (
    <View
      accessible
      accessibilityLabel={`広告。${text}`}
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}
    >
      <View
        style={{
          borderWidth: 1,
          borderColor: colors.secondaryLabel,
          borderRadius: radius.sm,
          paddingHorizontal: spacing.xs,
        }}
      >
        <ThemedText variant="footnote">広告</ThemedText>
      </View>
      <ThemedText variant="footnote" selectable style={{ flex: 1 }}>
        {text}
      </ThemedText>
    </View>
  );
}

function budgetText(shop: Shop): string {
  if (isBudgetUnknown(shop)) return BUDGET_UNKNOWN;
  const { name, average } = shop.budget ?? {};
  return [name, average ? `平均 ${average}` : undefined].filter(Boolean).join('\n');
}

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('shop/[id]');
}

export default function ShopScreen() {
  const bottomInset = useScrollBottomInset();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { shop, isLoading, error, refetch } = useShop(id);
  const colors = useColors();
  const { rules, addRule, removeRule } = useExclusionRules();
  const appConfig = useAppConfig();
  const chain = useChainVerdicts();
  // 広い画面では2段組にする。文字が大きいときは段が細くなりすぎるので、文字の幅で見た画面幅で決める
  const { width, height, fontScale } = useWindowDimensions();
  const twoColumns = width / fontScale >= twoColumnMinWidth;

  if (!shop) {
    if (isLoading) return <LoadingState label="店舗情報を読み込んでいます" />;
    if (error instanceof ApiRequestError && error.code === 'not_found') {
      return (
        <MessageState
          title="お店が見つかりません"
          message="閉店したか、掲載が終わった可能性があります。"
          actionTitle="検索画面に戻る"
          onAction={() => router.dismissTo('/')}
        />
      );
    }
    if (error) {
      return (
        <MessageState
          title="店舗情報を読み込めませんでした"
          message={errorMessage(error)}
          actionTitle="もう一度読み込む"
          onAction={() => void refetch()}
        />
      );
    }
    return (
      <MessageState
        title="店舗情報がありません"
        message="もう一度検索してください。"
        actionTitle="検索画面に戻る"
        onAction={() => router.dismissTo('/')}
      />
    );
  }

  const link = buildShopLink(shop, appConfig);
  const disclosure = affiliateDisclosure(shop, appConfig);
  const mapsLink = buildGoogleMapsLink(shop);
  const shopRule = rules.find((r) => r.type === 'shop_id' && r.value === shop.id);
  const excludedByShopRule = shopRule?.enabled === true;
  // 辞書になく、チェーンとは見なさない店だけに出す。訂正を読み込むまでは判定が決まらないので出さない
  const chainReportUrl =
    chain.loaded && canReportChain(shop, chain.knowledge)
      ? buildChainReportUrl(shop, { url: CONTACT_FORM_URL, bodyEntryId: CONTACT_FORM_BODY_ENTRY_ID })
      : null;

  function exclude(target: Shop) {
    // 同じ店のルールを増やさない
    if (!shopRule) addRule(createShopIdRule(newRuleId(), target));
    AccessibilityInfo.announceForAccessibility('この店を除外しました。検索結果に出ません');
  }

  function undoExclude() {
    if (!shopRule) return;
    removeRule(shopRule.id);
    AccessibilityInfo.announceForAccessibility('除外を取り消しました');
  }
  const photo = shop.photo?.large ?? shop.photo?.medium;
  const genre = [shop.genre.name, shop.subGenre?.name].filter(Boolean).join(' / ');

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readableContent,
        ...(twoColumns ? { maxWidth: wideReadableWidth } : null),
        padding: spacing.md,
        paddingBottom: spacing.md + bottomInset,
        gap: spacing.lg,
      }}
    >
      <View
        style={
          twoColumns
            ? { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xl }
            : { gap: spacing.lg }
        }
      >
        {/* 左の段(1段のときは上): 写真、店名、予約と除外のボタン */}
        <View style={{ gap: spacing.lg, flex: twoColumns ? 1 : undefined }}>
          {photo ? (
            <View style={{ gap: spacing.xs }}>
              <Image
                source={{ uri: photo }}
                style={{
                  width: '100%',
                  aspectRatio: 4 / 3,
                  // タブレットの幅で1段のときや、拡大したとき、横向きのときに、
                  // 写真が画面を占めてボタンが下に追いやられないようにする
                  maxHeight: Math.min(400, height / 2),
                  borderRadius: radius.lg,
                  backgroundColor: colors.placeholder,
                }}
                contentFit="cover"
                // 店の写真を端末に保存しない(メモリにだけ持つ)
                cachePolicy="memory"
                accessibilityLabel={`${shop.name}の写真`}
              />
              <PhotoCredit />
            </View>
          ) : null}

          <View style={{ gap: spacing.sm }}>
            <ThemedText variant="title" accessibilityRole="header" selectable>
              {shop.name}
            </ThemedText>
            {genre ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {[shop.genre.name, shop.subGenre?.name].filter(Boolean).map((name) => (
                  // 見た目だけのラベル。押せないので、読み上げでは文字として読ませる
                  <Chip key={name} compact icon="silverware-fork-knife" accessibilityRole="text">
                    {name}
                  </Chip>
                ))}
              </View>
            ) : null}
            {shop.catch ? <ThemedText selectable>{shop.catch}</ThemedText> : null}
          </View>

          {link ? (
            <View style={{ gap: spacing.sm }}>
              <Button
                title="ホットペッパーで予約する"
                accessibilityHint={
                  disclosure
                    ? '広告のリンクです。ブラウザでホットペッパーグルメの店舗ページを開きます'
                    : 'ブラウザでホットペッパーグルメの店舗ページを開きます'
                }
                onPress={() => {
                  // 計測はタップの数だけ。店舗データと位置情報は送らない
                  void sendReserveTap();
                  // Web の openBrowserAsync は PC で別ウィンドウ(ポップアップ)になるので、Web は別タブで開く
                  if (Platform.OS === 'web') void Linking.openURL(link);
                  else void WebBrowser.openBrowserAsync(link);
                }}
              />
              {disclosure ? <AdDisclosure text={disclosure} /> : null}
            </View>
          ) : null}

          {mapsLink ? (
            <Button
              title="Google マップで見る"
              variant="secondary"
              accessibilityHint="Google マップで、この店を店名と住所から探します。営業時間などを Google マップで確かめられます"
              onPress={() => {
                // アプリ内のブラウザではなく openURL で開く(Google マップのアプリが入っていればアプリで開くため)。
                // Web では別タブで開く
                void Linking.openURL(mapsLink);
              }}
            />
          ) : null}

          {excludedByShopRule ? (
            <View style={{ gap: spacing.sm }} accessibilityLiveRegion="polite">
              <ThemedText selectable>この店を除外しています。検索結果に出ません。</ThemedText>
              <Button title="取り消す" variant="secondary" onPress={undoExclude} />
            </View>
          ) : (
            <Button
              title="この店を除外"
              variant="secondary"
              accessibilityHint="この店を検索結果に出さないようにします"
              onPress={() => exclude(shop)}
            />
          )}

          {chainReportUrl ? (
            <Button
              title="チェーン店として報告"
              variant="secondary"
              accessibilityHint="問い合わせフォームを、この店の店舗IDを入れた状態でブラウザで開きます。送るかどうかはフォームで決められます"
              onPress={() => {
                // Web の openBrowserAsync は PC で別ウィンドウ(ポップアップ)になるので、Web は別タブで開く
                if (Platform.OS === 'web') void Linking.openURL(chainReportUrl);
                else void WebBrowser.openBrowserAsync(chainReportUrl);
              }}
            />
          ) : null}
        </View>

        {/* 右の段(1段のときは下): 店の情報 */}
        <Card mode="contained" style={{ flex: twoColumns ? 1 : undefined, overflow: 'hidden' }}>
          {(
            [
              ['ジャンル', genre || undefined],
              ['予算(ディナー)', budgetText(shop)],
              ['アクセス', shop.access],
              ['住所', shop.address],
              ['営業時間', shop.open],
              ['定休日', shop.close],
            ] as const
          )
            .filter(([, value]) => value)
            .map(([label, value], i) => (
              <View key={label}>
                {i > 0 ? <Divider style={{ marginLeft: spacing.md + 24 + spacing.md }} /> : null}
                <InfoItem label={label} value={value} />
              </View>
            ))}
        </Card>
      </View>

      <CreditFooter withPhotoCredit={false} />
    </ScrollView>
  );
}
