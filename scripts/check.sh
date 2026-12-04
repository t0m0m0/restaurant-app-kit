#!/usr/bin/env bash
# 型チェック、テスト、規約まわりの静的チェックをまとめて実行する。
# 失敗時は exit 2 で Claude に差し戻す。
#
# --stop-hook: Stop hook から呼ぶときに付ける。TDD では実装の途中でテストが落ちているのが
# ふつうなので、テストの失敗では差し戻さず、要約を出して exit 1(差し戻さないエラー)で終える。
# 型チェックや APIキー漏れなど、ほかのチェックの失敗はこれまでどおり exit 2 で差し戻す。
# CI と手での実行では付けない。テストの失敗も exit 2 になる。
set -uo pipefail

stop_hook=0
if [ "${1:-}" = "--stop-hook" ]; then
  stop_hook=1
fi
tests_failed=0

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
  if red_output=$(npx jest --ci 2>&1); then
    printf '%s\n' "$red_output" >&2
    fail "Red の段階なのにテストがすべて通っています。実装より先に、失敗するテストを書いてください"
  fi
  printf '%s\n' "$red_output" >&2
  # SPEC.md: テストはアサーションで落ちる状態にする。import できない、構文エラーなどでスイートごと落ちるのは Red ではない
  # パイプにすると grep -q が先に終わったときに SIGPIPE で pipefail が失敗を返すので、ヒアストリングで渡す
  if grep -qE 'Test suite failed to run|Cannot find module' <<< "$red_output"; then
    fail "Red の段階で、テストスイートが読み込みで落ちています(Test suite failed to run / Cannot find module)。スタブを作り、アサーションで落ちる状態にしてください"
  fi
  echo "check.sh: Red を確認しました(テストが失敗しています)。テストをコミットしたら .claude/tdd-red を消して Green に進んでください" >&2
elif [ -n "$has_tests" ]; then
  if [ "$stop_hook" = 1 ]; then
    # 出力が長くなるので、落ちたテストの名前と件数だけを出す
    if ! jest_output=$(npx jest --ci 2>&1); then
      tests_failed=1
      printf '%s\n' "$jest_output" | grep -E '^ +● |^Tests:' | head -n 30 >&2
    fi
  else
    npx jest --ci >&2 || fail "テストに失敗しました"
  fi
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

# src/lib/exclusion/ は純粋関数に保つ。React、Expo、ネットワーク、ほかのパッケージを import しない。
# 許すのは exclusion の中の相対 import と、型だけの ../shop
if [ -d src/lib/exclusion ]; then
  bad_imports=$(grep -rnoE "(from|import|require\()[[:space:]]*\(?['\"][^'\"]+['\"]" src/lib/exclusion \
    | grep -vE "['\"]\./[A-Za-z0-9_-]+['\"]\$" | grep -vE "['\"]\.\./shop['\"]\$" || true)
  if [ -n "$bad_imports" ]; then
    echo "$bad_imports" >&2
    fail "src/lib/exclusion/ は純粋関数に保ちます。exclusion の中の相対 import と ../shop 以外を import しないでください"
  fi
  net_calls=$(grep -rnE "\b(fetch|XMLHttpRequest|WebSocket)\b[[:space:]]*\(|new[[:space:]]+(XMLHttpRequest|WebSocket)" src/lib/exclusion --include='*.ts' --include='*.tsx' \
    | grep -vE '\.test\.tsx?:' || true)
  if [ -n "$net_calls" ]; then
    echo "$net_calls" >&2
    fail "src/lib/exclusion/ でネットワークを使っています。純粋関数に保ってください"
  fi
fi

# 端末に保存する API は、除外ルールとチェーン判定を保存するモジュールからだけ使う。
# 店舗データを保存しない(hotpepper-api スキルの規約)ため、保存の入口を限る
storage_uses=$(grep -rnE "from ['\"](expo-sqlite|expo-file-system|expo-secure-store|@react-native-async-storage/async-storage)(/[^'\"]*)?['\"]|\b(localStorage|sessionStorage)\.(getItem|setItem|removeItem|clear)\b|window\.(localStorage|sessionStorage|indexedDB)\b|\bindexedDB\.open\b" \
  --include='*.ts' --include='*.tsx' app src 2>/dev/null \
  | grep -vE '^src/(features|lib)/storage/' | grep -vE '\.test\.tsx?:' || true)
if [ -n "$storage_uses" ]; then
  echo "$storage_uses" >&2
  fail "端末に保存する API は src/features/storage/ と src/lib/storage/ からだけ使ってください(店舗データは保存しない)"
fi

# アクセシビリティレビューの記録に、AA を満たさない指摘が残っていないか(SPEC.md の全フェーズ共通の完了条件)
for f in docs/a11y/phase*.md; do
  [ -f "$f" ] || continue
  if grep -qE 'AA を満たさないまま残したもの: *[1-9][0-9]* *件' "$f"; then
    fail "$f に AA を満たさないまま残した指摘があります。直して再レビューしてください"
  fi
  grep -qE 'AA を満たさない指摘は残っていない|AA を満たさないまま残したもの: *0 *件' "$f" \
    || fail "$f に結論の行がありません。『AA を満たさないまま残したもの: 0件』の形で書いてください"
done

# 検索画面ができたらクレジットがあるか
if [ -d app ] && grep -rqi "hotpepper\|search" app --include='*.tsx' 2>/dev/null; then
  # React Native では「ホットペッパーグルメ Webサービス」の部分をリンクにするため、
  # 文言が1つの文字列にならない。部品ごとに存在を確かめる
  for part in "Powered by" "ホットペッパーグルメ Webサービス" "webservice.recruit.co.jp"; do
    grep -rq "$part" app src 2>/dev/null \
      || fail "クレジット表記『Powered by ホットペッパーグルメ Webサービス』(リンク先 webservice.recruit.co.jp)の『$part』が見つかりません"
  done
fi

if [ "$tests_failed" = 1 ]; then
  echo "check.sh: テストが失敗しています(Stop hook では差し戻しません)。終わったと言う前に scripts/check.sh を通してください" >&2
  exit 1
fi

echo "check.sh: すべて通過しました"
exit 0
