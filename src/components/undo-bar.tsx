// 操作の直後に出す「取り消す」のバー。React Native Paper の Snackbar を使う。
// 時間では消さない(読み上げや操作に時間がかかる人のため)。閉じるボタンか、次の操作で消える。
// Paper の action と閉じるアイコンは高さが 38 と 40 で、タップ領域の 48 に届かないので、中身はこちらで組む
import { useEffect } from 'react';
import { AccessibilityInfo, useWindowDimensions, View } from 'react-native';
import { Button, IconButton, Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  minTouchSize,
  palette,
  readableWidth,
  spacing,
  stackBelowWidth,
  type,
  useColors,
} from '@/theme';

import { ThemedText } from './themed-text';

export function UndoBar({
  message,
  onUndo,
  onClose,
  bottomOffset = 0,
}: {
  message: string;
  onUndo: () => void;
  onClose: () => void;
  /** 画面の下に固定したボタンなどの高さ。その上に出して重ならないようにする */
  bottomOffset?: number;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  // 文字が大きいときは、文言を1行目、ボタンを2行目に置く
  const stacked = width / fontScale < stackBelowWidth;
  // 広い画面では、一覧と同じ幅(readableWidth)の中に置く
  const sideInset = Math.max(0, (width - readableWidth) / 2);

  // iOS は accessibilityLiveRegion が効かないので、出たことを読み上げる
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${message}。取り消すこともできます`);
  }, [message]);

  return (
    <Snackbar
      visible
      duration={Number.POSITIVE_INFINITY}
      onDismiss={onClose}
      accessibilityLiveRegion="polite"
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
        style={{
          flexDirection: stacked ? 'column' : 'row',
          alignItems: stacked ? 'stretch' : 'center',
          columnGap: spacing.xs,
        }}
      >
        <ThemedText
          style={[
            type.subhead,
            { color: colors.inverseOnSurface, paddingVertical: spacing.sm },
            stacked ? null : { flex: 1 },
          ]}
        >
          {message}
        </ThemedText>
        <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end' }}>
          <Button
            mode="text"
            textColor={palette['inverse-tint']}
            onPress={onUndo}
            accessibilityLabel="取り消す"
            contentStyle={{ minHeight: minTouchSize }}
          >
            取り消す
          </Button>
          <IconButton
            icon="close"
            iconColor={palette['inverse-on-surface']}
            accessibilityLabel="閉じる"
            onPress={onClose}
            style={{ width: minTouchSize, height: minTouchSize, margin: 0 }}
          />
        </View>
      </View>
    </Snackbar>
  );
}
