// ホットペッパーグルメ Webサービスのクレジット表記。文言はガイドラインのまま変えない。
// https://webservice.recruit.co.jp/doc/hotpepper/guideline.html
import { Linking, Pressable, View } from 'react-native';

import { Text } from '@/components/ui';
import { minTouchSize, space, useTheme } from '@/theme';

const CREDIT_URL = 'http://webservice.recruit.co.jp/';

/**
 * 「Powered by ホットペッパーグルメ Webサービス」。リンクは「ホットペッパーグルメ Webサービス」の部分だけ。
 * リンク部分は押しやすいよう、最小のタップ領域を持たせる。
 */
export function HotpepperCredit() {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: space.lg,
      }}
    >
      <Text variant="footnote" tone="secondary">
        {'Powered by '}
      </Text>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="ホットペッパーグルメ Webサービス"
        accessibilityHint="ホットペッパーグルメ Webサービスのサイトを開きます"
        onPress={() => Linking.openURL(CREDIT_URL)}
        style={{ minHeight: minTouchSize, justifyContent: 'center' }}
      >
        <Text variant="footnote" style={{ color: colors.link, textDecorationLine: 'underline' }}>
          ホットペッパーグルメ Webサービス
        </Text>
      </Pressable>
    </View>
  );
}

/** 店の写真を表示する画面に出す表記 */
export function PhotoCredit() {
  return (
    <View style={{ paddingHorizontal: space.lg, paddingBottom: space.sm }}>
      <Text variant="footnote" tone="secondary" style={{ textAlign: 'center' }}>
        【画像提供：ホットペッパー グルメ】
      </Text>
    </View>
  );
}
