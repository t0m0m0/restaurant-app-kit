// 選択肢から1つを選ぶ欄。iOS と Android は OS のメニュー、Web はブラウザの select(select-field.web.tsx)
import { Host, Picker } from '@expo/ui';
import { View } from 'react-native';

import { minTouchSize, radius, spacing, useColors } from '@/theme';

import type { Choice } from './choice-list';

export type SelectFieldProps<T> = {
  /** 読み上げの名前 */
  label: string;
  choices: readonly Choice<T>[];
  value: T;
  onSelect: (value: T) => void;
};

export function SelectField<T>({ label, choices, value, onSelect }: SelectFieldProps<T>) {
  const colors = useColors();
  const selectedKey = choices.find((choice) => choice.value === value)?.key ?? '';

  return (
    <View
      style={{
        minHeight: minTouchSize,
        justifyContent: 'center',
        paddingHorizontal: spacing.xs,
        borderWidth: 1,
        borderColor: colors.outline,
        borderRadius: radius.md,
        borderCurve: 'continuous',
        backgroundColor: colors.background,
      }}
    >
      <Host
        colorScheme="light"
        matchContents={{ vertical: true }}
        style={{ minHeight: minTouchSize - 2 }}
      >
        <Picker
          appearance="menu"
          accessibilityLabel={label}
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
