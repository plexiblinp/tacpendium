-- 000099_data_seed_move_features_m5502_fixture.up.sql
-- M55-02: 生成器のテスト用の写し(実物の投入マイグレではない)
-- 本ファイルは cmd/seedgen -mode features が character_data/<キャラ>.csv の 26 列目(feature_ja)と
-- character_data/features/<言語>/<キャラ>.csv(訳)から生成した成果物(手編集しない)。M55-02。
-- ★層 B(CC-BY-SA-4.0)。技の特徴を GAME_TABLES(move_features)へ書くため `_data_` を持つ。
-- 値は強度の継承(internal/seedgen/feature.go)を当てた後のもの。古い訳 ・訳の無い行は入れない。
-- up は対象キャラの特徴を入れ直す(そのキャラの move_features を消してから入れる)。

-- ===== ryu (ja 13 / en 11 / zh-Hans 0 / zh-Hant 0 / ko 3) =====
DELETE FROM move_features WHERE move_id IN (
    SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'));

INSERT INTO move_features (move_id, language, feature)
SELECT m.id, 'ja', v.feature
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'collarbone_breaker' AS code, '前進する二段技。' AS feature
  UNION ALL SELECT 'hadoken_light', '前方へ弾を撃つ。'
  UNION ALL SELECT 'hadoken_medium', '前方へ弾を撃つ。'
  UNION ALL SELECT 'hadoken_heavy', '前方へ弾を撃つ。'
  UNION ALL SELECT 'hadoken_od', '弾が二発になる。'
  UNION ALL SELECT 'denjin_charge_od_hadoken', '''引用符''と"二重引用符", カンマ'
  UNION ALL SELECT 'shoryuken_light', '無敵の対空技。'
  UNION ALL SELECT 'shoryuken_medium', '無敵の対空技。'
  UNION ALL SELECT 'shoryuken_od', '無敵の対空技。'
  UNION ALL SELECT 'tatsumaki_senpu_kyaku_light', 'その場で回転する。'
  UNION ALL SELECT 'tatsumaki_senpu_kyaku_medium', 'その場で回転する。'
  UNION ALL SELECT 'tatsumaki_senpu_kyaku_heavy', 'その場で回転する。'
  UNION ALL SELECT 'tatsumaki_senpu_kyaku_od', 'その場で回転する。'
) AS v
WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

INSERT INTO move_features (move_id, language, feature)
SELECT m.id, 'en', v.feature
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'collarbone_breaker' AS code, 'Advancing two-hit attack, ''quoted''.' AS feature
  UNION ALL SELECT 'hadoken_light', 'Fires a projectile forward.'
  UNION ALL SELECT 'hadoken_medium', 'Fires a projectile forward.'
  UNION ALL SELECT 'hadoken_heavy', 'Fires a projectile forward.'
  UNION ALL SELECT 'shoryuken_light', 'Invincible anti-air.'
  UNION ALL SELECT 'shoryuken_medium', 'Invincible anti-air.'
  UNION ALL SELECT 'shoryuken_od', 'Invincible anti-air.'
  UNION ALL SELECT 'tatsumaki_senpu_kyaku_light', 'Spins in place.'
  UNION ALL SELECT 'tatsumaki_senpu_kyaku_medium', 'Spins in place.'
  UNION ALL SELECT 'tatsumaki_senpu_kyaku_heavy', 'Spins in place.'
  UNION ALL SELECT 'tatsumaki_senpu_kyaku_od', 'Spins in place.'
) AS v
WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

INSERT INTO move_features (move_id, language, feature)
SELECT m.id, 'ko', v.feature
FROM moves m
JOIN characters c ON c.id = m.character_id
CROSS JOIN (
        SELECT 'hadoken_light' AS code, '전방으로 장풍을 쏜다.' AS feature
  UNION ALL SELECT 'hadoken_medium', '전방으로 장풍을 쏜다.'
  UNION ALL SELECT 'hadoken_heavy', '전방으로 장풍을 쏜다.'
) AS v
WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6') AND m.code = v.code;

