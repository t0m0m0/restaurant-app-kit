import { Host, Picker } from '@expo/ui';
import { useWindowDimensions, View } from 'react-native';

import { minTouchSize, spacing, stackBelowWidth } from '@/theme';

import type { Choice } from './choice-list';
import { ThemedText } from './themed-text';

export type DropdownRowProps<T> = {
  label: string;
  accessibilityLabel: string;
  choices: readonly Choice<T>[];
  value: T;
  onSelect: (value: T) => void;
};

export function DropdownRow<T>({
  label,
  accessibilityLabel,
  choices,
  value,
  onSelect,
}: DropdownRowProps<T>) {
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < stackBelowWidth;
  const selectedKey = choices.find((choice) => choice.value === value)?.key ?? '';

  return (
    <View
      style={{
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'stretch' : 'center',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        gap: spacing.sm,
      }}
    >
      <ThemedText accessible={false} importantForAccessibility="no">{label}</ThemedText>
      <Host
        colorScheme="light"
        matchContents={{ vertical: true }}
        style={{ flex: stacked ? undefined : 1, minHeight: minTouchSize }}
      >
        <Picker
          appearance="menu"
          accessibilityLabel={accessibilityLabel}
          selectedValue={selectedKey}
          onValueChange={(key) => {
            const choice = choices.find((option) => option.key === key);
            if (choice) onSelect(choice.value);
          }}
        >
          {choices.map((choice) => (
            <Picker.Item key={choice.key} label={choice.label} value={choice.key} />
          ))}
        </Picker>
      </Host>
    </View>
  );
}
