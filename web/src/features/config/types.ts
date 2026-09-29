export interface NetworkInfo {
  primaryLanIp: string;
  lanUrl: string;
}

export interface DefaultsInfo {
  characterId: number;
  presetId: number;
}

export interface ConfigResponse {
  server: {
    mode: string;
    port: number;
  };
  database: {
    path: string;
  };
  logging: {
    level: string;
    file: string;
    // file をログの書き込み側と同じ規則でサーバが解決した絶対パス(M48-04・CHANGE-251)。表示専用で、PUT では送らない。
    // ★file を変えた直後の再起動待ちの間は、実際の書き込み先(起動時に決まる)と一致しない。
    // 解決できなかったときは空文字 ⇒ 画面は file へ戻す。
    resolvedFile?: string;
    maxSizeMb: number;
    maxBackups: number;
    maxAgeDays: number;
  };
  security: {
    passwordEnabled: boolean;
  };
  network: NetworkInfo;
  defaults: DefaultsInfo;
  isInitialized: boolean;
  restartRequired: boolean;
}

export interface UpdateConfigRequest {
  server?: {
    mode?: string;
    port?: number;
  };
  database?: {
    path?: string;
  };
  logging?: {
    level?: string;
    file?: string;
    maxSizeMb?: number;
    maxBackups?: number;
    maxAgeDays?: number;
  };
  security?: {
    passwordEnabled?: boolean;
  };
  defaults?: {
    characterId?: number;
    presetId?: number;
  };
}
