/**
 * コンボのダメージ(combos.damage)の値域(M43-16・VAL-C19。両端を含む整数)。
 *
 * ★★バックエンド側の正本は internal/model/combo.go の MinComboDamage / MaxComboDamage である。
 * 本ファイルはその写しであり、サーバ(VAL-C19)・CSV の取り込み(csvcore.DamageRange)も同じ値を使う。
 * ⇒ 両者の一致は internal/model/combo_damage_sync_test.go が本ファイルを読んで突き合わせる
 *   (片側だけ値を変えると Go のテストが赤になる)。
 * ★上限を体力(9000〜11000)へ合わせない——体力を超える記録がありうる(開発者の決定 D-1236)。
 */

/** ダメージの下限。 */
export const MIN_COMBO_DAMAGE = 0;

/** ダメージの上限。 */
export const MAX_COMBO_DAMAGE = 99999;
