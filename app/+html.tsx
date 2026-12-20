// Web 版の HTML の外枠。サーバーで動き、iOS と Android では使われない。
// 形は Expo の雛形(npx expo customize +html.tsx)に合わせ、次の1つだけを変えている。
// - 画面の文字は日本語なので lang="ja" にする(スクリーンリーダーが日本語の声で読む)
// title、説明、OGP などは、画面のファイルの generateMetadata が headNodes に入れる(src/lib/seo.ts)。
// ここに title を書くと二重になるので書かない。画面を移ったときの title は src/components/web-document-title.tsx が付ける
// head には JSON-LD の WebSite(src/lib/seo.ts の websiteJsonLd())も入れ、検索結果のサイト名を「ジモトメシ」にしやすくする(SPEC.md のフェーズ17)。
// - ここに置くのは、generateMetadata が返す Metadata に JSON-LD の項目がない(other は meta タグになる)ため。
//   画面に置くと、画面のファイルとネイティブ版に Web だけの処理が入る
// - ここには今のパスが渡らないので、すべてのページの head に同じものが入る。
//   WebSite はサイト全体のことなので、トップ以外や noindex のページにあっても意味は変わらない
// - 子の文字列で入れる書き方は React の版で扱いが変わりうるので、dangerouslySetInnerHTML で入れる。
//   serializeJsonLd が「<」を置き換えるので、値に </script> があっても script は途中で終わらない
import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { ReactNode } from 'react';

import { serializeJsonLd, websiteJsonLd } from '@/lib/seo';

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
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(websiteJsonLd()) }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
