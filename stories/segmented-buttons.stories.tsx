import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { useArgs } from 'storybook/preview-api';
import { expect, fn } from 'storybook/test';

import { SegmentedButtons } from '@/components/segmented-buttons';

import { Controlled } from './controlled';

const meta = {
  component: SegmentedButtons<string>,
  args: {
    label: '探す場所',
    segments: [
      { value: 'location', label: '現在地の近く' },
      { value: 'area', label: 'エリアを選ぶ' },
    ],
    value: 'location',
    onSelect: fn(),
  },
  // 部品は選択を自分で持たないので、ストーリーの側で持つ
  render: function Render(args) {
    const [, updateArgs] = useArgs();
    return (
      <Controlled value={args.value} onChange={(value) => updateArgs({ value })}>
        {(value, setValue) => (
          <SegmentedButtons
            {...args}
            value={value}
            onSelect={(next) => {
              args.onSelect(next);
              setValue(next);
            }}
          />
        )}
      </Controlled>
    );
  },
} satisfies Meta<typeof SegmentedButtons<string>>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 検索の条件の「場所」。選んでいる方にチェックが付く */
export const TwoSegments: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'エリアを選ぶ' }));
    await expect(args.onSelect).toHaveBeenCalledWith('area');
    await expect(canvas.getByRole('radio', { name: 'エリアを選ぶ' })).toBeChecked();
    await expect(canvas.getByRole('radio', { name: '現在地の近く' })).not.toBeChecked();
  },
};
