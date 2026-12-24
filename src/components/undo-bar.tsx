// 操作の直後に出す「取り消す」のバー。React Native Paper の Snackbar を使う。
// しばらく(autoHideMs)たつと自然に消える。閉じるボタンでもすぐ消せる。
// 読み上げや操作に時間がかかる人のため、次のあいだは時間を止めて出したままにする。
// - スクリーンリーダーがオンのとき(iOS と Android)
// - バーにポインターが乗っているとき、バーのボタンにフォーカスがあるとき(主に Web)
// 時間を止めたあとに再開したときは、また autoHideMs だけ出す
// 新しい操作のバーを出すときは、呼ぶ側で操作ごとに key を変えて作り直す(文言が同じでも時間を数え直すため)
// Paper の action と閉じるアイコンは高さが 38 と 40 で、タップ領域の 48 に届かないので、中身はこちらで組む
import { useEffect, useEffectEvent, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  minTouchSize,
  palette,
  radius,
  readableWidth,
  spacing,
  stackBelowWidth,
  type,
  useColors,
} from '@/theme';

import { Icon } from './icon';
import { ThemedText } from './themed-text';

/** バーを出しておく時間。Material 3 のスナックバーの目安(4〜10秒)の中で、Paper の既定(DURATION_MEDIUM)と同じ */
const autoHideMs = 7_000;

/** スクリーンリーダーがオンか。Web の react-native-web は常に true を返すので、Web では見ない */
function useScreenReaderEnabled(): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let active = true;
    AccessibilityInfo.isScreenReaderEnabled().then((on) => {
      if (active) setEnabled(on);
    });
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setEnabled);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  return enabled;
}

export function UndoBar({
  message,
  onUndo,
  onClose,
  bottomOffset = 0,
  fill = false,
}: {
  message: string;
  onUndo: () => void;
  onClose: () => void;
  /** 画面の下に固定したボタンなどの高さ。その上に出して重ならないようにする */
  bottomOffset?: number;
  /** 置いた枠の幅いっぱいに出す。シートの中など、枠がすでに一覧の幅になっているとき */
  fill?: boolean;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  // 文字が大きいときは、文言を1行目、ボタンを2行目に置く
  const stacked = width / fontScale < stackBelowWidth;
  // 広い画面では、一覧と同じ幅(readableWidth)の中に置く
  const sideInset = fill ? 0 : Math.max(0, (width - readableWidth) / 2);

  // iOS は accessibilityLiveRegion が効かないので、出たことを読み上げる
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${message}。取り消すこともできます`);
  }, [message]);

  const screenReader = useScreenReaderEnabled();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = screenReader || hovered || focused;
  // onClose は呼ぶ側で毎回作り直されるので、タイマーの依存に入れない
  const hide = useEffectEvent(onClose);
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(hide, autoHideMs);
    return () => clearTimeout(timer);
  }, [paused, message]);

  return (
    <Snackbar
      visible
      duration={Number.POSITIVE_INFINITY}
      onDismiss={onClose}
      accessibilityLiveRegion="polite"
      // 白い面に枠線と影。黒い面は画面の中で強すぎる
      style={{
        backgroundColor: palette.background,
        borderWidth: 1,
        borderColor: palette.outline,
        borderRadius: radius.md,
      }}
      wrapperStyle={{
        left: sideInset,
        right: sideInset,
        // Paper の既定は width: '100%' で、左右の余白を足すと右にはみ出す。余白の間に収める
        width: 'auto',
        bottom: bottomOffset > 0 ? bottomOffset : insets.bottom + spacing.sm,
      }}
      contentStyle={{ marginLeft: spacing.md, marginRight: spacing.xs, marginVertical: spacing.xs }}
    >
      <View
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          flexDirection: stacked ? 'column' : 'row',
          alignItems: stacked ? 'stretch' : 'center',
          columnGap: spacing.xs,
        }}
      >
        <ThemedText
          style={[
            type.subhead,
            { color: colors.label, paddingVertical: spacing.sm },
            stacked ? null : { flex: 1 },
          ]}
        >
          {message}
        </ThemedText>
        <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end' }}>
          <Pressable
            accessibilityRole="button"
            onPress={onUndo}
            style={({ pressed }) => ({
              minHeight: minTouchSize,
              justifyContent: 'center',
              paddingHorizontal: spacing.sm + spacing.xs,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <ThemedText variant="subhead" style={{ color: colors.tint, fontWeight: '700' }}>
              取り消す
            </ThemedText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="閉じる"
            onPress={onClose}
            style={({ pressed }) => ({
              width: minTouchSize,
              height: minTouchSize,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Icon name="close" color={colors.label} />
          </Pressable>
        </View>
      </View>
    </Snackbar>
  );
}
