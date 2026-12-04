import { useRouter } from 'expo-router';

import { MessageState } from '@/components/state-view';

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
