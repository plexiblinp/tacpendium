// 保存の流れ(押してから送るまでの判定 ・送る要求 ・成功と失敗の見せ方)を、毎回の描画の値から組む。
// 各段の関数は互いを flow 経由で呼ぶ(呼ぶのはイベントの時点なので、組む順に依らない)。
import type { MutableRefObject } from "react";
import type { TFunction } from "i18next";
import type { NavigateFunction } from "react-router";
import { toast } from "sonner";

import type { ConflictKind } from "@/components/ConflictDialog";
import {
  isAdoptablePunishHitType,
  PUNISH_REGISTRATION_REQUIRES_PC_MESSAGE_KEY,
} from "@/constants/punish";
import type { useAddPunish, useInvalidatePunish } from "@/features/punish/api";
import type { SetupSummary } from "@/features/setup/types";
import type { useCreateSetupLink } from "@/features/setup/hooks/useSetupLinks";
import type { DuplicateCandidate } from "@/features/trash/preSaveDuplicateCheck";

import type {
  useCreateCombo,
  useUpdateComboMetadata,
  useUpdateComboWithKeyChange,
} from "./api";
import { createRunCreate } from "./comboEditorCreateFlow";
import type { ComboEditorExit, ComboEditorSavedVia } from "./comboEditorExit";
import { nullIfEmpty, parseOptInt } from "./comboEditorForm";
import {
  buildCreatePayload,
  buildPatchPayload,
  type ComboEditorPayloadSource,
} from "./comboEditorPayload";
import { createSaveCompletion } from "./comboEditorSaveCompletion";
import { createSaveErrorHandlers } from "./comboEditorSaveErrors";
import { createTrashCheckHandlers } from "./comboEditorTrashCheck";
import type { useRestoreCombo } from "./hooks/useRestoreCombo";
import { parseComboForm } from "./schema";
import { unreadableNumberIssues } from "./unreadableNumber";
import type {
  Combo,
  ComboDetail,
  SetupCarryOptionsInput,
  ValidationIssue,
  ValidationResult,
} from "./types";
import { hasKeyChanges, type ComboKeyFields } from "./utils";

type SetState<T> = (value: T) => void;

/** 保存の流れが読む、毎回の描画の値 ・setter ・要求。 */
export interface SaveFlowContext extends ComboEditorPayloadSource {
  linkedSetups: SetupSummary[];
  initialKey: ComboKeyFields | null;
  startsWithAnchoredStarter: boolean;
  adoptsAfterCreate: boolean;
  punishOpponentMoveId: number | null;
  punishSelfCharacterId: number | null;
  punishReturn: string | null;
  returnTo: string | null;
  punishContext: { opponentLabel: string; starterLabel?: string } | null;
  pendingCarryOptions: SetupCarryOptionsInput | undefined;
  saveInFlightRef: MutableRefObject<boolean>;
  /** ★M65-01(VAL-C27): 数として読めない中身が残っている数値欄(unreadableNumber.tsx)。 */
  unreadableNumbers: ReadonlySet<string>;
  setValidationResult: SetState<ValidationResult | null>;
  setDuplicateIssue: SetState<ValidationIssue | null>;
  setShowKnockdownModal: SetState<boolean>;
  setPendingCarryOptions: SetState<SetupCarryOptionsInput | undefined>;
  setShowPutConfirm: SetState<boolean>;
  setPendingNavigateTo: SetState<string | null>;
  setConflictKind: SetState<ConflictKind | null>;
  setDirtyBaseline: SetState<string>;
  setTrashCandidates: SetState<DuplicateCandidate[]>;
  setCheckingTrash: SetState<boolean>;
  setRestoreFailed: SetState<boolean>;
  createMut: ReturnType<typeof useCreateCombo>;
  createSetupLinkMut: ReturnType<typeof useCreateSetupLink>;
  addPunishMut: ReturnType<typeof useAddPunish>;
  invalidatePunish: ReturnType<typeof useInvalidatePunish>;
  patchMut: ReturnType<typeof useUpdateComboMetadata>;
  putMut: ReturnType<typeof useUpdateComboWithKeyChange>;
  restoreMut: ReturnType<typeof useRestoreCombo>;
  leaveAfterSaveTo: (to: string) => void;
  /**
   * ★M56-01: フォームの出口(省略時の page ＝今の動き)。保存 ・復元 ・一覧へ ・キャンセルの後に
   *   画面を移るか、呼び手の callback を呼ぶかを決める(comboEditorExit.ts の表)。
   */
  exit: ComboEditorExit;
  /** ★M56-01: 警告つきで保存できたときの応答(確認の［進む］で inline の onSaved へ渡す)。 */
  pendingSavedRef: MutableRefObject<Combo | null>;
  /** ★M57-01(別タブ): 送る版(最初に開いたときの版。保存が済んだら応答の版へ進む)。 */
  baseVersion: number | undefined;
  setBaseVersion: SetState<number | undefined>;
  navigate: NavigateFunction;
  t: TFunction;
}

