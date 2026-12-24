// 画面の幅で作りを変えるための hook
import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';

import { twoColumnMinWidth } from './spacing';

/**
 * 画面に出たかどうか。iOS と Android は最初から true。
 * Web はサーバーで描いた HTML(画面の大きさを知らない)を引き継ぐので、最初から幅で分けると、
 * サーバーとブラウザで中身が食い違う(React の hydration のエラー)。出るまでは狭い画面の作りにする
 */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(process.env.EXPO_OS !== 'web');
  useEffect(() => {
    setMounted(true);
  }, []);
  return mounted;
}

/** 広い画面の作りにするか。文字が大きいときは段が細くなりすぎるので、文字の幅で見た画面幅で決める */
export function useWideLayout(): boolean {
  const { width, fontScale } = useWindowDimensions();
  return useMounted() && width / fontScale >= twoColumnMinWidth;
}
