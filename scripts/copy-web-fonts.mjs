// Web 版で配る書体(Noto Sans JP)を、npm のパッケージから public/fonts/ に写す。npm install のあと(postinstall)に動く。
// public/ の中は書き出し(npx expo export)でそのまま dist に入るので、自分のサイトから配れる(外の書体サーバーは使わない)。
// 元のパッケージが正なので、写したものはコミットしない(.gitignore)。
// Expo の Metro は CSS の url() を書き出しに含めないため、画面から import せずに置き場所を決めて写す
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'node_modules', '@fontsource-variable', 'noto-sans-jp');
const target = join(root, 'public', 'fonts');

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync(join(source, 'files'), join(target, 'files'), { recursive: true });
cpSync(join(source, 'LICENSE'), join(target, 'LICENSE'));

// 画面で指定する書体の名前(src/theme/fonts.ts)を、iOS と Android に同梱するものとそろえる
const css = readFileSync(join(source, 'index.css'), 'utf8').replaceAll('Noto Sans JP Variable', 'Noto Sans JP');
writeFileSync(join(target, 'noto-sans-jp.css'), css);
