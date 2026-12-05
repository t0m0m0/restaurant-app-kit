// フックが Bash のコマンドを読むための、小さなシェルの字句解析。
// 完全なシェルではない。引用符、バックスラッシュ、コマンドの区切り(; && || | & 改行)、リダイレクトを扱い、
// `bash -c '...'` や `sh -c` の中身、$( ) と ` ` のコマンド置換は入れ子のコマンドとして読む。
// if、then、do などの制御の語は外して、その後ろのコマンドを読む。読み違えたときは、止めすぎる側に倒れる使い方をする。

import { existsSync } from 'node:fs';
import path from 'node:path';

const SEPARATORS = new Set([';', '&&', '||', '|', '&', '\n']);

const OPEN = { tokens: [], redirects: [], marker: '(' };
const CLOSE = { tokens: [], redirects: [], marker: ')' };

/** s[i] が $( か ` のとき、閉じるところまでを読み、{ inner, end } を返す */
function readSubstitution(s, i) {
  if (s[i] === '`') {
    let j = i + 1;
    let inner = '';
    for (; j < s.length && s[j] !== '`'; j++) {
      if (s[j] === '\\' && j + 1 < s.length) {
        inner += s[j + 1];
        j++;
      } else {
        inner += s[j];
      }
    }
    return { inner, end: j };
  }
  // $( ... )。引用符の中の括弧は数えない
  let depth = 1;
  let j = i + 2;
  for (; j < s.length; j++) {
    const c = s[j];
    if (c === "'") {
      const e = s.indexOf("'", j + 1);
      j = e === -1 ? s.length : e;
    } else if (c === '"') {
      for (j++; j < s.length && s[j] !== '"'; j++) if (s[j] === '\\') j++;
    } else if (c === '\\') {
      j++;
    } else if (c === '(') {
      depth++;
    } else if (c === ')' && --depth === 0) {
      break;
    }
  }
  return { inner: s.slice(i + 2, j), end: j };
}

/**
 * ヒアドキュメントの本文を pos から読み飛ばし、本文の後ろの位置を返す。本文はコマンドとして読まない。
 * 区切りの語を引用符で囲まない形(<<EOF)は本文の $( ) と ` ` が実行されるので、その中身は segments に足す
 */
