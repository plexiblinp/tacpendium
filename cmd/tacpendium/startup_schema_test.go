package main

import (
	"context"
	"database/sql"
	"errors"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"

	"github.com/golang-migrate/migrate/v4"
	sqlitemig "github.com/golang-migrate/migrate/v4/database/sqlite"
	"github.com/golang-migrate/migrate/v4/source/iofs"

	tacpendium "github.com/plexiblinp/tacpendium"
	"github.com/plexiblinp/tacpendium/internal/infra/migration"
	"github.com/plexiblinp/tacpendium/internal/infra/snapshot"
)

// schemaRecorder は本番の部品を包み、呼ばれた順と回数を記録する。
type schemaRecorder struct {
	calls        []string
	confirmCalls int
	restoreCalls int
}

// recordingDeps は本番の部品(実 DB・実マイグレ・実スナップショット)に記録を被せる。
// answer は確認への返事、canConfirm は問える環境か。
func recordingDeps(rec *schemaRecorder, answer, canConfirm bool) schemaDeps {
	base := defaultSchemaDeps()
	d := base
	d.take = func(ctx context.Context, dbPath string, v uint) (snapshot.Info, error) {
		rec.calls = append(rec.calls, "take")
		return base.take(ctx, dbPath, v)
	}
	d.migrate = func(ctx context.Context, dbPath string) error {
		rec.calls = append(rec.calls, "migrate")
		return base.migrate(ctx, dbPath)
	}
	d.restore = func(ctx context.Context, dbPath string, s snapshot.Info, cur uint) (string, error) {
		rec.calls = append(rec.calls, "restore")
		rec.restoreCalls++
		return base.restore(ctx, dbPath, s, cur)
	}
	d.setAside = func(ctx context.Context, dbPath string, v uint) (string, error) {
		rec.calls = append(rec.calls, "setAside")
		return base.setAside(ctx, dbPath, v)
	}
	d.confirm = func(title, text string) bool {
		rec.confirmCalls++
		return answer
	}
	d.canConfirm = canConfirm
	return d
}

func binaryMax(t *testing.T) uint {
	t.Helper()
	st, err := migration.Inspect(context.Background(), filepath.Join(t.TempDir(), "none.db"), tacpendium.MigrationsFS)
	if err != nil {
		t.Fatalf("Inspect: %v", err)
	}
	return st.SourceMax
}

// dbAtVersion は tempdir に DB を作り、版 v まで当てて返す。
func dbAtVersion(t *testing.T, v uint) string {
	t.Helper()
	p := filepath.Join(t.TempDir(), "tacpendium.db")
	src, err := iofs.New(tacpendium.MigrationsFS, "migrations")
	if err != nil {
		t.Fatalf("iofs.New: %v", err)
	}
	db, err := sql.Open("sqlite", p)
	if err != nil {
		t.Fatalf("sql.Open: %v", err)
	}
	drv, err := sqlitemig.WithInstance(db, &sqlitemig.Config{})
	if err != nil {
		t.Fatalf("WithInstance: %v", err)
	}
	m, err := migrate.NewWithInstance("iofs", src, "sqlite", drv)
	if err != nil {
		t.Fatalf("NewWithInstance: %v", err)
	}
	defer func() { _, _ = m.Close() }()
	if err := m.Migrate(v); err != nil {
		t.Fatalf("Migrate(%d): %v", v, err)
	}
	return p
}

func versionRow(t *testing.T, p string) (uint, bool) {
	t.Helper()
	db, err := sql.Open("sqlite", p)
	if err != nil {
		t.Fatalf("sql.Open: %v", err)
	}
	defer func() { _ = db.Close() }()
	var v uint
	var dirty bool
	if err := db.QueryRow(`SELECT version, dirty FROM schema_migrations`).Scan(&v, &dirty); err != nil {
		t.Fatalf("select version: %v", err)
	}
	return v, dirty
}

