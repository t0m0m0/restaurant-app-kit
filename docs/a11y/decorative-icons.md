# アクセシビリティレビュー: 飾りのアイコンと、ボタンの回る印

**基準:** WCAG 2.1 AA
**日付:** 2026-12-24
**手段:** `design:accessibility-review` の観点で、Storybook のストーリーのテスト(axe)と、ブラウザ(Chromium)のアクセシビリティツリー、書き出した Web 版を見た

## 対象

| 部品 | 使う画面 |
|---|---|
| `src/components/chip-group.tsx` | チェーン店(`/rules/brand-dictionary`) |
| `src/components/segmented-buttons.tsx` | チェーン店(`/rules/brand-dictionary`) |
| `src/components/button.tsx` の処理中 | 検索画面(現在地を調べている間) |

## 指摘と対応

| # | 指摘 | 基準 | 重さ | 対応 |
|---|---|---|---|---|
| 1 | チップの、選んだ印のアイコンが、Web で名前のない画像(`role="img"`)になる(ストーリー2件) | 1.1.1 | 🟡 | `aria-hidden` の View で囲み、読み上げから外した。選んだことは `aria-checked` で伝わる |
| 2 | 2択のアイコンが、同じく名前のない画像になる | 1.1.1 | 🟡 | 同じ |
| 3 | 処理中のボタンの回る印が、名前のない進み具合の表示(`role="progressbar"`)になる | 4.1.2 | 🟡 | 同じ。名前はボタンの `accessibilityLabel` で伝わる |

## 直したあとの確認

- `npm run test:storybook`: 18件すべて通過(直す前は4件失敗)
- アクセシビリティツリー: 名前のない画像と進み具合の表示がなくなり、チップ、2択、ボタンの名前はそのまま
- 見た目: 4つのストーリーのスクリーンショットが、直す前と画素まで同じ。色、大きさ、タップ領域、フォーカスは変えていない
- 書き出した Web 版の「チェーン店」の画面: 名前のない画像の指摘(4件)がなくなった

見た目が変わらないので、`docs/screenshots/` には画像を足していない。

## 範囲の外と限界

- 店舗詳細(`app/shop/[id].tsx` の `InfoItem`)のアイコンも同じ書き方で、同じ指摘が当たる見込み。今回は直していない
- iOS と Android での読み上げ(VoiceOver、TalkBack)は未確認

AA を満たさないまま残したもの(対象の3つの部品): 0件
