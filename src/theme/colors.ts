// 色のトークン(フェーズ18)。地は白、文字と線は少し赤みのあるグレー。
// 朱(tint)は主な操作と件数、藍(exclude)は「除外」にだけ使い、色で役割を見分けられるようにする。
// iOS、Android、Web で同じ値を使う。アプリはライト表示に固定している(app/_layout.tsx)。
// Web は CSS 変数(web-color-style.web.tsx)、iOS と Android は値をそのまま使う。
import { Platform, type ColorValue } from 'react-native';

/** 色の値。文字と背景のコントラストは WCAG AA(4.5:1)を満たす(docs/a11y/phase18.md) */
export const palette = {
  /** 本文 */
  label: '#1f1a17',
  /** 補足の文字 */
  'secondary-label': '#5c5350',
  /** 区切り線 */
  separator: '#ddd8d5',
  /** 操作できる部品の境界(3:1 以上) */
  outline: '#857b76',
  /** 画面の背景 */
  background: '#ffffff',
  /** グループ化したリストの面 */
  'grouped-row': '#f6f4f2',
  /** カードの面 */
  card: '#faf9f8',
  /** 写真がないときの下地、押したときの面 */
  placeholder: '#e4dfdc',
  /** 写真がないときの下地に置く絵 */
  'placeholder-icon': '#8d837e',
  /** 朱。主な操作と候補の件数 */
  tint: '#b13a0a',
  'on-tint': '#ffffff',
  /** ロゴ */
  brand: '#a83208',
  /** 選んでいるものの面(場所の2択、チップ) */
  'tint-container': '#fbe6dd',
  'on-tint-container': '#9a3006',
  /** 藍。除外の札、スイッチ、見出し */
  exclude: '#2b4c6f',
  'on-exclude': '#ffffff',
  /** 除外の区画の面 */
  'exclude-container': '#e9eff4',
  /** 除外の区画の中の、補足の文字、枠、区切り線 */
  'exclude-secondary': '#4b5a67',
  'exclude-outline': '#5f7d97',
  'exclude-separator': '#c3d1dd',
  /** 除外の区画の中の行を押したときの面 */
  'exclude-pressed': '#d3dfe9',
  /** 案内の帯(条件を戻せなかったとき) */
  'tertiary-container': '#f4e2a7',
  'on-tertiary-container': '#51461a',
  link: '#b13a0a',
  error: '#ba1a1a',
  /** シートの後ろを暗くする面 */
  scrim: 'rgba(35, 25, 23, 0.45)',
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
  placeholderIcon: token('placeholder-icon'),
  /** 操作できる要素の色(ボタン、選択中の印) */
  tint: token('tint'),
  /** tint の上に載せる文字 */
  onTint: token('on-tint'),
  /** ロゴ */
  brand: token('brand'),
  /** 選んでいるものの面(場所の2択、チップ) */
  tintContainer: token('tint-container'),
  onTintContainer: token('on-tint-container'),
  tertiaryContainer: token('tertiary-container'),
  onTertiaryContainer: token('on-tertiary-container'),
  /** リンクの文字 */
  link: token('link'),
  /** エラーの文字 */
  error: token('error'),
  /** 藍。除外の札、スイッチ、見出し */
  exclude: token('exclude'),
  onExclude: token('on-exclude'),
  excludeContainer: token('exclude-container'),
  excludeSecondary: token('exclude-secondary'),
  excludeOutline: token('exclude-outline'),
  excludeSeparator: token('exclude-separator'),
  excludePressed: token('exclude-pressed'),
  /** シートの後ろを暗くする面 */
  scrim: token('scrim'),
} as const;

export type Colors = typeof colors;

export function useColors(): Colors {
  return colors;
}
