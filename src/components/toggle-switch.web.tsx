// Web 版。react-native-web の Switch は使わず、View だけでスイッチの絵を描く。
// - RNW の Switch は透明な <input type="checkbox"> を重ねる。iOS の Safari は、appearance: none でも
//   チェックの入った checkbox を rgba(0,0,0,0.8) で塗るので、オンのときだけ溝もつまみも黒ずむ
// - 操作と読み上げは囲んだ行(Pressable)が受け持つので、input は要らない
// オフは枠線とつまみだけにして、オン(塗り)と色に頼らず見分けられるようにする。枠線と面の差は 3:1 以上(WCAG 1.4.11)
import { View } from 'react-native';

import { radius, useColors } from '@/theme';

import type { SwitchTone } from './toggle-switch';

const WIDTH = 56;
const HEIGHT = 32;
const KNOB = 20;

export function ToggleSwitch({ value, tone = 'tint' }: { value: boolean; tone?: SwitchTone }) {
  const colors = useColors();
  return (
    <View
      aria-hidden
      pointerEvents="none"
      style={{
        width: WIDTH,
        height: HEIGHT,
        borderRadius: radius.full,
        borderWidth: 2,
        borderColor: value ? colors[tone] : colors.outline,
        backgroundColor: value ? colors[tone] : colors.background,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: value ? 'flex-end' : 'flex-start',
        paddingHorizontal: 4,
      }}
    >
      <View
        style={{
          width: KNOB,
          height: KNOB,
          borderRadius: radius.full,
          backgroundColor: value ? colors.background : colors.outline,
        }}
      />
    </View>
  );
}
