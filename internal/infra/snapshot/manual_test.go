package snapshot

import (
	"context"
	"os"
	"path/filepath"
	"testing"
	"time"
)

// ★手動バックアップは manual-v<版>-<日時>.db で作られ、整合性検査を通る(M42-03 §4.1)。
func TestTakeManual_CreatesManualNamedBackup(t *testing.T) {
	stepClock(t, time.Date(2026, 10, 13, 12, 30, 0, 0, time.UTC))
	dbPath, _ := newSourceDB(t, 20)

	info, err := TakeManual(context.Background(), dbPath, 9)
	if err != nil {
		t.Fatalf("TakeManual: %v", err)
	}
	if filepath.Base(info.Path) != "manual-v9-20261013-123000.db" {
		t.Errorf("name = %s", filepath.Base(info.Path))
	}
	if info.Kind != KindManual || info.SchemaVersion != 9 || info.Size <= 0 {
		t.Errorf("info = %+v", info)
	}
	if got := countRows(t, info.Path); got != 20 {
		t.Errorf("rows = %d, want 20", got)
	}
	// ★手動は自動の一覧(起動時の候補)には出ない。
	if list, _ := List(dbPath); len(list) != 0 {
		t.Errorf("List (auto) = %+v, want empty", list)
	}
}

// ★★自動と手動は互いの世代を消さない。手動は ManualGenerations、自動は Generations を保つ。
// ★戻す前・脇へ移したものはどちらの整理でも消えない。
func TestTakeManual_GenerationsAreIndependentOfAuto(t *testing.T) {
	stepClock(t, time.Date(2026, 10, 13, 12, 0, 0, 0, time.UTC))
	dbPath, _ := newSourceDB(t, 3)
	dir := Dir(dbPath)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	keep := []string{
		filepath.Join(dir, "pre-restore-v9-20200101-000000.db"),
		filepath.Join(dir, "set-aside-v0-20200101-000000.db"),
	}
	for _, p := range keep {
		if err := os.WriteFile(p, []byte("keep"), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	var manuals []Info
	for i := 0; i < Generations+2; i++ {
		if _, err := Take(context.Background(), dbPath, 9); err != nil {
			t.Fatalf("Take: %v", err)
		}
	}
	for i := 0; i < ManualGenerations+2; i++ {
		m, err := TakeManual(context.Background(), dbPath, 9)
		if err != nil {
			t.Fatalf("TakeManual: %v", err)
		}
		manuals = append(manuals, m)
	}
	// 手動を取った後にもう 1 回自動を取る ⇒ 自動の整理が手動を消さないこと。
	if _, err := Take(context.Background(), dbPath, 9); err != nil {
		t.Fatal(err)
	}
	all, err := ListAll(dbPath)
	if err != nil {
		t.Fatalf("ListAll: %v", err)
	}
	count := map[Kind]int{}
	for _, info := range all {
		count[info.Kind]++
	}
	if count[KindAuto] != Generations || count[KindManual] != ManualGenerations ||
		count[KindPreRestore] != 1 || count[KindSetAside] != 1 {
		t.Fatalf("counts = %v, want auto %d / manual %d / preRestore 1 / setAside 1", count, Generations, ManualGenerations)
	}
	for _, m := range manuals[len(manuals)-ManualGenerations:] {
		if _, err := os.Stat(m.Path); err != nil {
			t.Errorf("recent manual backup removed: %s", m.Path)
		}
	}
	for _, m := range manuals[:2] {
		if _, err := os.Stat(m.Path); !os.IsNotExist(err) {
			t.Errorf("old manual backup kept: %s", m.Path)
		}
	}
	for _, p := range keep {
		if _, err := os.Stat(p); err != nil {
			t.Errorf("%s was removed", p)
		}
	}
	// 新しい順(最後に取った自動が先頭)。
	if all[0].Kind != KindAuto {
		t.Errorf("all[0] = %+v, want the latest auto", all[0])
	}
}

func TestParseName_Kinds(t *testing.T) {
	cases := map[string]Kind{
		"v9-20261013-120000.db":              KindAuto,
		"manual-v9-20261013-120000-2.db":     KindManual,
		"pre-restore-v10-20261013-120000.db": KindPreRestore,
		"set-aside-v0-20261013-120000.db":    KindSetAside,
	}
	for name, want := range cases {
		info, ok := parseName(filepath.Join("/x", name))
		if !ok || info.Kind != want {
			t.Errorf("%s: ok=%v kind=%v, want %v", name, ok, info.Kind, want)
		}
	}
	for _, bad := range []string{"manual-9-20261013-120000.db", "x-v9-20261013-120000.db", ".restore-1.db", "v9-20261013-120000.db-wal"} {
		if _, ok := parseName(bad); ok {
			t.Errorf("%s: parsed, want rejected", bad)
		}
	}
}

// ★Find はファイル名だけを受ける(VAL-B01＝任意のパスを指す経路を作らない)。
func TestFind_OnlyNamesInSnapshotDir(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "tacpendium.db")
	dir := Dir(dbPath)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	name := "manual-v9-20261013-120000.db"
	if err := os.WriteFile(filepath.Join(dir, name), []byte("x"), 0o644); err != nil {
		t.Fatal(err)
	}
	if info, ok := Find(dbPath, name); !ok || info.Kind != KindManual || info.Size != 1 {
		t.Fatalf("Find(%s) = %+v, %v", name, info, ok)
	}
	for _, bad := range []string{"", "../" + name, "snapshots/" + name, `..\` + name, "missing-v9-20261013-120000.db", "v9-20991231-000000.db"} {
		if _, ok := Find(dbPath, bad); ok {
			t.Errorf("Find(%q) accepted", bad)
		}
	}
}

// ★戻す元が -wal を伴うとき(pre-restore- を選んだとき)も、WAL にしか無い行を落とさない。
func TestRestore_FromSourceWithWALKeepsWALOnlyRows(t *testing.T) {
	stepClock(t, time.Date(2026, 10, 20, 9, 0, 0, 0, time.UTC))
	// 戻す元：WAL にしか無い行を持つ DB を、接続を開いたまま 3 つ組で snapshots/ へ写す。
	srcPath, _ := newSourceDB(t, 30)
	dbPath := filepath.Join(t.TempDir(), "tacpendium.db")
	if err := os.WriteFile(dbPath, []byte("current"), 0o644); err != nil {
		t.Fatal(err)
	}
	dir := Dir(dbPath)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(srcPath + "-wal"); err != nil {
		t.Fatalf("precondition: source has no -wal: %v", err)
	}
	pre := filepath.Join(dir, "pre-restore-v9-20261013-120000.db")
	for _, suf := range []string{"", "-wal", "-shm"} {
		b, err := os.ReadFile(srcPath + suf)
		if err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(pre+suf, b, 0o644); err != nil {
			t.Fatal(err)
		}
	}
	snap, ok := Find(dbPath, filepath.Base(pre))
	if !ok {
		t.Fatal("Find failed")
	}
	if err := Verify(context.Background(), snap.Path); err != nil {
		t.Fatalf("Verify: %v", err)
	}
	if _, err := Restore(context.Background(), dbPath, snap, 9); err != nil {
		t.Fatalf("Restore: %v", err)
	}
	if got := countRows(t, dbPath); got != 30 {
		t.Fatalf("rows after restore = %d, want 30 (WAL-only rows lost)", got)
	}
}

// ★Verify は SQLite として開けないファイルを拒む(VAL-B01)。
func TestVerify_RejectsNonSQLite(t *testing.T) {
	p := filepath.Join(t.TempDir(), "manual-v9-20261013-120000.db")
	if err := os.WriteFile(p, []byte("not a database at all, just text"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := Verify(context.Background(), p); err == nil {
		t.Fatal("Verify accepted a non-SQLite file")
	}
}

// ★SetAside は 3 つ組を rename だけで脇へ移す(中身を書き換えない)。自動では消えない。
func TestSetAside_MovesTrioWithoutRewriting(t *testing.T) {
	stepClock(t, time.Date(2026, 10, 20, 9, 0, 0, 0, time.UTC))
	dbPath := filepath.Join(t.TempDir(), "tacpendium.db")
	writeFiles(t, dbPath, "main", "wal", "shm")
	dst, err := SetAside(context.Background(), dbPath, 0)
	if err != nil {
		t.Fatalf("SetAside: %v", err)
	}
	if filepath.Base(dst) != "set-aside-v0-20261020-090000.db" {
		t.Errorf("name = %s", filepath.Base(dst))
	}
	for suf, want := range map[string]string{"": "main", "-wal": "wal", "-shm": "shm"} {
		if got := readFile(t, dst+suf); got != want {
			t.Errorf("%s = %q, want %q", suf, got, want)
		}
		if _, err := os.Stat(dbPath + suf); !os.IsNotExist(err) {
			t.Errorf("%s still at the db location", suf)
		}
	}
	// ★脇へ移したものは「戻す処理が途中で止まった跡」には数えない(空の DB で起動できる)。
	if HasPreRestore(dbPath) {
		t.Error("HasPreRestore = true after SetAside")
	}
}
