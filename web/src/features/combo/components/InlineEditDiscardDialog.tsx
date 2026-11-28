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
  onStay: () => void;
  onDiscard: () => void;
}

/**
 * コンボ一覧のその場の編集で、直しかけのまま一覧を変えようとしたときの確かめ(M56-02・決定 B)。
 * ★［とどまる］／［破棄して移る］。共有の `AlertDialogContent` を使う(離脱ガードのダイアログと同じ形)。
 * ★画面を離れる操作は離脱ガードのダイアログが受け持つ。本ダイアログは同じ画面の中の切り替えだけ。
 */
export function InlineEditDiscardDialog({ open, onStay, onDiscard }: Props) {
  const { t } = useTranslation();
  return (
    <AlertDialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onStay();
      }}
    >
      <AlertDialogContent data-testid="inline-edit-discard-dialog">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-warning">
            {t("comboList.inlineEdit.discardTitle")}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t("comboList.inlineEdit.discardDescription")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onStay}>{t("comboList.inlineEdit.discardStay")}</AlertDialogCancel>
          <AlertDialogAction onClick={onDiscard}>
            {t("comboList.inlineEdit.discardProceed")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