func setVersion(t *testing.T, p string, v uint, dirty bool) {
	t.Helper()
	db, err := sql.Open("sqlite", p)
	if err != nil {
		t.Fatalf("sql.Open: %v", err)
	}
	defer func() { _ = db.Close() }()
	if _, err := db.Exec(`UPDATE schema_migrations SET version = ?, dirty = ?`, v, dirty); err != nil {
		t.Fatalf("update: %v", err)
	}
}

func preRestoreFiles(t *testing.T, dbPath string) []string {
	t.Helper()
	entries, _ := os.ReadDir(snapshot.Dir(dbPath))
	var out []string
	for _, e := range entries {
		if strings.HasPrefix(e.Name(), "pre-restore-") && strings.HasSuffix(e.Name(), ".db") {
			out = append(out, e.Name())
		}
	}
	return out
}

func mustGuidance(t *testing.T, err error) startupGuidance {
	t.Helper()
	var g startupGuidance
	if !errors.As(err, &g) {
		t.Fatalf("error is not startupGuidance: %T %v", err, err)
	}
	return g
}

// ★★最重要ゲート(チェックリスト §0.2 (1))——未適用ありでは、スナップショットを取ってから
// マイグレする。★この呼び出しを外すと本テストが赤くなる(破壊確認＝完了報告)。
func TestPrepareSchema_PendingTakesSnapshotBeforeMigrating(t *testing.T) {
	maxV := binaryMax(t)
	dbPath := dbAtVersion(t, maxV-1)
	rec := &schemaRecorder{}

	if err := prepareSchema(context.Background(), dbPath, recordingDeps(rec, false, true)); err != nil {
		t.Fatalf("prepareSchema: %v", err)
	}
	if strings.Join(rec.calls, ",") != "take,migrate" {
		t.Fatalf("calls = %v, want [take migrate]", rec.calls)
	}
	list, err := snapshot.List(dbPath)
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	if len(list) != 1 || list[0].SchemaVersion != maxV-1 {
		t.Fatalf("snapshots = %+v, want one at v%d", list, maxV-1)
	}
	if v, dirty := versionRow(t, list[0].Path); v != maxV-1 || dirty {
		t.Fatalf("snapshot content version = (%d, %v), want (%d, false)", v, dirty, maxV-1)
	}
	if v, dirty := versionRow(t, dbPath); v != maxV || dirty {
		t.Fatalf("db version after = (%d, %v), want (%d, false)", v, dirty, maxV)
	}
}

// ★スナップショットが取れなければマイグレしない(DB の版は変わらない)。
func TestPrepareSchema_SnapshotFailureDoesNotMigrate(t *testing.T) {
	maxV := binaryMax(t)
	dbPath := dbAtVersion(t, maxV-1)
	rec := &schemaRecorder{}
	d := recordingDeps(rec, false, true)
	for _, cause := range []snapshot.Cause{snapshot.CauseDiskFull, snapshot.CausePermission, snapshot.CauseInUse, snapshot.CauseOther} {
		d.take = func(context.Context, string, uint) (snapshot.Info, error) {
			rec.calls = append(rec.calls, "take")
			return snapshot.Info{}, &snapshot.Error{Op: "vacuum into", Cause: cause, Err: errors.New("injected")}
		}
		err := prepareSchema(context.Background(), dbPath, d)
		g := mustGuidance(t, err)
		if !strings.Contains(g.message, "データは変更していません") || !strings.Contains(g.message, "Your data has not been changed") {
			t.Errorf("%s: message lacks the 'data is safe' line:\n%s", cause, g.message)
		}
		if snapshot.CauseOf(err) != cause {
			t.Errorf("CauseOf = %s, want %s", snapshot.CauseOf(err), cause)
		}
	}
	for _, c := range rec.calls {
		if c == "migrate" {
			t.Fatalf("migrate was called after a failed snapshot: %v", rec.calls)
		}
	}
	if v, dirty := versionRow(t, dbPath); v != maxV-1 || dirty {
		t.Fatalf("db version = (%d, %v), want untouched (%d, false)", v, dirty, maxV-1)
	}
}

