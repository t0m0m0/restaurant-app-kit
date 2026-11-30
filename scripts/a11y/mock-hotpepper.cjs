// アクセシビリティ用のスクリーンショットを撮るときだけ、Expo の dev サーバーに --require で読み込む。
// ホットペッパー(webservice.recruit.co.jp)への fetch を架空のデータに差し替える。ほかの fetch はそのまま通す。
// 店名・住所などはすべて架空。写真は PHOTO_BASE が配る単色の仮画像。
//
// 本物の店舗データや写真をリポジトリのスクリーンショットに残さないために使う
// (hotpepper-api スキルの「取得した店舗データをファイルに保存しない」)。アプリからは読み込まない。
//
// 使い方(<LAN の IP> はシミュレーターとエミュレーターの両方から届くアドレス):
//   python3 -I scripts/a11y/make-photos.py /tmp/a11y-photos
//   python3 -I -m http.server 8090 --bind 0.0.0.0 --directory /tmp/a11y-photos
//   MOCK_PHOTO_BASE=http://<LAN の IP>:8090 \
//     NODE_OPTIONS="--require $PWD/scripts/a11y/mock-hotpepper.cjs" npx expo start
const PHOTO_BASE = process.env.MOCK_PHOTO_BASE || 'http://127.0.0.1:8090';

const LARGE = [
  { code: 'Z011', name: '東京' },
  { code: 'Z012', name: '神奈川' },
  { code: 'Z013', name: '埼玉' },
  { code: 'Z014', name: '千葉' },
];
const MIDDLE = {
  Z011: [
    { code: 'Y055', name: '新宿' },
    { code: 'Y030', name: '渋谷' },
    { code: 'Y005', name: '銀座・有楽町・新橋・築地・月島' },
    { code: 'Y010', name: '池袋' },
  ],
};
const SMALL = {
  Y055: [
    { code: 'X150', name: '東口・歌舞伎町方面' },
    { code: 'X151', name: '西口・都庁方面' },
    { code: 'X152', name: '南口・代々木方面' },
  ],
};

const BUDGETS = {
  B010: '501～1000円',
  B001: '1501～2000円',
  B002: '2001～3000円',
  B003: '3001～4000円',
  B008: '4001～5000円',
  B004: '5001～7000円',
};

// [名前, ジャンル, キャッチ, 予算コード(null は予算不明), 写真の番号(null は写真なし)]
const SHOPS = [
  ['炭火焼き とりのす 架空東口店', '居酒屋', '炭火で焼く焼き鳥と季節の日本酒', 'B002', 1],
  ['麺処 みどり架空', 'ラーメン', '鶏白湯と自家製麺', 'B010', 2],
  ['ビストロ ルーヴ・フィクション', 'イタリアン・フレンチ', '南仏の家庭料理とワイン', 'B008', 3],
  ['和食 さんぷる庵', '和食', '旬の魚と炊き込みご飯', 'B003', 4],
  ['カフェ テストの森', 'カフェ・スイーツ', '自家焙煎コーヒーと焼き菓子', 'B001', 5],
  ['韓国料理 架空食堂', '韓国料理', 'チーズタッカルビとサムギョプサル', 'B002', 6],
  ['餃子と酒場 ダミー', '居酒屋', '一口餃子と生ビール', null, 7],
  ['スパイスカレー 見本堂', 'カレー', '日替わりのあいがけカレー', 'B010', null],
  ['鉄板焼き 例題', '焼肉・ホルモン', '目の前で焼く黒毛和牛', 'B004', 8],
  ['中華そば 仮名屋', 'ラーメン', '昔ながらの醤油ラーメン', 'B010', 9],
  ['寿司 おためし', '和食', '職人が握るおまかせ', 'B004', 10],
  ['バル エヘンプロ', 'ダイニングバー・バル', 'タパスとクラフトビール', 'B002', 11],
];

// 総件数。12件の見本を繰り返して作る。13件目からは店名に番号を付けて、別の店として扱う。
// 「〇〇店」で終わる見本は「架空N号店」の支店として増やし、同じブランドの店が多い架空のチェーンにする
// (フェーズ3のチェーン判定を確かめるため)
const TOTAL = 247;

function shopName(i) {
  const baseName = SHOPS[i % SHOPS.length][0];
  if (i < SHOPS.length) return baseName;
  if (/\S+店$/.test(baseName)) return baseName.replace(/\S+店$/, `架空${i + 1}号店`);
  return `${baseName} ${i + 1}号`;
}

