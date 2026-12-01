// Web 版。react-native-web の Alert.alert は何もしないので、ブラウザの確認ダイアログを使う。
// ボタンの文言はブラウザが決める(OK とキャンセル)ので、confirmLabel は使わない
import type { ConfirmDestructiveOptions } from './confirm-destructive';

export type { ConfirmDestructiveOptions };

export function confirmDestructive({ title, message, onConfirm }: ConfirmDestructiveOptions): void {
  if (window.confirm(`${title}\n\n${message}`)) onConfirm();
}
