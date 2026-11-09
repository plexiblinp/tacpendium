import type { CSSProperties, HTMLAttributes } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { GripVertical, Lock, Pencil, StickyNote } from "lucide-react";
import { useTranslation } from "react-i18next";

import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { Move } from "@/features/moves/types";

import type { Translate } from "@/lib/translate";

import { MODIFIER_NON_MOVE_TYPES, UNKNOWN_STEP_LABEL_KEY } from "../labels";
import type { AliasLookup } from "../moveLabel";
import { NO_ALIAS } from "../moveLabel";
import type { Step } from "../types";
import { ModifiersSummary } from "./ModifiersSummary";
import { StepPresetAlias } from "./StepPresetAlias";

/** ドラッグ中、他の行が動いて場所を空けるときの長さ(推測の値・M43-11)。 */
const SORT_TRANSITION_MS = 150;

interface Props {
  step: Step;
  index: number;
  total: number;
  movesById: Map<number, Move>;
  /** 並べ替えの id(`SortableStepList` に渡した `ids` のうち、この行のもの)。 */
  sortableId: string;
  /** この行が「技変更」中か(M43-11。内部名は replacing＝次に入れた技で置き換える)。 */
  replacing: boolean;
  /**
   * 固定の手か(M43-13。確定反撃サーチから新規登録したときの先頭の手)。
   * ★つまみの代わりに鍵の印を出し、技変更 ・削除のボタンを出さず、↑↓ を押せなくする。補足は押せる。
   */
  locked?: boolean;
  /** ↑ を押せなくする(M43-13。固定の手の直後の行＝固定の手の前へ入れない)。 */
  moveUpBlocked?: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  /** 「技変更」を押した。★同じ行をもう一度押すと取り消す(判定は呼び出し側)。 */
  onReplace: () => void;
  onDelete: () => void;
  /** 「補足」を押した(ModifiersEditor を開く)。 */
  onEdit: () => void;
  /**
   * 既定のプリセットの表記(M44-04 追補)。技名の横に小さく添える。
   * ★未指定・表記なしなら技名だけ(従来どおり)。
   */
  aliasLookup?: AliasLookup;
  /**
   * 技名の表示を上書きする。★セットプレイは技が見つからないときの表記が違うため渡す
   * (M43-11 で SetupRecipeEditor が本部品を使うようになった)。
   */
  label?: string;
}

// 1 ステップの表示行。「補足」ボタンから ModifiersEditor を開く(M2-01)。
// ★M43-11: 左端のつまみでドラッグして並べ替える。「技変更」で、次に入れた技がこの行を置き換える。
//   ★ボタン名は 2026-10-18 に開発者の要望で「入れ替え」から「技変更」へ改めた(test-id ・内部名の replace は不変)。
//   ★コンボ(RecipeBuilder)とセットプレイ(SetupRecipeEditor)が同じ行を描く。
export function StepRow(props: Props) {
  const { sortableId, replacing, index, locked = false } = props;
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: sortableId,
    // ★M43-13: 固定の手は掴めない。落とす先としても受けない(SortableStepList も拒む)。
    disabled: locked,
    transition: reducedMotion
      ? null
      : { duration: SORT_TRANSITION_MS, easing: "ease" },
  });

  const style: CSSProperties = {
    // ★縦に並べる一覧なので平行移動だけを使う(拡大縮小は持ち上げた行＝DragOverlay 側で見せる)。
    transform: transform
      ? `translate3d(${Math.round(transform.x)}px, ${Math.round(transform.y)}px, 0)`
      : undefined,
    transition: transition ?? undefined,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      data-testid="step-list-row"
      data-replacing={replacing ? "true" : undefined}
      data-locked={locked ? "true" : undefined}
      className={`flex items-center gap-2 rounded border px-2 py-2 ${
        replacing
          ? "border-warning bg-warning-subtle ring-2 ring-warning"
          : "border-border bg-card"
      } ${isDragging ? "opacity-40" : ""}`}
    >
      {locked ? (
        <span
          role="img"
          aria-label={t("comboEditor.stepList.lockedAria", { n: index + 1 })}
          title={t("comboEditor.stepList.lockedTitle")}
          data-testid="step-list-locked"
          className="-ml-1 p-1 text-muted-foreground"
        >
          <Lock aria-hidden="true" className="h-4 w-4" />
        </span>
      ) : (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={t("comboEditor.stepList.dragHandle", { n: index + 1 })}
          title={t("comboEditor.stepList.dragHandleTitle")}
          data-testid="step-list-drag-handle"
          // ★touch-none: つまみの上だけは縦スクロールに使わない(スマホで掴めるようにする)。
          //   ★行の他の場所はスクロールのまま(開発者決定＝つまみだけで掴む)。
          className="-ml-1 cursor-grab touch-none rounded p-1 text-muted-foreground hover:bg-muted hover:text-muted-foreground active:cursor-grabbing"
        >
          <GripVertical aria-hidden="true" className="h-4 w-4" />
        </button>
      )}
      <StepRowBody {...props} />
    </li>
  );
}

