package snapshot

import (
	"database/sql"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"syscall"
	"testing"
)

// errorsAs は errors.As の薄い別名(テストの読みやすさのため)。
func errorsAs(err error, target any) bool { return errors.As(err, target) }

// ★SQLite の分類は、手で作った値ではなく実際に SQLite が返すエラーで示す。

func TestClassify_SQLiteFullIsDiskFull(t *testing.T) {
	p := filepath.Join(t.TempDir(), "full.db")
	db, err := sql.Open("sqlite", p)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = db.Close() }()
	db.SetMaxOpenConns(1)
	if _, err := db.Exec(`CREATE TABLE t (b BLOB)`); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`PRAGMA max_page_count = 3`); err != nil {
		t.Fatal(err)
	}
	_, err = db.Exec(`INSERT INTO t VALUES (zeroblob(100000))`)
	if err == nil {
		t.Fatal("insert beyond max_page_count succeeded")
	}
	if got := Classify(fmt.Errorf("wrapped: %w", err)); got != CauseDiskFull {
		t.Fatalf("Classify(%v) = %s, want disk_full", err, got)
	}
}

func TestClassify_SQLiteReadOnlyIsPermission(t *testing.T) {
	p := filepath.Join(t.TempDir(), "ro.db")
	rw, err := sql.Open("sqlite", p)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := rw.Exec(`CREATE TABLE t (x)`); err != nil {
		t.Fatal(err)
	}
	_ = rw.Close()

	ro, err := sql.Open("sqlite", fileURI(p, "mode=ro"))
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = ro.Close() }()
	_, err = ro.Exec(`INSERT INTO t VALUES (1)`)
	if err == nil {
		t.Fatal("write on a read-only connection succeeded")
	}
	if got := Classify(err); got != CausePermission {
		t.Fatalf("Classify(%v) = %s, want permission", err, got)
	}
}

func TestClassify_SQLiteBusyIsInUse(t *testing.T) {
	p := filepath.Join(t.TempDir(), "busy.db")
	a, err := sql.Open("sqlite", p)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = a.Close() }()
	a.SetMaxOpenConns(1)
	if _, err := a.Exec(`CREATE TABLE t (x)`); err != nil {
		t.Fatal(err)
	}
	tx, err := a.Begin()
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = tx.Rollback() }()
	if _, err := tx.Exec(`INSERT INTO t VALUES (1)`); err != nil {
		t.Fatal(err)
	}

	b, err := sql.Open("sqlite", fileURI(p, "_pragma=busy_timeout(0)"))
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = b.Close() }()
	_, err = b.Exec(`INSERT INTO t VALUES (2)`)
	if err == nil {
		t.Fatal("concurrent write succeeded; want SQLITE_BUSY")
	}
	if got := Classify(err); got != CauseInUse {
		t.Fatalf("Classify(%v) = %s, want in_use", err, got)
	}
}

// ★SQLITE_CANTOPEN は権限と不在を区別できないため「その他」に倒す(推測で分類しない)。
func TestClassify_SQLiteCantOpenIsOther(t *testing.T) {
	db, err := sql.Open("sqlite", fileURI(filepath.Join(t.TempDir(), "no", "such", "dir", "x.db"), "mode=ro"))
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = db.Close() }()
	err = db.Ping()
	if err == nil {
		t.Fatal("ping on a missing file succeeded")
	}
	if got := Classify(err); got != CauseOther {
		t.Fatalf("Classify(%v) = %s, want other", err, got)
	}
}

func TestClassifyFor_ErrnoTables(t *testing.T) {
	pathErr := func(n syscall.Errno) error {
		return &fs.PathError{Op: "open", Path: "x", Err: n}
	}
	tests := []struct {
		goos string
		err  error
		want Cause
	}{
		{"windows", pathErr(112), CauseDiskFull},        // ERROR_DISK_FULL
		{"windows", pathErr(39), CauseDiskFull},         // ERROR_HANDLE_DISK_FULL
		{"windows", pathErr(5), CausePermission},        // ERROR_ACCESS_DENIED
		{"windows", pathErr(32), CauseInUse},            // ERROR_SHARING_VIOLATION
		{"windows", pathErr(33), CauseInUse},            // ERROR_LOCK_VIOLATION
		{"windows", pathErr(28), CauseOther},            // ★Windows では 28 は ENOSPC ではない
		{"windows", pathErr(2), CauseOther},             // ERROR_FILE_NOT_FOUND
		{"linux", pathErr(28), CauseDiskFull},           // ENOSPC
		{"linux", pathErr(13), CausePermission},         // EACCES
		{"linux", pathErr(1), CausePermission},          // EPERM
		{"linux", pathErr(30), CausePermission},         // EROFS
		{"linux", pathErr(32), CauseOther},              // ★Unix の 32 は EPIPE
		{"darwin", pathErr(28), CauseDiskFull},          // ENOSPC
		{"darwin", pathErr(13), CausePermission},        // EACCES
		{"linux", fs.ErrPermission, CausePermission},    // errno を伴わない権限エラー
		{"linux", errors.New("boom"), CauseOther},       // 見分けられないもの
		{"windows", os.ErrDeadlineExceeded, CauseOther}, // 同上
	}
	for _, tt := range tests {
		if got := classifyFor(tt.goos, tt.err); got != tt.want {
			t.Errorf("classifyFor(%s, %v) = %s, want %s", tt.goos, tt.err, got, tt.want)
		}
	}
}

func TestCauseOf_UsesWrappedCause(t *testing.T) {
	err := fmt.Errorf("outer: %w", &Error{Op: "x", Cause: CauseInUse, Err: errors.New("inner")})
	if got := CauseOf(err); got != CauseInUse {
		t.Fatalf("CauseOf = %s, want in_use", got)
	}
	if got := CauseOf(errors.New("plain")); got != CauseOther {
		t.Fatalf("CauseOf(plain) = %s, want other", got)
	}
}
