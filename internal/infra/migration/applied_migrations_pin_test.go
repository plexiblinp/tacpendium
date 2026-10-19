package migration_test

// 本ファイルは「main にマージ済みのマイグレは 1 バイトも変わらない」ことを、固定の一覧
// (internal/migrationpin/applied.sha256)で守る(M43-07)。本ファイルの終端は HEAD である。
//
// ★判定の規則・一覧への足し方は internal/migrationpin のパッケージ文書。
// ★v0.1.0 との同一性の守り(forward_compat_v010_test.go の v010MigrationSHA256)は別の主張として残す。
//   ⇒ 2 つの表がずれないことを TestAppliedMigrations_V010TableAgrees が見る。

import (
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/migrationpin"
)

func loadPins(t *testing.T) migrationpin.Manifest {
	t.Helper()
	m, err := migrationpin.Load()
	if err != nil {
		t.Fatalf("固定の一覧を読めない: %v", err)
	}
	return m
}

// TestAppliedMigrations_SHA256Pinned は埋め込みの migrations/ を固定の一覧と突き合わせる。
func TestAppliedMigrations_SHA256Pinned(t *testing.T) {
	t.Parallel()
	if problems := migrationpin.Check(embeddedMigrationFiles(t), loadPins(t)); len(problems) > 0 {
		t.Errorf("固定の一覧と migrations/ が食い違う(%d 件):\n  %s\n%s",
			len(problems), strings.Join(problems, "\n  "), migrationpin.Guidance)
	}
}

// TestAppliedMigrations_V010TableAgrees は v010MigrationSHA256 の 18 件が固定の一覧と同じ値であることを見る。
func TestAppliedMigrations_V010TableAgrees(t *testing.T) {
	t.Parallel()
	pins := loadPins(t)
	for name, want := range v010MigrationSHA256 {
		if got, ok := pins[name]; !ok || got != want {
			t.Errorf("%s: 固定の一覧 = %q, v010MigrationSHA256 = %q(2 つの表がずれている)", name, got, want)
		}
	}
}

// targetsPinned は、照らす先のマイグレ(stems)が「すべて」固定済みなら true を返す。
// 固定済みの stem については、up ・down が埋め込みに在ることも確かめる(無ければ t.Fatalf)。
// ★1 本でも未固定なら false(＝作業中のものを含むので、呼び出し側は今までどおり今の CSV と照合する)。
// 呼び出し側は true のとき今の CSV との照合をしない(M43-07 指示書 §1.2 ・§1.3-5)。本関数は skip しない。
func targetsPinned(t *testing.T, stems ...string) bool {
	t.Helper()
	pins := loadPins(t)
	files := embeddedMigrationFiles(t)
	pinned := 0
	for _, stem := range stems {
		if !pins.Pinned(stem) {
			continue
		}
		pinned++
		for _, dir := range []string{"up", "down"} {
			if _, ok := files[stem+"."+dir+".sql"]; !ok {
				t.Fatalf("%s.%s.sql: 固定済みなのに埋め込みに無い", stem, dir)
			}
		}
	}
	return pinned == len(stems)
}
