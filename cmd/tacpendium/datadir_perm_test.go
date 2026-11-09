package main

import (
	"context"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/infra/snapshot"
	"github.com/plexiblinp/tacpendium/internal/testutil/permtest"
)

// TestTightenExistingData_DefaultDataDir は、既定のデータディレクトリに在る旧来の 0755 ／ 0644 を
// 起動時に 0700 ／ 0600 へ寄せることを固定する(M53-04 §9.4-1 (b))。
// ★既定の解決は XDG_DATA_HOME で付け替える(Linux 系だけ。macOS は ~/Library 固定のため飛ばす)。
func TestTightenExistingData_DefaultDataDir(t *testing.T) {
	permtest.Prepare(t)
	if runtime.GOOS == "darwin" {
		t.Skip("default data dir is not relocatable on darwin")
	}
	xdg := t.TempDir()
	t.Setenv("XDG_DATA_HOME", xdg)
	dir := filepath.Join(xdg, "tacpendium")
	dbPath := filepath.Join(dir, "tacpendium.db")
	snapDir := snapshot.Dir(dbPath)
	if err := os.MkdirAll(snapDir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.Chmod(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	// 移行前の既定データディレクトリの退避先(レビュー 高-3)。
	retired := filepath.Join(xdg, "combomgr.migrated-20261021")
	if err := os.Mkdir(retired, 0o755); err != nil {
		t.Fatal(err)
	}
	notice := filepath.Join(dir, ".migration-notice.json")
	snap := filepath.Join(snapDir, "v5-20261013-120000.db")
	for _, p := range []string{notice, snap} {
		if err := os.WriteFile(p, []byte("keep"), 0o644); err != nil {
			t.Fatal(err)
		}
	}

	out := captureWarn(t, func() { tightenExistingData(context.Background(), dbPath) })
	if out != "" {
		t.Fatalf("unexpected warnings: %s", out)
	}
	permtest.AssertMode(t, dir, permtest.WantDir)
	permtest.AssertMode(t, snapDir, permtest.WantDir)
	permtest.AssertMode(t, notice, permtest.WantFile)
	permtest.AssertMode(t, snap, permtest.WantFile)
	permtest.AssertMode(t, retired, permtest.WantDir)
}

// TestTightenExistingData_FailureWarnsAndContinues は、寄せられないときに警告を出して戻る
// (起動を止めない)ことを固定する(M53-04 §4.3)。
// ★root でも失敗する形＝DB の親の位置に通常ファイルが居座る(stat が ENOTDIR を返す)。
func TestTightenExistingData_FailureWarnsAndContinues(t *testing.T) {
	permtest.Prepare(t)
	parent := filepath.Join(t.TempDir(), "not-a-dir")
	if err := os.WriteFile(parent, []byte("x"), 0o644); err != nil {
		t.Fatal(err)
	}
	dbPath := filepath.Join(parent, "tacpendium.db")

	out := captureWarn(t, func() { tightenExistingData(context.Background(), dbPath) })
	if !strings.Contains(out, "could not restrict data file permissions; continuing") {
		t.Fatalf("want a warning, got: %q", out)
	}
	if b, err := os.ReadFile(parent); err != nil || string(b) != "x" {
		t.Fatalf("must not touch the blocking file: %q %v", b, err)
	}
}
