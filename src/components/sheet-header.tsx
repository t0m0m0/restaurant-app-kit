// シートの上の、題名と閉じるボタン。sheet.tsx と sheet.web.tsx で使う
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { minTouchSize, spacing, useColors } from '@/theme';

import { Icon } from './icon';
import { ThemedText } from './themed-text';

export type SheetProps = {
  title: string;
  /** exclude は除外のシート。題名の帯を藍の区画の色にする */
  tone?: 'plain' | 'exclude';
  /** 閉じるボタンの読み上げの名前。閉じると何が起きるかを言う */
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
};

export function SheetHeader({ title, tone = 'plain', closeLabel, onClose }: Omit<SheetProps, 'children'>) {
  const colors = useColors();
  const exclude = tone === 'exclude';
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: spacing.sm,
        paddingBottom: spacing.xs,
        paddingLeft: spacing.md,
        paddingRight: spacing.xs,
        backgroundColor: exclude ? colors.excludeContainer : colors.background,
      }}
    >
      <ThemedText
        variant="heading"
        accessibilityRole="header"
        aria-level={2}
        style={{ flex: 1, color: exclude ? colors.exclude : colors.label }}
      >
        {title}
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={closeLabel}
        onPress={onClose}
        style={({ pressed }) => ({
          width: minTouchSize,
          height: minTouchSize,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.5 : 1,
        })}
      >
        <Icon name="close" size={24} color={exclude ? colors.exclude : colors.label} />
      </Pressable>
    </View>
  );
}
