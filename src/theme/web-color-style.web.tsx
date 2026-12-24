// Web の色の CSS 変数とブラウザ標準のコントロールをライトに固定する。
// React 19 の <style precedence> で head に入れる
import { palette } from './colors';
import { fontFamily } from './fonts';

function toCss(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([name, value]) => `--${name}: ${value};`)
    .join(' ');
}

const css = [
  `:root { ${toCss(palette)} color-scheme: only light; }`,
  `body { background-color: var(--background); font-family: ${fontFamily}; }`,
].join('\n');

export function WebColorStyle() {
  return (
    <style href="app-color-tokens" precedence="default">
      {css}
    </style>
  );
}
