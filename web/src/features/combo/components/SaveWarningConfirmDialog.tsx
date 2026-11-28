import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { useScopedDomId } from "@/lib/dom-id-scope";
import { ModalPresenceMarker } from "@/lib/modal-presence";

import { fieldLabel } from "../comboEditorFieldLabel";
import type { ValidationResult } from "../types";
import { ValidationDisplay } from "./ValidationDisplay";

interface Props {
  pendingNavigateTo: string | null;
  setPendingNavigateTo: (dest: string | null) => void;
  validationResult: ValidationResult | null;
  /**
   * ［進む］で出口へ進む(遷移先 dest を渡す)。★M56-01: page(専用画面)なら dest へ移り、
   *   inline(一覧の中で使う形)なら画面を移らず呼び手の onSaved を呼ぶ(ComboEditor が flow.proceedAfterWarning を渡す)。
   */
  onProceed: (dest: string) => void;
  /**
   * ［留まる］の後に呼ぶ(M56-02)。★inline なら保存が済んだことを呼び手へ伝える(flow.stayAfterWarning)。
   *   page では何もしない(画面に留まる)。
   */
  onStay?: () => void;
  /**
   * 一覧の中で使う形(inline)か(M56-02)。★文言を「フォームを閉じる ／ フォームに留まる」にする
   *   ——inline は画面を移らないため、「…へ移動」と言うと動きと合わない。
   */
  isInline?: boolean;
}

/**
 * 警告つきで保存できたとき、出口へ進む前に警告を見せて、留まるか進むかを選ばせる(遷移先が無いあいだは描かない)。
 * ★M56-01: ［進む］の先は出口で決まる(page＝遷移 ／ inline＝onSaved)。
 * ★★M56-02: inline の文言は「フォームを閉じる ／ フォームに留まる」(page は今のまま遷移先から導く)。
 *   ［留まる］の後も inline なら呼び手へ伝える(onStay)。
 */
export function SaveWarningConfirmDialog({
  pendingNavigateTo,
  setPendingNavigateTo,
  validationResult,
  onProceed,
  onStay,
  isInline = false,
}: Props) {
  const { t } = useTranslation();
  // ★M56-01: 範囲の外(専用画面)では今の "warning-confirm-title" のまま。
  const titleId = useScopedDomId("warning-confirm-title");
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
      aria-labelledby={titleId}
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
            id={titleId}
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
            {isInline
              ? t("comboEditor.warningDialog.inlineBody")
              : t("comboEditor.warningDialog.body", { target: pendingNavigateLabel })}
          </p>
        </div>
        <div className="flex justify-end gap-2 border-t px-4 py-3">
          <button
            type="button"
            onClick={() => {
              setPendingNavigateTo(null);
              toast.success(t("comboEditor.toast.savedWithWarning"));
              onStay?.();
            }}
            className="rounded bg-secondary px-4 py-1.5 text-sm font-medium text-foreground hover:bg-secondary/80"
          >
            {isInline ? t("comboEditor.warningDialog.inlineStay") : t("comboEditor.warningDialog.stay")}
          </button>
          <button
            type="button"
            onClick={() => {
              const dest = pendingNavigateTo;
              setPendingNavigateTo(null);
              onProceed(dest);
            }}
            className="rounded bg-info px-4 py-1.5 text-sm font-medium text-info-foreground hover:bg-info/90"
          >
            {isInline
              ? t("comboEditor.warningDialog.inlineProceed")
              : t("comboEditor.warningDialog.proceed", { target: pendingNavigateLabel })}
          </button>
        </div>
      </div>
    </div>
  );
}
