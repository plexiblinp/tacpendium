package migration_test

import (
	"sort"
	"testing"
)

// M54-04(マイグレ 000017)の契約テスト。必殺技のラッシュ版 659 行の投入を固定する。
//
// ★落としてはいけないもの(チェックリスト §0.2 の最重要ゲート):
//
//	(1) 値 —— 元技の発生 ・全体 +11F、持続 ・硬直 ・ダメージ ・ヒット ・ガードの有利は元技のまま(有利を加算しない)。
//	    is_projectile ・fastest_unreachable は元技から写す。is_derived=1 ・startup_basis=through ・original_move_id を持つ。
//	(2) 既存の行と利用者の行を壊さない —— v16 の全表の全行が v17 にそのまま在り、増えたのは本マイグレの行だけ。
//	    利用者が足したラッシュ版(元技が通常技 ・特殊技)は up でも down でも残る。
//	(3) down が忠実 —— v17 → v16 の結果が、up の前の v16 と全表 ・全行で一致する(sqlite_sequence を除く)。
//
// ★本ファイルの終点は v17(000017)である。HEAD の件数は migrate_test.go が持つ(SUPP-001 §5.5.2 (2))。

const m5404Version = 17

// m5404AddedRows は v16 → v17 で表ごとに増える行の数(M54-04 の実測)。
//
//	moves           659 ＝ 必殺技のラッシュ版(述語 584 − 除外 3 ＋ 追加 78＝開発者の Plan の回答)
//	preset_aliases 1841 ＝ official_ja_move 659 ＋ numeric 591 ＋ srk 591(元技が表記を持たない 68 行は rush も作らない)
var m5404AddedRows = map[string]int{"moves": 659, "preset_aliases": 1841}

// m5404InsertUserRush は利用者が POST /api/moves/:id/rush-variant で足した形のラッシュ版を 1 行仕込む
// (元技は通常技 ・特殊技のうちラッシュ版を持たない最初の行。値は元技を写す＝internal/repository/move/rush.go)。
func m5404InsertUserRush(t *testing.T, exec func(string) error) {
	t.Helper()
	if err := exec(`INSERT INTO moves (character_id, code, category, original_move_id, damage, startup, active, total,
		on_hit, on_block, recovery, is_derived, startup_basis, raw_data)
	SELECT m.character_id, 'rush_' || m.code, 'rush_variant', m.id, m.damage, m.startup, m.active, m.total,
		m.on_hit, m.on_block, m.recovery, 1, 'through', '{"m54_04":"user-rush"}'
	FROM moves m JOIN characters c ON c.id = m.character_id
	WHERE m.category IN ('normal', 'unique') AND m.is_aerial = 0 AND m.startup IS NOT NULL
	  AND NOT EXISTS (SELECT 1 FROM moves r WHERE r.character_id = m.character_id AND r.code = 'rush_' || m.code)
	ORDER BY m.id LIMIT 1`); err != nil {
		t.Fatalf("利用者のラッシュ版を仕込めない: %v", err)
	}
}

func TestRun_M5404_SpecialRushVariants(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	if err := m.Migrate(m5404Version - 1); err != nil {
		t.Fatalf("up to v%d: %v", m5404Version-1, err)
	}
	m5404InsertUserRush(t, func(q string) error { _, err := db.Exec(q); return err })
	if got := scanInt(t, db, `SELECT count(*) FROM moves WHERE raw_data = '{"m54_04":"user-rush"}'`); got != 1 {
		t.Fatalf("前提: 利用者のラッシュ版 = %d, want 1", got)
	}
	before := m4308Dump(t, db)

	if err := m.Migrate(m5404Version); err != nil {
		t.Fatalf("up to v%d: %v", m5404Version, err)
	}
	after := m4308Dump(t, db)

	// (2) v16 の行はすべて v17 に在り、増えた行の数は表ごとに決まっている。
	for table, rows := range before {
		for r := range rows {
			if !after[table][r] {
				t.Errorf("%s: v16 の行が v17 で消えた/変わった: %s", table, r)
			}
		}
		want := m5404AddedRows[table]
		if got := len(after[table]) - len(rows); got != want {
			t.Errorf("%s: 増えた行 = %d, want %d", table, got, want)
		}
	}
	if got := scanInt(t, db, `SELECT count(*) FROM moves WHERE raw_data = '{"m54_04":"user-rush"}'`); got != 1 {
		t.Errorf("up の後の利用者のラッシュ版 = %d, want 1", got)
	}

	// (1) 値の規則。
	const pairs = `FROM moves r JOIN moves o ON o.id = r.original_move_id WHERE r.category = 'rush_variant' AND o.category = 'special'`
	if got := scanInt(t, db, `SELECT count(*) `+pairs); got != 659 {
		t.Errorf("必殺技のラッシュ版 = %d, want 659", got)
	}
	if got := scanInt(t, db, `SELECT count(*) FROM moves r WHERE r.category = 'rush_variant' AND r.original_move_id IS NULL`); got != 0 {
		t.Errorf("original_move_id 未解決の rush = %d, want 0", got)
	}
	if got := scanInt(t, db, `SELECT count(*) `+pairs+` AND NOT (
		r.startup = o.startup + 11 AND r.total = o.total + 11
		AND r.active IS o.active AND r.recovery IS o.recovery AND r.damage IS o.damage
		AND r.on_hit IS o.on_hit AND r.on_block IS o.on_block
		AND r.is_projectile = o.is_projectile AND r.fastest_unreachable = o.fastest_unreachable
		AND r.is_derived = 1 AND r.is_aerial = 0 AND r.startup_basis = 'through' AND r.code = 'rush_' || o.code)`); got != 0 {
		t.Errorf("値の規則(発生 ・全体 +11F ・ほかは元技のまま ・印を写す)に合わない行 = %d, want 0", got)
	}
	for preset, want := range map[string]int{"official_ja_move": 659, "numeric": 591, "srk": 591} {
		if got := scanInt(t, db, `SELECT count(*) FROM preset_aliases pa JOIN presets p ON p.id = pa.preset_id
			JOIN moves r ON r.id = pa.move_id JOIN moves o ON o.id = r.original_move_id
			WHERE p.code = ? AND r.category = 'rush_variant' AND o.category = 'special'`, preset); got != want {
			t.Errorf("%s の別名 = %d, want %d", preset, got, want)
		}
	}

	// (3) down は v16(利用者の行を含む)へ忠実に戻る。
	if err := m.Migrate(m5404Version - 1); err != nil {
		t.Fatalf("down to v%d: %v", m5404Version-1, err)
	}
	back := m4308Dump(t, db)
	var diffs []string
	for table := range before {
		for r := range before[table] {
			if !back[table][r] {
				diffs = append(diffs, "消えた "+table+": "+r)
			}
		}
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
		t.Errorf("down が v16 と一致しない(先頭 20 件): %v", diffs)
	}
}
