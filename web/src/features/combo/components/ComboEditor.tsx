import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { PUNISH_SEARCH_LOCK_REASON_KEY } from "@/constants/punish";

import { fieldLabel } from "../comboEditorFieldLabel";
import { createComboEditorSaveFlow } from "../comboEditorSaveFlow";
import { countErrorsByTab } from "../editorTabs";
import { useComboEditorCharacterChange } from "../hooks/useComboEditorCharacterChange";
import { useComboEditorDirtyGuard } from "../hooks/useComboEditorDirtyGuard";
import { useComboEditorFormState } from "../hooks/useComboEditorFormState";
import { useComboEditorPunishContext } from "../hooks/useComboEditorPunishContext";
import { useComboEditorRealtimeDuplicate } from "../hooks/useComboEditorRealtimeDuplicate";
import { useComboEditorSaveState } from "../hooks/useComboEditorSaveState";
import { useComboEditorStarter } from "../hooks/useComboEditorStarter";
import { useComboEditorTabs } from "../hooks/useComboEditorTabs";
import type { ComboDetail } from "../types";
import { ComboEditorCharacterField } from "./ComboEditorCharacterField";
import { ComboEditorDialogs } from "./ComboEditorDialogs";
import { ComboEditorFieldsPanel } from "./ComboEditorFieldsPanel";
import { ComboEditorRecipePanel } from "./ComboEditorRecipePanel";
import { ComboEditorSaveRow } from "./ComboEditorSaveRow";
import { ComboEditorTabList } from "./ComboEditorTabList";
import { DuplicateRealtimeWarning } from "./DuplicateRealtimeWarning";
import { EditorTabNav } from "./EditorTabNav";
import { SaveWarningConfirmDialog } from "./SaveWarningConfirmDialog";
import { ValidationDisplay } from "./ValidationDisplay";

export {
  SAVE_BLOCKED_EMPTY_RECIPE_KEY,
  SAVE_BLOCKED_REASON_ID,
} from "../comboEditorConstants";

interface Props {
  mode: "new" | "edit" | "copy";
  initial?: ComboDetail;
  // 新規モードの既定キャラクター(M10-02 文脈追従)。一覧などのキャラ文脈から
  // 伝播された characterId を初期選択に用いる。不在時は既定キャラの解決順
  // (M24-01 §4.1-2)の段 2 以降へ落ちる。
  // 編集/コピー(initial あり)では無視され initial.characterId が優先される。
  initialCharacterId?: number;
  // ★M44-05(CHANGE-244 c): 画面のモード(「コンボ新規登録」「コンボ編集」等)の表示名。
  //   画面名の見出しを外し、「このコンボのキャラ」欄のラベル行に出す(縦を使わない)。
  modeLabel?: string;
}

