// 現在地から店までの直線距離の計算と、カードに出す表示の形(フェーズ10)。
// React やネットワークに依存しない純粋関数にする。

export type LatLng = { lat: number; lng: number };

export type DistanceLabel = {
  /** 画面に出す文言(例: 「現在地から 350m」) */
  text: string;
  /** 読み上げの文言(例: 「現在地から直線で350メートル」) */
  accessibilityLabel: string;
};

/** 2点の直線距離(メートル) */
export function distanceMeters(_a: LatLng, _b: LatLng): number {
  throw new Error('not implemented');
}

/** 現在地から店までの直線距離(メートル)。店の lat か lng がなければ undefined */
export function distanceToShop(_origin: LatLng, _shop: { lat?: number; lng?: number }): number | undefined {
  throw new Error('not implemented');
}

/** 距離を表示と読み上げの文言にする。1000m 未満は10m単位、1000m 以上は0.1km単位に四捨五入する */
export function formatDistance(_meters: number): DistanceLabel {
  throw new Error('not implemented');
}