/**
 * ドラッグ中に指の下に浮かせる行(`DragOverlay` の中身)。
 * ★見た目だけの複製であり、ボタンは押せない(読み上げからも外す)。
 */
export function StepRowOverlay(
  props: Pick<Props, "step" | "index" | "total" | "movesById" | "aliasLookup" | "label">,
) {
  return (
    <div
      aria-hidden="true"
      data-testid="step-list-drag-overlay"
      className="pointer-events-none flex scale-[1.02] items-center gap-2 rounded border border-info-border bg-card px-2 py-2 opacity-95 shadow-lg"
    >
      <span className="-ml-1 cursor-grabbing p-1 text-muted-foreground">
        <GripVertical aria-hidden="true" className="h-4 w-4" />
      </span>
      <StepRowBody
        {...props}
        replacing={false}
        onMoveUp={noop}
        onMoveDown={noop}
        onReplace={noop}
        onDelete={noop}
        onEdit={noop}
        interactive={false}
      />
    </div>
  );
}

function noop() {}

function StepRowBody({
  step,
  index,
  total,
  movesById,
  replacing,
  onMoveUp,
  onMoveDown,
  onReplace,
  onDelete,
  onEdit,
  aliasLookup = NO_ALIAS,
  label,
  locked = false,
  moveUpBlocked = false,
  interactive = true,
}: Omit<Props, "sortableId"> & { interactive?: boolean }) {
  const { t } = useTranslation();
  // ★浮かせた複製のボタンへフォーカスが入らないようにする。
  const buttonProps: HTMLAttributes<HTMLButtonElement> = interactive
    ? {}
    : { tabIndex: -1 };
  return (
    <>
      <span className="w-6 text-right text-sm font-mono text-muted-foreground">
        {index + 1}.
      </span>
      <span className="flex-1 text-sm text-foreground">
        {label ?? renderStepLabel(step, movesById, t)}
        <StepPresetAlias
          moveId={step.moveId}
          movesById={movesById}
          aliasLookup={aliasLookup}
        />
      </span>
      <ModifiersSummary modifiers={step.modifiers} />
      <div className="flex flex-wrap items-center justify-end gap-1">
        <button
          type="button"
          {...buttonProps}
          onClick={onMoveUp}
          disabled={index === 0 || locked || moveUpBlocked}
          aria-label={t("comboEditor.stepList.moveUp")}
          className="rounded px-2 py-1 text-xs hover:bg-muted disabled:opacity-30"
        >
          ↑
        </button>
        <button
          type="button"
          {...buttonProps}
          onClick={onMoveDown}
          disabled={index === total - 1 || locked}
          aria-label={t("comboEditor.stepList.moveDown")}
          className="rounded px-2 py-1 text-xs hover:bg-muted disabled:opacity-30"
        >
          ↓
        </button>
        {!locked && (
          <button
            type="button"
            {...buttonProps}
            onClick={onReplace}
            aria-pressed={replacing}
            aria-label={t("comboEditor.stepList.replaceAria", { n: index + 1 })}
            title={t("comboEditor.stepList.replaceTitle")}
            data-testid="step-list-replace"
            className={`flex items-center gap-0.5 rounded px-2 py-1 text-xs ${
              replacing
                ? "bg-warning text-warning-foreground hover:bg-warning/90"
                : "text-warning hover:bg-warning-subtle"
            }`}
          >
            <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
            {t("comboEditor.stepList.replace")}
          </button>
        )}
        <button
          type="button"
          {...buttonProps}
          onClick={onEdit}
          aria-label={t("comboEditor.stepList.modifiersAria")}
          title={t("comboEditor.stepList.modifiersAria")}
          data-testid="step-list-modifiers"
          className="flex items-center gap-0.5 rounded px-2 py-1 text-xs text-info hover:bg-info-subtle"
        >
          <StickyNote aria-hidden="true" className="h-3.5 w-3.5" />
          {t("comboEditor.stepList.modifiers")}
        </button>
        {!locked && (
          <button
            type="button"
            {...buttonProps}
            onClick={onDelete}
            aria-label={t("common.delete")}
            className="rounded px-2 py-1 text-xs text-destructive hover:bg-destructive-subtle"
          >
            {t("common.delete")}
          </button>
        )}
      </div>
    </>
  );
}

function renderStepLabel(
  step: Step,
  movesById: Map<number, Move>,
  t: Translate,
): string {
  if (step.moveId != null) {
    const m = movesById.get(step.moveId);
    if (m) {
      return m.nameJa ?? m.code;
    }
    return `#${step.moveId}`;
  }
  if (step.modifiers?.type) {
    const tp = MODIFIER_NON_MOVE_TYPES.find(
      (x) => x.value === step.modifiers?.type,
    );
    // M16-06(FB⑥): 未知 type の fallback で内部コードをそのまま露出させない(user 語彙へ)。
    return t(tp ? tp.labelKey : UNKNOWN_STEP_LABEL_KEY);
  }
  return t(UNKNOWN_STEP_LABEL_KEY);
}
