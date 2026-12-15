// 条件の要約に使うマスタの名前。選んでいる種類のマスタだけを取る(取れていなければ件数で出る)
import { useMemo } from 'react';

import type { MastersResponse } from '@/lib/api-types';
import type { MasterNames } from '@/lib/condition-summary';
import type { SearchFilters } from '@/lib/search-conditions';

import { useMasters } from './queries';

function namesOf(data: MastersResponse | undefined): Record<string, string> | undefined {
  return data ? Object.fromEntries(data.items.map((item) => [item.code, item.name])) : undefined;
}

export function useMasterNames(filters: SearchFilters): MasterNames {
  const genre = useMasters('genre', filters.genres.length > 0);
  const creditCard = useMasters('credit_card', filters.creditCards.length > 0);
  const special = useMasters('special', filters.specials.length > 0);
  return useMemo(
    () => ({
      genre: namesOf(genre.data),
      credit_card: namesOf(creditCard.data),
      special: namesOf(special.data),
    }),
    [genre.data, creditCard.data, special.data],
  );
}
