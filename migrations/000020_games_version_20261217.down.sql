-- 000020_games_version_20261217.down.sql
-- M43-17: SF6 の 2026-12-17 のバランス調整の版を games.current_data_version へ入れる(FR702)。
-- ★層 A(AGPL-3.0-or-later)。games はアプリの設計物であり、`_data_` を持たない。
--   調整の中身(moves の値 ・足した行 ・印)は 000019_data_sf6_1217_balance(層 B)にある。
--   2 本に分けたのは scripts/check-migration-license.sh の規則 (4a) のため(層 B のファイルは層 A の表へ書かない)。
-- ★スキーマ変更なし。
-- 本ファイルは internal/seedgen が生成した成果物(手編集しない)。
--   再生成: TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestM4317_VersionMigrationIsGenerated
--   ★適用済み(internal/migrationpin/applied.sha256 に載った後)は再生成しない(character_data/seed-progress.md)。
-- down は 000002 の値へ戻す。★本マイグレが上げた値のままのときだけ戻す(それより後に上がっていれば触らない)。

-- ===== games.current_data_version: 000020 の前の値へ =====
UPDATE games SET current_data_version = '2026.08.03.01'
WHERE code = 'sf6' AND current_data_version = '2026.12.17.01';

