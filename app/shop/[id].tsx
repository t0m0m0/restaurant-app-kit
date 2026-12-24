// 店舗詳細。店舗データは検索結果のキャッシュから取る。なければ店舗IDで1件取る。端末には保存しない
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useMemo, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';

import { BottomActionBar, useBottomActionFixed } from '@/components/bottom-action';
import { Button } from '@/components/button';
import { CONTACT_FORM_BODY_ENTRY_ID, CONTACT_FORM_URL } from '@/components/contact';
import { CreditFooter, PhotoCredit } from '@/components/hotpepper-credit';
import { ShopPhoto } from '@/components/shop-photo';
import { LoadingState, MessageState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { useChainVerdicts } from '@/features/chain/chain-context';
import { exclusionReasons } from '@/features/exclusion/format';
import { newRuleId, useExclusionRules } from '@/features/exclusion/rules-context';
import { ApiRequestError, errorMessage } from '@/features/search/api';
import { useShop } from '@/features/search/queries';
import { useAppConfig } from '@/features/shop/config';
import { BUDGET_UNKNOWN } from '@/features/shop/format';
import { isBudgetUnknown } from '@/lib/budget';
import { buildChainReportUrl, canReportChain, createIsChain } from '@/lib/chain';
import { applyExclusions, createShopIdRule } from '@/lib/exclusion';
import { sendReserveTap } from '@/lib/analytics';
import { affiliateDisclosure, buildGoogleMapsLink, buildShopLink } from '@/lib/links';
import type { Shop } from '@/lib/shop';
import { pageMetadata } from '@/lib/seo';
import {
  minTouchSize,
  radius,
  readableContent,
  readableWidth,
  spacing,
  stackBelowWidth,
  useColors,
  useScrollBottomInset,
  useWideLayout,
  wideReadableWidth,
} from '@/theme';

/** 店の情報の1行。左に項目名、右に値を置く。文字が大きいときは上下に積む */
function InfoItem({ label, children }: { label: string; children: ReactNode }) {
  const colors = useColors();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < stackBelowWidth;
  return (
    <View
      style={{
        flexDirection: stacked ? 'column' : 'row',
        columnGap: spacing.sm + spacing.xs,
        rowGap: spacing.xs,
        paddingVertical: spacing.sm + spacing.xs,
        borderTopWidth: 1,
        borderTopColor: colors.separator,
      }}
    >
      <ThemedText
        variant="fieldLabel"
        accessibilityRole="header"
        aria-level={2}
        style={{ lineHeight: 24, width: stacked ? undefined : 72 * Math.min(fontScale, 2) }}
      >
        {label}
      </ThemedText>
      <View style={{ flex: stacked ? undefined : 1, minWidth: 0, gap: spacing.sm }}>{children}</View>
    </View>
  );
}

/** 下線を引いた、文字だけのリンク */
function TextLink({ title, hint, onPress }: { title: string; hint: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={title}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => ({
        alignSelf: 'flex-start',
        minHeight: minTouchSize,
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <ThemedText variant="subhead" style={{ color: colors.link, textDecorationLine: 'underline' }}>
        {title}
      </ThemedText>
    </Pressable>
  );
}

/** 予約ボタンの下に出す、広告であることの表記の短い形。全文はページの最後に出す */
const SHORT_DISCLOSURE = '予約が成立すると、運営者が紹介料を受け取ることがあります。';

/** 広告であることの表記。「広告」の札と文 */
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
  const { rules, loaded: rulesLoaded, addRule, removeRule } = useExclusionRules();
  const appConfig = useAppConfig();
  const chain = useChainVerdicts();
  // 広い画面では2段組にし、予約ボタンは左の段の中に置く。それ以外では予約ボタンを画面の下に固定する
  const { width, height } = useWindowDimensions();
  const twoColumns = useWideLayout();
  const fixed = useBottomActionFixed() && !twoColumns;
  // この店が、いまの除外の設定で検索結果から外れる理由。一覧と同じ判定を使う
  const reasons = useMemo(() => {
    if (!shop || !rulesLoaded || !chain.loaded) return [];
    const { excluded } = applyExclusions([shop], rules, { isChain: createIsChain(chain.knowledge) });
    return exclusionReasons(excluded[0]?.ruleIds ?? [], rules);
  }, [shop, rules, rulesLoaded, chain.loaded, chain.knowledge]);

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
  const photoWidth = twoColumns ? wideReadableWidth / 2 : Math.min(width, readableWidth);
  // 写真が画面を占めて、店名と情報が下に追いやられないようにする
  const photoHeight = Math.min((photoWidth * 2) / 3, 360, height / 2.5);

  const reserve = link ? (
    <>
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
      {disclosure ? <AdDisclosure text={SHORT_DISCLOSURE} /> : null}
    </>
  ) : null;

  const picture = photo ? (
    <View style={{ gap: spacing.xs }}>
      <ShopPhoto
        uri={photo}
        width="100%"
        height={photoHeight}
        borderRadius={twoColumns ? radius.md : 0}
        accessibilityLabel={`${shop.name}の写真`}
      />
      <View style={{ alignItems: 'flex-start', paddingHorizontal: twoColumns ? 0 : spacing.md }}>
        <PhotoCredit />
      </View>
    </View>
  ) : null;

  const heading = (
    <View style={{ gap: spacing.xs }}>
      <ThemedText variant="title" accessibilityRole="header" aria-level={1} selectable>
        {shop.name}
      </ThemedText>
      {shop.catch ? <ThemedText selectable>{shop.catch}</ThemedText> : null}
    </View>
  );

  const details = (
    <View>
      {/* 除外すると中に文が入る。読み上げが変化に気づけるよう、枠はいつも置いておく */}
      <View accessibilityLiveRegion="polite">
        {reasons.length > 0 ? (
          <View
            style={{
              marginBottom: spacing.md,
              backgroundColor: colors.excludeContainer,
              borderRadius: radius.md,
              borderCurve: 'continuous',
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm + spacing.xs,
            }}
          >
            <ThemedText selectable>{`検索結果から除外しています(${reasons.join('、')})`}</ThemedText>
          </View>
        ) : null}
      </View>

      <View>
        {(
          [
            ['ジャンル', genre],
            ['予算', budgetText(shop)],
            ['アクセス', shop.access],
            ['営業時間', shop.open],
            ['住所', shop.address],
            ['定休日', shop.close],
          ] as const
        ).map(([label, value]) =>
          // 営業時間がわからない店でも、Google マップへのリンクは出す
          value || (label === '営業時間' && mapsLink) ? (
            <InfoItem key={label} label={label}>
              {value ? <ThemedText selectable>{value}</ThemedText> : null}
              {label === '営業時間' && mapsLink ? (
                <TextLink
                  title="Google マップで見る"
                  hint="Google マップで、この店を店名と住所から探します。営業時間などを Google マップで確かめられます"
                  onPress={() => {
                    // アプリ内のブラウザではなく openURL で開く(Google マップのアプリが入っていればアプリで開くため)。
                    // Web では別タブで開く
                    void Linking.openURL(mapsLink);
                  }}
                />
              ) : null}
            </InfoItem>
          ) : null,
        )}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            columnGap: spacing.md,
            rowGap: spacing.xs,
            paddingTop: spacing.md,
            borderTopWidth: 1,
            borderTopColor: colors.separator,
          }}
        >
          {excludedByShopRule ? (
            <Button title="この店の除外を取り消す" variant="secondary" onPress={undoExclude} />
          ) : (
            <Button
              title="この店を除外"
              variant="secondary"
              icon="hide"
              accessibilityHint="この店を検索結果に出さないようにします"
              onPress={() => exclude(shop)}
            />
          )}
          {chainReportUrl ? (
            <TextLink
              title="チェーン店として報告"
              hint="問い合わせフォームを、この店の店舗IDを入れた状態でブラウザで開きます。送るかどうかはフォームで決められます"
              onPress={() => {
                // Web の openBrowserAsync は PC で別ウィンドウ(ポップアップ)になるので、Web は別タブで開く
                if (Platform.OS === 'web') void Linking.openURL(chainReportUrl);
                else void WebBrowser.openBrowserAsync(chainReportUrl);
              }}
            />
          ) : null}
        </View>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readableContent,
          ...(twoColumns ? { maxWidth: wideReadableWidth, padding: spacing.md } : null),
          paddingBottom: spacing.md + (fixed && reserve ? 0 : bottomInset),
          gap: spacing.md,
        }}
      >
        {twoColumns ? (
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xl }}>
            <View style={{ flex: 1, gap: spacing.md }}>
              {picture}
              {reserve ? <View style={{ gap: spacing.sm }}>{reserve}</View> : null}
            </View>
            <View style={{ flex: 1, gap: spacing.md }}>
              {heading}
              {details}
            </View>
          </View>
        ) : (
          <>
            {picture}
            <View
              style={{
                gap: spacing.md,
                paddingHorizontal: spacing.md,
                paddingTop: picture ? 0 : spacing.md,
              }}
            >
              {heading}
              {fixed || !reserve ? null : <View style={{ gap: spacing.sm }}>{reserve}</View>}
              {details}
            </View>
          </>
        )}

        <View style={{ paddingHorizontal: twoColumns ? 0 : spacing.md, gap: spacing.sm }}>
          {disclosure ? <AdDisclosure text={disclosure} /> : null}
          <CreditFooter withPhotoCredit={false} />
        </View>
      </ScrollView>
      {fixed && reserve ? <BottomActionBar>{reserve}</BottomActionBar> : null}
    </View>
  );
}
