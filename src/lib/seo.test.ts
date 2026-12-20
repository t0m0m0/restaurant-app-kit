import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import {
  OG_IMAGE_PATH,
  PAGES,
  SITE_DESCRIPTION,
  SITE_ORIGIN,
  buildRobotsTxt,
  buildSitemapXml,
  documentTitle,
  indexableUrls,
  pageMetadata,
  serializeJsonLd,
  websiteJsonLd,
  type PageName,
} from './seo';
import { SITE_NAME } from '@/components/site-name';

const ROOT = join(__dirname, '..', '..');
const APP_DIR = join(ROOT, 'app');

// SPEC.md のフェーズ9: 検索エンジンに載せるページ
const INDEXABLE: Record<string, string> = {
  index: '/',
  about: '/about',
  'about-revenue': '/about-revenue',
  privacy: '/privacy',
  licenses: '/licenses',
  support: '/support',
};

const NOINDEX: PageName[] = [
  'area/[level]',
  'filters/[kind]',
  'filters/flags',
  'results',
  'shop/[id]',
  'exclusions/index',
  'exclusions/[rule]',
  'rules/index',
  'rules/keywords',
  'rules/shops',
  'rules/brand-dictionary',
  '+not-found',
];

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}

// app/ の画面のファイル(_layout、+html、+middleware、API Routes を除く)を画面名にする
function screenFiles(): Map<string, string> {
  const screens = new Map<string, string>();
  for (const path of listFiles(APP_DIR)) {
    const rel = relative(APP_DIR, path).split('\\').join('/');
    if (!rel.endsWith('.tsx')) continue;
    if (rel.endsWith('+api.ts') || rel.startsWith('api/')) continue;
    const name = rel.replace(/\.tsx$/, '');
    if (name === '_layout' || name.endsWith('/_layout') || name === '+html') continue;
    screens.set(name, readFileSync(path, 'utf8'));
  }
  return screens;
}

describe('サイトの URL', () => {
  test('app.json の expo-router の origin と同じ', () => {
    const appJson = JSON.parse(readFileSync(join(ROOT, 'app.json'), 'utf8'));
    const router = appJson.expo.plugins.find(
      (plugin: unknown) => Array.isArray(plugin) && plugin[0] === 'expo-router',
    );
    expect(router[1].origin).toBe(SITE_ORIGIN);
  });
});

describe('documentTitle', () => {
  test('トップは「ジモトメシ | 地元の飲食店を検索」', () => {
    expect(documentTitle('ジモトメシ')).toBe('ジモトメシ | 地元の飲食店を検索');
  });

  test('ほかは「<題名> | ジモトメシ」', () => {
    expect(documentTitle('プライバシーポリシー')).toBe('プライバシーポリシー | ジモトメシ');
    expect(documentTitle('新宿の検索結果')).toBe('新宿の検索結果 | ジモトメシ');
  });
});

describe('検索エンジンに載せるページ', () => {
  test('トップ、このアプリについて、収益について、プライバシーポリシー、ライセンス、問い合わせの6つだけ', () => {
    const indexable = (Object.keys(PAGES) as PageName[]).filter(
      (name) => pageMetadata(name).robots === undefined,
    );
    expect(indexable.sort()).toEqual(Object.keys(INDEXABLE).sort());
    expect(indexableUrls().sort()).toEqual(
      Object.values(INDEXABLE)
        .map((path) => `${SITE_ORIGIN}${path}`)
        .sort(),
    );
  });

  test.each(Object.entries(INDEXABLE))('%s: title、説明、canonical、OGP、Twitter カードがある', (name, path) => {
    const page = PAGES[name as PageName];
    const metadata = pageMetadata(name as PageName);
    const url = `${SITE_ORIGIN}${path}`;
    const title = documentTitle(page.title);

    expect(metadata.title).toBe(title);
    expect(metadata.description).toBeTruthy();
    expect(metadata.description).not.toBe(SITE_DESCRIPTION);
    expect(metadata.alternates?.canonical).toBe(url);
    expect(metadata.robots).toBeUndefined();
    expect(metadata.openGraph).toEqual({
      title,
      description: metadata.description,
      url,
      siteName: 'ジモトメシ',
      locale: 'ja_JP',
      type: 'website',
      images: [`${SITE_ORIGIN}${OG_IMAGE_PATH}`],
    });
    expect(metadata.twitter).toEqual(expect.objectContaining({ card: 'summary' }));
  });

  test('ページごとの説明はほかのページと重ならない', () => {
    const descriptions = Object.keys(INDEXABLE).map((name) => pageMetadata(name as PageName).description);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });
});

describe('検索エンジンに載せないページ', () => {
  test('サイト共通の説明は空でない', () => {
    expect(SITE_DESCRIPTION.length).toBeGreaterThan(0);
  });

  test.each(NOINDEX)('%s: noindex で、canonical と og:url がない', (name) => {
    const metadata = pageMetadata(name);
    expect(metadata.title).toBe(documentTitle(PAGES[name].title));
    expect(metadata.description).toBe(SITE_DESCRIPTION);
    expect(metadata.robots).toEqual(expect.objectContaining({ index: false }));
    expect(metadata.alternates?.canonical).toBeUndefined();
    expect(metadata.openGraph?.url).toBeUndefined();
  });
});