func TestPrepareSchema_FreshMigratesWithoutSnapshot(t *testing.T) {
	maxV := binaryMax(t)
	dbPath := filepath.Join(t.TempDir(), "tacpendium.db")
	rec := &schemaRecorder{}
	if err := prepareSchema(context.Background(), dbPath, recordingDeps(rec, false, true)); err != nil {
		t.Fatalf("prepareSchema: %v", err)
	}
	if strings.Join(rec.calls, ",") != "migrate" {
		t.Fatalf("calls = %v, want [migrate]", rec.calls)
	}
	if _, err := os.Stat(snapshot.Dir(dbPath)); !os.IsNotExist(err) {
		t.Fatalf("snapshot dir exists for a fresh db (err=%v)", err)
	}
	if v, _ := versionRow(t, dbPath); v != maxV {
		t.Fatalf("version = %d, want %d", v, maxV)
	}
}

// ★普段の起動(同じ)ではスナップショットもマイグレもしない(チェックリスト §7)。
func TestPrepareSchema_UpToDateDoesNothing(t *testing.T) {
	dbPath := dbAtVersion(t, binaryMax(t))
	rec := &schemaRecorder{}
	if err := prepareSchema(context.Background(), dbPath, recordingDeps(rec, false, true)); err != nil {
		t.Fatalf("prepareSchema: %v", err)
	}
	if len(rec.calls) != 0 {
		t.Fatalf("calls = %v, want none", rec.calls)
	}
	if _, err := os.Stat(snapshot.Dir(dbPath)); !os.IsNotExist(err) {
		t.Fatalf("snapshot dir exists on an up-to-date start (err=%v)", err)
	}
}

// newerDBWithSnapshot は「v(max-1) のスナップショットが在り、DB は v(max+1)」の状態を作る。
func newerDBWithSnapshot(t *testing.T, maxV uint) string {
	t.Helper()
	dbPath := dbAtVersion(t, maxV-1)
	if _, err := snapshot.Take(context.Background(), dbPath, maxV-1); err != nil {
		t.Fatalf("Take: %v", err)
	}
	if err := migration.Run(context.Background(), dbPath, tacpendium.MigrationsFS); err != nil {
		t.Fatalf("Run: %v", err)
	}
	setVersion(t, dbPath, maxV+1, false)
	return dbPath
}

func TestPrepareSchema_NewerYesRestoresThenMigrates(t *testing.T) {
	maxV := binaryMax(t)
	dbPath := newerDBWithSnapshot(t, maxV)
	rec := &schemaRecorder{}

	if err := prepareSchema(context.Background(), dbPath, recordingDeps(rec, true, true)); err != nil {
		t.Fatalf("prepareSchema: %v", err)
	}
	if rec.confirmCalls != 1 || rec.restoreCalls != 1 {
		t.Fatalf("confirm=%d restore=%d, want 1 and 1", rec.confirmCalls, rec.restoreCalls)
	}
	// 戻したスナップショットは v(max-1) ⇒ もう一度スナップショットを取ってからマイグレする。
	if strings.Join(rec.calls, ",") != "restore,take,migrate" {
		t.Fatalf("calls = %v, want [restore take migrate]", rec.calls)
	}
	if v, dirty := versionRow(t, dbPath); v != maxV || dirty {
		t.Fatalf("db version = (%d, %v), want (%d, false)", v, dirty, maxV)
	}
	pre := preRestoreFiles(t, dbPath)
	if len(pre) != 1 {
		t.Fatalf("pre-restore files = %v, want 1", pre)
	}
	if v, _ := versionRow(t, filepath.Join(snapshot.Dir(dbPath), pre[0])); v != maxV+1 {
		t.Fatalf("pre-restore version = %d, want %d (the db before the restore)", v, maxV+1)
	}
}

