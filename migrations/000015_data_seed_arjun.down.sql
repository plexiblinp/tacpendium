-- 000015_data_seed_arjun.down.sql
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
-- down は up の逆である(FK の逆順に、アルジュンの行だけを消す)。
-- ★忠実に戻せないもの:
--   (1) sqlite_sequence(characters ・moves 等の AUTOINCREMENT の採番の位置)は戻さない(次の採番が飛ぶだけで、行は戻る)。
--   (2) 利用者が up の後にアルジュンで作った行(コンボ ・セットプレイ ・メインキャラの設定等)は消さない。
--       マイグレは FK=OFF の接続で走るため down は止まらず、それらの行の character_id ／ move_id は
--       宙吊りになる(既存の生成器の down と同じ扱い)。カスタムプリセットの別名だけは、アルジュンの技を指す行を消す。

-- ===== move_derivations: arjun の 13 組 =====
DELETE FROM move_derivations WHERE (child_move_id, parent_move_id) IN (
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
      ));

-- ===== preset srk: arjun(移動系 9 code ＋ CSV) =====
-- ===== arjun =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND move_id IN (
    SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code IN ('above_the_law', 'arm_of_justice_heavy', 'arm_of_justice_light', 'arm_of_justice_medium', 'arm_of_justice_od', 'blade_of_duty', 'breathing_ring', 'breathing_ring_od', 'breathing_shockwave_light', 'breathing_shockwave_medium', 'ca_yakshas_order', 'crouching_heavy_kick', 'crouching_heavy_punch', 'crouching_light_kick', 'crouching_light_punch', 'crouching_medium_kick', 'crouching_medium_punch', 'cruel_shoulder_heavy', 'cruel_shoulder_light', 'cruel_shoulder_medium', 'cruel_shoulder_od', 'divine_pillar_heavy', 'divine_pillar_light', 'divine_pillar_medium', 'divine_pillar_od', 'drive_impact', 'drive_parry', 'follow_up', 'ghastly_interrogation', 'ghastly_interrogation_od', 'hot_pursuit', 'impose_order', 'indomitable_defense', 'jumping_heavy_kick', 'jumping_heavy_punch', 'jumping_light_kick', 'jumping_light_punch', 'jumping_medium_kick', 'jumping_medium_punch', 'justice_beyond_heavy', 'justice_beyond_light', 'justice_beyond_medium', 'justice_beyond_od', 'loose_cannon', 'moral_breakdown', 'penitent_fist', 'penitent_fist_holding', 'rush_above_the_law', 'rush_blade_of_duty', 'rush_crouching_heavy_kick', 'rush_crouching_heavy_punch', 'rush_crouching_light_kick', 'rush_crouching_light_punch', 'rush_crouching_medium_kick', 'rush_crouching_medium_punch', 'rush_standing_heavy_kick', 'rush_standing_heavy_punch', 'rush_standing_light_kick', 'rush_standing_light_punch', 'rush_standing_medium_kick', 'rush_standing_medium_punch', 'sa1_howling_destruction', 'sa2_instant_oblivion', 'sa3_yakshas_order', 'standing_heavy_kick', 'standing_heavy_punch', 'standing_light_kick', 'standing_light_punch', 'standing_medium_kick', 'standing_medium_punch', 'suppression', 'throw_back', 'throw_forward'));

-- ===== 層 C-1: 移動系(1 キャラ) =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk') AND move_id IN (
    SELECT m.id FROM moves m
    JOIN characters c ON c.id = m.character_id
    JOIN games g ON g.id = c.game_id AND g.code = 'sf6'
    WHERE c.code IN ('arjun') AND m.category = 'system' AND m.code IN ('forward', 'back', 'dash_forward', 'dash_back', 'jump_neutral', 'jump_forward', 'jump_back', 'micro_forward', 'micro_back'));