describe('画面のファイル', () => {
  test('画面の一覧とファイルが過不足なく対応する', () => {
    expect([...screenFiles().keys()].sort()).toEqual(Object.keys(PAGES).sort());
  });

  test.each(Object.keys(PAGES))('%s: generateMetadata を export し、自分の画面名で pageMetadata を呼ぶ', (name) => {
    const source = screenFiles().get(name) ?? '';
    expect(source).toMatch(/export (async )?function generateMetadata\b|export const generateMetadata\b/);
    expect(source).toContain(`pageMetadata('${name}')`);
  });

  test('+html.tsx に title を書かない(generateMetadata の title と二重になるため)', () => {
    const html = readFileSync(join(APP_DIR, '+html.tsx'), 'utf8');
    expect(html).not.toMatch(/<title[\s>]/);
  });
});

describe('robots.txt', () => {
  test('すべてのクローラーに /api/ だけを禁止し、sitemap の URL を書く', () => {
    const lines = buildRobotsTxt().split('\n').map((line) => line.trim());
    expect(lines).toContain('User-agent: *');
    expect(lines).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`);
    expect(lines.filter((line) => line.startsWith('Disallow:'))).toEqual(['Disallow: /api/']);
  });
});

describe('sitemap.xml', () => {
  test('載せるページの URL だけを並べる', () => {
    const xml = buildSitemapXml();
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1]);
    expect(locs.sort()).toEqual(indexableUrls().sort());
    expect(xml).not.toContain('<lastmod>');
  });
});

// SPEC.md のフェーズ17: Google の検索結果のサイト名に使われる JSON-LD の WebSite
describe('JSON-LD の WebSite', () => {
  test('6つの項目だけを持ち、schema.org の WebSite で、name はアプリ名、言語は ja', () => {
    const jsonLd = websiteJsonLd();
    expect(Object.keys(jsonLd).sort()).toEqual(
      ['@context', '@type', 'alternateName', 'inLanguage', 'name', 'url'].sort(),
    );
    expect(jsonLd['@context']).toBe('https://schema.org');
    expect(jsonLd['@type']).toBe('WebSite');
    expect(jsonLd.name).toBe(SITE_NAME);
    expect(jsonLd.inLanguage).toBe('ja');
  });

  test('url はトップの canonical と同じ', () => {
    const canonical = pageMetadata('index').alternates?.canonical;
    expect(canonical).toBe(`${SITE_ORIGIN}/`);
    expect(websiteJsonLd().url).toBe(canonical);
  });

  test('alternateName は「じもとめし」「Jimoto Meshi」「jimoto-meshi.expo.app」の順で、最後はサイトのホスト名', () => {
    const { name, alternateName } = websiteJsonLd();
    expect(alternateName).toEqual(['じもとめし', 'Jimoto Meshi', 'jimoto-meshi.expo.app']);
    expect(alternateName[alternateName.length - 1]).toBe(new URL(SITE_ORIGIN).hostname);
    expect(alternateName).not.toContain(name);
    for (const value of alternateName) {
      expect(value.trim()).not.toBe('');
    }
  });

  test('serializeJsonLd の結果を JSON.parse すると websiteJsonLd() と同じになる', () => {
    expect(JSON.parse(serializeJsonLd(websiteJsonLd()))).toEqual(websiteJsonLd());
  });

  test('</script> を含む値でも結果に「<」がなく、JSON.parse すると元の値に戻る', () => {
    const value = {
      name: '</script><script>alert(1)</script>',
      list: ['a<b', '<!--', { nested: '</SCRIPT>' }],
    };
    const serialized = serializeJsonLd(value);
    expect(serialized).not.toContain('<');
    expect(JSON.parse(serialized)).toEqual(value);
  });

  test('+html.tsx の head に application/ld+json の script が1つだけあり、serializeJsonLd(websiteJsonLd()) を入れている', () => {
    const html = readFileSync(join(APP_DIR, '+html.tsx'), 'utf8');
    const scripts = [...html.matchAll(/type="application\/ld\+json"/g)];
    expect(scripts).toHaveLength(1);

    const start = html.indexOf('<head>');
    const end = html.indexOf('</head>');
    const position = scripts[0]?.index ?? -1;
    expect(start).toBeGreaterThanOrEqual(0);
    expect(position).toBeGreaterThan(start);
    expect(position).toBeLessThan(end);

    expect(html).toMatch(
      /dangerouslySetInnerHTML=\{\{\s*__html:\s*serializeJsonLd\(websiteJsonLd\(\)\)\s*\}\}/,
    );
    expect(html).toMatch(/from '@\/lib\/seo'/);
  });
});
