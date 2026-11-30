import { normalizeText } from './normalize';

describe('normalizeText', () => {
  test('全角の英数字と記号を半角にそろえる', () => {
    expect(normalizeText('ＢＡＲ　１２３')).toBe(normalizeText('BAR 123'));
    expect(normalizeText('ＢＡＲ１２３')).toBe('BAR123');
  });

  test('半角カナを全角にそろえる(濁点を含む)', () => {
    expect(normalizeText('ｲｻﾞｶﾔ')).toBe(normalizeText('イザカヤ'));
  });

  test('カタカナとひらがなを同じものとして扱う', () => {
    expect(normalizeText('イザカヤ')).toBe(normalizeText('いざかや'));
    expect(normalizeText('ラーメン')).toBe(normalizeText('らーめん'));
    expect(normalizeText('ヴィーガン')).toBe(normalizeText('ゔぃーがん'));
  });

  test('半角カナ、全角カナ、ひらがなが同じになる', () => {
    const forms = ['ﾗｰﾒﾝ', 'ラーメン', 'らーめん'].map(normalizeText);

    expect(new Set(forms).size).toBe(1);
  });

  test('空白(半角、全角、タブ、改行)を除く', () => {
    expect(normalizeText(' 鳥 貴族 ')).toBe('鳥貴族');
    expect(normalizeText('鳥　貴族')).toBe('鳥貴族');
    expect(normalizeText('鳥\t貴\n族')).toBe('鳥貴族');
  });

  test('漢字はそのまま残す', () => {
    expect(normalizeText('居酒屋')).toBe('居酒屋');
  });

  test('空文字と空白だけの文字列は空文字になる', () => {
    expect(normalizeText('')).toBe('');
    expect(normalizeText(' 　 ')).toBe('');
  });
});
