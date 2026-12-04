#!/usr/bin/env node
// PR を Claude がマージしてよいかを、CLAUDE.md の「ブランチとプルリクエスト」の条件で判定する。
// .claude/hooks/git-guard.mjs がマージの前に呼ぶ。手で確かめるときは次のように実行する。
//   node scripts/merge-gate.mjs <PR番号> [owner/repo]
// 通れば exit 0、通らなければ理由を出して exit 1。GitHub の API は gh で呼ぶ。
//
// 条件
// - マージ先が develop。main へのマージ(リリース)は人が行う
// - ドラフトでない。develop と競合していない
// - 最新の head で CI(ci.yml の check ジョブ)が成功し、失敗や実行中のチェックがない
// - Codex のコードレビューが最新の head で完了し、未解決の指摘がない(Codex が PR に残す codex-review-state を読む)
// - 人のレビューで、最後の状態が「変更を求める」の人がいない
// - 画面のファイルを変えた PR は、docs/a11y/ のレビューの記録も変えている
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const CODEX_LOGIN = 'chatgpt-codex-connector[bot]';
export const CI_CHECK_NAME = 'check';

/** 画面のファイル。変えたら docs/a11y/ の記録も要る */
export const isScreenFile = (path) =>
  (/^app\/.*\.tsx$/.test(path) && !path.startsWith('app/api/')) ||
  /^src\/(components|features)\/.*\.tsx$/.test(path) ||
  /^src\/theme\//.test(path);

export function defaultRepo(cwd = process.cwd()) {
  try {
    const url = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd, encoding: 'utf8' }).trim();
    const m = url.match(/github\.com[/:]([^/]+)\/([^/]+?)(\.git)?$/);
    if (m) return `${m[1]}/${m[2]}`;
  } catch {
    // 下で null を返す
  }
  return null;
}

