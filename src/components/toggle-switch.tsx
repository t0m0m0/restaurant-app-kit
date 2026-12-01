// 行に置くスイッチの見た目。操作と読み上げは、囲んだ行(ToggleRow の Pressable)が受け持つ。
// iOS と Android はオフの色とつまみを OS に任せ、オンの溝だけを tint にする。Web は toggle-switch.web.tsx
import { Switch } from 'react-native';

import { useColors } from '@/theme';

export function ToggleSwitch({ value }: { value: boolean }) {
  const colors = useColors();
  return (
    <Switch
      value={value}
      trackColor={{ true: colors.tint }}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    />
  );
}
