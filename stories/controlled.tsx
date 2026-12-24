import { useState, type ReactNode } from 'react';

/**
 * 値を自分で持たない部品のストーリーで、値を持つ。操作パネルと部品のどちらで変えても、もう一方に反映する。
 * onChange には、ストーリーの render で useArgs から取った updateArgs を渡す。
 * useArgs だけにしないのは、Vitest で動かすときは args を更新しても描き直されないため。
 * 部品に分けているのは、useArgs がストーリーの関数の中でしか呼べず、状態が変わって描き直すときに一緒に呼ばれないようにするため
 */
export function Controlled<T>({
  value: argValue,
  onChange,
  children,
}: {
  value: T;
  onChange: (next: T) => void;
  children: (value: T, setValue: (next: T) => void) => ReactNode;
}) {
  const [state, setState] = useState({ arg: argValue, value: argValue });
  // 操作パネルで変わったときは、その値に合わせる
  if (!Object.is(state.arg, argValue)) setState({ arg: argValue, value: argValue });
  return children(state.value, (next) => {
    setState((current) => ({ ...current, value: next }));
    onChange(next);
  });
}
