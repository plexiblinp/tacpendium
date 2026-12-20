-- 000017_data_seed_special_rush_variants.up.sql
-- M54-04: 必殺技のラッシュ版(元技が special の rush_variant)659 行を足す。
-- ★層 B(CC-BY-SA-4.0)。SF6 の事実であり GAME_TABLES へ書くため `_data_` を持つ。
-- ★スキーマ変更なし。★既存のマイグレ(000001〜000016)と既存の行は書き換えない(ラッシュ版の行だけを足す)。
-- ★値＝発生 ・全体は元技 +11F、持続 ・硬直 ・ダメージ ・ヒット ・ガードの有利は元技のまま(開発者の実測 2026-11-29)。
--   通常技 ・特殊技のラッシュ版の一律 +4F とは違う。is_projectile ・fastest_unreachable は元技から写す。
-- 本ファイルは internal/seedgen が character_data/*.csv から生成した成果物(手編集しない)。
--   CSV から出す分: moves(＋official_ja_move の別名 ・original_move_id)・is_derived ・
--   seedgen が SQL へ出さない列(is_projectile ・startup_basis ・fastest_unreachable)・numeric / srk の別名。
--   再生成: TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestM5404_MigrationIsGenerated
--   ★適用済み(internal/migrationpin/applied.sha256 に載った後)は再生成しない(character_data/seed-progress.md)。
-- FK 依存順 moves → preset_aliases。
-- ★利用者の行との衝突: moves は UNIQUE(character_id, code)。同じ code の行が既に在れば up は失敗し、
--   既存の行を上書きしない(利用者が rush_<必殺技> の code を作る道は無い＝down の注記を見ること)。

-- ===== moves: 必殺技のラッシュ版(CSV。official_ja_move の別名 ・original_move_id を含む) =====
-- ===== aki (17 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_nightshade_pulse_od' AS code, 'rush_variant' AS category, 774 AS damage, 27 AS startup, 29 AS active, 55 AS total, NULL AS on_hit, 1 AS on_block, 0 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_nightshade_pulse', 'rush_variant', 531, 28, 36, 63, -5, -10, 0, 0, NULL
  UNION ALL SELECT 'rush_orchid_spring', 'rush_variant', 0, 12, 46, 57, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_toxic_wreath', 'rush_variant', 891, 24, 26, 62, NULL, -4, 13, 0, NULL
  UNION ALL SELECT 'rush_serpent_lash_light', 'rush_variant', 536, 25, 3, 53, 1, -8, 26, 0, NULL
  UNION ALL SELECT 'rush_serpent_lash_medium', 'rush_variant', 686, 25, 9, 54, NULL, -12, 21, 0, NULL
  UNION ALL SELECT 'rush_serpent_lash_heavy', 'rush_variant', 796, 22, 6, 59, NULL, -20, 32, 0, NULL
  UNION ALL SELECT 'rush_serpent_lash_od', 'rush_variant', 630, 32, 5, 61, 4, -14, 25, 0, NULL
  UNION ALL SELECT 'rush_cruel_fate_light', 'rush_variant', 800, 35, 22, 74, 2, -3, 18, 0, NULL
  UNION ALL SELECT 'rush_cruel_fate_medium', 'rush_variant', 900, 39, 22, 78, 3, -3, 18, 0, NULL
  UNION ALL SELECT 'rush_cruel_fate_heavy', 'rush_variant', 1000, 44, 22, 83, 4, -3, 18, 0, NULL
  UNION ALL SELECT 'rush_cruel_fate_od', 'rush_variant', 1732, 39, 22, 78, NULL, 2, 18, 0, NULL
  UNION ALL SELECT 'rush_snake_step_light', 'rush_variant', 0, 12, 37, 48, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_snake_step_medium', 'rush_variant', 0, 12, 39, 50, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_snake_step_heavy', 'rush_variant', 0, 12, 43, 54, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_snake_step_od', 'rush_variant', 0, 12, 34, 53, NULL, NULL, 8, 0, NULL
  UNION ALL SELECT 'rush_sinister_slide', 'rush_variant', 0, 12, 216, 227, NULL, NULL, 0, 0, NULL
) AS v
WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_nightshade_pulse_od' THEN 'nightshade_pulse_od'
        WHEN 'rush_nightshade_pulse' THEN 'nightshade_pulse'
        WHEN 'rush_orchid_spring' THEN 'orchid_spring'
        WHEN 'rush_toxic_wreath' THEN 'toxic_wreath'
        WHEN 'rush_serpent_lash_light' THEN 'serpent_lash_light'
        WHEN 'rush_serpent_lash_medium' THEN 'serpent_lash_medium'
        WHEN 'rush_serpent_lash_heavy' THEN 'serpent_lash_heavy'
        WHEN 'rush_serpent_lash_od' THEN 'serpent_lash_od'
        WHEN 'rush_cruel_fate_light' THEN 'cruel_fate_light'
        WHEN 'rush_cruel_fate_medium' THEN 'cruel_fate_medium'
        WHEN 'rush_cruel_fate_heavy' THEN 'cruel_fate_heavy'
        WHEN 'rush_cruel_fate_od' THEN 'cruel_fate_od'
        WHEN 'rush_snake_step_light' THEN 'snake_step_light'
        WHEN 'rush_snake_step_medium' THEN 'snake_step_medium'
        WHEN 'rush_snake_step_heavy' THEN 'snake_step_heavy'
        WHEN 'rush_snake_step_od' THEN 'snake_step_od'
        WHEN 'rush_sinister_slide' THEN 'sinister_slide'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_nightshade_pulse_od', 'rush_nightshade_pulse', 'rush_orchid_spring', 'rush_toxic_wreath', 'rush_serpent_lash_light', 'rush_serpent_lash_medium', 'rush_serpent_lash_heavy', 'rush_serpent_lash_od', 'rush_cruel_fate_light', 'rush_cruel_fate_medium', 'rush_cruel_fate_heavy', 'rush_cruel_fate_od', 'rush_snake_step_light', 'rush_snake_step_medium', 'rush_snake_step_heavy', 'rush_snake_step_od', 'rush_sinister_slide');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_nightshade_pulse_od' AS code, 'OD紫煙砲(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_nightshade_pulse', '紫煙砲(ラッシュ)'
  UNION ALL SELECT 'rush_orchid_spring', '紫泡泉(ラッシュ)'
  UNION ALL SELECT 'rush_toxic_wreath', '紫泡撒(ラッシュ)'
  UNION ALL SELECT 'rush_serpent_lash_light', '弱蛇頭鞭(ラッシュ)'
  UNION ALL SELECT 'rush_serpent_lash_medium', '中蛇頭鞭(ラッシュ)'
  UNION ALL SELECT 'rush_serpent_lash_heavy', '強蛇頭鞭(ラッシュ)'
  UNION ALL SELECT 'rush_serpent_lash_od', 'OD蛇頭鞭(ラッシュ)'
  UNION ALL SELECT 'rush_cruel_fate_light', '弱凶襲突(ラッシュ)'
  UNION ALL SELECT 'rush_cruel_fate_medium', '中凶襲突(ラッシュ)'
  UNION ALL SELECT 'rush_cruel_fate_heavy', '強凶襲突(ラッシュ)'
  UNION ALL SELECT 'rush_cruel_fate_od', 'OD凶襲突(ラッシュ)'
  UNION ALL SELECT 'rush_snake_step_light', '弱蛇軽功(ラッシュ)'
  UNION ALL SELECT 'rush_snake_step_medium', '中蛇軽功(ラッシュ)'
  UNION ALL SELECT 'rush_snake_step_heavy', '強蛇軽功(ラッシュ)'
  UNION ALL SELECT 'rush_snake_step_od', 'OD蛇軽功(ラッシュ)'
  UNION ALL SELECT 'rush_sinister_slide', '悪鬼蛇行(ラッシュ)'
) AS v
WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== akuma (25 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_gou_hadoken_light' AS code, 'rush_variant' AS category, 700 AS damage, 27 AS startup, 31 AS active, 57 AS total, 0 AS on_hit, -4 AS on_block, 0 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_gou_hadoken_medium', 'rush_variant', 700, 25, 33, 57, -2, -6, 0, 0, NULL
  UNION ALL SELECT 'rush_gou_hadoken_heavy', 'rush_variant', 700, 23, 35, 57, -4, -8, 0, 0, NULL
  UNION ALL SELECT 'rush_gou_hadoken_od', 'rush_variant', 1000, 23, 30, 52, NULL, 2, 0, 0, NULL
  UNION ALL SELECT 'rush_gou_hadoken_holding_light', 'rush_variant', 1000, 42, 30, 71, NULL, 2, 0, 0, NULL
  UNION ALL SELECT 'rush_gou_hadoken_holding_medium', 'rush_variant', 1000, 42, 30, 71, NULL, 2, 0, 0, NULL
  UNION ALL SELECT 'rush_gou_hadoken_holding_heavy', 'rush_variant', 1000, 42, 30, 71, NULL, 2, 0, 0, NULL
  UNION ALL SELECT 'rush_gou_hadoken_holding_od', 'rush_variant', 1350, 42, 27, 68, NULL, 21, 0, 0, NULL
  UNION ALL SELECT 'rush_gou_hadoken_max_holding_light', 'rush_variant', 1350, 67, 27, 93, NULL, 21, 0, 0, NULL
  UNION ALL SELECT 'rush_gou_hadoken_max_holding_medium', 'rush_variant', 1350, 67, 27, 93, NULL, 21, 0, 0, NULL
  UNION ALL SELECT 'rush_gou_hadoken_max_holding_heavy', 'rush_variant', 1350, 67, 27, 93, NULL, 21, 0, 0, NULL
  UNION ALL SELECT 'rush_gou_shoryuken_light', 'rush_variant', 1100, 16, 10, 58, NULL, -23, 33, 0, NULL
  UNION ALL SELECT 'rush_gou_shoryuken_medium', 'rush_variant', 1300, 17, 10, 68, NULL, -30, 42, 0, NULL
  UNION ALL SELECT 'rush_gou_shoryuken_heavy', 'rush_variant', 1500, 18, 11, 78, NULL, -36, 50, 0, NULL
  UNION ALL SELECT 'rush_gou_shoryuken_od', 'rush_variant', 1700, 17, 11, 79, NULL, -41, 52, 0, NULL
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_light', 'rush_variant', 600, 23, 2, 51, NULL, -13, 27, 0, NULL
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_medium', 'rush_variant', 1000, 22, 18, 69, NULL, -13, 30, 0, NULL
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_heavy', 'rush_variant', 1600, 18, 45, 103, NULL, -59, 41, 0, NULL
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_od', 'rush_variant', 1000, 24, 25, 74, NULL, -17, 26, 0, NULL
  UNION ALL SELECT 'rush_adamant_flame_1hit_light', 'rush_variant', 700, 26, 3, 51, 1, -8, 23, 0, NULL
  UNION ALL SELECT 'rush_adamant_flame_1hit_medium', 'rush_variant', 800, 30, 3, 55, 2, -4, 23, 0, NULL
  UNION ALL SELECT 'rush_adamant_flame_1hit_heavy', 'rush_variant', 900, 34, 3, 57, 3, -3, 21, 0, NULL
  UNION ALL SELECT 'rush_adamant_flame_1hit_od', 'rush_variant', 700, 29, 3, 54, 1, -3, 23, 0, NULL
  UNION ALL SELECT 'rush_ashura_senku_forward', 'rush_variant', 0, 12, 51, 62, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_ashura_senku_backward', 'rush_variant', 0, 12, 49, 60, NULL, NULL, 0, 0, NULL
) AS v
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_gou_hadoken_light' THEN 'gou_hadoken_light'
        WHEN 'rush_gou_hadoken_medium' THEN 'gou_hadoken_medium'
        WHEN 'rush_gou_hadoken_heavy' THEN 'gou_hadoken_heavy'
        WHEN 'rush_gou_hadoken_od' THEN 'gou_hadoken_od'
        WHEN 'rush_gou_hadoken_holding_light' THEN 'gou_hadoken_holding_light'
        WHEN 'rush_gou_hadoken_holding_medium' THEN 'gou_hadoken_holding_medium'
        WHEN 'rush_gou_hadoken_holding_heavy' THEN 'gou_hadoken_holding_heavy'
        WHEN 'rush_gou_hadoken_holding_od' THEN 'gou_hadoken_holding_od'
        WHEN 'rush_gou_hadoken_max_holding_light' THEN 'gou_hadoken_max_holding_light'
        WHEN 'rush_gou_hadoken_max_holding_medium' THEN 'gou_hadoken_max_holding_medium'
        WHEN 'rush_gou_hadoken_max_holding_heavy' THEN 'gou_hadoken_max_holding_heavy'
        WHEN 'rush_gou_shoryuken_light' THEN 'gou_shoryuken_light'
        WHEN 'rush_gou_shoryuken_medium' THEN 'gou_shoryuken_medium'
        WHEN 'rush_gou_shoryuken_heavy' THEN 'gou_shoryuken_heavy'
        WHEN 'rush_gou_shoryuken_od' THEN 'gou_shoryuken_od'
        WHEN 'rush_tatsumaki_zanku_kyaku_light' THEN 'tatsumaki_zanku_kyaku_light'
        WHEN 'rush_tatsumaki_zanku_kyaku_medium' THEN 'tatsumaki_zanku_kyaku_medium'
        WHEN 'rush_tatsumaki_zanku_kyaku_heavy' THEN 'tatsumaki_zanku_kyaku_heavy'
        WHEN 'rush_tatsumaki_zanku_kyaku_od' THEN 'tatsumaki_zanku_kyaku_od'
        WHEN 'rush_adamant_flame_1hit_light' THEN 'adamant_flame_1hit_light'
        WHEN 'rush_adamant_flame_1hit_medium' THEN 'adamant_flame_1hit_medium'
        WHEN 'rush_adamant_flame_1hit_heavy' THEN 'adamant_flame_1hit_heavy'
        WHEN 'rush_adamant_flame_1hit_od' THEN 'adamant_flame_1hit_od'
        WHEN 'rush_ashura_senku_forward' THEN 'ashura_senku_forward'
        WHEN 'rush_ashura_senku_backward' THEN 'ashura_senku_backward'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_gou_hadoken_light', 'rush_gou_hadoken_medium', 'rush_gou_hadoken_heavy', 'rush_gou_hadoken_od', 'rush_gou_hadoken_holding_light', 'rush_gou_hadoken_holding_medium', 'rush_gou_hadoken_holding_heavy', 'rush_gou_hadoken_holding_od', 'rush_gou_hadoken_max_holding_light', 'rush_gou_hadoken_max_holding_medium', 'rush_gou_hadoken_max_holding_heavy', 'rush_gou_shoryuken_light', 'rush_gou_shoryuken_medium', 'rush_gou_shoryuken_heavy', 'rush_gou_shoryuken_od', 'rush_tatsumaki_zanku_kyaku_light', 'rush_tatsumaki_zanku_kyaku_medium', 'rush_tatsumaki_zanku_kyaku_heavy', 'rush_tatsumaki_zanku_kyaku_od', 'rush_adamant_flame_1hit_light', 'rush_adamant_flame_1hit_medium', 'rush_adamant_flame_1hit_heavy', 'rush_adamant_flame_1hit_od', 'rush_ashura_senku_forward', 'rush_ashura_senku_backward');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_gou_hadoken_light' AS code, '弱豪波動拳(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_gou_hadoken_medium', '中豪波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_gou_hadoken_heavy', '強豪波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_gou_hadoken_od', 'OD豪波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_gou_hadoken_holding_light', '【ホールド】弱豪波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_gou_hadoken_holding_medium', '【ホールド】中豪波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_gou_hadoken_holding_heavy', '【ホールド】強豪波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_gou_hadoken_holding_od', '【ホールド】OD豪波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_gou_hadoken_max_holding_light', '【最大ホールド】弱豪波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_gou_hadoken_max_holding_medium', '【最大ホールド】中豪波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_gou_hadoken_max_holding_heavy', '【最大ホールド】強豪波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_gou_shoryuken_light', '弱豪昇竜拳(ラッシュ)'
  UNION ALL SELECT 'rush_gou_shoryuken_medium', '中豪昇竜拳(ラッシュ)'
  UNION ALL SELECT 'rush_gou_shoryuken_heavy', '強豪昇竜拳(ラッシュ)'
  UNION ALL SELECT 'rush_gou_shoryuken_od', 'OD豪昇竜拳(ラッシュ)'
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_light', '弱竜巻斬空脚(ラッシュ)'
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_medium', '中竜巻斬空脚(ラッシュ)'
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_heavy', '強竜巻斬空脚(ラッシュ)'
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_od', 'OD竜巻斬空脚(ラッシュ)'
  UNION ALL SELECT 'rush_adamant_flame_1hit_light', '弱金剛灼火(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_adamant_flame_1hit_medium', '中金剛灼火(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_adamant_flame_1hit_heavy', '強金剛灼火(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_adamant_flame_1hit_od', 'OD金剛灼火(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_ashura_senku_forward', '阿修羅閃空(前方)(ラッシュ)'
  UNION ALL SELECT 'rush_ashura_senku_backward', '阿修羅閃空(後方)(ラッシュ)'
) AS v
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== alex (12 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_flash_axe_light' AS code, 'rush_variant' AS category, 800 AS damage, 24 AS startup, 3 AS active, 47 AS total, 3 AS on_hit, -4 AS on_block, 21 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_flash_axe_medium', 'rush_variant', 1000, 28, 4, 54, NULL, -6, 23, 0, NULL
  UNION ALL SELECT 'rush_flash_chop_od', 'rush_variant', 1300, 26, 4, 54, NULL, -4, 25, 0, NULL
  UNION ALL SELECT 'rush_flash_chop', 'rush_variant', 1100, 37, 4, 59, 5, 2, 19, 0, NULL
  UNION ALL SELECT 'rush_aerial_knee_smash_light', 'rush_variant', 1200, 17, 8, 67, NULL, NULL, 43, 0, NULL
  UNION ALL SELECT 'rush_aerial_knee_smash_medium', 'rush_variant', 1400, 19, 9, 69, NULL, NULL, 42, 0, NULL
  UNION ALL SELECT 'rush_aerial_knee_smash_heavy', 'rush_variant', 1500, 25, 8, 81, NULL, -42, 49, 0, NULL
  UNION ALL SELECT 'rush_aerial_knee_smash_od', 'rush_variant', 1700, 21, 8, 81, NULL, -46, 53, 0, NULL
  UNION ALL SELECT 'rush_power_bomb_light', 'rush_variant', 2500, 20, 3, 72, NULL, NULL, 50, 0, NULL
  UNION ALL SELECT 'rush_power_bomb_medium', 'rush_variant', 2500, 18, 3, 72, NULL, NULL, 52, 0, NULL
  UNION ALL SELECT 'rush_power_bomb_heavy', 'rush_variant', 2500, 16, 3, 72, NULL, NULL, 54, 0, NULL
  UNION ALL SELECT 'rush_power_bomb_od', 'rush_variant', 2900, 16, 3, 72, NULL, NULL, 54, 0, NULL
) AS v
WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_flash_axe_light' THEN 'flash_axe_light'
        WHEN 'rush_flash_axe_medium' THEN 'flash_axe_medium'
        WHEN 'rush_flash_chop_od' THEN 'flash_chop_od'
        WHEN 'rush_flash_chop' THEN 'flash_chop'
        WHEN 'rush_aerial_knee_smash_light' THEN 'aerial_knee_smash_light'
        WHEN 'rush_aerial_knee_smash_medium' THEN 'aerial_knee_smash_medium'
        WHEN 'rush_aerial_knee_smash_heavy' THEN 'aerial_knee_smash_heavy'
        WHEN 'rush_aerial_knee_smash_od' THEN 'aerial_knee_smash_od'
        WHEN 'rush_power_bomb_light' THEN 'power_bomb_light'
        WHEN 'rush_power_bomb_medium' THEN 'power_bomb_medium'
        WHEN 'rush_power_bomb_heavy' THEN 'power_bomb_heavy'
        WHEN 'rush_power_bomb_od' THEN 'power_bomb_od'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_flash_axe_light', 'rush_flash_axe_medium', 'rush_flash_chop_od', 'rush_flash_chop', 'rush_aerial_knee_smash_light', 'rush_aerial_knee_smash_medium', 'rush_aerial_knee_smash_heavy', 'rush_aerial_knee_smash_od', 'rush_power_bomb_light', 'rush_power_bomb_medium', 'rush_power_bomb_heavy', 'rush_power_bomb_od');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_flash_axe_light' AS code, '弱フラッシュアックス(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_flash_axe_medium', '中フラッシュアックス(ラッシュ)'
  UNION ALL SELECT 'rush_flash_chop_od', 'ODフラッシュチョップ(ラッシュ)'
  UNION ALL SELECT 'rush_flash_chop', 'フラッシュチョップ(ラッシュ)'
  UNION ALL SELECT 'rush_aerial_knee_smash_light', '弱エアニースマッシュ(ラッシュ)'
  UNION ALL SELECT 'rush_aerial_knee_smash_medium', '中エアニースマッシュ(ラッシュ)'
  UNION ALL SELECT 'rush_aerial_knee_smash_heavy', '強エアニースマッシュ(ラッシュ)'
  UNION ALL SELECT 'rush_aerial_knee_smash_od', 'ODエアニースマッシュ(ラッシュ)'
  UNION ALL SELECT 'rush_power_bomb_light', '弱パワーボム(ラッシュ)'
  UNION ALL SELECT 'rush_power_bomb_medium', '中パワーボム(ラッシュ)'
  UNION ALL SELECT 'rush_power_bomb_heavy', '強パワーボム(ラッシュ)'
  UNION ALL SELECT 'rush_power_bomb_od', 'ODパワーボム(ラッシュ)'
) AS v
WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== arjun (17 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_arm_of_justice_light' AS code, 'rush_variant' AS category, 800 AS damage, 26 AS startup, 7 AS active, 49 AS total, 2 AS on_hit, -2 AS on_block, 17 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_arm_of_justice_medium', 'rush_variant', 900, 31, 7, 54, 2, -2, 17, 0, NULL
  UNION ALL SELECT 'rush_arm_of_justice_heavy', 'rush_variant', 1000, 39, 6, 64, NULL, 2, 20, 0, NULL
  UNION ALL SELECT 'rush_arm_of_justice_od', 'rush_variant', 1000, 34, 6, 59, NULL, 2, 20, 0, NULL
  UNION ALL SELECT 'rush_cruel_shoulder_light', 'rush_variant', 1000, 30, 16, 67, NULL, -4, 22, 0, NULL
  UNION ALL SELECT 'rush_cruel_shoulder_medium', 'rush_variant', 1100, 34, 19, 71, NULL, -4, 19, 0, NULL
  UNION ALL SELECT 'rush_cruel_shoulder_heavy', 'rush_variant', 1200, 39, 21, 86, NULL, 1, 27, 0, NULL
  UNION ALL SELECT 'rush_cruel_shoulder_od', 'rush_variant', 1200, 33, 21, 80, NULL, 1, 27, 0, NULL
  UNION ALL SELECT 'rush_breathing_ring_od', 'rush_variant', 600, 28, 32, 59, NULL, 1, 0, 0, NULL
  UNION ALL SELECT 'rush_breathing_ring', 'rush_variant', 600, 28, 32, 59, NULL, -6, 0, 0, NULL
  UNION ALL SELECT 'rush_divine_pillar_light', 'rush_variant', 800, 36, 10, 66, NULL, -6, 21, 0, NULL
  UNION ALL SELECT 'rush_divine_pillar_medium', 'rush_variant', 800, 36, 10, 66, NULL, -6, 21, 0, NULL
  UNION ALL SELECT 'rush_divine_pillar_heavy', 'rush_variant', 800, 36, 10, 66, NULL, -6, 21, 0, NULL
  UNION ALL SELECT 'rush_divine_pillar_od', 'rush_variant', 800, 31, 10, 61, NULL, -6, 21, 0, NULL
  UNION ALL SELECT 'rush_ghastly_interrogation_od', 'rush_variant', 2200, 37, 3, 77, NULL, NULL, 38, 0, NULL
  UNION ALL SELECT 'rush_ghastly_interrogation', 'rush_variant', 1600, 19, 3, 56, NULL, NULL, 35, 0, NULL
  UNION ALL SELECT 'rush_indomitable_defense', 'rush_variant', 0, 14, 28, 71, NULL, NULL, 30, 0, NULL
) AS v
WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_arm_of_justice_light' THEN 'arm_of_justice_light'
        WHEN 'rush_arm_of_justice_medium' THEN 'arm_of_justice_medium'
        WHEN 'rush_arm_of_justice_heavy' THEN 'arm_of_justice_heavy'
        WHEN 'rush_arm_of_justice_od' THEN 'arm_of_justice_od'
        WHEN 'rush_cruel_shoulder_light' THEN 'cruel_shoulder_light'
        WHEN 'rush_cruel_shoulder_medium' THEN 'cruel_shoulder_medium'
        WHEN 'rush_cruel_shoulder_heavy' THEN 'cruel_shoulder_heavy'
        WHEN 'rush_cruel_shoulder_od' THEN 'cruel_shoulder_od'
        WHEN 'rush_breathing_ring_od' THEN 'breathing_ring_od'
        WHEN 'rush_breathing_ring' THEN 'breathing_ring'
        WHEN 'rush_divine_pillar_light' THEN 'divine_pillar_light'
        WHEN 'rush_divine_pillar_medium' THEN 'divine_pillar_medium'
        WHEN 'rush_divine_pillar_heavy' THEN 'divine_pillar_heavy'
        WHEN 'rush_divine_pillar_od' THEN 'divine_pillar_od'
        WHEN 'rush_ghastly_interrogation_od' THEN 'ghastly_interrogation_od'
        WHEN 'rush_ghastly_interrogation' THEN 'ghastly_interrogation'
        WHEN 'rush_indomitable_defense' THEN 'indomitable_defense'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_arm_of_justice_light', 'rush_arm_of_justice_medium', 'rush_arm_of_justice_heavy', 'rush_arm_of_justice_od', 'rush_cruel_shoulder_light', 'rush_cruel_shoulder_medium', 'rush_cruel_shoulder_heavy', 'rush_cruel_shoulder_od', 'rush_breathing_ring_od', 'rush_breathing_ring', 'rush_divine_pillar_light', 'rush_divine_pillar_medium', 'rush_divine_pillar_heavy', 'rush_divine_pillar_od', 'rush_ghastly_interrogation_od', 'rush_ghastly_interrogation', 'rush_indomitable_defense');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_arm_of_justice_light' AS code, '弱大義の巨腕(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_arm_of_justice_medium', '中大義の巨腕(ラッシュ)'
  UNION ALL SELECT 'rush_arm_of_justice_heavy', '強大義の巨腕(ラッシュ)'
  UNION ALL SELECT 'rush_arm_of_justice_od', 'OD大義の巨腕(ラッシュ)'
  UNION ALL SELECT 'rush_cruel_shoulder_light', '弱厳酷な岩肩(ラッシュ)'
  UNION ALL SELECT 'rush_cruel_shoulder_medium', '中厳酷な岩肩(ラッシュ)'
  UNION ALL SELECT 'rush_cruel_shoulder_heavy', '強厳酷な岩肩(ラッシュ)'
  UNION ALL SELECT 'rush_cruel_shoulder_od', 'OD厳酷な岩肩(ラッシュ)'
  UNION ALL SELECT 'rush_breathing_ring_od', 'OD息吹の円筒(ラッシュ)'
  UNION ALL SELECT 'rush_breathing_ring', '息吹の円筒(ラッシュ)'
  UNION ALL SELECT 'rush_divine_pillar_light', '弱神気の巨巌(ラッシュ)'
  UNION ALL SELECT 'rush_divine_pillar_medium', '中神気の巨巌(ラッシュ)'
  UNION ALL SELECT 'rush_divine_pillar_heavy', '強神気の巨巌(ラッシュ)'
  UNION ALL SELECT 'rush_divine_pillar_od', 'OD神気の巨巌(ラッシュ)'
  UNION ALL SELECT 'rush_ghastly_interrogation_od', 'OD鬼気迫る尋問(ラッシュ)'
  UNION ALL SELECT 'rush_ghastly_interrogation', '鬼気迫る尋問(ラッシュ)'
  UNION ALL SELECT 'rush_indomitable_defense', '不撓の警衛(ラッシュ)'
) AS v
WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== blanka (21 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_electric_thunder' AS code, 'rush_variant' AS category, 800 AS damage, 21 AS startup, 12 AS active, 49 AS total, NULL AS on_hit, -3 AS on_block, 17 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_electric_thunder_od', 'rush_variant', 1000, 21, 12, 49, NULL, 4, 17, 0, NULL
  UNION ALL SELECT 'rush_electric_thunder_holding', 'rush_variant', 1000, 21, 70, 106, NULL, 2, 16, 0, NULL
  UNION ALL SELECT 'rush_electric_thunder_holding_od', 'rush_variant', 1000, 21, 70, 106, NULL, 4, 16, 0, NULL
  UNION ALL SELECT 'rush_rolling_attack_light', 'rush_variant', 1000, 21, 11, 42, NULL, -23, 11, 0, NULL
  UNION ALL SELECT 'rush_rolling_attack_medium', 'rush_variant', 1200, 23, 19, 52, NULL, -23, 11, 0, NULL
  UNION ALL SELECT 'rush_rolling_attack_heavy', 'rush_variant', 1300, 33, 20, 77, NULL, -15, 25, 0, NULL
  UNION ALL SELECT 'rush_rolling_attack_od', 'rush_variant', 800, 29, 22, 67, NULL, -7, 17, 0, NULL
  UNION ALL SELECT 'rush_vertical_rolling_attack_light', 'rush_variant', 1200, 19, 19, 85, NULL, -27, 48, 0, NULL
  UNION ALL SELECT 'rush_vertical_rolling_attack_medium', 'rush_variant', 1300, 19, 19, 85, NULL, -27, 48, 0, NULL
  UNION ALL SELECT 'rush_vertical_rolling_attack_heavy', 'rush_variant', 1400, 19, 19, 85, NULL, -27, 48, 0, NULL
  UNION ALL SELECT 'rush_vertical_rolling_attack_od', 'rush_variant', 1600, 18, 16, 81, NULL, -40, 48, 0, NULL
  UNION ALL SELECT 'rush_backstep_rolling_attack_light', 'rush_variant', 1000, 52, 24, 80, 9, 3, 5, 0, NULL
  UNION ALL SELECT 'rush_backstep_rolling_attack_medium', 'rush_variant', 1000, 52, 27, 83, 8, 2, 5, 0, NULL
  UNION ALL SELECT 'rush_backstep_rolling_attack_heavy', 'rush_variant', 1000, 52, 29, 85, 8, 4, 5, 0, NULL
  UNION ALL SELECT 'rush_backstep_rolling_attack_od', 'rush_variant', 1000, 19, 59, 81, 10, 6, 4, 0, NULL
  UNION ALL SELECT 'rush_wild_hunt_light', 'rush_variant', 1600, 45, 3, 104, NULL, NULL, 57, 0, NULL
  UNION ALL SELECT 'rush_wild_hunt_medium', 'rush_variant', 1700, 50, 3, 109, NULL, NULL, 57, 0, NULL
  UNION ALL SELECT 'rush_wild_hunt_heavy', 'rush_variant', 1800, 54, 3, 113, NULL, NULL, 57, 0, NULL
  UNION ALL SELECT 'rush_wild_hunt_od', 'rush_variant', 2000, 41, 5, 102, NULL, NULL, 57, 0, NULL
  UNION ALL SELECT 'rush_blanka_chan_bomb', 'rush_variant', NULL, 12, 50, 61, NULL, NULL, 0, 0, NULL
) AS v
WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_electric_thunder' THEN 'electric_thunder'
        WHEN 'rush_electric_thunder_od' THEN 'electric_thunder_od'
        WHEN 'rush_electric_thunder_holding' THEN 'electric_thunder_holding'
        WHEN 'rush_electric_thunder_holding_od' THEN 'electric_thunder_holding_od'
        WHEN 'rush_rolling_attack_light' THEN 'rolling_attack_light'
        WHEN 'rush_rolling_attack_medium' THEN 'rolling_attack_medium'
        WHEN 'rush_rolling_attack_heavy' THEN 'rolling_attack_heavy'
        WHEN 'rush_rolling_attack_od' THEN 'rolling_attack_od'
        WHEN 'rush_vertical_rolling_attack_light' THEN 'vertical_rolling_attack_light'
        WHEN 'rush_vertical_rolling_attack_medium' THEN 'vertical_rolling_attack_medium'
        WHEN 'rush_vertical_rolling_attack_heavy' THEN 'vertical_rolling_attack_heavy'
        WHEN 'rush_vertical_rolling_attack_od' THEN 'vertical_rolling_attack_od'
        WHEN 'rush_backstep_rolling_attack_light' THEN 'backstep_rolling_attack_light'
        WHEN 'rush_backstep_rolling_attack_medium' THEN 'backstep_rolling_attack_medium'
        WHEN 'rush_backstep_rolling_attack_heavy' THEN 'backstep_rolling_attack_heavy'
        WHEN 'rush_backstep_rolling_attack_od' THEN 'backstep_rolling_attack_od'
        WHEN 'rush_wild_hunt_light' THEN 'wild_hunt_light'
        WHEN 'rush_wild_hunt_medium' THEN 'wild_hunt_medium'
        WHEN 'rush_wild_hunt_heavy' THEN 'wild_hunt_heavy'
        WHEN 'rush_wild_hunt_od' THEN 'wild_hunt_od'
        WHEN 'rush_blanka_chan_bomb' THEN 'blanka_chan_bomb'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_electric_thunder', 'rush_electric_thunder_od', 'rush_electric_thunder_holding', 'rush_electric_thunder_holding_od', 'rush_rolling_attack_light', 'rush_rolling_attack_medium', 'rush_rolling_attack_heavy', 'rush_rolling_attack_od', 'rush_vertical_rolling_attack_light', 'rush_vertical_rolling_attack_medium', 'rush_vertical_rolling_attack_heavy', 'rush_vertical_rolling_attack_od', 'rush_backstep_rolling_attack_light', 'rush_backstep_rolling_attack_medium', 'rush_backstep_rolling_attack_heavy', 'rush_backstep_rolling_attack_od', 'rush_wild_hunt_light', 'rush_wild_hunt_medium', 'rush_wild_hunt_heavy', 'rush_wild_hunt_od', 'rush_blanka_chan_bomb');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_electric_thunder' AS code, 'エレクトリックサンダー(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_electric_thunder_od', 'ODエレクトリックサンダー(ラッシュ)'
  UNION ALL SELECT 'rush_electric_thunder_holding', 'エレクトリックサンダー（ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_electric_thunder_holding_od', 'ODエレクトリックサンダー（ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_rolling_attack_light', '弱ローリングアタック(ラッシュ)'
  UNION ALL SELECT 'rush_rolling_attack_medium', '中ローリングアタック(ラッシュ)'
  UNION ALL SELECT 'rush_rolling_attack_heavy', '強ローリングアタック(ラッシュ)'
  UNION ALL SELECT 'rush_rolling_attack_od', 'ODローリングアタック(ラッシュ)'
  UNION ALL SELECT 'rush_vertical_rolling_attack_light', '弱バーチカルローリングアタック(ラッシュ)'
  UNION ALL SELECT 'rush_vertical_rolling_attack_medium', '中バーチカルローリングアタック(ラッシュ)'
  UNION ALL SELECT 'rush_vertical_rolling_attack_heavy', '強バーチカルローリングアタック(ラッシュ)'
  UNION ALL SELECT 'rush_vertical_rolling_attack_od', 'ODバーチカルローリングアタック(ラッシュ)'
  UNION ALL SELECT 'rush_backstep_rolling_attack_light', '弱バックステップローリング(ラッシュ)'
  UNION ALL SELECT 'rush_backstep_rolling_attack_medium', '中バックステップローリング(ラッシュ)'
  UNION ALL SELECT 'rush_backstep_rolling_attack_heavy', '強バックステップローリング(ラッシュ)'
  UNION ALL SELECT 'rush_backstep_rolling_attack_od', 'ODバックステップローリング(ラッシュ)'
  UNION ALL SELECT 'rush_wild_hunt_light', '弱ワイルドハント(ラッシュ)'
  UNION ALL SELECT 'rush_wild_hunt_medium', '中ワイルドハント(ラッシュ)'
  UNION ALL SELECT 'rush_wild_hunt_heavy', '強ワイルドハント(ラッシュ)'
  UNION ALL SELECT 'rush_wild_hunt_od', 'ODワイルドハント(ラッシュ)'
  UNION ALL SELECT 'rush_blanka_chan_bomb', 'ブランカちゃん爆弾(ラッシュ)'
) AS v
WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== c_viper (18 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_thunder_dash_light' AS code, 'rush_variant' AS category, 900 AS damage, 28 AS startup, 4 AS active, 54 AS total, 2 AS on_hit, -4 AS on_block, 23 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_thunder_dash_medium', 'rush_variant', 900, 27, 4, 52, 1, -3, 22, 0, NULL
  UNION ALL SELECT 'rush_thunder_dash_heavy', 'rush_variant', 900, 18, 10, 64, NULL, -24, 37, 0, NULL
  UNION ALL SELECT 'rush_thunder_dash_od', 'rush_variant', 1600, 29, 24, 73, NULL, -2, 21, 0, NULL
  UNION ALL SELECT 'rush_burning_kick_light', 'rush_variant', 900, 34, 5, 58, NULL, -2, 20, 0, NULL
  UNION ALL SELECT 'rush_burning_kick_medium', 'rush_variant', 900, 36, 5, 60, NULL, -2, 20, 0, NULL
  UNION ALL SELECT 'rush_burning_kick_heavy', 'rush_variant', 900, 38, 5, 62, NULL, -2, 20, 0, NULL
  UNION ALL SELECT 'rush_burning_kick_od', 'rush_variant', 1500, 19, 28, 67, NULL, -4, 21, 0, NULL
  UNION ALL SELECT 'rush_seismic_hammer_light', 'rush_variant', 700, 35, 8, 68, NULL, -10, 26, 0, NULL
  UNION ALL SELECT 'rush_seismic_hammer_medium', 'rush_variant', 700, 35, 8, 68, NULL, -10, 26, 0, NULL
  UNION ALL SELECT 'rush_seismic_hammer_heavy', 'rush_variant', 700, 35, 8, 68, NULL, -10, 26, 0, NULL
  UNION ALL SELECT 'rush_seismic_hammer_od', 'rush_variant', 900, 30, 8, 63, NULL, -6, 26, 0, NULL
  UNION ALL SELECT 'rush_focus_force', 'rush_variant', 1000, 34, 12, 81, NULL, -16, 36, 0, NULL
  UNION ALL SELECT 'rush_focus_force_od', 'rush_variant', 1500, 31, 12, 78, NULL, -16, 36, 0, NULL
  UNION ALL SELECT 'rush_focus_force_holding', 'rush_variant', 1200, 41, 12, 88, NULL, -16, 36, 0, NULL
  UNION ALL SELECT 'rush_focus_force_holding_od', 'rush_variant', 1700, 41, 12, 88, NULL, -16, 36, 0, NULL
  UNION ALL SELECT 'rush_focus_force_max_holding', 'rush_variant', 1400, 80, 12, 127, NULL, -10, 36, 0, NULL
  UNION ALL SELECT 'rush_focus_force_max_holding_od', 'rush_variant', 2000, 78, 12, 125, NULL, -10, 36, 0, NULL
) AS v
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_thunder_dash_light' THEN 'thunder_dash_light'
        WHEN 'rush_thunder_dash_medium' THEN 'thunder_dash_medium'
        WHEN 'rush_thunder_dash_heavy' THEN 'thunder_dash_heavy'
        WHEN 'rush_thunder_dash_od' THEN 'thunder_dash_od'
        WHEN 'rush_burning_kick_light' THEN 'burning_kick_light'
        WHEN 'rush_burning_kick_medium' THEN 'burning_kick_medium'
        WHEN 'rush_burning_kick_heavy' THEN 'burning_kick_heavy'
        WHEN 'rush_burning_kick_od' THEN 'burning_kick_od'
        WHEN 'rush_seismic_hammer_light' THEN 'seismic_hammer_light'
        WHEN 'rush_seismic_hammer_medium' THEN 'seismic_hammer_medium'
        WHEN 'rush_seismic_hammer_heavy' THEN 'seismic_hammer_heavy'
        WHEN 'rush_seismic_hammer_od' THEN 'seismic_hammer_od'
        WHEN 'rush_focus_force' THEN 'focus_force'
        WHEN 'rush_focus_force_od' THEN 'focus_force_od'
        WHEN 'rush_focus_force_holding' THEN 'focus_force_holding'
        WHEN 'rush_focus_force_holding_od' THEN 'focus_force_holding_od'
        WHEN 'rush_focus_force_max_holding' THEN 'focus_force_max_holding'
        WHEN 'rush_focus_force_max_holding_od' THEN 'focus_force_max_holding_od'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_thunder_dash_light', 'rush_thunder_dash_medium', 'rush_thunder_dash_heavy', 'rush_thunder_dash_od', 'rush_burning_kick_light', 'rush_burning_kick_medium', 'rush_burning_kick_heavy', 'rush_burning_kick_od', 'rush_seismic_hammer_light', 'rush_seismic_hammer_medium', 'rush_seismic_hammer_heavy', 'rush_seismic_hammer_od', 'rush_focus_force', 'rush_focus_force_od', 'rush_focus_force_holding', 'rush_focus_force_holding_od', 'rush_focus_force_max_holding', 'rush_focus_force_max_holding_od');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_thunder_dash_light' AS code, '弱サンダースラップ(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_thunder_dash_medium', '中サンダースラップ(ラッシュ)'
  UNION ALL SELECT 'rush_thunder_dash_heavy', '強サンダースラップ(ラッシュ)'
  UNION ALL SELECT 'rush_thunder_dash_od', 'ODサンダースラップ(ラッシュ)'
  UNION ALL SELECT 'rush_burning_kick_light', '弱バーニングキック(ラッシュ)'
  UNION ALL SELECT 'rush_burning_kick_medium', '中バーニングキック(ラッシュ)'
  UNION ALL SELECT 'rush_burning_kick_heavy', '強バーニングキック(ラッシュ)'
  UNION ALL SELECT 'rush_burning_kick_od', 'ODバーニングキック(ラッシュ)'
  UNION ALL SELECT 'rush_seismic_hammer_light', '弱セイスモハンマー(ラッシュ)'
  UNION ALL SELECT 'rush_seismic_hammer_medium', '中セイスモハンマー(ラッシュ)'
  UNION ALL SELECT 'rush_seismic_hammer_heavy', '強セイスモハンマー(ラッシュ)'
  UNION ALL SELECT 'rush_seismic_hammer_od', 'ODセイスモハンマー(ラッシュ)'
  UNION ALL SELECT 'rush_focus_force', 'セービングフォース(ラッシュ)'
  UNION ALL SELECT 'rush_focus_force_od', 'ODセービングフォース(ラッシュ)'
  UNION ALL SELECT 'rush_focus_force_holding', 'セービングフォース（ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_focus_force_holding_od', 'ODセービングフォース（ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_focus_force_max_holding', 'セービングフォース（最大ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_focus_force_max_holding_od', 'ODセービングフォース（最大ホールド）(ラッシュ)'
) AS v
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== cammy (14 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_spiral_arrow_light' AS code, 'rush_variant' AS category, 800 AS damage, 20 AS startup, 13 AS active, 53 AS total, NULL AS on_hit, -12 AS on_block, 21 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_spiral_arrow_medium', 'rush_variant', 900, 20, 15, 55, NULL, -14, 21, 0, NULL
  UNION ALL SELECT 'rush_spiral_arrow_heavy', 'rush_variant', 1000, 26, 16, 62, NULL, -12, 21, 0, NULL
  UNION ALL SELECT 'rush_spiral_arrow_holding_heavy', 'rush_variant', 800, 36, 16, 71, NULL, -14, 20, 0, NULL
  UNION ALL SELECT 'rush_spiral_arrow_od', 'rush_variant', 800, 24, 16, 59, NULL, -14, 20, 0, NULL
  UNION ALL SELECT 'rush_cannon_spike_light', 'rush_variant', 900, 16, 12, 67, NULL, -36, 40, 0, NULL
  UNION ALL SELECT 'rush_cannon_spike_medium', 'rush_variant', 1000, 17, 12, 69, NULL, -36, 41, 0, NULL
  UNION ALL SELECT 'rush_cannon_spike_heavy', 'rush_variant', 1200, 18, 12, 73, NULL, -36, 44, 0, NULL
  UNION ALL SELECT 'rush_cannon_spike_holding_heavy', 'rush_variant', 1500, 33, 12, 89, NULL, -40, 45, 0, NULL
  UNION ALL SELECT 'rush_cannon_spike_od', 'rush_variant', 1500, 17, 12, 74, NULL, -40, 46, 0, NULL
  UNION ALL SELECT 'rush_quick_spin_knuckle_light', 'rush_variant', 800, 32, 4, 51, 2, -3, 16, 0, NULL
  UNION ALL SELECT 'rush_quick_spin_knuckle_medium', 'rush_variant', 800, 35, 4, 54, 3, -2, 16, 0, NULL
  UNION ALL SELECT 'rush_quick_spin_knuckle_heavy', 'rush_variant', 800, 39, 4, 59, 5, 3, 17, 0, NULL
  UNION ALL SELECT 'rush_quick_spin_knuckle_od', 'rush_variant', 800, 36, 4, 56, 7, 3, 17, 0, NULL
) AS v
WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_spiral_arrow_light' THEN 'spiral_arrow_light'
        WHEN 'rush_spiral_arrow_medium' THEN 'spiral_arrow_medium'
        WHEN 'rush_spiral_arrow_heavy' THEN 'spiral_arrow_heavy'
        WHEN 'rush_spiral_arrow_holding_heavy' THEN 'spiral_arrow_holding_heavy'
        WHEN 'rush_spiral_arrow_od' THEN 'spiral_arrow_od'
        WHEN 'rush_cannon_spike_light' THEN 'cannon_spike_light'
        WHEN 'rush_cannon_spike_medium' THEN 'cannon_spike_medium'
        WHEN 'rush_cannon_spike_heavy' THEN 'cannon_spike_heavy'
        WHEN 'rush_cannon_spike_holding_heavy' THEN 'cannon_spike_holding_heavy'
        WHEN 'rush_cannon_spike_od' THEN 'cannon_spike_od'
        WHEN 'rush_quick_spin_knuckle_light' THEN 'quick_spin_knuckle_light'
        WHEN 'rush_quick_spin_knuckle_medium' THEN 'quick_spin_knuckle_medium'
        WHEN 'rush_quick_spin_knuckle_heavy' THEN 'quick_spin_knuckle_heavy'
        WHEN 'rush_quick_spin_knuckle_od' THEN 'quick_spin_knuckle_od'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_spiral_arrow_light', 'rush_spiral_arrow_medium', 'rush_spiral_arrow_heavy', 'rush_spiral_arrow_holding_heavy', 'rush_spiral_arrow_od', 'rush_cannon_spike_light', 'rush_cannon_spike_medium', 'rush_cannon_spike_heavy', 'rush_cannon_spike_holding_heavy', 'rush_cannon_spike_od', 'rush_quick_spin_knuckle_light', 'rush_quick_spin_knuckle_medium', 'rush_quick_spin_knuckle_heavy', 'rush_quick_spin_knuckle_od');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_spiral_arrow_light' AS code, '弱スパイラルアロー(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_spiral_arrow_medium', '中スパイラルアロー(ラッシュ)'
  UNION ALL SELECT 'rush_spiral_arrow_heavy', '強スパイラルアロー(ラッシュ)'
  UNION ALL SELECT 'rush_spiral_arrow_holding_heavy', '【ホールド】強スパイラルアロー(ラッシュ)'
  UNION ALL SELECT 'rush_spiral_arrow_od', 'ODスパイラルアロー(ラッシュ)'
  UNION ALL SELECT 'rush_cannon_spike_light', '弱キャノンスパイク(ラッシュ)'
  UNION ALL SELECT 'rush_cannon_spike_medium', '中キャノンスパイク(ラッシュ)'
  UNION ALL SELECT 'rush_cannon_spike_heavy', '強キャノンスパイク(ラッシュ)'
  UNION ALL SELECT 'rush_cannon_spike_holding_heavy', '【ホールド】強キャノンスパイク(ラッシュ)'
  UNION ALL SELECT 'rush_cannon_spike_od', 'ODキャノンスパイク(ラッシュ)'
  UNION ALL SELECT 'rush_quick_spin_knuckle_light', '弱アクセルスピンナックル(ラッシュ)'
  UNION ALL SELECT 'rush_quick_spin_knuckle_medium', '中アクセルスピンナックル(ラッシュ)'
  UNION ALL SELECT 'rush_quick_spin_knuckle_heavy', '強アクセルスピンナックル(ラッシュ)'
  UNION ALL SELECT 'rush_quick_spin_knuckle_od', 'ODアクセルスピンナックル(ラッシュ)'
) AS v
WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== chun_li (20 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_kikoken_light' AS code, 'rush_variant' AS category, 600 AS damage, 26 AS startup, 33 AS active, 58 AS total, -3 AS on_hit, -7 AS on_block, 0 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_kikoken_medium', 'rush_variant', 600, 23, 34, 56, -3, -7, 0, 0, NULL
  UNION ALL SELECT 'rush_kikoken_heavy', 'rush_variant', 600, 22, 25, 54, -2, -6, 8, 0, NULL
  UNION ALL SELECT 'rush_kikoken_od', 'rush_variant', 800, 22, 29, 50, 5, 0, 0, 0, NULL
  UNION ALL SELECT 'rush_hundred_lightning_kicks_light', 'rush_variant', 800, 16, 16, 51, 3, -8, 20, 0, NULL
  UNION ALL SELECT 'rush_hundred_lightning_kicks_medium', 'rush_variant', 900, 23, 21, 65, 3, -8, 22, 0, NULL
  UNION ALL SELECT 'rush_hundred_lightning_kicks_heavy', 'rush_variant', 1000, 34, 25, 73, NULL, -3, 15, 0, NULL
  UNION ALL SELECT 'rush_hundred_lightning_kicks_od', 'rush_variant', 1000, 19, 26, 65, 3, -3, 21, 0, NULL
  UNION ALL SELECT 'rush_spinning_bird_kick_light', 'rush_variant', 1000, 20, 18, 67, NULL, -18, 30, 0, NULL
  UNION ALL SELECT 'rush_spinning_bird_kick_medium', 'rush_variant', 1200, 27, 33, 88, NULL, -17, 29, 0, NULL
  UNION ALL SELECT 'rush_spinning_bird_kick_heavy', 'rush_variant', 1400, 31, 45, 105, NULL, -18, 30, 0, NULL
  UNION ALL SELECT 'rush_spinning_bird_kick_od', 'rush_variant', 800, 27, 40, 89, NULL, -12, 23, 0, NULL
  UNION ALL SELECT 'rush_hazanshu_light', 'rush_variant', 700, 34, 3, 56, NULL, -4, 20, 0, NULL
  UNION ALL SELECT 'rush_hazanshu_medium', 'rush_variant', 1000, 38, 3, 56, 2, -3, 16, 0, NULL
  UNION ALL SELECT 'rush_hazanshu_heavy', 'rush_variant', 1200, 43, 3, 63, 6, -1, 18, 0, NULL
  UNION ALL SELECT 'rush_hazanshu_od', 'rush_variant', 1200, 37, 3, 55, NULL, -5, 16, 0, NULL
  UNION ALL SELECT 'rush_tensho_kicks_light', 'rush_variant', 900, 16, 14, 68, NULL, -37, 39, 0, NULL
  UNION ALL SELECT 'rush_tensho_kicks_medium', 'rush_variant', 1000, 18, 14, 74, NULL, -41, 43, 0, NULL
  UNION ALL SELECT 'rush_tensho_kicks_heavy', 'rush_variant', 1200, 20, 35, 92, NULL, -57, 38, 0, NULL
  UNION ALL SELECT 'rush_tensho_kicks_od', 'rush_variant', 1400, 17, 11, 68, NULL, -40, 41, 0, NULL
) AS v
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_kikoken_light' THEN 'kikoken_light'
        WHEN 'rush_kikoken_medium' THEN 'kikoken_medium'
        WHEN 'rush_kikoken_heavy' THEN 'kikoken_heavy'
        WHEN 'rush_kikoken_od' THEN 'kikoken_od'
        WHEN 'rush_hundred_lightning_kicks_light' THEN 'hundred_lightning_kicks_light'
        WHEN 'rush_hundred_lightning_kicks_medium' THEN 'hundred_lightning_kicks_medium'
        WHEN 'rush_hundred_lightning_kicks_heavy' THEN 'hundred_lightning_kicks_heavy'
        WHEN 'rush_hundred_lightning_kicks_od' THEN 'hundred_lightning_kicks_od'
        WHEN 'rush_spinning_bird_kick_light' THEN 'spinning_bird_kick_light'
        WHEN 'rush_spinning_bird_kick_medium' THEN 'spinning_bird_kick_medium'
        WHEN 'rush_spinning_bird_kick_heavy' THEN 'spinning_bird_kick_heavy'
        WHEN 'rush_spinning_bird_kick_od' THEN 'spinning_bird_kick_od'
        WHEN 'rush_hazanshu_light' THEN 'hazanshu_light'
        WHEN 'rush_hazanshu_medium' THEN 'hazanshu_medium'
        WHEN 'rush_hazanshu_heavy' THEN 'hazanshu_heavy'
        WHEN 'rush_hazanshu_od' THEN 'hazanshu_od'
        WHEN 'rush_tensho_kicks_light' THEN 'tensho_kicks_light'
        WHEN 'rush_tensho_kicks_medium' THEN 'tensho_kicks_medium'
        WHEN 'rush_tensho_kicks_heavy' THEN 'tensho_kicks_heavy'
        WHEN 'rush_tensho_kicks_od' THEN 'tensho_kicks_od'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_kikoken_light', 'rush_kikoken_medium', 'rush_kikoken_heavy', 'rush_kikoken_od', 'rush_hundred_lightning_kicks_light', 'rush_hundred_lightning_kicks_medium', 'rush_hundred_lightning_kicks_heavy', 'rush_hundred_lightning_kicks_od', 'rush_spinning_bird_kick_light', 'rush_spinning_bird_kick_medium', 'rush_spinning_bird_kick_heavy', 'rush_spinning_bird_kick_od', 'rush_hazanshu_light', 'rush_hazanshu_medium', 'rush_hazanshu_heavy', 'rush_hazanshu_od', 'rush_tensho_kicks_light', 'rush_tensho_kicks_medium', 'rush_tensho_kicks_heavy', 'rush_tensho_kicks_od');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_kikoken_light' AS code, '弱気功拳(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_kikoken_medium', '中気功拳(ラッシュ)'
  UNION ALL SELECT 'rush_kikoken_heavy', '強気功拳(ラッシュ)'
  UNION ALL SELECT 'rush_kikoken_od', 'OD気功拳(ラッシュ)'
  UNION ALL SELECT 'rush_hundred_lightning_kicks_light', '弱百裂脚(ラッシュ)'
  UNION ALL SELECT 'rush_hundred_lightning_kicks_medium', '中百裂脚(ラッシュ)'
  UNION ALL SELECT 'rush_hundred_lightning_kicks_heavy', '強百裂脚(ラッシュ)'
  UNION ALL SELECT 'rush_hundred_lightning_kicks_od', 'OD百裂脚(ラッシュ)'
  UNION ALL SELECT 'rush_spinning_bird_kick_light', '弱スピニングバードキック(ラッシュ)'
  UNION ALL SELECT 'rush_spinning_bird_kick_medium', '中スピニングバードキック(ラッシュ)'
  UNION ALL SELECT 'rush_spinning_bird_kick_heavy', '強スピニングバードキック(ラッシュ)'
  UNION ALL SELECT 'rush_spinning_bird_kick_od', 'ODスピニングバードキック(ラッシュ)'
  UNION ALL SELECT 'rush_hazanshu_light', '弱覇山蹴(ラッシュ)'
  UNION ALL SELECT 'rush_hazanshu_medium', '中覇山蹴(ラッシュ)'
  UNION ALL SELECT 'rush_hazanshu_heavy', '強覇山蹴(ラッシュ)'
  UNION ALL SELECT 'rush_hazanshu_od', 'OD覇山蹴(ラッシュ)'
  UNION ALL SELECT 'rush_tensho_kicks_light', '弱天昇脚(ラッシュ)'
  UNION ALL SELECT 'rush_tensho_kicks_medium', '中天昇脚(ラッシュ)'
  UNION ALL SELECT 'rush_tensho_kicks_heavy', '強天昇脚(ラッシュ)'
  UNION ALL SELECT 'rush_tensho_kicks_od', 'OD天昇脚(ラッシュ)'
) AS v
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== dee_jay (18 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_air_slasher_light' AS code, 'rush_variant' AS category, 0 AS damage, 12 AS startup, 21 AS active, 32 AS total, NULL AS on_hit, NULL AS on_block, 0 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_air_slasher_medium', 'rush_variant', 600, 28, 28, 55, 0, -5, 0, 0, NULL
  UNION ALL SELECT 'rush_air_slasher_heavy', 'rush_variant', 1000, 28, 44, 71, 3, -3, 0, 0, NULL
  UNION ALL SELECT 'rush_air_slasher_od', 'rush_variant', 1000, 21, 36, 56, 5, 2, 0, 0, NULL
  UNION ALL SELECT 'rush_jackknife_maximum_light', 'rush_variant', 0, 12, 51, 62, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_jackknife_maximum_medium', 'rush_variant', 1100, 17, 17, 65, NULL, -32, 32, 0, NULL
  UNION ALL SELECT 'rush_jackknife_maximum_heavy', 'rush_variant', 1300, 16, 29, 76, NULL, -44, 32, 0, NULL
  UNION ALL SELECT 'rush_jackknife_maximum_od', 'rush_variant', 1500, 17, 28, 88, NULL, -55, 44, 0, NULL
  UNION ALL SELECT 'rush_roll_through_feint', 'rush_variant', 0, 12, 26, 37, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_quick_rolling_sobat', 'rush_variant', 1000, 23, 3, 48, NULL, -6, 23, 0, NULL
  UNION ALL SELECT 'rush_double_rolling_sobat', 'rush_variant', 1400, 26, 25, 74, 2, -10, 24, 0, NULL
  UNION ALL SELECT 'rush_double_rolling_sobat_od', 'rush_variant', 1300, 28, 14, 60, NULL, -2, 19, 0, NULL
  UNION ALL SELECT 'rush_machine_gun_uppercut_light', 'rush_variant', 1650, 26, 4, 64, NULL, -19, 35, 0, NULL
  UNION ALL SELECT 'rush_machine_gun_uppercut_medium', 'rush_variant', 1900, 33, 4, 71, NULL, -19, 35, 0, NULL
  UNION ALL SELECT 'rush_machine_gun_uppercut_heavy', 'rush_variant', 2200, 39, 4, 77, NULL, -19, 35, 0, NULL
  UNION ALL SELECT 'rush_machine_gun_uppercut_od', 'rush_variant', 2500, 37, 4, 75, NULL, -19, 35, 0, NULL
  UNION ALL SELECT 'rush_jus_cool_od', 'rush_variant', 500, 19, 5, 59, NULL, -18, 36, 0, NULL
  UNION ALL SELECT 'rush_jus_cool', 'rush_variant', 0, 12, 37, 48, NULL, NULL, 0, 0, NULL
) AS v
WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_air_slasher_light' THEN 'air_slasher_light'
        WHEN 'rush_air_slasher_medium' THEN 'air_slasher_medium'
        WHEN 'rush_air_slasher_heavy' THEN 'air_slasher_heavy'
        WHEN 'rush_air_slasher_od' THEN 'air_slasher_od'
        WHEN 'rush_jackknife_maximum_light' THEN 'jackknife_maximum_light'
        WHEN 'rush_jackknife_maximum_medium' THEN 'jackknife_maximum_medium'
        WHEN 'rush_jackknife_maximum_heavy' THEN 'jackknife_maximum_heavy'
        WHEN 'rush_jackknife_maximum_od' THEN 'jackknife_maximum_od'
        WHEN 'rush_roll_through_feint' THEN 'roll_through_feint'
        WHEN 'rush_quick_rolling_sobat' THEN 'quick_rolling_sobat'
        WHEN 'rush_double_rolling_sobat' THEN 'double_rolling_sobat'
        WHEN 'rush_double_rolling_sobat_od' THEN 'double_rolling_sobat_od'
        WHEN 'rush_machine_gun_uppercut_light' THEN 'machine_gun_uppercut_light'
        WHEN 'rush_machine_gun_uppercut_medium' THEN 'machine_gun_uppercut_medium'
        WHEN 'rush_machine_gun_uppercut_heavy' THEN 'machine_gun_uppercut_heavy'
        WHEN 'rush_machine_gun_uppercut_od' THEN 'machine_gun_uppercut_od'
        WHEN 'rush_jus_cool_od' THEN 'jus_cool_od'
        WHEN 'rush_jus_cool' THEN 'jus_cool'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_air_slasher_light', 'rush_air_slasher_medium', 'rush_air_slasher_heavy', 'rush_air_slasher_od', 'rush_jackknife_maximum_light', 'rush_jackknife_maximum_medium', 'rush_jackknife_maximum_heavy', 'rush_jackknife_maximum_od', 'rush_roll_through_feint', 'rush_quick_rolling_sobat', 'rush_double_rolling_sobat', 'rush_double_rolling_sobat_od', 'rush_machine_gun_uppercut_light', 'rush_machine_gun_uppercut_medium', 'rush_machine_gun_uppercut_heavy', 'rush_machine_gun_uppercut_od', 'rush_jus_cool_od', 'rush_jus_cool');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_air_slasher_light' AS code, '弱エアスラッシャー(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_air_slasher_medium', '中エアスラッシャー(ラッシュ)'
  UNION ALL SELECT 'rush_air_slasher_heavy', '強エアスラッシャー(ラッシュ)'
  UNION ALL SELECT 'rush_air_slasher_od', 'ODエアスラッシャー(ラッシュ)'
  UNION ALL SELECT 'rush_jackknife_maximum_light', '弱ジャックナイフマキシマム(ラッシュ)'
  UNION ALL SELECT 'rush_jackknife_maximum_medium', '中ジャックナイフマキシマム(ラッシュ)'
  UNION ALL SELECT 'rush_jackknife_maximum_heavy', '強ジャックナイフマキシマム(ラッシュ)'
  UNION ALL SELECT 'rush_jackknife_maximum_od', 'ODジャックナイフマキシマム(ラッシュ)'
  UNION ALL SELECT 'rush_roll_through_feint', 'フェイクロールステップ(ラッシュ)'
  UNION ALL SELECT 'rush_quick_rolling_sobat', 'クイックローリングソバット(ラッシュ)'
  UNION ALL SELECT 'rush_double_rolling_sobat', 'ダブルローリングソバット(ラッシュ)'
  UNION ALL SELECT 'rush_double_rolling_sobat_od', 'ODダブルローリングソバット(ラッシュ)'
  UNION ALL SELECT 'rush_machine_gun_uppercut_light', '弱マシンガンアッパー(ラッシュ)'
  UNION ALL SELECT 'rush_machine_gun_uppercut_medium', '中マシンガンアッパー(ラッシュ)'
  UNION ALL SELECT 'rush_machine_gun_uppercut_heavy', '強マシンガンアッパー(ラッシュ)'
  UNION ALL SELECT 'rush_machine_gun_uppercut_od', 'ODマシンガンアッパー(ラッシュ)'
  UNION ALL SELECT 'rush_jus_cool_od', 'ODジョスクール(ラッシュ)'
  UNION ALL SELECT 'rush_jus_cool', 'ジョスクール(ラッシュ)'
) AS v
WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== dhalsim (25 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_yoga_fire_light' AS code, 'rush_variant' AS category, 600 AS damage, 26 AS startup, 34 AS active, 59 AS total, -2 AS on_hit, -6 AS on_block, 0 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_yoga_fire_medium', 'rush_variant', 600, 26, 34, 59, -2, -6, 0, 0, NULL
  UNION ALL SELECT 'rush_yoga_fire_heavy', 'rush_variant', 600, 26, 34, 59, -2, -6, 0, 0, NULL
  UNION ALL SELECT 'rush_yoga_fire_od', 'rush_variant', 1000, 23, 34, 56, NULL, -3, 0, 0, NULL
  UNION ALL SELECT 'rush_yoga_fire_holding_light', 'rush_variant', 800, 54, 31, 84, NULL, -1, 0, 0, NULL
  UNION ALL SELECT 'rush_yoga_fire_holding_medium', 'rush_variant', 800, 54, 31, 84, NULL, -1, 0, 0, NULL
  UNION ALL SELECT 'rush_yoga_fire_holding_heavy', 'rush_variant', 800, 54, 31, 84, NULL, -1, 0, 0, NULL
  UNION ALL SELECT 'rush_yoga_arch_light', 'rush_variant', 600, 29, 28, 56, 1, -1, 0, 0, NULL
  UNION ALL SELECT 'rush_yoga_arch_medium', 'rush_variant', 600, 29, 28, 56, 1, -1, 0, 0, NULL
  UNION ALL SELECT 'rush_yoga_arch_heavy', 'rush_variant', 600, 29, 28, 56, 1, -1, 0, 0, NULL
  UNION ALL SELECT 'rush_yoga_arch_od', 'rush_variant', 1000, 29, 28, 56, 2, -3, 0, 0, NULL
  UNION ALL SELECT 'rush_yoga_flame_light', 'rush_variant', 800, 27, 15, 56, NULL, -4, 15, 0, NULL
  UNION ALL SELECT 'rush_yoga_flame_medium', 'rush_variant', 900, 31, 15, 62, NULL, -4, 17, 0, NULL
  UNION ALL SELECT 'rush_yoga_flame_heavy', 'rush_variant', 1200, 37, 17, 69, NULL, -4, 16, 0, NULL
  UNION ALL SELECT 'rush_yoga_flame_od', 'rush_variant', 800, 29, 25, 77, NULL, -11, 24, 0, NULL
  UNION ALL SELECT 'rush_yoga_blast_light', 'rush_variant', 1000, 23, 10, 55, NULL, -6, 23, 0, NULL
  UNION ALL SELECT 'rush_yoga_blast_medium', 'rush_variant', 1200, 26, 10, 55, NULL, -3, 20, 0, NULL
  UNION ALL SELECT 'rush_yoga_blast_heavy', 'rush_variant', 1200, 28, 10, 55, NULL, -1, 18, 0, NULL
  UNION ALL SELECT 'rush_yoga_blast_od', 'rush_variant', 1000, 23, 10, 52, NULL, 0, 20, 0, NULL
  UNION ALL SELECT 'rush_yoga_float', 'rush_variant', 0, 12, 144, 155, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_yoga_float_forward', 'rush_variant', 0, 12, 144, 155, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_yoga_teleport', 'rush_variant', 0, 16, 11, 50, NULL, NULL, 24, 0, NULL
  UNION ALL SELECT 'rush_p_yoga_teleport_backward', 'rush_variant', 0, 16, 11, 57, NULL, NULL, 31, 0, NULL
  UNION ALL SELECT 'rush_k_yoga_teleport_forward', 'rush_variant', 0, 16, 11, 50, NULL, NULL, 24, 0, NULL
  UNION ALL SELECT 'rush_k_yoga_teleport_backward', 'rush_variant', 0, 16, 11, 57, NULL, NULL, 31, 0, NULL
) AS v
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_yoga_fire_light' THEN 'yoga_fire_light'
        WHEN 'rush_yoga_fire_medium' THEN 'yoga_fire_medium'
        WHEN 'rush_yoga_fire_heavy' THEN 'yoga_fire_heavy'
        WHEN 'rush_yoga_fire_od' THEN 'yoga_fire_od'
        WHEN 'rush_yoga_fire_holding_light' THEN 'yoga_fire_holding_light'
        WHEN 'rush_yoga_fire_holding_medium' THEN 'yoga_fire_holding_medium'
        WHEN 'rush_yoga_fire_holding_heavy' THEN 'yoga_fire_holding_heavy'
        WHEN 'rush_yoga_arch_light' THEN 'yoga_arch_light'
        WHEN 'rush_yoga_arch_medium' THEN 'yoga_arch_medium'
        WHEN 'rush_yoga_arch_heavy' THEN 'yoga_arch_heavy'
        WHEN 'rush_yoga_arch_od' THEN 'yoga_arch_od'
        WHEN 'rush_yoga_flame_light' THEN 'yoga_flame_light'
        WHEN 'rush_yoga_flame_medium' THEN 'yoga_flame_medium'
        WHEN 'rush_yoga_flame_heavy' THEN 'yoga_flame_heavy'
        WHEN 'rush_yoga_flame_od' THEN 'yoga_flame_od'
        WHEN 'rush_yoga_blast_light' THEN 'yoga_blast_light'
        WHEN 'rush_yoga_blast_medium' THEN 'yoga_blast_medium'
        WHEN 'rush_yoga_blast_heavy' THEN 'yoga_blast_heavy'
        WHEN 'rush_yoga_blast_od' THEN 'yoga_blast_od'
        WHEN 'rush_yoga_float' THEN 'yoga_float'
        WHEN 'rush_yoga_float_forward' THEN 'yoga_float_forward'
        WHEN 'rush_yoga_teleport' THEN 'yoga_teleport'
        WHEN 'rush_p_yoga_teleport_backward' THEN 'p_yoga_teleport_backward'
        WHEN 'rush_k_yoga_teleport_forward' THEN 'k_yoga_teleport_forward'
        WHEN 'rush_k_yoga_teleport_backward' THEN 'k_yoga_teleport_backward'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_yoga_fire_light', 'rush_yoga_fire_medium', 'rush_yoga_fire_heavy', 'rush_yoga_fire_od', 'rush_yoga_fire_holding_light', 'rush_yoga_fire_holding_medium', 'rush_yoga_fire_holding_heavy', 'rush_yoga_arch_light', 'rush_yoga_arch_medium', 'rush_yoga_arch_heavy', 'rush_yoga_arch_od', 'rush_yoga_flame_light', 'rush_yoga_flame_medium', 'rush_yoga_flame_heavy', 'rush_yoga_flame_od', 'rush_yoga_blast_light', 'rush_yoga_blast_medium', 'rush_yoga_blast_heavy', 'rush_yoga_blast_od', 'rush_yoga_float', 'rush_yoga_float_forward', 'rush_yoga_teleport', 'rush_p_yoga_teleport_backward', 'rush_k_yoga_teleport_forward', 'rush_k_yoga_teleport_backward');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_yoga_fire_light' AS code, '弱ヨガファイア(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_yoga_fire_medium', '中ヨガファイア(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_fire_heavy', '強ヨガファイア(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_fire_od', 'ODヨガファイア(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_fire_holding_light', '弱ヨガファイア（ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_fire_holding_medium', '中ヨガファイア（ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_fire_holding_heavy', '強ヨガファイア（ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_arch_light', '弱ヨガアーチ(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_arch_medium', '中ヨガアーチ(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_arch_heavy', '強ヨガアーチ(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_arch_od', 'ODヨガアーチ(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_flame_light', '弱ヨガフレイム(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_flame_medium', '中ヨガフレイム(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_flame_heavy', '強ヨガフレイム(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_flame_od', 'ODヨガフレイム(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_blast_light', '弱ヨガブラスト(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_blast_medium', '中ヨガブラスト(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_blast_heavy', '強ヨガブラスト(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_blast_od', 'ODヨガブラスト(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_float', 'ヨガフロート(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_float_forward', 'ヨガフロート（前方）(ラッシュ)'
  UNION ALL SELECT 'rush_yoga_teleport', 'Pヨガテレポート（前方）(ラッシュ)'
  UNION ALL SELECT 'rush_p_yoga_teleport_backward', 'Pヨガテレポート（後方）(ラッシュ)'
  UNION ALL SELECT 'rush_k_yoga_teleport_forward', 'Kヨガテレポート（前方）(ラッシュ)'
  UNION ALL SELECT 'rush_k_yoga_teleport_backward', 'Kヨガテレポート（後方）(ラッシュ)'
) AS v
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== e_honda (24 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_hundred_hand_slap_light' AS code, 'rush_variant' AS category, 800 AS damage, 23 AS startup, 20 AS active, 56 AS total, 2 AS on_hit, -4 AS on_block, 14 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_hundred_hand_slap_medium', 'rush_variant', 1000, 27, 32, 75, 2, -8, 17, 0, NULL
  UNION ALL SELECT 'rush_hundred_hand_slap_heavy', 'rush_variant', 1200, 30, 44, 90, 2, -8, 17, 0, NULL
  UNION ALL SELECT 'rush_hundred_hand_slap_od', 'rush_variant', 800, 30, 43, 84, 4, -3, 12, 0, NULL
  UNION ALL SELECT 'rush_sumo_spirit_light_hundred_hand_slap', 'rush_variant', 850, 23, 20, 56, 4, 0, 14, 0, NULL
  UNION ALL SELECT 'rush_sumo_spirit_medium_hundred_hand_slap', 'rush_variant', 1050, 27, 32, 75, 4, -4, 17, 0, NULL
  UNION ALL SELECT 'rush_sumo_spirit_heavy_hundred_hand_slap', 'rush_variant', 1250, 30, 44, 90, 4, -4, 17, 0, NULL
  UNION ALL SELECT 'rush_sumo_spirit_od_hundred_hand_slap', 'rush_variant', 850, 30, 43, 84, 6, 1, 12, 0, NULL
  UNION ALL SELECT 'rush_sumo_headbutt_light', 'rush_variant', 1400, 21, 22, 62, NULL, -3, 20, 0, NULL
  UNION ALL SELECT 'rush_sumo_headbutt_medium', 'rush_variant', 1400, 21, 24, 64, NULL, -3, 20, 0, NULL
  UNION ALL SELECT 'rush_sumo_headbutt_heavy', 'rush_variant', 1500, 25, 28, 72, NULL, -3, 20, 0, NULL
  UNION ALL SELECT 'rush_sumo_headbutt_od', 'rush_variant', 1600, 20, 26, 65, NULL, -20, 20, 0, NULL
  UNION ALL SELECT 'rush_sumo_smash_light', 'rush_variant', 1400, 22, 38, 76, NULL, 1, 17, 0, NULL
  UNION ALL SELECT 'rush_sumo_smash_medium', 'rush_variant', 1400, 22, 35, 73, NULL, 1, 17, 0, NULL
  UNION ALL SELECT 'rush_sumo_smash_heavy', 'rush_variant', 1400, 22, 32, 70, NULL, 1, 17, 0, NULL
  UNION ALL SELECT 'rush_sumo_smash_od', 'rush_variant', 1400, 17, 34, 67, NULL, 2, 17, 0, NULL
  UNION ALL SELECT 'rush_oicho_throw_light', 'rush_variant', 2000, 17, 4, 72, NULL, NULL, 52, 0, NULL
  UNION ALL SELECT 'rush_oicho_throw_medium', 'rush_variant', 2200, 17, 4, 72, NULL, NULL, 52, 0, NULL
  UNION ALL SELECT 'rush_oicho_throw_heavy', 'rush_variant', 2400, 17, 4, 72, NULL, NULL, 52, 0, NULL
  UNION ALL SELECT 'rush_oicho_throw_od', 'rush_variant', 2800, 17, 4, 72, NULL, NULL, 52, 0, NULL
  UNION ALL SELECT 'rush_sumo_dash_od', 'rush_variant', 0, 12, 34, 45, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_sumo_dash', 'rush_variant', 0, 12, 44, 55, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_neko_damashi', 'rush_variant', 600, 22, 5, 40, 3, -3, 14, 0, NULL
  UNION ALL SELECT 'rush_sumo_spirit', 'rush_variant', 0, 12, 52, 63, NULL, NULL, 0, 0, NULL
) AS v
WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_hundred_hand_slap_light' THEN 'hundred_hand_slap_light'
        WHEN 'rush_hundred_hand_slap_medium' THEN 'hundred_hand_slap_medium'
        WHEN 'rush_hundred_hand_slap_heavy' THEN 'hundred_hand_slap_heavy'
        WHEN 'rush_hundred_hand_slap_od' THEN 'hundred_hand_slap_od'
        WHEN 'rush_sumo_spirit_light_hundred_hand_slap' THEN 'sumo_spirit_light_hundred_hand_slap'
        WHEN 'rush_sumo_spirit_medium_hundred_hand_slap' THEN 'sumo_spirit_medium_hundred_hand_slap'
        WHEN 'rush_sumo_spirit_heavy_hundred_hand_slap' THEN 'sumo_spirit_heavy_hundred_hand_slap'
        WHEN 'rush_sumo_spirit_od_hundred_hand_slap' THEN 'sumo_spirit_od_hundred_hand_slap'
        WHEN 'rush_sumo_headbutt_light' THEN 'sumo_headbutt_light'
        WHEN 'rush_sumo_headbutt_medium' THEN 'sumo_headbutt_medium'
        WHEN 'rush_sumo_headbutt_heavy' THEN 'sumo_headbutt_heavy'
        WHEN 'rush_sumo_headbutt_od' THEN 'sumo_headbutt_od'
        WHEN 'rush_sumo_smash_light' THEN 'sumo_smash_light'
        WHEN 'rush_sumo_smash_medium' THEN 'sumo_smash_medium'
        WHEN 'rush_sumo_smash_heavy' THEN 'sumo_smash_heavy'
        WHEN 'rush_sumo_smash_od' THEN 'sumo_smash_od'
        WHEN 'rush_oicho_throw_light' THEN 'oicho_throw_light'
        WHEN 'rush_oicho_throw_medium' THEN 'oicho_throw_medium'
        WHEN 'rush_oicho_throw_heavy' THEN 'oicho_throw_heavy'
        WHEN 'rush_oicho_throw_od' THEN 'oicho_throw_od'
        WHEN 'rush_sumo_dash_od' THEN 'sumo_dash_od'
        WHEN 'rush_sumo_dash' THEN 'sumo_dash'
        WHEN 'rush_neko_damashi' THEN 'neko_damashi'
        WHEN 'rush_sumo_spirit' THEN 'sumo_spirit'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_hundred_hand_slap_light', 'rush_hundred_hand_slap_medium', 'rush_hundred_hand_slap_heavy', 'rush_hundred_hand_slap_od', 'rush_sumo_spirit_light_hundred_hand_slap', 'rush_sumo_spirit_medium_hundred_hand_slap', 'rush_sumo_spirit_heavy_hundred_hand_slap', 'rush_sumo_spirit_od_hundred_hand_slap', 'rush_sumo_headbutt_light', 'rush_sumo_headbutt_medium', 'rush_sumo_headbutt_heavy', 'rush_sumo_headbutt_od', 'rush_sumo_smash_light', 'rush_sumo_smash_medium', 'rush_sumo_smash_heavy', 'rush_sumo_smash_od', 'rush_oicho_throw_light', 'rush_oicho_throw_medium', 'rush_oicho_throw_heavy', 'rush_oicho_throw_od', 'rush_sumo_dash_od', 'rush_sumo_dash', 'rush_neko_damashi', 'rush_sumo_spirit');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_hundred_hand_slap_light' AS code, '弱百裂張り手(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_hundred_hand_slap_medium', '中百裂張り手(ラッシュ)'
  UNION ALL SELECT 'rush_hundred_hand_slap_heavy', '強百裂張り手(ラッシュ)'
  UNION ALL SELECT 'rush_hundred_hand_slap_od', 'OD百裂張り手(ラッシュ)'
  UNION ALL SELECT 'rush_sumo_spirit_light_hundred_hand_slap', '[肩屋入り版]弱百裂張り手(ラッシュ)'
  UNION ALL SELECT 'rush_sumo_spirit_medium_hundred_hand_slap', '[肩屋入り版]中百裂張り手(ラッシュ)'
  UNION ALL SELECT 'rush_sumo_spirit_heavy_hundred_hand_slap', '[肩屋入り版]強百裂張り手(ラッシュ)'
  UNION ALL SELECT 'rush_sumo_spirit_od_hundred_hand_slap', '[肩屋入り版]OD百裂張り手(ラッシュ)'
  UNION ALL SELECT 'rush_sumo_headbutt_light', '弱スーパー頭突き(ラッシュ)'
  UNION ALL SELECT 'rush_sumo_headbutt_medium', '中スーパー頭突き(ラッシュ)'
  UNION ALL SELECT 'rush_sumo_headbutt_heavy', '強スーパー頭突き(ラッシュ)'
  UNION ALL SELECT 'rush_sumo_headbutt_od', 'ODスーパー頭突き(ラッシュ)'
  UNION ALL SELECT 'rush_sumo_smash_light', '弱スーパー百貫落とし(ラッシュ)'
  UNION ALL SELECT 'rush_sumo_smash_medium', '中スーパー百貫落とし(ラッシュ)'
  UNION ALL SELECT 'rush_sumo_smash_heavy', '強スーパー百貫落とし(ラッシュ)'
  UNION ALL SELECT 'rush_sumo_smash_od', 'ODスーパー百貫落とし(ラッシュ)'
  UNION ALL SELECT 'rush_oicho_throw_light', '弱大銀杏投げ(ラッシュ)'
  UNION ALL SELECT 'rush_oicho_throw_medium', '中大銀杏投げ(ラッシュ)'
  UNION ALL SELECT 'rush_oicho_throw_heavy', '強大銀杏投げ(ラッシュ)'
  UNION ALL SELECT 'rush_oicho_throw_od', 'OD大銀杏投げ(ラッシュ)'
  UNION ALL SELECT 'rush_sumo_dash_od', 'OD相撲ステップ(ラッシュ)'
  UNION ALL SELECT 'rush_sumo_dash', '相撲ステップ(ラッシュ)'
  UNION ALL SELECT 'rush_neko_damashi', '猫だまし(ラッシュ)'
  UNION ALL SELECT 'rush_sumo_spirit', '肩屋入り(ラッシュ)'
) AS v
WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== ed (19 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_psycho_spark_od' AS code, 'rush_variant' AS category, 400 AS damage, 25 AS startup, 12 AS active, 43 AS total, NULL AS on_hit, -2 AS on_block, 7 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_psycho_spark', 'rush_variant', 400, 25, 12, 44, 3, -5, 8, 0, NULL
  UNION ALL SELECT 'rush_psycho_uppercut_light', 'rush_variant', 900, 21, 8, 56, NULL, -13, 28, 0, NULL
  UNION ALL SELECT 'rush_psycho_uppercut_medium', 'rush_variant', 1000, 25, 6, 62, NULL, -20, 32, 0, NULL
  UNION ALL SELECT 'rush_psycho_uppercut_heavy', 'rush_variant', 1200, 27, 6, 65, NULL, -21, 33, 0, NULL
  UNION ALL SELECT 'rush_psycho_uppercut_od', 'rush_variant', 1600, 24, 6, 65, NULL, -28, 36, 0, NULL
  UNION ALL SELECT 'rush_psycho_blitz_light', 'rush_variant', 800, 22, 19, 54, 3, -5, 14, 0, NULL
  UNION ALL SELECT 'rush_psycho_blitz_medium', 'rush_variant', 900, 24, 24, 63, NULL, -12, 16, 0, NULL
  UNION ALL SELECT 'rush_psycho_blitz_heavy', 'rush_variant', 1100, 26, 23, 71, NULL, -12, 23, 0, NULL
  UNION ALL SELECT 'rush_psycho_blitz_od', 'rush_variant', 1400, 24, 32, 75, NULL, -4, 20, 0, NULL
  UNION ALL SELECT 'rush_psycho_flicker_light', 'rush_variant', 800, 27, 4, 56, 1, -6, 26, 0, NULL
  UNION ALL SELECT 'rush_psycho_flicker_medium', 'rush_variant', 900, 31, 4, 60, 3, -6, 26, 0, NULL
  UNION ALL SELECT 'rush_psycho_flicker_heavy', 'rush_variant', 800, 28, 8, 53, NULL, NULL, 18, 0, NULL
  UNION ALL SELECT 'rush_psycho_flicker_od', 'rush_variant', 800, 36, 4, 71, NULL, 4, 32, 0, NULL
  UNION ALL SELECT 'rush_psycho_flicker_holding_light', 'rush_variant', 1000, 42, 5, 70, NULL, 4, 24, 0, NULL
  UNION ALL SELECT 'rush_psycho_flicker_holding_medium', 'rush_variant', 1000, 46, 5, 74, NULL, 4, 24, 0, NULL
  UNION ALL SELECT 'rush_psycho_flicker_holding_heavy', 'rush_variant', 1000, 46, 10, 74, NULL, NULL, 19, 0, NULL
  UNION ALL SELECT 'rush_kill_rush_forward', 'rush_variant', 0, 12, 31, 42, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_kill_rush_backward', 'rush_variant', 0, 12, 31, 42, NULL, NULL, 0, 0, NULL
) AS v
WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_psycho_spark_od' THEN 'psycho_spark_od'
        WHEN 'rush_psycho_spark' THEN 'psycho_spark'
        WHEN 'rush_psycho_uppercut_light' THEN 'psycho_uppercut_light'
        WHEN 'rush_psycho_uppercut_medium' THEN 'psycho_uppercut_medium'
        WHEN 'rush_psycho_uppercut_heavy' THEN 'psycho_uppercut_heavy'
        WHEN 'rush_psycho_uppercut_od' THEN 'psycho_uppercut_od'
        WHEN 'rush_psycho_blitz_light' THEN 'psycho_blitz_light'
        WHEN 'rush_psycho_blitz_medium' THEN 'psycho_blitz_medium'
        WHEN 'rush_psycho_blitz_heavy' THEN 'psycho_blitz_heavy'
        WHEN 'rush_psycho_blitz_od' THEN 'psycho_blitz_od'
        WHEN 'rush_psycho_flicker_light' THEN 'psycho_flicker_light'
        WHEN 'rush_psycho_flicker_medium' THEN 'psycho_flicker_medium'
        WHEN 'rush_psycho_flicker_heavy' THEN 'psycho_flicker_heavy'
        WHEN 'rush_psycho_flicker_od' THEN 'psycho_flicker_od'
        WHEN 'rush_psycho_flicker_holding_light' THEN 'psycho_flicker_holding_light'
        WHEN 'rush_psycho_flicker_holding_medium' THEN 'psycho_flicker_holding_medium'
        WHEN 'rush_psycho_flicker_holding_heavy' THEN 'psycho_flicker_holding_heavy'
        WHEN 'rush_kill_rush_forward' THEN 'kill_rush_forward'
        WHEN 'rush_kill_rush_backward' THEN 'kill_rush_backward'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_psycho_spark_od', 'rush_psycho_spark', 'rush_psycho_uppercut_light', 'rush_psycho_uppercut_medium', 'rush_psycho_uppercut_heavy', 'rush_psycho_uppercut_od', 'rush_psycho_blitz_light', 'rush_psycho_blitz_medium', 'rush_psycho_blitz_heavy', 'rush_psycho_blitz_od', 'rush_psycho_flicker_light', 'rush_psycho_flicker_medium', 'rush_psycho_flicker_heavy', 'rush_psycho_flicker_od', 'rush_psycho_flicker_holding_light', 'rush_psycho_flicker_holding_medium', 'rush_psycho_flicker_holding_heavy', 'rush_kill_rush_forward', 'rush_kill_rush_backward');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_psycho_spark_od' AS code, 'ODサイコスパーク(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_psycho_spark', 'サイコスパーク(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_uppercut_light', '弱サイコアッパー(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_uppercut_medium', '中サイコアッパー(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_uppercut_heavy', '強サイコアッパー(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_uppercut_od', 'ODサイコアッパー(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_blitz_light', '弱サイコブリッツ(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_blitz_medium', '中サイコブリッツ(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_blitz_heavy', '強サイコブリッツ(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_blitz_od', 'ODサイコブリッツ(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_flicker_light', '弱サイコフリッカー(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_flicker_medium', '中サイコフリッカー(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_flicker_heavy', '強サイコフリッカー(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_flicker_od', 'ODサイコフリッカー(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_flicker_holding_light', '【ホールド】弱サイコフリッカー(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_flicker_holding_medium', '【ホールド】中サイコフリッカー(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_flicker_holding_heavy', '【ホールド】強サイコフリッカー(ラッシュ)'
  UNION ALL SELECT 'rush_kill_rush_forward', 'キルステップ(前方)(ラッシュ)'
  UNION ALL SELECT 'rush_kill_rush_backward', 'キルステップ(後方)(ラッシュ)'
) AS v
WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== elena (20 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_rhino_horn_light' AS code, 'rush_variant' AS category, 1100 AS damage, 24 AS startup, 21 AS active, 63 AS total, NULL AS on_hit, -9 AS on_block, 19 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_rhino_horn_medium', 'rush_variant', 1200, 28, 22, 69, NULL, -9, 20, 0, NULL
  UNION ALL SELECT 'rush_rhino_horn_heavy', 'rush_variant', 1300, 32, 22, 73, NULL, -9, 20, 0, NULL
  UNION ALL SELECT 'rush_rhino_horn_od', 'rush_variant', 1200, 22, 25, 65, NULL, -9, 19, 0, NULL
  UNION ALL SELECT 'rush_scratch_wheel_light', 'rush_variant', 1000, 16, 5, 59, NULL, -24, 39, 0, NULL
  UNION ALL SELECT 'rush_scratch_wheel_medium', 'rush_variant', 1200, 17, 6, 66, NULL, -30, 44, 0, NULL
  UNION ALL SELECT 'rush_scratch_wheel_heavy', 'rush_variant', 1400, 18, 6, 71, NULL, -33, 48, 0, NULL
  UNION ALL SELECT 'rush_scratch_wheel_od', 'rush_variant', 1600, 17, 23, 83, NULL, -46, 44, 0, NULL
  UNION ALL SELECT 'rush_lynx_song_light', 'rush_variant', 0, 22, 11, 39, NULL, NULL, 7, 0, NULL
  UNION ALL SELECT 'rush_lynx_song_medium', 'rush_variant', 0, 22, 12, 47, NULL, NULL, 14, 0, NULL
  UNION ALL SELECT 'rush_lynx_song_heavy', 'rush_variant', 0, 22, 14, 49, NULL, NULL, 14, 0, NULL
  UNION ALL SELECT 'rush_lynx_song_od', 'rush_variant', 0, 19, 19, 40, NULL, NULL, 3, 0, NULL
  UNION ALL SELECT 'rush_moon_glider_1hit_light', 'rush_variant', 800, 31, 3, 53, 1, -3, 20, 0, NULL
  UNION ALL SELECT 'rush_moon_glider_1hit_medium', 'rush_variant', 800, 35, 3, 56, 2, -2, 19, 0, NULL
  UNION ALL SELECT 'rush_moon_glider_1hit_heavy', 'rush_variant', 800, 39, 3, 61, 2, -2, 20, 0, NULL
  UNION ALL SELECT 'rush_moon_glider_1hit_od', 'rush_variant', 800, 34, 3, 56, 1, -3, 20, 0, NULL
  UNION ALL SELECT 'rush_spinning_scythe_light', 'rush_variant', 900, 26, 53, 102, NULL, -12, 24, 0, NULL
  UNION ALL SELECT 'rush_spinning_scythe_medium', 'rush_variant', 1000, 31, 57, 114, NULL, -14, 27, 0, NULL
  UNION ALL SELECT 'rush_spinning_scythe_heavy', 'rush_variant', 1200, 35, 55, 112, NULL, -10, 23, 0, NULL
  UNION ALL SELECT 'rush_spinning_scythe_od', 'rush_variant', 1000, 29, 51, 101, NULL, -10, 22, 0, NULL
) AS v
WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_rhino_horn_light' THEN 'rhino_horn_light'
        WHEN 'rush_rhino_horn_medium' THEN 'rhino_horn_medium'
        WHEN 'rush_rhino_horn_heavy' THEN 'rhino_horn_heavy'
        WHEN 'rush_rhino_horn_od' THEN 'rhino_horn_od'
        WHEN 'rush_scratch_wheel_light' THEN 'scratch_wheel_light'
        WHEN 'rush_scratch_wheel_medium' THEN 'scratch_wheel_medium'
        WHEN 'rush_scratch_wheel_heavy' THEN 'scratch_wheel_heavy'
        WHEN 'rush_scratch_wheel_od' THEN 'scratch_wheel_od'
        WHEN 'rush_lynx_song_light' THEN 'lynx_song_light'
        WHEN 'rush_lynx_song_medium' THEN 'lynx_song_medium'
        WHEN 'rush_lynx_song_heavy' THEN 'lynx_song_heavy'
        WHEN 'rush_lynx_song_od' THEN 'lynx_song_od'
        WHEN 'rush_moon_glider_1hit_light' THEN 'moon_glider_1hit_light'
        WHEN 'rush_moon_glider_1hit_medium' THEN 'moon_glider_1hit_medium'
        WHEN 'rush_moon_glider_1hit_heavy' THEN 'moon_glider_1hit_heavy'
        WHEN 'rush_moon_glider_1hit_od' THEN 'moon_glider_1hit_od'
        WHEN 'rush_spinning_scythe_light' THEN 'spinning_scythe_light'
        WHEN 'rush_spinning_scythe_medium' THEN 'spinning_scythe_medium'
        WHEN 'rush_spinning_scythe_heavy' THEN 'spinning_scythe_heavy'
        WHEN 'rush_spinning_scythe_od' THEN 'spinning_scythe_od'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_rhino_horn_light', 'rush_rhino_horn_medium', 'rush_rhino_horn_heavy', 'rush_rhino_horn_od', 'rush_scratch_wheel_light', 'rush_scratch_wheel_medium', 'rush_scratch_wheel_heavy', 'rush_scratch_wheel_od', 'rush_lynx_song_light', 'rush_lynx_song_medium', 'rush_lynx_song_heavy', 'rush_lynx_song_od', 'rush_moon_glider_1hit_light', 'rush_moon_glider_1hit_medium', 'rush_moon_glider_1hit_heavy', 'rush_moon_glider_1hit_od', 'rush_spinning_scythe_light', 'rush_spinning_scythe_medium', 'rush_spinning_scythe_heavy', 'rush_spinning_scythe_od');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_rhino_horn_light' AS code, '弱ライノホーン(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_rhino_horn_medium', '中ライノホーン(ラッシュ)'
  UNION ALL SELECT 'rush_rhino_horn_heavy', '強ライノホーン(ラッシュ)'
  UNION ALL SELECT 'rush_rhino_horn_od', 'ODライノホーン(ラッシュ)'
  UNION ALL SELECT 'rush_scratch_wheel_light', '弱スクラッチホイール(ラッシュ)'
  UNION ALL SELECT 'rush_scratch_wheel_medium', '中スクラッチホイール(ラッシュ)'
  UNION ALL SELECT 'rush_scratch_wheel_heavy', '強スクラッチホイール(ラッシュ)'
  UNION ALL SELECT 'rush_scratch_wheel_od', 'ODスクラッチホイール(ラッシュ)'
  UNION ALL SELECT 'rush_lynx_song_light', '弱リンクシング(ラッシュ)'
  UNION ALL SELECT 'rush_lynx_song_medium', '中リンクシング(ラッシュ)'
  UNION ALL SELECT 'rush_lynx_song_heavy', '強リンクシング(ラッシュ)'
  UNION ALL SELECT 'rush_lynx_song_od', 'ODリンクシング(ラッシュ)'
  UNION ALL SELECT 'rush_moon_glider_1hit_light', '弱ムーングライド(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_moon_glider_1hit_medium', '中ムーングライド(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_moon_glider_1hit_heavy', '強ムーングライド(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_moon_glider_1hit_od', 'ODムーングライド(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_spinning_scythe_light', '弱スピンサイズ(ラッシュ)'
  UNION ALL SELECT 'rush_spinning_scythe_medium', '中スピンサイズ(ラッシュ)'
  UNION ALL SELECT 'rush_spinning_scythe_heavy', '強スピンサイズ(ラッシュ)'
  UNION ALL SELECT 'rush_spinning_scythe_od', 'ODスピンサイズ(ラッシュ)'
) AS v
WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== guile (13 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_sonic_boom_light' AS code, 'rush_variant' AS category, 550 AS damage, 21 AS startup, 31 AS active, 51 AS total, 3 AS on_hit, -3 AS on_block, 0 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_sonic_boom_medium', 'rush_variant', 550, 21, 31, 51, 3, -3, 0, 0, NULL
  UNION ALL SELECT 'rush_sonic_boom_heavy', 'rush_variant', 550, 21, 31, 51, 3, -3, 0, 0, NULL
  UNION ALL SELECT 'rush_sonic_boom_od', 'rush_variant', 1000, 21, 29, 49, NULL, 3, 0, 0, NULL
  UNION ALL SELECT 'rush_somersault_kick_light', 'rush_variant', 1000, 16, 6, 62, NULL, -30, 41, 0, NULL
  UNION ALL SELECT 'rush_somersault_kick_medium', 'rush_variant', 1100, 17, 6, 64, NULL, -31, 42, 0, NULL
  UNION ALL SELECT 'rush_somersault_kick_heavy', 'rush_variant', 1200, 18, 6, 66, NULL, -32, 43, 0, NULL
  UNION ALL SELECT 'rush_somersault_kick_od', 'rush_variant', 1600, 17, 6, 68, NULL, -33, 46, 0, NULL
  UNION ALL SELECT 'rush_sonic_blade_light', 'rush_variant', 400, 27, 27, 53, -3, -4, 0, 0, NULL
  UNION ALL SELECT 'rush_sonic_blade_medium', 'rush_variant', 400, 32, 30, 61, -6, -7, 0, 0, NULL
  UNION ALL SELECT 'rush_sonic_blade_heavy', 'rush_variant', 500, 42, 24, 65, 1, -1, 0, 0, NULL
  UNION ALL SELECT 'rush_sonic_blade_od', 'rush_variant', 300, 26, 25, 50, NULL, -4, 0, 0, NULL
  UNION ALL SELECT 'rush_sonic_break', 'rush_variant', 600, 22, 26, 47, NULL, -2, 0, 0, NULL
) AS v
WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_sonic_boom_light' THEN 'sonic_boom_light'
        WHEN 'rush_sonic_boom_medium' THEN 'sonic_boom_medium'
        WHEN 'rush_sonic_boom_heavy' THEN 'sonic_boom_heavy'
        WHEN 'rush_sonic_boom_od' THEN 'sonic_boom_od'
        WHEN 'rush_somersault_kick_light' THEN 'somersault_kick_light'
        WHEN 'rush_somersault_kick_medium' THEN 'somersault_kick_medium'
        WHEN 'rush_somersault_kick_heavy' THEN 'somersault_kick_heavy'
        WHEN 'rush_somersault_kick_od' THEN 'somersault_kick_od'
        WHEN 'rush_sonic_blade_light' THEN 'sonic_blade_light'
        WHEN 'rush_sonic_blade_medium' THEN 'sonic_blade_medium'
        WHEN 'rush_sonic_blade_heavy' THEN 'sonic_blade_heavy'
        WHEN 'rush_sonic_blade_od' THEN 'sonic_blade_od'
        WHEN 'rush_sonic_break' THEN 'sonic_break'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_sonic_boom_light', 'rush_sonic_boom_medium', 'rush_sonic_boom_heavy', 'rush_sonic_boom_od', 'rush_somersault_kick_light', 'rush_somersault_kick_medium', 'rush_somersault_kick_heavy', 'rush_somersault_kick_od', 'rush_sonic_blade_light', 'rush_sonic_blade_medium', 'rush_sonic_blade_heavy', 'rush_sonic_blade_od', 'rush_sonic_break');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_sonic_boom_light' AS code, '弱ソニックブーム(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_sonic_boom_medium', '中ソニックブーム(ラッシュ)'
  UNION ALL SELECT 'rush_sonic_boom_heavy', '強ソニックブーム(ラッシュ)'
  UNION ALL SELECT 'rush_sonic_boom_od', 'ODソニックブーム(ラッシュ)'
  UNION ALL SELECT 'rush_somersault_kick_light', '弱サマーソルトキック(ラッシュ)'
  UNION ALL SELECT 'rush_somersault_kick_medium', '中サマーソルトキック(ラッシュ)'
  UNION ALL SELECT 'rush_somersault_kick_heavy', '強サマーソルトキック(ラッシュ)'
  UNION ALL SELECT 'rush_somersault_kick_od', 'ODサマーソルトキック(ラッシュ)'
  UNION ALL SELECT 'rush_sonic_blade_light', '弱ソニックブレイド(ラッシュ)'
  UNION ALL SELECT 'rush_sonic_blade_medium', '中ソニックブレイド(ラッシュ)'
  UNION ALL SELECT 'rush_sonic_blade_heavy', '強ソニックブレイド(ラッシュ)'
  UNION ALL SELECT 'rush_sonic_blade_od', 'ODソニックブレイド(ラッシュ)'
  UNION ALL SELECT 'rush_sonic_break', 'ソニックブレイク(ラッシュ)'
) AS v
WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== ingrid (23 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_sun_shot_light' AS code, 'rush_variant' AS category, 700 AS damage, 28 AS startup, 33 AS active, 60 AS total, -2 AS on_hit, -6 AS on_block, 0 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_sun_shot_medium', 'rush_variant', 700, 28, 33, 60, -2, -6, 0, 0, NULL
  UNION ALL SELECT 'rush_sun_shot_heavy', 'rush_variant', 700, 26, 34, 59, -1, -5, 0, 0, NULL
  UNION ALL SELECT 'rush_sun_shot_holding_heavy', 'rush_variant', 700, 26, 32, 57, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_od_sun_shot_light', 'rush_variant', 1000, 28, 29, 56, NULL, 1, 0, 0, NULL
  UNION ALL SELECT 'rush_od_sun_shot_medium', 'rush_variant', 1000, 28, 29, 56, NULL, 1, 0, 0, NULL
  UNION ALL SELECT 'rush_od_sun_shot_heavy', 'rush_variant', 1000, 26, 30, 55, NULL, 2, 0, 0, NULL
  UNION ALL SELECT 'rush_sun_flare_light', 'rush_variant', 0, 12, 48, 59, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_sun_flare_lv1', 'rush_variant', 900, 32, 6, 58, NULL, -4, 21, 0, NULL
  UNION ALL SELECT 'rush_sun_flare_lv2', 'rush_variant', 1100, 29, 15, 57, NULL, 4, 14, 0, NULL
  UNION ALL SELECT 'rush_sun_flare_lv3', 'rush_variant', 1350, 29, 15, 57, NULL, 5, 14, 0, NULL
  UNION ALL SELECT 'rush_sun_flare_lv1_od', 'rush_variant', 1100, 29, 15, 57, NULL, 4, 14, 0, NULL
  UNION ALL SELECT 'rush_sun_flare_lv2_od', 'rush_variant', 1350, 29, 15, 57, NULL, 5, 14, 0, NULL
  UNION ALL SELECT 'rush_sun_flare_lv3_od', 'rush_variant', 1800, 29, 18, 57, NULL, 9, 11, 0, NULL
  UNION ALL SELECT 'rush_sun_rise_light', 'rush_variant', 1000, 19, 10, 62, NULL, -24, 34, 0, NULL
  UNION ALL SELECT 'rush_sun_rise_medium', 'rush_variant', 1200, 24, 32, 88, NULL, -23, 33, 0, NULL
  UNION ALL SELECT 'rush_sun_rise_heavy', 'rush_variant', 1300, 38, 27, 105, NULL, -25, 41, 0, NULL
  UNION ALL SELECT 'rush_sun_rise_od', 'rush_variant', 1600, 25, 22, 67, NULL, -3, 21, 0, NULL
  UNION ALL SELECT 'rush_sun_veil_od', 'rush_variant', 1200, 12, 20, 66, NULL, -3, 35, 0, NULL
  UNION ALL SELECT 'rush_sun_veil', 'rush_variant', 1000, 17, 15, 66, NULL, -3, 35, 0, NULL
  UNION ALL SELECT 'rush_vanishing_sun_backward', 'rush_variant', NULL, 24, 14, 59, NULL, NULL, 22, 0, NULL
  UNION ALL SELECT 'rush_vanishing_sun_upward', 'rush_variant', 1100, 54, 4, 70, NULL, 2, 13, 0, NULL
  UNION ALL SELECT 'rush_vanishing_sun_forward', 'rush_variant', 1000, 47, 4, 68, NULL, NULL, 18, 0, NULL
) AS v
WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_sun_shot_light' THEN 'sun_shot_light'
        WHEN 'rush_sun_shot_medium' THEN 'sun_shot_medium'
        WHEN 'rush_sun_shot_heavy' THEN 'sun_shot_heavy'
        WHEN 'rush_sun_shot_holding_heavy' THEN 'sun_shot_holding_heavy'
        WHEN 'rush_od_sun_shot_light' THEN 'od_sun_shot_light'
        WHEN 'rush_od_sun_shot_medium' THEN 'od_sun_shot_medium'
        WHEN 'rush_od_sun_shot_heavy' THEN 'od_sun_shot_heavy'
        WHEN 'rush_sun_flare_light' THEN 'sun_flare_light'
        WHEN 'rush_sun_flare_lv1' THEN 'sun_flare_lv1'
        WHEN 'rush_sun_flare_lv2' THEN 'sun_flare_lv2'
        WHEN 'rush_sun_flare_lv3' THEN 'sun_flare_lv3'
        WHEN 'rush_sun_flare_lv1_od' THEN 'sun_flare_lv1_od'
        WHEN 'rush_sun_flare_lv2_od' THEN 'sun_flare_lv2_od'
        WHEN 'rush_sun_flare_lv3_od' THEN 'sun_flare_lv3_od'
        WHEN 'rush_sun_rise_light' THEN 'sun_rise_light'
        WHEN 'rush_sun_rise_medium' THEN 'sun_rise_medium'
        WHEN 'rush_sun_rise_heavy' THEN 'sun_rise_heavy'
        WHEN 'rush_sun_rise_od' THEN 'sun_rise_od'
        WHEN 'rush_sun_veil_od' THEN 'sun_veil_od'
        WHEN 'rush_sun_veil' THEN 'sun_veil'
        WHEN 'rush_vanishing_sun_backward' THEN 'vanishing_sun_backward'
        WHEN 'rush_vanishing_sun_upward' THEN 'vanishing_sun_upward'
        WHEN 'rush_vanishing_sun_forward' THEN 'vanishing_sun_forward'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_sun_shot_light', 'rush_sun_shot_medium', 'rush_sun_shot_heavy', 'rush_sun_shot_holding_heavy', 'rush_od_sun_shot_light', 'rush_od_sun_shot_medium', 'rush_od_sun_shot_heavy', 'rush_sun_flare_light', 'rush_sun_flare_lv1', 'rush_sun_flare_lv2', 'rush_sun_flare_lv3', 'rush_sun_flare_lv1_od', 'rush_sun_flare_lv2_od', 'rush_sun_flare_lv3_od', 'rush_sun_rise_light', 'rush_sun_rise_medium', 'rush_sun_rise_heavy', 'rush_sun_rise_od', 'rush_sun_veil_od', 'rush_sun_veil', 'rush_vanishing_sun_backward', 'rush_vanishing_sun_upward', 'rush_vanishing_sun_forward');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_sun_shot_light' AS code, '弱サンシュート(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_sun_shot_medium', '中サンシュート(ラッシュ)'
  UNION ALL SELECT 'rush_sun_shot_heavy', '強サンシュート(ラッシュ)'
  UNION ALL SELECT 'rush_sun_shot_holding_heavy', '強サンシュート(ホールド)(ラッシュ)'
  UNION ALL SELECT 'rush_od_sun_shot_light', '弱ODサンシュート(ラッシュ)'
  UNION ALL SELECT 'rush_od_sun_shot_medium', '中ODサンシュート(ラッシュ)'
  UNION ALL SELECT 'rush_od_sun_shot_heavy', '強ODサンシュート(ラッシュ)'
  UNION ALL SELECT 'rush_sun_flare_light', '弱サンフレア(ラッシュ)'
  UNION ALL SELECT 'rush_sun_flare_lv1', 'サンフレア(Lv1)(ラッシュ)'
  UNION ALL SELECT 'rush_sun_flare_lv2', 'サンフレア(Lv2)(ラッシュ)'
  UNION ALL SELECT 'rush_sun_flare_lv3', 'サンフレア(Lv3)(ラッシュ)'
  UNION ALL SELECT 'rush_sun_flare_lv1_od', 'ODサンフレア(Lv1)(ラッシュ)'
  UNION ALL SELECT 'rush_sun_flare_lv2_od', 'ODサンフレア(Lv2)(ラッシュ)'
  UNION ALL SELECT 'rush_sun_flare_lv3_od', 'ODサンフレア(Lv3)(ラッシュ)'
  UNION ALL SELECT 'rush_sun_rise_light', '弱サンライズ(ラッシュ)'
  UNION ALL SELECT 'rush_sun_rise_medium', '中サンライズ(ラッシュ)'
  UNION ALL SELECT 'rush_sun_rise_heavy', '強サンライズ(ラッシュ)'
  UNION ALL SELECT 'rush_sun_rise_od', 'ODサンライズ(ラッシュ)'
  UNION ALL SELECT 'rush_sun_veil_od', 'ODサンヴェール(ラッシュ)'
  UNION ALL SELECT 'rush_sun_veil', 'サンヴェール(ラッシュ)'
  UNION ALL SELECT 'rush_vanishing_sun_backward', 'サンバニッシュ（後方）(ラッシュ)'
  UNION ALL SELECT 'rush_vanishing_sun_upward', 'サンバニッシュ（上）(ラッシュ)'
  UNION ALL SELECT 'rush_vanishing_sun_forward', 'サンバニッシュ（前方）(ラッシュ)'
) AS v
WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== jamie (19 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_the_devil_inside' AS code, 'rush_variant' AS category, 0 AS damage, 12 AS startup, 50 AS active, 61 AS total, NULL AS on_hit, NULL AS on_block, 0 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_light', 'rush_variant', 350, 24, 2, 49, -1, -6, 24, 0, NULL
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_medium', 'rush_variant', 400, 27, 2, 52, -1, -6, 24, 0, NULL
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_heavy', 'rush_variant', 450, 30, 2, 55, -1, -6, 24, 0, NULL
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_od', 'rush_variant', 450, 24, 2, 49, 1, -3, 24, 0, NULL
  UNION ALL SELECT 'rush_swagger_step_light', 'rush_variant', 900, 28, 9, 53, NULL, -6, 17, 0, NULL
  UNION ALL SELECT 'rush_swagger_step_medium', 'rush_variant', 1000, 31, 9, 56, NULL, -6, 17, 0, NULL
  UNION ALL SELECT 'rush_swagger_step_heavy', 'rush_variant', 1200, 36, 9, 60, NULL, -3, 16, 0, NULL
  UNION ALL SELECT 'rush_swagger_step_od', 'rush_variant', 1100, 31, 9, 54, NULL, -1, 15, 0, NULL
  UNION ALL SELECT 'rush_arrow_kick_light', 'rush_variant', 1000, 16, 10, 77, NULL, -45, 52, 0, NULL
  UNION ALL SELECT 'rush_arrow_kick_medium', 'rush_variant', 1200, 19, 9, 78, NULL, -43, 51, 0, NULL
  UNION ALL SELECT 'rush_arrow_kick_heavy', 'rush_variant', 1400, 21, 9, 80, NULL, -43, 51, 0, NULL
  UNION ALL SELECT 'rush_arrow_kick_od', 'rush_variant', 1500, 17, 9, 76, NULL, -43, 51, 0, NULL
  UNION ALL SELECT 'rush_bakkai_light', 'rush_variant', 1400, 29, 26, 78, NULL, -12, 24, 0, NULL
  UNION ALL SELECT 'rush_bakkai_medium', 'rush_variant', 1600, 33, 38, 101, NULL, -16, 31, 0, NULL
  UNION ALL SELECT 'rush_bakkai_heavy', 'rush_variant', 1800, 36, 68, 135, NULL, -17, 32, 0, NULL
  UNION ALL SELECT 'rush_bakkai_od', 'rush_variant', 2000, 29, 83, 170, NULL, -43, 59, 0, NULL
  UNION ALL SELECT 'rush_tenshin_od', 'rush_variant', 682, 19, 2, 72, NULL, NULL, 52, 0, NULL
  UNION ALL SELECT 'rush_tenshin', 'rush_variant', 0, 19, 2, 72, 8, NULL, 52, 0, NULL
) AS v
WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_the_devil_inside' THEN 'the_devil_inside'
        WHEN 'rush_freeflow_strikes_1hit_light' THEN 'freeflow_strikes_1hit_light'
        WHEN 'rush_freeflow_strikes_1hit_medium' THEN 'freeflow_strikes_1hit_medium'
        WHEN 'rush_freeflow_strikes_1hit_heavy' THEN 'freeflow_strikes_1hit_heavy'
        WHEN 'rush_freeflow_strikes_1hit_od' THEN 'freeflow_strikes_1hit_od'
        WHEN 'rush_swagger_step_light' THEN 'swagger_step_light'
        WHEN 'rush_swagger_step_medium' THEN 'swagger_step_medium'
        WHEN 'rush_swagger_step_heavy' THEN 'swagger_step_heavy'
        WHEN 'rush_swagger_step_od' THEN 'swagger_step_od'
        WHEN 'rush_arrow_kick_light' THEN 'arrow_kick_light'
        WHEN 'rush_arrow_kick_medium' THEN 'arrow_kick_medium'
        WHEN 'rush_arrow_kick_heavy' THEN 'arrow_kick_heavy'
        WHEN 'rush_arrow_kick_od' THEN 'arrow_kick_od'
        WHEN 'rush_bakkai_light' THEN 'bakkai_light'
        WHEN 'rush_bakkai_medium' THEN 'bakkai_medium'
        WHEN 'rush_bakkai_heavy' THEN 'bakkai_heavy'
        WHEN 'rush_bakkai_od' THEN 'bakkai_od'
        WHEN 'rush_tenshin_od' THEN 'tenshin_od'
        WHEN 'rush_tenshin' THEN 'tenshin'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_the_devil_inside', 'rush_freeflow_strikes_1hit_light', 'rush_freeflow_strikes_1hit_medium', 'rush_freeflow_strikes_1hit_heavy', 'rush_freeflow_strikes_1hit_od', 'rush_swagger_step_light', 'rush_swagger_step_medium', 'rush_swagger_step_heavy', 'rush_swagger_step_od', 'rush_arrow_kick_light', 'rush_arrow_kick_medium', 'rush_arrow_kick_heavy', 'rush_arrow_kick_od', 'rush_bakkai_light', 'rush_bakkai_medium', 'rush_bakkai_heavy', 'rush_bakkai_od', 'rush_tenshin_od', 'rush_tenshin');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_the_devil_inside' AS code, '魔身（酔い+1）(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_light', '弱流酔拳(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_medium', '中流酔拳(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_heavy', '強流酔拳(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_od', 'OD流酔拳(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_swagger_step_light', '弱酔疾歩(ラッシュ)'
  UNION ALL SELECT 'rush_swagger_step_medium', '中酔疾歩(ラッシュ)'
  UNION ALL SELECT 'rush_swagger_step_heavy', '強酔疾歩(ラッシュ)'
  UNION ALL SELECT 'rush_swagger_step_od', 'OD酔疾歩(ラッシュ)'
  UNION ALL SELECT 'rush_arrow_kick_light', '弱張弓腿(ラッシュ)'
  UNION ALL SELECT 'rush_arrow_kick_medium', '中張弓腿(ラッシュ)'
  UNION ALL SELECT 'rush_arrow_kick_heavy', '強張弓腿(ラッシュ)'
  UNION ALL SELECT 'rush_arrow_kick_od', 'OD張弓腿(ラッシュ)'
  UNION ALL SELECT 'rush_bakkai_light', '弱爆廻(ラッシュ)'
  UNION ALL SELECT 'rush_bakkai_medium', '中爆廻(ラッシュ)'
  UNION ALL SELECT 'rush_bakkai_heavy', '強爆廻(ラッシュ)'
  UNION ALL SELECT 'rush_bakkai_od', 'OD爆廻(ラッシュ)'
  UNION ALL SELECT 'rush_tenshin_od', 'OD点辰(ラッシュ)'
  UNION ALL SELECT 'rush_tenshin', '点辰(ラッシュ)'
) AS v
WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== jp (24 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_triglav_light' AS code, 'rush_variant' AS category, 800 AS damage, 33 AS startup, 10 AS active, 66 AS total, NULL AS on_hit, -2 AS on_block, 24 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_triglav_medium', 'rush_variant', 800, 33, 10, 66, NULL, -2, 24, 0, NULL
  UNION ALL SELECT 'rush_triglav_heavy', 'rush_variant', 800, 33, 10, 66, NULL, -2, 24, 0, NULL
  UNION ALL SELECT 'rush_triglav_od', 'rush_variant', 1000, 31, 20, 64, NULL, 3, 14, 0, NULL
  UNION ALL SELECT 'rush_stribog_light', 'rush_variant', 1000, 27, 6, 60, NULL, -10, 28, 0, NULL
  UNION ALL SELECT 'rush_stribog_medium', 'rush_variant', 1200, 31, 7, 64, NULL, -8, 27, 0, NULL
  UNION ALL SELECT 'rush_stribog_heavy', 'rush_variant', 800, 39, 15, 72, NULL, 4, 19, 0, NULL
  UNION ALL SELECT 'rush_stribog_od', 'rush_variant', 1000, 30, 12, 63, NULL, 2, 22, 0, NULL
  UNION ALL SELECT 'rush_departure_light', 'rush_variant', 0, 12, 50, 61, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_departure_medium', 'rush_variant', 0, 12, 50, 61, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_departure_heavy', 'rush_variant', 0, 12, 50, 61, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_departure_od', 'rush_variant', 0, 12, 40, 51, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_departure_window_double_warp_od', 'rush_variant', 0, 60, 20, 98, NULL, NULL, 19, 0, NULL
  UNION ALL SELECT 'rush_departure_window', 'rush_variant', 0, 17, 20, 55, NULL, NULL, 19, 0, NULL
  UNION ALL SELECT 'rush_departure_shadow_od', 'rush_variant', 1000, 31, 21, 51, NULL, 40, 0, 0, NULL
  UNION ALL SELECT 'rush_departure_shadow', 'rush_variant', 800, 31, 21, 51, NULL, 10, 0, 0, NULL
  UNION ALL SELECT 'rush_amnesia_od', 'rush_variant', 1200, 12, 20, 66, NULL, NULL, 35, 0, NULL
  UNION ALL SELECT 'rush_amnesia', 'rush_variant', 800, 14, 18, 66, NULL, NULL, 35, 0, NULL
  UNION ALL SELECT 'rush_torbalan_light', 'rush_variant', 800, 33, 6, 61, NULL, -6, 23, 0, NULL
  UNION ALL SELECT 'rush_torbalan_medium', 'rush_variant', 1000, 37, 6, 61, 6, -8, 19, 0, NULL
  UNION ALL SELECT 'rush_torbalan_heavy', 'rush_variant', 1000, 37, 6, 61, 6, -8, 19, 0, NULL
  UNION ALL SELECT 'rush_torbalan_od', 'rush_variant', 800, 33, 27, 61, NULL, 25, 2, 0, NULL
  UNION ALL SELECT 'rush_embrace_od', 'rush_variant', 2600, 37, 3, 83, NULL, NULL, 44, 0, NULL
  UNION ALL SELECT 'rush_embrace', 'rush_variant', 1800, 37, 3, 83, NULL, NULL, 44, 0, NULL
) AS v
WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_triglav_light' THEN 'triglav_light'
        WHEN 'rush_triglav_medium' THEN 'triglav_medium'
        WHEN 'rush_triglav_heavy' THEN 'triglav_heavy'
        WHEN 'rush_triglav_od' THEN 'triglav_od'
        WHEN 'rush_stribog_light' THEN 'stribog_light'
        WHEN 'rush_stribog_medium' THEN 'stribog_medium'
        WHEN 'rush_stribog_heavy' THEN 'stribog_heavy'
        WHEN 'rush_stribog_od' THEN 'stribog_od'
        WHEN 'rush_departure_light' THEN 'departure_light'
        WHEN 'rush_departure_medium' THEN 'departure_medium'
        WHEN 'rush_departure_heavy' THEN 'departure_heavy'
        WHEN 'rush_departure_od' THEN 'departure_od'
        WHEN 'rush_departure_window_double_warp_od' THEN 'departure_window_double_warp_od'
        WHEN 'rush_departure_window' THEN 'departure_window'
        WHEN 'rush_departure_shadow_od' THEN 'departure_shadow_od'
        WHEN 'rush_departure_shadow' THEN 'departure_shadow'
        WHEN 'rush_amnesia_od' THEN 'amnesia_od'
        WHEN 'rush_amnesia' THEN 'amnesia'
        WHEN 'rush_torbalan_light' THEN 'torbalan_light'
        WHEN 'rush_torbalan_medium' THEN 'torbalan_medium'
        WHEN 'rush_torbalan_heavy' THEN 'torbalan_heavy'
        WHEN 'rush_torbalan_od' THEN 'torbalan_od'
        WHEN 'rush_embrace_od' THEN 'embrace_od'
        WHEN 'rush_embrace' THEN 'embrace'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_triglav_light', 'rush_triglav_medium', 'rush_triglav_heavy', 'rush_triglav_od', 'rush_stribog_light', 'rush_stribog_medium', 'rush_stribog_heavy', 'rush_stribog_od', 'rush_departure_light', 'rush_departure_medium', 'rush_departure_heavy', 'rush_departure_od', 'rush_departure_window_double_warp_od', 'rush_departure_window', 'rush_departure_shadow_od', 'rush_departure_shadow', 'rush_amnesia_od', 'rush_amnesia', 'rush_torbalan_light', 'rush_torbalan_medium', 'rush_torbalan_heavy', 'rush_torbalan_od', 'rush_embrace_od', 'rush_embrace');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_triglav_light' AS code, '弱トリグラフ(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_triglav_medium', '中トリグラフ(ラッシュ)'
  UNION ALL SELECT 'rush_triglav_heavy', '強トリグラフ(ラッシュ)'
  UNION ALL SELECT 'rush_triglav_od', 'ODトリグラフ(ラッシュ)'
  UNION ALL SELECT 'rush_stribog_light', '弱ストリボーグ(ラッシュ)'
  UNION ALL SELECT 'rush_stribog_medium', '中ストリボーグ(ラッシュ)'
  UNION ALL SELECT 'rush_stribog_heavy', '強ストリボーグ(ラッシュ)'
  UNION ALL SELECT 'rush_stribog_od', 'ODストリボーグ(ラッシュ)'
  UNION ALL SELECT 'rush_departure_light', '弱ヴィーハト(ラッシュ)'
  UNION ALL SELECT 'rush_departure_medium', '中ヴィーハト(ラッシュ)'
  UNION ALL SELECT 'rush_departure_heavy', '強ヴィーハト(ラッシュ)'
  UNION ALL SELECT 'rush_departure_od', 'ODヴィーハト(ラッシュ)'
  UNION ALL SELECT 'rush_departure_window_double_warp_od', 'ODヴィーハト・アクノ(二連続ワープ)(ラッシュ)'
  UNION ALL SELECT 'rush_departure_window', 'ヴィーハト・アクノ(ラッシュ)'
  UNION ALL SELECT 'rush_departure_shadow_od', 'ODヴィーハト・チェーニ(ラッシュ)'
  UNION ALL SELECT 'rush_departure_shadow', 'ヴィーハト・チェーニ(ラッシュ)'
  UNION ALL SELECT 'rush_amnesia_od', 'ODアムネジア(ラッシュ)'
  UNION ALL SELECT 'rush_amnesia', 'アムネジア(ラッシュ)'
  UNION ALL SELECT 'rush_torbalan_light', '弱トルバラン(ラッシュ)'
  UNION ALL SELECT 'rush_torbalan_medium', '中トルバラン(ラッシュ)'
  UNION ALL SELECT 'rush_torbalan_heavy', '強トルバラン(ラッシュ)'
  UNION ALL SELECT 'rush_torbalan_od', 'ODトルバラン(ラッシュ)'
  UNION ALL SELECT 'rush_embrace_od', 'ODアブニマーチ(ラッシュ)'
  UNION ALL SELECT 'rush_embrace', 'アブニマーチ(ラッシュ)'
) AS v
WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== juri (17 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_fuhajin_light' AS code, 'rush_variant' AS category, 600 AS damage, 21 AS startup, 4 AS active, 45 AS total, NULL AS on_hit, -4 AS on_block, 21 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_fuhajin_medium', 'rush_variant', 600, 24, 4, 48, NULL, -6, 21, 0, NULL
  UNION ALL SELECT 'rush_fuhajin_heavy', 'rush_variant', 500, 36, 5, 59, NULL, -8, 19, 0, NULL
  UNION ALL SELECT 'rush_fuhajin_od', 'rush_variant', 600, 23, 6, 49, NULL, -12, 21, 0, NULL
  UNION ALL SELECT 'rush_saihasho_od', 'rush_variant', 800, 22, 28, 49, NULL, -2, 0, 0, NULL
  UNION ALL SELECT 'rush_saihasho', 'rush_variant', 400, 27, 10, 56, -2, -8, 20, 0, NULL
  UNION ALL SELECT 'rush_fuha_saihasho', 'rush_variant', 600, 27, 30, 56, 1, -3, 0, 0, NULL
  UNION ALL SELECT 'rush_ankensatsu_od', 'rush_variant', 800, 35, 4, 57, 9, -8, 19, 0, NULL
  UNION ALL SELECT 'rush_ankensatsu', 'rush_variant', 600, 35, 4, 57, 5, -8, 19, 0, NULL
  UNION ALL SELECT 'rush_fuha_ankensatsu', 'rush_variant', 600, 35, 4, 57, 8, -8, 19, 0, NULL
  UNION ALL SELECT 'rush_go_ohsatsu_od', 'rush_variant', 1200, 29, 52, 108, NULL, -16, 28, 0, NULL
  UNION ALL SELECT 'rush_go_ohsatsu', 'rush_variant', 1000, 29, 4, 59, NULL, -11, 27, 0, NULL
  UNION ALL SELECT 'rush_fuha_go_ohsatsu', 'rush_variant', 1200, 29, 19, 74, NULL, -12, 27, 0, NULL
  UNION ALL SELECT 'rush_tensenrin_light', 'rush_variant', 800, 22, 7, 50, NULL, -8, 22, 0, NULL
  UNION ALL SELECT 'rush_tensenrin_medium', 'rush_variant', 1200, 16, 20, 73, NULL, -37, 38, 0, NULL
  UNION ALL SELECT 'rush_tensenrin_heavy', 'rush_variant', 1200, 16, 20, 73, NULL, -37, 38, 0, NULL
  UNION ALL SELECT 'rush_tensenrin_od', 'rush_variant', 1600, 17, 19, 86, NULL, -48, 51, 0, NULL
) AS v
WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_fuhajin_light' THEN 'fuhajin_light'
        WHEN 'rush_fuhajin_medium' THEN 'fuhajin_medium'
        WHEN 'rush_fuhajin_heavy' THEN 'fuhajin_heavy'
        WHEN 'rush_fuhajin_od' THEN 'fuhajin_od'
        WHEN 'rush_saihasho_od' THEN 'saihasho_od'
        WHEN 'rush_saihasho' THEN 'saihasho'
        WHEN 'rush_fuha_saihasho' THEN 'fuha_saihasho'
        WHEN 'rush_ankensatsu_od' THEN 'ankensatsu_od'
        WHEN 'rush_ankensatsu' THEN 'ankensatsu'
        WHEN 'rush_fuha_ankensatsu' THEN 'fuha_ankensatsu'
        WHEN 'rush_go_ohsatsu_od' THEN 'go_ohsatsu_od'
        WHEN 'rush_go_ohsatsu' THEN 'go_ohsatsu'
        WHEN 'rush_fuha_go_ohsatsu' THEN 'fuha_go_ohsatsu'
        WHEN 'rush_tensenrin_light' THEN 'tensenrin_light'
        WHEN 'rush_tensenrin_medium' THEN 'tensenrin_medium'
        WHEN 'rush_tensenrin_heavy' THEN 'tensenrin_heavy'
        WHEN 'rush_tensenrin_od' THEN 'tensenrin_od'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_fuhajin_light', 'rush_fuhajin_medium', 'rush_fuhajin_heavy', 'rush_fuhajin_od', 'rush_saihasho_od', 'rush_saihasho', 'rush_fuha_saihasho', 'rush_ankensatsu_od', 'rush_ankensatsu', 'rush_fuha_ankensatsu', 'rush_go_ohsatsu_od', 'rush_go_ohsatsu', 'rush_fuha_go_ohsatsu', 'rush_tensenrin_light', 'rush_tensenrin_medium', 'rush_tensenrin_heavy', 'rush_tensenrin_od');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_fuhajin_light' AS code, '弱風破刃(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_fuhajin_medium', '中風破刃(ラッシュ)'
  UNION ALL SELECT 'rush_fuhajin_heavy', '強風破刃(ラッシュ)'
  UNION ALL SELECT 'rush_fuhajin_od', 'OD風破刃(ラッシュ)'
  UNION ALL SELECT 'rush_saihasho_od', 'OD歳破衝(ラッシュ)'
  UNION ALL SELECT 'rush_saihasho', '歳破衝(ラッシュ)'
  UNION ALL SELECT 'rush_fuha_saihasho', '[風破]歳破衝(ラッシュ)'
  UNION ALL SELECT 'rush_ankensatsu_od', 'OD暗剣殺(ラッシュ)'
  UNION ALL SELECT 'rush_ankensatsu', '暗剣殺(ラッシュ)'
  UNION ALL SELECT 'rush_fuha_ankensatsu', '[風破]暗剣殺(ラッシュ)'
  UNION ALL SELECT 'rush_go_ohsatsu_od', 'OD五黄殺(ラッシュ)'
  UNION ALL SELECT 'rush_go_ohsatsu', '五黄殺(ラッシュ)'
  UNION ALL SELECT 'rush_fuha_go_ohsatsu', '[風破]五黄殺(ラッシュ)'
  UNION ALL SELECT 'rush_tensenrin_light', '弱天穿輪(ラッシュ)'
  UNION ALL SELECT 'rush_tensenrin_medium', '中天穿輪(ラッシュ)'
  UNION ALL SELECT 'rush_tensenrin_heavy', '強天穿輪(ラッシュ)'
  UNION ALL SELECT 'rush_tensenrin_od', 'OD天穿輪(ラッシュ)'
) AS v
WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== ken (20 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_hadoken_light' AS code, 'rush_variant' AS category, 600 AS damage, 27 AS startup, 34 AS active, 60 AS total, -1 AS on_hit, -7 AS on_block, 0 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_hadoken_medium', 'rush_variant', 600, 25, 36, 60, -3, -9, 0, 0, NULL
  UNION ALL SELECT 'rush_hadoken_heavy', 'rush_variant', 600, 23, 38, 60, -5, -11, 0, 0, NULL
  UNION ALL SELECT 'rush_hadoken_od', 'rush_variant', 800, 23, 29, 51, 2, -2, 0, 0, NULL
  UNION ALL SELECT 'rush_shoryuken_light', 'rush_variant', 1100, 16, 10, 58, NULL, -23, 33, 0, NULL
  UNION ALL SELECT 'rush_shoryuken_medium', 'rush_variant', 1300, 17, 10, 66, NULL, -28, 40, 0, NULL
  UNION ALL SELECT 'rush_shoryuken_heavy', 'rush_variant', 1400, 18, 10, 77, NULL, -36, 50, 0, NULL
  UNION ALL SELECT 'rush_shoryuken_od', 'rush_variant', 1600, 17, 34, 100, NULL, -40, 50, 0, NULL
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_light', 'rush_variant', 700, 15, 11, 57, NULL, -14, 32, 0, NULL
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_medium', 'rush_variant', 900, 25, 17, 72, NULL, -12, 31, 0, NULL
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_heavy', 'rush_variant', 1000, 27, 32, 89, NULL, -12, 31, 0, NULL
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_od', 'rush_variant', 1700, 20, 48, 101, NULL, -61, 34, 0, NULL
  UNION ALL SELECT 'rush_dragonlash_kick_light', 'rush_variant', 1000, 29, 6, 55, 2, -4, 21, 0, NULL
  UNION ALL SELECT 'rush_dragonlash_kick_medium', 'rush_variant', 1100, 34, 5, 63, 3, -8, 25, 0, NULL
  UNION ALL SELECT 'rush_dragonlash_kick_heavy', 'rush_variant', 1200, 39, 5, 64, 3, 1, 21, 0, NULL
  UNION ALL SELECT 'rush_dragonlash_kick_od', 'rush_variant', 700, 20, 15, 58, 1, -9, 24, 0, NULL
  UNION ALL SELECT 'rush_jinrai_kick_light', 'rush_variant', 500, 23, 3, 53, 1, -11, 28, 0, NULL
  UNION ALL SELECT 'rush_jinrai_kick_medium', 'rush_variant', 600, 27, 3, 53, 2, -7, 24, 0, NULL
  UNION ALL SELECT 'rush_jinrai_kick_heavy', 'rush_variant', 700, 36, 3, 57, NULL, -2, 19, 0, NULL
  UNION ALL SELECT 'rush_jinrai_kick_od', 'rush_variant', 600, 24, 3, 51, -4, -7, 25, 0, NULL
) AS v
WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_hadoken_light' THEN 'hadoken_light'
        WHEN 'rush_hadoken_medium' THEN 'hadoken_medium'
        WHEN 'rush_hadoken_heavy' THEN 'hadoken_heavy'
        WHEN 'rush_hadoken_od' THEN 'hadoken_od'
        WHEN 'rush_shoryuken_light' THEN 'shoryuken_light'
        WHEN 'rush_shoryuken_medium' THEN 'shoryuken_medium'
        WHEN 'rush_shoryuken_heavy' THEN 'shoryuken_heavy'
        WHEN 'rush_shoryuken_od' THEN 'shoryuken_od'
        WHEN 'rush_tatsumaki_senpu_kyaku_light' THEN 'tatsumaki_senpu_kyaku_light'
        WHEN 'rush_tatsumaki_senpu_kyaku_medium' THEN 'tatsumaki_senpu_kyaku_medium'
        WHEN 'rush_tatsumaki_senpu_kyaku_heavy' THEN 'tatsumaki_senpu_kyaku_heavy'
        WHEN 'rush_tatsumaki_senpu_kyaku_od' THEN 'tatsumaki_senpu_kyaku_od'
        WHEN 'rush_dragonlash_kick_light' THEN 'dragonlash_kick_light'
        WHEN 'rush_dragonlash_kick_medium' THEN 'dragonlash_kick_medium'
        WHEN 'rush_dragonlash_kick_heavy' THEN 'dragonlash_kick_heavy'
        WHEN 'rush_dragonlash_kick_od' THEN 'dragonlash_kick_od'
        WHEN 'rush_jinrai_kick_light' THEN 'jinrai_kick_light'
        WHEN 'rush_jinrai_kick_medium' THEN 'jinrai_kick_medium'
        WHEN 'rush_jinrai_kick_heavy' THEN 'jinrai_kick_heavy'
        WHEN 'rush_jinrai_kick_od' THEN 'jinrai_kick_od'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_hadoken_light', 'rush_hadoken_medium', 'rush_hadoken_heavy', 'rush_hadoken_od', 'rush_shoryuken_light', 'rush_shoryuken_medium', 'rush_shoryuken_heavy', 'rush_shoryuken_od', 'rush_tatsumaki_senpu_kyaku_light', 'rush_tatsumaki_senpu_kyaku_medium', 'rush_tatsumaki_senpu_kyaku_heavy', 'rush_tatsumaki_senpu_kyaku_od', 'rush_dragonlash_kick_light', 'rush_dragonlash_kick_medium', 'rush_dragonlash_kick_heavy', 'rush_dragonlash_kick_od', 'rush_jinrai_kick_light', 'rush_jinrai_kick_medium', 'rush_jinrai_kick_heavy', 'rush_jinrai_kick_od');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_hadoken_light' AS code, '弱波動拳(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_hadoken_medium', '中波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_hadoken_heavy', '強波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_hadoken_od', 'OD波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_shoryuken_light', '弱昇龍拳(ラッシュ)'
  UNION ALL SELECT 'rush_shoryuken_medium', '中昇龍拳(ラッシュ)'
  UNION ALL SELECT 'rush_shoryuken_heavy', '強昇龍拳(ラッシュ)'
  UNION ALL SELECT 'rush_shoryuken_od', 'OD昇龍拳(ラッシュ)'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_light', '弱竜巻旋風脚(ラッシュ)'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_medium', '中竜巻旋風脚(ラッシュ)'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_heavy', '強竜巻旋風脚(ラッシュ)'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_od', 'OD竜巻旋風脚(ラッシュ)'
  UNION ALL SELECT 'rush_dragonlash_kick_light', '弱龍尾脚(ラッシュ)'
  UNION ALL SELECT 'rush_dragonlash_kick_medium', '中龍尾脚(ラッシュ)'
  UNION ALL SELECT 'rush_dragonlash_kick_heavy', '強龍尾脚(ラッシュ)'
  UNION ALL SELECT 'rush_dragonlash_kick_od', 'OD龍尾脚(ラッシュ)'
  UNION ALL SELECT 'rush_jinrai_kick_light', '弱迅雷脚(ラッシュ)'
  UNION ALL SELECT 'rush_jinrai_kick_medium', '中迅雷脚(ラッシュ)'
  UNION ALL SELECT 'rush_jinrai_kick_heavy', '強迅雷脚(ラッシュ)'
  UNION ALL SELECT 'rush_jinrai_kick_od', 'OD迅雷脚(ラッシュ)'
) AS v
WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== kimberly (22 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_bushin_senpukyaku_light' AS code, 'rush_variant' AS category, 990 AS damage, 17 AS startup, 31 AS active, 70 AS total, NULL AS on_hit, -30 AS on_block, 23 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_bushin_senpukyaku_medium', 'rush_variant', 1080, 18, 31, 73, NULL, -32, 25, 0, NULL
  UNION ALL SELECT 'rush_bushin_senpukyaku_heavy', 'rush_variant', 1170, 19, 31, 77, NULL, -35, 28, 0, NULL
  UNION ALL SELECT 'rush_bushin_senpukyaku_od', 'rush_variant', 1410, 18, 29, 75, NULL, -40, 29, 0, NULL
  UNION ALL SELECT 'rush_sprint_od', 'rush_variant', 0, 12, 54, 65, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_sprint', 'rush_variant', 0, 12, 55, 66, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_arc_step_od', 'rush_variant', 270, 30, 1, 55, 3, -6, 25, 0, NULL
  UNION ALL SELECT 'rush_arc_step', 'rush_variant', 450, 32, 1, 57, 3, -6, 25, 0, NULL
  UNION ALL SELECT 'rush_vagabond_edge_light', 'rush_variant', 810, 21, 3, 44, 3, -4, 21, 0, NULL
  UNION ALL SELECT 'rush_vagabond_edge_medium', 'rush_variant', 1080, 28, 2, 57, NULL, -12, 28, 0, NULL
  UNION ALL SELECT 'rush_vagabond_edge_heavy', 'rush_variant', 540, 35, 2, 64, NULL, -12, 28, 0, NULL
  UNION ALL SELECT 'rush_vagabond_edge_od', 'rush_variant', 540, 28, 2, 57, NULL, -12, 28, 0, NULL
  UNION ALL SELECT 'rush_hidden_variable_od', 'rush_variant', 0, 30, 8, 56, NULL, NULL, 19, 0, NULL
  UNION ALL SELECT 'rush_hidden_variable', 'rush_variant', 0, 30, 8, 54, NULL, NULL, 17, 0, NULL
  UNION ALL SELECT 'rush_genius_at_play_od', 'rush_variant', 0, 55, 1, 55, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_genius_at_play', 'rush_variant', 0, 55, 1, 55, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_shuriken_bomb_light', 'rush_variant', 450, 55, 1, 55, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_shuriken_bomb_medium', 'rush_variant', 450, 55, 1, 55, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_shuriken_bomb_heavy', 'rush_variant', 450, 55, 1, 55, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_shuriken_bomb_spread_light', 'rush_variant', 900, 55, 1, 55, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_shuriken_bomb_spread_medium', 'rush_variant', 900, 55, 1, 55, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_shuriken_bomb_spread_heavy', 'rush_variant', 900, 55, 1, 55, NULL, NULL, 0, 0, NULL
) AS v
WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_bushin_senpukyaku_light' THEN 'bushin_senpukyaku_light'
        WHEN 'rush_bushin_senpukyaku_medium' THEN 'bushin_senpukyaku_medium'
        WHEN 'rush_bushin_senpukyaku_heavy' THEN 'bushin_senpukyaku_heavy'
        WHEN 'rush_bushin_senpukyaku_od' THEN 'bushin_senpukyaku_od'
        WHEN 'rush_sprint_od' THEN 'sprint_od'
        WHEN 'rush_sprint' THEN 'sprint'
        WHEN 'rush_arc_step_od' THEN 'arc_step_od'
        WHEN 'rush_arc_step' THEN 'arc_step'
        WHEN 'rush_vagabond_edge_light' THEN 'vagabond_edge_light'
        WHEN 'rush_vagabond_edge_medium' THEN 'vagabond_edge_medium'
        WHEN 'rush_vagabond_edge_heavy' THEN 'vagabond_edge_heavy'
        WHEN 'rush_vagabond_edge_od' THEN 'vagabond_edge_od'
        WHEN 'rush_hidden_variable_od' THEN 'hidden_variable_od'
        WHEN 'rush_hidden_variable' THEN 'hidden_variable'
        WHEN 'rush_genius_at_play_od' THEN 'genius_at_play_od'
        WHEN 'rush_genius_at_play' THEN 'genius_at_play'
        WHEN 'rush_shuriken_bomb_light' THEN 'shuriken_bomb_light'
        WHEN 'rush_shuriken_bomb_medium' THEN 'shuriken_bomb_medium'
        WHEN 'rush_shuriken_bomb_heavy' THEN 'shuriken_bomb_heavy'
        WHEN 'rush_shuriken_bomb_spread_light' THEN 'shuriken_bomb_spread_light'
        WHEN 'rush_shuriken_bomb_spread_medium' THEN 'shuriken_bomb_spread_medium'
        WHEN 'rush_shuriken_bomb_spread_heavy' THEN 'shuriken_bomb_spread_heavy'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_bushin_senpukyaku_light', 'rush_bushin_senpukyaku_medium', 'rush_bushin_senpukyaku_heavy', 'rush_bushin_senpukyaku_od', 'rush_sprint_od', 'rush_sprint', 'rush_arc_step_od', 'rush_arc_step', 'rush_vagabond_edge_light', 'rush_vagabond_edge_medium', 'rush_vagabond_edge_heavy', 'rush_vagabond_edge_od', 'rush_hidden_variable_od', 'rush_hidden_variable', 'rush_genius_at_play_od', 'rush_genius_at_play', 'rush_shuriken_bomb_light', 'rush_shuriken_bomb_medium', 'rush_shuriken_bomb_heavy', 'rush_shuriken_bomb_spread_light', 'rush_shuriken_bomb_spread_medium', 'rush_shuriken_bomb_spread_heavy');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_bushin_senpukyaku_light' AS code, '弱武神旋風脚(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_bushin_senpukyaku_medium', '中武神旋風脚(ラッシュ)'
  UNION ALL SELECT 'rush_bushin_senpukyaku_heavy', '強武神旋風脚(ラッシュ)'
  UNION ALL SELECT 'rush_bushin_senpukyaku_od', 'OD武神旋風脚(ラッシュ)'
  UNION ALL SELECT 'rush_sprint_od', 'OD疾駆け(ラッシュ)'
  UNION ALL SELECT 'rush_sprint', '疾駆け(ラッシュ)'
  UNION ALL SELECT 'rush_arc_step_od', 'OD弧空(ラッシュ)'
  UNION ALL SELECT 'rush_arc_step', '弧空(ラッシュ)'
  UNION ALL SELECT 'rush_vagabond_edge_light', '弱流転一文字(ラッシュ)'
  UNION ALL SELECT 'rush_vagabond_edge_medium', '中流転一文字(ラッシュ)'
  UNION ALL SELECT 'rush_vagabond_edge_heavy', '強流転一文字(ラッシュ)'
  UNION ALL SELECT 'rush_vagabond_edge_od', 'OD流転一文字(ラッシュ)'
  UNION ALL SELECT 'rush_hidden_variable_od', 'OD彩隠形(ラッシュ)'
  UNION ALL SELECT 'rush_hidden_variable', '彩隠形(ラッシュ)'
  UNION ALL SELECT 'rush_genius_at_play_od', 'OD召雷細工(ラッシュ)'
  UNION ALL SELECT 'rush_genius_at_play', '召雷細工(ラッシュ)'
  UNION ALL SELECT 'rush_shuriken_bomb_light', '弱細工手裏剣(ラッシュ)'
  UNION ALL SELECT 'rush_shuriken_bomb_medium', '中細工手裏剣(ラッシュ)'
  UNION ALL SELECT 'rush_shuriken_bomb_heavy', '強細工手裏剣(ラッシュ)'
  UNION ALL SELECT 'rush_shuriken_bomb_spread_light', '弱乱れ細工手裏剣(ラッシュ)'
  UNION ALL SELECT 'rush_shuriken_bomb_spread_medium', '中乱れ細工手裏剣(ラッシュ)'
  UNION ALL SELECT 'rush_shuriken_bomb_spread_heavy', '強乱れ細工手裏剣(ラッシュ)'
) AS v
WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== lily (24 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_condor_wind_light' AS code, 'rush_variant' AS category, NULL AS damage, 12 AS startup, 47 AS active, 58 AS total, NULL AS on_hit, NULL AS on_block, 0 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_condor_wind_medium', 'rush_variant', 900, 34, 4, 62, 2, -8, 25, 0, NULL
  UNION ALL SELECT 'rush_condor_wind_heavy', 'rush_variant', 1100, 36, 4, 64, NULL, -8, 25, 0, NULL
  UNION ALL SELECT 'rush_condor_wind_od', 'rush_variant', 1200, 30, 4, 56, NULL, -5, 23, 0, NULL
  UNION ALL SELECT 'rush_condor_spire_light', 'rush_variant', 800, 28, 13, 56, NULL, -8, 16, 0, NULL
  UNION ALL SELECT 'rush_windclad_light_condor_spire', 'rush_variant', 1000, 20, 29, 62, NULL, 1, 14, 0, NULL
  UNION ALL SELECT 'rush_condor_spire_medium', 'rush_variant', 900, 32, 13, 60, NULL, -8, 16, 0, NULL
  UNION ALL SELECT 'rush_windclad_medium_condor_spire', 'rush_variant', 1100, 24, 29, 66, NULL, 1, 14, 0, NULL
  UNION ALL SELECT 'rush_condor_spire_heavy', 'rush_variant', 1000, 36, 13, 64, NULL, -8, 16, 0, NULL
  UNION ALL SELECT 'rush_windclad_heavy_condor_spire', 'rush_variant', 1200, 28, 29, 70, NULL, 1, 14, 0, NULL
  UNION ALL SELECT 'rush_condor_spire_od', 'rush_variant', 1000, 26, 13, 51, NULL, -8, 13, 0, NULL
  UNION ALL SELECT 'rush_windclad_od_condor_spire', 'rush_variant', 1200, 20, 24, 57, NULL, 2, 14, 0, NULL
  UNION ALL SELECT 'rush_tomahawk_buster_light', 'rush_variant', 900, 17, 11, 60, NULL, -27, 33, 0, NULL
  UNION ALL SELECT 'rush_windclad_light_tomahawk_buster', 'rush_variant', 1000, 15, 13, 60, NULL, -25, 33, 0, NULL
  UNION ALL SELECT 'rush_tomahawk_buster_medium', 'rush_variant', 1000, 19, 12, 67, NULL, -32, 37, 0, NULL
  UNION ALL SELECT 'rush_windclad_medium_tomahawk_buster', 'rush_variant', 1200, 17, 14, 67, NULL, -30, 37, 0, NULL
  UNION ALL SELECT 'rush_tomahawk_buster_heavy', 'rush_variant', 1200, 21, 14, 72, NULL, -35, 38, 0, NULL
  UNION ALL SELECT 'rush_windclad_heavy_tomahawk_buster', 'rush_variant', 1400, 19, 16, 72, NULL, -33, 38, 0, NULL
  UNION ALL SELECT 'rush_tomahawk_buster_od', 'rush_variant', 1400, 17, 12, 71, NULL, -35, 43, 0, NULL
  UNION ALL SELECT 'rush_windclad_od_tomahawk_buster', 'rush_variant', 1600, 15, 14, 71, NULL, -35, 43, 0, NULL
  UNION ALL SELECT 'rush_mexican_typhoon_light', 'rush_variant', 2000, 16, 3, 71, NULL, NULL, 53, 0, NULL
  UNION ALL SELECT 'rush_mexican_typhoon_medium', 'rush_variant', 2400, 16, 3, 71, NULL, NULL, 53, 0, NULL
  UNION ALL SELECT 'rush_mexican_typhoon_heavy', 'rush_variant', 2800, 16, 3, 71, NULL, NULL, 53, 0, NULL
  UNION ALL SELECT 'rush_mexican_typhoon_od', 'rush_variant', 2900, 16, 3, 71, NULL, NULL, 53, 0, NULL
) AS v
WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_condor_wind_light' THEN 'condor_wind_light'
        WHEN 'rush_condor_wind_medium' THEN 'condor_wind_medium'
        WHEN 'rush_condor_wind_heavy' THEN 'condor_wind_heavy'
        WHEN 'rush_condor_wind_od' THEN 'condor_wind_od'
        WHEN 'rush_condor_spire_light' THEN 'condor_spire_light'
        WHEN 'rush_windclad_light_condor_spire' THEN 'windclad_light_condor_spire'
        WHEN 'rush_condor_spire_medium' THEN 'condor_spire_medium'
        WHEN 'rush_windclad_medium_condor_spire' THEN 'windclad_medium_condor_spire'
        WHEN 'rush_condor_spire_heavy' THEN 'condor_spire_heavy'
        WHEN 'rush_windclad_heavy_condor_spire' THEN 'windclad_heavy_condor_spire'
        WHEN 'rush_condor_spire_od' THEN 'condor_spire_od'
        WHEN 'rush_windclad_od_condor_spire' THEN 'windclad_od_condor_spire'
        WHEN 'rush_tomahawk_buster_light' THEN 'tomahawk_buster_light'
        WHEN 'rush_windclad_light_tomahawk_buster' THEN 'windclad_light_tomahawk_buster'
        WHEN 'rush_tomahawk_buster_medium' THEN 'tomahawk_buster_medium'
        WHEN 'rush_windclad_medium_tomahawk_buster' THEN 'windclad_medium_tomahawk_buster'
        WHEN 'rush_tomahawk_buster_heavy' THEN 'tomahawk_buster_heavy'
        WHEN 'rush_windclad_heavy_tomahawk_buster' THEN 'windclad_heavy_tomahawk_buster'
        WHEN 'rush_tomahawk_buster_od' THEN 'tomahawk_buster_od'
        WHEN 'rush_windclad_od_tomahawk_buster' THEN 'windclad_od_tomahawk_buster'
        WHEN 'rush_mexican_typhoon_light' THEN 'mexican_typhoon_light'
        WHEN 'rush_mexican_typhoon_medium' THEN 'mexican_typhoon_medium'
        WHEN 'rush_mexican_typhoon_heavy' THEN 'mexican_typhoon_heavy'
        WHEN 'rush_mexican_typhoon_od' THEN 'mexican_typhoon_od'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_condor_wind_light', 'rush_condor_wind_medium', 'rush_condor_wind_heavy', 'rush_condor_wind_od', 'rush_condor_spire_light', 'rush_windclad_light_condor_spire', 'rush_condor_spire_medium', 'rush_windclad_medium_condor_spire', 'rush_condor_spire_heavy', 'rush_windclad_heavy_condor_spire', 'rush_condor_spire_od', 'rush_windclad_od_condor_spire', 'rush_tomahawk_buster_light', 'rush_windclad_light_tomahawk_buster', 'rush_tomahawk_buster_medium', 'rush_windclad_medium_tomahawk_buster', 'rush_tomahawk_buster_heavy', 'rush_windclad_heavy_tomahawk_buster', 'rush_tomahawk_buster_od', 'rush_windclad_od_tomahawk_buster', 'rush_mexican_typhoon_light', 'rush_mexican_typhoon_medium', 'rush_mexican_typhoon_heavy', 'rush_mexican_typhoon_od');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_condor_wind_light' AS code, '弱コンドルウィンド(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_condor_wind_medium', '中コンドルウィンド(ラッシュ)'
  UNION ALL SELECT 'rush_condor_wind_heavy', '強コンドルウィンド(ラッシュ)'
  UNION ALL SELECT 'rush_condor_wind_od', 'ODコンドルウィンド(ラッシュ)'
  UNION ALL SELECT 'rush_condor_spire_light', '弱コンドルスパイア(ラッシュ)'
  UNION ALL SELECT 'rush_windclad_light_condor_spire', '[風纏い]弱コンドルスパイア(ラッシュ)'
  UNION ALL SELECT 'rush_condor_spire_medium', '中コンドルスパイア(ラッシュ)'
  UNION ALL SELECT 'rush_windclad_medium_condor_spire', '[風纏い]中コンドルスパイア(ラッシュ)'
  UNION ALL SELECT 'rush_condor_spire_heavy', '強コンドルスパイア(ラッシュ)'
  UNION ALL SELECT 'rush_windclad_heavy_condor_spire', '[風纏い]強コンドルスパイア(ラッシュ)'
  UNION ALL SELECT 'rush_condor_spire_od', 'ODコンドルスパイア(ラッシュ)'
  UNION ALL SELECT 'rush_windclad_od_condor_spire', '[風纏い]ODコンドルスパイア(ラッシュ)'
  UNION ALL SELECT 'rush_tomahawk_buster_light', '弱トマホークバスター(ラッシュ)'
  UNION ALL SELECT 'rush_windclad_light_tomahawk_buster', '[風纏い]弱トマホークバスター(ラッシュ)'
  UNION ALL SELECT 'rush_tomahawk_buster_medium', '中トマホークバスター(ラッシュ)'
  UNION ALL SELECT 'rush_windclad_medium_tomahawk_buster', '[風纏い]中トマホークバスター(ラッシュ)'
  UNION ALL SELECT 'rush_tomahawk_buster_heavy', '強トマホークバスター(ラッシュ)'
  UNION ALL SELECT 'rush_windclad_heavy_tomahawk_buster', '[風纏い]強トマホークバスター(ラッシュ)'
  UNION ALL SELECT 'rush_tomahawk_buster_od', 'ODトマホークバスター(ラッシュ)'
  UNION ALL SELECT 'rush_windclad_od_tomahawk_buster', '[風纏い]ODトマホークバスター(ラッシュ)'
  UNION ALL SELECT 'rush_mexican_typhoon_light', '弱メキシカンタイフーン(ラッシュ)'
  UNION ALL SELECT 'rush_mexican_typhoon_medium', '中メキシカンタイフーン(ラッシュ)'
  UNION ALL SELECT 'rush_mexican_typhoon_heavy', '強メキシカンタイフーン(ラッシュ)'
  UNION ALL SELECT 'rush_mexican_typhoon_od', 'ODメキシカンタイフーン(ラッシュ)'
) AS v
WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== luke (20 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_sand_blast_light' AS code, 'rush_variant' AS category, 600 AS damage, 25 AS startup, 5 AS active, 58 AS total, -3 AS on_hit, -8 AS on_block, 29 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_sand_blast_medium', 'rush_variant', 600, 28, 7, 58, 0, -5, 24, 0, NULL
  UNION ALL SELECT 'rush_sand_blast_heavy', 'rush_variant', 600, 31, 10, 58, 3, -2, 18, 0, NULL
  UNION ALL SELECT 'rush_sand_blast_od', 'rush_variant', 800, 27, 18, 51, NULL, -2, 7, 0, NULL
  UNION ALL SELECT 'rush_flash_knuckle_light', 'rush_variant', 700, 24, 3, 53, NULL, -12, 27, 0, NULL
  UNION ALL SELECT 'rush_flash_knuckle_holding_light', 'rush_variant', 800, 37, 4, 65, NULL, -8, 25, 0, NULL
  UNION ALL SELECT 'rush_flash_knuckle_perfect_light', 'rush_variant', 900, 37, 4, 62, NULL, -8, 22, 0, NULL
  UNION ALL SELECT 'rush_flash_knuckle_medium', 'rush_variant', 900, 30, 3, 59, 3, -8, 27, 0, NULL
  UNION ALL SELECT 'rush_flash_knuckle_holding_medium', 'rush_variant', 1000, 40, 4, 69, NULL, -3, 26, 0, NULL
  UNION ALL SELECT 'rush_flash_knuckle_perfect_medium', 'rush_variant', 1100, 40, 4, 69, NULL, -3, 26, 0, NULL
  UNION ALL SELECT 'rush_flash_knuckle_heavy', 'rush_variant', 1000, 33, 3, 56, NULL, -4, 21, 0, NULL
  UNION ALL SELECT 'rush_flash_knuckle_holding_heavy', 'rush_variant', 1300, 44, 4, 71, NULL, 4, 24, 0, NULL
  UNION ALL SELECT 'rush_flash_knuckle_perfect_heavy', 'rush_variant', 1600, 44, 4, 71, NULL, 4, 24, 0, NULL
  UNION ALL SELECT 'rush_flash_knuckle_od', 'rush_variant', 800, 26, 3, 67, NULL, -22, 39, 0, NULL
  UNION ALL SELECT 'rush_avenger_od', 'rush_variant', 0, 14, 33, 56, NULL, NULL, 10, 0, NULL
  UNION ALL SELECT 'rush_avenger', 'rush_variant', 0, 12, 45, 56, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_rising_uppercut_light', 'rush_variant', 900, 16, 10, 59, NULL, -27, 34, 0, NULL
  UNION ALL SELECT 'rush_rising_uppercut_medium', 'rush_variant', 1000, 17, 10, 62, NULL, -29, 36, 0, NULL
  UNION ALL SELECT 'rush_rising_uppercut_heavy', 'rush_variant', 1200, 20, 10, 69, NULL, -33, 40, 0, NULL
  UNION ALL SELECT 'rush_rising_uppercut_od', 'rush_variant', 1400, 17, 10, 76, NULL, -40, 50, 0, NULL
) AS v
WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_sand_blast_light' THEN 'sand_blast_light'
        WHEN 'rush_sand_blast_medium' THEN 'sand_blast_medium'
        WHEN 'rush_sand_blast_heavy' THEN 'sand_blast_heavy'
        WHEN 'rush_sand_blast_od' THEN 'sand_blast_od'
        WHEN 'rush_flash_knuckle_light' THEN 'flash_knuckle_light'
        WHEN 'rush_flash_knuckle_holding_light' THEN 'flash_knuckle_holding_light'
        WHEN 'rush_flash_knuckle_perfect_light' THEN 'flash_knuckle_perfect_light'
        WHEN 'rush_flash_knuckle_medium' THEN 'flash_knuckle_medium'
        WHEN 'rush_flash_knuckle_holding_medium' THEN 'flash_knuckle_holding_medium'
        WHEN 'rush_flash_knuckle_perfect_medium' THEN 'flash_knuckle_perfect_medium'
        WHEN 'rush_flash_knuckle_heavy' THEN 'flash_knuckle_heavy'
        WHEN 'rush_flash_knuckle_holding_heavy' THEN 'flash_knuckle_holding_heavy'
        WHEN 'rush_flash_knuckle_perfect_heavy' THEN 'flash_knuckle_perfect_heavy'
        WHEN 'rush_flash_knuckle_od' THEN 'flash_knuckle_od'
        WHEN 'rush_avenger_od' THEN 'avenger_od'
        WHEN 'rush_avenger' THEN 'avenger'
        WHEN 'rush_rising_uppercut_light' THEN 'rising_uppercut_light'
        WHEN 'rush_rising_uppercut_medium' THEN 'rising_uppercut_medium'
        WHEN 'rush_rising_uppercut_heavy' THEN 'rising_uppercut_heavy'
        WHEN 'rush_rising_uppercut_od' THEN 'rising_uppercut_od'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_sand_blast_light', 'rush_sand_blast_medium', 'rush_sand_blast_heavy', 'rush_sand_blast_od', 'rush_flash_knuckle_light', 'rush_flash_knuckle_holding_light', 'rush_flash_knuckle_perfect_light', 'rush_flash_knuckle_medium', 'rush_flash_knuckle_holding_medium', 'rush_flash_knuckle_perfect_medium', 'rush_flash_knuckle_heavy', 'rush_flash_knuckle_holding_heavy', 'rush_flash_knuckle_perfect_heavy', 'rush_flash_knuckle_od', 'rush_avenger_od', 'rush_avenger', 'rush_rising_uppercut_light', 'rush_rising_uppercut_medium', 'rush_rising_uppercut_heavy', 'rush_rising_uppercut_od');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_sand_blast_light' AS code, '弱サンドブラスト(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_sand_blast_medium', '中サンドブラスト(ラッシュ)'
  UNION ALL SELECT 'rush_sand_blast_heavy', '強サンドブラスト(ラッシュ)'
  UNION ALL SELECT 'rush_sand_blast_od', 'ODサンドブラスト(ラッシュ)'
  UNION ALL SELECT 'rush_flash_knuckle_light', '弱フラッシュナックル(ラッシュ)'
  UNION ALL SELECT 'rush_flash_knuckle_holding_light', '【ホールド】弱フラッシュナックル(ラッシュ)'
  UNION ALL SELECT 'rush_flash_knuckle_perfect_light', '【ジャスト】弱フラッシュナックル(ラッシュ)'
  UNION ALL SELECT 'rush_flash_knuckle_medium', '中フラッシュナックル(ラッシュ)'
  UNION ALL SELECT 'rush_flash_knuckle_holding_medium', '【ホールド】中フラッシュナックル(ラッシュ)'
  UNION ALL SELECT 'rush_flash_knuckle_perfect_medium', '【ジャスト】中フラッシュナックル(ラッシュ)'
  UNION ALL SELECT 'rush_flash_knuckle_heavy', '強フラッシュナックル(ラッシュ)'
  UNION ALL SELECT 'rush_flash_knuckle_holding_heavy', '【ホールド】強フラッシュナックル(ホールド)(ラッシュ)'
  UNION ALL SELECT 'rush_flash_knuckle_perfect_heavy', '【ジャスト】強フラッシュナックル(ラッシュ)'
  UNION ALL SELECT 'rush_flash_knuckle_od', 'ODフラッシュナックル(ラッシュ)'
  UNION ALL SELECT 'rush_avenger_od', 'ODアベンジャー(ラッシュ)'
  UNION ALL SELECT 'rush_avenger', 'アベンジャー(ラッシュ)'
  UNION ALL SELECT 'rush_rising_uppercut_light', '弱ライジングアッパー(ラッシュ)'
  UNION ALL SELECT 'rush_rising_uppercut_medium', '中ライジングアッパー(ラッシュ)'
  UNION ALL SELECT 'rush_rising_uppercut_heavy', '強ライジングアッパー(ラッシュ)'
  UNION ALL SELECT 'rush_rising_uppercut_od', 'ODライジングアッパー(ラッシュ)'
) AS v
WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== m_bison (16 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_psycho_crusher_attack_light' AS code, 'rush_variant' AS category, 1200 AS damage, 25 AS startup, 16 AS active, 64 AS total, NULL AS on_hit, -19 AS on_block, 24 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_psycho_crusher_attack_medium', 'rush_variant', 1400, 31, 16, 70, NULL, -20, 24, 0, NULL
  UNION ALL SELECT 'rush_psycho_crusher_attack_heavy', 'rush_variant', 1600, 35, 26, 84, NULL, -23, 24, 0, NULL
  UNION ALL SELECT 'rush_psycho_crusher_attack_od', 'rush_variant', 1300, 27, 16, 62, NULL, -3, 20, 0, NULL
  UNION ALL SELECT 'rush_double_knee_press_light', 'rush_variant', 800, 24, 5, 53, 2, -5, 25, 0, NULL
  UNION ALL SELECT 'rush_double_knee_press_medium', 'rush_variant', 900, 28, 5, 57, 3, -5, 25, 0, NULL
  UNION ALL SELECT 'rush_double_knee_press_heavy', 'rush_variant', 1200, 33, 5, 62, 3, -4, 25, 0, NULL
  UNION ALL SELECT 'rush_double_knee_press_od', 'rush_variant', 800, 28, 25, 80, NULL, -15, 28, 0, NULL
  UNION ALL SELECT 'rush_backfist_combo_light', 'rush_variant', 700, 24, 17, 65, NULL, -14, 25, 0, NULL
  UNION ALL SELECT 'rush_backfist_combo_medium', 'rush_variant', 800, 28, 17, 70, NULL, -15, 26, 0, NULL
  UNION ALL SELECT 'rush_backfist_combo_heavy', 'rush_variant', 900, 33, 18, 76, NULL, -15, 26, 0, NULL
  UNION ALL SELECT 'rush_backfist_combo_od', 'rush_variant', 1200, 25, 50, 118, NULL, -25, 44, 0, NULL
  UNION ALL SELECT 'rush_shadow_rise_light', 'rush_variant', 0, 12, 53, 64, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_shadow_rise_medium', 'rush_variant', 0, 12, 58, 69, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_shadow_rise_heavy', 'rush_variant', 0, 12, 63, 74, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_shadow_rise_od', 'rush_variant', 0, 12, 55, 66, NULL, NULL, 0, 0, NULL
) AS v
WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_psycho_crusher_attack_light' THEN 'psycho_crusher_attack_light'
        WHEN 'rush_psycho_crusher_attack_medium' THEN 'psycho_crusher_attack_medium'
        WHEN 'rush_psycho_crusher_attack_heavy' THEN 'psycho_crusher_attack_heavy'
        WHEN 'rush_psycho_crusher_attack_od' THEN 'psycho_crusher_attack_od'
        WHEN 'rush_double_knee_press_light' THEN 'double_knee_press_light'
        WHEN 'rush_double_knee_press_medium' THEN 'double_knee_press_medium'
        WHEN 'rush_double_knee_press_heavy' THEN 'double_knee_press_heavy'
        WHEN 'rush_double_knee_press_od' THEN 'double_knee_press_od'
        WHEN 'rush_backfist_combo_light' THEN 'backfist_combo_light'
        WHEN 'rush_backfist_combo_medium' THEN 'backfist_combo_medium'
        WHEN 'rush_backfist_combo_heavy' THEN 'backfist_combo_heavy'
        WHEN 'rush_backfist_combo_od' THEN 'backfist_combo_od'
        WHEN 'rush_shadow_rise_light' THEN 'shadow_rise_light'
        WHEN 'rush_shadow_rise_medium' THEN 'shadow_rise_medium'
        WHEN 'rush_shadow_rise_heavy' THEN 'shadow_rise_heavy'
        WHEN 'rush_shadow_rise_od' THEN 'shadow_rise_od'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_psycho_crusher_attack_light', 'rush_psycho_crusher_attack_medium', 'rush_psycho_crusher_attack_heavy', 'rush_psycho_crusher_attack_od', 'rush_double_knee_press_light', 'rush_double_knee_press_medium', 'rush_double_knee_press_heavy', 'rush_double_knee_press_od', 'rush_backfist_combo_light', 'rush_backfist_combo_medium', 'rush_backfist_combo_heavy', 'rush_backfist_combo_od', 'rush_shadow_rise_light', 'rush_shadow_rise_medium', 'rush_shadow_rise_heavy', 'rush_shadow_rise_od');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_psycho_crusher_attack_light' AS code, '弱サイコクラッシャーアタック(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_psycho_crusher_attack_medium', '中サイコクラッシャーアタック(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_crusher_attack_heavy', '強サイコクラッシャーアタック(ラッシュ)'
  UNION ALL SELECT 'rush_psycho_crusher_attack_od', 'ODサイコクラッシャーアタック(ラッシュ)'
  UNION ALL SELECT 'rush_double_knee_press_light', '弱ダブルニープレス(ラッシュ)'
  UNION ALL SELECT 'rush_double_knee_press_medium', '中ダブルニープレス(ラッシュ)'
  UNION ALL SELECT 'rush_double_knee_press_heavy', '強ダブルニープレス(ラッシュ)'
  UNION ALL SELECT 'rush_double_knee_press_od', 'ODダブルニープレス(ラッシュ)'
  UNION ALL SELECT 'rush_backfist_combo_light', '弱バックフィストコンボ(ラッシュ)'
  UNION ALL SELECT 'rush_backfist_combo_medium', '中バックフィストコンボ(ラッシュ)'
  UNION ALL SELECT 'rush_backfist_combo_heavy', '強バックフィストコンボ(ラッシュ)'
  UNION ALL SELECT 'rush_backfist_combo_od', 'ODバックフィストコンボ(ラッシュ)'
  UNION ALL SELECT 'rush_shadow_rise_light', '弱シャドウライズ(ラッシュ)'
  UNION ALL SELECT 'rush_shadow_rise_medium', '中シャドウライズ(ラッシュ)'
  UNION ALL SELECT 'rush_shadow_rise_heavy', '強シャドウライズ(ラッシュ)'
  UNION ALL SELECT 'rush_shadow_rise_od', 'ODシャドウライズ(ラッシュ)'
) AS v
WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== mai (40 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_kachousen_light' AS code, 'rush_variant' AS category, 500 AS damage, 27 AS startup, 33 AS active, 59 AS total, -1 AS on_hit, -7 AS on_block, 0 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_kachousen_holding_light', 'rush_variant', 700, 43, 33, 75, -1, -5, 0, 0, NULL
  UNION ALL SELECT 'rush_flame_light_kachousen', 'rush_variant', 600, 27, 30, 56, 1, -3, 0, 0, NULL
  UNION ALL SELECT 'rush_flame_light_kachousen_holding', 'rush_variant', 800, 43, 31, 73, 1, -1, 0, 0, NULL
  UNION ALL SELECT 'rush_kachousen_medium', 'rush_variant', 500, 25, 35, 59, -3, -9, 0, 0, NULL
  UNION ALL SELECT 'rush_kachousen_holding_medium', 'rush_variant', 700, 43, 33, 75, -1, -5, 0, 0, NULL
  UNION ALL SELECT 'rush_flame_medium_kachousen', 'rush_variant', 600, 25, 32, 56, -1, -5, 0, 0, NULL
  UNION ALL SELECT 'rush_flame_medium_kachousen_holding', 'rush_variant', 800, 43, 31, 73, 1, -1, 0, 0, NULL
  UNION ALL SELECT 'rush_kachousen_heavy', 'rush_variant', 500, 23, 37, 59, -5, -11, 0, 0, NULL
  UNION ALL SELECT 'rush_kachousen_holding_heavy', 'rush_variant', 700, 43, 33, 75, -1, -5, 0, 0, NULL
  UNION ALL SELECT 'rush_flame_heavy_kachousen', 'rush_variant', 600, 23, 34, 56, -3, -7, 0, 0, NULL
  UNION ALL SELECT 'rush_flame_heavy_kachousen_holding', 'rush_variant', 800, 43, 31, 73, 1, -1, 0, 0, NULL
  UNION ALL SELECT 'rush_kachousen_od', 'rush_variant', 700, 23, 31, 53, 3, -5, 0, 0, NULL
  UNION ALL SELECT 'rush_kachousen_holding_od', 'rush_variant', 600, 39, 31, 69, 14, 12, 0, 0, NULL
  UNION ALL SELECT 'rush_flame_od_kachousen', 'rush_variant', 800, 23, 31, 53, 3, 1, 0, 0, NULL
  UNION ALL SELECT 'rush_flame_od_kachousen_holding', 'rush_variant', 700, 39, 31, 69, 45, 46, 0, 0, NULL
  UNION ALL SELECT 'rush_ryuuenbu_light', 'rush_variant', 800, 25, 7, 46, 3, -4, 15, 0, NULL
  UNION ALL SELECT 'rush_flame_light_ryuuenbu', 'rush_variant', 900, 25, 7, 46, NULL, -2, 15, 0, NULL
  UNION ALL SELECT 'rush_ryuuenbu_medium', 'rush_variant', 1000, 25, 18, 58, NULL, -6, 16, 0, NULL
  UNION ALL SELECT 'rush_flame_medium_ryuuenbu', 'rush_variant', 1100, 25, 18, 58, NULL, -6, 16, 0, NULL
  UNION ALL SELECT 'rush_ryuuenbu_heavy', 'rush_variant', 800, 26, 22, 59, NULL, -6, 12, 0, NULL
  UNION ALL SELECT 'rush_flame_heavy_ryuuenbu', 'rush_variant', 900, 25, 23, 59, NULL, -6, 12, 0, NULL
  UNION ALL SELECT 'rush_ryuuenbu_od', 'rush_variant', 1000, 27, 31, 73, NULL, -12, 16, 0, NULL
  UNION ALL SELECT 'rush_flame_od_ryuuenbu', 'rush_variant', 1100, 27, 31, 73, NULL, -12, 16, 0, NULL
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_light', 'rush_variant', 800, 21, 30, 66, NULL, -10, 16, 0, NULL
  UNION ALL SELECT 'rush_flame_light_hissatsu_shinobi_bachi', 'rush_variant', 900, 21, 30, 66, NULL, -10, 16, 0, NULL
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_medium', 'rush_variant', 900, 26, 30, 75, NULL, -12, 20, 0, NULL
  UNION ALL SELECT 'rush_flame_medium_hissatsu_shinobi_bachi', 'rush_variant', 1000, 26, 30, 75, NULL, -12, 20, 0, NULL
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_heavy', 'rush_variant', 1000, 29, 30, 79, NULL, -13, 21, 0, NULL
  UNION ALL SELECT 'rush_flame_heavy_hissatsu_shinobi_bachi', 'rush_variant', 1100, 29, 30, 79, NULL, -13, 21, 0, NULL
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_od', 'rush_variant', 800, 25, 32, 88, NULL, -12, 32, 0, NULL
  UNION ALL SELECT 'rush_flame_od_hissatsu_shinobi_bachi', 'rush_variant', 900, 25, 32, 88, NULL, -12, 32, 0, NULL
  UNION ALL SELECT 'rush_hishou_ryuuenjin_light', 'rush_variant', 900, 16, 18, 63, NULL, -29, 30, 0, NULL
  UNION ALL SELECT 'rush_flame_light_hishou_ryuuenjin', 'rush_variant', 1000, 16, 18, 63, NULL, -29, 30, 0, NULL
  UNION ALL SELECT 'rush_hishou_ryuuenjin_medium', 'rush_variant', 1100, 17, 18, 63, NULL, -28, 29, 0, NULL
  UNION ALL SELECT 'rush_flame_medium_hishou_ryuuenjin', 'rush_variant', 1200, 17, 19, 63, NULL, -28, 28, 0, NULL
  UNION ALL SELECT 'rush_hishou_ryuuenjin_heavy', 'rush_variant', 1200, 18, 18, 64, NULL, -31, 29, 0, NULL
  UNION ALL SELECT 'rush_flame_heavy_hishou_ryuuenjin', 'rush_variant', 1300, 18, 18, 64, NULL, -31, 29, 0, NULL
  UNION ALL SELECT 'rush_hishou_ryuuenjin_od', 'rush_variant', 1600, 17, 17, 68, NULL, -40, 35, 0, NULL
  UNION ALL SELECT 'rush_flame_od_hishou_ryuuenjin', 'rush_variant', 1700, 17, 18, 68, NULL, -40, 34, 0, NULL
) AS v
WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_kachousen_light' THEN 'kachousen_light'
        WHEN 'rush_kachousen_holding_light' THEN 'kachousen_holding_light'
        WHEN 'rush_flame_light_kachousen' THEN 'flame_light_kachousen'
        WHEN 'rush_flame_light_kachousen_holding' THEN 'flame_light_kachousen_holding'
        WHEN 'rush_kachousen_medium' THEN 'kachousen_medium'
        WHEN 'rush_kachousen_holding_medium' THEN 'kachousen_holding_medium'
        WHEN 'rush_flame_medium_kachousen' THEN 'flame_medium_kachousen'
        WHEN 'rush_flame_medium_kachousen_holding' THEN 'flame_medium_kachousen_holding'
        WHEN 'rush_kachousen_heavy' THEN 'kachousen_heavy'
        WHEN 'rush_kachousen_holding_heavy' THEN 'kachousen_holding_heavy'
        WHEN 'rush_flame_heavy_kachousen' THEN 'flame_heavy_kachousen'
        WHEN 'rush_flame_heavy_kachousen_holding' THEN 'flame_heavy_kachousen_holding'
        WHEN 'rush_kachousen_od' THEN 'kachousen_od'
        WHEN 'rush_kachousen_holding_od' THEN 'kachousen_holding_od'
        WHEN 'rush_flame_od_kachousen' THEN 'flame_od_kachousen'
        WHEN 'rush_flame_od_kachousen_holding' THEN 'flame_od_kachousen_holding'
        WHEN 'rush_ryuuenbu_light' THEN 'ryuuenbu_light'
        WHEN 'rush_flame_light_ryuuenbu' THEN 'flame_light_ryuuenbu'
        WHEN 'rush_ryuuenbu_medium' THEN 'ryuuenbu_medium'
        WHEN 'rush_flame_medium_ryuuenbu' THEN 'flame_medium_ryuuenbu'
        WHEN 'rush_ryuuenbu_heavy' THEN 'ryuuenbu_heavy'
        WHEN 'rush_flame_heavy_ryuuenbu' THEN 'flame_heavy_ryuuenbu'
        WHEN 'rush_ryuuenbu_od' THEN 'ryuuenbu_od'
        WHEN 'rush_flame_od_ryuuenbu' THEN 'flame_od_ryuuenbu'
        WHEN 'rush_hissatsu_shinobi_bachi_light' THEN 'hissatsu_shinobi_bachi_light'
        WHEN 'rush_flame_light_hissatsu_shinobi_bachi' THEN 'flame_light_hissatsu_shinobi_bachi'
        WHEN 'rush_hissatsu_shinobi_bachi_medium' THEN 'hissatsu_shinobi_bachi_medium'
        WHEN 'rush_flame_medium_hissatsu_shinobi_bachi' THEN 'flame_medium_hissatsu_shinobi_bachi'
        WHEN 'rush_hissatsu_shinobi_bachi_heavy' THEN 'hissatsu_shinobi_bachi_heavy'
        WHEN 'rush_flame_heavy_hissatsu_shinobi_bachi' THEN 'flame_heavy_hissatsu_shinobi_bachi'
        WHEN 'rush_hissatsu_shinobi_bachi_od' THEN 'hissatsu_shinobi_bachi_od'
        WHEN 'rush_flame_od_hissatsu_shinobi_bachi' THEN 'flame_od_hissatsu_shinobi_bachi'
        WHEN 'rush_hishou_ryuuenjin_light' THEN 'hishou_ryuuenjin_light'
        WHEN 'rush_flame_light_hishou_ryuuenjin' THEN 'flame_light_hishou_ryuuenjin'
        WHEN 'rush_hishou_ryuuenjin_medium' THEN 'hishou_ryuuenjin_medium'
        WHEN 'rush_flame_medium_hishou_ryuuenjin' THEN 'flame_medium_hishou_ryuuenjin'
        WHEN 'rush_hishou_ryuuenjin_heavy' THEN 'hishou_ryuuenjin_heavy'
        WHEN 'rush_flame_heavy_hishou_ryuuenjin' THEN 'flame_heavy_hishou_ryuuenjin'
        WHEN 'rush_hishou_ryuuenjin_od' THEN 'hishou_ryuuenjin_od'
        WHEN 'rush_flame_od_hishou_ryuuenjin' THEN 'flame_od_hishou_ryuuenjin'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_kachousen_light', 'rush_kachousen_holding_light', 'rush_flame_light_kachousen', 'rush_flame_light_kachousen_holding', 'rush_kachousen_medium', 'rush_kachousen_holding_medium', 'rush_flame_medium_kachousen', 'rush_flame_medium_kachousen_holding', 'rush_kachousen_heavy', 'rush_kachousen_holding_heavy', 'rush_flame_heavy_kachousen', 'rush_flame_heavy_kachousen_holding', 'rush_kachousen_od', 'rush_kachousen_holding_od', 'rush_flame_od_kachousen', 'rush_flame_od_kachousen_holding', 'rush_ryuuenbu_light', 'rush_flame_light_ryuuenbu', 'rush_ryuuenbu_medium', 'rush_flame_medium_ryuuenbu', 'rush_ryuuenbu_heavy', 'rush_flame_heavy_ryuuenbu', 'rush_ryuuenbu_od', 'rush_flame_od_ryuuenbu', 'rush_hissatsu_shinobi_bachi_light', 'rush_flame_light_hissatsu_shinobi_bachi', 'rush_hissatsu_shinobi_bachi_medium', 'rush_flame_medium_hissatsu_shinobi_bachi', 'rush_hissatsu_shinobi_bachi_heavy', 'rush_flame_heavy_hissatsu_shinobi_bachi', 'rush_hissatsu_shinobi_bachi_od', 'rush_flame_od_hissatsu_shinobi_bachi', 'rush_hishou_ryuuenjin_light', 'rush_flame_light_hishou_ryuuenjin', 'rush_hishou_ryuuenjin_medium', 'rush_flame_medium_hishou_ryuuenjin', 'rush_hishou_ryuuenjin_heavy', 'rush_flame_heavy_hishou_ryuuenjin', 'rush_hishou_ryuuenjin_od', 'rush_flame_od_hishou_ryuuenjin');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_kachousen_light' AS code, '弱花蝶扇(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_kachousen_holding_light', '弱花蝶扇（ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_flame_light_kachousen', '[焔版]弱花蝶扇(ラッシュ)'
  UNION ALL SELECT 'rush_flame_light_kachousen_holding', '[焔版]弱花蝶扇（ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_kachousen_medium', '中花蝶扇(ラッシュ)'
  UNION ALL SELECT 'rush_kachousen_holding_medium', '中花蝶扇（ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_flame_medium_kachousen', '[焔版]中花蝶扇(ラッシュ)'
  UNION ALL SELECT 'rush_flame_medium_kachousen_holding', '[焔版]中花蝶扇（ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_kachousen_heavy', '強花蝶扇(ラッシュ)'
  UNION ALL SELECT 'rush_kachousen_holding_heavy', '強花蝶扇（ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_flame_heavy_kachousen', '[焔版]強花蝶扇(ラッシュ)'
  UNION ALL SELECT 'rush_flame_heavy_kachousen_holding', '[焔版]強花蝶扇（ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_kachousen_od', 'OD花蝶扇(ラッシュ)'
  UNION ALL SELECT 'rush_kachousen_holding_od', 'OD花蝶扇（ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_flame_od_kachousen', '[焔版]OD花蝶扇(ラッシュ)'
  UNION ALL SELECT 'rush_flame_od_kachousen_holding', '[焔版]OD花蝶扇（ホールド）(ラッシュ)'
  UNION ALL SELECT 'rush_ryuuenbu_light', '弱龍炎舞(ラッシュ)'
  UNION ALL SELECT 'rush_flame_light_ryuuenbu', '[焔版]弱龍炎舞(ラッシュ)'
  UNION ALL SELECT 'rush_ryuuenbu_medium', '中龍炎舞(ラッシュ)'
  UNION ALL SELECT 'rush_flame_medium_ryuuenbu', '[焔版]中龍炎舞(ラッシュ)'
  UNION ALL SELECT 'rush_ryuuenbu_heavy', '強龍炎舞(ラッシュ)'
  UNION ALL SELECT 'rush_flame_heavy_ryuuenbu', '[焔版]強龍炎舞(ラッシュ)'
  UNION ALL SELECT 'rush_ryuuenbu_od', 'OD龍炎舞(ラッシュ)'
  UNION ALL SELECT 'rush_flame_od_ryuuenbu', '[焔版]OD龍炎舞(ラッシュ)'
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_light', '弱必殺忍蜂(ラッシュ)'
  UNION ALL SELECT 'rush_flame_light_hissatsu_shinobi_bachi', '[焔版]弱必殺忍蜂(ラッシュ)'
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_medium', '中必殺忍蜂(ラッシュ)'
  UNION ALL SELECT 'rush_flame_medium_hissatsu_shinobi_bachi', '[焔版]中必殺忍蜂(ラッシュ)'
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_heavy', '強必殺忍蜂(ラッシュ)'
  UNION ALL SELECT 'rush_flame_heavy_hissatsu_shinobi_bachi', '[焔版]強必殺忍蜂(ラッシュ)'
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_od', 'OD必殺忍蜂(ラッシュ)'
  UNION ALL SELECT 'rush_flame_od_hissatsu_shinobi_bachi', '[焔版]OD必殺忍蜂(ラッシュ)'
  UNION ALL SELECT 'rush_hishou_ryuuenjin_light', '弱飛翔龍炎陣(ラッシュ)'
  UNION ALL SELECT 'rush_flame_light_hishou_ryuuenjin', '[焔版]弱飛翔龍炎陣(ラッシュ)'
  UNION ALL SELECT 'rush_hishou_ryuuenjin_medium', '中飛翔龍炎陣(ラッシュ)'
  UNION ALL SELECT 'rush_flame_medium_hishou_ryuuenjin', '[焔版]中飛翔龍炎陣(ラッシュ)'
  UNION ALL SELECT 'rush_hishou_ryuuenjin_heavy', '強飛翔龍炎陣(ラッシュ)'
  UNION ALL SELECT 'rush_flame_heavy_hishou_ryuuenjin', '[焔版]強飛翔龍炎陣(ラッシュ)'
  UNION ALL SELECT 'rush_hishou_ryuuenjin_od', 'OD飛翔龍炎陣(ラッシュ)'
  UNION ALL SELECT 'rush_flame_od_hishou_ryuuenjin', '[焔版]OD飛翔龍炎陣(ラッシュ)'
) AS v
WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== manon (20 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_manege_dore_light' AS code, 'rush_variant' AS category, 2000 AS damage, 21 AS startup, 2 AS active, 71 AS total, NULL AS on_hit, NULL AS on_block, 49 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_manege_dore_medium', 'rush_variant', 2000, 19, 2, 71, NULL, NULL, 51, 0, NULL
  UNION ALL SELECT 'rush_manege_dore_heavy', 'rush_variant', 2000, 16, 2, 71, NULL, NULL, 54, 0, NULL
  UNION ALL SELECT 'rush_manege_dore_od', 'rush_variant', 2000, 19, 2, 71, NULL, NULL, 51, 0, NULL
  UNION ALL SELECT 'rush_rond_point_light', 'rush_variant', 900, 20, 7, 55, 3, -15, 29, 0, NULL
  UNION ALL SELECT 'rush_rond_point_medium', 'rush_variant', 1000, 22, 9, 57, NULL, -14, 27, 0, NULL
  UNION ALL SELECT 'rush_rond_point_heavy', 'rush_variant', 800, 25, 9, 57, NULL, -11, 24, 0, NULL
  UNION ALL SELECT 'rush_rond_point_od', 'rush_variant', 800, 19, 9, 57, NULL, -19, 30, 0, NULL
  UNION ALL SELECT 'rush_degage_light', 'rush_variant', 1000, 27, 16, 78, NULL, -24, 36, 0, NULL
  UNION ALL SELECT 'rush_degage_medium', 'rush_variant', 1200, 27, 24, 72, NULL, -13, 22, 0, NULL
  UNION ALL SELECT 'rush_degage_heavy', 'rush_variant', 1000, 31, 3, 57, 3, -9, 24, 0, NULL
  UNION ALL SELECT 'rush_degage_od', 'rush_variant', 800, 33, 3, 57, 6, -3, 22, 0, NULL
  UNION ALL SELECT 'rush_renverse_light', 'rush_variant', 1350, 33, 2, 71, NULL, -23, 37, 0, NULL
  UNION ALL SELECT 'rush_renverse_medium', 'rush_variant', 1400, 36, 2, 71, NULL, -20, 34, 0, NULL
  UNION ALL SELECT 'rush_renverse_heavy', 'rush_variant', 1500, 40, 2, 71, NULL, -16, 30, 0, NULL
  UNION ALL SELECT 'rush_renverse_od', 'rush_variant', 1500, 36, 2, 71, NULL, -20, 34, 0, NULL
  UNION ALL SELECT 'rush_renverse_feint_light', 'rush_variant', 0, 14, 13, 42, NULL, NULL, 16, 0, NULL
  UNION ALL SELECT 'rush_renverse_feint_medium', 'rush_variant', 0, 14, 14, 43, NULL, NULL, 16, 0, NULL
  UNION ALL SELECT 'rush_renverse_feint_heavy', 'rush_variant', 0, 14, 15, 44, NULL, NULL, 16, 0, NULL
  UNION ALL SELECT 'rush_renverse_feint_od', 'rush_variant', 0, 15, 14, 44, NULL, NULL, 16, 0, NULL
) AS v
WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_manege_dore_light' THEN 'manege_dore_light'
        WHEN 'rush_manege_dore_medium' THEN 'manege_dore_medium'
        WHEN 'rush_manege_dore_heavy' THEN 'manege_dore_heavy'
        WHEN 'rush_manege_dore_od' THEN 'manege_dore_od'
        WHEN 'rush_rond_point_light' THEN 'rond_point_light'
        WHEN 'rush_rond_point_medium' THEN 'rond_point_medium'
        WHEN 'rush_rond_point_heavy' THEN 'rond_point_heavy'
        WHEN 'rush_rond_point_od' THEN 'rond_point_od'
        WHEN 'rush_degage_light' THEN 'degage_light'
        WHEN 'rush_degage_medium' THEN 'degage_medium'
        WHEN 'rush_degage_heavy' THEN 'degage_heavy'
        WHEN 'rush_degage_od' THEN 'degage_od'
        WHEN 'rush_renverse_light' THEN 'renverse_light'
        WHEN 'rush_renverse_medium' THEN 'renverse_medium'
        WHEN 'rush_renverse_heavy' THEN 'renverse_heavy'
        WHEN 'rush_renverse_od' THEN 'renverse_od'
        WHEN 'rush_renverse_feint_light' THEN 'renverse_feint_light'
        WHEN 'rush_renverse_feint_medium' THEN 'renverse_feint_medium'
        WHEN 'rush_renverse_feint_heavy' THEN 'renverse_feint_heavy'
        WHEN 'rush_renverse_feint_od' THEN 'renverse_feint_od'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_manege_dore_light', 'rush_manege_dore_medium', 'rush_manege_dore_heavy', 'rush_manege_dore_od', 'rush_rond_point_light', 'rush_rond_point_medium', 'rush_rond_point_heavy', 'rush_rond_point_od', 'rush_degage_light', 'rush_degage_medium', 'rush_degage_heavy', 'rush_degage_od', 'rush_renverse_light', 'rush_renverse_medium', 'rush_renverse_heavy', 'rush_renverse_od', 'rush_renverse_feint_light', 'rush_renverse_feint_medium', 'rush_renverse_feint_heavy', 'rush_renverse_feint_od');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_manege_dore_light' AS code, '弱マネージュ・ドレ(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_manege_dore_medium', '中マネージュ・ドレ(ラッシュ)'
  UNION ALL SELECT 'rush_manege_dore_heavy', '強マネージュ・ドレ(ラッシュ)'
  UNION ALL SELECT 'rush_manege_dore_od', 'ODマネージュ・ドレ(ラッシュ)'
  UNION ALL SELECT 'rush_rond_point_light', '弱ロン・ポワン(ラッシュ)'
  UNION ALL SELECT 'rush_rond_point_medium', '中ロン・ポワン(ラッシュ)'
  UNION ALL SELECT 'rush_rond_point_heavy', '強ロン・ポワン(ラッシュ)'
  UNION ALL SELECT 'rush_rond_point_od', 'ODロン・ポワン(ラッシュ)'
  UNION ALL SELECT 'rush_degage_light', '弱デガジェ(ラッシュ)'
  UNION ALL SELECT 'rush_degage_medium', '中デガジェ(ラッシュ)'
  UNION ALL SELECT 'rush_degage_heavy', '強デガジェ(ラッシュ)'
  UNION ALL SELECT 'rush_degage_od', 'ODデガジェ(ラッシュ)'
  UNION ALL SELECT 'rush_renverse_light', '弱ランヴェルセ(ラッシュ)'
  UNION ALL SELECT 'rush_renverse_medium', '中ランヴェルセ(ラッシュ)'
  UNION ALL SELECT 'rush_renverse_heavy', '強ランヴェルセ(ラッシュ)'
  UNION ALL SELECT 'rush_renverse_od', 'ODランヴェルセ(ラッシュ)'
  UNION ALL SELECT 'rush_renverse_feint_light', '弱ランヴェルセ(フェイント)(ラッシュ)'
  UNION ALL SELECT 'rush_renverse_feint_medium', '中ランヴェルセ(フェイント)(ラッシュ)'
  UNION ALL SELECT 'rush_renverse_feint_heavy', '強ランヴェルセ(フェイント)(ラッシュ)'
  UNION ALL SELECT 'rush_renverse_feint_od', 'ODランヴェルセ(フェイント)(ラッシュ)'
) AS v
WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== marisa (24 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_gladius_light' AS code, 'rush_variant' AS category, 1200 AS damage, 28 AS startup, 4 AS active, 52 AS total, NULL AS on_hit, -5 AS on_block, 21 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_gladius_holding_light', 'rush_variant', 2400, 41, 4, 64, NULL, 4, 20, 0, NULL
  UNION ALL SELECT 'rush_gladius_medium', 'rush_variant', 1400, 30, 4, 54, NULL, -5, 21, 0, NULL
  UNION ALL SELECT 'rush_gladius_holding_medium', 'rush_variant', 2600, 46, 4, 69, NULL, 4, 20, 0, NULL
  UNION ALL SELECT 'rush_gladius_heavy', 'rush_variant', 1600, 33, 4, 57, NULL, -5, 21, 0, NULL
  UNION ALL SELECT 'rush_gladius_holding_heavy', 'rush_variant', 2800, 52, 4, 75, NULL, 4, 20, 0, NULL
  UNION ALL SELECT 'rush_gladius_od', 'rush_variant', 1700, 30, 4, 54, NULL, -2, 21, 0, NULL
  UNION ALL SELECT 'rush_gladius_holding_od', 'rush_variant', 2900, 46, 4, 69, NULL, 4, 20, 0, NULL
  UNION ALL SELECT 'rush_dimachaerus_1hit_light', 'rush_variant', 600, 23, 4, 56, -3, -16, 30, 0, NULL
  UNION ALL SELECT 'rush_dimachaerus_1hit_medium', 'rush_variant', 700, 27, 4, 60, 0, -16, 30, 0, NULL
  UNION ALL SELECT 'rush_dimachaerus_1hit_heavy', 'rush_variant', 800, 33, 4, 66, NULL, -16, 30, 0, NULL
  UNION ALL SELECT 'rush_dimachaerus_1hit_od', 'rush_variant', 600, 27, 4, 56, NULL, -12, 26, 0, NULL
  UNION ALL SELECT 'rush_phalanx_light', 'rush_variant', 1500, 36, 6, 56, NULL, 3, 15, 0, NULL
  UNION ALL SELECT 'rush_phalanx_medium', 'rush_variant', 1600, 39, 6, 59, NULL, 3, 15, 0, NULL
  UNION ALL SELECT 'rush_phalanx_heavy', 'rush_variant', 1700, 43, 6, 63, NULL, 3, 15, 0, NULL
  UNION ALL SELECT 'rush_phalanx_od', 'rush_variant', 1400, 39, 6, 59, NULL, 4, 15, 0, NULL
  UNION ALL SELECT 'rush_quadriga_light', 'rush_variant', 1400, 31, 4, 58, NULL, -6, 24, 0, NULL
  UNION ALL SELECT 'rush_quadriga_medium', 'rush_variant', 1500, 35, 4, 60, NULL, -4, 22, 0, NULL
  UNION ALL SELECT 'rush_quadriga_heavy', 'rush_variant', 1600, 40, 4, 64, NULL, -3, 21, 0, NULL
  UNION ALL SELECT 'rush_quadriga_od', 'rush_variant', 1500, 35, 4, 62, NULL, -6, 24, 0, NULL
  UNION ALL SELECT 'rush_scutum_od', 'rush_variant', 0, 12, 28, 68, NULL, NULL, 29, 0, NULL
  UNION ALL SELECT 'rush_scutum', 'rush_variant', 0, 14, 26, 65, NULL, NULL, 26, 0, NULL
  UNION ALL SELECT 'rush_scutum_max_holding_od', 'rush_variant', 0, 12, 58, 98, NULL, NULL, 29, 0, NULL
  UNION ALL SELECT 'rush_scutum_max_holding', 'rush_variant', 0, 14, 116, 155, NULL, NULL, 26, 0, NULL
) AS v
WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_gladius_light' THEN 'gladius_light'
        WHEN 'rush_gladius_holding_light' THEN 'gladius_holding_light'
        WHEN 'rush_gladius_medium' THEN 'gladius_medium'
        WHEN 'rush_gladius_holding_medium' THEN 'gladius_holding_medium'
        WHEN 'rush_gladius_heavy' THEN 'gladius_heavy'
        WHEN 'rush_gladius_holding_heavy' THEN 'gladius_holding_heavy'
        WHEN 'rush_gladius_od' THEN 'gladius_od'
        WHEN 'rush_gladius_holding_od' THEN 'gladius_holding_od'
        WHEN 'rush_dimachaerus_1hit_light' THEN 'dimachaerus_1hit_light'
        WHEN 'rush_dimachaerus_1hit_medium' THEN 'dimachaerus_1hit_medium'
        WHEN 'rush_dimachaerus_1hit_heavy' THEN 'dimachaerus_1hit_heavy'
        WHEN 'rush_dimachaerus_1hit_od' THEN 'dimachaerus_1hit_od'
        WHEN 'rush_phalanx_light' THEN 'phalanx_light'
        WHEN 'rush_phalanx_medium' THEN 'phalanx_medium'
        WHEN 'rush_phalanx_heavy' THEN 'phalanx_heavy'
        WHEN 'rush_phalanx_od' THEN 'phalanx_od'
        WHEN 'rush_quadriga_light' THEN 'quadriga_light'
        WHEN 'rush_quadriga_medium' THEN 'quadriga_medium'
        WHEN 'rush_quadriga_heavy' THEN 'quadriga_heavy'
        WHEN 'rush_quadriga_od' THEN 'quadriga_od'
        WHEN 'rush_scutum_od' THEN 'scutum_od'
        WHEN 'rush_scutum' THEN 'scutum'
        WHEN 'rush_scutum_max_holding_od' THEN 'scutum_max_holding_od'
        WHEN 'rush_scutum_max_holding' THEN 'scutum_max_holding'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_gladius_light', 'rush_gladius_holding_light', 'rush_gladius_medium', 'rush_gladius_holding_medium', 'rush_gladius_heavy', 'rush_gladius_holding_heavy', 'rush_gladius_od', 'rush_gladius_holding_od', 'rush_dimachaerus_1hit_light', 'rush_dimachaerus_1hit_medium', 'rush_dimachaerus_1hit_heavy', 'rush_dimachaerus_1hit_od', 'rush_phalanx_light', 'rush_phalanx_medium', 'rush_phalanx_heavy', 'rush_phalanx_od', 'rush_quadriga_light', 'rush_quadriga_medium', 'rush_quadriga_heavy', 'rush_quadriga_od', 'rush_scutum_od', 'rush_scutum', 'rush_scutum_max_holding_od', 'rush_scutum_max_holding');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_gladius_light' AS code, '弱グラディウス(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_gladius_holding_light', '【ホールド】弱グラディウス(ラッシュ)'
  UNION ALL SELECT 'rush_gladius_medium', '中グラディウス(ラッシュ)'
  UNION ALL SELECT 'rush_gladius_holding_medium', '【ホールド】中グラディウス(ラッシュ)'
  UNION ALL SELECT 'rush_gladius_heavy', '強グラディウス(ラッシュ)'
  UNION ALL SELECT 'rush_gladius_holding_heavy', '【ホールド】強グラディウス(ラッシュ)'
  UNION ALL SELECT 'rush_gladius_od', 'ODグラディウス(ラッシュ)'
  UNION ALL SELECT 'rush_gladius_holding_od', '【ホールド】ODグラディウス(ラッシュ)'
  UNION ALL SELECT 'rush_dimachaerus_1hit_light', '弱ディマカイルス(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_dimachaerus_1hit_medium', '中ディマカイルス(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_dimachaerus_1hit_heavy', '強ディマカイルス(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_dimachaerus_1hit_od', 'ODディマカイルス(単発)(ラッシュ)'
  UNION ALL SELECT 'rush_phalanx_light', '弱ファランクス(ラッシュ)'
  UNION ALL SELECT 'rush_phalanx_medium', '中ファランクス(ラッシュ)'
  UNION ALL SELECT 'rush_phalanx_heavy', '強ファランクス(ラッシュ)'
  UNION ALL SELECT 'rush_phalanx_od', 'ODファランクス(ラッシュ)'
  UNION ALL SELECT 'rush_quadriga_light', '弱クアドリガ(ラッシュ)'
  UNION ALL SELECT 'rush_quadriga_medium', '中クアドリガ(ラッシュ)'
  UNION ALL SELECT 'rush_quadriga_heavy', '強クアドリガ(ラッシュ)'
  UNION ALL SELECT 'rush_quadriga_od', 'ODクアドリガ(ラッシュ)'
  UNION ALL SELECT 'rush_scutum_od', 'ODスクトゥム(ラッシュ)'
  UNION ALL SELECT 'rush_scutum', 'スクトゥム(ラッシュ)'
  UNION ALL SELECT 'rush_scutum_max_holding_od', '【最大ホールド】ODスクトゥム(ラッシュ)'
  UNION ALL SELECT 'rush_scutum_max_holding', '【最大ホールド】スクトゥム(ラッシュ)'
) AS v
WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== rashid (31 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_spinning_mixer_light' AS code, 'rush_variant' AS category, 700 AS damage, 19 AS startup, 16 AS active, 58 AS total, 2 AS on_hit, -3 AS on_block, 24 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_buffed_light_spinning_mixer', 'rush_variant', 1000, 17, 54, 85, 4, 2, 15, 0, NULL
  UNION ALL SELECT 'rush_spinning_mixer_medium', 'rush_variant', 800, 19, 19, 85, NULL, -45, 48, 0, NULL
  UNION ALL SELECT 'rush_buffed_medium_spinning_mixer', 'rush_variant', 1400, 16, 55, 131, NULL, -83, 61, 0, NULL
  UNION ALL SELECT 'rush_spinning_mixer_heavy', 'rush_variant', 1200, 17, 34, 88, NULL, -55, 38, 0, NULL
  UNION ALL SELECT 'rush_buffed_heavy_spinning_mixer', 'rush_variant', 1800, 16, 47, 115, NULL, -83, 53, 0, NULL
  UNION ALL SELECT 'rush_spinning_mixer_od', 'rush_variant', 1400, 17, 43, 121, NULL, -53, 62, 0, NULL
  UNION ALL SELECT 'rush_buffed_od_spinning_mixer', 'rush_variant', 1400, 15, 56, 130, NULL, -77, 60, 0, NULL
  UNION ALL SELECT 'rush_eagle_spike_light', 'rush_variant', 1100, 26, 13, 69, NULL, -36, 31, 0, NULL
  UNION ALL SELECT 'rush_buffed_light_eagle_spike', 'rush_variant', 1300, 25, 13, 70, NULL, -24, 33, 0, NULL
  UNION ALL SELECT 'rush_eagle_spike_medium', 'rush_variant', 1300, 32, 13, 70, NULL, -36, 26, 0, NULL
  UNION ALL SELECT 'rush_buffed_medium_eagle_spike', 'rush_variant', 1300, 28, 15, 92, NULL, -15, 50, 0, NULL
  UNION ALL SELECT 'rush_eagle_spike_heavy', 'rush_variant', 1500, 37, 13, 76, NULL, -36, 27, 0, NULL
  UNION ALL SELECT 'rush_buffed_heavy_eagle_spike', 'rush_variant', 1500, 28, 15, 92, NULL, -15, 50, 0, NULL
  UNION ALL SELECT 'rush_eagle_spike_od', 'rush_variant', 1000, 32, 13, 70, NULL, -36, 26, 0, NULL
  UNION ALL SELECT 'rush_buffed_od_eagle_spike', 'rush_variant', 1300, 29, 14, 67, NULL, -24, 25, 0, NULL
  UNION ALL SELECT 'rush_whirlwind_shot_light', 'rush_variant', 600, 28, 36, 63, -1, -9, 0, 0, NULL
  UNION ALL SELECT 'rush_whirlwind_shot_holding_light', 'rush_variant', 900, 45, 36, 80, 5, 0, 0, 0, NULL
  UNION ALL SELECT 'rush_whirlwind_shot_max_holding_light', 'rush_variant', 1000, 64, 36, 99, 16, 8, 0, 0, NULL
  UNION ALL SELECT 'rush_whirlwind_shot_medium', 'rush_variant', 600, 28, 36, 63, -1, -9, 0, 0, NULL
  UNION ALL SELECT 'rush_whirlwind_shot_holding_medium', 'rush_variant', 900, 45, 36, 80, 5, 0, 0, 0, NULL
  UNION ALL SELECT 'rush_whirlwind_shot_max_holding_medium', 'rush_variant', 1000, 64, 36, 99, 16, 8, 0, 0, NULL
  UNION ALL SELECT 'rush_whirlwind_shot_heavy', 'rush_variant', 600, 28, 36, 63, -1, -9, 0, 0, NULL
  UNION ALL SELECT 'rush_whirlwind_shot_holding_heavy', 'rush_variant', 900, 45, 36, 80, 5, 0, 0, 0, NULL
  UNION ALL SELECT 'rush_whirlwind_shot_max_holding_heavy', 'rush_variant', 1000, 64, 36, 99, 16, 8, 0, 0, NULL
  UNION ALL SELECT 'rush_whirlwind_shot_od', 'rush_variant', 700, 28, 36, 63, NULL, -2, 0, 0, NULL
  UNION ALL SELECT 'rush_whirlwind_shot_holding_od', 'rush_variant', 1200, 49, 36, 84, NULL, 10, 0, 0, NULL
  UNION ALL SELECT 'rush_arabian_cyclone_light', 'rush_variant', 800, 26, 19, 58, 2, -6, 14, 0, NULL
  UNION ALL SELECT 'rush_arabian_cyclone_medium', 'rush_variant', 900, 31, 19, 61, 4, -4, 12, 0, NULL
  UNION ALL SELECT 'rush_arabian_cyclone_heavy', 'rush_variant', 1000, 38, 19, 80, NULL, -2, 24, 0, NULL
  UNION ALL SELECT 'rush_arabian_cyclone_od', 'rush_variant', 800, 31, 30, 60, NULL, -10, 0, 0, NULL
) AS v
WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_spinning_mixer_light' THEN 'spinning_mixer_light'
        WHEN 'rush_buffed_light_spinning_mixer' THEN 'buffed_light_spinning_mixer'
        WHEN 'rush_spinning_mixer_medium' THEN 'spinning_mixer_medium'
        WHEN 'rush_buffed_medium_spinning_mixer' THEN 'buffed_medium_spinning_mixer'
        WHEN 'rush_spinning_mixer_heavy' THEN 'spinning_mixer_heavy'
        WHEN 'rush_buffed_heavy_spinning_mixer' THEN 'buffed_heavy_spinning_mixer'
        WHEN 'rush_spinning_mixer_od' THEN 'spinning_mixer_od'
        WHEN 'rush_buffed_od_spinning_mixer' THEN 'buffed_od_spinning_mixer'
        WHEN 'rush_eagle_spike_light' THEN 'eagle_spike_light'
        WHEN 'rush_buffed_light_eagle_spike' THEN 'buffed_light_eagle_spike'
        WHEN 'rush_eagle_spike_medium' THEN 'eagle_spike_medium'
        WHEN 'rush_buffed_medium_eagle_spike' THEN 'buffed_medium_eagle_spike'
        WHEN 'rush_eagle_spike_heavy' THEN 'eagle_spike_heavy'
        WHEN 'rush_buffed_heavy_eagle_spike' THEN 'buffed_heavy_eagle_spike'
        WHEN 'rush_eagle_spike_od' THEN 'eagle_spike_od'
        WHEN 'rush_buffed_od_eagle_spike' THEN 'buffed_od_eagle_spike'
        WHEN 'rush_whirlwind_shot_light' THEN 'whirlwind_shot_light'
        WHEN 'rush_whirlwind_shot_holding_light' THEN 'whirlwind_shot_holding_light'
        WHEN 'rush_whirlwind_shot_max_holding_light' THEN 'whirlwind_shot_max_holding_light'
        WHEN 'rush_whirlwind_shot_medium' THEN 'whirlwind_shot_medium'
        WHEN 'rush_whirlwind_shot_holding_medium' THEN 'whirlwind_shot_holding_medium'
        WHEN 'rush_whirlwind_shot_max_holding_medium' THEN 'whirlwind_shot_max_holding_medium'
        WHEN 'rush_whirlwind_shot_heavy' THEN 'whirlwind_shot_heavy'
        WHEN 'rush_whirlwind_shot_holding_heavy' THEN 'whirlwind_shot_holding_heavy'
        WHEN 'rush_whirlwind_shot_max_holding_heavy' THEN 'whirlwind_shot_max_holding_heavy'
        WHEN 'rush_whirlwind_shot_od' THEN 'whirlwind_shot_od'
        WHEN 'rush_whirlwind_shot_holding_od' THEN 'whirlwind_shot_holding_od'
        WHEN 'rush_arabian_cyclone_light' THEN 'arabian_cyclone_light'
        WHEN 'rush_arabian_cyclone_medium' THEN 'arabian_cyclone_medium'
        WHEN 'rush_arabian_cyclone_heavy' THEN 'arabian_cyclone_heavy'
        WHEN 'rush_arabian_cyclone_od' THEN 'arabian_cyclone_od'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_spinning_mixer_light', 'rush_buffed_light_spinning_mixer', 'rush_spinning_mixer_medium', 'rush_buffed_medium_spinning_mixer', 'rush_spinning_mixer_heavy', 'rush_buffed_heavy_spinning_mixer', 'rush_spinning_mixer_od', 'rush_buffed_od_spinning_mixer', 'rush_eagle_spike_light', 'rush_buffed_light_eagle_spike', 'rush_eagle_spike_medium', 'rush_buffed_medium_eagle_spike', 'rush_eagle_spike_heavy', 'rush_buffed_heavy_eagle_spike', 'rush_eagle_spike_od', 'rush_buffed_od_eagle_spike', 'rush_whirlwind_shot_light', 'rush_whirlwind_shot_holding_light', 'rush_whirlwind_shot_max_holding_light', 'rush_whirlwind_shot_medium', 'rush_whirlwind_shot_holding_medium', 'rush_whirlwind_shot_max_holding_medium', 'rush_whirlwind_shot_heavy', 'rush_whirlwind_shot_holding_heavy', 'rush_whirlwind_shot_max_holding_heavy', 'rush_whirlwind_shot_od', 'rush_whirlwind_shot_holding_od', 'rush_arabian_cyclone_light', 'rush_arabian_cyclone_medium', 'rush_arabian_cyclone_heavy', 'rush_arabian_cyclone_od');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_spinning_mixer_light' AS code, '弱スピニング・ミキサー(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_buffed_light_spinning_mixer', '【強化】弱スピニング・ミキサー(ラッシュ)'
  UNION ALL SELECT 'rush_spinning_mixer_medium', '中スピニング・ミキサー(ラッシュ)'
  UNION ALL SELECT 'rush_buffed_medium_spinning_mixer', '【強化】中スピニング・ミキサー(ラッシュ)'
  UNION ALL SELECT 'rush_spinning_mixer_heavy', '強スピニング・ミキサー(ラッシュ)'
  UNION ALL SELECT 'rush_buffed_heavy_spinning_mixer', '【強化】強スピニング・ミキサー(ラッシュ)'
  UNION ALL SELECT 'rush_spinning_mixer_od', 'ODスピニング・ミキサー(ラッシュ)'
  UNION ALL SELECT 'rush_buffed_od_spinning_mixer', '【強化】ODスピニング・ミキサー(ラッシュ)'
  UNION ALL SELECT 'rush_eagle_spike_light', '弱イーグル・スパイク(ラッシュ)'
  UNION ALL SELECT 'rush_buffed_light_eagle_spike', '【強化】弱イーグル・スパイク(ラッシュ)'
  UNION ALL SELECT 'rush_eagle_spike_medium', '中イーグル・スパイク(ラッシュ)'
  UNION ALL SELECT 'rush_buffed_medium_eagle_spike', '【強化】中イーグル・スパイク(ラッシュ)'
  UNION ALL SELECT 'rush_eagle_spike_heavy', '強イーグル・スパイク(ラッシュ)'
  UNION ALL SELECT 'rush_buffed_heavy_eagle_spike', '【強化】強イーグル・スパイク(ラッシュ)'
  UNION ALL SELECT 'rush_eagle_spike_od', 'ODイーグル・スパイク(ラッシュ)'
  UNION ALL SELECT 'rush_buffed_od_eagle_spike', '【強化】ODイーグル・スパイク(ラッシュ)'
  UNION ALL SELECT 'rush_whirlwind_shot_light', '弱ワールウインド・ショット(ラッシュ)'
  UNION ALL SELECT 'rush_whirlwind_shot_holding_light', '【ホールド】弱ワールウインド・ショット(ラッシュ)'
  UNION ALL SELECT 'rush_whirlwind_shot_max_holding_light', '【最大ホールド】弱ワールウインド・ショット(ラッシュ)'
  UNION ALL SELECT 'rush_whirlwind_shot_medium', '中ワールウインド・ショット(ラッシュ)'
  UNION ALL SELECT 'rush_whirlwind_shot_holding_medium', '【ホールド】中ワールウインド・ショット(ラッシュ)'
  UNION ALL SELECT 'rush_whirlwind_shot_max_holding_medium', '【最大ホールド】中ワールウインド・ショット(ラッシュ)'
  UNION ALL SELECT 'rush_whirlwind_shot_heavy', '強ワールウインド・ショット(ラッシュ)'
  UNION ALL SELECT 'rush_whirlwind_shot_holding_heavy', '【ホールド】強ワールウインド・ショット(ラッシュ)'
  UNION ALL SELECT 'rush_whirlwind_shot_max_holding_heavy', '【最大ホールド】強ワールウインド・ショット(ラッシュ)'
  UNION ALL SELECT 'rush_whirlwind_shot_od', 'ODワールウインド・ショット(ラッシュ)'
  UNION ALL SELECT 'rush_whirlwind_shot_holding_od', '【ホールド】ODワールウインド・ショット(ラッシュ)'
  UNION ALL SELECT 'rush_arabian_cyclone_light', '弱アラビアン・サイクロン(ラッシュ)'
  UNION ALL SELECT 'rush_arabian_cyclone_medium', '中アラビアン・サイクロン(ラッシュ)'
  UNION ALL SELECT 'rush_arabian_cyclone_heavy', '強アラビアン・サイクロン(ラッシュ)'
  UNION ALL SELECT 'rush_arabian_cyclone_od', 'ODアラビアン・サイクロン(ラッシュ)'
) AS v
WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== ryu (25 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_hadoken_light' AS code, 'rush_variant' AS category, 700 AS damage, 27 AS startup, 32 AS active, 58 AS total, 2 AS on_hit, -5 AS on_block, 0 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_hadoken_medium', 'rush_variant', 700, 25, 34, 58, 0, -7, 0, 0, NULL
  UNION ALL SELECT 'rush_hadoken_heavy', 'rush_variant', 700, 23, 36, 58, -2, -9, 0, 0, NULL
  UNION ALL SELECT 'rush_denjin_charge_hadoken', 'rush_variant', 1000, 23, 25, 51, NULL, -1, 4, 0, NULL
  UNION ALL SELECT 'rush_hadoken_od', 'rush_variant', 1000, 23, 29, 51, NULL, -1, 0, 0, NULL
  UNION ALL SELECT 'rush_denjin_charge_od_hadoken', 'rush_variant', 1200, 23, 24, 49, NULL, 2, 3, 0, NULL
  UNION ALL SELECT 'rush_shoryuken_light', 'rush_variant', 1100, 16, 10, 58, NULL, -23, 33, 0, NULL
  UNION ALL SELECT 'rush_shoryuken_medium', 'rush_variant', 1200, 17, 10, 68, NULL, -32, 42, 0, NULL
  UNION ALL SELECT 'rush_shoryuken_heavy', 'rush_variant', 1400, 18, 10, 73, NULL, -36, 46, 0, NULL
  UNION ALL SELECT 'rush_shoryuken_od', 'rush_variant', 1600, 17, 10, 78, NULL, -40, 52, 0, NULL
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_light', 'rush_variant', 900, 23, 3, 57, NULL, -15, 32, 0, NULL
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_medium', 'rush_variant', 1000, 25, 17, 72, NULL, -13, 31, 0, NULL
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_heavy', 'rush_variant', 1200, 27, 32, 89, NULL, -13, 31, 0, NULL
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_od', 'rush_variant', 1000, 24, 25, 71, NULL, -14, 23, 0, NULL
  UNION ALL SELECT 'rush_high_blade_kick_light', 'rush_variant', 1100, 25, 6, 52, NULL, -11, 22, 0, NULL
  UNION ALL SELECT 'rush_high_blade_kick_medium', 'rush_variant', 1200, 29, 9, 59, NULL, -8, 22, 0, NULL
  UNION ALL SELECT 'rush_high_blade_kick_heavy', 'rush_variant', 1300, 38, 9, 61, NULL, -3, 15, 0, NULL
  UNION ALL SELECT 'rush_high_blade_kick_od', 'rush_variant', 800, 28, 5, 65, NULL, -18, 33, 0, NULL
  UNION ALL SELECT 'rush_hashogeki_light', 'rush_variant', 700, 23, 6, 46, 2, -3, 18, 0, NULL
  UNION ALL SELECT 'rush_hashogeki_medium', 'rush_variant', 800, 30, 6, 52, 2, -6, 17, 0, NULL
  UNION ALL SELECT 'rush_hashogeki_heavy', 'rush_variant', 800, 41, 6, 65, NULL, 2, 19, 0, NULL
  UNION ALL SELECT 'rush_denjin_charge_hashogeki', 'rush_variant', 800, 31, 6, 55, NULL, 3, 19, 0, NULL
  UNION ALL SELECT 'rush_hashogeki_od', 'rush_variant', 1100, 29, 6, 54, 3, 3, 20, 0, NULL
  UNION ALL SELECT 'rush_denjin_charge_od_hashogeki', 'rush_variant', 800, 29, 6, 53, NULL, 4, 19, 0, NULL
  UNION ALL SELECT 'rush_denjin_charge', 'rush_variant', 0, 12, 52, 63, NULL, NULL, 0, 0, NULL
) AS v
WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_hadoken_light' THEN 'hadoken_light'
        WHEN 'rush_hadoken_medium' THEN 'hadoken_medium'
        WHEN 'rush_hadoken_heavy' THEN 'hadoken_heavy'
        WHEN 'rush_denjin_charge_hadoken' THEN 'denjin_charge_hadoken'
        WHEN 'rush_hadoken_od' THEN 'hadoken_od'
        WHEN 'rush_denjin_charge_od_hadoken' THEN 'denjin_charge_od_hadoken'
        WHEN 'rush_shoryuken_light' THEN 'shoryuken_light'
        WHEN 'rush_shoryuken_medium' THEN 'shoryuken_medium'
        WHEN 'rush_shoryuken_heavy' THEN 'shoryuken_heavy'
        WHEN 'rush_shoryuken_od' THEN 'shoryuken_od'
        WHEN 'rush_tatsumaki_senpu_kyaku_light' THEN 'tatsumaki_senpu_kyaku_light'
        WHEN 'rush_tatsumaki_senpu_kyaku_medium' THEN 'tatsumaki_senpu_kyaku_medium'
        WHEN 'rush_tatsumaki_senpu_kyaku_heavy' THEN 'tatsumaki_senpu_kyaku_heavy'
        WHEN 'rush_tatsumaki_senpu_kyaku_od' THEN 'tatsumaki_senpu_kyaku_od'
        WHEN 'rush_high_blade_kick_light' THEN 'high_blade_kick_light'
        WHEN 'rush_high_blade_kick_medium' THEN 'high_blade_kick_medium'
        WHEN 'rush_high_blade_kick_heavy' THEN 'high_blade_kick_heavy'
        WHEN 'rush_high_blade_kick_od' THEN 'high_blade_kick_od'
        WHEN 'rush_hashogeki_light' THEN 'hashogeki_light'
        WHEN 'rush_hashogeki_medium' THEN 'hashogeki_medium'
        WHEN 'rush_hashogeki_heavy' THEN 'hashogeki_heavy'
        WHEN 'rush_denjin_charge_hashogeki' THEN 'denjin_charge_hashogeki'
        WHEN 'rush_hashogeki_od' THEN 'hashogeki_od'
        WHEN 'rush_denjin_charge_od_hashogeki' THEN 'denjin_charge_od_hashogeki'
        WHEN 'rush_denjin_charge' THEN 'denjin_charge'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_hadoken_light', 'rush_hadoken_medium', 'rush_hadoken_heavy', 'rush_denjin_charge_hadoken', 'rush_hadoken_od', 'rush_denjin_charge_od_hadoken', 'rush_shoryuken_light', 'rush_shoryuken_medium', 'rush_shoryuken_heavy', 'rush_shoryuken_od', 'rush_tatsumaki_senpu_kyaku_light', 'rush_tatsumaki_senpu_kyaku_medium', 'rush_tatsumaki_senpu_kyaku_heavy', 'rush_tatsumaki_senpu_kyaku_od', 'rush_high_blade_kick_light', 'rush_high_blade_kick_medium', 'rush_high_blade_kick_heavy', 'rush_high_blade_kick_od', 'rush_hashogeki_light', 'rush_hashogeki_medium', 'rush_hashogeki_heavy', 'rush_denjin_charge_hashogeki', 'rush_hashogeki_od', 'rush_denjin_charge_od_hashogeki', 'rush_denjin_charge');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_hadoken_light' AS code, '弱波動拳(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_hadoken_medium', '中波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_hadoken_heavy', '強波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_denjin_charge_hadoken', '[電刃錬気]波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_hadoken_od', 'OD波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_denjin_charge_od_hadoken', '[電刃錬気]OD波動拳(ラッシュ)'
  UNION ALL SELECT 'rush_shoryuken_light', '弱昇龍拳(ラッシュ)'
  UNION ALL SELECT 'rush_shoryuken_medium', '中昇龍拳(ラッシュ)'
  UNION ALL SELECT 'rush_shoryuken_heavy', '強昇龍拳(ラッシュ)'
  UNION ALL SELECT 'rush_shoryuken_od', 'OD昇龍拳(ラッシュ)'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_light', '弱竜巻旋風脚(ラッシュ)'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_medium', '中竜巻旋風脚(ラッシュ)'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_heavy', '強竜巻旋風脚(ラッシュ)'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_od', 'OD竜巻旋風脚(ラッシュ)'
  UNION ALL SELECT 'rush_high_blade_kick_light', '弱上段足刀蹴り(ラッシュ)'
  UNION ALL SELECT 'rush_high_blade_kick_medium', '中上段足刀蹴り(ラッシュ)'
  UNION ALL SELECT 'rush_high_blade_kick_heavy', '強上段足刀蹴り(ラッシュ)'
  UNION ALL SELECT 'rush_high_blade_kick_od', 'OD上段足刀蹴り(ラッシュ)'
  UNION ALL SELECT 'rush_hashogeki_light', '弱波掌撃(ラッシュ)'
  UNION ALL SELECT 'rush_hashogeki_medium', '中波掌撃(ラッシュ)'
  UNION ALL SELECT 'rush_hashogeki_heavy', '強波掌撃(ラッシュ)'
  UNION ALL SELECT 'rush_denjin_charge_hashogeki', '[電刃錬気]波掌撃(ラッシュ)'
  UNION ALL SELECT 'rush_hashogeki_od', 'OD波掌撃(ラッシュ)'
  UNION ALL SELECT 'rush_denjin_charge_od_hashogeki', '[電刃錬気]OD波掌撃(ラッシュ)'
  UNION ALL SELECT 'rush_denjin_charge', '電刃錬気(ラッシュ)'
) AS v
WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== sagat (18 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_low_tiger_shot' AS code, 'rush_variant' AS category, 600 AS damage, 25 AS startup, 37 AS active, 61 AS total, -3 AS on_hit, -7 AS on_block, 0 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_low_tiger_shot_od', 'rush_variant', 800, 23, 33, 55, NULL, -1, 0, 0, NULL
  UNION ALL SELECT 'rush_high_tiger_shot_medium', 'rush_variant', 700, 27, 27, 53, 3, 3, 0, 0, NULL
  UNION ALL SELECT 'rush_high_tiger_shot_heavy', 'rush_variant', 700, 23, 31, 53, -1, -1, 0, 0, NULL
  UNION ALL SELECT 'rush_high_tiger_shot_od', 'rush_variant', 1000, 32, 28, 59, NULL, 6, 0, 0, NULL
  UNION ALL SELECT 'rush_tiger_uppercut_light', 'rush_variant', 1100, 16, 10, 72, NULL, -37, 47, 0, NULL
  UNION ALL SELECT 'rush_tiger_uppercut_medium', 'rush_variant', 1400, 21, 10, 85, NULL, -45, 55, 0, NULL
  UNION ALL SELECT 'rush_tiger_uppercut_heavy', 'rush_variant', 1600, 29, 10, 93, NULL, -45, 55, 0, NULL
  UNION ALL SELECT 'rush_tiger_uppercut_holding_heavy', 'rush_variant', 2800, 46, 10, 110, NULL, -45, 55, 0, NULL
  UNION ALL SELECT 'rush_tiger_uppercut_od', 'rush_variant', 1600, 19, 12, 83, NULL, -43, 53, 0, NULL
  UNION ALL SELECT 'rush_tiger_knee_crush_light', 'rush_variant', 800, 25, 11, 53, NULL, -8, 18, 0, NULL
  UNION ALL SELECT 'rush_tiger_knee_crush_medium', 'rush_variant', 1000, 29, 11, 57, NULL, -7, 18, 0, NULL
  UNION ALL SELECT 'rush_tiger_knee_crush_heavy', 'rush_variant', 1400, 33, 19, 69, NULL, -5, 18, 0, NULL
  UNION ALL SELECT 'rush_tiger_knee_crush_od', 'rush_variant', 1600, 30, 18, 65, NULL, -2, 18, 0, NULL
  UNION ALL SELECT 'rush_tiger_nexus_light', 'rush_variant', 500, 28, 3, 53, 2, -5, 23, 0, NULL
  UNION ALL SELECT 'rush_tiger_nexus_medium', 'rush_variant', 500, 31, 3, 56, 2, -5, 23, 0, NULL
  UNION ALL SELECT 'rush_tiger_nexus_heavy', 'rush_variant', 500, 39, 8, 66, 4, -3, 20, 0, NULL
  UNION ALL SELECT 'rush_tiger_nexus_od', 'rush_variant', 500, 34, 8, 61, 4, -3, 20, 0, NULL
) AS v
WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_low_tiger_shot' THEN 'low_tiger_shot'
        WHEN 'rush_low_tiger_shot_od' THEN 'low_tiger_shot_od'
        WHEN 'rush_high_tiger_shot_medium' THEN 'high_tiger_shot_medium'
        WHEN 'rush_high_tiger_shot_heavy' THEN 'high_tiger_shot_heavy'
        WHEN 'rush_high_tiger_shot_od' THEN 'high_tiger_shot_od'
        WHEN 'rush_tiger_uppercut_light' THEN 'tiger_uppercut_light'
        WHEN 'rush_tiger_uppercut_medium' THEN 'tiger_uppercut_medium'
        WHEN 'rush_tiger_uppercut_heavy' THEN 'tiger_uppercut_heavy'
        WHEN 'rush_tiger_uppercut_holding_heavy' THEN 'tiger_uppercut_holding_heavy'
        WHEN 'rush_tiger_uppercut_od' THEN 'tiger_uppercut_od'
        WHEN 'rush_tiger_knee_crush_light' THEN 'tiger_knee_crush_light'
        WHEN 'rush_tiger_knee_crush_medium' THEN 'tiger_knee_crush_medium'
        WHEN 'rush_tiger_knee_crush_heavy' THEN 'tiger_knee_crush_heavy'
        WHEN 'rush_tiger_knee_crush_od' THEN 'tiger_knee_crush_od'
        WHEN 'rush_tiger_nexus_light' THEN 'tiger_nexus_light'
        WHEN 'rush_tiger_nexus_medium' THEN 'tiger_nexus_medium'
        WHEN 'rush_tiger_nexus_heavy' THEN 'tiger_nexus_heavy'
        WHEN 'rush_tiger_nexus_od' THEN 'tiger_nexus_od'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_low_tiger_shot', 'rush_low_tiger_shot_od', 'rush_high_tiger_shot_medium', 'rush_high_tiger_shot_heavy', 'rush_high_tiger_shot_od', 'rush_tiger_uppercut_light', 'rush_tiger_uppercut_medium', 'rush_tiger_uppercut_heavy', 'rush_tiger_uppercut_holding_heavy', 'rush_tiger_uppercut_od', 'rush_tiger_knee_crush_light', 'rush_tiger_knee_crush_medium', 'rush_tiger_knee_crush_heavy', 'rush_tiger_knee_crush_od', 'rush_tiger_nexus_light', 'rush_tiger_nexus_medium', 'rush_tiger_nexus_heavy', 'rush_tiger_nexus_od');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_low_tiger_shot' AS code, 'グランドタイガーショット(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_low_tiger_shot_od', 'ODグランドタイガーショット(ラッシュ)'
  UNION ALL SELECT 'rush_high_tiger_shot_medium', '中タイガーショット(ラッシュ)'
  UNION ALL SELECT 'rush_high_tiger_shot_heavy', '強タイガーショット(ラッシュ)'
  UNION ALL SELECT 'rush_high_tiger_shot_od', 'ODタイガーショット(ラッシュ)'
  UNION ALL SELECT 'rush_tiger_uppercut_light', '弱タイガーアッパーカット(ラッシュ)'
  UNION ALL SELECT 'rush_tiger_uppercut_medium', '中タイガーアッパーカット(ラッシュ)'
  UNION ALL SELECT 'rush_tiger_uppercut_heavy', '強タイガーアッパーカット(ラッシュ)'
  UNION ALL SELECT 'rush_tiger_uppercut_holding_heavy', '【ホールド】強タイガーアッパーカット(ラッシュ)'
  UNION ALL SELECT 'rush_tiger_uppercut_od', 'ODタイガーアッパーカット(ラッシュ)'
  UNION ALL SELECT 'rush_tiger_knee_crush_light', '弱タイガーニークラッシュ(ラッシュ)'
  UNION ALL SELECT 'rush_tiger_knee_crush_medium', '中タイガーニークラッシュ(ラッシュ)'
  UNION ALL SELECT 'rush_tiger_knee_crush_heavy', '強タイガーニークラッシュ(ラッシュ)'
  UNION ALL SELECT 'rush_tiger_knee_crush_od', 'ODタイガーニークラッシュ(ラッシュ)'
  UNION ALL SELECT 'rush_tiger_nexus_light', '弱タイガーネクサス(ラッシュ)'
  UNION ALL SELECT 'rush_tiger_nexus_medium', '中タイガーネクサス(ラッシュ)'
  UNION ALL SELECT 'rush_tiger_nexus_heavy', '強タイガーネクサス(ラッシュ)'
  UNION ALL SELECT 'rush_tiger_nexus_od', 'ODタイガーネクサス(ラッシュ)'
) AS v
WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== terry (21 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_power_wave_light' AS code, 'rush_variant' AS category, 600 AS damage, 25 AS startup, 36 AS active, 60 AS total, -3 AS on_hit, -9 AS on_block, 0 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_power_wave_medium', 'rush_variant', 700, 27, 14, 59, 0, -6, 19, 0, NULL
  UNION ALL SELECT 'rush_power_wave_od', 'rush_variant', 800, 26, 29, 54, 2, -2, 0, 0, NULL
  UNION ALL SELECT 'rush_round_wave', 'rush_variant', 900, 40, 9, 62, 8, 5, 14, 0, NULL
  UNION ALL SELECT 'rush_power_charge_light', 'rush_variant', 700, 25, 5, 53, 3, -9, 24, 0, NULL
  UNION ALL SELECT 'rush_power_charge_medium', 'rush_variant', 800, 31, 6, 59, NULL, -11, 23, 0, NULL
  UNION ALL SELECT 'rush_power_charge_heavy', 'rush_variant', 800, 36, 9, 71, NULL, -16, 27, 0, NULL
  UNION ALL SELECT 'rush_power_charge_od', 'rush_variant', 800, 30, 8, 61, NULL, -14, 24, 0, NULL
  UNION ALL SELECT 'rush_quick_burn', 'rush_variant', 900, 21, 14, 57, NULL, -5, 23, 0, NULL
  UNION ALL SELECT 'rush_quick_burn_od', 'rush_variant', 1400, 21, 14, 57, NULL, -5, 23, 0, NULL
  UNION ALL SELECT 'rush_burning_knuckle_medium', 'rush_variant', 1000, 25, 9, 53, NULL, -6, 20, 0, NULL
  UNION ALL SELECT 'rush_burning_knuckle_heavy', 'rush_variant', 1200, 34, 14, 64, NULL, -8, 17, 0, NULL
  UNION ALL SELECT 'rush_burning_knuckle_od', 'rush_variant', 1400, 30, 14, 60, NULL, -8, 17, 0, NULL
  UNION ALL SELECT 'rush_crack_shoot_light', 'rush_variant', 700, 27, 4, 48, 1, -3, 18, 0, NULL
  UNION ALL SELECT 'rush_crack_shoot_medium', 'rush_variant', 900, 28, 7, 52, 3, -3, 18, 0, NULL
  UNION ALL SELECT 'rush_crack_shoot_heavy', 'rush_variant', 1100, 34, 11, 63, NULL, -1, 19, 0, NULL
  UNION ALL SELECT 'rush_crack_shoot_od', 'rush_variant', 1200, 31, 4, 53, NULL, -2, 19, 0, NULL
  UNION ALL SELECT 'rush_rising_tackle_light', 'rush_variant', 1000, 16, 10, 58, NULL, -23, 33, 0, NULL
  UNION ALL SELECT 'rush_rising_tackle_medium', 'rush_variant', 1200, 17, 10, 66, NULL, -26, 40, 0, NULL
  UNION ALL SELECT 'rush_rising_tackle_heavy', 'rush_variant', 1300, 18, 20, 79, NULL, -36, 42, 0, NULL
  UNION ALL SELECT 'rush_rising_tackle_od', 'rush_variant', 1600, 17, 15, 80, NULL, -42, 49, 0, NULL
) AS v
WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_power_wave_light' THEN 'power_wave_light'
        WHEN 'rush_power_wave_medium' THEN 'power_wave_medium'
        WHEN 'rush_power_wave_od' THEN 'power_wave_od'
        WHEN 'rush_round_wave' THEN 'round_wave'
        WHEN 'rush_power_charge_light' THEN 'power_charge_light'
        WHEN 'rush_power_charge_medium' THEN 'power_charge_medium'
        WHEN 'rush_power_charge_heavy' THEN 'power_charge_heavy'
        WHEN 'rush_power_charge_od' THEN 'power_charge_od'
        WHEN 'rush_quick_burn' THEN 'quick_burn'
        WHEN 'rush_quick_burn_od' THEN 'quick_burn_od'
        WHEN 'rush_burning_knuckle_medium' THEN 'burning_knuckle_medium'
        WHEN 'rush_burning_knuckle_heavy' THEN 'burning_knuckle_heavy'
        WHEN 'rush_burning_knuckle_od' THEN 'burning_knuckle_od'
        WHEN 'rush_crack_shoot_light' THEN 'crack_shoot_light'
        WHEN 'rush_crack_shoot_medium' THEN 'crack_shoot_medium'
        WHEN 'rush_crack_shoot_heavy' THEN 'crack_shoot_heavy'
        WHEN 'rush_crack_shoot_od' THEN 'crack_shoot_od'
        WHEN 'rush_rising_tackle_light' THEN 'rising_tackle_light'
        WHEN 'rush_rising_tackle_medium' THEN 'rising_tackle_medium'
        WHEN 'rush_rising_tackle_heavy' THEN 'rising_tackle_heavy'
        WHEN 'rush_rising_tackle_od' THEN 'rising_tackle_od'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_power_wave_light', 'rush_power_wave_medium', 'rush_power_wave_od', 'rush_round_wave', 'rush_power_charge_light', 'rush_power_charge_medium', 'rush_power_charge_heavy', 'rush_power_charge_od', 'rush_quick_burn', 'rush_quick_burn_od', 'rush_burning_knuckle_medium', 'rush_burning_knuckle_heavy', 'rush_burning_knuckle_od', 'rush_crack_shoot_light', 'rush_crack_shoot_medium', 'rush_crack_shoot_heavy', 'rush_crack_shoot_od', 'rush_rising_tackle_light', 'rush_rising_tackle_medium', 'rush_rising_tackle_heavy', 'rush_rising_tackle_od');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_power_wave_light' AS code, '弱パワーウェイブ(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_power_wave_medium', '中パワーウェイブ(ラッシュ)'
  UNION ALL SELECT 'rush_power_wave_od', 'ODパワーウェイブ(ラッシュ)'
  UNION ALL SELECT 'rush_round_wave', 'ラウンドウェイブ(ラッシュ)'
  UNION ALL SELECT 'rush_power_charge_light', '弱パワーチャージ(ラッシュ)'
  UNION ALL SELECT 'rush_power_charge_medium', '中パワーチャージ(ラッシュ)'
  UNION ALL SELECT 'rush_power_charge_heavy', '強パワーチャージ(ラッシュ)'
  UNION ALL SELECT 'rush_power_charge_od', 'ODパワーチャージ(ラッシュ)'
  UNION ALL SELECT 'rush_quick_burn', 'クイックバーン(ラッシュ)'
  UNION ALL SELECT 'rush_quick_burn_od', 'ODクイックバーン(ラッシュ)'
  UNION ALL SELECT 'rush_burning_knuckle_medium', '中バーンナックル(ラッシュ)'
  UNION ALL SELECT 'rush_burning_knuckle_heavy', '強バーンナックル(ラッシュ)'
  UNION ALL SELECT 'rush_burning_knuckle_od', 'ODバーンナックル(ラッシュ)'
  UNION ALL SELECT 'rush_crack_shoot_light', '弱クラックシュート(ラッシュ)'
  UNION ALL SELECT 'rush_crack_shoot_medium', '中クラックシュート(ラッシュ)'
  UNION ALL SELECT 'rush_crack_shoot_heavy', '強クラックシュート(ラッシュ)'
  UNION ALL SELECT 'rush_crack_shoot_od', 'ODクラックシュート(ラッシュ)'
  UNION ALL SELECT 'rush_rising_tackle_light', '弱ライジングタックル(ラッシュ)'
  UNION ALL SELECT 'rush_rising_tackle_medium', '中ライジングタックル(ラッシュ)'
  UNION ALL SELECT 'rush_rising_tackle_heavy', '強ライジングタックル(ラッシュ)'
  UNION ALL SELECT 'rush_rising_tackle_od', 'ODライジングタックル(ラッシュ)'
) AS v
WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== yasmine (21 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_daloy_ng_tubig_light' AS code, 'rush_variant' AS category, 400 AS damage, 23 AS startup, 3 AS active, 47 AS total, 1 AS on_hit, -6 AS on_block, 22 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_daloy_ng_tubig_medium', 'rush_variant', 400, 27, 3, 51, 1, -6, 22, 0, NULL
  UNION ALL SELECT 'rush_daloy_ng_tubig_heavy', 'rush_variant', 400, 32, 3, 56, 3, -6, 22, 0, NULL
  UNION ALL SELECT 'rush_daloy_ng_tubig_od', 'rush_variant', 400, 23, 3, 47, -2, -3, 22, 0, NULL
  UNION ALL SELECT 'rush_talim_ng_hangin_light', 'rush_variant', 0, 12, 35, 46, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_talim_ng_hangin_medium', 'rush_variant', 1100, 32, 2, 57, 2, -3, 24, 0, NULL
  UNION ALL SELECT 'rush_talim_ng_hangin_heavy', 'rush_variant', 1200, 41, 2, 59, NULL, 1, 17, 0, NULL
  UNION ALL SELECT 'rush_talim_ng_hangin_od', 'rush_variant', 800, 31, 2, 60, NULL, -12, 28, 0, NULL
  UNION ALL SELECT 'rush_mukha_ng_langit_light', 'rush_variant', 0, 12, 59, 70, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_mukha_ng_langit_medium', 'rush_variant', 0, 12, 59, 70, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_mukha_ng_langit_heavy', 'rush_variant', 0, 12, 59, 70, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_mukha_ng_langit_od', 'rush_variant', 0, 12, 59, 70, NULL, NULL, 0, 0, NULL
  UNION ALL SELECT 'rush_lipad_ng_agila_light', 'rush_variant', 1000, 16, 10, 64, NULL, -29, 39, 0, NULL
  UNION ALL SELECT 'rush_lipad_ng_agila_medium', 'rush_variant', 1200, 17, 10, 65, NULL, -29, 39, 0, NULL
  UNION ALL SELECT 'rush_lipad_ng_agila_heavy', 'rush_variant', 1300, 18, 10, 66, NULL, -32, 39, 0, NULL
  UNION ALL SELECT 'rush_lipad_ng_agila_od', 'rush_variant', 1600, 17, 10, 72, NULL, -40, 46, 0, NULL
  UNION ALL SELECT 'rush_pangil_sa_likuran_light', 'rush_variant', 600, 36, 26, 61, 1, -4, 0, 0, NULL
  UNION ALL SELECT 'rush_pangil_sa_likuran_medium', 'rush_variant', 600, 36, 26, 61, 1, -4, 0, 0, NULL
  UNION ALL SELECT 'rush_pangil_sa_likuran_heavy', 'rush_variant', 600, 36, 26, 61, 1, -4, 0, 0, NULL
  UNION ALL SELECT 'rush_pangil_sa_likuran_od', 'rush_variant', 900, 36, 26, 61, 2, -2, 0, 0, NULL
  UNION ALL SELECT 'rush_linya_ng_liwanag', 'rush_variant', 1100, 33, 13, 65, NULL, -3, 20, 0, NULL
) AS v
WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_daloy_ng_tubig_light' THEN 'daloy_ng_tubig_light'
        WHEN 'rush_daloy_ng_tubig_medium' THEN 'daloy_ng_tubig_medium'
        WHEN 'rush_daloy_ng_tubig_heavy' THEN 'daloy_ng_tubig_heavy'
        WHEN 'rush_daloy_ng_tubig_od' THEN 'daloy_ng_tubig_od'
        WHEN 'rush_talim_ng_hangin_light' THEN 'talim_ng_hangin_light'
        WHEN 'rush_talim_ng_hangin_medium' THEN 'talim_ng_hangin_medium'
        WHEN 'rush_talim_ng_hangin_heavy' THEN 'talim_ng_hangin_heavy'
        WHEN 'rush_talim_ng_hangin_od' THEN 'talim_ng_hangin_od'
        WHEN 'rush_mukha_ng_langit_light' THEN 'mukha_ng_langit_light'
        WHEN 'rush_mukha_ng_langit_medium' THEN 'mukha_ng_langit_medium'
        WHEN 'rush_mukha_ng_langit_heavy' THEN 'mukha_ng_langit_heavy'
        WHEN 'rush_mukha_ng_langit_od' THEN 'mukha_ng_langit_od'
        WHEN 'rush_lipad_ng_agila_light' THEN 'lipad_ng_agila_light'
        WHEN 'rush_lipad_ng_agila_medium' THEN 'lipad_ng_agila_medium'
        WHEN 'rush_lipad_ng_agila_heavy' THEN 'lipad_ng_agila_heavy'
        WHEN 'rush_lipad_ng_agila_od' THEN 'lipad_ng_agila_od'
        WHEN 'rush_pangil_sa_likuran_light' THEN 'pangil_sa_likuran_light'
        WHEN 'rush_pangil_sa_likuran_medium' THEN 'pangil_sa_likuran_medium'
        WHEN 'rush_pangil_sa_likuran_heavy' THEN 'pangil_sa_likuran_heavy'
        WHEN 'rush_pangil_sa_likuran_od' THEN 'pangil_sa_likuran_od'
        WHEN 'rush_linya_ng_liwanag' THEN 'linya_ng_liwanag'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_daloy_ng_tubig_light', 'rush_daloy_ng_tubig_medium', 'rush_daloy_ng_tubig_heavy', 'rush_daloy_ng_tubig_od', 'rush_talim_ng_hangin_light', 'rush_talim_ng_hangin_medium', 'rush_talim_ng_hangin_heavy', 'rush_talim_ng_hangin_od', 'rush_mukha_ng_langit_light', 'rush_mukha_ng_langit_medium', 'rush_mukha_ng_langit_heavy', 'rush_mukha_ng_langit_od', 'rush_lipad_ng_agila_light', 'rush_lipad_ng_agila_medium', 'rush_lipad_ng_agila_heavy', 'rush_lipad_ng_agila_od', 'rush_pangil_sa_likuran_light', 'rush_pangil_sa_likuran_medium', 'rush_pangil_sa_likuran_heavy', 'rush_pangil_sa_likuran_od', 'rush_linya_ng_liwanag');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_daloy_ng_tubig_light' AS code, '弱ダロイ・ン・トゥビグ(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_daloy_ng_tubig_medium', '中ダロイ・ン・トゥビグ(ラッシュ)'
  UNION ALL SELECT 'rush_daloy_ng_tubig_heavy', '強ダロイ・ン・トゥビグ(ラッシュ)'
  UNION ALL SELECT 'rush_daloy_ng_tubig_od', 'ODダロイ・ン・トゥビグ(ラッシュ)'
  UNION ALL SELECT 'rush_talim_ng_hangin_light', '弱タリム・ン・ハンギン(ラッシュ)'
  UNION ALL SELECT 'rush_talim_ng_hangin_medium', '中タリム・ン・ハンギン(ラッシュ)'
  UNION ALL SELECT 'rush_talim_ng_hangin_heavy', '強タリム・ン・ハンギン(ラッシュ)'
  UNION ALL SELECT 'rush_talim_ng_hangin_od', 'ODタリム・ン・ハンギン(ラッシュ)'
  UNION ALL SELECT 'rush_mukha_ng_langit_light', '弱ムカ・ン・ランギット(ラッシュ)'
  UNION ALL SELECT 'rush_mukha_ng_langit_medium', '中ムカ・ン・ランギット(ラッシュ)'
  UNION ALL SELECT 'rush_mukha_ng_langit_heavy', '強ムカ・ン・ランギット(ラッシュ)'
  UNION ALL SELECT 'rush_mukha_ng_langit_od', 'ODムカ・ン・ランギット(ラッシュ)'
  UNION ALL SELECT 'rush_lipad_ng_agila_light', '弱リパ・ン・アギラ(ラッシュ)'
  UNION ALL SELECT 'rush_lipad_ng_agila_medium', '中リパ・ン・アギラ(ラッシュ)'
  UNION ALL SELECT 'rush_lipad_ng_agila_heavy', '強リパ・ン・アギラ(ラッシュ)'
  UNION ALL SELECT 'rush_lipad_ng_agila_od', 'ODリパ・ン・アギラ(ラッシュ)'
  UNION ALL SELECT 'rush_pangil_sa_likuran_light', '弱パンギル・サ・リクラン(ラッシュ)'
  UNION ALL SELECT 'rush_pangil_sa_likuran_medium', '中パンギル・サ・リクラン(ラッシュ)'
  UNION ALL SELECT 'rush_pangil_sa_likuran_heavy', '強パンギル・サ・リクラン(ラッシュ)'
  UNION ALL SELECT 'rush_pangil_sa_likuran_od', 'ODパンギル・サ・リクラン(ラッシュ)'
  UNION ALL SELECT 'rush_linya_ng_liwanag', 'リニャ・ン・リワナグ(ラッシュ)'
) AS v
WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== zangief (11 moves) =====
INSERT INTO moves (character_id, code, category, damage, startup, active, total, on_hit, on_block, recovery, is_aerial, raw_data)
SELECT c.id, v.code, v.category, v.damage, v.startup, v.active, v.total, v.on_hit, v.on_block, v.recovery, v.is_aerial, v.raw_data
FROM characters c
CROSS JOIN (
        SELECT 'rush_double_lariat_od' AS code, 'rush_variant' AS category, 1700 AS damage, 23 AS startup, 25 AS active, 73 AS total, NULL AS on_hit, -11 AS on_block, 26 AS recovery, 0 AS is_aerial, NULL AS raw_data
  UNION ALL SELECT 'rush_double_lariat', 'rush_variant', 1400, 26, 31, 83, NULL, -12, 27, 0, NULL
  UNION ALL SELECT 'rush_screw_piledriver_light', 'rush_variant', 2500, 16, 3, 72, NULL, NULL, 54, 0, NULL
  UNION ALL SELECT 'rush_screw_piledriver_medium', 'rush_variant', 2900, 16, 3, 72, NULL, NULL, 54, 0, NULL
  UNION ALL SELECT 'rush_screw_piledriver_heavy', 'rush_variant', 3300, 16, 3, 72, NULL, NULL, 54, 0, NULL
  UNION ALL SELECT 'rush_screw_piledriver_od', 'rush_variant', 3400, 16, 3, 72, NULL, NULL, 54, 0, NULL
  UNION ALL SELECT 'rush_russian_suplex', 'rush_variant', 2900, 21, 2, 72, NULL, NULL, 50, 0, NULL
  UNION ALL SELECT 'rush_russian_suplex_od', 'rush_variant', 3200, 21, 2, 72, NULL, NULL, 50, 0, NULL
  UNION ALL SELECT 'rush_siberian_express', 'rush_variant', 2700, 39, 2, 81, NULL, NULL, 41, 0, NULL
  UNION ALL SELECT 'rush_siberian_express_od', 'rush_variant', 3000, 34, 2, 79, NULL, NULL, 44, 0, NULL
  UNION ALL SELECT 'rush_tundra_storm', 'rush_variant', 2400, 17, 50, 90, NULL, NULL, 24, 0, NULL
) AS v
WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6');

-- rush_variant の original_move_id を元技 code から解決
UPDATE moves SET original_move_id = (
    SELECT b.id FROM moves b WHERE b.character_id = moves.character_id AND b.code = CASE moves.code
        WHEN 'rush_double_lariat_od' THEN 'double_lariat_od'
        WHEN 'rush_double_lariat' THEN 'double_lariat'
        WHEN 'rush_screw_piledriver_light' THEN 'screw_piledriver_light'
        WHEN 'rush_screw_piledriver_medium' THEN 'screw_piledriver_medium'
        WHEN 'rush_screw_piledriver_heavy' THEN 'screw_piledriver_heavy'
        WHEN 'rush_screw_piledriver_od' THEN 'screw_piledriver_od'
        WHEN 'rush_russian_suplex' THEN 'russian_suplex'
        WHEN 'rush_russian_suplex_od' THEN 'russian_suplex_od'
        WHEN 'rush_siberian_express' THEN 'siberian_express'
        WHEN 'rush_siberian_express_od' THEN 'siberian_express_od'
        WHEN 'rush_tundra_storm' THEN 'tundra_storm'
    END)
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_double_lariat_od', 'rush_double_lariat', 'rush_screw_piledriver_light', 'rush_screw_piledriver_medium', 'rush_screw_piledriver_heavy', 'rush_screw_piledriver_od', 'rush_russian_suplex', 'rush_russian_suplex_od', 'rush_siberian_express', 'rush_siberian_express_od', 'rush_tundra_storm');

INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'official_ja_move'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_double_lariat_od' AS code, 'ODダブルラリアット(ラッシュ)' AS alias_text
  UNION ALL SELECT 'rush_double_lariat', 'ダブルラリアット(ラッシュ)'
  UNION ALL SELECT 'rush_screw_piledriver_light', '弱スクリューパイルドライバー(ラッシュ)'
  UNION ALL SELECT 'rush_screw_piledriver_medium', '中スクリューパイルドライバー(ラッシュ)'
  UNION ALL SELECT 'rush_screw_piledriver_heavy', '強スクリューパイルドライバー(ラッシュ)'
  UNION ALL SELECT 'rush_screw_piledriver_od', 'ODスクリューパイルドライバー(ラッシュ)'
  UNION ALL SELECT 'rush_russian_suplex', 'ロシアンスープレックス(ラッシュ)'
  UNION ALL SELECT 'rush_russian_suplex_od', 'ODロシアンスープレックス(ラッシュ)'
  UNION ALL SELECT 'rush_siberian_express', 'シベリアンエクスプレス(ラッシュ)'
  UNION ALL SELECT 'rush_siberian_express_od', 'ODシベリアンエクスプレス(ラッシュ)'
  UNION ALL SELECT 'rush_tundra_storm', 'ツンドラストーム(ラッシュ)'
) AS v
WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

-- ===== moves.is_derived: 必殺技のラッシュ版(CSV) =====
-- ===== aki (17 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_nightshade_pulse_od', 'rush_nightshade_pulse', 'rush_orchid_spring', 'rush_toxic_wreath', 'rush_serpent_lash_light', 'rush_serpent_lash_medium', 'rush_serpent_lash_heavy', 'rush_serpent_lash_od', 'rush_cruel_fate_light', 'rush_cruel_fate_medium', 'rush_cruel_fate_heavy', 'rush_cruel_fate_od', 'rush_snake_step_light', 'rush_snake_step_medium', 'rush_snake_step_heavy', 'rush_snake_step_od', 'rush_sinister_slide');

-- ===== akuma (25 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_gou_hadoken_light', 'rush_gou_hadoken_medium', 'rush_gou_hadoken_heavy', 'rush_gou_hadoken_od', 'rush_gou_hadoken_holding_light', 'rush_gou_hadoken_holding_medium', 'rush_gou_hadoken_holding_heavy', 'rush_gou_hadoken_holding_od', 'rush_gou_hadoken_max_holding_light', 'rush_gou_hadoken_max_holding_medium', 'rush_gou_hadoken_max_holding_heavy', 'rush_gou_shoryuken_light', 'rush_gou_shoryuken_medium', 'rush_gou_shoryuken_heavy', 'rush_gou_shoryuken_od', 'rush_tatsumaki_zanku_kyaku_light', 'rush_tatsumaki_zanku_kyaku_medium', 'rush_tatsumaki_zanku_kyaku_heavy', 'rush_tatsumaki_zanku_kyaku_od', 'rush_adamant_flame_1hit_light', 'rush_adamant_flame_1hit_medium', 'rush_adamant_flame_1hit_heavy', 'rush_adamant_flame_1hit_od', 'rush_ashura_senku_forward', 'rush_ashura_senku_backward');

-- ===== alex (12 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_flash_axe_light', 'rush_flash_axe_medium', 'rush_flash_chop_od', 'rush_flash_chop', 'rush_aerial_knee_smash_light', 'rush_aerial_knee_smash_medium', 'rush_aerial_knee_smash_heavy', 'rush_aerial_knee_smash_od', 'rush_power_bomb_light', 'rush_power_bomb_medium', 'rush_power_bomb_heavy', 'rush_power_bomb_od');

-- ===== arjun (17 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_arm_of_justice_light', 'rush_arm_of_justice_medium', 'rush_arm_of_justice_heavy', 'rush_arm_of_justice_od', 'rush_cruel_shoulder_light', 'rush_cruel_shoulder_medium', 'rush_cruel_shoulder_heavy', 'rush_cruel_shoulder_od', 'rush_breathing_ring_od', 'rush_breathing_ring', 'rush_divine_pillar_light', 'rush_divine_pillar_medium', 'rush_divine_pillar_heavy', 'rush_divine_pillar_od', 'rush_ghastly_interrogation_od', 'rush_ghastly_interrogation', 'rush_indomitable_defense');

-- ===== blanka (21 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_electric_thunder', 'rush_electric_thunder_od', 'rush_electric_thunder_holding', 'rush_electric_thunder_holding_od', 'rush_rolling_attack_light', 'rush_rolling_attack_medium', 'rush_rolling_attack_heavy', 'rush_rolling_attack_od', 'rush_vertical_rolling_attack_light', 'rush_vertical_rolling_attack_medium', 'rush_vertical_rolling_attack_heavy', 'rush_vertical_rolling_attack_od', 'rush_backstep_rolling_attack_light', 'rush_backstep_rolling_attack_medium', 'rush_backstep_rolling_attack_heavy', 'rush_backstep_rolling_attack_od', 'rush_wild_hunt_light', 'rush_wild_hunt_medium', 'rush_wild_hunt_heavy', 'rush_wild_hunt_od', 'rush_blanka_chan_bomb');

-- ===== c_viper (18 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_thunder_dash_light', 'rush_thunder_dash_medium', 'rush_thunder_dash_heavy', 'rush_thunder_dash_od', 'rush_burning_kick_light', 'rush_burning_kick_medium', 'rush_burning_kick_heavy', 'rush_burning_kick_od', 'rush_seismic_hammer_light', 'rush_seismic_hammer_medium', 'rush_seismic_hammer_heavy', 'rush_seismic_hammer_od', 'rush_focus_force', 'rush_focus_force_od', 'rush_focus_force_holding', 'rush_focus_force_holding_od', 'rush_focus_force_max_holding', 'rush_focus_force_max_holding_od');

-- ===== cammy (14 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_spiral_arrow_light', 'rush_spiral_arrow_medium', 'rush_spiral_arrow_heavy', 'rush_spiral_arrow_holding_heavy', 'rush_spiral_arrow_od', 'rush_cannon_spike_light', 'rush_cannon_spike_medium', 'rush_cannon_spike_heavy', 'rush_cannon_spike_holding_heavy', 'rush_cannon_spike_od', 'rush_quick_spin_knuckle_light', 'rush_quick_spin_knuckle_medium', 'rush_quick_spin_knuckle_heavy', 'rush_quick_spin_knuckle_od');

-- ===== chun_li (20 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_kikoken_light', 'rush_kikoken_medium', 'rush_kikoken_heavy', 'rush_kikoken_od', 'rush_hundred_lightning_kicks_light', 'rush_hundred_lightning_kicks_medium', 'rush_hundred_lightning_kicks_heavy', 'rush_hundred_lightning_kicks_od', 'rush_spinning_bird_kick_light', 'rush_spinning_bird_kick_medium', 'rush_spinning_bird_kick_heavy', 'rush_spinning_bird_kick_od', 'rush_hazanshu_light', 'rush_hazanshu_medium', 'rush_hazanshu_heavy', 'rush_hazanshu_od', 'rush_tensho_kicks_light', 'rush_tensho_kicks_medium', 'rush_tensho_kicks_heavy', 'rush_tensho_kicks_od');

-- ===== dee_jay (18 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_air_slasher_light', 'rush_air_slasher_medium', 'rush_air_slasher_heavy', 'rush_air_slasher_od', 'rush_jackknife_maximum_light', 'rush_jackknife_maximum_medium', 'rush_jackknife_maximum_heavy', 'rush_jackknife_maximum_od', 'rush_roll_through_feint', 'rush_quick_rolling_sobat', 'rush_double_rolling_sobat', 'rush_double_rolling_sobat_od', 'rush_machine_gun_uppercut_light', 'rush_machine_gun_uppercut_medium', 'rush_machine_gun_uppercut_heavy', 'rush_machine_gun_uppercut_od', 'rush_jus_cool_od', 'rush_jus_cool');

-- ===== dhalsim (25 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_yoga_fire_light', 'rush_yoga_fire_medium', 'rush_yoga_fire_heavy', 'rush_yoga_fire_od', 'rush_yoga_fire_holding_light', 'rush_yoga_fire_holding_medium', 'rush_yoga_fire_holding_heavy', 'rush_yoga_arch_light', 'rush_yoga_arch_medium', 'rush_yoga_arch_heavy', 'rush_yoga_arch_od', 'rush_yoga_flame_light', 'rush_yoga_flame_medium', 'rush_yoga_flame_heavy', 'rush_yoga_flame_od', 'rush_yoga_blast_light', 'rush_yoga_blast_medium', 'rush_yoga_blast_heavy', 'rush_yoga_blast_od', 'rush_yoga_float', 'rush_yoga_float_forward', 'rush_yoga_teleport', 'rush_p_yoga_teleport_backward', 'rush_k_yoga_teleport_forward', 'rush_k_yoga_teleport_backward');

-- ===== e_honda (24 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_hundred_hand_slap_light', 'rush_hundred_hand_slap_medium', 'rush_hundred_hand_slap_heavy', 'rush_hundred_hand_slap_od', 'rush_sumo_spirit_light_hundred_hand_slap', 'rush_sumo_spirit_medium_hundred_hand_slap', 'rush_sumo_spirit_heavy_hundred_hand_slap', 'rush_sumo_spirit_od_hundred_hand_slap', 'rush_sumo_headbutt_light', 'rush_sumo_headbutt_medium', 'rush_sumo_headbutt_heavy', 'rush_sumo_headbutt_od', 'rush_sumo_smash_light', 'rush_sumo_smash_medium', 'rush_sumo_smash_heavy', 'rush_sumo_smash_od', 'rush_oicho_throw_light', 'rush_oicho_throw_medium', 'rush_oicho_throw_heavy', 'rush_oicho_throw_od', 'rush_sumo_dash_od', 'rush_sumo_dash', 'rush_neko_damashi', 'rush_sumo_spirit');

-- ===== ed (19 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_psycho_spark_od', 'rush_psycho_spark', 'rush_psycho_uppercut_light', 'rush_psycho_uppercut_medium', 'rush_psycho_uppercut_heavy', 'rush_psycho_uppercut_od', 'rush_psycho_blitz_light', 'rush_psycho_blitz_medium', 'rush_psycho_blitz_heavy', 'rush_psycho_blitz_od', 'rush_psycho_flicker_light', 'rush_psycho_flicker_medium', 'rush_psycho_flicker_heavy', 'rush_psycho_flicker_od', 'rush_psycho_flicker_holding_light', 'rush_psycho_flicker_holding_medium', 'rush_psycho_flicker_holding_heavy', 'rush_kill_rush_forward', 'rush_kill_rush_backward');

-- ===== elena (20 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_rhino_horn_light', 'rush_rhino_horn_medium', 'rush_rhino_horn_heavy', 'rush_rhino_horn_od', 'rush_scratch_wheel_light', 'rush_scratch_wheel_medium', 'rush_scratch_wheel_heavy', 'rush_scratch_wheel_od', 'rush_lynx_song_light', 'rush_lynx_song_medium', 'rush_lynx_song_heavy', 'rush_lynx_song_od', 'rush_moon_glider_1hit_light', 'rush_moon_glider_1hit_medium', 'rush_moon_glider_1hit_heavy', 'rush_moon_glider_1hit_od', 'rush_spinning_scythe_light', 'rush_spinning_scythe_medium', 'rush_spinning_scythe_heavy', 'rush_spinning_scythe_od');

-- ===== guile (13 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_sonic_boom_light', 'rush_sonic_boom_medium', 'rush_sonic_boom_heavy', 'rush_sonic_boom_od', 'rush_somersault_kick_light', 'rush_somersault_kick_medium', 'rush_somersault_kick_heavy', 'rush_somersault_kick_od', 'rush_sonic_blade_light', 'rush_sonic_blade_medium', 'rush_sonic_blade_heavy', 'rush_sonic_blade_od', 'rush_sonic_break');

-- ===== ingrid (23 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_sun_shot_light', 'rush_sun_shot_medium', 'rush_sun_shot_heavy', 'rush_sun_shot_holding_heavy', 'rush_od_sun_shot_light', 'rush_od_sun_shot_medium', 'rush_od_sun_shot_heavy', 'rush_sun_flare_light', 'rush_sun_flare_lv1', 'rush_sun_flare_lv2', 'rush_sun_flare_lv3', 'rush_sun_flare_lv1_od', 'rush_sun_flare_lv2_od', 'rush_sun_flare_lv3_od', 'rush_sun_rise_light', 'rush_sun_rise_medium', 'rush_sun_rise_heavy', 'rush_sun_rise_od', 'rush_sun_veil_od', 'rush_sun_veil', 'rush_vanishing_sun_backward', 'rush_vanishing_sun_upward', 'rush_vanishing_sun_forward');

-- ===== jamie (19 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_the_devil_inside', 'rush_freeflow_strikes_1hit_light', 'rush_freeflow_strikes_1hit_medium', 'rush_freeflow_strikes_1hit_heavy', 'rush_freeflow_strikes_1hit_od', 'rush_swagger_step_light', 'rush_swagger_step_medium', 'rush_swagger_step_heavy', 'rush_swagger_step_od', 'rush_arrow_kick_light', 'rush_arrow_kick_medium', 'rush_arrow_kick_heavy', 'rush_arrow_kick_od', 'rush_bakkai_light', 'rush_bakkai_medium', 'rush_bakkai_heavy', 'rush_bakkai_od', 'rush_tenshin_od', 'rush_tenshin');

-- ===== jp (24 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_triglav_light', 'rush_triglav_medium', 'rush_triglav_heavy', 'rush_triglav_od', 'rush_stribog_light', 'rush_stribog_medium', 'rush_stribog_heavy', 'rush_stribog_od', 'rush_departure_light', 'rush_departure_medium', 'rush_departure_heavy', 'rush_departure_od', 'rush_departure_window_double_warp_od', 'rush_departure_window', 'rush_departure_shadow_od', 'rush_departure_shadow', 'rush_amnesia_od', 'rush_amnesia', 'rush_torbalan_light', 'rush_torbalan_medium', 'rush_torbalan_heavy', 'rush_torbalan_od', 'rush_embrace_od', 'rush_embrace');

-- ===== juri (17 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_fuhajin_light', 'rush_fuhajin_medium', 'rush_fuhajin_heavy', 'rush_fuhajin_od', 'rush_saihasho_od', 'rush_saihasho', 'rush_fuha_saihasho', 'rush_ankensatsu_od', 'rush_ankensatsu', 'rush_fuha_ankensatsu', 'rush_go_ohsatsu_od', 'rush_go_ohsatsu', 'rush_fuha_go_ohsatsu', 'rush_tensenrin_light', 'rush_tensenrin_medium', 'rush_tensenrin_heavy', 'rush_tensenrin_od');

-- ===== ken (20 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_hadoken_light', 'rush_hadoken_medium', 'rush_hadoken_heavy', 'rush_hadoken_od', 'rush_shoryuken_light', 'rush_shoryuken_medium', 'rush_shoryuken_heavy', 'rush_shoryuken_od', 'rush_tatsumaki_senpu_kyaku_light', 'rush_tatsumaki_senpu_kyaku_medium', 'rush_tatsumaki_senpu_kyaku_heavy', 'rush_tatsumaki_senpu_kyaku_od', 'rush_dragonlash_kick_light', 'rush_dragonlash_kick_medium', 'rush_dragonlash_kick_heavy', 'rush_dragonlash_kick_od', 'rush_jinrai_kick_light', 'rush_jinrai_kick_medium', 'rush_jinrai_kick_heavy', 'rush_jinrai_kick_od');

-- ===== kimberly (22 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_bushin_senpukyaku_light', 'rush_bushin_senpukyaku_medium', 'rush_bushin_senpukyaku_heavy', 'rush_bushin_senpukyaku_od', 'rush_sprint_od', 'rush_sprint', 'rush_arc_step_od', 'rush_arc_step', 'rush_vagabond_edge_light', 'rush_vagabond_edge_medium', 'rush_vagabond_edge_heavy', 'rush_vagabond_edge_od', 'rush_hidden_variable_od', 'rush_hidden_variable', 'rush_genius_at_play_od', 'rush_genius_at_play', 'rush_shuriken_bomb_light', 'rush_shuriken_bomb_medium', 'rush_shuriken_bomb_heavy', 'rush_shuriken_bomb_spread_light', 'rush_shuriken_bomb_spread_medium', 'rush_shuriken_bomb_spread_heavy');

-- ===== lily (24 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_condor_wind_light', 'rush_condor_wind_medium', 'rush_condor_wind_heavy', 'rush_condor_wind_od', 'rush_condor_spire_light', 'rush_windclad_light_condor_spire', 'rush_condor_spire_medium', 'rush_windclad_medium_condor_spire', 'rush_condor_spire_heavy', 'rush_windclad_heavy_condor_spire', 'rush_condor_spire_od', 'rush_windclad_od_condor_spire', 'rush_tomahawk_buster_light', 'rush_windclad_light_tomahawk_buster', 'rush_tomahawk_buster_medium', 'rush_windclad_medium_tomahawk_buster', 'rush_tomahawk_buster_heavy', 'rush_windclad_heavy_tomahawk_buster', 'rush_tomahawk_buster_od', 'rush_windclad_od_tomahawk_buster', 'rush_mexican_typhoon_light', 'rush_mexican_typhoon_medium', 'rush_mexican_typhoon_heavy', 'rush_mexican_typhoon_od');

-- ===== luke (20 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_sand_blast_light', 'rush_sand_blast_medium', 'rush_sand_blast_heavy', 'rush_sand_blast_od', 'rush_flash_knuckle_light', 'rush_flash_knuckle_holding_light', 'rush_flash_knuckle_perfect_light', 'rush_flash_knuckle_medium', 'rush_flash_knuckle_holding_medium', 'rush_flash_knuckle_perfect_medium', 'rush_flash_knuckle_heavy', 'rush_flash_knuckle_holding_heavy', 'rush_flash_knuckle_perfect_heavy', 'rush_flash_knuckle_od', 'rush_avenger_od', 'rush_avenger', 'rush_rising_uppercut_light', 'rush_rising_uppercut_medium', 'rush_rising_uppercut_heavy', 'rush_rising_uppercut_od');

-- ===== m_bison (16 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_psycho_crusher_attack_light', 'rush_psycho_crusher_attack_medium', 'rush_psycho_crusher_attack_heavy', 'rush_psycho_crusher_attack_od', 'rush_double_knee_press_light', 'rush_double_knee_press_medium', 'rush_double_knee_press_heavy', 'rush_double_knee_press_od', 'rush_backfist_combo_light', 'rush_backfist_combo_medium', 'rush_backfist_combo_heavy', 'rush_backfist_combo_od', 'rush_shadow_rise_light', 'rush_shadow_rise_medium', 'rush_shadow_rise_heavy', 'rush_shadow_rise_od');

-- ===== mai (40 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_kachousen_light', 'rush_kachousen_holding_light', 'rush_flame_light_kachousen', 'rush_flame_light_kachousen_holding', 'rush_kachousen_medium', 'rush_kachousen_holding_medium', 'rush_flame_medium_kachousen', 'rush_flame_medium_kachousen_holding', 'rush_kachousen_heavy', 'rush_kachousen_holding_heavy', 'rush_flame_heavy_kachousen', 'rush_flame_heavy_kachousen_holding', 'rush_kachousen_od', 'rush_kachousen_holding_od', 'rush_flame_od_kachousen', 'rush_flame_od_kachousen_holding', 'rush_ryuuenbu_light', 'rush_flame_light_ryuuenbu', 'rush_ryuuenbu_medium', 'rush_flame_medium_ryuuenbu', 'rush_ryuuenbu_heavy', 'rush_flame_heavy_ryuuenbu', 'rush_ryuuenbu_od', 'rush_flame_od_ryuuenbu', 'rush_hissatsu_shinobi_bachi_light', 'rush_flame_light_hissatsu_shinobi_bachi', 'rush_hissatsu_shinobi_bachi_medium', 'rush_flame_medium_hissatsu_shinobi_bachi', 'rush_hissatsu_shinobi_bachi_heavy', 'rush_flame_heavy_hissatsu_shinobi_bachi', 'rush_hissatsu_shinobi_bachi_od', 'rush_flame_od_hissatsu_shinobi_bachi', 'rush_hishou_ryuuenjin_light', 'rush_flame_light_hishou_ryuuenjin', 'rush_hishou_ryuuenjin_medium', 'rush_flame_medium_hishou_ryuuenjin', 'rush_hishou_ryuuenjin_heavy', 'rush_flame_heavy_hishou_ryuuenjin', 'rush_hishou_ryuuenjin_od', 'rush_flame_od_hishou_ryuuenjin');

-- ===== manon (20 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_manege_dore_light', 'rush_manege_dore_medium', 'rush_manege_dore_heavy', 'rush_manege_dore_od', 'rush_rond_point_light', 'rush_rond_point_medium', 'rush_rond_point_heavy', 'rush_rond_point_od', 'rush_degage_light', 'rush_degage_medium', 'rush_degage_heavy', 'rush_degage_od', 'rush_renverse_light', 'rush_renverse_medium', 'rush_renverse_heavy', 'rush_renverse_od', 'rush_renverse_feint_light', 'rush_renverse_feint_medium', 'rush_renverse_feint_heavy', 'rush_renverse_feint_od');

-- ===== marisa (24 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_gladius_light', 'rush_gladius_holding_light', 'rush_gladius_medium', 'rush_gladius_holding_medium', 'rush_gladius_heavy', 'rush_gladius_holding_heavy', 'rush_gladius_od', 'rush_gladius_holding_od', 'rush_dimachaerus_1hit_light', 'rush_dimachaerus_1hit_medium', 'rush_dimachaerus_1hit_heavy', 'rush_dimachaerus_1hit_od', 'rush_phalanx_light', 'rush_phalanx_medium', 'rush_phalanx_heavy', 'rush_phalanx_od', 'rush_quadriga_light', 'rush_quadriga_medium', 'rush_quadriga_heavy', 'rush_quadriga_od', 'rush_scutum_od', 'rush_scutum', 'rush_scutum_max_holding_od', 'rush_scutum_max_holding');

-- ===== rashid (31 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_spinning_mixer_light', 'rush_buffed_light_spinning_mixer', 'rush_spinning_mixer_medium', 'rush_buffed_medium_spinning_mixer', 'rush_spinning_mixer_heavy', 'rush_buffed_heavy_spinning_mixer', 'rush_spinning_mixer_od', 'rush_buffed_od_spinning_mixer', 'rush_eagle_spike_light', 'rush_buffed_light_eagle_spike', 'rush_eagle_spike_medium', 'rush_buffed_medium_eagle_spike', 'rush_eagle_spike_heavy', 'rush_buffed_heavy_eagle_spike', 'rush_eagle_spike_od', 'rush_buffed_od_eagle_spike', 'rush_whirlwind_shot_light', 'rush_whirlwind_shot_holding_light', 'rush_whirlwind_shot_max_holding_light', 'rush_whirlwind_shot_medium', 'rush_whirlwind_shot_holding_medium', 'rush_whirlwind_shot_max_holding_medium', 'rush_whirlwind_shot_heavy', 'rush_whirlwind_shot_holding_heavy', 'rush_whirlwind_shot_max_holding_heavy', 'rush_whirlwind_shot_od', 'rush_whirlwind_shot_holding_od', 'rush_arabian_cyclone_light', 'rush_arabian_cyclone_medium', 'rush_arabian_cyclone_heavy', 'rush_arabian_cyclone_od');

-- ===== ryu (25 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_hadoken_light', 'rush_hadoken_medium', 'rush_hadoken_heavy', 'rush_denjin_charge_hadoken', 'rush_hadoken_od', 'rush_denjin_charge_od_hadoken', 'rush_shoryuken_light', 'rush_shoryuken_medium', 'rush_shoryuken_heavy', 'rush_shoryuken_od', 'rush_tatsumaki_senpu_kyaku_light', 'rush_tatsumaki_senpu_kyaku_medium', 'rush_tatsumaki_senpu_kyaku_heavy', 'rush_tatsumaki_senpu_kyaku_od', 'rush_high_blade_kick_light', 'rush_high_blade_kick_medium', 'rush_high_blade_kick_heavy', 'rush_high_blade_kick_od', 'rush_hashogeki_light', 'rush_hashogeki_medium', 'rush_hashogeki_heavy', 'rush_denjin_charge_hashogeki', 'rush_hashogeki_od', 'rush_denjin_charge_od_hashogeki', 'rush_denjin_charge');

-- ===== sagat (18 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_low_tiger_shot', 'rush_low_tiger_shot_od', 'rush_high_tiger_shot_medium', 'rush_high_tiger_shot_heavy', 'rush_high_tiger_shot_od', 'rush_tiger_uppercut_light', 'rush_tiger_uppercut_medium', 'rush_tiger_uppercut_heavy', 'rush_tiger_uppercut_holding_heavy', 'rush_tiger_uppercut_od', 'rush_tiger_knee_crush_light', 'rush_tiger_knee_crush_medium', 'rush_tiger_knee_crush_heavy', 'rush_tiger_knee_crush_od', 'rush_tiger_nexus_light', 'rush_tiger_nexus_medium', 'rush_tiger_nexus_heavy', 'rush_tiger_nexus_od');

-- ===== terry (21 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_power_wave_light', 'rush_power_wave_medium', 'rush_power_wave_od', 'rush_round_wave', 'rush_power_charge_light', 'rush_power_charge_medium', 'rush_power_charge_heavy', 'rush_power_charge_od', 'rush_quick_burn', 'rush_quick_burn_od', 'rush_burning_knuckle_medium', 'rush_burning_knuckle_heavy', 'rush_burning_knuckle_od', 'rush_crack_shoot_light', 'rush_crack_shoot_medium', 'rush_crack_shoot_heavy', 'rush_crack_shoot_od', 'rush_rising_tackle_light', 'rush_rising_tackle_medium', 'rush_rising_tackle_heavy', 'rush_rising_tackle_od');

-- ===== yasmine (21 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_daloy_ng_tubig_light', 'rush_daloy_ng_tubig_medium', 'rush_daloy_ng_tubig_heavy', 'rush_daloy_ng_tubig_od', 'rush_talim_ng_hangin_light', 'rush_talim_ng_hangin_medium', 'rush_talim_ng_hangin_heavy', 'rush_talim_ng_hangin_od', 'rush_mukha_ng_langit_light', 'rush_mukha_ng_langit_medium', 'rush_mukha_ng_langit_heavy', 'rush_mukha_ng_langit_od', 'rush_lipad_ng_agila_light', 'rush_lipad_ng_agila_medium', 'rush_lipad_ng_agila_heavy', 'rush_lipad_ng_agila_od', 'rush_pangil_sa_likuran_light', 'rush_pangil_sa_likuran_medium', 'rush_pangil_sa_likuran_heavy', 'rush_pangil_sa_likuran_od', 'rush_linya_ng_liwanag');

-- ===== zangief (11 moves) =====
UPDATE moves SET is_derived = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('rush_double_lariat_od', 'rush_double_lariat', 'rush_screw_piledriver_light', 'rush_screw_piledriver_medium', 'rush_screw_piledriver_heavy', 'rush_screw_piledriver_od', 'rush_russian_suplex', 'rush_russian_suplex_od', 'rush_siberian_express', 'rush_siberian_express_od', 'rush_tundra_storm');

-- ===== moves: seedgen が SQL へ出さない列(値は CSV) =====
-- ===== aki (17 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_nightshade_pulse_od', 'rush_nightshade_pulse');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_nightshade_pulse_od', 'rush_nightshade_pulse', 'rush_orchid_spring', 'rush_toxic_wreath', 'rush_serpent_lash_light', 'rush_serpent_lash_medium', 'rush_serpent_lash_heavy', 'rush_serpent_lash_od', 'rush_cruel_fate_light', 'rush_cruel_fate_medium', 'rush_cruel_fate_heavy', 'rush_cruel_fate_od', 'rush_snake_step_light', 'rush_snake_step_medium', 'rush_snake_step_heavy', 'rush_snake_step_od', 'rush_sinister_slide');
-- ===== akuma (25 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_gou_hadoken_light', 'rush_gou_hadoken_medium', 'rush_gou_hadoken_heavy', 'rush_gou_hadoken_od', 'rush_gou_hadoken_holding_light', 'rush_gou_hadoken_holding_medium', 'rush_gou_hadoken_holding_heavy', 'rush_gou_hadoken_holding_od', 'rush_gou_hadoken_max_holding_light', 'rush_gou_hadoken_max_holding_medium', 'rush_gou_hadoken_max_holding_heavy');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_gou_hadoken_light', 'rush_gou_hadoken_medium', 'rush_gou_hadoken_heavy', 'rush_gou_hadoken_od', 'rush_gou_hadoken_holding_light', 'rush_gou_hadoken_holding_medium', 'rush_gou_hadoken_holding_heavy', 'rush_gou_hadoken_holding_od', 'rush_gou_hadoken_max_holding_light', 'rush_gou_hadoken_max_holding_medium', 'rush_gou_hadoken_max_holding_heavy', 'rush_gou_shoryuken_light', 'rush_gou_shoryuken_medium', 'rush_gou_shoryuken_heavy', 'rush_gou_shoryuken_od', 'rush_tatsumaki_zanku_kyaku_light', 'rush_tatsumaki_zanku_kyaku_medium', 'rush_tatsumaki_zanku_kyaku_heavy', 'rush_tatsumaki_zanku_kyaku_od', 'rush_adamant_flame_1hit_light', 'rush_adamant_flame_1hit_medium', 'rush_adamant_flame_1hit_heavy', 'rush_adamant_flame_1hit_od', 'rush_ashura_senku_forward', 'rush_ashura_senku_backward');
-- ===== alex (12 moves) =====
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_flash_axe_light', 'rush_flash_axe_medium', 'rush_flash_chop_od', 'rush_flash_chop', 'rush_aerial_knee_smash_light', 'rush_aerial_knee_smash_medium', 'rush_aerial_knee_smash_heavy', 'rush_aerial_knee_smash_od', 'rush_power_bomb_light', 'rush_power_bomb_medium', 'rush_power_bomb_heavy', 'rush_power_bomb_od');
UPDATE moves SET fastest_unreachable = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND fastest_unreachable = 0 AND code IN ('rush_aerial_knee_smash_light', 'rush_aerial_knee_smash_medium');
-- ===== arjun (17 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_breathing_ring_od', 'rush_breathing_ring');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_arm_of_justice_light', 'rush_arm_of_justice_medium', 'rush_arm_of_justice_heavy', 'rush_arm_of_justice_od', 'rush_cruel_shoulder_light', 'rush_cruel_shoulder_medium', 'rush_cruel_shoulder_heavy', 'rush_cruel_shoulder_od', 'rush_breathing_ring_od', 'rush_breathing_ring', 'rush_divine_pillar_light', 'rush_divine_pillar_medium', 'rush_divine_pillar_heavy', 'rush_divine_pillar_od', 'rush_ghastly_interrogation_od', 'rush_ghastly_interrogation', 'rush_indomitable_defense');
-- ===== blanka (21 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_blanka_chan_bomb');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_electric_thunder', 'rush_electric_thunder_od', 'rush_electric_thunder_holding', 'rush_electric_thunder_holding_od', 'rush_rolling_attack_light', 'rush_rolling_attack_medium', 'rush_rolling_attack_heavy', 'rush_rolling_attack_od', 'rush_vertical_rolling_attack_light', 'rush_vertical_rolling_attack_medium', 'rush_vertical_rolling_attack_heavy', 'rush_vertical_rolling_attack_od', 'rush_backstep_rolling_attack_light', 'rush_backstep_rolling_attack_medium', 'rush_backstep_rolling_attack_heavy', 'rush_backstep_rolling_attack_od', 'rush_wild_hunt_light', 'rush_wild_hunt_medium', 'rush_wild_hunt_heavy', 'rush_wild_hunt_od', 'rush_blanka_chan_bomb');
-- ===== c_viper (18 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_seismic_hammer_light', 'rush_seismic_hammer_medium', 'rush_seismic_hammer_heavy', 'rush_seismic_hammer_od');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_thunder_dash_light', 'rush_thunder_dash_medium', 'rush_thunder_dash_heavy', 'rush_thunder_dash_od', 'rush_burning_kick_light', 'rush_burning_kick_medium', 'rush_burning_kick_heavy', 'rush_burning_kick_od', 'rush_seismic_hammer_light', 'rush_seismic_hammer_medium', 'rush_seismic_hammer_heavy', 'rush_seismic_hammer_od', 'rush_focus_force', 'rush_focus_force_od', 'rush_focus_force_holding', 'rush_focus_force_holding_od', 'rush_focus_force_max_holding', 'rush_focus_force_max_holding_od');
-- ===== cammy (14 moves) =====
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_spiral_arrow_light', 'rush_spiral_arrow_medium', 'rush_spiral_arrow_heavy', 'rush_spiral_arrow_holding_heavy', 'rush_spiral_arrow_od', 'rush_cannon_spike_light', 'rush_cannon_spike_medium', 'rush_cannon_spike_heavy', 'rush_cannon_spike_holding_heavy', 'rush_cannon_spike_od', 'rush_quick_spin_knuckle_light', 'rush_quick_spin_knuckle_medium', 'rush_quick_spin_knuckle_heavy', 'rush_quick_spin_knuckle_od');
-- ===== chun_li (20 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_kikoken_light', 'rush_kikoken_medium', 'rush_kikoken_heavy', 'rush_kikoken_od');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_kikoken_light', 'rush_kikoken_medium', 'rush_kikoken_heavy', 'rush_kikoken_od', 'rush_hundred_lightning_kicks_light', 'rush_hundred_lightning_kicks_medium', 'rush_hundred_lightning_kicks_heavy', 'rush_hundred_lightning_kicks_od', 'rush_spinning_bird_kick_light', 'rush_spinning_bird_kick_medium', 'rush_spinning_bird_kick_heavy', 'rush_spinning_bird_kick_od', 'rush_hazanshu_light', 'rush_hazanshu_medium', 'rush_hazanshu_heavy', 'rush_hazanshu_od', 'rush_tensho_kicks_light', 'rush_tensho_kicks_medium', 'rush_tensho_kicks_heavy', 'rush_tensho_kicks_od');
-- ===== dee_jay (18 moves) =====
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_air_slasher_light', 'rush_air_slasher_medium', 'rush_air_slasher_heavy', 'rush_air_slasher_od', 'rush_jackknife_maximum_light', 'rush_jackknife_maximum_medium', 'rush_jackknife_maximum_heavy', 'rush_jackknife_maximum_od', 'rush_roll_through_feint', 'rush_quick_rolling_sobat', 'rush_double_rolling_sobat', 'rush_double_rolling_sobat_od', 'rush_machine_gun_uppercut_light', 'rush_machine_gun_uppercut_medium', 'rush_machine_gun_uppercut_heavy', 'rush_machine_gun_uppercut_od', 'rush_jus_cool_od', 'rush_jus_cool');
-- ===== dhalsim (25 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_yoga_fire_light', 'rush_yoga_fire_medium', 'rush_yoga_fire_heavy', 'rush_yoga_fire_od', 'rush_yoga_fire_holding_light', 'rush_yoga_fire_holding_medium', 'rush_yoga_fire_holding_heavy', 'rush_yoga_arch_light', 'rush_yoga_arch_medium', 'rush_yoga_arch_heavy', 'rush_yoga_arch_od', 'rush_yoga_flame_light', 'rush_yoga_flame_medium', 'rush_yoga_flame_heavy', 'rush_yoga_flame_od');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_yoga_fire_light', 'rush_yoga_fire_medium', 'rush_yoga_fire_heavy', 'rush_yoga_fire_od', 'rush_yoga_fire_holding_light', 'rush_yoga_fire_holding_medium', 'rush_yoga_fire_holding_heavy', 'rush_yoga_arch_light', 'rush_yoga_arch_medium', 'rush_yoga_arch_heavy', 'rush_yoga_arch_od', 'rush_yoga_flame_light', 'rush_yoga_flame_medium', 'rush_yoga_flame_heavy', 'rush_yoga_flame_od', 'rush_yoga_blast_light', 'rush_yoga_blast_medium', 'rush_yoga_blast_heavy', 'rush_yoga_blast_od', 'rush_yoga_float', 'rush_yoga_float_forward', 'rush_yoga_teleport', 'rush_p_yoga_teleport_backward', 'rush_k_yoga_teleport_forward', 'rush_k_yoga_teleport_backward');
UPDATE moves SET fastest_unreachable = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND fastest_unreachable = 0 AND code IN ('rush_yoga_float', 'rush_yoga_float_forward', 'rush_yoga_teleport', 'rush_p_yoga_teleport_backward', 'rush_k_yoga_teleport_forward', 'rush_k_yoga_teleport_backward');
-- ===== e_honda (24 moves) =====
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_hundred_hand_slap_light', 'rush_hundred_hand_slap_medium', 'rush_hundred_hand_slap_heavy', 'rush_hundred_hand_slap_od', 'rush_sumo_spirit_light_hundred_hand_slap', 'rush_sumo_spirit_medium_hundred_hand_slap', 'rush_sumo_spirit_heavy_hundred_hand_slap', 'rush_sumo_spirit_od_hundred_hand_slap', 'rush_sumo_headbutt_light', 'rush_sumo_headbutt_medium', 'rush_sumo_headbutt_heavy', 'rush_sumo_headbutt_od', 'rush_sumo_smash_light', 'rush_sumo_smash_medium', 'rush_sumo_smash_heavy', 'rush_sumo_smash_od', 'rush_oicho_throw_light', 'rush_oicho_throw_medium', 'rush_oicho_throw_heavy', 'rush_oicho_throw_od', 'rush_sumo_dash_od', 'rush_sumo_dash', 'rush_neko_damashi', 'rush_sumo_spirit');
-- ===== ed (19 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_psycho_spark_od', 'rush_psycho_spark');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_psycho_spark_od', 'rush_psycho_spark', 'rush_psycho_uppercut_light', 'rush_psycho_uppercut_medium', 'rush_psycho_uppercut_heavy', 'rush_psycho_uppercut_od', 'rush_psycho_blitz_light', 'rush_psycho_blitz_medium', 'rush_psycho_blitz_heavy', 'rush_psycho_blitz_od', 'rush_psycho_flicker_light', 'rush_psycho_flicker_medium', 'rush_psycho_flicker_heavy', 'rush_psycho_flicker_od', 'rush_psycho_flicker_holding_light', 'rush_psycho_flicker_holding_medium', 'rush_psycho_flicker_holding_heavy', 'rush_kill_rush_forward', 'rush_kill_rush_backward');
UPDATE moves SET fastest_unreachable = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND fastest_unreachable = 0 AND code IN ('rush_psycho_flicker_heavy', 'rush_psycho_flicker_holding_heavy');
-- ===== elena (20 moves) =====
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_rhino_horn_light', 'rush_rhino_horn_medium', 'rush_rhino_horn_heavy', 'rush_rhino_horn_od', 'rush_scratch_wheel_light', 'rush_scratch_wheel_medium', 'rush_scratch_wheel_heavy', 'rush_scratch_wheel_od', 'rush_lynx_song_light', 'rush_lynx_song_medium', 'rush_lynx_song_heavy', 'rush_lynx_song_od', 'rush_moon_glider_1hit_light', 'rush_moon_glider_1hit_medium', 'rush_moon_glider_1hit_heavy', 'rush_moon_glider_1hit_od', 'rush_spinning_scythe_light', 'rush_spinning_scythe_medium', 'rush_spinning_scythe_heavy', 'rush_spinning_scythe_od');
-- ===== guile (13 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_sonic_boom_light', 'rush_sonic_boom_medium', 'rush_sonic_boom_heavy', 'rush_sonic_boom_od', 'rush_sonic_blade_light', 'rush_sonic_blade_medium', 'rush_sonic_blade_heavy', 'rush_sonic_blade_od', 'rush_sonic_break');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_sonic_boom_light', 'rush_sonic_boom_medium', 'rush_sonic_boom_heavy', 'rush_sonic_boom_od', 'rush_somersault_kick_light', 'rush_somersault_kick_medium', 'rush_somersault_kick_heavy', 'rush_somersault_kick_od', 'rush_sonic_blade_light', 'rush_sonic_blade_medium', 'rush_sonic_blade_heavy', 'rush_sonic_blade_od', 'rush_sonic_break');
-- ===== ingrid (23 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_sun_shot_light', 'rush_sun_shot_medium', 'rush_sun_shot_heavy', 'rush_sun_shot_holding_heavy', 'rush_od_sun_shot_light', 'rush_od_sun_shot_medium', 'rush_od_sun_shot_heavy', 'rush_sun_flare_light', 'rush_sun_flare_lv1', 'rush_sun_flare_lv2', 'rush_sun_flare_lv3', 'rush_sun_flare_lv1_od', 'rush_sun_flare_lv2_od', 'rush_sun_flare_lv3_od');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_sun_shot_light', 'rush_sun_shot_medium', 'rush_sun_shot_heavy', 'rush_sun_shot_holding_heavy', 'rush_od_sun_shot_light', 'rush_od_sun_shot_medium', 'rush_od_sun_shot_heavy', 'rush_sun_flare_light', 'rush_sun_flare_lv1', 'rush_sun_flare_lv2', 'rush_sun_flare_lv3', 'rush_sun_flare_lv1_od', 'rush_sun_flare_lv2_od', 'rush_sun_flare_lv3_od', 'rush_sun_rise_light', 'rush_sun_rise_medium', 'rush_sun_rise_heavy', 'rush_sun_rise_od', 'rush_sun_veil_od', 'rush_sun_veil', 'rush_vanishing_sun_backward', 'rush_vanishing_sun_upward', 'rush_vanishing_sun_forward');
-- ===== jamie (19 moves) =====
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_the_devil_inside', 'rush_freeflow_strikes_1hit_light', 'rush_freeflow_strikes_1hit_medium', 'rush_freeflow_strikes_1hit_heavy', 'rush_freeflow_strikes_1hit_od', 'rush_swagger_step_light', 'rush_swagger_step_medium', 'rush_swagger_step_heavy', 'rush_swagger_step_od', 'rush_arrow_kick_light', 'rush_arrow_kick_medium', 'rush_arrow_kick_heavy', 'rush_arrow_kick_od', 'rush_bakkai_light', 'rush_bakkai_medium', 'rush_bakkai_heavy', 'rush_bakkai_od', 'rush_tenshin_od', 'rush_tenshin');
-- ===== jp (24 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_triglav_light', 'rush_triglav_medium', 'rush_triglav_heavy', 'rush_triglav_od', 'rush_departure_shadow_od', 'rush_departure_shadow', 'rush_amnesia_od', 'rush_amnesia', 'rush_torbalan_light', 'rush_torbalan_medium', 'rush_torbalan_heavy', 'rush_torbalan_od');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_triglav_light', 'rush_triglav_medium', 'rush_triglav_heavy', 'rush_triglav_od', 'rush_stribog_light', 'rush_stribog_medium', 'rush_stribog_heavy', 'rush_stribog_od', 'rush_departure_light', 'rush_departure_medium', 'rush_departure_heavy', 'rush_departure_od', 'rush_departure_window_double_warp_od', 'rush_departure_window', 'rush_departure_shadow_od', 'rush_departure_shadow', 'rush_amnesia_od', 'rush_amnesia', 'rush_torbalan_light', 'rush_torbalan_medium', 'rush_torbalan_heavy', 'rush_torbalan_od', 'rush_embrace_od', 'rush_embrace');
-- ===== juri (17 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_saihasho_od', 'rush_saihasho', 'rush_fuha_saihasho');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_fuhajin_light', 'rush_fuhajin_medium', 'rush_fuhajin_heavy', 'rush_fuhajin_od', 'rush_saihasho_od', 'rush_saihasho', 'rush_fuha_saihasho', 'rush_ankensatsu_od', 'rush_ankensatsu', 'rush_fuha_ankensatsu', 'rush_go_ohsatsu_od', 'rush_go_ohsatsu', 'rush_fuha_go_ohsatsu', 'rush_tensenrin_light', 'rush_tensenrin_medium', 'rush_tensenrin_heavy', 'rush_tensenrin_od');
-- ===== ken (20 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_hadoken_light', 'rush_hadoken_medium', 'rush_hadoken_heavy', 'rush_hadoken_od');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_hadoken_light', 'rush_hadoken_medium', 'rush_hadoken_heavy', 'rush_hadoken_od', 'rush_shoryuken_light', 'rush_shoryuken_medium', 'rush_shoryuken_heavy', 'rush_shoryuken_od', 'rush_tatsumaki_senpu_kyaku_light', 'rush_tatsumaki_senpu_kyaku_medium', 'rush_tatsumaki_senpu_kyaku_heavy', 'rush_tatsumaki_senpu_kyaku_od', 'rush_dragonlash_kick_light', 'rush_dragonlash_kick_medium', 'rush_dragonlash_kick_heavy', 'rush_dragonlash_kick_od', 'rush_jinrai_kick_light', 'rush_jinrai_kick_medium', 'rush_jinrai_kick_heavy', 'rush_jinrai_kick_od');
-- ===== kimberly (22 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_shuriken_bomb_light', 'rush_shuriken_bomb_medium', 'rush_shuriken_bomb_heavy', 'rush_shuriken_bomb_spread_light', 'rush_shuriken_bomb_spread_medium', 'rush_shuriken_bomb_spread_heavy');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_bushin_senpukyaku_light', 'rush_bushin_senpukyaku_medium', 'rush_bushin_senpukyaku_heavy', 'rush_bushin_senpukyaku_od', 'rush_sprint_od', 'rush_sprint', 'rush_arc_step_od', 'rush_arc_step', 'rush_vagabond_edge_light', 'rush_vagabond_edge_medium', 'rush_vagabond_edge_heavy', 'rush_vagabond_edge_od', 'rush_hidden_variable_od', 'rush_hidden_variable', 'rush_genius_at_play_od', 'rush_genius_at_play', 'rush_shuriken_bomb_light', 'rush_shuriken_bomb_medium', 'rush_shuriken_bomb_heavy', 'rush_shuriken_bomb_spread_light', 'rush_shuriken_bomb_spread_medium', 'rush_shuriken_bomb_spread_heavy');
-- ===== lily (24 moves) =====
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_condor_wind_light', 'rush_condor_wind_medium', 'rush_condor_wind_heavy', 'rush_condor_wind_od', 'rush_condor_spire_light', 'rush_windclad_light_condor_spire', 'rush_condor_spire_medium', 'rush_windclad_medium_condor_spire', 'rush_condor_spire_heavy', 'rush_windclad_heavy_condor_spire', 'rush_condor_spire_od', 'rush_windclad_od_condor_spire', 'rush_tomahawk_buster_light', 'rush_windclad_light_tomahawk_buster', 'rush_tomahawk_buster_medium', 'rush_windclad_medium_tomahawk_buster', 'rush_tomahawk_buster_heavy', 'rush_windclad_heavy_tomahawk_buster', 'rush_tomahawk_buster_od', 'rush_windclad_od_tomahawk_buster', 'rush_mexican_typhoon_light', 'rush_mexican_typhoon_medium', 'rush_mexican_typhoon_heavy', 'rush_mexican_typhoon_od');
-- ===== luke (20 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_sand_blast_light', 'rush_sand_blast_medium', 'rush_sand_blast_heavy', 'rush_sand_blast_od');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_sand_blast_light', 'rush_sand_blast_medium', 'rush_sand_blast_heavy', 'rush_sand_blast_od', 'rush_flash_knuckle_light', 'rush_flash_knuckle_holding_light', 'rush_flash_knuckle_perfect_light', 'rush_flash_knuckle_medium', 'rush_flash_knuckle_holding_medium', 'rush_flash_knuckle_perfect_medium', 'rush_flash_knuckle_heavy', 'rush_flash_knuckle_holding_heavy', 'rush_flash_knuckle_perfect_heavy', 'rush_flash_knuckle_od', 'rush_avenger_od', 'rush_avenger', 'rush_rising_uppercut_light', 'rush_rising_uppercut_medium', 'rush_rising_uppercut_heavy', 'rush_rising_uppercut_od');
-- ===== m_bison (16 moves) =====
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_psycho_crusher_attack_light', 'rush_psycho_crusher_attack_medium', 'rush_psycho_crusher_attack_heavy', 'rush_psycho_crusher_attack_od', 'rush_double_knee_press_light', 'rush_double_knee_press_medium', 'rush_double_knee_press_heavy', 'rush_double_knee_press_od', 'rush_backfist_combo_light', 'rush_backfist_combo_medium', 'rush_backfist_combo_heavy', 'rush_backfist_combo_od', 'rush_shadow_rise_light', 'rush_shadow_rise_medium', 'rush_shadow_rise_heavy', 'rush_shadow_rise_od');
-- ===== mai (40 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_kachousen_light', 'rush_kachousen_holding_light', 'rush_flame_light_kachousen', 'rush_flame_light_kachousen_holding', 'rush_kachousen_medium', 'rush_kachousen_holding_medium', 'rush_flame_medium_kachousen', 'rush_flame_medium_kachousen_holding', 'rush_kachousen_heavy', 'rush_kachousen_holding_heavy', 'rush_flame_heavy_kachousen', 'rush_flame_heavy_kachousen_holding', 'rush_kachousen_od', 'rush_kachousen_holding_od', 'rush_flame_od_kachousen', 'rush_flame_od_kachousen_holding');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_kachousen_light', 'rush_kachousen_holding_light', 'rush_flame_light_kachousen', 'rush_flame_light_kachousen_holding', 'rush_kachousen_medium', 'rush_kachousen_holding_medium', 'rush_flame_medium_kachousen', 'rush_flame_medium_kachousen_holding', 'rush_kachousen_heavy', 'rush_kachousen_holding_heavy', 'rush_flame_heavy_kachousen', 'rush_flame_heavy_kachousen_holding', 'rush_kachousen_od', 'rush_kachousen_holding_od', 'rush_flame_od_kachousen', 'rush_flame_od_kachousen_holding', 'rush_ryuuenbu_light', 'rush_flame_light_ryuuenbu', 'rush_ryuuenbu_medium', 'rush_flame_medium_ryuuenbu', 'rush_ryuuenbu_heavy', 'rush_flame_heavy_ryuuenbu', 'rush_ryuuenbu_od', 'rush_flame_od_ryuuenbu', 'rush_hissatsu_shinobi_bachi_light', 'rush_flame_light_hissatsu_shinobi_bachi', 'rush_hissatsu_shinobi_bachi_medium', 'rush_flame_medium_hissatsu_shinobi_bachi', 'rush_hissatsu_shinobi_bachi_heavy', 'rush_flame_heavy_hissatsu_shinobi_bachi', 'rush_hissatsu_shinobi_bachi_od', 'rush_flame_od_hissatsu_shinobi_bachi', 'rush_hishou_ryuuenjin_light', 'rush_flame_light_hishou_ryuuenjin', 'rush_hishou_ryuuenjin_medium', 'rush_flame_medium_hishou_ryuuenjin', 'rush_hishou_ryuuenjin_heavy', 'rush_flame_heavy_hishou_ryuuenjin', 'rush_hishou_ryuuenjin_od', 'rush_flame_od_hishou_ryuuenjin');
-- ===== manon (20 moves) =====
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_manege_dore_light', 'rush_manege_dore_medium', 'rush_manege_dore_heavy', 'rush_manege_dore_od', 'rush_rond_point_light', 'rush_rond_point_medium', 'rush_rond_point_heavy', 'rush_rond_point_od', 'rush_degage_light', 'rush_degage_medium', 'rush_degage_heavy', 'rush_degage_od', 'rush_renverse_light', 'rush_renverse_medium', 'rush_renverse_heavy', 'rush_renverse_od', 'rush_renverse_feint_light', 'rush_renverse_feint_medium', 'rush_renverse_feint_heavy', 'rush_renverse_feint_od');
-- ===== marisa (24 moves) =====
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_gladius_light', 'rush_gladius_holding_light', 'rush_gladius_medium', 'rush_gladius_holding_medium', 'rush_gladius_heavy', 'rush_gladius_holding_heavy', 'rush_gladius_od', 'rush_gladius_holding_od', 'rush_dimachaerus_1hit_light', 'rush_dimachaerus_1hit_medium', 'rush_dimachaerus_1hit_heavy', 'rush_dimachaerus_1hit_od', 'rush_phalanx_light', 'rush_phalanx_medium', 'rush_phalanx_heavy', 'rush_phalanx_od', 'rush_quadriga_light', 'rush_quadriga_medium', 'rush_quadriga_heavy', 'rush_quadriga_od', 'rush_scutum_od', 'rush_scutum', 'rush_scutum_max_holding_od', 'rush_scutum_max_holding');
-- ===== rashid (31 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_whirlwind_shot_light', 'rush_whirlwind_shot_holding_light', 'rush_whirlwind_shot_max_holding_light', 'rush_whirlwind_shot_medium', 'rush_whirlwind_shot_holding_medium', 'rush_whirlwind_shot_max_holding_medium', 'rush_whirlwind_shot_heavy', 'rush_whirlwind_shot_holding_heavy', 'rush_whirlwind_shot_max_holding_heavy', 'rush_whirlwind_shot_od', 'rush_whirlwind_shot_holding_od');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_spinning_mixer_light', 'rush_buffed_light_spinning_mixer', 'rush_spinning_mixer_medium', 'rush_buffed_medium_spinning_mixer', 'rush_spinning_mixer_heavy', 'rush_buffed_heavy_spinning_mixer', 'rush_spinning_mixer_od', 'rush_buffed_od_spinning_mixer', 'rush_eagle_spike_light', 'rush_buffed_light_eagle_spike', 'rush_eagle_spike_medium', 'rush_buffed_medium_eagle_spike', 'rush_eagle_spike_heavy', 'rush_buffed_heavy_eagle_spike', 'rush_eagle_spike_od', 'rush_buffed_od_eagle_spike', 'rush_whirlwind_shot_light', 'rush_whirlwind_shot_holding_light', 'rush_whirlwind_shot_max_holding_light', 'rush_whirlwind_shot_medium', 'rush_whirlwind_shot_holding_medium', 'rush_whirlwind_shot_max_holding_medium', 'rush_whirlwind_shot_heavy', 'rush_whirlwind_shot_holding_heavy', 'rush_whirlwind_shot_max_holding_heavy', 'rush_whirlwind_shot_od', 'rush_whirlwind_shot_holding_od', 'rush_arabian_cyclone_light', 'rush_arabian_cyclone_medium', 'rush_arabian_cyclone_heavy', 'rush_arabian_cyclone_od');
-- ===== ryu (25 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_hadoken_light', 'rush_hadoken_medium', 'rush_hadoken_heavy', 'rush_denjin_charge_hadoken', 'rush_hadoken_od', 'rush_denjin_charge_od_hadoken');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_hadoken_light', 'rush_hadoken_medium', 'rush_hadoken_heavy', 'rush_denjin_charge_hadoken', 'rush_hadoken_od', 'rush_denjin_charge_od_hadoken', 'rush_shoryuken_light', 'rush_shoryuken_medium', 'rush_shoryuken_heavy', 'rush_shoryuken_od', 'rush_tatsumaki_senpu_kyaku_light', 'rush_tatsumaki_senpu_kyaku_medium', 'rush_tatsumaki_senpu_kyaku_heavy', 'rush_tatsumaki_senpu_kyaku_od', 'rush_high_blade_kick_light', 'rush_high_blade_kick_medium', 'rush_high_blade_kick_heavy', 'rush_high_blade_kick_od', 'rush_hashogeki_light', 'rush_hashogeki_medium', 'rush_hashogeki_heavy', 'rush_denjin_charge_hashogeki', 'rush_hashogeki_od', 'rush_denjin_charge_od_hashogeki', 'rush_denjin_charge');
-- ===== sagat (18 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_low_tiger_shot', 'rush_low_tiger_shot_od', 'rush_high_tiger_shot_medium', 'rush_high_tiger_shot_heavy', 'rush_high_tiger_shot_od');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_low_tiger_shot', 'rush_low_tiger_shot_od', 'rush_high_tiger_shot_medium', 'rush_high_tiger_shot_heavy', 'rush_high_tiger_shot_od', 'rush_tiger_uppercut_light', 'rush_tiger_uppercut_medium', 'rush_tiger_uppercut_heavy', 'rush_tiger_uppercut_holding_heavy', 'rush_tiger_uppercut_od', 'rush_tiger_knee_crush_light', 'rush_tiger_knee_crush_medium', 'rush_tiger_knee_crush_heavy', 'rush_tiger_knee_crush_od', 'rush_tiger_nexus_light', 'rush_tiger_nexus_medium', 'rush_tiger_nexus_heavy', 'rush_tiger_nexus_od');
-- ===== terry (21 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_power_wave_light', 'rush_power_wave_medium', 'rush_power_wave_od');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_power_wave_light', 'rush_power_wave_medium', 'rush_power_wave_od', 'rush_round_wave', 'rush_power_charge_light', 'rush_power_charge_medium', 'rush_power_charge_heavy', 'rush_power_charge_od', 'rush_quick_burn', 'rush_quick_burn_od', 'rush_burning_knuckle_medium', 'rush_burning_knuckle_heavy', 'rush_burning_knuckle_od', 'rush_crack_shoot_light', 'rush_crack_shoot_medium', 'rush_crack_shoot_heavy', 'rush_crack_shoot_od', 'rush_rising_tackle_light', 'rush_rising_tackle_medium', 'rush_rising_tackle_heavy', 'rush_rising_tackle_od');
-- ===== yasmine (21 moves) =====
UPDATE moves SET is_projectile = 1
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND is_projectile = 0 AND code IN ('rush_pangil_sa_likuran_light', 'rush_pangil_sa_likuran_medium', 'rush_pangil_sa_likuran_heavy', 'rush_pangil_sa_likuran_od');
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_daloy_ng_tubig_light', 'rush_daloy_ng_tubig_medium', 'rush_daloy_ng_tubig_heavy', 'rush_daloy_ng_tubig_od', 'rush_talim_ng_hangin_light', 'rush_talim_ng_hangin_medium', 'rush_talim_ng_hangin_heavy', 'rush_talim_ng_hangin_od', 'rush_mukha_ng_langit_light', 'rush_mukha_ng_langit_medium', 'rush_mukha_ng_langit_heavy', 'rush_mukha_ng_langit_od', 'rush_lipad_ng_agila_light', 'rush_lipad_ng_agila_medium', 'rush_lipad_ng_agila_heavy', 'rush_lipad_ng_agila_od', 'rush_pangil_sa_likuran_light', 'rush_pangil_sa_likuran_medium', 'rush_pangil_sa_likuran_heavy', 'rush_pangil_sa_likuran_od', 'rush_linya_ng_liwanag');
-- ===== zangief (11 moves) =====
UPDATE moves SET startup_basis = 'through'
WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND startup_basis = 'unknown' AND code IN ('rush_double_lariat_od', 'rush_double_lariat', 'rush_screw_piledriver_light', 'rush_screw_piledriver_medium', 'rush_screw_piledriver_heavy', 'rush_screw_piledriver_od', 'rush_russian_suplex', 'rush_russian_suplex_od', 'rush_siberian_express', 'rush_siberian_express_od', 'rush_tundra_storm');

-- ===== preset numeric: 必殺技のラッシュ版(CSV) =====
-- ===== aki (17 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_cruel_fate_heavy' AS code, 'DR > 214HK' AS alias_text
  UNION ALL SELECT 'rush_cruel_fate_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_cruel_fate_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_cruel_fate_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_nightshade_pulse', 'DR > 214LP'
  UNION ALL SELECT 'rush_nightshade_pulse_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_orchid_spring', 'DR > 214MP'
  UNION ALL SELECT 'rush_serpent_lash_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_serpent_lash_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_serpent_lash_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_serpent_lash_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_sinister_slide', 'DR > 2P+P'
  UNION ALL SELECT 'rush_snake_step_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_snake_step_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_snake_step_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_snake_step_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_toxic_wreath', 'DR > 214HP'
) AS v
WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== akuma (22 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_adamant_flame_1hit_heavy' AS code, 'DR > 214HP' AS alias_text
  UNION ALL SELECT 'rush_adamant_flame_1hit_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_adamant_flame_1hit_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_adamant_flame_1hit_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_ashura_senku_backward', 'DR > 4K+K+K'
  UNION ALL SELECT 'rush_ashura_senku_forward', 'DR > 6K+K+K'
  UNION ALL SELECT 'rush_gou_hadoken_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_gou_hadoken_holding_heavy', 'DR > 236HP(hold)'
  UNION ALL SELECT 'rush_gou_hadoken_holding_light', 'DR > 236LP(hold)'
  UNION ALL SELECT 'rush_gou_hadoken_holding_medium', 'DR > 236MP(hold)'
  UNION ALL SELECT 'rush_gou_hadoken_holding_od', 'DR > 236P+P(hold)'
  UNION ALL SELECT 'rush_gou_hadoken_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_gou_hadoken_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_gou_hadoken_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_gou_shoryuken_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_gou_shoryuken_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_gou_shoryuken_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_gou_shoryuken_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_od', 'DR > 214K+K'
) AS v
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== alex (12 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_aerial_knee_smash_heavy' AS code, 'DR > 623HK' AS alias_text
  UNION ALL SELECT 'rush_aerial_knee_smash_light', 'DR > 623LK'
  UNION ALL SELECT 'rush_aerial_knee_smash_medium', 'DR > 623MK'
  UNION ALL SELECT 'rush_aerial_knee_smash_od', 'DR > 623K+K'
  UNION ALL SELECT 'rush_flash_axe_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_flash_axe_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_flash_chop', 'DR > 236HP'
  UNION ALL SELECT 'rush_flash_chop_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_power_bomb_heavy', 'DR > 63214HP'
  UNION ALL SELECT 'rush_power_bomb_light', 'DR > 63214LP'
  UNION ALL SELECT 'rush_power_bomb_medium', 'DR > 63214MP'
  UNION ALL SELECT 'rush_power_bomb_od', 'DR > 63214P+P'
) AS v
WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== arjun (17 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_arm_of_justice_heavy' AS code, 'DR > 236HP' AS alias_text
  UNION ALL SELECT 'rush_arm_of_justice_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_arm_of_justice_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_arm_of_justice_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_breathing_ring', 'DR > 236K'
  UNION ALL SELECT 'rush_breathing_ring_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_cruel_shoulder_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_cruel_shoulder_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_cruel_shoulder_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_cruel_shoulder_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_divine_pillar_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_divine_pillar_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_divine_pillar_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_divine_pillar_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_ghastly_interrogation', 'DR > 63214P'
  UNION ALL SELECT 'rush_ghastly_interrogation_od', 'DR > 63214P+P'
  UNION ALL SELECT 'rush_indomitable_defense', 'DR > 22HK'
) AS v
WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== blanka (21 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_backstep_rolling_attack_heavy' AS code, 'DR > 63214HK' AS alias_text
  UNION ALL SELECT 'rush_backstep_rolling_attack_light', 'DR > 63214LK'
  UNION ALL SELECT 'rush_backstep_rolling_attack_medium', 'DR > 63214MK'
  UNION ALL SELECT 'rush_backstep_rolling_attack_od', 'DR > 63214K+K'
  UNION ALL SELECT 'rush_blanka_chan_bomb', 'DR > 22P'
  UNION ALL SELECT 'rush_electric_thunder', 'DR > 214P'
  UNION ALL SELECT 'rush_electric_thunder_holding', 'DR > 214P(hold)'
  UNION ALL SELECT 'rush_electric_thunder_holding_od', 'DR > 214P+P(hold)'
  UNION ALL SELECT 'rush_electric_thunder_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_rolling_attack_heavy', 'DR > [4]6HP'
  UNION ALL SELECT 'rush_rolling_attack_light', 'DR > [4]6LP'
  UNION ALL SELECT 'rush_rolling_attack_medium', 'DR > [4]6MP'
  UNION ALL SELECT 'rush_rolling_attack_od', 'DR > [4]6P+P'
  UNION ALL SELECT 'rush_vertical_rolling_attack_heavy', 'DR > [2]8HK'
  UNION ALL SELECT 'rush_vertical_rolling_attack_light', 'DR > [2]8LK'
  UNION ALL SELECT 'rush_vertical_rolling_attack_medium', 'DR > [2]8MK'
  UNION ALL SELECT 'rush_vertical_rolling_attack_od', 'DR > [2]8K+K'
  UNION ALL SELECT 'rush_wild_hunt_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_wild_hunt_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_wild_hunt_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_wild_hunt_od', 'DR > 236K+K'
) AS v
WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== c_viper (16 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_burning_kick_heavy' AS code, 'DR > 236HK' AS alias_text
  UNION ALL SELECT 'rush_burning_kick_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_burning_kick_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_burning_kick_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_focus_force', 'DR > 214K'
  UNION ALL SELECT 'rush_focus_force_holding', 'DR > 214K(hold)'
  UNION ALL SELECT 'rush_focus_force_holding_od', 'DR > 214K+K(hold)'
  UNION ALL SELECT 'rush_focus_force_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_seismic_hammer_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_seismic_hammer_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_seismic_hammer_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_seismic_hammer_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_thunder_dash_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_thunder_dash_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_thunder_dash_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_thunder_dash_od', 'DR > 214P+P'
) AS v
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== cammy (14 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_cannon_spike_heavy' AS code, 'DR > 623HK' AS alias_text
  UNION ALL SELECT 'rush_cannon_spike_holding_heavy', 'DR > 623HK(hold)'
  UNION ALL SELECT 'rush_cannon_spike_light', 'DR > 623LK'
  UNION ALL SELECT 'rush_cannon_spike_medium', 'DR > 623MK'
  UNION ALL SELECT 'rush_cannon_spike_od', 'DR > 623K+K'
  UNION ALL SELECT 'rush_quick_spin_knuckle_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_quick_spin_knuckle_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_quick_spin_knuckle_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_quick_spin_knuckle_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_spiral_arrow_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_spiral_arrow_holding_heavy', 'DR > 236HK(hold)'
  UNION ALL SELECT 'rush_spiral_arrow_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_spiral_arrow_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_spiral_arrow_od', 'DR > 236K+K'
) AS v
WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== chun_li (20 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_hazanshu_heavy' AS code, 'DR > 214HK' AS alias_text
  UNION ALL SELECT 'rush_hazanshu_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_hazanshu_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_hazanshu_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_hundred_lightning_kicks_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_hundred_lightning_kicks_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_hundred_lightning_kicks_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_hundred_lightning_kicks_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_kikoken_heavy', 'DR > [4]6HP'
  UNION ALL SELECT 'rush_kikoken_light', 'DR > [4]6LP'
  UNION ALL SELECT 'rush_kikoken_medium', 'DR > [4]6MP'
  UNION ALL SELECT 'rush_kikoken_od', 'DR > [4]6P+P'
  UNION ALL SELECT 'rush_spinning_bird_kick_heavy', 'DR > [2]8HK'
  UNION ALL SELECT 'rush_spinning_bird_kick_light', 'DR > [2]8LK'
  UNION ALL SELECT 'rush_spinning_bird_kick_medium', 'DR > [2]8MK'
  UNION ALL SELECT 'rush_spinning_bird_kick_od', 'DR > [2]8K+K'
  UNION ALL SELECT 'rush_tensho_kicks_heavy', 'DR > 22HK'
  UNION ALL SELECT 'rush_tensho_kicks_light', 'DR > 22LK'
  UNION ALL SELECT 'rush_tensho_kicks_medium', 'DR > 22MK'
  UNION ALL SELECT 'rush_tensho_kicks_od', 'DR > 22K+K'
) AS v
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== dee_jay (18 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_air_slasher_heavy' AS code, 'DR > [4]6HP' AS alias_text
  UNION ALL SELECT 'rush_air_slasher_light', 'DR > [4]6LP'
  UNION ALL SELECT 'rush_air_slasher_medium', 'DR > [4]6MP'
  UNION ALL SELECT 'rush_air_slasher_od', 'DR > [4]6P+P'
  UNION ALL SELECT 'rush_double_rolling_sobat', 'DR > 236HK'
  UNION ALL SELECT 'rush_double_rolling_sobat_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_jackknife_maximum_heavy', 'DR > [2]8HK'
  UNION ALL SELECT 'rush_jackknife_maximum_light', 'DR > [2]8LK'
  UNION ALL SELECT 'rush_jackknife_maximum_medium', 'DR > [2]8MK'
  UNION ALL SELECT 'rush_jackknife_maximum_od', 'DR > [2]8K+K'
  UNION ALL SELECT 'rush_jus_cool', 'DR > 214K'
  UNION ALL SELECT 'rush_jus_cool_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_machine_gun_uppercut_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_machine_gun_uppercut_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_machine_gun_uppercut_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_machine_gun_uppercut_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_quick_rolling_sobat', 'DR > 236MK'
  UNION ALL SELECT 'rush_roll_through_feint', 'DR > 236LK'
) AS v
WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== dhalsim (25 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_k_yoga_teleport_backward' AS code, 'DR > 4K+K+K' AS alias_text
  UNION ALL SELECT 'rush_k_yoga_teleport_forward', 'DR > 6K+K+K'
  UNION ALL SELECT 'rush_p_yoga_teleport_backward', 'DR > 4P+P+P'
  UNION ALL SELECT 'rush_yoga_arch_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_yoga_arch_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_yoga_arch_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_yoga_arch_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_yoga_blast_heavy', 'DR > 63214HK'
  UNION ALL SELECT 'rush_yoga_blast_light', 'DR > 63214LK'
  UNION ALL SELECT 'rush_yoga_blast_medium', 'DR > 63214MK'
  UNION ALL SELECT 'rush_yoga_blast_od', 'DR > 63214K+K'
  UNION ALL SELECT 'rush_yoga_fire_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_yoga_fire_holding_heavy', 'DR > 236HP(hold)'
  UNION ALL SELECT 'rush_yoga_fire_holding_light', 'DR > 236LP(hold)'
  UNION ALL SELECT 'rush_yoga_fire_holding_medium', 'DR > 236MP(hold)'
  UNION ALL SELECT 'rush_yoga_fire_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_yoga_fire_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_yoga_fire_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_yoga_flame_heavy', 'DR > 63214HP'
  UNION ALL SELECT 'rush_yoga_flame_light', 'DR > 63214LP'
  UNION ALL SELECT 'rush_yoga_flame_medium', 'DR > 63214MP'
  UNION ALL SELECT 'rush_yoga_flame_od', 'DR > 63214P+P'
  UNION ALL SELECT 'rush_yoga_float', 'DR > 2K+K'
  UNION ALL SELECT 'rush_yoga_float_forward', 'DR > 3K+K'
  UNION ALL SELECT 'rush_yoga_teleport', 'DR > 6P+P+P'
) AS v
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== e_honda (20 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_hundred_hand_slap_heavy' AS code, 'DR > 214HP' AS alias_text
  UNION ALL SELECT 'rush_hundred_hand_slap_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_hundred_hand_slap_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_hundred_hand_slap_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_neko_damashi', 'DR > 22P'
  UNION ALL SELECT 'rush_oicho_throw_heavy', 'DR > 63214HK'
  UNION ALL SELECT 'rush_oicho_throw_light', 'DR > 63214LK'
  UNION ALL SELECT 'rush_oicho_throw_medium', 'DR > 63214MK'
  UNION ALL SELECT 'rush_oicho_throw_od', 'DR > 63214K+K'
  UNION ALL SELECT 'rush_sumo_dash', 'DR > 236K'
  UNION ALL SELECT 'rush_sumo_dash_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_sumo_headbutt_heavy', 'DR > [4]6HP'
  UNION ALL SELECT 'rush_sumo_headbutt_light', 'DR > [4]6LP'
  UNION ALL SELECT 'rush_sumo_headbutt_medium', 'DR > [4]6MP'
  UNION ALL SELECT 'rush_sumo_headbutt_od', 'DR > [4]6P+P'
  UNION ALL SELECT 'rush_sumo_smash_heavy', 'DR > [2]8HK'
  UNION ALL SELECT 'rush_sumo_smash_light', 'DR > [2]8LK'
  UNION ALL SELECT 'rush_sumo_smash_medium', 'DR > [2]8MK'
  UNION ALL SELECT 'rush_sumo_smash_od', 'DR > [2]8K+K'
  UNION ALL SELECT 'rush_sumo_spirit', 'DR > 22K'
) AS v
WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== ed (19 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_kill_rush_backward' AS code, 'DR > 4K+K' AS alias_text
  UNION ALL SELECT 'rush_kill_rush_forward', 'DR > K+K'
  UNION ALL SELECT 'rush_psycho_blitz_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_psycho_blitz_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_psycho_blitz_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_psycho_blitz_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_psycho_flicker_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_psycho_flicker_holding_heavy', 'DR > 236HK(hold)'
  UNION ALL SELECT 'rush_psycho_flicker_holding_light', 'DR > 236LK(hold)'
  UNION ALL SELECT 'rush_psycho_flicker_holding_medium', 'DR > 236MK(hold)'
  UNION ALL SELECT 'rush_psycho_flicker_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_psycho_flicker_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_psycho_flicker_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_psycho_spark', 'DR > 236P'
  UNION ALL SELECT 'rush_psycho_spark_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_psycho_uppercut_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_psycho_uppercut_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_psycho_uppercut_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_psycho_uppercut_od', 'DR > 623P+P'
) AS v
WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== elena (20 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_lynx_song_heavy' AS code, 'DR > 236HP' AS alias_text
  UNION ALL SELECT 'rush_lynx_song_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_lynx_song_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_lynx_song_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_moon_glider_1hit_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_moon_glider_1hit_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_moon_glider_1hit_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_moon_glider_1hit_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_rhino_horn_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_rhino_horn_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_rhino_horn_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_rhino_horn_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_scratch_wheel_heavy', 'DR > 623HK'
  UNION ALL SELECT 'rush_scratch_wheel_light', 'DR > 623LK'
  UNION ALL SELECT 'rush_scratch_wheel_medium', 'DR > 623MK'
  UNION ALL SELECT 'rush_scratch_wheel_od', 'DR > 623K+K'
  UNION ALL SELECT 'rush_spinning_scythe_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_spinning_scythe_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_spinning_scythe_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_spinning_scythe_od', 'DR > 214K+K'
) AS v
WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== guile (12 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_somersault_kick_heavy' AS code, 'DR > [2]8HK' AS alias_text
  UNION ALL SELECT 'rush_somersault_kick_light', 'DR > [2]8LK'
  UNION ALL SELECT 'rush_somersault_kick_medium', 'DR > [2]8MK'
  UNION ALL SELECT 'rush_somersault_kick_od', 'DR > [2]8K+K'
  UNION ALL SELECT 'rush_sonic_blade_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_sonic_blade_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_sonic_blade_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_sonic_blade_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_sonic_boom_heavy', 'DR > [4]6HP'
  UNION ALL SELECT 'rush_sonic_boom_light', 'DR > [4]6LP'
  UNION ALL SELECT 'rush_sonic_boom_medium', 'DR > [4]6MP'
  UNION ALL SELECT 'rush_sonic_boom_od', 'DR > [4]6P+P'
) AS v
WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== ingrid (20 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_od_sun_shot_heavy' AS code, 'DR > 236MP+HP' AS alias_text
  UNION ALL SELECT 'rush_od_sun_shot_light', 'DR > 236LP+MP'
  UNION ALL SELECT 'rush_od_sun_shot_medium', 'DR > 236LP+HP'
  UNION ALL SELECT 'rush_sun_flare_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_sun_flare_lv1', 'DR > 214MP|214HP'
  UNION ALL SELECT 'rush_sun_flare_lv1_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_sun_flare_lv2', 'DR > 214HP'
  UNION ALL SELECT 'rush_sun_rise_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_sun_rise_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_sun_rise_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_sun_rise_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_sun_shot_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_sun_shot_holding_heavy', 'DR > 236HP(hold)'
  UNION ALL SELECT 'rush_sun_shot_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_sun_shot_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_sun_veil', 'DR > 22K'
  UNION ALL SELECT 'rush_sun_veil_od', 'DR > 22K+K'
  UNION ALL SELECT 'rush_vanishing_sun_backward', 'DR > 4K+K+K'
  UNION ALL SELECT 'rush_vanishing_sun_forward', 'DR > 6K+K+K'
  UNION ALL SELECT 'rush_vanishing_sun_upward', 'DR > 2K+K+K'
) AS v
WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== jamie (19 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_arrow_kick_heavy' AS code, 'DR > 623HK' AS alias_text
  UNION ALL SELECT 'rush_arrow_kick_light', 'DR > 623LK'
  UNION ALL SELECT 'rush_arrow_kick_medium', 'DR > 623MK'
  UNION ALL SELECT 'rush_arrow_kick_od', 'DR > 623K+K'
  UNION ALL SELECT 'rush_bakkai_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_bakkai_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_bakkai_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_bakkai_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_swagger_step_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_swagger_step_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_swagger_step_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_swagger_step_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_tenshin', 'DR > 63214K'
  UNION ALL SELECT 'rush_tenshin_od', 'DR > 63214K+K'
  UNION ALL SELECT 'rush_the_devil_inside', 'DR > 22P'
) AS v
WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== jp (22 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_amnesia' AS code, 'DR > 22K' AS alias_text
  UNION ALL SELECT 'rush_amnesia_od', 'DR > 22K+K'
  UNION ALL SELECT 'rush_departure_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_departure_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_departure_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_departure_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_departure_shadow_od', 'DR > ODヴィーハト・チェーニ'
  UNION ALL SELECT 'rush_departure_window', 'DR > 214LP/MP'
  UNION ALL SELECT 'rush_embrace', 'DR > 214K'
  UNION ALL SELECT 'rush_embrace_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_stribog_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_stribog_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_stribog_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_stribog_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_torbalan_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_torbalan_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_torbalan_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_torbalan_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_triglav_heavy', 'DR > 22HP'
  UNION ALL SELECT 'rush_triglav_light', 'DR > 22LP'
  UNION ALL SELECT 'rush_triglav_medium', 'DR > 22MP'
  UNION ALL SELECT 'rush_triglav_od', 'DR > 22P+P'
) AS v
WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== juri (14 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_ankensatsu' AS code, 'DR > 236MK' AS alias_text
  UNION ALL SELECT 'rush_ankensatsu_od', 'DR > 236LK+HK'
  UNION ALL SELECT 'rush_fuhajin_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_fuhajin_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_fuhajin_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_fuhajin_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_go_ohsatsu', 'DR > 236HK'
  UNION ALL SELECT 'rush_go_ohsatsu_od', 'DR > 236MK+HK'
  UNION ALL SELECT 'rush_saihasho', 'DR > 236LK'
  UNION ALL SELECT 'rush_saihasho_od', 'DR > 236LK+MK'
  UNION ALL SELECT 'rush_tensenrin_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_tensenrin_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_tensenrin_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_tensenrin_od', 'DR > 623P+P'
) AS v
WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== ken (20 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_dragonlash_kick_heavy' AS code, 'DR > 623HK' AS alias_text
  UNION ALL SELECT 'rush_dragonlash_kick_light', 'DR > 623LK'
  UNION ALL SELECT 'rush_dragonlash_kick_medium', 'DR > 623MK'
  UNION ALL SELECT 'rush_dragonlash_kick_od', 'DR > 623K+K'
  UNION ALL SELECT 'rush_hadoken_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_hadoken_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_hadoken_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_hadoken_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_jinrai_kick_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_jinrai_kick_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_jinrai_kick_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_jinrai_kick_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_shoryuken_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_shoryuken_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_shoryuken_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_shoryuken_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_od', 'DR > 214K+K'
) AS v
WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== kimberly (22 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_arc_step' AS code, 'DR > 弧空' AS alias_text
  UNION ALL SELECT 'rush_arc_step_od', 'DR > OD弧空'
  UNION ALL SELECT 'rush_bushin_senpukyaku_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_bushin_senpukyaku_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_bushin_senpukyaku_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_bushin_senpukyaku_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_genius_at_play', 'DR > 22P'
  UNION ALL SELECT 'rush_genius_at_play_od', 'DR > 22P+P'
  UNION ALL SELECT 'rush_hidden_variable', 'DR > 214P'
  UNION ALL SELECT 'rush_hidden_variable_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_shuriken_bomb_heavy', 'DR > 22HP'
  UNION ALL SELECT 'rush_shuriken_bomb_light', 'DR > 22LP'
  UNION ALL SELECT 'rush_shuriken_bomb_medium', 'DR > 22MP'
  UNION ALL SELECT 'rush_shuriken_bomb_spread_heavy', 'DR > 22MP+HP'
  UNION ALL SELECT 'rush_shuriken_bomb_spread_light', 'DR > 22LP+MP'
  UNION ALL SELECT 'rush_shuriken_bomb_spread_medium', 'DR > 22LP+HP'
  UNION ALL SELECT 'rush_sprint', 'DR > 236K'
  UNION ALL SELECT 'rush_sprint_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_vagabond_edge_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_vagabond_edge_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_vagabond_edge_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_vagabond_edge_od', 'DR > 236P+P'
) AS v
WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== lily (16 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_condor_spire_heavy' AS code, 'DR > 236HK' AS alias_text
  UNION ALL SELECT 'rush_condor_spire_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_condor_spire_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_condor_spire_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_condor_wind_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_condor_wind_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_condor_wind_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_condor_wind_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_mexican_typhoon_heavy', 'DR > 360HP'
  UNION ALL SELECT 'rush_mexican_typhoon_light', 'DR > 360LP'
  UNION ALL SELECT 'rush_mexican_typhoon_medium', 'DR > 360MP'
  UNION ALL SELECT 'rush_mexican_typhoon_od', 'DR > 360P+P'
  UNION ALL SELECT 'rush_tomahawk_buster_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_tomahawk_buster_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_tomahawk_buster_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_tomahawk_buster_od', 'DR > 623P+P'
) AS v
WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== luke (17 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_avenger' AS code, 'DR > 236K' AS alias_text
  UNION ALL SELECT 'rush_avenger_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_flash_knuckle_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_flash_knuckle_holding_heavy', 'DR > 214HP(hold)'
  UNION ALL SELECT 'rush_flash_knuckle_holding_light', 'DR > 214LP(hold)'
  UNION ALL SELECT 'rush_flash_knuckle_holding_medium', 'DR > 214MP(hold)'
  UNION ALL SELECT 'rush_flash_knuckle_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_flash_knuckle_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_flash_knuckle_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_rising_uppercut_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_rising_uppercut_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_rising_uppercut_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_rising_uppercut_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_sand_blast_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_sand_blast_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_sand_blast_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_sand_blast_od', 'DR > 236P+P'
) AS v
WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== m_bison (16 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_backfist_combo_heavy' AS code, 'DR > 214HP' AS alias_text
  UNION ALL SELECT 'rush_backfist_combo_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_backfist_combo_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_backfist_combo_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_double_knee_press_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_double_knee_press_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_double_knee_press_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_double_knee_press_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_psycho_crusher_attack_heavy', 'DR > [4]6HP'
  UNION ALL SELECT 'rush_psycho_crusher_attack_light', 'DR > [4]6LP'
  UNION ALL SELECT 'rush_psycho_crusher_attack_medium', 'DR > [4]6MP'
  UNION ALL SELECT 'rush_psycho_crusher_attack_od', 'DR > [4]6P+P'
  UNION ALL SELECT 'rush_shadow_rise_heavy', 'DR > [2]8HK'
  UNION ALL SELECT 'rush_shadow_rise_light', 'DR > [2]8LK'
  UNION ALL SELECT 'rush_shadow_rise_medium', 'DR > [2]8MK'
  UNION ALL SELECT 'rush_shadow_rise_od', 'DR > [2]8K+K'
) AS v
WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== mai (20 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_hishou_ryuuenjin_heavy' AS code, 'DR > 623HK' AS alias_text
  UNION ALL SELECT 'rush_hishou_ryuuenjin_light', 'DR > 623LK'
  UNION ALL SELECT 'rush_hishou_ryuuenjin_medium', 'DR > 623MK'
  UNION ALL SELECT 'rush_hishou_ryuuenjin_od', 'DR > 623K+K'
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_kachousen_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_kachousen_holding_heavy', 'DR > 236HP(hold)'
  UNION ALL SELECT 'rush_kachousen_holding_light', 'DR > 236LP(hold)'
  UNION ALL SELECT 'rush_kachousen_holding_medium', 'DR > 236MP(hold)'
  UNION ALL SELECT 'rush_kachousen_holding_od', 'DR > 236P+P(hold)'
  UNION ALL SELECT 'rush_kachousen_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_kachousen_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_kachousen_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_ryuuenbu_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_ryuuenbu_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_ryuuenbu_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_ryuuenbu_od', 'DR > 214P+P'
) AS v
WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== manon (16 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_degage_heavy' AS code, 'DR > 214HK' AS alias_text
  UNION ALL SELECT 'rush_degage_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_degage_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_degage_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_manege_dore_heavy', 'DR > 63214HP'
  UNION ALL SELECT 'rush_manege_dore_light', 'DR > 63214LP'
  UNION ALL SELECT 'rush_manege_dore_medium', 'DR > 63214MP'
  UNION ALL SELECT 'rush_manege_dore_od', 'DR > 63214P+P'
  UNION ALL SELECT 'rush_renverse_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_renverse_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_renverse_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_renverse_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_rond_point_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_rond_point_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_rond_point_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_rond_point_od', 'DR > 236K+K'
) AS v
WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== marisa (24 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_dimachaerus_1hit_heavy' AS code, 'DR > 214HP' AS alias_text
  UNION ALL SELECT 'rush_dimachaerus_1hit_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_dimachaerus_1hit_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_dimachaerus_1hit_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_gladius_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_gladius_holding_heavy', 'DR > 236HP(hold)'
  UNION ALL SELECT 'rush_gladius_holding_light', 'DR > 236LP(hold)'
  UNION ALL SELECT 'rush_gladius_holding_medium', 'DR > 236MP(hold)'
  UNION ALL SELECT 'rush_gladius_holding_od', 'DR > 236P+P(hold)'
  UNION ALL SELECT 'rush_gladius_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_gladius_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_gladius_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_phalanx_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_phalanx_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_phalanx_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_phalanx_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_quadriga_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_quadriga_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_quadriga_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_quadriga_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_scutum', 'DR > 214K'
  UNION ALL SELECT 'rush_scutum_max_holding', 'DR > 214K(hold)'
  UNION ALL SELECT 'rush_scutum_max_holding_od', 'DR > 214K+K(hold)'
  UNION ALL SELECT 'rush_scutum_od', 'DR > 214K+K'
) AS v
WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== rashid (20 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_arabian_cyclone_heavy' AS code, 'DR > 214HP' AS alias_text
  UNION ALL SELECT 'rush_arabian_cyclone_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_arabian_cyclone_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_arabian_cyclone_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_eagle_spike_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_eagle_spike_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_eagle_spike_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_eagle_spike_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_spinning_mixer_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_spinning_mixer_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_spinning_mixer_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_spinning_mixer_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_whirlwind_shot_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_whirlwind_shot_holding_heavy', 'DR > 236HK(hold)'
  UNION ALL SELECT 'rush_whirlwind_shot_holding_light', 'DR > 236LK(hold)'
  UNION ALL SELECT 'rush_whirlwind_shot_holding_medium', 'DR > 236MK(hold)'
  UNION ALL SELECT 'rush_whirlwind_shot_holding_od', 'DR > 236K+K(hold)'
  UNION ALL SELECT 'rush_whirlwind_shot_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_whirlwind_shot_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_whirlwind_shot_od', 'DR > 236K+K'
) AS v
WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== ryu (23 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_denjin_charge' AS code, 'DR > 22P' AS alias_text
  UNION ALL SELECT 'rush_denjin_charge_hadoken', 'DR > 236P'
  UNION ALL SELECT 'rush_denjin_charge_hashogeki', 'DR > 214P'
  UNION ALL SELECT 'rush_hadoken_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_hadoken_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_hadoken_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_hadoken_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_hashogeki_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_hashogeki_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_hashogeki_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_hashogeki_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_high_blade_kick_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_high_blade_kick_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_high_blade_kick_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_high_blade_kick_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_shoryuken_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_shoryuken_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_shoryuken_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_shoryuken_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_od', 'DR > 214K+K'
) AS v
WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== sagat (18 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_high_tiger_shot_heavy' AS code, 'DR > 236HP' AS alias_text
  UNION ALL SELECT 'rush_high_tiger_shot_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_high_tiger_shot_od', 'DR > 236MP+HP'
  UNION ALL SELECT 'rush_low_tiger_shot', 'DR > 236LP'
  UNION ALL SELECT 'rush_low_tiger_shot_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_tiger_knee_crush_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_tiger_knee_crush_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_tiger_knee_crush_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_tiger_knee_crush_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_tiger_nexus_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_tiger_nexus_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_tiger_nexus_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_tiger_nexus_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_tiger_uppercut_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_tiger_uppercut_holding_heavy', 'DR > 623HP(hold)'
  UNION ALL SELECT 'rush_tiger_uppercut_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_tiger_uppercut_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_tiger_uppercut_od', 'DR > 623P+P'
) AS v
WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== terry (21 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_burning_knuckle_heavy' AS code, 'DR > 214HP' AS alias_text
  UNION ALL SELECT 'rush_burning_knuckle_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_burning_knuckle_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_crack_shoot_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_crack_shoot_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_crack_shoot_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_crack_shoot_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_power_charge_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_power_charge_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_power_charge_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_power_charge_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_power_wave_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_power_wave_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_power_wave_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_quick_burn', 'DR > 214LP'
  UNION ALL SELECT 'rush_quick_burn_od', 'DR > 214LP+MP'
  UNION ALL SELECT 'rush_rising_tackle_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_rising_tackle_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_rising_tackle_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_rising_tackle_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_round_wave', 'DR > 236HP'
) AS v
WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== yasmine (21 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_daloy_ng_tubig_heavy' AS code, 'DR > 236HP' AS alias_text
  UNION ALL SELECT 'rush_daloy_ng_tubig_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_daloy_ng_tubig_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_daloy_ng_tubig_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_linya_ng_liwanag', 'DR > 4K+K'
  UNION ALL SELECT 'rush_lipad_ng_agila_heavy', 'DR > 623HK'
  UNION ALL SELECT 'rush_lipad_ng_agila_light', 'DR > 623LK'
  UNION ALL SELECT 'rush_lipad_ng_agila_medium', 'DR > 623MK'
  UNION ALL SELECT 'rush_lipad_ng_agila_od', 'DR > 623K+K'
  UNION ALL SELECT 'rush_mukha_ng_langit_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_mukha_ng_langit_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_mukha_ng_langit_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_mukha_ng_langit_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_pangil_sa_likuran_heavy', 'DR > 22HP'
  UNION ALL SELECT 'rush_pangil_sa_likuran_light', 'DR > 22LP'
  UNION ALL SELECT 'rush_pangil_sa_likuran_medium', 'DR > 22MP'
  UNION ALL SELECT 'rush_pangil_sa_likuran_od', 'DR > 22P+P'
  UNION ALL SELECT 'rush_talim_ng_hangin_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_talim_ng_hangin_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_talim_ng_hangin_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_talim_ng_hangin_od', 'DR > 214P+P'
) AS v
WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== zangief (9 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'numeric'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_double_lariat' AS code, 'DR > P+P' AS alias_text
  UNION ALL SELECT 'rush_double_lariat_od', 'DR > LP+MP+HP'
  UNION ALL SELECT 'rush_russian_suplex', 'DR > 63214K'
  UNION ALL SELECT 'rush_russian_suplex_od', 'DR > 63214K+K'
  UNION ALL SELECT 'rush_screw_piledriver_heavy', 'DR > 360HP'
  UNION ALL SELECT 'rush_screw_piledriver_light', 'DR > 360LP'
  UNION ALL SELECT 'rush_screw_piledriver_medium', 'DR > 360MP'
  UNION ALL SELECT 'rush_screw_piledriver_od', 'DR > 360P+P'
  UNION ALL SELECT 'rush_tundra_storm', 'DR > 22HK'
) AS v
WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND pa.move_id = m.id
  );

-- ===== preset srk: 必殺技のラッシュ版(CSV) =====
-- ===== aki (17 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_cruel_fate_heavy' AS code, 'DR > 214HK' AS alias_text
  UNION ALL SELECT 'rush_cruel_fate_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_cruel_fate_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_cruel_fate_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_nightshade_pulse', 'DR > 214LP'
  UNION ALL SELECT 'rush_nightshade_pulse_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_orchid_spring', 'DR > 214MP'
  UNION ALL SELECT 'rush_serpent_lash_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_serpent_lash_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_serpent_lash_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_serpent_lash_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_sinister_slide', 'DR > 2P+P'
  UNION ALL SELECT 'rush_snake_step_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_snake_step_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_snake_step_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_snake_step_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_toxic_wreath', 'DR > 214HP'
) AS v
WHERE c.code = 'aki' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== akuma (22 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_adamant_flame_1hit_heavy' AS code, 'DR > 214HP' AS alias_text
  UNION ALL SELECT 'rush_adamant_flame_1hit_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_adamant_flame_1hit_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_adamant_flame_1hit_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_ashura_senku_backward', 'DR > 4K+K+K'
  UNION ALL SELECT 'rush_ashura_senku_forward', 'DR > 6K+K+K'
  UNION ALL SELECT 'rush_gou_hadoken_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_gou_hadoken_holding_heavy', 'DR > 236HP(hold)'
  UNION ALL SELECT 'rush_gou_hadoken_holding_light', 'DR > 236LP(hold)'
  UNION ALL SELECT 'rush_gou_hadoken_holding_medium', 'DR > 236MP(hold)'
  UNION ALL SELECT 'rush_gou_hadoken_holding_od', 'DR > 236P+P(hold)'
  UNION ALL SELECT 'rush_gou_hadoken_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_gou_hadoken_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_gou_hadoken_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_gou_shoryuken_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_gou_shoryuken_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_gou_shoryuken_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_gou_shoryuken_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_tatsumaki_zanku_kyaku_od', 'DR > 214K+K'
) AS v
WHERE c.code = 'akuma' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== alex (12 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_aerial_knee_smash_heavy' AS code, 'DR > 623HK' AS alias_text
  UNION ALL SELECT 'rush_aerial_knee_smash_light', 'DR > 623LK'
  UNION ALL SELECT 'rush_aerial_knee_smash_medium', 'DR > 623MK'
  UNION ALL SELECT 'rush_aerial_knee_smash_od', 'DR > 623K+K'
  UNION ALL SELECT 'rush_flash_axe_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_flash_axe_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_flash_chop', 'DR > 236HP'
  UNION ALL SELECT 'rush_flash_chop_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_power_bomb_heavy', 'DR > 63214HP'
  UNION ALL SELECT 'rush_power_bomb_light', 'DR > 63214LP'
  UNION ALL SELECT 'rush_power_bomb_medium', 'DR > 63214MP'
  UNION ALL SELECT 'rush_power_bomb_od', 'DR > 63214P+P'
) AS v
WHERE c.code = 'alex' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== arjun (17 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_arm_of_justice_heavy' AS code, 'DR > 236HP' AS alias_text
  UNION ALL SELECT 'rush_arm_of_justice_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_arm_of_justice_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_arm_of_justice_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_breathing_ring', 'DR > 236K'
  UNION ALL SELECT 'rush_breathing_ring_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_cruel_shoulder_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_cruel_shoulder_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_cruel_shoulder_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_cruel_shoulder_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_divine_pillar_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_divine_pillar_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_divine_pillar_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_divine_pillar_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_ghastly_interrogation', 'DR > 63214P'
  UNION ALL SELECT 'rush_ghastly_interrogation_od', 'DR > 63214P+P'
  UNION ALL SELECT 'rush_indomitable_defense', 'DR > 22HK'
) AS v
WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== blanka (21 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_backstep_rolling_attack_heavy' AS code, 'DR > 63214HK' AS alias_text
  UNION ALL SELECT 'rush_backstep_rolling_attack_light', 'DR > 63214LK'
  UNION ALL SELECT 'rush_backstep_rolling_attack_medium', 'DR > 63214MK'
  UNION ALL SELECT 'rush_backstep_rolling_attack_od', 'DR > 63214K+K'
  UNION ALL SELECT 'rush_blanka_chan_bomb', 'DR > 22P'
  UNION ALL SELECT 'rush_electric_thunder', 'DR > 214P'
  UNION ALL SELECT 'rush_electric_thunder_holding', 'DR > 214P(hold)'
  UNION ALL SELECT 'rush_electric_thunder_holding_od', 'DR > 214P+P(hold)'
  UNION ALL SELECT 'rush_electric_thunder_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_rolling_attack_heavy', 'DR > [4]6HP'
  UNION ALL SELECT 'rush_rolling_attack_light', 'DR > [4]6LP'
  UNION ALL SELECT 'rush_rolling_attack_medium', 'DR > [4]6MP'
  UNION ALL SELECT 'rush_rolling_attack_od', 'DR > [4]6P+P'
  UNION ALL SELECT 'rush_vertical_rolling_attack_heavy', 'DR > [2]8HK'
  UNION ALL SELECT 'rush_vertical_rolling_attack_light', 'DR > [2]8LK'
  UNION ALL SELECT 'rush_vertical_rolling_attack_medium', 'DR > [2]8MK'
  UNION ALL SELECT 'rush_vertical_rolling_attack_od', 'DR > [2]8K+K'
  UNION ALL SELECT 'rush_wild_hunt_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_wild_hunt_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_wild_hunt_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_wild_hunt_od', 'DR > 236K+K'
) AS v
WHERE c.code = 'blanka' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== c_viper (16 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_burning_kick_heavy' AS code, 'DR > 236HK' AS alias_text
  UNION ALL SELECT 'rush_burning_kick_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_burning_kick_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_burning_kick_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_focus_force', 'DR > 214K'
  UNION ALL SELECT 'rush_focus_force_holding', 'DR > 214K(hold)'
  UNION ALL SELECT 'rush_focus_force_holding_od', 'DR > 214K+K(hold)'
  UNION ALL SELECT 'rush_focus_force_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_seismic_hammer_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_seismic_hammer_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_seismic_hammer_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_seismic_hammer_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_thunder_dash_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_thunder_dash_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_thunder_dash_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_thunder_dash_od', 'DR > 214P+P'
) AS v
WHERE c.code = 'c_viper' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== cammy (14 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_cannon_spike_heavy' AS code, 'DR > 623HK' AS alias_text
  UNION ALL SELECT 'rush_cannon_spike_holding_heavy', 'DR > 623HK(hold)'
  UNION ALL SELECT 'rush_cannon_spike_light', 'DR > 623LK'
  UNION ALL SELECT 'rush_cannon_spike_medium', 'DR > 623MK'
  UNION ALL SELECT 'rush_cannon_spike_od', 'DR > 623K+K'
  UNION ALL SELECT 'rush_quick_spin_knuckle_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_quick_spin_knuckle_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_quick_spin_knuckle_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_quick_spin_knuckle_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_spiral_arrow_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_spiral_arrow_holding_heavy', 'DR > 236HK(hold)'
  UNION ALL SELECT 'rush_spiral_arrow_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_spiral_arrow_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_spiral_arrow_od', 'DR > 236K+K'
) AS v
WHERE c.code = 'cammy' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== chun_li (20 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_hazanshu_heavy' AS code, 'DR > 214HK' AS alias_text
  UNION ALL SELECT 'rush_hazanshu_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_hazanshu_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_hazanshu_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_hundred_lightning_kicks_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_hundred_lightning_kicks_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_hundred_lightning_kicks_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_hundred_lightning_kicks_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_kikoken_heavy', 'DR > [4]6HP'
  UNION ALL SELECT 'rush_kikoken_light', 'DR > [4]6LP'
  UNION ALL SELECT 'rush_kikoken_medium', 'DR > [4]6MP'
  UNION ALL SELECT 'rush_kikoken_od', 'DR > [4]6P+P'
  UNION ALL SELECT 'rush_spinning_bird_kick_heavy', 'DR > [2]8HK'
  UNION ALL SELECT 'rush_spinning_bird_kick_light', 'DR > [2]8LK'
  UNION ALL SELECT 'rush_spinning_bird_kick_medium', 'DR > [2]8MK'
  UNION ALL SELECT 'rush_spinning_bird_kick_od', 'DR > [2]8K+K'
  UNION ALL SELECT 'rush_tensho_kicks_heavy', 'DR > 22HK'
  UNION ALL SELECT 'rush_tensho_kicks_light', 'DR > 22LK'
  UNION ALL SELECT 'rush_tensho_kicks_medium', 'DR > 22MK'
  UNION ALL SELECT 'rush_tensho_kicks_od', 'DR > 22K+K'
) AS v
WHERE c.code = 'chun_li' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== dee_jay (18 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_air_slasher_heavy' AS code, 'DR > [4]6HP' AS alias_text
  UNION ALL SELECT 'rush_air_slasher_light', 'DR > [4]6LP'
  UNION ALL SELECT 'rush_air_slasher_medium', 'DR > [4]6MP'
  UNION ALL SELECT 'rush_air_slasher_od', 'DR > [4]6P+P'
  UNION ALL SELECT 'rush_double_rolling_sobat', 'DR > 236HK'
  UNION ALL SELECT 'rush_double_rolling_sobat_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_jackknife_maximum_heavy', 'DR > [2]8HK'
  UNION ALL SELECT 'rush_jackknife_maximum_light', 'DR > [2]8LK'
  UNION ALL SELECT 'rush_jackknife_maximum_medium', 'DR > [2]8MK'
  UNION ALL SELECT 'rush_jackknife_maximum_od', 'DR > [2]8K+K'
  UNION ALL SELECT 'rush_jus_cool', 'DR > 214K'
  UNION ALL SELECT 'rush_jus_cool_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_machine_gun_uppercut_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_machine_gun_uppercut_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_machine_gun_uppercut_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_machine_gun_uppercut_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_quick_rolling_sobat', 'DR > 236MK'
  UNION ALL SELECT 'rush_roll_through_feint', 'DR > 236LK'
) AS v
WHERE c.code = 'dee_jay' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== dhalsim (25 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_k_yoga_teleport_backward' AS code, 'DR > 4K+K+K' AS alias_text
  UNION ALL SELECT 'rush_k_yoga_teleport_forward', 'DR > 6K+K+K'
  UNION ALL SELECT 'rush_p_yoga_teleport_backward', 'DR > 4P+P+P'
  UNION ALL SELECT 'rush_yoga_arch_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_yoga_arch_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_yoga_arch_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_yoga_arch_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_yoga_blast_heavy', 'DR > 63214HK'
  UNION ALL SELECT 'rush_yoga_blast_light', 'DR > 63214LK'
  UNION ALL SELECT 'rush_yoga_blast_medium', 'DR > 63214MK'
  UNION ALL SELECT 'rush_yoga_blast_od', 'DR > 63214K+K'
  UNION ALL SELECT 'rush_yoga_fire_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_yoga_fire_holding_heavy', 'DR > 236HP(hold)'
  UNION ALL SELECT 'rush_yoga_fire_holding_light', 'DR > 236LP(hold)'
  UNION ALL SELECT 'rush_yoga_fire_holding_medium', 'DR > 236MP(hold)'
  UNION ALL SELECT 'rush_yoga_fire_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_yoga_fire_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_yoga_fire_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_yoga_flame_heavy', 'DR > 63214HP'
  UNION ALL SELECT 'rush_yoga_flame_light', 'DR > 63214LP'
  UNION ALL SELECT 'rush_yoga_flame_medium', 'DR > 63214MP'
  UNION ALL SELECT 'rush_yoga_flame_od', 'DR > 63214P+P'
  UNION ALL SELECT 'rush_yoga_float', 'DR > 2K+K'
  UNION ALL SELECT 'rush_yoga_float_forward', 'DR > 3K+K'
  UNION ALL SELECT 'rush_yoga_teleport', 'DR > 6P+P+P'
) AS v
WHERE c.code = 'dhalsim' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== e_honda (20 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_hundred_hand_slap_heavy' AS code, 'DR > 214HP' AS alias_text
  UNION ALL SELECT 'rush_hundred_hand_slap_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_hundred_hand_slap_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_hundred_hand_slap_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_neko_damashi', 'DR > 22P'
  UNION ALL SELECT 'rush_oicho_throw_heavy', 'DR > 63214HK'
  UNION ALL SELECT 'rush_oicho_throw_light', 'DR > 63214LK'
  UNION ALL SELECT 'rush_oicho_throw_medium', 'DR > 63214MK'
  UNION ALL SELECT 'rush_oicho_throw_od', 'DR > 63214K+K'
  UNION ALL SELECT 'rush_sumo_dash', 'DR > 236K'
  UNION ALL SELECT 'rush_sumo_dash_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_sumo_headbutt_heavy', 'DR > [4]6HP'
  UNION ALL SELECT 'rush_sumo_headbutt_light', 'DR > [4]6LP'
  UNION ALL SELECT 'rush_sumo_headbutt_medium', 'DR > [4]6MP'
  UNION ALL SELECT 'rush_sumo_headbutt_od', 'DR > [4]6P+P'
  UNION ALL SELECT 'rush_sumo_smash_heavy', 'DR > [2]8HK'
  UNION ALL SELECT 'rush_sumo_smash_light', 'DR > [2]8LK'
  UNION ALL SELECT 'rush_sumo_smash_medium', 'DR > [2]8MK'
  UNION ALL SELECT 'rush_sumo_smash_od', 'DR > [2]8K+K'
  UNION ALL SELECT 'rush_sumo_spirit', 'DR > 22K'
) AS v
WHERE c.code = 'e_honda' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== ed (19 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_kill_rush_backward' AS code, 'DR > 4K+K' AS alias_text
  UNION ALL SELECT 'rush_kill_rush_forward', 'DR > K+K'
  UNION ALL SELECT 'rush_psycho_blitz_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_psycho_blitz_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_psycho_blitz_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_psycho_blitz_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_psycho_flicker_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_psycho_flicker_holding_heavy', 'DR > 236HK(hold)'
  UNION ALL SELECT 'rush_psycho_flicker_holding_light', 'DR > 236LK(hold)'
  UNION ALL SELECT 'rush_psycho_flicker_holding_medium', 'DR > 236MK(hold)'
  UNION ALL SELECT 'rush_psycho_flicker_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_psycho_flicker_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_psycho_flicker_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_psycho_spark', 'DR > 236P'
  UNION ALL SELECT 'rush_psycho_spark_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_psycho_uppercut_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_psycho_uppercut_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_psycho_uppercut_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_psycho_uppercut_od', 'DR > 623P+P'
) AS v
WHERE c.code = 'ed' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== elena (20 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_lynx_song_heavy' AS code, 'DR > 236HP' AS alias_text
  UNION ALL SELECT 'rush_lynx_song_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_lynx_song_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_lynx_song_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_moon_glider_1hit_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_moon_glider_1hit_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_moon_glider_1hit_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_moon_glider_1hit_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_rhino_horn_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_rhino_horn_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_rhino_horn_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_rhino_horn_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_scratch_wheel_heavy', 'DR > 623HK'
  UNION ALL SELECT 'rush_scratch_wheel_light', 'DR > 623LK'
  UNION ALL SELECT 'rush_scratch_wheel_medium', 'DR > 623MK'
  UNION ALL SELECT 'rush_scratch_wheel_od', 'DR > 623K+K'
  UNION ALL SELECT 'rush_spinning_scythe_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_spinning_scythe_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_spinning_scythe_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_spinning_scythe_od', 'DR > 214K+K'
) AS v
WHERE c.code = 'elena' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== guile (12 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_somersault_kick_heavy' AS code, 'DR > [2]8HK' AS alias_text
  UNION ALL SELECT 'rush_somersault_kick_light', 'DR > [2]8LK'
  UNION ALL SELECT 'rush_somersault_kick_medium', 'DR > [2]8MK'
  UNION ALL SELECT 'rush_somersault_kick_od', 'DR > [2]8K+K'
  UNION ALL SELECT 'rush_sonic_blade_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_sonic_blade_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_sonic_blade_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_sonic_blade_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_sonic_boom_heavy', 'DR > [4]6HP'
  UNION ALL SELECT 'rush_sonic_boom_light', 'DR > [4]6LP'
  UNION ALL SELECT 'rush_sonic_boom_medium', 'DR > [4]6MP'
  UNION ALL SELECT 'rush_sonic_boom_od', 'DR > [4]6P+P'
) AS v
WHERE c.code = 'guile' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== ingrid (20 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_od_sun_shot_heavy' AS code, 'DR > 236MP+HP' AS alias_text
  UNION ALL SELECT 'rush_od_sun_shot_light', 'DR > 236LP+MP'
  UNION ALL SELECT 'rush_od_sun_shot_medium', 'DR > 236LP+HP'
  UNION ALL SELECT 'rush_sun_flare_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_sun_flare_lv1', 'DR > 214MP|214HP'
  UNION ALL SELECT 'rush_sun_flare_lv1_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_sun_flare_lv2', 'DR > 214HP'
  UNION ALL SELECT 'rush_sun_rise_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_sun_rise_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_sun_rise_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_sun_rise_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_sun_shot_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_sun_shot_holding_heavy', 'DR > 236HP(hold)'
  UNION ALL SELECT 'rush_sun_shot_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_sun_shot_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_sun_veil', 'DR > 22K'
  UNION ALL SELECT 'rush_sun_veil_od', 'DR > 22K+K'
  UNION ALL SELECT 'rush_vanishing_sun_backward', 'DR > 4K+K+K'
  UNION ALL SELECT 'rush_vanishing_sun_forward', 'DR > 6K+K+K'
  UNION ALL SELECT 'rush_vanishing_sun_upward', 'DR > 2K+K+K'
) AS v
WHERE c.code = 'ingrid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== jamie (19 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_arrow_kick_heavy' AS code, 'DR > 623HK' AS alias_text
  UNION ALL SELECT 'rush_arrow_kick_light', 'DR > 623LK'
  UNION ALL SELECT 'rush_arrow_kick_medium', 'DR > 623MK'
  UNION ALL SELECT 'rush_arrow_kick_od', 'DR > 623K+K'
  UNION ALL SELECT 'rush_bakkai_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_bakkai_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_bakkai_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_bakkai_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_freeflow_strikes_1hit_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_swagger_step_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_swagger_step_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_swagger_step_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_swagger_step_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_tenshin', 'DR > 63214K'
  UNION ALL SELECT 'rush_tenshin_od', 'DR > 63214K+K'
  UNION ALL SELECT 'rush_the_devil_inside', 'DR > 22P'
) AS v
WHERE c.code = 'jamie' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== jp (22 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_amnesia' AS code, 'DR > 22K' AS alias_text
  UNION ALL SELECT 'rush_amnesia_od', 'DR > 22K+K'
  UNION ALL SELECT 'rush_departure_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_departure_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_departure_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_departure_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_departure_shadow_od', 'DR > ODヴィーハト・チェーニ'
  UNION ALL SELECT 'rush_departure_window', 'DR > 214LP/MP'
  UNION ALL SELECT 'rush_embrace', 'DR > 214K'
  UNION ALL SELECT 'rush_embrace_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_stribog_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_stribog_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_stribog_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_stribog_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_torbalan_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_torbalan_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_torbalan_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_torbalan_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_triglav_heavy', 'DR > 22HP'
  UNION ALL SELECT 'rush_triglav_light', 'DR > 22LP'
  UNION ALL SELECT 'rush_triglav_medium', 'DR > 22MP'
  UNION ALL SELECT 'rush_triglav_od', 'DR > 22P+P'
) AS v
WHERE c.code = 'jp' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== juri (14 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_ankensatsu' AS code, 'DR > 236MK' AS alias_text
  UNION ALL SELECT 'rush_ankensatsu_od', 'DR > 236LK+HK'
  UNION ALL SELECT 'rush_fuhajin_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_fuhajin_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_fuhajin_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_fuhajin_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_go_ohsatsu', 'DR > 236HK'
  UNION ALL SELECT 'rush_go_ohsatsu_od', 'DR > 236MK+HK'
  UNION ALL SELECT 'rush_saihasho', 'DR > 236LK'
  UNION ALL SELECT 'rush_saihasho_od', 'DR > 236LK+MK'
  UNION ALL SELECT 'rush_tensenrin_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_tensenrin_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_tensenrin_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_tensenrin_od', 'DR > 623P+P'
) AS v
WHERE c.code = 'juri' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== ken (20 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_dragonlash_kick_heavy' AS code, 'DR > 623HK' AS alias_text
  UNION ALL SELECT 'rush_dragonlash_kick_light', 'DR > 623LK'
  UNION ALL SELECT 'rush_dragonlash_kick_medium', 'DR > 623MK'
  UNION ALL SELECT 'rush_dragonlash_kick_od', 'DR > 623K+K'
  UNION ALL SELECT 'rush_hadoken_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_hadoken_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_hadoken_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_hadoken_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_jinrai_kick_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_jinrai_kick_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_jinrai_kick_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_jinrai_kick_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_shoryuken_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_shoryuken_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_shoryuken_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_shoryuken_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_od', 'DR > 214K+K'
) AS v
WHERE c.code = 'ken' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== kimberly (22 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_arc_step' AS code, 'DR > 弧空' AS alias_text
  UNION ALL SELECT 'rush_arc_step_od', 'DR > OD弧空'
  UNION ALL SELECT 'rush_bushin_senpukyaku_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_bushin_senpukyaku_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_bushin_senpukyaku_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_bushin_senpukyaku_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_genius_at_play', 'DR > 22P'
  UNION ALL SELECT 'rush_genius_at_play_od', 'DR > 22P+P'
  UNION ALL SELECT 'rush_hidden_variable', 'DR > 214P'
  UNION ALL SELECT 'rush_hidden_variable_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_shuriken_bomb_heavy', 'DR > 22HP'
  UNION ALL SELECT 'rush_shuriken_bomb_light', 'DR > 22LP'
  UNION ALL SELECT 'rush_shuriken_bomb_medium', 'DR > 22MP'
  UNION ALL SELECT 'rush_shuriken_bomb_spread_heavy', 'DR > 22MP+HP'
  UNION ALL SELECT 'rush_shuriken_bomb_spread_light', 'DR > 22LP+MP'
  UNION ALL SELECT 'rush_shuriken_bomb_spread_medium', 'DR > 22LP+HP'
  UNION ALL SELECT 'rush_sprint', 'DR > 236K'
  UNION ALL SELECT 'rush_sprint_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_vagabond_edge_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_vagabond_edge_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_vagabond_edge_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_vagabond_edge_od', 'DR > 236P+P'
) AS v
WHERE c.code = 'kimberly' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== lily (16 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_condor_spire_heavy' AS code, 'DR > 236HK' AS alias_text
  UNION ALL SELECT 'rush_condor_spire_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_condor_spire_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_condor_spire_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_condor_wind_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_condor_wind_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_condor_wind_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_condor_wind_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_mexican_typhoon_heavy', 'DR > 360HP'
  UNION ALL SELECT 'rush_mexican_typhoon_light', 'DR > 360LP'
  UNION ALL SELECT 'rush_mexican_typhoon_medium', 'DR > 360MP'
  UNION ALL SELECT 'rush_mexican_typhoon_od', 'DR > 360P+P'
  UNION ALL SELECT 'rush_tomahawk_buster_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_tomahawk_buster_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_tomahawk_buster_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_tomahawk_buster_od', 'DR > 623P+P'
) AS v
WHERE c.code = 'lily' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== luke (17 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_avenger' AS code, 'DR > 236K' AS alias_text
  UNION ALL SELECT 'rush_avenger_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_flash_knuckle_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_flash_knuckle_holding_heavy', 'DR > 214HP(hold)'
  UNION ALL SELECT 'rush_flash_knuckle_holding_light', 'DR > 214LP(hold)'
  UNION ALL SELECT 'rush_flash_knuckle_holding_medium', 'DR > 214MP(hold)'
  UNION ALL SELECT 'rush_flash_knuckle_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_flash_knuckle_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_flash_knuckle_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_rising_uppercut_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_rising_uppercut_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_rising_uppercut_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_rising_uppercut_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_sand_blast_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_sand_blast_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_sand_blast_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_sand_blast_od', 'DR > 236P+P'
) AS v
WHERE c.code = 'luke' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== m_bison (16 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_backfist_combo_heavy' AS code, 'DR > 214HP' AS alias_text
  UNION ALL SELECT 'rush_backfist_combo_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_backfist_combo_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_backfist_combo_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_double_knee_press_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_double_knee_press_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_double_knee_press_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_double_knee_press_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_psycho_crusher_attack_heavy', 'DR > [4]6HP'
  UNION ALL SELECT 'rush_psycho_crusher_attack_light', 'DR > [4]6LP'
  UNION ALL SELECT 'rush_psycho_crusher_attack_medium', 'DR > [4]6MP'
  UNION ALL SELECT 'rush_psycho_crusher_attack_od', 'DR > [4]6P+P'
  UNION ALL SELECT 'rush_shadow_rise_heavy', 'DR > [2]8HK'
  UNION ALL SELECT 'rush_shadow_rise_light', 'DR > [2]8LK'
  UNION ALL SELECT 'rush_shadow_rise_medium', 'DR > [2]8MK'
  UNION ALL SELECT 'rush_shadow_rise_od', 'DR > [2]8K+K'
) AS v
WHERE c.code = 'm_bison' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== mai (20 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_hishou_ryuuenjin_heavy' AS code, 'DR > 623HK' AS alias_text
  UNION ALL SELECT 'rush_hishou_ryuuenjin_light', 'DR > 623LK'
  UNION ALL SELECT 'rush_hishou_ryuuenjin_medium', 'DR > 623MK'
  UNION ALL SELECT 'rush_hishou_ryuuenjin_od', 'DR > 623K+K'
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_hissatsu_shinobi_bachi_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_kachousen_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_kachousen_holding_heavy', 'DR > 236HP(hold)'
  UNION ALL SELECT 'rush_kachousen_holding_light', 'DR > 236LP(hold)'
  UNION ALL SELECT 'rush_kachousen_holding_medium', 'DR > 236MP(hold)'
  UNION ALL SELECT 'rush_kachousen_holding_od', 'DR > 236P+P(hold)'
  UNION ALL SELECT 'rush_kachousen_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_kachousen_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_kachousen_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_ryuuenbu_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_ryuuenbu_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_ryuuenbu_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_ryuuenbu_od', 'DR > 214P+P'
) AS v
WHERE c.code = 'mai' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== manon (16 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_degage_heavy' AS code, 'DR > 214HK' AS alias_text
  UNION ALL SELECT 'rush_degage_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_degage_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_degage_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_manege_dore_heavy', 'DR > 63214HP'
  UNION ALL SELECT 'rush_manege_dore_light', 'DR > 63214LP'
  UNION ALL SELECT 'rush_manege_dore_medium', 'DR > 63214MP'
  UNION ALL SELECT 'rush_manege_dore_od', 'DR > 63214P+P'
  UNION ALL SELECT 'rush_renverse_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_renverse_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_renverse_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_renverse_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_rond_point_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_rond_point_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_rond_point_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_rond_point_od', 'DR > 236K+K'
) AS v
WHERE c.code = 'manon' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== marisa (24 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_dimachaerus_1hit_heavy' AS code, 'DR > 214HP' AS alias_text
  UNION ALL SELECT 'rush_dimachaerus_1hit_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_dimachaerus_1hit_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_dimachaerus_1hit_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_gladius_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_gladius_holding_heavy', 'DR > 236HP(hold)'
  UNION ALL SELECT 'rush_gladius_holding_light', 'DR > 236LP(hold)'
  UNION ALL SELECT 'rush_gladius_holding_medium', 'DR > 236MP(hold)'
  UNION ALL SELECT 'rush_gladius_holding_od', 'DR > 236P+P(hold)'
  UNION ALL SELECT 'rush_gladius_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_gladius_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_gladius_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_phalanx_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_phalanx_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_phalanx_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_phalanx_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_quadriga_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_quadriga_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_quadriga_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_quadriga_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_scutum', 'DR > 214K'
  UNION ALL SELECT 'rush_scutum_max_holding', 'DR > 214K(hold)'
  UNION ALL SELECT 'rush_scutum_max_holding_od', 'DR > 214K+K(hold)'
  UNION ALL SELECT 'rush_scutum_od', 'DR > 214K+K'
) AS v
WHERE c.code = 'marisa' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== rashid (20 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_arabian_cyclone_heavy' AS code, 'DR > 214HP' AS alias_text
  UNION ALL SELECT 'rush_arabian_cyclone_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_arabian_cyclone_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_arabian_cyclone_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_eagle_spike_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_eagle_spike_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_eagle_spike_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_eagle_spike_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_spinning_mixer_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_spinning_mixer_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_spinning_mixer_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_spinning_mixer_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_whirlwind_shot_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_whirlwind_shot_holding_heavy', 'DR > 236HK(hold)'
  UNION ALL SELECT 'rush_whirlwind_shot_holding_light', 'DR > 236LK(hold)'
  UNION ALL SELECT 'rush_whirlwind_shot_holding_medium', 'DR > 236MK(hold)'
  UNION ALL SELECT 'rush_whirlwind_shot_holding_od', 'DR > 236K+K(hold)'
  UNION ALL SELECT 'rush_whirlwind_shot_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_whirlwind_shot_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_whirlwind_shot_od', 'DR > 236K+K'
) AS v
WHERE c.code = 'rashid' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== ryu (23 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_denjin_charge' AS code, 'DR > 22P' AS alias_text
  UNION ALL SELECT 'rush_denjin_charge_hadoken', 'DR > 236P'
  UNION ALL SELECT 'rush_denjin_charge_hashogeki', 'DR > 214P'
  UNION ALL SELECT 'rush_hadoken_heavy', 'DR > 236HP'
  UNION ALL SELECT 'rush_hadoken_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_hadoken_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_hadoken_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_hashogeki_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_hashogeki_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_hashogeki_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_hashogeki_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_high_blade_kick_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_high_blade_kick_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_high_blade_kick_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_high_blade_kick_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_shoryuken_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_shoryuken_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_shoryuken_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_shoryuken_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_tatsumaki_senpu_kyaku_od', 'DR > 214K+K'
) AS v
WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== sagat (18 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_high_tiger_shot_heavy' AS code, 'DR > 236HP' AS alias_text
  UNION ALL SELECT 'rush_high_tiger_shot_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_high_tiger_shot_od', 'DR > 236MP+HP'
  UNION ALL SELECT 'rush_low_tiger_shot', 'DR > 236LP'
  UNION ALL SELECT 'rush_low_tiger_shot_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_tiger_knee_crush_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_tiger_knee_crush_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_tiger_knee_crush_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_tiger_knee_crush_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_tiger_nexus_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_tiger_nexus_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_tiger_nexus_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_tiger_nexus_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_tiger_uppercut_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_tiger_uppercut_holding_heavy', 'DR > 623HP(hold)'
  UNION ALL SELECT 'rush_tiger_uppercut_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_tiger_uppercut_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_tiger_uppercut_od', 'DR > 623P+P'
) AS v
WHERE c.code = 'sagat' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== terry (21 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_burning_knuckle_heavy' AS code, 'DR > 214HP' AS alias_text
  UNION ALL SELECT 'rush_burning_knuckle_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_burning_knuckle_od', 'DR > 214P+P'
  UNION ALL SELECT 'rush_crack_shoot_heavy', 'DR > 214HK'
  UNION ALL SELECT 'rush_crack_shoot_light', 'DR > 214LK'
  UNION ALL SELECT 'rush_crack_shoot_medium', 'DR > 214MK'
  UNION ALL SELECT 'rush_crack_shoot_od', 'DR > 214K+K'
  UNION ALL SELECT 'rush_power_charge_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_power_charge_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_power_charge_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_power_charge_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_power_wave_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_power_wave_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_power_wave_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_quick_burn', 'DR > 214LP'
  UNION ALL SELECT 'rush_quick_burn_od', 'DR > 214LP+MP'
  UNION ALL SELECT 'rush_rising_tackle_heavy', 'DR > 623HP'
  UNION ALL SELECT 'rush_rising_tackle_light', 'DR > 623LP'
  UNION ALL SELECT 'rush_rising_tackle_medium', 'DR > 623MP'
  UNION ALL SELECT 'rush_rising_tackle_od', 'DR > 623P+P'
  UNION ALL SELECT 'rush_round_wave', 'DR > 236HP'
) AS v
WHERE c.code = 'terry' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== yasmine (21 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_daloy_ng_tubig_heavy' AS code, 'DR > 236HP' AS alias_text
  UNION ALL SELECT 'rush_daloy_ng_tubig_light', 'DR > 236LP'
  UNION ALL SELECT 'rush_daloy_ng_tubig_medium', 'DR > 236MP'
  UNION ALL SELECT 'rush_daloy_ng_tubig_od', 'DR > 236P+P'
  UNION ALL SELECT 'rush_linya_ng_liwanag', 'DR > 4K+K'
  UNION ALL SELECT 'rush_lipad_ng_agila_heavy', 'DR > 623HK'
  UNION ALL SELECT 'rush_lipad_ng_agila_light', 'DR > 623LK'
  UNION ALL SELECT 'rush_lipad_ng_agila_medium', 'DR > 623MK'
  UNION ALL SELECT 'rush_lipad_ng_agila_od', 'DR > 623K+K'
  UNION ALL SELECT 'rush_mukha_ng_langit_heavy', 'DR > 236HK'
  UNION ALL SELECT 'rush_mukha_ng_langit_light', 'DR > 236LK'
  UNION ALL SELECT 'rush_mukha_ng_langit_medium', 'DR > 236MK'
  UNION ALL SELECT 'rush_mukha_ng_langit_od', 'DR > 236K+K'
  UNION ALL SELECT 'rush_pangil_sa_likuran_heavy', 'DR > 22HP'
  UNION ALL SELECT 'rush_pangil_sa_likuran_light', 'DR > 22LP'
  UNION ALL SELECT 'rush_pangil_sa_likuran_medium', 'DR > 22MP'
  UNION ALL SELECT 'rush_pangil_sa_likuran_od', 'DR > 22P+P'
  UNION ALL SELECT 'rush_talim_ng_hangin_heavy', 'DR > 214HP'
  UNION ALL SELECT 'rush_talim_ng_hangin_light', 'DR > 214LP'
  UNION ALL SELECT 'rush_talim_ng_hangin_medium', 'DR > 214MP'
  UNION ALL SELECT 'rush_talim_ng_hangin_od', 'DR > 214P+P'
) AS v
WHERE c.code = 'yasmine' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

-- ===== zangief (9 aliases) =====
INSERT INTO preset_aliases (preset_id, move_id, character_id, alias_text)
SELECT (SELECT id FROM presets WHERE code = 'srk'), m.id, m.character_id, v.alias_text
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'rush_double_lariat' AS code, 'DR > P+P' AS alias_text
  UNION ALL SELECT 'rush_double_lariat_od', 'DR > LP+MP+HP'
  UNION ALL SELECT 'rush_russian_suplex', 'DR > 63214K'
  UNION ALL SELECT 'rush_russian_suplex_od', 'DR > 63214K+K'
  UNION ALL SELECT 'rush_screw_piledriver_heavy', 'DR > 360HP'
  UNION ALL SELECT 'rush_screw_piledriver_light', 'DR > 360LP'
  UNION ALL SELECT 'rush_screw_piledriver_medium', 'DR > 360MP'
  UNION ALL SELECT 'rush_screw_piledriver_od', 'DR > 360P+P'
  UNION ALL SELECT 'rush_tundra_storm', 'DR > 22HK'
) AS v
WHERE c.code = 'zangief' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code
  AND NOT EXISTS (
      SELECT 1 FROM preset_aliases pa
      WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'srk') AND pa.move_id = m.id
  );

