// 取り消せない操作の前に確認する。iOS と Android は OS のアラート、Web は confirm-destructive.web.ts
import { Alert } from 'react-native';

export type ConfirmDestructiveOptions = {
  title: string;
  message: string;
  /** 実行するボタンの文言(例: 削除) */
  confirmLabel: string;
  onConfirm: () => void;
};

export function confirmDestructive({
  title,
  message,
  confirmLabel,
  onConfirm,
}: ConfirmDestructiveOptions): void {
  Alert.alert(title, message, [
    { text: 'キャンセル', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}