/** 保存の流れの各段(画面のボタン ・ダイアログ ・物理入力のショートカットが呼ぶ)。 */
export interface SaveFlow {
  onSave: () => void;
  proceedSave: (setupCarryOptions?: SetupCarryOptionsInput) => void;
  handleKnockdownConfirm: (options: SetupCarryOptionsInput) => void;
  saveDestination: (data: Combo) => string;
  handleSaveSuccess: (rawData: Combo, implicitCarry?: boolean) => void;
  /**
   * 保存(または昇格)は済んだが後続が落ちた等で、handleSaveSuccess を通らずに出口へ進む。
   * ★M56-01: 名前は「離れる」だが、inline なら画面を離れず onSaved を呼ぶ(exitAfterSave)。
   */
  leaveAfterPartialFailure: (dest: string, combo: Combo, via?: ComboEditorSavedVia) => void;
  /** 保存が済んだ後の出口(page なら dest へ移る ／ inline なら onSaved)。 */
  exitAfterSave: (dest: string, combo: Combo, via: ComboEditorSavedVia) => void;
  /** 警告の確認ダイアログの［進む］(保存の応答は pendingSavedRef から取る)。 */
  proceedAfterWarning: (dest: string) => void;
  /** 警告の確認ダイアログの［留まる］(M56-02。inline なら onSaved に keepOpen を付けて伝える)。 */
  stayAfterWarning: () => void;
  runCreateWithTrashCheck: () => Promise<void>;
  runCreate: (opts?: { suppressSaveWarnings?: boolean }) => void;
  handleTrashRestore: (id: number) => void;
  handleTrashCreateNew: () => void;
  handleTrashCancel: () => void;
  runPatch: (target: ComboDetail, setupCarryOptions?: SetupCarryOptionsInput) => void;
  runPut: () => void;
  handleConflictReload: () => void;
  handleConflictSaveAsNew: () => void;
  handleConflictGoToList: () => void;
  handleError: (err: unknown) => void;
}

/** 保存の流れを組む(段の並びは、押してから送る ・成功 ・保存前の重複 ・作成 ・更新 ・失敗の順)。 */
export function createComboEditorSaveFlow(c: SaveFlowContext): SaveFlow {
  const flow = {} as SaveFlow;
  // ★satisfies で、段のどれかが SaveFlow のメンバーを返し忘れたら型検査で落とす。
  const parts = {
    ...createSaveEntry(c, flow),
    ...createSaveCompletion(c),
    ...createTrashCheckHandlers(c, flow),
    ...createRunCreate(c, flow),
    ...createUpdateRequests(c, flow),
    ...createSaveErrorHandlers(c, flow),
  } satisfies SaveFlow;
  Object.assign(flow, parts);
  return flow;
}

