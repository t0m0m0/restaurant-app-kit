import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { useState } from 'react';
import { expect, fn } from 'storybook/test';

import { RulesPanelView, type RulesPanelViewProps } from '@/features/exclusion/rules-panel-view';

const keyword = (id: string, value: string) =>
  ({ id, type: 'keyword', value, enabled: true }) as const;

/** 入力欄の開閉だけを持つ。ほかの値は args のまま */
function Panel(props: RulesPanelViewProps) {
  const [adding, setAdding] = useState(props.adding);
  return (
    <RulesPanelView
      {...props}
      adding={adding}
      onToggleAdd={() => {
        props.onToggleAdd();
        setAdding((open) => !open);
      }}
    />
  );
}

const meta = {
  component: RulesPanelView,
  parameters: { edgeToEdge: true },
  args: {
    chain: { on: true, disabled: false, brandCount: 1141 },
    onChainChange: fn(),
    onOpenBrands: fn(),
    keywords: [keyword('k1', '居酒屋'), keyword('k2', '食べ放題')],
    onRemoveKeyword: fn(),
    adding: false,
    onToggleAdd: fn(),
    input: { value: '', error: null, onChangeText: fn(), onSubmitEditing: fn(), add: fn() },
    shopRuleCount: 3,
    onOpenShops: fn(),
  },
  render: (args) => <Panel {...args} />,
} satisfies Meta<typeof RulesPanelView>;

export default meta;
type Story = StoryObj<typeof meta>;

/** ホーム。スイッチ、キーワードの削除、一覧への入口が押せる */
export const Home: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('switch', { name: 'チェーン店を除外' }));
    await expect(args.onChainChange).toHaveBeenCalledWith(false);
    await userEvent.click(canvas.getByRole('button', { name: '居酒屋、このキーワードの除外を削除' }));
    await expect(args.onRemoveKeyword).toHaveBeenCalledWith(args.keywords[0]);
    await userEvent.click(canvas.getByRole('button', { name: /^個別に除外した店/ }));
    await expect(args.onOpenShops).toHaveBeenCalledTimes(1);
  },
};

/** 検索結果から開いたとき。この検索で当たった件数を出す */
export const WithCounts: Story = {
  args: {
    chain: { on: true, disabled: false, brandCount: 1141, excludedCount: 4 },
    keywordCounts: new Map([['k1', 2]]),
  },
};

/** 何も除外していないとき */
export const Empty: Story = {
  args: { chain: { on: false, disabled: false, brandCount: 1141 }, keywords: [], shopRuleCount: 0 },
};

/** 「追加」を押すと、入力欄が開いてフォーカスが移る */
export const AddingKeyword: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: '除外キーワードを追加' }));
    await expect(canvas.getByRole('textbox', { name: '除外するキーワード' })).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: '追加' }));
    await expect(args.input.add).toHaveBeenCalledTimes(1);
  },
};

/** 同じキーワードを足そうとしたとき */
export const KeywordError: Story = {
  args: {
    adding: true,
    input: {
      value: '居酒屋',
      error: '「居酒屋」はもう追加しています',
      onChangeText: fn(),
      onSubmitEditing: fn(),
      add: fn(),
    },
  },
};

/** 広い画面で横に並べるとき。四方を囲む */
export const Boxed: Story = { args: { boxed: true }, parameters: { edgeToEdge: false } };

/** キーワードが多いとき */
export const ManyKeywords: Story = {
  args: {
    keywords: ['居酒屋', '食べ放題', '焼肉', 'カラオケ', 'ファミリーレストラン', '回転寿司'].map((v, i) =>
      keyword(`m${i}`, v),
    ),
  },
  globals: { viewport: { value: 'mobile1' } },
};
