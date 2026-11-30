// 店名からブランド名を取り出す。React やネットワークに依存しない純粋関数

/**
 * 店名の末尾にある支店名(〇〇店、〇〇本店など)を除いて、ブランド名を返す。
 * 支店名がなければ店名をそのまま返す(前後の空白は除き、空白は半角1つにそろえる)
 */
export function extractBrand(name: string): string {
  void name;
  throw new Error('not implemented');
}
