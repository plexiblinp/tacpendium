import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { onCurrentUserRequired } from "@/lib/http-interceptor";
import { queryKeys } from "@/lib/query-keys";
import UserSelectScreen from "./UserSelectScreen";
import { useSelectUser, useSessionUser, useUsers } from "./useUsers";
import type { User } from "./types";

interface CurrentUserValue {
  /** 選択中の利用者。未選択なら null。 */
  current: User | null;
  /**
   * 利用者が 2 人以上いるか。
   *
   * ★「誰として操作しているか」を画面へ出すかの判定に使う(ヘッダ表示＝指摘 ⑤)。
   * 1 人しかいない環境では選択画面も出さない(FR502)。同じ考え方で、
   * ヘッダにも出さない——1 人運用の画面はいままでと変わらないままにする。
   */
  multiUser: boolean;
  /** 選び直しを始める(選択画面へ戻す)。 */
  reselect: () => void;
}

// ★既定値は「1 人・未選択」。Provider の外で描かれた画面(既存の Header の
// 単体テスト等)が、利用者表示を出さずにそのまま動くようにするためである。
const CurrentUserContext = createContext<CurrentUserValue>({
  current: null,
  multiUser: false,
  reselect: () => {},
});

/** useCurrentUser は選択中の利用者と選び直しの導線を返す。 */
export function useCurrentUser(): CurrentUserValue {
  return useContext(CurrentUserContext);
}

interface Props {
  children: ReactNode;
}

const SESSION_KEY_HEAD = queryKeys.session.user()[0];

/**
 * CurrentUserProvider は「誰として操作するか」を画面へ供給する。
 *
 * ★選んだ利用者はサーバのセッション(Cookie tacpendium_user)に持つ(M48-05・CHANGE-249。
 * D-401 の案 α＝「保持しない」を撤回した)。同じブラウザのタブは Cookie を共有するので、
 * 1 度選べば他のタブ・再読み込みでも選択の画面を出さない。
 * ★画面は Cookie を読み書きしない。値は GET /api/session/user で読み、PUT で選ぶ。
 * ブラウザストレージにも置かない(AGENTS.md §10.X＝ユーザー識別情報)。
 *
 * ★利用者が 1 人なら選択の画面を出さない(FR502)。サーバもセッション無しでその 1 人を返す。
 * ★サーバの再起動・リストアでセッションが消えたら、428 を受けて選択の画面へ戻る。
 *
 * ★URL を持たせない条件表示にしてある。戻る・進むで「選択済みなのに選択画面へ戻る」
 * ことを避けるためである(M22-02 指示書 §4.8-5)。
 */
export default function CurrentUserProvider({ children }: Props) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: users, isLoading: usersLoading } = useUsers();
  const { data: session, isLoading: sessionLoading } = useSessionUser();
  const selectUser = useSelectUser();
  // ★選び直しの最中か。これだけは画面(このタブ)の状態である——選び終えるまで
  // サーバのセッションは変えず、他のタブは今の利用者のまま動き続ける。
  const [choosing, setChoosing] = useState(false);

  const sessionUserId = session?.userId ?? null;

  // 428 を受けたら「いま誰か」を引き直す⇒決まらなければ選択の画面へ戻る。
  useEffect(
    () =>
      onCurrentUserRequired(() => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.session.user() });
      }),
    [queryClient],
  );

  // ★利用者が変わったら(このタブで選び直した・他のタブで選び直したのを引き直した)、
  // 利用者のスコープを持つ一覧(タグ・コンボのタグ等)を引き直す。前の利用者の値を残さない。
  const previousUserIdRef = useRef<number | null | undefined>(undefined);
  useEffect(() => {
    if (session === undefined) return;
    const previous = previousUserIdRef.current;
    previousUserIdRef.current = sessionUserId;
    if (previous !== undefined && previous !== sessionUserId) {
      void queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] !== SESSION_KEY_HEAD,
      });
    }
  }, [session, sessionUserId, queryClient]);

  const reselect = useCallback(() => setChoosing(true), []);

  const handleSelect = useCallback(
    (userId: number) => {
      selectUser.mutate(
        { userId },
        {
          onSuccess: () => setChoosing(false),
          // ★選ぼうとした利用者が居ない(リストアで消えた等)なら、一覧を引き直して選び直させる。
          onError: () => {
            void queryClient.invalidateQueries({ queryKey: queryKeys.users() });
          },
        },
      );
    },
    [selectUser, queryClient],
  );

  const multiUser = (users?.length ?? 0) > 1;

  // ★1 人のときは、セッションが読めなくてもその 1 人を表示に使う(今までどおり)。
  const current = useMemo<User | null>(() => {
    if (!users) return null;
    if (users.length === 1) return users[0];
    return users.find((u) => u.id === sessionUserId) ?? null;
  }, [users, sessionUserId]);

  const value = useMemo<CurrentUserValue>(
    () => ({ current, multiUser, reselect }),
    [current, multiUser, reselect],
  );

  if (usersLoading || sessionLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">{t("common.loading")}</p>
      </div>
    );
  }

  // ★一覧が読めなかったときはアプリを止めない(M22-02 からの挙動)。
  // 書き込みはサーバが決めるため、決まらなければ 428 で拒まれ、別の利用者としては保存されない。
  const needsSelection = multiUser && (choosing || current === null);
  if (needsSelection && users) {
    return <UserSelectScreen users={users} onSelect={handleSelect} />;
  }

  return (
    <CurrentUserContext.Provider value={value}>{children}</CurrentUserContext.Provider>
  );
}
