-- 000016_create_move_features.down.sql
-- M55-02: 技の特徴の表を消す(up の逆)。
-- ★層 A(AGPL-3.0-or-later)。DDL だけであり、ゲームデータ表へ 1 行も書かないため `_data_` を持たない。
-- ★表の中の行(特徴の投入マイグレが入れたもの)も一緒に消える。投入マイグレの down は
--   本ファイルより先に走る(down は番号の逆順)。
DROP TABLE move_features;
