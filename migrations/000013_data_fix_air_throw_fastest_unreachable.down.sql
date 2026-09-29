-- 000013_data_fix_air_throw_fastest_unreachable.down.sql
-- M47-05(CHANGE-254 g): up が変えた値だけを元へ戻す。
-- ★層 B(CC-BY-SA-4.0)。SF6 の事実であり GAME_TABLES へ書くため `_data_` を持つ。
-- ★fastest_unreachable は利用者が編集できない列のため、元の値は必ず 0 である(⇒ 忠実に戻る)。

UPDATE moves SET fastest_unreachable = 0
 WHERE character_id IN (SELECT id FROM characters WHERE code IN ('juri', 'mai'))
   AND code = 'air_throw';
