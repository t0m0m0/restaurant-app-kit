// /robots.txt。中身は src/lib/seo.ts が作る(SPEC.md のフェーズ9)
import { buildRobotsTxt } from '@/lib/seo';

export function GET(): Response {
  return new Response(buildRobotsTxt(), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
