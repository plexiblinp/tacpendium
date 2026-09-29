import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";

import "@/lib/i18n";

vi.mock("./useUsers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./useUsers")>();
  return { ...actual, useUsers: vi.fn() };
});

// ★サーバのセッションの代役。同じブラウザのタブは同じ Cookie＝同じセッションを見るので、
// 本ファイルでは「作り直した Provider(＝再読み込み・別のタブ)」が同じ server を見る。
const server = vi.hoisted(() => ({ userId: null as number | null, users: [] as number[] }));
vi.mock("./sessionApi", () => ({
  sessionApi: {
    get: vi.fn(async () => ({
      userId:
        server.userId !== null && server.users.includes(server.userId)
          ? server.userId
          : server.users.length === 1
            ? server.users[0]
            : null,
    })),
    select: vi.fn(async ({ userId }: { userId: number }) => {
      server.userId = userId;
      return { userId };
    }),
  },
}));

// 428 の購読を捕まえる(本物の fetch 包みは lib/http-interceptor.test.ts が見る)。
const interceptor = vi.hoisted(() => ({ listener: null as (() => void) | null }));
vi.mock("@/lib/http-interceptor", () => ({
  onCurrentUserRequired: (listener: () => void) => {
    interceptor.listener = listener;
    return () => {
      interceptor.listener = null;
    };
  },
}));

import CurrentUserProvider, { useCurrentUser } from "./CurrentUserProvider";
import { sessionApi } from "./sessionApi";
import { useUsers } from "./useUsers";
import type { User } from "./types";

const mockedUseUsers = vi.mocked(useUsers);

function setUsers(users: User[] | undefined, isLoading = false) {
  server.users = users?.map((u) => u.id) ?? [];
  mockedUseUsers.mockReturnValue({
    data: users,
    isLoading,
  } as unknown as ReturnType<typeof useUsers>);
}

const TWO_USERS: User[] = [
  { id: 1, name: "A" },
  { id: 2, name: "B" },
];

/** 選択中の利用者と選び直しボタンを出すだけの覗き窓。 */
function Probe() {
  const { current, reselect } = useCurrentUser();
  return (
    <div>
      <span data-testid="current">{current?.name ?? "(なし)"}</span>
      <button type="button" onClick={reselect}>
        選び直す
      </button>
    </div>
  );
}

function renderProvider(children: ReactNode = <Probe />) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <CurrentUserProvider>{children}</CurrentUserProvider>
    </QueryClientProvider>,
  );
  return { ...view, queryClient };
}

beforeEach(() => {
  vi.clearAllMocks();
  server.userId = null;
  server.users = [];
  interceptor.listener = null;
});

