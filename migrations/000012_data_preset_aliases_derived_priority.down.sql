-- 000012_data_preset_aliases_derived_priority.down.sql
-- M48-08(CHANGE-256): 組み込みプリセット numeric / srk の表記を、派生技にも付け、被ったら優先の 1 つだけ残す規則で足す。
-- 本ファイルは internal/seedgen の GenerateAliasDelta が character_data/*.csv から生成した成果物(手編集しない)。
--   再生成: TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestM4808_
-- 足すのは「新しい規則の出力 − 旧規則の出力(＝000008 の numeric / srk の行)」だけである。既存の行は 1 行も変えない。
-- ★カスタムプリセットには足さない(開発者決定)。表示は base_preset_code の組み込みへ戻って引くため新しい表記は出る。
-- down は本ファイルの up が足した (プリセット, 技, 表記) の行だけを numeric / srk の中で消す。
-- ★戻さないもの: なし(カスタムプリセットの行・利用者の行には up も down も触れない)。

-- ===== preset srk =====
-- 000012_data_preset_aliases_derived_priority.down.sql の srk の塊(cmd/seedgen ではなく生成器のテストが生成する。手編集しない)。

-- ===== zangief =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('russian_suplex', '63214K'),
        ('russian_suplex_od', '63214K+K')
      ));

-- ===== yasmine =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('alon_heavy', '236HP>6P'),
        ('alon_light', '236LP>6P'),
        ('alon_medium', '236MP>6P'),
        ('alon_od', '236P+P>6P'),
        ('kidlat_na_hiwa', 'LP>LP'),
        ('kulog_light', 'K'),
        ('kulog_od', 'K+K|K'),
        ('kumbinasyong_pampabagsak', '2MK>HK'),
        ('sunod_sunod_na_sipa', 'MK>MK>HK'),
        ('sunod_sunod_na_sipa_2hits', 'MK>MK'),
        ('tatlong_hiwa', 'MP>MP'),
        ('ulan_light', 'P'),
        ('ulan_od', 'P+P|P')
      ));

-- ===== terry =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('fire_kick', '2MK>2HK'),
        ('jumping_knee', 'MP>MK>MK'),
        ('jumping_lariat', 'MP>MK>MP'),
        ('passing_sway', 'MP>MK'),
        ('power_drive', 'MP>HP'),
        ('power_dunk', 'MP>HK>HK'),
        ('power_shoot', 'MP>HK'),
        ('sa2_twin_geyser', 'P+P (SA2)')
      ));

-- ===== sagat =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('greedy_tiger_od', '6MK'),
        ('middle_step_kick', 'MK>HK'),
        ('tiger_rise', '2MP>HK'),
        ('tiger_slash', '2MP>HP'),
        ('tiger_sting', 'HP>HK')
      ));

-- ===== ryu =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('denjin_charge_hadoken', '236P'),
        ('denjin_charge_hashogeki', '214P'),
        ('fuwa_triple_strike', 'MP>LK>HK'),
        ('fuwa_triple_strike_2hits', 'MP>LK'),
        ('high_double_strike', 'HP>HK'),
        ('sa2_shin_hashogeki_lv1', '214214P (SA2)'),
        ('tatsumaki_senpu_kyaku_od', '214K+K')
      ));

-- ===== rashid =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('backup', '6P'),
        ('eagle_spike_heavy', '214HK'),
        ('eagle_spike_light', '214LK'),
        ('eagle_spike_medium', '214MK'),
        ('eagle_spike_od', '214K+K'),
        ('front_flip', '4/5/6K+K'),
        ('nail_assault', 'K'),
        ('rising_kick', 'MP>HK'),
        ('run', '6[6]'),
        ('tempest_moon', '6K'),
        ('whirlwind_shot_holding_heavy', '236HK(hold)'),
        ('whirlwind_shot_holding_light', '236LK(hold)'),
        ('whirlwind_shot_holding_medium', '236MK(hold)'),
        ('wing_stroke', '4K')
      ));

-- ===== marisa =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('crouching_heavy_punch_holding', '2HP(hold)'),
        ('dimachaerus_heavy', '214HP>6P'),
        ('dimachaerus_light', '214LP>6P'),
        ('dimachaerus_medium', '214MP>6P'),
        ('dimachaerus_od', '214P+P>6P'),
        ('enfold', 'LP+LK'),
        ('falx_crusher', '6HK>6HK'),
        ('heavy_two_hitter', 'HP>HP'),
        ('light_two_hitter', 'LP>LP'),
        ('malleus_breaker', '3HP>3HP'),
        ('medium_two_hitter', 'MP>MP'),
        ('novacula_swipe', '6MP>HP'),
        ('novacula_thrust', '6MP>HK'),
        ('procella', 'K'),
        ('standing_heavy_kick_holding', 'HK(hold)'),
        ('standing_heavy_punch_holding', 'HP(hold)'),
        ('tonitrus', 'P>P'),
        ('tonitrus_1hit', 'P')
      ));

-- ===== manon =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('a_terre', 'MP>MK'),
        ('allonge', '2HP>HP'),
        ('en_haut', '4MK>MK'),
        ('grand_fouette_od', 'K'),
        ('temps_lie', 'HP>HP')
      ));

-- ===== mai =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('hien_ren_kyaku', 'LK>LK>LK'),
        ('hien_ren_kyaku_2hits', 'LK>LK'),
        ('hoshi_kujaku', '4HK>HK'),
        ('midare_kachousen', '6P'),
        ('musasabi_no_mai', '214P'),
        ('sa2_chou_hissatsu_shinobi_bachi', '236236K (SA2)')
      ));

-- ===== m_bison =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('devil_reverse_od', 'P+P|P'),
        ('head_press', 'K'),
        ('head_press_od', 'K+K|K'),
        ('hell_attack', 'MP>MP'),
        ('shadow_hammer', 'MP>6HP'),
        ('shadow_spear', 'MP>2HK'),
        ('somersault_skull_diver', 'P')
      ));

-- ===== luke =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('double_impact', '6HP>HP'),
        ('fatal_shot', 'P+P'),
        ('flash_knuckle_od', '214P+P'),
        ('impaler_od', 'K'),
        ('no_chaser_od', 'P'),
        ('nose_breaker', '2MK>2HP'),
        ('snapback_combo', 'MP>MP>MP>MP'),
        ('snapback_combo_2hits', 'MP>MP'),
        ('snapback_combo_3hits', 'MP>MP>MP'),
        ('triple_impact', 'LP>MP>HP'),
        ('triple_impact_2hits', 'LP>MP')
      ));

-- ===== lily =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('desert_storm', '6HP>HP>HP'),
        ('desert_storm_2hits', '6HP>HP'),
        ('double_arrow', 'MP>MP'),
        ('sa2_thunderbird', '236236K (SA2)')
      ));

-- ===== kimberly =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('bushin_hellchain', 'LP>MP>2HP>HK'),
        ('bushin_hellchain_3hits', 'LP>MP>2HP'),
        ('bushin_hellchain_throw', 'LP>MP>2HP>2HK'),
        ('bushin_hojin_kick_od', 'K'),
        ('bushin_prism_strikes', 'LP>MP>HP>HK'),
        ('bushin_prism_strikes_2hits', 'LP>MP'),
        ('bushin_prism_strikes_3hits', 'LP>MP>HP'),
        ('bushin_senpukyaku_od', '214K+K'),
        ('bushin_tiger_fangs', 'MP>HP'),
        ('emergency_stop_od', 'P'),
        ('neck_hunter_od', 'HK'),
        ('sa1_bushin_thunderous_beats', '236236K(hold) (SA1)'),
        ('sa2_bushin_scramble', '214214P (SA2)'),
        ('shadow_slide_od', 'MK'),
        ('torso_cleaver_od', 'LK'),
        ('vagabond_edge_od', '236P+P')
      ));

-- ===== ken =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('chin_buster', 'MP>HP'),
        ('emergency_stop', 'LK'),
        ('gorai_axe_kick_od', '6MK'),
        ('kasai_thrust_kick', '6K'),
        ('kazekama_shin_kick_od', '6LK'),
        ('quick_dash_dragonlash_kick', '623K'),
        ('quick_dash_shoryuken', '623P'),
        ('senka_snap_kick_od', '6HK'),
        ('tatsumaki_senpu_kyaku_od', '214K+K'),
        ('thunder_kick', 'MK'),
        ('triple_flash_kicks', 'MK>MK>HK'),
        ('triple_flash_kicks_2hits', 'MK>MK')
      ));

-- ===== juri =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('death_crest', 'MP>4HP>HP'),
        ('death_crest_2hits', 'MP>4HP'),
        ('fuhajin_od', '214K+K'),
        ('sa2_feng_shui_engine_dash', 'P(hold) (SA2)'),
        ('shiren_sen_od', 'K')
      ));

-- ===== jp =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('departure_window', '214LP/MP'),
        ('grom_strelka', '4MP>MP'),
        ('zilant', 'HK>HP'),
        ('zilant_low', 'HK>HP>HK'),
        ('zilant_mid', 'HK>HP>HP')
      ));

-- ===== jamie =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('bitter_strikes', 'LP>LK>MP'),
        ('bitter_strikes_2hits', 'LP>LK'),
        ('drink_level_1_standing_light_punch', 'LP'),
        ('drink_level_3_intoxicated_assault', '4HP>HP>HK'),
        ('drink_level_4_ransui_haze_2_retreat', '6HK>4HK'),
        ('drink_level_4_ransui_haze_3_immediate', '6HK>4HK>P'),
        ('forward_throw_drink', '5/6LP+LK>2LP'),
        ('freeflow_kicks_2hit_heavy', '236HP>6K'),
        ('freeflow_kicks_2hit_light', '236LP>6K'),
        ('freeflow_kicks_2hit_medium', '236MP>6K'),
        ('freeflow_kicks_2hit_od', '236P+P>6K'),
        ('freeflow_kicks_heavy', '236HP>6K>6K'),
        ('freeflow_kicks_light', '236LP>6K>6K'),
        ('freeflow_kicks_medium', '236MP>6K>6K'),
        ('freeflow_kicks_od', '236P+P>6K>6K'),
        ('freeflow_strikes_1hit_heavy', '236HP'),
        ('freeflow_strikes_1hit_light', '236LP'),
        ('freeflow_strikes_1hit_medium', '236MP'),
        ('freeflow_strikes_1hit_od', '236P+P'),
        ('freeflow_strikes_2hits_heavy', '236HP>6P'),
        ('freeflow_strikes_2hits_light', '236LP>6P'),
        ('freeflow_strikes_2hits_medium', '236MP>6P'),
        ('freeflow_strikes_2hits_od', '236P+P>6P'),
        ('freeflow_strikes_heavy', '236HP>6P>6P'),
        ('freeflow_strikes_light', '236LP>6P>6P'),
        ('freeflow_strikes_medium', '236MP>6P>6P'),
        ('freeflow_strikes_od', '236P+P>6P>6P'),
        ('full_moon_kick', '6MK>MK>P'),
        ('full_moon_kick_2hits', '6MK>MK'),
        ('intoxicated_assault_1hit', '4HP>HP'),
        ('phantom_sway', '2HK>HK>P'),
        ('phantom_sway_2hits', '2HK>HK'),
        ('rush_drink_level_1_standing_light_punch', 'DR > LP'),
        ('swagger_hermit_punch', '214P>6P'),
        ('swagger_hermit_punch_od', '214P+P>6P')
      ));

-- ===== ingrid =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('glowing_touch', '4MK>HP'),
        ('luminous_uppercut', '4HP>HP'),
        ('pretty_heel_kick', 'MP>MK'),
        ('sa1_shining_sun_lv2', '236236K(hold) (SA1)'),
        ('sa2_order_of_the_sun_lv2', '214214P(hold) (SA2)'),
        ('satelite_leap', 'HK>HK'),
        ('sun_flare_light', '214LP'),
        ('sun_flare_lv1', '214MP|214HP'),
        ('sun_flare_lv1_od', '214P+P'),
        ('sun_flare_lv2', '214HP')
      ));

-- ===== guile =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('double_shot', '2MP>2MP'),
        ('drake_fang', '2MK>6MP'),
        ('phantom_cutter', '2HK>3HK'),
        ('recoil_cannon', 'MP>4HP'),
        ('sonic_break_od', 'P'),
        ('sonic_cross_light', '6LP'),
        ('throw_back', '4LP+LK'),
        ('throw_forward', '5/6LP+LK')
      ));

-- ===== elena =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('fluttering_lark', '2MK>HK'),
        ('handstand_whip', '6MK>MK'),
        ('hind_kick', 'MK>HK'),
        ('leopard_snap_od', '6LK'),
        ('lynx_whirl_light', '6LP'),
        ('lynx_whirl_medium', '6MP'),
        ('lynx_whirl_od', '6P'),
        ('mallet_smash_od', '6HK'),
        ('moon_glider_heavy', '214HP>6P'),
        ('moon_glider_light', '214LP>6P'),
        ('moon_glider_medium', '214MP>6P'),
        ('moon_glider_od', '214P+P>6P'),
        ('raptor_range', 'MP>HP'),
        ('soaring_raid', 'LP>MK'),
        ('starling_beak', 'MP>MP'),
        ('trunk_slap', '6HP>HP>HP'),
        ('trunk_slap_2hits', '6HP>HP'),
        ('turning_tail', 'HP>HP')
      ));

-- ===== ed =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('body_blow_combination', 'MP>HP'),
        ('cobra_punch', '6HP'),
        ('flicker_combination', 'LK>LK>LK'),
        ('flicker_combination_2hits', 'LK>LK'),
        ('hitman_combination', 'MK>MK>HP'),
        ('hitman_combination_2hits', 'MK>MK'),
        ('kill_switch_break', '6P'),
        ('low_smash_combination', '2HK>HP'),
        ('rush_cobra_punch', 'DR > 6HP')
      ));

-- ===== e_honda =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('taiho_cannon_lift_od', '2P'),
        ('teppo_triple_slap_1hit_od', 'P'),
        ('teppo_triple_slap_od', 'P>P'),
        ('toko_shizume_sumo_spirit', 'MP>3HK>2HK')
      ));

-- ===== dhalsim =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('drill_kick', '2LK'),
        ('heavy_drill_kick', '2HK'),
        ('k_yoga_teleport_backward', '4K+K+K'),
        ('k_yoga_teleport_forward', '6K+K+K'),
        ('medium_drill_kick', '2MK'),
        ('p_yoga_teleport_backward', '4P+P+P'),
        ('sa2_yoga_sunburst_holding', '214214K(hold) (SA2)'),
        ('yoga_flame_heavy', '63214HP'),
        ('yoga_flame_light', '63214LP'),
        ('yoga_flame_medium', '63214MP'),
        ('yoga_flame_od', '63214P+P'),
        ('yoga_mummy', '2LP'),
        ('yoga_teleport', '6P+P+P')
      ));

-- ===== dee_jay =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('dee_jay_special', 'MP>HP>HK'),
        ('dee_jay_special_2hits', 'MP>HP'),
        ('funky_dance', 'MP>MP>HP'),
        ('funky_dance_2hits', 'MP>MP'),
        ('funky_dance_feint', 'MP>MP>4HP'),
        ('funky_slicer_od', 'LK'),
        ('juggling_dash_od', '6P'),
        ('juggling_sway_od', '4P'),
        ('maximum_strike_od', 'HK'),
        ('sa2_climactic_strike', 'HP (SA2)'),
        ('sa2_encore_beat', 'HK (SA2)'),
        ('threebeat_combo', 'LP>MK>MK'),
        ('threebeat_combo_2hits', 'LP>MK'),
        ('waning_moon_od', 'MK')
      ));

-- ===== chun_li =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('forward_strike', 'LK'),
        ('hundred_lightning_kicks_heavy', '236HK'),
        ('hundred_lightning_kicks_light', '236LK'),
        ('hundred_lightning_kicks_medium', '236MK'),
        ('hundred_lightning_kicks_od', '236K+K'),
        ('lotus_fist', 'HP'),
        ('orchid_palm', 'LP'),
        ('sa1_kikosho', '236236P (SA1)'),
        ('senpu_kick', 'MK'),
        ('snake_strike', 'MP'),
        ('soaring_eagle_punches', 'HP>HP')
      ));

-- ===== cammy =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('cannon_spike_holding_heavy', '623HK(hold)'),
        ('cannon_strike_light_hooligan_combination', 'K'),
        ('hooligan_combination_holding_heavy', '236HP(hold)'),
        ('lift_combination', '4MP>HK'),
        ('reverse_edge_light_hooligan_combination', '2K'),
        ('sa2_killer_bee_spin', '214214P (SA2)'),
        ('silent_step_light', 'P'),
        ('spiral_arrow_holding_heavy', '236HK(hold)'),
        ('swing_combination', 'HP>HK')
      ));

-- ===== c_viper =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('double_burn', 'K+K'),
        ('focus_force_holding', '214K(hold)'),
        ('focus_force_holding_od', '214K+K(hold)'),
        ('high_jumping_heavy_punch', 'HP'),
        ('high_jumping_light_kick', 'LK'),
        ('high_jumping_light_punch', 'LP'),
        ('high_jumping_medium_kick', 'MK'),
        ('high_jumping_medium_punch', 'MP'),
        ('knuckled_pursuit', 'P+P'),
        ('thunder_dash_feint_light', 'K'),
        ('tracer_combination_light', '6P+P')
      ));

-- ===== blanka =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('raid_jump', 'K'),
        ('rolling_attack_heavy', '[4]6HP'),
        ('rolling_attack_light', '[4]6LP'),
        ('rolling_attack_medium', '[4]6MP'),
        ('rolling_attack_od', '[4]6P+P'),
        ('rolling_cannon', '1P'),
        ('rolling_cannon_back', '4P'),
        ('rolling_cannon_down', '2P'),
        ('rolling_cannon_down_forward', '3P'),
        ('rolling_cannon_forward', '6P'),
        ('rolling_cannon_up', '8P'),
        ('rolling_cannon_up_back', '7P'),
        ('rolling_cannon_up_forward', '9P'),
        ('rush_raid_jump', 'DR > K'),
        ('rush_wild_lift', 'DR > P'),
        ('wild_lift', 'P')
      ));

-- ===== alex =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('air_stampede', 'MK'),
        ('heavy_lariat', 'HP'),
        ('heavy_slashing_elbow', '6HP'),
        ('hyper_takedown', 'LP+LK'),
        ('light_slashing_elbow', '6LP'),
        ('palm_jab', 'LP'),
        ('palm_strikes', 'MP>HP'),
        ('power_drop', '63214P'),
        ('rush_air_stampede', 'DR > MK'),
        ('rush_heavy_lariat', 'DR > HP'),
        ('rush_heavy_slashing_elbow', 'DR > 6HP'),
        ('rush_hyper_takedown', 'DR > LP+LK'),
        ('rush_light_slashing_elbow', 'DR > 6LP'),
        ('rush_palm_jab', 'DR > LP'),
        ('rush_shoulder_launcher', 'DR > MP'),
        ('rush_sweep_combination_1hit', 'DR > HK'),
        ('rush_tactical_hop', 'DR > LK'),
        ('sa2_omega_wing_buster', 'P+P (SA2)'),
        ('shoulder_launcher', 'MP'),
        ('sweep_combination', 'HK>HK'),
        ('sweep_combination_1hit', 'HK'),
        ('tactical_hop', 'LK'),
        ('twisted_drop', '2LK>2HK')
      ));

-- ===== akuma =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('adamant_flame_heavy', '214HP>6P'),
        ('adamant_flame_light', '214LP>6P'),
        ('adamant_flame_medium', '214MP>6P'),
        ('adamant_flame_od', '214P+P>6P'),
        ('aerial_tatsumaki_zanku_kyaku', '214K'),
        ('bone_crusher_axe_kick', 'MK>HK'),
        ('demon_blade_kick_od', 'K'),
        ('demon_gou_zanku', '236P'),
        ('demon_guillotine_od', 'P'),
        ('demon_swoop_od', '[2]'),
        ('gou_hadoken_heavy', '236HP'),
        ('gou_hadoken_holding_heavy', '236HP(hold)'),
        ('gou_hadoken_holding_light', '236LP(hold)'),
        ('gou_hadoken_holding_medium', '236MP(hold)'),
        ('gou_hadoken_holding_od', '236P+P(hold)'),
        ('gou_hadoken_light', '236LP'),
        ('gou_hadoken_medium', '236MP'),
        ('gou_hadoken_od', '236P+P'),
        ('kikoku_combination', '6HP>6HP>HK'),
        ('kikoku_combination_2hits', '6HP>6HP'),
        ('oboro_throw', 'LP+LK'),
        ('sa1_tenma_gozanku', '236236K (SA1)'),
        ('tenmaku_blade_kick', '2MK'),
        ('viscera_piercer', 'MP>MP')
      ));

-- ===== aki =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('entrapment', 'LP+LK'),
        ('heel_strike', 'K'),
        ('nightshade_chaser_od', '6P'),
        ('venomous_fang', 'P')
      ));

-- ===== preset numeric =====
-- 000012_data_preset_aliases_derived_priority.down.sql の numeric の塊(cmd/seedgen ではなく生成器のテストが生成する。手編集しない)。

-- ===== zangief =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('crouching_heavy_punch', '2HP'),
        ('rush_crouching_heavy_punch', 'DR > 2HP'),
        ('russian_suplex', '63214K'),
        ('russian_suplex_od', '63214K+K')
      ));

-- ===== yasmine =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('alon_heavy', '236HP>6P'),
        ('alon_light', '236LP>6P'),
        ('alon_medium', '236MP>6P'),
        ('alon_od', '236P+P>6P'),
        ('kidlat_na_hiwa', 'LP>LP'),
        ('kulog_light', 'K'),
        ('kulog_od', 'K+K|K'),
        ('kumbinasyong_pampabagsak', '2MK>HK'),
        ('sunod_sunod_na_sipa', 'MK>MK>HK'),
        ('sunod_sunod_na_sipa_2hits', 'MK>MK'),
        ('tatlong_hiwa', 'MP>MP'),
        ('ulan_light', 'P'),
        ('ulan_od', 'P+P|P')
      ));

-- ===== terry =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('fire_kick', '2MK>2HK'),
        ('jumping_knee', 'MP>MK>MK'),
        ('jumping_lariat', 'MP>MK>MP'),
        ('passing_sway', 'MP>MK'),
        ('power_drive', 'MP>HP'),
        ('power_dunk', 'MP>HK>HK'),
        ('power_shoot', 'MP>HK'),
        ('sa2_twin_geyser', 'P+P (SA2)')
      ));

-- ===== sagat =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('greedy_tiger_od', '6MK'),
        ('middle_step_kick', 'MK>HK'),
        ('tiger_rise', '2MP>HK'),
        ('tiger_slash', '2MP>HP'),
        ('tiger_sting', 'HP>HK')
      ));

-- ===== ryu =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('denjin_charge_hadoken', '236P'),
        ('denjin_charge_hashogeki', '214P'),
        ('fuwa_triple_strike', 'MP>LK>HK'),
        ('fuwa_triple_strike_2hits', 'MP>LK'),
        ('high_double_strike', 'HP>HK'),
        ('sa2_shin_hashogeki_lv1', '214214P (SA2)'),
        ('tatsumaki_senpu_kyaku_od', '214K+K')
      ));

-- ===== rashid =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('backup', '6P'),
        ('crouching_heavy_punch', '2HP'),
        ('eagle_spike_heavy', '214HK'),
        ('eagle_spike_light', '214LK'),
        ('eagle_spike_medium', '214MK'),
        ('eagle_spike_od', '214K+K'),
        ('front_flip', '4/5/6K+K'),
        ('nail_assault', 'K'),
        ('rising_kick', 'MP>HK'),
        ('run', '6[6]'),
        ('rush_crouching_heavy_punch', 'DR > 2HP'),
        ('tempest_moon', '6K'),
        ('whirlwind_shot_holding_heavy', '236HK(hold)'),
        ('whirlwind_shot_holding_light', '236LK(hold)'),
        ('whirlwind_shot_holding_medium', '236MK(hold)'),
        ('wing_stroke', '4K')
      ));

-- ===== marisa =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('crouching_heavy_punch', '2HP'),
        ('crouching_heavy_punch_holding', '2HP(hold)'),
        ('dimachaerus_heavy', '214HP>6P'),
        ('dimachaerus_light', '214LP>6P'),
        ('dimachaerus_medium', '214MP>6P'),
        ('dimachaerus_od', '214P+P>6P'),
        ('enfold', 'LP+LK'),
        ('falx_crusher', '6HK>6HK'),
        ('heavy_two_hitter', 'HP>HP'),
        ('light_two_hitter', 'LP>LP'),
        ('malleus_breaker', '3HP>3HP'),
        ('medium_two_hitter', 'MP>MP'),
        ('novacula_swipe', '6MP>HP'),
        ('novacula_thrust', '6MP>HK'),
        ('procella', 'K'),
        ('rush_crouching_heavy_punch', 'DR > 2HP'),
        ('standing_heavy_kick_holding', 'HK(hold)'),
        ('standing_heavy_punch_holding', 'HP(hold)'),
        ('tonitrus', 'P>P'),
        ('tonitrus_1hit', 'P')
      ));

-- ===== manon =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('a_terre', 'MP>MK'),
        ('allonge', '2HP>HP'),
        ('en_haut', '4MK>MK'),
        ('grand_fouette_od', 'K'),
        ('temps_lie', 'HP>HP')
      ));

-- ===== mai =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('hien_ren_kyaku', 'LK>LK>LK'),
        ('hien_ren_kyaku_2hits', 'LK>LK'),
        ('hoshi_kujaku', '4HK>HK'),
        ('midare_kachousen', '6P'),
        ('musasabi_no_mai', '214P'),
        ('sa2_chou_hissatsu_shinobi_bachi', '236236K (SA2)')
      ));

-- ===== m_bison =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('devil_reverse_od', 'P+P|P'),
        ('head_press', 'K'),
        ('head_press_od', 'K+K|K'),
        ('hell_attack', 'MP>MP'),
        ('shadow_hammer', 'MP>6HP'),
        ('shadow_spear', 'MP>2HK'),
        ('somersault_skull_diver', 'P')
      ));

-- ===== luke =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('double_impact', '6HP>HP'),
        ('fatal_shot', 'P+P'),
        ('flash_knuckle_od', '214P+P'),
        ('impaler_od', 'K'),
        ('no_chaser_od', 'P'),
        ('nose_breaker', '2MK>2HP'),
        ('snapback_combo', 'MP>MP>MP>MP'),
        ('snapback_combo_2hits', 'MP>MP'),
        ('snapback_combo_3hits', 'MP>MP>MP'),
        ('triple_impact', 'LP>MP>HP'),
        ('triple_impact_2hits', 'LP>MP')
      ));

-- ===== lily =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('crouching_heavy_punch', '2HP'),
        ('desert_storm', '6HP>HP>HP'),
        ('desert_storm_2hits', '6HP>HP'),
        ('double_arrow', 'MP>MP'),
        ('rush_crouching_heavy_punch', 'DR > 2HP'),
        ('sa2_thunderbird', '236236K (SA2)')
      ));

-- ===== kimberly =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('bushin_hellchain', 'LP>MP>2HP>HK'),
        ('bushin_hellchain_3hits', 'LP>MP>2HP'),
        ('bushin_hellchain_throw', 'LP>MP>2HP>2HK'),
        ('bushin_hojin_kick_od', 'K'),
        ('bushin_prism_strikes', 'LP>MP>HP>HK'),
        ('bushin_prism_strikes_2hits', 'LP>MP'),
        ('bushin_prism_strikes_3hits', 'LP>MP>HP'),
        ('bushin_senpukyaku_od', '214K+K'),
        ('bushin_tiger_fangs', 'MP>HP'),
        ('crouching_medium_punch', '2MP'),
        ('emergency_stop_od', 'P'),
        ('neck_hunter_od', 'HK'),
        ('rush_crouching_medium_punch', 'DR > 2MP'),
        ('sa1_bushin_thunderous_beats', '236236K(hold) (SA1)'),
        ('sa2_bushin_scramble', '214214P (SA2)'),
        ('shadow_slide_od', 'MK'),
        ('torso_cleaver_od', 'LK'),
        ('vagabond_edge_od', '236P+P')
      ));

-- ===== ken =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('chin_buster', 'MP>HP'),
        ('emergency_stop', 'LK'),
        ('gorai_axe_kick_od', '6MK'),
        ('kasai_thrust_kick', '6K'),
        ('kazekama_shin_kick_od', '6LK'),
        ('quick_dash_dragonlash_kick', '623K'),
        ('quick_dash_shoryuken', '623P'),
        ('senka_snap_kick_od', '6HK'),
        ('tatsumaki_senpu_kyaku_od', '214K+K'),
        ('thunder_kick', 'MK'),
        ('triple_flash_kicks', 'MK>MK>HK'),
        ('triple_flash_kicks_2hits', 'MK>MK')
      ));

-- ===== juri =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('death_crest', 'MP>4HP>HP'),
        ('death_crest_2hits', 'MP>4HP'),
        ('fuhajin_od', '214K+K'),
        ('sa2_feng_shui_engine_dash', 'P(hold) (SA2)'),
        ('shiren_sen_od', 'K')
      ));

-- ===== jp =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('departure_window', '214LP/MP'),
        ('grom_strelka', '4MP>MP'),
        ('zilant', 'HK>HP'),
        ('zilant_low', 'HK>HP>HK'),
        ('zilant_mid', 'HK>HP>HP')
      ));

-- ===== jamie =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('bitter_strikes', 'LP>LK>MP'),
        ('bitter_strikes_2hits', 'LP>LK'),
        ('drink_level_1_standing_light_punch', 'LP'),
        ('drink_level_3_intoxicated_assault', '4HP>HP>HK'),
        ('drink_level_4_ransui_haze_2_retreat', '6HK>4HK'),
        ('drink_level_4_ransui_haze_3_immediate', '6HK>4HK>P'),
        ('forward_throw_drink', '5/6LP+LK>2LP'),
        ('freeflow_kicks_2hit_heavy', '236HP>6K'),
        ('freeflow_kicks_2hit_light', '236LP>6K'),
        ('freeflow_kicks_2hit_medium', '236MP>6K'),
        ('freeflow_kicks_2hit_od', '236P+P>6K'),
        ('freeflow_kicks_heavy', '236HP>6K>6K'),
        ('freeflow_kicks_light', '236LP>6K>6K'),
        ('freeflow_kicks_medium', '236MP>6K>6K'),
        ('freeflow_kicks_od', '236P+P>6K>6K'),
        ('freeflow_strikes_1hit_heavy', '236HP'),
        ('freeflow_strikes_1hit_light', '236LP'),
        ('freeflow_strikes_1hit_medium', '236MP'),
        ('freeflow_strikes_1hit_od', '236P+P'),
        ('freeflow_strikes_2hits_heavy', '236HP>6P'),
        ('freeflow_strikes_2hits_light', '236LP>6P'),
        ('freeflow_strikes_2hits_medium', '236MP>6P'),
        ('freeflow_strikes_2hits_od', '236P+P>6P'),
        ('freeflow_strikes_heavy', '236HP>6P>6P'),
        ('freeflow_strikes_light', '236LP>6P>6P'),
        ('freeflow_strikes_medium', '236MP>6P>6P'),
        ('freeflow_strikes_od', '236P+P>6P>6P'),
        ('full_moon_kick', '6MK>MK>P'),
        ('full_moon_kick_2hits', '6MK>MK'),
        ('intoxicated_assault_1hit', '4HP>HP'),
        ('phantom_sway', '2HK>HK>P'),
        ('phantom_sway_2hits', '2HK>HK'),
        ('rush_drink_level_1_standing_light_punch', 'DR > LP'),
        ('swagger_hermit_punch', '214P>6P'),
        ('swagger_hermit_punch_od', '214P+P>6P')
      ));

-- ===== ingrid =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('glowing_touch', '4MK>HP'),
        ('luminous_uppercut', '4HP>HP'),
        ('pretty_heel_kick', 'MP>MK'),
        ('sa1_shining_sun_lv2', '236236K(hold) (SA1)'),
        ('sa2_order_of_the_sun_lv2', '214214P(hold) (SA2)'),
        ('satelite_leap', 'HK>HK'),
        ('sun_flare_light', '214LP'),
        ('sun_flare_lv1', '214MP|214HP'),
        ('sun_flare_lv1_od', '214P+P'),
        ('sun_flare_lv2', '214HP')
      ));

-- ===== guile =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('double_shot', '2MP>2MP'),
        ('drake_fang', '2MK>6MP'),
        ('phantom_cutter', '2HK>3HK'),
        ('recoil_cannon', 'MP>4HP'),
        ('sonic_break_od', 'P'),
        ('sonic_cross_light', '6LP'),
        ('throw_back', '4LP+LK'),
        ('throw_forward', '5/6LP+LK')
      ));

-- ===== elena =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('fluttering_lark', '2MK>HK'),
        ('handstand_whip', '6MK>MK'),
        ('hind_kick', 'MK>HK'),
        ('leopard_snap_od', '6LK'),
        ('lynx_whirl_light', '6LP'),
        ('lynx_whirl_medium', '6MP'),
        ('lynx_whirl_od', '6P'),
        ('mallet_smash_od', '6HK'),
        ('moon_glider_heavy', '214HP>6P'),
        ('moon_glider_light', '214LP>6P'),
        ('moon_glider_medium', '214MP>6P'),
        ('moon_glider_od', '214P+P>6P'),
        ('raptor_range', 'MP>HP'),
        ('soaring_raid', 'LP>MK'),
        ('starling_beak', 'MP>MP'),
        ('trunk_slap', '6HP>HP>HP'),
        ('trunk_slap_2hits', '6HP>HP'),
        ('turning_tail', 'HP>HP')
      ));

-- ===== ed =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('body_blow_combination', 'MP>HP'),
        ('cobra_punch', '6HP'),
        ('flicker_combination', 'LK>LK>LK'),
        ('flicker_combination_2hits', 'LK>LK'),
        ('hitman_combination', 'MK>MK>HP'),
        ('hitman_combination_2hits', 'MK>MK'),
        ('kill_switch_break', '6P'),
        ('low_smash_combination', '2HK>HP'),
        ('rush_cobra_punch', 'DR > 6HP')
      ));

-- ===== e_honda =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('crouching_medium_kick', '2MK'),
        ('rush_crouching_medium_kick', 'DR > 2MK'),
        ('taiho_cannon_lift_od', '2P'),
        ('teppo_triple_slap_1hit_od', 'P'),
        ('teppo_triple_slap_od', 'P>P'),
        ('toko_shizume_sumo_spirit', 'MP>3HK>2HK')
      ));

-- ===== dhalsim =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('k_yoga_teleport_backward', '4K+K+K'),
        ('k_yoga_teleport_forward', '6K+K+K'),
        ('p_yoga_teleport_backward', '4P+P+P'),
        ('sa2_yoga_sunburst_holding', '214214K(hold) (SA2)'),
        ('yoga_flame_heavy', '63214HP'),
        ('yoga_flame_light', '63214LP'),
        ('yoga_flame_medium', '63214MP'),
        ('yoga_flame_od', '63214P+P'),
        ('yoga_teleport', '6P+P+P')
      ));

-- ===== dee_jay =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('crouching_light_kick', '2LK'),
        ('dee_jay_special', 'MP>HP>HK'),
        ('dee_jay_special_2hits', 'MP>HP'),
        ('funky_dance', 'MP>MP>HP'),
        ('funky_dance_2hits', 'MP>MP'),
        ('funky_dance_feint', 'MP>MP>4HP'),
        ('funky_slicer_od', 'LK'),
        ('juggling_dash_od', '6P'),
        ('juggling_sway_od', '4P'),
        ('maximum_strike_od', 'HK'),
        ('rush_crouching_light_kick', 'DR > 2LK'),
        ('sa2_climactic_strike', 'HP (SA2)'),
        ('sa2_encore_beat', 'HK (SA2)'),
        ('threebeat_combo', 'LP>MK>MK'),
        ('threebeat_combo_2hits', 'LP>MK'),
        ('waning_moon_od', 'MK')
      ));

-- ===== chun_li =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('forward_strike', 'LK'),
        ('hundred_lightning_kicks_heavy', '236HK'),
        ('hundred_lightning_kicks_light', '236LK'),
        ('hundred_lightning_kicks_medium', '236MK'),
        ('hundred_lightning_kicks_od', '236K+K'),
        ('lotus_fist', 'HP'),
        ('orchid_palm', 'LP'),
        ('sa1_kikosho', '236236P (SA1)'),
        ('senpu_kick', 'MK'),
        ('snake_strike', 'MP'),
        ('soaring_eagle_punches', 'HP>HP')
      ));

-- ===== cammy =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('cannon_spike_holding_heavy', '623HK(hold)'),
        ('cannon_strike_light_hooligan_combination', 'K'),
        ('hooligan_combination_holding_heavy', '236HP(hold)'),
        ('lift_combination', '4MP>HK'),
        ('reverse_edge_light_hooligan_combination', '2K'),
        ('sa2_killer_bee_spin', '214214P (SA2)'),
        ('silent_step_light', 'P'),
        ('spiral_arrow_holding_heavy', '236HK(hold)'),
        ('swing_combination', 'HP>HK')
      ));

-- ===== c_viper =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('double_burn', 'K+K'),
        ('focus_force_holding', '214K(hold)'),
        ('focus_force_holding_od', '214K+K(hold)'),
        ('high_jumping_heavy_punch', 'HP'),
        ('high_jumping_light_kick', 'LK'),
        ('high_jumping_light_punch', 'LP'),
        ('high_jumping_medium_kick', 'MK'),
        ('high_jumping_medium_punch', 'MP'),
        ('knuckled_pursuit', 'P+P'),
        ('thunder_dash_feint_light', 'K'),
        ('tracer_combination_light', '6P+P')
      ));

-- ===== blanka =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('raid_jump', 'K'),
        ('rolling_attack_heavy', '[4]6HP'),
        ('rolling_attack_light', '[4]6LP'),
        ('rolling_attack_medium', '[4]6MP'),
        ('rolling_attack_od', '[4]6P+P'),
        ('rolling_cannon', '1P'),
        ('rolling_cannon_back', '4P'),
        ('rolling_cannon_down', '2P'),
        ('rolling_cannon_down_forward', '3P'),
        ('rolling_cannon_forward', '6P'),
        ('rolling_cannon_up', '8P'),
        ('rolling_cannon_up_back', '7P'),
        ('rolling_cannon_up_forward', '9P'),
        ('rush_raid_jump', 'DR > K'),
        ('rush_wild_lift', 'DR > P'),
        ('wild_lift', 'P')
      ));

-- ===== alex =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('air_stampede', 'MK'),
        ('crouching_heavy_punch', '2HP'),
        ('heavy_lariat', 'HP'),
        ('heavy_slashing_elbow', '6HP'),
        ('hyper_takedown', 'LP+LK'),
        ('light_slashing_elbow', '6LP'),
        ('palm_jab', 'LP'),
        ('palm_strikes', 'MP>HP'),
        ('power_drop', '63214P'),
        ('rush_air_stampede', 'DR > MK'),
        ('rush_crouching_heavy_punch', 'DR > 2HP'),
        ('rush_heavy_lariat', 'DR > HP'),
        ('rush_heavy_slashing_elbow', 'DR > 6HP'),
        ('rush_hyper_takedown', 'DR > LP+LK'),
        ('rush_light_slashing_elbow', 'DR > 6LP'),
        ('rush_palm_jab', 'DR > LP'),
        ('rush_shoulder_launcher', 'DR > MP'),
        ('rush_sweep_combination_1hit', 'DR > HK'),
        ('rush_tactical_hop', 'DR > LK'),
        ('sa2_omega_wing_buster', 'P+P (SA2)'),
        ('shoulder_launcher', 'MP'),
        ('sweep_combination', 'HK>HK'),
        ('sweep_combination_1hit', 'HK'),
        ('tactical_hop', 'LK'),
        ('twisted_drop', '2LK>2HK')
      ));

-- ===== akuma =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('adamant_flame_heavy', '214HP>6P'),
        ('adamant_flame_light', '214LP>6P'),
        ('adamant_flame_medium', '214MP>6P'),
        ('adamant_flame_od', '214P+P>6P'),
        ('aerial_tatsumaki_zanku_kyaku', '214K'),
        ('bone_crusher_axe_kick', 'MK>HK'),
        ('demon_blade_kick_od', 'K'),
        ('demon_gou_zanku', '236P'),
        ('demon_guillotine_od', 'P'),
        ('demon_swoop_od', '[2]'),
        ('gou_hadoken_heavy', '236HP'),
        ('gou_hadoken_holding_heavy', '236HP(hold)'),
        ('gou_hadoken_holding_light', '236LP(hold)'),
        ('gou_hadoken_holding_medium', '236MP(hold)'),
        ('gou_hadoken_holding_od', '236P+P(hold)'),
        ('gou_hadoken_light', '236LP'),
        ('gou_hadoken_medium', '236MP'),
        ('gou_hadoken_od', '236P+P'),
        ('kikoku_combination', '6HP>6HP>HK'),
        ('kikoku_combination_2hits', '6HP>6HP'),
        ('oboro_throw', 'LP+LK'),
        ('sa1_tenma_gozanku', '236236K (SA1)'),
        ('viscera_piercer', 'MP>MP')
      ));

-- ===== aki =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND EXISTS (
    SELECT 1 FROM moves m JOIN characters c ON c.id = m.character_id
    WHERE m.id = preset_aliases.move_id AND c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
      AND (m.code, preset_aliases.alias_text) IN (VALUES
        ('crouching_heavy_punch', '2HP'),
        ('entrapment', 'LP+LK'),
        ('heel_strike', 'K'),
        ('nightshade_chaser_od', '6P'),
        ('rush_crouching_heavy_punch', 'DR > 2HP'),
        ('venomous_fang', 'P')
      ));

