// 同梱のブランド辞書。OpenStreetMap の name-suggestion-index から
// scripts/build-brand-dictionary.mjs で日本の飲食系ブランドを抜き出したもの(3条項BSDライセンス)
import { createBrandDictionary } from '@/lib/chain';
import data from '@/lib/chain/brand-dictionary.json';

export const BRAND_DICTIONARY = createBrandDictionary(data.brands);
