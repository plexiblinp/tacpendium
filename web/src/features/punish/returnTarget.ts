// 確定反撃サーチの戻り先(M43-14)。
//
// 成立ツリーの「このコンボを新規登録する」からエディタへ移り、保存 ・キャンセルで戻ったとき、
// 出発した相手技 ・始動技のノード(レーンまで一致)を開き直すための目印を、戻り先 URL のクエリに載せる。
//
// ★URL に載せる理由＝検索の条件(self ・opp ・guard)が既に URL に在り、エディタはその URL へ
//   戻すだけである。⇒ 離脱ガード(NavigationGuardProvider)の遷移を変えずに運べる
//   (state は保存後に `{fromSave:true}` へ置き換わる)。ブラウザストレージは使わない(§10.X)。
// ★目印は戻った画面が読んだら URL から消す(再読込 ・URL の共有で印が再び出ないため)。
import {
  PUNISH_LANE_DASH,
  PUNISH_LANE_GROUND,
  PUNISH_LANE_JUMP,
} from "@/constants/punish";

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

const PUNISH_LANES: ReadonlySet<string> = new Set([
  PUNISH_LANE_GROUND,
  PUNISH_LANE_DASH,
  PUNISH_LANE_JUMP,
]);

/** 戻ったときに開くノード(相手技 ・始動技 ・レーン)。 */
export interface PunishReturnNode {
  opponentMoveId: number;
  starterMoveId: number;
  lane: string;
}

/**
 * 戻り先の目印。registeredComboId があれば保存して戻った(その行へフォーカスと印)、
 * 無ければキャンセルで戻った(「このコンボを新規登録する」のボタンへフォーカス)。
 */
export interface PunishReturnTarget extends PunishReturnNode {
  registeredComboId: number | null;
}

function positiveInt(raw: string | null): number | null {
  if (raw == null || !/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

/**
 * 確定反撃サーチの戻り先 URL を組む。node を渡したとき(成立ツリーからの新規登録)だけ目印を載せる。
 * ★手動確認レーンの「登録して採用」は node を渡さない(戻り方は今のまま＝§9.4-2 (b))。
 */
export function buildPunishReturnUrl(
  self: number,
  opp: number,
  guardType: string,
  node?: PunishReturnNode,
): string {
  const params = new URLSearchParams({
    self: String(self),
    opp: String(opp),
    guard: guardType,
  });
  if (node) {
    params.set(PUNISH_RETURN_PARAM_OPP_MOVE, String(node.opponentMoveId));
    params.set(PUNISH_RETURN_PARAM_STARTER_MOVE, String(node.starterMoveId));
    params.set(PUNISH_RETURN_PARAM_LANE, node.lane);
  }
  return `/punish/search?${params.toString()}`;
}

/**
 * 保存したコンボの id を戻り先 URL に足す。目印(開くノード)を持たない URL はそのまま返す
 * ⇒ 手動確認レーン ・確定反撃サーチ以外の戻り先は変わらない。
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
 */
export function parsePunishReturnTarget(
  params: URLSearchParams,
): PunishReturnTarget | null {
  const opponentMoveId = positiveInt(params.get(PUNISH_RETURN_PARAM_OPP_MOVE));
  const starterMoveId = positiveInt(params.get(PUNISH_RETURN_PARAM_STARTER_MOVE));
  const lane = params.get(PUNISH_RETURN_PARAM_LANE);
  if (opponentMoveId == null || starterMoveId == null || lane == null) return null;
  if (!PUNISH_LANES.has(lane)) return null;
  return {
    opponentMoveId,
    starterMoveId,
    lane,
    registeredComboId: positiveInt(params.get(PUNISH_RETURN_PARAM_REGISTERED)),
  };
}

/** 目印のクエリを持つか(読んだ後に URL から消すかの判定)。 */
export function hasPunishReturnParams(params: URLSearchParams): boolean {
  return RETURN_TARGET_PARAMS.some((k) => params.has(k));
}

/** 目印のクエリを除いた複製を返す(self ・opp ・guard は残す)。 */
export function stripPunishReturnParams(params: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const k of RETURN_TARGET_PARAMS) next.delete(k);
  return next;
}
