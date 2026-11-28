// 確定反撃サーチの「相手の技を絞る」(M55-01)。
//
// 自キャラ ・相手キャラがそろった直後はツリーを全件で出さず、相手の技を選ぶ場を出す。
// 選んだ技だけを成立ツリー ・「自動判定できない相手技」に出す。「すべての技を出す」で全件。
//
// ★選択は URL の query `moves` だけに持つ(開発者の決定＝指示書 §9.4-2 (a)。ブラウザストレージは使わない＝§10.X)。
//   形＝`moves=all`(すべて)／ `moves=12,34`(相手技の id をカンマで並べる)／ 無し(まだ選んでいない)／
//   `moves=types:special,unique`(種類で選ぶ＝M55-04。分類のまま持ち、開くたびに今のタブの結果から技を求め直す)。
// ★絞り込みは画面の側だけで行う。`GET /api/punish-finder` の応答の形 ・走査 ・pruning の意味は変えない。
// ★選び場の材料は既存の API だけで作る(開発者の決定＝撤退条件 1 の「既存 API を使う」)＝
//   技の一覧と分類は `GET /api/moves`、隠した技(pruning)は `GET /api/punish-list` の hiddenPrunings。
// ★M55-04: 「種類で選ぶ」(`moves=types:special,unique`)と、「候補なし」の技を選び場に出さない規則を足した。
import { MOVE_CATEGORY_ORDER, type MoveCategory } from "@/features/moves/types";

import type { ManualReviewNode, OpponentMoveNode, PunishTree as PunishTreeData } from "./types";

/** 選択を持つ URL の query の名前。推測: 名前は本サブで決めた。 */
export const PUNISH_MOVES_PARAM = "moves";
/** 「すべての技を出す」を表す値。 */
export const PUNISH_MOVES_ALL = "all";
/** 「種類で選ぶ」の値の接頭辞(M55-04)。形＝`types:special,unique`。 */
export const PUNISH_MOVES_TYPES_PREFIX = "types:";
/**
 * 技の一覧に無い ・知らない分類の技(選び場の「その他」)を表す分類の値(M55-04)。
 * 推測: 名前は本サブで決めた。`MOVE_CATEGORY_ORDER` の値と重ならない。
 */
export const PUNISH_MOVE_CATEGORY_OTHER = "other";

/**
 * 選択の状態。none＝まだ選んでいない(選び場を出す)／ all＝すべて ／ some＝選んだ技だけ ／
 * types＝選んだ分類(M55-04)。types は技の id を持たず、開くたびに今のタブの選び場から技を求め直す。
 */
export type PunishMoveSelection =
  | { kind: "none" }
  | { kind: "all" }
  | { kind: "some"; ids: number[] }
  | { kind: "types"; categories: string[] };

export const PUNISH_MOVE_SELECTION_NONE: PunishMoveSelection = { kind: "none" };

/** 選び方(M55-04・決定 B)。types＝種類で選ぶ(既定)／ move＝技を指定。 */
export type PunishPickMode = "types" | "move";
export const PUNISH_PICK_MODE_TYPES: PunishPickMode = "types";
export const PUNISH_PICK_MODE_MOVE: PunishPickMode = "move";

/**
 * 選び場の UI 状態のうち、URL に持たないもの(M55-04)。選び方と、「種類で選ぶ」へ戻したときに戻す直前の分類のチェック。
 * ★画面(PunishSearchPage)が持つ——選び場の部品は走査の取り直し(キャッシュの無いタブ)のたびに作り直されるため、
 *   部品の中に持つと、キャッシュの有無で選び方が残ったり消えたりする(M55-04 レビュー 低-1)。
 */
export interface PunishPickUiState {
  mode: PunishPickMode;
  lastCategories: string[];
}

/** URL の選択から UI 状態の初期値を作る。技の id を持つときは「技を指定」、それ以外は既定の「種類で選ぶ」。 */
export function initialPunishPickUiState(sel: PunishMoveSelection): PunishPickUiState {
  return {
    mode: sel.kind === "some" ? PUNISH_PICK_MODE_MOVE : PUNISH_PICK_MODE_TYPES,
    lastCategories: sel.kind === "types" ? sel.categories : [],
  };
}
export const PUNISH_MOVE_SELECTION_ALL: PunishMoveSelection = { kind: "all" };

