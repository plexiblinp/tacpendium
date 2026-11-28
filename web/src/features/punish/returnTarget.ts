// 確定反撃サーチの戻り先(M43-14)。
//
// 成立ツリーの「このコンボを新規登録する」からエディタへ移り、保存 ・キャンセルで戻ったとき、
// 出発した相手技 ・始動技のノード(レーンまで一致)を開き直すための目印を、戻り先 URL のクエリに載せる。
//
// ★URL に載せる理由＝検索の条件(self ・opp ・guard ・M55-01 から相手の技の選択 moves)が既に URL に在り、エディタはその URL へ
//   戻すだけである。⇒ 離脱ガード(NavigationGuardProvider)の遷移を変えずに運べる
//   (state は保存後に `{fromSave:true}` へ置き換わる)。ブラウザストレージは使わない(§10.X)。
// ★目印は戻った画面が読んだら URL から消す(再読込 ・URL の共有で印が再び出ないため)。
// ★M43-15: 手動確認レーンの「登録して採用」も目印を載せる＝`focusLane=manual` と相手技だけ
//   (手動確認ノードは始動技を持たない。開発者の決定＝指示書 §9.4-2 (a))。
import {
  PUNISH_LANE_DASH,
  PUNISH_LANE_GROUND,
  PUNISH_LANE_JUMP,
} from "@/constants/punish";

import { PUNISH_MOVES_PARAM } from "./moveFilter";

// 推測: クエリの名前は本サブで決めた(他と衝突しない名前にした)。
export const PUNISH_RETURN_PARAM_OPP_MOVE = "focusOpp";
export const PUNISH_RETURN_PARAM_STARTER_MOVE = "focusStarter";
export const PUNISH_RETURN_PARAM_LANE = "focusLane";
export const PUNISH_RETURN_PARAM_REGISTERED = "registered";

const RETURN_TARGET_PARAMS = [
  PUNISH_RETURN_PARAM_OPP_MOVE,
  PUNISH_RETURN_PARAM_STARTER_MOVE,
  PUNISH_RETURN_PARAM_LANE,
  PUNISH_RETURN_PARAM_REGISTERED,
] as const;

/**
 * 手動確認ノードを表す `focusLane` の値(M43-15)。成立ツリーのレーン(ground ・dash ・jump)とは別の値。
 * 推測: 値の名前は本サブで決めた。
 */
export const PUNISH_RETURN_LANE_MANUAL = "manual";

const PUNISH_LANES: ReadonlySet<string> = new Set([
  PUNISH_LANE_GROUND,
  PUNISH_LANE_DASH,
  PUNISH_LANE_JUMP,
]);

/** 成立ツリーで戻ったときに開くノード(相手技 ・始動技 ・レーン)。 */
export interface PunishTreeReturnNode {
  opponentMoveId: number;
  starterMoveId: number;
  lane: string;
}

/** 手動確認レーンで戻ったときの的(相手技だけ。M43-15)。 */
export interface PunishManualReturnNode {
  opponentMoveId: number;
  lane: typeof PUNISH_RETURN_LANE_MANUAL;
}

/** 戻ったときの的。`lane` が manual なら手動確認ノード、それ以外は成立ツリーのノード。 */
export type PunishReturnNode = PunishTreeReturnNode | PunishManualReturnNode;

/** 手動確認ノードの的か。 */
export function isManualReturnNode(node: PunishReturnNode): node is PunishManualReturnNode {
  return node.lane === PUNISH_RETURN_LANE_MANUAL;
}

/**
 * 戻り先の目印。registeredComboId があれば保存して戻った(その行へフォーカスと印)、
 * 無ければキャンセルで戻った(成立ツリー＝「このコンボを新規登録する」／ 手動確認＝「登録して採用」
 * のボタンへフォーカス)。
 */
export type PunishReturnTarget = PunishReturnNode & {
  registeredComboId: number | null;
};

function positiveInt(raw: string | null): number | null {
  if (raw == null || !/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

/**
 * 確定反撃サーチの戻り先 URL を組む。node を渡したときだけ目印を載せる
 * (成立ツリーの「このコンボを新規登録する」・手動確認レーンの「登録して採用」＝M43-15)。
 */
export function buildPunishReturnUrl(
  self: number,
  opp: number,
  guardType: string,
  node?: PunishReturnNode,
  // ★M55-01: 相手の技の選択(query `moves` の値＝moveFilter.ts)。渡したときだけ載せる
  //   ⇒ 戻ったときに選択が消えない。未指定なら今までと同じ URL。
  moveSelection?: string | null,
): string {
  const params = new URLSearchParams({
    self: String(self),
    opp: String(opp),
    guard: guardType,
  });
  if (moveSelection != null && moveSelection !== "") {
    params.set(PUNISH_MOVES_PARAM, moveSelection);
  }
  if (node) {
    params.set(PUNISH_RETURN_PARAM_OPP_MOVE, String(node.opponentMoveId));
    if (!isManualReturnNode(node)) {
      params.set(PUNISH_RETURN_PARAM_STARTER_MOVE, String(node.starterMoveId));
    }
    params.set(PUNISH_RETURN_PARAM_LANE, node.lane);
  }
  return `/punish/search?${params.toString()}`;
}

/**
 * 保存したコンボの id を戻り先 URL に足す。目印(開くノード)を持たない URL はそのまま返す
 * ⇒ 確定反撃サーチ以外の戻り先は変わらない。
 */
export function withRegisteredCombo(url: string, comboId: number): string {
  const q = url.indexOf("?");
  if (q < 0) return url;
  const params = new URLSearchParams(url.slice(q + 1));
  if (!params.has(PUNISH_RETURN_PARAM_OPP_MOVE)) return url;
  params.set(PUNISH_RETURN_PARAM_REGISTERED, String(comboId));
  return `${url.slice(0, q)}?${params.toString()}`;
}

/**
 * URL のクエリから目印を読む。形が違えば null(今までどおりの表示＝エラーにしない)。
 * ★registered だけ壊れているときは、キャンセルで戻った扱いにする(ノードは開く)。
 * ★lane が manual なら相手技だけを要る(始動技は見ない)。それ以外は相手技 ・始動技 ・レーンの 3 つが要る。
 */
export function parsePunishReturnTarget(
  params: URLSearchParams,
): PunishReturnTarget | null {
  const opponentMoveId = positiveInt(params.get(PUNISH_RETURN_PARAM_OPP_MOVE));
  const lane = params.get(PUNISH_RETURN_PARAM_LANE);
  if (opponentMoveId == null || lane == null) return null;
  const registeredComboId = positiveInt(params.get(PUNISH_RETURN_PARAM_REGISTERED));
  if (lane === PUNISH_RETURN_LANE_MANUAL) {
    return { opponentMoveId, lane, registeredComboId };
  }
  const starterMoveId = positiveInt(params.get(PUNISH_RETURN_PARAM_STARTER_MOVE));
  if (starterMoveId == null || !PUNISH_LANES.has(lane)) return null;
  return { opponentMoveId, starterMoveId, lane, registeredComboId };
}

/** 目印のクエリを持つか(読んだ後に URL から消すかの判定)。 */
export function hasPunishReturnParams(params: URLSearchParams): boolean {
  return RETURN_TARGET_PARAMS.some((k) => params.has(k));
}

/** 目印のクエリを除いた複製を返す(self ・opp ・guard ・moves ほか目印でないクエリは残す)。 */
export function stripPunishReturnParams(params: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const k of RETURN_TARGET_PARAMS) next.delete(k);
  return next;
}
