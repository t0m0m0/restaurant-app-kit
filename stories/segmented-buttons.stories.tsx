import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { useState } from 'react';
import { expect, fn } from 'storybook/test';

import { SegmentedButtons } from '@/components/segmented-buttons';

const meta = {
  component: SegmentedButtons<string>,
  args: {
    label: '探し方',
    segments: [
      { value: 'location', label: '現在地', icon: 'crosshairs-gps' },
      { value: 'area', label: 'エリア', icon: 'map-marker-outline' },
    ],
    value: 'location',
    onSelect: fn(),
  },
  // 部品は選択を自分で持たないので、ストーリーの側で持つ
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <SegmentedButtons
        {...args}
        value={value}
        onSelect={(next) => {
          args.onSelect(next);
          setValue(next);
        }}
      />
    );
  },
} satisfies Meta<typeof SegmentedButtons<string>>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 2つの探し方を切り替える */
export const TwoSegments: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'エリア' }));
    await expect(args.onSelect).toHaveBeenCalledWith('area');
    await expect(canvas.getByRole('radio', { name: 'エリア' })).toBeChecked();
    await expect(canvas.getByRole('radio', { name: '現在地' })).not.toBeChecked();
  },
};
