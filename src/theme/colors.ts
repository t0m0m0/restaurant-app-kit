// 色のトークン。Material 3 の color role を、アクセントの朱(#b13a0a)を種にして作った。
// 見た目は React Native Paper(Material 3)にそろえるので、iOS、Android、Web で同じ値を使う。
// アプリはライト表示に固定している(app/_layout.tsx)。
// Web は CSS 変数(web-color-style.web.tsx)、iOS と Android は値をそのまま使う。
import { Platform, type ColorValue } from 'react-native';

/**
 * 色の値。primary だけは、トーナルの生成で茶色に寄るので、これまでの朱(白地 6.0:1)を使う。
 * ほかは @material/material-color-utilities の SchemeTonalSpot(#b13a0a、ライト)の値。
 * 文字と背景のコントラストは WCAG AA(4.5:1)を満たす(docs/a11y/phase-paper.md)。
 */
export const palette = {
  /** on-surface。本文 */
  label: '#231917',
  /** on-surface-variant。補足の文字 */
  'secondary-label': '#53433f',
  /** outline-variant。区切り線 */
  separator: '#d8c2bb',
  /** outline。操作できる部品の境界(3:1 以上) */
  outline: '#85736e',
  /** surface。画面の背景 */
  background: '#fff8f6',
  /** surface-container。グループ化したリストの面 */
  'grouped-row': '#fceae5',
  /** surface-container-low。カードの面 */
  card: '#fff1ed',
  /** surface-container-highest。写真がないときの下地、押したときの面 */
  placeholder: '#f1dfda',
  /** primary。朱 */
  tint: '#b13a0a',
  /** on-primary */
  'on-tint': '#ffffff',
  'tint-container': '#ffdbd0',
  'on-tint-container': '#723520',
  'secondary-container': '#ffdbd0',
  'on-secondary-container': '#5d4036',
  'tertiary-container': '#f4e2a7',
  'on-tertiary-container': '#51461a',
  link: '#b13a0a',
  error: '#ba1a1a',
  'inverse-surface': '#392e2b',
  'inverse-on-surface': '#ffede8',
  'inverse-tint': '#ffb59d',
  /** Web のスイッチのつまみ(toggle-switch.web.tsx)。つまみの色は白 */
  'switch-thumb': '#ffffff',
} as const;

export type PaletteKey = keyof typeof palette;

/** Web は CSS 変数、iOS と Android は値そのもの */
function token(key: PaletteKey): ColorValue {
  return Platform.select({ web: `var(--${key})`, default: palette[key] });
}

const colors = {
  /** 本文 */
  label: token('label'),
  /** 補足の文字 */
  secondaryLabel: token('secondary-label'),
  /** 区切り線 */
  separator: token('separator'),
  /** 操作できる部品の境界 */
  outline: token('outline'),
  /** 画面の背景 */
  background: token('background'),
  /** グループ化したリストの面 */
  groupedRow: token('grouped-row'),
  /** カードの面 */
  card: token('card'),
  /** 写真がないときの下地、押したときの面 */
  placeholder: token('placeholder'),
  /** 操作できる要素の色(ボタン、選択中の印) */
  tint: token('tint'),
  /** tint の上に載せる文字 */
  onTint: token('on-tint'),
  /** 控えめな強調の面(選択中のチップ、ラベル) */
  tintContainer: token('tint-container'),
  onTintContainer: token('on-tint-container'),
  secondaryContainer: token('secondary-container'),
  onSecondaryContainer: token('on-secondary-container'),
  tertiaryContainer: token('tertiary-container'),
  onTertiaryContainer: token('on-tertiary-container'),
  /** リンクの文字 */
  link: token('link'),
  /** エラーの文字 */
  error: token('error'),
  /** スナックバーの面と文字 */
  inverseSurface: token('inverse-surface'),
  inverseOnSurface: token('inverse-on-surface'),
  inverseTint: token('inverse-tint'),
} as const;

export type Colors = typeof colors;

export function useColors(): Colors {
  return colors;
}
