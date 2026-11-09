import type { Dispatch, SetStateAction } from "react";

import type { usePunishTreeActions } from "./usePunishTreeActions";

/**
 * 結果ツリーの本体が持つ状態と操作。セクション ・行の部品はこれを受け取って描く
 * (開閉 ・入力中の理由 ・今だけ隠したもの ・「今登録しました」の札は本体が 1 か所で持つ)。
 */
export type PunishTreeView = {
  self: number;
  opp: number;
  guardType: string;
  expandedOpp: Set<number>;
  expandedStarter: Set<string>;
  expandedMaterialized: Set<string>;
  setExpandedMaterialized: Dispatch<SetStateAction<Set<string>>>;
  starterNotes: Record<string, string>;
  setStarterNotes: Dispatch<SetStateAction<Record<string, string>>>;
  pruneNotes: Record<number, string>;
  setPruneNotes: Dispatch<SetStateAction<Record<number, string>>>;
  hiddenStarters: Set<string>;
  hiddenCombos: Set<number>;
  hiddenCount: number;
  justRegisteredComboId: number | null;
  setJustRegisteredComboId: Dispatch<SetStateAction<number | null>>;
  toggleOpp: (id: number) => void;
  toggleStarter: (key: string) => void;
  hideStarter: (key: string) => void;
  hideCombo: (id: number) => void;
  restoreAll: () => void;
  actions: ReturnType<typeof usePunishTreeActions>;
};
