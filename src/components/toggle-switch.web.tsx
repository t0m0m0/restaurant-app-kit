// Web 版。react-native-web の Switch は使わず、View だけでスイッチの絵を描く。
// - RNW の Switch は透明な <input type="checkbox"> を重ねる。iOS の Safari は、appearance: none でも
//   チェックの入った checkbox を rgba(0,0,0,0.8) で塗るので、オンのときだけ溝もつまみも黒ずむ
// - 操作と読み上げは囲んだ行(ToggleRow の Pressable)が受け持つので、input は要らない
// 大きさは RNW の Switch と同じ(高さ 20、幅 40、溝は高さの 70%)。
// オフの溝は secondaryLabel にして、行の背景との差を 3:1 以上にする(WCAG 1.4.11)
import { View } from 'react-native';

import { useColors } from '@/theme';

const height = 20;
const width = height * 2;

export function ToggleSwitch({ value }: { value: boolean }) {
  const colors = useColors();
  return (
    <View
      aria-hidden
      pointerEvents="none"
      style={{ width, height, justifyContent: 'center' }}
    >
      <View
        style={{
          height: height * 0.7,
          borderRadius: height / 2,
          backgroundColor: value ? colors.tint : colors.secondaryLabel,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: value ? width - height : 0,
          width: height,
          height,
          borderRadius: height / 2,
          backgroundColor: 'var(--switch-thumb)',
          boxShadow: '0px 1px 3px rgba(0,0,0,0.5)',
        }}
      />
    </View>
  );
}