/** 保存を押したとき: 入力の検証 ・確定反撃の区分の判定 ・新規か更新かの振り分け ・確認のダイアログ。 */
function createSaveEntry(c: SaveFlowContext, flow: SaveFlow) {
  const {
    mode,
    initial,
    basic,
    steps,
    effectiveStarterMoveId,
    initialKey,
    adoptsAfterCreate,
    pendingCarryOptions,
    saveInFlightRef,
    setValidationResult,
    setDuplicateIssue,
    setShowKnockdownModal,
    setPendingCarryOptions,
    setShowPutConfirm,
    t,
  } = c;
  const onSave = () => {
    // ★★再入ガード(§4.6-3)。物理コントローラのショートカットと画面のボタンは同じ関数を
    //   呼ぶため、ここで止めれば両方に効く。handleConflictSaveAsNew のような
    //   「ダイアログから runCreate を直接呼ぶ」経路とも二重にならない。
    if (saveInFlightRef.current) return;

    setValidationResult(null);
    setDuplicateIssue(null);

    const payload = buildCreatePayload(c);
    const parsed = parseComboForm(payload);
    // ★★M65-01(VAL-C27): 数として読めない中身が残った欄があれば、仮登録 ・本登録 ・PATCH ・PUT の
    //   どれでも送らない(本文ではその欄が空＝null に見えるため、ここより後では見分けられない)。
    //   ★zod の誤りも一緒に出す。ただし同じ欄の誤り(本登録の必須 ・範囲)は落とす——欄は空に見えるだけで、
    //     利用者が直すべきは「読めない中身」の方だからである。
    const unreadableIssues = unreadableNumberIssues(c.unreadableNumbers, t);
    if (unreadableIssues.length > 0) {
      const zodIssues: ValidationIssue[] = parsed.success
        ? []
        : parsed.error.issues
            .map((i) => ({
              code: "CLIENT",
              severity: "error" as const,
              field: i.path.map(String).join("."),
              message: i.message,
            }))
            .filter((i) => !c.unreadableNumbers.has(i.field));
      setValidationResult({ issues: [...unreadableIssues, ...zodIssues] });
      toast.error(t("comboEditor.toast.invalidInput"));
      return;
    }
    // ★★★M38-01 追補2(2026-09-18): VAL-C15 の門を**フロントから撤去した**。
    //   ⇒ 開始残量 2 欄は必須ではなくなり、空欄はそのまま NULL＝「不問」として保存される。
    //   ★着手前は features/combo/requiredPublished.ts が zod とは別に走っていた ——
    //     「不問を選んだ」と「空のまま」を payload では区別できず(どちらも null)、
    //     フォーム state だけが区別を持っていたためである。**その区別を諦めたので門も消えた**
    //     (開発者裁定＝「空欄と NULL の状態がわかりにくい」)。
    //   ⇒ 判定は zod だけに戻った。必須は damage / knockdownAdvantage の 2 欄である。
    if (!parsed.success) {
      const issues: ValidationIssue[] = parsed.error.issues.map((i) => ({
        code: "CLIENT",
        severity: "error" as const,
        // ★★M24-04: 生のフィールド名のまま持つ。日本語の呼び名は表示側
        //   (ValidationDisplay の fieldLabel)で付ける——タブの振り分けが
        //   同じ値を見るため、ここで書き換えると照合できなくなる。
        field: i.path.map(String).join("."),
        message: i.message,
      }));
      setValidationResult({ issues });
      toast.error(t("comboEditor.toast.invalidInput"));
      return;
    }

    // ★M43-10 §1.2-4: 「登録して採用」はパニッシュカウンター版のコンボしか採用できない
    //   (サーバの採用の API が VAL-C17 で拒否する)。★コンボを作る前に止める——作ってから
    //   採用だけが 400 で失敗すると、コンボだけが残る半端な状態になる(runCreate の採用は
    //   コンボの作成が成功した後に別の要求で呼ぶため)。
    //   区分の欄はこの導線ではロックされているが、遷移の state が来る経路を信用しきらない
    //   (state の区分が PC 版でなければロックされず、opponentMoveId だけで採用が走る)。
    if (adoptsAfterCreate && !isAdoptablePunishHitType(payload.hitType)) {
      setValidationResult({
        issues: [
          {
            code: "CLIENT",
            severity: "error",
            field: "hitType",
            message: t(PUNISH_REGISTRATION_REQUIRES_PC_MESSAGE_KEY),
          },
        ],
      });
      toast.error(t("comboEditor.toast.invalidInput"));
      return;
    }

    // copy/new → 常に POST。edit → hasKeyChanges で PATCH/PUT を分岐。
    if (mode === "new" || mode === "copy") {
      void flow.runCreateWithTrashCheck();
      return;
    }

    // M4-03: knockdownAdvantage 変更 + 紐付きセットプレイあり → 確認モーダル
    const existingSetups = initial?.setups ?? [];
    if (existingSetups.length > 0 && !pendingCarryOptions) {
      const oldKA = initial?.knockdownAdvantage ?? null;
      const newKA = parseOptInt(basic.knockdownAdvantage);
      if (oldKA !== newKA) {
        setShowKnockdownModal(true);
        return;
      }
    }

    flow.proceedSave(pendingCarryOptions);
  };

  const proceedSave = (setupCarryOptions?: SetupCarryOptionsInput) => {
    if (initial && initialKey) {
      const currentKey: ComboKeyFields = {
        characterId: basic.characterId,
        starterMoveId: effectiveStarterMoveId,
        position: nullIfEmpty(basic.position),
        opponentStance: nullIfEmpty(basic.opponentStance),
        hitType: nullIfEmpty(basic.hitType),
        opponentSize: nullIfEmpty(basic.opponentSize),
        starterMeaty: basic.starterMeaty,
        steps,
      };
      if (hasKeyChanges(initialKey, currentKey)) {
        setPendingCarryOptions(setupCarryOptions);
        setShowPutConfirm(true);
        return;
      }
      // ★initial はこのブロックで存在が確定している。そのまま渡すことで
      //   buildPatchPayload 側に version の既定値が要らなくなる(M22-03 §4.4)。
      flow.runPatch(initial, setupCarryOptions);
      return;
    }
    flow.runCreate();
  };

  const handleKnockdownConfirm = (options: SetupCarryOptionsInput) => {
    setShowKnockdownModal(false);
    setPendingCarryOptions(options);
    flow.proceedSave(options);
  };

  return { onSave, proceedSave, handleKnockdownConfirm };
}

