-- 000019_data_sf6_1217_balance.down.sql
-- M43-17: SF6 の 2026-12-17 のバランス調整を反映する(D-1434 ・D-1438)。
--   既存の行 64 行の値 98 個を直し、新しい行 8 行を足し、値が変わった行に FR702 の印 2026.12.17.01 を付ける。
--   ★games.current_data_version の引き上げは 000020_games_version_20261217(層 A)が行う。
-- ★層 B(CC-BY-SA-4.0)。SF6 の事実であり GAME_TABLES へ書くため `_data_` を持つ。
-- ★スキーマ変更なし。★既存のマイグレ(000001〜000018)は書き換えない。
-- ★値の正本: アルジュンの円筒 4 行の持続 42 ／ 79 ・OD の発生 15 ／ 26 は指示書 M43-17 §1.2 #3(D-1438)。
--   それ以外は docs/progress/M43-RESEARCH-01-report.md。どちらも M43-17 の Plan で開発者が承認した全行の表に写した。
--   (RESEARCH の円筒の 32 ／ 34 は暫定値であり、採らない)
-- ★アルジュンの息吹の円筒 4 行は持続に画面に残るフレームを入れる(全体は本体が動けるまで)。
--   ⇒ 発生 ＋ 持続 − 1 ＋ 硬直 ＝ 全体 に合わない。理由つきの例外(internal/seedgen の totalFormulaExceptions)。
-- 本ファイルは internal/seedgen が character_data/*.csv と generate_m4317.go から生成した成果物(手編集しない)。
--   再生成: TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestM4317_MigrationIsGenerated
--   ★適用済み(internal/migrationpin/applied.sha256 に載った後)は再生成しない(character_data/seed-progress.md)。
-- down は up の逆である(印 → 足した行 → 値の順に戻す。版は 000020 の down が戻す)。
-- ★忠実に戻せないもの:
--   (1) sqlite_sequence(moves ・preset_aliases の AUTOINCREMENT の採番の位置)は戻さない。
--   (2) 利用者が up の後に足した行の技で作った行(コンボのステップ ・セットプレイ等)は消さない。
--       マイグレは FK=OFF の接続で走るため down は止まらず、それらの move_id は宙吊りになる
--       (000017 の down と同じ扱い)。
--   (3) 値は列ごとに「本マイグレが入れた値と同じ」行だけを戻す。up の後に利用者が別の値へ編集した列は戻さない。
--       ★ただし利用者が up の後にたまたま新しい値と同じ値を入れた列は、区別できずに旧へ戻る。
--   (4) 印(last_changed_game_version)は NULL へ戻す(000019 より前は全行 NULL＝CSV の列はすべて空だった)。

-- ===== moves.last_changed_game_version: FR702 の印(CSV) =====
-- ===== zangief =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('german_suplex', 'brain_buster', 'siberian_express', 'siberian_express_od', 'rush_siberian_express', 'rush_siberian_express_od');

-- ===== yasmine =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('standing_heavy_punch', 'bayani_od_alon', 'talim_ng_hangin_od', 'linya_ng_liwanag', 'rush_standing_heavy_punch', 'rush_talim_ng_hangin_od', 'rush_linya_ng_liwanag', 'linya_ng_liwanag_holding', 'rush_linya_ng_liwanag_holding');

-- ===== terry =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('sa2_twin_geyser');

-- ===== ryu =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('standing_heavy_punch', 'standing_heavy_kick', 'high_double_strike', 'rush_standing_heavy_punch', 'rush_standing_heavy_kick');

-- ===== manon =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('degage_heavy', 'rush_degage_heavy');

-- ===== mai =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('crouching_medium_punch', 'rush_crouching_medium_punch');

-- ===== m_bison =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('crouching_heavy_punch', 'rush_crouching_heavy_punch');

-- ===== lily =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('crouching_medium_punch', 'horn_breaker', 'rush_crouching_medium_punch', 'rush_horn_breaker');

-- ===== kimberly =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('standing_heavy_kick', 'hisen_kick', 'rush_standing_heavy_kick', 'rush_hisen_kick');

-- ===== ken =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('standing_heavy_kick', 'crouching_light_kick', 'forward_step_kick', 'rush_standing_heavy_kick');

-- ===== jamie =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('intoxicated_assault_1hit');

-- ===== ingrid =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('crouching_medium_kick', 'sun_flare_lv1', 'rush_crouching_medium_kick', 'rush_sun_flare_lv1');

-- ===== elena =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('trunk_slap_2hits');

-- ===== ed =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('crouching_light_punch', 'rush_crouching_light_punch', 'psycho_flicker_max_holding_light', 'psycho_flicker_max_holding_medium', 'psycho_flicker_max_holding_heavy', 'rush_psycho_flicker_max_holding_light', 'rush_psycho_flicker_max_holding_medium', 'rush_psycho_flicker_max_holding_heavy');

-- ===== e_honda =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('crouching_medium_punch', 'crouching_heavy_punch', 'rush_crouching_medium_punch', 'rush_crouching_heavy_punch');

-- ===== dee_jay =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('waning_moon');

-- ===== chun_li =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('hakkei', 'serenity_stream_cancel', 'sa1_aerial_kikosho', 'rush_hakkei');

-- ===== c_viper =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('crouching_medium_kick', 'rush_crouching_medium_kick');

-- ===== blanka =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('aerial_rolling_attack_od', 'lightning_beast_od_aerial_rolling_attack');

-- ===== arjun =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('breathing_ring_od', 'breathing_ring', 'rush_breathing_ring_od', 'rush_breathing_ring');

-- ===== alex =====
UPDATE moves SET last_changed_game_version = NULL
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('standing_heavy_kick_holding', 'rush_standing_heavy_kick_holding');

-- ===== moves: 足した行(CSV。official_ja_move の別名 ・original_move_id を含む) =====
-- ===== yasmine =====
DELETE FROM preset_aliases WHERE move_id IN (
    SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code IN ('linya_ng_liwanag_holding', 'rush_linya_ng_liwanag_holding'));
DELETE FROM moves WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('linya_ng_liwanag_holding', 'rush_linya_ng_liwanag_holding');

-- ===== ed =====
DELETE FROM preset_aliases WHERE move_id IN (
    SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code IN ('psycho_flicker_max_holding_light', 'psycho_flicker_max_holding_medium', 'psycho_flicker_max_holding_heavy', 'rush_psycho_flicker_max_holding_light', 'rush_psycho_flicker_max_holding_medium', 'rush_psycho_flicker_max_holding_heavy'));
DELETE FROM moves WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('psycho_flicker_max_holding_light', 'psycho_flicker_max_holding_medium', 'psycho_flicker_max_holding_heavy', 'rush_psycho_flicker_max_holding_light', 'rush_psycho_flicker_max_holding_medium', 'rush_psycho_flicker_max_holding_heavy');

-- ===== moves: 値の変更(旧の値のままの行だけ) =====
UPDATE moves SET active = 32
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_breathing_ring_od' AND active = 79;
UPDATE moves SET startup = 28
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_breathing_ring_od' AND startup = 26;
UPDATE moves SET active = 32
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'breathing_ring_od' AND active = 79;
UPDATE moves SET startup = 17
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'breathing_ring_od' AND startup = 15;
UPDATE moves SET active = 32
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_breathing_ring' AND active = 42;
UPDATE moves SET active = 32
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'breathing_ring' AND active = 42;
UPDATE moves SET total = 65
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_linya_ng_liwanag' AND total = 63;
UPDATE moves SET startup = 33
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_linya_ng_liwanag' AND startup = 31;
UPDATE moves SET total = 54
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'linya_ng_liwanag' AND total = 52;
UPDATE moves SET startup = 22
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'linya_ng_liwanag' AND startup = 20;
UPDATE moves SET total = 60
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_talim_ng_hangin_od' AND total = 57;
UPDATE moves SET startup = 31
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_talim_ng_hangin_od' AND startup = 28;
UPDATE moves SET total = 49
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'talim_ng_hangin_od' AND total = 46;
UPDATE moves SET startup = 20
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'talim_ng_hangin_od' AND startup = 17;
UPDATE moves SET on_block = -1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'bayani_od_alon' AND on_block = 1;
UPDATE moves SET damage = 800
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_standing_heavy_punch' AND damage = 900;
UPDATE moves SET damage = 800
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'standing_heavy_punch' AND damage = 900;
UPDATE moves SET on_block = -11
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'trunk_slap_2hits' AND on_block = -17;
UPDATE moves SET on_hit = 7
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_light_punch' AND on_hit = 8;
UPDATE moves SET on_hit = 3
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_light_punch' AND on_hit = 4;
UPDATE moves SET total = 44
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_heavy_punch' AND total = 43;
UPDATE moves SET recovery = 19
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_heavy_punch' AND recovery = 18;
UPDATE moves SET active = 4
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_heavy_punch' AND active = 5;
UPDATE moves SET startup = 22
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_heavy_punch' AND startup = 21;
UPDATE moves SET total = 33
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_heavy_punch' AND total = 32;
UPDATE moves SET recovery = 19
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_heavy_punch' AND recovery = 18;
UPDATE moves SET active = 4
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_heavy_punch' AND active = 5;
UPDATE moves SET startup = 11
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_heavy_punch' AND startup = 10;
UPDATE moves SET on_hit = 7
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_punch' AND on_hit = 9;
UPDATE moves SET on_hit = 3
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_punch' AND on_hit = 5;
UPDATE moves SET on_block = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'waning_moon' AND on_block = 2;
UPDATE moves SET on_block = -20
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'sa1_aerial_kikosho' AND on_block = -18;
UPDATE moves SET total = 37
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'serenity_stream_cancel' AND total = 32;
UPDATE moves SET active = 37
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'serenity_stream_cancel' AND active = 32;
UPDATE moves SET on_block = 3
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_hakkei' AND on_block = 5;
UPDATE moves SET on_block = -1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'hakkei' AND on_block = 1;
UPDATE moves SET on_block = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'lightning_beast_od_aerial_rolling_attack' AND on_block = -3;
UPDATE moves SET total = 40
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'lightning_beast_od_aerial_rolling_attack' AND total = 44;
UPDATE moves SET recovery = 15
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'lightning_beast_od_aerial_rolling_attack' AND recovery = 19;
UPDATE moves SET on_block = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'aerial_rolling_attack_od' AND on_block = -3;
UPDATE moves SET total = 40
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'aerial_rolling_attack_od' AND total = 44;
UPDATE moves SET recovery = 15
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'aerial_rolling_attack_od' AND recovery = 19;
UPDATE moves SET on_block = 6
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_standing_heavy_kick_holding' AND on_block = 7;
UPDATE moves SET on_block = 2
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'standing_heavy_kick_holding' AND on_block = 3;
UPDATE moves SET on_block = -11
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'intoxicated_assault_1hit' AND on_block = -10;
UPDATE moves SET on_block = -5
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_heavy_punch' AND on_block = 0;
UPDATE moves SET on_block = -9
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_heavy_punch' AND on_block = -4;
UPDATE moves SET on_block = -9
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_degage_heavy' AND on_block = -10;
UPDATE moves SET on_block = -9
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'degage_heavy' AND on_block = -10;
UPDATE moves SET total = 79
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_siberian_express_od' AND total = 90;
UPDATE moves SET recovery = 44
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_siberian_express_od' AND recovery = 55;
UPDATE moves SET total = 81
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_siberian_express' AND total = 95;
UPDATE moves SET recovery = 41
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_siberian_express' AND recovery = 55;
UPDATE moves SET total = 68
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'siberian_express_od' AND total = 79;
UPDATE moves SET recovery = 44
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'siberian_express_od' AND recovery = 55;
UPDATE moves SET total = 70
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'siberian_express' AND total = 84;
UPDATE moves SET recovery = 41
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'siberian_express' AND recovery = 55;
UPDATE moves SET total = 30
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'brain_buster' AND total = 33;
UPDATE moves SET startup = 5
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'brain_buster' AND startup = 8;
UPDATE moves SET total = 30
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'german_suplex' AND total = 33;
UPDATE moves SET startup = 5
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'german_suplex' AND startup = 8;
UPDATE moves SET on_hit = 9
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_punch' AND on_hit = 8;
UPDATE moves SET on_hit = 5
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_punch' AND on_hit = 4;
UPDATE moves SET on_block = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_hisen_kick' AND on_block = 2;
UPDATE moves SET on_block = -3
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'hisen_kick' AND on_block = -2;
UPDATE moves SET on_block = 6
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_standing_heavy_kick' AND on_block = 7;
UPDATE moves SET on_block = 2
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'standing_heavy_kick' AND on_block = 3;
UPDATE moves SET total = 46
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_horn_breaker' AND total = 48;
UPDATE moves SET recovery = 18
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_horn_breaker' AND recovery = 20;
UPDATE moves SET total = 35
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'horn_breaker' AND total = 37;
UPDATE moves SET recovery = 18
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'horn_breaker' AND recovery = 20;
UPDATE moves SET on_block = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_punch' AND on_block = 2;
UPDATE moves SET total = 39
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_punch' AND total = 38;
UPDATE moves SET startup = 19
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_punch' AND startup = 18;
UPDATE moves SET on_block = -3
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_punch' AND on_block = -2;
UPDATE moves SET total = 28
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_punch' AND total = 27;
UPDATE moves SET startup = 8
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_punch' AND startup = 7;
UPDATE moves SET total = 70
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'sa2_twin_geyser' AND total = 69;
UPDATE moves SET recovery = 43
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'sa2_twin_geyser' AND recovery = 42;
UPDATE moves SET total = 38
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_kick' AND total = 40;
UPDATE moves SET recovery = 17
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_kick' AND recovery = 19;
UPDATE moves SET total = 27
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_kick' AND total = 29;
UPDATE moves SET recovery = 17
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_kick' AND recovery = 19;
UPDATE moves SET recovery = 21
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_sun_flare_lv1' AND recovery = 19;
UPDATE moves SET active = 6
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_sun_flare_lv1' AND active = 8;
UPDATE moves SET recovery = 21
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'sun_flare_lv1' AND recovery = 19;
UPDATE moves SET active = 6
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'sun_flare_lv1' AND active = 8;
UPDATE moves SET on_hit = 5
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_kick' AND on_hit = 6;
UPDATE moves SET on_hit = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_kick' AND on_hit = 2;
UPDATE moves SET chain_cancel_total = 13
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_light_kick' AND chain_cancel_total = 12;
UPDATE moves SET on_hit = 3
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'forward_step_kick' AND on_hit = 2;
UPDATE moves SET on_block = -1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_standing_heavy_kick' AND on_block = 0;
UPDATE moves SET on_block = -5
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'standing_heavy_kick' AND on_block = -4;
UPDATE moves SET on_block = -8
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'high_double_strike' AND on_block = 3;
UPDATE moves SET on_block = 5
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_standing_heavy_kick' AND on_block = 7;
UPDATE moves SET on_block = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'standing_heavy_kick' AND on_block = 3;
UPDATE moves SET on_block = 2
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_standing_heavy_punch' AND on_block = 1;
UPDATE moves SET on_block = -2
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'standing_heavy_punch' AND on_block = -3;

