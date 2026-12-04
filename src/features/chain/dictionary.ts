// 同梱のブランド辞書。OpenStreetMap の name-suggestion-index から
// scripts/build-brand-dictionary.mjs で日本の飲食系ブランドを抜き出したもの(3条項BSDライセンス)
import { createBrandDictionary } from '@/lib/chain';
import data from '@/lib/chain/brand-dictionary.json';

/** 辞書のブランド名。辞書の順(一覧の画面で並べる順) */
export const BRAND_NAMES: readonly string[] = data.brands;

export const BRAND_DICTIONARY = createBrandDictionary(BRAND_NAMES);
