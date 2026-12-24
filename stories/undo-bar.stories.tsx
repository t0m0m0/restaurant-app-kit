import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { View } from 'react-native';
import { expect, fn } from 'storybook/test';

import { UndoBar } from '@/components/undo-bar';

const meta = {
  component: UndoBar,
  parameters: { edgeToEdge: true },
  args: { message: '「居酒屋 みどり」を除外しました', onUndo: fn(), onClose: fn() },
  // 画面の下に重ねて出すので、高さのある枠の中に置く
  render: (args) => (
    <View style={{ height: 160 }}>
      <UndoBar {...args} />
    </View>
  ),
} satisfies Meta<typeof UndoBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 店を除外した直後。押すと元に戻す */
export const Excluded: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(await canvas.findByRole('button', { name: '取り消す' }));
    await expect(args.onUndo).toHaveBeenCalledTimes(1);
  },
};

/** 店名が長いとき */
export const LongName: Story = {
  args: { message: '「旬の魚と日本酒 個室居酒屋 みどりの蔵 駅前本店」を除外しました' },
  globals: { viewport: { value: 'mobile1' } },
};
