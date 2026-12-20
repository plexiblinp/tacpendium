-- 000019_data_sf6_1217_balance.up.sql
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
-- ★利用者の行は上書きしない: 値の UPDATE は列ごとに seed の値のままの列だけを直す(利用者が編集した値は残る)。
--   ★列ごとに判定するため、利用者が 1 列だけ編集した行では残りの列だけが新しくなり、
--     発生 ＋ 持続 − 1 ＋ 硬直 ＝ 全体 に合わない行が残りうる(例＝リリー しゃがみ中P の startup だけを編集してあると total だけが 27 になる)。
-- ★利用者の行との衝突: moves は UNIQUE(character_id, code)。足す行と同じ code の行が既に在れば up は失敗する。

-- ===== moves: 値の変更(旧の値のままの行だけ) =====
UPDATE moves SET on_block = -3
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'standing_heavy_punch' AND on_block = -2;
UPDATE moves SET on_block = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_standing_heavy_punch' AND on_block = 2;
UPDATE moves SET on_block = 3
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'standing_heavy_kick' AND on_block = 1;
UPDATE moves SET on_block = 7
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_standing_heavy_kick' AND on_block = 5;
UPDATE moves SET on_block = 3
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'high_double_strike' AND on_block = -8;
UPDATE moves SET on_block = -4
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'standing_heavy_kick' AND on_block = -5;
UPDATE moves SET on_block = 0
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_standing_heavy_kick' AND on_block = -1;
UPDATE moves SET on_hit = 2
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'forward_step_kick' AND on_hit = 3;
UPDATE moves SET chain_cancel_total = 12
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_light_kick' AND chain_cancel_total = 13;
UPDATE moves SET on_hit = 2
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_kick' AND on_hit = 1;
UPDATE moves SET on_hit = 6
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_kick' AND on_hit = 5;
UPDATE moves SET active = 8
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'sun_flare_lv1' AND active = 6;
UPDATE moves SET recovery = 19
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'sun_flare_lv1' AND recovery = 21;
UPDATE moves SET active = 8
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_sun_flare_lv1' AND active = 6;
UPDATE moves SET recovery = 19
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_sun_flare_lv1' AND recovery = 21;
UPDATE moves SET recovery = 19
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_kick' AND recovery = 17;
UPDATE moves SET total = 29
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_kick' AND total = 27;
UPDATE moves SET recovery = 19
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_kick' AND recovery = 17;
UPDATE moves SET total = 40
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_kick' AND total = 38;
UPDATE moves SET recovery = 42
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'sa2_twin_geyser' AND recovery = 43;
UPDATE moves SET total = 69
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'sa2_twin_geyser' AND total = 70;
UPDATE moves SET startup = 7
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_punch' AND startup = 8;
UPDATE moves SET total = 27
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_punch' AND total = 28;
UPDATE moves SET on_block = -2
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_punch' AND on_block = -3;
UPDATE moves SET startup = 18
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_punch' AND startup = 19;
UPDATE moves SET total = 38
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_punch' AND total = 39;
UPDATE moves SET on_block = 2
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_punch' AND on_block = 1;
UPDATE moves SET recovery = 20
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'horn_breaker' AND recovery = 18;
UPDATE moves SET total = 37
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'horn_breaker' AND total = 35;
UPDATE moves SET recovery = 20
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_horn_breaker' AND recovery = 18;
UPDATE moves SET total = 48
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_horn_breaker' AND total = 46;
UPDATE moves SET on_block = 3
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'standing_heavy_kick' AND on_block = 2;
UPDATE moves SET on_block = 7
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_standing_heavy_kick' AND on_block = 6;
UPDATE moves SET on_block = -2
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'hisen_kick' AND on_block = -3;
UPDATE moves SET on_block = 2
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_hisen_kick' AND on_block = 1;
UPDATE moves SET on_hit = 4
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_punch' AND on_hit = 5;
UPDATE moves SET on_hit = 8
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_punch' AND on_hit = 9;
UPDATE moves SET startup = 8
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'german_suplex' AND startup = 5;
UPDATE moves SET total = 33
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'german_suplex' AND total = 30;
UPDATE moves SET startup = 8
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'brain_buster' AND startup = 5;
UPDATE moves SET total = 33
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'brain_buster' AND total = 30;
UPDATE moves SET recovery = 55
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'siberian_express' AND recovery = 41;
UPDATE moves SET total = 84
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'siberian_express' AND total = 70;
UPDATE moves SET recovery = 55
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'siberian_express_od' AND recovery = 44;
UPDATE moves SET total = 79
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'siberian_express_od' AND total = 68;
UPDATE moves SET recovery = 55
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_siberian_express' AND recovery = 41;
UPDATE moves SET total = 95
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_siberian_express' AND total = 81;
UPDATE moves SET recovery = 55
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_siberian_express_od' AND recovery = 44;
UPDATE moves SET total = 90
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_siberian_express_od' AND total = 79;
UPDATE moves SET on_block = -10
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'degage_heavy' AND on_block = -9;
UPDATE moves SET on_block = -10
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_degage_heavy' AND on_block = -9;
UPDATE moves SET on_block = -4
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_heavy_punch' AND on_block = -9;
UPDATE moves SET on_block = 0
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_heavy_punch' AND on_block = -5;
UPDATE moves SET on_block = -10
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'intoxicated_assault_1hit' AND on_block = -11;
UPDATE moves SET on_block = 3
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'standing_heavy_kick_holding' AND on_block = 2;
UPDATE moves SET on_block = 7
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_standing_heavy_kick_holding' AND on_block = 6;
UPDATE moves SET recovery = 19
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'aerial_rolling_attack_od' AND recovery = 15;
UPDATE moves SET total = 44
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'aerial_rolling_attack_od' AND total = 40;
UPDATE moves SET on_block = -3
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'aerial_rolling_attack_od' AND on_block = 1;
UPDATE moves SET recovery = 19
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'lightning_beast_od_aerial_rolling_attack' AND recovery = 15;
UPDATE moves SET total = 44
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'lightning_beast_od_aerial_rolling_attack' AND total = 40;
UPDATE moves SET on_block = -3
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'lightning_beast_od_aerial_rolling_attack' AND on_block = 1;
UPDATE moves SET on_block = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'hakkei' AND on_block = -1;
UPDATE moves SET on_block = 5
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_hakkei' AND on_block = 3;
UPDATE moves SET active = 32
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'serenity_stream_cancel' AND active = 37;
UPDATE moves SET total = 32
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'serenity_stream_cancel' AND total = 37;
UPDATE moves SET on_block = -18
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'sa1_aerial_kikosho' AND on_block = -20;
UPDATE moves SET on_block = 2
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'waning_moon' AND on_block = 1;
UPDATE moves SET on_hit = 5
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_medium_punch' AND on_hit = 3;
UPDATE moves SET on_hit = 9
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_medium_punch' AND on_hit = 7;
UPDATE moves SET startup = 10
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_heavy_punch' AND startup = 11;
UPDATE moves SET active = 5
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_heavy_punch' AND active = 4;
UPDATE moves SET recovery = 18
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_heavy_punch' AND recovery = 19;
UPDATE moves SET total = 32
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_heavy_punch' AND total = 33;
UPDATE moves SET startup = 21
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_heavy_punch' AND startup = 22;
UPDATE moves SET active = 5
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_heavy_punch' AND active = 4;
UPDATE moves SET recovery = 18
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_heavy_punch' AND recovery = 19;
UPDATE moves SET total = 43
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_heavy_punch' AND total = 44;
UPDATE moves SET on_hit = 4
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_light_punch' AND on_hit = 3;
UPDATE moves SET on_hit = 8
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_crouching_light_punch' AND on_hit = 7;
UPDATE moves SET on_block = -17
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'trunk_slap_2hits' AND on_block = -11;
UPDATE moves SET damage = 900
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'standing_heavy_punch' AND damage = 800;
UPDATE moves SET damage = 900
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_standing_heavy_punch' AND damage = 800;
UPDATE moves SET on_block = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'bayani_od_alon' AND on_block = -1;
UPDATE moves SET startup = 17
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'talim_ng_hangin_od' AND startup = 20;
UPDATE moves SET total = 46
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'talim_ng_hangin_od' AND total = 49;
UPDATE moves SET startup = 28
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_talim_ng_hangin_od' AND startup = 31;
UPDATE moves SET total = 57
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_talim_ng_hangin_od' AND total = 60;
UPDATE moves SET startup = 20
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'linya_ng_liwanag' AND startup = 22;
UPDATE moves SET total = 52
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'linya_ng_liwanag' AND total = 54;
UPDATE moves SET startup = 31
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_linya_ng_liwanag' AND startup = 33;
UPDATE moves SET total = 63
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_linya_ng_liwanag' AND total = 65;
UPDATE moves SET active = 42
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'breathing_ring' AND active = 32;
UPDATE moves SET active = 42
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_breathing_ring' AND active = 32;
UPDATE moves SET startup = 15
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'breathing_ring_od' AND startup = 17;
UPDATE moves SET active = 79
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'breathing_ring_od' AND active = 32;
UPDATE moves SET startup = 26
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_breathing_ring_od' AND startup = 28;
UPDATE moves SET active = 79
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'rush_breathing_ring_od' AND active = 32;

