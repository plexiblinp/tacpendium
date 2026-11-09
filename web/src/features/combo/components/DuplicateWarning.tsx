import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { translateValidationIssue } from "@/lib/api-error-message";
import type { ValidationIssue } from "../types";

interface Props {
  open: boolean;
  issue: ValidationIssue | null;
  onOpenChange: (open: boolean) => void;
}

// DuplicateWarning は VAL-C02(重複)で保存が拒否されたときのダイアログ。
//
// ★M45-03 §4.4: 応答の issue.details.existingComboId に既存のコンボの id が載っていれば、
//   そのコンボの詳細へのリンクを出す(DES-006 §11.2「重複している既存コンボへのリンクを表示」)。
//   載っていなければリンクを出さない(文言は従来のまま)。
export function DuplicateWarning({ open, issue, onOpenChange }: Props) {
  const { t } = useTranslation();
  const existingComboId = issue?.details?.existingComboId;
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-destructive">
            {t("comboEditor.duplicateWarning.title")}
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2">
              <p>{t("comboEditor.duplicateWarning.body")}</p>
              {issue && (
                <p className="rounded bg-muted/40 p-2 text-xs text-muted-foreground">
                  <span className="font-mono">[{issue.code}]</span> {translateValidationIssue(issue, t)}
                </p>
              )}
              {existingComboId != null && (
                <Link
                  to={`/combos/${existingComboId}`}
                  className="inline-block text-sm text-info underline hover:text-info-subtle-foreground"
                  data-testid="duplicate-warning-existing-link"
                >
                  {t("comboEditor.duplicateRealtimeLink")}
                </Link>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("common.close")}</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
