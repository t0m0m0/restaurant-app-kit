// アプリの設定。フェーズ4で app/api/config+api.ts から取るようにする。
// それまではアフィリエイトをオフにしておく
import type { AppConfig } from '@/lib/links';

export const DEFAULT_APP_CONFIG: AppConfig = { affiliate: { enabled: false } };
