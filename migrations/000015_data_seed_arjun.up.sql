-- 000015_data_seed_arjun.up.sql
-- M43-08: SF6 の 2026-10-13 の更新で追加された新キャラ アルジュン(arjun)を配布物へ入れる。
-- ★層 B(CC-BY-SA-4.0)。SF6 の事実であり GAME_TABLES へ書くため `_data_` を持つ。
-- ★スキーマ変更なし。★既存のマイグレ(000001〜000014)と既存のキャラの行は書き換えない(アルジュンの行だけを足す)。
-- 本ファイルは internal/seedgen が character_data/arjun.csv から生成した成果物(手編集しない)。
--   CSV から出す分: moves(＋official_ja_move の別名 ・rush の original_move_id)・is_derived ・move_commands ・
--   numeric / srk の別名(既存の生成器をそのまま呼ぶ)。
--   手書きの分(generate_m4308.go の表): characters 行 ・移動 9 code ＋ drive_reversal とその別名 ・
--   seedgen が SQL へ出さない列(is_projectile ・startup_basis ・fastest_unreachable ・chain_cancel_total ・
--   first_hit_startup。値は CSV)・move_derivations。
--   再生成: TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestM4308_MigrationIsGenerated
--   ★適用済み(internal/migrationpin/applied.sha256 に載った後)は再生成しない(character_data/seed-progress.md)。
-- FK 依存順 characters → moves → move_commands / preset_aliases / move_derivations。

-- ===== characters: arjun =====
INSERT INTO characters (game_id, code, name_ja, name_en, custom_states)
SELECT g.id, 'arjun', 'アルジュン', 'Arjun', '{"states":[{"code":"divine_pillar_is_set","name_ja":"神気の巨巌接地","name_en":"Divine Pillar is set","subject":"self","scope":"persistent","type":"level","value_definition":{"kind":"integer","min":0,"max":3,"single_value":true,"options":[{"value":0,"label_ja":"なし","label_en":"None"},{"value":1,"label_ja":"神気の巨巌接地中（発動前）","label_en":"Set (before activation)"},{"value":2,"label_ja":"OD神気の巨巌接地中（発動前）","label_en":"OD set (before activation)"},{"value":3,"label_ja":"神気の巨巌接地中","label_en":"Set"}]}}],"safe_jump":{"true":43,"f5":42,"f6":41}}'
FROM games g WHERE g.code = 'sf6';

