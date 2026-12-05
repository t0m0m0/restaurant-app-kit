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

// 末尾の括弧書き: 「土間土間 (居酒屋)」「天狗（居酒屋）」
const TRAILING_PARENS = /\s*[(（][^()（）]*[)）]$/;
// 会社名。店の名前としてはまず使われないので、確認してから入れる
const COMPANY =
  /株式会社|有限会社|ホールディングス|コーポレーション|フードサービス|フーズ$|Holdings|Corporation|Inc\.?$|Co\.,? ?Ltd|グループ$|本部$|ジャパン$|Japan$|^日本/i;
// これ以下の文字数の名前は、ほかの店の名前と誤って一致しやすいので、確認してから入れる
const SHORT_LENGTH = 2;
// これより短い名前は捨てる
const MIN_LENGTH = 2;

/** 名前を整える。前後と連続する空白をそろえ、末尾の括弧書き(「(居酒屋)」など)を除く */
export function cleanCandidateName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().replace(TRAILING_PARENS, '').trim();
}

/** 文字数。サロゲートペアの漢字(「𠮷」など)も1文字と数える */
function length(text: string): number {
  return [...text].length;
}

/** 名前の種類。会社名か、2文字以下か、そのまま使えるか */
export function nameKind(name: string): 'ok' | 'short' | 'company' {
  if (COMPANY.test(name)) return 'company';
  if (length(name) <= SHORT_LENGTH) return 'short';
  return 'ok';
}

/** 収集した項目と確認の結果から、リストに入れる名前と、確認が要る名前を決める */
export function selectChainNames(
  candidates: readonly ChainCandidate[],
  decisions: Readonly<Record<string, ChainNameDecision>>,
): ChainListSelection {
  // 名前ごとに、チェーンだけを集めた出典に出てきたか
  const inChainSource = new Map<string, boolean>();
  for (const candidate of candidates) {
    for (const raw of [candidate.title, candidate.label ?? '', ...candidate.aliases]) {
      const name = cleanCandidateName(raw);
      if (length(name) < MIN_LENGTH) continue;
      inChainSource.set(name, (inChainSource.get(name) ?? false) || candidate.kind === 'chain');
    }
  }

  const byJapanese = (a: string, b: string) => a.localeCompare(b, 'ja');
  const names: string[] = [];
  const undecided: ChainListSelection['undecided'] = [];
  for (const name of [...inChainSource.keys()].sort(byJapanese)) {
    const decision = Object.hasOwn(decisions, name) ? decisions[name] : undefined;
    if (decision === 'keep') {
      names.push(name);
      continue;
    }
    if (decision === 'drop') continue;
    const kind = nameKind(name);
    if (kind !== 'ok') undecided.push({ name, reason: kind });
    else if (inChainSource.get(name)) names.push(name);
    else undecided.push({ name, reason: 'mixed' });
  }
  return { names, undecided };
}
