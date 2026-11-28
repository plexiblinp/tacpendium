import { useEffect, useMemo, useState } from "react";
import { Lock, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

import { InfoMark } from "@/components/InfoMark";
import { MAX_COMBO_STEP_COUNT } from "@/constants/input-limits";
import type { Move } from "@/features/moves/types";
import {
  MOVE_CATEGORY_ORDER,
  moveCategoryLabel,
} from "@/features/moves/types";

import { useMoveAliasLookup } from "../hooks/useMoveAliasLookup";
import { useStepListEditing } from "../hooks/useStepListEditing";
import { isOdVariantApplicable } from "../inputResolution";
import {
  MODIFIER_FLAGS_COMMON,
  MODIFIER_OD_VARIANT_FLAGS,
  MODIFIER_NON_MOVE_TYPES,
  MOVE_SELECT_PLACEHOLDER_KEY,
  NON_MOVE_FILTER,
  NON_MOVE_GROUP_LABEL_KEY,
} from "../labels";
import type { Modifiers, Step } from "../types";
import { formatRecipeLine, formatRecipeWords } from "../utils";
import {
  useClearHiddenSelection,
  useControllerInputOmission,
} from "../hooks/useControllerInputOmission";
import { CollapsibleFieldset } from "./CollapsibleFieldset";
import { ControllerInputOmissionToggle } from "./ControllerInputOmissionToggle";
import { ModifierOdVariantFields } from "./ModifierOdVariantFields";
import { ModifiersEditor } from "./ModifiersEditor";
import { RecipeBoardDialog } from "./RecipeBoardDialog";
import { RecipeSplitLayout } from "./RecipeSplitLayout";
import { SortableStepList, stepSortableId } from "./SortableStepList";
import { StepReplaceBanner } from "./StepReplaceBanner";
import { StepRow, StepRowOverlay } from "./StepRow";
import type { StepInput } from "./VirtualController/useControllerInput";
import { VirtualController } from "./VirtualController/VirtualController";
import {
  RECIPE_EMPTY_LABEL_KEY,
  RECIPE_STEPS_EMPTY_KEY,
} from "../recipeDisplay";

interface Props {
  characterId: number;
  steps: Step[];
  moves: Move[];
  movesLoading: boolean;
  onChange: (next: Step[]) => void;
  /**
   * レシピ全体を保存する（M21-04）。★保存導線は ComboEditor が持つため上から渡す。
   * ★物理コントローラのショートカットから呼ぶためだけの入口であり、画面の保存ボタンは動かさない。
   */
  onSave?: () => void;
  /** いま保存できる状態か。★画面の保存ボタンの `disabled` と同じ式を渡すこと。 */
  canSave?: boolean;
  /**
   * 先頭から何手を固定するか(M43-13。確定反撃サーチから新規登録したとき。既定 0＝固定しない)。
   * ★固定の手は消せない ・技変更できない ・動かせない。足す手は常にその後ろへ入る。補足は付け外しできる。
   */
  lockedCount?: number;
  /**
   * ★★M56-06(決定 C ・D ・§4.2): 技を足す盤(置き換えの帯 ・仮想コントローラ ・全技一覧)の出し方。
   * - `"panel"`(既定): 今のまま、ステップの一覧の上に常に出す(専用画面の登録 ・編集 ・コピー)。
   *   ★セットプレイの入力面(SetupRecipeEditor)は RecipeBuilder を通らない(盤 ・行の部品を直接使う)。
   * - `"dialog"`: コンボ一覧のその場の編集。普段は盤を出さず、ステップの一覧の下の「＋ 技を足す」と
   *   行の［技変更］で中央のダイアログに出す。技を 1 つ選ぶと閉じる。ステップの行は詰め、物理入力の説明の行は出さない。
   */
  boardPresentation?: "panel" | "dialog";
}

const NOTES_MAX_LENGTH = 50;

// 技セレクタ + 仮想コントローラ + ステップリスト + modifiers 編集を提供するレシピビルダー(M2-01)。
export function RecipeBuilder({
  characterId,
  steps,
  moves,
  movesLoading,
  onChange,
  onSave,
  canSave,
  lockedCount = 0,
  boardPresentation = "panel",
}: Props) {
  const { t } = useTranslation();
  const inDialog = boardPresentation === "dialog";
  // ★M56-06: 盤のダイアログが開いているか(`"dialog"` のときだけ使う)。
  const [boardOpen, setBoardOpen] = useState(false);
  // 全技プルダウンは既定折りたたみ(指摘16)。
  const [pulldownOpen, setPulldownOpen] = useState(false);
  // 技/非技ステップを 1 セレクタへ統合(指摘17)。値は moveId(数値文字列)or "nonmove:<type>"、未選択は ""。
  const [selectedValue, setSelectedValue] = useState<string>("");
  // プルダウンの区分絞り込み(FB④)。"all"=全カテゴリ、NON_MOVE_FILTER=非技ステップのみ。
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [draftFlags, setDraftFlags] = useState<string[]>([]);
  const [draftNotes, setDraftNotes] = useState<string>("");
  const [editingStepIndex, setEditingStepIndex] = useState<number | null>(null);
  // ★M43-11: 足す・技変更・並べ替え・削除は 1 本のフックを通す(セットプレイと同じ規則)。
  const stepList = useStepListEditing<Step>({
    steps,
    onChange,
    reorder,
    lockedCount,
    // ★M57-02(VAL-C23): 201 手目は足せない(サーバの上限と同じ値)。
    maxCount: MAX_COMBO_STEP_COUNT,
  });
  // ★技変更中は置き換えであり手数が増えないため、上限に達していても足す口を閉じない。
  const addBlockedByLimit = stepList.atLimit && stepList.replacingIndex === null;
  const notesOver = draftNotes.length > NOTES_MAX_LENGTH;

  useEffect(() => {
    if (draftNotes.length > NOTES_MAX_LENGTH) {
      console.warn(`draftNotes が 50 文字を超えています: ${draftNotes.length} 文字`); // i18n-allow: 開発用(console)
    }
  }, [draftNotes]);

  const movesById = useMemo(() => {
    const m = new Map<number, Move>();
    for (const mv of moves) m.set(mv.id, mv);
    return m;
  }, [moves]);

  // ★★M30-01(SM-100): 全技一覧から「ボタンで入力できる技」を省く切替。
  //   述語は moveSurfacing の isControllerSurfaced の裏返し 1 本である。
  // ★面は "combo" である(M31-06)。⇒ setup_only の技はこの面から外れる。
  const { omitSurfaced, setOmitSurfaced, visibleMoves, omittedCount } =
    useControllerInputOmission(characterId, moves, "combo");
  const grouped = useMemo(
    () => groupMovesByCategory(visibleMoves),
    [visibleMoves],
  );
  // ★M30-01(レビュー 高-4): 一覧から消えた技が選ばれたままだと、画面に出ていない技を
  //   ［追加］で積めてしまう。⇒ 消えた時点で選択を外す。
  useClearHiddenSelection(visibleMoves, selectedValue, setSelectedValue);

  // ★M30-02(SD-020): これから足すステップの move。OD 強度組合せの活性条件に使う。
  //   非技ステップ(`nonmove:`)・未選択のときは undefined —— そのとき OD 組は選べない。
  const draftMove = useMemo(() => {
    if (selectedValue === "" || selectedValue.startsWith("nonmove:")) return undefined;
    return moves.find((m) => m.id === Number(selectedValue));
  }, [moves, selectedValue]);

  const handleAdd = () => {
    if (selectedValue === "") return;
    const nonMoveType = selectedValue.startsWith("nonmove:")
      ? selectedValue.slice("nonmove:".length)
      : null;

    // dash は M16-04 で system move へ一本化。「システム」optgroup(moveId)から選ぶと
    // 下の moveId 経路で system move step として追加される(modifiers.type dash は撤去済み)。
    // ★★M30-02(SD-020・レビュー 高-3): 追加時にも活性条件を当てる。
    //   画面側の `disabled` は「既に入っている値を外せるようにする」ために checked を
    //   除外しているため、**OD 技で選んでから通常技へ変えると draftFlags が素通りする**。
    //   ⇒ SD-020 が塞いだはずの「しゃがみ弱P に OD(弱中)」が復活してしまう。
    //   ★抑止するのは新規付与だけという方針は変わらない —— これは新規付与の経路である。
    const flags = isOdVariantApplicable(draftMove)
      ? draftFlags
      : draftFlags.filter(
          (f) => !MODIFIER_OD_VARIANT_FLAGS.some((o) => o.value === f),
        );
    const modifiers = buildModifiers(nonMoveType, flags, draftNotes);
    const nextStep: Step =
      nonMoveType != null
        ? { stepOrder: steps.length + 1, moveId: undefined, modifiers }
        : { stepOrder: steps.length + 1, moveId: Number(selectedValue), modifiers };
    // ★M43-11: 技変更中ならその行を置き換える(末尾へ足さない)。
    stepList.add(nextStep);
    // 入力欄のうち重め(notes、flags)はクリア。技選択はそのまま残してリプライム。
    setDraftFlags([]);
    setDraftNotes("");
    closeBoardAfterPick();
  };

  // ★★M56-06(決定 D): ダイアログの盤は、技を 1 つ選ぶ(足す ・置き換える)と閉じる。
  //   ★閉じるのは「選んだ」ときだけ。最後の手を消す(DeleteRow)では閉じない。
  //   ★1 回の入力で技が続けて来ても(コマンドの解決など)、足す規則は stepList.add のまま(1 つ目で置き換え、残りは末尾)。
  //     閉じても同じ描画の中の残りの onStepAdd は届く。
  //   ★置き換えの状態は stepList.add が解く。⇒ ここでは cancelReplace を呼ばない。
  const closeBoardAfterPick = () => {
    if (inDialog) setBoardOpen(false);
  };

  // ★M56-06: ［閉じる］・Esc ・後ろの暗い所で閉じたら、技変更の途中を取り消す(入力したフォームの値は消えない)。
  const handleBoardOpenChange = (open: boolean) => {
    setBoardOpen(open);
    if (!open) stepList.cancelReplace();
  };

  // ★M56-06: 行の［技変更］。`"dialog"` のときは同じダイアログを置き換えの状態で開く。
  //   ★開いている間は後ろが暗く行を押せないので、同じ行の［技変更］で取り消す経路は通らない(閉じると取り消す)。
  const handleReplace = (idx: number) => {
    if (!inDialog) {
      stepList.toggleReplace(idx);
      return;
    }
    if (stepList.replacingIndex !== idx) stepList.toggleReplace(idx);
    setBoardOpen(true);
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

  // VirtualController 経由のステップ追加(§4.5.1)
  // ★物理コントローラ・キーボード・コマンド技の入力も onStepAdd でここへ来る。
  //   ★M43-11: 技変更中ならその行を置き換える(分岐は stepList.add の 1 か所)。
  const handleVCStepAdd = (partial: StepInput) => {
    const nextStep: Step = { ...partial, stepOrder: steps.length + 1 };
    stepList.add(nextStep);
    closeBoardAfterPick();
  };

  // VirtualController の削除ボタン: 最後のステップを削除(§4.2.2)
  const handleVCStepDelete = () => {
    stepList.removeLast();
  };

  // 物理コントローラのショートカットから、直前に確定したステップの修飾情報を開く(M21-04 §4.2 の 4)。
  // ★既存の編集ダイアログの入口(editingStepIndex)をそのまま使う。修飾の選択肢は物理側に持たない。
  const handleVCOpenLastStepModifiers = () => {
    if (steps.length === 0) return;
    openModifiers(steps.length - 1);
  };

  // ★M43-11: 補足のダイアログを開くときは技変更中を取り消す(指示書 §4.2 の推し)。
  const openModifiers = (idx: number) => {
    stepList.cancelReplace();
    setEditingStepIndex(idx);
  };

  // ModifiersEditor の保存(§4.6.3)
  const handleModifiersSave = (idx: number, newMods: Modifiers | undefined) => {
    onChange(steps.map((s, i) => (i === idx ? { ...s, modifiers: newMods } : s)));
    setEditingStepIndex(null);
  };

  const toggleFlag = (flag: string) => {
    setDraftFlags((prev) =>
      prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag],
    );
  };

  // M15-05 追補: 折りたたんでも一目で分かるよう、編集中 steps の技名 1 行プレビューを
  // 常時表示する(サーバ正規 notation は保存後のみ・プリセット未実装のため技名で近似)。
  // ★M44-04 追補: 上部のレシピ行は既定のプリセットの表記だけで出し、ステップ一覧は技名の横に
  //   表記を添える。★lookup は仮想コントローラと同じフック(同じ queryKey)で共有する。
  const aliasLookup = useMoveAliasLookup(characterId) ?? undefined;
  const recipeLine = formatRecipeLine(steps, moves, aliasLookup, t);
  // ★B12: サマリを縦へ展開しているか。既定は 1 行(truncate)。
  const [recipeExpanded, setRecipeExpanded] = useState(false);

  // ★M56-06: 盤の本体(仮想コントローラ ・全技一覧)。`"panel"` は今の位置に、`"dialog"` はダイアログの中に描く。
  const boardCore = (
    <>
      {/* 仮想コントローラ(レバーレス) */}
      {/*
        M21-03: 物理コントローラの接続状態表示・告知・読取表示は VirtualController が
        内部で持つ形へ移した(セットプレイ入力面へも同時に届かせるため。指示書 §4.9)。
        M21-01 で足していた headerSlot 経由の受け渡しは撤去した。
        ★M56-06: `"dialog"` のときは説明の行を出さない(showPhysicalInputUi)。
      */}
      <VirtualController
        characterId={characterId}
        moves={moves}
        context="combo"
        onStepAdd={handleVCStepAdd}
        onStepDelete={handleVCStepDelete}
        onSave={onSave}
        canSave={canSave}
        onOpenLastStepModifiers={handleVCOpenLastStepModifiers}
        stepCount={steps.length}
        replacing={stepList.replacingIndex !== null}
        showPhysicalInputUi={!inDialog}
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
              ? t("comboEditor.recipeBuilder.pulldownClose")
              : t("comboEditor.recipeBuilder.pulldownOpen")}
          </button>
          <span className="text-xs text-muted-foreground">
            {t("comboEditor.recipeBuilder.pulldownHint")}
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
              {t("comboEditor.recipeBuilder.categoryFilter")}
              <select
                className="rounded border border-input px-2 py-1 text-xs"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                data-testid="recipe-category-filter"
              >
                <option value="all">{t("comboEditor.recipeBuilder.categoryAll")}</option>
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
                  ? t("comboEditor.recipeBuilder.movesLoading")
                  : t(MOVE_SELECT_PLACEHOLDER_KEY)}
              </option>
              {MOVE_CATEGORY_ORDER.filter(
                (cat) => filterCategory === "all" || cat === filterCategory,
              ).map((cat) => {
                const list = grouped.get(cat);
                if (!list || list.length === 0) return null;
                return (
                  <optgroup
                    key={cat}
                    label={moveCategoryLabel(cat, t)}
                  >
                    {list.map((m) => (
                      <option key={m.id} value={String(m.id)}>
                        {m.nameJa ?? m.code}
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

            {/*
              ★M37-06 段 1/段 4 の計測アンカー(描画には影響しない)。

              ★★★段 4: 行間(gap-y)と項目間(gap-x)を詰めた。**横並びの形そのものは変えていない。**
                理由＝選択肢が 7 → 11 になり、狭幅(390px)で折返しが 1 行増えて縦が
                +24px になった(段 4 の 1 回目の実測)。`M37-02` は縦の消費を減らすサブで
                あり、その成果を食う(指示書 §4.5 / §2.4-3)。
              ★★2 列グリッドにはしない —— こちらは横に流せる面であり、広い幅では
                1 行に収まっている(1280px で 16px)。グリッドにすると**広い幅で縦が伸びる。**
                ⇒ ダイアログ側(縦 1 列だった)とは最適な形が違う。同じ形へ揃えないこと。
            */}
            <div
              className="flex flex-wrap items-center gap-x-1.5 gap-y-0"
              data-testid="modifier-flags-inline"
            >
              {/*
                ★M37-06: 見出しを「補足(入力のコツ・状況):」から「補足:」へ縮めた。
                  ★同じ行に横並びで載る見出しであり、狭幅では**見出しだけで 1 行を使い切る**。
                  ⇒ 選択肢が 4 つ増えたぶんを、見出しの短縮と行間で吸収した(縦 ±0)。
                ★★ダイアログ側の見出し(「補足(入力のコツ・状況、複数選択可)」)は縮めていない
                  —— あちらは独立した行に置かれており、縮めても縦は 1px も減らない。
              */}
              <span className="text-xs text-muted-foreground">
                {t("comboEditor.recipeBuilder.modifiersHeading")}
              </span>
              {MODIFIER_FLAGS_COMMON.map((f) => (
                <label key={f.value} className="flex items-center gap-0.5 text-xs">
                  <input
                    type="checkbox"
                    checked={draftFlags.includes(f.value)}
                    onChange={() => toggleFlag(f.value)}
                  />
                  {t(f.labelKey)}
                </label>
              ))}
            </div>

            {/*
              ★M30-02(SD-020): OD 強度組合せは既定非表示 ＋ 必殺技の OD のときだけ選択可。
              ★対象はこれから足すステップ = 全技一覧で選んでいる move である。
                非技ステップ(nonmove:)を選んでいるときは move が無いので選べない。
            */}
            <ModifierOdVariantFields
              flags={draftFlags}
              onToggle={toggleFlag}
              move={draftMove}
              layout="inline"
            />

            <input
              type="text"
              placeholder={t("comboEditor.recipeBuilder.notesPlaceholder")}
              value={draftNotes}
              onChange={(e) => setDraftNotes(e.target.value)}
              className={`w-full rounded border px-2 py-1.5 text-sm ${
                notesOver
                  ? "border-destructive-border bg-destructive-subtle text-destructive-subtle-foreground"
                  : "border-input"
              }`}
              maxLength={200}
            />
            {notesOver && (
              <p className="mt-0.5 text-xs text-destructive">
                {t("comboEditor.recipeBuilder.notesOver", { n: draftNotes.length })}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAdd}
                disabled={selectedValue === "" || addBlockedByLimit}
                className="rounded bg-info px-4 py-1.5 text-sm font-medium text-info-foreground hover:bg-info/90 disabled:opacity-50"
                data-testid="recipe-add-step"
              >
                {t("comboEditor.recipeBuilder.add")}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
  const board = (
    <>
      {/* ★M43-11: 技変更中の目印は入力欄(仮想コントローラ)の真上に出す。 */}
      <StepReplaceBanner
        index={stepList.replacingIndex}
        onCancel={stepList.cancelReplace}
      />
      {addBlockedByLimit && (
        <p role="status" className="text-xs text-destructive" data-testid="recipe-step-limit">
          {t("comboEditor.recipeBuilder.stepLimitReached", { max: MAX_COMBO_STEP_COUNT })}
        </p>
      )}
      {boardCore}
    </>
  );

  // ★M58-02: ステップの一覧(補足ボタンの説明 ・固定の手の説明 ・一覧 ・空の文)。`"panel"` は 2 段の右へ、`"dialog"` は今の位置に描く。
  const stepsSection = (
    <>
      {steps.length === 0 ? (
        <p
          className="rounded border border-dashed border-input p-4 text-center text-sm text-muted-foreground"
          data-testid="combo-recipe-steps-empty"
        >
          {t(RECIPE_STEPS_EMPTY_KEY)}
        </p>
      ) : (
        <>
          <div className="flex items-center gap-1 px-1 text-xs text-muted-foreground">
            {/* ★M43-11: 「編集」ボタンを「補足」へ改めたため、見出しも揃えた。 */}
            <span>{t("comboEditor.stepList.modifiersHelpHeading")}</span>
            <InfoMark
              topic="recipe-modifier"
              text={t("help.recipeModifier")}
              ariaLabel={t("comboEditor.stepList.modifiersHelpAria")}
            />
          </div>
          {/*
            ★test-id は M21-05 で追加した(既存 test-id は変更していない = DES-005 §6.8)。
            理由: 読取表示(GamepadRecipeReadout)も ol > li を描画するため、素の `ol > li` では
            ステップ一覧と読取表示が区別できない。M21-04 までは読取表示がパッド接続時にしか
            出なかったため露見しなかったが、M21-05 でキーボード登録済みでも出るようになった。
          */}
          {lockedCount > 0 && (
            <p
              className="flex items-center gap-1 px-1 text-xs text-muted-foreground"
              data-testid="recipe-locked-lead-notice"
            >
              <Lock aria-hidden="true" className="h-3.5 w-3.5" />
              {t("comboEditor.stepList.lockedNotice")}
            </p>
          )}
          <SortableStepList
            count={steps.length}
            onMove={stepList.move}
            lockedCount={lockedCount}
            onDragStart={stepList.cancelReplace}
            renderOverlay={(idx) => (
              <StepRowOverlay
                step={steps[idx]}
                index={idx}
                total={steps.length}
                movesById={movesById}
                aliasLookup={aliasLookup}
                dense={inDialog}
                stackAtLg={!inDialog}
              />
            )}
          >
            <ol className="space-y-1" data-testid="recipe-step-list">
              {steps.map((s, idx) => (
                <StepRow
                  key={stepSortableId(idx)}
                  sortableId={stepSortableId(idx)}
                  step={s}
                  index={idx}
                  total={steps.length}
                  movesById={movesById}
                  aliasLookup={aliasLookup}
                  replacing={stepList.replacingIndex === idx}
                  locked={idx < lockedCount}
                  moveUpBlocked={lockedCount > 0 && idx === lockedCount}
                  onMoveUp={() => handleMoveUp(idx)}
                  onMoveDown={() => handleMoveDown(idx)}
                  onReplace={() => handleReplace(idx)}
                  dense={inDialog}
                  // ★M58-02(§4.3): 2 段の右の段(幅 1024 で約 380px)では、幅 390 と同じ「技名 1 行目 ・操作 2 行目」。
                  stackAtLg={!inDialog}
                  onDelete={() => handleDelete(idx)}
                  onEdit={() => openModifiers(idx)}
                />
              ))}
            </ol>
          </SortableStepList>
        </>
      )}
    </>
  );

  return (
    <CollapsibleFieldset
      legend={t("comboEditor.recipeBuilder.legend")}
      contentClassName="space-y-3"
      data-testid="combo-editor-recipe-section"
      /*
        ★★★M37-02(B12 / B09): このサマリ行が「レシピが見えたまま入力できる」の担保である。
          `CollapsibleFieldset` は summary を**開閉に関わらず常時**描くため、仮想コントローラの
          真上に必ず在る。⇒ `sticky top-0` にすると、コントローラを操作している間ずっと
          レシピが視界に残る。★局所スクロール(B09)だけでは担保にならない。
        ★`-mx-4 px-4` は親の `p-4` を打ち消して端まで塗るため。不透明な背景が無いと
          下の技ボタンが透けて読めなくなる。
      */
      summaryClassName="sticky top-0 z-10 -mx-4 mt-1 bg-card px-4 py-1"
      summary={
        <div className="flex items-start gap-2">
          <p
            data-testid="combo-editor-recipe-summary"
            className={
              recipeExpanded
                ? // ★上限を置く。20 ステップで 6 行の sticky バーになると
                  //   B09 が取り戻した縦を食い返す(3 行 = 4.5rem で頭打ち)。
                  "max-h-[4.5rem] flex-1 overflow-y-auto overscroll-contain whitespace-pre-wrap break-words font-mono text-xs text-muted-foreground"
                : "flex-1 truncate font-mono text-xs text-muted-foreground"
            }
            title={recipeLine || undefined}
          >
            {recipeLine || (
              <span className="text-muted-foreground">{t(RECIPE_EMPTY_LABEL_KEY)}</span>
            )}
          </p>
          {/*
            ★★既定は 1 行のままで、明示操作で縦へ展開する(2026-09-13 開発者選択)。
              常時全文にすると長いレシピほど縦を食い、B14 と正面衝突する。
            ★開閉は素の useState である。**ストレージキーを増やさない**(指示書 §3-5)。
            ★`recipe-full-view-v1` へ相乗りしない —— あれは閲覧 5 面の設定であり、
              閲覧で「省略」を選んだ利用者が編集中にレシピを見失うことになる。
          */}
          {recipeLine !== "" && (
            <button
              type="button"
              onClick={() => setRecipeExpanded((v) => !v)}
              aria-expanded={recipeExpanded}
              data-testid="combo-editor-recipe-summary-toggle"
              className="shrink-0 rounded px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {recipeExpanded
                ? t("comboEditor.recipeBuilder.collapse")
                : t("comboEditor.recipeBuilder.expand")}
            </button>
          )}
        </div>
      }
    >
      {/* ★M56-06: `"dialog"` のときは盤をここに出さない(下の「＋ 技を足す」からダイアログに出す)。
          ★★M58-02: `"panel"` は幅 1024 以上で 左＝盤 ／ 右＝ステップの一覧 の 2 段(RecipeSplitLayout)。
            ★`"dialog"`(一覧のその場の編集)は本部品を通さず、今の DOM のまま(§1.3)。 */}
      {inDialog ? (
        stepsSection
      ) : (
        <RecipeSplitLayout board={board} steps={stepsSection} stepCount={steps.length} />
      )}

      {inDialog && (
        <>
          {/* ★M56-06(§4.2): 普段は盤を出さず、ここから中央のダイアログに出す。
              ★200 手に達したら押せない(今の「末尾へ足す口を閉じる」と同じ条件。置き換えは行の［技変更］から通る)。 */}
          {addBlockedByLimit && (
            <p role="status" className="text-xs text-destructive" data-testid="recipe-step-limit">
              {t("comboEditor.recipeBuilder.stepLimitReached", { max: MAX_COMBO_STEP_COUNT })}
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              stepList.cancelReplace();
              setBoardOpen(true);
            }}
            disabled={addBlockedByLimit}
            data-testid="recipe-board-open"
            className="flex w-full items-center justify-center gap-1 rounded border border-dashed border-input px-3 py-1.5 text-sm text-info hover:bg-info-subtle disabled:opacity-50"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            {t("comboEditor.boardDialog.open")}
          </button>
          <RecipeBoardDialog
            open={boardOpen}
            onOpenChange={handleBoardOpenChange}
            replacingIndex={stepList.replacingIndex}
            recipeWords={formatRecipeWords(steps, moves, aliasLookup, t)}
          >
            {boardCore}
          </RecipeBoardDialog>
        </>
      )}

      <ModifiersEditor
        open={editingStepIndex !== null}
        step={editingStepIndex !== null ? steps[editingStepIndex] : undefined}
        stepIndex={editingStepIndex}
        movesById={movesById}
        onSave={handleModifiersSave}
        onOpenChange={(open) => { if (!open) setEditingStepIndex(null); }}
      />
    </CollapsibleFieldset>
  );
}

function groupMovesByCategory(moves: Move[]): Map<string, Move[]> {
  const out = new Map<string, Move[]>();
  for (const m of moves) {
    const list = out.get(m.category) ?? [];
    list.push(m);
    out.set(m.category, list);
  }
  return out;
}

function reorder(steps: Step[]): Step[] {
  return steps.map((s, i) => ({ ...s, stepOrder: i + 1 }));
}

function buildModifiers(
  nonMoveType: string | null,
  flags: string[],
  notes: string,
): Modifiers | undefined {
  const m: Modifiers = {};
  if (flags.length > 0) m.flags = flags;
  if (nonMoveType) m.type = nonMoveType;
  if (notes.trim().length > 0) m.notes = notes.trim();
  if (
    (m.flags == null || m.flags.length === 0) &&
    !m.type &&
    !m.notes
  ) {
    return undefined;
  }
  return m;
}
