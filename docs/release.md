# 公開の手順(フェーズ4)

2026-11-30 時点。ストアへの提出は自分で行う(`eas submit` と `eas deploy --prod` は `.claude/settings.json` で Claude Code から使えないようにしている)。

## 決まっていること、まだのこと

| 項目 | 状態 | 置き場所 |
|---|---|---|
| bundleIdentifier / package | `com.t0m0m0.excludegourmet` | `app.json` |
| アイコン、スプラッシュ | 虫眼鏡にマイナス。青は `#0062CC` | `scripts/make-icons.py` で作り直せる |
| アプリ名 | **ジモトメシ**(2026-12-04 に決めた。Web 版の URL `jimoto-meshi` に合わせた)。ストアのサブタイトルは「地元のいいお店が見つかる」 | `app.json` の `name`、`store.config.json` の `title` と `subtitle`、下の Google Play の文面、Web 版のタブのタイトル(`src/components/site-name.ts` の `SITE_NAME`) |
| プライバシーポリシーのURL | `https://jimoto-meshi.expo.app/privacy`(画面は `app/privacy.tsx`)。`deploy --prod` するまでは開けない | `store.config.json`。両ストアで必須 |
| 問い合わせフォームのURL | Google フォーム(`https://docs.google.com/forms/d/e/1FAIpQLSf69bBpPazP11WWw1Gvqhqly9QoVGn_6juMb38My1I338xlpw/viewform`)。`src/components/contact.ts` の `CONTACT_FORM_URL` が空だと、サポートの画面とプライバシーポリシーに問い合わせ先の欄を出さない。フォームの作り方は下の「問い合わせフォーム」 | `src/components/contact.ts` |
| サポートのURL | `https://jimoto-meshi.expo.app/support`(画面は `app/support.tsx`)。フォームを替えてもこの URL は変えずに済む。`deploy --prod` するまでは開けない | `store.config.json`。両ストアで必須 |
| アフィリエイト | バリューコマース(ホットペッパーグルメのプログラム。ディープリンクとアプリ内での利用は許可されている)。2026-12-05 に本番の環境変数を登録した | サーバーの環境変数(下の「4. アフィリエイトをオンにするとき」)、事業者の名前は `src/components/affiliate-provider.ts` |
| 本番のサーバーのURL | `https://jimoto-meshi.expo.app`(EAS のプロジェクトは `@t0m0m0/restaurant-app-kit`)。2026-12-04 にプレビューへ初めてデプロイした | `app.json` の `expo-router` の `origin` |

## 問い合わせフォーム

Google フォームで受け付ける。プライバシーポリシー(`app/privacy.tsx` の「問い合わせ」)には「問い合わせの内容と、任意の返信用メールアドレスだけを受け取る」と書いたので、フォームはこれに合わせて作る。

- 質問は「問い合わせの内容」(段落、必須)と「返信用のメールアドレス」(記述式、任意)の2つ。端末の種類などを足すときは、ポリシーも直す
- 設定の「メールアドレスを収集する」はオフにする(オンにすると、全員からメールアドレスを集めることになる)
- 「ログインが必要」の項目(回答を1回に制限する、など)はオフにする。サポートの画面に「ログインは要りません」と書いている
- 送信の「リンクをコピー」で取った URL(`https://forms.gle/...` か `https://docs.google.com/forms/d/e/.../viewform`)を `CONTACT_FORM_URL` に入れる

## 1. EAS にログインしてプロジェクトをつなぐ

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest init
```

`eas init` は `app.json` に `extra.eas.projectId` を書き足す。書き足された `app.json` はコミットする。

## 2. サーバー(API Routes)を EAS Hosting に置く

環境変数を登録する。値は自分で入力する(`docs/notes/eas-and-env.md` の「移行するとき」)。

```bash
npx eas-cli@latest env:create --name HOTPEPPER_API_KEY --environment production --visibility sensitive
```

EAS Hosting に渡せるのは plain text と sensitive の変数だけ。`eas deploy` は変数の値を CLI で取り出してデプロイに詰めるので、Expo のサーバーの外で読めない secret の変数は入らない(eas-cli の `createManifestAsync` が値の読めない変数を飛ばす)。secret で登録したときは、sensitive で登録し直してからデプロイし直す。

アフィリエイトの変数は、下の「4. アフィリエイトをオンにするとき」で登録する。

### ふだんのデプロイ(自動)

`develop` から `main` への PR をマージすると、`.github/workflows/deploy.yml` が動く。`scripts/check.sh` が通ったら、`npx expo export -p web` と `eas deploy --prod --environment production` を実行して本番を置き換える。チェックが落ちたらデプロイしない。

はじめに一度だけ、次のことを自分で行う。
- Expo のアクセストークンを作る(expo.dev の Account settings > Access tokens)
- そのトークンをリポジトリの secret `EXPO_TOKEN` に登録する。`gh secret set EXPO_TOKEN` を実行すると値を聞かれる
- GitHub のデフォルトブランチを `develop` にする
- `main` のブランチ保護で、直接の push を禁止し、CI の成功を必須にする

デプロイが失敗すると、GitHub がマージした人にメールで知らせる。結果は GitHub の Actions の「Deploy」と、Expo のダッシュボード(Hosting > Deployments)で確かめる。やり直すときは、Actions の「Deploy」で Run workflow を押し、`main` を選ぶ。

### 手でデプロイするとき

プレビュー(本番の URL は変わらない)に置いて確かめるときや、パイプラインが使えないときに使う。

```bash
npx expo export -p web
```

```bash
npx eas-cli@latest deploy --environment production
```

初回のデプロイで URL の名前を聞かれ、`jimoto-meshi` にした。デプロイのたびに `https://jimoto-meshi--<ID>.expo.app` が作られ、`deploy --prod` したものが `https://jimoto-meshi.expo.app` で開ける。

