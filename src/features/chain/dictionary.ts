// 同梱のブランド辞書。次の3つのリストをつないだもの(SPEC.md の chain の節)
// - OpenStreetMap の name-suggestion-index から scripts/build-brand-dictionary.mjs で日本の飲食系ブランドを抜き出したもの(3条項BSDライセンス)
// - Wikidata(CC0)と日本語版ウィキペディアのカテゴリから scripts/build-chain-list.mjs で集めたチェーン店
// - 出典にないチェーン店を手で足したもの
import {
  createBrandDictionary,
  createGenreLookup,
  mergeBrandNames,
} from "@/lib/chain";
import nsi from "@/lib/chain/brand-dictionary.json";
import genres from "@/lib/chain/brand-genres.json";
import collected from "@/lib/chain/chain-list.json";
import manual from "@/lib/chain/manual-chains.json";

/** 辞書のブランド名。辞書の順(一覧の画面で並べる順) */
export const BRAND_NAMES: readonly string[] = mergeBrandNames([
  nsi.brands,
  collected.brands,
  manual.brands.map((b) => b.name),
]);

export const BRAND_DICTIONARY = createBrandDictionary(BRAND_NAMES);

/** ブランド名からジャンルを引く(一覧の画面の並べ方だけに使う)。辞書にないブランドは「その他」 */
export const brandGenreOf = createGenreLookup(genres.genres);
