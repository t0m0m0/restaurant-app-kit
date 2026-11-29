#!/usr/bin/env bash
# 起動中の iOS シミュレーターと Android エミュレーターの画面を、アクセシビリティレビュー用に保存する(Mac で使う)。
#
#   scripts/screenshots.sh <phase> <name>
#   例: scripts/screenshots.sh 1 search-light
#     -> docs/screenshots/phase1/ios-search-light.png
#        docs/screenshots/phase1/android-search-light.png
#
# ライト/ダークと文字サイズの切り替え(SPEC.md「アクセシビリティレビュー」1):
#   iOS:     xcrun simctl ui booted appearance dark|light
#            xcrun simctl ui booted content_size accessibility-extra-extra-extra-large|large
#   Android: adb shell cmd uimode night yes|no
#            adb shell settings put system font_scale 2.0|1.0
set -euo pipefail

cd "$(dirname "$0")/.."

phase="${1:?phase を指定してください(例: 1)}"
name="${2:?画面名を指定してください(例: search-light)}"
dir="docs/screenshots/phase$phase"
mkdir -p "$dir"

taken=0
if command -v xcrun >/dev/null && xcrun simctl list devices booted | grep -q Booted; then
  xcrun simctl io booted screenshot "$dir/ios-$name.png" >/dev/null
  echo "保存: $dir/ios-$name.png"
  taken=1
fi
if command -v adb >/dev/null && adb get-state >/dev/null 2>&1; then
  adb exec-out screencap -p > "$dir/android-$name.png"
  echo "保存: $dir/android-$name.png"
  taken=1
fi

if [ "$taken" = 0 ]; then
  echo "起動中の iOS シミュレーターも Android エミュレーターも見つかりません" >&2
  exit 1
fi
