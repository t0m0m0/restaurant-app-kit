// キーワードの一覧の画面はフェーズ15でなくした。キーワードはホームのチップで見て、削除する。
// 前の版のリンクやブックマークで開いたときのために、検索画面へ置き換えで移す(履歴に残さない)
import { Redirect } from 'expo-router';

import { pageMetadata } from '@/lib/seo';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('rules/keywords');
}

export default function KeywordRulesRedirect() {
  return <Redirect href="/" />;
}
