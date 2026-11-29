// Web(動作確認用)の色の CSS 変数。ライトとダークを prefers-color-scheme で切り替える。
// React 19 の <style precedence> で head に入れる
import { palette } from './colors';

function toCss(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([name, value]) => `--${name}: ${value};`)
    .join(' ');
}

const css = [
  `:root { ${toCss(palette.light)} color-scheme: light dark; }`,
  `@media (prefers-color-scheme: dark) { :root { ${toCss(palette.dark)} } }`,
  'body { background-color: var(--background); }',
].join('\n');

export function WebColorStyle() {
  return (
    <style href="app-color-tokens" precedence="default">
      {css}
    </style>
  );
}
