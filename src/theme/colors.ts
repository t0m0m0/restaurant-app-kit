// 色のトークン。iOS と Android はプラットフォームのセマンティックカラーを使い、
// ライト/ダーク、ハイコントラストの切り替えは OS に任せる。
// Web は CSS 変数で受け、web-color-style.web.tsx でライトとダークの値を定義する。
//
// Android の Color.android.dynamic.* は、読んだ時点のライト/ダークで決まった色を返す。
// モジュールの読み込み時に一度だけ読むと、あとでダークに切り替えても色が変わらないので、
// 画面では useColors() で、今のライト/ダークに合わせて読み直した色を使う。
//
// 文字の色のうち、iOS の標準色が WCAG AA(4.5:1)に届かないもの(secondaryLabel、systemBlue の上の白文字、
// systemRed など)は、AA を満たす値を DynamicColorIOS でライトとダークに分けて使う。
import { Color } from 'expo-router';
import { DynamicColorIOS, Platform, useColorScheme, type ColorValue } from 'react-native';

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
    /** Web のスイッチのつまみ(toggle-switch.web.tsx)。iOS と同じくライトとダークの両方で白 */
    'switch-thumb': '#ffffff',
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
    'switch-thumb': '#ffffff',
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

/** 今のライト/ダークでの色の一式を作る。Android はここで dynamic color を読み直す */
function buildColors() {
  return {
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
}

export type Colors = ReturnType<typeof buildColors>;

const cache = new Map<string, Colors>();

/** 画面で使う色。OS のライト/ダークが変わると、その scheme の色の一式を返す */
export function useColors(): Colors {
  const scheme = useColorScheme() ?? 'unspecified';
  let built = cache.get(scheme);
  if (!built) {
    // Android の dynamic color は、ここで読んだときの scheme で決まる
    built = buildColors();
    cache.set(scheme, built);
  }
  return built;
}


