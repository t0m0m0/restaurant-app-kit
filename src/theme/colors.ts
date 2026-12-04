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
//
// アクセント(tint、onTint、link)は、標準の青や Android の壁紙から作る色ではなく、
// アプリの色の朱を全プラットフォームで使う。ライトは深い朱、ダークは明るい朱にして、どちらも AA を満たす。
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
    /** 朱。白地 6.0:1、背景 5.4:1、白文字を載せて 6.0:1 */
    tint: '#b13a0a',
    'on-tint': '#ffffff',
    link: '#b13a0a',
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
    /** 明るい朱。行の背景 8.2:1、背景 10.1:1、濃い文字を載せて 9.3:1 */
    tint: '#ff9a6e',
    'on-tint': '#1a0a03',
    link: '#ff9a6e',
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

/** アプリの色。iOS は DynamicColorIOS、Android は今のライト/ダークの値、Web は CSS 変数 */
function brand(key: PaletteKey, scheme: 'light' | 'dark'): ColorValue {
  return pick(iosOwn(key), palette[scheme][key], key);
}

/** 今のライト/ダークでの色の一式を作る。Android はここで dynamic color を読み直す */
function buildColors(scheme: 'light' | 'dark') {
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
    tint: brand('tint', scheme),
    /** tint の上に載せる文字 */
    onTint: brand('on-tint', scheme),
    /** リンクの文字 */
    link: brand('link', scheme),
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
    // Android の dynamic color は、ここで読んだときの scheme で決まる。Android のアクセントもこの scheme で選ぶ
    built = buildColors(scheme === 'dark' ? 'dark' : 'light');
    cache.set(scheme, built);
  }
  return built;
}


