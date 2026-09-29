-- 000011_data_fix_dhalsim_projectile_akuma_jump.down.sql
-- M43-03(D-1041): up が変えた値だけを元へ戻す。
-- ★層 B(CC-BY-SA-4.0)。SF6 の事実であり GAME_TABLES へ書くため `_data_` を持つ。
-- ★復元されないもの: up の冒頭を見ること(豪鬼のジャンプを利用者が既に 43 へ編集していた場合、本 down は 45 にする)。

-- (3) up が足した派生 17 行だけを明示的に消す(DES-003 §3.20。表を空にしない)。
DELETE FROM move_derivations
 WHERE child_move_id IN (
         SELECT id FROM moves
          WHERE character_id = (SELECT id FROM characters WHERE code = 'dhalsim')
            AND code IN ('yoga_comet_light', 'yoga_comet_medium', 'yoga_comet_heavy', 'yoga_comet_od'))
   AND parent_move_id IN (
         SELECT id FROM moves
          WHERE character_id = (SELECT id FROM characters WHERE code = 'dhalsim')
            AND code IN ('jump_neutral', 'jump_forward', 'jump_back'));

DELETE FROM move_derivations
 WHERE child_move_id IN (
         SELECT id FROM moves
          WHERE character_id = (SELECT id FROM characters WHERE code = 'cammy')
            AND code IN ('cannon_strike_light', 'cannon_strike_medium', 'cannon_strike_heavy', 'cannon_strike_od',
                         'sa2_aerial_killer_bee_spin'))
   AND parent_move_id IN (
         SELECT id FROM moves
          WHERE character_id = (SELECT id FROM characters WHERE code = 'cammy')
            AND code = 'jump_forward');

-- (2) 豪鬼のジャンプを 45 へ戻す(up が 43 にした行だけ。利用者が別の値へ編集した行は触らない)。
UPDATE moves SET total = 45
 WHERE character_id = (SELECT id FROM characters WHERE code = 'akuma')
   AND code IN ('jump_neutral', 'jump_forward', 'jump_back')
   AND total = 43;

-- (1) ダルシムの弾 22 行を 0 へ戻す(元の値は必ず 0。利用者が編集できない列)。
UPDATE moves SET is_projectile = 0
 WHERE character_id = (SELECT id FROM characters WHERE code = 'dhalsim')
   AND code IN (
     'yoga_fire_light', 'yoga_fire_medium', 'yoga_fire_heavy', 'yoga_fire_od',
     'yoga_fire_holding_light', 'yoga_fire_holding_medium', 'yoga_fire_holding_heavy',
     'yoga_arch_light', 'yoga_arch_medium', 'yoga_arch_heavy', 'yoga_arch_od',
     'yoga_flame_light', 'yoga_flame_medium', 'yoga_flame_heavy', 'yoga_flame_od',
     'yoga_comet_light', 'yoga_comet_medium', 'yoga_comet_heavy', 'yoga_comet_od',
     'sa2_yoga_sunburst', 'sa2_yoga_sunburst_holding', 'sa2_yoga_sunburst_max_holding'
   );
