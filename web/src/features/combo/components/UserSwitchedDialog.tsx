import { useTranslation } from "react-i18next";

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

interface Props {
  open: boolean;
  /** 切り替わった先の利用者の名前。 */
  userName: string;
  /** ［読み込み直す］(入力は失われる)。 */
  onReload: () => void;
  /** ［このまま続ける］。 */
  onKeep: () => void;
}

// ★M57-01(F-03 の画面): 編集中に別のタブで利用者が切り替わったときの確認(入力が dirty のときだけ出す)。
// ★共有プリミティブ(AlertDialogContent)を通す——自作オーバーレイにすると、モーダル表示中の
//   物理入力の抑止に参加しない(DES-005 §5.7 規則 9 と同じ理由)。
export function UserSwitchedDialog({ open, userName, onReload, onKeep }: Props) {
  const { t } = useTranslation();
  return (
    <AlertDialog open={open}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-warning">
            {t("comboEditor.userSwitched.title")}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t("comboEditor.userSwitched.description", { name: userName })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onKeep}>{t("comboEditor.userSwitched.keep")}</AlertDialogCancel>
          <AlertDialogAction onClick={onReload}>{t("comboEditor.userSwitched.reload")}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
