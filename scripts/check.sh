#!/usr/bin/env bash
# 型チェック、テスト、規約まわりの静的チェックをまとめて実行する。
# Stop hook からも呼ばれる。失敗時は exit 2 で Claude に差し戻す。
set -uo pipefail

cd "$(dirname "$0")/.."

# プロジェクト作成前は何もしない
if [ ! -f package.json ]; then
  exit 0
fi

fail() {
  echo "check.sh: $1" >&2
  exit 2
}

npx tsc --noEmit >&2 || fail "型チェックに失敗しました"

# TDD: .claude/tdd-red があればテストを書いている段階(Red)。テストが失敗していることを確かめる。
# なければ実装の段階(Green)。テストがすべて通ることを確かめる。
has_tests=$(find . -path ./node_modules -prune -o \( -name '*.test.ts' -o -name '*.test.tsx' \) -print -quit)
if [ -f .claude/tdd-red ]; then
  [ -n "$has_tests" ] || fail "Red の段階ですがテストファイルがありません"
  if npx jest --ci >&2; then
    fail "Red の段階なのにテストがすべて通っています。実装より先に、失敗するテストを書いてください"
  fi
  echo "check.sh: Red を確認しました(テストが失敗しています)。テストをコミットしたら .claude/tdd-red を消して Green に進んでください" >&2
elif [ -n "$has_tests" ]; then
  npx jest --ci >&2 || fail "テストに失敗しました"
fi

# APIキーがクライアントに漏れていないか
if grep -rn "EXPO_PUBLIC_HOTPEPPER" --include='*.ts' --include='*.tsx' --include='*.js' --include='.env*' . --exclude-dir=node_modules >&2; then
  fail "EXPO_PUBLIC_ 付きのホットペッパーキーがあります。サーバー側の HOTPEPPER_API_KEY だけを使ってください"
fi

leaks=$(grep -rln "HOTPEPPER_API_KEY" --include='*.ts' --include='*.tsx' app src 2>/dev/null | grep -v '+api\.ts$' | grep -v '^src/lib/hotpepper/' || true)
if [ -n "$leaks" ]; then
  echo "$leaks" >&2
  fail "HOTPEPPER_API_KEY を +api.ts と src/lib/hotpepper/ 以外で参照しています"
fi

# クライアントから src/lib/hotpepper を import していないか
client_imports=$(grep -rlnE "from ['\"].*lib/hotpepper" --include='*.ts' --include='*.tsx' app src 2>/dev/null | grep -v '+api\.ts$' | grep -v '^src/lib/hotpepper/' || true)
if [ -n "$client_imports" ]; then
  echo "$client_imports" >&2
  fail "src/lib/hotpepper はサーバー側(+api.ts)からだけ import してください"
fi

# 検索画面ができたらクレジットがあるか
if [ -d app ] && grep -rqi "hotpepper\|search" app --include='*.tsx' 2>/dev/null; then
  # React Native では「ホットペッパーグルメ Webサービス」の部分をリンクにするため、
  # 文言が1つの文字列にならない。部品ごとに存在を確かめる
  for part in "Powered by" "ホットペッパーグルメ Webサービス" "webservice.recruit.co.jp"; do
    grep -rq "$part" app src 2>/dev/null \
      || fail "クレジット表記『Powered by ホットペッパーグルメ Webサービス』(リンク先 webservice.recruit.co.jp)の『$part』が見つかりません"
  done
fi

echo "check.sh: すべて通過しました"
exit 0
