// ブランドのチェーン判定結果の端末保存。expo-sqlite の SQLiteDatabase を受け取る。
// 保存するのは、ユーザーが「チェーンではない」と訂正したブランド名だけ。店舗データは保存しない
import { brandKey, type BrandDictionary, type ChainKnowledge } from '../chain/judge';

import type { SqlDatabase } from './rules-store';

/** 保存している訂正 */
export type BrandRecord = {
  /** brandKey で正規化したブランド名 */
  key: string;
  /** 表示用のブランド名(最後に保存したときの表記) */
  brand: string;
  /** ユーザーが「検索結果に表示する」と訂正したら true */
  notChain: boolean;
};

// count と checked_at は以前の版が件数を保存していた列。今は使わないが、すでにある端末の表と形を合わせるため残す
const CREATE_TABLE = `
CREATE TABLE IF NOT EXISTS brand_verdicts (
  key TEXT PRIMARY KEY NOT NULL,
  brand TEXT NOT NULL,
  count INTEGER,
  checked_at INTEGER,
  not_chain INTEGER NOT NULL DEFAULT 0
);`;

type Row = { key: string; brand: string; not_chain: number };

/** 保存用のテーブルを作る。何度呼んでもよい */
export async function initChainStore(db: SqlDatabase): Promise<void> {
  await db.execAsync(CREATE_TABLE);
}

/**
 * 保存した訂正を、ブランド名の順で読み込む。
 * 以前の版が件数だけを保存した行(訂正なし)は読み込まない。件数は使わない
 */
export async function loadBrandRecords(db: SqlDatabase): Promise<BrandRecord[]> {
  const rows = await db.getAllAsync<Row>(
    'SELECT key, brand, not_chain FROM brand_verdicts WHERE not_chain = 1 ORDER BY key',
    [],
  );
  return rows.map((row) => ({ key: row.key, brand: row.brand, notChain: true }));
}

/** 「検索結果に表示する」の訂正をする(true)か取り消す(false) */
export async function setNotChain(db: SqlDatabase, brand: string, notChain: boolean): Promise<void> {
  await db.runAsync(
    `INSERT INTO brand_verdicts (key, brand, not_chain) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET brand = excluded.brand, not_chain = excluded.not_chain`,
    [brandKey(brand), brand, notChain ? 1 : 0],
  );
}

/** 保存した訂正と辞書から、判定に使う情報を作る */
export function toChainKnowledge(
  records: readonly BrandRecord[],
  dictionary: BrandDictionary,
): ChainKnowledge {
  const notChain = new Set<string>();
  for (const record of records) if (record.notChain) notChain.add(record.key);
  return { dictionary, notChain };
}
