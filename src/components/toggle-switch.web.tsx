// Web 版。react-native-web の Switch は、色を渡さないと既定の色になる。
// - trackColor にオンの色だけを渡すと、オフの溝が透明になり、つまみだけが白い丸で出る
// - オンのつまみは activeThumbColor(Web だけの指定)で決まり、渡さないと #009688 になる
// オフの溝は secondaryLabel にして、行の背景との差を 3:1 以上にする(WCAG 1.4.11)
// 中の <input> は disabled にして、Tab のフォーカスを止めない。操作と読み上げは囲んだ行が受け持つ。
// 色はすべて渡しているので、disabled でも見た目は変わらない
import type { ComponentType } from 'react';
import { Switch, type SwitchProps } from 'react-native';

import { useColors } from '@/theme';

const WebSwitch = Switch as ComponentType<SwitchProps & { activeThumbColor?: string }>;

const thumb = 'var(--switch-thumb)';

export function ToggleSwitch({ value }: { value: boolean }) {
  const colors = useColors();
  return (
    <WebSwitch
      value={value}
      trackColor={{ true: colors.tint, false: colors.secondaryLabel }}
      thumbColor={thumb}
      activeThumbColor={thumb}
      disabled
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    />
  );
}
