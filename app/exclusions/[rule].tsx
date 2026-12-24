// ルールごとの全件の画面は、フェーズ18で「いつも除外するお店」のシート(/exclusions)の1つの一覧にまとめた。
// 前の URL(ブラウザの履歴、ブックマーク)で開いたときは、同じ検索条件のままシートに移す
import { Redirect, useLocalSearchParams } from 'expo-router';

import { searchParamsForRoute, type SearchRouteParams } from '@/features/search/use-filtered-search';
import { pageMetadata } from '@/lib/seo';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('exclusions/[rule]');
}

export default function ExcludedByRuleRedirect() {
  const params = useLocalSearchParams<SearchRouteParams>();
  return <Redirect href={{ pathname: '/exclusions', params: searchParamsForRoute(params) }} />;
}
