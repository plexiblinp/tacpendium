import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("./userApi", () => ({
  userApi: { list: vi.fn(), create: vi.fn(), rename: vi.fn() },
}));
vi.mock("./sessionApi", () => ({
  sessionApi: { get: vi.fn(), select: vi.fn() },
}));

import { queryKeys } from "@/lib/query-keys";
import { sessionApi } from "./sessionApi";
import { userApi } from "./userApi";
import { useCreateUser } from "./useUsers";
import type { User } from "./types";

// M48-05: 1 人 → 2 人になるときは、作る前の 1 人をセッションに選んでおく。
// ★選ばないと、2 人になった途端に「決まらない」(428)になり、作った本人が
// 選択の画面へ飛ばされる。今まで(自動で選んだ 1 人のまま続く)の挙動を保つための配線である。

function setup(before: User[]) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(queryKeys.users(), before);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, ...renderHook(() => useCreateUser(), { wrapper }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(userApi.create).mockResolvedValue({ id: 2, name: "ふたりめ" });
  vi.mocked(sessionApi.select).mockImplementation(async ({ userId }) => ({ userId }));
});

describe("useCreateUser(M48-05)", () => {
  it("作る前が 1 人なら、その 1 人をセッションに選ぶ", async () => {
    const { result, queryClient } = setup([{ id: 1, name: "default" }]);

    result.current.mutate({ name: "ふたりめ" });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(sessionApi.select).toHaveBeenCalledWith({ userId: 1 });
    expect(queryClient.getQueryData(queryKeys.session.user())).toEqual({ userId: 1 });
  });

  // ★選んでから作る(レビュー 中-2)。選ぶ段が失敗したら作らない⇒「作れたのに失敗と出る」が起きない。
  it("選ぶ段が失敗したら作らない", async () => {
    vi.mocked(sessionApi.select).mockRejectedValue(new Error("HTTP 500: boom"));
    const { result } = setup([{ id: 1, name: "default" }]);

    result.current.mutate({ name: "ふたりめ" });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(userApi.create).not.toHaveBeenCalled();
  });

  it("選ぶのは作るより前", async () => {
    const order: string[] = [];
    vi.mocked(sessionApi.select).mockImplementation(async ({ userId }) => {
      order.push("select");
      return { userId };
    });
    vi.mocked(userApi.create).mockImplementation(async () => {
      order.push("create");
      return { id: 2, name: "ふたりめ" };
    });
    const { result } = setup([{ id: 1, name: "default" }]);

    result.current.mutate({ name: "ふたりめ" });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(order).toEqual(["select", "create"]);
  });

  // ★2 人以上なら既に誰かを選んで操作している。選び直さない(他のタブの選択を上書きしない)。
  it("作る前が 2 人以上なら、セッションに触れない", async () => {
    const { result } = setup([
      { id: 1, name: "A" },
      { id: 3, name: "B" },
    ]);

    result.current.mutate({ name: "ふたりめ" });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(sessionApi.select).not.toHaveBeenCalled();
  });
});
