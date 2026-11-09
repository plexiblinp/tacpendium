import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { ModalPresenceMarker } from "@/lib/modal-presence";

import { fieldLabel } from "../comboEditorFieldLabel";
import type { ValidationResult } from "../types";
import { ValidationDisplay } from "./ValidationDisplay";

interface Props {
  pendingNavigateTo: string | null;
  setPendingNavigateTo: (dest: string | null) => void;
  validationResult: ValidationResult | null;
  leaveAfterSaveTo: (dest: string) => void;
}

/** 警告つきで保存できたとき、遷移する前に警告を見せて、留まるか進むかを選ばせる(遷移先が無いあいだは描かない)。 */
export function SaveWarningConfirmDialog({
  pendingNavigateTo,
  setPendingNavigateTo,
  validationResult,
  leaveAfterSaveTo,
}: Props) {
  const { t } = useTranslation();
  // 保存後の警告ダイアログが案内する遷移先の呼び名。遷移先そのものから導く。
  //
  // ★遷移先は 3 通りある(M24-01 レビュー 高-2)。2 分岐にすると、確定反撃サーチから
  //   登録して警告が付いたとき「詳細画面へ移動しますか?」と言いながら
  //   /punish/search へ飛ぶ——固定文言だった頃と同じ失効した記述に戻る。
  const pendingNavigateLabel = t(
    !pendingNavigateTo
      ? "comboEditor.navigateTarget.next"
      : pendingNavigateTo.startsWith("/combos?")
        ? "comboEditor.navigateTarget.list"
        : pendingNavigateTo.startsWith("/combos/")
          ? "comboEditor.navigateTarget.detail"
          : "comboEditor.navigateTarget.origin",
  );

  if (!pendingNavigateTo) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="warning-confirm-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-overlay/40 p-4"
    >
      {/* ★本ダイアログは共有プリミティブ（`components/ui/dialog`）を通らない自作である。
          ⇒ 「モーダルが開いている間は物理入力を受け手へ配送しない」（`DES-005` §6.4.3
          項目 4″）に自分で参加する必要がある。
          ★★**本ダイアログ（`ComboEditor` が描く）はレシピ入力面（`RecipeBuilder`）と同じツリーに居る。** 参加しないと、
          このダイアログを表示している最中に技ボタンを押すと**裏のレシピにステップが入る**
          ——`D-383` の欠陥がそのまま残る。**M21-07 のレビューで実際に検出された。** */}
      <ModalPresenceMarker />
      <div className="w-full max-w-md rounded-lg bg-card shadow-xl">
        <div className="border-b px-4 py-3">
          <h2
            id="warning-confirm-title"
            className="text-base font-semibold text-warning"
          >
            {t("comboEditor.warningDialog.title")}
          </h2>
        </div>
        <div className="px-4 py-4">
          <ValidationDisplay
            result={validationResult ?? undefined}
            fieldLabel={(field) => fieldLabel(field, t)}
          />
          <p className="mt-3 text-sm text-foreground">
            {/* M24-01 §4.4: 新規登録の遷移先が一覧になったため、文面を遷移先から導く。
                ★固定文言のままだと「詳細へ移動」と言いながら一覧へ飛ぶ失効した記述になる。 */}
            {t("comboEditor.warningDialog.body", { target: pendingNavigateLabel })}
          </p>
        </div>
        <div className="flex justify-end gap-2 border-t px-4 py-3">
          <button
            type="button"
            onClick={() => {
              setPendingNavigateTo(null);
              toast.success(t("comboEditor.toast.savedWithWarning"));
            }}
            className="rounded bg-secondary px-4 py-1.5 text-sm font-medium text-foreground hover:bg-secondary/80"
          >
            {t("comboEditor.warningDialog.stay")}
          </button>
          <button
            type="button"
            onClick={() => {
              const dest = pendingNavigateTo;
              setPendingNavigateTo(null);
              leaveAfterSaveTo(dest);
            }}
            className="rounded bg-info px-4 py-1.5 text-sm font-medium text-info-foreground hover:bg-info/90"
          >
            {t("comboEditor.warningDialog.proceed", { target: pendingNavigateLabel })}
          </button>
        </div>
      </div>
    </div>
  );
}
