import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { expect, fn } from 'storybook/test';

import { FieldButton, FieldRow } from '@/components/field-row';

const meta = {
  component: FieldButton,
  args: { label: '絞り込み', placeholder: '店名・ジャンル・こだわり', expanded: false, onPress: fn() },
  // 検索の条件の行として、左に項目名を置いて使う
  render: (args) => (
    <FieldRow label={args.label}>
      <FieldButton {...args} />
    </FieldRow>
  ),
} satisfies Meta<typeof FieldButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** まだ選んでいない。案内を細い字で出す */
export const Empty: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole('button', { name: '絞り込み、店名・ジャンル・こだわり' });
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(button);
    await expect(args.onPress).toHaveBeenCalledTimes(1);
  },
};

/** 選んだ値。太い字で出す */
export const Selected: Story = { args: { value: '居酒屋、個室あり' } };

/** 開いているとき */
export const Expanded: Story = { args: { expanded: true } };

/** 前の段を選ぶまで押せない(中エリア、小エリア) */
export const Disabled: Story = {
  args: { label: '中エリア', placeholder: '先に大エリアを選ぶ', disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toBeDisabled();
  },
};

/** 値が長いときは2行まで折り返す */
export const LongValue: Story = {
  args: { value: '居酒屋・ダイニングバー・創作料理、個室あり、飲み放題あり、禁煙席あり' },
  globals: { viewport: { value: 'mobile1' } },
};
