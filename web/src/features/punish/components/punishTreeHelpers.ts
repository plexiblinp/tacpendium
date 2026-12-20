import type {
  ManualReviewNode,
  OpponentMoveNode,
  PunishTree as PunishTreeData,
  StarterNode,
} from "../types";
import { isManualReturnNode, type PunishReturnTarget } from "../returnTarget";

// 確定反撃サーチの結果ツリーの部品が共有する、状態を持たない小さな関数。

export function moveLabel(nameJa: string | undefined, code: string): string {
  return nameJa && nameJa.length > 0 ? nameJa : code;
}

export function starterKey(oppMoveId: number, st: Pick<StarterNode, "moveId" | "lane">): string {
  return `${oppMoveId}:${st.moveId}:${st.lane}`;
}

export type FoundReturnNode =
  | { kind: "tree"; om: OpponentMoveNode; st: StarterNode }
  | { kind: "manual"; mn: ManualReviewNode };

// ★M43-14: 戻り先の目印が指すノード(相手技 ・始動技 ・レーン)がツリーに在るか。
//   無ければ何も開かない(今までどおりの表示＝エラーにしない)。
// ★M43-15: 目印が手動確認ノード(focusLane=manual)なら「自動判定できない相手技」から相手技で引く。
export function findReturnNode(
  tree: PunishTreeData,
  target: PunishReturnTarget | null,
): FoundReturnNode | null {
  if (target == null) return null;
  if (isManualReturnNode(target)) {
    const mn = tree.manualReviewNodes.find((n) => n.moveId === target.opponentMoveId);
    return mn ? { kind: "manual", mn } : null;
  }
  const om = tree.nodes.find((n) => n.moveId === target.opponentMoveId);
  const st = om?.starters.find(
    (s) => s.moveId === target.starterMoveId && s.lane === target.lane,
  );
  return om && st ? { kind: "tree", om, st } : null;
}

// トリムして空なら null(note クリア)、非空ならその値を返す。
export function noteOrNull(raw: string): string | null {
  const t = raw.trim();
  return t.length > 0 ? t : null;
}

// キーボード(Enter/Space)で発火する行ヘッダー用ハンドラ。
export function onActivateKey(handler: () => void) {
  return (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handler();
    }
  };
}

// トグルボタンの className。押下中は色付きで塗り、非押下は枠線のみ。
export function toggleClass(active: boolean, tone: "green" | "gray"): string {
  const base = "rounded border px-2 py-0.5 text-xs";
  if (active) {
    return tone === "green"
      ? `${base} border-success bg-success text-success-foreground`
      : `${base} border-surface-strong bg-surface-strong text-surface-strong-foreground`;
  }
  return tone === "green"
    ? `${base} border-success-border text-success hover:bg-success-subtle`
    : `${base} border-input text-muted-foreground hover:bg-muted/40`;
}