function skipHeredocs(s, pos, heredocs, segments) {
  for (const h of heredocs) {
    let body = '';
    while (pos < s.length) {
      const nl = s.indexOf('\n', pos);
      const line = s.slice(pos, nl === -1 ? s.length : nl);
      pos = nl === -1 ? s.length : nl + 1;
      if ((h.strip ? line.replace(/^\t+/, '') : line) === h.delim) break;
      body += (h.strip ? line.replace(/^\t+/, '') : line) + '\n';
    }
    // 本文はそのコマンドの標準入力。git apply や gh api --input - の中身を確かめるために残す
    const owner = segments.find((x) => x.tokens === h.tokens);
    // 引用符で囲まない形で $ や ` を含む本文は、展開した結果がわからないので stdin を付けない
    if (owner && !owner.stdinUnknown) {
      if (!h.quoted && /[$`]/.test(body)) {
        delete owner.stdin;
        owner.stdinUnknown = true;
      } else {
        owner.stdin = (owner.stdin ?? '') + body;
      }
    }
    if (h.quoted) continue;
    for (let k = 0; k < body.length; k++) {
      if (body[k] === '\\') {
        k++;
      } else if ((body[k] === '$' && body[k + 1] === '(') || body[k] === '`') {
        const { inner, end } = readSubstitution(body, k);
        segments.push(OPEN, ...parseCommand(inner), CLOSE);
        k = end;
      }
    }
  }
  return pos;
}

/**
 * コマンド文字列を、区切りごとの { tokens, redirects, sep, stdin } の列にする。sep はその部分のあとの区切り(&&、|| など)。
 * stdin はヒアドキュメントとヒアストリングで渡す中身、inputs は < で渡すファイル(パイプの標準入力は読めないので入らない)。
 * サブシェルの始まりと終わりには marker の部分を入れる
 */
// parseCommand が、引用符の外の変数やコマンド置換を見たか。hasUnquotedExpansion で使う
let sawUnquotedExpansion = false;

/**
 * コマンドのどこかに、引用符で囲まれていない変数($x、${x})やコマンド置換($(...)、`...`)があるか。
 * 引用符の外の展開は、値の空白で複数の語に分かれる(1つ目の語しか見ていない判定をすり抜ける)
 */
export function hasUnquotedExpansion(command) {
  sawUnquotedExpansion = false;
  parseCommand(command);
  return sawUnquotedExpansion;
}

export function parseCommand(command) {
  const segments = [];
  let tokens = [];
  let redirects = [];
  let cur = '';
  let has = false;
  let pendingRedirect = false;
  let pendingHereString = false;
  let hereString = null;
  let pendingInput = false;
  let inputs = [];
  // コマンド置換の中身。置換を含むコマンドより先に実行されるので、その前に並べる
  let pre = [];
  // 読み終えていないヒアドキュメント。次の改行のあとが本文
  let heredocs = [];
  // placeholder: 置換のあとに残る語。コマンド置換は結果がわからないので展開できない値、
  // プロセス置換(<(...)、>(...))はパイプのファイル(/dev/fd/N)
  const substitute = (s, i, placeholder = '$(...)') => {
    const { inner, end } = readSubstitution(s, i);
    pre.push(OPEN, ...parseCommand(inner), CLOSE);
    cur += placeholder;
    has = true;
    return end;
  };

  const pushToken = () => {
    if (!has) return;
    if (pendingRedirect) {
      // >&2 や >&- はファイル記述子の複製と閉じること。>&file はファイルへの書き込み
      if (!(pendingRedirect === 'dup' && /^(\d+|-)$/.test(cur))) redirects.push(cur);
      pendingRedirect = false;
    } else if (pendingInput) {
      inputs.push(cur);
      pendingInput = false;
    } else if (pendingHereString) {
      // 変数やコマンド置換を含むと中身がわからない。stdin は付けず、読めない標準入力として扱わせる
      hereString = /[$`]/.test(cur) || hereString === false ? false : (hereString ?? '') + cur + '\n';
      pendingHereString = false;
    } else {
      tokens.push(cur);
    }
    cur = '';
    has = false;
  };
  const endSegment = (sep = null) => {
    pushToken();
    segments.push(...pre);
    pre = [];
    if (tokens.length || redirects.length) {
      segments.push({ tokens, redirects, sep, ...(typeof hereString === 'string' ? { stdin: hereString } : hereString === false ? { stdinUnknown: true } : {}), ...(inputs.length ? { inputs } : {}) });
    }
    tokens = [];
    redirects = [];
    hereString = null;
    inputs = [];
  };

  const s = String(command ?? '');
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    // 引用符の中身とエスケープした文字は下の分岐でまとめて読むので、ここに来るのは引用符の外の文字だけ
    if (c === '`' || (c === '$' && /[A-Za-z_{(0-9@*#?!$-]/.test(s[i + 1] ?? ''))) sawUnquotedExpansion = true;
    // サブシェル ( ... ) の始まりと終わり。cd の効く範囲を追うために印を残す。$( ) は文字として扱う
    if (c === '(' && !has) {
      endSegment();
      segments.push({ tokens: [], redirects: [], marker: '(' });
      depth++;
      continue;
    }
    if (c === ')' && depth > 0) {
      endSegment();
      segments.push({ tokens: [], redirects: [], marker: ')' });
      depth--;
      continue;
    }
    // case の「パターン)」の閉じ括弧。後ろは別のコマンドとして読む
    if (c === ')') {
      endSegment(';');
      continue;
    }
    if ((c === '$' && s[i + 1] === '(') || c === '`') {
      i = substitute(s, i);
      continue;
    }
    if (c === "'") {
      const end = s.indexOf("'", i + 1);
      cur += end === -1 ? s.slice(i + 1) : s.slice(i + 1, end);
      has = true;
      i = end === -1 ? s.length : end;
      continue;
    }
    if (c === '"') {
      let j = i + 1;
      for (; j < s.length && s[j] !== '"'; j++) {
        if (s[j] === '\\' && j + 1 < s.length) {
          cur += s[j + 1];
          j++;
        } else if ((s[j] === '$' && s[j + 1] === '(') || s[j] === '`') {
          j = substitute(s, j);
        } else {
          cur += s[j];
        }
      }
      has = true;
      i = j;
      continue;
    }
    if (c === '\\' && i + 1 < s.length) {
      if (s[i + 1] !== '\n') {
        cur += s[i + 1];
        has = true;
      }
      i++;
      continue;
    }
    if (c === '#' && !has) {
      // コメントは行末まで読み飛ばす
      while (i + 1 < s.length && s[i + 1] !== '\n') i++;
      continue;
    }
    const two = s.slice(i, i + 2);
    if (two === '&&' || two === '||') {
      endSegment(two);
      i++;
      continue;
    }
    if (SEPARATORS.has(c)) {
      // 2>&1 や &> の & は区切りではない
      if (c === '&' && (s[i - 1] === '>' || s[i + 1] === '>')) {
        cur += c;
        has = true;
        continue;
      }
      endSegment(c === '\n' ? ';' : c);
      if (c === '\n' && heredocs.length) i = skipHeredocs(s, i + 1, heredocs, segments) - 1;
      if (c === '\n') heredocs = [];
      continue;
    }
    // プロセス置換 <(cmd) と >(cmd)。中のコマンドは別に実行されるので、入れ子のコマンドとして読む
    if ((c === '<' || c === '>') && s[i + 1] === '(') {
      i = substitute(s, i, '/dev/fd/63');
      continue;
    }
    if (c === '>' || c === '<') {
      // 数字だけのトークン(2> の 2)はリダイレクトの一部
      if (has && /^\d+$/.test(cur)) {
        cur = '';
        has = false;
      } else {
        pushToken();
      }
      if (c === '<') {
        // <<< word(ヒアストリング)と < file は読み込みなので、書き込み先としては数えない
        if (s[i + 1] === '<' && s[i + 2] === '<') {
          i += 2;
          pendingHereString = true;
          continue;
        }
        if (s[i + 1] === '<') {
          // <<EOF、<<-EOF、<<'EOF'。区切りの語を読み、本文は次の改行のあとで読み飛ばす
          i++;
          const strip = s[i + 1] === '-';
          if (strip) i++;
          let j = i + 1;
          while (s[j] === ' ' || s[j] === '\t') j++;
          let delim = '';
          let quoted = false;
          while (j < s.length && !/[\s;&|<>()]/.test(s[j])) {
            if (s[j] === "'" || s[j] === '"') {
              quoted = true;
              const e = s.indexOf(s[j], j + 1);
              delim += s.slice(j + 1, e === -1 ? s.length : e);
              j = e === -1 ? s.length : e + 1;
            } else if (s[j] === '\\') {
              quoted = true;
              delim += s[j + 1] ?? '';
              j += 2;
            } else {
              delim += s[j++];
            }
          }
          heredocs.push({ delim, quoted, strip, tokens });
          i = j - 1;
          continue;
        }
        // < file。ファイルは標準入力として inputs に入れる
        pendingInput = true;
        continue;
      }
      while (s[i + 1] === '>' || s[i + 1] === '|') i++;
      if (s[i + 1] === '&') {
        // >&2 のようなファイル記述子への複製は書き込み先ではない。>&file は書き込み先(pushToken で分ける)
        i++;
        pendingRedirect = 'dup';
        continue;
      }
      pendingRedirect = true;
      continue;
    }
    if (c === ' ' || c === '\t') {
      pushToken();
      continue;
    }
    cur += c;
    has = true;
  }
  endSegment();

  // bash -c '...' などの中身も読む
  const out = [];
  let prev = null;
  for (const seg of segments) {
    out.push(seg);
    const before = prev;
    prev = seg;
    if (seg.marker) continue;
    const { tokens: t, chdir } = stripPrefixInfo(seg.tokens);
    // env -C dir bash -c '...' の子のシェルは dir で始まる。印に移る先を持たせる
    const open = chdir != null ? { ...OPEN, chdir } : OPEN;
    if (/^(ba|z|da|k)?sh$/.test(base(t[0]))) {
      const inner = shellCommandString(t.slice(1));
      // 子のシェルの cd は親に残らないので、サブシェルと同じ印で囲む
      if (inner != null) out.push(open, ...parseCommand(inner), CLOSE);
      // bash <<'EOF' ... EOF のように標準入力でコマンドを渡す形。ヒアドキュメントやヒアストリングの中身を読む。
      // パイプや < file、展開を含むヒアドキュメントで渡すものは中身がわからないので、使う側が止める
      else if (shellReadsStdin(t.slice(1))) {
        if (typeof seg.stdin === 'string') out.push(open, ...parseCommand(seg.stdin), CLOSE);
        else if (seg.stdinUnknown || seg.inputs || before?.sep === '|' || before?.marker === ')') seg.opaqueShell = true;
      }
    }
    if (t[0] === 'eval' && t.length > 1) out.push(...parseCommand(t.slice(1).join(' ')));
    // find ... -exec cmd {} ; も、cmd を入れ子のコマンドとして読む
    if (base(t[0] ?? '') === 'find') {
      for (let k = 1; k < t.length; k++) {
        if (!['-exec', '-execdir', '-ok', '-okdir'].includes(t[k])) continue;
        const end = t.findIndex((x, m) => m > k && (x === ';' || x === '+'));
        const inner = t.slice(k + 1, end === -1 ? t.length : end);
        if (inner.length) out.push(open, { tokens: inner, redirects: [], sep: null, viaFind: true }, CLOSE);
        k = end === -1 ? t.length : end;
      }
    }
  }
  return out;
}

const base = (p) => String(p).split('/').pop();

/**
 * sh、bash などの引数から -c のコマンド文字列を取り出す。-lc や -ec のようにまとめた短いオプションも読む。
 * -c がなければ null(スクリプトのファイルを実行する形)
 */
/**
 * シェルが標準入力からコマンドを読むか(bash、bash -s、bash -e <<EOF など)。
 * -c やスクリプトのファイルを渡す形(bash script.sh)は読まない
 */
export function shellReadsStdin(args) {
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-o' || a === '+o' || a === '-O' || a === '+O' || a === '--rcfile' || a === '--init-file') {
      i++;
      continue;
    }
    if (/^[-+][A-Za-z]+$/.test(a)) {
      if (a.startsWith('-') && a.includes('c')) return false;
      if (a.startsWith('-') && a.includes('s')) return true;
      continue;
    }
    if (a === '--') return i + 1 >= args.length;
    if (a.startsWith('--')) continue;
    return false;
  }
  return true;
}

export function shellCommandString(args) {
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') return null;
    if (a === '-o' || a === '+o' || a === '-O' || a === '+O' || a === '--rcfile' || a === '--init-file') {
      i++;
      continue;
    }
    if (/^-[A-Za-z]+$/.test(a)) {
      if (a.includes('c')) return args[i + 1] ?? null;
      continue;
    }
    if (a.startsWith('-')) continue; // --login、--norc などの長いオプション
    return null;
  }
  return null;
}

