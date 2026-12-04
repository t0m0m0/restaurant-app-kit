# 使い方

## 1. 準備

このフォルダの中身を新しいリポジトリの直下に置く。

```
SPEC.md
CLAUDE.md
scripts/check.sh
scripts/guard-tests.sh
scripts/install-plugins.sh
scripts/merge-gate.mjs
.claude/settings.json
.claude/hooks/
tests/setup/no-real-fetch.ts
.claude/skills/hotpepper-api/SKILL.md
.claude/agents/spec-reviewer.md
```

```sh
chmod +x scripts/check.sh scripts/guard-tests.sh scripts/install-plugins.sh
git init && git add -A && git commit -m "Add spec and Claude Code setup"
```

プラグイン(スキル)を入れる。使うのは Expo の公式スキル(`expo@claude-plugins-official`)と、アクセシビリティレビュー用の `design@knowledge-work-plugins` の2つ。どちらも `.claude/settings.json` の `enabledPlugins` に書いてあるが、入っていなければ次を実行してから Claude Code を起動し直す。

```sh
scripts/install-plugins.sh
```

画面の実装は Expo の公式スキルに任せるので、ほかの React Native 向けスキルは入れない。

クラウドのセッション(claude.ai/code)では、プロジェクトの設定に書いたプラグインが自動では入らないことがある。プラグインは Claude の起動時に読み込まれるので、クラウド環境の設定の Setup script に次を入れておく。

```sh
if [ -x restaurant-app-kit/scripts/install-plugins.sh ]; then (cd restaurant-app-kit && scripts/install-plugins.sh); fi
```

`/context` で CLAUDE.md が読み込まれていること、`/hooks` で Stop フックが登録されていること、`/skills` で `hotpepper-api` と Expo のスキル(`expo-overview` など)と `design:accessibility-review` が出ていることを確認する。

## 2. SPEC.md を自分の言葉で詰める(任意)

仕様に迷いがあるときは、実装前に一度インタビューさせる。

```
SPEC.md を読んで、まだ決まっていない点や矛盾を AskUserQuestion で質問して。
UI、エッジケース、トレードオフについて、明らかなことは聞かずに難しいところを掘って。
答えが出そろったら SPEC.md を更新して。
```

終わったら `/clear`。

## 3. フェーズごとに進める

1フェーズ1セッション。セッション名を付けておくと後で再開しやすい。

### 探索と計画(Plan Mode)

`claude --permission-mode plan` で起動する。

```
/rename phase1
@SPEC.md のフェーズ1を実装する計画を立てて。
先に expo-overview スキルを読み、使うスキルを決めて。
ホットペッパーAPIのリファレンスは hotpepper-api スキルにある URL を読んで確認して。
作るファイル、インターフェース、テストの方針、完了条件の確かめ方を計画に書いて。
```

計画は `Ctrl+G` でエディタを開いて直接直せる。納得したら承認する。

### Red: 失敗するテストを書く

計画を承認したら、同じセッションでテストだけを書かせる。

```
SPEC.md の「開発の進め方(TDD)」の Red に従って、フェーズ1の「テストで固める振る舞い」をテストにして。
まだ実装は書かないで。関数と型は not implemented を投げるスタブだけにして。
scripts/check.sh で型チェックが通り、テストが失敗することを確かめて、出力を見せて。
問題なければテストとスタブをコミットして、.claude/tdd-red を消して。
```

テストの中身はここで自分の目で確認する。振る舞いの抜けや、仕様と違う期待値があれば、この段階で直させる。

### Green: 別のセッションで実装する

テストを書いたセッションの文脈を持ち込まないように、`/clear` してから始める。

```
/rename phase1-green
フェーズ1の Red のコミットで書かれたテストを通す実装をして。テストファイルは編集しないで。
先に expo-overview スキルを読み、SPEC.md の「UIとデザイン」から作業に合うスキルを選んで読んで。
テストを1つずつ通して、全部通ったらリファクタリングして。
画面も SPEC.md のとおりに作って、シミュレーターのスクリーンショットで示して。
最後に scripts/check.sh を実行して、コマンドと出力を見せて。
```

