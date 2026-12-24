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

/** 枠線。主な操作のとなりや、エラーの画面の再試行に使う */
export const Secondary: Story = { args: { title: 'もう一度試す', variant: 'secondary' } };

/** アイコン付き。店舗詳細の「この店を除外」 */
export const WithIcon: Story = {
  args: { title: 'この店を除外', variant: 'secondary', icon: 'hide' },
  play: async ({ canvas, args }) => {
    const button = canvas.getByRole('button', { name: args.title });
    await expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(48);
  },
};

/** 除外の操作。藍の塗り */
export const Exclude: Story = { args: { title: '追加', variant: 'exclude' } };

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
