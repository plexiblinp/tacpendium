package main

import (
	"bytes"
	"context"
	"database/sql"
	"errors"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/infra/migration"
	"github.com/plexiblinp/tacpendium/internal/infra/snapshot"
)

// unversionedDB は最新まで当てた DB から schema_migrations を落とす
// (＝版の記録が無いのに利用者の表が在る DB。000001 を当てると必ず失敗する)。
func unversionedDB(t *testing.T) string {
	t.Helper()
	p := dbAtVersion(t, binaryMax(t))
	db, err := sql.Open("sqlite", p)
	if err != nil {
		t.Fatalf("sql.Open: %v", err)
	}
	defer func() { _ = db.Close() }()
	if _, err := db.Exec(`DROP TABLE schema_migrations`); err != nil {
		t.Fatalf("drop: %v", err)
	}
	return p
}

func snapshotEntries(t *testing.T, dbPath string) []string {
	t.Helper()
	entries, _ := os.ReadDir(snapshot.Dir(dbPath))
	var names []string
	for _, e := range entries {
		names = append(names, e.Name())
	}
	return names
}

func readBytes(t *testing.T, p string) []byte {
	t.Helper()
	b, err := os.ReadFile(p)
	if err != nil {
		t.Fatalf("read %s: %v", p, err)
	}
	return b
}

// ★★版 0 の繰り返し(D-986)——版の記録が無い DB で 2 回起動しても、何も書かない。
// pre-restore-* もスナップショットも増えない(M42-03 §5「版 0 の繰り返し」)。
// ★実際の golang-migrate を使う(着手前の HEAD では、この形で起動のたびに pre-restore-* が 1 → 2 → 3 と増えた)。
func TestPrepareSchema_UnversionedDoesNotLoop(t *testing.T) {
	for _, tc := range []struct {
		name       string
		canConfirm bool
	}{
		{"no dialog", false},
		{"declined", true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			dbPath := unversionedDB(t)
			before := readBytes(t, dbPath)
			for start := 1; start <= 2; start++ {
				rec := &schemaRecorder{}
				g := mustGuidance(t, prepareSchema(context.Background(), dbPath, recordingDeps(rec, false, tc.canConfirm)))
				if len(rec.calls) != 0 {
					t.Fatalf("start %d: calls = %v, want none (no snapshot, no migration)", start, rec.calls)
				}
				if names := snapshotEntries(t, dbPath); len(names) != 0 {
					t.Fatalf("start %d: snapshots = %v, want none", start, names)
				}
				if !strings.Contains(g.message, "版の記録がありません") || !strings.Contains(g.message, "データは変更していません") {
					t.Errorf("start %d: message:\n%s", start, g.message)
				}
			}
			if !bytes.Equal(before, readBytes(t, dbPath)) {
				t.Fatal("the db file was changed")
			}
		})
	}
}

// ★戻せるバックアップが無いとき［はい］＝今のデータを脇へ移して空のデータで起動する。
// 2 回目の起動は普通の DB として何もしない。★以前のリストアの pre-restore-* が在っても止まらない。
func TestPrepareSchema_UnversionedSetAsideStartsFresh(t *testing.T) {
	dbPath := unversionedDB(t)
	before := readBytes(t, dbPath)
	if err := os.MkdirAll(snapshot.Dir(dbPath), 0o755); err != nil {
		t.Fatal(err)
	}
	oldPre := filepath.Join(snapshot.Dir(dbPath), "pre-restore-v9-20200101-000000.db")
	if err := os.WriteFile(oldPre, []byte("older restore"), 0o644); err != nil {
		t.Fatal(err)
	}

	rec := &schemaRecorder{}
	if err := prepareSchema(context.Background(), dbPath, recordingDeps(rec, true, true)); err != nil {
		t.Fatalf("start 1: %v", err)
	}
	if strings.Join(rec.calls, ",") != "setAside,migrate" || rec.confirmCalls != 1 {
		t.Fatalf("start 1: calls = %v confirm = %d, want [setAside migrate] after 1 question", rec.calls, rec.confirmCalls)
	}
	maxV := binaryMax(t)
	if v, dirty := versionRow(t, dbPath); v != maxV || dirty {
		t.Fatalf("db = (%d, %v), want fresh (%d, false)", v, dirty, maxV)
	}
	var kept string
	for _, n := range snapshotEntries(t, dbPath) {
		if strings.HasPrefix(n, "set-aside-v0-") && strings.HasSuffix(n, ".db") {
			kept = filepath.Join(snapshot.Dir(dbPath), n)
		}
	}
	if kept == "" || !bytes.Equal(before, readBytes(t, kept)) {
		t.Fatalf("the unversioned db was not kept unchanged as set-aside-v0-* (entries %v)", snapshotEntries(t, dbPath))
	}

	rec2 := &schemaRecorder{}
	if err := prepareSchema(context.Background(), dbPath, recordingDeps(rec2, true, true)); err != nil {
		t.Fatalf("start 2: %v", err)
	}
	if len(rec2.calls) != 0 || rec2.confirmCalls != 0 {
		t.Fatalf("start 2: calls = %v confirm = %d, want nothing", rec2.calls, rec2.confirmCalls)
	}
	if got := len(preRestoreFiles(t, dbPath)); got != 1 {
		t.Fatalf("pre-restore files = %d, want only the older one", got)
	}
}

