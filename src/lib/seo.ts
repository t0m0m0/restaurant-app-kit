// Web 版の SEO。画面ごとの title、description、canonical、OGP、robots と、robots.txt、sitemap.xml を作る。
// 画面のファイルが generateMetadata から pageMetadata(<画面名>) を返し、サーバーの HTML の head に入る。
// 店舗データはサーバーの HTML に入れない(hotpepper-api スキルの規約。SPEC.md のフェーズ9)
import type { Metadata } from 'expo-server';

import { SITE_NAME, SITE_TAGLINE } from '@/components/site-name';

/** 本番の Web 版の URL。app.json の expo-router の origin と同じにする */
export const SITE_ORIGIN = 'https://jimoto-meshi.expo.app';

/** 載せないページと、説明を書いていないページに使う説明 */
export const SITE_DESCRIPTION = '';

/** OGP の画像。public/og-image.png */
export const OG_IMAGE_PATH = '/og-image.png';

/** app/ の画面の名前(ファイルのパスから .tsx を除いたもの)。_layout の Stack.Screen の name と同じ */
export type PageName =
  | 'index'
  | 'area/[level]'
  | 'filters/[kind]'
  | 'filters/flags'
  | 'results'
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
  /** 検索エンジンに載せるかどうか。載せるページには説明を書く */
  index: boolean;
  description?: string;
};

export const PAGES: Record<PageName, Page> = {
  index: { title: SITE_NAME, index: true },
  'area/[level]': { title: 'エリア', index: false },
  'filters/[kind]': { title: '絞り込み', index: false },
  'filters/flags': { title: 'こだわり', index: false },
  results: { title: '検索結果', index: false },
  'shop/[id]': { title: '店舗詳細', index: false },
  'exclusions/index': { title: '除外の内訳', index: false },
  'exclusions/[rule]': { title: '除外した店', index: false },
  'rules/index': { title: '除外ルール', index: false },
  'rules/keywords': { title: '除外するキーワード', index: false },
  'rules/shops': { title: '除外した店', index: false },
  'rules/brand-dictionary': { title: 'チェーン店', index: false },
  about: { title: 'このアプリについて', index: true },
  licenses: { title: 'ライセンス', index: true },
  'about-revenue': { title: '収益について', index: true },
  privacy: { title: 'プライバシーポリシー', index: true },
  support: { title: '問い合わせ', index: true },
  '+not-found': { title: 'ページが見つかりません', index: false },
};

/** ブラウザのタブと検索結果に出す title。トップはアプリ名と説明、ほかは「<題名> | アプリ名」 */
export function documentTitle(_screenTitle: string): string {
  void SITE_TAGLINE;
  throw new Error('not implemented');
}

/** 画面の head に入れるメタデータ。画面のファイルの generateMetadata から返す */
export function pageMetadata(_name: PageName): Metadata {
  throw new Error('not implemented');
}

/** 載せるページの URL(サイトの URL + パス) */
export function indexableUrls(): string[] {
  throw new Error('not implemented');
}

export function buildRobotsTxt(): string {
  throw new Error('not implemented');
}

export function buildSitemapXml(): string {
  throw new Error('not implemented');
}