/** 更新の要求(PATCH ＝識別キーを変えない ／ PUT ＝変える)。 */
function createUpdateRequests(c: SaveFlowContext, flow: SaveFlow) {
  const { initial, pendingCarryOptions, setShowPutConfirm, patchMut, putMut } = c;
  const runPatch = (
    target: ComboDetail,
    setupCarryOptions?: SetupCarryOptionsInput,
  ) => {
    patchMut.mutate(
      // ★M57-01: 版は live の target ではなく、フォームが元にした版(baseVersion)を送る。
      { ...buildPatchPayload(target, c, c.baseVersion ?? target.version), setupCarryOptions },
      {
        onSuccess: (data) => flow.handleSaveSuccess(data, false),
        onError: (err) => flow.handleError(err),
      },
    );
  };

  const runPut = () => {
    setShowPutConfirm(false);
    if (!initial) return;
    const implicitCarry = !pendingCarryOptions && (initial?.setups?.length ?? 0) > 0;
    const payload = {
      ...buildCreatePayload(c),
      // ★M57-01: live の initial.version ではなく、フォームが元にした版を送る。
      version: c.baseVersion ?? initial.version,
      setupCarryOptions: pendingCarryOptions,
    };
    putMut.mutate(payload, {
      onSuccess: (data) => flow.handleSaveSuccess(data, implicitCarry),
      onError: (err) => flow.handleError(err),
    });
  };

  return { runPatch, runPut };
}
