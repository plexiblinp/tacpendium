package snapshot

import (
	"bytes"
	"context"
	"database/sql"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

// newSourceDB は WAL モードの小さな DB を作り、rows 行を入れて返す。
// ★接続は開いたまま返す(閉じると WAL が本体へ畳まれ、WAL にしか無い変更を試せない)。
func newSourceDB(t *testing.T, rows int) (string, *sql.DB) {
	t.Helper()
	p := filepath.Join(t.TempDir(), "tacpendium.db")
	db, err := sql.Open("sqlite", fileURI(p, "_pragma=journal_mode(WAL)"))
	if err != nil {
		t.Fatalf("sql.Open: %v", err)
	}
	db.SetMaxOpenConns(1)
	t.Cleanup(func() { _ = db.Close() })
	if _, err := db.Exec(`CREATE TABLE combos (id INTEGER PRIMARY KEY, name TEXT)`); err != nil {
		t.Fatalf("create: %v", err)
	}
	for i := range rows {
		if _, err := db.Exec(`INSERT INTO combos (name) VALUES (?)`, strings.Repeat("x", i%7+1)); err != nil {
			t.Fatalf("insert: %v", err)
		}
	}
	return p, db
}

func countRows(t *testing.T, path string) int {
	t.Helper()
	db, err := sql.Open("sqlite", fileURI(path, "mode=ro"))
	if err != nil {
		t.Fatalf("sql.Open: %v", err)
	}
	defer func() { _ = db.Close() }()
	var n int
	if err := db.QueryRow(`SELECT count(*) FROM combos`).Scan(&n); err != nil {
		t.Fatalf("count: %v", err)
	}
	return n
}

// stepClock は呼ぶたびに 1 秒進む時計を nowFunc へ差し込む。
func stepClock(t *testing.T, start time.Time) {
	t.Helper()
	cur := start
	nowFunc = func() time.Time {
		c := cur
		cur = cur.Add(time.Second)
		return c
	}
	t.Cleanup(func() { nowFunc = time.Now })
}

func TestTake_CreatesVerifiedSnapshotNamedWithSchemaVersion(t *testing.T) {
	stepClock(t, time.Date(2026, 10, 13, 12, 30, 0, 0, time.UTC))
	dbPath, _ := newSourceDB(t, 50)

	info, err := Take(context.Background(), dbPath, 9)
	if err != nil {
		t.Fatalf("Take: %v", err)
	}
	wantPath := filepath.Join(filepath.Dir(dbPath), DirName, "v9-20261013-123000.db")
	if info.Path != wantPath {
		t.Errorf("Path = %s, want %s", info.Path, wantPath)
	}
	if info.SchemaVersion != 9 {
		t.Errorf("SchemaVersion = %d, want 9", info.SchemaVersion)
	}
	if info.Size <= 0 {
		t.Errorf("Size = %d, want > 0", info.Size)
	}
	if err := verifyIntegrity(context.Background(), info.Path); err != nil {
		t.Errorf("integrity_check of the snapshot: %v", err)
	}
	// ★WAL にしか無いコミット済みの行も複製に載っていること(接続は開いたまま＝未チェックポイント)。
	if got := countRows(t, info.Path); got != 50 {
		t.Errorf("rows in snapshot = %d, want 50", got)
	}
	// 書き込み試験の一時ファイルが残っていないこと。
	entries, _ := os.ReadDir(Dir(dbPath))
	if len(entries) != 1 {
		t.Errorf("snapshot dir has %d entries, want 1: %v", len(entries), entries)
	}
}

func TestTake_KeepsThreeGenerationsAndIgnoresPreRestore(t *testing.T) {
	stepClock(t, time.Date(2026, 10, 13, 12, 0, 0, 0, time.UTC))
	dbPath, _ := newSourceDB(t, 3)
	dir := Dir(dbPath)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	// 戻す前の退避(世代に数えない・消さない)。
	preRestore := filepath.Join(dir, "pre-restore-v10-20200101-000000.db")
	if err := os.WriteFile(preRestore, []byte("keep"), 0o644); err != nil {
		t.Fatal(err)
	}

	var taken []Info
	for v := uint(1); v <= 5; v++ {
		info, err := Take(context.Background(), dbPath, v)
		if err != nil {
			t.Fatalf("Take #%d: %v", v, err)
		}
		taken = append(taken, info)
	}

	list, err := List(dbPath)
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	if len(list) != Generations {
		t.Fatalf("List = %d entries, want %d: %+v", len(list), Generations, list)
	}
	for i, want := range []Info{taken[4], taken[3], taken[2]} {
		if list[i].Path != want.Path {
			t.Errorf("list[%d] = %s, want %s", i, list[i].Path, want.Path)
		}
	}
	for _, old := range taken[:2] {
		if _, err := os.Stat(old.Path); !os.IsNotExist(err) {
			t.Errorf("old generation %s still exists (err=%v)", old.Path, err)
		}
	}
	if _, err := os.Stat(preRestore); err != nil {
		t.Errorf("pre-restore file was removed: %v", err)
	}
}

func TestTake_SameSecondGetsUniqueName(t *testing.T) {
	fixed := time.Date(2026, 10, 13, 12, 0, 0, 0, time.UTC)
	nowFunc = func() time.Time { return fixed }
	t.Cleanup(func() { nowFunc = time.Now })
	dbPath, _ := newSourceDB(t, 1)

	a, err := Take(context.Background(), dbPath, 9)
	if err != nil {
		t.Fatalf("Take a: %v", err)
	}
	b, err := Take(context.Background(), dbPath, 9)
	if err != nil {
		t.Fatalf("Take b: %v", err)
	}
	if a.Path == b.Path {
		t.Fatalf("same path for two snapshots: %s", a.Path)
	}
	if filepath.Base(b.Path) != "v9-20261013-120000-2.db" {
		t.Errorf("second name = %s", filepath.Base(b.Path))
	}
	list, _ := List(dbPath)
	if len(list) != 2 || list[0].Path != b.Path {
		t.Errorf("newest first expected (b then a), got %+v", list)
	}
}

func TestTake_FailsWithoutCreatingSnapshotWhenDirCannotBeMade(t *testing.T) {
	dbPath, _ := newSourceDB(t, 1)
	// snapshots を「ファイル」にしておくと MkdirAll が失敗する。
	if err := os.WriteFile(Dir(dbPath), []byte("not a dir"), 0o644); err != nil {
		t.Fatal(err)
	}
	_, err := Take(context.Background(), dbPath, 9)
	if err == nil {
		t.Fatal("Take succeeded; want error")
	}
	var se *Error
	if !errorsAs(err, &se) {
		t.Fatalf("error is not *snapshot.Error: %T %v", err, err)
	}
}

func TestTake_PermissionDeniedIsClassified(t *testing.T) {
	if os.Geteuid() == 0 {
		t.Skip("root ignores directory permissions")
	}
	dbPath, _ := newSourceDB(t, 1)
	dir := Dir(dbPath)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.Chmod(dir, 0o500); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = os.Chmod(dir, 0o755) })
	_, err := Take(context.Background(), dbPath, 9)
	if CauseOf(err) != CausePermission {
		t.Fatalf("cause = %s (err=%v), want permission", CauseOf(err), err)
	}
}

