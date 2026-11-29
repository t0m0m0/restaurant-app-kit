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
- PR のゴールは `.claude/pr-goal`(`phase=N`)のフェーズの完了条件。満たすまでターンを終えない。Stop フック `scripts/pr-goal.sh` が止める。残りは `scripts/pr-goal.sh status` で見る
  - スクリーンショットは `docs/screenshots/phase<N>/` に、ファイル名に `ios` か `android` を含めて置く
  - `docs/a11y/phase<N>.md` には、AA を満たさない指摘がなくなったら `未解決の AA 違反: 0` の行を書く
  - 自分では進められない(シミュレーター、APIキー、ユーザーの判断が要る)ときだけ、必要なことを `.claude/pr-goal-waiting` に書いて、ユーザーに伝えてから止まる。この印は次のターンの始まり(ユーザーのメッセージや GitHub の通知)で消えるので、止まるたびに書き直す
  - フェーズが終わって次に進むときは `.claude/pr-goal` を書き換える
- ホットペッパーAPIに触れる作業の前に `hotpepper-api` スキルを読む
- Expo のコードや画面を書く前に、Red でも Green でも `expo-overview` を読み、SPEC.md の「UIとデザイン」で作業に合うスキルを選んで読む
- 画面を作ったフェーズの最後に、SPEC.md の「アクセシビリティレビュー」の手順で `design:accessibility-review` を使う
- Expo や design のスキルが一覧にないときは、推測で進めずに `scripts/install-plugins.sh` を実行し、Claude Code の再起動が必要だと伝える
- コンパクション時は、変更したファイルの一覧と実行したテストコマンドを残す
- git 操作(コミット・push を含む)と GitHub へのコメントは、確認を求めずに行ってよい

# プルリクエスト
- PR はドラフトにせず、通常の PR として作る
- 次の条件がすべてそろったら、確認を求めずにマージしてよい(squash merge)
  - 最新の head で CI(`.github/workflows/ci.yml`)が成功している
  - Codex のコードレビューが最新の head で完了し、未解決の指摘がない
  - 人のレビューで変更を求められていない
  - `main` と競合していない
- 指摘や CI の失敗が残っているときはマージせず、直すか、直せない理由を伝える

# 落とし穴
- `src/lib/exclusion/` は純粋関数に保つ。React やネットワークを import しない
- テストでホットペッパーを実際に呼ばない。`fetch` をモックする
