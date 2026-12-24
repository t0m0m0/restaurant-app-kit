import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { useArgs } from 'storybook/preview-api';
import { expect, fn } from 'storybook/test';

import { FieldRow } from '@/components/field-row';
import { SelectField } from '@/components/select-field';

import { Controlled } from './controlled';

const meta = {
  component: SelectField<number>,
  args: {
    label: '現在地からの距離',
    choices: [300, 500, 1000, 2000, 3000].map((m) => ({ key: String(m), label: `${m}m以内`, value: m })),
    value: 1000,
    onSelect: fn(),
  },
  // 部品は選択を自分で持たないので、ストーリーの側で持つ
  render: function Render(args) {
    const [, updateArgs] = useArgs();
    return (
      <Controlled value={args.value} onChange={(value) => updateArgs({ value })}>
        {(value, setValue) => (
          <FieldRow label="距離">
            <SelectField
              {...args}
              value={value}
              onSelect={(next) => {
                args.onSelect(next);
                setValue(next);
              }}
            />
          </FieldRow>
        )}
      </Controlled>
    );
  },
} satisfies Meta<typeof SelectField<number>>;

export default meta;
type Story = StoryObj<typeof meta>;

/** ブラウザの選択肢を、ほかの欄と同じ枠で出す */
export const Distance: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const select = canvas.getByRole('combobox', { name: '現在地からの距離' });
    await userEvent.selectOptions(select, '500');
    await expect(args.onSelect).toHaveBeenCalledWith(500);
    await expect(select).toHaveValue('500');
  },
};
