// 操作の直後に出す「取り消す」のバー。時間では消さない(読み上げや操作に時間がかかる人のため)。
// 閉じるボタンか、次の操作で消える
import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  minTouchSize,
  radius,
  readableWidth,
  spacing,
  stackBelowWidth,
  useColors,
} from '@/theme';

import { Icon } from './icon';
import { ThemedText } from './themed-text';

export function UndoBar({
  message,
  onUndo,
  onClose,
}: {
  message: string;
  onUndo: () => void;
  onClose: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  // 文字が大きいときは、文言を1行目、ボタンを2行目に置く。
  // 横に並べたままだと文言の欄が細くなり、1文字ずつ折り返してバーが画面の上まで伸びる
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < stackBelowWidth;
  // 広い画面では、一覧と同じ幅(readableWidth)の中に置く
  const sideInset = Math.max(spacing.md, (width - readableWidth) / 2 + spacing.md);

  // iOS は accessibilityLiveRegion が効かないので、出たことを読み上げる
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${message}。取り消すこともできます`);
  }, [message]);

  return (
    <Animated.View
      entering={FadeIn.duration(150)}
      exiting={FadeOut.duration(150)}
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute',
        left: sideInset,
        right: sideInset,
        bottom: insets.bottom + spacing.md,
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'stretch' : 'center',
        columnGap: spacing.sm,
        paddingLeft: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: radius.md,
        borderCurve: 'continuous',
        backgroundColor: colors.groupedRow,
        borderWidth: 1,
        borderColor: colors.separator,
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.18)',
      }}
    >
      <ThemedText
        style={[
          { paddingVertical: spacing.sm },
          stacked ? { paddingRight: spacing.md } : { flex: 1 },
        ]}
      >
        {message}
      </ThemedText>
      <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="取り消す"
          onPress={onUndo}
          style={({ pressed }) => ({
            minHeight: minTouchSize,
            justifyContent: 'center',
            paddingHorizontal: spacing.sm,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <ThemedText variant="headline" style={{ color: colors.tint }}>
            取り消す
          </ThemedText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="閉じる"
          onPress={onClose}
          style={({ pressed }) => ({
            minHeight: minTouchSize,
            minWidth: minTouchSize,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Icon name="close" />
        </Pressable>
      </View>
    </Animated.View>
  );
}
