package backup

import (
	"context"
	"database/sql"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"

	dbinfra "github.com/plexiblinp/tacpendium/internal/infra/db"
	"github.com/plexiblinp/tacpendium/internal/infra/migration"
	"github.com/plexiblinp/tacpendium/internal/infra/snapshot"

	_ "modernc.org/sqlite"
)

const testMax = 9

// liveDB は WAL の小さな DB を作り、rows 行を入れて返す(接続は開いたまま＝稼働中のプールの代わり)。
func liveDB(t *testing.T, rows int) (string, *sql.DB) {
	t.Helper()
	p := filepath.Join(t.TempDir(), "tacpendium.db")
	db, err := sql.Open("sqlite", "file:"+p+"?_pragma=journal_mode(WAL)")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	if _, err := db.Exec(`CREATE TABLE combos (id INTEGER PRIMARY KEY, memo TEXT)`); err != nil {
		t.Fatal(err)
	}
	for i := 0; i < rows; i++ {
		if _, err := db.Exec(`INSERT INTO combos (memo) VALUES ('x')`); err != nil {
			t.Fatal(err)
		}
	}
	return p, db
}

func count(t *testing.T, p string) int {
	t.Helper()
	db, err := sql.Open("sqlite", p)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = db.Close() }()
	var n int
	if err := db.QueryRow(`SELECT count(*) FROM combos`).Scan(&n); err != nil {
		t.Fatal(err)
	}
	return n
}

func fixedInspect(db uint) func(context.Context, string) (migration.State, error) {
	return func(context.Context, string) (migration.State, error) {
		return migration.State{Kind: migration.StateUpToDate, DBVersion: db, SourceMax: testMax}, nil
	}
}

func realDeps(dbPath string, restart func(string) error) Deps {
	return Deps{
		DBPath:         dbPath,
		Inspect:        fixedInspect(testMax),
		TakeManual:     snapshot.TakeManual,
		ListAll:        snapshot.ListAll,
		Find:           snapshot.Find,
		Verify:         snapshot.Verify,
		RequestRestart: restart,
		BootID:         "boot-1",
	}
}

func writeFile(t *testing.T, p, body string) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(p, []byte(body), 0o644); err != nil {
		t.Fatal(err)
	}
}

// ★稼働中(接続を開いたまま)に手動バックアップを取れ、一覧に「選べる手動」として出る。
func TestService_CreateThenListShowsManual(t *testing.T) {
	dbPath, _ := liveDB(t, 7)
	svc := NewService(realDeps(dbPath, func(string) error { return nil }))
	created, err := svc.Create(context.Background())
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	info := created.Info
	if !created.Created || info.Kind != snapshot.KindManual || info.SchemaVersion != testMax || count(t, info.Path) != 7 {
		t.Fatalf("info = %+v", info)
	}
	res, err := svc.List(context.Background())
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	if len(res.Entries) != 1 || !res.Entries[0].Restorable || res.BootID != "boot-1" || res.Folder != snapshot.Dir(dbPath) {
		t.Fatalf("list = %+v", res)
	}
}

