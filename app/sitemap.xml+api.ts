// /sitemap.xml。載せるページだけを並べる。中身は src/lib/seo.ts が作る(SPEC.md のフェーズ9)
import { buildSitemapXml } from '@/lib/seo';

export function GET(): Response {
  return new Response(buildSitemapXml(), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
