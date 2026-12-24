import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { expect, fn } from 'storybook/test';

import { MessageState } from '@/components/state-view';

const meta = {
  component: MessageState,
  args: { title: 'お店が見つかりませんでした', onAction: fn() },
} satisfies Meta<typeof MessageState>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 0件 */
export const Empty: Story = {
  args: { message: '距離を広げるか、条件を減らして探してください', actionTitle: '条件を変更' },
};

/** 通信の失敗など。やり直しのボタンを出す */
export const ErrorState: Story = {
  name: 'Error',
  args: {
    title: 'お店を読み込めませんでした',
    message: '通信の状態を確かめて、もう一度試してください',
    actionTitle: 'もう一度試す',
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'もう一度試す' }));
    await expect(args.onAction).toHaveBeenCalledTimes(1);
  },
};

/** 操作がないときはボタンを出さない */
export const TitleOnly: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
  },
};
