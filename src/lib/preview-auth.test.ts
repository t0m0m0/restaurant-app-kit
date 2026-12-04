import { decidePreviewAuth } from './preview-auth';

// `ユーザー名:パスワード` を UTF-8 で Base64 にした Authorization ヘッダー
function basic(credentials: string): string {
  return `Basic ${Buffer.from(credentials, 'utf8').toString('base64')}`;
}

const CONFIG = 'dev:s3cret';

describe('decidePreviewAuth(設定がないとき)', () => {
  test('環境変数がなければ、ヘッダーがなくても通す(本番とローカル)', () => {
    expect(decidePreviewAuth(undefined, null)).toEqual({ kind: 'pass' });
  });

  test('環境変数が空文字でも通す', () => {
    expect(decidePreviewAuth('', null)).toEqual({ kind: 'pass' });
  });
});

describe('decidePreviewAuth(設定の形がおかしいとき)', () => {
  test.each([
    ['コロンがない', 'devs3cret'],
    ['ユーザー名が空', ':s3cret'],
    ['パスワードが空', 'dev:'],
  ])('%s場合は開けたままにせず misconfigured を返す', (_label, config) => {
    expect(decidePreviewAuth(config, basic(config))).toEqual({ kind: 'misconfigured' });
  });
});

describe('decidePreviewAuth(設定があるとき)', () => {
  test('正しいユーザー名とパスワードなら通す', () => {
    expect(decidePreviewAuth(CONFIG, basic('dev:s3cret'))).toEqual({ kind: 'pass' });
  });

  test('スキーム名の大文字小文字は問わない', () => {
    const header = basic('dev:s3cret').replace('Basic', 'basic');

    expect(decidePreviewAuth(CONFIG, header)).toEqual({ kind: 'pass' });
  });

  test('パスワードにコロンを含められる(最初のコロンで区切る)', () => {
    expect(decidePreviewAuth('dev:a:b:c', basic('dev:a:b:c'))).toEqual({ kind: 'pass' });
  });

  test('日本語のパスワードも UTF-8 で比べる', () => {
    expect(decidePreviewAuth('dev:ひみつ', basic('dev:ひみつ'))).toEqual({ kind: 'pass' });
  });

  test.each([
    ['ヘッダーがない', null],
    ['ヘッダーが空', ''],
    ['Basic 以外のスキーム', 'Bearer dev:s3cret'],
    ['Base64 でない', 'Basic !!!'],
    ['コロンがない', basic('devs3cret')],
    ['パスワードが違う', basic('dev:wrong')],
    ['ユーザー名が違う', basic('admin:s3cret')],
    ['パスワードが前方一致するだけ', basic('dev:s3cre')],
    ['パスワードの後ろに余計な文字がある', basic('dev:s3cret!')],
  ])('%s場合は challenge を返す', (_label, header) => {
    expect(decidePreviewAuth(CONFIG, header)).toEqual({ kind: 'challenge' });
  });
});
