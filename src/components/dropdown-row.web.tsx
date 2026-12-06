import { useId } from 'react';

import { minTouchSize, radius, spacing, type as typography } from '@/theme';

import type { DropdownRowProps } from './dropdown-row';

export function DropdownRow<T>({
  label,
  accessibilityLabel,
  choices,
  value,
  onSelect,
}: DropdownRowProps<T>) {
  const id = useId();
  const selectedKey = choices.find((choice) => choice.value === value)?.key ?? '';

  return (
    <label
      htmlFor={id}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
        padding: `${spacing.xs}px ${spacing.md}px`,
        color: 'var(--label)',
        font: `${typography.body.fontSize / 16}rem system-ui, sans-serif`,
      }}
    >
      {label}
      <select
        id={id}
        aria-label={accessibilityLabel}
        value={selectedKey}
        onChange={(event) => {
          const choice = choices[event.currentTarget.selectedIndex];
          if (choice) onSelect(choice.value);
        }}
        style={{
          maxWidth: '100%',
          minHeight: minTouchSize,
          padding: `0 ${spacing.sm}px`,
          border: '1px solid var(--secondary-label)',
          borderRadius: radius.sm,
          color: 'inherit',
          backgroundColor: 'var(--grouped-row)',
          font: 'inherit',
          cursor: 'pointer',
        }}
      >
        {choices.map((choice) => (
          <option key={choice.key} value={choice.key}>{choice.label}</option>
        ))}
      </select>
    </label>
  );
}