`app.json` の `expo-router` の `origin` は `https://jimoto-meshi.expo.app` にしてある。ビルドしたアプリはこの URL の `/api/...` を呼ぶので、`deploy --prod` する前のビルドからは検索できない。

手で本番の URL に切り替える(`deploy --prod`)のは自分で行う。Claude Code からは `.claude/settings.json` で使えないようにしてある。

`env:create` を実行すると、非推奨なので `env:set` を使うよう表示される(2026-12-04)。登録はこのコマンドでもできた。

### Web 版(フェーズ5)

`npx expo export -p web` の出力には、API Routes と一緒に Web 版の画面も入る。上のデプロイで、表示された URL をブラウザで開けば Web 版が使える。ストアに出す前に、利用されるかをこの URL で確かめられる。

- Web 版の除外ルールとチェーン判定の結果は、ブラウザの localStorage に保存する(expo-sqlite は使わない)。cross-origin isolation のヘッダーは要らない
- 店舗詳細の URL(`/shop/<店舗ID>`)は共有や読み込み直しで直接開ける

### develop の Web 版(自分だけが見る確認用)

`develop` に push すると、`.github/workflows/deploy-develop.yml` が、`main` に入る前の Web 版を `https://jimoto-meshi--develop.expo.app` に置く。本番(`https://jimoto-meshi.expo.app`)は変わらない。

- EAS の `preview` 環境の変数でデプロイする(`--prod` は付けない)
- サーバーのミドルウェア(`app/+middleware.ts`)が、環境変数 `PREVIEW_BASIC_AUTH` があるときだけ Basic 認証をかける。画面と `/api/...` は、ユーザー名とパスワードを入れないと開けない。本番とローカルにはこの変数を登録しないので、何も変わらない
- `PREVIEW_BASIC_AUTH` の形がおかしい(コロンがない、どちらかが空)と、開けたままにせず 503 を返す
- ワークフローは、置いたデプロイが認証なしで 401 を返すことを確かめてから、別名 `develop` を付け替える。401 が返らなければ(変数の登録漏れなど)そのデプロイを消して失敗にする
- JS のバンドルや画像は CDN から直接返るので認証はかからない。秘密は入っていない(`HOTPEPPER_API_KEY` はサーバーだけで読む)

はじめに一度だけ、`preview` 環境に変数を登録する。値は自分で入力する。secret ではデプロイに渡らないので sensitive にする(上の「2. サーバー(API Routes)を EAS Hosting に置く」)。

```bash
npx eas-cli@latest env:create --name HOTPEPPER_API_KEY --environment preview --visibility sensitive
```

```bash
npx eas-cli@latest env:create --name PREVIEW_BASIC_AUTH --environment preview --visibility sensitive
```

`PREVIEW_BASIC_AUTH` の値は `ユーザー名:パスワード`(例: `tomo:長くてランダムな文字列`)。パスワードを変えるときは変数を更新し、Actions の「Deploy develop」で Run workflow を押す(`develop` を選ぶ)。環境変数はデプロイのときにサーバーに渡るので、置き直すまで古いパスワードのまま。

ブラウザで開くとユーザー名とパスワードを聞かれる。デプロイのたびにできる `https://jimoto-meshi--<ID>.expo.app` も、同じ認証で守られる。

### PR のプレビュー(画面の変更を見る)

`develop` に向けた PR を出す(開く、push する、開き直す)と、`.github/workflows/preview-pr.yml` が、その PR の Web 版を EAS の `preview` 環境に置き、PR のコメントに URL を書く。

