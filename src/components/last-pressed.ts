// 最後に押したボタンを覚える(Web だけ)。シートを閉じたときに、開いたボタンへフォーカスを戻すのに使う。
// シートのファイルは初めて開くときに読み込まれ、そこから聞き始めると最初の1回を取り逃すので、
// app/_layout.tsx から読み込んで、アプリの始めから聞いておく。
// React Native Web は Enter を押した時点で onPress を呼び、click が起きないことがあるので、keydown も見る
let last: { element: HTMLElement; at: number } | null = null;

function remember(event: Event) {
  if (event instanceof KeyboardEvent && event.key !== 'Enter' && event.key !== ' ') return;
  const element =
    event.target instanceof Element
      ? event.target.closest<HTMLElement>('button, a, [role="button"]')
      : null;
  last = element ? { element, at: event.timeStamp } : null;
}

if (process.env.EXPO_OS === 'web' && typeof document !== 'undefined') {
  document.addEventListener('click', remember, true);
  document.addEventListener('keydown', remember, true);
}

/** 押してから、この時間(ミリ秒)のうちに画面が出たら、押したものが開いたとみなす。画面のファイルを読み込む時間も含む */
const OPENED_WITHIN = 5000;

/** いま開いた画面を開いたボタン。わからなければ null */
export function recentlyPressed(): HTMLElement | null {
  return last && performance.now() - last.at < OPENED_WITHIN ? last.element : null;
}
