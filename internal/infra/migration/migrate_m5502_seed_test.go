package migration_test

import (
	"os"
	"path/filepath"
	"testing"
)

// M55-02: cmd/seedgen -mode features が生成する投入マイグレを、実際の DB へ流して確かめる。
//
// ★本ファイルの終端は HEAD である。流すのは internal/seedgen/testdata/m55-02/ の golden
// (写しの ryu.csv ＋ 差分 ＋ 訳から生成したもの。golden と生成器の一致は internal/seedgen の
// TestM5502_FeaturesMigrationGolden が固定する)。★実物の投入マイグレは本サブでは作らない(指示書 §1.3)。

func readM5502Golden(t *testing.T, dir string) string {
	t.Helper()
	// ★stem は internal/seedgen の feature_migration_test.go の M5502FeaturesGoldenStem と同じ(テストの定数は
	// 他のパッケージから引けないため写した。ずれたらファイルが無くて本テストが落ちる)。
	path := filepath.Join(repoRootForCSV(t), "internal", "seedgen", "testdata", "m55-02",
		"000099_data_seed_move_features_m5502_fixture."+dir+".sql")
	b, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("read %s: %v", path, err)
	}
	return string(b)
}

// TestM5502_GeneratedFeaturesMigrationRuns は投入の up で行が入り、もう一度流しても同じ(入れ直し)で、
// 前からある行は消え、down で消えることを確かめる。
func TestM5502_GeneratedFeaturesMigrationRuns(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	if err := m.Up(); err != nil {
		t.Fatalf("up: %v", err)
	}
	up, down := readM5502Golden(t, "up"), readM5502Golden(t, "down")

	// 前からある行(前の投入の残り)＝up で消えること。他のキャラの行は残ること。
	m5502Exec(t, db, `INSERT INTO move_features (move_id, language, feature)
		SELECT m.id, 'ja', '前の値' FROM moves m JOIN characters c ON c.id = m.character_id
		WHERE c.code = 'ryu' AND m.code = 'axe_kick'`)
	m5502Exec(t, db, `INSERT INTO move_features (move_id, language, feature)
		SELECT m.id, 'ja', '他のキャラ' FROM moves m JOIN characters c ON c.id = m.character_id
		WHERE c.code = 'ken' AND m.code = 'hadoken_light'`)

	count := func(lang string) int {
		return scanInt(t, db, `SELECT count(*) FROM move_features f JOIN moves m ON m.id = f.move_id
			JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND f.language = ?`, lang)
	}
	want := map[string]int{"ja": 13, "en": 11, "zh-Hans": 0, "zh-Hant": 0, "ko": 3}
	for round := 1; round <= 2; round++ {
		m5502Exec(t, db, up)
		for lang, n := range want {
			if got := count(lang); got != n {
				t.Errorf("round %d: ryu %s の行 = %d, want %d", round, lang, got, n)
			}
		}
	}
	var v string
	if err := db.QueryRow(`SELECT f.feature FROM move_features f JOIN moves m ON m.id = f.move_id
		JOIN characters c ON c.id = m.character_id
		WHERE c.code = 'ryu' AND m.code = 'shoryuken_od' AND f.language = 'en'`).Scan(&v); err != nil || v != "Invincible anti-air." {
		t.Errorf("shoryuken_od(en) = %q, %v", v, err)
	}
	if got := scanInt(t, db, `SELECT count(*) FROM move_features f JOIN moves m ON m.id = f.move_id
		WHERE m.code = 'axe_kick'`); got != 0 {
		t.Errorf("前の投入の残り(axe_kick)が消えていない")
	}
	if got := scanInt(t, db, `SELECT count(*) FROM move_features f JOIN moves m ON m.id = f.move_id
		JOIN characters c ON c.id = m.character_id WHERE c.code = 'ken'`); got != 1 {
		t.Errorf("他のキャラの行 = %d, want 1(対象キャラだけを入れ直す)", got)
	}
	fkCheck(t, db)

	m5502Exec(t, db, down)
	for lang := range want {
		if got := count(lang); got != 0 {
			t.Errorf("down の後の ryu %s の行 = %d, want 0", lang, got)
		}
	}
	if got := scanInt(t, db, `SELECT count(*) FROM move_features`); got != 1 {
		t.Errorf("down の後の全行 = %d, want 1(他のキャラの行は残る)", got)
	}
}