- URL は `https://jimoto-meshi--pr-<PR番号>.expo.app`。PR ごとの別名 `pr-<PR番号>` を、いちばん新しいデプロイに付け替える
- コメントは PR に1つだけ。本文の隠しマーカー(`<!-- pr-preview -->`)で見つけて、push のたびに同じコメントを更新する。増えない
- 認証は develop の Web 版と同じ。`PREVIEW_BASIC_AUTH` のユーザー名とパスワードで開く。置いたデプロイが認証なしで 401 を返さなければ、別名を付けずにそのデプロイを消してジョブを失敗にする(登録漏れのとき)
- 環境変数(`HOTPEPPER_API_KEY`、`PREVIEW_BASIC_AUTH`)は EAS の `preview` 環境のものを使う。ワークフローやログには値を出さない。上の「develop の Web 版」で登録済みなら、足すものはない
- base が `develop` 以外の PR(`main` に向けたリリースの PR など)と、fork からの PR には置かない。ただし閉じる処理だけは base を問わず動かす(置いたあとに base を付け替えた PR も片付けるため。コメントがなければ何もしない)。fork の PR には `EXPO_TOKEN` を渡さないため、ワークフローの条件(`head.repo.full_name` が同じリポジトリ)でも止めている
- 必要な secret は `EXPO_TOKEN`(本番のデプロイと同じ)だけ。`GITHUB_TOKEN` の権限(`pull-requests: write`)はワークフローで指定する

#### 後始末のしくみ

- 確かめた新しいデプロイに別名を付けられなかったときは、そのデプロイを消す(ID がコメントに載らず、誰も消せなくなるため)
- push のたびに、別名を新しいデプロイに付け替えたあと、前のデプロイを消す。デプロイの ID は、コメントの隠しマーカー(`<!-- pr-preview-deployment:<ID> -->`)に入れてある。前のデプロイを消せなかったときは、その ID もカンマ区切りでマーカーに残し、次の push や PR を閉じるときに消し直す
- PR を閉じると(マージでも、マージしないで閉じても)、別名 `pr-<PR番号>` と、いまのデプロイを消し、コメントを「消しました」に書き換える。開き直すと置き直す
- 閉じる処理は、動いているデプロイが終わるのを待ってから走る(PR ごとに順に流す)
- 消すのに失敗しても、ジョブは失敗にしない(消すものがないときも通すため)。失敗したときは、コメントを「消せていない」に書き換え、デプロイ ID の隠しマーカーを残す。開き直して置き直すと、そのIDの前のデプロイを消す。手で消すときは、Expo のダッシュボード(Hosting > Deployments)から消せる
- ワークフロー自体の変更(`.github/workflows/preview-pr.yml`)は、`pull_request` で動くので、PR の head のワークフローがそのPRで動く。マージ前に PR 自身で試せる

## 3. 内部テスト用にビルドして配る

`eas.json` の `preview` は内部配布(`distribution: internal`)。Android は APK を作る。

```bash
npx eas-cli@latest build --profile preview --platform android
```

```bash
npx eas-cli@latest build --profile preview --platform ios
```

iOS の内部配布は、テストに使う iPhone を先に登録する(`eas device:create`)。Apple Developer Program の登録が要る。TestFlight で配るなら `production` でビルドして、提出は自分で行う。

## 4. アフィリエイトをオンにするとき

ASPはバリューコマース。アプリを出し直さずに切り替えられる。

### バリューコマースの設定

管理画面でホットペッパーグルメのプログラムと提携すると、次の形のリンクが出る(テキスト広告)。

```
//ck.jp.ap.valuecommerce.com/servlet/referral?sid=<サイトID>&pid=<プログラムID>
```

これに `vc_url`(飛び先のURL)を足したディープリンクで、店舗ページに直接飛ばす。リンク形式には `https:` を付ける(https でない形式は使わない)。サイトIDとプログラムIDは公開されるリンクに入る値なので、秘密ではない。1×1 の画像(`gifbanner`)は表示回数を数えるためのもので、アプリでは使わない。

`pid` は、管理画面の「広告リンク作成」でホットペッパーグルメのプログラム(URL の `campaignOids` が `2028047`)のテキスト広告を選んだときのリンクコードから取る。LinkSwitch の設定にある `vc_pid` は Web ページに貼るスクリプト用の別の ID なので、ここには使わない(2026-12-07 に、本番の `pid` がテキスト広告のものと違っていたため直した)。

