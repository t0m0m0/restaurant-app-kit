import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { expect, fn } from 'storybook/test';

import { Button } from '@/components/button';

const meta = {
  component: Button,
  args: { title: 'この条件で探す', onPress: fn() },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 塗り。画面でいちばん主な操作に使う */
export const Primary: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: args.title }));
    await expect(args.onPress).toHaveBeenCalledTimes(1);
  },
};

/** 控えめな塗り。主な操作のとなりや、エラーの画面の再試行に使う */
export const Secondary: Story = { args: { title: 'もう一度試す', variant: 'secondary' } };

/** 枠線と朱の文字 */
export const Outlined: Story = { args: { title: '条件を変更', variant: 'outlined' } };

/** 元に戻せない操作 */
export const Destructive: Story = { args: { title: 'すべて削除', variant: 'destructive' } };

/** 場所を取りたくないところで使う。タップできる高さは変わらない */
export const Small: Story = {
  args: { title: '条件を変更', variant: 'secondary', size: 'small' },
  play: async ({ canvas, args }) => {
    const button = canvas.getByRole('button', { name: args.title });
    await expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(48);
  },
};

/** 押せないとき */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('button', { name: args.title })).toBeDisabled();
  },
};

/** 処理中。文字の代わりに回る印を出し、読み上げの名前は残す */
export const Loading: Story = {
  args: { loading: true },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('button', { name: args.title })).toBeDisabled();
  },
};

/** 文字が長いときは切らずに折り返す */
export const LongTitle: Story = {
  args: { title: 'ホットペッパーグルメのページを開いて、このお店の空席を確認して予約する' },
  globals: { viewport: { value: 'mobile1' } },
};