// 後ろのコマンドを実行する前置きのコマンド。values は値を取るオプション(--x=y の形は1語なので要らない)、
// positional はコマンドの前に来る位置引数の数
const WRAPPERS = Object.fromEntries(
  [
    ['env', ['-u', '--unset', '-C', '--chdir'], 0, ['-C', '--chdir']],
    ['command', []],
    ['builtin', []],
    ['exec', ['-a']],
    ['nohup', []],
    ['time', ['-f', '--format', '-o', '--output']],
    ['sudo', ['-u', '--user', '-g', '--group', '-h', '--host', '-p', '--prompt', '-C', '--close-from', '-D', '--chdir', '-r', '--role', '-t', '--type', '-U', '--other-user', '-T', '--command-timeout'], 0, ['-D', '--chdir']],
    ['doas', ['-u', '-C']],
    ['nice', ['-n', '--adjustment']],
    ['ionice', ['-c', '--class', '-n', '--classdata', '-p', '--pid']],
    ['xargs', ['-I', '-n', '--max-args', '-P', '--max-procs', '-L', '--max-lines', '-s', '--max-chars', '-d', '--delimiter', '-E', '-a', '--arg-file', '--process-slot-var']],
    ['timeout', ['-s', '--signal', '-k', '--kill-after'], 1],
    ['stdbuf', ['-i', '--input', '-o', '--output', '-e', '--error']],
    ['setsid', []],
    ['unbuffer', []],
    ['chronic', []],
    ['flock', ['-w', '--timeout', '-E', '--conflict-exit-code'], 1],
  ].map(([name, values, positional = 0, chdir = []]) => [name, { name, values, positional, chdir }]),
);

