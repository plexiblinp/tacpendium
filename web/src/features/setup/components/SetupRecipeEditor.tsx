import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { InfoMark } from "@/components/InfoMark";
import { MAX_SETUP_STEP_COUNT } from "@/constants/input-limits";
import {
  MODIFIER_NON_MOVE_TYPES,
  MOVE_SELECT_PLACEHOLDER_KEY,
  NON_MOVE_FILTER,
  NON_MOVE_GROUP_LABEL_KEY,
} from "@/features/combo/labels";
import { RECIPE_STEPS_EMPTY_KEY } from "@/features/combo/recipeDisplay";
import type { Modifiers, Step } from "@/features/combo/types";
import { ControllerInputOmissionToggle } from "@/features/combo/components/ControllerInputOmissionToggle";
import {
  useClearHiddenSelection,
  useControllerInputOmission,
} from "@/features/combo/hooks/useControllerInputOmission";
import { useMoveAliasLookup } from "@/features/combo/hooks/useMoveAliasLookup";
import { useStepListEditing } from "@/features/combo/hooks/useStepListEditing";
import { NO_ALIAS } from "@/features/combo/moveLabel";
import { ModifiersEditor } from "@/features/combo/components/ModifiersEditor";
import {
  SortableStepList,
  stepSortableId,
} from "@/features/combo/components/SortableStepList";
import { RecipeSplitLayout } from "@/features/combo/components/RecipeSplitLayout";
import { StepReplaceBanner } from "@/features/combo/components/StepReplaceBanner";
import { StepRow, StepRowOverlay } from "@/features/combo/components/StepRow";
import { VirtualController } from "@/features/combo/components/VirtualController/VirtualController";
import type { StepInput } from "@/features/combo/components/VirtualController/useControllerInput";
import {
  MOVE_CATEGORY_ORDER,
  moveCategoryLabel,
} from "@/features/moves/types";
import type { Move } from "@/features/moves/types";
import { useMovesByCharacter } from "@/features/moves/api";
import { useOrderedMoves } from "@/features/moves/moveOrderDictionary";
import type { Translate } from "@/lib/translate";

import type { SetupStepInput } from "../types";

interface Props {
  characterId: number;
  steps: SetupStepInput[];
  onChange: (newSteps: SetupStepInput[]) => void;
  /**
   * セットプレイ全体を保存する（M21-04）。★保存導線は SetupEditorPage(保存の入口は useSetupSave)が持つため上から渡す。
   *
   * ★**コンボ編集画面へ同梱されるセットプレイ行（`SetupInputRow`）では渡さない。**
   *   同梱の行に保存導線は存在せず（親コンボの保存に含まれる）、渡すものが無いためである。
   *   その場合、物理からの保存は「この面では行えません」として読取表示に出る（§4.5-3）。
   */
  onSave?: () => void;
  /** いま保存できる状態か。★画面の保存ボタンの `disabled` と同じ式を渡すこと。 */
  canSave?: boolean;
  /**
   * ★★M58-02: 並べ方。`"split"`＝幅 1024(`lg`)以上で 左＝盤 ／ 右＝ステップの一覧 の 2 段
   *   (コンボの登録 ・編集と同じ RecipeSplitLayout)。セットプレイの登録 ・編集画面(SetupEditorFields)だけが渡す。
   * ★省略時(`"stacked"`)は今の縦のまま。**コンボの登録画面に束ねたセットプレイの行(SetupInputRow)は渡さない**
   *   (2 段の下の全幅の節の中に在る＝指示書 §4.1)。
   */
  layout?: "stacked" | "split";
}

const NOTES_MAX_LENGTH = 50;

