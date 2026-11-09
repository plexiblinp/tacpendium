package db

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/testutil/permtest"
)

// TestOpen_NewDBIsOwnerOnly は、新規の置き場で Open したとき、作ったディレクトリが 0700、
// DB ・-wal ・-shm が 0600 になることを固定する(M53-04 §4.1)。
//
// ★★SQLite は DB 本体を既定の 0644 で作り、umask 022 ではそのまま残る。-wal / -shm は本体の
// mode を写して作られる。⇒ Open が作った直後に本体を 0600 へ寄せていなければ、3 つとも 0644 になる。
func TestOpen_NewDBIsOwnerOnly(t *testing.T) {
	permtest.Prepare(t)
	dir := filepath.Join(t.TempDir(), "data")
	dbPath := filepath.Join(dir, "tacpendium.db")

	conn, err := Open(dbPath)
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	t.Cleanup(func() { _ = conn.Close() })
	// -wal / -shm を作らせる(WAL では最初の書き込みで出来る)。
	if _, err := conn.Exec(`CREATE TABLE t (id INTEGER)`); err != nil {
		t.Fatal(err)
	}

	permtest.AssertMode(t, dir, permtest.WantDir)
	for _, suffix := range []string{"", "-wal", "-shm"} {
		permtest.AssertMode(t, dbPath+suffix, permtest.WantFile)
	}
}

// TestOpen_TightensExistingDB は、既に 0644 の DB 本体を Open すると 0600 へ寄ることを固定する
// (M53-04 §9.4-1 (b)。起動のたびに db.Open を通るため、既存の利用者の DB もここで寄る)。
// ★中身は変えない(開いて読めること)。★既存の -wal ・-shm の寄せは fsperm.TightenSQLite の
// テスト(TestTightenSQLite_TightensTrio)が見る(閉じた DB は -wal を残さないため、ここでは作れない)。
func TestOpen_TightensExistingDB(t *testing.T) {
	permtest.Prepare(t)
	dir := t.TempDir()
	dbPath := filepath.Join(dir, "tacpendium.db")
	conn, err := Open(dbPath)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := conn.Exec(`CREATE TABLE t (id INTEGER); INSERT INTO t VALUES (42)`); err != nil {
		t.Fatal(err)
	}
	if err := conn.Close(); err != nil {
		t.Fatal(err)
	}
	if err := os.Chmod(dbPath, 0o644); err != nil {
		t.Fatal(err)
	}

	conn, err = Open(dbPath)
	if err != nil {
		t.Fatalf("reopen: %v", err)
	}
	t.Cleanup(func() { _ = conn.Close() })
	permtest.AssertMode(t, dbPath, permtest.WantFile)
	var v int
	if err := conn.QueryRow(`SELECT id FROM t`).Scan(&v); err != nil || v != 42 {
		t.Fatalf("data changed: v=%d err=%v", v, err)
	}
}
