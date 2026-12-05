# アクセシビリティレビュー: Web のスイッチがオンのとき黒ずむ不具合を直す

**基準:** WCAG 2.1 AA と、SPEC.md のモバイル基準(タップ領域 44pt / 48dp 以上、文字サイズへの追従、スクリーンリーダー用のラベル)
**日付:** 2026-12-05
**手段:** `design:accessibility-review` の観点で、ブラウザ(Chromium、Playwright)のスクリーンショット、アクセシビリティツリー(role と aria-checked、名前)、キーボードでの操作、要素の大きさ、色のコントラストの計算を見た

## 変えたもの

`src/components/toggle-switch.web.tsx`(Web だけ)。react-native-web の `Switch` をやめ、View だけで溝とつまみを描く。

iOS の Safari は、`appearance: none` でもチェックの入った checkbox を `rgba(0,0,0,0.8)` で塗る。RNW の `Switch` はスイッチの上に透明な `<input type="checkbox">` を重ねるので、オンのときだけ溝(朱)とつまみ(白)が黒ずんで見えていた。スイッチは見た目だけで、操作と読み上げは囲んだ行(`ToggleRow` の Pressable)が受け持つので、input は要らない。大きさ(高さ 20、幅 40、溝は高さの 70%)と色は前と同じ。

## 対象の画面

| 画面 | 新規 / 変更 |
|---|---|
| こだわり(`/filters/flags`)ほか、`ToggleRow` を使う画面(Web) | 変更 |

## このレビューの範囲と限界

- ブラウザは Chromium(Playwright)。375 幅のライトと、200% 拡大と同じ幅(188×406)で撮った。
- 不具合は iOS の Safari(WebKit)でだけ起きる。この環境に WebKit がないので、**直ったことは iPhone の Safari で確かめていない**。input がなくなったので、Safari の checkbox の塗りは当たらない。
- iOS と Android のネイティブは `toggle-switch.tsx` で、変えていない。

## スクリーンショット

`docs/screenshots/toggle-switch-web/` に置いた。

- `web-light-375-flags.png`(「個室あり」と「貸切可」がオン)
- `web-light-375-flags-focus.png`(Tab で「掘りごたつあり」の行にフォーカスし、Enter でオンにした)
- `web-light-zoom200-flags.png`

## 結果

**指摘:** 0件 | AA を満たさないまま残したもの: 0件

### 問題がなかったもの

| 観点 | 確かめたこと |
|---|---|
| 1.4.11 非テキストのコントラスト | オンの溝 #b13a0a と行の背景 #fceae5 で 5.19:1、オフの溝 #53433f と行の背景で 8.04:1。つまみの白と溝は、オンで 6.04:1、オフで 9.36:1 |
| 1.4.1 色の使用 | オンとオフは、色に加えてつまみの位置(右と左)でもわかる |
| 4.1.2 名前、役割、値 | 行は role="switch"、aria-checked が値に合う(オンの行で true、オフの行で false)。名前はラベル(例「個室あり」)。行の中の input はなくなり(0個)、スイッチの絵は aria-hidden |
| 2.1.1 キーボード / 2.4.7 フォーカスの表示 | 行に Tab でフォーカスが来て、フォーカスの枠が見える。Enter で切り替わる |
| 2.5.5 タップ領域 | 行全体が押せる。375 幅で 343×48 |
| 1.4.10 リフロー / 1.4.4 文字サイズ | 200% 拡大でも横にはみ出さず、長いラベルは折り返し、行が高くなる |

### このレビューの外で気づいたこと(今回の変更とは関係しない)

- Space キーでは行が切り替わらず、ページがスクロールする。RNW の Pressable は、Space を role="button" のときだけ押下として扱う。前からある動きで、Enter で操作できるので 2.1.1 は満たす。
