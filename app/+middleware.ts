// サーバーのミドルウェア。develop の Web 版(EAS Hosting の preview 環境)だけを Basic 認証で守る。
// 環境変数 PREVIEW_BASIC_AUTH がない本番とローカルでは何もしない(判定は src/lib/preview-auth.ts)。
// 静的なファイル(JS バンドル、画像)は CDN から直接返るのでここを通らない。秘密は入っていない
import type { MiddlewareFunction } from 'expo-server';

import { decidePreviewAuth } from '@/lib/preview-auth';

const middleware: MiddlewareFunction = (request) => {
  const decision = decidePreviewAuth(
    process.env.PREVIEW_BASIC_AUTH,
    request.headers.get('authorization'),
  );
  if (decision.kind === 'pass') return;

  if (decision.kind === 'misconfigured') {
    console.error('PREVIEW_BASIC_AUTH は `ユーザー名:パスワード` の形で設定してください');
    return new Response('Service Unavailable', {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  return new Response('Unauthorized', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="develop", charset="UTF-8"',
      'Cache-Control': 'no-store',
    },
  });
};

export default middleware;