-- ===== moves: arjun(CSV。official_ja_move の別名 ・rush の original_move_id を含む) =====
-- ===== arjun (84 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'standing_light_punch' AS code, 'normal' AS category, 300 AS damage, 4 AS startup, 3 AS active, 15 AS total, 4 AS on_hit, 1 AS on_block, 9 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'standing_light_kick', 'normal', 400, 6, 3, 22, 1, -4, 14, 0, NULL
  UNION ALL SELECT 'standing_medium_punch', 'normal', 700, 11, 3, 32, 4, -2, 19, 0, NULL
  UNION ALL SELECT 'standing_medium_kick', 'normal', 700, 7, 3, 28, 2, -3, 19, 0, NULL
  UNION ALL SELECT 'standing_heavy_punch', 'normal', 800, 15, 2, 40, 2, -3, 24, 0, NULL
  UNION ALL SELECT 'standing_heavy_kick', 'normal', 800, 14, 4, 38, NULL, -3, 21, 0, NULL
  UNION ALL SELECT 'crouching_light_punch', 'normal', 300, 5, 3, 16, 5, -1, 9, 0, NULL
  UNION ALL SELECT 'crouching_light_kick', 'normal', 300, 5, 3, 19, 2, -2, 12, 0, NULL
  UNION ALL SELECT 'crouching_medium_punch', 'normal', 700, 9, 3, 33, NULL, -4, 22, 0, NULL
  UNION ALL SELECT 'crouching_medium_kick', 'normal', 600, 8, 3, 28, 5, -2, 18, 0, NULL
  UNION ALL SELECT 'crouching_heavy_punch', 'normal', 800, 10, 7, 38, -1, -5, 22, 0, NULL
  UNION ALL SELECT 'crouching_heavy_kick', 'normal', 800, 14, 3, 41, NULL, -11, 25, 0, NULL
  UNION ALL SELECT 'jumping_light_punch', 'normal', 300, 5, 8, 46, NULL, NULL, 34, 1, NULL
  UNION ALL SELECT 'jumping_light_kick', 'normal', 300, 7, 9, 46, NULL, NULL, 31, 1, NULL
  UNION ALL SELECT 'jumping_medium_punch', 'normal', 700, 8, 5, 46, NULL, NULL, 34, 1, NULL
  UNION ALL SELECT 'jumping_medium_kick', 'normal', 700, 9, 8, 46, NULL, NULL, 30, 1, NULL
  UNION ALL SELECT 'jumping_heavy_punch', 'normal', 800, 10, 6, 46, NULL, NULL, 31, 1, NULL
  UNION ALL SELECT 'jumping_heavy_kick', 'normal', 900, 10, 7, 46, NULL, NULL, 30, 1, NULL
  UNION ALL SELECT 'drive_impact', 'drive_impact', 800, 26, 2, 62, NULL, -3, 35, 0, NULL
  UNION ALL SELECT 'throw_forward', 'throw', 1200, 5, 3, 30, NULL, NULL, 23, 0, NULL
  UNION ALL SELECT 'throw_back', 'throw', 1200, 5, 3, 30, NULL, NULL, 23, 0, NULL
  UNION ALL SELECT 'drive_parry', 'system', 0, 1, 12, 45, NULL, NULL, 33, 0, NULL
  UNION ALL SELECT 'blade_of_duty', 'unique', 1000, 22, 3, 45, NULL, -3, 21, 0, NULL
  UNION ALL SELECT 'above_the_law', 'unique', 1000, 19, 3, 42, NULL, -4, 21, 0, NULL
  UNION ALL SELECT 'arm_of_justice_light', 'special', 800, 15, 7, 38, 2, -2, 17, 0, NULL
  UNION ALL SELECT 'arm_of_justice_medium', 'special', 900, 20, 7, 43, 2, -2, 17, 0, NULL
  UNION ALL SELECT 'arm_of_justice_heavy', 'special', 1000, 28, 6, 53, NULL, 2, 20, 0, NULL
  UNION ALL SELECT 'arm_of_justice_od', 'special', 1000, 23, 6, 48, NULL, 2, 20, 0, NULL
  UNION ALL SELECT 'follow_up', 'special', 800, 20, 8, 46, NULL, 1, 19, 0, '{"notes_tool":"大義の巨腕から始動。強度は問わない。初段発生は記載に悩み今は空にしている"}'
  UNION ALL SELECT 'follow_up_od', 'special', 800, 20, 8, 46, NULL, 1, 19, 0, NULL
  UNION ALL SELECT 'cruel_shoulder_light', 'special', 1000, 19, 16, 56, NULL, -4, 22, 0, NULL
  UNION ALL SELECT 'cruel_shoulder_medium', 'special', 1100, 23, 19, 60, NULL, -4, 19, 0, NULL
  UNION ALL SELECT 'cruel_shoulder_heavy', 'special', 1200, 28, 21, 75, NULL, 1, 27, 0, NULL
  UNION ALL SELECT 'cruel_shoulder_od', 'special', 1200, 22, 21, 69, NULL, 1, 27, 0, NULL
  UNION ALL SELECT 'justice_beyond_od', 'special', 1600, 37, 16, 79, NULL, -7, 27, 0, '{"notes_tool":"OD Justice Beyondから派生。空振りでも出る"}'
  UNION ALL SELECT 'justice_beyond_light', 'special', 1600, 34, 16, 76, NULL, -7, 27, 0, '{"notes_tool":"Light Justice Beyondから派生。空振りでも出る"}'
  UNION ALL SELECT 'justice_beyond_medium', 'special', 1600, 38, 16, 80, NULL, -7, 27, 0, '{"notes_tool":"Medium Justice Beyondから派生。空振りでも出る"}'
  UNION ALL SELECT 'justice_beyond_heavy', 'special', 1600, 43, 16, 85, NULL, -7, 27, 0, '{"notes_tool":"Heavy Justice Beyondから派生。空振りでも出る"}'
  UNION ALL SELECT 'breathing_ring_od', 'special', 600, 17, 32, 48, NULL, 1, 0, 0, NULL
  UNION ALL SELECT 'breathing_ring', 'special', 600, 17, 32, 48, NULL, -6, 0, 0, NULL
  UNION ALL SELECT 'breathing_shockwave_light', 'special', 800, 41, 10, 68, NULL, -7, 18, 0, '{"notes_tool":"息吹の円筒から派生、空振りでも出る"}'
  UNION ALL SELECT 'breathing_shockwave_medium', 'special', 800, 41, 10, 68, NULL, -7, 18, 0, '{"notes_tool":"息吹の円筒から派生、空振りでも出る"}'
  UNION ALL SELECT 'breathing_shockwave_heavy', 'special', 800, 41, 10, 68, NULL, -7, 18, 0, '{"notes_tool":"息吹の円筒から派生、空振りでも出る"}'
  UNION ALL SELECT 'breathing_shockwave_od', 'special', 800, 41, 10, 68, NULL, -7, 18, 0, '{"notes_tool":"OD息吹の円筒から派生、空振りでも出る。弱中強の概念はあるが、フレーム変わらないため、コンボ上の登録はmodifierに任せる"}'
  UNION ALL SELECT 'divine_pillar_light', 'special', 800, 25, 10, 55, NULL, -6, 21, 0, NULL
  UNION ALL SELECT 'divine_pillar_medium', 'special', 800, 25, 10, 55, NULL, -6, 21, 0, NULL
  UNION ALL SELECT 'divine_pillar_heavy', 'special', 800, 25, 10, 55, NULL, -6, 21, 0, NULL
  UNION ALL SELECT 'divine_pillar_od', 'special', 800, 20, 10, 50, NULL, -6, 21, 0, '{"notes_tool":"弱中強の概念はあるが、フレーム変わらないため、コンボ上の登録はmodifierに任せる"}'
  UNION ALL SELECT 'divine_pillar_projectile_light', 'special', 800, 77, 6, NULL, NULL, 24, NULL, 0, NULL
  UNION ALL SELECT 'divine_pillar_projectile_holding_light', 'special', 800, 101, 6, NULL, NULL, 24, NULL, 0, NULL
  UNION ALL SELECT 'divine_pillar_projectile_medium', 'special', 800, 77, 6, NULL, NULL, 24, NULL, 0, NULL
  UNION ALL SELECT 'divine_pillar_projectile_holding_medium', 'special', 800, 101, 6, NULL, NULL, 24, NULL, 0, NULL
  UNION ALL SELECT 'divine_pillar_projectile_heavy', 'special', 800, 77, 6, NULL, NULL, 24, NULL, 0, NULL
  UNION ALL SELECT 'divine_pillar_projectile_holding_heavy', 'special', 800, 101, 6, NULL, NULL, 24, NULL, 0, NULL
  UNION ALL SELECT 'divine_pillar_projectile_od', 'special', 800, 62, 6, NULL, NULL, 24, NULL, 0, '{"notes_tool":"弱中強の概念はあるが、フレーム変わらないため、コンボ上の登録はmodifierに任せる"}'
  UNION ALL SELECT 'divine_pillar_projectile_holding_od', 'special', 800, 96, 6, NULL, NULL, 24, NULL, 0, NULL
  UNION ALL SELECT 'ghastly_interrogation_od', 'special', 2200, 26, 3, 66, NULL, NULL, 38, 0, NULL
  UNION ALL SELECT 'ghastly_interrogation', 'special', 1600, 8, 3, 45, NULL, NULL, 35, 0, NULL
  UNION ALL SELECT 'indomitable_defense', 'special', 0, 3, 28, 60, NULL, NULL, 30, 0, '{"notes_tool":"攻撃技ではない。最速解除のフレームを記載"}'
  UNION ALL SELECT 'moral_breakdown', 'special', 1500, 53, 38, 113, NULL, 3, 23, 0, '{"notes_tool":"不撓の警衛から派生"}'
  UNION ALL SELECT 'sa1_howling_destruction', 'super_art', 2000, 8, 62, 136, NULL, -46, 67, 0, NULL
  UNION ALL SELECT 'sa2_instant_oblivion', 'super_art', 3000, 9, 4, 69, NULL, -41, 57, 0, NULL
  UNION ALL SELECT 'sa3_yakshas_order', 'super_art', 4000, 13, 3, 73, NULL, -41, 58, 0, NULL
  UNION ALL SELECT 'ca_yakshas_order', 'critical_art', 4500, 13, 3, 73, NULL, -41, 58, 0, NULL
  UNION ALL SELECT 'impose_order', 'target_combo', 1600, 17, 3, 39, 3, -3, 20, 0, '{"notes_tool":"空振りではでない。中K始動"}'
  UNION ALL SELECT 'loose_cannon', 'target_combo', 1600, 16, 3, 48, NULL, -11, 30, 0, '{"notes_tool":"空振りではでない。強P始動"}'
  UNION ALL SELECT 'suppression', 'target_combo', 2800, 18, 3, 60, NULL, NULL, 40, 0, '{"notes_tool":"不敵の調べ派生。ガードされていたら出ないのでガードフレームなし。空振りではでない。強P始動"}'
  UNION ALL SELECT 'hot_pursuit', 'target_combo', 1600, 1, 0, 16, NULL, NULL, 16, 0, '{"notes_tool":"不敵の調べ派生。ガードされていたら出ない。攻撃技ではない。空振りではでない。強P始動"}'
  UNION ALL SELECT 'penitent_fist', 'target_combo', 1600, 24, 3, 68, NULL, -23, 42, 0, '{"notes_tool":"空振りではでない。強K始動"}'
  UNION ALL SELECT 'penitent_fist_holding', 'target_combo', 1800, 41, 3, 85, NULL, -19, 42, 0, '{"notes_tool":"空振りではでない。強K始動"}'
  UNION ALL SELECT 'rush_standing_light_punch', 'rush_variant', 300, 15, 3, 26, 8, 5, 9, 0, NULL
  UNION ALL SELECT 'rush_standing_light_kick', 'rush_variant', 400, 17, 3, 33, 5, 0, 14, 0, NULL
  UNION ALL SELECT 'rush_standing_medium_punch', 'rush_variant', 700, 22, 3, 43, 8, 2, 19, 0, NULL
  UNION ALL SELECT 'rush_standing_medium_kick', 'rush_variant', 700, 18, 3, 39, 6, 1, 19, 0, NULL
  UNION ALL SELECT 'rush_standing_heavy_punch', 'rush_variant', 800, 26, 2, 51, 6, 1, 24, 0, NULL
  UNION ALL SELECT 'rush_standing_heavy_kick', 'rush_variant', 800, 25, 4, 49, NULL, 1, 21, 0, NULL
  UNION ALL SELECT 'rush_crouching_light_punch', 'rush_variant', 300, 16, 3, 27, 9, 3, 9, 0, NULL
  UNION ALL SELECT 'rush_crouching_light_kick', 'rush_variant', 300, 16, 3, 30, 6, 2, 12, 0, NULL
  UNION ALL SELECT 'rush_crouching_medium_punch', 'rush_variant', 700, 20, 3, 44, NULL, 0, 22, 0, NULL
  UNION ALL SELECT 'rush_crouching_medium_kick', 'rush_variant', 600, 19, 3, 39, 9, 2, 18, 0, NULL
  UNION ALL SELECT 'rush_crouching_heavy_punch', 'rush_variant', 800, 21, 7, 49, 3, -1, 22, 0, NULL
  UNION ALL SELECT 'rush_crouching_heavy_kick', 'rush_variant', 800, 25, 3, 52, NULL, -7, 25, 0, NULL
  UNION ALL SELECT 'rush_blade_of_duty', 'rush_variant', 1000, 33, 3, 56, NULL, 1, 21, 0, NULL
  UNION ALL SELECT 'rush_above_the_law', 'rush_variant', 1000, 30, 3, 53, NULL, 0, 21, 0, NULL
) AS v
WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_standing_light_punch' THEN 'standing_light_punch'
        WHEN 'rush_standing_light_kick' THEN 'standing_light_kick'
        WHEN 'rush_standing_medium_punch' THEN 'standing_medium_punch'
        WHEN 'rush_standing_medium_kick' THEN 'standing_medium_kick'
        WHEN 'rush_standing_heavy_punch' THEN 'standing_heavy_punch'
        WHEN 'rush_standing_heavy_kick' THEN 'standing_heavy_kick'
        WHEN 'rush_crouching_light_punch' THEN 'crouching_light_punch'
        WHEN 'rush_crouching_light_kick' THEN 'crouching_light_kick'
        WHEN 'rush_crouching_medium_punch' THEN 'crouching_medium_punch'
        WHEN 'rush_crouching_medium_kick' THEN 'crouching_medium_kick'
        WHEN 'rush_crouching_heavy_punch' THEN 'crouching_heavy_punch'
        WHEN 'rush_crouching_heavy_kick' THEN 'crouching_heavy_kick'
        WHEN 'rush_blade_of_duty' THEN 'blade_of_duty'
        WHEN 'rush_above_the_law' THEN 'above_the_law'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_standing_light_punch', 'rush_standing_light_kick', 'rush_standing_medium_punch', 'rush_standing_medium_kick', 'rush_standing_heavy_punch', 'rush_standing_heavy_kick', 'rush_crouching_light_punch', 'rush_crouching_light_kick', 'rush_crouching_medium_punch', 'rush_crouching_medium_kick', 'rush_crouching_heavy_punch', 'rush_crouching_heavy_kick', 'rush_blade_of_duty', 'rush_above_the_law');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'standing_light_punch' AS code, '立ち弱P' AS alias_text
  UNION ALL SELECT 'standing_light_kick', '立ち弱K'
  UNION ALL SELECT 'standing_medium_punch', '立ち中P'
  UNION ALL SELECT 'standing_medium_kick', '立ち中K'
  UNION ALL SELECT 'standing_heavy_punch', '立ち強P'
  UNION ALL SELECT 'standing_heavy_kick', '立ち強K'
  UNION ALL SELECT 'crouching_light_punch', 'しゃがみ弱P'
  UNION ALL SELECT 'crouching_light_kick', 'しゃがみ弱K'
  UNION ALL SELECT 'crouching_medium_punch', 'しゃがみ中P'
  UNION ALL SELECT 'crouching_medium_kick', 'しゃがみ中K'
  UNION ALL SELECT 'crouching_heavy_punch', 'しゃがみ強P'
  UNION ALL SELECT 'crouching_heavy_kick', 'しゃがみ強K'
  UNION ALL SELECT 'jumping_light_punch', 'ジャンプ弱P'
  UNION ALL SELECT 'jumping_light_kick', 'ジャンプ弱K'
  UNION ALL SELECT 'jumping_medium_punch', 'ジャンプ中P'
  UNION ALL SELECT 'jumping_medium_kick', 'ジャンプ中K'
  UNION ALL SELECT 'jumping_heavy_punch', 'ジャンプ強P'
  UNION ALL SELECT 'jumping_heavy_kick', 'ジャンプ強K'
  UNION ALL SELECT 'drive_impact', 'ドライブインパクト'
  UNION ALL SELECT 'throw_forward', '前投げ'
  UNION ALL SELECT 'throw_back', '後ろ投げ'
  UNION ALL SELECT 'drive_parry', 'ドライブパリィ'
  UNION ALL SELECT 'blade_of_duty', '仁義の一刀'
  UNION ALL SELECT 'above_the_law', '頑強な跳舞'
  UNION ALL SELECT 'arm_of_justice_light', '弱大義の巨腕'
  UNION ALL SELECT 'arm_of_justice_medium', '中大義の巨腕'
  UNION ALL SELECT 'arm_of_justice_heavy', '強大義の巨腕'
  UNION ALL SELECT 'arm_of_justice_od', 'OD大義の巨腕'
  UNION ALL SELECT 'follow_up', '追撃'
  UNION ALL SELECT 'follow_up_od', 'OD追撃'
  UNION ALL SELECT 'cruel_shoulder_light', '弱厳酷な岩肩'
  UNION ALL SELECT 'cruel_shoulder_medium', '中厳酷な岩肩'
  UNION ALL SELECT 'cruel_shoulder_heavy', '強厳酷な岩肩'
  UNION ALL SELECT 'cruel_shoulder_od', 'OD厳酷な岩肩'
  UNION ALL SELECT 'justice_beyond_od', 'OD過剰な正義'
  UNION ALL SELECT 'justice_beyond_light', '弱過剰な正義'
  UNION ALL SELECT 'justice_beyond_medium', '中過剰な正義'
  UNION ALL SELECT 'justice_beyond_heavy', '強過剰な正義'
  UNION ALL SELECT 'breathing_ring_od', 'OD息吹の円筒'
  UNION ALL SELECT 'breathing_ring', '息吹の円筒'
  UNION ALL SELECT 'breathing_shockwave_light', '弱息吹の震撼'
  UNION ALL SELECT 'breathing_shockwave_medium', '中息吹の震撼'
  UNION ALL SELECT 'breathing_shockwave_heavy', '強息吹の震撼'
  UNION ALL SELECT 'breathing_shockwave_od', 'OD息吹の震撼'
  UNION ALL SELECT 'divine_pillar_light', '弱神気の巨巌'
  UNION ALL SELECT 'divine_pillar_medium', '中神気の巨巌'
  UNION ALL SELECT 'divine_pillar_heavy', '強神気の巨巌'
  UNION ALL SELECT 'divine_pillar_od', 'OD神気の巨巌'
  UNION ALL SELECT 'divine_pillar_projectile_light', '弱神気の巨巌(弾)'
  UNION ALL SELECT 'divine_pillar_projectile_holding_light', '【ホールド】弱神気の巨巌(弾)'
  UNION ALL SELECT 'divine_pillar_projectile_medium', '中神気の巨巌(弾)'
  UNION ALL SELECT 'divine_pillar_projectile_holding_medium', '【ホールド】中神気の巨巌(弾)'
  UNION ALL SELECT 'divine_pillar_projectile_heavy', '強神気の巨巌(弾)'
  UNION ALL SELECT 'divine_pillar_projectile_holding_heavy', '【ホールド】強神気の巨巌(弾)'
  UNION ALL SELECT 'divine_pillar_projectile_od', 'OD神気の巨巌(弾)'
  UNION ALL SELECT 'divine_pillar_projectile_holding_od', '【ホールド】OD神気の巨巌(弾)'
  UNION ALL SELECT 'ghastly_interrogation_od', 'OD鬼気迫る尋問'
  UNION ALL SELECT 'ghastly_interrogation', '鬼気迫る尋問'
  UNION ALL SELECT 'indomitable_defense', '不撓の警衛'
  UNION ALL SELECT 'moral_breakdown', '倫理の崩壊'
  UNION ALL SELECT 'sa1_howling_destruction', 'SA1 破壊の蛮声'
  UNION ALL SELECT 'sa2_instant_oblivion', 'SA2 忘却の一槌'
  UNION ALL SELECT 'sa3_yakshas_order', 'SA3 秩序の鬼神'
  UNION ALL SELECT 'ca_yakshas_order', 'CA 秩序の鬼神'
  UNION ALL SELECT 'impose_order', '規律の躍動'
  UNION ALL SELECT 'loose_cannon', '不敵の調べ'
  UNION ALL SELECT 'suppression', '鎮圧'
  UNION ALL SELECT 'hot_pursuit', '追跡'
  UNION ALL SELECT 'penitent_fist', '無情の拳'
  UNION ALL SELECT 'penitent_fist_holding', '【ホールド】無情の拳'
  UNION ALL SELECT 'rush_standing_light_punch', '立ち弱P(ラッシュ)'
  UNION ALL SELECT 'rush_standing_light_kick', '立ち弱K(ラッシュ)'
  UNION ALL SELECT 'rush_standing_medium_punch', '立ち中P(ラッシュ)'
  UNION ALL SELECT 'rush_standing_medium_kick', '立ち中K(ラッシュ)'
  UNION ALL SELECT 'rush_standing_heavy_punch', '立ち強P(ラッシュ)'
  UNION ALL SELECT 'rush_standing_heavy_kick', '立ち強K(ラッシュ)'
  UNION ALL SELECT 'rush_crouching_light_punch', 'しゃがみ弱P(ラッシュ)'
  UNION ALL SELECT 'rush_crouching_light_kick', 'しゃがみ弱K(ラッシュ)'
  UNION ALL SELECT 'rush_crouching_medium_punch', 'しゃがみ中P(ラッシュ)'
  UNION ALL SELECT 'rush_crouching_medium_kick', 'しゃがみ中K(ラッシュ)'
  UNION ALL SELECT 'rush_crouching_heavy_punch', 'しゃがみ強P(ラッシュ)'
  UNION ALL SELECT 'rush_crouching_heavy_kick', 'しゃがみ強K(ラッシュ)'
  UNION ALL SELECT 'rush_blade_of_duty', '仁義の一刀(ラッシュ)'
  UNION ALL SELECT 'rush_above_the_law', '頑強な跳舞(ラッシュ)'
) AS v
WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== moves: arjun の system move 10 code(移動 9 code ＋ drive_reversal。CSV に無い) =====
INSERT INTO moves (character_id, code, category, damage, total, on_block, recovery)
SELECT c.id, v.code, 'system', v.damage, v.total, v.on_block, v.recovery
FROM characters c
CROSS JOIN (
        SELECT 'forward' AS code, NULL AS damage, NULL AS total, NULL AS on_block, NULL AS recovery
  UNION ALL SELECT 'back', NULL, NULL, NULL, NULL
  UNION ALL SELECT 'micro_forward', NULL, NULL, NULL, NULL
  UNION ALL SELECT 'micro_back', NULL, NULL, NULL, NULL
  UNION ALL SELECT 'dash_forward', NULL, 22, NULL, NULL
  UNION ALL SELECT 'dash_back', NULL, 25, NULL, NULL
  UNION ALL SELECT 'jump_neutral', NULL, 43, NULL, NULL
  UNION ALL SELECT 'jump_forward', NULL, 43, NULL, NULL
  UNION ALL SELECT 'jump_back', NULL, 43, NULL, NULL
  UNION ALL SELECT 'drive_reversal', 500, NULL, -6, 27
) AS v
WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'forward' AS code, '前入力' AS alias_text
  UNION ALL SELECT 'back', '後ろ入力'
  UNION ALL SELECT 'micro_forward', '微歩き(前)'
  UNION ALL SELECT 'micro_back', '微歩き(後)'
  UNION ALL SELECT 'dash_forward', '前方ステップ'
  UNION ALL SELECT 'dash_back', '後方ステップ'
  UNION ALL SELECT 'jump_neutral', '垂直ジャンプ'
  UNION ALL SELECT 'jump_forward', '前ジャンプ'
  UNION ALL SELECT 'jump_back', '後ろジャンプ'
  UNION ALL SELECT 'drive_reversal', 'ドライブリバーサル'
) AS v
WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== moves.is_derived: arjun(CSV) =====
-- ===== arjun (25 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('follow_up', 'follow_up_od', 'justice_beyond_od', 'justice_beyond_light', 'justice_beyond_medium', 'justice_beyond_heavy', 'breathing_shockwave_light', 'breathing_shockwave_medium', 'breathing_shockwave_heavy', 'breathing_shockwave_od', 'moral_breakdown', 'rush_standing_light_punch', 'rush_standing_light_kick', 'rush_standing_medium_punch', 'rush_standing_medium_kick', 'rush_standing_heavy_punch', 'rush_standing_heavy_kick', 'rush_crouching_light_punch', 'rush_crouching_light_kick', 'rush_crouching_medium_punch', 'rush_crouching_medium_kick', 'rush_crouching_heavy_punch', 'rush_crouching_heavy_kick', 'rush_blade_of_duty', 'rush_above_the_law');

-- ===== moves: arjun の seedgen が SQL へ出さない列(値は CSV) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('breathing_ring_od', 'breathing_ring', 'breathing_shockwave_light', 'breathing_shockwave_medium', 'breathing_shockwave_heavy', 'breathing_shockwave_od', 'divine_pillar_projectile_light', 'divine_pillar_projectile_holding_light', 'divine_pillar_projectile_medium', 'divine_pillar_projectile_holding_medium', 'divine_pillar_projectile_heavy', 'divine_pillar_projectile_holding_heavy', 'divine_pillar_projectile_od', 'divine_pillar_projectile_holding_od', 'moral_breakdown', 'sa1_howling_destruction');
UPDATE moves SET startup_basis = 'standalone'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('standing_light_punch', 'standing_light_kick', 'standing_medium_punch', 'standing_medium_kick', 'standing_heavy_punch', 'standing_heavy_kick', 'crouching_light_punch', 'crouching_light_kick', 'crouching_medium_punch', 'crouching_medium_kick', 'crouching_heavy_punch', 'crouching_heavy_kick', 'jumping_light_punch', 'jumping_light_kick', 'jumping_medium_punch', 'jumping_medium_kick', 'jumping_heavy_punch', 'jumping_heavy_kick', 'drive_impact', 'throw_forward', 'throw_back', 'drive_parry', 'blade_of_duty', 'above_the_law', 'arm_of_justice_light', 'arm_of_justice_medium', 'arm_of_justice_heavy', 'arm_of_justice_od', 'follow_up', 'follow_up_od', 'cruel_shoulder_light', 'cruel_shoulder_medium', 'cruel_shoulder_heavy', 'cruel_shoulder_od', 'breathing_ring_od', 'breathing_ring', 'divine_pillar_light', 'divine_pillar_medium', 'divine_pillar_heavy', 'divine_pillar_od', 'divine_pillar_projectile_light', 'divine_pillar_projectile_holding_light', 'divine_pillar_projectile_medium', 'divine_pillar_projectile_holding_medium', 'divine_pillar_projectile_heavy', 'divine_pillar_projectile_holding_heavy', 'divine_pillar_projectile_od', 'divine_pillar_projectile_holding_od', 'ghastly_interrogation_od', 'ghastly_interrogation', 'indomitable_defense', 'sa1_howling_destruction', 'sa2_instant_oblivion', 'sa3_yakshas_order', 'ca_yakshas_order', 'impose_order', 'loose_cannon', 'suppression', 'hot_pursuit', 'penitent_fist', 'penitent_fist_holding');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('justice_beyond_od', 'justice_beyond_light', 'justice_beyond_medium', 'justice_beyond_heavy', 'breathing_shockwave_light', 'breathing_shockwave_medium', 'breathing_shockwave_heavy', 'breathing_shockwave_od', 'moral_breakdown', 'rush_standing_light_punch', 'rush_standing_light_kick', 'rush_standing_medium_punch', 'rush_standing_medium_kick', 'rush_standing_heavy_punch', 'rush_standing_heavy_kick', 'rush_crouching_light_punch', 'rush_crouching_light_kick', 'rush_crouching_medium_punch', 'rush_crouching_medium_kick', 'rush_crouching_heavy_punch', 'rush_crouching_heavy_kick', 'rush_blade_of_duty', 'rush_above_the_law');
UPDATE moves SET fastest_unreachable = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND fastest_unreachable = 0 AND code IN ('jumping_light_punch', 'jumping_light_kick', 'jumping_medium_punch', 'jumping_medium_kick', 'jumping_heavy_punch', 'jumping_heavy_kick');
UPDATE moves SET chain_cancel_total = 13
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'standing_light_punch' AND chain_cancel_total IS NULL;
UPDATE moves SET chain_cancel_total = 12
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_light_punch' AND chain_cancel_total IS NULL;
UPDATE moves SET chain_cancel_total = 14
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code = 'crouching_light_kick' AND chain_cancel_total IS NULL;

-- ===== move_commands: arjun(CSV) =====
-- ===== arjun (51 commands) =====
INSERT INTO move_commands (move_id, character_id, token_key)
SELECT m.id, m.character_id, v.token_key
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'sa2_instant_oblivion' AS code, '214214P' AS token_key
  UNION ALL SELECT 'divine_pillar_heavy', '214HK'
  UNION ALL SELECT 'divine_pillar_od', '214K+K'
  UNION ALL SELECT 'divine_pillar_light', '214LK'
  UNION ALL SELECT 'divine_pillar_medium', '214MK'
  UNION ALL SELECT 'indomitable_defense', '22HK'
  UNION ALL SELECT 'sa1_howling_destruction', '236236K'
  UNION ALL SELECT 'sa3_yakshas_order', '236236P'
  UNION ALL SELECT 'ca_yakshas_order', '236236P'
  UNION ALL SELECT 'arm_of_justice_heavy', '236HP'
  UNION ALL SELECT 'breathing_ring', '236K'
  UNION ALL SELECT 'breathing_ring_od', '236K+K'
  UNION ALL SELECT 'arm_of_justice_light', '236LP'
  UNION ALL SELECT 'arm_of_justice_medium', '236MP'
  UNION ALL SELECT 'arm_of_justice_od', '236P+P'
  UNION ALL SELECT 'crouching_heavy_kick', '2HK'
  UNION ALL SELECT 'crouching_heavy_punch', '2HP'
  UNION ALL SELECT 'crouching_light_kick', '2LK'
  UNION ALL SELECT 'crouching_light_punch', '2LP'
  UNION ALL SELECT 'crouching_medium_kick', '2MK'
  UNION ALL SELECT 'crouching_medium_punch', '2MP'
  UNION ALL SELECT 'throw_back', '4LP+LK'
  UNION ALL SELECT 'throw_forward', '5/6LP+LK'
  UNION ALL SELECT 'cruel_shoulder_heavy', '623HP'
  UNION ALL SELECT 'cruel_shoulder_light', '623LP'
  UNION ALL SELECT 'cruel_shoulder_medium', '623MP'
  UNION ALL SELECT 'cruel_shoulder_od', '623P+P'
  UNION ALL SELECT 'ghastly_interrogation', '63214P'
  UNION ALL SELECT 'ghastly_interrogation_od', '63214P+P'
  UNION ALL SELECT 'above_the_law', '6HK'
  UNION ALL SELECT 'blade_of_duty', '6HP'
  UNION ALL SELECT 'standing_heavy_kick', 'HK'
  UNION ALL SELECT 'jumping_heavy_kick', 'HK'
  UNION ALL SELECT 'penitent_fist', 'HK>HP'
  UNION ALL SELECT 'penitent_fist_holding', 'HK>HP(hold)'
  UNION ALL SELECT 'standing_heavy_punch', 'HP'
  UNION ALL SELECT 'jumping_heavy_punch', 'HP'
  UNION ALL SELECT 'drive_impact', 'HP+HK'
  UNION ALL SELECT 'loose_cannon', 'HP>HP'
  UNION ALL SELECT 'hot_pursuit', 'HP>HP>HK'
  UNION ALL SELECT 'suppression', 'HP>HP>HP'
  UNION ALL SELECT 'standing_light_kick', 'LK'
  UNION ALL SELECT 'jumping_light_kick', 'LK'
  UNION ALL SELECT 'standing_light_punch', 'LP'
  UNION ALL SELECT 'jumping_light_punch', 'LP'
  UNION ALL SELECT 'standing_medium_kick', 'MK'
  UNION ALL SELECT 'jumping_medium_kick', 'MK'
  UNION ALL SELECT 'impose_order', 'MK>HK'
  UNION ALL SELECT 'standing_medium_punch', 'MP'
  UNION ALL SELECT 'jumping_medium_punch', 'MP'
  UNION ALL SELECT 'drive_parry', 'MP+MK'
) AS v
WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== preset numeric: arjun(移動系 9 code ＋ CSV) =====
-- ===== 層 C-1: 移動系 9 code x 1 キャラ =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text, alias_text_en)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text, v.alias_text_en
FROM moves m
JOIN characters c ON c.id = m.character_id
JOIN games g ON g.id = c.game_id AND g.code = 'sf6'
CROSS JOIN (
        SELECT 'forward' AS code, '6' AS alias_text, NULL AS alias_text_en
  UNION ALL SELECT 'back', '4', NULL
  UNION ALL SELECT 'dash_forward', '66', NULL
  UNION ALL SELECT 'dash_back', '44', NULL
  UNION ALL SELECT 'jump_neutral', '8', NULL
  UNION ALL SELECT 'jump_forward', '9', NULL
  UNION ALL SELECT 'jump_back', '7', NULL
  UNION ALL SELECT 'micro_forward', '微歩き', 'microwalk'
  UNION ALL SELECT 'micro_back', '微下がり', 'back microwalk'
) AS v
WHERE c.code IN ('arjun')
  AND m.code = v.code AND m.category = 'system'
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== arjun (73 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text, alias_text_en)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text, v.alias_text_en
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'above_the_law' AS code, '6HK' AS alias_text, NULL AS alias_text_en
  UNION ALL SELECT 'arm_of_justice_heavy', '236HP', NULL
  UNION ALL SELECT 'arm_of_justice_light', '236LP', NULL
  UNION ALL SELECT 'arm_of_justice_medium', '236MP', NULL
  UNION ALL SELECT 'arm_of_justice_od', '236P+P', NULL
  UNION ALL SELECT 'blade_of_duty', '6HP', NULL
  UNION ALL SELECT 'breathing_ring', '236K', NULL
  UNION ALL SELECT 'breathing_ring_od', '236K+K', NULL
  UNION ALL SELECT 'breathing_shockwave_light', '6LP', NULL
  UNION ALL SELECT 'breathing_shockwave_medium', '6MP', NULL
  UNION ALL SELECT 'ca_yakshas_order', '236236P (CA)', NULL
  UNION ALL SELECT 'crouching_heavy_kick', '2HK', NULL
  UNION ALL SELECT 'crouching_heavy_punch', '2HP', NULL
  UNION ALL SELECT 'crouching_light_kick', '2LK', NULL
  UNION ALL SELECT 'crouching_light_punch', '2LP', NULL
  UNION ALL SELECT 'crouching_medium_kick', '2MK', NULL
  UNION ALL SELECT 'crouching_medium_punch', '2MP', NULL
  UNION ALL SELECT 'cruel_shoulder_heavy', '623HP', NULL
  UNION ALL SELECT 'cruel_shoulder_light', '623LP', NULL
  UNION ALL SELECT 'cruel_shoulder_medium', '623MP', NULL
  UNION ALL SELECT 'cruel_shoulder_od', '623P+P', NULL
  UNION ALL SELECT 'divine_pillar_heavy', '214HK', NULL
  UNION ALL SELECT 'divine_pillar_light', '214LK', NULL
  UNION ALL SELECT 'divine_pillar_medium', '214MK', NULL
  UNION ALL SELECT 'divine_pillar_od', '214K+K', NULL
  UNION ALL SELECT 'drive_impact', 'HP+HK', NULL
  UNION ALL SELECT 'drive_parry', 'MP+MK', NULL
  UNION ALL SELECT 'follow_up', '6P', NULL
  UNION ALL SELECT 'ghastly_interrogation', '63214P', NULL
  UNION ALL SELECT 'ghastly_interrogation_od', '63214P+P', NULL
  UNION ALL SELECT 'hot_pursuit', '5HP~5HP~5HK(TC)', NULL
  UNION ALL SELECT 'impose_order', '5MK~5HK(TC)', NULL
  UNION ALL SELECT 'indomitable_defense', '22HK', NULL
  UNION ALL SELECT 'jumping_heavy_kick', 'j.HK', NULL
  UNION ALL SELECT 'jumping_heavy_punch', 'j.HP', NULL
  UNION ALL SELECT 'jumping_light_kick', 'j.LK', NULL
  UNION ALL SELECT 'jumping_light_punch', 'j.LP', NULL
  UNION ALL SELECT 'jumping_medium_kick', 'j.MK', NULL
  UNION ALL SELECT 'jumping_medium_punch', 'j.MP', NULL
  UNION ALL SELECT 'justice_beyond_heavy', '強過剰な正義', 'justice beyond heavy'
  UNION ALL SELECT 'justice_beyond_light', '弱過剰な正義', 'justice beyond light'
  UNION ALL SELECT 'justice_beyond_medium', '中過剰な正義', 'justice beyond medium'
  UNION ALL SELECT 'justice_beyond_od', 'OD過剰な正義', 'justice beyond OD'
  UNION ALL SELECT 'loose_cannon', '5HP~5HP(TC)', NULL
  UNION ALL SELECT 'moral_breakdown', 'P', NULL
  UNION ALL SELECT 'penitent_fist', '5HK~5HP(TC)', NULL
  UNION ALL SELECT 'penitent_fist_holding', '5HK~5HP(hold)(TC)', NULL
  UNION ALL SELECT 'rush_above_the_law', 'DR > 6HK', NULL
  UNION ALL SELECT 'rush_blade_of_duty', 'DR > 6HP', NULL
  UNION ALL SELECT 'rush_crouching_heavy_kick', 'DR > 2HK', NULL
  UNION ALL SELECT 'rush_crouching_heavy_punch', 'DR > 2HP', NULL
  UNION ALL SELECT 'rush_crouching_light_kick', 'DR > 2LK', NULL
  UNION ALL SELECT 'rush_crouching_light_punch', 'DR > 2LP', NULL
  UNION ALL SELECT 'rush_crouching_medium_kick', 'DR > 2MK', NULL
  UNION ALL SELECT 'rush_crouching_medium_punch', 'DR > 2MP', NULL
  UNION ALL SELECT 'rush_standing_heavy_kick', 'DR > 5HK', NULL
  UNION ALL SELECT 'rush_standing_heavy_punch', 'DR > 5HP', NULL
  UNION ALL SELECT 'rush_standing_light_kick', 'DR > 5LK', NULL
  UNION ALL SELECT 'rush_standing_light_punch', 'DR > 5LP', NULL
  UNION ALL SELECT 'rush_standing_medium_kick', 'DR > 5MK', NULL
  UNION ALL SELECT 'rush_standing_medium_punch', 'DR > 5MP', NULL
  UNION ALL SELECT 'sa1_howling_destruction', '236236K (SA1)', NULL
  UNION ALL SELECT 'sa2_instant_oblivion', '214214P (SA2)', NULL
  UNION ALL SELECT 'sa3_yakshas_order', '236236P (SA3)', NULL
  UNION ALL SELECT 'standing_heavy_kick', '5HK', NULL
  UNION ALL SELECT 'standing_heavy_punch', '5HP', NULL
  UNION ALL SELECT 'standing_light_kick', '5LK', NULL
  UNION ALL SELECT 'standing_light_punch', '5LP', NULL
  UNION ALL SELECT 'standing_medium_kick', '5MK', NULL
  UNION ALL SELECT 'standing_medium_punch', '5MP', NULL
  UNION ALL SELECT 'suppression', '5HP~5HP~5HP(TC)', NULL
  UNION ALL SELECT 'throw_back', '4LP+LK', NULL
  UNION ALL SELECT 'throw_forward', '5/6LP+LK', NULL
) AS v
WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== preset srk: arjun(移動系 9 code ＋ CSV) =====
-- ===== 層 C-1: 移動系 9 code x 1 キャラ =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text, alias_text_en)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text, v.alias_text_en
FROM moves m
JOIN characters c ON c.id = m.character_id
JOIN games g ON g.id = c.game_id AND g.code = 'sf6'
CROSS JOIN (
        SELECT 'forward' AS code, 'f' AS alias_text, NULL AS alias_text_en
  UNION ALL SELECT 'back', 'b', NULL
  UNION ALL SELECT 'dash_forward', 'dash', NULL
  UNION ALL SELECT 'dash_back', 'backdash', NULL
  UNION ALL SELECT 'jump_neutral', 'nj', NULL
  UNION ALL SELECT 'jump_forward', 'fj', NULL
  UNION ALL SELECT 'jump_back', 'bj', NULL
  UNION ALL SELECT 'micro_forward', '微歩き', 'microwalk'
  UNION ALL SELECT 'micro_back', '微下がり', 'back microwalk'
) AS v
WHERE c.code IN ('arjun')
  AND m.code = v.code AND m.category = 'system'
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== arjun (73 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text, alias_text_en)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text, v.alias_text_en
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'above_the_law' AS code, '6HK' AS alias_text, NULL AS alias_text_en
  UNION ALL SELECT 'arm_of_justice_heavy', '236HP', NULL
  UNION ALL SELECT 'arm_of_justice_light', '236LP', NULL
  UNION ALL SELECT 'arm_of_justice_medium', '236MP', NULL
  UNION ALL SELECT 'arm_of_justice_od', '236P+P', NULL
  UNION ALL SELECT 'blade_of_duty', '6HP', NULL
  UNION ALL SELECT 'breathing_ring', '236K', NULL
  UNION ALL SELECT 'breathing_ring_od', '236K+K', NULL
  UNION ALL SELECT 'breathing_shockwave_light', '6LP', NULL
  UNION ALL SELECT 'breathing_shockwave_medium', '6MP', NULL
  UNION ALL SELECT 'ca_yakshas_order', '236236P (CA)', NULL
  UNION ALL SELECT 'crouching_heavy_kick', 'cr.HK', NULL
  UNION ALL SELECT 'crouching_heavy_punch', 'cr.HP', NULL
  UNION ALL SELECT 'crouching_light_kick', 'cr.LK', NULL
  UNION ALL SELECT 'crouching_light_punch', 'cr.LP', NULL
  UNION ALL SELECT 'crouching_medium_kick', 'cr.MK', NULL
  UNION ALL SELECT 'crouching_medium_punch', 'cr.MP', NULL
  UNION ALL SELECT 'cruel_shoulder_heavy', '623HP', NULL
  UNION ALL SELECT 'cruel_shoulder_light', '623LP', NULL
  UNION ALL SELECT 'cruel_shoulder_medium', '623MP', NULL
  UNION ALL SELECT 'cruel_shoulder_od', '623P+P', NULL
  UNION ALL SELECT 'divine_pillar_heavy', '214HK', NULL
  UNION ALL SELECT 'divine_pillar_light', '214LK', NULL
  UNION ALL SELECT 'divine_pillar_medium', '214MK', NULL
  UNION ALL SELECT 'divine_pillar_od', '214K+K', NULL
  UNION ALL SELECT 'drive_impact', 'HP+HK', NULL
  UNION ALL SELECT 'drive_parry', 'MP+MK', NULL
  UNION ALL SELECT 'follow_up', '6P', NULL
  UNION ALL SELECT 'ghastly_interrogation', '63214P', NULL
  UNION ALL SELECT 'ghastly_interrogation_od', '63214P+P', NULL
  UNION ALL SELECT 'hot_pursuit', 'st.HP~st.HP~st.HK (TC)', NULL
  UNION ALL SELECT 'impose_order', 'st.MK~st.HK (TC)', NULL
  UNION ALL SELECT 'indomitable_defense', '22HK', NULL
  UNION ALL SELECT 'jumping_heavy_kick', 'j.HK', NULL
  UNION ALL SELECT 'jumping_heavy_punch', 'j.HP', NULL
  UNION ALL SELECT 'jumping_light_kick', 'j.LK', NULL
  UNION ALL SELECT 'jumping_light_punch', 'j.LP', NULL
  UNION ALL SELECT 'jumping_medium_kick', 'j.MK', NULL
  UNION ALL SELECT 'jumping_medium_punch', 'j.MP', NULL
  UNION ALL SELECT 'justice_beyond_heavy', '強過剰な正義', 'justice beyond heavy'
  UNION ALL SELECT 'justice_beyond_light', '弱過剰な正義', 'justice beyond light'
  UNION ALL SELECT 'justice_beyond_medium', '中過剰な正義', 'justice beyond medium'
  UNION ALL SELECT 'justice_beyond_od', 'OD過剰な正義', 'justice beyond OD'
  UNION ALL SELECT 'loose_cannon', 'st.HP~st.HP (TC)', NULL
  UNION ALL SELECT 'moral_breakdown', 'P', NULL
  UNION ALL SELECT 'penitent_fist', 'st.HK~st.HP (TC)', NULL
  UNION ALL SELECT 'penitent_fist_holding', 'st.HK~st.HP(hold) (TC)', NULL
  UNION ALL SELECT 'rush_above_the_law', 'DR > 6HK', NULL
  UNION ALL SELECT 'rush_blade_of_duty', 'DR > 6HP', NULL
  UNION ALL SELECT 'rush_crouching_heavy_kick', 'DR > cr.HK', NULL
  UNION ALL SELECT 'rush_crouching_heavy_punch', 'DR > cr.HP', NULL
  UNION ALL SELECT 'rush_crouching_light_kick', 'DR > cr.LK', NULL
  UNION ALL SELECT 'rush_crouching_light_punch', 'DR > cr.LP', NULL
  UNION ALL SELECT 'rush_crouching_medium_kick', 'DR > cr.MK', NULL
  UNION ALL SELECT 'rush_crouching_medium_punch', 'DR > cr.MP', NULL
  UNION ALL SELECT 'rush_standing_heavy_kick', 'DR > st.HK', NULL
  UNION ALL SELECT 'rush_standing_heavy_punch', 'DR > st.HP', NULL
  UNION ALL SELECT 'rush_standing_light_kick', 'DR > st.LK', NULL
  UNION ALL SELECT 'rush_standing_light_punch', 'DR > st.LP', NULL
  UNION ALL SELECT 'rush_standing_medium_kick', 'DR > st.MK', NULL
  UNION ALL SELECT 'rush_standing_medium_punch', 'DR > st.MP', NULL
  UNION ALL SELECT 'sa1_howling_destruction', '236236K (SA1)', NULL
  UNION ALL SELECT 'sa2_instant_oblivion', '214214P (SA2)', NULL
  UNION ALL SELECT 'sa3_yakshas_order', '236236P (SA3)', NULL
  UNION ALL SELECT 'standing_heavy_kick', 'st.HK', NULL
  UNION ALL SELECT 'standing_heavy_punch', 'st.HP', NULL
  UNION ALL SELECT 'standing_light_kick', 'st.LK', NULL
  UNION ALL SELECT 'standing_light_punch', 'st.LP', NULL
  UNION ALL SELECT 'standing_medium_kick', 'st.MK', NULL
  UNION ALL SELECT 'standing_medium_punch', 'st.MP', NULL
  UNION ALL SELECT 'suppression', 'st.HP~st.HP~st.HP (TC)', NULL
  UNION ALL SELECT 'throw_back', '4LP+LK', NULL
  UNION ALL SELECT 'throw_forward', '5/6LP+LK', NULL
) AS v
WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== move_derivations: arjun の 13 組 =====
INSERT INTO move_derivations (child_move_id, parent_move_id)
SELECT child.id, parent.id
FROM moves child
JOIN moves parent ON parent.character_id = child.character_id
JOIN characters c ON c.id = child.character_id
WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6')
  AND (child.code, parent.code) IN (VALUES
        ('justice_beyond_light', 'cruel_shoulder_light'),
        ('justice_beyond_medium', 'cruel_shoulder_medium'),
        ('justice_beyond_heavy', 'cruel_shoulder_heavy'),
        ('justice_beyond_od', 'cruel_shoulder_od'),
        ('breathing_shockwave_light', 'breathing_ring'),
        ('breathing_shockwave_medium', 'breathing_ring'),
        ('breathing_shockwave_heavy', 'breathing_ring'),
        ('breathing_shockwave_od', 'breathing_ring_od'),
        ('moral_breakdown', 'indomitable_defense'),
        ('follow_up', 'arm_of_justice_light'),
        ('follow_up', 'arm_of_justice_medium'),
        ('follow_up', 'arm_of_justice_heavy'),
        ('follow_up_od', 'arm_of_justice_od')
      )
  AND NOT EXISTS (SELECT 1 FROM move_derivations d
      WHERE d.child_move_id = child.id AND d.parent_move_id = parent.id);

