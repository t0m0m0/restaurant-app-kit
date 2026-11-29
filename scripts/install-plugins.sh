#!/usr/bin/env bash
# このプロジェクトで使うプラグイン(スキル)を入れる。何度実行してもよい。
# - expo@claude-plugins-official: 画面、ルーティング、データ取得、EAS の公式スキル
# - design@knowledge-work-plugins: アクセシビリティレビュー(design:accessibility-review)
#
# .claude/settings.json の enabledPlugins に書いてあっても、クラウドのセッションでは
# 自動で入らないことがある。プラグインは Claude の起動時に読み込まれるので、
# 起動前に走るクラウド環境のセットアップスクリプトからこのスクリプトを呼ぶ。
# ローカルでは一度実行すればよい(そのあと Claude Code を起動し直す)。
set -euo pipefail

if ! command -v claude >/dev/null 2>&1; then
  echo "install-plugins: claude コマンドが見つかりません" >&2
  exit 1
fi

# マーケットプレイスがすでに登録されていれば何もしない
add_marketplace() {
  local name="$1" repo="$2"
  if claude plugin marketplace list 2>/dev/null | grep -q "$name"; then
    return 0
  fi
  claude plugin marketplace add "$repo"
}

add_marketplace claude-plugins-official anthropics/claude-plugins-official
add_marketplace knowledge-work-plugins anthropics/knowledge-work-plugins

claude plugin install expo@claude-plugins-official
claude plugin install design@knowledge-work-plugins

echo "install-plugins: プラグインを入れました。Claude Code を起動し直すと読み込まれます"
