import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { SiteLogo } from '@/components/site-logo';

const meta = {
  component: SiteLogo,
} satisfies Meta<typeof SiteLogo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** ホーム。説明は下に置く */
export const Home: Story = {};

/** 広い画面。説明を横に並べる */
export const Wide: Story = { args: { inline: true } };
