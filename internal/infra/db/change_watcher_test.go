package db

import (
	"context"
	"path/filepath"
	"testing"
)

// TestChangeWatcher_TokenMovesOnlyOnCommits は、ChangeWatcher の値が
// (1) 何もしなければ変わらない (2) 読むだけでは変わらない
// (3) プールの別の接続の commit で変わる、ことを実 DB(WAL)で確かめる(M42-06)。
//
// ★実測(2026-09-26): wal_checkpoint(TRUNCATE) でも値は変わる(WAL の見出しが作り直されるため)。
// ⇒「変わった」は「取る」側へ倒れるだけで、同じ内容の複製を 1 つ増やしうるが、
// 変更を取りこぼす(取るべきときに取らない)方向には倒れない。★稼働中に TRUNCATE を打つ経路は無い
// (datadir の checkpoint は DB を開く前の起動時だけ)。
func TestChangeWatcher_TokenMovesOnlyOnCommits(t *testing.T) {
	ctx := context.Background()
	sqlDB, err := Open(filepath.Join(t.TempDir(), "w.db"))
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	t.Cleanup(func() { _ = sqlDB.Close() })
	if _, err := sqlDB.Exec(`CREATE TABLE t (v INTEGER)`); err != nil {
		t.Fatal(err)
	}

	w, err := NewChangeWatcher(ctx, sqlDB)
	if err != nil {
		t.Fatalf("NewChangeWatcher: %v", err)
	}
	t.Cleanup(func() { _ = w.Close() })

	tok := func() int64 {
		t.Helper()
		v, err := w.Token(ctx)
		if err != nil {
			t.Fatalf("Token: %v", err)
		}
		return v
	}

	t0 := tok()
	if got := tok(); got != t0 {
		t.Fatalf("idle: token %d -> %d, want unchanged", t0, got)
	}

	var n int
	if err := sqlDB.QueryRow(`SELECT COUNT(*) FROM t`).Scan(&n); err != nil {
		t.Fatal(err)
	}
	if got := tok(); got != t0 {
		t.Fatalf("read: token %d -> %d, want unchanged", t0, got)
	}

	if _, err := sqlDB.Exec(`INSERT INTO t (v) VALUES (1)`); err != nil {
		t.Fatal(err)
	}
	t1 := tok()
	if t1 == t0 {
		t.Fatalf("after commit: token stayed %d, want changed", t0)
	}
	if got := tok(); got != t1 {
		t.Fatalf("idle after commit: token %d -> %d, want unchanged", t1, got)
	}
}

// TestChangeWatcher_CloseReturnsConnection は Close の後に db.Close が詰まらないことを確かめる。
func TestChangeWatcher_CloseReturnsConnection(t *testing.T) {
	ctx := context.Background()
	sqlDB, err := Open(filepath.Join(t.TempDir(), "w.db"))
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	w, err := NewChangeWatcher(ctx, sqlDB)
	if err != nil {
		t.Fatalf("NewChangeWatcher: %v", err)
	}
	if err := w.Close(); err != nil {
		t.Fatalf("Close: %v", err)
	}
	if err := sqlDB.Close(); err != nil {
		t.Fatalf("db.Close: %v", err)
	}
}
