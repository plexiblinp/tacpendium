import { useRef } from "react";
import { Trans, useTranslation } from "react-i18next";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { User, UserDeletionPreview } from "./types";

interface Props {
  open: boolean;
  user: User | null;
  /** 消える件数。★取得前(null)は件数を出さず、削除のボタンも押せない。 */
  preview: UserDeletionPreview | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isDeleting?: boolean;
}

/**
 * UserDeleteConfirmDialog は利用者の削除の確認(M61-01 §4.4。プリセットの削除の確認と同じ形)。
 * ★M67-01 §4.4 で他プレイヤー比較の記録の件数の 1 行を足した(★M69-01 で 0 件のときは出さない形にした)。
 *
 * ★名前の打ち込みは求めない(§9.4-3 の決定)。消える件数を出し、元に戻せないことを書く。
 */
export default function UserDeleteConfirmDialog({
  open,
  user,
  preview,
  onOpenChange,
  onConfirm,
  isDeleting = false,
}: Props) {
  const { t } = useTranslation();
  // ★件数をもう取らなくなった後(消している間 ・閉じる動きの間)は、同じ人について最後に見せた件数を
  //   出し続ける。★人が違えば出さない(別の人を開いたときに前の人の件数を見せない)。
  const lastShown = useRef<{ userId: number; preview: UserDeletionPreview } | null>(null);
  if (user !== null && preview !== null) lastShown.current = { userId: user.id, preview };
  const shown =
    preview ?? (user !== null && lastShown.current?.userId === user.id ? lastShown.current.preview : null);
  const ready = open && preview !== null && preview.deletable;
  return (
    <AlertDialog open={open && user != null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("user.delete.title")}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2" data-testid="settings-user-delete-dialog-body">
              {user && (
                <p>
                  <Trans
                    i18nKey="user.delete.body"
                    // ★名前はデータであり訳さない。子として渡す(values に入れるとタグとして解析される)。
                    components={{ strong: <strong />, name: <>{user.name}</> }}
                  />
                </p>
              )}
              {shown ? (
                <>
                  <p data-testid="settings-user-delete-counts">
                    {t("user.delete.counts", {
                      tags: shown.tags,
                      myCombos: shown.myCombos,
                      presets: shown.presets,
                    })}
                  </p>
                  {/* M67-01 §4.4: 他プレイヤー比較の記録の件数は別の 1 行(既存の文は変えない＝開発者の決定)。
                      ★M69-01 §4.4(D-1437＝比較の画面が揃うまで見せない): 0 件なら出さない。1 件以上なら出す
                      (API で作った記録が消えることは知らせる)。 */}
                  {shown.playerCompareSessions > 0 && (
                    <p data-testid="settings-user-delete-player-compare">
                      {t("user.delete.playerCompare", { sessions: shown.playerCompareSessions })}
                    </p>
                  )}
                </>
              ) : (
                <p>{t("user.delete.checking")}</p>
              )}
              <p>{t("user.delete.irreversible")}</p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>{t("common.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              // ★閉じるのは結果を受けてから(削除中にダイアログが消えると、押せたかが分からない)。
              e.preventDefault();
              onConfirm();
            }}
            disabled={!ready || isDeleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            data-testid="settings-user-delete-confirm"
          >
            {isDeleting ? t("user.delete.deleting") : t("common.delete")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