// コマンドの前に来る制御の語。外して後ろのコマンドを読む
const LEADING_KEYWORDS = new Set(['if', 'then', 'else', 'elif', 'do', 'while', 'until', '!', '{', '}', 'fi', 'done', 'esac']);
// 後ろがコマンドではない形(for x in ...、case x in、select)
const NON_COMMAND = new Set(['for', 'case', 'select', 'in', ';;', ';&', ';;&']);

/**
 * 先頭の制御の語(if、then、do など)、VAR=値、env / command / sudo / time / nohup / xargs などを外して、
 * 本体のコマンドから始まる列にする。for x in ... のようにコマンドでない部分は空の列にする
 */
export function stripPrefix(tokens) {
  return stripPrefixInfo(tokens).tokens;
}

/** stripPrefix と同じ。外した前置きのコマンドの名前(wrappers)も返す */
export function stripPrefixInfo(tokens) {
  let t = [...tokens];
  const wrappers = [];
  // env -C dir や sudo -D dir で移る先。本体のコマンドはそこで動く
  let chdir = null;
  for (;;) {
    if (t.length && LEADING_KEYWORDS.has(t[0])) {
      t = t.slice(1);
      continue;
    }
    if (t.length && NON_COMMAND.has(t[0])) return { tokens: [], wrappers, chdir };
    if (t.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(t[0])) {
      t = t.slice(1);
      continue;
    }
    const w = t.length ? WRAPPERS[base(t[0])] : undefined;
    if (w) {
      wrappers.push(w.name);
      t = t.slice(1);
      // オプションを外す。値を取るオプション(xargs -I {}、sudo -u root、timeout -s KILL など)は値も外す
      while (t.length && t[0].startsWith('-') && t[0] !== '-') {
        const opt = t[0];
        t = t.slice(1);
        if (opt === '--') break;
        // env -S 'cmd args' は、文字列を分けてコマンドにする
        if (base(w.name) === 'env' && (opt === '-S' || opt === '--split-string')) {
          t = [...String(t[0] ?? '').split(/\s+/).filter(Boolean), ...t.slice(1)];
          break;
        }
        const eq = opt.indexOf('=');
        if (eq !== -1 && w.chdir.includes(opt.slice(0, eq))) {
          chdir = opt.slice(eq + 1);
        } else if (w.chdir.includes(opt)) {
          chdir = t[0] ?? null;
        } else if (w.chdir.some((c) => !c.startsWith('--') && opt.startsWith(c) && opt.length > c.length)) {
          chdir = opt.slice(2);
        }
        if (w.values.includes(opt)) t = t.slice(1);
      }
      // timeout 10 cmd のような、コマンドの前の位置引数
      for (let k = 0; k < w.positional && t.length; k++) t = t.slice(1);
      continue;
    }
    return { tokens: t, wrappers, chdir };
  }
}

