// フックが Bash のコマンドを読むための、小さなシェルの字句解析。
// 完全なシェルではない。引用符、バックスラッシュ、コマンドの区切り(; && || | & 改行)、リダイレクトを扱い、
// `bash -c '...'` や `sh -c` の中身は入れ子のコマンドとして読む。読み違えたときは、止めすぎる側に倒れる使い方をする。

import path from 'node:path';

const SEPARATORS = new Set([';', '&&', '||', '|', '&', '\n']);

/** コマンド文字列を、区切りごとの { tokens, redirects } の列にする */
export function parseCommand(command) {
  const segments = [];
  let tokens = [];
  let redirects = [];
  let cur = '';
  let has = false;
  let pendingRedirect = false;

  const pushToken = () => {
    if (!has) return;
    if (pendingRedirect) {
      redirects.push(cur);
      pendingRedirect = false;
    } else {
      tokens.push(cur);
    }
    cur = '';
    has = false;
  };
  const endSegment = () => {
    pushToken();
    if (tokens.length || redirects.length) segments.push({ tokens, redirects });
    tokens = [];
    redirects = [];
  };

  const s = String(command ?? '');
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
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
      endSegment();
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
      endSegment();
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
        // <<EOF や < file。読み込みなので書き込み先としては数えない
        while (s[i + 1] === '<' || s[i + 1] === '-') i++;
        continue;
      }
      while (s[i + 1] === '>' || s[i + 1] === '|') i++;
      if (s[i + 1] === '&') {
        // >&2 のようなファイル記述子への複製は書き込み先ではない
        i++;
        while (i + 1 < s.length && /\d/.test(s[i + 1])) i++;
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
  for (const seg of segments) {
    out.push(seg);
    if (seg.marker) continue;
    const t = stripPrefix(seg.tokens);
    if (/^(ba|z|da|k)?sh$/.test(base(t[0]))) {
      const inner = shellCommandString(t.slice(1));
      // 子のシェルの cd は親に残らないので、サブシェルと同じ印で囲む
      if (inner != null) out.push({ tokens: [], redirects: [], marker: '(' }, ...parseCommand(inner), { tokens: [], redirects: [], marker: ')' });
    }
    if (t[0] === 'eval' && t.length > 1) out.push(...parseCommand(t.slice(1).join(' ')));
  }
  return out;
}

const base = (p) => String(p).split('/').pop();

/**
 * sh、bash などの引数から -c のコマンド文字列を取り出す。-lc や -ec のようにまとめた短いオプションも読む。
 * -c がなければ null(スクリプトのファイルを実行する形)
 */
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

/** 先頭の VAR=値 と、env / command / sudo / time / nohup / xargs などを外して、本体のコマンドから始まる列にする */
export function stripPrefix(tokens) {
  let t = [...tokens];
  for (;;) {
    if (t.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(t[0])) {
      t = t.slice(1);
      continue;
    }
    if (t.length && ['env', 'command', 'builtin', 'exec', 'nohup', 'time', 'sudo', 'nice'].includes(t[0])) {
      t = t.slice(1);
      while (t.length && t[0].startsWith('-')) t = t.slice(1);
      continue;
    }
    if (t.length && t[0] === 'xargs') {
      t = t.slice(1);
      while (t.length && t[0].startsWith('-')) t = t.slice(1);
      continue;
    }
    return t;
  }
}

/** git の大域オプション(-C dir、-c k=v など)を外して [サブコマンド, ...引数] を返す。git でなければ null */
export function gitArgs(tokens) {
  const t = stripPrefix(tokens);
  if (!t.length || base(t[0]) !== 'git') return null;
  let i = 1;
  let dir = null;
  while (i < t.length && t[i].startsWith('-')) {
    if (t[i] === '-C') {
      dir = t[i + 1];
      i += 2;
    } else if (t[i] === '-c' || t[i] === '--git-dir' || t[i] === '--work-tree' || t[i] === '--namespace') {
      i += 2;
    } else {
      i += 1;
    }
  }
  return { sub: t[i], args: t.slice(i + 1), dir };
}

/** $HOME や ${CLAUDE_PROJECT_DIR} を環境変数で展開する。展開できない変数があれば null */
function expandVars(word) {
  let ok = true;
  const out = String(word).replace(/\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?/g, (_, name) => {
    const v = process.env[name];
    if (v == null) ok = false;
    return v ?? '';
  });
  if (!ok || out.includes('$') || out.includes('`')) return null;
  return out.replace(/^~(?=\/|$)/, process.env.HOME ?? '~');
}

/**
 * コマンドの各部分を、その時点の作業ディレクトリと一緒に返す。cd、pushd、popd とサブシェル ( ) を追う。
 * 行き先がわからない cd(cd -、展開できない変数など)のあとは、作業ディレクトリを null にする
 */
export function walkCommand(command, cwd) {
  const result = [];
  let dir = cwd;
  const stack = [];
  const dirStack = [];
  for (const seg of parseCommand(command)) {
    if (seg.marker === '(') {
      stack.push(dir);
      continue;
    }
    if (seg.marker === ')') {
      dir = stack.length ? stack.pop() : dir;
      continue;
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
        const target = expandVars(args[0]);
        dir = target == null || dir == null && !path.isAbsolute(target) ? null : path.resolve(dir ?? '/', target);
      }
      continue;
    }
    if (t[0] === 'popd') {
      dir = dirStack.length ? dirStack.pop() : null;
      continue;
    }
    result.push({ seg, cwd: dir });
  }
  return result;
}
