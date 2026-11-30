#!/usr/bin/env node
// OpenStreetMap の name-suggestion-index(NSI)から、日本の飲食系ブランドの名前を抜き出して
// src/lib/chain/brand-dictionary.json に書き出す。
//
// 使い方:
//   1. NSI の data/brands/amenity/ から restaurant.json、fast_food.json、cafe.json、bar.json、
//      pub.json、ice_cream.json をダウンロードして1つのフォルダに置く
//      (https://github.com/osmlab/name-suggestion-index)
//   2. node scripts/build-brand-dictionary.mjs <そのフォルダ> [書き出し先]
//
// NSI は 3条項BSDライセンス。アプリのライセンス画面(app/licenses.tsx)に著作権表示を載せている
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const CATEGORIES = ['restaurant', 'fast_food', 'cafe', 'bar', 'pub', 'ice_cream'];
// 日本で使われる名前のタグ。日本向けの項目(locationSet に jp を含む)では全部、
// 世界向けの項目では日本語のタグだけを使う(英語の一般的な名前で日本の店を外さないため)
const JP_ITEM_TAGS = ['name', 'name:ja', 'brand', 'brand:ja'];
const WORLD_ITEM_TAGS = ['name:ja', 'brand:ja'];
// 「餃子」のような短すぎる名前は、ほかの店の名前にも含まれやすいので入れない
const MIN_LENGTH = 2;

const [inputDir, output = 'src/lib/chain/brand-dictionary.json'] = process.argv.slice(2);
if (!inputDir) {
  console.error('使い方: node scripts/build-brand-dictionary.mjs <NSI の JSON を置いたフォルダ> [書き出し先]');
  process.exit(1);
}

const names = new Set();
for (const category of CATEGORIES) {
  const data = JSON.parse(readFileSync(join(inputDir, `${category}.json`), 'utf8'));
  for (const item of data.items ?? []) {
    const include = item.locationSet?.include ?? [];
    const exclude = item.locationSet?.exclude ?? [];
    if (exclude.includes('jp')) continue;
    const tags = include.includes('jp') ? JP_ITEM_TAGS : include.includes('001') ? WORLD_ITEM_TAGS : [];
    for (const tag of tags) {
      const value = item.tags?.[tag];
      if (typeof value === 'string' && value.trim().length >= MIN_LENGTH) names.add(value.trim());
    }
  }
}

const sorted = [...names].sort((a, b) => a.localeCompare(b, 'ja'));
const body = {
  source: 'https://github.com/osmlab/name-suggestion-index',
  license: 'BSD-3-Clause',
  categories: CATEGORIES.map((c) => `amenity/${c}`),
  brands: sorted,
};
writeFileSync(output, `${JSON.stringify(body, null, 2)}\n`);
console.log(`${output}: ${sorted.length} 件`);