func TestPrepareSchema_NewerNoLeavesDBUntouched(t *testing.T) {
	maxV := binaryMax(t)
	dbPath := newerDBWithSnapshot(t, maxV)
	rec := &schemaRecorder{}

	g := mustGuidance(t, prepareSchema(context.Background(), dbPath, recordingDeps(rec, false, true)))
	if rec.confirmCalls != 1 || rec.restoreCalls != 0 {
		t.Fatalf("confirm=%d restore=%d, want 1 and 0", rec.confirmCalls, rec.restoreCalls)
	}
	if !strings.Contains(g.message, "新しい版の Tacpendium を使ってください") {
		t.Errorf("message:\n%s", g.message)
	}
	if v, _ := versionRow(t, dbPath); v != maxV+1 {
		t.Fatalf("db version = %d, want untouched %d", v, maxV+1)
	}
	if pre := preRestoreFiles(t, dbPath); len(pre) != 0 {
		t.Fatalf("pre-restore files = %v, want none", pre)
	}
}

// ★非 Windows(問えない環境)では Confirm を呼ばず、案内だけを出す(指示書 §4.4)。
func TestPrepareSchema_NewerWithoutDialogDoesNotAsk(t *testing.T) {
	maxV := binaryMax(t)
	dbPath := newerDBWithSnapshot(t, maxV)
	rec := &schemaRecorder{}

	g := mustGuidance(t, prepareSchema(context.Background(), dbPath, recordingDeps(rec, true, false)))
	if rec.confirmCalls != 0 || rec.restoreCalls != 0 {
		t.Fatalf("confirm=%d restore=%d, want 0 and 0", rec.confirmCalls, rec.restoreCalls)
	}
	if !strings.Contains(g.message, "確認の画面を出せない") || !strings.Contains(g.message, "新しい版の Tacpendium を使ってください") {
		t.Errorf("message:\n%s", g.message)
	}
	if v, _ := versionRow(t, dbPath); v != maxV+1 {
		t.Fatalf("db version = %d, want untouched %d", v, maxV+1)
	}
}

func TestPrepareSchema_NewerWithoutSnapshot(t *testing.T) {
	maxV := binaryMax(t)
	dbPath := dbAtVersion(t, maxV)
	setVersion(t, dbPath, maxV+1, false)
	rec := &schemaRecorder{}

	g := mustGuidance(t, prepareSchema(context.Background(), dbPath, recordingDeps(rec, true, true)))
	if rec.confirmCalls != 0 {
		t.Fatalf("confirm called %d times without a candidate", rec.confirmCalls)
	}
	if !strings.Contains(g.message, "新しい版の Tacpendium を使ってください") {
		t.Errorf("message:\n%s", g.message)
	}
	// ★生のエラー("no migration found for version …")は本文ではなく「詳細」にだけ出る。
	if strings.Contains(g.message, "no migration found") {
		t.Errorf("raw error leaked into the message:\n%s", g.message)
	}
}

// ★dirty では、dirty の版より前のスナップショットにだけ戻す(同じ版のものは選ばない)。
func TestPrepareSchema_DirtyYesRestoresEarlierSnapshot(t *testing.T) {
	maxV := binaryMax(t)
	dbPath := dbAtVersion(t, maxV-1)
	older, err := snapshot.Take(context.Background(), dbPath, maxV-1)
	if err != nil {
		t.Fatalf("Take: %v", err)
	}
	if err := migration.Run(context.Background(), dbPath, tacpendium.MigrationsFS); err != nil {
		t.Fatalf("Run: %v", err)
	}
	// dirty の版と同じ版の、より新しいスナップショット(選ばれてはならない)。
	sameVersion := filepath.Join(snapshot.Dir(dbPath), "v"+strconv.FormatUint(uint64(maxV), 10)+"-29991231-000000.db")
	if err := os.WriteFile(sameVersion, []byte("must not be chosen"), 0o644); err != nil {
		t.Fatal(err)
	}
	setVersion(t, dbPath, maxV, true)

	var chosen string
	rec := &schemaRecorder{}
	d := recordingDeps(rec, true, true)
	baseRestore := d.restore
	d.restore = func(ctx context.Context, p string, s snapshot.Info, cur uint) (string, error) {
		chosen = s.Path
		return baseRestore(ctx, p, s, cur)
	}
	if err := prepareSchema(context.Background(), dbPath, d); err != nil {
		t.Fatalf("prepareSchema: %v", err)
	}
	if chosen != older.Path {
		t.Fatalf("restored %s, want %s", chosen, older.Path)
	}
	if v, dirty := versionRow(t, dbPath); v != maxV || dirty {
		t.Fatalf("db version = (%d, %v), want (%d, false)", v, dirty, maxV)
	}
	if len(preRestoreFiles(t, dbPath)) != 1 {
		t.Fatalf("pre-restore file missing")
	}
}

