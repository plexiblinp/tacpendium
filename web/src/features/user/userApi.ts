import { fetchJSON } from "@/lib/api-client";
import type { CreateUserRequest, UpdateUserRequest, User, UserDeletionPreview } from "./types";

export const userApi = {
  list: (): Promise<User[]> => fetchJSON<User[]>("/api/users"),

  create: (req: CreateUserRequest): Promise<User> =>
    fetchJSON<User>("/api/users", {
      method: "POST",
      body: JSON.stringify(req),
    }),

  rename: (id: number, req: UpdateUserRequest): Promise<User> =>
    fetchJSON<User>(`/api/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(req),
    }),

  /** 消える件数と、消せるか(M61-01)。 */
  deletionPreview: (id: number): Promise<UserDeletionPreview> =>
    fetchJSON<UserDeletionPreview>(`/api/users/${id}/deletion-preview`),

  /** 利用者を完全に消す(M61-01)。成功は 204。 */
  remove: (id: number): Promise<void> =>
    fetchJSON<void>(`/api/users/${id}`, { method: "DELETE" }),
};
