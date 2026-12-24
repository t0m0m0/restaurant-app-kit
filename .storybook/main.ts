// Storybook の設定。部品を Web(react-native-web)で描く。
// @storybook/addon-mcp が、エージェント(Claude Code など)から使う窓口を http://localhost:6006/mcp に出す
import { fileURLToPath } from 'node:url';

import type { StorybookConfig } from '@storybook/react-native-web-vite';
import { mergeConfig } from 'vite';

const config: StorybookConfig = {
  // ストーリーは src の外に置く。画面のファイル(src/components など)と分け、アプリのバンドルとレビューの対象に混ぜない
  stories: ['../stories/**/*.stories.tsx'],
  // アプリと同じ書体(public/fonts/)を配る。読み込むのは preview-head.html
  staticDirs: ['../public'],
  addons: [
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    '@storybook/addon-vitest',
    '@storybook/addon-mcp',
  ],
  framework: {
    name: '@storybook/react-native-web-vite',
    options: {},
  },
  core: { disableTelemetry: true },
  viteFinal: (viteConfig) =>
    mergeConfig(viteConfig, {
      resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
      // Expo(Metro)が埋め込む値。部品が Web かどうかの判定に使う
      define: { 'process.env.EXPO_OS': JSON.stringify('web') },
    }),
};

export default config;
