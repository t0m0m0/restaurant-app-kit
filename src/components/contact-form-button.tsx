// 問い合わせフォームを開くボタン。サポートの画面とプライバシーポリシーで使う。
// フォームの URL(CONTACT_FORM_URL)が空のあいだは何も出さない
import * as WebBrowser from 'expo-web-browser';

import { Button } from './button';
import { CONTACT_FORM_URL } from './contact';

export function ContactFormButton() {
  if (!CONTACT_FORM_URL) return null;
  return (
    <Button
      title="問い合わせフォームを開く"
      variant="secondary"
      accessibilityHint="ブラウザで問い合わせフォームを開きます"
      onPress={() => void WebBrowser.openBrowserAsync(CONTACT_FORM_URL)}
    />
  );
}
