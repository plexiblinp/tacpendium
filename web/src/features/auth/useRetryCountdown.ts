import { useEffect, useState } from "react";

import { AuthApiError, HTTP_TOO_MANY_REQUESTS } from "./authApi";

/** 照合を一時的に受け付けない(429)状態の、画面向けの読み。 */
export interface RetryCountdown {
  /** 直近の失敗が 429 か(M53-03)。 */
  tooMany: boolean;
  /** 待ちが明けるまでの残り秒。0 なら押してよい。★待ち時間が分からない 429 では 0 のまま。 */
  remaining: number;
}

const TICK_MS = 1000;

/**
 * useRetryCountdown は mutation の error が 429 なら、Retry-After の秒から数え下げる(M53-03 §9.4-3 の決定 (a))。
 *
 * ★残りが 0 になるまで、呼び手は送信ボタンを押せなくする(押してもサーバは同じ 429 を返すだけである)。
 * ★数え下げの起点は error が変わった時点である(同じ 429 が来るたびに数え直す)。
 */
export function useRetryCountdown(error: unknown): RetryCountdown {
  const tooMany = error instanceof AuthApiError && error.status === HTTP_TOO_MANY_REQUESTS;
  const seconds = tooMany ? error.retryAfterSeconds : null;
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (seconds === null || seconds <= 0) {
      setRemaining(0);
      return;
    }
    const deadline = Date.now() + seconds * TICK_MS;
    setRemaining(seconds);
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / TICK_MS));
      setRemaining(left);
      if (left === 0) window.clearInterval(id);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [error, seconds]);

  return { tooMany, remaining };
}
