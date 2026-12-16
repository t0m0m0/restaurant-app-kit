// 除外ルールの画面はフェーズ15でなくした。除外の設定はホームの「検索から外すお店」だけでする。
// 前の版のリンクやブックマークで開いたときのために、検索画面へ置き換えで移す(履歴に残さない)
import { Redirect } from 'expo-router';

import { pageMetadata } from '@/lib/seo';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('rules/index');
}

export default function RulesRedirect() {
  return <Redirect href="/" />;
}
