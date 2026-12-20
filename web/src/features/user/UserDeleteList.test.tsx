import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import "@/lib/i18n";

// M61-01 §5 の Vitest の行: ［削除］・確認のダイアログの件数 ・消せない理由 ・取得中 ・消した後の取り直し。
// ★userApi だけを差し替える。フック(useUsers / useUserDeletionPreview / useDeleteUser)は実物を通す
// ——「消した後に一覧と判定を取り直す」は queryKey の配線の上で成り立つため。
vi.mock("./userApi", () => ({
  userApi: {
    list: vi.fn(),
    create: vi.fn(),
    rename: vi.fn(),
    deletionPreview: vi.fn(),
    remove: vi.fn(),
  },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
// ★選んでいる利用者だけを差し替える(印の有無を見るため)。既定は「未選択」＝Provider の外と同じ。
const currentUser = vi.hoisted(() => ({ value: null as { id: number; name: string } | null }));
vi.mock("./CurrentUserProvider", () => ({
  useCurrentUser: () => ({ current: currentUser.value, multiUser: true, reselect: () => {} }),
}));

import type { User, UserDeletionPreview } from "./types";
import UserDeleteList from "./UserDeleteList";
import { userApi } from "./userApi";

const mockedApi = vi.mocked(userApi);

let users: User[];
let previews: Record<number, UserDeletionPreview>;


function renderList(opts: { current?: { id: number; name: string } } = {}) {
  currentUser.value = opts.current ?? null;
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <UserDeleteList />
    </QueryClientProvider>,
  );
}

const deletable = (over: Partial<UserDeletionPreview> = {}): UserDeletionPreview => ({
  tags: 4,
  myCombos: 2,
  presets: 1,
  playerCompareSessions: 3,
  deletable: true,
  reason: null,
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  users = [
    { id: 1, name: "ひとりめ" },
    { id: 2, name: "ふたりめ" },
  ];
  previews = {
    1: deletable({ deletable: false, reason: "self" }),
    2: deletable(),
  };
  mockedApi.list.mockImplementation(() => Promise.resolve(users));
  mockedApi.deletionPreview.mockImplementation((id) => Promise.resolve(previews[id]));
  mockedApi.remove.mockImplementation((id) => {
    users = users.filter((u) => u.id !== id);
    previews = { 1: deletable({ deletable: false, reason: "last_user" }) };
    return Promise.resolve();
  });
});

describe("M61-01 利用者の削除", () => {
  it("確認のダイアログに消える件数が出て、消すと一覧と判定を取り直す", async () => {
    const user = userEvent.setup();
    renderList();

    const button = await screen.findByTestId("settings-user-delete-2");
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
    await user.click(button);

    const counts = await screen.findByTestId("settings-user-delete-counts");
    expect(counts.textContent).toBe(
      "タグ 4 件 ・マイコンボの登録 2 件 ・カスタムプリセット 1 件も消えます。コンボとセットプレイは残ります。",
    );
    expect(screen.getByTestId("settings-user-delete-dialog-body").textContent).toContain("「ふたりめ」");
    // M67-01 §4.4: 他プレイヤー比較の記録の件数は別の 1 行(既存の文は変えない)。
    expect(screen.getByTestId("settings-user-delete-player-compare").textContent).toBe(
      "プレイヤー比較の記録 3 件も消えます。",
    );

    await user.click(screen.getByTestId("settings-user-delete-confirm"));

    await waitFor(() => expect(mockedApi.remove).toHaveBeenCalledWith(2));
    await waitFor(() => expect(screen.queryByTestId("settings-user-row-2")).toBeNull());
    expect(vi.mocked(toast.success)).toHaveBeenCalledWith("削除しました。");
    // ★2 人 → 1 人。残った人の判定は「最後の 1 人」へ取り直される(古い「自分自身」を残さない)。
    await waitFor(() =>
      expect(screen.getByTestId("settings-user-delete-reason-1").textContent).toBe(
        "最後の 1 人は削除できません。",
      ),
    );
    expect(mockedApi.list.mock.calls.length).toBeGreaterThanOrEqual(2);
    // ★消した後に、消えた人の件数を取りに行かない(閉じたダイアログは件数を取らない＝404 を出さない)。
    const removedAt = mockedApi.remove.mock.invocationCallOrder[0];
    const previewsOf2After = mockedApi.deletionPreview.mock.calls.filter(
      (c, i) => c[0] === 2 && mockedApi.deletionPreview.mock.invocationCallOrder[i] > removedAt,
    );
    expect(previewsOf2After).toEqual([]);
  });

  it("閉じる動きの間も、名前と件数を出し続ける(「確かめています」へ戻らない)", async () => {
    const user = userEvent.setup();
    renderList();
    const button = await screen.findByTestId("settings-user-delete-2");
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
    await user.click(button);
    await screen.findByTestId("settings-user-delete-counts");
    await user.click(screen.getByTestId("settings-user-delete-confirm"));
    // 消した直後(閉じる動きの最中を含む)に、確認の本文が「確かめています」へ戻っていない。
    await waitFor(() => expect(mockedApi.remove).toHaveBeenCalledWith(2));
    const body = screen.queryByTestId("settings-user-delete-dialog-body");
    if (body) {
      expect(body.textContent).not.toContain("削除できるか確かめています");
      expect(body.textContent).toContain("「ふたりめ」");
    }
  });

  it("やめると消さない", async () => {
    const user = userEvent.setup();
    renderList();
    const button = await screen.findByTestId("settings-user-delete-2");
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
    await user.click(button);
    await screen.findByTestId("settings-user-delete-counts");
    await user.click(screen.getByRole("button", { name: "キャンセル" }));
    await waitFor(() => expect(screen.queryByTestId("settings-user-delete-counts")).toBeNull());
    expect(mockedApi.remove).not.toHaveBeenCalled();
  });

  it.each([
    ["self", "現在のユーザーは削除できません。"],
    ["last_user", "最後の 1 人は削除できません。"],
    [
      "default_preset",
      "この人のプリセットが既定のプリセットになっています。設定で既定のプリセットを変えてから削除してください。",
    ],
  ] as const)("消せない理由 %s は［削除］を押せなくし、理由を出す", async (reason, text) => {
    previews[2] = deletable({ deletable: false, reason });
    renderList();
    const row = await screen.findByTestId("settings-user-row-2");
    await waitFor(() =>
      expect(within(row).getByTestId("settings-user-delete-reason-2").textContent).toBe(text),
    );
    expect((within(row).getByTestId("settings-user-delete-2") as HTMLButtonElement).disabled).toBe(true);
  });

  it("選んでいる人の行にだけ「現在のユーザー」の印が付く", async () => {
    renderList({ current: { id: 1, name: "ひとりめ" } });
    await screen.findByTestId("settings-user-row-2");
    expect(screen.getByTestId("settings-user-current-badge-1").textContent).toBe("現在のユーザー");
    expect(screen.queryByTestId("settings-user-current-badge-2")).toBeNull();
  });

  it("確かめている間は押せず、確かめている旨を出す", async () => {
    // ★応答を返さない＝取得中のまま(条件付きで描かれる部品の「取得中」の場面＝E-953)。
    mockedApi.deletionPreview.mockImplementation(() => new Promise(() => {}));
    renderList();
    const button = await screen.findByTestId("settings-user-delete-2");
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId("settings-user-delete-checking-2").textContent).toBe(
      "削除できるか確かめています...",
    );
    expect(screen.queryByTestId("settings-user-delete-reason-2")).toBeNull();
  });

  it("サーバが拒んだら理由を知らせ、一覧は変わらない", async () => {
    const user = userEvent.setup();
    mockedApi.remove.mockRejectedValue(
      new Error(
        'HTTP 409: {"error":{"code":"user_delete_default_preset","message":"server message"}}',
      ),
    );
    renderList();
    const button = await screen.findByTestId("settings-user-delete-2");
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
    await user.click(button);
    await screen.findByTestId("settings-user-delete-counts");
    await user.click(screen.getByTestId("settings-user-delete-confirm"));

    await waitFor(() => expect(vi.mocked(toast.error)).toHaveBeenCalled());
    expect(vi.mocked(toast.error).mock.calls[0][0]).toContain(
      "この人のプリセットが既定のプリセットになっています",
    );
    expect(screen.getByTestId("settings-user-row-2")).toBeTruthy();
  });

  // ★M69-01 §4.4(D-1437＝プレイヤー比較は画面が揃うまで見せない): 記録が 0 件なら比較の 1 行を出さない。
  //   1 件以上なら出す(上の 1 本目が 3 件で見ている)。件数の 1 行 ・取り返せない旨は今のまま出る。
  it("★M69-01 プレイヤー比較の記録が 0 件なら、確認に比較の 1 行を出さない", async () => {
    const user = userEvent.setup();
    previews = {
      1: deletable({ deletable: false, reason: "self" }),
      2: deletable({ playerCompareSessions: 0 }),
    };
    renderList();
    const button = await screen.findByTestId("settings-user-delete-2");
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
    await user.click(button);

    const counts = await screen.findByTestId("settings-user-delete-counts");
    expect(counts.textContent).toBe(
      "タグ 4 件 ・マイコンボの登録 2 件 ・カスタムプリセット 1 件も消えます。コンボとセットプレイは残ります。",
    );
    expect(screen.queryByTestId("settings-user-delete-player-compare")).toBeNull();
    const body = screen.getByTestId("settings-user-delete-dialog-body").textContent ?? "";
    expect(body).not.toContain("プレイヤー比較");
    expect(body).toContain("元に戻せません");
    expect((screen.getByTestId("settings-user-delete-confirm") as HTMLButtonElement).disabled).toBe(false);
  });

  it("★M69-01 プレイヤー比較の記録が 1 件なら、確認に比較の 1 行を出す(境界)", async () => {
    const user = userEvent.setup();
    previews = {
      1: deletable({ deletable: false, reason: "self" }),
      2: deletable({ playerCompareSessions: 1 }),
    };
    renderList();
    const button = await screen.findByTestId("settings-user-delete-2");
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
    await user.click(button);
    await screen.findByTestId("settings-user-delete-counts");
    expect(screen.getByTestId("settings-user-delete-player-compare").textContent).toBe(
      "プレイヤー比較の記録 1 件も消えます。",
    );
  });
});
