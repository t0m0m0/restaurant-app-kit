#!/usr/bin/env node
// Wikidata(CC0)と日本語版ウィキペディアのカテゴリから日本のチェーン店の名前を集め、
// src/lib/chain/chain-list.json に書き出す。名前の選び方は src/lib/chain/chain-list.ts(SPEC.md の chain の節)
//
// 使い方:
//   1. NODE_USE_ENV_PROXY=1 node scripts/build-chain-list.mjs collect
//      Wikidata のクエリサービスに問い合わせて scripts/chain-list/candidates.json を作り直す(7〜8分かかる)。
//      ウィキペディアのカテゴリの記事名も、クエリサービスの MWAPI 経由で取る
//   2. node scripts/build-chain-list.mjs build
//      candidates.json と確認の結果(scripts/chain-list/decisions.json)から chain-list.json を作る。
//      確認していない名前は入れず、scripts/chain-list/undecided.json に書き出す。
//      undecided.json を見て、decisions.json に keep か drop を足し、もう一度 build する
//
// ホットペッパーのAPIで取った店名は規約で保存できないので使わない。hotpepper.jp のページも集めない
import { readFileSync, writeFileSync } from 'node:fs';

import { cleanCandidateName, selectChainNames } from '../src/lib/chain/chain-list.ts';

const DIR = new URL('./chain-list/', import.meta.url);
const CANDIDATES = new URL('candidates.json', DIR);
const DECISIONS = new URL('decisions.json', DIR);
const UNDECIDED = new URL('undecided.json', DIR);
const OUTPUT = new URL('../src/lib/chain/chain-list.json', import.meta.url);

// チェーンだけを集めた出典
const CHAIN_CLASSES = {
  Q18534542: 'レストランチェーン',
  Q18509232: 'ファストフードチェーン',
  Q18654742: 'ピザチェーン',
  Q910635: 'カラオケボックス',
};
const CHAIN_CATEGORIES = ['日本のピザチェーン', '日本の居酒屋', 'カラオケボックス・ルーム', '日本のファストフード店'];
// チェーンと単独店が混ざる出典
const MIXED_CATEGORIES = [
  'ラーメン店',
  '焼肉店',
  '日本の喫茶店',
  'カレー店',
  'ハンバーガー店',
  'ドーナツ店',
  'うどん・蕎麦屋',
  '日本の外食事業者',
];

const UA = 'chain-list-builder/0.1 (offline data build)';

async function sparql(query) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch('https://query.wikidata.org/sparql', {
      signal: AbortSignal.timeout(60000),
      method: 'POST',
      headers: {
        Accept: 'application/sparql-results+json',
        'User-Agent': UA,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: `query=${encodeURIComponent(query)}`,
    }).catch((e) => ({ ok: false, status: String(e), text: async () => '' }));
    if (res.ok) return (await res.json()).results.bindings;
    console.error('HTTP', res.status, (await res.text()).slice(0, 200));
    await new Promise((r) => setTimeout(r, 4000 * (attempt + 1)));
  }
  throw new Error('Wikidata のクエリに失敗しました');
}

const itemId = (uri) => uri.split('/').pop();
const splitAliases = (value) => (value ? value.split('|') : []);

/** Wikidata で、分類がチェーンのクラスで国が日本の項目。P279* で下位クラスをたどるとタイムアウトするので直接の分類だけ */
async function fromWikidataClasses() {
  const values = Object.keys(CHAIN_CLASSES).map((id) => `wd:${id}`).join(' ');
  const rows = await sparql(`SELECT ?item ?label (GROUP_CONCAT(DISTINCT ?alias; separator="|") AS ?aliases) WHERE {
    VALUES ?c { ${values} }
    ?item wdt:P31 ?c; wdt:P17 wd:Q17.
    ?item rdfs:label ?label FILTER(lang(?label)="ja")
    OPTIONAL { ?item skos:altLabel ?alias FILTER(lang(?alias)="ja") }
  } GROUP BY ?item ?label`);
  return rows.map((x) => ({
    title: x.label.value,
    item: itemId(x.item.value),
    label: x.label.value,
    aliases: splitAliases(x.aliases?.value),
  }));
}

