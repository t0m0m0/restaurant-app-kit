import type { CodeName, Shop } from '../types';

type Obj = Record<string, unknown>;

function asObj(value: unknown): Obj | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Obj) : null;
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function strOrNull(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

function num(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function codeName(value: unknown): CodeName | null {
  const o = asObj(value);
  if (!o) return null;
  const code = str(o.code);
  const name = str(o.name);
  return code === '' && name === '' ? null : { code, name };
}

/**
 * ホットペッパーの店舗1件をアプリの Shop に変換する。
 * 欠けている項目があっても例外を投げない。id がない(またはオブジェクトでない)ときは null を返す。
 */
export function toShop(raw: unknown): Shop | null {
  const o = asObj(raw);
  if (!o) return null;
  const id = str(o.id);
  if (id === '') return null;

  const genre = asObj(o.genre);
  const budget = asObj(o.budget);
  const pcPhoto = asObj(asObj(o.photo)?.pc);

  return {
    id,
    name: str(o.name),
    nameKana: str(o.name_kana),
    address: str(o.address),
    stationName: str(o.station_name),
    lat: num(o.lat),
    lng: num(o.lng),
    genre: { code: str(genre?.code), name: str(genre?.name), catch: str(genre?.catch) },
    subGenre: codeName(o.sub_genre),
    budget: {
      code: strOrNull(budget?.code),
      name: str(budget?.name),
      average: str(budget?.average),
    },
    budgetMemo: str(o.budget_memo),
    catch: str(o.catch),
    access: str(o.access),
    open: str(o.open),
    close: str(o.close),
    capacity: num(o.capacity),
    url: str(asObj(o.urls)?.pc),
    photo: { l: strOrNull(pcPhoto?.l), m: strOrNull(pcPhoto?.m), s: strOrNull(pcPhoto?.s) },
    logoImage: strOrNull(o.logo_image),
    largeArea: codeName(o.large_area),
    middleArea: codeName(o.middle_area),
    smallArea: codeName(o.small_area),
  };
}
