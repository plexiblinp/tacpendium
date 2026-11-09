package snapshot

import (
	"context"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/plexiblinp/tacpendium/internal/testutil/permtest"
)

// TestTake_SnapshotIsOwnerOnly は、自動 ・手動のスナップショットの置き場が 0700、ファイルが 0600 で
// できることを固定する(M53-04 §4.1)。
// ★VACUUM INTO の出力は SQLite が既定の 0644 で作る。作った直後に寄せていなければ 0644 が残る。
func TestTake_SnapshotIsOwnerOnly(t *testing.T) {
	permtest.Prepare(t)
	stepClock(t, time.Date(2026, 10, 21, 9, 0, 0, 0, time.UTC))
	dbPath, _ := newSourceDB(t, 3)
	ctx := context.Background()

	auto, err := Take(ctx, dbPath, 5)
	if err != nil {
		t.Fatalf("Take: %v", err)
	}
	manual, err := TakeManual(ctx, dbPath, 5)
	if err != nil {
		t.Fatalf("TakeManual: %v", err)
	}
	permtest.AssertMode(t, Dir(dbPath), permtest.WantDir)
	permtest.AssertMode(t, auto.Path, permtest.WantFile)
	permtest.AssertMode(t, manual.Path, permtest.WantFile)
}

// TestRestore_PutDBIsOwnerOnly は、戻した DB が 0600 になることを固定する。
// ★戻す元が -wal を伴う場合は VACUUM INTO で畳む(vacuumToTemp)ため、SQLite が 0644 で作る経路を通る。
func TestRestore_PutDBIsOwnerOnly(t *testing.T) {
	for _, withWAL := range []bool{false, true} {
		t.Run(map[bool]string{false: "copy", true: "vacuum"}[withWAL], func(t *testing.T) {
			permtest.Prepare(t)
			stepClock(t, time.Date(2026, 10, 21, 9, 0, 0, 0, time.UTC))
			dbPath, conn := newSourceDB(t, 3)
			ctx := context.Background()
			snap, err := Take(ctx, dbPath, 5)
			if err != nil {
				t.Fatalf("Take: %v", err)
			}
			if err := conn.Close(); err != nil {
				t.Fatal(err)
			}
			if withWAL {
				// 戻す元に -wal を付ける(中身は SQLite が読まない空でよい＝hasWAL は在るかだけを見る)。
				if err := os.WriteFile(snap.Path+"-wal", nil, 0o644); err != nil {
					t.Fatal(err)
				}
			}
			if _, err := Restore(ctx, dbPath, snap, 5); err != nil {
				t.Fatalf("Restore: %v", err)
			}
			permtest.AssertMode(t, dbPath, permtest.WantFile)
		})
	}
}

// TestSetAside_CreatesOwnerOnlyDir は、脇へ移す先の置き場を 0700 で作ることを固定する。
func TestSetAside_CreatesOwnerOnlyDir(t *testing.T) {
	permtest.Prepare(t)
	dbPath := filepath.Join(t.TempDir(), "tacpendium.db")
	if err := os.WriteFile(dbPath, []byte("x"), 0o600); err != nil {
		t.Fatal(err)
	}
	if _, err := SetAside(context.Background(), dbPath, 0); err != nil {
		t.Fatalf("SetAside: %v", err)
	}
	permtest.AssertMode(t, Dir(dbPath), permtest.WantDir)
}

// TestTightenExisting_SnapshotDirAndFiles は、既にある snapshots/ を 0700、その直下のファイルを 0600 へ
// 寄せ、中身を変えないことを固定する(M53-04 §9.4-1 (b))。
func TestTightenExisting_SnapshotDirAndFiles(t *testing.T) {
	permtest.Prepare(t)
	dbPath := filepath.Join(t.TempDir(), "tacpendium.db")
	dir := Dir(dbPath)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	names := []string{"v5-20261013-120000.db", "pre-restore-v5-20261020-090000.db-wal"}
	for _, n := range names {
		if err := os.WriteFile(filepath.Join(dir, n), []byte("keep"), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	if errs := TightenExisting(dbPath); len(errs) != 0 {
		t.Fatalf("TightenExisting: %v", errs)
	}
	permtest.AssertMode(t, dir, permtest.WantDir)
	for _, n := range names {
		p := filepath.Join(dir, n)
		permtest.AssertMode(t, p, permtest.WantFile)
		if b, err := os.ReadFile(p); err != nil || string(b) != "keep" {
			t.Fatalf("content of %s changed: %q %v", n, b, err)
		}
	}
}

// TestTightenExisting_NoSnapshotDirIsNoOp は、snapshots/ が無ければ何も作らないことを固定する。
func TestTightenExisting_NoSnapshotDirIsNoOp(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "tacpendium.db")
	if errs := TightenExisting(dbPath); len(errs) != 0 {
		t.Fatalf("TightenExisting: %v", errs)
	}
	if _, err := os.Stat(Dir(dbPath)); !os.IsNotExist(err) {
		t.Fatalf("snapshots/ must not be created: %v", err)
	}
}
