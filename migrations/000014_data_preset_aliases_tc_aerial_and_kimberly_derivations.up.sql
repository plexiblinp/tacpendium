-- 000014_data_preset_aliases_tc_aerial_and_kimberly_derivations.up.sql
-- M43-05(CHANGE-257): 組み込みプリセット numeric / srk の表記を、ターゲットコンボ(`5MP~5HP(TC)` ／ `st.MP~st.HP (TC)`)と
-- 空中の技の接頭辞(`j.` ・`nj.` ・`hj.`)の規則で書き換える。あわせてキンバリーの疾駆け派生 8 技の親を move_derivations へ足す。
-- 本ファイルは internal/seedgen の GenerateAliasRewrite / KimberlySprintDerivationsSQL が character_data/*.csv から生成した成果物(手編集しない)。
--   再生成: TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestM4305_MigrationIsGenerated
--   ★適用済みになった後は再生成しない(CSV を直すと生成器の出力が変わるため。character_data/seed-progress.md)。
-- ★組み込みの行は元の値を条件に書き換える。カスタムプリセットは、値が旧い組み込みの値と一致する行
--   (＝書き換えていない複製)だけを書き換え、新しい行は足さない(D-1050)。
-- ★recipe_cache は書き換えない(D-615)。表示は設定の「キャッシュ再構築」で新しい表記になる。

-- ===== preset numeric =====
-- 000014_data_preset_aliases_tc_aerial_and_kimberly_derivations.up.sql の numeric の塊(cmd/seedgen ではなく生成器のテストが生成する。手編集しない)。

-- ===== aki (書き換え 2 ・追加 1 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '5LP~5LP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hun_dun');
UPDATE preset_aliases SET alias_text = '5HP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'qiong_qi');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'gong_fu'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- aki: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '5LP~5LP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hun_dun')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5LP(TC)');
UPDATE preset_aliases SET alias_text = '5HP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'qiong_qi')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5HP~5HP(TC)');

-- ===== akuma (書き換え 7 ・追加 7 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_zanku_kyaku');
UPDATE preset_aliases SET alias_text = '5MK~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bone_crusher_axe_kick');
UPDATE preset_aliases SET alias_text = 'j.236P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '236P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'demon_gou_zanku');
UPDATE preset_aliases SET alias_text = '6HP~6HP~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HP>6HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination');
UPDATE preset_aliases SET alias_text = '6HP~6HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HP>6HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination_2hits');
UPDATE preset_aliases SET alias_text = 'j.236236K (SA1)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '236236K (SA1)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa1_tenma_gozanku');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'viscera_piercer');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_zanku_kyaku_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, '214K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'demon_gou_rasen'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2MK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tenmaku_blade_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.236HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_heavy'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.236LP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_light'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.236MP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_medium'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.236P+P'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- akuma: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_zanku_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214K');
UPDATE preset_aliases SET alias_text = '5MK~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bone_crusher_axe_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MK~5HK(TC)');
UPDATE preset_aliases SET alias_text = 'j.236P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '236P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'demon_gou_zanku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.236P');
UPDATE preset_aliases SET alias_text = '6HP~6HP~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HP>6HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP~6HP~5HK(TC)');
UPDATE preset_aliases SET alias_text = '6HP~6HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HP>6HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP~6HP(TC)');
UPDATE preset_aliases SET alias_text = 'j.236236K (SA1)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '236236K (SA1)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa1_tenma_gozanku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.236236K (SA1)');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'viscera_piercer')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MP(TC)');

-- ===== alex (書き換え 2 ・追加 1 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '5MP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'palm_strikes');
UPDATE preset_aliases SET alias_text = '2LK~2HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2LK>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'twisted_drop');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_cross_chop'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- alex: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '5MP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'palm_strikes')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '2LK~2HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2LK>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'twisted_drop')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2LK~2HK(TC)');

-- ===== blanka (書き換え 1 ・追加 4 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'nj.HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.[4]6HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_heavy'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.[4]6LP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_light'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.[4]6MP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_medium'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.[4]6P+P'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- blanka: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'nj.HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'nj.HP');

-- ===== c_viper (書き換え 6 ・追加 10 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'hj.HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_heavy_punch');
UPDATE preset_aliases SET alias_text = 'hj.LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_kick');
UPDATE preset_aliases SET alias_text = 'hj.LP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_punch');
UPDATE preset_aliases SET alias_text = 'hj.MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_kick');
UPDATE preset_aliases SET alias_text = 'hj.MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_punch');
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.236HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_heavy'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.236LK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_light'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.236MK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_medium'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.236K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'hj.236HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_heavy_aerial_burning_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'hj.236LK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_light_aerial_burning_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'hj.236MK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_medium_aerial_burning_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'hj.236K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_od_aerial_burning_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'hj.HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_heavy_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'hj.nj.HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_neutral_heavy_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- c_viper: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'hj.HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_heavy_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'hj.HP');
UPDATE preset_aliases SET alias_text = 'hj.LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'hj.LK');
UPDATE preset_aliases SET alias_text = 'hj.LP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'hj.LP');
UPDATE preset_aliases SET alias_text = 'hj.MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'hj.MK');
UPDATE preset_aliases SET alias_text = 'hj.MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'hj.MP');
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'nj.HK');

-- ===== cammy (書き換え 6 ・追加 1 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.214HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_heavy');
UPDATE preset_aliases SET alias_text = 'j.214LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_light');
UPDATE preset_aliases SET alias_text = 'j.214MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_medium');
UPDATE preset_aliases SET alias_text = 'j.214K+K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_od');
UPDATE preset_aliases SET alias_text = '4MP~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'lift_combination');
UPDATE preset_aliases SET alias_text = '5HP~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'swing_combination');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214214P (SA2)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_aerial_killer_bee_spin'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- cammy: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.214HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_heavy')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214HK');
UPDATE preset_aliases SET alias_text = 'j.214LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_light')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214LK');
UPDATE preset_aliases SET alias_text = 'j.214MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_medium')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214MK');
UPDATE preset_aliases SET alias_text = 'j.214K+K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_od')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214K+K');
UPDATE preset_aliases SET alias_text = '4MP~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'lift_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MP~5HK(TC)');
UPDATE preset_aliases SET alias_text = '5HP~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'swing_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5HP~5HK(TC)');

-- ===== chun_li (書き換え 2 ・追加 6 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');
UPDATE preset_aliases SET alias_text = 'j.HP~j.HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_eagle_punches');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.236HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_heavy'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.236LK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_light'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.236MK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_medium'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.236K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.236236P (SA1)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa1_aerial_kikosho'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tenku_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- chun_li: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'nj.HK');
UPDATE preset_aliases SET alias_text = 'j.HP~j.HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_eagle_punches')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.HP~j.HP(TC)');

-- ===== dee_jay (書き換え 7 ・追加 2 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '5MP~5HP~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special');
UPDATE preset_aliases SET alias_text = '5MP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special_2hits');
UPDATE preset_aliases SET alias_text = '5MP~5MP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_2hits');
UPDATE preset_aliases SET alias_text = '5MP~5MP~4HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MP>4HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_feint');
UPDATE preset_aliases SET alias_text = '5LP~5MK~5MK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo');
UPDATE preset_aliases SET alias_text = '5LP~5MK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo_2hits');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2LK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'knee_shot'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.MP~j.HP(TC)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'party_in_the_air'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- dee_jay: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '5MP~5HP~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5HP~5HK(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5MP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MP(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5MP~4HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MP>4HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_feint')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MP~4HP(TC)');
UPDATE preset_aliases SET alias_text = '5LP~5MK~5MK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5MK~5MK(TC)');
UPDATE preset_aliases SET alias_text = '5LP~5MK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5MK(TC)');

-- ===== dhalsim (書き換え 0 ・追加 13 ・削除 0) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_yoga_float'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.6P+P+P'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_yoga_teleport'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2LK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drill_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'heavy_drill_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.4K+K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'k_aerial_yoga_teleport_backward'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.6K+K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'k_aerial_yoga_teleport_forward'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2MK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'medium_drill_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.4P+P+P'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'p_aerial_yoga_teleport_backward'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.63214HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_heavy'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.63214LP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_light'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.63214MP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_medium'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.63214P+P'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2LP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_mummy'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);

-- ===== e_honda (書き換え 4 ・追加 2 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '5LP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_slaps');
UPDATE preset_aliases SET alias_text = 'nj.HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch');
UPDATE preset_aliases SET alias_text = '5MP~3HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>3HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume');
UPDATE preset_aliases SET alias_text = '5MP~3HK~2HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>3HK>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume_sumo_spirit');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2MK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_sumo_press'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'DR > j.2MK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'rush_flying_sumo_press'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- e_honda: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '5LP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_slaps')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5MP(TC)');
UPDATE preset_aliases SET alias_text = 'nj.HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'nj.HP');
UPDATE preset_aliases SET alias_text = '5MP~3HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>3HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~3HK(TC)');
UPDATE preset_aliases SET alias_text = '5MP~3HK~2HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>3HK>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume_sumo_spirit')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~3HK~2HK(TC)');

-- ===== ed (書き換え 6 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '5MP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'body_blow_combination');
UPDATE preset_aliases SET alias_text = '5LK~5LK~5LK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LK>LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination');
UPDATE preset_aliases SET alias_text = '5LK~5LK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination_2hits');
UPDATE preset_aliases SET alias_text = '5MK~5MK~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MK>MK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination');
UPDATE preset_aliases SET alias_text = '5MK~5MK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination_2hits');
UPDATE preset_aliases SET alias_text = '2HK~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2HK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'low_smash_combination');
-- ed: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '5MP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'body_blow_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '5LK~5LK~5LK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LK>LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LK~5LK~5LK(TC)');
UPDATE preset_aliases SET alias_text = '5LK~5LK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LK~5LK(TC)');
UPDATE preset_aliases SET alias_text = '5MK~5MK~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MK>MK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MK~5MK~5HP(TC)');
UPDATE preset_aliases SET alias_text = '5MK~5MK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MK~5MK(TC)');
UPDATE preset_aliases SET alias_text = '2HK~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2HK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'low_smash_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HK~5HP(TC)');

-- ===== elena (書き換え 9 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '2MK~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fluttering_lark');
UPDATE preset_aliases SET alias_text = '6MK~5MK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'handstand_whip');
UPDATE preset_aliases SET alias_text = '5MK~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hind_kick');
UPDATE preset_aliases SET alias_text = 'j.MP~j.HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'raptor_range');
UPDATE preset_aliases SET alias_text = 'j.LP~j.MK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_raid');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'starling_beak');
UPDATE preset_aliases SET alias_text = '6HP~5HP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HP>HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap');
UPDATE preset_aliases SET alias_text = '6HP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap_2hits');
UPDATE preset_aliases SET alias_text = '5HP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'turning_tail');
-- elena: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '2MK~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fluttering_lark')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK~5HK(TC)');
UPDATE preset_aliases SET alias_text = '6MK~5MK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'handstand_whip')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MK~5MK(TC)');
UPDATE preset_aliases SET alias_text = '5MK~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hind_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MK~5HK(TC)');
UPDATE preset_aliases SET alias_text = 'j.MP~j.HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'raptor_range')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.MP~j.HP(TC)');
UPDATE preset_aliases SET alias_text = 'j.LP~j.MK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_raid')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.LP~j.MK(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'starling_beak')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MP(TC)');
UPDATE preset_aliases SET alias_text = '6HP~5HP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HP>HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP~5HP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '6HP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '5HP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'turning_tail')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5HP~5HP(TC)');

-- ===== guile (書き換え 4 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '2MP~2MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MP>2MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_shot');
UPDATE preset_aliases SET alias_text = '2MK~6MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MK>6MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drake_fang');
UPDATE preset_aliases SET alias_text = '2HK~3HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2HK>3HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_cutter');
UPDATE preset_aliases SET alias_text = '5MP~4HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>4HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'recoil_cannon');
-- guile: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '2MP~2MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MP>2MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_shot')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MP~2MP(TC)');
UPDATE preset_aliases SET alias_text = '2MK~6MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MK>6MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drake_fang')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK~6MP(TC)');
UPDATE preset_aliases SET alias_text = '2HK~3HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2HK>3HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_cutter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HK~3HK(TC)');
UPDATE preset_aliases SET alias_text = '5MP~4HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>4HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'recoil_cannon')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~4HP(TC)');

-- ===== ingrid (書き換え 4 ・追加 4 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '4MK~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4MK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'glowing_touch');
UPDATE preset_aliases SET alias_text = '4HP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_uppercut');
UPDATE preset_aliases SET alias_text = '5MP~5MK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'pretty_heel_kick');
UPDATE preset_aliases SET alias_text = '5HK~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'satelite_leap');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214LP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_light_neutral'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214MP|214HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_lv1_neutral'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214P+P'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_lv1_neutral_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_lv2_neutral'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- ingrid: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '4MK~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4MK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'glowing_touch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MK~5HP(TC)');
UPDATE preset_aliases SET alias_text = '4HP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_uppercut')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5MK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'pretty_heel_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MK(TC)');
UPDATE preset_aliases SET alias_text = '5HK~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'satelite_leap')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5HK~5HK(TC)');

-- ===== jamie (書き換え 14 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '5LP~5LK~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>LK>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes');
UPDATE preset_aliases SET alias_text = '5LP~5LK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes_2hits');
UPDATE preset_aliases SET alias_text = '4HP~5HP~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4HP>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_3_intoxicated_assault');
UPDATE preset_aliases SET alias_text = '6HK~4HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HK>4HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_2_retreat');
UPDATE preset_aliases SET alias_text = '6HK~4HK~5P(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HK>4HK>P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_3_immediate');
UPDATE preset_aliases SET alias_text = '6MK~5MK~5P(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6MK>MK>P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick');
UPDATE preset_aliases SET alias_text = '6MK~5MK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick_2hits');
UPDATE preset_aliases SET alias_text = '4HP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'intoxicated_assault_1hit');
UPDATE preset_aliases SET alias_text = 'j.214HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_heavy');
UPDATE preset_aliases SET alias_text = 'j.214LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_light');
UPDATE preset_aliases SET alias_text = 'j.214MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_medium');
UPDATE preset_aliases SET alias_text = 'j.214K+K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_od');
UPDATE preset_aliases SET alias_text = '2HK~5HK~5P(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2HK>HK>P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway');
UPDATE preset_aliases SET alias_text = '2HK~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway_2hits');
-- jamie: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '5LP~5LK~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>LK>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5LK~5MP(TC)');
UPDATE preset_aliases SET alias_text = '5LP~5LK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5LK(TC)');
UPDATE preset_aliases SET alias_text = '4HP~5HP~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4HP>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_3_intoxicated_assault')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HP~5HP~5HK(TC)');
UPDATE preset_aliases SET alias_text = '6HK~4HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HK>4HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_2_retreat')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HK~4HK(TC)');
UPDATE preset_aliases SET alias_text = '6HK~4HK~5P(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HK>4HK>P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_3_immediate')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HK~4HK~5P(TC)');
UPDATE preset_aliases SET alias_text = '6MK~5MK~5P(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6MK>MK>P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MK~5MK~5P(TC)');
UPDATE preset_aliases SET alias_text = '6MK~5MK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MK~5MK(TC)');
UPDATE preset_aliases SET alias_text = '4HP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'intoxicated_assault_1hit')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HP~5HP(TC)');
UPDATE preset_aliases SET alias_text = 'j.214HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_heavy')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214HK');
UPDATE preset_aliases SET alias_text = 'j.214LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_light')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214LK');
UPDATE preset_aliases SET alias_text = 'j.214MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_medium')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214MK');
UPDATE preset_aliases SET alias_text = 'j.214K+K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_od')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214K+K');
UPDATE preset_aliases SET alias_text = '2HK~5HK~5P(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2HK>HK>P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HK~5HK~5P(TC)');
UPDATE preset_aliases SET alias_text = '2HK~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HK~5HK(TC)');

-- ===== jp (書き換え 4 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '4MP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'grom_strelka');
UPDATE preset_aliases SET alias_text = '5HK~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant');
UPDATE preset_aliases SET alias_text = '5HK~5HP~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HK>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_low');
UPDATE preset_aliases SET alias_text = '5HK~5HP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HK>HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_mid');
-- jp: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '4MP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'grom_strelka')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MP~5MP(TC)');
UPDATE preset_aliases SET alias_text = '5HK~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5HK~5HP(TC)');
UPDATE preset_aliases SET alias_text = '5HK~5HP~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HK>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_low')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5HK~5HP~5HK(TC)');
UPDATE preset_aliases SET alias_text = '5HK~5HP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HK>HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_mid')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5HK~5HP~5HP(TC)');

-- ===== juri (書き換え 3 ・追加 1 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '5MP~4HP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>4HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'death_crest');
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shiku_sen');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shiku_sen_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- juri: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '5MP~4HP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>4HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'death_crest')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~4HP~5HP(TC)');
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'nj.HK');
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shiku_sen')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214K');

-- ===== ken (書き換え 5 ・追加 3 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku');
UPDATE preset_aliases SET alias_text = '5MP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'chin_buster');
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');
UPDATE preset_aliases SET alias_text = '5MK~5MK~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MK>MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks');
UPDATE preset_aliases SET alias_text = '5MK~5MK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks_2hits');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'forward_step_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, '214K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'quick_dash_tatsumaki_senpu_kyaku'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- ken: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214K');
UPDATE preset_aliases SET alias_text = '5MP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'chin_buster')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5HP(TC)');
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'nj.HK');
UPDATE preset_aliases SET alias_text = '5MK~5MK~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MK>MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MK~5MK~5HK(TC)');
UPDATE preset_aliases SET alias_text = '5MK~5MK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MK~5MK(TC)');

-- ===== kimberly (書き換え 8 ・追加 3 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_bushin_senpukyaku');
UPDATE preset_aliases SET alias_text = '5LP~5MP~2HP~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>MP>2HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain');
UPDATE preset_aliases SET alias_text = '5LP~5MP~2HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>MP>2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_3hits');
UPDATE preset_aliases SET alias_text = '5LP~5MP~2HP~2HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>MP>2HP>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_throw');
UPDATE preset_aliases SET alias_text = '5LP~5MP~5HP~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>MP>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes');
UPDATE preset_aliases SET alias_text = '5LP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_2hits');
UPDATE preset_aliases SET alias_text = '5LP~5MP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_3hits');
UPDATE preset_aliases SET alias_text = '5MP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_tiger_fangs');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_bushin_senpukyaku_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2MP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'elbow_drop'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214214P (SA2)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_soaring_bushin_scramble'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- kimberly: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_bushin_senpukyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214K');
UPDATE preset_aliases SET alias_text = '5LP~5MP~2HP~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>MP>2HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5MP~2HP~5HK(TC)');
UPDATE preset_aliases SET alias_text = '5LP~5MP~2HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>MP>2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_3hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5MP~2HP(TC)');
UPDATE preset_aliases SET alias_text = '5LP~5MP~2HP~2HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>MP>2HP>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_throw')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5MP~2HP~2HK(TC)');
UPDATE preset_aliases SET alias_text = '5LP~5MP~5HP~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>MP>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5MP~5HP~5HK(TC)');
UPDATE preset_aliases SET alias_text = '5LP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5MP(TC)');
UPDATE preset_aliases SET alias_text = '5LP~5MP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_3hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5MP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_tiger_fangs')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5HP(TC)');

-- ===== lily (書き換え 5 ・追加 2 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.P+P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive');
UPDATE preset_aliases SET alias_text = 'j.P+P+P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'P+P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive_od');
UPDATE preset_aliases SET alias_text = '6HP~5HP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HP>HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm');
UPDATE preset_aliases SET alias_text = '6HP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm_2hits');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_arrow');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'great_spin'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.236236K (SA2)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_soaring_thunderbird'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- lily: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.P+P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.P+P');
UPDATE preset_aliases SET alias_text = 'j.P+P+P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'P+P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive_od')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.P+P+P');
UPDATE preset_aliases SET alias_text = '6HP~5HP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HP>HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP~5HP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '6HP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_arrow')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MP(TC)');

-- ===== luke (書き換え 9 ・追加 1 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.214P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle');
UPDATE preset_aliases SET alias_text = 'j.214P(hold)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214P(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle_holding');
UPDATE preset_aliases SET alias_text = '6HP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_impact');
UPDATE preset_aliases SET alias_text = '2MK~2HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MK>2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'nose_breaker');
UPDATE preset_aliases SET alias_text = '5MP~5MP~5MP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MP>MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_2hits');
UPDATE preset_aliases SET alias_text = '5MP~5MP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_3hits');
UPDATE preset_aliases SET alias_text = '5LP~5MP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact');
UPDATE preset_aliases SET alias_text = '5LP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact_2hits');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214P+P'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- luke: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.214P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '214P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214P');
UPDATE preset_aliases SET alias_text = 'j.214P(hold)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '214P(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle_holding')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214P(hold)');
UPDATE preset_aliases SET alias_text = '6HP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_impact')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '2MK~2HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MK>2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'nose_breaker')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK~2HP(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5MP~5MP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MP>MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MP~5MP~5MP(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MP(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5MP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_3hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MP~5MP(TC)');
UPDATE preset_aliases SET alias_text = '5LP~5MP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5MP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '5LP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5MP(TC)');

-- ===== m_bison (書き換え 3 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hell_attack');
UPDATE preset_aliases SET alias_text = '5MP~6HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>6HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_hammer');
UPDATE preset_aliases SET alias_text = '5MP~2HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_spear');
-- m_bison: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hell_attack')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MP(TC)');
UPDATE preset_aliases SET alias_text = '5MP~6HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>6HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_hammer')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~6HP(TC)');
UPDATE preset_aliases SET alias_text = '5MP~2HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_spear')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~2HK(TC)');

-- ===== mai (書き換え 3 ・追加 1 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '5LK~5LK~5LK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LK>LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku');
UPDATE preset_aliases SET alias_text = '5LK~5LK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku_2hits');
UPDATE preset_aliases SET alias_text = '4HK~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hoshi_kujaku');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.236236K (SA2)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_air_chou_hissatsu_shinobi_bachi'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- mai: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '5LK~5LK~5LK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LK>LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LK~5LK~5LK(TC)');
UPDATE preset_aliases SET alias_text = '5LK~5LK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LK~5LK(TC)');
UPDATE preset_aliases SET alias_text = '4HK~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hoshi_kujaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HK~5HK(TC)');

-- ===== manon (書き換え 4 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '5MP~5MK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'a_terre');
UPDATE preset_aliases SET alias_text = '2HP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'allonge');
UPDATE preset_aliases SET alias_text = '4MK~5MK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'en_haut');
UPDATE preset_aliases SET alias_text = '5HP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'temps_lie');
-- manon: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '5MP~5MK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'a_terre')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MK(TC)');
UPDATE preset_aliases SET alias_text = '2HP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'allonge')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '4MK~5MK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'en_haut')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MK~5MK(TC)');
UPDATE preset_aliases SET alias_text = '5HP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'temps_lie')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5HP~5HP(TC)');

-- ===== marisa (書き換え 7 ・追加 4 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '6HK~6HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HK>6HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'falx_crusher');
UPDATE preset_aliases SET alias_text = '5HP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'heavy_two_hitter');
UPDATE preset_aliases SET alias_text = '5LP~5LP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'light_two_hitter');
UPDATE preset_aliases SET alias_text = '3HP~3HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '3HP>3HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'malleus_breaker');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'medium_two_hitter');
UPDATE preset_aliases SET alias_text = '6MP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_swipe');
UPDATE preset_aliases SET alias_text = '6MP~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_thrust');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'caelum_arc'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2HP(hold)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'caelum_arc_holding'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.HK(hold)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_kick_holding'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.HP(hold)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_punch_holding'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- marisa: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '6HK~6HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HK>6HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'falx_crusher')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HK~6HK(TC)');
UPDATE preset_aliases SET alias_text = '5HP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'heavy_two_hitter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5HP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '5LP~5LP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'light_two_hitter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5LP(TC)');
UPDATE preset_aliases SET alias_text = '3HP~3HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '3HP>3HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'malleus_breaker')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '3HP~3HP(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'medium_two_hitter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MP(TC)');
UPDATE preset_aliases SET alias_text = '6MP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_swipe')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '6MP~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_thrust')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MP~5HK(TC)');

-- ===== rashid (書き換え 2 ・追加 5 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.8HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '8HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_shot');
UPDATE preset_aliases SET alias_text = '5MP~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'rising_kick');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_heavy'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214LK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_light'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214MK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_medium'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'blitz_strike'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- rashid: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.8HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '8HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_shot')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.8HK');
UPDATE preset_aliases SET alias_text = '5MP~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'rising_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5HK(TC)');

-- ===== ryu (書き換え 4 ・追加 1 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku');
UPDATE preset_aliases SET alias_text = '5MP~5LK~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>LK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike');
UPDATE preset_aliases SET alias_text = '5MP~5LK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike_2hits');
UPDATE preset_aliases SET alias_text = '5HP~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_double_strike');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.214K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- ryu: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214K');
UPDATE preset_aliases SET alias_text = '5MP~5LK~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>LK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5LK~5HK(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5LK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5LK(TC)');
UPDATE preset_aliases SET alias_text = '5HP~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_double_strike')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5HP~5HK(TC)');

-- ===== sagat (書き換え 4 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '5MK~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'middle_step_kick');
UPDATE preset_aliases SET alias_text = '2MP~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_rise');
UPDATE preset_aliases SET alias_text = '2MP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_slash');
UPDATE preset_aliases SET alias_text = '5HP~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_sting');
-- sagat: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '5MK~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'middle_step_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MK~5HK(TC)');
UPDATE preset_aliases SET alias_text = '2MP~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_rise')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MP~5HK(TC)');
UPDATE preset_aliases SET alias_text = '2MP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_slash')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '5HP~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_sting')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5HP~5HK(TC)');

-- ===== terry (書き換え 7 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '2MK~2HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MK>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fire_kick');
UPDATE preset_aliases SET alias_text = '5MP~5MK~5MK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_knee');
UPDATE preset_aliases SET alias_text = '5MP~5MK~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MK>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_lariat');
UPDATE preset_aliases SET alias_text = '5MP~5MK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'passing_sway');
UPDATE preset_aliases SET alias_text = '5MP~5HP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_drive');
UPDATE preset_aliases SET alias_text = '5MP~5HK~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_dunk');
UPDATE preset_aliases SET alias_text = '5MP~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_shoot');
-- terry: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '2MK~2HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MK>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fire_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK~2HK(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5MK~5MK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_knee')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MK~5MK(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5MK~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MK>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_lariat')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MK~5MP(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5MK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'passing_sway')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MK(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5HP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_drive')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5HP(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5HK~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_dunk')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5HK~5HK(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_shoot')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5HK(TC)');

-- ===== yasmine (書き換え 5 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '5LP~5LP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'LP>LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kidlat_na_hiwa');
UPDATE preset_aliases SET alias_text = '2MK~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kumbinasyong_pampabagsak');
UPDATE preset_aliases SET alias_text = '5MK~5MK~5HK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MK>MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa');
UPDATE preset_aliases SET alias_text = '5MK~5MK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa_2hits');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tatlong_hiwa');
-- yasmine: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '5LP~5LP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'LP>LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kidlat_na_hiwa')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5LP~5LP(TC)');
UPDATE preset_aliases SET alias_text = '2MK~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kumbinasyong_pampabagsak')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK~5HK(TC)');
UPDATE preset_aliases SET alias_text = '5MK~5MK~5HK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MK>MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MK~5MK~5HK(TC)');
UPDATE preset_aliases SET alias_text = '5MK~5MK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MK~5MK(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tatlong_hiwa')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MP(TC)');

-- ===== zangief (書き換え 6 ・追加 1 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.8HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '8HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_headbutt');
UPDATE preset_aliases SET alias_text = 'j.HK(hold)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HK(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_kick_holding');
UPDATE preset_aliases SET alias_text = '5MP~5MP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops_2hits');
UPDATE preset_aliases SET alias_text = '22MK~5MK~5MK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '22MK>MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps');
UPDATE preset_aliases SET alias_text = '22MK~5MK(TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '22MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps_2hits');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, 'j.2HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_body_press'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id);
-- zangief: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.8HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '8HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_headbutt')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.8HP');
UPDATE preset_aliases SET alias_text = 'j.HK(hold)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'HK(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_kick_holding')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.HK(hold)');
UPDATE preset_aliases SET alias_text = '5MP~5MP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MP~5MP(TC)');
UPDATE preset_aliases SET alias_text = '5MP~5MP(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '5MP~5MP(TC)');
UPDATE preset_aliases SET alias_text = '22MK~5MK~5MK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '22MK>MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '22MK~5MK~5MK(TC)');
UPDATE preset_aliases SET alias_text = '22MK~5MK(TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '22MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '22MK~5MK(TC)');

-- ===== preset srk =====
-- 000014_data_preset_aliases_tc_aerial_and_kimberly_derivations.up.sql の srk の塊(cmd/seedgen ではなく生成器のテストが生成する。手編集しない)。

-- ===== aki (書き換え 3 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'gong_fu');
UPDATE preset_aliases SET alias_text = 'st.LP~st.LP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hun_dun');
UPDATE preset_aliases SET alias_text = 'st.HP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'qiong_qi');
-- aki: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'gong_fu')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.2HP');
UPDATE preset_aliases SET alias_text = 'st.LP~st.LP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hun_dun')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.LP (TC)');
UPDATE preset_aliases SET alias_text = 'st.HP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'qiong_qi')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.HP~st.HP (TC)');

-- ===== akuma (書き換え 8 ・追加 6 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_zanku_kyaku');
UPDATE preset_aliases SET alias_text = 'st.MK~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bone_crusher_axe_kick');
UPDATE preset_aliases SET alias_text = 'j.236P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '236P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'demon_gou_zanku');
UPDATE preset_aliases SET alias_text = '6HP~6HP~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HP>6HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination');
UPDATE preset_aliases SET alias_text = '6HP~6HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HP>6HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination_2hits');
UPDATE preset_aliases SET alias_text = 'j.236236K (SA1)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '236236K (SA1)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa1_tenma_gozanku');
UPDATE preset_aliases SET alias_text = 'j.2MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tenmaku_blade_kick');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'viscera_piercer');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_zanku_kyaku_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, '214K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'demon_gou_rasen'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.236HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_heavy'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.236LP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_light'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.236MP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_medium'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.236P+P'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- akuma: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_zanku_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214K');
UPDATE preset_aliases SET alias_text = 'st.MK~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bone_crusher_axe_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MK~st.HK (TC)');
UPDATE preset_aliases SET alias_text = 'j.236P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '236P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'demon_gou_zanku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.236P');
UPDATE preset_aliases SET alias_text = '6HP~6HP~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HP>6HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP~6HP~st.HK (TC)');
UPDATE preset_aliases SET alias_text = '6HP~6HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HP>6HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP~6HP (TC)');
UPDATE preset_aliases SET alias_text = 'j.236236K (SA1)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '236236K (SA1)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa1_tenma_gozanku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.236236K (SA1)');
UPDATE preset_aliases SET alias_text = 'j.2MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tenmaku_blade_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.2MK');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'viscera_piercer')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MP (TC)');

-- ===== alex (書き換え 3 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_cross_chop');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'palm_strikes');
UPDATE preset_aliases SET alias_text = 'cr.LK~cr.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2LK>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'twisted_drop');
-- alex: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_cross_chop')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.2HP');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'palm_strikes')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'cr.LK~cr.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2LK>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'twisted_drop')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'cr.LK~cr.HK (TC)');

-- ===== blanka (書き換え 1 ・追加 4 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'nj.HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.[4]6HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_heavy'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.[4]6LP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_light'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.[4]6MP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_medium'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.[4]6P+P'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- blanka: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'nj.HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'nj.HP');

-- ===== c_viper (書き換え 6 ・追加 10 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'hj.HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_heavy_punch');
UPDATE preset_aliases SET alias_text = 'hj.LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_kick');
UPDATE preset_aliases SET alias_text = 'hj.LP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_punch');
UPDATE preset_aliases SET alias_text = 'hj.MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_kick');
UPDATE preset_aliases SET alias_text = 'hj.MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_punch');
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.236HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_heavy'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.236LK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_light'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.236MK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_medium'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.236K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'hj.236HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_heavy_aerial_burning_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'hj.236LK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_light_aerial_burning_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'hj.236MK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_medium_aerial_burning_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'hj.236K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_od_aerial_burning_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'hj.HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_heavy_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'hj.nj.HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_neutral_heavy_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- c_viper: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'hj.HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_heavy_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'hj.HP');
UPDATE preset_aliases SET alias_text = 'hj.LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'hj.LK');
UPDATE preset_aliases SET alias_text = 'hj.LP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'hj.LP');
UPDATE preset_aliases SET alias_text = 'hj.MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'hj.MK');
UPDATE preset_aliases SET alias_text = 'hj.MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'hj.MP');
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'nj.HK');

-- ===== cammy (書き換え 6 ・追加 1 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.214HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_heavy');
UPDATE preset_aliases SET alias_text = 'j.214LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_light');
UPDATE preset_aliases SET alias_text = 'j.214MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_medium');
UPDATE preset_aliases SET alias_text = 'j.214K+K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_od');
UPDATE preset_aliases SET alias_text = '4MP~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'lift_combination');
UPDATE preset_aliases SET alias_text = 'st.HP~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'swing_combination');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214214P (SA2)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_aerial_killer_bee_spin'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- cammy: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.214HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_heavy')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214HK');
UPDATE preset_aliases SET alias_text = 'j.214LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_light')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214LK');
UPDATE preset_aliases SET alias_text = 'j.214MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_medium')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214MK');
UPDATE preset_aliases SET alias_text = 'j.214K+K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_od')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214K+K');
UPDATE preset_aliases SET alias_text = '4MP~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'lift_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MP~st.HK (TC)');
UPDATE preset_aliases SET alias_text = 'st.HP~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'swing_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.HP~st.HK (TC)');

-- ===== chun_li (書き換え 2 ・追加 6 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');
UPDATE preset_aliases SET alias_text = 'j.HP~j.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_eagle_punches');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.236HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_heavy'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.236LK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_light'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.236MK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_medium'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.236K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.236236P (SA1)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa1_aerial_kikosho'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tenku_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- chun_li: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'nj.HK');
UPDATE preset_aliases SET alias_text = 'j.HP~j.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_eagle_punches')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.HP~j.HP (TC)');

-- ===== dee_jay (書き換え 8 ・追加 1 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'st.MP~st.HP~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special_2hits');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_2hits');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP~4HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MP>4HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_feint');
UPDATE preset_aliases SET alias_text = 'j.2LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'knee_shot');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MK~st.MK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo_2hits');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.MP~j.HP (TC)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'party_in_the_air'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- dee_jay: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'st.MP~st.HP~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.HP~st.HK (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP~4HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MP>4HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_feint')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MP~4HP (TC)');
UPDATE preset_aliases SET alias_text = 'j.2LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'knee_shot')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.2LK');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MK~st.MK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.MK~st.MK (TC)');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.MK (TC)');

-- ===== dhalsim (書き換え 4 ・追加 9 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.2LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drill_kick');
UPDATE preset_aliases SET alias_text = 'j.2HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'heavy_drill_kick');
UPDATE preset_aliases SET alias_text = 'j.2MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'medium_drill_kick');
UPDATE preset_aliases SET alias_text = 'j.2LP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_mummy');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.2K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_yoga_float'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.6P+P+P'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_yoga_teleport'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.4K+K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'k_aerial_yoga_teleport_backward'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.6K+K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'k_aerial_yoga_teleport_forward'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.4P+P+P'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'p_aerial_yoga_teleport_backward'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.63214HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_heavy'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.63214LP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_light'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.63214MP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_medium'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.63214P+P'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- dhalsim: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.2LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drill_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.2LK');
UPDATE preset_aliases SET alias_text = 'j.2HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'heavy_drill_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.2HK');
UPDATE preset_aliases SET alias_text = 'j.2MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'medium_drill_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.2MK');
UPDATE preset_aliases SET alias_text = 'j.2LP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_mummy')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.2LP');

-- ===== e_honda (書き換え 6 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_slaps');
UPDATE preset_aliases SET alias_text = 'j.2MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_sumo_press');
UPDATE preset_aliases SET alias_text = 'nj.HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch');
UPDATE preset_aliases SET alias_text = 'DR > j.2MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'DR > 2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'rush_flying_sumo_press');
UPDATE preset_aliases SET alias_text = 'st.MP~3HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>3HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume');
UPDATE preset_aliases SET alias_text = 'st.MP~3HK~cr.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>3HK>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume_sumo_spirit');
-- e_honda: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_slaps')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.MP (TC)');
UPDATE preset_aliases SET alias_text = 'j.2MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_sumo_press')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.2MK');
UPDATE preset_aliases SET alias_text = 'nj.HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'nj.HP');
UPDATE preset_aliases SET alias_text = 'DR > j.2MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'DR > 2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'rush_flying_sumo_press')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'DR > j.2MK');
UPDATE preset_aliases SET alias_text = 'st.MP~3HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>3HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~3HK (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~3HK~cr.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>3HK>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume_sumo_spirit')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~3HK~cr.HK (TC)');

-- ===== ed (書き換え 6 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'st.MP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'body_blow_combination');
UPDATE preset_aliases SET alias_text = 'st.LK~st.LK~st.LK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LK>LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination');
UPDATE preset_aliases SET alias_text = 'st.LK~st.LK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination_2hits');
UPDATE preset_aliases SET alias_text = 'st.MK~st.MK~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MK>MK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination');
UPDATE preset_aliases SET alias_text = 'st.MK~st.MK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination_2hits');
UPDATE preset_aliases SET alias_text = 'cr.HK~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2HK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'low_smash_combination');
-- ed: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'st.MP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'body_blow_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.LK~st.LK~st.LK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LK>LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LK~st.LK~st.LK (TC)');
UPDATE preset_aliases SET alias_text = 'st.LK~st.LK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LK~st.LK (TC)');
UPDATE preset_aliases SET alias_text = 'st.MK~st.MK~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MK>MK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MK~st.MK~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MK~st.MK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MK~st.MK (TC)');
UPDATE preset_aliases SET alias_text = 'cr.HK~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2HK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'low_smash_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'cr.HK~st.HP (TC)');

-- ===== elena (書き換え 9 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'cr.MK~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fluttering_lark');
UPDATE preset_aliases SET alias_text = '6MK~st.MK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'handstand_whip');
UPDATE preset_aliases SET alias_text = 'st.MK~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hind_kick');
UPDATE preset_aliases SET alias_text = 'j.MP~j.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'raptor_range');
UPDATE preset_aliases SET alias_text = 'j.LP~j.MK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_raid');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'starling_beak');
UPDATE preset_aliases SET alias_text = '6HP~st.HP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HP>HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap');
UPDATE preset_aliases SET alias_text = '6HP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap_2hits');
UPDATE preset_aliases SET alias_text = 'st.HP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'turning_tail');
-- elena: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'cr.MK~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fluttering_lark')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'cr.MK~st.HK (TC)');
UPDATE preset_aliases SET alias_text = '6MK~st.MK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'handstand_whip')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MK~st.MK (TC)');
UPDATE preset_aliases SET alias_text = 'st.MK~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hind_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MK~st.HK (TC)');
UPDATE preset_aliases SET alias_text = 'j.MP~j.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'raptor_range')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.MP~j.HP (TC)');
UPDATE preset_aliases SET alias_text = 'j.LP~j.MK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_raid')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.LP~j.MK (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'starling_beak')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MP (TC)');
UPDATE preset_aliases SET alias_text = '6HP~st.HP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HP>HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP~st.HP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = '6HP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.HP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'turning_tail')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.HP~st.HP (TC)');

-- ===== guile (書き換え 4 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'cr.MP~cr.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2MP>2MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_shot');
UPDATE preset_aliases SET alias_text = 'cr.MK~6MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2MK>6MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drake_fang');
UPDATE preset_aliases SET alias_text = 'cr.HK~3HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2HK>3HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_cutter');
UPDATE preset_aliases SET alias_text = 'st.MP~4HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>4HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'recoil_cannon');
-- guile: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'cr.MP~cr.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2MP>2MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_shot')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'cr.MP~cr.MP (TC)');
UPDATE preset_aliases SET alias_text = 'cr.MK~6MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2MK>6MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drake_fang')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'cr.MK~6MP (TC)');
UPDATE preset_aliases SET alias_text = 'cr.HK~3HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2HK>3HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_cutter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'cr.HK~3HK (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~4HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>4HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'recoil_cannon')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~4HP (TC)');

-- ===== ingrid (書き換え 4 ・追加 4 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '4MK~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4MK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'glowing_touch');
UPDATE preset_aliases SET alias_text = '4HP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_uppercut');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'pretty_heel_kick');
UPDATE preset_aliases SET alias_text = 'st.HK~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'satelite_leap');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214LP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_light_neutral'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214MP|214HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_lv1_neutral'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214P+P'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_lv1_neutral_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214HP'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_lv2_neutral'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- ingrid: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '4MK~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4MK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'glowing_touch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MK~st.HP (TC)');
UPDATE preset_aliases SET alias_text = '4HP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_uppercut')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'pretty_heel_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MK (TC)');
UPDATE preset_aliases SET alias_text = 'st.HK~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'satelite_leap')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.HK~st.HK (TC)');

-- ===== jamie (書き換え 14 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'st.LP~st.LK~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>LK>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes');
UPDATE preset_aliases SET alias_text = 'st.LP~st.LK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes_2hits');
UPDATE preset_aliases SET alias_text = '4HP~st.HP~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4HP>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_3_intoxicated_assault');
UPDATE preset_aliases SET alias_text = '6HK~4HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HK>4HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_2_retreat');
UPDATE preset_aliases SET alias_text = '6HK~4HK~st.P (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HK>4HK>P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_3_immediate');
UPDATE preset_aliases SET alias_text = '6MK~st.MK~st.P (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6MK>MK>P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick');
UPDATE preset_aliases SET alias_text = '6MK~st.MK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick_2hits');
UPDATE preset_aliases SET alias_text = '4HP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'intoxicated_assault_1hit');
UPDATE preset_aliases SET alias_text = 'j.214HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_heavy');
UPDATE preset_aliases SET alias_text = 'j.214LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_light');
UPDATE preset_aliases SET alias_text = 'j.214MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_medium');
UPDATE preset_aliases SET alias_text = 'j.214K+K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_od');
UPDATE preset_aliases SET alias_text = 'cr.HK~st.HK~st.P (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2HK>HK>P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway');
UPDATE preset_aliases SET alias_text = 'cr.HK~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway_2hits');
-- jamie: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'st.LP~st.LK~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>LK>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.LK~st.MP (TC)');
UPDATE preset_aliases SET alias_text = 'st.LP~st.LK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.LK (TC)');
UPDATE preset_aliases SET alias_text = '4HP~st.HP~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4HP>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_3_intoxicated_assault')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HP~st.HP~st.HK (TC)');
UPDATE preset_aliases SET alias_text = '6HK~4HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HK>4HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_2_retreat')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HK~4HK (TC)');
UPDATE preset_aliases SET alias_text = '6HK~4HK~st.P (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HK>4HK>P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_3_immediate')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HK~4HK~st.P (TC)');
UPDATE preset_aliases SET alias_text = '6MK~st.MK~st.P (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6MK>MK>P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MK~st.MK~st.P (TC)');
UPDATE preset_aliases SET alias_text = '6MK~st.MK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MK~st.MK (TC)');
UPDATE preset_aliases SET alias_text = '4HP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'intoxicated_assault_1hit')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'j.214HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_heavy')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214HK');
UPDATE preset_aliases SET alias_text = 'j.214LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_light')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214LK');
UPDATE preset_aliases SET alias_text = 'j.214MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_medium')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214MK');
UPDATE preset_aliases SET alias_text = 'j.214K+K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_od')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214K+K');
UPDATE preset_aliases SET alias_text = 'cr.HK~st.HK~st.P (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2HK>HK>P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'cr.HK~st.HK~st.P (TC)');
UPDATE preset_aliases SET alias_text = 'cr.HK~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'cr.HK~st.HK (TC)');

-- ===== jp (書き換え 4 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = '4MP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'grom_strelka');
UPDATE preset_aliases SET alias_text = 'st.HK~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant');
UPDATE preset_aliases SET alias_text = 'st.HK~st.HP~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HK>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_low');
UPDATE preset_aliases SET alias_text = 'st.HK~st.HP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HK>HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_mid');
-- jp: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = '4MP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'grom_strelka')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MP~st.MP (TC)');
UPDATE preset_aliases SET alias_text = 'st.HK~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HK>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.HK~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.HK~st.HP~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HK>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_low')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.HK~st.HP~st.HK (TC)');
UPDATE preset_aliases SET alias_text = 'st.HK~st.HP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HK>HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_mid')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.HK~st.HP~st.HP (TC)');

-- ===== juri (書き換え 3 ・追加 1 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'st.MP~4HP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>4HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'death_crest');
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shiku_sen');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shiku_sen_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- juri: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'st.MP~4HP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>4HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'death_crest')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~4HP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'nj.HK');
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shiku_sen')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214K');

-- ===== ken (書き換え 5 ・追加 3 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'chin_buster');
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');
UPDATE preset_aliases SET alias_text = 'st.MK~st.MK~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MK>MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks');
UPDATE preset_aliases SET alias_text = 'st.MK~st.MK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks_2hits');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'forward_step_kick'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, '214K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'quick_dash_tatsumaki_senpu_kyaku'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- ken: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214K');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'chin_buster')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'nj.HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'nj.HK');
UPDATE preset_aliases SET alias_text = 'st.MK~st.MK~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MK>MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MK~st.MK~st.HK (TC)');
UPDATE preset_aliases SET alias_text = 'st.MK~st.MK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MK~st.MK (TC)');

-- ===== kimberly (書き換え 9 ・追加 2 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_bushin_senpukyaku');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP~cr.HP~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>MP>2HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP~cr.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>MP>2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_3hits');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP~cr.HP~cr.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>MP>2HP>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_throw');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP~st.HP~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>MP>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_2hits');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_3hits');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_tiger_fangs');
UPDATE preset_aliases SET alias_text = 'j.2MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'elbow_drop');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_bushin_senpukyaku_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214214P (SA2)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_soaring_bushin_scramble'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- kimberly: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_bushin_senpukyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214K');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP~cr.HP~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>MP>2HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.MP~cr.HP~st.HK (TC)');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP~cr.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>MP>2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_3hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.MP~cr.HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP~cr.HP~cr.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>MP>2HP>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_throw')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.MP~cr.HP~cr.HK (TC)');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP~st.HP~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>MP>HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.MP~st.HP~st.HK (TC)');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.MP (TC)');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_3hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.MP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_tiger_fangs')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'j.2MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'elbow_drop')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.2MP');

-- ===== lily (書き換え 6 ・追加 1 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.P+P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive');
UPDATE preset_aliases SET alias_text = 'j.P+P+P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'P+P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive_od');
UPDATE preset_aliases SET alias_text = '6HP~st.HP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HP>HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm');
UPDATE preset_aliases SET alias_text = '6HP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm_2hits');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_arrow');
UPDATE preset_aliases SET alias_text = 'j.2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'great_spin');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.236236K (SA2)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_soaring_thunderbird'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- lily: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.P+P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.P+P');
UPDATE preset_aliases SET alias_text = 'j.P+P+P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'P+P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive_od')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.P+P+P');
UPDATE preset_aliases SET alias_text = '6HP~st.HP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HP>HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP~st.HP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = '6HP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_arrow')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MP (TC)');
UPDATE preset_aliases SET alias_text = 'j.2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'great_spin')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.2HP');

-- ===== luke (書き換え 9 ・追加 1 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.214P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle');
UPDATE preset_aliases SET alias_text = 'j.214P(hold)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214P(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle_holding');
UPDATE preset_aliases SET alias_text = '6HP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_impact');
UPDATE preset_aliases SET alias_text = 'cr.MK~cr.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2MK>2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'nose_breaker');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP~st.MP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MP>MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_2hits');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_3hits');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact_2hits');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214P+P'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- luke: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.214P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '214P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214P');
UPDATE preset_aliases SET alias_text = 'j.214P(hold)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '214P(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle_holding')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214P(hold)');
UPDATE preset_aliases SET alias_text = '6HP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_impact')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'cr.MK~cr.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2MK>2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'nose_breaker')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'cr.MK~cr.HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP~st.MP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MP>MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MP~st.MP~st.MP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_3hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MP~st.MP (TC)');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.MP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.LP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.MP (TC)');

-- ===== m_bison (書き換え 3 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hell_attack');
UPDATE preset_aliases SET alias_text = 'st.MP~6HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>6HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_hammer');
UPDATE preset_aliases SET alias_text = 'st.MP~cr.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_spear');
-- m_bison: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hell_attack')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~6HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>6HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_hammer')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~6HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~cr.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_spear')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~cr.HK (TC)');

-- ===== mai (書き換え 3 ・追加 1 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'st.LK~st.LK~st.LK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LK>LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku');
UPDATE preset_aliases SET alias_text = 'st.LK~st.LK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku_2hits');
UPDATE preset_aliases SET alias_text = '4HK~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hoshi_kujaku');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.236236K (SA2)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_air_chou_hissatsu_shinobi_bachi'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- mai: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'st.LK~st.LK~st.LK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LK>LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LK~st.LK~st.LK (TC)');
UPDATE preset_aliases SET alias_text = 'st.LK~st.LK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LK>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LK~st.LK (TC)');
UPDATE preset_aliases SET alias_text = '4HK~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hoshi_kujaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HK~st.HK (TC)');

-- ===== manon (書き換え 4 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'st.MP~st.MK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'a_terre');
UPDATE preset_aliases SET alias_text = 'cr.HP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'allonge');
UPDATE preset_aliases SET alias_text = '4MK~st.MK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'en_haut');
UPDATE preset_aliases SET alias_text = 'st.HP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'temps_lie');
-- manon: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'st.MP~st.MK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'a_terre')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MK (TC)');
UPDATE preset_aliases SET alias_text = 'cr.HP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'allonge')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'cr.HP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = '4MK~st.MK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'en_haut')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MK~st.MK (TC)');
UPDATE preset_aliases SET alias_text = 'st.HP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'temps_lie')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.HP~st.HP (TC)');

-- ===== marisa (書き換え 8 ・追加 3 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'caelum_arc');
UPDATE preset_aliases SET alias_text = '6HK~6HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HK>6HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'falx_crusher');
UPDATE preset_aliases SET alias_text = 'st.HP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'heavy_two_hitter');
UPDATE preset_aliases SET alias_text = 'st.LP~st.LP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'light_two_hitter');
UPDATE preset_aliases SET alias_text = '3HP~3HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '3HP>3HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'malleus_breaker');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'medium_two_hitter');
UPDATE preset_aliases SET alias_text = '6MP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_swipe');
UPDATE preset_aliases SET alias_text = '6MP~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_thrust');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.2HP(hold)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'caelum_arc_holding'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.HK(hold)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_kick_holding'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.HP(hold)'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_punch_holding'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- marisa: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'caelum_arc')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.2HP');
UPDATE preset_aliases SET alias_text = '6HK~6HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HK>6HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'falx_crusher')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HK~6HK (TC)');
UPDATE preset_aliases SET alias_text = 'st.HP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'heavy_two_hitter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.HP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.LP~st.LP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'light_two_hitter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.LP (TC)');
UPDATE preset_aliases SET alias_text = '3HP~3HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '3HP>3HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'malleus_breaker')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '3HP~3HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'medium_two_hitter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MP (TC)');
UPDATE preset_aliases SET alias_text = '6MP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_swipe')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = '6MP~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_thrust')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MP~st.HK (TC)');

-- ===== rashid (書き換え 3 ・追加 4 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.8HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '8HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_shot');
UPDATE preset_aliases SET alias_text = 'j.2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'blitz_strike');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'rising_kick');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214HK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_heavy'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214LK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_light'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214MK'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_medium'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- rashid: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.8HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '8HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_shot')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.8HK');
UPDATE preset_aliases SET alias_text = 'j.2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'blitz_strike')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.2HP');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'rising_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.HK (TC)');

-- ===== ryu (書き換え 4 ・追加 1 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku');
UPDATE preset_aliases SET alias_text = 'st.MP~st.LK~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>LK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike');
UPDATE preset_aliases SET alias_text = 'st.MP~st.LK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike_2hits');
UPDATE preset_aliases SET alias_text = 'st.HP~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_double_strike');
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, 'j.214K+K'
FROM moves m JOIN characters c ON c.id = m.character_id
WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku_od'
  AND NOT EXISTS (SELECT 1 FROM preset_aliases pa WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id);
-- ryu: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.214K');
UPDATE preset_aliases SET alias_text = 'st.MP~st.LK~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>LK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.LK~st.HK (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.LK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.LK (TC)');
UPDATE preset_aliases SET alias_text = 'st.HP~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_double_strike')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.HP~st.HK (TC)');

-- ===== sagat (書き換え 4 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'st.MK~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'middle_step_kick');
UPDATE preset_aliases SET alias_text = 'cr.MP~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_rise');
UPDATE preset_aliases SET alias_text = 'cr.MP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_slash');
UPDATE preset_aliases SET alias_text = 'st.HP~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_sting');
-- sagat: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'st.MK~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'middle_step_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MK~st.HK (TC)');
UPDATE preset_aliases SET alias_text = 'cr.MP~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_rise')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'cr.MP~st.HK (TC)');
UPDATE preset_aliases SET alias_text = 'cr.MP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_slash')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'cr.MP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.HP~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_sting')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.HP~st.HK (TC)');

-- ===== terry (書き換え 7 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'cr.MK~cr.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2MK>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fire_kick');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MK~st.MK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_knee');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MK~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MK>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_lariat');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'passing_sway');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_drive');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HK~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_dunk');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_shoot');
-- terry: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'cr.MK~cr.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2MK>2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fire_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'cr.MK~cr.HK (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MK~st.MK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_knee')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MK~st.MK (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MK~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MK>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_lariat')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MK~st.MP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'passing_sway')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MK (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_drive')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.HP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HK~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>HK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_dunk')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.HK~st.HK (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_shoot')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.HK (TC)');

-- ===== yasmine (書き換え 5 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'st.LP~st.LP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'LP>LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kidlat_na_hiwa');
UPDATE preset_aliases SET alias_text = 'cr.MK~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kumbinasyong_pampabagsak');
UPDATE preset_aliases SET alias_text = 'st.MK~st.MK~st.HK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MK>MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa');
UPDATE preset_aliases SET alias_text = 'st.MK~st.MK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa_2hits');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tatlong_hiwa');
-- yasmine: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'st.LP~st.LP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'LP>LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kidlat_na_hiwa')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.LP~st.LP (TC)');
UPDATE preset_aliases SET alias_text = 'cr.MK~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kumbinasyong_pampabagsak')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'cr.MK~st.HK (TC)');
UPDATE preset_aliases SET alias_text = 'st.MK~st.MK~st.HK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MK>MK>HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MK~st.MK~st.HK (TC)');
UPDATE preset_aliases SET alias_text = 'st.MK~st.MK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MK~st.MK (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tatlong_hiwa')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MP (TC)');

-- ===== zangief (書き換え 7 ・追加 0 ・削除 0) =====
UPDATE preset_aliases SET alias_text = 'j.2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_body_press');
UPDATE preset_aliases SET alias_text = 'j.8HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '8HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_headbutt');
UPDATE preset_aliases SET alias_text = 'j.HK(hold)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HK(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_kick_holding');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops_2hits');
UPDATE preset_aliases SET alias_text = '22MK~st.MK~st.MK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '22MK>MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps');
UPDATE preset_aliases SET alias_text = '22MK~st.MK (TC)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '22MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps_2hits');
-- zangief: カスタムプリセットの書き換えていない複製
UPDATE preset_aliases SET alias_text = 'j.2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_body_press')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.2HP');
UPDATE preset_aliases SET alias_text = 'j.8HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '8HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_headbutt')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.8HP');
UPDATE preset_aliases SET alias_text = 'j.HK(hold)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'HK(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_kick_holding')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'j.HK(hold)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MP~st.MP (TC)');
UPDATE preset_aliases SET alias_text = 'st.MP~st.MP (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'MP>MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'st.MP~st.MP (TC)');
UPDATE preset_aliases SET alias_text = '22MK~st.MK~st.MK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '22MK>MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '22MK~st.MK~st.MK (TC)');
UPDATE preset_aliases SET alias_text = '22MK~st.MK (TC)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '22MK>MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '22MK~st.MK (TC)');

-- ===== move_derivations: kimberly の疾駆け派生 8 技の親 =====
INSERT INTO move_derivations (child_move_id, parent_move_id)
SELECT child.id, parent.id
FROM moves child
JOIN moves parent ON parent.character_id = child.character_id
JOIN characters c ON c.id = child.character_id
WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
  AND (child.code, parent.code) IN (VALUES
        ('emergency_stop', 'sprint'),
        ('emergency_stop_od', 'sprint_od'),
        ('torso_cleaver', 'sprint'),
        ('torso_cleaver_od', 'sprint_od'),
        ('shadow_slide', 'sprint'),
        ('shadow_slide_od', 'sprint_od'),
        ('neck_hunter', 'sprint'),
        ('neck_hunter_od', 'sprint_od')
      )
  AND NOT EXISTS (SELECT 1 FROM move_derivations d
      WHERE d.child_move_id = child.id AND d.parent_move_id = parent.id);

