// テストでホットペッパー(や外部のサーバー)を実際に呼ばないための守り。jest.config.js の setupFilesAfterEnv で読む。
// fetch をモックしないまま呼ぶと、その場で例外を投げ、テストも失敗させる。
// 呼ぶ側が例外を握りつぶしても(取得に失敗したら既定値にする、など)見逃さないよう、afterEach で落とす。
// モックするときは jest.spyOn(globalThis, 'fetch') などで差し替える。mockRestore すればここの関数に戻る。

const unmockedCalls: string[] = [];

function describeInput(input: unknown): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.href;
  if (input && typeof input === 'object' && 'url' in input) return String((input as { url: unknown }).url);
  return String(input);
}

const blockedFetch = ((input: unknown) => {
  const url = describeInput(input);
  unmockedCalls.push(url);
  throw new Error(
    `テストで実際の fetch が呼ばれました(${url})。jest.spyOn(globalThis, 'fetch') などでモックしてください`,
  );
}) as typeof fetch;

globalThis.fetch = blockedFetch;

afterEach(() => {
  if (unmockedCalls.length === 0) return;
  const calls = unmockedCalls.splice(0);
  throw new Error(`モックしていない fetch が呼ばれました: ${calls.join(', ')}`);
});
