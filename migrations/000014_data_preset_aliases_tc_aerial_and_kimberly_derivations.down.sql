-- 000014_data_preset_aliases_tc_aerial_and_kimberly_derivations.down.sql
-- M43-05(CHANGE-257): 組み込みプリセット numeric / srk の表記を、ターゲットコンボ(`5MP~5HP(TC)` ／ `st.MP~st.HP (TC)`)と
-- 空中の技の接頭辞(`j.` ・`nj.` ・`hj.`)の規則で書き換える。あわせてキンバリーの疾駆け派生 8 技の親を move_derivations へ足す。
-- 本ファイルは internal/seedgen の GenerateAliasRewrite / KimberlySprintDerivationsSQL が character_data/*.csv から生成した成果物(手編集しない)。
--   再生成: TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestM4305_MigrationIsGenerated
--   ★適用済みになった後は再生成しない(CSV を直すと生成器の出力が変わるため。character_data/seed-progress.md)。
-- ★組み込みの行は元の値を条件に書き換える。カスタムプリセットは、値が旧い組み込みの値と一致する行
--   (＝書き換えていない複製)だけを書き換え、新しい行は足さない(D-1050)。
-- ★recipe_cache は書き換えない(D-615)。表示は設定の「キャッシュ再構築」で新しい表記になる。
-- down は up の逆である(足した行を消す ・書き換えた行を元の値へ戻す ・キンバリーの足した組だけを消す)。
-- ★忠実に戻せないもの(down は状態を持たないため、up が書き換えた行と区別できない):
--   (1) カスタムプリセットで「新しい表記と同じ文字列」を持つ行は、利用者が自分で入れた値でも旧い表記へ戻る
--       (up の前から入れていた行 ・up の後に書き換えた行の両方)。
--   (2) up の後に作ったカスタムプリセットが複製した「up が足した行」は消さない(組み込みの行だけを消す)。

-- ===== move_derivations: kimberly の疾駆け派生 8 技の親 =====
DELETE FROM move_derivations WHERE (child_move_id, parent_move_id) IN (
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
      ));

-- ===== preset srk =====
-- 000014_data_preset_aliases_tc_aerial_and_kimberly_derivations.down.sql の srk の塊(cmd/seedgen ではなく生成器のテストが生成する。手編集しない)。

-- ===== zangief =====
-- zangief: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '22MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '22MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '22MK>MK');
UPDATE preset_aliases SET alias_text = '22MK>MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '22MK~st.MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '22MK>MK>MK');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = 'MP>MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP>MP');
UPDATE preset_aliases SET alias_text = 'HK(hold)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.HK(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_kick_holding')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK(hold)');
UPDATE preset_aliases SET alias_text = '8HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.8HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_headbutt')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '8HP');
UPDATE preset_aliases SET alias_text = '2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_body_press')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HP');
UPDATE preset_aliases SET alias_text = '22MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '22MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps_2hits');
UPDATE preset_aliases SET alias_text = '22MK>MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '22MK~st.MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops_2hits');
UPDATE preset_aliases SET alias_text = 'MP>MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops');
UPDATE preset_aliases SET alias_text = 'HK(hold)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.HK(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_kick_holding');
UPDATE preset_aliases SET alias_text = '8HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.8HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_headbutt');
UPDATE preset_aliases SET alias_text = '2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_body_press');

-- ===== yasmine =====
-- yasmine: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tatlong_hiwa')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = 'MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>MK');
UPDATE preset_aliases SET alias_text = 'MK>MK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MK~st.MK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>MK>HK');
UPDATE preset_aliases SET alias_text = '2MK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'cr.MK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kumbinasyong_pampabagsak')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK>HK');
UPDATE preset_aliases SET alias_text = 'LP>LP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.LP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kidlat_na_hiwa')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>LP');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tatlong_hiwa');
UPDATE preset_aliases SET alias_text = 'MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa_2hits');
UPDATE preset_aliases SET alias_text = 'MK>MK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MK~st.MK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa');
UPDATE preset_aliases SET alias_text = '2MK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'cr.MK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kumbinasyong_pampabagsak');
UPDATE preset_aliases SET alias_text = 'LP>LP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.LP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kidlat_na_hiwa');

-- ===== terry =====
-- terry: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_shoot')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HK');
UPDATE preset_aliases SET alias_text = 'MP>HK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.HK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_dunk')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HK>HK');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_drive')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP');
UPDATE preset_aliases SET alias_text = 'MP>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'passing_sway')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MK');
UPDATE preset_aliases SET alias_text = 'MP>MK>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MK~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_lariat')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MK>MP');
UPDATE preset_aliases SET alias_text = 'MP>MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_knee')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MK>MK');
UPDATE preset_aliases SET alias_text = '2MK>2HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'cr.MK~cr.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fire_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK>2HK');
UPDATE preset_aliases SET alias_text = 'MP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_shoot');
UPDATE preset_aliases SET alias_text = 'MP>HK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.HK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_dunk');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_drive');
UPDATE preset_aliases SET alias_text = 'MP>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'passing_sway');
UPDATE preset_aliases SET alias_text = 'MP>MK>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MK~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_lariat');
UPDATE preset_aliases SET alias_text = 'MP>MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_knee');
UPDATE preset_aliases SET alias_text = '2MK>2HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'cr.MK~cr.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fire_kick');

-- ===== sagat =====
-- sagat: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_sting')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HK');
UPDATE preset_aliases SET alias_text = '2MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'cr.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_slash')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MP>HP');
UPDATE preset_aliases SET alias_text = '2MP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'cr.MP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_rise')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MP>HK');
UPDATE preset_aliases SET alias_text = 'MK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'middle_step_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>HK');
UPDATE preset_aliases SET alias_text = 'HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_sting');
UPDATE preset_aliases SET alias_text = '2MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'cr.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_slash');
UPDATE preset_aliases SET alias_text = '2MP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'cr.MP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_rise');
UPDATE preset_aliases SET alias_text = 'MK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'middle_step_kick');

-- ===== ryu =====
-- ryu: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_double_strike')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HK');
UPDATE preset_aliases SET alias_text = 'MP>LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.LK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>LK');
UPDATE preset_aliases SET alias_text = 'MP>LK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.LK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>LK>HK');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214K');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku_od');
UPDATE preset_aliases SET alias_text = 'HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_double_strike');
UPDATE preset_aliases SET alias_text = 'MP>LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.LK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike_2hits');
UPDATE preset_aliases SET alias_text = 'MP>LK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.LK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku');

-- ===== rashid =====
-- rashid: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'rising_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HK');
UPDATE preset_aliases SET alias_text = '2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'blitz_strike')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HP');
UPDATE preset_aliases SET alias_text = '8HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.8HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_shot')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '8HK');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_heavy');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_light');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_medium');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_od');
UPDATE preset_aliases SET alias_text = 'MP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'rising_kick');
UPDATE preset_aliases SET alias_text = '2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'blitz_strike');
UPDATE preset_aliases SET alias_text = '8HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.8HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_shot');

-- ===== marisa =====
-- marisa: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '6MP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6MP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_thrust')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MP>HK');
UPDATE preset_aliases SET alias_text = '6MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_swipe')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MP>HP');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'medium_two_hitter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = '3HP>3HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '3HP~3HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'malleus_breaker')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '3HP>3HP');
UPDATE preset_aliases SET alias_text = 'LP>LP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.LP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'light_two_hitter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>LP');
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'heavy_two_hitter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HP');
UPDATE preset_aliases SET alias_text = '6HK>6HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HK~6HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'falx_crusher')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HK>6HK');
UPDATE preset_aliases SET alias_text = '2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'caelum_arc')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HP');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2HP(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'caelum_arc_holding');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.HK(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_kick_holding');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.HP(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_punch_holding');
UPDATE preset_aliases SET alias_text = '6MP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6MP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_thrust');
UPDATE preset_aliases SET alias_text = '6MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_swipe');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'medium_two_hitter');
UPDATE preset_aliases SET alias_text = '3HP>3HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '3HP~3HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'malleus_breaker');
UPDATE preset_aliases SET alias_text = 'LP>LP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.LP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'light_two_hitter');
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'heavy_two_hitter');
UPDATE preset_aliases SET alias_text = '6HK>6HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HK~6HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'falx_crusher');
UPDATE preset_aliases SET alias_text = '2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'caelum_arc');

-- ===== manon =====
-- manon: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'temps_lie')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HP');
UPDATE preset_aliases SET alias_text = '4MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'en_haut')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MK>MK');
UPDATE preset_aliases SET alias_text = '2HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'cr.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'allonge')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HP>HP');
UPDATE preset_aliases SET alias_text = 'MP>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'a_terre')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MK');
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'temps_lie');
UPDATE preset_aliases SET alias_text = '4MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'en_haut');
UPDATE preset_aliases SET alias_text = '2HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'cr.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'allonge');
UPDATE preset_aliases SET alias_text = 'MP>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'a_terre');

-- ===== mai =====
-- mai: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '4HK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4HK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hoshi_kujaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HK>HK');
UPDATE preset_aliases SET alias_text = 'LK>LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LK~st.LK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LK>LK');
UPDATE preset_aliases SET alias_text = 'LK>LK>LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LK~st.LK~st.LK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LK>LK>LK');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236236K (SA2)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_air_chou_hissatsu_shinobi_bachi');
UPDATE preset_aliases SET alias_text = '4HK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4HK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hoshi_kujaku');
UPDATE preset_aliases SET alias_text = 'LK>LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LK~st.LK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku_2hits');
UPDATE preset_aliases SET alias_text = 'LK>LK>LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LK~st.LK~st.LK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku');

-- ===== m_bison =====
-- m_bison: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>2HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~cr.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_spear')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>2HK');
UPDATE preset_aliases SET alias_text = 'MP>6HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~6HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_hammer')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>6HP');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hell_attack')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = 'MP>2HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~cr.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_spear');
UPDATE preset_aliases SET alias_text = 'MP>6HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~6HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_hammer');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hell_attack');

-- ===== luke =====
-- luke: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'LP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP');
UPDATE preset_aliases SET alias_text = 'LP>MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP>HP');
UPDATE preset_aliases SET alias_text = 'MP>MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_3hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP>MP');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = 'MP>MP>MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MP~st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP>MP>MP');
UPDATE preset_aliases SET alias_text = '2MK>2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'cr.MK~cr.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'nose_breaker')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK>2HP');
UPDATE preset_aliases SET alias_text = '6HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_impact')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP>HP');
UPDATE preset_aliases SET alias_text = '214P(hold)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.214P(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle_holding')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214P(hold)');
UPDATE preset_aliases SET alias_text = '214P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.214P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214P');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle_od');
UPDATE preset_aliases SET alias_text = 'LP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact_2hits');
UPDATE preset_aliases SET alias_text = 'LP>MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact');
UPDATE preset_aliases SET alias_text = 'MP>MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_3hits');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_2hits');
UPDATE preset_aliases SET alias_text = 'MP>MP>MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MP~st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo');
UPDATE preset_aliases SET alias_text = '2MK>2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'cr.MK~cr.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'nose_breaker');
UPDATE preset_aliases SET alias_text = '6HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_impact');
UPDATE preset_aliases SET alias_text = '214P(hold)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214P(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle_holding');
UPDATE preset_aliases SET alias_text = '214P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle');

-- ===== lily =====
-- lily: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'great_spin')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HP');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_arrow')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = '6HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP>HP');
UPDATE preset_aliases SET alias_text = '6HP>HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HP~st.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP>HP>HP');
UPDATE preset_aliases SET alias_text = 'P+P+P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.P+P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive_od')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'P+P+P');
UPDATE preset_aliases SET alias_text = 'P+P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'P+P');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236236K (SA2)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_soaring_thunderbird');
UPDATE preset_aliases SET alias_text = '2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'great_spin');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_arrow');
UPDATE preset_aliases SET alias_text = '6HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm_2hits');
UPDATE preset_aliases SET alias_text = '6HP>HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HP~st.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm');
UPDATE preset_aliases SET alias_text = 'P+P+P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.P+P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive_od');
UPDATE preset_aliases SET alias_text = 'P+P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive');

-- ===== kimberly =====
-- kimberly: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '2MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.2MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'elbow_drop')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MP');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_tiger_fangs')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP');
UPDATE preset_aliases SET alias_text = 'LP>MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_3hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP>HP');
UPDATE preset_aliases SET alias_text = 'LP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP');
UPDATE preset_aliases SET alias_text = 'LP>MP>HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.MP~st.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP>HP>HK');
UPDATE preset_aliases SET alias_text = 'LP>MP>2HP>2HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.MP~cr.HP~cr.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_throw')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP>2HP>2HK');
UPDATE preset_aliases SET alias_text = 'LP>MP>2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.MP~cr.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_3hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP>2HP');
UPDATE preset_aliases SET alias_text = 'LP>MP>2HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.MP~cr.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP>2HP>HK');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_bushin_senpukyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214K');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_bushin_senpukyaku_od');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214214P (SA2)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_soaring_bushin_scramble');
UPDATE preset_aliases SET alias_text = '2MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'elbow_drop');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_tiger_fangs');
UPDATE preset_aliases SET alias_text = 'LP>MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_3hits');
UPDATE preset_aliases SET alias_text = 'LP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_2hits');
UPDATE preset_aliases SET alias_text = 'LP>MP>HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.MP~st.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes');
UPDATE preset_aliases SET alias_text = 'LP>MP>2HP>2HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.MP~cr.HP~cr.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_throw');
UPDATE preset_aliases SET alias_text = 'LP>MP>2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.MP~cr.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_3hits');
UPDATE preset_aliases SET alias_text = 'LP>MP>2HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.MP~cr.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_bushin_senpukyaku');

-- ===== ken =====
-- ken: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>MK');
UPDATE preset_aliases SET alias_text = 'MK>MK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MK~st.MK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>MK>HK');
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'chin_buster')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214K');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku_od');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'forward_step_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'quick_dash_tatsumaki_senpu_kyaku');
UPDATE preset_aliases SET alias_text = 'MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks_2hits');
UPDATE preset_aliases SET alias_text = 'MK>MK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MK~st.MK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks');
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'chin_buster');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku');

-- ===== juri =====
-- juri: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shiku_sen')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214K');
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK');
UPDATE preset_aliases SET alias_text = 'MP>4HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~4HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'death_crest')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>4HP>HP');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shiku_sen_od');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shiku_sen');
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');
UPDATE preset_aliases SET alias_text = 'MP>4HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~4HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'death_crest');

-- ===== jp =====
-- jp: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HK>HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.HK~st.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_mid')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK>HP>HP');
UPDATE preset_aliases SET alias_text = 'HK>HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.HK~st.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_low')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK>HP>HK');
UPDATE preset_aliases SET alias_text = 'HK>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.HK~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK>HP');
UPDATE preset_aliases SET alias_text = '4MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'grom_strelka')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MP>MP');
UPDATE preset_aliases SET alias_text = 'HK>HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.HK~st.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_mid');
UPDATE preset_aliases SET alias_text = 'HK>HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.HK~st.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_low');
UPDATE preset_aliases SET alias_text = 'HK>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.HK~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant');
UPDATE preset_aliases SET alias_text = '4MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'grom_strelka');

-- ===== jamie =====
-- jamie: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '2HK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'cr.HK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HK>HK');
UPDATE preset_aliases SET alias_text = '2HK>HK>P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'cr.HK~st.HK~st.P (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HK>HK>P');
UPDATE preset_aliases SET alias_text = '214K+K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_od')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214K+K');
UPDATE preset_aliases SET alias_text = '214MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_medium')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214MK');
UPDATE preset_aliases SET alias_text = '214LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_light')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214LK');
UPDATE preset_aliases SET alias_text = '214HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_heavy')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214HK');
UPDATE preset_aliases SET alias_text = '4HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'intoxicated_assault_1hit')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HP>HP');
UPDATE preset_aliases SET alias_text = '6MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MK>MK');
UPDATE preset_aliases SET alias_text = '6MK>MK>P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6MK~st.MK~st.P (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MK>MK>P');
UPDATE preset_aliases SET alias_text = '6HK>4HK>P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HK~4HK~st.P (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_3_immediate')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HK>4HK>P');
UPDATE preset_aliases SET alias_text = '6HK>4HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HK~4HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_2_retreat')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HK>4HK');
UPDATE preset_aliases SET alias_text = '4HP>HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4HP~st.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_3_intoxicated_assault')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HP>HP>HK');
UPDATE preset_aliases SET alias_text = 'LP>LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.LK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>LK');
UPDATE preset_aliases SET alias_text = 'LP>LK>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.LK~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>LK>MP');
UPDATE preset_aliases SET alias_text = '2HK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'cr.HK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway_2hits');
UPDATE preset_aliases SET alias_text = '2HK>HK>P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'cr.HK~st.HK~st.P (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway');
UPDATE preset_aliases SET alias_text = '214K+K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_od');
UPDATE preset_aliases SET alias_text = '214MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_medium');
UPDATE preset_aliases SET alias_text = '214LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_light');
UPDATE preset_aliases SET alias_text = '214HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_heavy');
UPDATE preset_aliases SET alias_text = '4HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'intoxicated_assault_1hit');
UPDATE preset_aliases SET alias_text = '6MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick_2hits');
UPDATE preset_aliases SET alias_text = '6MK>MK>P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6MK~st.MK~st.P (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick');
UPDATE preset_aliases SET alias_text = '6HK>4HK>P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HK~4HK~st.P (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_3_immediate');
UPDATE preset_aliases SET alias_text = '6HK>4HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HK~4HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_2_retreat');
UPDATE preset_aliases SET alias_text = '4HP>HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4HP~st.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_3_intoxicated_assault');
UPDATE preset_aliases SET alias_text = 'LP>LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.LK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes_2hits');
UPDATE preset_aliases SET alias_text = 'LP>LK>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.LK~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes');

-- ===== ingrid =====
-- ingrid: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.HK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'satelite_leap')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK>HK');
UPDATE preset_aliases SET alias_text = 'MP>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'pretty_heel_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MK');
UPDATE preset_aliases SET alias_text = '4HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_uppercut')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HP>HP');
UPDATE preset_aliases SET alias_text = '4MK>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4MK~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'glowing_touch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MK>HP');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_light_neutral');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214MP|214HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_lv1_neutral');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_lv1_neutral_od');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_lv2_neutral');
UPDATE preset_aliases SET alias_text = 'HK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.HK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'satelite_leap');
UPDATE preset_aliases SET alias_text = 'MP>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'pretty_heel_kick');
UPDATE preset_aliases SET alias_text = '4HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_uppercut');
UPDATE preset_aliases SET alias_text = '4MK>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4MK~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'glowing_touch');

-- ===== guile =====
-- guile: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>4HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~4HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'recoil_cannon')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>4HP');
UPDATE preset_aliases SET alias_text = '2HK>3HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'cr.HK~3HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_cutter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HK>3HK');
UPDATE preset_aliases SET alias_text = '2MK>6MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'cr.MK~6MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drake_fang')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK>6MP');
UPDATE preset_aliases SET alias_text = '2MP>2MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'cr.MP~cr.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_shot')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MP>2MP');
UPDATE preset_aliases SET alias_text = 'MP>4HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~4HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'recoil_cannon');
UPDATE preset_aliases SET alias_text = '2HK>3HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'cr.HK~3HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_cutter');
UPDATE preset_aliases SET alias_text = '2MK>6MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'cr.MK~6MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drake_fang');
UPDATE preset_aliases SET alias_text = '2MP>2MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'cr.MP~cr.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_shot');

-- ===== elena =====
-- elena: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'turning_tail')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HP');
UPDATE preset_aliases SET alias_text = '6HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP>HP');
UPDATE preset_aliases SET alias_text = '6HP>HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HP~st.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP>HP>HP');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'starling_beak')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = 'LP>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.LP~j.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_raid')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MK');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.MP~j.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'raptor_range')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP');
UPDATE preset_aliases SET alias_text = 'MK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hind_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>HK');
UPDATE preset_aliases SET alias_text = '6MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'handstand_whip')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MK>MK');
UPDATE preset_aliases SET alias_text = '2MK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'cr.MK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fluttering_lark')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK>HK');
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'turning_tail');
UPDATE preset_aliases SET alias_text = '6HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap_2hits');
UPDATE preset_aliases SET alias_text = '6HP>HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HP~st.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'starling_beak');
UPDATE preset_aliases SET alias_text = 'LP>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.LP~j.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_raid');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.MP~j.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'raptor_range');
UPDATE preset_aliases SET alias_text = 'MK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hind_kick');
UPDATE preset_aliases SET alias_text = '6MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'handstand_whip');
UPDATE preset_aliases SET alias_text = '2MK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'cr.MK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fluttering_lark');

-- ===== ed =====
-- ed: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '2HK>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'cr.HK~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'low_smash_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HK>HP');
UPDATE preset_aliases SET alias_text = 'MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>MK');
UPDATE preset_aliases SET alias_text = 'MK>MK>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MK~st.MK~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>MK>HP');
UPDATE preset_aliases SET alias_text = 'LK>LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LK~st.LK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LK>LK');
UPDATE preset_aliases SET alias_text = 'LK>LK>LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LK~st.LK~st.LK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LK>LK>LK');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'body_blow_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP');
UPDATE preset_aliases SET alias_text = '2HK>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'cr.HK~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'low_smash_combination');
UPDATE preset_aliases SET alias_text = 'MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination_2hits');
UPDATE preset_aliases SET alias_text = 'MK>MK>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MK~st.MK~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination');
UPDATE preset_aliases SET alias_text = 'LK>LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LK~st.LK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination_2hits');
UPDATE preset_aliases SET alias_text = 'LK>LK>LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LK~st.LK~st.LK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'body_blow_combination');

-- ===== e_honda =====
-- e_honda: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>3HK>2HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~3HK~cr.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume_sumo_spirit')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>3HK>2HK');
UPDATE preset_aliases SET alias_text = 'MP>3HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~3HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>3HK');
UPDATE preset_aliases SET alias_text = 'DR > 2MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'DR > j.2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'rush_flying_sumo_press')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'DR > 2MK');
UPDATE preset_aliases SET alias_text = 'HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'nj.HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP');
UPDATE preset_aliases SET alias_text = '2MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_sumo_press')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK');
UPDATE preset_aliases SET alias_text = 'LP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_slaps')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP');
UPDATE preset_aliases SET alias_text = 'MP>3HK>2HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~3HK~cr.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume_sumo_spirit');
UPDATE preset_aliases SET alias_text = 'MP>3HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~3HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume');
UPDATE preset_aliases SET alias_text = 'DR > 2MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'DR > j.2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'rush_flying_sumo_press');
UPDATE preset_aliases SET alias_text = 'HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'nj.HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch');
UPDATE preset_aliases SET alias_text = '2MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_sumo_press');
UPDATE preset_aliases SET alias_text = 'LP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_slaps');

-- ===== dhalsim =====
-- dhalsim: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '2LP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.2LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_mummy')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2LP');
UPDATE preset_aliases SET alias_text = '2MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'medium_drill_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK');
UPDATE preset_aliases SET alias_text = '2HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'heavy_drill_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HK');
UPDATE preset_aliases SET alias_text = '2LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.2LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drill_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2LK');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_yoga_float');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.6P+P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_yoga_teleport');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.4K+K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'k_aerial_yoga_teleport_backward');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.6K+K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'k_aerial_yoga_teleport_forward');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.4P+P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'p_aerial_yoga_teleport_backward');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.63214HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_heavy');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.63214LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_light');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.63214MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_medium');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.63214P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_od');
UPDATE preset_aliases SET alias_text = '2LP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_mummy');
UPDATE preset_aliases SET alias_text = '2MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'medium_drill_kick');
UPDATE preset_aliases SET alias_text = '2HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'heavy_drill_kick');
UPDATE preset_aliases SET alias_text = '2LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drill_kick');

-- ===== dee_jay =====
-- dee_jay: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'LP>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MK');
UPDATE preset_aliases SET alias_text = 'LP>MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MK>MK');
UPDATE preset_aliases SET alias_text = '2LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.2LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'knee_shot')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2LK');
UPDATE preset_aliases SET alias_text = 'MP>MP>4HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MP~4HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_feint')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP>4HP');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = 'MP>MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP>HP');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP');
UPDATE preset_aliases SET alias_text = 'MP>HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP>HK');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.MP~j.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'party_in_the_air');
UPDATE preset_aliases SET alias_text = 'LP>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo_2hits');
UPDATE preset_aliases SET alias_text = 'LP>MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.MK~st.MK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo');
UPDATE preset_aliases SET alias_text = '2LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'knee_shot');
UPDATE preset_aliases SET alias_text = 'MP>MP>4HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MP~4HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_feint');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_2hits');
UPDATE preset_aliases SET alias_text = 'MP>MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special_2hits');
UPDATE preset_aliases SET alias_text = 'MP>HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special');

-- ===== chun_li =====
-- chun_li: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.HP~j.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_eagle_punches')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HP');
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_heavy');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_light');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_medium');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_od');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236236P (SA1)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa1_aerial_kikosho');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tenku_kick');
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.HP~j.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_eagle_punches');
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');

-- ===== cammy =====
-- cammy: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'swing_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HK');
UPDATE preset_aliases SET alias_text = '4MP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '4MP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'lift_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MP>HK');
UPDATE preset_aliases SET alias_text = '214K+K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_od')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214K+K');
UPDATE preset_aliases SET alias_text = '214MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_medium')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214MK');
UPDATE preset_aliases SET alias_text = '214LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_light')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214LK');
UPDATE preset_aliases SET alias_text = '214HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_heavy')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214HK');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214214P (SA2)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_aerial_killer_bee_spin');
UPDATE preset_aliases SET alias_text = 'HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'swing_combination');
UPDATE preset_aliases SET alias_text = '4MP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '4MP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'lift_combination');
UPDATE preset_aliases SET alias_text = '214K+K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_od');
UPDATE preset_aliases SET alias_text = '214MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_medium');
UPDATE preset_aliases SET alias_text = '214LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_light');
UPDATE preset_aliases SET alias_text = '214HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_heavy');

-- ===== c_viper =====
-- c_viper: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK');
UPDATE preset_aliases SET alias_text = 'MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'hj.MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP');
UPDATE preset_aliases SET alias_text = 'MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'hj.MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK');
UPDATE preset_aliases SET alias_text = 'LP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'hj.LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP');
UPDATE preset_aliases SET alias_text = 'LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'hj.LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LK');
UPDATE preset_aliases SET alias_text = 'HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'hj.HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_heavy_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_heavy');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_light');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_medium');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_od');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'hj.236HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_heavy_aerial_burning_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'hj.236LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_light_aerial_burning_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'hj.236MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_medium_aerial_burning_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'hj.236K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_od_aerial_burning_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'hj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_heavy_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'hj.nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_neutral_heavy_kick');
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');
UPDATE preset_aliases SET alias_text = 'MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'hj.MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_punch');
UPDATE preset_aliases SET alias_text = 'MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'hj.MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_kick');
UPDATE preset_aliases SET alias_text = 'LP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'hj.LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_punch');
UPDATE preset_aliases SET alias_text = 'LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'hj.LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_kick');
UPDATE preset_aliases SET alias_text = 'HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'hj.HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_heavy_punch');

-- ===== blanka =====
-- blanka: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'nj.HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.[4]6HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_heavy');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.[4]6LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_light');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.[4]6MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_medium');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.[4]6P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_od');
UPDATE preset_aliases SET alias_text = 'HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'nj.HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch');

-- ===== alex =====
-- alex: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '2LK>2HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'cr.LK~cr.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'twisted_drop')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2LK>2HK');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'palm_strikes')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP');
UPDATE preset_aliases SET alias_text = '2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_cross_chop')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HP');
UPDATE preset_aliases SET alias_text = '2LK>2HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'cr.LK~cr.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'twisted_drop');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'palm_strikes');
UPDATE preset_aliases SET alias_text = '2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_cross_chop');

-- ===== akuma =====
-- akuma: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'viscera_piercer')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = '2MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tenmaku_blade_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK');
UPDATE preset_aliases SET alias_text = '236236K (SA1)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.236236K (SA1)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa1_tenma_gozanku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '236236K (SA1)');
UPDATE preset_aliases SET alias_text = '6HP>6HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HP~6HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP>6HP');
UPDATE preset_aliases SET alias_text = '6HP>6HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = '6HP~6HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP>6HP>HK');
UPDATE preset_aliases SET alias_text = '236P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.236P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'demon_gou_zanku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '236P');
UPDATE preset_aliases SET alias_text = 'MK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.MK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bone_crusher_axe_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>HK');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_zanku_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214K');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_zanku_kyaku_od');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'demon_gou_rasen');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_heavy');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_light');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_medium');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_od');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MP~st.MP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'viscera_piercer');
UPDATE preset_aliases SET alias_text = '2MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tenmaku_blade_kick');
UPDATE preset_aliases SET alias_text = '236236K (SA1)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236236K (SA1)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa1_tenma_gozanku');
UPDATE preset_aliases SET alias_text = '6HP>6HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HP~6HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination_2hits');
UPDATE preset_aliases SET alias_text = '6HP>6HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = '6HP~6HP~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination');
UPDATE preset_aliases SET alias_text = '236P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.236P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'demon_gou_zanku');
UPDATE preset_aliases SET alias_text = 'MK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.MK~st.HK (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bone_crusher_axe_kick');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_zanku_kyaku');

-- ===== aki =====
-- aki: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'qiong_qi')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HP');
UPDATE preset_aliases SET alias_text = 'LP>LP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'st.LP~st.LP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hun_dun')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>LP');
UPDATE preset_aliases SET alias_text = '2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'srk') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'gong_fu')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HP');
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.HP~st.HP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'qiong_qi');
UPDATE preset_aliases SET alias_text = 'LP>LP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'st.LP~st.LP (TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hun_dun');
UPDATE preset_aliases SET alias_text = '2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'gong_fu');

-- ===== preset numeric =====
-- 000014_data_preset_aliases_tc_aerial_and_kimberly_derivations.down.sql の numeric の塊(cmd/seedgen ではなく生成器のテストが生成する。手編集しない)。

-- ===== zangief =====
-- zangief: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '22MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '22MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '22MK>MK');
UPDATE preset_aliases SET alias_text = '22MK>MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '22MK~5MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '22MK>MK>MK');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = 'MP>MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP>MP');
UPDATE preset_aliases SET alias_text = 'HK(hold)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.HK(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_kick_holding')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK(hold)');
UPDATE preset_aliases SET alias_text = '8HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.8HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_headbutt')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '8HP');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_body_press');
UPDATE preset_aliases SET alias_text = '22MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '22MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps_2hits');
UPDATE preset_aliases SET alias_text = '22MK>MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '22MK~5MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_stomps');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops_2hits');
UPDATE preset_aliases SET alias_text = 'MP>MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'machine_gun_chops');
UPDATE preset_aliases SET alias_text = 'HK(hold)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.HK(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_kick_holding');
UPDATE preset_aliases SET alias_text = '8HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.8HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_headbutt');

-- ===== yasmine =====
-- yasmine: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tatlong_hiwa')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = 'MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>MK');
UPDATE preset_aliases SET alias_text = 'MK>MK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MK~5MK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>MK>HK');
UPDATE preset_aliases SET alias_text = '2MK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kumbinasyong_pampabagsak')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK>HK');
UPDATE preset_aliases SET alias_text = 'LP>LP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5LP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kidlat_na_hiwa')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>LP');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tatlong_hiwa');
UPDATE preset_aliases SET alias_text = 'MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa_2hits');
UPDATE preset_aliases SET alias_text = 'MK>MK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MK~5MK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sunod_sunod_na_sipa');
UPDATE preset_aliases SET alias_text = '2MK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kumbinasyong_pampabagsak');
UPDATE preset_aliases SET alias_text = 'LP>LP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5LP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kidlat_na_hiwa');

-- ===== terry =====
-- terry: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_shoot')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HK');
UPDATE preset_aliases SET alias_text = 'MP>HK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5HK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_dunk')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HK>HK');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_drive')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP');
UPDATE preset_aliases SET alias_text = 'MP>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'passing_sway')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MK');
UPDATE preset_aliases SET alias_text = 'MP>MK>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MK~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_lariat')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MK>MP');
UPDATE preset_aliases SET alias_text = 'MP>MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_knee')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MK>MK');
UPDATE preset_aliases SET alias_text = '2MK>2HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MK~2HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fire_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK>2HK');
UPDATE preset_aliases SET alias_text = 'MP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_shoot');
UPDATE preset_aliases SET alias_text = 'MP>HK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5HK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_dunk');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'power_drive');
UPDATE preset_aliases SET alias_text = 'MP>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'passing_sway');
UPDATE preset_aliases SET alias_text = 'MP>MK>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MK~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_lariat');
UPDATE preset_aliases SET alias_text = 'MP>MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_knee');
UPDATE preset_aliases SET alias_text = '2MK>2HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MK~2HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fire_kick');

-- ===== sagat =====
-- sagat: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_sting')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HK');
UPDATE preset_aliases SET alias_text = '2MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_slash')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MP>HP');
UPDATE preset_aliases SET alias_text = '2MP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_rise')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MP>HK');
UPDATE preset_aliases SET alias_text = 'MK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'middle_step_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>HK');
UPDATE preset_aliases SET alias_text = 'HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_sting');
UPDATE preset_aliases SET alias_text = '2MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_slash');
UPDATE preset_aliases SET alias_text = '2MP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tiger_rise');
UPDATE preset_aliases SET alias_text = 'MK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'middle_step_kick');

-- ===== ryu =====
-- ryu: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_double_strike')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HK');
UPDATE preset_aliases SET alias_text = 'MP>LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5LK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>LK');
UPDATE preset_aliases SET alias_text = 'MP>LK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5LK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>LK>HK');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214K');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku_od');
UPDATE preset_aliases SET alias_text = 'HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_double_strike');
UPDATE preset_aliases SET alias_text = 'MP>LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5LK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike_2hits');
UPDATE preset_aliases SET alias_text = 'MP>LK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5LK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fuwa_triple_strike');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku');

-- ===== rashid =====
-- rashid: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'rising_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HK');
UPDATE preset_aliases SET alias_text = '8HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.8HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_shot')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '8HK');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_heavy');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_light');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_medium');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'arabian_skyhigh_od');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'blitz_strike');
UPDATE preset_aliases SET alias_text = 'MP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'rising_kick');
UPDATE preset_aliases SET alias_text = '8HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.8HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_shot');

-- ===== marisa =====
-- marisa: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '6MP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6MP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_thrust')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MP>HK');
UPDATE preset_aliases SET alias_text = '6MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_swipe')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MP>HP');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'medium_two_hitter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = '3HP>3HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '3HP~3HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'malleus_breaker')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '3HP>3HP');
UPDATE preset_aliases SET alias_text = 'LP>LP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5LP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'light_two_hitter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>LP');
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'heavy_two_hitter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HP');
UPDATE preset_aliases SET alias_text = '6HK>6HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HK~6HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'falx_crusher')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HK>6HK');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'caelum_arc');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2HP(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'caelum_arc_holding');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.HK(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_kick_holding');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.HP(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'jumping_heavy_punch_holding');
UPDATE preset_aliases SET alias_text = '6MP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6MP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_thrust');
UPDATE preset_aliases SET alias_text = '6MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'novacula_swipe');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'medium_two_hitter');
UPDATE preset_aliases SET alias_text = '3HP>3HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '3HP~3HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'malleus_breaker');
UPDATE preset_aliases SET alias_text = 'LP>LP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5LP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'light_two_hitter');
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'heavy_two_hitter');
UPDATE preset_aliases SET alias_text = '6HK>6HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HK~6HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'falx_crusher');

-- ===== manon =====
-- manon: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'temps_lie')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HP');
UPDATE preset_aliases SET alias_text = '4MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'en_haut')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MK>MK');
UPDATE preset_aliases SET alias_text = '2HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'allonge')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HP>HP');
UPDATE preset_aliases SET alias_text = 'MP>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'a_terre')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MK');
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'temps_lie');
UPDATE preset_aliases SET alias_text = '4MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'en_haut');
UPDATE preset_aliases SET alias_text = '2HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'allonge');
UPDATE preset_aliases SET alias_text = 'MP>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'a_terre');

-- ===== mai =====
-- mai: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '4HK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4HK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hoshi_kujaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HK>HK');
UPDATE preset_aliases SET alias_text = 'LK>LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LK~5LK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LK>LK');
UPDATE preset_aliases SET alias_text = 'LK>LK>LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LK~5LK~5LK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LK>LK>LK');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236236K (SA2)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_air_chou_hissatsu_shinobi_bachi');
UPDATE preset_aliases SET alias_text = '4HK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4HK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hoshi_kujaku');
UPDATE preset_aliases SET alias_text = 'LK>LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LK~5LK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku_2hits');
UPDATE preset_aliases SET alias_text = 'LK>LK>LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LK~5LK~5LK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hien_ren_kyaku');

-- ===== m_bison =====
-- m_bison: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>2HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~2HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_spear')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>2HK');
UPDATE preset_aliases SET alias_text = 'MP>6HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~6HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_hammer')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>6HP');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hell_attack')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = 'MP>2HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~2HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_spear');
UPDATE preset_aliases SET alias_text = 'MP>6HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~6HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shadow_hammer');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hell_attack');

-- ===== luke =====
-- luke: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'LP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP');
UPDATE preset_aliases SET alias_text = 'LP>MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP>HP');
UPDATE preset_aliases SET alias_text = 'MP>MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_3hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP>MP');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = 'MP>MP>MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MP~5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP>MP>MP');
UPDATE preset_aliases SET alias_text = '2MK>2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MK~2HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'nose_breaker')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK>2HP');
UPDATE preset_aliases SET alias_text = '6HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_impact')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP>HP');
UPDATE preset_aliases SET alias_text = '214P(hold)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.214P(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle_holding')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214P(hold)');
UPDATE preset_aliases SET alias_text = '214P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.214P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214P');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle_od');
UPDATE preset_aliases SET alias_text = 'LP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact_2hits');
UPDATE preset_aliases SET alias_text = 'LP>MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_impact');
UPDATE preset_aliases SET alias_text = 'MP>MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_3hits');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo_2hits');
UPDATE preset_aliases SET alias_text = 'MP>MP>MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MP~5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'snapback_combo');
UPDATE preset_aliases SET alias_text = '2MK>2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MK~2HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'nose_breaker');
UPDATE preset_aliases SET alias_text = '6HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_impact');
UPDATE preset_aliases SET alias_text = '214P(hold)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214P(hold)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle_holding');
UPDATE preset_aliases SET alias_text = '214P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_flash_knuckle');

-- ===== lily =====
-- lily: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_arrow')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = '6HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP>HP');
UPDATE preset_aliases SET alias_text = '6HP>HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HP~5HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP>HP>HP');
UPDATE preset_aliases SET alias_text = 'P+P+P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.P+P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive_od')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'P+P+P');
UPDATE preset_aliases SET alias_text = 'P+P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'P+P');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'great_spin');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236236K (SA2)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_soaring_thunderbird');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_arrow');
UPDATE preset_aliases SET alias_text = '6HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm_2hits');
UPDATE preset_aliases SET alias_text = '6HP>HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HP~5HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'desert_storm');
UPDATE preset_aliases SET alias_text = 'P+P+P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.P+P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive_od');
UPDATE preset_aliases SET alias_text = 'P+P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'condor_dive');

-- ===== kimberly =====
-- kimberly: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_tiger_fangs')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP');
UPDATE preset_aliases SET alias_text = 'LP>MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_3hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP>HP');
UPDATE preset_aliases SET alias_text = 'LP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP');
UPDATE preset_aliases SET alias_text = 'LP>MP>HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5MP~5HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP>HP>HK');
UPDATE preset_aliases SET alias_text = 'LP>MP>2HP>2HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5MP~2HP~2HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_throw')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP>2HP>2HK');
UPDATE preset_aliases SET alias_text = 'LP>MP>2HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5MP~2HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_3hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP>2HP');
UPDATE preset_aliases SET alias_text = 'LP>MP>2HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5MP~2HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP>2HP>HK');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_bushin_senpukyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214K');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_bushin_senpukyaku_od');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'elbow_drop');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214214P (SA2)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_soaring_bushin_scramble');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_tiger_fangs');
UPDATE preset_aliases SET alias_text = 'LP>MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_3hits');
UPDATE preset_aliases SET alias_text = 'LP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes_2hits');
UPDATE preset_aliases SET alias_text = 'LP>MP>HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5MP~5HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_prism_strikes');
UPDATE preset_aliases SET alias_text = 'LP>MP>2HP>2HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5MP~2HP~2HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_throw');
UPDATE preset_aliases SET alias_text = 'LP>MP>2HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5MP~2HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain_3hits');
UPDATE preset_aliases SET alias_text = 'LP>MP>2HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5MP~2HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bushin_hellchain');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_bushin_senpukyaku');

-- ===== ken =====
-- ken: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>MK');
UPDATE preset_aliases SET alias_text = 'MK>MK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MK~5MK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>MK>HK');
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'chin_buster')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214K');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku_od');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'forward_step_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'quick_dash_tatsumaki_senpu_kyaku');
UPDATE preset_aliases SET alias_text = 'MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks_2hits');
UPDATE preset_aliases SET alias_text = 'MK>MK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MK~5MK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'triple_flash_kicks');
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'chin_buster');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_senpu_kyaku');

-- ===== juri =====
-- juri: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shiku_sen')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214K');
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK');
UPDATE preset_aliases SET alias_text = 'MP>4HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~4HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'death_crest')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>4HP>HP');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shiku_sen_od');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'shiku_sen');
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');
UPDATE preset_aliases SET alias_text = 'MP>4HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~4HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'death_crest');

-- ===== jp =====
-- jp: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HK>HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5HK~5HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_mid')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK>HP>HP');
UPDATE preset_aliases SET alias_text = 'HK>HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5HK~5HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_low')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK>HP>HK');
UPDATE preset_aliases SET alias_text = 'HK>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5HK~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK>HP');
UPDATE preset_aliases SET alias_text = '4MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'grom_strelka')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MP>MP');
UPDATE preset_aliases SET alias_text = 'HK>HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5HK~5HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_mid');
UPDATE preset_aliases SET alias_text = 'HK>HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5HK~5HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant_low');
UPDATE preset_aliases SET alias_text = 'HK>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5HK~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zilant');
UPDATE preset_aliases SET alias_text = '4MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'grom_strelka');

-- ===== jamie =====
-- jamie: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '2HK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2HK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HK>HK');
UPDATE preset_aliases SET alias_text = '2HK>HK>P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2HK~5HK~5P(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HK>HK>P');
UPDATE preset_aliases SET alias_text = '214K+K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_od')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214K+K');
UPDATE preset_aliases SET alias_text = '214MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_medium')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214MK');
UPDATE preset_aliases SET alias_text = '214LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_light')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214LK');
UPDATE preset_aliases SET alias_text = '214HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_heavy')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214HK');
UPDATE preset_aliases SET alias_text = '4HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'intoxicated_assault_1hit')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HP>HP');
UPDATE preset_aliases SET alias_text = '6MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MK>MK');
UPDATE preset_aliases SET alias_text = '6MK>MK>P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6MK~5MK~5P(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MK>MK>P');
UPDATE preset_aliases SET alias_text = '6HK>4HK>P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HK~4HK~5P(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_3_immediate')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HK>4HK>P');
UPDATE preset_aliases SET alias_text = '6HK>4HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HK~4HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_2_retreat')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HK>4HK');
UPDATE preset_aliases SET alias_text = '4HP>HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4HP~5HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_3_intoxicated_assault')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HP>HP>HK');
UPDATE preset_aliases SET alias_text = 'LP>LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5LK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>LK');
UPDATE preset_aliases SET alias_text = 'LP>LK>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5LK~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>LK>MP');
UPDATE preset_aliases SET alias_text = '2HK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2HK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway_2hits');
UPDATE preset_aliases SET alias_text = '2HK>HK>P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2HK~5HK~5P(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_sway');
UPDATE preset_aliases SET alias_text = '214K+K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_od');
UPDATE preset_aliases SET alias_text = '214MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_medium');
UPDATE preset_aliases SET alias_text = '214LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_light');
UPDATE preset_aliases SET alias_text = '214HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_dive_kick_heavy');
UPDATE preset_aliases SET alias_text = '4HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'intoxicated_assault_1hit');
UPDATE preset_aliases SET alias_text = '6MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick_2hits');
UPDATE preset_aliases SET alias_text = '6MK>MK>P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6MK~5MK~5P(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'full_moon_kick');
UPDATE preset_aliases SET alias_text = '6HK>4HK>P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HK~4HK~5P(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_3_immediate');
UPDATE preset_aliases SET alias_text = '6HK>4HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HK~4HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_4_ransui_haze_2_retreat');
UPDATE preset_aliases SET alias_text = '4HP>HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4HP~5HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drink_level_3_intoxicated_assault');
UPDATE preset_aliases SET alias_text = 'LP>LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5LK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes_2hits');
UPDATE preset_aliases SET alias_text = 'LP>LK>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5LK~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bitter_strikes');

-- ===== ingrid =====
-- ingrid: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5HK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'satelite_leap')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK>HK');
UPDATE preset_aliases SET alias_text = 'MP>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'pretty_heel_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MK');
UPDATE preset_aliases SET alias_text = '4HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_uppercut')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4HP>HP');
UPDATE preset_aliases SET alias_text = '4MK>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4MK~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'glowing_touch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MK>HP');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_light_neutral');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214MP|214HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_lv1_neutral');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_lv1_neutral_od');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'solar_burst_lv2_neutral');
UPDATE preset_aliases SET alias_text = 'HK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5HK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'satelite_leap');
UPDATE preset_aliases SET alias_text = 'MP>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'pretty_heel_kick');
UPDATE preset_aliases SET alias_text = '4HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'luminous_uppercut');
UPDATE preset_aliases SET alias_text = '4MK>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4MK~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'glowing_touch');

-- ===== guile =====
-- guile: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>4HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~4HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'recoil_cannon')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>4HP');
UPDATE preset_aliases SET alias_text = '2HK>3HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2HK~3HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_cutter')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HK>3HK');
UPDATE preset_aliases SET alias_text = '2MK>6MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MK~6MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drake_fang')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK>6MP');
UPDATE preset_aliases SET alias_text = '2MP>2MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MP~2MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_shot')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MP>2MP');
UPDATE preset_aliases SET alias_text = 'MP>4HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~4HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'recoil_cannon');
UPDATE preset_aliases SET alias_text = '2HK>3HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2HK~3HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'phantom_cutter');
UPDATE preset_aliases SET alias_text = '2MK>6MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MK~6MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drake_fang');
UPDATE preset_aliases SET alias_text = '2MP>2MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MP~2MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_shot');

-- ===== elena =====
-- elena: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'turning_tail')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HP');
UPDATE preset_aliases SET alias_text = '6HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP>HP');
UPDATE preset_aliases SET alias_text = '6HP>HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HP~5HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP>HP>HP');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'starling_beak')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = 'LP>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.LP~j.MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_raid')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MK');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.MP~j.HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'raptor_range')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP');
UPDATE preset_aliases SET alias_text = 'MK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hind_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>HK');
UPDATE preset_aliases SET alias_text = '6MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'handstand_whip')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6MK>MK');
UPDATE preset_aliases SET alias_text = '2MK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2MK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fluttering_lark')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2MK>HK');
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'turning_tail');
UPDATE preset_aliases SET alias_text = '6HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap_2hits');
UPDATE preset_aliases SET alias_text = '6HP>HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HP~5HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'trunk_slap');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'starling_beak');
UPDATE preset_aliases SET alias_text = 'LP>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.LP~j.MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_raid');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.MP~j.HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'raptor_range');
UPDATE preset_aliases SET alias_text = 'MK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hind_kick');
UPDATE preset_aliases SET alias_text = '6MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'handstand_whip');
UPDATE preset_aliases SET alias_text = '2MK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2MK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'fluttering_lark');

-- ===== ed =====
-- ed: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '2HK>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2HK~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'low_smash_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2HK>HP');
UPDATE preset_aliases SET alias_text = 'MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>MK');
UPDATE preset_aliases SET alias_text = 'MK>MK>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MK~5MK~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>MK>HP');
UPDATE preset_aliases SET alias_text = 'LK>LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LK~5LK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LK>LK');
UPDATE preset_aliases SET alias_text = 'LK>LK>LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LK~5LK~5LK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LK>LK>LK');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'body_blow_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP');
UPDATE preset_aliases SET alias_text = '2HK>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2HK~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'low_smash_combination');
UPDATE preset_aliases SET alias_text = 'MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination_2hits');
UPDATE preset_aliases SET alias_text = 'MK>MK>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MK~5MK~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hitman_combination');
UPDATE preset_aliases SET alias_text = 'LK>LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LK~5LK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination_2hits');
UPDATE preset_aliases SET alias_text = 'LK>LK>LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LK~5LK~5LK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flicker_combination');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'body_blow_combination');

-- ===== e_honda =====
-- e_honda: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>3HK>2HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~3HK~2HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume_sumo_spirit')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>3HK>2HK');
UPDATE preset_aliases SET alias_text = 'MP>3HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~3HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>3HK');
UPDATE preset_aliases SET alias_text = 'HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'nj.HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP');
UPDATE preset_aliases SET alias_text = 'LP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_slaps')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MP');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_sumo_press');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'DR > j.2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'rush_flying_sumo_press');
UPDATE preset_aliases SET alias_text = 'MP>3HK>2HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~3HK~2HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume_sumo_spirit');
UPDATE preset_aliases SET alias_text = 'MP>3HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~3HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'toko_shizume');
UPDATE preset_aliases SET alias_text = 'HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'nj.HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch');
UPDATE preset_aliases SET alias_text = 'LP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'double_slaps');

-- ===== dhalsim =====
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_yoga_float');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.6P+P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_yoga_teleport');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'drill_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'heavy_drill_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.4K+K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'k_aerial_yoga_teleport_backward');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.6K+K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'k_aerial_yoga_teleport_forward');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'medium_drill_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.4P+P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'p_aerial_yoga_teleport_backward');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.63214HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_heavy');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.63214LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_light');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.63214MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_medium');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.63214P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_comet_od');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'yoga_mummy');

-- ===== dee_jay =====
-- dee_jay: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'LP>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MK');
UPDATE preset_aliases SET alias_text = 'LP>MK>MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>MK>MK');
UPDATE preset_aliases SET alias_text = 'MP>MP>4HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MP~4HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_feint')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP>4HP');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = 'MP>MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP>HP');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP');
UPDATE preset_aliases SET alias_text = 'MP>HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP>HK');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'knee_shot');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.MP~j.HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'party_in_the_air');
UPDATE preset_aliases SET alias_text = 'LP>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo_2hits');
UPDATE preset_aliases SET alias_text = 'LP>MK>MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5MK~5MK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'threebeat_combo');
UPDATE preset_aliases SET alias_text = 'MP>MP>4HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MP~4HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_feint');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance_2hits');
UPDATE preset_aliases SET alias_text = 'MP>MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'funky_dance');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special_2hits');
UPDATE preset_aliases SET alias_text = 'MP>HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'dee_jay_special');

-- ===== chun_li =====
-- chun_li: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.HP~j.HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_eagle_punches')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HP');
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_heavy');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_light');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_medium');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_hundred_lightning_kicks_od');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236236P (SA1)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa1_aerial_kikosho');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tenku_kick');
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.HP~j.HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'soaring_eagle_punches');
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');

-- ===== cammy =====
-- cammy: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'swing_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HK');
UPDATE preset_aliases SET alias_text = '4MP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '4MP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'lift_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '4MP>HK');
UPDATE preset_aliases SET alias_text = '214K+K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_od')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214K+K');
UPDATE preset_aliases SET alias_text = '214MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_medium')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214MK');
UPDATE preset_aliases SET alias_text = '214LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_light')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214LK');
UPDATE preset_aliases SET alias_text = '214HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_heavy')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214HK');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214214P (SA2)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa2_aerial_killer_bee_spin');
UPDATE preset_aliases SET alias_text = 'HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'swing_combination');
UPDATE preset_aliases SET alias_text = '4MP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '4MP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'lift_combination');
UPDATE preset_aliases SET alias_text = '214K+K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_od');
UPDATE preset_aliases SET alias_text = '214MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_medium');
UPDATE preset_aliases SET alias_text = '214LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_light');
UPDATE preset_aliases SET alias_text = '214HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'cannon_strike_heavy');

-- ===== c_viper =====
-- c_viper: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HK');
UPDATE preset_aliases SET alias_text = 'MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'hj.MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP');
UPDATE preset_aliases SET alias_text = 'MK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'hj.MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK');
UPDATE preset_aliases SET alias_text = 'LP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'hj.LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP');
UPDATE preset_aliases SET alias_text = 'LK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'hj.LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LK');
UPDATE preset_aliases SET alias_text = 'HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'hj.HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_heavy_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_heavy');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_light');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_medium');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_burning_kick_od');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'hj.236HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_heavy_aerial_burning_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'hj.236LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_light_aerial_burning_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'hj.236MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_medium_aerial_burning_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'hj.236K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jump_od_aerial_burning_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'hj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_heavy_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'hj.nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_neutral_heavy_kick');
UPDATE preset_aliases SET alias_text = 'HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'nj.HK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_kick');
UPDATE preset_aliases SET alias_text = 'MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'hj.MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_punch');
UPDATE preset_aliases SET alias_text = 'MK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'hj.MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_medium_kick');
UPDATE preset_aliases SET alias_text = 'LP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'hj.LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_punch');
UPDATE preset_aliases SET alias_text = 'LK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'hj.LK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_light_kick');
UPDATE preset_aliases SET alias_text = 'HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'hj.HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'high_jumping_heavy_punch');

-- ===== blanka =====
-- blanka: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'nj.HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.[4]6HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_heavy');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.[4]6LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_light');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.[4]6MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_medium');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.[4]6P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_rolling_attack_od');
UPDATE preset_aliases SET alias_text = 'HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'nj.HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'neutral_jumping_heavy_punch');

-- ===== alex =====
-- alex: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = '2LK>2HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '2LK~2HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'twisted_drop')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '2LK>2HK');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'palm_strikes')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>HP');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'flying_cross_chop');
UPDATE preset_aliases SET alias_text = '2LK>2HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '2LK~2HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'twisted_drop');
UPDATE preset_aliases SET alias_text = 'MP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'palm_strikes');

-- ===== akuma =====
-- akuma: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'viscera_piercer')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MP>MP');
UPDATE preset_aliases SET alias_text = '236236K (SA1)'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.236236K (SA1)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa1_tenma_gozanku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '236236K (SA1)');
UPDATE preset_aliases SET alias_text = '6HP>6HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HP~6HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination_2hits')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP>6HP');
UPDATE preset_aliases SET alias_text = '6HP>6HP>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '6HP~6HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '6HP>6HP>HK');
UPDATE preset_aliases SET alias_text = '236P'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.236P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'demon_gou_zanku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '236P');
UPDATE preset_aliases SET alias_text = 'MK>HK'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5MK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bone_crusher_axe_kick')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'MK>HK');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_zanku_kyaku')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = '214K');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214K+K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_zanku_kyaku_od');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'demon_gou_rasen');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2MK'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'tenmaku_blade_kick');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_heavy');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236LP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_light');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236MP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_medium');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236P+P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'zanku_hadoken_od');
UPDATE preset_aliases SET alias_text = 'MP>MP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MP~5MP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'viscera_piercer');
UPDATE preset_aliases SET alias_text = '236236K (SA1)'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236236K (SA1)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'sa1_tenma_gozanku');
UPDATE preset_aliases SET alias_text = '6HP>6HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HP~6HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination_2hits');
UPDATE preset_aliases SET alias_text = '6HP>6HP>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '6HP~6HP~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'kikoku_combination');
UPDATE preset_aliases SET alias_text = '236P'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.236P'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'demon_gou_zanku');
UPDATE preset_aliases SET alias_text = 'MK>HK'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5MK~5HK(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'bone_crusher_axe_kick');
UPDATE preset_aliases SET alias_text = '214K'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.214K'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'aerial_tatsumaki_zanku_kyaku');

-- ===== aki =====
-- aki: カスタムプリセット(up が書き換えた値のままの行)
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'qiong_qi')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'HP>HP');
UPDATE preset_aliases SET alias_text = 'LP>LP'
    WHERE preset_id IN (SELECT id FROM presets WHERE is_builtin = 0 AND base_preset_code = 'numeric') AND alias_text = '5LP~5LP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hun_dun')
      AND NOT EXISTS (SELECT 1 FROM preset_aliases o WHERE o.preset_id = preset_aliases.preset_id
          AND o.character_id IS preset_aliases.character_id AND o.alias_text = 'LP>LP');
DELETE FROM preset_aliases
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = 'j.2HP'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'gong_fu');
UPDATE preset_aliases SET alias_text = 'HP>HP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5HP~5HP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'qiong_qi');
UPDATE preset_aliases SET alias_text = 'LP>LP'
    WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND alias_text = '5LP~5LP(TC)'
      AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = 'hun_dun');

