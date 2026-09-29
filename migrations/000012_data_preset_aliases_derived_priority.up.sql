-- 000012_data_preset_aliases_derived_priority.up.sql
-- M48-08(CHANGE-256): 組み込みプリセット numeric / srk の表記を、派生技にも付け、被ったら優先の 1 つだけ残す規則で足す。
-- 本ファイルは internal/seedgen の GenerateAliasDelta が character_data/*.csv から生成した成果物(手編集しない)。
--   再生成: TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestM4808_
-- 足すのは「新しい規則の出力 − 旧規則の出力(＝000008 の numeric / srk の行)」だけである。既存の行は 1 行も変えない。
-- ★カスタムプリセットには足さない(開発者決定)。表示は base_preset_code の組み込みへ戻って引くため新しい表記は出る。

-- ===== preset numeric =====
-- 000012_data_preset_aliases_derived_priority.up.sql の numeric の塊(cmd/seedgen ではなく生成器のテストが生成する。手編集しない)。

-- ===== aki (6 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'crouching_heavy_punch' AS code, '2HP' AS alias_text
  UNION ALL SELECT 'entrapment', 'LP+LK'
  UNION ALL SELECT 'heel_strike', 'K'
  UNION ALL SELECT 'nightshade_chaser_od', '6P'
  UNION ALL SELECT 'rush_crouching_heavy_punch', 'DR > 2HP'
  UNION ALL SELECT 'venomous_fang', 'P'
) AS v
WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== akuma (23 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'adamant_flame_heavy' AS code, '214HP>6P' AS alias_text
  UNION ALL SELECT 'adamant_flame_light', '214LP>6P'
  UNION ALL SELECT 'adamant_flame_medium', '214MP>6P'
  UNION ALL SELECT 'adamant_flame_od', '214P+P>6P'
  UNION ALL SELECT 'aerial_tatsumaki_zanku_kyaku', '214K'
  UNION ALL SELECT 'bone_crusher_axe_kick', 'MK>HK'
  UNION ALL SELECT 'demon_blade_kick_od', 'K'
  UNION ALL SELECT 'demon_gou_zanku', '236P'
  UNION ALL SELECT 'demon_guillotine_od', 'P'
  UNION ALL SELECT 'demon_swoop_od', '[2]'
  UNION ALL SELECT 'gou_hadoken_heavy', '236HP'
  UNION ALL SELECT 'gou_hadoken_holding_heavy', '236HP(hold)'
  UNION ALL SELECT 'gou_hadoken_holding_light', '236LP(hold)'
  UNION ALL SELECT 'gou_hadoken_holding_medium', '236MP(hold)'
  UNION ALL SELECT 'gou_hadoken_holding_od', '236P+P(hold)'
  UNION ALL SELECT 'gou_hadoken_light', '236LP'
  UNION ALL SELECT 'gou_hadoken_medium', '236MP'
  UNION ALL SELECT 'gou_hadoken_od', '236P+P'
  UNION ALL SELECT 'kikoku_combination', '6HP>6HP>HK'
  UNION ALL SELECT 'kikoku_combination_2hits', '6HP>6HP'
  UNION ALL SELECT 'oboro_throw', 'LP+LK'
  UNION ALL SELECT 'sa1_tenma_gozanku', '236236K (SA1)'
  UNION ALL SELECT 'viscera_piercer', 'MP>MP'
) AS v
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== alex (25 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'air_stampede' AS code, 'MK' AS alias_text
  UNION ALL SELECT 'crouching_heavy_punch', '2HP'
  UNION ALL SELECT 'heavy_lariat', 'HP'
  UNION ALL SELECT 'heavy_slashing_elbow', '6HP'
  UNION ALL SELECT 'hyper_takedown', 'LP+LK'
  UNION ALL SELECT 'light_slashing_elbow', '6LP'
  UNION ALL SELECT 'palm_jab', 'LP'
  UNION ALL SELECT 'palm_strikes', 'MP>HP'
  UNION ALL SELECT 'power_drop', '63214P'
  UNION ALL SELECT 'rush_air_stampede', 'DR > MK'
  UNION ALL SELECT 'rush_crouching_heavy_punch', 'DR > 2HP'
  UNION ALL SELECT 'rush_heavy_lariat', 'DR > HP'
  UNION ALL SELECT 'rush_heavy_slashing_elbow', 'DR > 6HP'
  UNION ALL SELECT 'rush_hyper_takedown', 'DR > LP+LK'
  UNION ALL SELECT 'rush_light_slashing_elbow', 'DR > 6LP'
  UNION ALL SELECT 'rush_palm_jab', 'DR > LP'
  UNION ALL SELECT 'rush_shoulder_launcher', 'DR > MP'
  UNION ALL SELECT 'rush_sweep_combination_1hit', 'DR > HK'
  UNION ALL SELECT 'rush_tactical_hop', 'DR > LK'
  UNION ALL SELECT 'sa2_omega_wing_buster', 'P+P (SA2)'
  UNION ALL SELECT 'shoulder_launcher', 'MP'
  UNION ALL SELECT 'sweep_combination', 'HK>HK'
  UNION ALL SELECT 'sweep_combination_1hit', 'HK'
  UNION ALL SELECT 'tactical_hop', 'LK'
  UNION ALL SELECT 'twisted_drop', '2LK>2HK'
) AS v
WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== blanka (16 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'raid_jump' AS code, 'K' AS alias_text
  UNION ALL SELECT 'rolling_attack_heavy', '[4]6HP'
  UNION ALL SELECT 'rolling_attack_light', '[4]6LP'
  UNION ALL SELECT 'rolling_attack_medium', '[4]6MP'
  UNION ALL SELECT 'rolling_attack_od', '[4]6P+P'
  UNION ALL SELECT 'rolling_cannon', '1P'
  UNION ALL SELECT 'rolling_cannon_back', '4P'
  UNION ALL SELECT 'rolling_cannon_down', '2P'
  UNION ALL SELECT 'rolling_cannon_down_forward', '3P'
  UNION ALL SELECT 'rolling_cannon_forward', '6P'
  UNION ALL SELECT 'rolling_cannon_up', '8P'
  UNION ALL SELECT 'rolling_cannon_up_back', '7P'
  UNION ALL SELECT 'rolling_cannon_up_forward', '9P'
  UNION ALL SELECT 'rush_raid_jump', 'DR > K'
  UNION ALL SELECT 'rush_wild_lift', 'DR > P'
  UNION ALL SELECT 'wild_lift', 'P'
) AS v
WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== c_viper (11 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'double_burn' AS code, 'K+K' AS alias_text
  UNION ALL SELECT 'focus_force_holding', '214K(hold)'
  UNION ALL SELECT 'focus_force_holding_od', '214K+K(hold)'
  UNION ALL SELECT 'high_jumping_heavy_punch', 'HP'
  UNION ALL SELECT 'high_jumping_light_kick', 'LK'
  UNION ALL SELECT 'high_jumping_light_punch', 'LP'
  UNION ALL SELECT 'high_jumping_medium_kick', 'MK'
  UNION ALL SELECT 'high_jumping_medium_punch', 'MP'
  UNION ALL SELECT 'knuckled_pursuit', 'P+P'
  UNION ALL SELECT 'thunder_dash_feint_light', 'K'
  UNION ALL SELECT 'tracer_combination_light', '6P+P'
) AS v
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== cammy (9 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'cannon_spike_holding_heavy' AS code, '623HK(hold)' AS alias_text
  UNION ALL SELECT 'cannon_strike_light_hooligan_combination', 'K'
  UNION ALL SELECT 'hooligan_combination_holding_heavy', '236HP(hold)'
  UNION ALL SELECT 'lift_combination', '4MP>HK'
  UNION ALL SELECT 'reverse_edge_light_hooligan_combination', '2K'
  UNION ALL SELECT 'sa2_killer_bee_spin', '214214P (SA2)'
  UNION ALL SELECT 'silent_step_light', 'P'
  UNION ALL SELECT 'spiral_arrow_holding_heavy', '236HK(hold)'
  UNION ALL SELECT 'swing_combination', 'HP>HK'
) AS v
WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== chun_li (11 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'forward_strike' AS code, 'LK' AS alias_text
  UNION ALL SELECT 'hundred_lightning_kicks_heavy', '236HK'
  UNION ALL SELECT 'hundred_lightning_kicks_light', '236LK'
  UNION ALL SELECT 'hundred_lightning_kicks_medium', '236MK'
  UNION ALL SELECT 'hundred_lightning_kicks_od', '236K+K'
  UNION ALL SELECT 'lotus_fist', 'HP'
  UNION ALL SELECT 'orchid_palm', 'LP'
  UNION ALL SELECT 'sa1_kikosho', '236236P (SA1)'
  UNION ALL SELECT 'senpu_kick', 'MK'
  UNION ALL SELECT 'snake_strike', 'MP'
  UNION ALL SELECT 'soaring_eagle_punches', 'HP>HP'
) AS v
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== dee_jay (16 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'crouching_light_kick' AS code, '2LK' AS alias_text
  UNION ALL SELECT 'dee_jay_special', 'MP>HP>HK'
  UNION ALL SELECT 'dee_jay_special_2hits', 'MP>HP'
  UNION ALL SELECT 'funky_dance', 'MP>MP>HP'
  UNION ALL SELECT 'funky_dance_2hits', 'MP>MP'
  UNION ALL SELECT 'funky_dance_feint', 'MP>MP>4HP'
  UNION ALL SELECT 'funky_slicer_od', 'LK'
  UNION ALL SELECT 'juggling_dash_od', '6P'
  UNION ALL SELECT 'juggling_sway_od', '4P'
  UNION ALL SELECT 'maximum_strike_od', 'HK'
  UNION ALL SELECT 'rush_crouching_light_kick', 'DR > 2LK'
  UNION ALL SELECT 'sa2_climactic_strike', 'HP (SA2)'
  UNION ALL SELECT 'sa2_encore_beat', 'HK (SA2)'
  UNION ALL SELECT 'threebeat_combo', 'LP>MK>MK'
  UNION ALL SELECT 'threebeat_combo_2hits', 'LP>MK'
  UNION ALL SELECT 'waning_moon_od', 'MK'
) AS v
WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== dhalsim (9 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'k_yoga_teleport_backward' AS code, '4K+K+K' AS alias_text
  UNION ALL SELECT 'k_yoga_teleport_forward', '6K+K+K'
  UNION ALL SELECT 'p_yoga_teleport_backward', '4P+P+P'
  UNION ALL SELECT 'sa2_yoga_sunburst_holding', '214214K(hold) (SA2)'
  UNION ALL SELECT 'yoga_flame_heavy', '63214HP'
  UNION ALL SELECT 'yoga_flame_light', '63214LP'
  UNION ALL SELECT 'yoga_flame_medium', '63214MP'
  UNION ALL SELECT 'yoga_flame_od', '63214P+P'
  UNION ALL SELECT 'yoga_teleport', '6P+P+P'
) AS v
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== e_honda (6 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'crouching_medium_kick' AS code, '2MK' AS alias_text
  UNION ALL SELECT 'rush_crouching_medium_kick', 'DR > 2MK'
  UNION ALL SELECT 'taiho_cannon_lift_od', '2P'
  UNION ALL SELECT 'teppo_triple_slap_1hit_od', 'P'
  UNION ALL SELECT 'teppo_triple_slap_od', 'P>P'
  UNION ALL SELECT 'toko_shizume_sumo_spirit', 'MP>3HK>2HK'
) AS v
WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== ed (9 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'body_blow_combination' AS code, 'MP>HP' AS alias_text
  UNION ALL SELECT 'cobra_punch', '6HP'
  UNION ALL SELECT 'flicker_combination', 'LK>LK>LK'
  UNION ALL SELECT 'flicker_combination_2hits', 'LK>LK'
  UNION ALL SELECT 'hitman_combination', 'MK>MK>HP'
  UNION ALL SELECT 'hitman_combination_2hits', 'MK>MK'
  UNION ALL SELECT 'kill_switch_break', '6P'
  UNION ALL SELECT 'low_smash_combination', '2HK>HP'
  UNION ALL SELECT 'rush_cobra_punch', 'DR > 6HP'
) AS v
WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== elena (18 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'fluttering_lark' AS code, '2MK>HK' AS alias_text
  UNION ALL SELECT 'handstand_whip', '6MK>MK'
  UNION ALL SELECT 'hind_kick', 'MK>HK'
  UNION ALL SELECT 'leopard_snap_od', '6LK'
  UNION ALL SELECT 'lynx_whirl_light', '6LP'
  UNION ALL SELECT 'lynx_whirl_medium', '6MP'
  UNION ALL SELECT 'lynx_whirl_od', '6P'
  UNION ALL SELECT 'mallet_smash_od', '6HK'
  UNION ALL SELECT 'moon_glider_heavy', '214HP>6P'
  UNION ALL SELECT 'moon_glider_light', '214LP>6P'
  UNION ALL SELECT 'moon_glider_medium', '214MP>6P'
  UNION ALL SELECT 'moon_glider_od', '214P+P>6P'
  UNION ALL SELECT 'raptor_range', 'MP>HP'
  UNION ALL SELECT 'soaring_raid', 'LP>MK'
  UNION ALL SELECT 'starling_beak', 'MP>MP'
  UNION ALL SELECT 'trunk_slap', '6HP>HP>HP'
  UNION ALL SELECT 'trunk_slap_2hits', '6HP>HP'
  UNION ALL SELECT 'turning_tail', 'HP>HP'
) AS v
WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== guile (8 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'double_shot' AS code, '2MP>2MP' AS alias_text
  UNION ALL SELECT 'drake_fang', '2MK>6MP'
  UNION ALL SELECT 'phantom_cutter', '2HK>3HK'
  UNION ALL SELECT 'recoil_cannon', 'MP>4HP'
  UNION ALL SELECT 'sonic_break_od', 'P'
  UNION ALL SELECT 'sonic_cross_light', '6LP'
  UNION ALL SELECT 'throw_back', '4LP+LK'
  UNION ALL SELECT 'throw_forward', '5/6LP+LK'
) AS v
WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== ingrid (10 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'glowing_touch' AS code, '4MK>HP' AS alias_text
  UNION ALL SELECT 'luminous_uppercut', '4HP>HP'
  UNION ALL SELECT 'pretty_heel_kick', 'MP>MK'
  UNION ALL SELECT 'sa1_shining_sun_lv2', '236236K(hold) (SA1)'
  UNION ALL SELECT 'sa2_order_of_the_sun_lv2', '214214P(hold) (SA2)'
  UNION ALL SELECT 'satelite_leap', 'HK>HK'
  UNION ALL SELECT 'sun_flare_light', '214LP'
  UNION ALL SELECT 'sun_flare_lv1', '214MP|214HP'
  UNION ALL SELECT 'sun_flare_lv1_od', '214P+P'
  UNION ALL SELECT 'sun_flare_lv2', '214HP'
) AS v
WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== jamie (35 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'bitter_strikes' AS code, 'LP>LK>MP' AS alias_text
  UNION ALL SELECT 'bitter_strikes_2hits', 'LP>LK'
  UNION ALL SELECT 'drink_level_1_standing_light_punch', 'LP'
  UNION ALL SELECT 'drink_level_3_intoxicated_assault', '4HP>HP>HK'
  UNION ALL SELECT 'drink_level_4_ransui_haze_2_retreat', '6HK>4HK'
  UNION ALL SELECT 'drink_level_4_ransui_haze_3_immediate', '6HK>4HK>P'
  UNION ALL SELECT 'forward_throw_drink', '5/6LP+LK>2LP'
  UNION ALL SELECT 'freeflow_kicks_2hit_heavy', '236HP>6K'
  UNION ALL SELECT 'freeflow_kicks_2hit_light', '236LP>6K'
  UNION ALL SELECT 'freeflow_kicks_2hit_medium', '236MP>6K'
  UNION ALL SELECT 'freeflow_kicks_2hit_od', '236P+P>6K'
  UNION ALL SELECT 'freeflow_kicks_heavy', '236HP>6K>6K'
  UNION ALL SELECT 'freeflow_kicks_light', '236LP>6K>6K'
  UNION ALL SELECT 'freeflow_kicks_medium', '236MP>6K>6K'
  UNION ALL SELECT 'freeflow_kicks_od', '236P+P>6K>6K'
  UNION ALL SELECT 'freeflow_strikes_1hit_heavy', '236HP'
  UNION ALL SELECT 'freeflow_strikes_1hit_light', '236LP'
  UNION ALL SELECT 'freeflow_strikes_1hit_medium', '236MP'
  UNION ALL SELECT 'freeflow_strikes_1hit_od', '236P+P'
  UNION ALL SELECT 'freeflow_strikes_2hits_heavy', '236HP>6P'
  UNION ALL SELECT 'freeflow_strikes_2hits_light', '236LP>6P'
  UNION ALL SELECT 'freeflow_strikes_2hits_medium', '236MP>6P'
  UNION ALL SELECT 'freeflow_strikes_2hits_od', '236P+P>6P'
  UNION ALL SELECT 'freeflow_strikes_heavy', '236HP>6P>6P'
  UNION ALL SELECT 'freeflow_strikes_light', '236LP>6P>6P'
  UNION ALL SELECT 'freeflow_strikes_medium', '236MP>6P>6P'
  UNION ALL SELECT 'freeflow_strikes_od', '236P+P>6P>6P'
  UNION ALL SELECT 'full_moon_kick', '6MK>MK>P'
  UNION ALL SELECT 'full_moon_kick_2hits', '6MK>MK'
  UNION ALL SELECT 'intoxicated_assault_1hit', '4HP>HP'
  UNION ALL SELECT 'phantom_sway', '2HK>HK>P'
  UNION ALL SELECT 'phantom_sway_2hits', '2HK>HK'
  UNION ALL SELECT 'rush_drink_level_1_standing_light_punch', 'DR > LP'
  UNION ALL SELECT 'swagger_hermit_punch', '214P>6P'
  UNION ALL SELECT 'swagger_hermit_punch_od', '214P+P>6P'
) AS v
WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== jp (5 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'departure_window' AS code, '214LP/MP' AS alias_text
  UNION ALL SELECT 'grom_strelka', '4MP>MP'
  UNION ALL SELECT 'zilant', 'HK>HP'
  UNION ALL SELECT 'zilant_low', 'HK>HP>HK'
  UNION ALL SELECT 'zilant_mid', 'HK>HP>HP'
) AS v
WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== juri (5 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'death_crest' AS code, 'MP>4HP>HP' AS alias_text
  UNION ALL SELECT 'death_crest_2hits', 'MP>4HP'
  UNION ALL SELECT 'fuhajin_od', '214K+K'
  UNION ALL SELECT 'sa2_feng_shui_engine_dash', 'P(hold) (SA2)'
  UNION ALL SELECT 'shiren_sen_od', 'K'
) AS v
WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== ken (12 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'chin_buster' AS code, 'MP>HP' AS alias_text
  UNION ALL SELECT 'emergency_stop', 'LK'
  UNION ALL SELECT 'gorai_axe_kick_od', '6MK'
  UNION ALL SELECT 'kasai_thrust_kick', '6K'
  UNION ALL SELECT 'kazekama_shin_kick_od', '6LK'
  UNION ALL SELECT 'quick_dash_dragonlash_kick', '623K'
  UNION ALL SELECT 'quick_dash_shoryuken', '623P'
  UNION ALL SELECT 'senka_snap_kick_od', '6HK'
  UNION ALL SELECT 'tatsumaki_senpu_kyaku_od', '214K+K'
  UNION ALL SELECT 'thunder_kick', 'MK'
  UNION ALL SELECT 'triple_flash_kicks', 'MK>MK>HK'
  UNION ALL SELECT 'triple_flash_kicks_2hits', 'MK>MK'
) AS v
WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== kimberly (18 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'bushin_hellchain' AS code, 'LP>MP>2HP>HK' AS alias_text
  UNION ALL SELECT 'bushin_hellchain_3hits', 'LP>MP>2HP'
  UNION ALL SELECT 'bushin_hellchain_throw', 'LP>MP>2HP>2HK'
  UNION ALL SELECT 'bushin_hojin_kick_od', 'K'
  UNION ALL SELECT 'bushin_prism_strikes', 'LP>MP>HP>HK'
  UNION ALL SELECT 'bushin_prism_strikes_2hits', 'LP>MP'
  UNION ALL SELECT 'bushin_prism_strikes_3hits', 'LP>MP>HP'
  UNION ALL SELECT 'bushin_senpukyaku_od', '214K+K'
  UNION ALL SELECT 'bushin_tiger_fangs', 'MP>HP'
  UNION ALL SELECT 'crouching_medium_punch', '2MP'
  UNION ALL SELECT 'emergency_stop_od', 'P'
  UNION ALL SELECT 'neck_hunter_od', 'HK'
  UNION ALL SELECT 'rush_crouching_medium_punch', 'DR > 2MP'
  UNION ALL SELECT 'sa1_bushin_thunderous_beats', '236236K(hold) (SA1)'
  UNION ALL SELECT 'sa2_bushin_scramble', '214214P (SA2)'
  UNION ALL SELECT 'shadow_slide_od', 'MK'
  UNION ALL SELECT 'torso_cleaver_od', 'LK'
  UNION ALL SELECT 'vagabond_edge_od', '236P+P'
) AS v
WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== lily (6 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'crouching_heavy_punch' AS code, '2HP' AS alias_text
  UNION ALL SELECT 'desert_storm', '6HP>HP>HP'
  UNION ALL SELECT 'desert_storm_2hits', '6HP>HP'
  UNION ALL SELECT 'double_arrow', 'MP>MP'
  UNION ALL SELECT 'rush_crouching_heavy_punch', 'DR > 2HP'
  UNION ALL SELECT 'sa2_thunderbird', '236236K (SA2)'
) AS v
WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== luke (11 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'double_impact' AS code, '6HP>HP' AS alias_text
  UNION ALL SELECT 'fatal_shot', 'P+P'
  UNION ALL SELECT 'flash_knuckle_od', '214P+P'
  UNION ALL SELECT 'impaler_od', 'K'
  UNION ALL SELECT 'no_chaser_od', 'P'
  UNION ALL SELECT 'nose_breaker', '2MK>2HP'
  UNION ALL SELECT 'snapback_combo', 'MP>MP>MP>MP'
  UNION ALL SELECT 'snapback_combo_2hits', 'MP>MP'
  UNION ALL SELECT 'snapback_combo_3hits', 'MP>MP>MP'
  UNION ALL SELECT 'triple_impact', 'LP>MP>HP'
  UNION ALL SELECT 'triple_impact_2hits', 'LP>MP'
) AS v
WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== m_bison (7 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'devil_reverse_od' AS code, 'P+P|P' AS alias_text
  UNION ALL SELECT 'head_press', 'K'
  UNION ALL SELECT 'head_press_od', 'K+K|K'
  UNION ALL SELECT 'hell_attack', 'MP>MP'
  UNION ALL SELECT 'shadow_hammer', 'MP>6HP'
  UNION ALL SELECT 'shadow_spear', 'MP>2HK'
  UNION ALL SELECT 'somersault_skull_diver', 'P'
) AS v
WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== mai (6 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'hien_ren_kyaku' AS code, 'LK>LK>LK' AS alias_text
  UNION ALL SELECT 'hien_ren_kyaku_2hits', 'LK>LK'
  UNION ALL SELECT 'hoshi_kujaku', '4HK>HK'
  UNION ALL SELECT 'midare_kachousen', '6P'
  UNION ALL SELECT 'musasabi_no_mai', '214P'
  UNION ALL SELECT 'sa2_chou_hissatsu_shinobi_bachi', '236236K (SA2)'
) AS v
WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== manon (5 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'a_terre' AS code, 'MP>MK' AS alias_text
  UNION ALL SELECT 'allonge', '2HP>HP'
  UNION ALL SELECT 'en_haut', '4MK>MK'
  UNION ALL SELECT 'grand_fouette_od', 'K'
  UNION ALL SELECT 'temps_lie', 'HP>HP'
) AS v
WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== marisa (20 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'crouching_heavy_punch' AS code, '2HP' AS alias_text
  UNION ALL SELECT 'crouching_heavy_punch_holding', '2HP(hold)'
  UNION ALL SELECT 'dimachaerus_heavy', '214HP>6P'
  UNION ALL SELECT 'dimachaerus_light', '214LP>6P'
  UNION ALL SELECT 'dimachaerus_medium', '214MP>6P'
  UNION ALL SELECT 'dimachaerus_od', '214P+P>6P'
  UNION ALL SELECT 'enfold', 'LP+LK'
  UNION ALL SELECT 'falx_crusher', '6HK>6HK'
  UNION ALL SELECT 'heavy_two_hitter', 'HP>HP'
  UNION ALL SELECT 'light_two_hitter', 'LP>LP'
  UNION ALL SELECT 'malleus_breaker', '3HP>3HP'
  UNION ALL SELECT 'medium_two_hitter', 'MP>MP'
  UNION ALL SELECT 'novacula_swipe', '6MP>HP'
  UNION ALL SELECT 'novacula_thrust', '6MP>HK'
  UNION ALL SELECT 'procella', 'K'
  UNION ALL SELECT 'rush_crouching_heavy_punch', 'DR > 2HP'
  UNION ALL SELECT 'standing_heavy_kick_holding', 'HK(hold)'
  UNION ALL SELECT 'standing_heavy_punch_holding', 'HP(hold)'
  UNION ALL SELECT 'tonitrus', 'P>P'
  UNION ALL SELECT 'tonitrus_1hit', 'P'
) AS v
WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== rashid (16 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'backup' AS code, '6P' AS alias_text
  UNION ALL SELECT 'crouching_heavy_punch', '2HP'
  UNION ALL SELECT 'eagle_spike_heavy', '214HK'
  UNION ALL SELECT 'eagle_spike_light', '214LK'
  UNION ALL SELECT 'eagle_spike_medium', '214MK'
  UNION ALL SELECT 'eagle_spike_od', '214K+K'
  UNION ALL SELECT 'front_flip', '4/5/6K+K'
  UNION ALL SELECT 'nail_assault', 'K'
  UNION ALL SELECT 'rising_kick', 'MP>HK'
  UNION ALL SELECT 'run', '6[6]'
  UNION ALL SELECT 'rush_crouching_heavy_punch', 'DR > 2HP'
  UNION ALL SELECT 'tempest_moon', '6K'
  UNION ALL SELECT 'whirlwind_shot_holding_heavy', '236HK(hold)'
  UNION ALL SELECT 'whirlwind_shot_holding_light', '236LK(hold)'
  UNION ALL SELECT 'whirlwind_shot_holding_medium', '236MK(hold)'
  UNION ALL SELECT 'wing_stroke', '4K'
) AS v
WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== ryu (7 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'denjin_charge_hadoken' AS code, '236P' AS alias_text
  UNION ALL SELECT 'denjin_charge_hashogeki', '214P'
  UNION ALL SELECT 'fuwa_triple_strike', 'MP>LK>HK'
  UNION ALL SELECT 'fuwa_triple_strike_2hits', 'MP>LK'
  UNION ALL SELECT 'high_double_strike', 'HP>HK'
  UNION ALL SELECT 'sa2_shin_hashogeki_lv1', '214214P (SA2)'
  UNION ALL SELECT 'tatsumaki_senpu_kyaku_od', '214K+K'
) AS v
WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== sagat (5 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'greedy_tiger_od' AS code, '6MK' AS alias_text
  UNION ALL SELECT 'middle_step_kick', 'MK>HK'
  UNION ALL SELECT 'tiger_rise', '2MP>HK'
  UNION ALL SELECT 'tiger_slash', '2MP>HP'
  UNION ALL SELECT 'tiger_sting', 'HP>HK'
) AS v
WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== terry (8 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'fire_kick' AS code, '2MK>2HK' AS alias_text
  UNION ALL SELECT 'jumping_knee', 'MP>MK>MK'
  UNION ALL SELECT 'jumping_lariat', 'MP>MK>MP'
  UNION ALL SELECT 'passing_sway', 'MP>MK'
  UNION ALL SELECT 'power_drive', 'MP>HP'
  UNION ALL SELECT 'power_dunk', 'MP>HK>HK'
  UNION ALL SELECT 'power_shoot', 'MP>HK'
  UNION ALL SELECT 'sa2_twin_geyser', 'P+P (SA2)'
) AS v
WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== yasmine (13 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'alon_heavy' AS code, '236HP>6P' AS alias_text
  UNION ALL SELECT 'alon_light', '236LP>6P'
  UNION ALL SELECT 'alon_medium', '236MP>6P'
  UNION ALL SELECT 'alon_od', '236P+P>6P'
  UNION ALL SELECT 'kidlat_na_hiwa', 'LP>LP'
  UNION ALL SELECT 'kulog_light', 'K'
  UNION ALL SELECT 'kulog_od', 'K+K|K'
  UNION ALL SELECT 'kumbinasyong_pampabagsak', '2MK>HK'
  UNION ALL SELECT 'sunod_sunod_na_sipa', 'MK>MK>HK'
  UNION ALL SELECT 'sunod_sunod_na_sipa_2hits', 'MK>MK'
  UNION ALL SELECT 'tatlong_hiwa', 'MP>MP'
  UNION ALL SELECT 'ulan_light', 'P'
  UNION ALL SELECT 'ulan_od', 'P+P|P'
) AS v
WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== zangief (4 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'crouching_heavy_punch' AS code, '2HP' AS alias_text
  UNION ALL SELECT 'rush_crouching_heavy_punch', 'DR > 2HP'
  UNION ALL SELECT 'russian_suplex', '63214K'
  UNION ALL SELECT 'russian_suplex_od', '63214K+K'
) AS v
WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== preset srk =====
-- 000012_data_preset_aliases_derived_priority.up.sql の srk の塊(cmd/seedgen ではなく生成器のテストが生成する。手編集しない)。

-- ===== aki (4 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'entrapment' AS code, 'LP+LK' AS alias_text
  UNION ALL SELECT 'heel_strike', 'K'
  UNION ALL SELECT 'nightshade_chaser_od', '6P'
  UNION ALL SELECT 'venomous_fang', 'P'
) AS v
WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== akuma (24 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'adamant_flame_heavy' AS code, '214HP>6P' AS alias_text
  UNION ALL SELECT 'adamant_flame_light', '214LP>6P'
  UNION ALL SELECT 'adamant_flame_medium', '214MP>6P'
  UNION ALL SELECT 'adamant_flame_od', '214P+P>6P'
  UNION ALL SELECT 'aerial_tatsumaki_zanku_kyaku', '214K'
  UNION ALL SELECT 'bone_crusher_axe_kick', 'MK>HK'
  UNION ALL SELECT 'demon_blade_kick_od', 'K'
  UNION ALL SELECT 'demon_gou_zanku', '236P'
  UNION ALL SELECT 'demon_guillotine_od', 'P'
  UNION ALL SELECT 'demon_swoop_od', '[2]'
  UNION ALL SELECT 'gou_hadoken_heavy', '236HP'
  UNION ALL SELECT 'gou_hadoken_holding_heavy', '236HP(hold)'
  UNION ALL SELECT 'gou_hadoken_holding_light', '236LP(hold)'
  UNION ALL SELECT 'gou_hadoken_holding_medium', '236MP(hold)'
  UNION ALL SELECT 'gou_hadoken_holding_od', '236P+P(hold)'
  UNION ALL SELECT 'gou_hadoken_light', '236LP'
  UNION ALL SELECT 'gou_hadoken_medium', '236MP'
  UNION ALL SELECT 'gou_hadoken_od', '236P+P'
  UNION ALL SELECT 'kikoku_combination', '6HP>6HP>HK'
  UNION ALL SELECT 'kikoku_combination_2hits', '6HP>6HP'
  UNION ALL SELECT 'oboro_throw', 'LP+LK'
  UNION ALL SELECT 'sa1_tenma_gozanku', '236236K (SA1)'
  UNION ALL SELECT 'tenmaku_blade_kick', '2MK'
  UNION ALL SELECT 'viscera_piercer', 'MP>MP'
) AS v
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== alex (23 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'air_stampede' AS code, 'MK' AS alias_text
  UNION ALL SELECT 'heavy_lariat', 'HP'
  UNION ALL SELECT 'heavy_slashing_elbow', '6HP'
  UNION ALL SELECT 'hyper_takedown', 'LP+LK'
  UNION ALL SELECT 'light_slashing_elbow', '6LP'
  UNION ALL SELECT 'palm_jab', 'LP'
  UNION ALL SELECT 'palm_strikes', 'MP>HP'
  UNION ALL SELECT 'power_drop', '63214P'
  UNION ALL SELECT 'rush_air_stampede', 'DR > MK'
  UNION ALL SELECT 'rush_heavy_lariat', 'DR > HP'
  UNION ALL SELECT 'rush_heavy_slashing_elbow', 'DR > 6HP'
  UNION ALL SELECT 'rush_hyper_takedown', 'DR > LP+LK'
  UNION ALL SELECT 'rush_light_slashing_elbow', 'DR > 6LP'
  UNION ALL SELECT 'rush_palm_jab', 'DR > LP'
  UNION ALL SELECT 'rush_shoulder_launcher', 'DR > MP'
  UNION ALL SELECT 'rush_sweep_combination_1hit', 'DR > HK'
  UNION ALL SELECT 'rush_tactical_hop', 'DR > LK'
  UNION ALL SELECT 'sa2_omega_wing_buster', 'P+P (SA2)'
  UNION ALL SELECT 'shoulder_launcher', 'MP'
  UNION ALL SELECT 'sweep_combination', 'HK>HK'
  UNION ALL SELECT 'sweep_combination_1hit', 'HK'
  UNION ALL SELECT 'tactical_hop', 'LK'
  UNION ALL SELECT 'twisted_drop', '2LK>2HK'
) AS v
WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== blanka (16 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'raid_jump' AS code, 'K' AS alias_text
  UNION ALL SELECT 'rolling_attack_heavy', '[4]6HP'
  UNION ALL SELECT 'rolling_attack_light', '[4]6LP'
  UNION ALL SELECT 'rolling_attack_medium', '[4]6MP'
  UNION ALL SELECT 'rolling_attack_od', '[4]6P+P'
  UNION ALL SELECT 'rolling_cannon', '1P'
  UNION ALL SELECT 'rolling_cannon_back', '4P'
  UNION ALL SELECT 'rolling_cannon_down', '2P'
  UNION ALL SELECT 'rolling_cannon_down_forward', '3P'
  UNION ALL SELECT 'rolling_cannon_forward', '6P'
  UNION ALL SELECT 'rolling_cannon_up', '8P'
  UNION ALL SELECT 'rolling_cannon_up_back', '7P'
  UNION ALL SELECT 'rolling_cannon_up_forward', '9P'
  UNION ALL SELECT 'rush_raid_jump', 'DR > K'
  UNION ALL SELECT 'rush_wild_lift', 'DR > P'
  UNION ALL SELECT 'wild_lift', 'P'
) AS v
WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== c_viper (11 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'double_burn' AS code, 'K+K' AS alias_text
  UNION ALL SELECT 'focus_force_holding', '214K(hold)'
  UNION ALL SELECT 'focus_force_holding_od', '214K+K(hold)'
  UNION ALL SELECT 'high_jumping_heavy_punch', 'HP'
  UNION ALL SELECT 'high_jumping_light_kick', 'LK'
  UNION ALL SELECT 'high_jumping_light_punch', 'LP'
  UNION ALL SELECT 'high_jumping_medium_kick', 'MK'
  UNION ALL SELECT 'high_jumping_medium_punch', 'MP'
  UNION ALL SELECT 'knuckled_pursuit', 'P+P'
  UNION ALL SELECT 'thunder_dash_feint_light', 'K'
  UNION ALL SELECT 'tracer_combination_light', '6P+P'
) AS v
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== cammy (9 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'cannon_spike_holding_heavy' AS code, '623HK(hold)' AS alias_text
  UNION ALL SELECT 'cannon_strike_light_hooligan_combination', 'K'
  UNION ALL SELECT 'hooligan_combination_holding_heavy', '236HP(hold)'
  UNION ALL SELECT 'lift_combination', '4MP>HK'
  UNION ALL SELECT 'reverse_edge_light_hooligan_combination', '2K'
  UNION ALL SELECT 'sa2_killer_bee_spin', '214214P (SA2)'
  UNION ALL SELECT 'silent_step_light', 'P'
  UNION ALL SELECT 'spiral_arrow_holding_heavy', '236HK(hold)'
  UNION ALL SELECT 'swing_combination', 'HP>HK'
) AS v
WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== chun_li (11 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'forward_strike' AS code, 'LK' AS alias_text
  UNION ALL SELECT 'hundred_lightning_kicks_heavy', '236HK'
  UNION ALL SELECT 'hundred_lightning_kicks_light', '236LK'
  UNION ALL SELECT 'hundred_lightning_kicks_medium', '236MK'
  UNION ALL SELECT 'hundred_lightning_kicks_od', '236K+K'
  UNION ALL SELECT 'lotus_fist', 'HP'
  UNION ALL SELECT 'orchid_palm', 'LP'
  UNION ALL SELECT 'sa1_kikosho', '236236P (SA1)'
  UNION ALL SELECT 'senpu_kick', 'MK'
  UNION ALL SELECT 'snake_strike', 'MP'
  UNION ALL SELECT 'soaring_eagle_punches', 'HP>HP'
) AS v
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== dee_jay (14 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'dee_jay_special' AS code, 'MP>HP>HK' AS alias_text
  UNION ALL SELECT 'dee_jay_special_2hits', 'MP>HP'
  UNION ALL SELECT 'funky_dance', 'MP>MP>HP'
  UNION ALL SELECT 'funky_dance_2hits', 'MP>MP'
  UNION ALL SELECT 'funky_dance_feint', 'MP>MP>4HP'
  UNION ALL SELECT 'funky_slicer_od', 'LK'
  UNION ALL SELECT 'juggling_dash_od', '6P'
  UNION ALL SELECT 'juggling_sway_od', '4P'
  UNION ALL SELECT 'maximum_strike_od', 'HK'
  UNION ALL SELECT 'sa2_climactic_strike', 'HP (SA2)'
  UNION ALL SELECT 'sa2_encore_beat', 'HK (SA2)'
  UNION ALL SELECT 'threebeat_combo', 'LP>MK>MK'
  UNION ALL SELECT 'threebeat_combo_2hits', 'LP>MK'
  UNION ALL SELECT 'waning_moon_od', 'MK'
) AS v
WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== dhalsim (13 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'drill_kick' AS code, '2LK' AS alias_text
  UNION ALL SELECT 'heavy_drill_kick', '2HK'
  UNION ALL SELECT 'k_yoga_teleport_backward', '4K+K+K'
  UNION ALL SELECT 'k_yoga_teleport_forward', '6K+K+K'
  UNION ALL SELECT 'medium_drill_kick', '2MK'
  UNION ALL SELECT 'p_yoga_teleport_backward', '4P+P+P'
  UNION ALL SELECT 'sa2_yoga_sunburst_holding', '214214K(hold) (SA2)'
  UNION ALL SELECT 'yoga_flame_heavy', '63214HP'
  UNION ALL SELECT 'yoga_flame_light', '63214LP'
  UNION ALL SELECT 'yoga_flame_medium', '63214MP'
  UNION ALL SELECT 'yoga_flame_od', '63214P+P'
  UNION ALL SELECT 'yoga_mummy', '2LP'
  UNION ALL SELECT 'yoga_teleport', '6P+P+P'
) AS v
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== e_honda (4 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'taiho_cannon_lift_od' AS code, '2P' AS alias_text
  UNION ALL SELECT 'teppo_triple_slap_1hit_od', 'P'
  UNION ALL SELECT 'teppo_triple_slap_od', 'P>P'
  UNION ALL SELECT 'toko_shizume_sumo_spirit', 'MP>3HK>2HK'
) AS v
WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== ed (9 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'body_blow_combination' AS code, 'MP>HP' AS alias_text
  UNION ALL SELECT 'cobra_punch', '6HP'
  UNION ALL SELECT 'flicker_combination', 'LK>LK>LK'
  UNION ALL SELECT 'flicker_combination_2hits', 'LK>LK'
  UNION ALL SELECT 'hitman_combination', 'MK>MK>HP'
  UNION ALL SELECT 'hitman_combination_2hits', 'MK>MK'
  UNION ALL SELECT 'kill_switch_break', '6P'
  UNION ALL SELECT 'low_smash_combination', '2HK>HP'
  UNION ALL SELECT 'rush_cobra_punch', 'DR > 6HP'
) AS v
WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== elena (18 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'fluttering_lark' AS code, '2MK>HK' AS alias_text
  UNION ALL SELECT 'handstand_whip', '6MK>MK'
  UNION ALL SELECT 'hind_kick', 'MK>HK'
  UNION ALL SELECT 'leopard_snap_od', '6LK'
  UNION ALL SELECT 'lynx_whirl_light', '6LP'
  UNION ALL SELECT 'lynx_whirl_medium', '6MP'
  UNION ALL SELECT 'lynx_whirl_od', '6P'
  UNION ALL SELECT 'mallet_smash_od', '6HK'
  UNION ALL SELECT 'moon_glider_heavy', '214HP>6P'
  UNION ALL SELECT 'moon_glider_light', '214LP>6P'
  UNION ALL SELECT 'moon_glider_medium', '214MP>6P'
  UNION ALL SELECT 'moon_glider_od', '214P+P>6P'
  UNION ALL SELECT 'raptor_range', 'MP>HP'
  UNION ALL SELECT 'soaring_raid', 'LP>MK'
  UNION ALL SELECT 'starling_beak', 'MP>MP'
  UNION ALL SELECT 'trunk_slap', '6HP>HP>HP'
  UNION ALL SELECT 'trunk_slap_2hits', '6HP>HP'
  UNION ALL SELECT 'turning_tail', 'HP>HP'
) AS v
WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== guile (8 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'double_shot' AS code, '2MP>2MP' AS alias_text
  UNION ALL SELECT 'drake_fang', '2MK>6MP'
  UNION ALL SELECT 'phantom_cutter', '2HK>3HK'
  UNION ALL SELECT 'recoil_cannon', 'MP>4HP'
  UNION ALL SELECT 'sonic_break_od', 'P'
  UNION ALL SELECT 'sonic_cross_light', '6LP'
  UNION ALL SELECT 'throw_back', '4LP+LK'
  UNION ALL SELECT 'throw_forward', '5/6LP+LK'
) AS v
WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== ingrid (10 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'glowing_touch' AS code, '4MK>HP' AS alias_text
  UNION ALL SELECT 'luminous_uppercut', '4HP>HP'
  UNION ALL SELECT 'pretty_heel_kick', 'MP>MK'
  UNION ALL SELECT 'sa1_shining_sun_lv2', '236236K(hold) (SA1)'
  UNION ALL SELECT 'sa2_order_of_the_sun_lv2', '214214P(hold) (SA2)'
  UNION ALL SELECT 'satelite_leap', 'HK>HK'
  UNION ALL SELECT 'sun_flare_light', '214LP'
  UNION ALL SELECT 'sun_flare_lv1', '214MP|214HP'
  UNION ALL SELECT 'sun_flare_lv1_od', '214P+P'
  UNION ALL SELECT 'sun_flare_lv2', '214HP'
) AS v
WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== jamie (35 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'bitter_strikes' AS code, 'LP>LK>MP' AS alias_text
  UNION ALL SELECT 'bitter_strikes_2hits', 'LP>LK'
  UNION ALL SELECT 'drink_level_1_standing_light_punch', 'LP'
  UNION ALL SELECT 'drink_level_3_intoxicated_assault', '4HP>HP>HK'
  UNION ALL SELECT 'drink_level_4_ransui_haze_2_retreat', '6HK>4HK'
  UNION ALL SELECT 'drink_level_4_ransui_haze_3_immediate', '6HK>4HK>P'
  UNION ALL SELECT 'forward_throw_drink', '5/6LP+LK>2LP'
  UNION ALL SELECT 'freeflow_kicks_2hit_heavy', '236HP>6K'
  UNION ALL SELECT 'freeflow_kicks_2hit_light', '236LP>6K'
  UNION ALL SELECT 'freeflow_kicks_2hit_medium', '236MP>6K'
  UNION ALL SELECT 'freeflow_kicks_2hit_od', '236P+P>6K'
  UNION ALL SELECT 'freeflow_kicks_heavy', '236HP>6K>6K'
  UNION ALL SELECT 'freeflow_kicks_light', '236LP>6K>6K'
  UNION ALL SELECT 'freeflow_kicks_medium', '236MP>6K>6K'
  UNION ALL SELECT 'freeflow_kicks_od', '236P+P>6K>6K'
  UNION ALL SELECT 'freeflow_strikes_1hit_heavy', '236HP'
  UNION ALL SELECT 'freeflow_strikes_1hit_light', '236LP'
  UNION ALL SELECT 'freeflow_strikes_1hit_medium', '236MP'
  UNION ALL SELECT 'freeflow_strikes_1hit_od', '236P+P'
  UNION ALL SELECT 'freeflow_strikes_2hits_heavy', '236HP>6P'
  UNION ALL SELECT 'freeflow_strikes_2hits_light', '236LP>6P'
  UNION ALL SELECT 'freeflow_strikes_2hits_medium', '236MP>6P'
  UNION ALL SELECT 'freeflow_strikes_2hits_od', '236P+P>6P'
  UNION ALL SELECT 'freeflow_strikes_heavy', '236HP>6P>6P'
  UNION ALL SELECT 'freeflow_strikes_light', '236LP>6P>6P'
  UNION ALL SELECT 'freeflow_strikes_medium', '236MP>6P>6P'
  UNION ALL SELECT 'freeflow_strikes_od', '236P+P>6P>6P'
  UNION ALL SELECT 'full_moon_kick', '6MK>MK>P'
  UNION ALL SELECT 'full_moon_kick_2hits', '6MK>MK'
  UNION ALL SELECT 'intoxicated_assault_1hit', '4HP>HP'
  UNION ALL SELECT 'phantom_sway', '2HK>HK>P'
  UNION ALL SELECT 'phantom_sway_2hits', '2HK>HK'
  UNION ALL SELECT 'rush_drink_level_1_standing_light_punch', 'DR > LP'
  UNION ALL SELECT 'swagger_hermit_punch', '214P>6P'
  UNION ALL SELECT 'swagger_hermit_punch_od', '214P+P>6P'
) AS v
WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== jp (5 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'departure_window' AS code, '214LP/MP' AS alias_text
  UNION ALL SELECT 'grom_strelka', '4MP>MP'
  UNION ALL SELECT 'zilant', 'HK>HP'
  UNION ALL SELECT 'zilant_low', 'HK>HP>HK'
  UNION ALL SELECT 'zilant_mid', 'HK>HP>HP'
) AS v
WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== juri (5 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'death_crest' AS code, 'MP>4HP>HP' AS alias_text
  UNION ALL SELECT 'death_crest_2hits', 'MP>4HP'
  UNION ALL SELECT 'fuhajin_od', '214K+K'
  UNION ALL SELECT 'sa2_feng_shui_engine_dash', 'P(hold) (SA2)'
  UNION ALL SELECT 'shiren_sen_od', 'K'
) AS v
WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== ken (12 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'chin_buster' AS code, 'MP>HP' AS alias_text
  UNION ALL SELECT 'emergency_stop', 'LK'
  UNION ALL SELECT 'gorai_axe_kick_od', '6MK'
  UNION ALL SELECT 'kasai_thrust_kick', '6K'
  UNION ALL SELECT 'kazekama_shin_kick_od', '6LK'
  UNION ALL SELECT 'quick_dash_dragonlash_kick', '623K'
  UNION ALL SELECT 'quick_dash_shoryuken', '623P'
  UNION ALL SELECT 'senka_snap_kick_od', '6HK'
  UNION ALL SELECT 'tatsumaki_senpu_kyaku_od', '214K+K'
  UNION ALL SELECT 'thunder_kick', 'MK'
  UNION ALL SELECT 'triple_flash_kicks', 'MK>MK>HK'
  UNION ALL SELECT 'triple_flash_kicks_2hits', 'MK>MK'
) AS v
WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== kimberly (16 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'bushin_hellchain' AS code, 'LP>MP>2HP>HK' AS alias_text
  UNION ALL SELECT 'bushin_hellchain_3hits', 'LP>MP>2HP'
  UNION ALL SELECT 'bushin_hellchain_throw', 'LP>MP>2HP>2HK'
  UNION ALL SELECT 'bushin_hojin_kick_od', 'K'
  UNION ALL SELECT 'bushin_prism_strikes', 'LP>MP>HP>HK'
  UNION ALL SELECT 'bushin_prism_strikes_2hits', 'LP>MP'
  UNION ALL SELECT 'bushin_prism_strikes_3hits', 'LP>MP>HP'
  UNION ALL SELECT 'bushin_senpukyaku_od', '214K+K'
  UNION ALL SELECT 'bushin_tiger_fangs', 'MP>HP'
  UNION ALL SELECT 'emergency_stop_od', 'P'
  UNION ALL SELECT 'neck_hunter_od', 'HK'
  UNION ALL SELECT 'sa1_bushin_thunderous_beats', '236236K(hold) (SA1)'
  UNION ALL SELECT 'sa2_bushin_scramble', '214214P (SA2)'
  UNION ALL SELECT 'shadow_slide_od', 'MK'
  UNION ALL SELECT 'torso_cleaver_od', 'LK'
  UNION ALL SELECT 'vagabond_edge_od', '236P+P'
) AS v
WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== lily (4 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'desert_storm' AS code, '6HP>HP>HP' AS alias_text
  UNION ALL SELECT 'desert_storm_2hits', '6HP>HP'
  UNION ALL SELECT 'double_arrow', 'MP>MP'
  UNION ALL SELECT 'sa2_thunderbird', '236236K (SA2)'
) AS v
WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== luke (11 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'double_impact' AS code, '6HP>HP' AS alias_text
  UNION ALL SELECT 'fatal_shot', 'P+P'
  UNION ALL SELECT 'flash_knuckle_od', '214P+P'
  UNION ALL SELECT 'impaler_od', 'K'
  UNION ALL SELECT 'no_chaser_od', 'P'
  UNION ALL SELECT 'nose_breaker', '2MK>2HP'
  UNION ALL SELECT 'snapback_combo', 'MP>MP>MP>MP'
  UNION ALL SELECT 'snapback_combo_2hits', 'MP>MP'
  UNION ALL SELECT 'snapback_combo_3hits', 'MP>MP>MP'
  UNION ALL SELECT 'triple_impact', 'LP>MP>HP'
  UNION ALL SELECT 'triple_impact_2hits', 'LP>MP'
) AS v
WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== m_bison (7 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'devil_reverse_od' AS code, 'P+P|P' AS alias_text
  UNION ALL SELECT 'head_press', 'K'
  UNION ALL SELECT 'head_press_od', 'K+K|K'
  UNION ALL SELECT 'hell_attack', 'MP>MP'
  UNION ALL SELECT 'shadow_hammer', 'MP>6HP'
  UNION ALL SELECT 'shadow_spear', 'MP>2HK'
  UNION ALL SELECT 'somersault_skull_diver', 'P'
) AS v
WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== mai (6 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'hien_ren_kyaku' AS code, 'LK>LK>LK' AS alias_text
  UNION ALL SELECT 'hien_ren_kyaku_2hits', 'LK>LK'
  UNION ALL SELECT 'hoshi_kujaku', '4HK>HK'
  UNION ALL SELECT 'midare_kachousen', '6P'
  UNION ALL SELECT 'musasabi_no_mai', '214P'
  UNION ALL SELECT 'sa2_chou_hissatsu_shinobi_bachi', '236236K (SA2)'
) AS v
WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== manon (5 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'a_terre' AS code, 'MP>MK' AS alias_text
  UNION ALL SELECT 'allonge', '2HP>HP'
  UNION ALL SELECT 'en_haut', '4MK>MK'
  UNION ALL SELECT 'grand_fouette_od', 'K'
  UNION ALL SELECT 'temps_lie', 'HP>HP'
) AS v
WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== marisa (18 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'crouching_heavy_punch_holding' AS code, '2HP(hold)' AS alias_text
  UNION ALL SELECT 'dimachaerus_heavy', '214HP>6P'
  UNION ALL SELECT 'dimachaerus_light', '214LP>6P'
  UNION ALL SELECT 'dimachaerus_medium', '214MP>6P'
  UNION ALL SELECT 'dimachaerus_od', '214P+P>6P'
  UNION ALL SELECT 'enfold', 'LP+LK'
  UNION ALL SELECT 'falx_crusher', '6HK>6HK'
  UNION ALL SELECT 'heavy_two_hitter', 'HP>HP'
  UNION ALL SELECT 'light_two_hitter', 'LP>LP'
  UNION ALL SELECT 'malleus_breaker', '3HP>3HP'
  UNION ALL SELECT 'medium_two_hitter', 'MP>MP'
  UNION ALL SELECT 'novacula_swipe', '6MP>HP'
  UNION ALL SELECT 'novacula_thrust', '6MP>HK'
  UNION ALL SELECT 'procella', 'K'
  UNION ALL SELECT 'standing_heavy_kick_holding', 'HK(hold)'
  UNION ALL SELECT 'standing_heavy_punch_holding', 'HP(hold)'
  UNION ALL SELECT 'tonitrus', 'P>P'
  UNION ALL SELECT 'tonitrus_1hit', 'P'
) AS v
WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== rashid (14 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'backup' AS code, '6P' AS alias_text
  UNION ALL SELECT 'eagle_spike_heavy', '214HK'
  UNION ALL SELECT 'eagle_spike_light', '214LK'
  UNION ALL SELECT 'eagle_spike_medium', '214MK'
  UNION ALL SELECT 'eagle_spike_od', '214K+K'
  UNION ALL SELECT 'front_flip', '4/5/6K+K'
  UNION ALL SELECT 'nail_assault', 'K'
  UNION ALL SELECT 'rising_kick', 'MP>HK'
  UNION ALL SELECT 'run', '6[6]'
  UNION ALL SELECT 'tempest_moon', '6K'
  UNION ALL SELECT 'whirlwind_shot_holding_heavy', '236HK(hold)'
  UNION ALL SELECT 'whirlwind_shot_holding_light', '236LK(hold)'
  UNION ALL SELECT 'whirlwind_shot_holding_medium', '236MK(hold)'
  UNION ALL SELECT 'wing_stroke', '4K'
) AS v
WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== ryu (7 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'denjin_charge_hadoken' AS code, '236P' AS alias_text
  UNION ALL SELECT 'denjin_charge_hashogeki', '214P'
  UNION ALL SELECT 'fuwa_triple_strike', 'MP>LK>HK'
  UNION ALL SELECT 'fuwa_triple_strike_2hits', 'MP>LK'
  UNION ALL SELECT 'high_double_strike', 'HP>HK'
  UNION ALL SELECT 'sa2_shin_hashogeki_lv1', '214214P (SA2)'
  UNION ALL SELECT 'tatsumaki_senpu_kyaku_od', '214K+K'
) AS v
WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== sagat (5 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'greedy_tiger_od' AS code, '6MK' AS alias_text
  UNION ALL SELECT 'middle_step_kick', 'MK>HK'
  UNION ALL SELECT 'tiger_rise', '2MP>HK'
  UNION ALL SELECT 'tiger_slash', '2MP>HP'
  UNION ALL SELECT 'tiger_sting', 'HP>HK'
) AS v
WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== terry (8 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'fire_kick' AS code, '2MK>2HK' AS alias_text
  UNION ALL SELECT 'jumping_knee', 'MP>MK>MK'
  UNION ALL SELECT 'jumping_lariat', 'MP>MK>MP'
  UNION ALL SELECT 'passing_sway', 'MP>MK'
  UNION ALL SELECT 'power_drive', 'MP>HP'
  UNION ALL SELECT 'power_dunk', 'MP>HK>HK'
  UNION ALL SELECT 'power_shoot', 'MP>HK'
  UNION ALL SELECT 'sa2_twin_geyser', 'P+P (SA2)'
) AS v
WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== yasmine (13 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'alon_heavy' AS code, '236HP>6P' AS alias_text
  UNION ALL SELECT 'alon_light', '236LP>6P'
  UNION ALL SELECT 'alon_medium', '236MP>6P'
  UNION ALL SELECT 'alon_od', '236P+P>6P'
  UNION ALL SELECT 'kidlat_na_hiwa', 'LP>LP'
  UNION ALL SELECT 'kulog_light', 'K'
  UNION ALL SELECT 'kulog_od', 'K+K|K'
  UNION ALL SELECT 'kumbinasyong_pampabagsak', '2MK>HK'
  UNION ALL SELECT 'sunod_sunod_na_sipa', 'MK>MK>HK'
  UNION ALL SELECT 'sunod_sunod_na_sipa_2hits', 'MK>MK'
  UNION ALL SELECT 'tatlong_hiwa', 'MP>MP'
  UNION ALL SELECT 'ulan_light', 'P'
  UNION ALL SELECT 'ulan_od', 'P+P|P'
) AS v
WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== zangief (2 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'russian_suplex' AS code, '63214K' AS alias_text
  UNION ALL SELECT 'russian_suplex_od', '63214K+K'
) AS v
WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

