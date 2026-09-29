-- 000013_data_fix_air_throw_fastest_unreachable.up.sql
-- M47-05(CHANGE-254 g ・followup `M19-air-only-exclusion` の残り): seed の印の漏れを直す。
-- ★層 B(CC-BY-SA-4.0)。SF6 の事実であり GAME_TABLES へ書くため `_data_` を持つ。
-- ★スキーマ変更なし。★既存のマイグレ(000001〜000012)は書き換えない(SUPP-001 §5.5.4)。⇒ UPDATE で直す。
--
-- ジュリ ・舞の空投げ(air_throw)の fastest_unreachable を 1 にする。
--   開発者が確かめた事実(M47-05 の Plan ・指示書 §9.4-3)＝「最速で出しても、起き上がり中の地上の相手に当たらない」。
--   ⇒ 自動で選ぶ当てる技の候補から外れる(種別「投げ」を ON にしたときに候補へ入っていた＝M47-RESEARCH-01 E-1)。
--   ★繋ぎ ・特定の技の明示指定はこの印を見ない(今のまま)。
--   ★character_data/juri.csv ・mai.csv の同じ 2 行も true にしてある(D-892＝両方を直す。
--     CSV と DB の一致は TestCSVAndDBAgreeOnFrameCostColumns が見る)。
--   ★fastest_unreachable は利用者が編集できない列(PATCH /api/moves/:id に無い)。⇒ 元の値は必ず 0 であり、
--     down は 0 へ戻せば忠実。本マイグレが down で戻せないものは無い。

UPDATE moves SET fastest_unreachable = 1
 WHERE character_id IN (SELECT id FROM characters WHERE code IN ('juri', 'mai'))
   AND code = 'air_throw';
