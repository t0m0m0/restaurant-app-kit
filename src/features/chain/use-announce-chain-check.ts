// チェーンかどうかを確かめ終えたことを、スクリーンリーダーで読み上げる(WCAG 4.1.3 ステータスメッセージ)。
// 確かめ終えると、表示中の一覧から店が消えることがある。見えている人は気づけるが、読み上げでは気づけないため
import { useEffect, useRef } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useAnnounceChainCheck(checking: boolean, excludedTotal: number) {
  const wasChecking = useRef(checking);
  const total = useRef(excludedTotal);

  // 読み上げに使う件数は最新にしておく(件数が変わっただけでは読み上げない)
  useEffect(() => {
    total.current = excludedTotal;
  });

  useEffect(() => {
    if (wasChecking.current && !checking) {
      AccessibilityInfo.announceForAccessibility(
        `チェーン店かどうかを確かめました。${total.current}件を除外しています`,
      );
    }
    wasChecking.current = checking;
  }, [checking]);
}