function shopJson(i) {
  const row = SHOPS[i % SHOPS.length];
  const [, genre, catchText, budgetCode, photoNo] = row;
  const name = shopName(i);
  const id = `J9${String(i + 1).padStart(8, '0')}`;
  const photo = photoNo
    ? {
        pc: {
          l: `${PHOTO_BASE}/${photoNo}.png`,
          m: `${PHOTO_BASE}/${photoNo}.png`,
          s: `${PHOTO_BASE}/${photoNo}.png`,
        },
        mobile: { l: `${PHOTO_BASE}/${photoNo}.png`, s: `${PHOTO_BASE}/${photoNo}.png` },
      }
    : undefined;
  return {
    id,
    name,
    name_kana: '',
    address: `東京都新宿区架空町${i + 1}-${i + 2}-${i + 3} テストビル${i + 1}F`,
    station_name: '新宿',
    large_area: { code: 'Z011', name: '東京' },
    middle_area: { code: 'Y055', name: '新宿' },
    small_area: { code: 'X150', name: '東口・歌舞伎町方面' },
    lat: 35.6896 + i * 0.0005,
    lng: 139.7006 + i * 0.0004,
    genre: { name: genre, catch: catchText, code: 'G001' },
    budget: budgetCode
      ? { code: budgetCode, name: BUDGETS[budgetCode], average: '' }
      : { code: '', name: '', average: '' },
    catch: `新宿駅から徒歩${i + 2}分 ${catchText}`,
    access: `JR新宿駅東口より徒歩${i + 2}分`,
    urls: { pc: `https://example.com/shops/${id}/` },
    ...(photo ? { photo } : {}),
    open: '月～金: 11:30～14:00、17:00～23:00 土、日、祝日: 11:30～22:00',
    close: '年末年始',
  };
}

function results(body) {
  return new Response(JSON.stringify({ results: { api_version: '1.30', ...body } }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

function mockResponse(url) {
  const p = url.searchParams;
  if (url.pathname.includes('/large_area/')) {
    return results({ results_available: LARGE.length, results_returned: String(LARGE.length), results_start: 1, large_area: LARGE });
  }
  if (url.pathname.includes('/middle_area/')) {
    const list = MIDDLE[p.get('large_area')] || [];
    return results({ results_available: list.length, results_returned: String(list.length), results_start: 1, middle_area: list });
  }
  if (url.pathname.includes('/small_area/')) {
    const list = SMALL[p.get('middle_area')] || [];
    return results({ results_available: list.length, results_returned: String(list.length), results_start: 1, small_area: list });
  }
  if (url.pathname.includes('/gourmet/') && p.has('name')) {
    // ブランド名での件数確認(/api/brand-count)。店名に name を含む架空の店を数える
    const name = p.get('name');
    let available = 0;
    for (let i = 0; i < TOTAL; i++) if (shopName(i).includes(name)) available++;
    return results({ results_available: available, results_returned: '0', results_start: 1 });
  }
  if (url.pathname.includes('/gourmet/') && p.has('id')) {
    // 店舗IDで1件(/api/shop。フェーズ5)。架空の店の ID は J9 + 通し番号。ほかの ID は該当なし
    const match = /^J9(\d{8})$/.exec(p.get('id'));
    const i = match ? Number(match[1]) - 1 : -1;
    const shops = i >= 0 && i < TOTAL ? [shopJson(i)] : [];
    return results({ results_available: shops.length, results_returned: String(shops.length), results_start: 1, shop: shops });
  }
  if (url.pathname.includes('/gourmet/')) {
    // start と count に合わせてページを返す(フェーズ2の追加取得と続きの読み込みを確かめるため)
    const start = Number(p.get('start') || 1);
    const count = Number(p.get('count') || 10);
    const shops = [];
    for (let i = start - 1; i < Math.min(start - 1 + count, TOTAL); i++) shops.push(shopJson(i));
    return results({ results_available: TOTAL, results_returned: String(shops.length), results_start: start, shop: shops });
  }
  return results({ error: [{ code: 3000, message: 'mock: unknown path' }] });
}

let realFetch = globalThis.fetch;
function mockFetch(input, init) {
  const href = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const url = new URL(href);
  if (url.hostname === 'webservice.recruit.co.jp') {
    console.log('[mock-hotpepper]', url.pathname);
    return Promise.resolve(mockResponse(url));
  }
  return realFetch(input, init);
}
// 後から fetch を入れ替えられても、差し替えが残るようにする
Object.defineProperty(globalThis, 'fetch', {
  configurable: true,
  get: () => mockFetch,
  set: (v) => {
    realFetch = v;
  },
});
console.log('[mock-hotpepper] enabled, photos from', PHOTO_BASE);
