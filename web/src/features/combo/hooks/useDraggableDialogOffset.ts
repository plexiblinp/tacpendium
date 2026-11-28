import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";

/** 動かした量(中央からのずれ。CSS px)。 */
export interface DialogOffset {
  x: number;
  y: number;
}

const CENTER: DialogOffset = { x: 0, y: 0 };

/** つかんでも動かさない要素(押す ・入れるためのもの)。 */
const INTERACTIVE_SELECTOR = "button, a, input, select, textarea, [role='button']";

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  base: DialogOffset;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * ★★M56-06(決定 C ・§4.2): 中央のダイアログを、見出しの部分をつかんでドラッグで動かす。
 *
 * - 共有のプリミティブ(`components/ui/dialog.tsx`)は直さない。返す `style` を `DialogContent` へ渡すと、
 *   中央の位置(`left-[50%] top-[50%]`)を `calc(50% + Δ)` で上書きする。⇒ 他の画面のダイアログは変わらない
 *   (指示書 §9.3 の撤退条件 2 に当たらない形)。
 * - 画面の外へは出さない(つかんだ時点のダイアログの矩形と窓の大きさから、動かせる幅を決める)。
 *   窓の大きさが変わったら中央へ戻す(動かした後に窓を縮めて外に残らないように)。
 * - 位置は覚えない。閉じたら中央へ戻す(ブラウザストレージも使わない＝指示書 §2.2)。
 * - `enabled` が false(スマホ幅)のときは動かさず、`style` も返さない。
 * - 新しい依存は足さない(pointer の事象と `setPointerCapture` だけ)。
 */
export function useDraggableDialogOffset({
  open,
  enabled,
}: {
  open: boolean;
  enabled: boolean;
}) {
  const [offset, setOffset] = useState<DialogOffset>(CENTER);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);

  // ★閉じたら中央へ戻す(開くたびに中央＝指示書 §4.2「位置は覚えない」)。
  useEffect(() => {
    if (!open) {
      dragRef.current = null;
      setOffset(CENTER);
    }
  }, [open]);

  // ★M56-06(レビュー 低-3): 動かした後に窓の大きさが変わると、画面の外に残りうる。⇒ 窓が変わったら中央へ戻す。
  useEffect(() => {
    if (!open) return;
    const reset = () => {
      dragRef.current = null;
      setOffset(CENTER);
    };
    window.addEventListener("resize", reset);
    return () => window.removeEventListener("resize", reset);
  }, [open]);

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (!enabled || e.button !== 0) return;
    const target = e.target as Element | null;
    if (target?.closest(INTERACTIVE_SELECTOR)) return;
    const el = contentRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      base: offset,
      // ★今の位置から、左右上下にあと何 px 動かせるか(窓の内側に収める)。
      minX: offset.x - Math.max(0, rect.left),
      maxX: offset.x + Math.max(0, vw - rect.right),
      minY: offset.y - Math.max(0, rect.top),
      maxY: offset.y + Math.max(0, vh - rect.bottom),
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    setOffset({
      x: clamp(d.base.x + (e.clientX - d.startX), d.minX, d.maxX),
      y: clamp(d.base.y + (e.clientY - d.startY), d.minY, d.maxY),
    });
  };

  const endDrag = (e: PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const style: CSSProperties | undefined =
    enabled && (offset.x !== 0 || offset.y !== 0)
      ? {
          left: `calc(50% + ${offset.x}px)`,
          top: `calc(50% + ${offset.y}px)`,
          // ★共有の DialogContent は `duration-200` の transition を持つ。⇒ 消さないと left ・top が 200ms 遅れて付いて来て、
          //   つかんだ指からダイアログが離れる(E2E で実測)。開閉の動き(keyframes の animation)は transition ではないので残る。
          transition: "none",
        }
      : undefined;

  return {
    contentRef,
    offset: enabled ? offset : CENTER,
    style,
    handleProps: enabled
      ? { onPointerDown, onPointerMove, onPointerUp: endDrag, onPointerCancel: endDrag }
      : {},
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}