func TestPrepareSchema_DirtyWithoutSnapshot(t *testing.T) {
	maxV := binaryMax(t)
	dbPath := dbAtVersion(t, maxV)
	setVersion(t, dbPath, maxV, true)
	rec := &schemaRecorder{}
	g := mustGuidance(t, prepareSchema(context.Background(), dbPath, recordingDeps(rec, true, true)))
	if rec.confirmCalls != 0 || len(rec.calls) != 0 {
		t.Fatalf("confirm=%d calls=%v, want nothing", rec.confirmCalls, rec.calls)
	}
	if !strings.Contains(g.message, "途中で止まっている") {
		t.Errorf("message:\n%s", g.message)
	}
	if v, dirty := versionRow(t, dbPath); v != maxV || !dirty {
		t.Fatalf("db version = (%d, %v), want untouched (%d, true)", v, dirty, maxV)
	}
}

// ★★戻すのは 1 回の起動で 1 回まで(チェックリスト §0.2 (3))。
func TestPrepareSchema_RestoresAtMostOnce(t *testing.T) {
	restores := 0
	d := schemaDeps{
		inspect: func(context.Context, string) (migration.State, error) {
			return migration.State{Kind: migration.StateNewer, DBVersion: 11, SourceMax: 9}, nil
		},
		migrate: func(context.Context, string) error { t.Fatal("migrate called"); return nil },
		take: func(context.Context, string, uint) (snapshot.Info, error) {
			t.Fatal("take called")
			return snapshot.Info{}, nil
		},
		list: func(string) ([]snapshot.Info, error) {
			return []snapshot.Info{{Path: "x", SchemaVersion: 9}}, nil
		},
		restore: func(context.Context, string, snapshot.Info, uint) (string, error) {
			restores++
			return "pre", nil
		},
		confirm:    func(string, string) bool { return true },
		canConfirm: true,
	}
	g := mustGuidance(t, prepareSchema(context.Background(), filepath.Join(t.TempDir(), "db.db"), d))
	if restores != 1 {
		t.Fatalf("restore called %d times, want 1", restores)
	}
	if !strings.Contains(g.message, "まだ開けない") {
		t.Errorf("message:\n%s", g.message)
	}
}

// ★戻す操作が失敗したら、原因ごとの文面を出して起動しない。
func TestPrepareSchema_RestoreFailureIsGuided(t *testing.T) {
	maxV := binaryMax(t)
	dbPath := newerDBWithSnapshot(t, maxV)
	rec := &schemaRecorder{}
	d := recordingDeps(rec, true, true)
	d.restore = func(context.Context, string, snapshot.Info, uint) (string, error) {
		return "", &snapshot.Error{Op: "move current db aside", Cause: snapshot.CauseInUse, Err: errors.New("injected")}
	}
	g := mustGuidance(t, prepareSchema(context.Background(), dbPath, d))
	if !strings.Contains(g.message, "他のプログラムが使っています") || !strings.Contains(g.message, "戻す前の状態のまま") {
		t.Errorf("message:\n%s", g.message)
	}
}