-- ===== preset numeric: arjun(移動系 9 code ＋ CSV) =====
-- ===== arjun =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND move_id IN (
    SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code IN ('above_the_law', 'arm_of_justice_heavy', 'arm_of_justice_light', 'arm_of_justice_medium', 'arm_of_justice_od', 'blade_of_duty', 'breathing_ring', 'breathing_ring_od', 'breathing_shockwave_light', 'breathing_shockwave_medium', 'ca_yakshas_order', 'crouching_heavy_kick', 'crouching_heavy_punch', 'crouching_light_kick', 'crouching_light_punch', 'crouching_medium_kick', 'crouching_medium_punch', 'cruel_shoulder_heavy', 'cruel_shoulder_light', 'cruel_shoulder_medium', 'cruel_shoulder_od', 'divine_pillar_heavy', 'divine_pillar_light', 'divine_pillar_medium', 'divine_pillar_od', 'drive_impact', 'drive_parry', 'follow_up', 'ghastly_interrogation', 'ghastly_interrogation_od', 'hot_pursuit', 'impose_order', 'indomitable_defense', 'jumping_heavy_kick', 'jumping_heavy_punch', 'jumping_light_kick', 'jumping_light_punch', 'jumping_medium_kick', 'jumping_medium_punch', 'justice_beyond_heavy', 'justice_beyond_light', 'justice_beyond_medium', 'justice_beyond_od', 'loose_cannon', 'moral_breakdown', 'penitent_fist', 'penitent_fist_holding', 'rush_above_the_law', 'rush_blade_of_duty', 'rush_crouching_heavy_kick', 'rush_crouching_heavy_punch', 'rush_crouching_light_kick', 'rush_crouching_light_punch', 'rush_crouching_medium_kick', 'rush_crouching_medium_punch', 'rush_standing_heavy_kick', 'rush_standing_heavy_punch', 'rush_standing_light_kick', 'rush_standing_light_punch', 'rush_standing_medium_kick', 'rush_standing_medium_punch', 'sa1_howling_destruction', 'sa2_instant_oblivion', 'sa3_yakshas_order', 'standing_heavy_kick', 'standing_heavy_punch', 'standing_light_kick', 'standing_light_punch', 'standing_medium_kick', 'standing_medium_punch', 'suppression', 'throw_back', 'throw_forward'));

-- ===== 層 C-1: 移動系(1 キャラ) =====
DELETE FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric') AND move_id IN (
    SELECT m.id FROM moves m
    JOIN characters c ON c.id = m.character_id
    JOIN games g ON g.id = c.game_id AND g.code = 'sf6'
    WHERE c.code IN ('arjun') AND m.category = 'system' AND m.code IN ('forward', 'back', 'dash_forward', 'dash_back', 'jump_neutral', 'jump_forward', 'jump_back', 'micro_forward', 'micro_back'));

-- ===== move_commands: arjun(CSV) =====
-- ===== arjun =====
DELETE FROM move_commands WHERE move_id IN (
    SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code IN ('sa2_instant_oblivion', 'divine_pillar_heavy', 'divine_pillar_od', 'divine_pillar_light', 'divine_pillar_medium', 'indomitable_defense', 'sa1_howling_destruction', 'sa3_yakshas_order', 'ca_yakshas_order', 'arm_of_justice_heavy', 'breathing_ring', 'breathing_ring_od', 'arm_of_justice_light', 'arm_of_justice_medium', 'arm_of_justice_od', 'crouching_heavy_kick', 'crouching_heavy_punch', 'crouching_light_kick', 'crouching_light_punch', 'crouching_medium_kick', 'crouching_medium_punch', 'throw_back', 'throw_forward', 'cruel_shoulder_heavy', 'cruel_shoulder_light', 'cruel_shoulder_medium', 'cruel_shoulder_od', 'ghastly_interrogation', 'ghastly_interrogation_od', 'above_the_law', 'blade_of_duty', 'standing_heavy_kick', 'jumping_heavy_kick', 'penitent_fist', 'penitent_fist_holding', 'standing_heavy_punch', 'jumping_heavy_punch', 'drive_impact', 'loose_cannon', 'hot_pursuit', 'suppression', 'standing_light_kick', 'jumping_light_kick', 'standing_light_punch', 'jumping_light_punch', 'standing_medium_kick', 'jumping_medium_kick', 'impose_order', 'standing_medium_punch', 'jumping_medium_punch', 'drive_parry'));

-- ===== moves: arjun の system move 10 code(移動 9 code ＋ drive_reversal。CSV に無い) =====
DELETE FROM preset_aliases WHERE move_id IN (
    SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code IN ('forward', 'back', 'micro_forward', 'micro_back', 'dash_forward', 'dash_back', 'jump_neutral', 'jump_forward', 'jump_back', 'drive_reversal'));
DELETE FROM moves WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('forward', 'back', 'micro_forward', 'micro_back', 'dash_forward', 'dash_back', 'jump_neutral', 'jump_forward', 'jump_back', 'drive_reversal');