describe("CurrentUserProvider", () => {
  // ★§5.1-9（重大 §9-3）: 利用者が 1 人なら選択画面を出さない(FR502)。
  // ★選ばない(PUT しない)⇒ 1 人で使う間は Cookie も付かない(M48-05)。
  it("利用者が 1 人なら選択画面を出さず、その 1 人で開く(選ぶ API は呼ばない)", async () => {
    setUsers([{ id: 1, name: "default" }]);
    renderProvider();

    expect(await screen.findByTestId("current")).toBeTruthy();
    expect(screen.getByTestId("current").textContent).toBe("default");
    expect(screen.queryByTestId("user-select-title")).toBeNull();
    expect(sessionApi.select).not.toHaveBeenCalled();
  });

  // §5.1-10
  it("利用者が 2 人以上でセッションが無ければ選択画面を出す", async () => {
    setUsers(TWO_USERS);
    renderProvider();

    expect(await screen.findByTestId("user-select-title")).toBeTruthy();
    expect(screen.queryByTestId("current")).toBeNull();
  });

  // ★選ぶ＝サーバのセッションに持つ(M48-05 §4.1)。
  it("選ぶとサーバのセッションへ送り、アプリ本体が出る", async () => {
    const user = userEvent.setup();
    setUsers(TWO_USERS);
    renderProvider();

    await user.click(await screen.findByTestId("user-select-item-2"));

    expect(sessionApi.select).toHaveBeenCalledWith({ userId: 2 });
    expect((await screen.findByTestId("current")).textContent).toBe("B");
    expect(screen.queryByTestId("user-select-title")).toBeNull();
  });

  // ★M48-05 の本題: 同じブラウザの別のタブ・再読み込み(＝作り直した Provider)は、
  // サーバのセッションを読んで選択画面を出さない。
  // ★撤回した仕様(D-401 の案 α「作り直すと選択画面へ戻る」)の逆である。
  it("作り直しても(再読み込み・別のタブ)選択画面へ戻らず、選んだ利用者で開く", async () => {
    const user = userEvent.setup();
    setUsers(TWO_USERS);
    const first = renderProvider();
    await user.click(await screen.findByTestId("user-select-item-2"));
    expect((await screen.findByTestId("current")).textContent).toBe("B");
    first.unmount();

    renderProvider();
    expect((await screen.findByTestId("current")).textContent).toBe("B");
    expect(screen.queryByTestId("user-select-title")).toBeNull();
  });

  // ★選び直しを押したときだけ選択画面へ戻る(M22-02 指示書 §4.8-5)。
  // 押しただけではサーバのセッションは変えない(選び終えたときに置き換える)。
  it("選び直しを押すと選択画面へ戻り、選んだ時点でセッションを置き換える", async () => {
    const user = userEvent.setup();
    setUsers(TWO_USERS);
    server.userId = 1;
    renderProvider();
    expect((await screen.findByTestId("current")).textContent).toBe("A");

    await user.click(screen.getByRole("button", { name: "選び直す" }));
    expect(screen.getByTestId("user-select-title")).toBeTruthy();
    expect(sessionApi.select).not.toHaveBeenCalled();

    await user.click(screen.getByTestId("user-select-item-2"));
    expect(sessionApi.select).toHaveBeenCalledWith({ userId: 2 });
    expect((await screen.findByTestId("current")).textContent).toBe("B");
  });

  // ★他のタブで選び直したら、このタブも「いま誰か」を引き直した時点で揃う
  // (即時の知らせは作らない＝§9.4-2 の (a)。引き直しはタブへ戻ったとき等)。
  // ★利用者が変わったら、利用者のスコープを持つ一覧を引き直す。
  it("他のタブで選び直した利用者に、引き直した時点で揃い、他の一覧も引き直す", async () => {
    setUsers(TWO_USERS);
    server.userId = 1;
    const { queryClient } = renderProvider();
    expect((await screen.findByTestId("current")).textContent).toBe("A");
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    server.userId = 2; // 他のタブが選び直した
    await act(async () => {
      await queryClient.refetchQueries({ queryKey: ["session", "user"] });
    });

    await waitFor(() => expect(screen.getByTestId("current").textContent).toBe("B"));
    await waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith(
        expect.objectContaining({ predicate: expect.any(Function) }),
      ),
    );
  });

  // ★無効(再起動・リストアで選んでいた利用者のセッションが消えた)⇒ 428 を受けて選択画面へ(§4.2)。
  it("428 を受けたら引き直し、決まらなければ選択画面へ戻る", async () => {
    setUsers(TWO_USERS);
    server.userId = 2;
    renderProvider();
    expect((await screen.findByTestId("current")).textContent).toBe("B");

    server.userId = null; // サーバが再起動した
    await act(async () => {
      interceptor.listener?.();
    });

    expect(await screen.findByTestId("user-select-title")).toBeTruthy();
  });

  // ★一覧が読めなくてもアプリを止めない(M22-02 からの挙動)。
  // 書き込みはサーバが決めるため、決まらなければ 428 で拒まれ、別の利用者としては保存されない。
  it("一覧が読めなくてもアプリを止めない", async () => {
    setUsers(undefined);
    renderProvider();

    expect(await screen.findByTestId("current")).toBeTruthy();
    expect(screen.queryByTestId("user-select-title")).toBeNull();
  });
});
