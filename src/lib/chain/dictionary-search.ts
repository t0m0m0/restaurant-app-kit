// ブランド辞書の一覧の絞り込み。React やネットワークに依存しない純粋関数
import { normalizeText } from '../exclusion/normalize';

/** 絞り込みで比べるためのキー。除外ルールと同じ正規化に加えて、英字の大文字と小文字をそろえる */
function searchKey(text: string): string {
  return normalizeText(text).toLowerCase();
}

/**
 * 辞書のブランド名のうち、入力した文字を含むものを辞書の順のまま返す。入力が空なら全部返す
 */
export function searchBrands(names: readonly string[], query: string): string[] {
  const key = searchKey(query);
  if (key === '') return [...names];
  return names.filter((name) => searchKey(name).includes(key));
}
