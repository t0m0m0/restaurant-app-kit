// アプリの設定(GET /api/config)。アフィリエイトのオンオフはサーバーの環境変数で決まるので、
// アプリを出し直さずに切り替えられる。取れないあいだと取れなかったときはオフとして扱う
import { useQuery, type QueryClient } from '@tanstack/react-query';

import { AFFILIATE_OFF_CONFIG, fetchAppConfig } from '@/lib/app-config';
import type { AppConfig } from '@/lib/links';

const appConfigQuery = {
  queryKey: ['app-config'],
  queryFn: () => fetchAppConfig(),
  // サーバー側の切り替えが、アプリを開き直さなくても数分で届くようにする
  staleTime: 1000 * 60 * 5,
} as const;

export function useAppConfig(): AppConfig {
  const { data } = useQuery(appConfigQuery);
  return data ?? AFFILIATE_OFF_CONFIG;
}

/** 起動したときに先に取っておく。店舗詳細を開いたときに待たせないため */
export function prefetchAppConfig(queryClient: QueryClient): void {
  void queryClient.prefetchQuery(appConfigQuery);
}