| 変数 | 値 |
|---|---|
| `AFFILIATE_LINK_FORMAT` | `https://ck.jp.ap.valuecommerce.com/servlet/referral?sid={affiliateId}&pid=892768862&vc_url={url}` |
| `AFFILIATE_ID` | `3791603`(サイトID) |
| `AFFILIATE_VOS` | `nhppvccp99002`。店舗URLの `vos` をこの値に置き換えてから `vc_url` に入れる。APIが返す店舗URLには、APIから来たことを示す別の `vos` が付いているため |
| `AFFILIATE_ENABLED` | `true` |

```bash
npx eas-cli@latest env:create --name AFFILIATE_LINK_FORMAT --value 'https://ck.jp.ap.valuecommerce.com/servlet/referral?sid={affiliateId}&pid=892768862&vc_url={url}' --environment production --visibility plaintext
```

```bash
npx eas-cli@latest env:create --name AFFILIATE_ID --value 3791603 --environment production --visibility plaintext
```

```bash
npx eas-cli@latest env:create --name AFFILIATE_VOS --value nhppvccp99002 --environment production --visibility plaintext
```

```bash
npx eas-cli@latest env:create --name AFFILIATE_ENABLED --value true --environment production --visibility plaintext
```

登録したら、デプロイし直す(Actions の Deploy を `main` で Run workflow)。変数はデプロイのときに詰めるので、登録しただけでは本番は変わらない。オフに戻すときは `AFFILIATE_ENABLED` を消してデプロイし直す。

確かめること: 予約ボタンの下に広告の表記が出る。ボタンから `ck.jp.ap.valuecommerce.com` を経由して、その店のページに着く。着いたページのURLの `vos` が `nhppvccp99002` になっている。「収益について」が「予約ボタンはアフィリエイトリンクです。」になる。バリューコマースの管理画面でクリックが数えられる。

### ASPを変えるとき

1. ASPのリンク形式が `{url}`(店舗URL)と `{affiliateId}` の置き換えで表せるか確かめる。表せなければ `src/lib/links.ts` の `templateLinkConverter` を、そのASPの変換に差し替える(テストを先に書く)
2. サーバーの環境変数を登録して、デプロイし直す

| 変数 | 値 |
|---|---|
| `AFFILIATE_ENABLED` | `true`(これ以外の値はオフ) |
| `AFFILIATE_LINK_FORMAT` | 例: `https://asp.example.com/click?id={affiliateId}&url={url}`(https のみ) |
| `AFFILIATE_ID` | ASPのID |
| `AFFILIATE_DISCLOSURE_TEXT` | 予約ボタンの下に出す表記。省略すると決まった文言(`src/lib/links.ts` の `DEFAULT_DISCLOSURE_TEXT`) |

3. アプリは起動したときに設定を取る。5分たつと、次に店舗詳細や「収益について」を開いたときに取り直す。取れないあいだと取れなかったときはオフとして扱う

## 5. 計測

予約ボタンのタップだけを `POST /api/events` で数える。サーバーはイベント名だけを1行の JSON でログに出す。

```
{"type":"app_event","event":"reserve_tap"}
```

件数は EAS Hosting のログで数える。店舗データと位置情報は送らない(`src/lib/analytics.ts` と、そのテスト)。

## 6. ストアの申告(参考)

最終的な判断は自分で行う。

### App Store のプライバシー(App Privacy)

| データ | 申告の案 | 理由 |
|---|---|---|
| 位置情報 | 収集しない | 検索のときにだけサーバーを通してホットペッパーに送り、保存しない(Apple の定義では、リクエストの処理にだけ使い保持しないものは「収集」に当たらない) |
| 使用状況データ(製品の操作) | 収集する。ユーザーに紐付けない。トラッキングに使わない | 予約ボタンのタップ数 |
| ほか | 収集しない | 除外ルールは端末の中だけ。アカウントはない |

位置情報の使用目的の文言は `app.json` の `expo-location` にある。

### 年齢制限

居酒屋やバーが検索結果に出るので、`store.config.json` ではアルコールへの言及を「まれ/軽度」にしている。

### Google Play のストアの掲載情報

- **アプリ名(30文字):** ジモトメシ
- **簡単な説明(80文字):** 地元のいいお店が見つかる飲食店検索アプリ。好みに合わないお店は、自分で決めた条件で検索結果から外せます
- **詳しい説明:** `store.config.json` の `description` と同じ文面
- **カテゴリ:** フード&ドリンク
- **データセーフティ:** 上の App Store と同じ考え方。位置情報は「共有も収集もしない」の扱いにできるかを、Google の定義(一時的な処理)と照らして確かめる
- **広告:** アプリ内広告はない。アフィリエイトリンクをオンにしたあとの扱いは、その時点で確かめる
