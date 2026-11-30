// ブランドのチェーン判定結果の端末保存。expo-sqlite の SQLiteDatabase を受け取る。
// 保存するのはブランド名、そのブランド名で検索したときの総件数、ユーザーの訂正だけ。店舗データは保存しない
import type { ChainKnowledge } from '../chain/judge';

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
  /** ユーザーが「チェーンではない」と訂正したら true */
  notChain: boolean;
};

/** 保存用のテーブルを作る。何度呼んでもよい */
export async function initChainStore(db: SqlDatabase): Promise<void> {
  void db;
  throw new Error('not implemented');
}

/** 保存した判定結果を、ブランド名の順で読み込む */
export async function loadBrandRecords(db: SqlDatabase): Promise<BrandRecord[]> {
  void db;
  throw new Error('not implemented');
}

/** 件数を保存する。ユーザーの訂正は変えない */
export async function saveBrandCount(
  db: SqlDatabase,
  brand: string,
  count: number,
  checkedAt: number,
): Promise<void> {
  void db;
  void brand;
  void count;
  void checkedAt;
  throw new Error('not implemented');
}

/** 「チェーンではない」の訂正をする(true)か取り消す(false)。件数は変えない */
export async function setNotChain(db: SqlDatabase, brand: string, notChain: boolean): Promise<void> {
  void db;
  void brand;
  void notChain;
  throw new Error('not implemented');
}

/** 保存した判定結果と辞書から、判定に使う情報を作る */
export function toChainKnowledge(
  records: readonly BrandRecord[],
  dictionary: ReadonlySet<string>,
): ChainKnowledge {
  void records;
  void dictionary;
  throw new Error('not implemented');
}
