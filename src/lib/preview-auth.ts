// develop の Web 版(EAS Hosting の preview 環境)を Basic 認証で守るかどうかの判定。
// 設定はサーバーの環境変数 PREVIEW_BASIC_AUTH(`ユーザー名:パスワード`)。
// 設定がない本番とローカルでは何もしない。判定だけを持ち、Response は app/+middleware.ts が作る

export type PreviewAuthDecision =
  /** 通す(認証が要らない、または認証に成功した) */
  | { kind: 'pass' }
  /** 401 を返して資格情報を求める */
  | { kind: 'challenge' }
  /** 設定の形がおかしい。開けたままにせず 503 を返す */
  | { kind: 'misconfigured' };

const PASS: PreviewAuthDecision = { kind: 'pass' };
const CHALLENGE: PreviewAuthDecision = { kind: 'challenge' };
const MISCONFIGURED: PreviewAuthDecision = { kind: 'misconfigured' };

/** `ユーザー名:パスワード` を最初のコロンで分ける。どちらかが空なら null */
function splitCredentials(value: string): { user: string; password: string } | null {
  const colon = value.indexOf(':');
  if (colon <= 0 || colon === value.length - 1) return null;
  return { user: value.slice(0, colon), password: value.slice(colon + 1) };
}

/** Basic 認証のトークン(Base64)を UTF-8 の文字列にする。Base64 でなければ null */
function decodeBase64Utf8(token: string): string | null {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(token)) return null;
  try {
    const binary = atob(token);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** 長さ以外で比べる時間が変わらないように、文字列の全体を比べる */
function constantTimeEqual(a: string, b: string): boolean {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) {
    diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return diff === 0;
}

/**
 * @param config 環境変数 PREVIEW_BASIC_AUTH の値
 * @param authorization リクエストの Authorization ヘッダー
 */
export function decidePreviewAuth(
  config: string | undefined,
  authorization: string | null,
): PreviewAuthDecision {
  if (config === undefined || config === '') return PASS;
  const expected = splitCredentials(config);
  if (expected === null) return MISCONFIGURED;

  const match = /^basic\s+(\S+)\s*$/i.exec(authorization ?? '');
  if (match === null) return CHALLENGE;
  const decoded = decodeBase64Utf8(match[1]);
  if (decoded === null) return CHALLENGE;
  const given = splitCredentials(decoded);
  if (given === null) return CHALLENGE;

  // 片方だけで先に返さない(どちらが違ったかを時間で漏らさない)
  const userOk = constantTimeEqual(given.user, expected.user);
  const passwordOk = constantTimeEqual(given.password, expected.password);
  return userOk && passwordOk ? PASS : CHALLENGE;
}
