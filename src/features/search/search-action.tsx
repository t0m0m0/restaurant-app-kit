// 「この条件で探す」のボタンと、現在地を取れなかったときの案内。
// 置く場所(画面の下に固定する、フォームのすぐ下に置く)は呼び出し側が決める
import { Button } from '@/components/button';

import { LocationErrorMessage } from './location-error';
import type { useStartSearch } from './use-start-search';

export function SearchAction({
  title,
  search,
  open,
}: {
  title: string;
  search: ReturnType<typeof useStartSearch>;
  /** 検索結果の開き方。渡さなければ検索結果を重ねて開く */
  open?: (params: Record<string, string>) => void;
}) {
  return (
    <>
      {search.locationError ? <LocationErrorMessage error={search.locationError} /> : null}
      <Button
        title={title}
        loading={search.locating}
        disabled={!search.canSearch}
        accessibilityHint={search.canSearch ? undefined : '中エリアを選ぶと探せます'}
        onPress={() => search.start({ open })}
      />
    </>
  );
}
