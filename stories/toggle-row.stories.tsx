import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { useArgs } from 'storybook/preview-api';
import { expect, fn } from 'storybook/test';

import { Section, ToggleRow } from '@/components/grouped-list';

import { Controlled } from './controlled';

const meta = {
  component: ToggleRow,
  args: { label: 'チェーン店を除外', value: false, onValueChange: fn() },
  // 行はまとまり(Section)の中に置いて使う。オンオフは部品が自分で持たないので、ストーリーの側で持つ
  render: function Render(args) {
    const [, updateArgs] = useArgs();
    return (
      <Section title="除外するお店">
        <Controlled value={args.value} onChange={(value) => updateArgs({ value })}>
          {(value, setValue) => (
            <ToggleRow
              {...args}
              value={value}
              onValueChange={(next) => {
                args.onValueChange(next);
                setValue(next);
              }}
            />
          )}
        </Controlled>
      </Section>
    );
  },
} satisfies Meta<typeof ToggleRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 行のどこを押しても切り替わる */
export const Off: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const toggle = canvas.getByRole('switch', { name: args.label });
    await expect(toggle).not.toBeChecked();
    await userEvent.click(toggle);
    await expect(args.onValueChange).toHaveBeenCalledWith(true);
    await expect(toggle).toBeChecked();
  },
};

export const On: Story = { args: { value: true } };

/** 補足は読み上げの名前にも入る */
export const WithDetail: Story = {
  args: { value: true, detail: '全国に店がある飲食店を検索結果に出しません' },
  play: async ({ canvas, args }) => {
    await expect(
      canvas.getByRole('switch', { name: `${args.label}、${args.detail}` }),
    ).toBeVisible();
  },
};

/** 読み込み中など、操作できないとき */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('switch', { name: args.label })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
};
