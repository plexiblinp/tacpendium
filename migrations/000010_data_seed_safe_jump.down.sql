-- 000010_data_seed_safe_jump.down.sql
-- M47-04(CHANGE-245 c): up が足した `safe_jump` キーを外す。
-- ★層 B(CC-BY-SA-4.0)。SF6 の事実であり GAME_TABLES へ書くため `_data_` を持つ。
-- ★up の前に NULL だったキャラは、外すと {} だけが残る ⇒ NULL へ戻す(up の前と同じ形)。
-- ★`states` は触らない。

UPDATE characters SET custom_states = json_remove(custom_states, '$.safe_jump')
  WHERE custom_states IS NOT NULL AND json_type(custom_states, '$.safe_jump') IS NOT NULL;
UPDATE characters SET custom_states = NULL WHERE custom_states = '{}';
