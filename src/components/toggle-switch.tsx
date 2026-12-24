// 行に置くスイッチの見た目。操作と読み上げは、囲んだ行(Pressable)が受け持つ。
// iOS と Android はオフの色とつまみを OS に任せ、オンの溝だけに色を付ける。Web は toggle-switch.web.tsx
import { Switch } from 'react-native';

import { useColors } from '@/theme';

/** tint は朱(検索の条件)、exclude は藍(除外) */
export type SwitchTone = 'tint' | 'exclude';

export function ToggleSwitch({ value, tone = 'tint' }: { value: boolean; tone?: SwitchTone }) {
  const colors = useColors();
  return (
    <Switch
      value={value}
      trackColor={{ true: colors[tone] }}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    />
  );
}
