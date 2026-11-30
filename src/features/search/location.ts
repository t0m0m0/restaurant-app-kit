// 現在地の取得。位置情報は検索プロキシに渡すだけで、端末にも保存しない
import * as Location from 'expo-location';

export type LocationResult =
  | { ok: true; lat: number; lng: number }
  | { ok: false; reason: 'denied' | 'unavailable' };

export async function getCurrentCoords(): Promise<LocationResult> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== Location.PermissionStatus.GRANTED) return { ok: false, reason: 'denied' };
  try {
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return { ok: true, lat: position.coords.latitude, lng: position.coords.longitude };
  } catch {
    // Android では「位置情報の精度」の確認ダイアログを断ると失敗する。
    // GPS だけでも現在地は取れるので、ダイアログを出さずにもう一度取る。
    // Balanced のままだと GPS を使わずに待ち続けるので、High にする
  }
  try {
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
      mayShowUserSettingsDialog: false,
    });
    return { ok: true, lat: position.coords.latitude, lng: position.coords.longitude };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}
