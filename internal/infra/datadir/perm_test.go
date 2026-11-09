package datadir

import (
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/plexiblinp/tacpendium/internal/testutil/permtest"
)

// TestNotices_AreOwnerOnly は、告知 3 つの置き場が 0700、ファイルが 0600 でできることを固定する
// (M53-04 §4.1。gosec の要判断 G301 ×3 ・G306 ×3)。
func TestNotices_AreOwnerOnly(t *testing.T) {
	permtest.Prepare(t)
	now := time.Date(2026, 10, 21, 9, 0, 0, 0, time.UTC)
	for _, c := range []struct {
		name  string
		write func(dir string) error
		file  string
	}{
		{"migration", func(dir string) error { return WriteNotice(dir, Notice{Status: StatusMigrated, At: now}) }, noticeFileName},
		{"game", func(dir string) error { return PostponeGameUpdateNotice(dir, "v1", now) }, gameUpdateNoticeFileName},
		{"app", func(dir string) error { return CollapseAppUpdate(dir, "0.3.0", now) }, appUpdateNoticeFileName},
	} {
		t.Run(c.name, func(t *testing.T) {
			dir := filepath.Join(t.TempDir(), "data")
			if err := c.write(dir); err != nil {
				t.Fatalf("write: %v", err)
			}
			permtest.AssertMode(t, dir, permtest.WantDir)
			permtest.AssertMode(t, filepath.Join(dir, c.file), permtest.WantFile)
		})
	}
}

// TestTightenExisting_AppFiles は、既にある 0755 ／ 0644 のデータディレクトリと告知を 0700 ／ 0600 へ寄せ、
// 中身を変えないことを固定する(M53-04 §9.4-1 (b))。
// ★アプリのものでないファイル(利用者が置いたもの)は触らない。
func TestTightenExisting_AppFiles(t *testing.T) {
	permtest.Prepare(t)
	dir := t.TempDir()
	if err := os.Chmod(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	files := []string{noticeFileName, gameUpdateNoticeFileName, appUpdateNoticeFileName}
	for _, n := range append(files, "user-notes.txt") {
		if err := os.WriteFile(filepath.Join(dir, n), []byte("keep"), 0o644); err != nil {
			t.Fatal(err)
		}
	}

	if errs := TightenExisting(dir, true); len(errs) != 0 {
		t.Fatalf("TightenExisting: %v", errs)
	}
	permtest.AssertMode(t, dir, permtest.WantDir)
	for _, n := range files {
		p := filepath.Join(dir, n)
		permtest.AssertMode(t, p, permtest.WantFile)
		if b, err := os.ReadFile(p); err != nil || string(b) != "keep" {
			t.Fatalf("content of %s changed: %q %v", n, b, err)
		}
	}
	permtest.AssertMode(t, filepath.Join(dir, "user-notes.txt"), 0o644)
}

// TestTightenExisting_LeavesNonDefaultDir は、利用者が database.path で指したフォルダ(既定のデータ
// ディレクトリではない)そのものの権限を変えないことを固定する。中のアプリのファイルは寄せる。
func TestTightenExisting_LeavesNonDefaultDir(t *testing.T) {
	permtest.Prepare(t)
	dir := t.TempDir()
	if err := os.Chmod(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, noticeFileName), []byte("{}"), 0o644); err != nil {
		t.Fatal(err)
	}
	if errs := TightenExisting(dir, false); len(errs) != 0 {
		t.Fatalf("TightenExisting: %v", errs)
	}
	permtest.AssertMode(t, dir, 0o755)
	permtest.AssertMode(t, filepath.Join(dir, noticeFileName), permtest.WantFile)
}

// TestTightenExisting_FailureIsReportedNotFatal は、権限を変えられないとき(他人の所有 ・読み取り専用の
// 置き場)に、残りを試し続けてエラーを返すだけであり、ファイルを消さないことを固定する(M53-04 §4.3)。
// ★root で走る環境では本物の EPERM を作れないため、権限の変更を差し替えて失敗させる。
func TestTightenExisting_FailureIsReportedNotFatal(t *testing.T) {
	permtest.Prepare(t)
	dir := t.TempDir()
	files := []string{noticeFileName, gameUpdateNoticeFileName}
	for _, n := range files {
		if err := os.WriteFile(filepath.Join(dir, n), []byte("keep"), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	injected := errors.New("operation not permitted")
	calls := 0
	prev := tighten
	// 本物の Tighten と同じく、無いパスは何もしない。在るものだけ失敗させる。
	tighten = func(p string, _ fs.FileMode) (bool, error) {
		calls++
		if _, err := os.Lstat(p); err != nil {
			return false, nil
		}
		return false, injected
	}
	t.Cleanup(func() { tighten = prev })

	errs := TightenExisting(dir, true)
	if len(errs) != 1+len(files) {
		t.Fatalf("errs = %v, want one per existing item (dir + %d files)", errs, len(files))
	}
	for _, err := range errs {
		if !errors.Is(err, injected) {
			t.Errorf("err = %v, want the injected failure", err)
		}
	}
	for _, n := range files {
		if b, err := os.ReadFile(filepath.Join(dir, n)); err != nil || string(b) != "keep" {
			t.Fatalf("%s must be kept as is: %q %v", n, b, err)
		}
	}
	if calls == 0 {
		t.Fatal("tighten was not called")
	}
}

// TestTightenLegacy_OldDirAndRetired は、移行前の既定データディレクトリと退避先 <旧名>.migrated-* を
// 0700 へ寄せ、中身 ・ほかの兄弟には触らないことを固定する(レビュー 高-3)。
func TestTightenLegacy_OldDirAndRetired(t *testing.T) {
	permtest.Prepare(t)
	root := t.TempDir()
	oldDir := filepath.Join(root, "combomgr")
	retired := filepath.Join(root, "combomgr.migrated-20261021")
	other := filepath.Join(root, "combomgr-notes")
	for _, d := range []string{oldDir, retired, other} {
		if err := os.Mkdir(d, 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(filepath.Join(d, "combomgr.db"), []byte("keep"), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	if errs := TightenLegacy(oldDir); len(errs) != 0 {
		t.Fatalf("TightenLegacy: %v", errs)
	}
	permtest.AssertMode(t, oldDir, permtest.WantDir)
	permtest.AssertMode(t, retired, permtest.WantDir)
	permtest.AssertMode(t, other, 0o755)
	for _, d := range []string{oldDir, retired} {
		p := filepath.Join(d, "combomgr.db")
		permtest.AssertMode(t, p, 0o644) // 中身には触らない(ディレクトリの 0700 で守る)
		if b, err := os.ReadFile(p); err != nil || string(b) != "keep" {
			t.Fatalf("content changed: %q %v", b, err)
		}
	}
}

// TestTightenLegacy_MissingIsNoOp は、旧ディレクトリも退避先も無ければ何もしないことを固定する。
func TestTightenLegacy_MissingIsNoOp(t *testing.T) {
	if errs := TightenLegacy(filepath.Join(t.TempDir(), "combomgr")); len(errs) != 0 {
		t.Fatalf("TightenLegacy: %v", errs)
	}
}
