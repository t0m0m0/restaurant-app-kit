# アクセシビリティレビュー: 構造化データ(フェーズ17)

**基準:** WCAG 2.1 AA と、SPEC.md のモバイル基準(タップ領域 44pt 以上、文字サイズへの追従、スクリーンリーダー用のラベル)
**日付:** 2026-12-20
**手段:** `design:accessibility-review` の観点で、`npx expo export -p web` の出力を `npx expo serve` で配信し、ブラウザ(Chromium、Playwright)の 375 の幅で、サーバーの HTML、読み込んだあとの DOM、スクリーンショットを見た。範囲はフェーズ9(`docs/a11y/seo.md`)と同じ

## 変えたこと

`app/+html.tsx` の head に、JSON-LD の `WebSite` の script(`type="application/ld+json"`)を1つ足した。画面の見た目、文言、読み上げのラベル、操作、ページの題名、`html` の `lang` は変えていない。

| | 前 | 後 |
|---|---|---|
| head の `application/ld+json` | なし | すべてのページに1つ(`WebSite`。6つの項目) |
| サーバーの HTML の title | トップは「ジモトメシ \| 地元の飲食店を検索」、ほかは「<画面の題名> \| ジモトメシ」 | 同じ |
| `html` の `lang` | `ja` | `ja`(変えていない) |
| robots | 載せないページに `noindex, follow` | 同じ |

## このレビューの範囲と限界

| | Web |
|---|---|
| ブラウザ | Chromium(Playwright) |
| 幅 | 375×812(スマホ) |
| 拡大 | 見た目を変えていないので撮っていない |
| ダーク | アプリはライト表示に固定している(`app/_layout.tsx`、Web は `color-scheme: only light`)ので、ダークにしても同じ表示になる |

- **iOS と Android:** 対象外。`+html.tsx` は Web 版のサーバーでだけ使われ、変えたのは head だけなので、ネイティブ版には何も入らない。共通の手順 1 のシミュレーターは使っていない。
- **スクリーンリーダー:** head の script は読み上げの対象にならない。読み上げる文言、役割、ラベルは変えていない。**NVDA と VoiceOver での実際の読み上げは未確認**。

## スクリーンショット

`docs/screenshots/phase17/` に置いた。見た目は変えていないので、変わっていないことの確認用。

- `top-375.png`: トップ(検索エンジンに載せるページ)。title は「ジモトメシ | 地元の飲食店を検索」
- `results-375.png`: 検索結果(載せないページ)。title は「検索結果 | ジモトメシ」、robots は `noindex, follow`

## 確かめたこと

| 基準 | 確かめた内容 | 判定 |
|---|---|---|
| 1.3.1 / 見た目 | JSON-LD の script は head にあり、画面に文字として出ない(`body` の文字に `schema.org` がない。script の描画領域がない)。スクリーンショットの見た目はフェーズ9までと同じ | ✅ |
| 2.4.2 ページタイトル | トップと検索結果の title が前と同じで、1つだけ | ✅ |
| 3.1.1 ページの言語 | `html` の `lang` が `ja` のまま | ✅ |
| 4.1.1 / 4.1.2 | 読み込みで、コンソールにエラー(ハイドレーションの食い違いを含む)が出ない | ✅ |

## Web での確認(SPEC.md のフェーズ17の完了条件)

`npx expo export -p web` の出力を `npx expo serve --port 8099` で配信し、トップ(`/`)と載せないページ(`/results`)を取った。

| ページ | HTTP | head の `application/ld+json` | HTML 全体の数 | `JSON.parse` | 項目の数 |
|---|---|---|---|---|---|
| `/` | 200 | 1 | 1 | できた | 6 |
| `/results` | 200 | 1 | 1 | できた | 6 |

中身(どちらも同じ):

```json
{"@context":"https://schema.org","@type":"WebSite","name":"ジモトメシ","alternateName":["じもとめし","Jimoto Meshi","jimoto-meshi.expo.app"],"url":"https://jimoto-meshi.expo.app/","inLanguage":"ja"}
```

**Schema Markup Validator(`https://validator.schema.org/`):** このセッションのネットワークでは開けなかった(プロキシが `validator.schema.org` への接続を 403 で拒否)。エラーと警告がないことは未確認。本番に出たあと、SPEC.md の「リリースのあとに人がすること」で Google のリッチリザルト テストか Search Console の URL 検査と合わせて確かめる。

## コントラスト

色は変えていない。値は `docs/a11y/phase-paper.md` のとおり。

| 要素 | 文字 | 背景 | 比 | 必要 | 判定 |
|---|---|---|---|---|---|
| 画面の題名、本文 | `#231917` | `#fff8f6` | 16.4:1 | 4.5:1 | ✅ |

## 結果

**指摘:** 0件 | 直した: 0件 | AA を満たさないまま残したもの: 0件
