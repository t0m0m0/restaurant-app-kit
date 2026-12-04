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

// ルールの中身は種類ごとに形が違うので、id と順番と JSON にした中身を持つ
const CREATE_TABLE = `
CREATE TABLE IF NOT EXISTS exclusion_rules (
  id TEXT PRIMARY KEY NOT NULL,
  position INTEGER NOT NULL,
  data TEXT NOT NULL
);`;

type Row = { data: string };

/** 保存用のテーブルを作る。何度呼んでもよい */
export async function initRuleStore(db: SqlDatabase): Promise<void> {
  await db.execAsync(CREATE_TABLE);
}

const isString = (v: unknown): v is string => typeof v === 'string';
const isBoolean = (v: unknown): v is boolean => typeof v === 'boolean';

/** 保存した JSON を、形を確かめてからルールに戻す。形が違えば undefined */
export function toRule(value: unknown): ExclusionRule | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const r = value as Record<string, unknown>;
  if (!isString(r.id) || !isBoolean(r.enabled)) return undefined;
  const { id, enabled } = r;
  switch (r.type) {
    case 'keyword':
      return isString(r.value) ? { id, type: 'keyword', value: r.value, enabled } : undefined;
    case 'shop_id':
      return isString(r.value) && isString(r.label)
        ? { id, type: 'shop_id', value: r.value, label: r.label, enabled }
        : undefined;
    case 'chain':
      return typeof r.threshold === 'number'
        ? { id, type: 'chain', threshold: r.threshold, enabled }
        : undefined;
    default:
      return undefined;
  }
}

/**
 * 保存した JSON をルールに戻す。以前の形のルールは keyword に置き換える。形が違えば空の配列。
 * - name_contains: 同じ id と値のキーワード
 * - keyword_group: 単語ごとのキーワード。id は `<グループのid>:<単語の位置>`、オンオフはグループのもの。空の単語は捨てる
 */
export function toRules(value: unknown): ExclusionRule[] {
  if (typeof value !== 'object' || value === null) return [];
  const r = value as Record<string, unknown>;
  if (!isString(r.id) || !isBoolean(r.enabled)) return [];
  const { id, enabled } = r;
  switch (r.type) {
    case 'name_contains':
      return isString(r.value) ? [{ id, type: 'keyword', value: r.value, enabled }] : [];
    case 'keyword_group': {
      if (!Array.isArray(r.words)) return [];
      return r.words.flatMap((word: unknown, index) =>
        isString(word) && word.trim() !== ''
          ? [{ id: `${id}:${index}`, type: 'keyword' as const, value: word.trim(), enabled }]
          : [],
      );
    }
    default: {
      const rule = toRule(value);
      return rule ? [rule] : [];
    }
  }
}

function parse(data: string): ExclusionRule[] {
  try {
    return toRules(JSON.parse(data));
  } catch {
    return [];
  }
}

/** 保存したルールを、保存したときの順で読み込む。読めない行は飛ばす */
export async function loadRules(db: SqlDatabase): Promise<ExclusionRule[]> {
  const rows = await db.getAllAsync<Row>('SELECT data FROM exclusion_rules ORDER BY position', []);
  return rows.flatMap((row) => parse(row.data));
}

/** ルールの一覧をまるごと保存する。前に保存したルールのうち、rules にないものは消える */
export async function saveRules(db: SqlDatabase, rules: ExclusionRule[]): Promise<void> {
  await db.execAsync('BEGIN');
  try {
    await db.runAsync('DELETE FROM exclusion_rules', []);
    for (const [position, rule] of rules.entries()) {
      await db.runAsync('INSERT INTO exclusion_rules (id, position, data) VALUES (?, ?, ?)', [
        rule.id,
        position,
        JSON.stringify(rule),
      ]);
    }
    await db.execAsync('COMMIT');
  } catch (e) {
    await db.execAsync('ROLLBACK');
    throw e;
  }
}
