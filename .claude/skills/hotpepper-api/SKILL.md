---
name: hotpepper-api
description: ホットペッパーグルメ グルメサーチAPIの使い方と、利用規約・ガイドライン上の制約。APIクライアント、検索プロキシ、店舗データの表示やキャッシュ、リンク、クレジット表示を書くときに使う。
---

# ホットペッパーグルメ グルメサーチAPI

## 参照先
- リファレンス: https://webservice.recruit.co.jp/doc/hotpepper/reference.html
- ガイドライン(クレジット表示): https://webservice.recruit.co.jp/doc/hotpepper/guideline.html
- 利用規約: https://cdn.p.recruit.co.jp/terms/rws-t-1001/index.html

フィールド名やパラメータは推測で書かず、リファレンスを読んで確認する。

## 基本
- エンドポイント: `https://webservice.recruit.co.jp/hotpepper/gourmet/v1/`
- `format=json` を付ける
- `count` の最大は100。ページングは `start`
- `keyword` は店名かな、店名、住所、駅名、お店ジャンルキャッチ、キャッチに部分一致する。半角スペース区切りでAND
- 総件数は `results_available`
- 食べ放題は `free_food`。リクエストでは絞り込み、レスポンスでは有無を表す

## 規約とガイドラインの制約
- クレジット: 検索結果を表示する画面に「Powered by ホットペッパーグルメ Webサービス」を、ガイドラインのHTMLのとおりに表示する。文言や見た目を変えない
- 保存: 取得した店舗データをDBやファイルに保存しない。アプリ内キャッシュは24時間以内に更新か破棄する
- 加工: 店名、説明文、写真などを書き換えたり要約したりして表示しない。除外判定のために内部で参照するのはよい
- 組み合わせ: 他人の名誉や信用を傷つける情報と組み合わせない。店へのネガティブなラベルを他のユーザーに見せない
- 収益: アフィリエイトはガイドラインで許可されている。飲食店から対価を受け取ること、店舗情報を再販することは禁止
- APIキー: クライアントに含めない。`+api.ts` からだけ使う
