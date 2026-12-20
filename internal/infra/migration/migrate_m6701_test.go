package migration_test

import (
	"database/sql"
	"sort"
	"testing"
)

// M67-01(マイグレ 000018)の契約テスト。他プレイヤー比較の 5 表を足す DDL を固定する。
//
// ★落としてはいけないもの(チェックリスト §0.2 の最重要ゲート (1)):
//
//	(1) 足すのは 5 表だけ —— v17 の全表の全行が v18 にそのまま在り、既存の表の行は 1 行も増減しない。
//	    5 表は空で作られる。
//	(2) 形 —— 列 ・NOT NULL ・FK(ON DELETE CASCADE)・tier ・group_kind の CHECK ・索引。
//	(3) down が忠実 —— v18(5 表に行を仕込んだ状態)→ v17 の結果が、up の前の v17 と全表 ・全行で一致する
//	    (5 表と索引が消え、ほかは変わらない)。
//	(4) アプリの接続(FK=ON)では、利用者を消すと記録と子がすべて消える(二重の保険の CASCADE)。
//
// ★本ファイルの終点は v18(000018)である。HEAD の表の一覧は migrate_test.go が持つ(SUPP-001 §5.5.2 (2))。

const m6701Version = 18

// m6701Tables は 000018 が足す表(子から順＝down の順)。
var m6701Tables = []string{
	"player_compare_axis_values",
	"player_compare_axes",
	"player_compare_items",
	"player_compare_targets",
	"player_compare_sessions",
}

// m6701Indexes は 000018 が足す索引。
var m6701Indexes = []string{
	"idx_player_compare_sessions_user_created",
	"idx_player_compare_targets_session",
	"idx_player_compare_items_target",
	"idx_player_compare_axes_session",
	"idx_player_compare_axis_values_target",
}

// m6701SeedUserRows は v17 に利用者の行(2 人目の利用者 ・タグ)を仕込む。
func m6701SeedUserRows(t *testing.T, db *sql.DB) {
	t.Helper()
	m6701Exec(t, db, `INSERT INTO users (name) VALUES ('m67-01-user-b')`)
	m6701Exec(t, db, `INSERT INTO tags (user_id, name) SELECT id, 'm67-01-tag' FROM users WHERE name = 'm67-01-user-b'`)
}

// m6701SeedCompareRows は v18 の 5 表へ 1 記録ぶんの行を仕込む(down が行ごと消すことを見るため)。
func m6701SeedCompareRows(t *testing.T, db *sql.DB) (sessionID int) {
	t.Helper()
	m6701Exec(t, db, `INSERT INTO player_compare_sessions (user_id, title, self_character_id, opponent_category, self_state)
		SELECT u.id, 'm67-01', c.id, '胴着', 'MR 1500' FROM users u, characters c
		WHERE u.name = 'm67-01-user-b' ORDER BY c.id LIMIT 1`)
	sessionID = scanInt(t, db, `SELECT id FROM player_compare_sessions WHERE title = 'm67-01'`)
	m6701Exec(t, db, `INSERT INTO player_compare_targets (session_id, tier, name, external_id, state, position)
		VALUES (?, 'above', '相手', '123456789', 'MR 1600', 0)`, sessionID)
	targetID := scanInt(t, db, `SELECT id FROM player_compare_targets WHERE session_id = ?`, sessionID)
	m6701Exec(t, db, `INSERT INTO player_compare_items (target_id, group_kind, text, position)
		VALUES (?, 'can', '対空が速い', 0), (?, 'cannot', '起き攻めが単調', 0)`, targetID, targetID)
	m6701Exec(t, db, `INSERT INTO player_compare_axes (session_id, axis_name, position) VALUES (?, '差し返し', 0)`, sessionID)
	axisID := scanInt(t, db, `SELECT id FROM player_compare_axes WHERE session_id = ?`, sessionID)
	m6701Exec(t, db, `INSERT INTO player_compare_axis_values (axis_id, target_id, text) VALUES (?, ?, '多い')`, axisID, targetID)
	return sessionID
}

