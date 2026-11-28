-- 000099_data_seed_move_features_m5502_fixture.down.sql
-- M55-02: 生成器のテスト用の写し(実物の投入マイグレではない)
-- 本ファイルは cmd/seedgen -mode features が character_data/<キャラ>.csv の 26 列目(feature_ja)と
-- character_data/features/<言語>/<キャラ>.csv(訳)から生成した成果物(手編集しない)。M55-02。
-- ★層 B(CC-BY-SA-4.0)。技の特徴を GAME_TABLES(move_features)へ書くため `_data_` を持つ。
-- 値は強度の継承(internal/seedgen/feature.go)を当てた後のもの。古い訳 ・訳の無い行は入れない。
-- down は対象キャラの move_features を消す。
-- ★up の前の行へは戻せない(前の値を記録していない)。前の投入マイグレの行も消える。

-- ===== ryu =====
DELETE FROM move_features WHERE move_id IN (
    SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND c.game_id IN (SELECT id FROM games WHERE code = 'sf6'));