### 検証とレビュー

```
/run
```

`/run` でアプリを起動し、変更した画面が実際に動くことを確かめる。

画面を作ったフェーズでは、アクセシビリティレビューを回す。

```
SPEC.md の「アクセシビリティレビュー」の手順で、フェーズ1で作った画面をレビューして。
スクリーンショットを撮って design:accessibility-review に通し、AA を満たさない指摘を直して、docs/a11y/phase1.md に結果を残して。
```

```
spec-reviewer サブエージェントで、フェーズ1の差分を SPEC.md と照合して。
正しさと要件に影響するギャップだけ報告して。
```

指摘を直したらコミット。

```
説明的なメッセージでコミットして
```

### 次のフェーズへ

`/clear` してから、フェーズ2で同じ流れを繰り返す。

## 4. うまくいかないとき

- 途中で方向がずれたら `Esc` で止めて言い直す
- 同じことを2回直しても直らなければ、`/clear` して、わかったことを入れたプロンプトで始め直す
- 巻き戻すときは `Esc` を2回か `/rewind`

## 5. 補足

- 　基本的にhttps://code.claude.com/docs/ja/best-practicesに従う
- `scripts/check.sh` は Stop フックで毎ターン走る。Red の段階(`.claude/tdd-red` があるとき)はテストが失敗していることを、Green の段階はテストがすべて通ることを確かめる。条件を満たしていないと、Claude はターンを終えずに直しにいく
- スキルの使いどころ: ホットペッパーAPIまわりは `hotpepper-api`、Expo のコードと画面は `expo-overview` を入口に SPEC.md の「UIとデザイン」に挙げたスキル、画面のレビューは `design:accessibility-review`。`spec-reviewer` サブエージェントには `hotpepper-api` を先に読み込ませてある
- `scripts/guard-tests.sh` と `.claude/hooks/tdd-guard-bash.mjs` は PreToolUse フック。Green の段階で、テストファイル、フィクスチャ、スナップショット、Jest の設定の書き換えを止める。前者は Edit や Write、後者は Bash(sed -i、リダイレクト、cp や mv、git checkout、jest -u など)を見る。Bash は字句を読むだけなので、凝った書き方までは防げない。spec-reviewer も Red のコミットからテストが変わっていないかを確認する
- `.claude/hooks/skill-guard.mjs` は、`hotpepper-api`、`expo-overview`、SPEC.md の「UIとデザイン」のスキルを読まないままファイルを書くのを止める。読んだかどうかはトランスクリプトで見る
- `.claude/hooks/git-guard.mjs` は、`main` と `develop` への直接の commit と push、`develop` 以外への作業の PR、`main` へのマージを止める。`develop` へのマージは `scripts/merge-gate.mjs` の条件(CI、Codex のレビュー、人のレビュー、競合、画面を変えたときの a11y の記録)を満たすときだけ通す。条件は `node scripts/merge-gate.mjs <PR番号>` で手でも確かめられる。マージは確かめた head に固定する(`--match-head-commit`、REST なら `sha`)。確かめたあとに push された別のコミットはマージしない。自動マージは使わない
- `.claude/hooks/session-start.sh` は、クラウドのセッションで依存を入れ(`package.json` と `package-lock.json` が変わったときだけ)、プラグインがなければ `scripts/install-plugins.sh` を実行し、コンパクションのあとは変更したファイルと実行したテストコマンド(`.claude/hooks/log-test-commands.mjs` が記録する)を文脈に戻す
- テストは `tests/setup/no-real-fetch.ts` により、モックしていない `fetch` を呼ぶと失敗する
- `eas submit` と本番デプロイは settings.json で禁止してある。ストア提出は自分で行う
- アフィリエイトはリクルートの書面承諾が取れてから、フェーズ4で有効にする
- `HOTPEPPER_API_KEY` は当面 `.env` に置く。EAS とは何か、EAS の環境変数への移し方、EAS Hosting の制約は `docs/notes/eas-and-env.md` にまとめてある
