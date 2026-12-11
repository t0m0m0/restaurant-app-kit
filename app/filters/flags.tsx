// こだわりの選択画面。個室、飲み放題、禁煙席など、ホットペッパーの 0/1 の条件をグループごとに並べる
import { Stack } from 'expo-router';
import { ScrollView } from 'react-native';

import { Button } from '@/components/button';
import { Section, ToggleRow } from '@/components/grouped-list';
import { useSearchConditions } from '@/features/search/conditions';
import { SEARCH_FLAGS } from '@/lib/search-conditions';
import { pageMetadata } from '@/lib/seo';
import { readableContent, spacing, useScrollBottomInset } from '@/theme';

const GROUPS = [...new Set(SEARCH_FLAGS.map((f) => f.group))];

// Web 版のサーバーの HTML の head(title、説明、検索エンジンに載せるかどうか)。src/lib/seo.ts を参照
export function generateMetadata() {
  return pageMetadata('filters/flags');
}

export default function FlagsScreen() {
  const { filters, updateFilters } = useSearchConditions();
  const bottomInset = useScrollBottomInset();
  const selected = new Set(filters.flags);

  function toggle(key: string, on: boolean) {
    const next = new Set(selected);
    if (on) next.add(key);
    else next.delete(key);
    // ホットペッパーの並びと同じ順にそろえる
    updateFilters({ flags: SEARCH_FLAGS.filter((f) => next.has(f.key)).map((f) => f.key) });
  }

  return (
    <>
      <Stack.Screen options={{ title: 'こだわり' }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readableContent,
          padding: spacing.md,
          paddingBottom: spacing.md + bottomInset,
          gap: spacing.lg,
        }}
      >
        {GROUPS.map((group) => (
          <Section
            key={group}
            title={group}
          >
            {SEARCH_FLAGS.filter((f) => f.group === group).map((flag) => (
              <ToggleRow
                key={flag.key}
                label={flag.label}
                value={selected.has(flag.key)}
                onValueChange={(on) => toggle(flag.key, on)}
              />
            ))}
          </Section>
        ))}
        <Button
          title="こだわりをすべてオフにする"
          variant="secondary"
          disabled={selected.size === 0}
          onPress={() => updateFilters({ flags: [] })}
        />
      </ScrollView>
    </>
  );
}
