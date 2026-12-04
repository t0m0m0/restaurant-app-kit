#!/bin/bash
# SessionStart フック(startup、resume、clear、compact のたびに走る)。
# 1. クラウドのセッションでは依存を入れる。package.json と package-lock.json が変わったときだけ npm ci を実行する
#    (入っていないと Stop フックの scripts/check.sh が型チェックで必ず落ちる)
# 2. Expo と design のプラグインが入っているか確かめ、なければ scripts/install-plugins.sh を実行する
# 3. コンパクションのあとは、変更したファイルの一覧と、実行したテストコマンドを文脈に戻す
# 標準出力は Claude の文脈に入る。コマンドの出力は標準エラーに出す。
set -euo pipefail

cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}"

input=$(cat || true)
field() { printf '%s' "$input" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{process.stdout.write(String(JSON.parse(s)[process.argv[1]]??""))}catch{}})' "$1"; }
source=$(field source)
session=$(field session_id | tr -cd 'A-Za-z0-9_-')

# 1. 依存
if [ "${CLAUDE_CODE_REMOTE:-}" = "true" ] && [ -f package-lock.json ]; then
  hashes=node_modules/.session-start.sha256
  if ! sha256sum --check --status "$hashes" 2>/dev/null; then
    rm -f "$hashes"
    # npm install はロックファイルを書き換えることがあるので、ロックファイルどおりに入れる npm ci を使う
    npm ci --no-audit --no-fund >&2
    sha256sum .claude/hooks/session-start.sh package.json package-lock.json > "$hashes"
  fi
fi

# 2. プラグイン
plugins_file="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/plugins/installed_plugins.json"
missing=$(node -e '
  const fs = require("fs");
  let installed = {};
  try { installed = JSON.parse(fs.readFileSync(process.argv[1], "utf8")).plugins || {}; } catch {}
  const want = ["expo@claude-plugins-official", "design@knowledge-work-plugins"];
  process.stdout.write(want.filter((p) => !installed[p]).join(" "));
' "$plugins_file")
if [ -n "$missing" ]; then
  if scripts/install-plugins.sh >&2; then
    echo "プラグイン($missing)が入っていなかったので、SessionStart フックで scripts/install-plugins.sh を実行しました。読み込まれるのは Claude Code を起動し直したあとです。Expo や design のスキルを使う作業の前に、起動し直す必要があることを利用者に伝えてください。"
  else
    echo "プラグイン($missing)が入っておらず、scripts/install-plugins.sh も失敗しました。Expo や design のスキルを使う作業は推測で進めずに、利用者に伝えてください。"
  fi
fi

# 3. コンパクションのあと
if [ "$source" = "compact" ]; then
  echo "## コンパクション前の作業の記録(SessionStart フックが git と記録から作ったもの)"
  echo "ブランチ: $(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo 不明)"
  base=$(git merge-base HEAD origin/develop 2>/dev/null || true)
  if [ -n "$base" ]; then
    echo "### develop から変えたファイル(コミット済み)"
    git diff --name-status "$base" HEAD 2>/dev/null | head -n 100 || true
  fi
  echo "### まだコミットしていない変更"
  git status --short 2>/dev/null | head -n 100 || true
  log=".claude/state/${session:-unknown}.log"
  if [ -f "$log" ]; then
    echo "### 実行したテストとチェックのコマンド(新しい順に最大30件)"
    tail -n 30 "$log" | tac
  else
    echo "### 実行したテストとチェックのコマンド: 記録なし"
  fi
fi
