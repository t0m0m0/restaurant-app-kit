// Web 版の SEO。画面ごとの title、description、canonical、OGP、robots と、robots.txt、sitemap.xml を作る。
// 画面のファイルが generateMetadata から pageMetadata(<画面名>) を返し、サーバーの HTML の head に入る。
// 店舗データはサーバーの HTML に入れない(hotpepper-api スキルの規約。SPEC.md のフェーズ9)
import type { Metadata } from 'expo-server';

import { SITE_NAME, SITE_TAGLINE } from '@/components/site-name';

/** 本番の Web 版の URL。app.json の expo-router の origin と同じにする */
export const SITE_ORIGIN = 'https://jimoto-meshi.expo.app';

/** 載せないページに使う説明 */
export const SITE_DESCRIPTION =
  'ジモトメシは、チェーン店や行かない店を除外して、地元の飲食店を探せる検索アプリです。';

/** OGP の画像。public/og-image.png */
export const OG_IMAGE_PATH = '/og-image.png';

/** app/ の画面の名前(ファイルのパスから .tsx を除いたもの)。_layout の Stack.Screen の name と同じ */
export type PageName =
  | 'index'
  | 'area/[level]'
  | 'filters/[kind]'
  | 'filters/flags'
  | 'results'
  | 'edit-conditions'
  | 'shop/[id]'
  | 'exclusions/index'
  | 'exclusions/[rule]'
  | 'rules/index'
  | 'rules/keywords'
  | 'rules/shops'
  | 'rules/brand-dictionary'
  | 'about'
  | 'licenses'
  | 'about-revenue'
  | 'privacy'
  | 'support'
  | '+not-found';

type Page = {
  /** ヘッダーの題名 */
  title: string;
  /** 検索エンジンに載せるかどうか(SPEC.md のフェーズ9)。載せるページには説明を書く */
  index: boolean;
  description?: string;
};

export const PAGES: Record<PageName, Page> = {
  index: {
    title: SITE_NAME,
    index: true,
    description:
      'チェーン店や行かない店を除外して、地元のお店を探せる飲食店検索アプリ。エリアか現在地から、予算やジャンルで探せます。除外するキーワードや店は自分で決められ、端末の中にだけ保存します。',
  },
  'area/[level]': { title: 'エリア', index: false },
  'filters/[kind]': { title: '絞り込み', index: false },
  'filters/flags': { title: 'こだわり', index: false },
  results: { title: '検索結果', index: false },
  'edit-conditions': { title: '条件を変更', index: false },
  'shop/[id]': { title: '店舗詳細', index: false },
  'exclusions/index': { title: 'いつも除外するお店', index: false },
  'exclusions/[rule]': { title: '除外した店', index: false },
  'rules/index': { title: '除外ルール', index: false },
  'rules/keywords': { title: '除外するキーワード', index: false },
  'rules/shops': { title: '個別に除外した店', index: false },
  'rules/brand-dictionary': { title: 'チェーン店', index: false },
  about: {
    title: 'このアプリについて',
    index: true,
    description:
      'ジモトメシの案内。収益について、プライバシーポリシー、問い合わせ、ライセンスのページを開けます。',
  },
  licenses: {
    title: 'ライセンス',
    index: true,
    description:
      'ジモトメシが使っている店舗情報(ホットペッパーグルメ Webサービス)とオープンソースソフトウェアのライセンス表記です。',
  },
  'about-revenue': {
    title: '収益について',
    index: true,
    description:
      'ジモトメシが無料で使える理由と収益の得かた(予約ボタンのアフィリエイトリンクとバナー広告)、しないこと、計測することを説明します。',
  },
  privacy: {
    title: 'プライバシーポリシー',
    index: true,
    description:
      'ジモトメシのプライバシーポリシー。端末の中にだけ保存するもの、検索のときに送るもの、位置情報の使い方、アクセスの記録などを説明します。',
  },
  support: {
    title: '問い合わせ',
    index: true,
    description: 'ジモトメシへの質問、不具合の報告、要望の送り先と、お店の情報についての問い合わせ先です。',
  },
  '+not-found': { title: 'ページが見つかりません', index: false },
};

/** ブラウザのタブと検索結果に出す title。トップはアプリ名と説明、ほかは「<題名> | アプリ名」 */
export function documentTitle(screenTitle: string): string {
  return screenTitle === SITE_NAME ? `${SITE_NAME} | ${SITE_TAGLINE}` : `${screenTitle} | ${SITE_NAME}`;
}

// 載せるページのパス。画面名から作る(index はトップ)
function pagePath(name: PageName): string {
  return name === 'index' ? '/' : `/${name}`;
}

const INDEXABLE_PAGES = (Object.keys(PAGES) as PageName[]).filter((name) => PAGES[name].index);

/** 画面の head に入れるメタデータ。画面のファイルの generateMetadata から返す */
export function pageMetadata(name: PageName): Metadata {
  const page = PAGES[name];
  const title = documentTitle(page.title);

  if (!page.index) {
    return { title, description: SITE_DESCRIPTION, robots: { index: false, follow: true } };
  }

  const description = page.description ?? SITE_DESCRIPTION;
  const url = `${SITE_ORIGIN}${pagePath(name)}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      locale: 'ja_JP',
      type: 'website',
      images: [`${SITE_ORIGIN}${OG_IMAGE_PATH}`],
    },
    twitter: { card: 'summary', title, description },
  };
}

/** 載せるページの URL(サイトの URL + パス) */
export function indexableUrls(): string[] {
  return INDEXABLE_PAGES.map((name) => `${SITE_ORIGIN}${pagePath(name)}`);
}

// noindex のページは禁止しない(禁止すると noindex が読まれない)。
// /api/ を禁止するのは、クローラーが検索プロキシ経由でホットペッパーを呼ばないようにするため
export function buildRobotsTxt(): string {
  return ['User-agent: *', 'Disallow: /api/', '', `Sitemap: ${SITE_ORIGIN}/sitemap.xml`, ''].join('\n');
}

// 更新日(lastmod)は、正しい日付を持っていないので書かない
export function buildSitemapXml(): string {
  const urls = indexableUrls().map((url) => `  <url><loc>${url}</loc></url>`);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

/** JSON-LD の WebSite(SPEC.md のフェーズ17)。Google の検索結果のサイト名に使われる */
export type WebsiteJsonLd = {
  '@context': 'https://schema.org';
  '@type': 'WebSite';
  name: string;
  alternateName: string[];
  url: string;
  inLanguage: 'ja';
};

/** サイト全体を表す WebSite。app/+html.tsx が head に入れる */
export function websiteJsonLd(): WebsiteJsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    // 読みのひらがな、ローマ字、Google が最後の候補に勧めているサブドメイン
    alternateName: ['じもとめし', 'Jimoto Meshi', new URL(SITE_ORIGIN).hostname],
    url: `${SITE_ORIGIN}${pagePath('index')}`,
    inLanguage: 'ja',
  };
}

/** script に入れる JSON の文字列。「<」を \u003c にして、値に </script> があっても script が途中で終わらないようにする */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
