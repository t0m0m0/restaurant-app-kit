// 読み込み中、エラー、0件の状態の表示
import { ActivityIndicator, View } from 'react-native';

import { readableContent, spacing, useColors } from '@/theme';

import { Button } from './button';
import { ThemedText } from './themed-text';

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <View
      style={{
        ...readableContent,
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.md,
        padding: spacing.lg,
      }}
    >
      {children}
    </View>
  );
}

export function LoadingState({ label }: { label: string }) {
  const colors = useColors();
  return (
    <Frame>
      <ActivityIndicator color={colors.secondaryLabel} accessibilityLabel={label} />
      <ThemedText variant="subhead" accessibilityLiveRegion="polite">
        {label}
      </ThemedText>
    </Frame>
  );
}

export function MessageState({
  title,
  message,
  actionTitle,
  onAction,
}: {
  title: string;
  message?: string;
  actionTitle?: string;
  onAction?: () => void;
}) {
  return (
    <Frame>
      <ThemedText variant="headline" accessibilityRole="header" style={{ textAlign: 'center' }}>
        {title}
      </ThemedText>
      {message ? (
        <ThemedText variant="subhead" selectable style={{ textAlign: 'center' }}>
          {message}
        </ThemedText>
      ) : null}
      {actionTitle && onAction ? (
        <Button title={actionTitle} variant="secondary" onPress={onAction} />
      ) : null}
    </Frame>
  );
}