function ghApi(path) {
  const out = execFileSync('gh', ['api', path], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return JSON.parse(out);
}

function ghApiAll(path, pick = (x) => x) {
  const items = [];
  for (let page = 1; page <= 30; page++) {
    const sep = path.includes('?') ? '&' : '?';
    const batch = pick(ghApi(`${path}${sep}per_page=100&page=${page}`));
    items.push(...batch);
    if (batch.length < 100) break;
  }
  return items;
}

/** Codex が PR のコメントに残す状態(<!-- codex-review-state:v1 {...} -->)のうち、最後のもの */
export function latestCodexState(comments) {
  let latest = null;
  for (const c of comments) {
    if (c.user?.login !== CODEX_LOGIN) continue;
    const m = String(c.body ?? '').match(/codex-review-state:v1\s+(\{.*?\})\s*-->/s);
    if (!m) continue;
    let state;
    try {
      state = JSON.parse(m[1]);
    } catch {
      continue;
    }
    const at = c.updated_at ?? c.created_at ?? '';
    if (!latest || at >= latest.at) latest = { at, state };
  }
  return latest?.state ?? null;
}

/** 純粋な判定。GitHub から集めた材料を受け取り、マージできない理由の一覧を返す(空ならマージしてよい) */
export function evaluate({ pr, checkRuns, comments, reviews, files }) {
  const reasons = [];
  const head = pr.head?.sha;

  if (pr.state !== 'open') reasons.push(`PR が開いていません(${pr.state})`);
  if (pr.base?.ref === 'main') {
    reasons.push('main へのマージ(本番のリリース)は人が行います。Claude はマージしません');
  } else if (pr.base?.ref !== 'develop') {
    reasons.push(`マージ先が develop ではありません(${pr.base?.ref})`);
  }
  if (pr.draft) reasons.push('ドラフトの PR です');
  if (pr.mergeable === false || pr.mergeable_state === 'dirty') {
    reasons.push(`${pr.base?.ref} と競合しています`);
  } else if (pr.mergeable == null && pr.state === 'open') {
    reasons.push('GitHub が競合の有無をまだ計算しています。少し待ってからやり直してください');
  }

  // CI
  const ciRuns = checkRuns.filter((r) => r.name === CI_CHECK_NAME && r.app?.slug === 'github-actions');
  if (ciRuns.length === 0) {
    reasons.push(`最新の head(${head?.slice(0, 7)})で CI の ${CI_CHECK_NAME} ジョブがまだありません`);
  } else if (!ciRuns.some((r) => r.status === 'completed' && r.conclusion === 'success')) {
    reasons.push(`最新の head で CI の ${CI_CHECK_NAME} ジョブが成功していません`);
  }
  for (const r of checkRuns) {
    if (r.status !== 'completed') {
      reasons.push(`チェック「${r.name}」が終わっていません(${r.status})`);
    } else if (!['success', 'neutral', 'skipped'].includes(r.conclusion)) {
      reasons.push(`チェック「${r.name}」が ${r.conclusion} です`);
    }
  }

  // Codex
  const codex = latestCodexState(comments);
  const code = codex?.code_review;
  if (!code || code.status == null) {
    reasons.push('Codex のコードレビューの記録がありません');
  } else {
    if (code.commit_sha !== head) {
      reasons.push(`Codex のレビューが最新の head ではありません(レビュー ${String(code.commit_sha).slice(0, 7)}、head ${head?.slice(0, 7)})`);
    }
    if (code.status !== 'completed') reasons.push(`Codex のコードレビューが完了していません(${code.status})`);
    else if (code.has_unresolved_findings !== false) reasons.push('Codex のコードレビューに未解決の指摘があります');
  }
  const sec = codex?.security_review;
  if (sec && sec.status != null) {
    if (sec.status !== 'completed') reasons.push(`Codex のセキュリティレビューが完了していません(${sec.status})`);
    if (sec.has_unresolved_findings === true) reasons.push('Codex のセキュリティレビューに未解決の指摘があります');
  }

  // 人のレビュー: 人ごとに最後の状態を見る
  const lastByUser = new Map();
  for (const r of reviews) {
    if (r.user?.type === 'Bot' || String(r.user?.login ?? '').endsWith('[bot]')) continue;
    if (!['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(r.state)) continue;
    lastByUser.set(r.user.login, r.state);
  }
  for (const [login, state] of lastByUser) {
    if (state === 'CHANGES_REQUESTED') reasons.push(`${login} さんが変更を求めています`);
  }

  // 画面を変えたらアクセシビリティレビューの記録
  const names = files.map((f) => f.filename);
  const screens = names.filter(isScreenFile);
  // 消しただけの記録は、変えた画面のレビューの記録にならない
  const records = files.filter((f) => /^docs\/a11y\/.+\.md$/.test(f.filename) && f.status !== 'removed');
  if (screens.length > 0 && records.length === 0) {
    reasons.push(
      `画面のファイルを変えています(${screens.slice(0, 3).join(', ')}${screens.length > 3 ? ' ほか' : ''})。` +
        'design:accessibility-review でレビューし docs/a11y/ に記録を足すか、マージを人に任せてください',
    );
  }

  return reasons;
}

export function gather(repo, number) {
  const pr = ghApi(`repos/${repo}/pulls/${number}`);
  const head = pr.head.sha;
  return {
    pr,
    checkRuns: ghApiAll(`repos/${repo}/commits/${head}/check-runs`, (r) => r.check_runs),
    comments: ghApiAll(`repos/${repo}/issues/${number}/comments`),
    reviews: ghApiAll(`repos/${repo}/pulls/${number}/reviews`),
    files: ghApiAll(`repos/${repo}/pulls/${number}/files`),
  };
}

/**
 * マージできない理由の一覧と、確かめた head のコミット。gh でつまずいたときも「マージしてよい」にはしない。
 * マージは、この head に固定して行う(確かめたあとに push された別のコミットをマージしない)
 */
export function checkMergeableAt(repo, number) {
  try {
    const g = gather(repo, number);
    return { reasons: evaluate(g), head: g.pr.head?.sha ?? null };
  } catch (e) {
    const detail = e.stderr ? String(e.stderr).trim() : e.message;
    return { reasons: [`PR #${number} の状態を GitHub から読めませんでした: ${detail}`], head: null };
  }
}

export function checkMergeable(repo, number) {
  return checkMergeableAt(repo, number).reasons;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const number = process.argv[2];
  const repo = process.argv[3] ?? defaultRepo();
  if (!number || !repo) {
    console.error('使い方: node scripts/merge-gate.mjs <PR番号> [owner/repo]');
    process.exit(1);
  }
  const { reasons, head } = checkMergeableAt(repo, number);
  if (reasons.length === 0) {
    console.log(`merge-gate: ${repo}#${number} はマージの条件を満たしています(head ${head})`);
    console.log(`マージ: gh pr merge ${number} --squash --match-head-commit ${head}`);
    process.exit(0);
  }
  console.log(`merge-gate: ${repo}#${number} はまだマージできません`);
  for (const r of reasons) console.log(`- ${r}`);
  process.exit(1);
}
