import { useRouter } from 'expo-router';

import { MessageState } from '@/components/state-view';
import { pageMetadata } from '@/lib/seo';

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('+not-found');
}

export default function NotFoundScreen() {
  const router = useRouter();

  return (
    <MessageState
      title="ページが見つかりません"
      actionTitle="トップページへ"
      onAction={() => router.replace('/')}
    />
  );
}
