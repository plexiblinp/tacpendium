package datadir_test

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/infra/datadir"
	"github.com/plexiblinp/tacpendium/internal/infra/db"
	"github.com/plexiblinp/tacpendium/internal/infra/fsperm"
	"github.com/plexiblinp/tacpendium/internal/testutil/permtest"
)

// TestMigrate_PermissionsMatchFreshInstall は、既定データディレクトリの自動移行で来た環境と、
// 新規インストールの環境で、できあがる権限が同じになることを固定する(M53-04 §4.2。
// followup datadir-migrated-dir-perm-differs-from-fresh-install)。
//
// ★着手前は移行の経路だけ新ディレクトリが 0700(staging を os.MkdirTemp で作ってリネーム)、
// 新規は 0755 だった。中身も 0755 の子ディレクトリ ・元の権限のファイル ・0644 の DB だった。
// ★移行先が無い(ディレクトリごとリネーム)／在る(中身だけリネーム)の 2 経路を両方見る。
func TestMigrate_PermissionsMatchFreshInstall(t *testing.T) {
	permtest.Prepare(t)

	// 新規インストール: db.Open が置き場と DB を作る。
	freshDir := filepath.Join(t.TempDir(), "tacpendium")
	conn, err := db.Open(filepath.Join(freshDir, newDBName))
	if err != nil {
		t.Fatal(err)
	}
	_ = conn.Close()
	freshDirMode := modeOf(t, freshDir)
	freshDBMode := modeOf(t, filepath.Join(freshDir, newDBName))
	if freshDirMode != permtest.WantDir || freshDBMode != permtest.WantFile {
		t.Fatalf("fresh install: dir=%#o db=%#o, want %#o / %#o", freshDirMode, freshDBMode, permtest.WantDir, permtest.WantFile)
	}

	for _, newDirExists := range []bool{false, true} {
		t.Run(map[bool]string{false: "new-dir-absent", true: "new-dir-present"}[newDirExists], func(t *testing.T) {
			p, _, oldDir, newDir := newParams(t)
			seedDB(t, oldDir, oldDBName, 2)
			if err := os.Chmod(filepath.Join(oldDir, oldDBName), 0o644); err != nil {
				t.Fatal(err)
			}
			if err := os.MkdirAll(filepath.Join(oldDir, "sub"), 0o755); err != nil {
				t.Fatal(err)
			}
			if err := os.WriteFile(filepath.Join(oldDir, "sub", "a.txt"), []byte("nested"), 0o644); err != nil {
				t.Fatal(err)
			}
			if newDirExists {
				// applog.Init / migration.Run / db.Open が先に親を作った形(どれも fsperm.MkdirAll で作る)。
				if err := fsperm.MkdirAll(newDir); err != nil {
					t.Fatal(err)
				}
			}

			res := datadir.Migrate(p)
			if res.Status != datadir.StatusMigrated {
				t.Fatalf("Status = %q (%v), want migrated", res.Status, res.Err)
			}
			if got := modeOf(t, newDir); got != freshDirMode {
				t.Errorf("migrated dir = %#o, fresh = %#o", got, freshDirMode)
			}
			if got := modeOf(t, filepath.Join(newDir, newDBName)); got != freshDBMode {
				t.Errorf("migrated db = %#o, fresh = %#o", got, freshDBMode)
			}
			permtest.AssertMode(t, filepath.Join(newDir, "sub"), permtest.WantDir)
			permtest.AssertMode(t, filepath.Join(newDir, "sub", "a.txt"), permtest.WantFile)
		})
	}
}

func modeOf(t *testing.T, path string) os.FileMode {
	t.Helper()
	fi, err := os.Lstat(path)
	if err != nil {
		t.Fatalf("stat %q: %v", path, err)
	}
	return fi.Mode().Perm()
}
