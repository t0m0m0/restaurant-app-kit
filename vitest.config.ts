// ストーリーをブラウザ(Chromium)で動かすテストの設定。Storybook の @storybook/addon-vitest が使う。
// ロジックのテストは Jest のまま(jest.config.js)。ここではストーリーだけを動かす
import { existsSync } from 'node:fs';

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// クラウドのセッションには Chromium が入っているので、それを使う。
// 手元では `npx playwright install chromium` で入れたものを使う
const preinstalled = '/opt/pw-browsers/chromium';
const executablePath = existsSync(preinstalled) ? preinstalled : undefined;

export default defineConfig({
  plugins: [storybookTest({ configDir: '.storybook' })],
  test: {
    name: 'storybook',
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({ launchOptions: { executablePath } }),
      instances: [{ browser: 'chromium' }],
    },
  },
});
