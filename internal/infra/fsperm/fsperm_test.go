package fsperm

import (
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/testutil/permtest"
)

func TestConstants_AreOwnerOnly(t *testing.T) {
	if Dir != 0o700 || File != 0o600 {
		t.Fatalf("Dir=%#o File=%#o, want 0700 / 0600", Dir, File)
	}
}

func TestMkdirAll_CreatesOwnerOnlyDirsUnderUmask022(t *testing.T) {
	permtest.Prepare(t)
	base := t.TempDir()
	dir := filepath.Join(base, "a", "b")
	if err := MkdirAll(dir); err != nil {
		t.Fatal(err)
	}
	permtest.AssertMode(t, filepath.Join(base, "a"), permtest.WantDir)
	permtest.AssertMode(t, dir, permtest.WantDir)
}

func TestTighten_DropsGroupAndOtherBits(t *testing.T) {
	permtest.Prepare(t)
	dir := t.TempDir()
	sub := filepath.Join(dir, "sub")
	if err := os.Mkdir(sub, 0o755); err != nil {
		t.Fatal(err)
	}
	f := filepath.Join(dir, "f")
	if err := os.WriteFile(f, []byte("x"), 0o644); err != nil {
		t.Fatal(err)
	}

	for _, c := range []struct {
		path       string
		mode, want fs.FileMode
	}{{sub, Dir, permtest.WantDir}, {f, File, permtest.WantFile}} {
		changed, err := Tighten(c.path, c.mode)
		if err != nil || !changed {
			t.Fatalf("Tighten(%q) = %v, %v; want changed", c.path, changed, err)
		}
		permtest.AssertMode(t, c.path, c.want)
		// 2 回目は何もしない。
		changed, err = Tighten(c.path, c.mode)
		if err != nil || changed {
			t.Fatalf("second Tighten(%q) = %v, %v; want no change", c.path, changed, err)
		}
	}
}

func TestTighten_NeverAddsBits(t *testing.T) {
	permtest.Prepare(t)
	f := filepath.Join(t.TempDir(), "readonly")
	if err := os.WriteFile(f, []byte("x"), 0o400); err != nil {
		t.Fatal(err)
	}
	if changed, err := Tighten(f, File); err != nil || changed {
		t.Fatalf("Tighten = %v, %v; want no change", changed, err)
	}
	permtest.AssertMode(t, f, 0o400)
}

func TestTighten_MissingAndSymlinkAreNoOps(t *testing.T) {
	permtest.Prepare(t)
	dir := t.TempDir()
	if changed, err := Tighten(filepath.Join(dir, "missing"), File); err != nil || changed {
		t.Fatalf("missing: %v, %v", changed, err)
	}
	target := filepath.Join(dir, "target")
	if err := os.WriteFile(target, []byte("x"), 0o644); err != nil {
		t.Fatal(err)
	}
	link := filepath.Join(dir, "link")
	if err := os.Symlink(target, link); err != nil {
		t.Skipf("symlink unavailable: %v", err)
	}
	if changed, err := Tighten(link, File); err != nil || changed {
		t.Fatalf("symlink: %v, %v", changed, err)
	}
	permtest.AssertMode(t, target, 0o644)
}

func TestTighten_ReturnsChmodFailure(t *testing.T) {
	permtest.Prepare(t)
	f := filepath.Join(t.TempDir(), "f")
	if err := os.WriteFile(f, []byte("x"), 0o644); err != nil {
		t.Fatal(err)
	}
	injected := errors.New("operation not permitted")
	prev := chmod
	chmod = func(string, fs.FileMode) error { return injected }
	t.Cleanup(func() { chmod = prev })

	if _, err := Tighten(f, File); !errors.Is(err, injected) {
		t.Fatalf("err = %v, want the injected failure", err)
	}
}

// ★Windows では呼び出しても何も変えず、失敗もしない(M53-04 §4.4)。どの OS でも走る。
func TestTighten_IsNoOpOnWindows(t *testing.T) {
	prevGOOS, prevChmod := goos, chmod
	goos = "windows"
	chmod = func(string, fs.FileMode) error { t.Fatal("chmod must not be called on windows"); return nil }
	t.Cleanup(func() { goos, chmod = prevGOOS, prevChmod })

	f := filepath.Join(t.TempDir(), "f")
	if err := os.WriteFile(f, []byte("x"), 0o644); err != nil {
		t.Fatal(err)
	}
	if changed, err := Tighten(f, File); err != nil || changed {
		t.Fatalf("Tighten on windows = %v, %v; want no-op", changed, err)
	}
}

func TestTightenSQLite_TightensTrio(t *testing.T) {
	permtest.Prepare(t)
	db := filepath.Join(t.TempDir(), "x.db")
	for _, s := range []string{"", "-wal"} { // -shm は無い(無いものは飛ばす)
		if err := os.WriteFile(db+s, []byte("x"), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	if err := TightenSQLite(db); err != nil {
		t.Fatal(err)
	}
	permtest.AssertMode(t, db, permtest.WantFile)
	permtest.AssertMode(t, db+"-wal", permtest.WantFile)
}
