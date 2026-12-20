/**
 * 他プレイヤー比較の列挙(M67-01)。
 *
 * ★★バックエンド側の正本は internal/model/player_compare.go である。本ファイルはその写しであり、
 * 両者の一致(値と並び)は internal/model/player_compare_sync_test.go が本ファイルを読んで突き合わせる。
 * ★件数 ・字数の上限は constants/input-limits.ts(MAX_PLAYER_COMPARE_*)にある。
 */

/** Tier の値。並び(プロ → 1 つ上 → 同格 → 1 つ下)は表示の順でもある。 */
export const PLAYER_COMPARE_TIERS = ["pro", "above", "equal", "below"] as const;
export type PlayerCompareTier = (typeof PLAYER_COMPARE_TIERS)[number];

/** 既定 2 グループ(can＝この相手が自分よりできていること ／ cannot＝できていないこと)。 */
export const PLAYER_COMPARE_GROUP_KINDS = ["can", "cannot"] as const;
export type PlayerCompareGroupKind = (typeof PLAYER_COMPARE_GROUP_KINDS)[number];
