#!/usr/bin/env node
// PreToolUse フック。CLAUDE.md の「ブランチとプルリクエスト」を、Bash と GitHub の MCP ツールの呼び出しで強制する。
// - main と develop には直接 commit も push もしない。作業ブランチを develop から切り、PR で入れる
// - PR は develop に出す。main への PR は develop からのリリースの PR だけ
// - main へのマージは人が行う。Claude は main にマージしない
// - develop へのマージは squash で、scripts/merge-gate.mjs の条件(CI、Codex、人のレビュー、競合、a11y の記録)を満たすときだけ
// - ブランチの保護やルールセットは人が設定する。Claude は変えない
// 止めるときは理由を stderr に書いて exit 2。
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { GIT_READ_ONLY, gitArgs, hasXargs, stripPrefix, walkCommand } from './lib/shell.mjs';
import { checkMergeableAt, defaultRepo } from '../../scripts/merge-gate.mjs';

const PROTECTED = new Set(['main', 'develop']);
// /usr/bin/gh のようにパスで呼んでも gh として見る
const isGh = (cmd) => path.basename(String(cmd ?? '')) === 'gh';
const RELEASE_HEAD = 'develop';
const WORK_BASE = 'develop';

function deny(reason) {
  process.stderr.write(`git-guard: ${reason}\n`);
  process.exit(2);
}

