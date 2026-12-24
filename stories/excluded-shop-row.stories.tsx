import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { expect, fn } from 'storybook/test';

import { ExcludedShopRow } from '@/features/exclusion/excluded-shop-rows';

const meta = {
  component: ExcludedShopRow,
  parameters: { edgeToEdge: true },
  args: { name: '居酒屋 あおば 東口店', reasons: ['「居酒屋」を含む'], onPress: fn(), onShowBrand: fn() },
} satisfies Meta<typeof ExcludedShopRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** キーワードか、個別の除外に当たった店 */
export const ByKeyword: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: /居酒屋 あおば/ }));
    await expect(args.onPress).toHaveBeenCalledTimes(1);
  },
};

/** ブランドの一覧にある店。「表示する」で、そのブランドを除外しないようにする */
export const ByChain: Story = {
  args: { reasons: ['チェーン店'], brand: '居酒屋 あおば' },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'ブランド「居酒屋 あおば」を検索結果に表示する' }),
    );
    await expect(args.onShowBrand).toHaveBeenCalledWith('居酒屋 あおば');
    await expect(args.onPress).not.toHaveBeenCalled();
  },
};

/** 複数に当たった店。理由をすべて並べる */
export const ManyReasons: Story = {
  args: { reasons: ['チェーン店', '「居酒屋」を含む', '個別に除外'], brand: '居酒屋 あおば' },
};