// コンボ登録/編集の中核コンポーネント。
//
// 動作:
//   - mode="new":  新規登録モード。POST /api/combos。
//   - mode="copy": コピー登録モード。POST /api/combos。hasKeyChanges 判定をスキップ。
//   - mode="edit": 編集モード。hasKeyChanges() で PATCH/PUT を分岐。
//     PUT 時は確認ダイアログを挟む（指示書 §4.4.3、HANDOVER-001 §3.1）。
export function ComboEditor({ mode, initial, initialCharacterId, modeLabel }: Props) {
  const navigate = useNavigate();
  const punish = useComboEditorPunishContext(mode);
  const form = useComboEditorFormState({
    mode,
    initial,
    initialCharacterId,
    punishHitType: punish.punishHitType,
    punishLockedLead: punish.punishLockedLead,
  });
  const { basic, setBasic, steps, customStateDefs, orderedMoves } = form;
  const tabs = useComboEditorTabs(customStateDefs);
  const guard = useComboEditorDirtyGuard({ ...form, returnTo: punish.returnTo });
  const save = useComboEditorSaveState({ initial, steps });
  const { validationResult } = save;
  const { t } = useTranslation();
  const starter = useComboEditorStarter({ mode, initial, ...form, ...punish });
  const duplicates = useComboEditorRealtimeDuplicate({ mode, initial, ...form, ...starter });
  const flow = createComboEditorSaveFlow({
    mode, initial, navigate, t,
    ...punish, ...form, ...guard, ...save, ...starter,
  });

  // ★★M24-04(SM-148): 保存に失敗したとき、エラーが「今見ていないタブ」に在ることが
  //   分かるようにする(落とせない条件)。エラーのリスト本体は下に据え置いたまま、
  //   タブの見出しに件数を出す。
  const tabErrorCounts = useMemo(
    () => countErrorsByTab(validationResult?.issues),
    [validationResult],
  );

  const characterChange = useComboEditorCharacterChange({ ...form, ...save });

  // 入力タブ(レシピ以外)の 4 枚が同じ値で描く。
  const fieldsPanelProps = {
    activeTab: tabs.activeTab,
    basic,
    customStateDefs,
    setBasic,
    handleCreateTag: save.handleCreateTag,
    tagCreating: save.tagCreating,
    isPunishSearchContext: punish.isPunishSearchContext,
    focusTabNav: tabs.focusTabNav,
  };

  return (
    <div className="space-y-4">
      {/* ★★M48-02(CHANGE-247 f・開発者の依頼 2026-09-26): 左上の「← キャンセル」を消した
          ——タブ化で縦スクロールが減り、上に戻るための導線が要らなくなった(開発者)。
          仮登録のトグルは保存ボタンの行(キャンセル・保存の隣)へ移した。
          ★戻る手段は下の「キャンセル」とブラウザの戻るに残り、
            未保存の確認(NavigationGuardProvider)はどの経路でも今のまま効く。 */}
      <ComboEditorCharacterField
        characterId={basic.characterId}
        mode={mode}
        modeLabel={modeLabel}
        onChange={characterChange.handleCharacterChange}
        lockedReason={
          punish.isPunishSearchContext ? t(PUNISH_SEARCH_LOCK_REASON_KEY) : undefined
        }
      />

      {/* ★M24-08 第 2 部 C(SM-068): 判定に使わない項目を渡し、遷移しなくても
          「どこが差分か」が読めるようにする。判定キーとレシピは一致が確定しているため、
          差が出うるのはここに渡した項目だけである。 */}
      <DuplicateRealtimeWarning
        duplicates={duplicates}
        moves={orderedMoves ?? []}
        draft={{
          memo: basic.memo,
          damage: basic.damage,
          driveDamage: basic.driveDamage,
          saGaugeConsumed: basic.saGaugeConsumed,
          driveGaugeConsumed: basic.driveGaugeConsumed,
          knockdownAdvantage: basic.knockdownAdvantage,
          tagIds: basic.tagIds,
        }}
      />

      <ComboEditorTabList
        visibleTabs={tabs.visibleTabs}
        activeTab={tabs.activeTab}
        tabErrorCounts={tabErrorCounts}
        setActiveTab={tabs.setActiveTab}
      />

      {/* ★★M24-12: 常に 1 カラム。M15-05 の非対称 2 カラム(lg:grid-cols-[5fr_7fr])は
          撤去した——レシピは非常に長くなることがあり、2 カラムと相性が悪い
          (開発者逐語・D-578)。タブで割ったぶん、どの面も全幅を使える。 */}
      <div className="grid grid-cols-1 gap-4">
        {/* ★M44-03: 基本情報タブ。以降の入力タブ(キャラ固有状態・起き攻め・リンク・メディア)
            も同じ部品を、描く節を絞って描く(ComboEditorFieldsPanel)。 */}
        <ComboEditorFieldsPanel tab="basic" sections={["basic", "memo"]} {...fieldsPanelProps} />
        {tabs.hasCustomStatesTab && (
          <ComboEditorFieldsPanel tab="customStates" sections={["customStates"]} {...fieldsPanelProps} />
        )}

        <ComboEditorRecipePanel
          {...form}
          activeTab={tabs.activeTab}
          mode={mode}
          onSave={flow.onSave}
          canSaveNow={save.canSaveNow}
        />

        <ComboEditorFieldsPanel tab="oki" sections={["oki"]} {...fieldsPanelProps} />
        <ComboEditorFieldsPanel tab="links" sections={["links"]} {...fieldsPanelProps} />
      </div>

      {/* ★★M48-02(CHANGE-247 g・#19 の残課題): 「1 前 ／ 2 次 ／ 3 レシピ」。
          ★パネル群の直後に 1 つだけ置く ⇒ いま見ているタブの最後の項目の次に届く。 */}
      <EditorTabNav
        visibleTabs={tabs.visibleTabs}
        activeTab={tabs.activeTab}
        onSelect={tabs.handleNavSelect}
        onBackToFields={tabs.handleNavBack}
      />

      <ValidationDisplay
        result={validationResult ?? undefined}
        fieldLabel={(field) => fieldLabel(field, t)}
      />

      <ComboEditorSaveRow
        mode={mode}
        initial={initial}
        basic={basic}
        setBasic={setBasic}
        {...save}
        onSave={flow.onSave}
        handleCancel={guard.handleCancel}
        leaveAfterPartialFailure={flow.leaveAfterPartialFailure}
      />

      <ComboEditorDialogs initial={initial} {...save} {...flow} {...characterChange} />

      <SaveWarningConfirmDialog
        pendingNavigateTo={save.pendingNavigateTo}
        setPendingNavigateTo={save.setPendingNavigateTo}
        validationResult={validationResult}
        leaveAfterSaveTo={guard.leaveAfterSaveTo}
      />
    </div>
  );
}
