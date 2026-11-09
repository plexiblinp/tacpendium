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
  onOpenChange: (open: boolean) => void;
  // 「変更して入力を破棄」: フォーム全体を新キャラの新規初期状態へリセットする。
  onConfirm: () => void;
  // 「キャンセル」: キャラ変更を取り消し、選択を変更前へ戻す(フォーム保持)。
  onCancel: () => void;
}

// 新規/コピーモードでのキャラクター変更時に表示する確認ダイアログ(CHANGE-036 / DES-005 §5.7)。
// 入力済み内容がある(dirty)場合のみ ComboEditor から開かれる。
export function CharacterChangeConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  onCancel,
}: Props) {
  const { t } = useTranslation();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-warning">
            {t("comboEditor.characterChange.title")}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t("comboEditor.characterChange.description")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>{t("common.cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>
            {t("comboEditor.characterChange.confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
