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
import { presetDisplayName } from "../displayName";
import type { Preset } from "../types";

interface Props {
  open: boolean;
  preset: Preset | null;
  /** 削除対象が config の既定プリセットに設定されているか(D-313)。 */
  isDefaultPreset?: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isDeleting?: boolean;
}

export default function PresetDeleteConfirmDialog({
  open,
  preset,
  isDefaultPreset = false,
  onOpenChange,
  onConfirm,
  isDeleting = false,
}: Props) {
  const { t } = useTranslation();
  // ★プリセット名はデータであり訳さない。太字の位置は訳文の <strong> で決める(語順は言語ごと)。
  return (
    <AlertDialog open={open && preset != null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className={isDefaultPreset ? "text-warning" : undefined}>
            {isDefaultPreset ? t("preset.deleteDialog.titleDefault") : t("preset.deleteDialog.title")}
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2">
              {preset && isDefaultPreset ? (
                <p>
                  <Trans
                    i18nKey="preset.deleteDialog.bodyDefault"
                    // ★名前は子として渡す(values に入れるとタグとして解析される＝レビュー 中-1)。
                    components={{ strong: <strong />, name: <>{presetDisplayName(preset, t)}</> }}
                  />
                </p>
              ) : preset ? (
                <>
                  <p>
                    <Trans
                      i18nKey="preset.deleteDialog.body"
                      components={{ strong: <strong />, name: <>{presetDisplayName(preset, t)}</> }}
                    />
                  </p>
                  <p>{t("preset.deleteDialog.aliasesNote")}</p>
                </>
              ) : null}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>{t("common.cancel")}</AlertDialogCancel>
          {!isDefaultPreset && (
            <AlertDialogAction
              onClick={onConfirm}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="preset-delete-confirm"
            >
              {isDeleting ? t("preset.deleteDialog.deleting") : t("common.delete")}
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
