// Web 版。ScrollView に、左右に送るボタンを重ねる。
// パソコンのマウスのホイールは縦にしか動かず、スクロールバーも隠しているので、
// ボタンがないと隠れたチップに届かない(Shift とホイールで横に動くことは知られていない)。
// - ボタンはマウスなど細かく指せるポインターのときだけ出す。タッチの画面ではなぞって送れ、ボタンが端のチップを隠すだけになる
// - ボタンは、その向きにまだ続きがあるときだけ出す
// - キーボードでは Tab でチップを移れば見える位置までスクロールし、読み上げでもすべてのチップに届くので、
//   ボタンはマウスのための補助として、フォーカスの順と読み上げからは外す
import {
  useCallback,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  Pressable,
  ScrollView,
  View,
  type ScrollViewInstance,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { Icon } from "react-native-paper";

import { minTouchSize, palette, spacing, useColors } from "@/theme";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";

function subscribeFinePointer(onChange: () => void) {
  const query = window.matchMedia(FINE_POINTER);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** マウスなど、細かく指せるポインターがあるか。サーバーでの描画(静的な書き出し)では false */
function useFinePointer() {
  return useSyncExternalStore(
    subscribeFinePointer,
    () => window.matchMedia(FINE_POINTER).matches,
    () => false,
  );
}

/** 1回押したときに送る量。見えている幅の 8 割にして、前に見えていたチップが端に少し残るようにする */
const PAGE_RATIO = 0.8;

type Metrics = { x: number; viewport: number; content: number };

export function HorizontalScrollRow({
  label,
  children,
}: {
  /** radiogroup の名前 */
  label: string;
  children: ReactNode;
}) {
  const finePointer = useFinePointer();
  const ref = useRef<ScrollViewInstance>(null);
  const [metrics, setMetrics] = useState<Metrics>({
    x: 0,
    viewport: 0,
    content: 0,
  });
  const maxX = Math.max(0, metrics.content - metrics.viewport);
  // 端数で 1px 残ることがあるので、1px までは端に着いたと見なす
  const canBack = finePointer && metrics.x > 1;
  const canForward = finePointer && metrics.x < maxX - 1;

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    setMetrics((m) => (m.x === x ? m : { ...m, x }));
  }, []);
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const viewport = e.nativeEvent.layout.width;
    setMetrics((m) => (m.viewport === viewport ? m : { ...m, viewport }));
  }, []);
  const onContentSizeChange = useCallback((content: number) => {
    setMetrics((m) => (m.content === content ? m : { ...m, content }));
  }, []);

  const page = (direction: -1 | 1) => {
    const x = Math.min(
      maxX,
      Math.max(0, metrics.x + direction * metrics.viewport * PAGE_RATIO),
    );
    ref.current?.scrollTo({ x, animated: true });
  };

  return (
    <View>
      <ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onLayout={onLayout}
        onContentSizeChange={onContentSizeChange}
        contentContainerStyle={{
          columnGap: spacing.sm,
          paddingHorizontal: spacing.xs,
        }}
      >
        {children}
      </ScrollView>
      {canBack ? <PageButton direction={-1} onPress={() => page(-1)} /> : null}
      {canForward ? <PageButton direction={1} onPress={() => page(1)} /> : null}
    </View>
  );
}

/** 左右に送るボタン。下のチップがボタンの下で途切れて見えるように、端を背景の色へ溶かす */
function PageButton({
  direction,
  onPress,
}: {
  direction: -1 | 1;
  onPress: () => void;
}) {
  const colors = useColors();
  const [hovered, setHovered] = useState(false);
  const side = direction === -1 ? "left" : "right";
  return (
    <View
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        [side]: 0,
        width: minTouchSize + spacing.md,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: direction === -1 ? "flex-start" : "flex-end",
        backgroundImage: `linear-gradient(to ${side}, transparent, ${String(colors.background)} ${spacing.md}px)`,
      }}
    >
      <Pressable
        onPress={onPress}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        // マウスのための補助。フォーカスの順と読み上げからは外す(ファイルの先頭のコメント)
        tabIndex={-1}
        aria-hidden
        style={{
          width: minTouchSize,
          height: minTouchSize,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {({ pressed }) => (
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 1,
              borderColor: colors.outline,
              backgroundColor:
                pressed || hovered ? colors.placeholder : colors.background,
            }}
          >
            <Icon
              source={direction === -1 ? "chevron-left" : "chevron-right"}
              size={20}
              color={palette["secondary-label"]}
            />
          </View>
        )}
      </Pressable>
    </View>
  );
}
