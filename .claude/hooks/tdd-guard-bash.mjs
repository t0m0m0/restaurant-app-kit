#!/usr/bin/env node
// PreToolUse フック(Bash)。Green の段階(.claude/tdd-red がないとき)に、Bash からテストファイルを書き換えるのを止める。
// Edit や Write は scripts/guard-tests.sh が止める。こちらは sed -i、リダイレクト、cp や mv、git checkout、jest -u などの抜け道を塞ぐ。
// 守るのはテストファイルと、テストが頼るもの(フィクスチャ、スナップショット、Jest の設定と setup)。
import { execFileSync } from 'node:child_process';
import { existsSync, globSync, lstatSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { GIT_READ_ONLY, gitArgs, hasUnquotedExpansion, hasXargs, stripPrefix, walkCommand } from './lib/shell.mjs';

const PROTECTED = /(\.test\.tsx?$|(^|\/)__tests__\/|(^|\/)__fixtures__\/|(^|\/)__snapshots__\/|\.snap$|(^|\/)tests\/setup\/|(^|\/)jest\.config\.js$)/;
// インラインのスクリプトの中に現れる守る対象のパス
const PROTECTED_IN_TEXT = /\.test\.tsx?\b|__tests__\/|__fixtures__\/|__snapshots__\/|\.snap\b|tests\/setup\/|jest\.config\.js/;
const WRITE_IN_SCRIPT = /writeFile|appendFile|createWriteStream|rmSync|unlink|rename|copyFile|truncate|\bopen\([^)]*['"][wax+]|write_text|write_bytes|os\.remove|shutil\.|>>?\s*['"]?[\w./-]+/;

// 守るのはプロジェクトの中のファイルだけ。相対パスはコマンドの作業ディレクトリから読む
let PROJECT = process.cwd();
let CWD = process.cwd();
// export GIT_WORK_TREE=... など、あとの git すべてに効く作業ツリーの選び方がコマンドにあるか
let EXPORTS_SELECTOR = false;
// コマンドのどこかに、引用符の外の変数やコマンド置換があるか(値の空白で語が分かれうる)
let UNQUOTED_EXPANSION = true;
const isProtected = (p) => {
  // 展開できない変数やコマンド置換が残るパスは、どこを指すかわからないので守る対象とみなす。
  // ただし、その前までがプロジェクトの外を指す絶対パスなら通す(/tmp/.../out-$name.csv など)
  if (/[$`]/.test(String(p))) return !literalPrefixOutsideProject(String(p));
  // 同じコマンドの中の cd の行き先がわからないときは、相対パスを守る対象とみなす(止める側に倒す)
  if (CWD == null) return !path.isAbsolute(String(p)) || isProtectedAbs(String(p));
  return isProtectedAbs(path.resolve(CWD, String(p)));
};
// シンボリックリンクをたどった実際の行き先。まだないファイルは、ある親までたどって残りをつなぐ
const realTarget = (abs) => {
  try {
    return realpathSync(abs);
  } catch {
    const parent = path.dirname(abs);
    return parent === abs ? abs : path.join(realTarget(parent), path.basename(abs));
  }
};
const relProtected = (root, abs) => {
  const rel = path.relative(root, abs).split(path.sep).join('/');
  return !(rel.startsWith('..') || path.isAbsolute(rel)) && PROTECTED.test(rel);
};
/**
 * 変数やコマンド置換を含むパスについて、最初の $ や ` より前(展開しなくてもわかる部分)が、
 * プロジェクトの外のディレクトリを指し、変数がどんな値でも(.. を除いて)プロジェクトに入れないか。
 * - コマンドのどこにも、引用符の外の変数やコマンド置換がないこと(値の空白で語が分かれるため)
 * - 展開が $NAME、${NAME}、コマンド置換だけであること("$@" などは引用符の中でも複数の語になる)
 * - 前の部分が絶対パスで、.. も、グロブや波かっこなど実行時に展開される記号も含まないこと
 * - その部分のディレクトリを realpath で解決した先が、プロジェクトの中でも、プロジェクトを含む親でもないこと。
 *   まだないディレクトリは、あるところまでさかのぼって解決する。行き先のないリンクがあれば止める
 * - そのディレクトリの下に、シンボリックリンクが1つもないこと。変数がリンクを選べば、.. を使わなくても
 *   どこへでも行けるため。リンクの行き先は調べない(行き先の解決を自前で正しくやるのは難しい)。
 *   調べきれないほど多い、深い、読めないときも止める
 * 変数の中身に .. が入ればプロジェクトの中に戻れるが、それはわざと回避するときだけなので許す
 */
function literalPrefixOutsideProject(p) {
  if (UNQUOTED_EXPANSION) return false;
  const rest = p.replace(/\$\{[A-Za-z_][A-Za-z0-9_]*\}|\$[A-Za-z_][A-Za-z0-9_]*|\$\(\.\.\.\)/g, '');
  if (/[$`]/.test(rest)) return false;
  const prefix = p.slice(0, p.search(/[$`]/));
  if (!path.isAbsolute(prefix) || prefix.split('/').includes('..')) return false;
  if (/[*?[\]{}\\'"~]/.test(prefix)) return false;
  // 「/tmp/out-$x」なら /tmp、「/tmp/dir/$x」なら /tmp/dir。末尾の語の途中で切れていれば、その語は含めない
  const dir = prefix.endsWith('/') ? path.resolve(prefix) : path.dirname(path.resolve(prefix));
  const real = realDir(dir);
  if (real == null) return false;
  const related = (a, b) => {
    const rel = path.relative(a, b);
    return rel === '' || !(rel.startsWith('..') || path.isAbsolute(rel));
  };
  const roots = [PROJECT];
  try {
    roots.push(realpathSync(PROJECT));
  } catch {
    // プロジェクトが読めなければ、書いたパスだけで見る
  }
  if (roots.some((root) => related(root, real) || related(real, root))) return false;
  return !hasAnyLink(real);
}

/**
 * ディレクトリを realpath で解決する。まだないときは、ある親までさかのぼって解決し、残りをつなぐ。
 * 途中に行き先のないリンクがある、読めないときは null
 */
function realDir(dir) {
  let existing = dir;
  const missing = [];
  for (;;) {
    try {
      lstatSync(existing);
      break;
    } catch (e) {
      if (e?.code !== 'ENOENT' || path.dirname(existing) === existing) return null;
      missing.unshift(path.basename(existing));
      existing = path.dirname(existing);
    }
  }
  try {
    return path.join(realpathSync(existing), ...missing);
  } catch {
    return null;
  }
}

const LINK_SCAN_MAX_ENTRIES = 5000;
const LINK_SCAN_MAX_DEPTH = 8;

/** dir の下にシンボリックリンクがあるか。項目が多すぎる、深すぎる、読めないときは、確かめられないので true */
function hasAnyLink(dir) {
  let seen = 0;
  const walk = (d, depth) => {
    if (depth > LINK_SCAN_MAX_DEPTH) return true;
    let entries;
    try {
      entries = readdirSync(d, { withFileTypes: true });
    } catch (e) {
      // まだないディレクトリには、リンクもない
      return e?.code !== 'ENOENT';
    }
    for (const e of entries) {
      if (++seen > LINK_SCAN_MAX_ENTRIES) return true;
      if (e.isSymbolicLink()) return true;
      if (e.isDirectory() && walk(path.join(d, e.name), depth + 1)) return true;
    }
    return false;
  };
  return walk(dir, 0);
}

// 書いた名前と、シンボリックリンクをたどった行き先(親のディレクトリのリンクも)の両方で見る
const isProtectedAbs = (abs) => {
  if (relProtected(PROJECT, abs)) return true;
  const real = realTarget(abs);
  return real !== abs && (relProtected(PROJECT, real) || relProtected(realTarget(PROJECT), real));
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
/** 書く先が守るファイルか。グロブは展開して見る(sed -i ... src/lib/*.test.ts を止めるため) */
function matchesProtected(arg, cwd) {
  if (isProtected(arg)) return true;
  if (!/[*?[]/.test(arg)) return false;
  try {
    return globSync(arg, { cwd }).some(isProtected);
  } catch {
    return true;
  }
}

/**
 * パッチ(ファイルと標準入力)が守るファイルを変えるか。中身を読めないとき(パイプで渡すなど)は true。
 * -p で外す階層や --directory がわからなくても止められるよう、パスのどの末尾も守る対象と照らす
 */
function patchTouchesProtected(files, stdin, cwd, args) {
  const texts = [];
  for (const f of files) {
    try {
      texts.push(readFileSync(path.resolve(cwd, f), 'utf8'));
    } catch {
      return true;
    }
  }
  if (stdin != null) texts.push(stdin);
  if (texts.length === 0) return true;
  const dirArg = args.find((a) => a.startsWith('--directory='))?.slice('--directory='.length);
  for (const text of texts) {
    const paths = [...text.matchAll(/^(?:\+\+\+|---|diff --git|rename (?:from|to)|copy (?:from|to)) (.+)$/gm)].flatMap((m) => m[1].split(/\s+/));
    for (const raw of paths) {
      if (raw === '/dev/null') continue;
      const parts = raw.replace(/^"|"$/g, '').split('/');
      for (let k = 0; k < parts.length; k++) {
        const p = parts.slice(k).join('/');
        if (PROTECTED.test(p) || isProtected(p) || (dirArg && isProtected(path.join(dirArg, p)))) return true;
      }
    }
  }
  return false;
}

/** git を読み取りだけで呼ぶ。失敗したら null */
function gitOut(cwd, args) {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
}

/** git の出力(1行に1パス、リポジトリのルートから)に守るファイルがあるか。git が失敗したら true */
function listsProtected(cwd, args) {
  const out = gitOut(cwd, args);
  if (out == null) return true;
  const top = gitOut(cwd, ['rev-parse', '--show-toplevel'])?.trim();
  if (!top) return true;
  return out.split('\n').filter(Boolean).some((f) => isProtectedAbs(path.resolve(top, f)));
}

// cherry-pick と revert の、値を取るオプション(-m 1 の 1 はコミットではない)
const PICK_VALUE_FLAGS = new Set(['-m', '--mainline', '-X', '--strategy-option', '--strategy', '--cleanup', '-S', '--gpg-sign']);

/**
 * cherry-pick や revert で当てるコミットのどれかが、守るファイルを変えるか。
 * 範囲(A..B)は1つずつのコミットに分けて見る(範囲の差し引きでは、途中で変えて戻したものが見えない)。読めなければ true
 */
function commitsTouchProtected(cwd, args) {
  const refs = [];
  for (let i = 0; i < args.length; i++) {
    if (PICK_VALUE_FLAGS.has(args[i])) {
      i++;
      continue;
    }
    if (!args[i].startsWith('-')) refs.push(args[i]);
  }
  if (!refs.length) return true;
  // --no-walk: 範囲でない指定は、そのコミットだけ(祖先をたどらない)
  const list = gitOut(cwd, ['rev-list', '--no-walk', ...refs, '--']);
  if (list == null) return true;
  const commits = list.split('\n').filter(Boolean);
  if (!commits.length) return false;
  return commits.some((c) => listsProtected(cwd, ['diff-tree', '--no-commit-id', '--name-only', '-r', '-m', c]));
}

/** PR でだけ変わる共有のブランチ。直接の push は git-guard.mjs が止めるので、ここにあるテストはレビューと CI を通っている */
const SHARED_BRANCHES = ['develop', 'main'];

/**
 * ref が、GitHub 上の develop か main の今のコミットそのものか。
 * 名前だけでなく、git ls-remote でリモートのコミットと一致することを確かめる(ローカルで origin/develop を
 * 書き換えたり、同じ名前のローカルブランチを作ったりしても通らないように)。確かめられなければ false
 */
function isSharedRemoteRef(cwd, ref) {
  const m = ref.match(/^(?:refs\/remotes\/)?origin\/(.+)$/);
  if (!m || !SHARED_BRANCHES.includes(m[1])) return false;
  const local = gitOut(cwd, ['rev-parse', '--verify', '--quiet', `refs/remotes/origin/${m[1]}^{commit}`])?.trim();
  if (!local) return false;
  // 同じ名前のローカルのブランチやタグがあると、ref はそちらを指すことがある。指す先が同じかも確かめる
  const resolved = gitOut(cwd, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`])?.trim();
  if (resolved !== local) return false;
  let remote;
  try {
    remote = execFileSync('git', ['ls-remote', 'origin', `refs/heads/${m[1]}`], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 15000,
    });
  } catch {
    return false;
  }
  return remote.split(/\s+/)[0] === local;
}

/** merge や rebase で取り込む先(refs)の変更に、守るファイルがあるか。HEAD...ref は分かれた点から ref までの差 */
function incomingProtected(cwd, refs) {
  return refs.some((r) => listsProtected(cwd, ['diff', '--name-only', `HEAD...${r}`, '--']));
}

/**
 * 作業ツリーを書き換える git の操作(reset --hard、revert、rebase、stash、clean、checkout -f など)が、
 * 守るファイルを変えるか。変えるかどうか読めないものは止める
 */
function gitRewritesProtected(sub, args, cwd) {
  const has = (...names) => args.some((a) => names.includes(a));
  const shortFlag = (ch) => args.some((a) => /^-[A-Za-z]+$/.test(a) && a.includes(ch));
  const pos = positionals(args);
  // 作業中の変更(コミット済みとの差)にテストファイルがあるか
  const dirtyProtected = () => listsProtected(cwd, ['diff', '--name-only', 'HEAD']);
  if (sub === 'reset') {
    if (!has('--hard', '--merge', '--keep')) return false;
    const ref = pos[0] ?? 'HEAD';
    // 作業ツリーと行き先の差にテストファイルがあれば、reset で書き換わる
    return listsProtected(cwd, ['diff', '--name-only', ref, '--']);
  }
  if (sub === 'revert' || sub === 'cherry-pick') {
    if (has('--continue', '--abort', '--skip', '--quit')) return false;
    // --no-commit でも作業ツリーは書き換わるので、同じように見る
    return commitsTouchProtected(cwd, args);
  }
  if (sub === 'rebase') {
    if (has('--continue', '--abort', '--skip', '--quit', '--show-current-patch')) return false;
    // コミットを落とす、書き換える形と、途中でコマンドを実行する形は、何が変わるか読めない
    if (has('--onto', '--root', '--interactive', '--exec', '--edit-todo') || shortFlag('i') || shortFlag('x') || args.some((a) => a.startsWith('--onto=') || a.startsWith('--exec='))) return true;
    // 上流の変更が作業ツリーに入る。分かれた点から上流までの差にテストファイルがあれば止める
    return incomingProtected(cwd, [pos[0] ?? '@{upstream}']);
  }
  // pull は取り込む前に fetch するので、取り込む変更をここでは確かめられない。fetch と merge に分けてもらう
  if (sub === 'pull') return true;
  if (sub === 'merge') {
    if (has('--continue', '--abort', '--quit')) return false;
    // --ff-only や --no-commit でも作業ツリーは書き換わる。取り込む先ごとに、分かれた点からの差を見る
    const refs = [];
    for (let i = 0; i < args.length; i++) {
      if (['-m', '-F', '--file', '-s', '--strategy', '-X', '--strategy-option', '--into-name', '-S', '--gpg-sign'].includes(args[i])) {
        i++;
        continue;
      }
      if (!args[i].startsWith('-')) refs.push(args[i]);
    }
    // develop と main(origin/develop、origin/main)を取り込むのは、競合の解消などでふつうに起きる。
    // そこにあるテストは PR を通ったもので、このセッションで書き換えたものではないので通す。
    // 取り込んだあとにテストファイルの競合を直すのは、Edit のフック(guard-tests.sh)とこのフックが止める
    const targets = (refs.length ? refs : ['@{upstream}']).filter((r) => !isSharedRemoteRef(cwd, r));
    return targets.length > 0 && incomingProtected(cwd, targets);
  }
  if (sub === 'stash') {
    const action = pos[0] ?? 'push';
    if (['list', 'show', 'create', 'store'].includes(action)) return false;
    if (['pop', 'apply'].includes(action)) return listsProtected(cwd, ['stash', 'show', '--name-only', '--include-untracked', pos[1] ?? 'stash@{0}']);
    // stash branch <名前> [<stash>] も、しまった変更を作業ツリーに戻す
    if (action === 'branch') return listsProtected(cwd, ['stash', 'show', '--name-only', '--include-untracked', pos[2] ?? 'stash@{0}']);
    if (['drop', 'clear'].includes(action)) return false;
    // push、save: テストファイルの変更をしまうと、作業ツリーから消える
    const untracked = has('-u', '--include-untracked', '-a', '--all') && listsProtected(cwd, ['ls-files', '--others', '--exclude-standard', '--full-name']);
    return dirtyProtected() || untracked;
  }
  if (sub === 'clean') {
    if (!shortFlag('f') && !has('--force')) return false;
    // -n(--dry-run)は一覧を出すだけで消さない。打ち消し(--no-dry-run)は後に書いたものが効く
    let dryRun = false;
    for (const a of args) {
      if (a === '--dry-run' || (/^-[A-Za-z]+$/.test(a) && a.includes('n'))) dryRun = true;
      else if (a === '--no-dry-run') dryRun = false;
    }
    if (dryRun) return false;
    // 同じ引数で、消さずに一覧だけ出す。フックの中で消さないよう、消す・打ち消す・対話のオプションを除き、
    // -n をオプションの最後(-- の前)に置いて必ず効かせる
    const dry = args
      .filter((a) => !['--force', '--dry-run', '--no-dry-run', '--interactive'].includes(a))
      .map((a) => (/^-[A-Za-z]+$/.test(a) ? a.replace(/[fni]/g, '') : a))
      .filter((a) => a !== '-');
    const dd = dry.indexOf('--');
    const preview = dd === -1 ? [...dry, '-n'] : [...dry.slice(0, dd), '-n', ...dry.slice(dd)];
    const out = gitOut(cwd, ['clean', ...preview]);
    if (out == null) return true;
    return out.split('\n').some((l) => {
      const m = l.match(/^Would remove (.+)$/);
      return m && touchesProtected(m[1], cwd);
    });
  }
  if (sub === 'checkout' || sub === 'switch') {
    // -f や --discard-changes は、作業中の変更を捨てる
    if (has('-f', '--force', '--discard-changes')) return dirtyProtected();
    return false;
  }
  if (['filter-branch', 'filter-repo'].includes(sub)) return true;
  return false;
}

const CHECKOUT_VALUE_FLAGS = new Set(['-b', '-B', '--orphan', '--pathspec-from-file', '--conflict', '-s', '--source']);
const valuePositionals = (args) => {
  const out = [];
  for (let i = 0; i < args.length; i++) {
    if (CHECKOUT_VALUE_FLAGS.has(args[i])) {
      i++;
      continue;
    }
    if (!args[i].startsWith('-')) out.push(args[i]);
  }
  return out;
};
const isCommit = (cwd, ref) => gitOut(cwd, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]) != null;

/**
 * git checkout / restore が作業ツリーに書き戻すもの。{ source(なければインデックス), paths }。
 * 作業ツリーを書かない形(ブランチの切り替え、restore --staged だけ)は null
 */
function restoreTarget(sub, args, pfPaths, cwd) {
  const has = (...n) => args.some((a) => n.includes(a));
  const dd = args.indexOf('--');
  if (sub === 'restore') {
    if (has('--staged', '-S') && !has('--worktree', '-W')) return null;
    const si = args.findIndex((a) => a === '-s' || a === '--source');
    const sEq = args.find((a) => a.startsWith('--source=') || /^-s./.test(a));
    const source = si !== -1 ? args[si + 1] : sEq ? sEq.replace(/^--source=|^-s/, '') : null;
    const paths = [...(dd === -1 ? valuePositionals(args) : args.slice(dd + 1)), ...pfPaths];
    return paths.length ? { source, paths } : null;
  }
  if (has('-b', '-B', '--orphan')) return null;
  if (dd !== -1) {
    const before = valuePositionals(args.slice(0, dd));
    return { source: before[0] ?? null, paths: [...args.slice(dd + 1), ...pfPaths] };
  }
  const pos = valuePositionals(args);
  if (pos.length && isCommit(cwd, pos[0])) {
    const paths = [...pos.slice(1), ...pfPaths];
    return paths.length ? { source: pos[0], paths } : null; // ref だけならブランチの切り替え
  }
  const paths = [...pos, ...pfPaths];
  return paths.length ? { source: null, paths } : null;
}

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

/**
 * cp -R や rsync、mv で、コピー先(と、ディレクトリならその中の各ファイルの行き先)に守るファイルがあるか。
 * 例: cp -R /tmp/backup/exclusion src/lib/ は src/lib/exclusion/apply.test.ts を上書きする
 */
function copyTouchesProtected(cmd, sources, dest, cwd, forceIntoDir) {
  if (isProtected(dest)) return true;
  if (CWD == null && !path.isAbsolute(dest)) return true;
  const destAbs = path.resolve(cwd, dest);
  let srcs = [];
  for (const s of sources) {
    if (/[*?[]/.test(s)) {
      try {
        srcs.push(...globSync(s, { cwd }).map((x) => ({ arg: x, abs: path.resolve(cwd, x) })));
      } catch {
        return true;
      }
    } else {
      srcs.push({ arg: s, abs: path.resolve(cwd, s) });
    }
  }
  const intoDir = forceIntoDir || dest.endsWith('/') || isDir(destAbs) || srcs.length > 1;
  for (const { arg, abs } of srcs) {
    // rsync の src/ は中身だけを写す
    const contentsOnly = cmd === 'rsync' && arg.endsWith('/');
    const root = intoDir && !contentsOnly ? path.join(destAbs, path.basename(abs)) : destAbs;
    if (isProtectedAbs(root)) return true;
    if (isDir(abs) && mappedContainsProtected(abs, root)) return true;
  }
  return false;
}

function mappedContainsProtected(srcDir, destRoot, depth = 0) {
  if (depth > 12) return false;
  let entries;
  try {
    entries = readdirSync(srcDir, { withFileTypes: true });
  } catch {
    return false;
  }
  for (const e of entries) {
    if (e.name === 'node_modules' || e.name === '.git') continue;
    const to = path.join(destRoot, e.name);
    if (isProtectedAbs(to)) return true;
    if (e.isDirectory() && mappedContainsProtected(path.join(srcDir, e.name), to, depth + 1)) return true;
  }
  return false;
}

const positionals = (args) => args.filter((a) => !a.startsWith('-'));

function checkSegment(seg, cwd) {
  if (seg.opaqueShell) deny('パイプや < file でシェルに渡すコマンドの中身を確かめられない。bash -c か、引用符で囲んだヒアドキュメントで渡す');
  for (const r of seg.redirects) if (matchesProtected(r, cwd)) deny(`リダイレクトで ${r} に書く`);

  const g = gitArgs(seg.tokens);
  // xargs は標準入力から引数を足すので、書き込むコマンドに渡るパスを確かめられない
  const xargs = hasXargs(seg.tokens);
  if (xargs && g && ['rm', 'mv', 'checkout', 'restore', 'apply', 'am', 'reset', 'clean', 'stash', 'revert', 'cherry-pick', 'rebase'].includes(g.sub)) {
    deny(`xargs で git ${g.sub} に渡すパスを確かめられない`);
  }
  if (g && (g.selector || EXPORTS_SELECTOR) && g.sub && !GIT_READ_ONLY.has(g.sub)) {
    deny(`--git-dir、--work-tree、GIT_DIR などで選んだ作業ツリーへの git ${g.sub}。どのファイルが変わるか確かめられない`);
  }
  if (g) {
    // git -C <dir> のパスは、その場所から読む
    // 作業ディレクトリがわからないときの相対の -C は、わからないまま(相対パスを守る側に倒す)
    if (g.dir && (CWD != null || path.isAbsolute(g.dir))) {
      cwd = path.resolve(cwd, g.dir);
      CWD = cwd;
    }
    const args = g.args;
    const dd = args.indexOf('--');
    const paths = dd === -1 ? positionals(args.filter((a, k) => args[k - 1] !== '--pathspec-from-file')) : args.slice(dd + 1);
    // --pathspec-from-file のパスも読む(- は標準入力)。読めなければ守るファイルを含むとみなす
    const pfPaths = [];
    const pfIdx = args.findIndex((a) => a === '--pathspec-from-file' || a.startsWith('--pathspec-from-file='));
    if (pfIdx !== -1) {
      const pf = args[pfIdx].includes('=') ? args[pfIdx].slice(args[pfIdx].indexOf('=') + 1) : args[pfIdx + 1];
      let text = null;
      if (pf === '-') {
        text = seg.stdin ?? null;
        if (text == null && seg.inputs?.length) {
          try {
            text = readFileSync(path.resolve(cwd, seg.inputs[seg.inputs.length - 1]), 'utf8');
          } catch {
            text = null;
          }
        }
      } else if (pf) {
        try {
          text = readFileSync(path.resolve(cwd, pf), 'utf8');
        } catch {
          text = null;
        }
      }
      if (text == null) {
        if (['rm', 'mv', 'checkout', 'restore'].includes(g.sub)) deny(`git ${g.sub} --pathspec-from-file のパスを読めない`);
      } else {
        pfPaths.push(...text.split(args.includes('--pathspec-file-nul') ? '\0' : /\r?\n/).filter(Boolean));
        paths.push(...pfPaths);
      }
    }
    if (['rm', 'mv'].includes(g.sub)) {
      if (paths.some((p) => touchesProtected(p, cwd))) deny(`git ${g.sub}`);
      // :(top)src や :/src などの pathspec は、git に当たるファイルを出させて確かめる
      const specs = paths.filter((p) => p.startsWith(':') || /[*?[]/.test(p));
      if (specs.length && listsProtected(cwd, ['ls-files', '--full-name', '--', ...specs])) deny(`git ${g.sub} の pathspec(${specs.join(' ')})がテストファイルに当たる`);
    }
    // restore --staged だけ(--worktree なし)はインデックスを戻すだけで、作業ツリーのテストは変わらない
    const indexOnly = g.sub === 'restore' && args.some((a) => a === '--staged' || a === '-S') && !args.some((a) => a === '--worktree' || a === '-W');
    if (['checkout', 'restore'].includes(g.sub) && !indexOnly) {
      if (paths.some(isProtected)) deny(`git ${g.sub} でテストファイルを差し替える`);
      // ディレクトリやグロブで取り出すとき、書き換わるファイルを git に出させて確かめる
      const target = restoreTarget(g.sub, args, pfPaths, cwd);
      if (target) {
        const diff = ['diff', '--name-only', ...(target.source ? [target.source] : []), '--', ...target.paths];
        if (listsProtected(cwd, diff)) deny(`git ${g.sub} でテストファイルを差し替える(ディレクトリやグロブの中のテスト)`);
      }
    }
    if (g.sub === 'pull') deny('git pull は取り込む変更を前もって確かめられない。git fetch のあと git merge で取り込む(merge は取り込むテストの変更を確かめる)');
    if (gitRewritesProtected(g.sub, args, cwd)) deny(`git ${g.sub} でテストファイルを書き換える`);
    if (g.sub === 'apply' || g.sub === 'am') {
      const files = positionals(args).filter((a) => a !== '-');
      if (args.includes('--continue') || args.includes('--abort') || args.includes('--skip') || args.includes('--quit')) return;
      // --check や --stat だけなら書き込まない(--apply を付けると書く)
      const readOnly = ['--check', '--stat', '--numstat', '--summary'].some((f) => args.includes(f)) && !args.includes('--apply');
      if (g.sub === 'apply' && readOnly) return;
      if (patchTouchesProtected([...files, ...(seg.inputs ?? [])], seg.stdin, cwd, args)) deny(`git ${g.sub} のパッチがテストファイルを変える(または中身を確かめられない)`);
    }
    return;
  }

  const t = stripPrefix(seg.tokens);
  if (!t.length) return;
  const cmd = path.basename(t[0]);
  const args = t.slice(1);
  const inPlace = IN_PLACE_COMMANDS.has(cmd) && args.some((a) => /^-[^-]*i/.test(a) || a.startsWith('--in-place'));
  if (xargs && (WRITING_COMMANDS.has(cmd) || SHELLS.has(cmd) || inPlace)) deny(`xargs で ${cmd} に渡すパスを確かめられない`);

  const writes = (p) => matchesProtected(p, cwd);
  if (['sed', 'perl', 'ruby'].includes(cmd) && args.some((a) => /^-[^-]*i/.test(a) || a.startsWith('--in-place')) && args.some(writes)) {
    deny(`${cmd} -i`);
  }
  if (['tee', 'truncate', 'touch', 'shred'].includes(cmd) && positionals(args).some(writes)) deny(cmd);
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
  if (['cp', 'install', 'ln', 'rsync', 'mv'].includes(cmd)) {
    const ti = args.findIndex((a) => a === '-t' || a === '--target-directory');
    const tEq = args.find((a) => a.startsWith('--target-directory='))?.split('=')[1];
    const target = tEq ?? (ti !== -1 ? args[ti + 1] : undefined);
    const p = positionals(args.filter((_, i) => ti === -1 || (i !== ti && i !== ti + 1)));
    const dest = target ?? p[p.length - 1];
    const sources = target ? p : p.slice(0, -1);
    if (dest && copyTouchesProtected(cmd, sources, dest, cwd, Boolean(target))) deny(cmd);
    // rsync --delete などは、送り先にだけあるファイルを消す。--remove-source-files は送り元を消す
    if (cmd === 'rsync') {
      if (dest && args.some((a) => /^--(del|delete)(-|=|$)/.test(a) || a === '--delete') && touchesProtected(dest, cwd)) deny('rsync --delete で送り先のテストを消す');
      if (args.includes('--remove-source-files') && sources.some((s) => touchesProtected(s, cwd))) deny('rsync --remove-source-files でテストを消す');
    }
  }
  if (cmd === 'dd' && args.some((a) => a.startsWith('of=') && writes(a.slice(3)))) deny('dd');
  // --dry-run はファイルを変えない
  if (cmd === 'patch' && !args.includes('--dry-run')) {
    if (args.some(writes)) deny('patch');
    // パッチの中身(-i のファイル、2つめの引数、ヒアドキュメント)を確かめる
    const ii = args.findIndex((a) => a === '-i' || a === '--input');
    const iEq = args.find((a) => a.startsWith('--input=') || /^-i./.test(a));
    const pos = positionals(args.filter((_, k) => ii === -1 || (k !== ii && k !== ii + 1)));
    const files = ii !== -1 ? [args[ii + 1]] : iEq ? [iEq.replace(/^--input=|^-i/, '')] : pos.slice(1, 2);
    if (patchTouchesProtected([...files, ...(seg.inputs ?? [])], seg.stdin, cwd, args)) deny('patch のパッチがテストファイルを変える(または中身を確かめられない)');
  }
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
  EXPORTS_SELECTOR = /(^|[\s;&|(])(export\s+)?GIT_(DIR|WORK_TREE|COMMON_DIR|INDEX_FILE)=/.test(String(j.tool_input?.command ?? ''));
  UNQUOTED_EXPANSION = hasUnquotedExpansion(j.tool_input?.command);
  for (const { seg, cwd: segCwd } of walkCommand(j.tool_input?.command, cwd)) {
    CWD = segCwd;
    checkSegment(seg, segCwd ?? project);
  }
  process.exit(0);
});
