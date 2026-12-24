import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { expect, fn } from 'storybook/test';

import { SheetHeader } from '@/components/sheet-header';

const meta = {
  component: SheetHeader,
  parameters: { edgeToEdge: true },
  args: { title: '条件を変更', closeLabel: '条件を変えずに閉じる', onClose: fn() },
} satisfies Meta<typeof SheetHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 条件の変更のシート */
export const Conditions: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: args.closeLabel }));
    await expect(args.onClose).toHaveBeenCalledTimes(1);
  },
};

/** 除外のシート。すぐ下の藍の区画とつながる色にする */
export const Exclusions: Story = {
  args: { title: 'いつも除外するお店', tone: 'exclude', closeLabel: '閉じて検索結果に戻る' },
};
