// 択一の選択肢をチップで並べる(Material 3 の Filter chip)。
// 見た目は React Native Paper の Chip にそろえ、作りは Pressable にしている。
// Paper の Chip は Web で aria-checked を出さず、選んだかどうかが読み上げに伝わらないため(docs/a11y/phase-paper.md)
// 選択肢が数個で短いもの(距離、予算)に使う。項目が多いものはグループ化したリストの ChoiceRow を使う。
// 一覧の上に置く絞り込み(ブランド辞書のジャンル)のように、縦の場所を取りたくないときは scroll で横1行に並べる
import { useEffect, useRef, type ComponentRef, type ReactNode } from "react";
import {
  AccessibilityInfo,
  findNodeHandle,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { Icon } from "react-native-paper";

import { minTouchSize, palette, radius, spacing, useColors } from "@/theme";

import { ThemedText } from "./themed-text";

export type ChipChoice<T> = { key: string; label: string; value: T };

// 見た目のチップは 32 の高さで、押せる部品(Pressable)はその外側に 48 の高さで置く。
// hitSlop は親の外に広がらず、端の行では 48 に届かないため(docs/a11y/phase-paper.md)
const CHIP_HEIGHT = 32;

export function ChipGroup<T>({
  title,
  choices,
  value,
  onSelect,
  scroll = false,
  focusKey,
}: {
  title: string;
  choices: readonly ChipChoice<T>[];
  value: T;
  onSelect: (value: T) => void;
  /** true なら折り返さずに横1行に並べ、横にスクロールする */
  scroll?: boolean;
  /**
   * このキーのチップにフォーカスを移す。選択肢を増やしたときに、押したボタンが消えても
   * フォーカスが画面の先頭に飛ばず、増えた選択肢から続けて操作できるようにする
   */
  focusKey?: string;
}) {
  const colors = useColors();
  const chipRefs = useRef(new Map<string, ComponentRef<typeof Pressable>>());
  useEffect(() => {
    if (!focusKey) return;
    const target = chipRefs.current.get(focusKey);
    if (!target) return;
    if (process.env.EXPO_OS === "web") {
      (target as unknown as { focus?: () => void }).focus?.();
    } else {
      const node = findNodeHandle(target);
      if (node) AccessibilityInfo.setAccessibilityFocus(node);
    }
  }, [focusKey]);
  const row = (children: ReactNode) =>
    scroll ? (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        // 入れ子の ScrollView は外側の設定を受け継がない。キーボードが開いていても、1回のタップでチップを選べるようにする
        keyboardShouldPersistTaps="handled"
        accessibilityRole="radiogroup"
        accessibilityLabel={title}
        contentContainerStyle={{
          columnGap: spacing.sm,
          paddingHorizontal: spacing.xs,
        }}
      >
        {children}
      </ScrollView>
    ) : (
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={title}
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          // 行の間は、押せる部品の 48 の高さで空く(見た目の間は 16)
          columnGap: spacing.sm,
          paddingHorizontal: spacing.xs,
        }}
      >
        {children}
      </View>
    );
  return (
    <View style={{ gap: spacing.sm }}>
      <ThemedText
        variant="sectionTitle"
        accessibilityRole="header"
        style={{ paddingHorizontal: spacing.md }}
      >
        {title}
      </ThemedText>
      {row(
        choices.map((choice) => {
          const selected = choice.value === value;
          return (
            <Pressable
              key={choice.key}
              ref={(node) => {
                if (node) chipRefs.current.set(choice.key, node);
                else chipRefs.current.delete(choice.key);
              }}
              accessibilityRole="radio"
              accessibilityLabel={choice.label}
              accessibilityState={{ checked: selected }}
              // Web では accessibilityState が aria 属性にならないので、直接渡す
              aria-checked={selected}
              onPress={() => onSelect(choice.value)}
              style={{ minHeight: minTouchSize, justifyContent: "center" }}
            >
              {({ pressed }) => (
                <View
                  style={{
                    minHeight: CHIP_HEIGHT,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: spacing.xs,
                    paddingLeft: selected
                      ? spacing.sm
                      : spacing.md - spacing.xs,
                    paddingRight: spacing.md - spacing.xs,
                    borderRadius: radius.sm,
                    borderCurve: "continuous",
                    borderWidth: 1,
                    borderColor: selected ? "transparent" : colors.outline,
                    backgroundColor: pressed
                      ? colors.placeholder
                      : selected
                        ? colors.secondaryContainer
                        : "transparent",
                  }}
                >
                  {selected ? (
                    <Icon
                      source="check"
                      size={18}
                      color={palette["on-secondary-container"]}
                    />
                  ) : null}
                  <ThemedText
                    variant="subhead"
                    style={{
                      fontWeight: "500",
                      color: selected
                        ? colors.onSecondaryContainer
                        : colors.secondaryLabel,
                    }}
                  >
                    {choice.label}
                  </ThemedText>
                </View>
              )}
            </Pressable>
          );
        }),
      )}
    </View>
  );
}
