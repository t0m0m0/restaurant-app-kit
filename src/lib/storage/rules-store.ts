// 除外ルールの端末保存。expo-sqlite の SQLiteDatabase を受け取る。
// 端末に保存するのは除外ルール(shop_id は店舗IDとユーザーが付けたラベルだけ)。店舗データは保存しない
import type { ExclusionRule } from '../exclusion/types';

export type SqlValue = string | number | null;

/** このモジュールが使う SQLiteDatabase(expo-sqlite)のメソッド */
export interface SqlDatabase {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params: SqlValue[]): Promise<unknown>;
  getAllAsync<T>(source: string, params: SqlValue[]): Promise<T[]>;
}

/** 保存用のテーブルを作る。何度呼んでもよい */
export async function initRuleStore(db: SqlDatabase): Promise<void> {
  throw new Error('not implemented');
}

/** 保存したルールを、保存したときの順で読み込む。読めない行は飛ばす */
export async function loadRules(db: SqlDatabase): Promise<ExclusionRule[]> {
  throw new Error('not implemented');
}

/** ルールの一覧をまるごと保存する。前に保存したルールのうち、rules にないものは消える */
export async function saveRules(db: SqlDatabase, rules: ExclusionRule[]): Promise<void> {
  throw new Error('not implemented');
}