function currentBranch(cwd) {
  try {
    return execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

const branchName = (ref) => String(ref ?? '').replace(/^refs\/heads\//, '').replace(/^[^:]+:(?=[^:]+$)/, '');

function checkPrTarget(base, head) {
  base = branchName(base);
  head = branchName(head);
  if (!base) deny(`PR のマージ先(base)を明示してください。作業の PR は ${WORK_BASE} に出します`);
  if (base === 'main') {
    if (head !== RELEASE_HEAD) deny(`main への PR は ${RELEASE_HEAD} からのリリースの PR だけです(head が ${head || '不明'})。作業の PR は ${WORK_BASE} に出してください`);
    return;
  }
  if (base !== WORK_BASE) deny(`作業の PR は ${WORK_BASE} に出してください(base が ${base})`);
  if (PROTECTED.has(head)) deny(`${head} を head にした PR は作れません。${WORK_BASE} から作業ブランチを切ってください`);
}

// sha: マージする head を固定する値(gh pr merge --match-head-commit、REST の sha)。
// 確かめた head と同じでなければ止める。確かめたあとに push された別のコミットをマージしないため
function gate(repo, number, mergeMethod, sha) {
  if (mergeMethod !== 'squash') deny('マージは squash で行います(merge_method=squash を付けてください)');
  const { reasons, head } = checkMergeableAt(repo, number);
  if (reasons.length) {
    deny(`PR #${number} はまだマージできません。\n${reasons.map((r) => `- ${r}`).join('\n')}\n直すか、直せない理由を伝えてください`);
  }
  if (!sha || sha !== head) {
    deny(
      `マージする head を、確かめたコミットに固定してください(${sha ? `指定 ${sha}、` : ''}確かめた head ${head})。\n` +
        `gh pr merge ${number} --squash --match-head-commit ${head}(REST なら sha=${head})`,
    );
  }
}

const AUTO_MERGE_MESSAGE = '自動マージは、あとで条件を確かめていない head がマージされうるので使いません。条件を満たしてから gh pr merge --squash --match-head-commit <head> でマージしてください';

// ---- gh api ----
const GH_API_VALUE_FLAGS = new Set(['-X', '--method', '-f', '--raw-field', '-F', '--field', '-H', '--header', '--input', '-q', '--jq', '-t', '--template', '--hostname', '-p', '--preview', '--cache']);

const UNREADABLE = '\u0000(読めない値)';

// gh api の -F の値の {owner}、{repo}、{branch} は、今のディレクトリのリポジトリの値に置き換わる
function expandPlaceholders(value, cwd, branch) {
  if (!/\{(owner|repo|branch)\}/.test(value)) return value;
  const repo = cwd != null ? defaultRepo(cwd) : null;
  const [owner, name] = repo ? repo.split('/') : [];
  let ok = true;
  const out = value.replace(/\{(owner|repo|branch)\}/g, (_, k) => {
    const v = k === 'owner' ? owner : k === 'repo' ? name : typeof branch === 'string' ? branch : undefined;
    if (v == null) ok = false;
    return v ?? '';
  });
  return ok ? out : UNREADABLE;
}

function parseGhApi(args, cwd, stdin, branch) {
  let method = null;
  let endpoint = null;
  const fields = {};
  let input = null;
  for (let i = 0; i < args.length; i++) {
    let a = args[i];
    let v;
    const eq = a.startsWith('--') ? a.indexOf('=') : -1;
    if (eq !== -1) {
      v = a.slice(eq + 1);
      a = a.slice(0, eq);
    } else if (GH_API_VALUE_FLAGS.has(a)) {
      v = args[++i];
    } else if (/^-[XfFHqtp].+/.test(a)) {
      v = a.slice(2);
      a = a.slice(0, 2);
    }
    if (a === '-X' || a === '--method') method = String(v).toUpperCase();
    else if (['-f', '--raw-field', '-F', '--field'].includes(a)) {
      const k = String(v).indexOf('=');
      if (k !== -1) {
        let value = String(v).slice(k + 1);
        // -F の値が @ で始まると、gh はファイル(@- は標準入力)から読む。中身を読んで確かめる
        if ((a === '-F' || a === '--field') && value.startsWith('@')) {
          try {
            value = value === '@-' ? (stdin != null ? stdin.replace(/\r?\n$/, '') : UNREADABLE) : readFileSync(path.resolve(cwd, value.slice(1)), 'utf8').replace(/\r?\n$/, '');
          } catch {
            value = UNREADABLE;
          }
        }
        if ((a === '-F' || a === '--field') && value !== UNREADABLE) value = expandPlaceholders(value, cwd, branch);
        fields[String(v).slice(0, k).replace(/\[\]$/, '')] = value;
      }
    } else if (a === '--input') input = v;
    else if (v === undefined && !a.startsWith('-') && endpoint == null) endpoint = a;
  }
  // --input の本文(ファイルか、ヒアドキュメントで渡した標準入力)。読めない、JSON でないときは unreadable
  let unreadable = false;
  if (input) {
    try {
      const body = input === '-' ? stdin : readFileSync(path.resolve(cwd, input), 'utf8');
      if (body == null) throw new Error('stdin');
      const json = JSON.parse(body);
      if (json && typeof json === 'object' && !Array.isArray(json)) Object.assign(fields, json);
      else unreadable = true;
    } catch {
      unreadable = true;
    }
  }
  if (Object.values(fields).includes(UNREADABLE)) unreadable = true;
  if (!method) method = Object.keys(fields).length || input ? 'POST' : 'GET';
  return { method, endpoint, fields, input, unreadable };
}

function resolveRepo(owner, repo, cwd) {
  if (owner === '{owner}' || repo === '{repo}' || owner === ':owner' || repo === ':repo') return defaultRepo(cwd);
  return `${owner}/${repo}`;
}

// GraphQL の mutation のうち、マージ、ブランチの書き換え、PR の作成や付け替え、保護やリポジトリの設定を変えるもの。
// REST のように中身を確かめて通すのは難しいので、まとめて止める。REST(gh api repos/...)を使えばガードを通る
const GUARDED_MUTATIONS = /\b(mergePullRequest|enablePullRequestAutoMerge|mergeBranch|updateRefs?|deleteRef|createRef|createCommitOnBranch|createPullRequest|updatePullRequest|updatePullRequestBranch|(create|update|delete)BranchProtectionRule|(create|update|delete)RepositoryRuleset|updateRepository)\b/;

function checkGraphql(fields, input, cwd) {
  let query = fields.query === UNREADABLE ? undefined : fields.query;
  if (typeof query === 'string' && query.startsWith('@')) {
    try {
      query = readFileSync(path.resolve(cwd, query.slice(1)), 'utf8');
    } catch {
      query = undefined;
    }
  }
  if (typeof query !== 'string') {
    if (input || 'query' in fields) deny('GraphQL のクエリの中身を確かめられません。-f query=... で渡してください');
    return;
  }
  if (/\bmutation\b/.test(query) && GUARDED_MUTATIONS.test(query)) {
    deny('GraphQL でのマージ、ブランチの書き換え、PR の作成や付け替え、保護や設定の変更はしません。REST(gh api repos/...)を使ってください。マージの条件の判定はそちらで行います');
  }
}

// 書き込みの中身を確かめるエンドポイント。本文を読めないときは止める
const GUARDED_REST = /^(|pulls|pulls\/\d+|pulls\/\d+\/merge|pulls\/\d+\/(ccr\/)?auto_merge|merges|git\/refs(\/.*)?|contents\/.*|branches\/[^/]+\/protection(\/.*)?|rulesets(\/.*)?)$/;

function checkGhApi(args, cwd, stdin, branch) {
  const { method, endpoint, fields, input, unreadable } = parseGhApi(args, cwd, stdin, branch);
  if (!endpoint) return;
  const ep = endpoint.replace(/^https:\/\/api\.github\.com\//, '').replace(/^\//, '').replace(/\?.*$/, '');
  if (ep === 'graphql') return checkGraphql(input === '-' && stdin == null ? { ...fields, query: UNREADABLE } : fields, input, cwd);
  const m = ep.match(/^repos\/([^/]+)\/([^/]+)(?:\/(.*))?$/);
  if (!m) return;
  const repo = resolveRepo(m[1], m[2], cwd);
  const rest = m[3] ?? '';
  const write = method !== 'GET' && method !== 'HEAD';
  if (!write) return;
  if (Object.values(fields).includes(UNREADABLE)) deny('-F の @ファイル の中身を読めないので、書き込みの内容を確かめられません。値を直接渡してください');
  // 展開できない変数やコマンド置換が残る値は、gh に渡る値がわからない(branch="$target" など)
  if (GUARDED_REST.test(rest) && [endpoint, ...Object.entries(fields).flat()].some((v) => typeof v === 'string' && /[$`]/.test(v))) {
    deny('書き込みのエンドポイントや値に、展開できない変数やコマンド置換があります。値を直接書いてください');
  }
  if (unreadable && GUARDED_REST.test(rest) && !(method === 'DELETE' && /auto_merge$/.test(rest))) {
    deny('--input の本文を読めない(パイプの標準入力、JSON でないなど)ので、書き込みの内容を確かめられません。-f で値を渡すか、ファイルかヒアドキュメントで JSON を渡してください');
  }

  let r;
  if ((r = rest.match(/^pulls\/(\d+)\/merge$/))) {
    return gate(repo, r[1], fields.merge_method, fields.sha);
  }
  if ((r = rest.match(/^pulls\/(\d+)\/(?:ccr\/)?auto_merge$/))) {
    if (method === 'DELETE') return;
    deny(AUTO_MERGE_MESSAGE);
  }
  if (rest === 'pulls' && method === 'POST') {
    return checkPrTarget(fields.base, fields.head);
  }
  if ((r = rest.match(/^pulls\/(\d+)$/)) && 'base' in fields) {
    let head = null;
    try {
      head = JSON.parse(execFileSync('gh', ['api', `repos/${repo}/pulls/${r[1]}`], { encoding: 'utf8' })).head.ref;
    } catch {
      deny(`PR #${r[1]} の head を読めませんでした。マージ先を変えるのはやめてください`);
    }
    return checkPrTarget(fields.base, head);
  }
  if (rest === 'merges') {
    if (PROTECTED.has(branchName(fields.base))) deny(`${fields.base} に直接マージしません。PR を使ってください`);
    return;
  }
  if ((r = rest.match(/^git\/refs\/heads\/(.+)$/)) && PROTECTED.has(r[1])) {
    deny(`${r[1]} の ref は書き換えません`);
  }
  if (rest === 'git/refs' && PROTECTED.has(branchName(fields.ref))) deny(`${fields.ref} は作り直しません`);
  if (/^contents\//.test(rest) && (!fields.branch || PROTECTED.has(fields.branch))) {
    deny(`main と develop には API で直接ファイルを書きません(branch=${fields.branch ?? '既定のブランチ'})。作業ブランチを使ってください`);
  }
  if (/^(branches\/[^/]+\/protection|rulesets)(\/|$)/.test(rest) || rest === 'rulesets') {
    deny('ブランチの保護とルールセットは人が設定します。Claude は変えません');
  }
  // キーごとに見る(並び順で通らないように)
  const MERGE_SETTING = /^(default_branch|allow_|squash_merge_|merge_commit_|delete_branch_on_merge)/;
  if (rest === '' && method === 'PATCH' && Object.keys(fields).some((k) => MERGE_SETTING.test(k))) {
    deny('リポジトリの既定のブランチやマージの設定は人が変えます');
  }
}

// ---- gh pr ----
/**
 * names のオプションの値を読む。valueFlags(値を取るオプション)の値は飛ばすので、
 * --body --base=develop の --base=develop は本文として読む。同じオプションが2つあれば gh と同じく後のものが効く
 */
function flagValue(args, names, valueFlags = new Set()) {
  let value;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (names.includes(a)) {
      value = args[++i];
      continue;
    }
    const n = names.find((x) => a.startsWith(x.startsWith('--') ? `${x}=` : x) && a !== x);
    if (n) {
      value = a.slice(n.length + (n.startsWith('--') ? 1 : 0));
      continue;
    }
    if (valueFlags.has(a)) i++;
  }
  return value;
}

/**
 * gh のトークンから、どこに置かれていても -R/--repo を取り除いて読み、[グループ, サブコマンド, ...引数] にする。
 * gh -R owner/repo pr merge 1 のように、サブコマンドより前に置かれても読めるようにする
 */
// gh のサブコマンドごとの、値を取るオプション。値に -R などが入っていても、リポジトリの指定とは読まない
const GH_VALUE_FLAGS = {
  'pr merge': ['--body', '-b', '--body-file', '-F', '--subject', '-t', '--author-email', '-A', '--match-head-commit'],
  'pr create': ['--base', '-B', '--head', '-H', '--body', '-b', '--body-file', '-F', '--title', '-t', '--label', '-l', '--assignee', '-a', '--reviewer', '-r', '--milestone', '-m', '--project', '-p', '--template', '-T', '--recover'],
  'pr edit': ['--base', '-B', '--body', '-b', '--body-file', '-F', '--title', '-t', '--add-label', '--remove-label', '--add-assignee', '--remove-assignee', '--add-reviewer', '--remove-reviewer', '--milestone', '-m', '--add-project', '--remove-project'],
  'repo edit': ['--default-branch', '--description', '-d', '--homepage', '-h', '--add-topic', '--remove-topic', '--visibility'],
};

export function parseGh(tokens, envRepo) {
  let repo = envRepo ?? null;
  const out = [];
  let gi = -1;
  let si = -1;
  let valueFlags = new Set();
  for (let i = 0; i < tokens.length; i++) {
    const a = tokens[i];
    // サブコマンドの値を取るオプションは、値ごとそのまま渡す
    if (si !== -1 || (gi !== -1 && out[gi] === 'api')) {
      if (valueFlags.has(a)) {
        out.push(a);
        if (i + 1 < tokens.length) out.push(tokens[++i]);
        continue;
      }
    }
    if (a === '-R' || a === '--repo') {
      repo = tokens[++i] ?? repo;
      continue;
    }
    if (a.startsWith('--repo=')) {
      repo = a.slice('--repo='.length);
      continue;
    }
    if (/^-R.+/.test(a)) {
      repo = a.slice(2);
      continue;
    }
    if (!a.startsWith('-') && gi === -1) {
      gi = out.length;
      if (a === 'api') valueFlags = GH_API_VALUE_FLAGS;
    } else if (!a.startsWith('-') && si === -1 && out[gi] !== 'api') {
      si = out.length;
      valueFlags = new Set(GH_VALUE_FLAGS[`${out[gi]} ${a}`] ?? []);
    }
    out.push(a);
  }
  if (gi === -1) return null;
  if (out[gi] === 'api') si = out.findIndex((a, k) => k > gi && !a.startsWith('-'));
  return {
    group: out[gi],
    afterGroup: out.slice(gi + 1),
    sub: si === -1 ? undefined : out[si],
    args: si === -1 ? out.slice(gi + 1) : [...out.slice(gi + 1, si), ...out.slice(si + 1)],
    repo: repo ? repo.replace(/^https?:\/\/github\.com\//, '').replace(/^github\.com\//, '').replace(/\.git$/, '') : null,
  };
}

// gh pr merge のうち、値を取るオプション
const MERGE_VALUE_FLAGS = new Set(['--body', '-b', '--body-file', '-F', '--subject', '-t', '--author-email', '-A', '--match-head-commit']);

function checkGhPr(sub, args, cwd, repoFlag, branch) {
  const repo = repoFlag ?? defaultRepo(cwd);
  if (sub === 'merge') {
    // 値を取るオプション(--body 123 など)の値を除いて、オプションと PR の指定を分ける
    const pos = [];
    const flags = [];
    for (let i = 0; i < args.length; i++) {
      if (MERGE_VALUE_FLAGS.has(args[i])) {
        i++;
        continue;
      }
      if (args[i].startsWith('-')) flags.push(args[i]);
      else pos.push(args[i]);
    }
    // 自動マージの解除はマージではないので通す(--body --disable-auto のように値として渡したものは数えない)
    if (flags.includes('--disable-auto')) return;
    // 知らないオプションが値を取ると、PR の候補が2つ以上に見える。どれがマージされるか読めないので止める
    if (pos.length !== 1) deny('gh pr merge には PR の番号か URL を1つだけ付けてください');
    let number = /^\d+$/.test(pos[0]) ? pos[0] : undefined;
    let target = repo;
    const url = pos[0].match(/github\.com\/([^/]+\/[^/]+)\/pull\/(\d+)/);
    if (url) {
      target = url[1];
      number = url[2];
    }
    if (!number) deny('gh pr merge には PR の番号を付けてください(ブランチ名では指定しない)');
    // マージの方法も、値を除いたオプションから読む(--body --squash の --squash は本文)
    const method = flags.includes('--squash') || flags.includes('-s') ? 'squash' : undefined;
    if (flags.includes('--auto')) deny(AUTO_MERGE_MESSAGE);
    return gate(target, number, method, flagValue(args, ['--match-head-commit'], MERGE_VALUE_FLAGS));
  }
  if (sub === 'create') {
    const vf = new Set(GH_VALUE_FLAGS['pr create']);
    return checkPrTarget(flagValue(args, ['--base', '-B'], vf), flagValue(args, ['--head', '-H'], vf) ?? branch);
  }
  if (sub === 'edit') {
    const base = flagValue(args, ['--base', '-B'], new Set(GH_VALUE_FLAGS['pr edit']));
    if (base && branchName(base) !== WORK_BASE) deny(`PR のマージ先は ${WORK_BASE} にしてください`);
  }
}

// ---- git ----
const PUSH_VALUE_FLAGS = new Set(['-o', '--push-option', '--repo', '--receive-pack', '--exec']);

const PUSH_CONFIG_KEY = /^(remote\..+\.push|push\.default|branch\..+\.(merge|remote|pushremote)|remote\.pushdefault)$/i;
const gitConfig = (dir, args) => {
  try {
    return execFileSync('git', ['config', ...args], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean);
  } catch {
    return [];
  }
};

function checkGitPush(args, current, dir, globalConfig = []) {
  // git -c remote.origin.push=... push のように、push 先を変える設定をその場で渡すのは確かめられない
  if (globalConfig.some((kv) => PUSH_CONFIG_KEY.test(kv.split('=')[0]))) deny('push 先を変える設定(-c remote.*.push、push.default など)を付けた push はしません');
  // --branches は --all の別名
  if (args.some((a) => ['--all', '--mirror', '--branches'].includes(a))) deny('--all、--branches、--mirror での push はしません。作業ブランチだけを push してください');
  const positionals = [];
  for (let i = 0; i < args.length; i++) {
    if (PUSH_VALUE_FLAGS.has(args[i])) {
      i++;
      continue;
    }
    if (args[i].startsWith('-')) continue;
    positionals.push(args[i]);
  }
  const refspecs = positionals.slice(1);
  if (current === UNKNOWN) deny('同じコマンドの中で切り替えた先のブランチがわかりません。切り替えと push を分けて実行してください');
  if (refspecs.length === 0) {
    if (PROTECTED.has(current)) deny(`${current} に直接 push しません。${WORK_BASE} から作業ブランチを切り、PR で入れてください`);
    // refspec を書かない push は、設定(remote.<名前>.push、push.default、上流のブランチ)で行き先が決まる
    if (dir != null && typeof current === 'string') {
      // push 先のリモートは git と同じ順で決める: 引数 > branch.<名前>.pushRemote > remote.pushDefault > branch.<名前>.remote > origin
      const remote =
        positionals[0] ??
        gitConfig(dir, ['--get', `branch.${current}.pushRemote`])[0] ??
        gitConfig(dir, ['--get', 'remote.pushDefault'])[0] ??
        gitConfig(dir, ['--get', `branch.${current}.remote`])[0] ??
        'origin';
      for (const spec of gitConfig(dir, ['--get-all', `remote.${remote}.push`])) checkRefspec(spec, current);
      const mode = gitConfig(dir, ['--get', 'push.default'])[0];
      if (mode === 'matching') deny('push.default が matching なので、main や develop も push されます。refspec を書いて push してください');
      if (mode === 'upstream' || mode === 'tracking') {
        const up = branchName(gitConfig(dir, ['--get', `branch.${current}.merge`])[0]);
        if (PROTECTED.has(up)) deny(`上流が ${up} なので、${up} に push されます。refspec を書いて push してください`);
      }
    }
    return;
  }
  for (const spec of refspecs) checkRefspec(spec, current);
}

// シェルの変数やコマンド置換。フックからは展開した値がわからない
const UNEXPANDED = /[$`]/;

function checkRefspec(raw, current) {
  const spec = String(raw).replace(/^\+/, '');
  if (UNEXPANDED.test(spec)) deny(`push する refspec(${raw})に変数やコマンド置換があり、行き先を確かめられません。ブランチ名を直接書いてください`);
  // refs/heads/*:refs/heads/* や : は、どのブランチが push されるか一つずつ確かめられない
  if (spec.includes('*') || spec === ':' || spec === '') deny(`ワイルドカードや : の refspec(${raw})での push はしません。作業ブランチを名前で push してください`);
  const dest = spec.includes(':') ? spec.slice(spec.indexOf(':') + 1) : spec === 'HEAD' || spec === '@' ? current : spec;
  const name = dest === 'HEAD' || dest === '@' ? current : branchName(dest);
  if (PROTECTED.has(name)) deny(`${name} に直接 push しません。${WORK_BASE} から作業ブランチを切り、PR で入れてください`);
}

/**
 * コミットを作るか、ブランチの履歴を書き換える git の操作か。main や develop の上では止める。
 * merge --ff-only(進めるだけ)、--no-commit、--squash、途中の操作の中止は通す。pull は、main や develop に
 * 自分のコミットがない(commit を止めている)かぎり進めるだけなので通す
 */
function makesCommit(sub, args) {
  const has = (...n) => args.some((a) => n.includes(a));
  // 打ち消し合うオプションは、git と同じく後に書いたものが効く(--no-commit --commit はコミットする)
  const last = (...n) => args.filter((a) => n.includes(a)).pop();
  if (has('--abort', '--quit', '--skip')) return false;
  if (sub === 'merge') {
    const noCommit = last('--commit', '--no-commit') === '--no-commit';
    const ffOnly = last('--ff-only', '--ff', '--no-ff') === '--ff-only';
    const squash = last('--squash', '--no-squash') === '--squash';
    return !(noCommit || ffOnly || squash);
  }
  if (sub === 'cherry-pick' || sub === 'revert') return !has('--no-commit', '-n');
  return ['am', 'rebase', 'filter-branch'].includes(sub);
}

/** git -c key=value の値の一覧 */
function gitConfigArgs(tokens) {
  const t = stripPrefix(tokens);
  const out = [];
  for (let i = 1; i < t.length && t[i].startsWith('-'); i++) {
    if (t[i] === '-c') out.push(t[++i] ?? '');
    else if (t[i].startsWith('-c') && t[i].length > 2) out.push(t[i].slice(2));
    else if (['-C', '--git-dir', '--work-tree', '--namespace'].includes(t[i])) i++;
  }
  return out;
}

const UNKNOWN = Symbol('unknown-branch');
const NEW_BRANCH_FLAGS = new Set(['-b', '-B', '-c', '-C', '--orphan', '--create', '--force-create']);

/**
 * 新しいブランチを作るオプションの値。-b x、-bx、-fBx(まとめた短いオプション)、--create=x も読む。
 * なければ undefined、値が読めなければ UNKNOWN
 */
function newBranchValue(args) {
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') break;
    if (NEW_BRANCH_FLAGS.has(a)) return args[i + 1] == null || UNEXPANDED.test(args[i + 1]) ? UNKNOWN : args[i + 1];
    const long = a.match(/^--(orphan|create|force-create)=(.*)$/);
    if (long) return UNEXPANDED.test(long[2]) ? UNKNOWN : long[2];
    if (/^-[A-Za-z]/.test(a) && !a.startsWith('--')) {
      const k = a.slice(1).search(/[bBcC]/);
      if (k === -1) continue;
      const rest = a.slice(k + 2);
      const v = rest || args[i + 1];
      return v == null || UNEXPANDED.test(v) ? UNKNOWN : v;
    }
  }
  return undefined;
}

/** git checkout / switch の行き先。ブランチを変えないなら undefined、読めなければ UNKNOWN */
/** git branch -m / -M / --move で今のブランチの名前が変わるなら、新しい名前。変わらないなら undefined */
function renameTarget(args, current) {
  const move = args.some((a) => a === '--move' || (/^-[A-Za-z]+$/.test(a) && /[mM]/.test(a)));
  if (!move) return undefined;
  const pos = args.filter((a) => !a.startsWith('-'));
  if (pos.some((p) => UNEXPANDED.test(p))) return UNKNOWN;
  if (pos.length === 1) return current === UNKNOWN ? UNKNOWN : pos[0];
  if (pos.length === 2) {
    if (current === UNKNOWN) return UNKNOWN;
    return pos[0] === current ? pos[1] : undefined;
  }
  return UNKNOWN;
}

export function switchTarget(sub, args, dir) {
  const created = newBranchValue(args);
  if (created !== undefined) return created;
  // git checkout [<ref>] -- <path> はファイルの取り出し。git switch の -- はオプションの終わりで、次はブランチ
  if (sub === 'checkout' && args.includes('--')) return undefined;
  if (sub === 'switch' && args.includes('--')) {
    const next = args[args.indexOf('--') + 1];
    if (next == null) return undefined;
    return UNEXPANDED.test(next) ? UNKNOWN : next;
  }
  if (args.includes('--detach') || (sub === 'switch' && args.includes('-d'))) return 'HEAD';
  const pos = args.filter((a) => a === '-' || !a.startsWith('-'));
  if (pos.length === 0) return undefined;
  if (pos[0] === '-' || pos[0].startsWith('@{') || UNEXPANDED.test(pos[0])) return UNKNOWN;
  // --track origin/main は、ローカルに main を作って切り替える。行き先はリモート名を除いた名前
  if (args.some((a) => a === '-t' || a === '--track' || a.startsWith('--track='))) {
    return pos[0].replace(/^refs\/remotes\//, '').replace(/^[^/]+\//, '');
  }
  if (sub === 'checkout') {
    // git checkout <名前> は、名前がコミットを指せばブランチの切り替え、そうでなくパス(ファイルかディレクトリ)があれば取り出し
    let isRef = false;
    try {
      execFileSync('git', ['rev-parse', '--verify', '--quiet', `${pos[0]}^{commit}`], { cwd: dir, stdio: 'ignore' });
      isRef = true;
    } catch {
      isRef = false;
    }
    if (!isRef && existsSync(path.resolve(dir, pos[0]))) return undefined;
    // 2つめ以降の位置引数があれば、<ref> <path> のファイルの取り出し
    if (isRef && pos.length > 1) return undefined;
  }
  return pos[0];
}

function repoTop(dir) {
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return dir;
  }
}

const UNKNOWN_DIR_MESSAGE = '同じコマンドの中の cd の行き先がわかりません。cd と git や gh の操作を分けて実行してください';

function check(command, startCwd) {
  // 同じコマンドの中の cd と git checkout / switch を追い、そのあとの commit、push、PR の操作は、
  // そのときのディレクトリと切り替えた先のブランチで判断する
  // 切り替えは、そのあとの操作と && でつながっているときだけ効いたと確かに言える。
  // つながっていない(; のあと、if の中、|| のあとなど)ときは、切り替える前のブランチのままかもしれない
  const effective = new Map();
  const possibleAt = (key, dir, chain) => {
    const e = effective.get(key);
    if (!e) return new Set([currentBranch(dir)]);
    if (e.chain === chain) return new Set([e.target]);
    return new Set([...e.before, e.target]);
  };
  let chainNow = 0;
  const branchOf = (dir) => {
    if (dir == null) return UNKNOWN;
    const possible = [...possibleAt(repoTop(dir), dir, chainNow)];
    if (possible.length === 1) return possible[0];
    // どれになるかわからないとき、main か develop の目があれば UNKNOWN(止める)。どれも作業ブランチなら最後の行き先
    if (possible.some((b) => b === UNKNOWN || PROTECTED.has(b))) return UNKNOWN;
    return effective.get(repoTop(dir)).target;
  };
  // export GIT_DIR=... のように、あとの git すべてに効く選び方
  const exportsSelector = /(^|[\s;&|(])(export\s+)?GIT_(DIR|WORK_TREE|COMMON_DIR)=/.test(String(command));
  for (const { seg, cwd, chain } of walkCommand(command, startCwd)) {
    chainNow = chain;
    if (seg.opaqueShell) deny('パイプや < file でシェルにコマンドを渡すと、中身を確かめられません。bash -c \'...\' か、引用符で囲んだヒアドキュメント(<<\'EOF\')で渡してください');
    const g = gitArgs(seg.tokens);
    // xargs は標準入力から引数を足すので、push 先やブランチを確かめられない
    if (hasXargs(seg.tokens)) {
      const t0 = stripPrefix(seg.tokens);
      if (g && ['push', 'commit', 'checkout', 'switch', 'merge', 'rebase', 'reset', 'branch', 'update-ref'].includes(g.sub)) deny(`xargs で git ${g.sub} に渡す引数を確かめられません。引数を直接書いてください`);
      const ghx = isGh(t0[0]) ? parseGh(t0.slice(1), null) : null;
      const ghWrite = ghx && (ghx.group === 'api' || (ghx.group === 'pr' && ['merge', 'create', 'edit'].includes(ghx.sub)) || (ghx.group === 'repo' && ghx.sub === 'edit'));
      if (ghWrite) deny('xargs で gh に渡す引数を確かめられません。引数を直接書いてください');
    }
    if (g) {
      // --git-dir、--work-tree、GIT_DIR= などで別のリポジトリを選ぶと、ここで読むブランチと操作する先が食い違う
      if ((g.selector || exportsSelector) && g.sub && !GIT_READ_ONLY.has(g.sub)) {
        deny(`--git-dir、--work-tree、GIT_DIR などで選んだリポジトリへの git ${g.sub} はしません。cd か git -C でそのリポジトリに移ってから実行してください`);
      }
      if (cwd == null && !(g.dir && path.isAbsolute(g.dir))) {
        if (['push', 'commit', 'checkout', 'switch', 'merge', 'rebase', 'reset'].includes(g.sub)) deny(UNKNOWN_DIR_MESSAGE);
        continue;
      }
      const dir = g.dir ? path.resolve(cwd ?? '/', g.dir) : cwd;
      if (g.sub === 'push') checkGitPush(g.args, branchOf(dir), dir, gitConfigArgs(seg.tokens));
      // push 先を変える設定を書き換えるのは人が行う
      if (g.sub === 'config') {
        const reading = g.args.some((a) => ['--get', '--get-all', '--get-regexp', '--list', '-l', 'get', 'list', '--show-origin', '--unset', '--unset-all', 'unset'].includes(a));
        if (!reading && g.args.some((a) => PUSH_CONFIG_KEY.test(a))) deny('push 先を変える設定(remote.*.push、push.default、branch.*.merge など)は人が変えます');
      }
      if (g.sub === 'checkout' || g.sub === 'switch') {
        const target = switchTarget(g.sub, g.args, dir);
        if (target !== undefined) {
          const key = repoTop(dir);
          effective.set(key, { target, chain, before: possibleAt(key, dir, chain) });
        }
      }
      // git branch -m <新しい名前> は、今のブランチの名前を変える。そのあとのコミットは新しい名前のブランチに入る
      if (g.sub === 'branch') {
        const target = renameTarget(g.args, branchOf(dir));
        if (target !== undefined) {
          const key = repoTop(dir);
          effective.set(key, { target, chain, before: possibleAt(key, dir, chain) });
        }
      }
      if (g.sub === 'commit' || makesCommit(g.sub, g.args)) {
        const b = branchOf(dir);
        if (b === UNKNOWN) deny('同じコマンドの中で切り替えた先のブランチがわかりません。切り替えとコミットを分けて実行してください');
        if (PROTECTED.has(b)) deny(`${b} に直接コミットしません(git ${g.sub})。git checkout -b <作業ブランチ> origin/${WORK_BASE} で切ってからコミットしてください`);
      }
      continue;
    }
    const envRepo = seg.tokens.find((x) => /^GH_REPO=/.test(x))?.slice('GH_REPO='.length);
    const t = stripPrefix(seg.tokens);
    if (!isGh(t[0])) continue;
    const gh = parseGh(t.slice(1), envRepo);
    if (!gh) continue;
    if (cwd == null && !gh.repo && ['api', 'pr'].includes(gh.group)) deny(UNKNOWN_DIR_MESSAGE);
    if (gh.group === 'api') {
      // 標準入力: ヒアドキュメントかヒアストリング、なければ < で渡したファイル。読めなければ null
      let stdin = seg.stdin ?? null;
      if (stdin == null && seg.inputs?.length && cwd != null) {
        try {
          stdin = readFileSync(path.resolve(cwd, seg.inputs[seg.inputs.length - 1]), 'utf8');
        } catch {
          stdin = null;
        }
      }
      checkGhApi(gh.afterGroup, cwd, stdin, branchOf(cwd));
    }
    if (gh.group === 'repo' && gh.sub === 'edit') {
      // マージの方法、既定のブランチ、マージ後のブランチ削除などの設定は人が変える
      const SETTING_FLAGS = /^--(enable-(squash|merge|rebase)-(merge|commit)|enable-merge-commit|enable-auto-merge|delete-branch-on-merge|default-branch|allow-update-branch|enable-rebase-merge|enable-squash-merge)(=|$)/;
      if (gh.args.some((a) => SETTING_FLAGS.test(a))) deny('リポジトリの既定のブランチやマージの設定は人が変えます');
    }
    if (gh.group === 'pr') {
      const b = branchOf(cwd);
      checkGhPr(gh.sub, gh.args, cwd, gh.repo, b === UNKNOWN ? null : b);
    }
  }
}

function checkMcp(toolName, input, cwd) {
  const name = toolName.split('__').pop();
  const repo = input.owner && input.repo ? `${input.owner}/${input.repo}` : defaultRepo(cwd);
  if (name === 'merge_pull_request') {
    const number = input.pullNumber ?? input.pull_number ?? input.number;
    return gate(repo, number, input.merge_method ?? input.mergeMethod, input.sha ?? input.expected_head_sha);
  }
  if (name === 'enable_pr_auto_merge' || name === 'enable_auto_merge') deny(AUTO_MERGE_MESSAGE);
  if (name === 'create_pull_request') return checkPrTarget(input.base, input.head);
  if (name === 'update_pull_request' && input.base && branchName(input.base) !== WORK_BASE) {
    deny(`PR のマージ先は ${WORK_BASE} にしてください`);
  }
  if (['push_files', 'create_or_update_file', 'delete_file'].includes(name) && (!input.branch || PROTECTED.has(input.branch))) {
    deny('main と develop には直接書きません。作業ブランチを使ってください');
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
  const cwd = j.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const input = j.tool_input || {};
  if (j.tool_name === 'Bash') check(input.command, cwd);
  else if (String(j.tool_name).startsWith('mcp__')) checkMcp(j.tool_name, input, cwd);
  process.exit(0);
});
