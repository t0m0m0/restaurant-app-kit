# 開発コマンド
- 起動: `npx expo start`
- 型チェック: `npx tsc --noEmit`
- テスト: `npx jest` (単体で回すときは `npx jest path/to/file`)
- まとめてチェック: `scripts/check.sh`

# 環境変数
- `HOTPEPPER_API_KEY` はサーバー側(`+api.ts`)でだけ読む。`EXPO_PUBLIC_` を付けるとクライアントのバンドルに入るので付けない

# ワークフロー
- 仕様は SPEC.md。作業はフェーズ単位で、SPEC.md の完了条件を満たしたら終える
- ロジックは TDD。進め方は SPEC.md の「開発の進め方(TDD)」に従う
- `.claude/tdd-red` があるのは Red の段階。テストを書く。ないときは Green の段階で、テストファイルは編集できない
- 終わったと言う前に `scripts/check.sh` を実行し、コマンドと出力を示す
- ホットペッパーAPIに触れる作業の前に `hotpepper-api` スキルを読む
- コンパクション時は、変更したファイルの一覧と実行したテストコマンドを残す

# プルリクエスト
- PR はドラフトにせず、通常の PR として作る
- 次の条件がすべてそろったら、確認を求めずにマージしてよい(squash merge)
  - 最新の head で CI(`.github/workflows/ci.yml`)が成功している
  - Codex のコードレビューが最新の head で完了し、未解決の指摘がない。Codex は push では動かないので、レビュー後に push したら PR に `@codex review` とコメントして頼み直す
  - 人のレビューで変更を求められていない
  - `main` と競合していない
- 指摘や CI の失敗が残っているときはマージせず、直すか、直せない理由を伝える

# 落とし穴
- `src/lib/exclusion/` は純粋関数に保つ。React やネットワークを import しない
- テストでホットペッパーを実際に呼ばない。`fetch` をモックする