func TestRun_M6701_PlayerCompareTables(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	if err := m.Migrate(m6701Version - 1); err != nil {
		t.Fatalf("up to v%d: %v", m6701Version-1, err)
	}
	m6701SeedUserRows(t, db)
	before := m4308Dump(t, db)
	for _, tb := range m6701Tables {
		if _, ok := before[tb]; ok {
			t.Fatalf("前提: v17 に %s が在る", tb)
		}
	}

	if err := m.Migrate(m6701Version); err != nil {
		t.Fatalf("up to v%d: %v", m6701Version, err)
	}
	after := m4308Dump(t, db)

	// (1) v17 の行はすべて v18 に在り、既存の表の行の数は変わらない。5 表は空で在る。
	for table, rows := range before {
		for r := range rows {
			if !after[table][r] {
				t.Errorf("%s: v17 の行が v18 で消えた/変わった: %s", table, r)
			}
		}
		if got := len(after[table]) - len(rows); got != 0 {
			t.Errorf("%s: 増えた行 = %d, want 0", table, got)
		}
	}
	for _, tb := range m6701Tables {
		if got := scanInt(t, db, `SELECT count(*) FROM sqlite_master WHERE type='table' AND name = ?`, tb); got != 1 {
			t.Errorf("v18 に %s が無い", tb)
		}
		if got := scanInt(t, db, `SELECT count(*) FROM `+tb); got != 0 {
			t.Errorf("%s の行 = %d, want 0(空で作られる)", tb, got)
		}
	}
	for _, ix := range m6701Indexes {
		if got := scanInt(t, db, `SELECT count(*) FROM sqlite_master WHERE type='index' AND name = ?`, ix); got != 1 {
			t.Errorf("v18 に索引 %s が無い", ix)
		}
	}
	if got := len(after) - len(before); got != len(m6701Tables) {
		t.Errorf("増えた表 = %d, want %d", got, len(m6701Tables))
	}

	// (3) 5 表に行を仕込んでから down しても、v17 へ忠実に戻る。
	m6701SeedCompareRows(t, db)
	if err := m.Migrate(m6701Version - 1); err != nil {
		t.Fatalf("down to v%d: %v", m6701Version-1, err)
	}
	back := m4308Dump(t, db)
	var diffs []string
	for table := range before {
		for r := range before[table] {
			if !back[table][r] {
				diffs = append(diffs, "消えた "+table+": "+r)
			}
		}
	}
	for table := range back {
		for r := range back[table] {
			if !before[table][r] {
				diffs = append(diffs, "残った "+table+": "+r)
			}
		}
	}
	sort.Strings(diffs)
	if len(diffs) > 0 {
		if len(diffs) > 20 {
			diffs = diffs[:20]
		}
		t.Errorf("down が v17 と一致しない(先頭 20 件): %v", diffs)
	}
	for _, name := range append(append([]string{}, m6701Tables...), m6701Indexes...) {
		if got := scanInt(t, db, `SELECT count(*) FROM sqlite_master WHERE name = ?`, name); got != 0 {
			t.Errorf("down の後も %s が残っている", name)
		}
	}
}

// TestM6701_Schema は 5 表の列 ・FK を pragma で固定する(§4.1)。
func TestM6701_Schema(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	if err := m.Migrate(m6701Version); err != nil {
		t.Fatalf("migrate to %d: %v", m6701Version, err)
	}

	type col struct {
		name    string
		ctype   string
		notnull int
		pk      int
	}
	type fk struct {
		from, table, to, onDelete string
	}
	cases := []struct {
		table string
		cols  []col
		fks   []fk
	}{
		{
			table: "player_compare_sessions",
			cols: []col{
				{"id", "INTEGER", 0, 1},
				{"user_id", "INTEGER", 1, 0},
				{"title", "TEXT", 0, 0},
				{"self_character_id", "INTEGER", 0, 0},
				{"opponent_character_id", "INTEGER", 0, 0},
				{"opponent_category", "TEXT", 0, 0},
				{"self_state", "TEXT", 0, 0},
				{"created_at", "DATETIME", 1, 0},
				{"updated_at", "DATETIME", 1, 0},
			},
			fks: []fk{
				{"opponent_character_id", "characters", "id", "NO ACTION"},
				{"self_character_id", "characters", "id", "NO ACTION"},
				{"user_id", "users", "id", "CASCADE"},
			},
		},
		{
			table: "player_compare_targets",
			cols: []col{
				{"id", "INTEGER", 0, 1},
				{"session_id", "INTEGER", 1, 0},
				{"tier", "TEXT", 1, 0},
				{"name", "TEXT", 0, 0},
				{"external_id", "TEXT", 0, 0},
				{"state", "TEXT", 0, 0},
				{"position", "INTEGER", 1, 0},
			},
			fks: []fk{{"session_id", "player_compare_sessions", "id", "CASCADE"}},
		},
		{
			table: "player_compare_items",
			cols: []col{
				{"id", "INTEGER", 0, 1},
				{"target_id", "INTEGER", 1, 0},
				{"group_kind", "TEXT", 1, 0},
				{"text", "TEXT", 1, 0},
				{"position", "INTEGER", 1, 0},
			},
			fks: []fk{{"target_id", "player_compare_targets", "id", "CASCADE"}},
		},
		{
			table: "player_compare_axes",
			cols: []col{
				{"id", "INTEGER", 0, 1},
				{"session_id", "INTEGER", 1, 0},
				{"axis_name", "TEXT", 1, 0},
				{"position", "INTEGER", 1, 0},
			},
			fks: []fk{{"session_id", "player_compare_sessions", "id", "CASCADE"}},
		},
		{
			table: "player_compare_axis_values",
			cols: []col{
				{"axis_id", "INTEGER", 1, 1},
				{"target_id", "INTEGER", 1, 2},
				{"text", "TEXT", 0, 0},
			},
			fks: []fk{
				{"axis_id", "player_compare_axes", "id", "CASCADE"},
				{"target_id", "player_compare_targets", "id", "CASCADE"},
			},
		},
	}
	for _, tc := range cases {
		rows, err := db.Query("SELECT name, type, \"notnull\", pk FROM pragma_table_info(?) ORDER BY cid", tc.table)
		if err != nil {
			t.Fatalf("%s table_info: %v", tc.table, err)
		}
		var got []col
		for rows.Next() {
			var c col
			if err := rows.Scan(&c.name, &c.ctype, &c.notnull, &c.pk); err != nil {
				t.Fatalf("scan: %v", err)
			}
			got = append(got, c)
		}
		rows.Close()
		if len(got) != len(tc.cols) {
			t.Errorf("%s: 列 = %+v, want %+v", tc.table, got, tc.cols)
		} else {
			for i := range tc.cols {
				if got[i] != tc.cols[i] {
					t.Errorf("%s: 列 %d = %+v, want %+v", tc.table, i, got[i], tc.cols[i])
				}
			}
		}

		frows, err := db.Query(`SELECT "from", "table", "to", on_delete FROM pragma_foreign_key_list(?) ORDER BY "from"`, tc.table)
		if err != nil {
			t.Fatalf("%s foreign_key_list: %v", tc.table, err)
		}
		var gotFK []fk
		for frows.Next() {
			var f fk
			if err := frows.Scan(&f.from, &f.table, &f.to, &f.onDelete); err != nil {
				t.Fatalf("scan fk: %v", err)
			}
			gotFK = append(gotFK, f)
		}
		frows.Close()
		if len(gotFK) != len(tc.fks) {
			t.Errorf("%s: FK = %+v, want %+v", tc.table, gotFK, tc.fks)
			continue
		}
		for i := range tc.fks {
			if gotFK[i] != tc.fks[i] {
				t.Errorf("%s: FK %d = %+v, want %+v", tc.table, i, gotFK[i], tc.fks[i])
			}
		}
	}
}

