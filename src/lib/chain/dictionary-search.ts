// ブランド辞書の一覧の絞り込み。React やネットワークに依存しない純粋関数

/**
 * 辞書のブランド名のうち、入力した文字を含むものを辞書の順のまま返す。入力が空なら全部返す
 */
export function searchBrands(names: readonly string[], query: string): string[] {
  void names;
  void query;
  throw new Error('not implemented');
}