/** 前置きに xargs があるか。xargs は標準入力から引数を足すので、実際の引数がわからない */
export function hasXargs(tokens) {
  return stripPrefixInfo(tokens).wrappers.includes('xargs');
}

/** git の大域オプション(-C dir、-c k=v など)を外して [サブコマンド, ...引数] を返す。git でなければ null */
// 別のリポジトリや作業ツリーを選ぶ環境変数(GIT_DIR=... git commit など)
const GIT_SELECTOR_ENV = /^GIT_(DIR|WORK_TREE|COMMON_DIR|INDEX_FILE)=/;

/**
 * git の大域オプションを読み、{ sub, args, dir, selector } にする。selector は --git-dir や --work-tree、
 * GIT_DIR= などで、作業ディレクトリとは別のリポジトリや作業ツリーを選んでいるか
 */
export function gitArgs(tokens) {
  const t = stripPrefix(tokens);
  if (!t.length || base(t[0]) !== 'git') return null;
  let selector = tokens.slice(0, tokens.length - t.length).some((x) => GIT_SELECTOR_ENV.test(x));
  let i = 1;
  let dir = null;
  while (i < t.length && t[i].startsWith('-')) {
    if (/^--(git-dir|work-tree)(=|$)/.test(t[i])) selector = true;
    if (t[i] === '-C') {
      // -C は重ねると順に移る(git -C outer -C child は outer/child)
      const next = t[i + 1];
      dir = dir == null || next == null || path.isAbsolute(next) ? next : path.join(dir, next);
      i += 2;
    } else if (t[i] === '-c' || t[i] === '--git-dir' || t[i] === '--work-tree' || t[i] === '--namespace') {
      i += 2;
    } else {
      i += 1;
    }
  }
  return { sub: t[i], args: t.slice(i + 1), dir, selector };
}

