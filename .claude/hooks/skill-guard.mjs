#!/usr/bin/env node
// PreToolUse フック(Edit、Write、MultiEdit、NotebookEdit)。CLAUDE.md の「書く前にスキルを読む」を強制する。
// - ホットペッパーAPIまわり(src/lib/hotpepper/、app/api/、tests/api/、名前に hotpepper を含むファイル)は hotpepper-api
// - Expo のコード(app/、src/components/、src/features/、src/theme/、src の .tsx)は expo-overview
// - 画面(app/、src/components/、src/features/ の .tsx と src/theme/)は、SPEC.md の「UIとデザイン」のスキルを1つ以上
// 読んだかどうかはトランスクリプトで見る。コンパクションのあとは読み直しを求める(中身が文脈から落ちるため)。
// トランスクリプトが読めないときは止めない。
import { readFileSync } from 'node:fs';
import path from 'node:path';

const UI_SKILLS = ['expo-project-structure', 'expo-router', 'expo-data-fetching', 'expo-native-ui', 'expo-design-system', 'expo-ui', 'expo-animation', 'eas-hosting'];

export function requiredSkills(rel) {
  const req = [];
  if (/^(src\/lib\/hotpepper\/|app\/api\/|tests\/api\/)/.test(rel) || /hotpepper/i.test(path.basename(rel))) {
    req.push({ any: ['hotpepper-api'], label: 'hotpepper-api' });
  }
  const expo = /^app\//.test(rel) || /^src\/(components|features|theme)\//.test(rel) || /^src\/.*\.tsx$/.test(rel);
  if (expo) req.push({ any: ['expo-overview'], label: 'expo-overview' });
  const screen = (/^app\/.*\.tsx$/.test(rel) && !rel.startsWith('app/api/')) || /^src\/(components|features)\/.*\.tsx$/.test(rel) || /^src\/theme\//.test(rel);
  if (screen) req.push({ any: UI_SKILLS, label: `SPEC.md の「UIとデザイン」のスキル(${UI_SKILLS.join('、')})のどれか` });
  return req;
}

const skillBase = (name) => String(name ?? '').replace(/^\//, '').split(':').pop().trim();

/** トランスクリプト(JSONL)のうち、最後のコンパクションより後で読み込まれたスキルの名前 */
export function loadedSkills(transcript) {
  const lines = transcript.split('\n').filter(Boolean);
  let start = 0;
  lines.forEach((l, i) => {
    if (!l.includes('compact_boundary')) return;
    try {
      const j = JSON.parse(l);
      if (j.type === 'system' && j.subtype === 'compact_boundary') start = i + 1;
    } catch {
      // 壊れた行は境目として扱わない
    }
  });
  const loaded = new Set();
  // Skill の呼び出しは、成功した結果(tool_result)が返ってきたものだけ数える。プラグインがなくて失敗した呼び出しは数えない
  const pending = new Map();
  for (const line of lines.slice(start)) {
    let j;
    try {
      j = JSON.parse(line);
    } catch {
      continue;
    }
    const content = j.message?.content;
    if (Array.isArray(content)) {
      for (const b of content) {
        if (b?.type === 'tool_use' && b.name === 'Skill') pending.set(b.id, skillBase(b.input?.skill));
        if (b?.type === 'tool_result' && pending.has(b.tool_use_id)) {
          const name = pending.get(b.tool_use_id);
          pending.delete(b.tool_use_id);
          if (b.is_error !== true && j.toolUseResult?.success !== false && !/^\s*<tool_use_error>/.test(JSON.stringify(b.content ?? '').replace(/^"/, ''))) {
            loaded.add(name);
          }
        }
        if (typeof b?.text === 'string') for (const m of b.text.matchAll(/<command-name>\/?([^<]+)<\/command-name>/g)) loaded.add(skillBase(m[1]));
      }
    } else if (typeof content === 'string') {
      for (const m of content.matchAll(/<command-name>\/?([^<]+)<\/command-name>/g)) loaded.add(skillBase(m[1]));
    }
    // コンパクションのあとに付け直されるスキルの中身(一覧の skill_listing は数えない)
    const at = j.attachment;
    if (at && typeof at.type === 'string' && /skill/i.test(at.type) && at.type !== 'skill_listing') {
      const text = JSON.stringify(at);
      for (const m of text.matchAll(/"(?:name|skill|skillName)":"([^"]+)"/g)) loaded.add(skillBase(m[1]));
    }
  }
  return loaded;
}

function main(raw) {
  let j;
  try {
    j = JSON.parse(raw);
  } catch {
    return 0;
  }
  const project = process.env.CLAUDE_PROJECT_DIR || j.cwd || process.cwd();
  const file = j.tool_input?.file_path || j.tool_input?.notebook_path;
  if (!file) return 0;
  const rel = path.relative(project, path.resolve(j.cwd || project, file)).split(path.sep).join('/');
  if (rel.startsWith('..')) return 0;
  const req = requiredSkills(rel);
  if (!req.length) return 0;

  let transcript;
  try {
    transcript = readFileSync(j.transcript_path, 'utf8');
  } catch {
    return 0;
  }
  const loaded = loadedSkills(transcript);
  const missing = req.filter((r) => !r.any.some((s) => loaded.has(s)));
  if (!missing.length) return 0;

  process.stderr.write(
    `skill-guard: ${rel} を書く前に、Skill ツールで次のスキルを読んでください(CLAUDE.md のワークフロー): ` +
      `${missing.map((m) => m.label).join(' / ')}。\n` +
      'コンパクションのあとは読み直しが要ります。スキルが一覧にないときは、推測で進めずに scripts/install-plugins.sh を実行し、Claude Code の再起動が必要だと伝えてください。\n',
  );
  return 2;
}

let raw = '';
process.stdin.on('data', (d) => (raw += d)).on('end', () => process.exit(main(raw)));
