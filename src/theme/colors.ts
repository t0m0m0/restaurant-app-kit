// iOS と Android はライト表示のセマンティックカラーを使う。
// Web の CSS 変数と各プラットフォームのアクセント色はこのパレットで定義する。
import { Color } from 'expo-router';
import { Platform, useColorScheme, type ColorValue } from 'react-native';

/**
 * 自前で決める色の値。Web では全部、iOS では AA を満たすために一部を使う。
 * 文字と背景のコントラストは WCAG AA(4.5:1)を満たす値にしている(docs/a11y/phase1.md)。
 */
export const palette = {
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
  /** Web のスイッチのつまみ(toggle-switch.web.tsx)。つまみの色は白 */
  'switch-thumb': '#ffffff',
} as const;

type PaletteKey = keyof typeof palette;

function buildColors(useAndroidDynamicColors: boolean) {
  const android = useAndroidDynamicColors ? Color.android.dynamic : undefined;

  function pick(ios: ColorValue, androidColor: ColorValue | undefined, key: PaletteKey): ColorValue {
    return Platform.select({
      ios,
      android: androidColor ?? palette[key],
      default: `var(--${key})`,
    });
  }

  function brand(key: PaletteKey): ColorValue {
    return pick(palette[key], undefined, key);
  }

  return {
    /** 本文 */
    label: pick(Color.ios.label, android?.onSurface, 'label'),
    /** 補足の文字 */
    secondaryLabel: pick(
      palette['secondary-label'],
      android?.onSurfaceVariant,
      'secondary-label',
    ),
    /** 区切り線 */
    separator: pick(Color.ios.separator, android?.outlineVariant, 'separator'),
    /** 画面の背景(グループ化したリストの外側) */
    background: pick(
      Color.ios.systemGroupedBackground,
      android?.surface,
      'background',
    ),
    /** グループ化したリストの行の背景 */
    groupedRow: pick(
      Color.ios.secondarySystemGroupedBackground,
      android?.surfaceContainer,
      'grouped-row',
    ),
    /** 写真がないときの下地 */
    placeholder: pick(
      Color.ios.tertiarySystemFill,
      android?.surfaceContainerHigh,
      'placeholder',
    ),
    /** 操作できる要素の色(ボタン、選択中の印) */
    tint: brand('tint'),
    /** tint の上に載せる文字 */
    onTint: brand('on-tint'),
    /** リンクの文字 */
    link: brand('link'),
    /** エラーの文字 */
    error: pick(palette.error, android?.error, 'error'),
  } as const;
}

export type Colors = ReturnType<typeof buildColors>;

const lightColors = buildColors(false);
let androidDynamicColors: Colors | undefined;

export function useColors(): Colors {
  const scheme = useColorScheme();

  // 起動時に Android のライト設定が反映されるまでは、固定のライト色を使う。
  if (Platform.OS !== 'android' || scheme !== 'light') return lightColors;

  return (androidDynamicColors ??= buildColors(true));
}