// ★文面は「何が起きたか ／ データは無事 ／ 自分でできること」を持ち、ファイル操作をさせない。
func TestGuidanceMessages_NoFileOperationsAndBilingual(t *testing.T) {
	st := func(k migration.StateKind) migration.State {
		return migration.State{Kind: k, DBVersion: 10, SourceMax: 9}
	}
	snap := &snapshot.Info{Path: "p", SchemaVersion: 9}
	var msgs []string
	for _, c := range []snapshot.Cause{snapshot.CauseDiskFull, snapshot.CausePermission, snapshot.CauseInUse, snapshot.CauseOther} {
		err := &snapshot.Error{Op: "x", Cause: c, Err: errors.New("e")}
		msgs = append(msgs, snapshotFailedMessage("/data/tacpendium.db", err), restoreFailedMessage("/data/tacpendium.db", *snap, err))
	}
	for _, k := range []migration.StateKind{migration.StateNewer, migration.StateDirty} {
		msgs = append(msgs,
			restoreQuestion(st(k), *snap),
			incompatibleMessage(st(k), nil, false, false),
			incompatibleMessage(st(k), snap, true, false),
			incompatibleMessage(st(k), snap, false, true),
		)
	}
	msgs = append(msgs, unversionedRestoreQuestion(*snap), setAsideQuestion(), freshAfterSetAsideFailedMessage("/data/tacpendium.db"),
		unversionedMessage(nil, true, false), unversionedMessage(snap, true, false), unversionedMessage(nil, false, true))
	for _, c := range []snapshot.Cause{snapshot.CauseDiskFull, snapshot.CausePermission, snapshot.CauseInUse, snapshot.CauseOther} {
		msgs = append(msgs, setAsideFailedMessage("/data/tacpendium.db", &snapshot.Error{Op: "x", Cause: c, Err: errors.New("e")}))
	}
	msgs = append(msgs, setAsideFailedMessage("/data/tacpendium.db", &snapshot.Error{Op: "x", Err: errors.Join(errors.New("e"), snapshot.ErrRollbackFailed)}))
	msgs = append(msgs, migrateFailedMessage(*snap, failBeforeChange, true), migrateFailedMessage(*snap, failRolledBack, true), migrateFailedMessage(*snap, failLeftDirty, true), migrateFailedMessage(*snap, failLeftDirty, false), stillIncompatibleMessage("/data/tacpendium.db"), interruptedRestoreMessage("/data/tacpendium.db"))

	for _, m := range msgs {
		for _, banned := range []string{"コピー", "copy", "Copy", "管理者として実行", "administrator", "配布元", "distributor", "問い合わせ", "contact"} {
			if strings.Contains(m, banned) {
				t.Errorf("message contains %q:\n%s", banned, m)
			}
		}
		if !containsJapanese(m) || !strings.Contains(m, "Tacpendium") || !hasEnglishSentence(m) {
			t.Errorf("message is not bilingual:\n%s", m)
		}
	}
}

func TestFatalMessage_GuidanceReplacesRawError(t *testing.T) {
	orig := logPathForReport
	t.Cleanup(func() { logPathForReport = orig })
	err := startupGuidance{message: "案内の本文", err: errors.New("raw detail")}

	// ★生のエラーはダイアログに出さず、ログの置き場を示す(M42-02 手動確認のフィードバック)。
	logPathForReport = "/app/logs/tacpendium.log"
	got := fatalMessage(errors.Join(errors.New("migration"), err), "/cfg/config.toml", false)
	if !strings.HasPrefix(got, "案内の本文") {
		t.Errorf("message does not start with the guidance:\n%s", got)
	}
	if strings.Contains(got, "raw detail") || strings.Contains(got, "Details:") {
		t.Errorf("raw error leaked into the dialog:\n%s", got)
	}
	if strings.Contains(got, "問い合わせ") || strings.Contains(got, "contact") {
		t.Errorf("the log line must not invite inquiries:\n%s", got)
	}
	if !strings.Contains(got, "ログに残しました") || !strings.Contains(got, "/app/logs/tacpendium.log") {
		t.Errorf("log path missing:\n%s", got)
	}
	if strings.Contains(got, "設定ファイル") {
		t.Errorf("config path should not be appended to guidance:\n%s", got)
	}

	// ロガーの初期化前に落ちたときは、案内だけを出す。
	logPathForReport = ""
	if got := fatalMessage(err, "", false); got != "案内の本文" {
		t.Errorf("without a log path: got %q", got)
	}
}

