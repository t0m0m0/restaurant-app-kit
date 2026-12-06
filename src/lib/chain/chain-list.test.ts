import { cleanCandidateName, nameKind, selectChainNames, type ChainCandidate } from './chain-list';

function chain(title: string, extra: Partial<ChainCandidate> = {}): ChainCandidate {
  return { title, aliases: [], kind: 'chain', ...extra };
}

function mixed(title: string, extra: Partial<ChainCandidate> = {}): ChainCandidate {
  return { title, aliases: [], kind: 'mixed', ...extra };
}

describe('cleanCandidateName', () => {
  it('末尾の括弧書きを除く(半角と全角)', () => {
    expect(cleanCandidateName('土間土間 (居酒屋)')).toBe('土間土間');
    expect(cleanCandidateName('天狗（居酒屋）')).toBe('天狗');
  });

  it('途中の括弧は残す', () => {
    expect(cleanCandidateName('つぼ八(北海道) 本店')).toBe('つぼ八(北海道) 本店');
  });

  it('前後の空白を除き、続く空白を半角1つにする', () => {
    expect(cleanCandidateName('  ビッグ　 エコー ')).toBe('ビッグ エコー');
  });
});

describe('nameKind', () => {
  it.each(['株式会社かつや', 'モスフードサービス', 'ワタミホールディングス', 'すかいらーくグループ', 'マクドナルドジャパン', 'Zensho Holdings', '日本マクドナルド', 'ロイヤルコーポレーション', 'アークランドサービスフーズ'])(
    '%s は会社名',
    (name) => {
      expect(nameKind(name)).toBe('company');
    },
  );

  it('2文字以下は short。サロゲートペアの漢字も1文字と数える', () => {
    expect(nameKind('牛角')).toBe('short');
    expect(nameKind('FK')).toBe('short');
    expect(nameKind('𠮷兆')).toBe('short');
  });

  it('3文字以上で会社名でなければ ok', () => {
    expect(nameKind('鳥貴族')).toBe('ok');
    expect(nameKind('ビッグエコー')).toBe('ok');
  });
});

describe('selectChainNames: 自動で入れる名前', () => {
  it('チェーンの出典の、記事名、ラベル、別名を入れる', () => {
    const result = selectChainNames(
      [chain('土間土間 (居酒屋)', { label: '土間土間', aliases: ['どまどま'] }), chain('ビッグエコー')],
      {},
    );
    expect(result.names).toEqual(expect.arrayContaining(['土間土間', 'どまどま', 'ビッグエコー']));
    expect(result.names).toHaveLength(3);
    expect(result.undecided).toEqual([]);
  });

  it('1文字の名前は捨て、確認にも回さない', () => {
    const result = selectChainNames([chain('鳥貴族', { aliases: ['鳥'] })], {});
    expect(result.names).toEqual(['鳥貴族']);
    expect(result.undecided).toEqual([]);
  });

  it('同じ名前は1つにする', () => {
    const result = selectChainNames([chain('すき家'), chain('すき家', { label: 'すき家' })], {});
    expect(result.names).toEqual(['すき家']);
  });

  it('日本語の順に並べる', () => {
    const result = selectChainNames([chain('磯丸水産'), chain('サイゼリヤ'), chain('串カツ田中')], {});
    expect(result.names).toEqual([...result.names].sort((a, b) => a.localeCompare(b, 'ja')));
  });
});

describe('selectChainNames: 確認が要る名前', () => {
  it('混ざる出典にだけある名前は入れず、mixed として返す', () => {
    const result = selectChainNames([mixed('コメダ珈琲店')], {});
    expect(result.names).toEqual([]);
    expect(result.undecided).toEqual([{ name: 'コメダ珈琲店', reason: 'mixed' }]);
  });

  it('チェーンの出典にもある名前は、混ざる出典にあっても自動で入れる', () => {
    const result = selectChainNames([mixed('一風堂ラーメン'), chain('一風堂ラーメン')], {});
    expect(result.names).toEqual(['一風堂ラーメン']);
    expect(result.undecided).toEqual([]);
  });

  it('チェーンの出典でも、2文字以下は short、会社名は company として返す', () => {
    const result = selectChainNames([chain('牛角'), chain('株式会社かつや')], {});
    expect(result.names).toEqual([]);
    expect(result.undecided).toEqual(
      expect.arrayContaining([
        { name: '牛角', reason: 'short' },
        { name: '株式会社かつや', reason: 'company' },
      ]),
    );
    expect(result.undecided).toHaveLength(2);
  });

  it('混ざる出典の会社名と短い名前は、company と short を理由にする', () => {
    const result = selectChainNames([mixed('一蘭'), mixed('力の源ホールディングス')], {});
    expect(result.undecided).toEqual(
      expect.arrayContaining([
        { name: '一蘭', reason: 'short' },
        { name: '力の源ホールディングス', reason: 'company' },
      ]),
    );
  });
});

describe('selectChainNames: 確認の結果', () => {
  it('keep にした名前は、確認が要る名前でも入れる', () => {
    const result = selectChainNames([mixed('コメダ珈琲店'), chain('牛角')], { コメダ珈琲店: 'keep', 牛角: 'keep' });
    expect(result.names).toEqual(expect.arrayContaining(['コメダ珈琲店', '牛角']));
    expect(result.undecided).toEqual([]);
  });

  it('drop にした名前は、チェーンの出典の名前でも入れない', () => {
    const result = selectChainNames([chain('大甚本店'), chain('鳥貴族'), mixed('くら')], { 大甚本店: 'drop', くら: 'drop' });
    expect(result.names).toEqual(['鳥貴族']);
    expect(result.undecided).toEqual([]);
  });

  it('確認の結果は整えたあとの名前で引く', () => {
    const result = selectChainNames([mixed('天狗 (居酒屋)')], { 天狗: 'keep' });
    expect(result.names).toEqual(['天狗']);
  });
});
