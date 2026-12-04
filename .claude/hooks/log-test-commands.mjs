#!/usr/bin/env node
// PostToolUse フック(Bash)。テストとチェックのコマンドを .claude/state/<セッション>.log に書き残す。
// コンパクションのあと、session-start.sh がこの記録を文脈に戻す(CLAUDE.md の「実行したテストコマンドを残す」)。
import { appendFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const TEST_COMMAND = /\b(jest|scripts\/check\.sh|check\.sh|tsc\s+--noEmit|npm\s+(run\s+)?(test|typecheck)|merge-gate\.mjs)\b/;

let raw = '';
process.stdin.on('data', (d) => (raw += d)).on('end', () => {
  try {
    const j = JSON.parse(raw);
    const command = String(j.tool_input?.command ?? '');
    if (!TEST_COMMAND.test(command)) return;
    const project = process.env.CLAUDE_PROJECT_DIR || j.cwd || process.cwd();
    const dir = path.join(project, '.claude', 'state');
    mkdirSync(dir, { recursive: true });
    const session = String(j.session_id ?? 'unknown').replace(/[^\w-]/g, '');
    const oneLine = command.replace(/\s*\n\s*/g, ' ⏎ ').slice(0, 300);
    appendFileSync(path.join(dir, `${session}.log`), `${new Date().toISOString()}\t${oneLine}\n`);
  } catch {
    // 記録できなくても作業は止めない
  }
});