function renderStepLabel(
  step: SetupStepInput,
  movesById: Map<number, Move>,
  t: Translate,
): string {
  if (step.moveId == null) {
    const tp = MODIFIER_NON_MOVE_TYPES.find((x) => x.value === step.modifiers?.type);
    // M16-06(FB⑥): M15-03 で確立した user 語彙に揃える。
    // M24-04(SM-112): 旧称「共通システム（移動・その他）」は optgroup と同じ 1 本の定数へ寄せた。
    return t(tp ? tp.labelKey : NON_MOVE_GROUP_LABEL_KEY);
  }
  const move = movesById.get(step.moveId);
  return move?.nameJa ?? move?.code ?? t("setup.recipeEditor.moveFallback", { id: step.moveId });
}

const reorder = (arr: SetupStepInput[]) => arr.map((s, i) => ({ ...s, _order: i + 1 }));

// ModifiersEditor・StepRow が期待する Step 型に変換(表示だけに使う。保存の形は SetupStepInput のまま)。
// ★M43-11: 行の表示をコンボと同じ StepRow へ寄せたため、ダイアログ用だった変換を行にも使う。
function toInternalStep(s: SetupStepInput, idx: number): Step {
  return { stepOrder: idx + 1, moveId: s.moveId ?? undefined, modifiers: s.modifiers };
}

function groupMovesByCategory(moves: Move[]) {
  const map = new Map<string, typeof moves>();
  for (const m of moves) {
    const list = map.get(m.category) ?? [];
    list.push(m);
    map.set(m.category, list);
  }
  return map;
}