// ★VAL-B02 —— 新しい版は選べない。★版 0(版の記録が無い DB から取ったもの)も選べない。
func TestService_ListMarksNotRestorable(t *testing.T) {
	dbPath, _ := liveDB(t, 1)
	dir := snapshot.Dir(dbPath)
	writeFile(t, filepath.Join(dir, "v10-20261013-120000.db"), "x")
	writeFile(t, filepath.Join(dir, "set-aside-v0-20261013-110000.db"), "x")
	writeFile(t, filepath.Join(dir, "pre-restore-v9-20261013-100000.db"), "x")
	writeFile(t, filepath.Join(dir, "notes.txt"), "not listed")
	res, err := NewService(realDeps(dbPath, nil)).List(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	got := map[string]Reason{}
	for _, e := range res.Entries {
		got[filepath.Base(e.Info.Path)] = e.Reason
		if e.Restorable != (e.Reason == ReasonNone) {
			t.Errorf("%+v: restorable disagrees with reason", e)
		}
	}
	want := map[string]Reason{
		"v10-20261013-120000.db":            ReasonNewerVersion,
		"set-aside-v0-20261013-110000.db":   ReasonNoVersion,
		"pre-restore-v9-20261013-100000.db": ReasonNone,
	}
	if len(got) != len(want) {
		t.Fatalf("entries = %v", got)
	}
	for k, v := range want {
		if got[k] != v {
			t.Errorf("%s: reason %q, want %q", k, got[k], v)
		}
	}
}

// ★取れなかったら原因付きの *snapshot.Error を返す(画面は原因ごとの手順を出す)。
func TestService_CreateFailureCarriesCause(t *testing.T) {
	dbPath, _ := liveDB(t, 1)
	// snapshots をファイルにして置き場を作れなくする。
	writeFile(t, snapshot.Dir(dbPath), "blocker")
	_, err := NewService(realDeps(dbPath, nil)).Create(context.Background())
	var se *snapshot.Error
	if !errors.As(err, &se) {
		t.Fatalf("err = %v, want *snapshot.Error", err)
	}
}

// ★リストアの要求の検査 —— 無い／選べない／開けない(VAL-B01)は再起動しない。通れば 1 回だけ要求する。
func TestService_RequestRestoreValidates(t *testing.T) {
	dbPath, _ := liveDB(t, 3)
	var requested []string
	svc := NewService(realDeps(dbPath, func(n string) error { requested = append(requested, n); return nil }))
	dir := snapshot.Dir(dbPath)
	writeFile(t, filepath.Join(dir, "v10-20261013-120000.db"), "x")
	writeFile(t, filepath.Join(dir, "manual-v9-20261013-120000.db"), "this is not a database file, only text!!")
	ctx := context.Background()

	if _, err := svc.RequestRestore(ctx, "manual-v9-20991231-000000.db"); !errors.Is(err, ErrNotFound) {
		t.Errorf("missing: %v", err)
	}
	if _, err := svc.RequestRestore(ctx, "../tacpendium.db"); !errors.Is(err, ErrNotFound) {
		t.Errorf("path: %v", err)
	}
	var nr *NotRestorableError
	if _, err := svc.RequestRestore(ctx, "v10-20261013-120000.db"); !errors.As(err, &nr) || nr.Reason != ReasonNewerVersion {
		t.Errorf("newer: %v", err)
	}
	if _, err := svc.RequestRestore(ctx, "manual-v9-20261013-120000.db"); !errors.Is(err, ErrUnreadable) {
		t.Errorf("unreadable: %v", err)
	}
	if len(requested) != 0 {
		t.Fatalf("restart requested for an invalid target: %v", requested)
	}

	good, err := svc.Create(ctx)
	if err != nil {
		t.Fatal(err)
	}
	name := filepath.Base(good.Info.Path)
	if _, err := svc.RequestRestore(ctx, name); err != nil {
		t.Fatalf("valid: %v", err)
	}
	if _, err := svc.RequestRestore(ctx, name); !errors.Is(err, ErrRestartPending) {
		t.Errorf("second: %v", err)
	}
	if _, err := svc.Create(ctx); !errors.Is(err, ErrRestartPending) {
		t.Errorf("create after restart request: %v", err)
	}
	if len(requested) != 1 || requested[0] != name {
		t.Fatalf("requested = %v", requested)
	}
}

func applyDeps() ApplyDeps {
	return ApplyDeps{Inspect: fixedInspect(testMax), Find: snapshot.Find, Verify: snapshot.Verify, Restore: snapshot.Restore}
}

// ★★再起動の周回で戻す —— 選んだものに差し替わり、戻す前の DB が pre-restore-* として残る(VAL-B03)。
func TestApplyRestore_ReplacesAndKeepsPreviousDB(t *testing.T) {
	dbPath, db := liveDB(t, 5)
	backup, err := snapshot.TakeManual(context.Background(), dbPath, testMax)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`INSERT INTO combos (memo) VALUES ('after backup')`); err != nil {
		t.Fatal(err)
	}
	_ = db.Close() // 前の周回がプールを閉じた状態
	out := ApplyRestore(context.Background(), dbPath, filepath.Base(backup.Path), applyDeps())
	if !out.Succeeded || out.Failure != FailureNone {
		t.Fatalf("outcome = %+v", out)
	}
	if got := count(t, dbPath); got != 5 {
		t.Fatalf("rows after restore = %d, want 5", got)
	}
	pre := filepath.Join(snapshot.Dir(dbPath), out.PreRestoreName)
	if !strings.HasPrefix(out.PreRestoreName, "pre-restore-v9-") || count(t, pre) != 6 {
		t.Fatalf("previous db not kept: %s", out.PreRestoreName)
	}
	// バックアップ自体は残る。
	if count(t, backup.Path) != 5 {
		t.Fatal("backup changed")
	}
}

