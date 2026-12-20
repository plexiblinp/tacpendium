-- 000018_create_player_compare.down.sql
-- M67-01: 他プレイヤー比較の 5 表を消す(up の逆。子から順に消す)。
-- ★層 A(AGPL-3.0-or-later)。DDL だけであり、ゲームデータ表へ 1 行も書かないため `_data_` を持たない。
-- ★今ある表には触れない。表の中の行(利用者が作った記録)も一緒に消える(表ごと消すため)。
-- ★索引は表と一緒に消えるが、up と対で読めるように明示する。
DROP INDEX idx_player_compare_axis_values_target;
DROP TABLE player_compare_axis_values;
DROP INDEX idx_player_compare_axes_session;
DROP TABLE player_compare_axes;
DROP INDEX idx_player_compare_items_target;
DROP TABLE player_compare_items;
DROP INDEX idx_player_compare_targets_session;
DROP TABLE player_compare_targets;
DROP INDEX idx_player_compare_sessions_user_created;
DROP TABLE player_compare_sessions;
