// 現在地から店までの直線距離の計算と、カードに出す表示の形(フェーズ10)。
// React やネットワークに依存しない純粋関数にする。

export type LatLng = { lat: number; lng: number };

export type DistanceLabel = {
  /** 画面に出す文言(例: 「現在地から 350m」) */
  text: string;
  /** 読み上げの文言(例: 「現在地から直線で350メートル」) */
  accessibilityLabel: string;
};

/** 地球の平均半径(メートル) */
const EARTH_RADIUS_METERS = 6_371_000;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** 2点の直線距離(メートル)。球面上の大円距離(haversine)で求める */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** 現在地から店までの直線距離(メートル)。店の lat か lng がなければ undefined */
export function distanceToShop(origin: LatLng, shop: { lat?: number; lng?: number }): number | undefined {
  if (shop.lat === undefined || shop.lng === undefined) return undefined;
  return distanceMeters(origin, { lat: shop.lat, lng: shop.lng });
}

/** 距離を表示と読み上げの文言にする。1000m 未満は10m単位、1000m 以上は0.1km単位に四捨五入する */
export function formatDistance(meters: number): DistanceLabel {
  const roundedMeters = Math.round(meters / 10) * 10;
  if (roundedMeters < 1000) {
    return { text: `現在地から ${roundedMeters}m`, accessibilityLabel: `現在地から直線で${roundedMeters}メートル` };
  }
  const km = (Math.round(meters / 100) / 10).toFixed(1);
  return { text: `現在地から ${km}km`, accessibilityLabel: `現在地から直線で${km}キロメートル` };
}