// ★戻せるバックアップ(版 1 以上)があれば、先にそれへ戻すかを問う。［はい］→ 戻してからマイグレする。
func TestPrepareSchema_UnversionedRestoresCandidate(t *testing.T) {
	maxV := binaryMax(t)
	older := dbAtVersion(t, maxV-1)
	dbPath := unversionedDB(t)
	if err := os.MkdirAll(snapshot.Dir(dbPath), 0o755); err != nil {
		t.Fatal(err)
	}
	snapPath := filepath.Join(snapshot.Dir(dbPath), "v"+strconv.FormatUint(uint64(maxV-1), 10)+"-20261013-120000.db")
	if err := os.WriteFile(snapPath, readBytes(t, older), 0o644); err != nil {
		t.Fatal(err)
	}
	// 版 0 のスナップショット(候補にしない)も置いておく。
	if err := os.WriteFile(filepath.Join(snapshot.Dir(dbPath), "v0-20261014-120000.db"), readBytes(t, dbPath), 0o644); err != nil {
		t.Fatal(err)
	}
	rec := &schemaRecorder{}
	d := recordingDeps(rec, true, true)
	var titles []string
	d.confirm = func(title, text string) bool {
		titles = append(titles, title)
		if !strings.Contains(text, "2026-10-13") {
			t.Errorf("question does not name the candidate:\n%s", text)
		}
		return true
	}
	if err := prepareSchema(context.Background(), dbPath, d); err != nil {
		t.Fatalf("prepareSchema: %v", err)
	}
	if strings.Join(rec.calls, ",") != "restore,take,migrate" {
		t.Fatalf("calls = %v, want [restore take migrate]", rec.calls)
	}
	if len(titles) != 1 || titles[0] != notifyTitleRestoreQuestion {
		t.Fatalf("questions = %v, want only the restore question", titles)
	}
	if v, dirty := versionRow(t, dbPath); v != maxV || dirty {
		t.Fatalf("db = (%d, %v), want (%d, false)", v, dirty, maxV)
	}
	if got := len(preRestoreFiles(t, dbPath)); got != 1 {
		t.Fatalf("pre-restore files = %d, want 1 (the unversioned db kept)", got)
	}
}

// ★候補への戻しを断ったら、次に「空のデータで起動するか」を問う。
func TestPrepareSchema_UnversionedDeclineRestoreThenSetAside(t *testing.T) {
	maxV := binaryMax(t)
	older := dbAtVersion(t, maxV-1)
	dbPath := unversionedDB(t)
	if err := os.MkdirAll(snapshot.Dir(dbPath), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(snapshot.Dir(dbPath), "v"+strconv.FormatUint(uint64(maxV-1), 10)+"-20261013-120000.db"), readBytes(t, older), 0o644); err != nil {
		t.Fatal(err)
	}
	rec := &schemaRecorder{}
	d := recordingDeps(rec, true, true)
	var titles []string
	d.confirm = func(title, text string) bool {
		titles = append(titles, title)
		return title == notifyTitleSetAsideQuestion
	}
	if err := prepareSchema(context.Background(), dbPath, d); err != nil {
		t.Fatalf("prepareSchema: %v", err)
	}
	if strings.Join(titles, "|") != notifyTitleRestoreQuestion+"|"+notifyTitleSetAsideQuestion {
		t.Fatalf("questions = %v", titles)
	}
	if strings.Join(rec.calls, ",") != "setAside,migrate" {
		t.Fatalf("calls = %v, want [setAside migrate]", rec.calls)
	}
}

// ★dirty v1 の候補に版 0 のスナップショットを選ばない(戻すと版の記録が無い DB に戻るだけ)。
func TestPickRestoreCandidate_SkipsVersionZero(t *testing.T) {
	list := func(string) ([]snapshot.Info, error) {
		return []snapshot.Info{{Path: "v0", SchemaVersion: 0}}, nil
	}
	st := migration.State{Kind: migration.StateDirty, DBVersion: 1, SourceMax: 9}
	if s, ok := pickRestoreCandidate(context.Background(), "/x/db", st, list); ok {
		t.Fatalf("picked %+v, want none", s)
	}
	st = migration.State{Kind: migration.StateUnversioned, SourceMax: 9}
	if s, ok := pickRestoreCandidate(context.Background(), "/x/db", st, list); ok {
		t.Fatalf("picked %+v, want none", s)
	}
}

// ★脇へ移した後に空のデータの準備に失敗しても、生のエラーで止めず案内する。脇へ移したデータは残る(レビュー中-5)。
func TestPrepareSchema_UnversionedSetAsideThenMigrateFailsIsGuided(t *testing.T) {
	dbPath := unversionedDB(t)
	rec := &schemaRecorder{}
	d := recordingDeps(rec, true, true)
	d.migrate = func(context.Context, string) error { return errors.New("injected: migrate failed") }
	g := mustGuidance(t, prepareSchema(context.Background(), dbPath, d))
	if !strings.Contains(g.message, "元のデータは消えていません") {
		t.Errorf("message:\n%s", g.message)
	}
	kept := false
	for _, n := range snapshotEntries(t, dbPath) {
		if strings.HasPrefix(n, "set-aside-v0-") {
			kept = true
		}
	}
	if !kept {
		t.Fatal("the set-aside db is missing")
	}
}
