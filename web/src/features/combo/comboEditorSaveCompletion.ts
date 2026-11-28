// 保存が済んだ後(離脱ガードの基準値を合わせる ・遷移先 ・完了のトースト ・警告つきで留まる)。
import { toast } from "sonner";

import { withRegisteredCombo } from "@/features/punish/returnTarget";

import { toComboEditorSaved, type ComboEditorSavedVia } from "./comboEditorExit";
import { dropAnchoredStarterWarning, formDirtyKey } from "./comboEditorForm";
import type { SaveFlowContext } from "./comboEditorSaveFlow";
import type { Combo } from "./types";

/** 保存の成功の見せ方と、成功の後の遷移(紐付けだけが落ちた経路を含む)。 */
export function createSaveCompletion(c: SaveFlowContext) {
  const {
    mode,
    initial,
    basic,
    steps,
    setupsToCreate,
    linkedSetups,
    startsWithAnchoredStarter,
    adoptsAfterCreate,
    punishReturn,
    returnTo,
    punishContext,
    setValidationResult,
    setDirtyBaseline,
    setPendingNavigateTo,
    invalidatePunish,
    leaveAfterSaveTo,
    exit,
    pendingSavedRef,
    setBaseVersion,
    t,
  } = c;
  // ★★M56-01: 保存が済んだ後の出口。page(既定)は今のまま leaveAfterSaveTo で移る。
  //   inline は画面を移らず、呼び手の onSaved を呼ぶ(トースト ・警告の確認は今のまま先に出す)。
  const exitAfterSave = (dest: string, combo: Combo, via: ComboEditorSavedVia) => {
    if (exit.kind === "inline") {
      exit.onSaved(toComboEditorSaved(initial, mode, combo.id, combo, via));
      return;
    }
    leaveAfterSaveTo(dest);
  };

  // 警告の確認ダイアログの［進む］。応答は警告の分岐で控えておいたもの。
  const proceedAfterWarning = (dest: string) => {
    const saved = pendingSavedRef.current;
    pendingSavedRef.current = null;
    if (exit.kind === "inline") {
      // ★inline は画面を移らない(不変条件)。応答を控えていない経路は無いが、あっても遷移へは落とさない。
      if (saved) exitAfterSave(dest, saved, "save");
      return;
    }
    leaveAfterSaveTo(dest);
  };

  // 警告の確認ダイアログの［留まる］。
  // ★★M56-02(§4.3-3): 保存は済んでいる。inline なら必ず呼び手へ伝える(keepOpen)——
  //   伝えないと、呼び手は保存の前の行(識別キーを変えた保存なら消えた古い id)のまま
  //   フォームを持ち続け、続けて保存すると 2 件目 ・409 になる。
  //   ★送る版は handleSaveSuccess が既に応答の版へ進めている(規則 10)。
  // ★page(専用画面)は今のまま何も呼ばない(画面に留まる)。
  const stayAfterWarning = () => {
    const saved = pendingSavedRef.current;
    pendingSavedRef.current = null;
    if (exit.kind !== "inline" || !saved) return;
    exit.onSaved(toComboEditorSaved(initial, mode, saved.id, saved, "save"), { keepOpen: true });
  };
  // 保存後の遷移先(M24-01 §4.4 / SM-084)。
  //
  // ★新規登録だけ一覧へ返す。編集(mode === "edit")の遷移先は変えない
  //   ——SM-084 は「新規登録の」遷移先だけを言っている。
  // ★mode === "copy" も現行どおり詳細へ返す(2026-08-25 開発者判断で確定)。
  //   コピーは元から値が入っている分、入力ミスに気づきにくい。まず 1 件を詳細で
  //   確かめられるようにする。SM-084 の memo も「新規登録の」遷移先しか言っていない。
  // ★戻り先の一覧が「いま保存したコンボのキャラ」を対象にしていること(§4.4)は、
  //   既定キャラ解決の段 1(URL クエリ)で成立させる。段 2 の sessionStorage 経由に頼らない
  //   ——一覧側が URL を空で開いたときにしか復元しないため、確実なのは段 1 である。
  const saveDestination = (data: Combo): string => {
    if (mode !== "new") return `/combos/${data.id}`;
    const characterId = data.characterId ?? basic.characterId;
    return `/combos?character_id=${characterId}`;
  };

  const handleSaveSuccess = (rawData: Combo, implicitCarry = false) => {
    const data = dropAnchoredStarterWarning(rawData, startsWithAnchoredStarter);
    // ★M57-01(別タブ): 保存が済んだら、送る版を応答の版へ進める(続けて保存しても 409 にしない)。
    if (data.version != null) setBaseVersion(data.version);
    setValidationResult(data.validations ?? null);
    // ★★M24-04(CO-003): 保存が成功したら dirty を落とす。落とさないと保存直後の遷移で
    //   毎回「保存していない変更があります」が出て、機能そのものが邪魔になる。
    // ★警告つきで留まる分岐(pendingNavigateTo)でも保存自体は成立しているため、
    //   data.id の検査より前に落とす。
    setDirtyBaseline(formDirtyKey(basic, steps, setupsToCreate, linkedSetups));
    if (!data.id) return;
    // 確定反撃サーチからの遷移なら元の位置へ復帰する(登録したコンボが孫に現れる)。
    // ★M43-14: 新規登録なら、保存したコンボの id を戻り先に足す ⇒ 探す画面がその行へフォーカスと印を置く
    //   (戻り先が出発したノードの目印を持つとき＝成立ツリーの新規登録 ・M43-15 から手動確認レーンの
    //   「登録して採用」も。他は URL を変えない)。
    //   ★探す画面のツリーも取り直させる(useCreateCombo は確定反撃サーチを無効化しない)。
    const dest =
      mode === "new" && punishReturn != null
        ? withRegisteredCombo(punishReturn, data.id)
        : (returnTo ?? saveDestination(data));
    if (mode === "new" && punishReturn != null) invalidatePunish();
    const hasWarning = data.validations?.issues?.some((i) => i.severity === "warning") ?? false;
    if (hasWarning) {
      pendingSavedRef.current = data;
      setPendingNavigateTo(dest);
    } else {
      const linkedCount = initial?.setups?.length ?? 0;
      if (implicitCarry && linkedCount > 0) {
        toast.success(t("comboEditor.toast.setupsCarried", { n: linkedCount }));
      } else if (punishContext && adoptsAfterCreate) {
        // ★M43-10: 採用が走ったかは adoptsAfterCreate で決まる(旧 isPunishRegistration は区分の
        //   プリフィルも条件に含んでおり、state の区分が不正でも採用だけは走る経路と食い違った)。
        // 確定反撃サーチ経由の登録。どの相手技(と始動技)向けに反映されたか見失わないよう明示する。
        toast.success(
          punishContext.starterLabel
            ? t("comboEditor.toast.punishRegisteredWithStarter", {
                opponent: punishContext.opponentLabel,
                starter: punishContext.starterLabel,
              })
            : t("comboEditor.toast.punishRegistered", {
                opponent: punishContext.opponentLabel,
              }),
        );
      } else if (punishContext) {
        toast.success(
          t("comboEditor.toast.punishComboSaved", { opponent: punishContext.opponentLabel }),
        );
      } else {
        toast.success(t("comboEditor.toast.saved"));
      }
      // ★保存が済んだあとの遷移は番人の補正を通す。通さないと履歴に編集画面の
      //   複製が 1 枚残り、戻るを 1 回多く押すことになる。
      exitAfterSave(dest, data, "save");
    }
  };

  // ★★M24-12: 保存(POST)は成功したが、後続の紐付け(既存セットプレイ / 確定反撃)で
  //   落ちた経路。handleSaveSuccess を通らないため、dirty を落とすのも番人の補正も
  //   ここで行う必要がある。
  //   ★★素の navigate を書くと「離れたつもりで編集画面自身へ戻る」状態になる——
  //     ガードはブラウザ履歴に 1 枚積んでおり、離脱はその 1 枚ぶんの補正を要する
  //     (DES-005 §5.7)。しかも dirty が落ちていないため確認ダイアログまで出る。
  //   ★M24-04 の手動確認で出た欠陥(④-1)と同型である。当時は保存の正常系だけが
  //     直され、この 3 経路は残っていた(既存のテストが 1 本も踏んでいない)。
  //   ★★M56-01: 本登録への昇格(ComboEditorSaveRow ・via "promote")もここを通る。
  //     名前は「離れる」だが、出口が inline(一覧の中で使う形)なら画面を離れず、呼び手の onSaved を呼ぶ
  //     (exitAfterSave)。dirty を落とすのはどちらの出口でも同じである。
  //     ★★M56-05: inline の編集には昇格の口が無くなった(ComboEditorSaveRow の `inline`)。⇒ 本番で昇格がここを
  //       通るのは専用画面だけである。inline の分岐は出口の表(comboEditorExit.ts)どおり残してある。
  const leaveAfterPartialFailure = (
    dest: string,
    combo: Combo,
    via: ComboEditorSavedVia = "partialFailure",
  ) => {
    // ★M57-01(別タブ): 保存(昇格を含む)は済んでいる。⇒ 送る版を応答の版へ進める。
    if (combo.version != null) setBaseVersion(combo.version);
    setDirtyBaseline(formDirtyKey(basic, steps, setupsToCreate, linkedSetups));
    exitAfterSave(dest, combo, via);
  };

  return {
    saveDestination,
    handleSaveSuccess,
    leaveAfterPartialFailure,
    exitAfterSave,
    proceedAfterWarning,
    stayAfterWarning,
  };
}