function positiveInt(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function normalizeIds(ids: Iterable<number>): number[] {
  return [...new Set(ids)].sort((a, b) => a - b);
}

/** 選び場の分類の値。`MOVE_CATEGORY_ORDER` に在ればそのまま、無ければ(空 ・知らない分類)「その他」。 */
export function punishPickCategory(category: string): string {
  return MOVE_CATEGORY_ORDER.includes(category) ? category : PUNISH_MOVE_CATEGORY_OTHER;
}

function categoryRank(c: string): number {
  const i = MOVE_CATEGORY_ORDER.indexOf(c);
  return i < 0 ? MOVE_CATEGORY_ORDER.length : i;
}

/** 分類の値の並びを正す(知らない値を捨て、重複を除き、`MOVE_CATEGORY_ORDER` の順。「その他」は末尾)。 */
export function normalizePunishCategories(categories: Iterable<string>): string[] {
  return [...new Set(categories)]
    .filter((c) => c === PUNISH_MOVE_CATEGORY_OTHER || MOVE_CATEGORY_ORDER.includes(c))
    .sort((a, b) => categoryRank(a) - categoryRank(b));
}

/**
 * query の値から選択を読む。
 * ★壊れた値(数でない ・0 以下)と、validIds を渡したときはそこに無い id(選び場に並ばない技＝その相手キャラに無い技 ・
 *   空中技など ・★M55-04 から今のタブで「候補なし」の技も)を捨てる。
 * ★全部が捨てられたら none(選び場を出す状態へ戻す)。戻り先の壊れた値を「何もしない」へ落とす扱いと同じ考え方。
 */
export function parsePunishMoveSelection(
  raw: string | null,
  validIds?: ReadonlySet<number> | null,
): PunishMoveSelection {
  if (raw == null || raw === "") return PUNISH_MOVE_SELECTION_NONE;
  if (raw === PUNISH_MOVES_ALL) return PUNISH_MOVE_SELECTION_ALL;
  if (raw.startsWith(PUNISH_MOVES_TYPES_PREFIX)) {
    // ★M55-04: 知らない分類 ・空の `types:` は捨てる。全部捨てたら none(id の壊れた値と同じ扱い)。
    const categories = normalizePunishCategories(
      raw.slice(PUNISH_MOVES_TYPES_PREFIX.length).split(",").map((s) => s.trim()),
    );
    return categories.length > 0 ? { kind: "types", categories } : PUNISH_MOVE_SELECTION_NONE;
  }
  const ids = raw
    .split(",")
    .map((s) => positiveInt(s.trim()))
    .filter((n): n is number => n != null)
    .filter((n) => validIds == null || validIds.has(n));
  return ids.length > 0 ? { kind: "some", ids: normalizeIds(ids) } : PUNISH_MOVE_SELECTION_NONE;
}

/** 選択を query の値にする。none は null(query を消す)。 */
export function serializePunishMoveSelection(sel: PunishMoveSelection): string | null {
  switch (sel.kind) {
    case "none":
      return null;
    case "all":
      return PUNISH_MOVES_ALL;
    case "some":
      return normalizeIds(sel.ids).join(",");
    case "types": {
      const categories = normalizePunishCategories(sel.categories);
      return categories.length > 0 ? PUNISH_MOVES_TYPES_PREFIX + categories.join(",") : null;
    }
  }
}

/**
 * 選択に技を 1 つ足す(戻り先の相手技＝指示書 §4.3)。「すべて」のときは何もしない。
 * ★M55-04: 「種類で選ぶ」のときも何もしない。推測: 戻り先の相手技は、種類で選んで出したツリーから来るため、
 *   選んだ分類に入っている。技の id を足すと選び方が「技を指定」へ変わってしまう。
 */
export function withMoveSelected(sel: PunishMoveSelection, moveId: number): PunishMoveSelection {
  if (sel.kind === "all" || sel.kind === "types") return sel;
  if (sel.kind === "some" && sel.ids.includes(moveId)) return sel;
  const ids = sel.kind === "some" ? [...sel.ids, moveId] : [moveId];
  return { kind: "some", ids: normalizeIds(ids) };
}

/** 選択の技を 1 つ切り替える(選び場のチェックボックス)。外して空になったら none。 */
export function toggleMoveSelected(sel: PunishMoveSelection, moveId: number): PunishMoveSelection {
  const ids = sel.kind === "some" ? sel.ids : [];
  const next = ids.includes(moveId) ? ids.filter((id) => id !== moveId) : [...ids, moveId];
  return next.length > 0 ? { kind: "some", ids: normalizeIds(next) } : PUNISH_MOVE_SELECTION_NONE;
}

/** 分類のチェックを 1 つ切り替える(「種類で選ぶ」)。外して空になったら none。 */
export function toggleCategorySelected(
  sel: PunishMoveSelection,
  category: string,
): PunishMoveSelection {
  const cats = sel.kind === "types" ? sel.categories : [];
  const next = cats.includes(category) ? cats.filter((c) => c !== category) : [...cats, category];
  const categories = normalizePunishCategories(next);
  return categories.length > 0 ? { kind: "types", categories } : PUNISH_MOVE_SELECTION_NONE;
}

/**
 * 「種類で選ぶ」を技の選択へ解く(M55-04・決定 D)。選んだ分類の、選び場に並ぶ技(候補なしを外した後)をすべて選ぶ。
 * ★0 件でも some(空)を返す——none にすると選び場を出す状態と区別できないため。
 * types 以外はそのまま返す。
 */
export function resolvePunishMoveSelection(
  sel: PunishMoveSelection,
  entries: readonly PunishMovePickEntry[],
): Exclude<PunishMoveSelection, { kind: "types" }> {
  if (sel.kind !== "types") return sel;
  const cats = new Set(sel.categories);
  return {
    kind: "some",
    ids: normalizeIds(entries.filter((e) => cats.has(punishPickCategory(e.category))).map((e) => e.moveId)),
  };
}

/**
 * ツリーを選択で絞る。成立ツリー(nodes)と「自動判定できない相手技」(manualReviewNodes)を同じ選択で絞る。
 * ★all はそのまま返す(今の全件の表示)。none は空(画面はツリーを描かず選び場を出す)。
 * ★types は先に `resolvePunishMoveSelection` で技へ解いてから渡す(ここへ来た types は空として扱う)。
 */
export function filterPunishTree(
  tree: PunishTreeData,
  sel: PunishMoveSelection,
): PunishTreeData {
  if (sel.kind === "all") return tree;
  const ids = new Set(sel.kind === "some" ? sel.ids : []);
  return {
    ...tree,
    nodes: tree.nodes.filter((n) => ids.has(n.moveId)),
    manualReviewNodes: tree.manualReviewNodes.filter((n) => ids.has(n.moveId)),
  };
}

/**
 * 選び場の 1 行の状態。
 *   candidate＝成立ツリーに候補がある ／ manual＝「自動判定できない相手技」に出る ／
 *   none＝今のタブで結果に無い(除外 ・始動技が間に合わない)／ pruned＝隠した技(確定反撃のない技として隠した)／
 *   unknown＝結果に無いが、隠した技の一覧がまだ無い(取得中 ・取得の失敗)ため、どちらか言えない(印を出さない)。
 *   ★unknown を none にしない——★M55-04 から none の技は選び場から外す(印「候補なし」は撤去)ため、
 *     一覧が届く前に none と判定すると、隠した技まで選び場から消えてしまう。
 */
export type PunishMovePickStatus = "candidate" | "manual" | "none" | "pruned" | "unknown";

/** 選び場の 1 行。 */
export interface PunishMovePickEntry {
  moveId: number;
  code: string;
  nameJa?: string;
  category: string;
  status: PunishMovePickStatus;
}

/** 選び場の材料にする技(`GET /api/moves` の行のうち使う項目だけ)。 */
export interface PunishMovePickSource {
  id: number;
  code: string;
  category: string;
  isAerial: boolean;
  nameJa?: string | null;
}

/** system の分類(移動などを含む)。 */
const MOVE_CATEGORY_SYSTEM = "system" satisfies MoveCategory;

/**
 * 選び場の行を組む。
 *
 * 並べる技＝(a) 応答に出た技(成立ツリー ・手動確認)／ (b) 隠した技 ／ (c) 空中でない、system 以外の技。
 * ★空中技は走査が完全に除外する(どちらのタブにも出ない)ため並べない。
 * ★推測: system の技は (a)(b) のときだけ並べる——移動(前歩き ・ダッシュ等)の除外規則はサーバの定数にあり、
 *   フロントへ写すと 2 か所で持つことになるため。応答に出る system の技(例 ドライブリバーサル)は (a) で並ぶ。
 * ★印＝結果に無い技は none、隠した技は pruned。
 *   ★M55-04: none の行は選び場に出さない(決定 A)。外すのは `visiblePunishMovePickEntries`(本関数は全部を返す。
 *   タブを替えたときに選択から外す技を求めるのに none の行が要るため)。
 * 並び＝技の一覧の順(サーバの id 順)。一覧に無いが応答に在る技は末尾に足す(分類は空)。
 */
export function buildPunishMovePickEntries({
  moves,
  tree,
  prunedIds,
}: {
  moves: readonly PunishMovePickSource[];
  tree: PunishTreeData | null | undefined;
  /** 隠した技の id。null＝一覧がまだ無い(取得中 ・取得の失敗)。 */
  prunedIds: ReadonlySet<number> | null;
}): PunishMovePickEntry[] {
  const treeNodes = new Map<number, OpponentMoveNode>();
  const manualNodes = new Map<number, ManualReviewNode>();
  for (const n of tree?.nodes ?? []) treeNodes.set(n.moveId, n);
  for (const n of tree?.manualReviewNodes ?? []) manualNodes.set(n.moveId, n);

  const statusOf = (id: number): PunishMovePickStatus => {
    if (treeNodes.has(id)) return "candidate";
    if (manualNodes.has(id)) return "manual";
    if (prunedIds == null) return "unknown";
    if (prunedIds.has(id)) return "pruned";
    return "none";
  };

  const entries: PunishMovePickEntry[] = [];
  const seen = new Set<number>();
  for (const mv of moves) {
    const inResult = treeNodes.has(mv.id) || manualNodes.has(mv.id);
    const listed =
      inResult ||
      (prunedIds?.has(mv.id) ?? false) ||
      (!mv.isAerial && mv.category !== MOVE_CATEGORY_SYSTEM);
    if (!listed) continue;
    seen.add(mv.id);
    entries.push({
      moveId: mv.id,
      code: mv.code,
      nameJa: mv.nameJa ?? undefined,
      category: mv.category,
      status: statusOf(mv.id),
    });
  }
  for (const n of [...treeNodes.values(), ...manualNodes.values()]) {
    if (seen.has(n.moveId)) continue;
    seen.add(n.moveId);
    entries.push({
      moveId: n.moveId,
      code: n.code,
      nameJa: n.nameJa,
      category: "",
      status: statusOf(n.moveId),
    });
  }
  return entries;
}

/**
 * 選び場に出す行(M55-04・決定 A)。今のタブで確定反撃の候補が 0 の技(none)を外す。
 * ★隠した技(pruned)・自動判定できない技(manual)は残す。
 * ★隠した技の一覧が届く前(unknown)は、候補の有無が言えないので外さない。
 */
export function visiblePunishMovePickEntries(
  entries: readonly PunishMovePickEntry[],
): PunishMovePickEntry[] {
  return entries.filter((e) => e.status !== "none");
}

/**
 * タブを替えたときに「技を指定」の選択から外す技(M55-04・決定 C)＝選んだ技のうち、今のタブで none の技。
 * ★選び場に並ばない id(壊れた値)は外さない(表示の上で捨てるだけ＝URL は書き直さない今の規則のまま)。
 * 返り値の並びは選択の順(id の昇順)。
 */
export function punishMovesToDropOnTabChange(
  sel: PunishMoveSelection,
  entries: readonly PunishMovePickEntry[],
): PunishMovePickEntry[] {
  if (sel.kind !== "some") return [];
  const byId = new Map(entries.map((e) => [e.moveId, e]));
  return sel.ids
    .map((id) => byId.get(id))
    .filter((e): e is PunishMovePickEntry => e != null && e.status === "none");
}

/** 選択から技を外す。空になったら none。 */
export function withoutMoves(sel: PunishMoveSelection, moveIds: readonly number[]): PunishMoveSelection {
  if (sel.kind !== "some") return sel;
  const drop = new Set(moveIds);
  const ids = sel.ids.filter((id) => !drop.has(id));
  return ids.length > 0 ? { kind: "some", ids: normalizeIds(ids) } : PUNISH_MOVE_SELECTION_NONE;
}
