// シートの中身の枠。上に題名と閉じるボタン、間に中身、下に操作を置く。
// iOS と Android は、画面を OS のモーダルとして開く(app/_layout.tsx の sheetOptions)ので、ここでは中身だけを描く。
// Web は後ろを暗くして下から重ねる(sheet.web.tsx)
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useColors } from '@/theme';

import { SheetHeader, type SheetProps } from './sheet-header';

export function Sheet({ children, ...header }: SheetProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const exclude = header.tone === 'exclude';
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* iOS のモーダルは状態バーの下に出るので空けない。Android は画面いっぱいに出るので空ける */}
      <View
        style={{
          paddingTop: Platform.OS === 'android' ? insets.top : 0,
          backgroundColor: exclude ? colors.excludeContainer : colors.background,
        }}
      >
        <SheetHeader {...header} />
      </View>
      {children}
    </View>
  );
}