/** カテゴリの記事名を取り、記事名から項目の日本語ラベルと別名を引く(1つのクエリでつなぐとタイムアウトする) */
async function fromCategory(category) {
  const titles = (
    await sparql(`SELECT ?title WHERE { SERVICE wikibase:mwapi { bd:serviceParam wikibase:endpoint "ja.wikipedia.org";
    wikibase:api "Generator"; mwapi:generator "categorymembers"; mwapi:gcmtitle "Category:${category}";
    mwapi:gcmlimit "max"; mwapi:gcmnamespace "0". ?title wikibase:apiOutput mwapi:title. } }`)
  ).map((x) => x.title.value);
  const rows = [];
  for (let i = 0; i < titles.length; i += 100) {
    const chunk = titles.slice(i, i + 100);
    const values = chunk.map((t) => `${JSON.stringify(t)}@ja`).join(' ');
    const found = new Map(
      (
        await sparql(`SELECT ?title ?item ?label (GROUP_CONCAT(DISTINCT ?alias; separator="|") AS ?aliases) WHERE {
      VALUES ?title { ${values} }
      ?article schema:name ?title; schema:isPartOf <https://ja.wikipedia.org/>; schema:about ?item.
      OPTIONAL { ?item rdfs:label ?label FILTER(lang(?label)="ja") }
      OPTIONAL { ?item skos:altLabel ?alias FILTER(lang(?alias)="ja") }
    } GROUP BY ?title ?item ?label`)
      ).map((x) => [x.title.value, x]),
    );
    for (const title of chunk) {
      const x = found.get(title);
      rows.push({
        title,
        item: x ? itemId(x.item.value) : undefined,
        label: x?.label?.value,
        aliases: splitAliases(x?.aliases?.value),
      });
    }
  }
  return rows;
}

async function collect() {
  const out = [];
  const add = (rows, source, kind) => {
    for (const r of rows) out.push({ ...r, source, kind });
    console.error(`${source}: ${rows.length} 件`);
  };
  add(await fromWikidataClasses(), 'wikidata:chain-class', 'chain');
  for (const c of CHAIN_CATEGORIES) add(await fromCategory(c), `jawiki:${c}`, 'chain');
  for (const c of MIXED_CATEGORIES) add(await fromCategory(c), `jawiki:${c}`, 'mixed');
  // 並びを決めておき、作り直したときの差分を読みやすくする
  out.sort((a, b) => a.source.localeCompare(b.source, 'ja') || a.title.localeCompare(b.title, 'ja'));
  writeFileSync(CANDIDATES, `${JSON.stringify(out, null, 1)}\n`);
  console.error(`${CANDIDATES.pathname}: ${out.length} 件`);
}

function build() {
  const candidates = JSON.parse(readFileSync(CANDIDATES, 'utf8'));
  const { keep = [], drop = [] } = JSON.parse(readFileSync(DECISIONS, 'utf8'));
  const decisions = Object.create(null);
  for (const name of keep) decisions[name] = 'keep';
  for (const name of drop) {
    if (decisions[name]) throw new Error(`decisions.json で「${name}」が keep と drop の両方にあります`);
    decisions[name] = 'drop';
  }
  const { names, undecided } = selectChainNames(candidates, decisions);

  // 名前ごとの出典(確認するときの手がかり)
  const sources = new Map();
  for (const c of candidates) {
    for (const raw of [c.title, c.label ?? '', ...c.aliases]) {
      const name = cleanCandidateName(raw);
      const list = sources.get(name) ?? new Set();
      list.add(`${c.source} ${c.title}`);
      sources.set(name, list);
    }
  }

  const body = {
    sources: [
      'https://www.wikidata.org/ (CC0)',
      ...CHAIN_CATEGORIES.concat(MIXED_CATEGORIES).map((c) => `https://ja.wikipedia.org/wiki/Category:${c}`),
    ],
    brands: names,
  };
  writeFileSync(OUTPUT, `${JSON.stringify(body, null, 2)}\n`);
  writeFileSync(
    UNDECIDED,
    `${JSON.stringify(
      undecided.map((u) => ({ ...u, sources: [...(sources.get(u.name) ?? [])] })),
      null,
      1,
    )}\n`,
  );
  console.log(`${OUTPUT.pathname}: ${names.length} 件`);
  console.log(`${UNDECIDED.pathname}: 確認していない名前 ${undecided.length} 件`);
}

const command = process.argv[2];
if (command === 'collect') await collect();
else if (command === 'build') build();
else {
  console.error('使い方: node scripts/build-chain-list.mjs collect | build');
  process.exit(1);
}
