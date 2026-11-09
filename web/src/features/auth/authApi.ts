import type {
  AuthErrorResponse,
  AuthStatus,
  LoginRequest,
  SetPasswordRequest,
} from "./types";

/** 照合を一時的に受け付けないときの HTTP ステータス(M53-03)。 */
export const HTTP_TOO_MANY_REQUESTS = 429;

/**
 * AuthApiError は認証経路の失敗を status 付きで運ぶ。
 *
 * fetchJSON(lib/api-client.ts)は status を文字列へ埋め込むため分岐できない。
 * features/tag の TagApiError と同じ形にしてある。
 */
export class AuthApiError extends Error {
  status: number;
  body: AuthErrorResponse | null;
  /**
   * 429(照合を一時的に受け付けない。M53-03)のときの Retry-After の秒。
   * ★429 以外、またはヘッダが読めないときは null。
   */
  retryAfterSeconds: number | null;

  constructor(
    status: number,
    body: AuthErrorResponse | null,
    message: string,
    retryAfterSeconds: number | null = null,
  ) {
    super(message);
    this.status = status;
    this.body = body;
    this.retryAfterSeconds = retryAfterSeconds;
  }

  get code(): string | undefined {
    return this.body?.error.code;
  }
}

/**
 * parseRetryAfter は Retry-After の値を秒へ読む(M53-03)。
 * ★サーバは秒の整数だけを返す。日付の形・負の値・読めない値は null(待ち時間が分からない)。
 */
export function parseRetryAfter(value: string | null): number | null {
  if (value === null) return null;
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  return Number.parseInt(trimmed, 10);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "same-origin",
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    let body: AuthErrorResponse | null = null;
    try {
      body = (await res.json()) as AuthErrorResponse;
    } catch {
      // JSON パース失敗時は body=null のまま
    }
    const retryAfter =
      res.status === HTTP_TOO_MANY_REQUESTS ? parseRetryAfter(res.headers.get("Retry-After")) : null;
    throw new AuthApiError(res.status, body, `HTTP ${res.status}`, retryAfter);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const authApi = {
  /** 認証状態を取得する。★保護対象外であり未認証でも読める。 */
  status: (): Promise<AuthStatus> => request<AuthStatus>("/api/auth/status"),

  /** 入場する。成功時はセッション Cookie が発行される(204・本文なし)。 */
  login: (req: LoginRequest): Promise<void> =>
    request<void>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(req),
    }),

  /** セッションを破棄する。冪等。 */
  logout: (): Promise<void> =>
    request<void>("/api/auth/logout", {
      method: "POST",
    }),

  /**
   * パスワードを設定・変更する。
   *
   * ★成功すると既存セッションが全破棄される(DES-002 §8.1 の 14)。
   * 変更した端末自身も切れるため、呼び出し側はログインへ戻す導線を出すこと。
   */
  setPassword: (req: SetPasswordRequest): Promise<void> =>
    request<void>("/api/auth/password", {
      method: "POST",
      body: JSON.stringify(req),
    }),
};
