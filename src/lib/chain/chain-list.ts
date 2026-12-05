// チェーン店のリスト(Wikidata と日本語版ウィキペディアのカテゴリから集めた名前)を作るための純粋関数。
// scripts/build-chain-list.mjs が Node から直接 import するので、ほかのモジュールを import しない

/** 収集した1項目。ウィキペディアの記事か Wikidata の項目1つにあたる */
export type ChainCandidate = {
  /** 記事名(Wikidata のクラスから取ったものは日本語ラベル) */
  title: string;
  /** Wikidata の日本語ラベル */
  label?: string;
  /** Wikidata の日本語の別名 */
  aliases: string[];
  /** chain: チェーンだけを集めた出典。mixed: チェーンと単独店が混ざる出典 */
  kind: 'chain' | 'mixed';
};

/** 確認した名前の扱い。keep はリストに入れ、drop は入れない */
export type ChainNameDecision = 'keep' | 'drop';

/**
 * 確認が要る理由。
 * mixed: チェーンと単独店が混ざる出典にだけある。short: 2文字以下。company: 会社名
 */
export type ReviewReason = 'mixed' | 'short' | 'company';

export type ChainListSelection = {
  /** リストに入れる名前(重複なし、並びは決まった順) */
  names: string[];
  /** 確認していないので入れなかった名前と、確認が要る理由 */
  undecided: { name: string; reason: ReviewReason }[];
};

/** 名前を整える。前後と連続する空白をそろえ、末尾の括弧書き(「(居酒屋)」など)を除く */
export function cleanCandidateName(raw: string): string {
  throw new Error('not implemented');
}

/** 名前の種類。会社名か、2文字以下か、そのまま使えるか */
export function nameKind(name: string): 'ok' | 'short' | 'company' {
  throw new Error('not implemented');
}

/** 収集した項目と確認の結果から、リストに入れる名前と、確認が要る名前を決める */
export function selectChainNames(
  candidates: readonly ChainCandidate[],
  decisions: Readonly<Record<string, ChainNameDecision>>,
): ChainListSelection {
  throw new Error('not implemented');
}
