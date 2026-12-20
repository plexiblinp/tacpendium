// 技 code のうち、実装が名指しで参照するもの。
// バックエンド internal/model/move.go の対応する const ブロックと 1:1 で同期する
// (CLAUDE.md §4。新規値追加時は両側を同時更新すること)。
//
// ★共通技タブが並べる 13 code は本ファイルに置かない —— あちらは「並び順そのもの」であり、
//   features/combo/moveSurfacing.ts の COMMON_MOVE_CODES が正本である(M30-01 / CHANGE-170 §2.2)。
//   ここに置くのは「1 件を名指しする」ための定数だけである。

/**
 * ドライブリバーサル(M31-04 / SM-098、マイグレ 000109)。
 *
 * ★category は system で、全キャラに 1 行ずつ在る。
 * ★確定反撃の走査には「相手技」として出る(ブロックタブのみ。ジャストパリィタブからは
 *   BE 側 justParryExcludedCodes が外す)。
 * ★入力面には出さない —— 防御リバーサルでありコンボ部品ではない(DES-002 §4)。
 *   除外の実体は features/combo/moveSurfacing.ts の INPUT_EXCLUDED_MOVE_CODES。
 */
export const MOVE_CODE_DRIVE_REVERSAL = "drive_reversal";

/**
 * ドライブインパクト(全キャラに 1 行ずつ在る。category も drive_impact)。
 *
 * ★M43-17(2026-12-17 の調整): 確定反撃の走査のジャストパリィタブから外す(BE 側 justParryExcludedCodes)。
 *   ブロックタブには今までどおり出る。BE internal/model/move.go の MoveCodeDriveImpact と 1:1 で同期するために置く。
 * ★web からはまだ名指しで参照していない(2026-12-19)。共通技タブの 13 code の 1 つだが、上の冒頭の注記の
 *   例外として置いた——理由は列挙定数の同期の規約(AGENTS.md §4 ・scripts/check-enum-sync.sh)が
 *   BE の model 定数に FE 側の対応を求めるためである。並び順の正本は COMMON_MOVE_CODES のまま。
 */
export const MOVE_CODE_DRIVE_IMPACT = "drive_impact";

/**
 * 前ジャンプ(移動 system 技。全キャラに 1 行ずつ在る)。
 *
 * ★M47-04: 安全飛びの提案を採用するとき「繋ぎ ＞ 前ジャンプ ＞ 選んだ技」の前ジャンプとして
 *   名指しする(開発者の決定＝指示書 §9.4)。参照は features/setplay/safeJump.ts。
 * ★M47-05: BE の提案の絞り込み「接近を含む提案だけ」も接近の手として名指しする
 *   (判定は BE 側で行う。画面は切り替えを送るだけ)。
 */
export const MOVE_CODE_JUMP_FORWARD = "jump_forward";

/**
 * 前ステップ(移動 system 技。全キャラに 1 行ずつ在る)。
 *
 * ★M47-05: BE の提案の絞り込み「接近を含む提案だけ」の接近の手の 1 つ(判定は BE 側
 *   internal/service/setplay の isApproachMove。画面は切り替えを送るだけ)。
 *   BE internal/model/move.go の MoveCodeDashForward と 1:1 で同期するために置く。
 * ★M45-04: 共通技の並び(features/combo/moveSurfacing.ts の COMMON_MOVE_CODES)・
 *   論理ボタン → move_code の写像(VirtualController/useControllerInput.ts)・
 *   論理ボタンの union(VirtualController/controllerTypes.ts)が本定数を参照する
 *   (それまでは生の文字列が 3 ファイルに散っていた＝check-enum-sync.sh の散在)。
 */
export const MOVE_CODE_DASH_FORWARD = "dash_forward";

/**
 * 垂直ジャンプ(移動 system 技。全キャラに 1 行ずつ在る)。
 *
 * ★M43-13: 確定反撃サーチの jump レーンから新規登録するとき、垂直ジャンプの攻撃
 *   (code が neutral_jumping_ で始まる始動技)の前へ固定で置く移動(開発者の決定＝指示書 §9.4-2 (a))。
 *   参照は features/combo/lockedLead.ts。BE internal/model/move.go の MoveCodeJumpNeutral と 1:1。
 */
export const MOVE_CODE_JUMP_NEUTRAL = "jump_neutral";
