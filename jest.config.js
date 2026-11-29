/** @type {import('jest').Config} */
module.exports = {
  projects: [
    {
      // ロジック(src/lib と API Routes)。React Native に依存しないので Node 環境で動かす
      displayName: 'logic',
      preset: 'jest-expo/node',
      testMatch: ['<rootDir>/src/**/*.test.ts', '<rootDir>/__tests__/**/*.test.ts'],
    },
    {
      // 画面やコンポーネントのテスト(必要になったら)
      displayName: 'ui',
      preset: 'jest-expo/ios',
      testMatch: ['<rootDir>/src/**/*.test.tsx', '<rootDir>/__tests__/**/*.test.tsx'],
    },
  ],
};
