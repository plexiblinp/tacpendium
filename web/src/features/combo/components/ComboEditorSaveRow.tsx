import { useTranslation } from "react-i18next";

import { useScopedDomId } from "@/lib/dom-id-scope";

import type { BasicFieldsValue } from "../basicFieldsValue";
import { SAVE_BLOCKED_REASON_ID } from "../comboEditorConstants";
import type { ComboEditorSavedVia } from "../comboEditorExit";
import type { Combo, ComboDetail, ValidationResult } from "../types";
import { ComboDraftToggleField } from "./ComboDraftToggleField";
import { PromoteToFinalButton } from "./PromoteToFinalButton";

interface Props {
  mode: "new" | "edit" | "copy";
  initial?: ComboDetail;
  basic: BasicFieldsValue;
  setBasic: (value: BasicFieldsValue) => void;
  saveBlockedReason: string | null;
  isMutating: boolean;
  isSavingNow: boolean;
  canSaveNow: boolean;
  onSave: () => void;
  handleCancel: () => void;
  leaveAfterPartialFailure: (dest: string, combo: Combo, via?: ComboEditorSavedVia) => void;
  setValidationResult: (value: ValidationResult | null) => void;
  /** ★M57-01(別タブ): 本登録への昇格で送る版(フォームが元にした版)。 */
  baseVersion: number | undefined;
  /**
   * ★★M56-05: コンボ一覧のその場の編集 ・簡易登録(M56-03)のとき true。本登録への昇格を出さない(決定 A＝専用画面で直す)。
   *   ★仮登録のトグルを出すかは `showDraftToggle` が決める(既定＝`!inline`)。★M56-03: 簡易登録は inline でもトグルを出す。
   * ★M56-06: ［全部の項目を編集］は区画の頭の 1 行へ移した(ComboEditor。指示書 §4.5)。本部品はもう出さない。
   */
  inline?: boolean;
  /**
   * ★M56-03: 仮登録のトグルを出すか(既定＝`!inline`＝その場の編集では出さない)。コンボ一覧の簡易登録(inline の新規)は出す(§9.4-2 の決定)。
   */
  showDraftToggle?: boolean;
}

/**
 * 保存できない理由と、保存の行(本登録への昇格 ・仮登録のトグル ・キャンセル ・保存)。
 * ★M56-05: その場の編集(`inline`)では昇格を出さず、キャンセル ・保存(［全部の項目を編集］は M56-06 で頭の行へ)。
 * ★M56-03: 仮登録のトグルは `showDraftToggle` で出す(既定は `!inline`＝その場の編集では出さない ・簡易登録では出す)。
 */
export function ComboEditorSaveRow({
  mode,
  initial,
  basic,
  setBasic,
  saveBlockedReason,
  isMutating,
  isSavingNow,
  canSaveNow,
  onSave,
  handleCancel,
  leaveAfterPartialFailure,
  setValidationResult,
  baseVersion,
  inline,
  showDraftToggle = !inline,
}: Props) {
  const { t } = useTranslation();
  // ★M56-01: 範囲(一覧の中で使う形)の中では接頭辞が付く。専用画面では SAVE_BLOCKED_REASON_ID のまま。
  const saveBlockedReasonId = useScopedDomId(SAVE_BLOCKED_REASON_ID);
  return (
    <>
      {/*
        ★★M24-13: 押せない理由の置き場。
          `disabled` なボタンはフォーカスを受けないため、ボタン自身に説明を持たせても
          キーボードの順送りでは読めない。⇒ 理由の側を順送りの停止点にし
          (tabIndex=0)、保存ボタンの**直前**に置く(指示書 §3.3-6 / §4.3)。
          ★エラーのリスト本体(ValidationDisplay)の位置は変えていない。
        ★★live region の器は常設する(レビュー 低-3)——
          aria-live は「その領域が DOM に在る状態で中身が変わったとき」に読まれる。
          器ごと出現させると初回の読み上げが起きない実装がある。
          ★器には test-id を付けない。中身の有無を toHaveCount で見ている spec が
            あるためである。
      */}
      {/* ★理由が無いときは箱ごと隠す(レビュー 2 回目 低-D)——呼び手(ComboEditor)のルートが
          space-y-4 であるため、空の箱が残ると保存ボタン行の上に 1 行ぶんの余白が増える。
          ★本部品が要素で包まずフラグメントを返すのも同じ理由である(箱と保存ボタン行は
            呼び手の space-y-4 の直下の兄弟でなければならない)。
          ★`display:none` でも要素は DOM に在り続けるので、live region の器を
            常設する目的(初回の読み上げ)は損なわれない。 */}
      <div role="status" aria-live="polite" className="empty:hidden">
        {saveBlockedReason && (
          <p
            id={saveBlockedReasonId}
            data-testid="combo-editor-save-blocked-reason"
            tabIndex={0}
            className="rounded border border-warning-border bg-warning-subtle px-3 py-2 text-sm text-warning-subtle-foreground"
          >
            {saveBlockedReason}
          </p>
        )}
      </div>

      <div
        className="flex flex-wrap items-center justify-end gap-2"
        data-testid="combo-editor-save-row"
      >
        {!inline && mode === "edit" && initial?.isDraft && (
          <PromoteToFinalButton
            combo={initial}
            // ★M57-01(別タブ): live の initial.version ではなく、フォームが元にした版を送る。
            version={baseVersion}
            // ★★M24-12(レビュー 高-4): 本登録への昇格は PATCH による**保存**である。
            //   ⇒ 保存後の遷移として dirty を落とし、離脱ガードの補正を通す
            //     (DES-005 §5.7「保存後の遷移も補正を通すこと」)。
            //   ★素の navigate だと番人のエントリが残り、戻るを 1 回多く押すことになる。
            //   ★PromoteToFinalButton 側には触っていない。
            onPromoted={(updated) =>
              leaveAfterPartialFailure(`/combos/${updated.id}`, updated, "promote")
            }
            onValidationError={setValidationResult}
          />
        )}
        {/* ★★M48-02(CHANGE-247 f): 仮登録のトグルはキャンセル・保存の隣(旧は最上部)。 */}
        {showDraftToggle && (
          <div className="mr-2">
            <ComboDraftToggleField
              inline
              checked={basic.isDraft}
              onChange={(checked) => setBasic({ ...basic, isDraft: checked })}
            />
          </div>
        )}
        <button
          type="button"
          onClick={handleCancel}
          disabled={isMutating}
          className="rounded border border-input bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-muted/40 disabled:opacity-50"
        >
          {t("common.cancel")}
        </button>
        <button
          type="button"
          onClick={onSave}
          // ★★M24-13: レシピ 0 本でも**ボタンは消さない**(D-582)。消すと理由が
          //   伝わらず、M24-12 のキーボード順送りの経路そのものが消える。
          disabled={!canSaveNow}
          aria-describedby={
            saveBlockedReason ? saveBlockedReasonId : undefined
          }
          className="rounded bg-info px-4 py-2 text-sm font-medium text-info-foreground hover:bg-info/90 disabled:opacity-50"
        >
          {isSavingNow ? t("comboEditor.saving") : t("common.save")}
        </button>
      </div>
    </>
  );
}
