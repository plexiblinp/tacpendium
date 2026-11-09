import { useState, type MutableRefObject } from "react";

import type { CreateSetupInput, SetupSummary } from "@/features/setup/types";

import type { BasicFieldsValue } from "../basicFieldsValue";
import { initialBasic, isFormDirty } from "../comboEditorForm";
import type { Step, ValidationIssue, ValidationResult } from "../types";

interface Params {
  basic: BasicFieldsValue;
  steps: Step[];
  setupsToCreate: CreateSetupInput[];
  linkedSetups: SetupSummary[];
  characterTouchedRef: MutableRefObject<boolean>;
  setBasic: (value: BasicFieldsValue) => void;
  setStepsState: (steps: Step[]) => void;
  setSetupsToCreate: (value: CreateSetupInput[]) => void;
  setLinkedSetups: (value: SetupSummary[]) => void;
  setValidationResult: (value: ValidationResult | null) => void;
  setDuplicateIssue: (value: ValidationIssue | null) => void;
}

/** 新規 ・コピーでキャラを変える(入力があれば確認を挟み、確定したらフォームを新しいキャラの初期状態へ)。 */
export function useComboEditorCharacterChange({
  basic,
  steps,
  setupsToCreate,
  linkedSetups,
  characterTouchedRef,
  setBasic,
  setStepsState,
  setSetupsToCreate,
  setLinkedSetups,
  setValidationResult,
  setDuplicateIssue,
}: Params) {
  // 新規/コピーモードのキャラ変更確認(CHANGE-036)。dirty 時のみ発火し、
  // 確定で全体リセット・取消で revert(選択は basic.characterId 制御のため変更しないだけ)。
  const [pendingCharacterId, setPendingCharacterId] = useState<number | null>(
    null,
  );

  // キャラクター変更ハンドラ(CHANGE-036 / DES-005 §5.7)。
  // dirty(入力あり)なら確認ダイアログを開き、未入力なら無確認で切替。編集モードは
  // ComboEditorCharacterField 側で固定表示のため本ハンドラは呼ばれない。
  const handleCharacterChange = (nextCharacterId: number) => {
    if (nextCharacterId === basic.characterId) return;
    // ★利用者が触れた時点で自動採用を止める(useComboEditorFormState の useEffect を参照)。
    characterTouchedRef.current = true;
    if (isFormDirty(basic, steps, setupsToCreate, linkedSetups)) {
      setPendingCharacterId(nextCharacterId);
      return;
    }
    applyCharacterChange(nextCharacterId);
  };

  // 「変更して入力を破棄」: フォーム全体を新キャラの新規初期状態へリセット。
  const applyCharacterChange = (nextCharacterId: number) => {
    setBasic(initialBasic(undefined, nextCharacterId));
    // ★M43-13: 確定反撃サーチの文脈ではキャラは固定であり、ここへは来ない。来たときも空へ戻す
    //   (固定の手は前のキャラの技 id であり、新しいキャラのレシピへ残さない。新しいキャラの一覧に
    //   その id は無いので、固定の手は解決できず、固定は外れる)。
    setStepsState([]);
    setSetupsToCreate([]);
    setLinkedSetups([]);
    setValidationResult(null);
    setDuplicateIssue(null);
    setPendingCharacterId(null);
  };

  const confirmCharacterChange = () => {
    if (pendingCharacterId != null) applyCharacterChange(pendingCharacterId);
  };

  // 「キャンセル」: 変更取消。選択は basic.characterId 制御のため state を変えなければ
  // プルダウン表示は自動で変更前へ戻る(revert)。
  const cancelCharacterChange = () => {
    setPendingCharacterId(null);
  };

  return {
    pendingCharacterId,
    handleCharacterChange,
    confirmCharacterChange,
    cancelCharacterChange,
  };
}
