#!/usr/bin/env bash
# PR のゴール(SPEC.md の、いま取り組んでいるフェーズの完了条件)を満たすまで、Claude にターンを終わらせない。
#
#   scripts/pr-goal.sh stop     Stop フック。未達の条件があれば exit 2 で差し戻す
#   scripts/pr-goal.sh reset    UserPromptSubmit フック。「ユーザー待ち」の印を消す
#   scripts/pr-goal.sh status   残っている条件を表示するだけ(手動確認用)
#
# いま取り組んでいるフェーズは .claude/pr-goal に「phase=1」のように書く(コミットする)。
# ファイルがない、または phase=none なら何もしない。
#
# 抜け道は1つだけ: Claude が自分では進められない(シミュレーター、APIキー、ユーザーの判断が要る)とき、
# .claude/pr-goal-waiting に理由を書けば、そのターンだけ終われる。理由はユーザーに表示する。
# この印は次のターンの始まり(ユーザーのメッセージや通知。UserPromptSubmit)で消える(reset)ので、毎回あらためて理由が要る。
set -uo pipefail

cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/..}"

GOAL_FILE=.claude/pr-goal
WAITING_FILE=.claude/pr-goal-waiting
mode="${1:-stop}"

if [ "$mode" = "reset" ]; then
  rm -f "$WAITING_FILE"
  exit 0
fi

phase=$(sed -n 's/^phase=\([0-9a-z]*\)$/\1/p' "$GOAL_FILE" 2>/dev/null | head -1)
if [ -z "$phase" ] || [ "$phase" = "none" ]; then
  exit 0
fi

missing=()

# Red の段階のまま終わっていないか(テストを通すところまでがゴール)
[ -f .claude/tdd-red ] && missing+=(".claude/tdd-red が残っている。Green まで進める")

# 型チェックとテストは check.sh(別の Stop フック)が見る

# 画面のスクリーンショット(SPEC.md「アクセシビリティレビュー」1, 2)
shots="docs/screenshots/phase$phase"
if ! ls "$shots" 2>/dev/null | grep -qi 'ios'; then
  missing+=("$shots/ に iOS のスクリーンショット(ファイル名に ios を含む)がない")
fi
if ! ls "$shots" 2>/dev/null | grep -qi 'android'; then
  missing+=("$shots/ に Android のスクリーンショット(ファイル名に android を含む)がない")
fi

# アクセシビリティレビューの結果(SPEC.md「アクセシビリティレビュー」5)
a11y="docs/a11y/phase$phase.md"
if [ ! -f "$a11y" ]; then
  missing+=("$a11y がない")
elif ! grep -qE '^未解決の AA 違反: 0$' "$a11y"; then
  missing+=("$a11y に「未解決の AA 違反: 0」の行がない(AA を満たさない指摘が残っている)")
fi

# 変更がコミットされ、push されているか
if [ -n "$(git status --porcelain 2>/dev/null)" ]; then
  missing+=("コミットしていない変更がある")
elif upstream=$(git rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>/dev/null); then
  ahead=$(git rev-list --count "$upstream..HEAD" 2>/dev/null || echo 0)
  [ "$ahead" != "0" ] && missing+=("push していないコミットが ${ahead} 件ある")
else
  missing+=("ブランチが push されていない")
fi

if [ ${#missing[@]} -eq 0 ]; then
  [ "$mode" = "status" ] && echo "pr-goal: フェーズ${phase}の完了条件をすべて満たしています"
  exit 0
fi

report="フェーズ${phase}の完了条件(SPEC.md)をまだ満たしていません:"
for m in "${missing[@]}"; do report+=$'\n'"- $m"; done

if [ "$mode" = "status" ]; then
  echo "$report"
  exit 1
fi

# ユーザー待ちの理由が書かれていれば、このターンは終わってよい。理由をユーザーに見せる
if [ -s "$WAITING_FILE" ]; then
  reason=$(head -c 2000 "$WAITING_FILE")
  node -e 'process.stdout.write(JSON.stringify({systemMessage: process.argv[1]}))' \
    "PR のゴールは未達です。ユーザーの対応待ちとして止まります: ${reason}"
  exit 0
fi

cat >&2 <<EOF
pr-goal: $report

PR のゴールを満たすまでターンを終わらせないでください。残りの条件に取り組んでください。
自分では進められない(シミュレーター、APIキー、ユーザーの判断が要る)ときだけ、
何が必要かを $WAITING_FILE に書いてから、ユーザーに同じ内容を伝えて止まってください。
EOF
exit 2
