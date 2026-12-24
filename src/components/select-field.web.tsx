// Web 版。ブラウザの select に、ほかの欄と同じ枠と矢印を付ける
import { View } from 'react-native';

import { fontFamily, minTouchSize, radius, spacing, type as typography } from '@/theme';

import { Icon } from './icon';
import type { SelectFieldProps } from './select-field';

export function SelectField<T>({ label, choices, value, onSelect }: SelectFieldProps<T>) {
  const selectedKey = choices.find((choice) => choice.value === value)?.key ?? '';

  return (
    <View style={{ justifyContent: 'center' }}>
      <select
        aria-label={label}
        value={selectedKey}
        onChange={(event) => {
          const choice = choices[event.currentTarget.selectedIndex];
          if (choice) onSelect(choice.value);
        }}
        style={{
          width: '100%',
          minHeight: minTouchSize,
          margin: 0,
          padding: `0 36px 0 ${spacing.sm + spacing.xs}px`,
          border: '1px solid var(--outline)',
          borderRadius: radius.md,
          color: 'var(--label)',
          backgroundColor: 'var(--background)',
          fontFamily,
          fontSize: `${typography.headline.fontSize / 16}rem`,
          fontWeight: 700,
          appearance: 'none',
          cursor: 'pointer',
        }}
      >
        {choices.map((choice) => (
          <option key={choice.key} value={choice.key}>
            {choice.label}
          </option>
        ))}
      </select>
      <View pointerEvents="none" style={{ position: 'absolute', right: spacing.sm + spacing.xs }}>
        <Icon name="chevronDown" />
      </View>
    </View>
  );
}