func containsJapanese(s string) bool {
	for _, r := range s {
		if r >= 0x3040 && r <= 0x30ff {
			return true
		}
	}
	return false
}

func hasEnglishSentence(s string) bool {
	return strings.Contains(s, "Tacpendium ") && (strings.Contains(s, " the ") || strings.Contains(s, " data"))
}

// ★マイグレが dirty の印を立てる前に失敗したら、「次回尋ねます」と断言しない(レビュー中-4)。
func TestPrepareSchema_MigrateFailsBeforeDirty(t *testing.T) {
	maxV := binaryMax(t)
	dbPath := dbAtVersion(t, maxV-1)
	rec := &schemaRecorder{}
	d := recordingDeps(rec, true, true)
	d.migrate = func(context.Context, string) error {
		rec.calls = append(rec.calls, "migrate")
		return errors.New("injected: could not open")
	}
	g := mustGuidance(t, prepareSchema(context.Background(), dbPath, d))
	if strings.Join(rec.calls, ",") != "take,migrate" {
		t.Fatalf("calls = %v, want [take migrate]", rec.calls)
	}
	if !strings.Contains(g.message, "更新をやり直します") || strings.Contains(g.message, "尋ねます") {
		t.Errorf("message:\n%s", g.message)
	}
	if list, _ := snapshot.List(dbPath); len(list) != 1 {
		t.Fatalf("snapshot missing after a failed migration: %+v", list)
	}
}

// ★★マイグレが dirty を残して失敗したら、その場で直前のスナップショットへ戻す
// (M42-02 手動確認のフィードバック)。DB は更新前の版に戻り、前の版で開ける。
func TestPrepareSchema_MigrateFailsLeavingDirtyRollsBack(t *testing.T) {
	maxV := binaryMax(t)
	dbPath := dbAtVersion(t, maxV-1)
	rec := &schemaRecorder{}
	d := recordingDeps(rec, true, true)
	d.migrate = func(context.Context, string) error {
		rec.calls = append(rec.calls, "migrate")
		setVersion(t, dbPath, maxV, true) // golang-migrate が途中で止まった状態を再現する
		return errors.New("injected: migration failed midway")
	}
	g := mustGuidance(t, prepareSchema(context.Background(), dbPath, d))
	if strings.Join(rec.calls, ",") != "take,migrate,restore" || rec.confirmCalls != 0 {
		t.Fatalf("calls = %v confirm = %d, want [take migrate restore] without asking", rec.calls, rec.confirmCalls)
	}
	if v, dirty := versionRow(t, dbPath); v != maxV-1 || dirty {
		t.Fatalf("db version = (%d, %v), want rolled back (%d, false)", v, dirty, maxV-1)
	}
	if !strings.Contains(g.message, "更新前の状態") || !strings.Contains(g.message, "前の版の Tacpendium なら") {
		t.Errorf("message:\n%s", g.message)
	}
	if len(preRestoreFiles(t, dbPath)) != 1 {
		t.Fatalf("the failed db should be kept as pre-restore")
	}
}