/** 作業ツリーもブランチも変えない git のサブコマンド。別のリポジトリを選んでいても通してよい */
export const GIT_READ_ONLY = new Set(['status', 'log', 'diff', 'show', 'rev-parse', 'ls-files', 'ls-tree', 'cat-file', 'blame', 'grep', 'describe', 'shortlog', 'reflog', 'rev-list', 'merge-base', 'name-rev', 'for-each-ref', 'show-ref', 'ls-remote', 'fetch', 'version', 'help', 'var', 'count-objects', 'fsck', 'check-ignore', 'check-attr']);

/**
 * $NAME と ${NAME} を、同じコマンドの中で代入した値(vars)か環境変数で置き換える。
 * 値がわからない変数(vars で null、どこにもない)は $NAME のまま残す。展開できないものは $ を含んだまま返る
 */
function substitute(word, vars = new Map()) {
  return String(word)
    .replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$([A-Za-z_][A-Za-z0-9_]*)/g, (m, a, b) => {
      const name = a ?? b;
      if (vars.has(name)) return vars.get(name) ?? m;
      return process.env[name] ?? m;
    })
    .replace(/^~(?=\/|$)/, process.env.HOME ?? '~');
}

/** 展開しきれた値。変数やコマンド置換が残るときは null */
function expandVars(word, vars) {
  const out = substitute(word, vars);
  return /[$`]/.test(out) ? null : out;
}

const ASSIGNMENT = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/s;
const DECLARE = new Set(['export', 'declare', 'typeset', 'local', 'readonly']);

/**
 * コマンドの各部分を、その時点の作業ディレクトリと、&& の連なりの番号(chain)と一緒に返す。cd、pushd、popd とサブシェル ( ) を追う。
 * 行き先がわからない cd(cd -、展開できない変数、ない場所)と、効いたかどうかがわからない cd
 * (cd x || ...、if や while の中の cd)のあとは、作業ディレクトリを null にする
 */
export function walkCommand(command, cwd) {
  const result = [];
  let dir = cwd;
  const stack = [];
  const dirStack = [];
  // if、while などの入れ子。中で cd したら、抜けたあとの作業ディレクトリはわからない
  const blocks = [];
  // && でつながった連なりの番号。同じ番号の部分は、前が成功したときだけ実行される
  let chain = 0;
  let prevSep = null;
  // 同じコマンドの中で代入したシェル変数。値がわからない(条件つきの代入、for の変数など)ものは null
  let vars = new Map();
  const varStack = [];
  // 入れ子の中で代入した変数は、抜けたあとや else では値がわからない
  const forget = (names) => {
    for (const n of names) vars.set(n, null);
  };
  // && や || のあとの cd は、されないことがある。移った先が確かなのは、同じ && の連なりの中だけ
  let condChain = null;
  for (const raw of parseCommand(command)) {
    const before = prevSep;
    if (raw.marker || prevSep !== '&&' || /^(if|then|else|elif|fi|do|done|while|until|for|case|esac|select|\{|\})$/.test(raw.tokens[0] ?? '')) chain++;
    prevSep = raw.marker ? null : raw.sep;
    if (condChain != null && chain !== condChain) {
      dir = null;
      condChain = null;
    }
    for (let k = 0; k < raw.tokens.length; k++) {
      const word = raw.tokens[k];
      if (['if', 'while', 'until', 'for', 'case', 'select'].includes(word)) {
        blocks.push({ dir, changed: false, assigned: new Set() });
        // for x in ... と select x in ... の x は、回るたびに変わる
        if ((word === 'for' || word === 'select') && raw.tokens[k + 1]) {
          vars.set(raw.tokens[k + 1], null);
          break;
        }
      } else if ((word === 'else' || word === 'elif') && blocks.length) {
        dir = blocks[blocks.length - 1].dir;
        forget(blocks[blocks.length - 1].assigned);
      } else if (['fi', 'done', 'esac'].includes(word) && blocks.length) {
        const b = blocks.pop();
        forget(b.assigned);
        if (blocks.length) for (const n of b.assigned) blocks[blocks.length - 1].assigned.add(n);
        if (b.changed) {
          dir = null;
          if (blocks.length) blocks[blocks.length - 1].changed = true;
        }
      } else if (!['then', 'do', '!', '{', '}'].includes(word)) {
        break;
      }
    }
    if (raw.marker === '(') {
      stack.push(dir);
      varStack.push(new Map(vars));
      // env -C dir bash -c '...' のように、子が別の場所で始まる
      if (raw.chdir != null) {
        const target = expandVars(raw.chdir, vars);
        dir = target == null || (dir == null && !path.isAbsolute(target)) ? null : path.resolve(dir ?? '/', target);
      }
      continue;
    }
    if (raw.marker === ')') {
      dir = stack.length ? stack.pop() : dir;
      vars = varStack.length ? varStack.pop() : vars;
      continue;
    }
    // 変数を、わかる範囲で展開する。わからないものは $NAME のまま残り、使う側が止める
    const exp = (list) => list?.map((w) => substitute(w, vars));
    const seg = { ...raw, tokens: exp(raw.tokens), redirects: exp(raw.redirects) ?? [], ...(raw.inputs ? { inputs: exp(raw.inputs) } : {}) };

    // x=1 や export x=1 だけの部分は、変数の代入
    const words = seg.tokens.filter((w) => !['then', 'do', 'else', '!', '{', '}'].includes(w));
    const decl = DECLARE.has(words[0]) ? words.slice(1).filter((w) => !w.startsWith('-')) : words;
    if (decl.length && (DECLARE.has(words[0]) || decl.every((w) => ASSIGNMENT.test(w)))) {
      // && や || のあと、パイプの中の代入は、されないことがある
      const sure = before !== '&&' && before !== '||' && seg.sep !== '|' && seg.sep !== '||';
      for (const [i, w] of decl.entries()) {
        const m = (DECLARE.has(words[0]) ? decl[i] : raw.tokens[raw.tokens.length - decl.length + i] ?? w).match(ASSIGNMENT);
        if (!m) continue;
        const value = expandVars(m[2], vars);
        vars.set(m[1], sure ? value : null);
        for (const b of blocks) b.assigned.add(m[1]);
      }
      result.push({ seg, cwd: dir, chain });
      continue;
    }
    if (seg.tokens[0] === 'read' || seg.tokens[0] === 'mapfile' || seg.tokens[0] === 'readarray') {
      forget(seg.tokens.slice(1).filter((w) => /^[A-Za-z_]\w*$/.test(w)));
    }
    const t = stripPrefix(seg.tokens);
    if (t[0] === 'cd' || t[0] === 'pushd') {
      const args = t.slice(1).filter((a) => !/^-[LPe@]+$/.test(a));
      if (t[0] === 'pushd') dirStack.push(dir);
      if (args.length === 0) {
        dir = process.env.HOME ?? null;
      } else if (args[0] === '-') {
        dir = null;
      } else {
        const target = expandVars(args[0], vars);
        dir = target == null || dir == null && !path.isAbsolute(target) ? null : path.resolve(dir ?? '/', target);
        // ない場所への cd は失敗し、元の場所のまま続くことがある
        if (dir != null && !existsSync(dir)) dir = null;
      }
      // cd x || ... や cd x | ... は、後ろが元の場所で動くことがある
      if (seg.sep === '||' || seg.sep === '|') dir = null;
      if (before === '&&' || before === '||') condChain = chain;
      for (const b of blocks) b.changed = true;
      continue;
    }
    if (t[0] === 'popd') {
      dir = dirStack.length ? dirStack.pop() : null;
      if (before === '&&' || before === '||') condChain = chain;
      for (const b of blocks) b.changed = true;
      continue;
    }
    // env -C dir などは、本体のコマンドだけがそこで動く(シェルの作業ディレクトリは変わらない)
    let segDir = dir;
    const { chdir } = stripPrefixInfo(seg.tokens);
    if (chdir != null) {
      const target = expandVars(chdir, vars);
      segDir = target == null || (dir == null && !path.isAbsolute(target)) ? null : path.resolve(dir ?? '/', target);
    }
    result.push({ seg, cwd: segDir, chain });
  }
  return result;
}