func TestTake_MissingSourceIsAnError(t *testing.T) {
	_, err := Take(context.Background(), filepath.Join(t.TempDir(), "none.db"), 9)
	if err == nil {
		t.Fatal("Take on a missing db succeeded; want error")
	}
}

func TestVerifyIntegrity_RejectsBrokenFile(t *testing.T) {
	p := filepath.Join(t.TempDir(), "broken.db")
	if err := os.WriteFile(p, bytes.Repeat([]byte("garbage!"), 1024), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := verifyIntegrity(context.Background(), p); err == nil {
		t.Fatal("verifyIntegrity accepted a broken file")
	}
}

func TestPrune_RemoveFailureDoesNotStop(t *testing.T) {
	if os.Geteuid() == 0 {
		t.Skip("root ignores directory permissions")
	}
	dir := t.TempDir()
	for _, n := range []string{"v1-20260101-000000.db", "v2-20260102-000000.db", "v3-20260103-000000.db", "v4-20260104-000000.db"} {
		if err := os.WriteFile(filepath.Join(dir, n), []byte("x"), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	if err := os.Chmod(dir, 0o500); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = os.Chmod(dir, 0o755) })
	removed := Prune(context.Background(), dir, 3)
	if len(removed) != 0 {
		t.Fatalf("removed = %v, want none (removal should fail and be logged)", removed)
	}
}

func TestList_FiltersAndOrders(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "tacpendium.db")
	dir := Dir(dbPath)
	if err := os.MkdirAll(filepath.Join(dir, "v5-20260105-000000.db"), 0o755); err != nil { // ディレクトリは無視
		t.Fatal(err)
	}
	for _, n := range []string{
		"v9-20261013-120000.db",
		"v10-20261014-120000.db",
		"v9-20261013-120000-2.db",
		"pre-restore-v10-20261015-000000.db",
		"notes.txt",
		"v9-2026.db",
	} {
		if err := os.WriteFile(filepath.Join(dir, n), []byte("x"), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	list, err := List(dbPath)
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	var got []string
	for _, s := range list {
		got = append(got, filepath.Base(s.Path))
	}
	want := []string{"v10-20261014-120000.db", "v9-20261013-120000-2.db", "v9-20261013-120000.db"}
	if strings.Join(got, ",") != strings.Join(want, ",") {
		t.Fatalf("List = %v, want %v", got, want)
	}
	if list[0].SchemaVersion != 10 || !list[0].TakenAt.Equal(time.Date(2026, 10, 14, 12, 0, 0, 0, time.UTC)) {
		t.Errorf("parsed %+v", list[0])
	}
}

func TestList_NoDirIsEmpty(t *testing.T) {
	list, err := List(filepath.Join(t.TempDir(), "tacpendium.db"))
	if err != nil || len(list) != 0 {
		t.Fatalf("List = %v, %v; want empty, nil", list, err)
	}
}

func TestLatestAtMost(t *testing.T) {
	list := []Info{ // 新しい順
		{Path: "c", SchemaVersion: 11},
		{Path: "b", SchemaVersion: 9},
		{Path: "a", SchemaVersion: 8},
	}
	if s, ok := LatestAtMost(list, 10); !ok || s.Path != "b" {
		t.Errorf("max 10: got %v %v, want b", s, ok)
	}
	if s, ok := LatestAtMost(list, 8); !ok || s.Path != "a" {
		t.Errorf("max 8: got %v %v, want a", s, ok)
	}
	if _, ok := LatestAtMost(list, 7); ok {
		t.Errorf("max 7: want none")
	}
}

// writeFiles は dbPath と -wal / -shm を指定の中身で作る。
func writeFiles(t *testing.T, dbPath string, main, wal, shm string) {
	t.Helper()
	for suffix, body := range map[string]string{"": main, "-wal": wal, "-shm": shm} {
		if err := os.WriteFile(dbPath+suffix, []byte(body), 0o644); err != nil {
			t.Fatal(err)
		}
	}
}

func readFile(t *testing.T, p string) string {
	t.Helper()
	b, err := os.ReadFile(p)
	if err != nil {
		t.Fatalf("read %s: %v", p, err)
	}
	return string(b)
}

func TestRestore_KeepsPreviousDBWithWALAndReplaces(t *testing.T) {
	stepClock(t, time.Date(2026, 10, 20, 9, 0, 0, 0, time.UTC))
	dbPath := filepath.Join(t.TempDir(), "tacpendium.db")
	writeFiles(t, dbPath, "current-main", "current-wal", "current-shm")
	dir := Dir(dbPath)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	snapPath := filepath.Join(dir, "v9-20261013-120000.db")
	if err := os.WriteFile(snapPath, []byte("snapshot-body"), 0o644); err != nil {
		t.Fatal(err)
	}
	snap, _ := parseAutoName(snapPath)

	pre, err := Restore(context.Background(), dbPath, snap, 10)
	if err != nil {
		t.Fatalf("Restore: %v", err)
	}
	if filepath.Base(pre) != "pre-restore-v10-20261020-090000.db" {
		t.Errorf("pre-restore name = %s", filepath.Base(pre))
	}
	if got := readFile(t, dbPath); got != "snapshot-body" {
		t.Errorf("db = %q, want snapshot body", got)
	}
	for suffix, want := range map[string]string{"": "current-main", "-wal": "current-wal", "-shm": "current-shm"} {
		if got := readFile(t, pre+suffix); got != want {
			t.Errorf("pre-restore%s = %q, want %q", suffix, got, want)
		}
		if suffix != "" {
			if _, err := os.Stat(dbPath + suffix); !os.IsNotExist(err) {
				t.Errorf("stale %s left next to the restored db (err=%v)", suffix, err)
			}
		}
	}
	// ★スナップショット自体は残る(複製して置く)。
	if got := readFile(t, snapPath); got != "snapshot-body" {
		t.Errorf("snapshot changed: %q", got)
	}
	// ★pre-restore は世代に数えない。
	list, _ := List(dbPath)
	if len(list) != 1 {
		t.Errorf("List = %+v, want only the auto snapshot", list)
	}
}

func TestRestore_RollsBackWhenCopyFails(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "tacpendium.db")
	writeFiles(t, dbPath, "current-main", "current-wal", "current-shm")
	dir := Dir(dbPath)
	// スナップショットの位置にディレクトリを置く ⇒ Stat は通るが複製(読み取り)が失敗する。
	snapPath := filepath.Join(dir, "v9-20261013-120000.db")
	if err := os.MkdirAll(snapPath, 0o755); err != nil {
		t.Fatal(err)
	}
	snap, _ := parseAutoName(snapPath)

	if _, err := Restore(context.Background(), dbPath, snap, 10); err == nil {
		t.Fatal("Restore succeeded; want error")
	}
	for suffix, want := range map[string]string{"": "current-main", "-wal": "current-wal", "-shm": "current-shm"} {
		if got := readFile(t, dbPath+suffix); got != want {
			t.Errorf("after rollback %s = %q, want %q", suffix, got, want)
		}
	}
	entries, _ := os.ReadDir(dir)
	for _, e := range entries {
		if strings.HasPrefix(e.Name(), preRestorePrefix) {
			t.Errorf("pre-restore file left after rollback: %s", e.Name())
		}
	}
	siblings, _ := os.ReadDir(filepath.Dir(dbPath))
	for _, e := range siblings {
		if strings.HasPrefix(e.Name(), ".restore-") {
			t.Errorf("temporary file left: %s", e.Name())
		}
	}
}

func TestRestore_WithoutWALFiles(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "tacpendium.db")
	if err := os.WriteFile(dbPath, []byte("current"), 0o644); err != nil {
		t.Fatal(err)
	}
	dir := Dir(dbPath)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	snapPath := filepath.Join(dir, "v8-20261013-120000.db")
	if err := os.WriteFile(snapPath, []byte("snap"), 0o644); err != nil {
		t.Fatal(err)
	}
	snap, _ := parseAutoName(snapPath)
	pre, err := Restore(context.Background(), dbPath, snap, 9)
	if err != nil {
		t.Fatalf("Restore: %v", err)
	}
	if readFile(t, pre) != "current" || readFile(t, dbPath) != "snap" {
		t.Fatal("unexpected contents after restore")
	}
}