// setup 用レシピエディタ。SF6 仮想コントローラ + 技セレクタ + ステップリスト(M4-02)。
export function SetupRecipeEditor({
  characterId,
  steps,
  onChange,
  onSave,
  canSave,
  layout = "stacked",
}: Props) {
  const { t } = useTranslation();
  const split = layout === "split";
  const movesQ = useMovesByCharacter(characterId);
  // ★M48-02(CHANGE-247 h・P-55): 技の並び順の辞書(コンボのレシピと同じ並びにする)。
  const moves = useOrderedMoves(characterId, movesQ.data) ?? [];
  const movesLoading = movesQ.isLoading;

  // 全技プルダウンは既定折りたたみ(指摘16)。
  const [pulldownOpen, setPulldownOpen] = useState(false);
  // 技/非技ステップを 1 セレクタへ統合(指摘17)。値は moveId(数値文字列)or "nonmove:<type>"、未選択は ""。
  const [selectedValue, setSelectedValue] = useState<string>("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  // ★M43-11: 足す・技変更・並べ替え・削除はコンボと同じフックを通す(§9.4-3 = (a))。
  const stepList = useStepListEditing<SetupStepInput>({
    steps,
    onChange,
    reorder,
    // ★M57-02(VAL-S10): 201 手目は足せない(サーバの上限と同じ値)。
    maxCount: MAX_SETUP_STEP_COUNT,
  });
  // ★技変更中は置き換えであり手数が増えないため、上限に達していても足す口を閉じない。
  const addBlockedByLimit = stepList.atLimit && stepList.replacingIndex === null;
  // プルダウンの区分絞り込み(FB④)。"all"=全カテゴリ、NON_MOVE_FILTER=非技ステップのみ。
  const [filterCategory, setFilterCategory] = useState<string>("all");

  useEffect(() => {
    steps.forEach((step, i) => {
      if (step.modifiers?.notes && step.modifiers.notes.length > NOTES_MAX_LENGTH) {
        console.warn(
          `setup_steps[${i}].modifiers.notes が 50 文字を超えています: ${step.modifiers.notes.length} 文字`, // i18n-allow: 開発用(console)
        );
      }
    });
  }, [steps]);

  const movesById = useMemo(() => {
    const m = new Map<number, Move>();
    for (const mv of moves) m.set(mv.id, mv);
    return m;
  }, [moves]);
  // ★M44-04 追補: ステップ一覧の技名の横に、既定のプリセットの表記を小さく添える
  //   (コンボ側の StepRow と同じ見せ方。仮想コントローラと同じフックを共有する)。
  const aliasLookup = useMoveAliasLookup(characterId) ?? NO_ALIAS;

  // ★★M30-01(SM-100): 全技一覧から「ボタンで入力できる技」を省く切替。
  //   述語は moveSurfacing の isControllerSurfaced の裏返し 1 本である。
  // ★★面は "setup" である(M31-06)。⇒ setup_only の技はこの面**だけ**に出る。
  //   ★"combo" へ倒すと、本サブが作った経路の意味そのものが消える。
  const { omitSurfaced, setOmitSurfaced, visibleMoves, omittedCount } =
    useControllerInputOmission(characterId, moves, "setup");
  const grouped = useMemo(
    () => groupMovesByCategory(visibleMoves),
    [visibleMoves],
  );
  // ★M30-01(レビュー 高-4): 一覧から消えた技が選ばれたままだと、画面に出ていない技を
  //   ［追加］で積めてしまう。⇒ 消えた時点で選択を外す。
  useClearHiddenSelection(visibleMoves, selectedValue, setSelectedValue);

  const handleAdd = () => {
    if (selectedValue === "") return;
    const nonMoveType = selectedValue.startsWith("nonmove:")
      ? selectedValue.slice("nonmove:".length)
      : null;

    // dash は M16-04 で system move へ一本化。「システム」optgroup(moveId)から選ぶと
    // 下の moveId 経路で system move step として追加される(modifiers.type dash は撤去済み)。
    const newStep: SetupStepInput =
      nonMoveType != null
        ? { moveId: undefined, modifiers: { type: nonMoveType } }
        : { moveId: Number(selectedValue), modifiers: undefined };
    // ★M43-11: 技変更中ならその行を置き換える(末尾へ足さない)。
    stepList.add(newStep);
  };

  // ★物理コントローラ・キーボード・コマンド技の入力も onStepAdd でここへ来る(分岐は stepList.add)。
  const handleVCStepAdd = (partial: StepInput) => {
    const newStep: SetupStepInput = {
      moveId: partial.moveId ?? undefined,
      modifiers: partial.modifiers ?? undefined,
    };
    stepList.add(newStep);
  };

  const handleVCStepDelete = () => {
    stepList.removeLast();
  };

  // 物理コントローラのショートカットから、直前に確定したステップの修飾情報を開く(M21-04 §4.2 の 4)。
  // ★既存の編集ダイアログの入口(editingIndex)をそのまま使う。修飾の選択肢は物理側に持たない。
  const handleVCOpenLastStepModifiers = () => {
    if (steps.length === 0) return;
    openModifiers(steps.length - 1);
  };

  // ★M43-11: 補足のダイアログを開くときは技変更中を取り消す(コンボと同じ)。
  const openModifiers = (idx: number) => {
    stepList.cancelReplace();
    setEditingIndex(idx);
  };

  // ★M43-11: ↑↓ もドラッグと同じ moveItem を通す。
  const handleMoveUp = (idx: number) => {
    if (idx === 0) return;
    stepList.move(idx, idx - 1);
  };

  const handleMoveDown = (idx: number) => {
    if (idx === steps.length - 1) return;
    stepList.move(idx, idx + 1);
  };

  const handleDelete = (idx: number) => {
    stepList.remove(idx);
  };

  const handleModifiersSave = (idx: number, newMods: Modifiers | undefined) => {
    onChange(steps.map((s, i) => (i === idx ? { ...s, modifiers: newMods } : s)));
    setEditingIndex(null);
  };

  // ★M58-02: 盤(帯 ・上限 ・仮想コントローラ ・全技一覧)と、一覧(補足の説明 ・行 ・手数)。
  //   `"split"` は RecipeSplitLayout の左右へ、`"stacked"` は今の順(盤 → 一覧 → 手数)のまま縦に描く。
  const boardPart = (
    <>
      {/* ★M43-11: 技変更中の目印は入力欄(仮想コントローラ)の真上に出す。 */}
      <StepReplaceBanner
        index={stepList.replacingIndex}
        onCancel={stepList.cancelReplace}
      />
      {addBlockedByLimit && (
        <p role="status" className="text-xs text-destructive" data-testid="recipe-step-limit">
          {t("setup.recipeEditor.stepLimitReached", { max: MAX_SETUP_STEP_COUNT })}
        </p>
      )}
      <VirtualController
        characterId={characterId}
        moves={moves}
        context="setup"
        onStepAdd={handleVCStepAdd}
        onStepDelete={handleVCStepDelete}
        onSave={onSave}
        canSave={canSave}
        onOpenLastStepModifiers={handleVCOpenLastStepModifiers}
        stepCount={steps.length}
        replacing={stepList.replacingIndex !== null}
      />

      {/* 全技から選ぶプルダウン(既定折りたたみ・網羅フォールバック、指摘16/17) */}
      <div className="space-y-2 rounded bg-muted/40 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPulldownOpen((v) => !v)}
            aria-expanded={pulldownOpen}
            className="rounded border border-input bg-card px-2 py-1 text-xs font-medium hover:bg-muted"
            data-testid="recipe-pulldown-toggle"
          >
            {pulldownOpen
              ? t("setup.recipeEditor.pulldownClose")
              : t("setup.recipeEditor.pulldownOpen")}
          </button>
          <span className="text-xs text-muted-foreground">
            {t("setup.recipeEditor.pulldownHint")}
          </span>
        </div>

        {pulldownOpen && (
          <div className="space-y-2">
            {/* ★M30-01(SM-100): 既定 OFF。省かれるのはコントローラのどれかの面から
                押せる技だけであり、残る集合は未掲載タブと完全に一致する。 */}
            <ControllerInputOmissionToggle
              checked={omitSurfaced}
              onChange={setOmitSurfaced}
              omittedCount={omittedCount}
            />
            {/* 区分で絞り込み(FB④、非技ステップ統合=指摘17) */}
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              {t("setup.recipeEditor.categoryFilter")}
              <select
                className="rounded border border-input px-2 py-1 text-xs"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                data-testid="recipe-category-filter"
              >
                <option value="all">{t("setup.recipeEditor.categoryAll")}</option>
                {MOVE_CATEGORY_ORDER.map((cat) => {
                  const list = grouped.get(cat);
                  if (!list || list.length === 0) return null;
                  return (
                    <option key={cat} value={cat}>
                      {moveCategoryLabel(cat, t)}
                    </option>
                  );
                })}
                <option value={NON_MOVE_FILTER}>{t(NON_MOVE_GROUP_LABEL_KEY)}</option>
              </select>
            </label>
            <select
              className="w-full rounded border border-input px-2 py-1.5 text-sm"
              value={selectedValue}
              onChange={(e) => setSelectedValue(e.target.value)}
              disabled={movesLoading}
              data-testid="recipe-move-select"
            >
              <option value="">
                {movesLoading
                  ? t("setup.recipeEditor.movesLoading")
                  : t(MOVE_SELECT_PLACEHOLDER_KEY)}
              </option>
              {MOVE_CATEGORY_ORDER.filter(
                (cat) => filterCategory === "all" || cat === filterCategory,
              ).map((cat) => {
                const list = grouped.get(cat);
                if (!list || list.length === 0) return null;
                return (
                  <optgroup key={cat} label={moveCategoryLabel(cat, t)}>
                    {list.map((mv) => (
                      <option key={mv.id} value={String(mv.id)}>
                        {mv.nameJa ?? mv.code}
                      </option>
                    ))}
                  </optgroup>
                );
              })}
              {(filterCategory === "all" || filterCategory === NON_MOVE_FILTER) && (
                <optgroup label={t(NON_MOVE_GROUP_LABEL_KEY)}>
                  {MODIFIER_NON_MOVE_TYPES.map((tp) => (
                    <option key={tp.value} value={`nonmove:${tp.value}`}>
                      {t(tp.labelKey)}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

            <button
              type="button"
              className="rounded bg-info px-3 py-1 text-sm text-info-foreground hover:bg-info/90 disabled:opacity-40"
              onClick={handleAdd}
              disabled={selectedValue === "" || addBlockedByLimit}
              data-testid="recipe-add-step"
            >
              {t("setup.recipeEditor.addStep")}
            </button>
          </div>
        )}
      </div>
    </>
  );
  const stepsPart = (
    <>
      {steps.length > 0 && (
        <div className="flex items-center gap-1 px-1 text-xs text-muted-foreground">
          {/* ★M43-11: 「編集」ボタンを「補足」へ改めたため、見出しも揃えた。 */}
          <span>{t("comboEditor.stepList.modifiersHelpHeading")}</span>
          <InfoMark
            topic="setup-recipe-modifier"
            text={t("help.recipeModifier")}
            ariaLabel={t("comboEditor.stepList.modifiersHelpAria")}
          />
        </div>
      )}

      {/*
        ★M43-11: 行はコンボと同じ StepRow で描く(つまみ・技変更・補足・削除)。
        ★★M24-05(SM-052)で揃えた補足の要約(ModifiersSummary)も StepRow の中で同じ 1 本を通る。
        ★技が見つからないときの表記はセットプレイ側の renderStepLabel のまま(label で渡す)。
      */}
      <SortableStepList
        count={steps.length}
        onMove={stepList.move}
        onDragStart={stepList.cancelReplace}
        renderOverlay={(idx) => (
          <StepRowOverlay
            step={toInternalStep(steps[idx], idx)}
            index={idx}
            total={steps.length}
            movesById={movesById}
            aliasLookup={aliasLookup}
            label={renderStepLabel(steps[idx], movesById, t)}
            stackAtLg={split}
          />
        )}
      >
        <ul className="space-y-1">
          {steps.map((step, idx) => (
            <StepRow
              key={stepSortableId(idx)}
              sortableId={stepSortableId(idx)}
              step={toInternalStep(step, idx)}
              index={idx}
              total={steps.length}
              movesById={movesById}
              aliasLookup={aliasLookup}
              label={renderStepLabel(step, movesById, t)}
              replacing={stepList.replacingIndex === idx}
              onMoveUp={() => handleMoveUp(idx)}
              onMoveDown={() => handleMoveDown(idx)}
              onReplace={() => stepList.toggleReplace(idx)}
              // ★M58-02(§4.3): 2 段の右の段では幅 390 と同じ「技名 1 行目 ・操作 2 行目」。
              stackAtLg={split}
              onDelete={() => handleDelete(idx)}
              onEdit={() => openModifiers(idx)}
            />
          ))}
          {steps.length === 0 && (
            <li
              className="py-3 text-center text-sm text-muted-foreground"
              data-testid="setup-recipe-steps-empty"
            >
              {t(RECIPE_STEPS_EMPTY_KEY)}
            </li>
          )}
        </ul>
      </SortableStepList>
      {steps.length > 0 && (
        <div className="flex justify-end">
          <span className="text-xs text-muted-foreground">
            {t("setup.item.stepCount", { stepCount: steps.length })}
          </span>
        </div>
      )}
    </>
  );

  return (
    <fieldset className="space-y-3 rounded-lg border border-input p-4">
      <legend className="px-2 text-sm font-semibold">{t("setup.recipeEditor.legend")}</legend>

      {split ? (
        <RecipeSplitLayout board={boardPart} steps={stepsPart} stepCount={steps.length} />
      ) : (
        <>
          {boardPart}
          {stepsPart}
        </>
      )}

      <ModifiersEditor
        open={editingIndex !== null}
        step={editingIndex !== null ? toInternalStep(steps[editingIndex], editingIndex) : undefined}
        stepIndex={editingIndex}
        movesById={movesById}
        onSave={handleModifiersSave}
        onOpenChange={(open) => { if (!open) setEditingIndex(null); }}
      />
    </fieldset>
  );
}
