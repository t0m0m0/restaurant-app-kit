// スクロールする画面の下端の余白。
// iOS は contentInsetAdjustmentBehavior="automatic" がホームインジケーターの分を空けるが、
// Android(edge-to-edge)は空けないので、最後のボタンがジェスチャーバーに重なる。Android だけ足す
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function useScrollBottomInset(): number {
  const { bottom } = useSafeAreaInsets();
  return Platform.OS === 'ios' ? 0 : bottom;
}
