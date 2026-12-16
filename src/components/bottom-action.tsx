// 画面の下に固定する主な操作(「この条件で探す」)。スクロールの外の、画面の一番下に置く。
// キーボードを出している間と、文字が大きく画面の高さが足りないとき(拡大を含む)は固定しない。
// 固定すると、入力欄やエラー、取り消しのバーを隠すため。そのときは呼び出し側がスクロールの中に置く(fixed が false)
import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { readableWidth, spacing, useColors } from '@/theme';

/** 文字の大きさで割った画面の高さがこれより低いと、下に固定しない */
const MIN_FIXED_HEIGHT = 480;

/** 下に固定するかどうか */
export function useBottomActionFixed(): boolean {
  const { height, fontScale } = useWindowDimensions();
  const [keyboard, setKeyboard] = useState(false);
  // Web はサーバーで描いた HTML(画面の大きさを知らない)を引き継ぐので、画面に出るまでは固定しない。
  // 最初から分けると、サーバーとブラウザで中身が食い違う(React の hydration のエラー)
  const [mounted, setMounted] = useState(process.env.EXPO_OS !== 'web');
  useEffect(() => {
    setMounted(true);
  }, []);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboard(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return mounted && !keyboard && height / fontScale >= MIN_FIXED_HEIGHT;
}

/** 下に固定した操作の帯。onHeight で高さを知らせる(取り消しのバーをその上に出すため) */
export function BottomActionBar({
  children,
  onHeight,
}: {
  children: ReactNode;
  onHeight?: (height: number) => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View
      onLayout={(e) => onHeight?.(e.nativeEvent.layout.height)}
      style={{
        backgroundColor: colors.background,
        borderTopColor: colors.separator,
        borderTopWidth: 1,
        paddingTop: spacing.sm + spacing.xs,
        paddingBottom: insets.bottom + spacing.sm + spacing.xs,
        paddingHorizontal: spacing.md,
      }}
    >
      {/* 広い画面ではフォームと同じ幅にする(フォームは readableWidth の中に左右 spacing.md を空けて置く) */}
      <View
        style={{
          width: '100%',
          maxWidth: readableWidth - spacing.md * 2,
          alignSelf: 'center',
          gap: spacing.sm,
        }}
      >
        {children}
      </View>
    </View>
  );
}
