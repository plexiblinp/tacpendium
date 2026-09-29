// アプリ内リストアの再起動を待つ(M42-03)。★純粋関数と、差し替え可能な部品で書く(単体テストのため)。

/** 1 回の問い合わせの結果。 */
export type PollResult =
  | { kind: "ok"; bootId: string }
  | { kind: "unauthorized" }
  | { kind: "unreachable" };

/**
 * isRestarted は、問い合わせの結果から「再起動が済んだ」と言えるかを返す。
 *
 * ★bootId が要求前と違えば済んだ。★401 も済んだとみなす —— セッションはメモリにしか無く、
 * 再起動で消える(パスワード有効時)。ページを読み込み直せばログイン画面が出る。
 * ★つながらない(再起動の最中)・同じ bootId(まだ落ちていない)は待つ。
 */
export function isRestarted(prevBootId: string, r: PollResult): boolean {
  switch (r.kind) {
    case "ok":
      return r.bootId !== "" && r.bootId !== prevBootId;
    case "unauthorized":
      return true;
    case "unreachable":
      return false;
  }
}

/** 再起動を待つ上限と間隔(ms)。 */
export const RESTART_WAIT_TIMEOUT_MS = 60_000;
export const RESTART_POLL_INTERVAL_MS = 1_000;

export interface WaitDeps {
  poll: () => Promise<PollResult>;
  sleep: (ms: number) => Promise<void>;
  now: () => number;
}

/** waitForRestart は再起動が済むか、上限に達するまで問い合わせを繰り返す。 */
export async function waitForRestart(
  prevBootId: string,
  deps: WaitDeps,
  timeoutMs = RESTART_WAIT_TIMEOUT_MS,
  intervalMs = RESTART_POLL_INTERVAL_MS,
): Promise<"restarted" | "timeout"> {
  const deadline = deps.now() + timeoutMs;
  for (;;) {
    await deps.sleep(intervalMs);
    const r = await deps.poll();
    if (isRestarted(prevBootId, r)) return "restarted";
    if (deps.now() >= deadline) return "timeout";
  }
}

/** pollBackups は GET /api/backups を 1 回問い合わせる(本番の poll)。 */
export async function pollBackups(): Promise<PollResult> {
  try {
    const res = await fetch("/api/backups", { credentials: "same-origin", cache: "no-store" });
    if (res.status === 401) return { kind: "unauthorized" };
    if (!res.ok) return { kind: "unreachable" };
    const body = (await res.json()) as { bootId?: string };
    return { kind: "ok", bootId: body.bootId ?? "" };
  } catch {
    return { kind: "unreachable" };
  }
}
