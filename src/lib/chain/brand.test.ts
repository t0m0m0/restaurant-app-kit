import { extractBrand } from './brand';

describe('extractBrand: 支店名あり', () => {
  test.each([
    ['鳥貴族 新宿東口店', '鳥貴族'],
    ['磯丸水産 新宿三丁目店', '磯丸水産'],
    ['個室居酒屋 和民 新宿東口駅前店', '個室居酒屋 和民'],
    ['串カツ田中 2号店', '串カツ田中'],
    ['ＣＡＦＥ ＢＬＵＥ 渋谷支店', 'ＣＡＦＥ ＢＬＵＥ'],
  ])('「%s」から「%s」を取り出す', (name, brand) => {
    expect(extractBrand(name)).toBe(brand);
  });

  test('全角の空白で区切られた支店名も除く', () => {
    expect(extractBrand('磯丸水産　新宿三丁目店')).toBe('磯丸水産');
  });

  test('括弧で囲んだ支店名を除く', () => {
    expect(extractBrand('鳥貴族(新宿東口店)')).toBe('鳥貴族');
    expect(extractBrand('鳥貴族（新宿東口店）')).toBe('鳥貴族');
    expect(extractBrand('鳥貴族 (新宿東口店)')).toBe('鳥貴族');
  });

  test('前後の空白を除き、間の空白は半角1つにそろえる', () => {
    expect(extractBrand('  個室居酒屋　　和民  新宿店 ')).toBe('個室居酒屋 和民');
  });
});

describe('extractBrand: 本店', () => {
  test('空白のあとの「本店」を除く', () => {
    expect(extractBrand('らーめん大至 本店')).toBe('らーめん大至');
  });

  test('地名のついた本店を除く', () => {
    expect(extractBrand('天ぷら まきの 京都本店')).toBe('天ぷら まきの');
  });

  test('括弧で囲んだ本店を除く', () => {
    expect(extractBrand('らーめん大至(本店)')).toBe('らーめん大至');
  });
});

describe('extractBrand: 支店名なし', () => {
  test.each(['サイゼリヤ', 'すし処 まつ', 'ビストロ 青山'])('「%s」はそのまま', (name) => {
    expect(extractBrand(name)).toBe(name);
  });

  test('空の店名は空のまま', () => {
    expect(extractBrand('')).toBe('');
    expect(extractBrand('   ')).toBe('');
  });
});

describe('extractBrand: 店名の途中に「店」を含む', () => {
  test('途中の「店」では切らず、末尾の支店名だけを除く', () => {
    expect(extractBrand('喫茶店ルノアール 新宿店')).toBe('喫茶店ルノアール');
    expect(extractBrand('中華料理店 ほまれ 池袋店')).toBe('中華料理店 ほまれ');
  });

  test('支店名がなければ、途中に「店」があってもそのまま', () => {
    expect(extractBrand('中華料理店 ほまれ')).toBe('中華料理店 ほまれ');
    expect(extractBrand('店主の気まぐれ食堂')).toBe('店主の気まぐれ食堂');
  });

  test('空白で区切られていない「〇〇店」は店名の一部として残す', () => {
    // 「中華料理店」の「店」が支店名かどうかは区別できないので、切らない
    expect(extractBrand('中華料理店')).toBe('中華料理店');
    expect(extractBrand('街の洋食店')).toBe('街の洋食店');
  });

  test('店名が支店名の形の語だけなら、それ自体を残す', () => {
    // 除くと何も残らないので、切らない
    expect(extractBrand('本店')).toBe('本店');
    expect(extractBrand('(新宿店)')).toBe('(新宿店)');
  });
});

describe('extractBrand: 支店名の前の駅や出口を表す語', () => {
  test.each([
    ['四代目とりマル 新宿東口 ゴリラロード店', '四代目とりマル'],
    ['テスト酒場 渋谷駅前 センター街店', 'テスト酒場'],
    ['テスト酒場 池袋西口 本店', 'テスト酒場'],
    ['テスト酒場 新宿三丁目 末広通り店', 'テスト酒場'],
    ['テスト酒場 品川駅 港南店', 'テスト酒場'],
    ['テスト酒場 新宿東口(ゴリラロード店)', 'テスト酒場'],
  ])('「%s」から「%s」を取り出す', (name, brand) => {
    expect(extractBrand(name)).toBe(brand);
  });

  test('駅や出口を表す語が続けば、続くかぎり除く', () => {
    expect(extractBrand('テスト酒場 新宿駅 東口 ゴリラロード店')).toBe('テスト酒場');
  });

  test('地名だけの語は、ブランド名の一部と区別できないので残す', () => {
    expect(extractBrand('テスト酒場 池袋 サンシャイン店')).toBe('テスト酒場 池袋');
  });

  test('支店名がなければ、末尾の駅や出口を表す語も残す', () => {
    expect(extractBrand('酒場 新宿東口')).toBe('酒場 新宿東口');
  });

  test('除くと何も残らないときは、駅や出口を表す語を残す', () => {
    expect(extractBrand('新宿東口 ゴリラロード店')).toBe('新宿東口');
  });

  test('ブランド名の途中にある駅や出口を表す語は残す', () => {
    expect(extractBrand('個室居酒屋 和民 新宿東口駅前店')).toBe('個室居酒屋 和民');
    expect(extractBrand('酒場 東口 テスト 新宿店')).toBe('酒場 東口 テスト');
  });
});
