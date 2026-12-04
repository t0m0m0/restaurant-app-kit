# EAS と環境変数のメモ

2026-11-29 時点で調べた内容。決定事項は「当面の方針」だけで、残りは今後の参考。

## 当面の方針
- `HOTPEPPER_API_KEY` はローカルの `.env` に置く(gitignore 済み。Claude Code からは読めないよう `.claude/settings.json` で拒否している)
- EAS を使い始めたら(下の「移行するとき」)、EAS の環境変数に移す

## EAS(Expo Application Services)とは
Expo の会社が提供するクラウドサービス群。Expo 本体(`npx expo`)はオープンソースで無料。EAS は有料で、無料枠がある(料金は https://expo.dev/pricing)。

| サービス | 内容 | このプロジェクトでの使いどころ |
|---|---|---|
| EAS Hosting | API Routes(`+api.ts`)と Web 版を置く。Cloudflare Workers 上で動く | ホットペッパーの検索プロキシ |
| EAS Build | iOS / Android をクラウドでビルドする | フェーズ4の内部テスト配布 |
| EAS Submit | ストアに提出する | 使わない。提出は自分で行う(settings.json で拒否) |
| EAS Update | JS だけを審査なしで配信し直す | 予定なし |
| 環境変数 | 上のサービスで使う変数を一元管理する | `HOTPEPPER_API_KEY` の移行先 |
| EAS Workflows | CI/CD | 予定なし |

フェーズ1〜3のローカル開発は EAS なしで進められる(API Routes は `npx expo start` の開発サーバーで動く)。実機からプロキシを使う段階と、フェーズ4のビルドで Expo アカウントが要る。

## 移行するとき
公式ドキュメント(https://docs.expo.dev/eas/environment-variables/)の推奨は、EAS の環境変数を正にして `.env` はコミットしないこと。

visibility は3段階。
- plain text: ダッシュボード、CLI、ログで見える
- sensitive: ログでは伏せ字。CLI とダッシュボードでは読め、`eas env:pull` で取り出せる
- secret: Expo のサーバーの外では読めない。`eas env:pull` でも取り出せない。EAS Hosting(`eas deploy`)には渡らない(値を CLI で取り出してデプロイに詰めるため)

おすすめの置き方:
- production: `eas env:create --name HOTPEPPER_API_KEY --environment production --visibility sensitive`(EAS Hosting で使うので secret にはできない)
- development: `--visibility sensitive` で登録し、`eas env:pull --environment development` で `.env.local` に取り出す
- デプロイ: `eas deploy --environment production` で、その環境の変数がサーバー側に渡る

キーの値の入力は自分で行う。`EXPO_PUBLIC_` を付けた変数はバンドルに入り誰でも読めるので、secret にしても守られない。

## EAS Hosting(Cloudflare Workers)の制約で効いてくるもの
- Node.js の `fs` やネイティブモジュールは使えない。`fetch` と Web API を使う
- フェーズ3の「件数確認のキャッシュを24時間持つ」は、ファイルやプロセスのメモリに頼れない。Cloudflare のキャッシュか外部の保存先を、フェーズ3の計画で決める
- `npx expo export` の出力は EAS 以外にも置けるので、別のホスティングに移す余地はある
