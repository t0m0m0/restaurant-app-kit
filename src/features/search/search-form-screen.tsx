// 検索の条件のフォームの画面の骨組み。ホームと、検索結果から開く条件の変更の画面(フェーズ14)で使う。
// フォームを上から並べ、探すボタンを画面の下に固定する(キーボードを出している間と、高さが足りないときはフォームの下に置く)
import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { BottomActionBar, useBottomActionFixed } from '@/components/bottom-action';
import { Button } from '@/components/button';
import { useRemoveWithUndo } from '@/features/exclusion/remove-with-undo';
import { readableContent, spacing, useScrollBottomInset } from '@/theme';

import { LocationErrorMessage } from './location-error';
import { SearchForm } from './search-form';
import { useStartSearch } from './use-start-search';

export function SearchFormScreen({
  actionTitle,
  open,
  header,
  footer,
}: {
  /** 探すボタンの文字 */
  actionTitle: string;
  /** 検索結果の開き方。渡さなければ検索結果を重ねて開く */
  open?: (params: Record<string, string>) => void;
  /** フォームの上に出すもの(条件の変更の画面の案内) */
  header?: ReactNode;
  /** フォームの下、画面の一番下に置くもの(ホームのバナーと案内) */
  footer?: ReactNode;
}) {
  const bottomInset = useScrollBottomInset();
  const search = useStartSearch();
  const fixed = useBottomActionFixed();
  const [barHeight, setBarHeight] = useState(0);
  // 取り消しのバーは、固定したボタンの上に出す
  const { remove, undoBar, visible: undoVisible } = useRemoveWithUndo({
    bottomOffset: fixed ? barHeight + spacing.sm : 0,
  });

  const action = (
    <>
      {search.locationError ? <LocationErrorMessage error={search.locationError} /> : null}
      <Button
        title={actionTitle}
        loading={search.locating}
        disabled={!search.canSearch}
        accessibilityHint={search.canSearch ? undefined : '中エリアを選ぶと探せます'}
        onPress={() => search.start({ open })}
      />
    </>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        automaticallyAdjustKeyboardInsets
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          ...readableContent,
          // 中身が短いときも画面の高さいっぱいに広げ、footer を一番下に置く
          flexGrow: 1,
          padding: spacing.md,
          // 取り消しのバーが最後の行を隠さないように、バーのぶん空ける。
          // 固定したボタンはスクロールの外にあるので、そのぶんは空けなくてよい
          paddingBottom: spacing.md + (fixed ? 0 : bottomInset) + (undoVisible ? 120 : 0),
          gap: spacing.lg,
        }}
      >
        {header}
        <SearchForm
          // 現在地のエラーはエリアで探すときには関係ないので消す
          onModeChange={(mode) => (mode === 'area' ? search.clearLocationError() : undefined)}
          onRemoveKeyword={remove}
        />

        {fixed ? null : <View style={{ gap: spacing.sm }}>{action}</View>}

        {footer ? (
          // 検索の操作の邪魔をしないよう、余った高さを上に取って画面の一番下に置く
          <View style={{ marginTop: 'auto', paddingTop: spacing.xl, gap: spacing.lg }}>{footer}</View>
        ) : null}
      </ScrollView>
      {fixed ? <BottomActionBar onHeight={setBarHeight}>{action}</BottomActionBar> : null}
      {undoBar}
    </View>
  );
}
