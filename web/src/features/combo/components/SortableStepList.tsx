import { useState, type ReactNode } from "react";
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useTranslation } from "react-i18next";

import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { ModalPresenceMarker } from "@/lib/modal-presence";

/** マウスはこの距離だけ動かしてからドラッグを始める(つまみのクリックで誤って動かさない・推測の値)。 */
const MOUSE_ACTIVATION_DISTANCE_PX = 4;
/** タッチはつまみをこの長さ押してから掴む(縦スクロールと見分ける・推測の値)。 */
const TOUCH_ACTIVATION_DELAY_MS = 200;
const TOUCH_ACTIVATION_TOLERANCE_PX = 5;

/** 行の並べ替えの id。★steps は行ごとの固有 id を持たないため位置で振る(ドラッグ中は並びが変わらない)。 */
export function stepSortableId(index: number): string {
  return `step-${index}`;
}

function indexOfId(id: UniqueIdentifier, count: number): number {
  for (let i = 0; i < count; i += 1) {
    if (stepSortableId(i) === id) return i;
  }
  return -1;
}

interface Props {
  /** 行の数。★行は `stepSortableId(index)` を id に持つ `StepRow` で描くこと。 */
  count: number;
  /** 落とした位置へ動かす。★↑↓ と同じ処理(`moveItem`)を通すこと。 */
  onMove: (from: number, to: number) => void;
  /**
   * ドラッグを始めた(★技変更中の取り消しに使う。同じ位置へ落としたときも取り消したままにするため、
   * 落とした時点ではなく掴んだ時点で呼ぶ＝レビュー 低-2)。
   */
  onDragStart?: () => void;
  /**
   * 先頭から何行を固定するか(M43-13。既定 0)。★固定の行の位置へは落とさせない
   * (行は `useSortable({ disabled })` で掴めないが、他の行を固定の行の上へ落とす経路は残るため)。
   */
  lockedCount?: number;
  /** 持ち上げた行の見た目(`StepRowOverlay`)。 */
  renderOverlay: (index: number) => ReactNode;
  /** 一覧(`<ol>` / `<ul>` に `StepRow` を並べたもの)。★既存の test-id を持たせるため呼び出し側が描く。 */
  children: ReactNode;
}

/**
 * 技の一覧をドラッグで並べ替える(M43-11・`@dnd-kit`)。
 * ★マウス・タッチ・キーボード(つまみにフォーカス → Space → ↑↓ → Space ／ Esc で取り消し)。
 * ★持ち上げた行は DragOverlay で浮かせ、他の行は動いて入る場所を空ける。
 *   `prefers-reduced-motion` では動きを止める(落としたときのアニメーションも出さない)。
 * ★★ドラッグ中は物理・キーボードの入力を止める(`ModalPresenceMarker`)。キーボードでの並べ替えの
 *   ↑↓ が、方向の入力としてレシピへ入らないようにするため。
 */
export function SortableStepList({
  count,
  onMove,
  onDragStart,
  lockedCount = 0,
  renderOverlay,
  children,
}: Props) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: MOUSE_ACTIVATION_DISTANCE_PX },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: TOUCH_ACTIVATION_DELAY_MS,
        tolerance: TOUCH_ACTIVATION_TOLERANCE_PX,
      },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const ids = Array.from({ length: count }, (_, i) => stepSortableId(i));

  const position = (id: UniqueIdentifier | undefined) =>
    id === undefined ? 0 : indexOfId(id, count) + 1;
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      t("comboEditor.stepList.announce.start", { n: position(active.id) }),
    onDragOver: ({ active, over }) =>
      over
        ? t("comboEditor.stepList.announce.over", {
            n: position(active.id),
            to: position(over.id),
          })
        : t("comboEditor.stepList.announce.outside", { n: position(active.id) }),
    onDragEnd: ({ active, over }) =>
      over
        ? t("comboEditor.stepList.announce.end", {
            n: position(active.id),
            to: position(over.id),
          })
        : t("comboEditor.stepList.announce.cancel", { n: position(active.id) }),
    onDragCancel: ({ active }) =>
      t("comboEditor.stepList.announce.cancel", { n: position(active.id) }),
  };

  const handleDragStart = ({ active }: DragStartEvent) => {
    const index = indexOfId(active.id, count);
    setActiveIndex(index >= 0 ? index : null);
    onDragStart?.();
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveIndex(null);
    if (!over || active.id === over.id) return;
    const from = indexOfId(active.id, count);
    const to = indexOfId(over.id, count);
    if (from < 0 || to < 0) return;
    if (from < lockedCount || to < lockedCount) return;
    onMove(from, to);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveIndex(null)}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: t("comboEditor.stepList.announce.instructions"),
        },
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
      <DragOverlay dropAnimation={reducedMotion ? null : undefined}>
        {activeIndex !== null && activeIndex < count ? (
          <>
            <ModalPresenceMarker />
            {renderOverlay(activeIndex)}
          </>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
