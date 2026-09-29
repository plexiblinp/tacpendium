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
 *   internal/service/setplay の isApproachMove。画面は切り替えを送るだけで、本定数を参照しない)。
 *   BE internal/model/move.go の MoveCodeDashForward と 1:1 で同期するために置く。
 */
export const MOVE_CODE_DASH_FORWARD = "dash_forward";
