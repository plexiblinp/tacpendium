// 保存が拒否されたときの見せ方(競合のダイアログ ・検証の課題 ・重複 ・通信断)と、競合のダイアログの道。
import { toast } from "sonner";

import { VAL_C02_DUPLICATE_COMBO } from "@/constants/api-error";
import { unreachableMessage } from "@/lib/api-error-message";

import { dropAnchoredStarterIssue } from "./comboEditorForm";
import type { SaveFlow, SaveFlowContext } from "./comboEditorSaveFlow";
import { classifySaveError, isConflictDialogKind } from "./saveError";

/** 競合のダイアログの 3 つの道と、保存の失敗の振り分け。 */
export function createSaveErrorHandlers(c: SaveFlowContext, flow: SaveFlow) {
  const {
    startsWithAnchoredStarter,
    setValidationResult,
    setDuplicateIssue,
    setConflictKind,
    navigate,
    exit,
    t,
  } = c;
  // 「読み込み直す」の実処理(M22-04 §4.3-3)。★2 段目の確認を通ったときだけ呼ばれる。
  //
  // ★フォーム state の部分的な作り直しではなく、画面ごと読み込み直す。理由——
  //   この画面(ComboEditor とそのフック)の初期化は useState の遅延初期化(initialBasic / initial.steps /
  //   linkedSetups …)に散っており、「読み込み直し用の再初期化」を別に書くと
  //   初期化経路が 2 本になって必ずドリフトする(E-76)。読み込み直しは
  //   利用者が入力の消失を承知して選んだ操作であり、部分的に残す意味も無い。
  const handleConflictReload = () => {
    setConflictKind(null);
    window.location.reload();
  };

  // ★【追補・M22-04 §4.7.2-1】404 のときに「保存する道」を出す。
  //
  // ★★これは上書きの道ではない。旧行はもう無いのだから、誰の編集も壊さない——
  //   別の行を新しく作るだけである。⇒ 上書きの道を出さないと決めた §4.4 案 (A) とも
  //   FR501(誤上書きの防止)とも矛盾しない。
  //   ★この一文を消さないこと。書かないと、次の担当が「案 (A) に反する」と読んで削る。
  //
  // ★重複(VAL-C02)になったら、新しい見せ方は作らず既存の DuplicateWarning へ落ちる
  //   (§4.7.3)。runCreate の onError → handleError → validation 分岐がそれを行う。
  //   ⇒ そのためにモーダルを先に閉じる(閉じないと重複の表示が裏に隠れる)。
  const handleConflictSaveAsNew = () => {
    setConflictKind(null);
    flow.runCreate();
  };

  // ★【追補・M22-04 §4.7.2-2】最小の脱出路。「新しく登録する」を選ばない利用者に要る。
  //   ★M56-01: 一覧の中で使う形(inline)では、既に一覧に居る。⇒ 画面を移らず onCancel(フォームを閉じる)。
  //     ★［読み込み直す］(上)は inline でも画面ごと読み込み直す(DES-005 §5.7 規則 8。開発者の決定 2026-11-11)。
  const handleConflictGoToList = () => {
    setConflictKind(null);
    if (exit.kind === "inline") {
      exit.onCancel();
      return;
    }
    navigate("/combos");
  };

  // 保存が拒否されたときの見せ方(M22-04 §4.1〜§4.3)。
  //
  // ★★ここでフォームの state を触らないこと。競合は「利用者が時間をかけて何かを
  //   書いたあと」に起き、保存を押すまで気づかない。⇒ 「安全側に倒す」つもりの
  //   自動再読込・自動リセットが、そのまま作業の消失になる(§4.1-1・§4.1-2)。
  //   読み込み直すかどうかは、2 段階の確認を経て利用者が決める。
  //
  // ★分岐はエラーコードで行う(classifySaveError)。ステータス 409 で分けてはならない。
  const handleError = (err: unknown) => {
    const parsed = classifySaveError(err);

    if (isConflictDialogKind(parsed.kind)) {
      setConflictKind(parsed.kind);
      return;
    }
    if (parsed.kind === "validation" && parsed.validations) {
      // ★M43-13: 400 の本文にも VAL-C03 の警告が並びうる(保存後と同じ扱いで落とす)。
      setValidationResult(
        dropAnchoredStarterIssue(parsed.validations, startsWithAnchoredStarter),
      );
      const dup = parsed.validations.issues.find(
        (i) => i.code === VAL_C02_DUPLICATE_COMBO && i.severity === "error",
      );
      if (dup) {
        setDuplicateIssue(dup);
      }
      toast.error(t("comboEditor.toast.saveFailed"));
      return;
    }
    // ★サーバ由来のメッセージだけを出す。通信断など API 応答が無い経路
    //   (fetch が TypeError を投げる)では parsed.code が null になり、
    //   そのまま出すと "Failed to fetch" が利用者へ出る。
    // ★M60-01(開発者の決定 §9.4-3): サーバーに届かない失敗(fetch の失敗 ・本文の無い 5xx)は、
    //   入口 ・各画面と同じ「届かない」の文にする(判定は apiErrorReason と同じ unreachableMessage)。
    //   それ以外のコードの無い失敗は今までどおり「通信エラーが発生しました。」。
    toast.error(
      parsed.code !== null
        ? parsed.message!
        : (unreachableMessage(err, t) ?? t("comboEditor.toast.networkError")),
    );
  };

  return {
    handleConflictReload,
    handleConflictSaveAsNew,
    handleConflictGoToList,
    handleError,
  };
}
