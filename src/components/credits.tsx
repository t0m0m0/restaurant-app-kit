// ホットペッパーグルメ Webサービスのクレジット表記。文言はガイドラインのまま変えない。
// https://webservice.recruit.co.jp/doc/hotpepper/guideline.html
import { Linking, Pressable, View } from 'react-native';

import { Text } from '@/components/ui';
import { minTouchSize, space, useTheme } from '@/theme';

const CREDIT_URL = 'http://webservice.recruit.co.jp/';

/** 「Powered by ホットペッパーグルメ Webサービス」。「ホットペッパーグルメ Webサービス」がリンク */
export function HotpepperCredit() {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="Powered by ホットペッパーグルメ Webサービス"
      accessibilityHint="ホットペッパーグルメ Webサービスのサイトを開きます"
      onPress={() => Linking.openURL(CREDIT_URL)}
      style={{ minHeight: minTouchSize, justifyContent: 'center', paddingHorizontal: space.lg, paddingVertical: space.sm }}
    >
      <Text variant="footnote" tone="secondary" style={{ textAlign: 'center' }}>
        Powered by{' '}
        <Text variant="footnote" style={{ color: colors.link, textDecorationLine: 'underline' }}>
          ホットペッパーグルメ Webサービス
        </Text>
      </Text>
    </Pressable>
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
