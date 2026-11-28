package migration_test

import (
	"database/sql"
	"testing"
)

// M55-02(マイグレ 000016)の契約テスト。技の特徴の表 move_features を固定する。
//
// ★本ファイルの終端は HEAD である(SUPP-001 §5.5.2)。000016 の後に move_features の形を変える
// マイグレが入ったら、本ファイルの期待を直すのが正しい対応である。
//
// 固定するもの:
//
//	(1) 表の形 —— 列 ・型 ・NOT NULL ・主キー (move_id, language) ・moves への FK(ON DELETE CASCADE)。
//	(2) down が表を消すこと(全戻しで表が残らないことは TestRun_HEAD_DownUpRoundTrip が見る)。
//	(3) アプリの接続(FK=ON)では、技の行を消すと特徴の行も消えること(CASCADE が宣言どおりに効く)。
//	(4) 生成器(cmd/seedgen -mode features)の投入マイグレを流すと行が入り、down で消えること
//	    (migrate_m5502_seed_test.go)。

const m5502Version = 16

// TestM5502_MoveFeaturesSchema は move_features の列 ・主キー ・FK を pragma で固定する。
func TestM5502_MoveFeaturesSchema(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	if err := m.Migrate(m5502Version); err != nil {
		t.Fatalf("migrate to %d: %v", m5502Version, err)
	}

	type col struct {
		name    string
		ctype   string
		notnull int
		pk      int
	}
	want := []col{
		{"move_id", "INTEGER", 1, 1},
		{"language", "TEXT", 1, 2},
		{"feature", "TEXT", 1, 0},
	}
	rows, err := db.Query("PRAGMA table_info(move_features)")
	if err != nil {
		t.Fatalf("table_info: %v", err)
	}
	var got []col
	for rows.Next() {
		var cid int
		var c col
		var dflt any
		if err := rows.Scan(&cid, &c.name, &c.ctype, &c.notnull, &dflt, &c.pk); err != nil {
			t.Fatalf("scan: %v", err)
		}
		got = append(got, c)
	}
	if err := rows.Err(); err != nil {
		t.Fatalf("rows: %v", err)
	}
	rows.Close()
	if len(got) != len(want) {
		t.Fatalf("列 = %+v, want %+v", got, want)
	}
	for i := range want {
		if got[i] != want[i] {
			t.Errorf("列 %d = %+v, want %+v", i, got[i], want[i])
		}
	}

	fks, err := db.Query("PRAGMA foreign_key_list(move_features)")
	if err != nil {
		t.Fatalf("foreign_key_list: %v", err)
	}
	defer fks.Close()
	n := 0
	for fks.Next() {
		var id, seq int
		var table, from, to, onUpdate, onDelete, match string
		if err := fks.Scan(&id, &seq, &table, &from, &to, &onUpdate, &onDelete, &match); err != nil {
			t.Fatalf("scan fk: %v", err)
		}
		n++
		if table != "moves" || from != "move_id" || to != "id" || onDelete != "CASCADE" {
			t.Errorf("FK = %s.%s → %s.%s ON DELETE %s, want move_id → moves.id ON DELETE CASCADE", "move_features", from, table, to, onDelete)
		}
	}
	if err := fks.Err(); err != nil {
		t.Fatalf("fks: %v", err)
	}
	if n != 1 {
		t.Errorf("FK の数 = %d, want 1", n)
	}

	// (2) down で表が消える。
	if err := m.Steps(-1); err != nil {
		t.Fatalf("down 1: %v", err)
	}
	if got := scanInt(t, db, `SELECT count(*) FROM sqlite_master WHERE type='table' AND name='move_features'`); got != 0 {
		t.Errorf("down の後も move_features が残っている")
	}
}

// TestM5502_CascadeOnAppConnection はアプリの接続(FK=ON)で技の行を消すと特徴の行も消えることを固定する。
//
// ★マイグレの接続は FK=OFF であり、マイグレの中では CASCADE は発火しない(000016 の up の注記)。
// ⇒ 本テストは「アプリの経路で技が消えたときに特徴が宙吊りにならない」ことだけを見る。
func TestM5502_CascadeOnAppConnection(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	if err := m.Up(); err != nil {
		t.Fatalf("up: %v", err)
	}
	// ★アプリの接続と同じく FK=ON にする。pragma は接続ごとなので、接続を 1 本に絞る。
	db.SetMaxOpenConns(1)
	m5502Exec(t, db, "PRAGMA foreign_keys = ON")
	moveID := scanInt(t, db, `SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id
		WHERE c.code = 'ryu' AND m.code = 'hadoken_light'`)
	m5502Exec(t, db, `INSERT INTO move_features (move_id, language, feature) VALUES (?, 'ja', '弾'), (?, 'en', 'fireball')`, moveID, moveID)
	// ★消す技は本テストで作る(既存の技は他の表から参照されており、FK=ON では消せない)。
	m5502Exec(t, db, `INSERT INTO moves (character_id, code, category) SELECT character_id, 'm5502_probe', 'special' FROM moves WHERE id = ?`, moveID)
	probeID := scanInt(t, db, `SELECT id FROM moves WHERE code = 'm5502_probe'`)
	m5502Exec(t, db, `INSERT INTO move_features (move_id, language, feature) VALUES (?, 'ja', '試し')`, probeID)
	m5502Exec(t, db, `DELETE FROM moves WHERE id = ?`, probeID)
	if got := scanInt(t, db, `SELECT count(*) FROM move_features WHERE move_id = ?`, probeID); got != 0 {
		t.Errorf("技を消した後も特徴の行が %d 行残っている(CASCADE が効いていない)", got)
	}
	if got := scanInt(t, db, `SELECT count(*) FROM move_features WHERE move_id = ?`, moveID); got != 2 {
		t.Errorf("消していない技の特徴の行 = %d, want 2", got)
	}
	// 主キー (move_id, language) の一意。
	if _, err := db.Exec(`INSERT INTO move_features (move_id, language, feature) VALUES (?, 'ja', '二つ目')`, moveID); err == nil {
		t.Errorf("同じ (move_id, language) の 2 行目が入った(主キーが効いていない)")
	}
}

func m5502Exec(t *testing.T, db *sql.DB, q string, args ...any) {
	t.Helper()
	if _, err := db.Exec(q, args...); err != nil {
		t.Fatalf("exec %q: %v", q, err)
	}
}