// TestM6701_CheckConstraints は tier ・group_kind の値域が CHECK で固まっていることを見る。
func TestM6701_CheckConstraints(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	if err := m.Migrate(m6701Version); err != nil {
		t.Fatalf("migrate to %d: %v", m6701Version, err)
	}
	m6701SeedUserRows(t, db)
	sessionID := m6701SeedCompareRows(t, db)
	targetID := scanInt(t, db, `SELECT id FROM player_compare_targets WHERE session_id = ?`, sessionID)

	for _, tier := range []string{"pro", "above", "equal", "below"} {
		if _, err := db.Exec(`INSERT INTO player_compare_targets (session_id, tier, position) VALUES (?, ?, 9)`, sessionID, tier); err != nil {
			t.Errorf("tier %q が入らない: %v", tier, err)
		}
	}
	for _, tier := range []string{"", "Pro", "above2"} {
		if _, err := db.Exec(`INSERT INTO player_compare_targets (session_id, tier, position) VALUES (?, ?, 9)`, sessionID, tier); err == nil {
			t.Errorf("tier %q が入った(CHECK が効いていない)", tier)
		}
	}
	for _, kind := range []string{"", "Can", "maybe"} {
		if _, err := db.Exec(`INSERT INTO player_compare_items (target_id, group_kind, text, position) VALUES (?, ?, 'x', 9)`, targetID, kind); err == nil {
			t.Errorf("group_kind %q が入った(CHECK が効いていない)", kind)
		}
	}
}

// TestM6701_CascadeOnAppConnection はアプリの接続(FK=ON)で利用者を消すと記録と子がすべて消えることを見る。
//
// ★マイグレの接続は FK=OFF であり、マイグレの中では CASCADE は発火しない(000018 の up の注記)。
// ★利用者の削除の本線は明示の削除(internal/service/user/delete.go)。本テストは二重の保険の側を見る。
func TestM6701_CascadeOnAppConnection(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	if err := m.Up(); err != nil {
		t.Fatalf("up: %v", err)
	}
	db.SetMaxOpenConns(1)
	m6701Exec(t, db, "PRAGMA foreign_keys = ON")
	m6701SeedUserRows(t, db)
	m6701SeedCompareRows(t, db)
	m6701Exec(t, db, `DELETE FROM tags WHERE name = 'm67-01-tag'`)
	m6701Exec(t, db, `DELETE FROM users WHERE name = 'm67-01-user-b'`)
	for _, tb := range m6701Tables {
		if got := scanInt(t, db, `SELECT count(*) FROM `+tb); got != 0 {
			t.Errorf("利用者を消した後も %s に %d 行残っている(CASCADE が効いていない)", tb, got)
		}
	}
}

func m6701Exec(t *testing.T, db *sql.DB, q string, args ...any) {
	t.Helper()
	if _, err := db.Exec(q, args...); err != nil {
		t.Fatalf("exec %q: %v", q, err)
	}
}