// ★退避名は -wal / -shm まで空いているものを選ぶ(孤立した -wal を上書きしない＝レビュー低-6)。
func TestUniquePath_SkipsNamesWithOrphanSidecars(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "pre-restore-v10-20261020-090000.db-wal"), []byte("orphan"), 0o644); err != nil {
		t.Fatal(err)
	}
	p, err := uniquePath(dir, "pre-restore-v10-20261020-090000", "-wal", "-shm")
	if err != nil {
		t.Fatalf("uniquePath: %v", err)
	}
	if filepath.Base(p) != "pre-restore-v10-20261020-090000-2.db" {
		t.Fatalf("got %s, want the -2 name", filepath.Base(p))
	}
}

// ★DB の場所が空なのに退避が在る＝戻す処理が途中で止まった跡(レビュー中-1)。
func TestHasPreRestore(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "tacpendium.db")
	if HasPreRestore(dbPath) {
		t.Fatal("no snapshot dir: want false")
	}
	dir := Dir(dbPath)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "v9-20261013-120000.db"), []byte("x"), 0o644); err != nil {
		t.Fatal(err)
	}
	if HasPreRestore(dbPath) {
		t.Fatal("only auto snapshots: want false")
	}
	if err := os.WriteFile(filepath.Join(dir, "pre-restore-v10-20261020-090000.db"), []byte("x"), 0o644); err != nil {
		t.Fatal(err)
	}
	if !HasPreRestore(dbPath) {
		t.Fatal("pre-restore present: want true")
	}
}
