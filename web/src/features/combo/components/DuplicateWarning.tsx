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
          <AlertDialogTitle className="text-red-700">重複コンボの警告</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2">
              <p>入力内容と同一のコンボが既に登録されています。重複は登録できません。</p>
              {issue && (
                <p className="rounded bg-gray-50 p-2 text-xs text-gray-600">
                  <span className="font-mono">[{issue.code}]</span> {issue.message}
                </p>
              )}
              {existingComboId != null && (
                <Link
                  to={`/combos/${existingComboId}`}
                  className="inline-block text-sm text-blue-600 underline hover:text-blue-800"
                  data-testid="duplicate-warning-existing-link"
                >
                  {t("comboEditor.duplicateRealtimeLink")}
                </Link>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>閉じる</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
