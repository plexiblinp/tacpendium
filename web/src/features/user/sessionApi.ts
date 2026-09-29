import { fetchJSON } from "@/lib/api-client";
import type { SelectUserRequest, SessionUser } from "./types";

/**
 * 利用者のセッション(M48-05)。
 *
 * ★選んだ利用者はサーバのセッション(Cookie tacpendium_user)に持つ。Cookie はサーバが
 * 付け、ブラウザが送るだけである。⇒ 画面は Cookie を読み書きしない(D-401 の前提を保つ)。
 */
export const sessionApi = {
  get: (): Promise<SessionUser> => fetchJSON<SessionUser>("/api/session/user"),

  select: (req: SelectUserRequest): Promise<SessionUser> =>
    fetchJSON<SessionUser>("/api/session/user", {
      method: "PUT",
      body: JSON.stringify(req),
    }),
};
