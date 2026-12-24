import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { expect, fn } from 'storybook/test';

import { ShopRowView } from '@/features/search/shop-row';
import type { Shop } from '@/lib/shop';

// 架空の店。写真は、実際の店の写真の代わりの単色の画像
const photo =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect width='100' height='100' fill='%23b08968'/%3E%3C/svg%3E";
const shop: Shop = {
  id: 'J000000001',
  name: '炭火とおでん みどり',
  genre: { code: 'G001', name: '居酒屋' },
  budget: { code: 'B002', name: '2001～3000円' },
  stationName: '新宿',
  lat: 35.691,
  lng: 139.7005,
  photo: { medium: photo },
};

const meta = {
  component: ShopRowView,
  parameters: { edgeToEdge: true },
  args: { shop, origin: { lat: 35.69, lng: 139.7 }, onPress: fn(), onExclude: fn() },
} satisfies Meta<typeof ShopRowView>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 現在地で探したとき。予算のとなりに距離を出す */
export const NearCurrentLocation: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: '炭火とおでん みどりを除外' }));
    await expect(args.onExclude).toHaveBeenCalledTimes(1);
    await expect(args.onPress).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: /^炭火とおでん みどり、.*現在地からの直線$/ }));
    await expect(args.onPress).toHaveBeenCalledTimes(1);
  },
};

/** エリアで探したとき。距離は出さない */
export const InArea: Story = { args: { origin: undefined } };

/** 写真がない店 */
export const WithoutPhoto: Story = { args: { shop: { ...shop, photo: undefined } } };

/** 予算がわからない店 */
export const UnknownBudget: Story = { args: { shop: { ...shop, budget: undefined } } };

/** 店名が長い店。切らずに折り返す */
export const LongName: Story = {
  args: { shop: { ...shop, name: '旬の魚と日本酒 全席個室居酒屋 みどりの蔵 新宿東口駅前本店' } },
  globals: { viewport: { value: 'mobile1' } },
};
