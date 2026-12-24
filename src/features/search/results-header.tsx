// 検索結果の上に置く、場所と条件の要約と「条件を変更」。行全体が、条件の変更のシートを開く1つのボタンになる
import { Pressable, View } from 'react-native';

import { ScreenBar } from '@/components/screen-bar';
import { ThemedText } from '@/components/themed-text';
import { minTouchSize, spacing, useColors } from '@/theme';

export function ResultsHeader({
  place,
  conditions,
  onBack,
  onEdit,
}: {
  /** 探した場所。画面の見出し */
  place: string;
  /** 予算と絞り込みの要約。読み込む前や、条件がないときは省く */
  conditions?: string;
  onBack: () => void;
  /** 省くと「条件を変更」を出さない(検索条件がないとき) */
  onEdit?: () => void;
}) {
  const colors = useColors();
  const title = (
    <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 160 }}>
      <ThemedText variant="cardTitle" numberOfLines={2}>
        {place}
      </ThemedText>
      {conditions ? (
        <ThemedText variant="footnote" numberOfLines={2} style={{ color: colors.label }}>
          {conditions}
        </ThemedText>
      ) : null}
    </View>
  );
  return (
    <ScreenBar onBack={onBack}>
      {/* 見出しはボタンの中に置けないので、ボタンの外に、見えない見出しとして置く */}
      <View
        accessible
        accessibilityRole="header"
        aria-level={1}
        accessibilityLabel={`${place}の検索結果`}
        style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}
      />
      {onEdit ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={[place, conditions, '条件を変更'].filter(Boolean).join('、')}
          accessibilityHint="この検索の条件を変えて、探し直します"
          onPress={onEdit}
          style={({ pressed }) => ({
            minHeight: minTouchSize + spacing.sm,
            flexDirection: 'row',
            // 文字が大きくて並ばないときは「条件を変更」を次の行に折り返す
            flexWrap: 'wrap',
            alignItems: 'center',
            alignContent: 'center',
            justifyContent: 'flex-end',
            columnGap: spacing.sm + spacing.xs,
            paddingVertical: spacing.xs,
            paddingRight: spacing.md,
            backgroundColor: pressed ? colors.placeholder : undefined,
          })}
        >
          {title}
          <ThemedText variant="subhead" style={{ color: colors.tint, fontWeight: '700' }}>
            条件を変更
          </ThemedText>
        </Pressable>
      ) : (
        title
      )}
    </ScreenBar>
  );
}
