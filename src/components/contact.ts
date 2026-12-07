// 問い合わせ先。サポートの画面(app/support.tsx)とプライバシーポリシーに載せる。
// 問い合わせフォーム(Google フォーム)の URL を入れる。空のあいだは、問い合わせ先の欄を出さない。
// フォームで受け取る項目(本文と、任意の返信用メールアドレス)を変えたら、プライバシーポリシーの「問い合わせ」も直す
export const CONTACT_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSf69bBpPazP11WWw1Gvqhqly9QoVGn_6juMb38My1I338xlpw/viewform';

// 問い合わせフォームの本文の項目のID(entry.<数字>)。店舗詳細の「チェーン店として報告」で、本文に報告の文と店舗IDを事前入力する。
// フォームの編集画面の「事前入力した URL を取得」で本文に何か入れて URL を作り、その URL の entry.<数字> を入れる。
// 空のあいだは、報告のボタンを出さない
export const CONTACT_FORM_BODY_ENTRY_ID = 'entry.238239469';
