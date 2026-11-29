// 予算の上限の選択画面
import { useRouter } from 'expo-router';

import { ChoiceList } from '@/components/choice-list';
import { useSearchConditions } from '@/features/search/conditions';
import { formatBudgetLimit } from '@/features/search/format';
import { BUDGET_LIMIT_OPTIONS } from '@/lib/budget';

const choices = [
  { key: 'none', label: formatBudgetLimit(null), value: null },
  ...BUDGET_LIMIT_OPTIONS.map((yen) => ({ key: String(yen), label: formatBudgetLimit(yen), value: yen })),
];

export default function BudgetScreen() {
  const router = useRouter();
  const { budgetLimit, setBudgetLimit } = useSearchConditions();
  return (
    <ChoiceList<number | null>
      choices={choices}
      selectedKey={budgetLimit === null ? 'none' : String(budgetLimit)}
      onSelect={(value) => {
        setBudgetLimit(value);
        router.back();
      }}
    />
  );
}
