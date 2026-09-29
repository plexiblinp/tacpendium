-- 000011_data_fix_dhalsim_projectile_akuma_jump.up.sql
-- M43-03(データの訂正の束・D-1041): seed の誤データを直す。
-- ★層 B(CC-BY-SA-4.0)。SF6 の事実であり GAME_TABLES へ書くため `_data_` を持つ。
-- ★スキーマ変更なし。★既存のマイグレ(000001〜000010)は書き換えない(SUPP-001 §5.5.4)。⇒ UPDATE / INSERT で足す。
--
-- (1) ダルシムの弾 22 行の is_projectile を 1 にする(followup `seed-dhalsim-yoga-fire-not-projectile`)。
--     開発者が「弾」と確定した 22 行＝ヨガファイア 7 ・ヨガアーチ 4 ・ヨガフレイム 4 ・ヨガコメット 4 ・SA2 ヨガサンバースト 3。
--     ★同じ系統でも yoga_blast_*(ヨガブラスト)は対象外。code を列挙し、それ以外の行は触らない。
--     ★character_data/dhalsim.csv も同じ 22 行を true にしてある(CSV と DB の一致は
--       TestRun_HEAD_SeedValuesMatchCSV が見る)。
--     ★is_projectile は利用者が編集できない列(PATCH /api/moves/:id に無い)。⇒ 元の値は必ず 0 であり、down は 0 へ戻せば忠実。
--
-- (2) 豪鬼の移動技 jump_neutral / jump_forward / jump_back の total を 45 → 43 にする
--     (followup `akuma-jump-total-typo`。開発者＝「豪鬼も 43F の順キャラ。設定ミス」。3 行とも 43＝M43-03 §9.4-1)。
--     ★安全飛びの値(characters.custom_states の safe_jump・000010)は既に 43 であり触らない。
--     ★total は利用者が編集できる列である。⇒ `AND total = 45`(seed の値のまま)の行だけを直す。
--       利用者が別の値へ編集した行は上書きしない。
--
-- (3) ジャンプからの派生の登録漏れ 17 行を move_derivations へ足す
--     (followup `aerial-special-jump-derivation-missing`。範囲と親は開発者の決定＝M43-03 §9.4-2):
--       ダルシム yoga_comet_{light,medium,heavy,od} ← jump_neutral / jump_forward / jump_back(4 × 3 ＝ 12 行。
--         notes_tool「後方、垂直、前方ジャンプから」)
--       キャミィ cannon_strike_{light,medium,heavy,od} ・sa2_aerial_killer_bee_spin ← jump_forward(5 行)
--     ★ベガ somersault_skull_diver は対象外(開発者＝別物)。
--     ★is_derived ・startup_basis(9 行とも through)は変えない。
--
-- ★down で復元されないもの: 利用者が豪鬼のジャンプの total を既に 43 へ編集していた場合、
--   up は何も変えないが、down はその行を 45 にする(編集の有無を記録していないため区別できない)。
--   コンボ ・プリセットの表記 ・利用者が作った技は、本マイグレが触らないため影響を受けない。

UPDATE moves SET is_projectile = 1
 WHERE character_id = (SELECT id FROM characters WHERE code = 'dhalsim')
   AND code IN (
     'yoga_fire_light', 'yoga_fire_medium', 'yoga_fire_heavy', 'yoga_fire_od',
     'yoga_fire_holding_light', 'yoga_fire_holding_medium', 'yoga_fire_holding_heavy',
     'yoga_arch_light', 'yoga_arch_medium', 'yoga_arch_heavy', 'yoga_arch_od',
     'yoga_flame_light', 'yoga_flame_medium', 'yoga_flame_heavy', 'yoga_flame_od',
     'yoga_comet_light', 'yoga_comet_medium', 'yoga_comet_heavy', 'yoga_comet_od',
     'sa2_yoga_sunburst', 'sa2_yoga_sunburst_holding', 'sa2_yoga_sunburst_max_holding'
   );

UPDATE moves SET total = 43
 WHERE character_id = (SELECT id FROM characters WHERE code = 'akuma')
   AND code IN ('jump_neutral', 'jump_forward', 'jump_back')
   AND total = 45;

INSERT INTO move_derivations (child_move_id, parent_move_id)
SELECT child.id, parent.id
  FROM moves child
  JOIN moves parent ON parent.character_id = child.character_id
 WHERE child.character_id = (SELECT id FROM characters WHERE code = 'dhalsim')
   AND child.code IN ('yoga_comet_light', 'yoga_comet_medium', 'yoga_comet_heavy', 'yoga_comet_od')
   AND parent.code IN ('jump_neutral', 'jump_forward', 'jump_back');

INSERT INTO move_derivations (child_move_id, parent_move_id)
SELECT child.id, parent.id
  FROM moves child
  JOIN moves parent ON parent.character_id = child.character_id
 WHERE child.character_id = (SELECT id FROM characters WHERE code = 'cammy')
   AND child.code IN ('cannon_strike_light', 'cannon_strike_medium', 'cannon_strike_heavy', 'cannon_strike_od',
                      'sa2_aerial_killer_bee_spin')
   AND parent.code = 'jump_forward';
