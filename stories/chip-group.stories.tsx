import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { useArgs } from 'storybook/preview-api';
import { expect, fn } from 'storybook/test';

import { ChipGroup, type ChipChoice } from '@/components/chip-group';

import { Controlled } from './controlled';

const distances: ChipChoice<number>[] = [
  { key: '300', label: '300m', value: 300 },
  { key: '500', label: '500m', value: 500 },
  { key: '1000', label: '1km', value: 1000 },
  { key: '2000', label: '2km', value: 2000 },
  { key: '3000', label: '3km', value: 3000 },
];

const genres: ChipChoice<number>[] = [
  '居酒屋',
  'ダイニングバー・バル',
  '創作料理',
  '和食',
  '洋食',
  'イタリアン・フレンチ',
  '中華',
  '焼肉・ホルモン',
].map((label, value) => ({ key: label, label, value }));

const meta = {
  // 部品は選択を自分で持たないので、ストーリーの側で持つ
  component: ChipGroup<number>,
  args: { title: '現在地からの距離', choices: distances, value: 500, onSelect: fn() },
  render: function Render(args) {
    const [, updateArgs] = useArgs();
    return (
      <Controlled value={args.value} onChange={(value) => updateArgs({ value })}>
        {(value, setValue) => (
          <ChipGroup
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
} satisfies Meta<typeof ChipGroup<number>>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 折り返して並べる。選ぶと印が移る */
export const Wrapped: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('radio', { name: '1km' }));
    await expect(args.onSelect).toHaveBeenCalledWith(1000);
    await expect(canvas.getByRole('radio', { name: '1km' })).toBeChecked();
    await expect(canvas.getByRole('radio', { name: '500m' })).not.toBeChecked();
  },
};

/** 横1行に並べ、横に送る。一覧の上の絞り込みに使う */
export const Scroll: Story = {
  args: { title: 'ジャンル', choices: genres, value: 0, scroll: true },
  globals: { viewport: { value: 'mobile1' } },
};
