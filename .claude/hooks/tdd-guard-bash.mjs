#!/usr/bin/env node
// PreToolUse フック(Bash)。Green の段階(.claude/tdd-red がないとき)に、Bash からテストファイルを書き換えるのを止める。
// Edit や Write は scripts/guard-tests.sh が止める。こちらは sed -i、リダイレクト、cp や mv、git checkout、jest -u などの抜け道を塞ぐ。
// 守るのはテストファイルと、テストが頼るもの(フィクスチャ、スナップショット、Jest の設定と setup)。
import { existsSync, globSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { gitArgs, stripPrefix, walkCommand } from './lib/shell.mjs';

const PROTECTED = /(\.test\.tsx?$|(^|\/)__tests__\/|(^|\/)__fixtures__\/|(^|\/)__snapshots__\/|\.snap$|(^|\/)tests\/setup\/|(^|\/)jest\.config\.js$)/;
// インラインのスクリプトの中に現れる守る対象のパス
const PROTECTED_IN_TEXT = /\.test\.tsx?\b|__tests__\/|__fixtures__\/|__snapshots__\/|\.snap\b|tests\/setup\/|jest\.config\.js/;
const WRITE_IN_SCRIPT = /writeFile|appendFile|createWriteStream|rmSync|unlink|rename|copyFile|truncate|\bopen\([^)]*['"][wax+]|write_text|write_bytes|os\.remove|shutil\.|>>?\s*['"]?[\w./-]+/;

// 守るのはプロジェクトの中のファイルだけ。相対パスはコマンドの作業ディレクトリから読む
let PROJECT = process.cwd();
let CWD = process.cwd();
const isProtected = (p) => {
  // 同じコマンドの中の cd の行き先がわからないときは、相対パスを守る対象とみなす(止める側に倒す)
  if (CWD == null) return !path.isAbsolute(String(p)) || isProtectedAbs(String(p));
  return isProtectedAbs(path.resolve(CWD, String(p)));
};
const isProtectedAbs = (abs) => {
  const rel = path.relative(PROJECT, abs).split(path.sep).join('/');
  if (rel.startsWith('..') || path.isAbsolute(rel)) return false;
  return PROTECTED.test(rel);
};

function deny(what) {
  process.stderr.write(
    `tdd-guard: Green の段階ではテストファイルを書き換えられません(${what})。` +
      'テストが間違っていると思う場合は、編集せずに理由を説明して確認を求めてください。\n',
  );
  process.exit(2);
}

const isDir = (p) => {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
};

/**
 * 消す、動かす対象が守るファイルを含むか。ディレクトリはたどり、グロブは展開して見る
 * (rm -rf src/lib/exclusion で、中のテストごと消すのを止めるため)
 */
function touchesProtected(arg, cwd) {
  if (isProtected(arg)) return true;
  let paths = [arg];
  if (/[*?[]/.test(arg)) {
    try {
      paths = globSync(arg, { cwd });
    } catch {
      return true; // 展開できないグロブは止める側に倒す
    }
  }
  return paths.some((p) => isProtected(p) || dirContainsProtected(path.resolve(cwd, p)));
}

function dirContainsProtected(dir, depth = 0) {
  // node_modules の中のテストは守る対象ではない
  if (depth > 12 || /(^|\/)node_modules(\/|$)/.test(dir) || !isDir(dir)) return false;
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return false;
  }
  for (const e of entries) {
    if (e.name === 'node_modules' || e.name === '.git') continue;
    const p = path.join(dir, e.name);
    if (isProtected(p)) return true;
    if (e.isDirectory() && dirContainsProtected(p, depth + 1)) return true;
  }
  return false;
}

// find -exec で実行されたら書き込みとみなすコマンド
const WRITING_COMMANDS = new Set(['rm', 'rmdir', 'unlink', 'mv', 'cp', 'tee', 'truncate', 'shred', 'dd', 'install', 'ln', 'rsync', 'touch', 'patch']);
const IN_PLACE_COMMANDS = new Set(['sed', 'perl', 'ruby']);
const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash', 'xargs', 'env', 'node', 'python', 'python3']);

/** find の引数が、消すか書き込むか。-exec などは実行するコマンドを見て判断する */
function findWrites(args) {
  if (args.includes('-delete')) return true;
  for (let i = 0; i < args.length; i++) {
    if (!['-exec', '-execdir', '-ok', '-okdir'].includes(args[i])) continue;
    const sub = [];
    for (let k = i + 1; k < args.length && args[k] !== ';' && args[k] !== '+'; k++) sub.push(args[k]);
    const name = path.basename(sub[0] ?? '');
    if (WRITING_COMMANDS.has(name) || SHELLS.has(name)) return true;
    if (IN_PLACE_COMMANDS.has(name) && sub.some((a) => /^-[^-]*i/.test(a) || a.startsWith('--in-place'))) return true;
    if (name === 'git' && ['rm', 'mv', 'checkout', 'restore', 'apply'].includes(sub[1])) return true;
  }
  return false;
}

const positionals = (args) => args.filter((a) => !a.startsWith('-'));

function checkSegment(seg, cwd) {
  for (const r of seg.redirects) if (isProtected(r)) deny(`リダイレクトで ${r} に書く`);

  const g = gitArgs(seg.tokens);
  if (g) {
    const args = g.args;
    const dd = args.indexOf('--');
    const paths = dd === -1 ? positionals(args) : args.slice(dd + 1);
    if (['rm', 'mv'].includes(g.sub) && paths.some((p) => touchesProtected(p, cwd))) deny(`git ${g.sub}`);
    if (['checkout', 'restore'].includes(g.sub)) {
      if (paths.some(isProtected)) deny(`git ${g.sub} でテストファイルを差し替える`);
      // 別のコミットから、テストを含むディレクトリごと取り出すのも止める
      const fromRef = args.some((a) => a === '--source' || a.startsWith('--source=') || a === '-s') || (dd > 0 && positionals(args.slice(0, dd)).length > 0);
      if (fromRef && paths.some((p) => p === '.' || /[*?]/.test(p) || !path.extname(p))) deny(`git ${g.sub} で別のコミットからディレクトリごと取り出す`);
    }
    if (g.sub === 'apply' || g.sub === 'am') {
      for (const f of positionals(args)) {
        try {
          const patch = readFileSync(path.resolve(cwd, f), 'utf8');
          const touched = [...patch.matchAll(/^(?:\+\+\+|---) (?:[ab]\/)?(\S+)/gm)].map((m) => m[1]);
          if (touched.some(isProtected)) deny(`git ${g.sub} のパッチがテストファイルを変える`);
        } catch {
          // 読めないパッチは判断しない
        }
      }
    }
    return;
  }

  const t = stripPrefix(seg.tokens);
  if (!t.length) return;
  const cmd = path.basename(t[0]);
  const args = t.slice(1);

  if (['sed', 'perl', 'ruby'].includes(cmd) && args.some((a) => /^-[^-]*i/.test(a) || a.startsWith('--in-place')) && args.some(isProtected)) {
    deny(`${cmd} -i`);
  }
  if (['tee', 'truncate', 'touch', 'shred'].includes(cmd) && positionals(args).some(isProtected)) deny(cmd);
  if (['rm', 'unlink', 'rmdir', 'mv'].includes(cmd) && positionals(args).some((p) => touchesProtected(p, cwd))) deny(cmd);
  // find <dir> ... -delete や -exec rm で消す
  // find <dir> ... -delete や、書き込むコマンドを -exec で実行する。wc や grep などの読み取りは止めない
  if (cmd === 'find' && findWrites(args)) {
    const roots = [];
    for (const a of args) {
      if (a.startsWith('-') || a === '!' || a === '(') break;
      roots.push(a);
    }
    if ((roots.length ? roots : ['.']).some((r) => touchesProtected(r, cwd))) deny('find で消す、書き換える');
  }
  if (['cp', 'install', 'ln', 'rsync'].includes(cmd)) {
    const p = positionals(args);
    const target = args.find((a) => a.startsWith('--target-directory='))?.split('=')[1] ?? p[p.length - 1];
    const intoDir = target && (target.endsWith('/') || isDir(path.resolve(cwd, target)));
    if (target && (isProtected(target) || (intoDir && p.slice(0, -1).some((s) => isProtected(path.join(target, path.basename(s))))))) deny(cmd);
  }
  if (cmd === 'dd' && args.some((a) => a.startsWith('of=') && isProtected(a.slice(3)))) deny('dd');
  if (cmd === 'patch' && args.some(isProtected)) deny('patch');
  // node -e、python -c などのインラインのスクリプトで書く
  if (['node', 'python', 'python3', 'perl', 'ruby', 'deno', 'bun'].includes(cmd)) {
    const code = args.join(' ');
    if (PROTECTED_IN_TEXT.test(code) && WRITE_IN_SCRIPT.test(code)) deny(`${cmd} のインラインのスクリプト`);
  }
  // スナップショットを書き換える
  const runsJest = cmd === 'jest' || ((cmd === 'npx' || cmd === 'yarn' || cmd === 'pnpm') && args.includes('jest')) || (cmd === 'npm' && ['test', 't'].includes(args[0])) || (cmd === 'npm' && args[0] === 'run' && args[1] === 'test');
  if (runsJest && args.some((a) => a === '-u' || a.startsWith('--updateSnapshot') || a === '--update-snapshot' || a === '--ci=false')) {
    deny('jest のスナップショットの更新');
  }
}

let raw = '';
process.stdin.on('data', (d) => (raw += d)).on('end', () => {
  let j;
  try {
    j = JSON.parse(raw);
  } catch {
    process.exit(0);
  }
  const project = process.env.CLAUDE_PROJECT_DIR || j.cwd || process.cwd();
  if (existsSync(path.join(project, '.claude', 'tdd-red'))) process.exit(0);
  const cwd = j.cwd || project;
  PROJECT = project;
  CWD = cwd;
  for (const { seg, cwd: segCwd } of walkCommand(j.tool_input?.command, cwd)) {
    CWD = segCwd;
    checkSegment(seg, segCwd ?? project);
  }
  process.exit(0);
});
