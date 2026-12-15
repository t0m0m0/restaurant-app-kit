// 現在地を取れなかったときの案内。「この条件で探す」のすぐ上に出す(ホームと条件の変更の画面)
import { Linking, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { spacing, useColors } from '@/theme';

import { LOCATION_ERRORS, type LocationError } from './use-start-search';

export function LocationErrorMessage({ error }: { error: LocationError }) {
  const colors = useColors();
  return (
    <View style={{ gap: spacing.sm }} accessibilityLiveRegion="polite">
      <ThemedText selectable style={{ color: colors.error }}>
        {LOCATION_ERRORS[error]}
      </ThemedText>
      {error === 'denied' && process.env.EXPO_OS !== 'web' ? (
        <Button title="設定を開く" variant="secondary" onPress={() => Linking.openSettings()} />
      ) : null}
    </View>
  );
}