-- ===== moves: 足した行(CSV。official_ja_move の別名 ・original_move_id を含む) =====
-- ===== ed (6 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'psycho_flicker_max_holding_light' AS code, 'special' AS category, 1200 AS damage, 89 AS startup, 5 AS active, 117 AS total, NULL AS on_hit, 4 AS on_block, 24 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'psycho_flicker_max_holding_medium', 'special', 1200, 89, 5, 117, NULL, 4, 24, 0, NULL
  UNION ALL SELECT 'psycho_flicker_max_holding_heavy', 'special', 1200, 89, 10, 117, NULL, NULL, 19, 0, NULL
  UNION ALL SELECT 'rush_psycho_flicker_max_holding_light', 'rush_variant', 1200, 100, 5, 128, NULL, 4, 24, 0, NULL
  UNION ALL SELECT 'rush_psycho_flicker_max_holding_medium', 'rush_variant', 1200, 100, 5, 128, NULL, 4, 24, 0, NULL
  UNION ALL SELECT 'rush_psycho_flicker_max_holding_heavy', 'rush_variant', 1200, 100, 10, 128, NULL, NULL, 19, 0, NULL
) AS v
WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_psycho_flicker_max_holding_light' THEN 'psycho_flicker_max_holding_light'
        WHEN 'rush_psycho_flicker_max_holding_medium' THEN 'psycho_flicker_max_holding_medium'
        WHEN 'rush_psycho_flicker_max_holding_heavy' THEN 'psycho_flicker_max_holding_heavy'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_psycho_flicker_max_holding_light', 'rush_psycho_flicker_max_holding_medium', 'rush_psycho_flicker_max_holding_heavy');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'psycho_flicker_max_holding_light' AS code, '【最大ホールド】弱サイコフリッカー' AS alias_text
  UNION ALL SELECT 'psycho_flicker_max_holding_medium', '【最大ホールド】中サイコフリッカー'
  UNION ALL SELECT 'psycho_flicker_max_holding_heavy', '【最大ホールド】強サイコフリッカー'
  UNION ALL SELECT 'rush_psycho_flicker_max_holding_light', '【最大ホールド】弱サイコフリッカー(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_flicker_max_holding_medium', '【最大ホールド】中サイコフリッカー(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_flicker_max_holding_heavy', '【最大ホールド】強サイコフリッカー(ラッシュ)'
) AS v
WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== yasmine (2 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'linya_ng_liwanag_holding' AS code, 'special' AS category, 1100 AS damage, 22 AS startup, 13 AS active, 54 AS total, NULL AS on_hit, -3 AS on_block, 20 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_linya_ng_liwanag_holding', 'rush_variant', 1100, 33, 13, 65, NULL, -3, 20, 0, NULL
) AS v
WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_linya_ng_liwanag_holding' THEN 'linya_ng_liwanag_holding'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_linya_ng_liwanag_holding');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'linya_ng_liwanag_holding' AS code, '【ホールド】リニャ・ン・リワナグ' AS alias_text
  UNION ALL SELECT 'rush_linya_ng_liwanag_holding', '【ホールド】リニャ・ン・リワナグ(ラッシュ)'
) AS v
WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== moves.is_derived: 足した行(CSV) =====
-- ===== ed (6 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('psycho_flicker_max_holding_light', 'psycho_flicker_max_holding_medium', 'psycho_flicker_max_holding_heavy', 'rush_psycho_flicker_max_holding_light', 'rush_psycho_flicker_max_holding_medium', 'rush_psycho_flicker_max_holding_heavy');

-- ===== yasmine (2 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('linya_ng_liwanag_holding', 'rush_linya_ng_liwanag_holding');

-- ===== moves: seedgen が SQL へ出さない列(足した行。値は CSV) =====
-- ===== ed (6 moves) =====
UPDATE moves SET startup_basis = 'standalone'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('psycho_flicker_max_holding_light', 'psycho_flicker_max_holding_medium', 'psycho_flicker_max_holding_heavy');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_psycho_flicker_max_holding_light', 'rush_psycho_flicker_max_holding_medium', 'rush_psycho_flicker_max_holding_heavy');
UPDATE moves SET fastest_unreachable = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND fastest_unreachable = 0 AND code IN ('psycho_flicker_max_holding_heavy', 'rush_psycho_flicker_max_holding_heavy');
-- ===== yasmine (2 moves) =====
UPDATE moves SET startup_basis = 'standalone'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('linya_ng_liwanag_holding');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_linya_ng_liwanag_holding');

-- ===== moves.last_changed_game_version: FR702 の印(CSV) =====
-- ===== alex (2 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('standing_heavy_kick_holding', 'rush_standing_heavy_kick_holding');

-- ===== arjun (4 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('breathing_ring_od', 'breathing_ring', 'rush_breathing_ring_od', 'rush_breathing_ring');

-- ===== blanka (2 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('aerial_rolling_attack_od', 'lightning_beast_od_aerial_rolling_attack');

-- ===== c_viper (2 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('crouching_medium_kick', 'rush_crouching_medium_kick');

-- ===== chun_li (4 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('hakkei', 'serenity_stream_cancel', 'sa1_aerial_kikosho', 'rush_hakkei');

-- ===== dee_jay (1 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('waning_moon');

-- ===== e_honda (4 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('crouching_medium_punch', 'crouching_heavy_punch', 'rush_crouching_medium_punch', 'rush_crouching_heavy_punch');

-- ===== ed (8 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('crouching_light_punch', 'rush_crouching_light_punch', 'psycho_flicker_max_holding_light', 'psycho_flicker_max_holding_medium', 'psycho_flicker_max_holding_heavy', 'rush_psycho_flicker_max_holding_light', 'rush_psycho_flicker_max_holding_medium', 'rush_psycho_flicker_max_holding_heavy');

-- ===== elena (1 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('trunk_slap_2hits');

-- ===== ingrid (4 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('crouching_medium_kick', 'sun_flare_lv1', 'rush_crouching_medium_kick', 'rush_sun_flare_lv1');

-- ===== jamie (1 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('intoxicated_assault_1hit');

-- ===== ken (4 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('standing_heavy_kick', 'crouching_light_kick', 'forward_step_kick', 'rush_standing_heavy_kick');

-- ===== kimberly (4 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('standing_heavy_kick', 'hisen_kick', 'rush_standing_heavy_kick', 'rush_hisen_kick');

-- ===== lily (4 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('crouching_medium_punch', 'horn_breaker', 'rush_crouching_medium_punch', 'rush_horn_breaker');

-- ===== m_bison (2 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('crouching_heavy_punch', 'rush_crouching_heavy_punch');

-- ===== mai (2 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('crouching_medium_punch', 'rush_crouching_medium_punch');

-- ===== manon (2 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('degage_heavy', 'rush_degage_heavy');

-- ===== ryu (5 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('standing_heavy_punch', 'standing_heavy_kick', 'high_double_strike', 'rush_standing_heavy_punch', 'rush_standing_heavy_kick');

-- ===== terry (1 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('sa2_twin_geyser');

-- ===== yasmine (9 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('standing_heavy_punch', 'bayani_od_alon', 'talim_ng_hangin_od', 'linya_ng_liwanag', 'rush_standing_heavy_punch', 'rush_talim_ng_hangin_od', 'rush_linya_ng_liwanag', 'linya_ng_liwanag_holding', 'rush_linya_ng_liwanag_holding');

-- ===== zangief (6 moves) =====
UPDATE moves SET last_changed_game_version = '2026.12.17.01'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('german_suplex', 'brain_buster', 'siberian_express', 'siberian_express_od', 'rush_siberian_express', 'rush_siberian_express_od');

