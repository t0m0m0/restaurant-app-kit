import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { expect, fn } from 'storybook/test';

import { ResultsSummaryBar } from '@/features/search/results-summary-bar';

const meta = {
  component: ResultsSummaryBar,
  parameters: { edgeToEdge: true },
  args: { count: 14, fetchedCount: 20, excludedCount: 6, onOpenExclusions: fn() },
} satisfies Meta<typeof ResultsSummaryBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 除外した店があるとき。札を押すと除外のシートを開く */
export const WithExclusions: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^6件を除外中/ }));
    await expect(args.onOpenExclusions).toHaveBeenCalledTimes(1);
  },
};

/** 除外した店がないとき。どこで除外を変えるかを伝えるため、札は残す */
export const NoExclusions: Story = { args: { count: 20, excludedCount: 0 } };

/** すべて除外して、候補がないとき */
export const NothingLeft: Story = { args: { count: 0, excludedCount: 20 } };

/** 数が大きく、画面が細いとき。並ばなければ札を次の行に折り返す */
export const LargeNumbers: Story = {
  args: { count: 1204, fetchedCount: 2380, excludedCount: 1176 },
  globals: { viewport: { value: 'mobile1' } },
};
