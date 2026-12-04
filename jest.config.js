// ロジック(src/lib と API Routes)は Node 環境、画面のテストは React Native 環境で動かす。
// API Routes のテストは app/ の中に置くとルートとして扱われるので tests/api/ に置く
const moduleNameMapper = { '^@/(.*)$': '<rootDir>/src/$1' };
// モックしていない fetch を呼んだら落とす(ホットペッパーを実際に呼ばないため)
const setupFilesAfterEnv = ['<rootDir>/tests/setup/no-real-fetch.ts'];

module.exports = {
  projects: [
    {
      displayName: 'node',
      preset: 'jest-expo/node',
      moduleNameMapper,
      setupFilesAfterEnv,
      testMatch: ['<rootDir>/src/**/*.test.ts', '<rootDir>/tests/**/*.test.ts'],
    },
    {
      displayName: 'native',
      preset: 'jest-expo/ios',
      moduleNameMapper,
      setupFilesAfterEnv,
      testMatch: ['<rootDir>/src/**/*.test.tsx'],
    },
  ],
};
