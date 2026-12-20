import { useEffect, type Dispatch, type RefObject, type SetStateAction } from "react";

import type { PunishTree as PunishTreeData } from "../types";
import type { PunishReturnTarget } from "../returnTarget";
import { findReturnNode, starterKey } from "./punishTreeHelpers";

/**
 * 新規登録から戻ったときに、まだ置いていないフォーカスを置く。
 *
 * 目印が捨てられたら、置いていないフォーカスも捨てる。置く先が描かれるまでは待ち、
 * 取り直しが済んでも置く先が無ければ諦める。★待っている間に利用者が置く先の相手技 ・始動技を閉じたら、
 * 待ちは呼び手(PunishTree の開閉の処理)が捨てる(M66-01 §4.3)。本フックは開閉の状態を見ない。state は呼び手が持つ(初期値が他の state と同じ目印から決まるため)。
 */
export function usePunishReturnFocus({
  tree,
  returnTarget,
  refreshing,
  pendingFocus,
  setPendingFocus,
  rootRef,
  expandedMaterialized,
  setExpandedMaterialized,
}: {
  tree: PunishTreeData;
  returnTarget: PunishReturnTarget | null;
  refreshing: boolean;
  pendingFocus: PunishReturnTarget | null;
  setPendingFocus: Dispatch<SetStateAction<PunishReturnTarget | null>>;
  rootRef: RefObject<HTMLDivElement>;
  expandedMaterialized: Set<string>;
  setExpandedMaterialized: Dispatch<SetStateAction<Set<string>>>;
}): void {
  // ★M43-14: 目印が捨てられたら(画面がタブ ・キャラの変更で捨てる)、まだ置いていないフォーカスも捨てる
  //   ⇒ 別のタブのツリーへ当て直さない(レビュー 低-2)。
  useEffect(() => {
    if (returnTarget == null) setPendingFocus(null);
  }, [returnTarget]);

  // ★M43-14: 戻った後のフォーカス。保存した行は、取り直したツリーに現れてから探す
  //   (戻った直後に見えるのは保存前のキャッシュである)。取り直しが済んでも無ければ、開くだけで終える。
  useEffect(() => {
    if (pendingFocus == null) return;
    const found = findReturnNode(tree, pendingFocus);
    if (found == null) {
      if (!refreshing) setPendingFocus(null);
      return;
    }
    const comboId = pendingFocus.registeredComboId;
    // ★M43-15: 手動確認ノード。開く操作は無い(常に開いている)。キャンセルは「登録して採用」へ、
    //   保存は「登録済みの確定反撃」の行へ(取り直したツリーに現れてから)。
    if (found.kind === "manual") {
      const scope = rootRef.current?.querySelector<HTMLElement>(
        `[data-punish-manual-for="${found.mn.moveId}"]`,
      );
      if (comboId == null) {
        scope
          ?.querySelector<HTMLElement>(`[data-punish-manual-register-for="${found.mn.moveId}"]`)
          ?.focus();
        setPendingFocus(null);
        return;
      }
      if (!found.mn.registeredCombos.some((rc) => rc.comboId === comboId)) {
        if (!refreshing) setPendingFocus(null);
        return;
      }
      const row = scope?.querySelector<HTMLElement>(
        `[data-punish-registered-combo-id="${comboId}"]`,
      );
      if (row == null) return;
      row.scrollIntoView?.({ block: "center" });
      row.focus({ preventScroll: true });
      setPendingFocus(null);
      return;
    }
    const key = starterKey(found.om.moveId, found.st);
    if (comboId == null) {
      const button = rootRef.current?.querySelector<HTMLElement>(
        `[data-punish-register-for="${key}"]`,
      );
      button?.focus();
      setPendingFocus(null);
      return;
    }
    const combo = found.st.combos.find((c) => c.comboId === comboId);
    if (combo == null) {
      if (!refreshing) setPendingFocus(null);
      return;
    }
    // 「変換済み」に畳まれた側に居るなら、その畳みも開く(次の描画で探し直す)。
    if (combo.hasMaterializedVersion && !expandedMaterialized.has(key)) {
      setExpandedMaterialized((prev) => new Set(prev).add(key));
      return;
    }
    const row = rootRef.current?.querySelector<HTMLElement>(
      `[data-punish-combo-id="${comboId}"]`,
    );
    if (row == null) return;
    // ★scrollIntoView は jsdom に無い。無い環境ではフォーカスだけ置く。
    row.scrollIntoView?.({ block: "center" });
    row.focus({ preventScroll: true });
    setPendingFocus(null);
  }, [tree, pendingFocus, refreshing, expandedMaterialized]);
}
