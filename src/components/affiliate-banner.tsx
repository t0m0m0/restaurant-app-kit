// 検索画面の下に出す、アフィリエイトの事業者(バリューコマース)のバナー広告。
// 管理画面が出すコードの noscript の形(バナー画像 gifbanner と、リンク referral)を、画像とボタンで作る。
// script(jsbanner)は Web でしか動かないので使わない。アプリと Web で同じものを出す。
// アフィリエイトがオフのとき(config が取れないあいだも)は、事業者のサーバーから何も読み込まない。
// バナーを変えたら、プライバシーポリシー(app/privacy.tsx)と「収益について」(app/about-revenue.tsx)も確かめる
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';

import { useAppConfig } from '@/features/shop/config';
import { radius, spacing, useColors, useMounted } from '@/theme';

import { ThemedText } from './themed-text';

const SITE_ID = '3791603';
/** 管理画面の「広告リンク作成」でバナーを選んだときの pid。予約ボタンのテキスト広告の pid とは別 */
const BANNER_PID = '892768866';

export const BANNER_IMAGE_URL = `https://ad.jp.ap.valuecommerce.com/servlet/gifbanner?sid=${SITE_ID}&pid=${BANNER_PID}`;
export const BANNER_LINK_URL = `https://ck.jp.ap.valuecommerce.com/servlet/referral?sid=${SITE_ID}&pid=${BANNER_PID}`;

type Size = { width: number; height: number };

export function AffiliateBanner() {
  const { affiliate } = useAppConfig();
  // サーバーの HTML にはバナーがない。引き継ぐ前に設定が届くと中身が食い違うので、画面に出てから出す
  const mounted = useMounted();
  const colors = useColors();
  // 画像の大きさは読み込むまでわからない。読めたら縦横比をそろえて出し、読めなければ何も出さない
  const [size, setSize] = useState<Size | null>(null);
  const [failed, setFailed] = useState(false);

  if (!mounted || !affiliate.enabled || failed) return null;

  return (
    <View
      style={
        size
          ? { alignItems: 'center', gap: spacing.xs }
          : // 読み込むまでは高さ0で隠す(display: none だと画像を読み込まないことがある)
            { height: 0, overflow: 'hidden' }
      }
      importantForAccessibility={size ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!size}
    >
      <View
        style={{
          alignSelf: 'center',
          borderWidth: 1,
          borderColor: colors.secondaryLabel,
          borderRadius: radius.sm,
          paddingHorizontal: spacing.xs,
        }}
        // 読み上げはボタンの名前(「広告。…」)で伝えるので、見た目の表記は読み上げから外す
        aria-hidden
      >
        <ThemedText variant="footnote">広告</ThemedText>
      </View>
      <Pressable
        // React Native Web の Pressable は、役割が link だと Enter で押せないので button にする(予約ボタンと同じ)
        accessibilityRole="button"
        accessibilityLabel="広告。ホットペッパーグルメのバナー"
        accessibilityHint="ブラウザで広告の飛び先を開きます"
        onPress={() => {
          // Web の openBrowserAsync は PC で別ウィンドウ(ポップアップ)になるので、Web は別タブで開く
          if (Platform.OS === 'web') void Linking.openURL(BANNER_LINK_URL);
          else void WebBrowser.openBrowserAsync(BANNER_LINK_URL);
        }}
        style={({ pressed }) => ({
          width: '100%',
          maxWidth: size?.width,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <Image
          source={{ uri: BANNER_IMAGE_URL }}
          accessible={false}
          // 広告の画像は端末に残さない
          cachePolicy="none"
          contentFit="contain"
          style={{ width: '100%', aspectRatio: size ? size.width / size.height : 1 }}
          onLoad={({ source }) => {
            // 1×1 の計測用の画像しか返ってこないとき(広告が止まっているなど)は出さない
            if (source.width <= 1 || source.height <= 1) setFailed(true);
            else setSize({ width: source.width, height: source.height });
          }}
          onError={() => setFailed(true)}
        />
      </Pressable>
    </View>
  );
}