-- ===== moves: arjun(CSV。official_ja_move の別名 ・rush の original_move_id を含む) =====
-- ===== arjun =====
DELETE FROM preset_aliases WHERE move_id IN (
    SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code IN ('standing_light_punch', 'standing_light_kick', 'standing_medium_punch', 'standing_medium_kick', 'standing_heavy_punch', 'standing_heavy_kick', 'crouching_light_punch', 'crouching_light_kick', 'crouching_medium_punch', 'crouching_medium_kick', 'crouching_heavy_punch', 'crouching_heavy_kick', 'jumping_light_punch', 'jumping_light_kick', 'jumping_medium_punch', 'jumping_medium_kick', 'jumping_heavy_punch', 'jumping_heavy_kick', 'drive_impact', 'throw_forward', 'throw_back', 'drive_parry', 'blade_of_duty', 'above_the_law', 'arm_of_justice_light', 'arm_of_justice_medium', 'arm_of_justice_heavy', 'arm_of_justice_od', 'follow_up', 'follow_up_od', 'cruel_shoulder_light', 'cruel_shoulder_medium', 'cruel_shoulder_heavy', 'cruel_shoulder_od', 'justice_beyond_od', 'justice_beyond_light', 'justice_beyond_medium', 'justice_beyond_heavy', 'breathing_ring_od', 'breathing_ring', 'breathing_shockwave_light', 'breathing_shockwave_medium', 'breathing_shockwave_heavy', 'breathing_shockwave_od', 'divine_pillar_light', 'divine_pillar_medium', 'divine_pillar_heavy', 'divine_pillar_od', 'divine_pillar_projectile_light', 'divine_pillar_projectile_holding_light', 'divine_pillar_projectile_medium', 'divine_pillar_projectile_holding_medium', 'divine_pillar_projectile_heavy', 'divine_pillar_projectile_holding_heavy', 'divine_pillar_projectile_od', 'divine_pillar_projectile_holding_od', 'ghastly_interrogation_od', 'ghastly_interrogation', 'indomitable_defense', 'moral_breakdown', 'sa1_howling_destruction', 'sa2_instant_oblivion', 'sa3_yakshas_order', 'ca_yakshas_order', 'impose_order', 'loose_cannon', 'suppression', 'hot_pursuit', 'penitent_fist', 'penitent_fist_holding', 'rush_standing_light_punch', 'rush_standing_light_kick', 'rush_standing_medium_punch', 'rush_standing_medium_kick', 'rush_standing_heavy_punch', 'rush_standing_heavy_kick', 'rush_crouching_light_punch', 'rush_crouching_light_kick', 'rush_crouching_medium_punch', 'rush_crouching_medium_kick', 'rush_crouching_heavy_punch', 'rush_crouching_heavy_kick', 'rush_blade_of_duty', 'rush_above_the_law'));
DELETE FROM moves WHERE character_id IN (SELECT c.id FROM characters c WHERE c.code = 'arjun' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'))
  AND code IN ('standing_light_punch', 'standing_light_kick', 'standing_medium_punch', 'standing_medium_kick', 'standing_heavy_punch', 'standing_heavy_kick', 'crouching_light_punch', 'crouching_light_kick', 'crouching_medium_punch', 'crouching_medium_kick', 'crouching_heavy_punch', 'crouching_heavy_kick', 'jumping_light_punch', 'jumping_light_kick', 'jumping_medium_punch', 'jumping_medium_kick', 'jumping_heavy_punch', 'jumping_heavy_kick', 'drive_impact', 'throw_forward', 'throw_back', 'drive_parry', 'blade_of_duty', 'above_the_law', 'arm_of_justice_light', 'arm_of_justice_medium', 'arm_of_justice_heavy', 'arm_of_justice_od', 'follow_up', 'follow_up_od', 'cruel_shoulder_light', 'cruel_shoulder_medium', 'cruel_shoulder_heavy', 'cruel_shoulder_od', 'justice_beyond_od', 'justice_beyond_light', 'justice_beyond_medium', 'justice_beyond_heavy', 'breathing_ring_od', 'breathing_ring', 'breathing_shockwave_light', 'breathing_shockwave_medium', 'breathing_shockwave_heavy', 'breathing_shockwave_od', 'divine_pillar_light', 'divine_pillar_medium', 'divine_pillar_heavy', 'divine_pillar_od', 'divine_pillar_projectile_light', 'divine_pillar_projectile_holding_light', 'divine_pillar_projectile_medium', 'divine_pillar_projectile_holding_medium', 'divine_pillar_projectile_heavy', 'divine_pillar_projectile_holding_heavy', 'divine_pillar_projectile_od', 'divine_pillar_projectile_holding_od', 'ghastly_interrogation_od', 'ghastly_interrogation', 'indomitable_defense', 'moral_breakdown', 'sa1_howling_destruction', 'sa2_instant_oblivion', 'sa3_yakshas_order', 'ca_yakshas_order', 'impose_order', 'loose_cannon', 'suppression', 'hot_pursuit', 'penitent_fist', 'penitent_fist_holding', 'rush_standing_light_punch', 'rush_standing_light_kick', 'rush_standing_medium_punch', 'rush_standing_medium_kick', 'rush_standing_heavy_punch', 'rush_standing_heavy_kick', 'rush_crouching_light_punch', 'rush_crouching_light_kick', 'rush_crouching_medium_punch', 'rush_crouching_medium_kick', 'rush_crouching_heavy_punch', 'rush_crouching_heavy_kick', 'rush_blade_of_duty', 'rush_above_the_law');

-- ===== characters: arjun =====
DELETE FROM characters WHERE code = 'arjun' AND game_id IN (SELECT id FROM games WHERE code = 'sf6');

