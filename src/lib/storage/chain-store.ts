// ブランドのチェーン判定結果の端末保存。expo-sqlite の SQLiteDatabase を受け取る。
// 保存するのはブランド名、そのブランド名で検索したときの総件数、ユーザーの訂正だけ。店舗データは保存しない。
// しきい値はユーザーが変えられるので、チェーンかどうかではなく件数を保存し、判定はそのつど行う
import { brandKey, type ChainKnowledge } from '../chain/judge';

import type { SqlDatabase } from './rules-store';

/** ブランドごとに保存している判定結果 */
export type BrandRecord = {
  /** brandKey で正規化したブランド名 */
  key: string;
  /** 表示用のブランド名(最後に保存したときの表記) */
  brand: string;
  /** ブランド名で検索したときの総件数。まだ確かめていなければ undefined */
  count?: number;
  /** 件数を確かめた時刻(ミリ秒) */
  checkedAt?: number;
  /** ユーザーが「検索結果に表示する」と訂正したら true */
  notChain: boolean;
};

const CREATE_TABLE = `
CREATE TABLE IF NOT EXISTS brand_verdicts (
  key TEXT PRIMARY KEY NOT NULL,
  brand TEXT NOT NULL,
  count INTEGER,
  checked_at INTEGER,
  not_chain INTEGER NOT NULL DEFAULT 0
);`;

type Row = {
  key: string;
  brand: string;
  count: number | null;
  checked_at: number | null;
  not_chain: number;
};

/** 保存用のテーブルを作る。何度呼んでもよい */
export async function initChainStore(db: SqlDatabase): Promise<void> {
  await db.execAsync(CREATE_TABLE);
}

function toRecord(row: Row): BrandRecord {
  const record: BrandRecord = { key: row.key, brand: row.brand, notChain: row.not_chain === 1 };
  if (row.count !== null) record.count = row.count;
  if (row.checked_at !== null) record.checkedAt = row.checked_at;
  return record;
}

/** 保存した判定結果を、ブランド名の順で読み込む */
export async function loadBrandRecords(db: SqlDatabase): Promise<BrandRecord[]> {
  const rows = await db.getAllAsync<Row>(
    'SELECT key, brand, count, checked_at, not_chain FROM brand_verdicts ORDER BY key',
    [],
  );
  return rows.map(toRecord);
}

/** 件数を保存する。ユーザーの訂正は変えない */
export async function saveBrandCount(
  db: SqlDatabase,
  brand: string,
  count: number,
  checkedAt: number,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO brand_verdicts (key, brand, count, checked_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET brand = excluded.brand, count = excluded.count, checked_at = excluded.checked_at`,
    [brandKey(brand), brand, count, checkedAt],
  );
}

/** 「検索結果に表示する」の訂正をする(true)か取り消す(false)。件数は変えない */
export async function setNotChain(db: SqlDatabase, brand: string, notChain: boolean): Promise<void> {
  await db.runAsync(
    `INSERT INTO brand_verdicts (key, brand, not_chain) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET brand = excluded.brand, not_chain = excluded.not_chain`,
    [brandKey(brand), brand, notChain ? 1 : 0],
  );
}

/** 保存した判定結果と辞書から、判定に使う情報を作る */
export function toChainKnowledge(
  records: readonly BrandRecord[],
  dictionary: ReadonlySet<string>,
): ChainKnowledge {
  const counts = new Map<string, number>();
  const notChain = new Set<string>();
  for (const record of records) {
    if (record.count !== undefined) counts.set(record.key, record.count);
    if (record.notChain) notChain.add(record.key);
  }
  return { dictionary, counts, notChain };
}
