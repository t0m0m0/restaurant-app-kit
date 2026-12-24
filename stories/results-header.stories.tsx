import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { expect, fn } from 'storybook/test';

import { ResultsHeader } from '@/features/search/results-header';

const meta = {
  component: ResultsHeader,
  parameters: { edgeToEdge: true },
  args: { place: '現在地から1000m以内', conditions: '予算の指定なし', onBack: fn(), onEdit: fn() },
} satisfies Meta<typeof ResultsHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 場所と条件の要約。行を押すと条件の変更のシートを開く */
export const CurrentLocation: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveAccessibleName(
      '現在地から1000m以内の検索結果',
    );
    await userEvent.click(canvas.getByRole('button', { name: /条件を変更$/ }));
    await expect(args.onEdit).toHaveBeenCalledTimes(1);
    await userEvent.click(canvas.getByRole('button', { name: '戻る' }));
    await expect(args.onBack).toHaveBeenCalledTimes(1);
  },
};

/** 条件が多いとき。2行まで折り返す */
export const ManyConditions: Story = {
  args: { place: '新宿東口・歌舞伎町', conditions: '〜5,000円、居酒屋、個室あり、飲み放題あり ほか2件' },
  globals: { viewport: { value: 'mobile1' } },
};

/** 検索条件がないとき。「条件を変更」は出さない */
export const NoConditions: Story = {
  args: { place: '検索結果', conditions: undefined, onEdit: undefined },
};
