// Web 版の HTML の外枠。サーバーで動き、iOS と Android では使われない。
// 形は Expo の雛形(npx expo customize +html.tsx)に合わせ、次の2つだけを変えている。
// - 画面の文字は日本語なので lang="ja" にする(スクリーンリーダーが日本語の声で読む)
// - 最初の表示用の title。画面ごとの title は src/components/web-document-title.tsx が付ける
import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { ReactNode } from 'react';

import { SITE_NAME } from '@/components/site-name';

export default function Root({ children }: { children: ReactNode }) {
  // サーバー側の描画で、スクリプトやスタイルを入れる場所
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();

  return (
    <html {...htmlAttributes} lang="ja">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>{SITE_NAME}</title>
        <ScrollViewStyleReset />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