// ★開けないファイル・無いファイル・選べないものへは差し替えない(DB は元のまま)。
func TestApplyRestore_DoesNotReplaceOnInvalidTarget(t *testing.T) {
	dbPath, db := liveDB(t, 4)
	_ = db.Close()
	dir := snapshot.Dir(dbPath)
	writeFile(t, filepath.Join(dir, "manual-v9-20261013-120000.db"), "garbage, not sqlite, garbage, not sqlite")
	writeFile(t, filepath.Join(dir, "v10-20261013-120000.db"), "x")
	for name, want := range map[string]FailureKind{
		"manual-v9-20261013-120000.db": FailureUnreadable,
		"v10-20261013-120000.db":       FailureNotRestorable,
		"manual-v9-20991231-000000.db": FailureNotFound,
	} {
		out := ApplyRestore(context.Background(), dbPath, name, applyDeps())
		if out.Succeeded || out.Failure != want {
			t.Errorf("%s: outcome %+v, want failure %s", name, out, want)
		}
	}
	if got := count(t, dbPath); got != 4 {
		t.Fatalf("db changed: %d rows", got)
	}
	for _, n := range func() []string {
		es, _ := os.ReadDir(dir)
		var ns []string
		for _, e := range es {
			ns = append(ns, e.Name())
		}
		return ns
	}() {
		if strings.HasPrefix(n, "pre-restore-") {
			t.Fatalf("pre-restore created without a restore: %s", n)
		}
	}
}

// ★差し替えに失敗したら原因付きで報告し、DB は元のまま。
func TestApplyRestore_RestoreFailureIsReported(t *testing.T) {
	dbPath, db := liveDB(t, 2)
	backup, err := snapshot.TakeManual(context.Background(), dbPath, testMax)
	if err != nil {
		t.Fatal(err)
	}
	_ = db.Close()
	d := applyDeps()
	d.Restore = func(context.Context, string, snapshot.Info, uint) (string, error) {
		return "", &snapshot.Error{Op: "move current db aside", Cause: snapshot.CauseInUse, Err: errors.New("injected")}
	}
	out := ApplyRestore(context.Background(), dbPath, filepath.Base(backup.Path), d)
	if out.Succeeded || out.Failure != FailureRestore || out.Cause != snapshot.CauseInUse {
		t.Fatalf("outcome = %+v", out)
	}
}

// ★元へ戻すことにも失敗したら、「元のまま」と区別して報告する(レビュー高-2)。
func TestApplyRestore_RollbackFailureIsDistinguished(t *testing.T) {
	dbPath, db := liveDB(t, 2)
	backup, err := snapshot.TakeManual(context.Background(), dbPath, testMax)
	if err != nil {
		t.Fatal(err)
	}
	_ = db.Close()
	d := applyDeps()
	d.Restore = func(context.Context, string, snapshot.Info, uint) (string, error) {
		return "", &snapshot.Error{Op: "put snapshot in place", Cause: snapshot.CauseOther,
			Err: errors.Join(errors.New("injected"), snapshot.ErrRollbackFailed)}
	}
	out := ApplyRestore(context.Background(), dbPath, filepath.Base(backup.Path), d)
	if out.Succeeded || out.Failure != FailureRollbackFailed {
		t.Fatalf("outcome = %+v, want FailureRollbackFailed", out)
	}
}

// ===========================================================================
// M42-06 / CHANGE-250: 手動バックアップの連打で、手動の世代が同じ内容の複製で押し出されない
// ===========================================================================

// liveDBWithWatcher は稼働中の DB(アプリ標準の接続)と、その上の ChangeWatcher を返す。
func liveDBWithWatcher(t *testing.T, rows int) (string, *sql.DB, *dbinfra.ChangeWatcher) {
	t.Helper()
	p := filepath.Join(t.TempDir(), "tacpendium.db")
	db, err := dbinfra.Open(p)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	if _, err := db.Exec(`CREATE TABLE combos (id INTEGER PRIMARY KEY, memo TEXT)`); err != nil {
		t.Fatal(err)
	}
	for i := 0; i < rows; i++ {
		if _, err := db.Exec(`INSERT INTO combos (memo) VALUES ('x')`); err != nil {
			t.Fatal(err)
		}
	}
	w, err := dbinfra.NewChangeWatcher(context.Background(), db)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = w.Close() })
	return p, db, w
}

func manualCount(t *testing.T, dbPath string) int {
	t.Helper()
	all, err := snapshot.ListAll(dbPath)
	if err != nil {
		t.Fatal(err)
	}
	n := 0
	for _, i := range all {
		if i.Kind == snapshot.KindManual {
			n++
		}
	}
	return n
}