// ★★毎回必ず失敗するマイグレでも、起動のたびに「戻す → やり直す → 失敗」を繰り返さない
// (手動確認の手順 7＝版は 8 なのに中身は v9 の DB。実際の golang-migrate で失敗させる)。
//
// ★版は 9 に固定する(M47-04)。★「当て直すと必ず失敗する」のは 000009(行の INSERT が
// 重複で落ちる)の性質であり、最大版の性質ではない。★000010 は UPDATE だけで当て直しても
// 成功するため、旧版の「最大版の中身・版だけ 1 つ前」では失敗が起きず、この検査が成り立たなかった。
func TestPrepareSchema_DeterministicFailureDoesNotLoop(t *testing.T) {
	const failV = 9 // 000009: 当て直すと INSERT が重複で落ちる
	if binaryMax(t) < failV {
		t.Fatalf("binary max < %d", failV)
	}
	dbPath := dbAtVersion(t, failV)
	setVersion(t, dbPath, failV-1, false) // 中身は v9 のまま、版だけ 8
	for start := 1; start <= 2; start++ {
		rec := &schemaRecorder{}
		g := mustGuidance(t, prepareSchema(context.Background(), dbPath, recordingDeps(rec, true, true)))
		if rec.confirmCalls != 0 || rec.restoreCalls != 1 {
			t.Fatalf("start %d: confirm=%d restore=%d, want 0 and 1", start, rec.confirmCalls, rec.restoreCalls)
		}
		if v, dirty := versionRow(t, dbPath); v != failV-1 || dirty {
			t.Fatalf("start %d: db = (%d, %v), want (%d, false)", start, v, dirty, failV-1)
		}
		if !strings.Contains(g.message, "同じところで失敗する可能性が高い") {
			t.Errorf("start %d: message:\n%s", start, g.message)
		}
	}
}

// ★戻すことにも失敗したら dirty のまま残り、次の起動で問うと案内する。
func TestPrepareSchema_RollbackAfterFailedMigrationFails(t *testing.T) {
	maxV := binaryMax(t)
	dbPath := dbAtVersion(t, maxV-1)
	rec := &schemaRecorder{}
	d := recordingDeps(rec, true, true)
	d.migrate = func(context.Context, string) error {
		setVersion(t, dbPath, maxV, true)
		return errors.New("injected: migration failed midway")
	}
	d.restore = func(context.Context, string, snapshot.Info, uint) (string, error) {
		return "", &snapshot.Error{Op: "move current db aside", Cause: snapshot.CauseInUse, Err: errors.New("injected")}
	}
	g := mustGuidance(t, prepareSchema(context.Background(), dbPath, d))
	if !strings.Contains(g.message, "バックアップに戻して起動するかを尋ねます") {
		t.Errorf("message:\n%s", g.message)
	}
	if v, dirty := versionRow(t, dbPath); v != maxV || !dirty {
		t.Fatalf("db = (%d, %v), want left dirty (%d, true)", v, dirty, maxV)
	}
}

// ★★DB の場所が空で「戻す前」の退避が在るときは、空の DB を作らずに止まる(レビュー中-1)。
func TestPrepareSchema_InterruptedRestoreDoesNotStartFresh(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "tacpendium.db")
	if err := os.MkdirAll(snapshot.Dir(dbPath), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(snapshot.Dir(dbPath), "pre-restore-v10-20261020-090000.db"), []byte("user data"), 0o644); err != nil {
		t.Fatal(err)
	}
	rec := &schemaRecorder{}
	g := mustGuidance(t, prepareSchema(context.Background(), dbPath, recordingDeps(rec, true, true)))
	if len(rec.calls) != 0 {
		t.Fatalf("calls = %v, want none", rec.calls)
	}
	if _, err := os.Stat(dbPath); !os.IsNotExist(err) {
		t.Fatalf("an empty db was created (err=%v)", err)
	}
	if !strings.Contains(g.message, "データは消えていません") {
		t.Errorf("message:\n%s", g.message)
	}
}

// ★元へ戻すことにも失敗したときは「データは元のまま」と言わない(レビュー中-1)。
func TestRestoreFailedMessage_RollbackFailed(t *testing.T) {
	err := &snapshot.Error{Op: "put snapshot in place", Cause: snapshot.CauseOther,
		Err: errors.Join(errors.New("rename"), snapshot.ErrRollbackFailed)}
	m := restoreFailedMessage("/data/tacpendium.db", snapshot.Info{}, err)
	if strings.Contains(m, "戻す前の状態のまま") || !strings.Contains(m, "データは消えていません") {
		t.Errorf("message:\n%s", m)
	}
}
