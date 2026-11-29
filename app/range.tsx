// 現在地からの範囲の選択画面
import { useRouter } from 'expo-router';

import { ChoiceList } from '@/components/choice-list';
import { useSearchConditions } from '@/features/search/conditions';
import { formatRange } from '@/features/search/format';
import { RANGE_METERS } from '@/lib/api-types';

const choices = RANGE_METERS.map((m) => ({ key: String(m), label: formatRange(m), value: m }));

export default function RangeScreen() {
  const router = useRouter();
  const { range, setRange } = useSearchConditions();
  return (
    <ChoiceList
      choices={choices}
      selectedKey={String(range)}
      onSelect={(value) => {
        setRange(value);
        router.back();
      }}
    />
  );
}
