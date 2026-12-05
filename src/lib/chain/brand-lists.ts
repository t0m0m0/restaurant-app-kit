// 複数のブランド名のリスト(name-suggestion-index の辞書、Wikidata などから集めたチェーン店のリスト、手で足したリスト)を1つにする
import { brandKey } from './judge';

/**
 * リストを順につなぎ、表記の違い(brandKey が同じ)だけの重複を除く。最初に出てきた表記を残し、順は保つ。
 * 空や空白だけの名前は捨てる
 */
export function mergeBrandNames(lists: readonly (readonly string[])[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const name of lists.flat()) {
    const key = brandKey(name);
    if (key === '' || seen.has(key)) continue;
    seen.add(key);
    merged.push(name);
  }
  return merged;
}
