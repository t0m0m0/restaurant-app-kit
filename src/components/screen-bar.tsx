// 画面の上に自分で描くヘッダーの枠。左に戻るボタン、右に中身を置く(検索結果)。
// OS のヘッダーは高さが決まっていて、場所と条件の2行と「条件を変更」が入らないため、画面の側で描く
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { minTouchSize, spacing, useColors } from '@/theme';

import { Icon } from './icon';

/** 戻るボタン。Web の標準のヘッダーの戻るボタンは 30×30 と小さく、名前も英語になるので、そちらでもこれを使う */
export function BackButton({ onPress }: { onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="戻る"
      onPress={onPress}
      style={({ pressed }) => ({
        width: minTouchSize + spacing.xs,
        minHeight: minTouchSize + spacing.sm,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? colors.placeholder : undefined,
      })}
    >
      <Icon name="back" size={24} color={colors.label} />
    </Pressable>
  );
}

export function ScreenBar({ onBack, children }: { onBack: () => void; children: ReactNode }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        paddingTop: insets.top,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
      }}
    >
      <BackButton onPress={onBack} />
      <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
    </View>
  );
}