// ★実 DB ・実 VACUUM INTO で: 変更が無ければ 2 回目以降は取らず、直前のものを返す。
// ★手動の世代(5)を超えて押しても、最初の 1 本が押し出されない。
// ★書き込みの後は今までどおり取る。
func TestService_CreateSkipsWhenUnchanged(t *testing.T) {
	ctx := context.Background()
	dbPath, db, w := liveDBWithWatcher(t, 3)
	d := realDeps(dbPath, nil)
	d.ChangeToken = w.Token
	svc := NewService(d)

	first, err := svc.Create(ctx)
	if err != nil || !first.Created {
		t.Fatalf("first: %+v %v", first, err)
	}
	for i := 0; i < snapshot.ManualGenerations+2; i++ {
		again, err := svc.Create(ctx)
		if err != nil {
			t.Fatal(err)
		}
		if again.Created || again.Info.Path != first.Info.Path {
			t.Fatalf("press %d: %+v, want not created and the first backup", i+2, again)
		}
	}
	if n := manualCount(t, dbPath); n != 1 {
		t.Fatalf("manual backups = %d, want 1", n)
	}

	if _, err := db.Exec(`INSERT INTO combos (memo) VALUES ('changed')`); err != nil {
		t.Fatal(err)
	}
	second, err := svc.Create(ctx)
	if err != nil || !second.Created || second.Info.Path == first.Info.Path {
		t.Fatalf("after write: %+v %v, want a new backup", second, err)
	}
	if count(t, second.Info.Path) != 4 {
		t.Fatalf("new backup rows = %d, want 4", count(t, second.Info.Path))
	}
	if n := manualCount(t, dbPath); n != 2 {
		t.Fatalf("manual backups = %d, want 2", n)
	}
}

// ★前回の手動バックアップのファイルが消えていたら(手で消した等)、変更が無くても取る。
func TestService_CreateTakesWhenPreviousFileIsGone(t *testing.T) {
	ctx := context.Background()
	dbPath, _, w := liveDBWithWatcher(t, 1)
	d := realDeps(dbPath, nil)
	d.ChangeToken = w.Token
	svc := NewService(d)

	first, err := svc.Create(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.Remove(first.Info.Path); err != nil {
		t.Fatal(err)
	}
	again, err := svc.Create(ctx)
	if err != nil || !again.Created {
		t.Fatalf("after removal: %+v %v, want created", again, err)
	}
}

// ★変化を知る手段が無い ・読めないときは比べずに取る(M42-03 までの挙動＝安全側)。
func TestService_CreateTakesWhenTokenUnavailable(t *testing.T) {
	ctx := context.Background()
	for name, tok := range map[string]func(context.Context) (int64, error){
		"nil":   nil,
		"error": func(context.Context) (int64, error) { return 0, errors.New("boom") },
	} {
		dbPath, _ := liveDB(t, 1)
		d := realDeps(dbPath, nil)
		d.ChangeToken = tok
		svc := NewService(d)
		for i := 0; i < 2; i++ {
			res, err := svc.Create(ctx)
			if err != nil || !res.Created {
				t.Fatalf("%s press %d: %+v %v, want created", name, i+1, res, err)
			}
		}
		if n := manualCount(t, dbPath); n != 2 {
			t.Fatalf("%s: manual backups = %d, want 2", name, n)
		}
	}
}

// ★取れなかった後は覚えない(次に押したら取りに行く)。
func TestService_CreateFailureDoesNotRemember(t *testing.T) {
	ctx := context.Background()
	calls := 0
	d := Deps{
		DBPath:  "/nonexistent/tacpendium.db",
		Inspect: fixedInspect(testMax),
		TakeManual: func(context.Context, string, uint) (snapshot.Info, error) {
			calls++
			if calls == 1 {
				return snapshot.Info{}, &snapshot.Error{Op: "x", Cause: snapshot.CauseDiskFull, Err: errors.New("full")}
			}
			return snapshot.Info{Path: "/nonexistent/snapshots/manual-v9-20261013-120000.db", Kind: snapshot.KindManual}, nil
		},
		Find:        func(string, string) (snapshot.Info, bool) { return snapshot.Info{}, true },
		ChangeToken: func(context.Context) (int64, error) { return 7, nil },
	}
	svc := NewService(d)
	if _, err := svc.Create(ctx); err == nil {
		t.Fatal("first: want error")
	}
	res, err := svc.Create(ctx)
	if err != nil || !res.Created || calls != 2 {
		t.Fatalf("second: %+v %v calls=%d, want taken", res, err, calls)
	}
}
