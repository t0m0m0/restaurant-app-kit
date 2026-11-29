// ホットペッパーのレスポンス(results.shop の要素)をアプリの Shop 型に変換する。
// サーバー側(+api.ts)からだけ使う。
// 店名・説明文・写真は値をそのまま入れる。型が想定と違う項目は undefined にして落ちないようにする。
import type { Shop } from '../shop';

type Raw = Record<string, unknown>;

function isObject(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/** 空文字も「ない」として扱う */
function nonEmpty(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

/** 数値か、数値として読める文字列なら数値にする */
function num(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
}

/** undefined の項目を取り除く。すべて undefined なら undefined を返す */
function compact<T extends Record<string, unknown>>(obj: T): Partial<T> | undefined {
  const entries = Object.entries(obj).filter(([, v]) => v !== undefined);
  return entries.length > 0 ? (Object.fromEntries(entries) as Partial<T>) : undefined;
}

function codeName(value: unknown): { code?: string; name?: string } | undefined {
  if (!isObject(value)) return undefined;
  return compact({ code: str(value.code), name: str(value.name) });
}

/** shop 1件を変換する。id がないなど変換できないときは null */
export function toShop(raw: unknown): Shop | null {
  if (!isObject(raw)) return null;
  const id = nonEmpty(raw.id);
  if (id === undefined) return null;

  const genre = isObject(raw.genre)
    ? compact({ code: str(raw.genre.code), name: str(raw.genre.name), catch: str(raw.genre.catch) })
    : undefined;

  // 予算コードがない店は budget ごと undefined にする(予算不明として扱うため)
  const budget =
    isObject(raw.budget) && nonEmpty(raw.budget.code) !== undefined
      ? compact({
          code: str(raw.budget.code),
          name: str(raw.budget.name),
          average: str(raw.budget.average),
        })
      : undefined;

  const pcPhoto = isObject(raw.photo) && isObject(raw.photo.pc) ? raw.photo.pc : undefined;
  const photo = pcPhoto
    ? compact({ large: str(pcPhoto.l), medium: str(pcPhoto.m), small: str(pcPhoto.s) })
    : undefined;

  const shop: Shop = {
    id,
    name: str(raw.name) ?? '',
    nameKana: str(raw.name_kana),
    catch: str(raw.catch),
    genre: genre ?? {},
    subGenre: codeName(raw.sub_genre),
    budget,
    address: str(raw.address),
    stationName: str(raw.station_name),
    access: str(raw.access),
    lat: num(raw.lat),
    lng: num(raw.lng),
    open: str(raw.open),
    close: str(raw.close),
    url: isObject(raw.urls) ? str(raw.urls.pc) : undefined,
    photo,
    logoImage: str(raw.logo_image),
    largeArea: codeName(raw.large_area),
    middleArea: codeName(raw.middle_area),
    smallArea: codeName(raw.small_area),
  };
  return compact(shop) as Shop;
}

/** results.shop を変換する。変換できない要素は捨てる */
export function toShops(raw: unknown): Shop[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(toShop).filter((shop): shop is Shop => shop !== null);
}
