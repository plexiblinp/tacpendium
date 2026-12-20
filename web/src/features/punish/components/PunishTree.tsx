import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";

import type { PunishTree as PunishTreeData } from "../types";
import { isManualReturnNode, type PunishReturnTarget } from "../returnTarget";
import { PunishCandidatesSection } from "./PunishCandidatesSection";
import { PunishManualSection } from "./PunishManualSection";
import { findReturnNode, starterKey } from "./punishTreeHelpers";
import type { PunishTreeView } from "./punishTreeView";
import { usePunishReturnFocus } from "./usePunishReturnFocus";
import { usePunishTreeActions } from "./usePunishTreeActions";

// 確定反撃サーチの結果ツリーの入口。状態(開閉 ・入力中の理由 ・今だけ隠したもの ・札 ・戻り先のフォーカス)を
// 1 か所で持ち、2 つのセクションへ渡す。行の描画は PunishCandidatesSection ・PunishManualSection の側にある。
export function PunishTree({
  tree,
  guardType,
  returnTarget = null,
  refreshing = false,
  moveSelection = null,
}: {
  tree: PunishTreeData;
  guardType: string;
  /**
   * ★M43-14: 成立ツリーから新規登録して戻ったときの目印(戻り先 URL から読んだもの)。
   *   出発したノードを開き、保存なら保存した行へ、キャンセルなら新規登録のボタンへフォーカスを置く。
   * ★M43-15: 手動確認レーンの「登録して採用」から戻ったときも同じ(手動確認ノードは常に開いている)。
   */
  returnTarget?: PunishReturnTarget | null;
  /** ★M43-14: ツリーを取り直している最中か。保存した行がまだ無いとき、取り直しを待つかの判定に使う。 */
  refreshing?: boolean;
  /**
   * ★M55-01: 相手の技の選択(query `moves` の値＝moveFilter.ts)。新規登録の戻り先 URL に載せ、戻ったときに選択を保つ。
   *   ★絞り込みそのものは呼び手(PunishSearchPage)が行い、絞った tree を渡す。
   */
  moveSelection?: string | null;
}) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  // ★M43-14: 戻り先のノードは最初の描画から開いておく(ツリーは一括取得であり、展開はクライアントだけで決まる)。
  const [expandedOpp, setExpandedOpp] = useState<Set<number>>(() => {
    const found = findReturnNode(tree, returnTarget);
    return new Set(found?.kind === "tree" ? [found.om.moveId] : []);
  });
  const [expandedStarter, setExpandedStarter] = useState<Set<string>>(() => {
    const found = findReturnNode(tree, returnTarget);
    return new Set(found?.kind === "tree" ? [starterKey(found.om.moveId, found.st)] : []);
  });
  const [expandedMaterialized, setExpandedMaterialized] = useState<Set<string>>(
    new Set(),
  );
  // 採否・pruning の理由(note)入力。始動技は starterKey、pruning は相手技 moveId をキーにする。
  const [starterNotes, setStarterNotes] = useState<Record<string, string>>({});
  const [pruneNotes, setPruneNotes] = useState<Record<number, string>>({});
  // ブラウザ内の「今だけ隠す」(DB 非保存・再読込/再走査でリセット)。永続 pruning とは別軸。
  const [hiddenStarters, setHiddenStarters] = useState<Set<string>>(new Set());
  const [hiddenCombos, setHiddenCombos] = useState<Set<number>>(new Set());
  // ★M43-14: 「今登録しました」の札(開発者の選択 (b)＝画面を離れるまで出す ・× で消せる)。
  //   ★DB にもブラウザストレージにも残さない。画面を離れれば消える。
  const [justRegisteredComboId, setJustRegisteredComboId] = useState<number | null>(
    () => (findReturnNode(tree, returnTarget) ? returnTarget?.registeredComboId ?? null : null),
  );
  // ★M43-14: まだフォーカスを置いていない目印。置いた ・諦めたら null。
  const [pendingFocus, setPendingFocus] = useState<PunishReturnTarget | null>(() =>
    findReturnNode(tree, returnTarget) ? returnTarget : null,
  );
  const rootRef = useRef<HTMLDivElement>(null);

  usePunishReturnFocus({
    tree,
    returnTarget,
    refreshing,
    pendingFocus,
    setPendingFocus,
    rootRef,
    expandedMaterialized,
    setExpandedMaterialized,
  });

  const actions = usePunishTreeActions({
    tree,
    guardType,
    starterNotes,
    navigate,
    t,
    moveSelection,
  });

  const self = tree.selfCharacterId;
  const opp = tree.opponentCharacterId;

  // ★★M66-01 §4.3(開発者の決定 §9.4-2): 戻り先のフォーカスを待っている間に、利用者が置く先を含む
  //   相手技 ・始動技を**閉じたら、待ちを捨てる**(開き直しても、後の取り直しでもスクロール ・フォーカスしない)。
  //   操作が利用者の側へ移ったためである。旧は待ちが残り、次の取り直しで閉じた先へ勝手に開いて飛んでいた。
  //   ★捨てる判定は「閉じる操作」の側で行う(effect で開閉の状態を見ると、取り直しの後にまだ開いていない
  //     ノードへ移ったとき等に誤って捨てる)。手動確認のノードは閉じる操作が無いため当たらない。
  //   ★★判定は目印そのもの(相手技の id ・始動技 ・レーン)で行い、今のツリーに置く先が在るかに頼らない
  //     (レビュー 中-1。取り直しの途中でツリーから置く先が一時的に消えていても、閉じた操作は捨てる)。
  const pendingTreeTarget =
    pendingFocus != null && !isManualReturnNode(pendingFocus) ? pendingFocus : null;
  const toggleOpp = (id: number) => {
    if (expandedOpp.has(id) && pendingTreeTarget?.opponentMoveId === id) setPendingFocus(null);
    setExpandedOpp((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };
  const toggleStarter = (key: string) => {
    if (
      expandedStarter.has(key) &&
      pendingTreeTarget != null &&
      starterKey(pendingTreeTarget.opponentMoveId, {
        moveId: pendingTreeTarget.starterMoveId,
        lane: pendingTreeTarget.lane,
      }) === key
    ) {
      setPendingFocus(null);
    }
    setExpandedStarter((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  const hideStarter = (key: string) =>
    setHiddenStarters((prev) => new Set(prev).add(key));
  const hideCombo = (id: number) =>
    setHiddenCombos((prev) => new Set(prev).add(id));
  const restoreAll = () => {
    setHiddenStarters(new Set());
    setHiddenCombos(new Set());
  };
  const hiddenCount = hiddenStarters.size + hiddenCombos.size;

  const view: PunishTreeView = {
    self,
    opp,
    guardType,
    expandedOpp,
    expandedStarter,
    expandedMaterialized,
    setExpandedMaterialized,
    starterNotes,
    setStarterNotes,
    pruneNotes,
    setPruneNotes,
    hiddenStarters,
    hiddenCombos,
    hiddenCount,
    justRegisteredComboId,
    setJustRegisteredComboId,
    toggleOpp,
    toggleStarter,
    hideStarter,
    hideCombo,
    restoreAll,
    actions,
  };

  return (
    <div ref={rootRef} className="space-y-6">
      {/* 反撃候補(旧「成立レーン」) */}
      <PunishCandidatesSection tree={tree} view={view} />

      {/* 自動判定できない相手技(旧「手動確認レーン」) */}
      {tree.manualReviewNodes.length > 0 && <PunishManualSection tree={tree} view={view} />}
    </div>
  );
}
