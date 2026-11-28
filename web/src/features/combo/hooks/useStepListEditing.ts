import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { isAnyModalOpen } from "@/lib/modal-presence";

import { moveItem, replaceItemAt } from "../stepListOps";

interface Options<T> {
  steps: T[];
  onChange: (next: T[]) => void;
  /** stepOrder / _order の振り直し(型が両エディタで違うため上から渡す)。 */
  reorder: (items: T[]) => T[];
  /**
   * 先頭から何手を固定するか(M43-13。既定 0＝固定しない)。
   * ★固定の手は消せない ・技変更できない ・動かせない ・前へ手を入れられない。足す手は常にその後ろへ入る。
   */
  lockedCount?: number;
  /**
   * 並びの手数の上限(M57-02・VAL-C23 / VAL-S10。省略時は上限なし)。
   * ★上限に達したら末尾へは足さない(技変更中の置き換えは手数が変わらないため通す)。
   * ★値の正本は internal/model/input_limits.go(写し＝constants/input-limits.ts)。
   */
  maxCount?: number;
}

/**
 * 技の一覧の編集操作(足す・技変更・並べ替え・削除)を 1 か所に集める(M43-11)。
 * ★コンボ(RecipeBuilder)とセットプレイ(SetupRecipeEditor)が同じ規則を通す。
 *
 * ★★技変更中(`replacingIndex !== null`)に `add` を呼ぶと、末尾へ足さずにその行を置き換え、
 *   技変更中を抜ける。技を足す経路(全技一覧の［追加］・仮想コントローラ・物理コントローラ・
 *   キーボード・コマンド技の入力)はすべて `add` を通るため、分岐はここ 1 か所で済む。
 *
 * ★★最新の並びを ref で持つ。物理入力の合流層は 1 回の効果で候補を続けて渡すことがあり
 *   (`PhysicalInputProvider` の候補ループ)、描画時点の `steps` から組み立てると
 *   先の候補が後の候補で上書きされる。⇒ 呼ぶたびに直前の結果へ積む。
 *   技変更中の判定も ref で読み、1 つ目の候補で技変更を抜けた後の候補は末尾へ足す。
 *
 * ★削除・並べ替え・補足を開く操作は、技変更中を取り消してから行う(指示書 §4.2 の推し)。
 */
export function useStepListEditing<T>({
  steps,
  onChange,
  reorder,
  lockedCount = 0,
  maxCount,
}: Options<T>) {
  const [replacingIndex, setReplacingIndexState] = useState<number | null>(null);
  const latestRef = useRef(steps);
  const replacingRef = useRef<number | null>(null);

  // 親から来た並びへ合わせる(親が外から並びを差し替えた場合も追随する)。
  // ★描画中には書かない(レビュー 低-1)。layout effect は操作のイベントより先に走るため、
  //   次の操作は必ず最新の並びを見る。
  useLayoutEffect(() => {
    latestRef.current = steps;
  }, [steps]);

  const setReplacing = useCallback((next: number | null) => {
    replacingRef.current = next;
    setReplacingIndexState(next);
  }, []);

  // 並びが縮んで対象の行が無くなったら、技変更中を抜ける。
  const activeReplacing =
    replacingIndex !== null && replacingIndex < steps.length ? replacingIndex : null;
  useEffect(() => {
    if (replacingIndex !== null && replacingIndex >= steps.length) setReplacing(null);
  }, [replacingIndex, steps.length, setReplacing]);

  const commit = (next: T[]) => {
    const ordered = reorder(next);
    latestRef.current = ordered;
    onChange(ordered);
  };

  const add = (item: T) => {
    const current = latestRef.current;
    const target = replacingRef.current;
    if (target !== null && target < current.length && target >= lockedCount) {
      setReplacing(null);
      commit(replaceItemAt(current, target, item));
      return;
    }
    // ★M57-02: 上限に達したら足さない(201 手目の追加を無効にする＝開発者の決定 §9.4-3)。
    //   ボタン ・仮想 ・物理コントローラ ・キーボード ・コマンド技の入力はすべてここを通る。
    if (maxCount !== undefined && current.length >= maxCount) return;
    commit([...current, item]);
  };

  const move = (from: number, to: number) => {
    if (from < lockedCount || to < lockedCount) return;
    setReplacing(null);
    commit(moveItem(latestRef.current, from, to));
  };

  const remove = (index: number) => {
    if (index < lockedCount) return;
    setReplacing(null);
    commit(latestRef.current.filter((_, i) => i !== index));
  };

  const removeLast = () => {
    const current = latestRef.current;
    if (current.length <= lockedCount) return;
    setReplacing(null);
    commit(current.slice(0, -1));
  };

  /** 同じ行をもう一度押すと取り消す。別の行ならそちらへ移る。 */
  const toggleReplace = (index: number) => {
    if (index < lockedCount) return;
    setReplacing(replacingRef.current === index ? null : index);
  };

  const cancelReplace = useCallback(() => setReplacing(null), [setReplacing]);

  // ★Esc で取り消す。ダイアログが開いている間・既定動作が止められたキー(ドラッグの取り消し等)は見ない。
  useEffect(() => {
    if (activeReplacing === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || isAnyModalOpen()) return;
      cancelReplace();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeReplacing, cancelReplace]);

  return {
    replacingIndex: activeReplacing,
    /** 上限に達して末尾へ足せない状態か(技変更中の置き換えは別。M57-02)。 */
    atLimit: maxCount !== undefined && steps.length >= maxCount,
    add,
    move,
    remove,
    removeLast,
    toggleReplace,
    cancelReplace,
  };
}
