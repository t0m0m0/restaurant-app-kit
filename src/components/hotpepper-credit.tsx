// ホットペッパーのクレジット表示。ガイドラインのテキスト形式
//   Powered by <a href="http://webservice.recruit.co.jp/">ホットペッパーグルメ Webサービス</a>
// のとおりに出す。文言を変えない。
import { Linking, Pressable, View } from 'react-native';

import { minTouchSize, spacing, useColors } from '@/theme';

import { ThemedText } from './themed-text';

export const HOTPEPPER_CREDIT_URL = 'http://webservice.recruit.co.jp/';
const SERVICE_NAME = 'ホットペッパーグルメ Webサービス';

/** 写真を表示する画面に出す表記。ガイドラインの文言のまま */
export const PHOTO_CREDIT = '【画像提供：ホットペッパー グルメ】';

/** 店舗データを表示する画面に出すクレジット */
export function HotpepperCredit({ inline = false }: { inline?: boolean }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Powered by ${SERVICE_NAME}`}
      accessibilityHint="ブラウザでリクルートWEBサービスのページを開きます"
      onPress={() => Linking.openURL(HOTPEPPER_CREDIT_URL)}
      style={({ pressed }) => ({
        minHeight: minTouchSize,
        justifyContent: 'center',
        alignSelf: inline ? 'flex-start' : 'center',
        paddingHorizontal: inline ? 0 : spacing.sm,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <ThemedText variant="footnote" style={{ textAlign: 'center' }}>
        Powered by{' '}
        <ThemedText
          variant="footnote"
          style={{ color: colors.link, textDecorationLine: 'underline' }}
        >
          {SERVICE_NAME}
        </ThemedText>
      </ThemedText>
    </Pressable>
  );
}

/** 写真を表示する画面の表記 */
export function PhotoCredit() {
  return (
    <ThemedText variant="footnote" style={{ textAlign: 'center' }}>
      {PHOTO_CREDIT}
    </ThemedText>
  );
}

/**
 * 一覧や詳細の末尾に置く、クレジットのまとまり。
 * compact は一覧の上に置くとき。左にそろえて上下の余白をなくし、店がすぐ見えるようにする(リンクの高さは変えない)
 */
export function CreditFooter({
  withPhotoCredit,
  compact = false,
}: {
  withPhotoCredit: boolean;
  compact?: boolean;
}) {
  return (
    <View
      style={{
        alignItems: compact ? 'flex-start' : 'center',
        gap: compact ? 0 : spacing.xs,
        paddingVertical: compact ? 0 : spacing.md,
      }}
    >
      {withPhotoCredit ? <PhotoCredit /> : null}
      <HotpepperCredit inline={compact} />
    </View>
  );
}
