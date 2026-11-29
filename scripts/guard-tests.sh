#!/usr/bin/env bash
# PreToolUse フック。Green の段階(.claude/tdd-red がないとき)にテストファイルの編集を止める。
# テストを実装に合わせて書き換えるのを防ぐため。
set -uo pipefail

cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/..}"

file_path=$(node -e '
let s = "";
process.stdin.on("data", d => s += d).on("end", () => {
  try {
    const j = JSON.parse(s);
    const i = j.tool_input || {};
    process.stdout.write(i.file_path || i.notebook_path || "");
  } catch { process.stdout.write(""); }
});
')

case "$file_path" in
  *.test.ts|*.test.tsx|*/__tests__/*)
    if [ ! -f .claude/tdd-red ]; then
      echo "guard-tests: Green の段階ではテストファイル($file_path)を編集できません。テストが間違っていると思う場合は、編集せずに理由を説明して確認を求めてください。" >&2
      exit 2
    fi
    ;;
esac

exit 0
