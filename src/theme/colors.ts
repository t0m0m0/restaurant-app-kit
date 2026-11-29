// 色のトークン。iOS と Android はプラットフォームのセマンティックカラーを使い、
// ライト/ダーク、ハイコントラストの切り替えは OS に任せる。
// Web(動作確認用)は CSS 変数で受け、web-color-style.web.tsx でライトとダークの値を定義する。
//
// 文字の色のうち、iOS の標準色が WCAG AA(4.5:1)に届かないもの(secondaryLabel、systemBlue の上の白文字、
// systemRed など)は、AA を満たす値を DynamicColorIOS でライトとダークに分けて使う。
import { Color } from 'expo-router';
import { DynamicColorIOS, Platform, type ColorValue } from 'react-native';

/**
 * 自前で決める色の値。Web では全部、iOS では AA を満たすために一部を使う。
 * 文字と背景のコントラストは WCAG AA(4.5:1)を満たす値にしている(docs/a11y/phase1.md)。
 */
export const palette = {
  light: {
    label: '#000000',
    'secondary-label': '#5c5c61',
    separator: '#c6c6c8',
    background: '#f2f2f7',
    'grouped-row': '#ffffff',
    placeholder: '#e3e3e8',
    tint: '#0062cc',
    'on-tint': '#ffffff',
    link: '#0062cc',
    error: '#c4141d',
  },
  dark: {
    label: '#ffffff',
    'secondary-label': '#aeaeb2',
    separator: '#38383a',
    background: '#000000',
    'grouped-row': '#1c1c1e',
    placeholder: '#2c2c2e',
    tint: '#409cff',
    'on-tint': '#000000',
    link: '#409cff',
    error: '#ff6961',
  },
} as const;

type PaletteKey = keyof typeof palette.light;

/** iOS で、自前の値をライトとダークで切り替える */
function iosOwn(key: PaletteKey): ColorValue {
  return Platform.OS === 'ios'
    ? DynamicColorIOS({ light: palette.light[key], dark: palette.dark[key] })
    : palette.light[key];
}

function pick(ios: ColorValue, android: ColorValue, webVar: string): ColorValue {
  return Platform.select({ ios, android, default: `var(--${webVar})` });
}

export const colors = {
  /** 本文 */
  label: pick(Color.ios.label, Color.android.dynamic.onSurface, 'label'),
  /** 補足の文字 */
  secondaryLabel: pick(
    iosOwn('secondary-label'),
    Color.android.dynamic.onSurfaceVariant,
    'secondary-label',
  ),
  /** 区切り線 */
  separator: pick(Color.ios.separator, Color.android.dynamic.outlineVariant, 'separator'),
  /** 画面の背景(グループ化したリストの外側) */
  background: pick(
    Color.ios.systemGroupedBackground,
    Color.android.dynamic.surface,
    'background',
  ),
  /** グループ化したリストの行の背景 */
  groupedRow: pick(
    Color.ios.secondarySystemGroupedBackground,
    Color.android.dynamic.surfaceContainer,
    'grouped-row',
  ),
  /** 写真がないときの下地 */
  placeholder: pick(
    Color.ios.tertiarySystemFill,
    Color.android.dynamic.surfaceContainerHigh,
    'placeholder',
  ),
  /** 操作できる要素の色(ボタン、選択中の印) */
  tint: pick(iosOwn('tint'), Color.android.dynamic.primary, 'tint'),
  /** tint の上に載せる文字 */
  onTint: pick(iosOwn('on-tint'), Color.android.dynamic.onPrimary, 'on-tint'),
  /** リンクの文字 */
  link: pick(iosOwn('link'), Color.android.dynamic.primary, 'link'),
  /** エラーの文字 */
  error: pick(iosOwn('error'), Color.android.dynamic.error, 'error'),
} as const;

