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

/**
 * @param config 環境変数 PREVIEW_BASIC_AUTH の値
 * @param authorization リクエストの Authorization ヘッダー
 */
export function decidePreviewAuth(
  config: string | undefined,
  authorization: string | null,
): PreviewAuthDecision {
  void config;
  void authorization;
  throw new Error('not implemented');
}
