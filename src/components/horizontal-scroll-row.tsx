// 折り返さずに横1行に並べ、横にスクロールする行(ChipGroup の scroll)。
// iOS と Android は指でなぞってスクロールできるので、ScrollView をそのまま使う。
// Web はマウスでも送れるように、左右に送るボタンを足す(horizontal-scroll-row.web.tsx)
import type { ReactNode } from "react";
import { ScrollView } from "react-native";

import { spacing } from "@/theme";

export function HorizontalScrollRow({
  label,
  children,
}: {
  /** radiogroup の名前 */
  label: string;
  children: ReactNode;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // 入れ子の ScrollView は外側の設定を受け継がない。キーボードが開いていても、1回のタップでチップを選べるようにする
      keyboardShouldPersistTaps="handled"
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      contentContainerStyle={{
        columnGap: spacing.sm,
        paddingHorizontal: spacing.xs,
      }}
    >
      {children}
    </ScrollView>
  );
}
