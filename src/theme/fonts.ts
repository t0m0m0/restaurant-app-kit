// 書体。どの OS でも Noto Sans JP(フェーズ18)。
// iOS と Android は app.json の expo-font の設定でアプリに同梱し、Web は public/fonts/ から配る(app/+html.tsx)。
// iOS は太さ違いのファイルを1つの書体として扱うので、どの OS でも太さは fontWeight で選ぶ(同梱は 400 と 700)
export const fontFamily =
  process.env.EXPO_OS === 'web'
    ? '"Noto Sans JP", system-ui, -apple-system, "Hiragino Sans", "Yu Gothic UI", sans-serif'
    : 'Noto Sans JP';
