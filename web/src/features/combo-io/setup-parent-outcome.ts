// セットプレイ行の「親解決」の表示値(M48-03 #5・CHANGE-248 §2-a)。
//
// ★★プレビューの記号を、取込の本番(commit)の結果と一致させる。
//   本番の規則＝internal/service/comboio/import.go の Commit → commitOneCombo /
//   resolveSetupParent。同じ CSV のコンボ行に現れる親は、その行で「作成された」か「setups_only で既存の
//   重複相手へ解決された」ときだけ配下のセットプレイが取り込まれ、それ以外(選ばなかった ・重複で
//   スキップ ・作成に失敗 ・エラー行)は「親の行(local_id …)が取り込まれなかったためスキップ」になる
//   (★M57-01 F-01)。同じ CSV に現れない数値は既存コンボ ID とみなし、それ以外は「親コンボが
//   取込対象外/未作成のためスキップ」になる。
//   ⇒ 本関数はその規則を、画面が既に持っている材料(プレビューのコンボ行の localId・duplicate、
//     選択、重複時の動作)だけで写す。★重複の判定そのものはプレビューも本番も同じ
//     checkDuplicate(VAL-C02)であり、ここでは判定し直さない。
//   ★着手前はプレビューの parentResolvable(= 同じ CSV に親行が在るか / 数値 ID か)だけで
//     ○ / × を出しており、重複で飛ばされる親の配下にも ○ が出た(DES-005 §5.14 の既知の乖離)。
//
// 本番と一致させない(できない)もの: 親コンボの作成が検証エラーで失敗する場合(本番はその配下を
// 「親の行が取り込まれなかった」でスキップ)と、同じ CSV に現れない数値 ID が実在しない場合
// (本番は「失敗」)。どちらもプレビュー時点では分からない(着手前と同じ)。
import type { ComboPreviewRow, DupAction, SetupPreviewRow } from "./types";

export type SetupParentOutcome = "ok" | "dup_skip" | "missing";

/**
 * 表示の記号の i18n キー(開発者選択 2026-09-26＝○ ／ × ／ 重複で飛ばす)。
 * ★M51-02b: 語は locale の importCsv.parentOutcome.* に移した。画面は `t(KEYS[outcome])`。
 */
export const SETUP_PARENT_OUTCOME_LABEL_KEYS: Record<SetupParentOutcome, `importCsv.parentOutcome.${SetupParentOutcome}`> = {
  ok: "importCsv.parentOutcome.ok",
  dup_skip: "importCsv.parentOutcome.dup_skip",
  missing: "importCsv.parentOutcome.missing",
};

// Go の strconv.ParseInt(s, 10, 64) が通る形(符号付き 10 進)。
const NUMERIC_ID = /^[+-]?\d+$/;

/**
 * setupParentOutcome はセットプレイ行が本番で取り込まれるか(親を解決できるか)を返す。
 *
 * @param setup           セットプレイのプレビュー行
 * @param comboByLocalId  プレビューのコンボ行(localId で引く)。★エラー行も含めること
 *                        (M57-01 F-01。エラー行の localId は CSV の値＝サーバが返す)
 * @param selectedLocalIds 取込対象に選んだコンボ行の localId(commit へ送るものと同じ集合)
 * @param dupAction       重複時の動作
 */
export function setupParentOutcome(
  setup: Pick<SetupPreviewRow, "parentComboLocalId">,
  comboByLocalId: ReadonlyMap<string, Pick<ComboPreviewRow, "duplicate" | "isDraft">>,
  selectedLocalIds: ReadonlySet<string>,
  dupAction: DupAction,
): SetupParentOutcome {
  const local = setup.parentComboLocalId;
  const parent = selectedLocalIds.has(local) ? comboByLocalId.get(local) : undefined;
  // 本番: 選ばれた親行は、重複でなければ作成される / setups_only なら既存の重複相手へ解決される。
  //   仮登録は VAL-C02 の対象外(プレビューも duplicate を立てない)。
  if (parent && (!parent.duplicate || parent.isDraft || dupAction === "setups_only")) {
    return "ok";
  }
  // 本番: 同じバッチで解決できなければ、数値を既存コンボ ID とみなす(resolveSetupParent)。
  // ★M57-01 F-01: ただし同じ CSV のコンボ行(エラー行 ・未選択行を含む)に現れる値は除く。
  //   本番はその行で作られたコンボにだけ付け、作られていなければスキップする。
  //   ★着手前は数値なら必ず ○ にしており、選ばなかった ・重複で飛ばす行の配下が
  //   同じ番号の無関係な既存コンボへ付くのに ○ が出ていた。
  if (NUMERIC_ID.test(local) && !comboByLocalId.has(local)) return "ok";
  // 本番: 選ばれた親行が重複で、skip のときはコンボごと飛ばされ、配下も飛ばされる。
  if (parent) return "dup_skip";
  // 本番: 同じ CSV に親行が無い / エラー行 / 選ばれていない。
  return "missing";
}
