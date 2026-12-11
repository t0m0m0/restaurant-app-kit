// エリアの選択画面。大エリア → 中エリア →(任意で)小エリアの順に選ぶ
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { ChoiceList } from '@/components/choice-list';
import { LoadingState, MessageState } from '@/components/state-view';
import { errorMessage } from '@/features/search/api';
import { useSearchConditions } from '@/features/search/conditions';
import { useAreas } from '@/features/search/queries';
import type { Area, AreaLevel } from '@/lib/api-types';
import { pageMetadata } from '@/lib/seo';

const TITLES: Record<AreaLevel, string> = {
  large: '大エリア',
  middle: '中エリア',
  small: '小エリア',
};

function isLevel(value: unknown): value is AreaLevel {
  return value === 'large' || value === 'middle' || value === 'small';
}

/** 小エリアの「指定しない」を表す行 */
const WHOLE_MIDDLE_AREA = { code: '', name: '指定しない(中エリア全体)' } satisfies Area;

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('area/[level]');
}

export default function AreaScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ level: string; parent?: string }>();
  const level: AreaLevel = isLevel(params.level) ? params.level : 'large';
  const conditions = useSearchConditions();
  const { data, error, isLoading, refetch } = useAreas(level, params.parent);

  const selectedCode =
    level === 'large'
      ? conditions.largeArea?.code
      : level === 'middle'
        ? conditions.middleArea?.code
        : (conditions.smallArea?.code ?? WHOLE_MIDDLE_AREA.code);

  function select(area: Area) {
    if (level === 'large') {
      conditions.setLargeArea(area);
      // 中エリアは必須なので、続けて選んでもらう
      router.replace({ pathname: '/area/[level]', params: { level: 'middle', parent: area.code } });
    } else if (level === 'middle') {
      conditions.setMiddleArea(area);
      router.back();
    } else {
      conditions.setSmallArea(area.code === '' ? undefined : area);
      router.back();
    }
  }

  const title = <Stack.Screen options={{ title: TITLES[level] }} />;

  if (data === undefined) {
    return (
      <>
        {title}
        {error ? (
          <MessageState
            title="エリアを読み込めませんでした"
            message={errorMessage(error)}
            actionTitle="再読み込み"
            onAction={() => refetch()}
          />
        ) : isLoading ? (
          <LoadingState label="エリアを読み込んでいます" />
        ) : (
          <MessageState title="先に上のエリアを選んでください" />
        )}
      </>
    );
  }

  const areas = level === 'small' ? [WHOLE_MIDDLE_AREA, ...data.areas] : data.areas;

  return (
    <>
      {title}
      <ChoiceList
        choices={areas.map((area) => ({ key: area.code || 'whole', label: area.name, value: area }))}
        selectedKey={selectedCode || 'whole'}
        onSelect={select}
        empty={<MessageState title="選べるエリアがありません" />}
      />
    </>
  );
}
