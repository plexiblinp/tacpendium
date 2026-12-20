import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  USER_DELETE_BLOCK_DEFAULT_PRESET,
  USER_DELETE_BLOCK_LAST_USER,
  USER_DELETE_BLOCK_SELF,
  type UserDeleteBlockReason,
} from "@/constants/user-delete";
import { apiErrorReason } from "@/lib/api-error-message";
import { useCurrentUser } from "./CurrentUserProvider";
import UserDeleteConfirmDialog from "./UserDeleteConfirmDialog";
import type { User } from "./types";
import { useDeleteUser, useUserDeletionPreview, useUsers } from "./useUsers";

/** 消せない理由 → 訳文のキー(i18n のキーを静的に持つ。キーを組み立てない)。 */
const REASON_KEYS: Record<UserDeleteBlockReason, string> = {
  [USER_DELETE_BLOCK_SELF]: "user.delete.reasonSelf",
  [USER_DELETE_BLOCK_LAST_USER]: "user.delete.reasonLastUser",
  [USER_DELETE_BLOCK_DEFAULT_PRESET]: "user.delete.reasonDefaultPreset",
};

interface RowProps {
  user: User;
  /** いま選んでいる利用者の行か(名前を太字にし、「現在のユーザー」の印を付ける)。 */
  isCurrent: boolean;
  onDelete: (user: User) => void;
}

/**
 * UserDeleteRow は利用者の一覧の 1 行(名前 ・［削除］・消せない理由)。
 *
 * ★消せるか ・理由はサーバの件数の口(GET /api/users/:id/deletion-preview)が決める。
 * 画面で判定を作り直さない(自分自身 ・最後の 1 人 ・既定のプリセットの判定はサーバの 1 か所＝M61-01 §4.3)。
 * ★確かめている間は押せない(消せない人を一瞬だけ押せる状態にしない)。
 */
function UserDeleteRow({ user, isCurrent, onDelete }: RowProps) {
  const { t } = useTranslation();
  const preview = useUserDeletionPreview(user.id);
  const reason = preview.data?.reason ?? null;
  const deletable = preview.data?.deletable === true;

  return (
    <li
      className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3"
      data-testid={`settings-user-row-${user.id}`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`min-w-0 break-all text-sm text-foreground${isCurrent ? " font-semibold" : ""}`}
        >
          {user.name}
        </span>
        {/* ★2 人以上のとき、どの行が選んでいる人かを一目で分かるようにする(開発者の手動確認の後の要望)。 */}
        {isCurrent && (
          <Badge data-testid={`settings-user-current-badge-${user.id}`}>
            {t("user.delete.currentBadge")}
          </Badge>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!deletable}
          onClick={() => onDelete(user)}
          data-testid={`settings-user-delete-${user.id}`}
        >
          {t("user.delete.button")}
        </Button>
      </div>
      {preview.isPending && (
        <span className="text-xs text-muted-foreground" data-testid={`settings-user-delete-checking-${user.id}`}>
          {t("user.delete.checking")}
        </span>
      )}
      {preview.isError && (
        <span className="text-xs text-destructive" data-testid={`settings-user-delete-reason-${user.id}`}>
          {t("user.delete.previewFailed")}
        </span>
      )}
      {reason !== null && (
        <span className="text-xs text-muted-foreground" data-testid={`settings-user-delete-reason-${user.id}`}>
          {t(REASON_KEYS[reason])}
        </span>
      )}
    </li>
  );
}

/**
 * UserDeleteList は設定の「利用者」欄の利用者の一覧と［削除］(M61-01 §4.4)。
 *
 * ★消すと、その人のタグ ・マイコンボの登録 ・カスタムプリセット ・他プレイヤー比較の記録(M67-01)も消える
 * (コンボ本体 ・セットプレイは残る)。
 * 確認のダイアログに件数を出す。消す前にサーバが自動でバックアップを取る。
 * ★利用者が 1 人も居ないとき(一覧が取れていないときを含む)は何も描かない。
 */
export default function UserDeleteList() {
  const { t } = useTranslation();
  // ★一覧は props で受けず、ここで読む。消した直後に本部品だけが描き直されると、親から受けた
  //   古い一覧で消えた人の行を一度描き、その人の件数を取りに行く(404)。useUsers は描くたびに
  //   今のキャッシュを読むので、手元の一覧から外した人を描かない。
  const { data: users = [] } = useUsers();
  const { current } = useCurrentUser();
  // ★開いているか(open)と相手(target)を分けて持つ。閉じるときに相手を消すと、閉じる動きの間に
  //   名前 ・件数が消えて「確かめています」へ戻って見える(M61-01 の撮影で見つけた)。
  const [target, setTarget] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const deleteUser = useDeleteUser();
  // ★件数は開いている間だけ取り、消している間 ・消した後は取らない(消えた人の件数を取りに行かない＝404)。
  //   取らなくなった後の表示は、ダイアログが最後に見せた件数を出し続ける。
  const preview = useUserDeletionPreview(
    open && target !== null && !deleteUser.isPending && !deleteUser.isSuccess ? target.id : null,
  );

  const handleConfirm = () => {
    if (target === null || deleteUser.isPending) return;
    deleteUser.mutate(target.id, {
      onSuccess: () => {
        toast.success(t("user.delete.done"));
        setOpen(false);
      },
      onError: (err) => {
        toast.error(`${t("user.delete.failed")} ${apiErrorReason(err, t)}`);
        setOpen(false);
      },
    });
  };

  if (users.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-sm text-foreground">{t("user.delete.listHeading")}</p>
      <ul className="space-y-2" data-testid="settings-user-list">
        {users.map((u) => (
          <UserDeleteRow
            key={u.id}
            user={u}
            isCurrent={current?.id === u.id}
            onDelete={(picked) => {
              deleteUser.reset();
              setTarget(picked);
              setOpen(true);
            }}
          />
        ))}
      </ul>
      <UserDeleteConfirmDialog
        open={open}
        user={target}
        preview={preview.data ?? null}
        onOpenChange={(next) => {
          if (!next && !deleteUser.isPending) setOpen(false);
        }}
        onConfirm={handleConfirm}
        isDeleting={deleteUser.isPending}
      />
    </div>
  );
}
