// Web 版の HTML の外枠。サーバーで動き、iOS と Android では使われない。
// 形は Expo の雛形(npx expo customize +html.tsx)に合わせ、次の1つだけを変えている。
// - 画面の文字は日本語なので lang="ja" にする(スクリーンリーダーが日本語の声で読む)
// title、説明、OGP などは、画面のファイルの generateMetadata が headNodes に入れる(src/lib/seo.ts)。
// ここに title を書くと二重になるので書かない。画面を移ったときの title は src/components/web-document-title.tsx が付ける
import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { ReactNode } from 'react';

export default function Root({ children }: { children: ReactNode }) {
  // サーバー側の描画で、スクリプトやスタイルを入れる場所
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();

  return (
    <html {...htmlAttributes} lang="ja">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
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
