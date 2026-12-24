// Web 版のシート。後ろを暗くし、画面の下から重ねる。Esc、背景、閉じるボタンで閉じる。
// 後ろの画面は expo-router が inert にするので、フォーカスも読み上げも入らない。
// 開いたときのフォーカスは閉じるボタンに移し、閉じたら開いたボタンに戻す
import { useIsFocused } from 'expo-router';
import { useEffect, useEffectEvent, useRef } from 'react';
import { Pressable, View } from 'react-native';

import { radius, readableWidth, spacing, useColors } from '@/theme';

import { recentlyPressed } from './last-pressed';
import { SheetHeader, type SheetProps } from './sheet-header';

export type { SheetProps };

/** 後ろの画面の inert が解けるのを待って、フォーカスを戻す。別の画面に移っていたら何もしない */
function restoreFocus(opener: HTMLElement, frames = 30) {
  requestAnimationFrame(() => {
    const active = document.activeElement;
    if (!opener.isConnected || (active && active !== document.body)) return;
    opener.focus({ preventScroll: true });
    if (document.activeElement !== opener && frames > 0) restoreFocus(opener, frames - 1);
  });
}

export function Sheet({ children, ...header }: SheetProps) {
  const colors = useColors();
  const focused = useIsFocused();
  const dialog = useRef<HTMLElement | null>(null);
  const close = useEffectEvent(header.onClose);

  useEffect(() => {
    if (!focused) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') close();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [focused]);

  useEffect(() => {
    // 後ろの画面が inert になった時点でブラウザがフォーカスを外すので、activeElement からはわからない
    const opener = recentlyPressed();
    dialog.current?.querySelector<HTMLElement>('[role="button"], button')?.focus();
    return () => {
      if (opener) restoreFocus(opener);
    };
  }, []);

  return (
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Pressable
        // 閉じるボタンと Esc があるので、読み上げとキーボードの順には入れない
        aria-hidden
        tabIndex={-1}
        onPress={header.onClose}
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          backgroundColor: colors.scrim,
          // 押せる印(指のカーソル)は出さない
          cursor: 'auto',
        }}
      />
      <View
        ref={(node) => {
          dialog.current = node as unknown as HTMLElement | null;
        }}
        role="dialog"
        aria-modal
        aria-label={header.title}
        style={{
          width: '100%',
          maxWidth: readableWidth,
          maxHeight: '88%',
          alignSelf: 'center',
          marginTop: spacing.lg,
          borderTopLeftRadius: radius.lg,
          borderTopRightRadius: radius.lg,
          overflow: 'hidden',
          backgroundColor: colors.background,
        }}
      >
        <SheetHeader {...header} />
        {children}
      </View>
    </View>
  );
}
