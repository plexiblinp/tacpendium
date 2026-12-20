import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";

import { sessionApi } from "./sessionApi";
import { userApi } from "./userApi";
import type {
  CreateUserRequest,
  SelectUserRequest,
  SessionUser,
  UpdateUserRequest,
  User,
  UserDeletionPreview,
} from "./types";

/**
 * useUsers は利用者の一覧を取得する。
 *
 * ★件数で「ユーザー選択を出すか」が決まる。1 人なら出さない(FR502)。
 */
export function useUsers() {
  return useQuery<User[]>({
    queryKey: queryKeys.users(),
    queryFn: () => userApi.list(),
    retry: false,
  });
}

/**
 * useSessionUser は「いま誰として操作するか」をサーバのセッションから読む(M48-05)。
 *
 * ★同じブラウザの他のタブで選び直すと、この値が変わる。他のタブへの即時の知らせは
 * 作らない(§9.4-2 の (a))——タブへ戻ったとき(既定の refetchOnWindowFocus)・
 * 再読み込み・428 を受けたときに引き直して揃う。書き込みは常にサーバの値で決まる。
 */
export function useSessionUser() {
  return useQuery<SessionUser>({
    queryKey: queryKeys.session.user(),
    queryFn: () => sessionApi.get(),
    retry: false,
  });
}

/**
 * useSelectUser は利用者を選ぶ・選び直す(M48-05)。
 *
 * ★サーバのセッションの利用者を置き換える⇒同じブラウザの全タブの次の操作がその利用者になる。
 */
export function useSelectUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: SelectUserRequest) => sessionApi.select(req),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.session.user(), data);
    },
  });
}

/**
 * useCreateUser は利用者を作る。★サーバ側で既定タグ 3 件も同時に生成される。
 *
 * ★1 人 → 2 人になるときは、作る前の 1 人をセッションに選んでおく(M48-05)。
 * 1 人の間はセッションが無くてもその 1 人として動く(FR502)が、2 人になった途端に
 * 「決まらない」になり、作った本人が選択の画面へ飛ばされるためである(今までの挙動を保つ)。
 * ★このタブ自身の追加操作に限る。リストア等の後に古い利用者を黙って選び直さない。
 * ★選んでから作る(M48-05 レビュー 中-2)。1 人の間は選ぶ PUT が必ず通る。作ってから選ぶと、
 * 選ぶ段が失敗したときに「作れたのに失敗と出る」(押し直すと同名で 409)と、作ってから選ぶまでの間に
 * 他のタブの書き込みが 428 になる窓が生まれる。
 */
export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (req: CreateUserRequest) => {
      const before = queryClient.getQueryData<User[]>(queryKeys.users());
      if (before?.length === 1) {
        queryClient.setQueryData(
          queryKeys.session.user(),
          await sessionApi.select({ userId: before[0].id }),
        );
      }
      return userApi.create(req);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.users() });
    },
  });
}

/**
 * useRenameUser は利用者の名前を変える（`DES-005` §5.16 の「編集」）。
 *
 * ★成功したら一覧を引き直す。`CurrentUserProvider` は選択中の利用者を
 * `users.find((u) => u.id === sessionUserId)` で導出しているため、引き直せば
 * ヘッダの利用者表示が新しい名前へ追随する（M22-08 §4.5-4）。
 * ★追随は「自動でそうなる」形であり、だからこそ壊れても気づけない。
 * テストで固定してある。
 *
 * ★重複名の 409・空名の 400 はサーバ側が既に返す（`internal/api/user/handler.go`）。
 * 画面はそれを見せるだけであり、検証を作り直さないこと（同 §4.5-3）。
 */
export function useRenameUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...req }: UpdateUserRequest & { id: number }) =>
      userApi.rename(id, req),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.users() });
    },
  });
}

/**
 * useUserDeletionPreview は利用者を消したときに消える件数と、消せるか ・理由を読む(M61-01)。
 *
 * ★id が null の間は取らない(確認のダイアログを開く前)。
 * ★消せるかの判定はサーバが持つ(自分自身 ・最後の 1 人 ・既定のプリセット)。画面で作り直さない。
 */
export function useUserDeletionPreview(id: number | null) {
  return useQuery<UserDeletionPreview>({
    queryKey: queryKeys.userDeletionPreview(id ?? 0),
    queryFn: () => userApi.deletionPreview(id as number),
    enabled: id !== null,
    retry: false,
  });
}

/**
 * useDeleteUser は利用者を完全に消す(M61-01)。
 *
 * ★成功したら一覧を引き直す(件数の口も先頭が users なので一緒に引き直す)。2 人 → 1 人になると、
 * 選ぶ画面 ・ヘッダの利用者表示は出なくなる(FR502。今の作りのまま)。
 */
export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => userApi.remove(id),
    onSuccess: async (_data, id) => {
      // ★消えた人を手元の一覧から先に外し、その人の件数を捨てる。外さずに一覧を無効化すると、
      //   取り直すまでその人の行が画面に残り、消えた人の件数を取りに行く(404)。
      queryClient.setQueryData<User[]>(queryKeys.users(), (prev) =>
        prev?.filter((u) => u.id !== id),
      );
      queryClient.removeQueries({ queryKey: queryKeys.userDeletionPreview(id), exact: true });
      await queryClient.invalidateQueries({ queryKey: queryKeys.users() });
    },
  });
}
