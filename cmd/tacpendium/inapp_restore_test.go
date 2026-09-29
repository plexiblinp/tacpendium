package main

import (
	"context"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/infra/snapshot"
	backupsvc "github.com/plexiblinp/tacpendium/internal/service/backup"
)

// ★★指示書 §5「古い版のものを選ぶと再起動でマイグレが当たる」——アプリ内リストアの経路
// (再起動の周回で ApplyRestore → prepareSchema)を実 golang-migrate で通す(レビュー中-1)。
func TestInAppRestore_OlderBackupIsMigratedOnRestart(t *testing.T) {
	maxV := binaryMax(t)
	dbPath := dbAtVersion(t, maxV)
	older := dbAtVersion(t, maxV-1)
	name := "manual-v" + strconv.FormatUint(uint64(maxV-1), 10) + "-20261013-120000.db"
	if err := os.MkdirAll(snapshot.Dir(dbPath), 0o755); err != nil {
		t.Fatal(err)
	}
	b, err := os.ReadFile(older)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(snapshot.Dir(dbPath), name), b, 0o644); err != nil {
		t.Fatal(err)
	}

	out := backupsvc.ApplyRestore(context.Background(), dbPath, name, backupsvc.DefaultApplyDeps(inspectSchema))
	if !out.Succeeded {
		t.Fatalf("ApplyRestore: %+v", out)
	}
	if v, _ := versionRow(t, dbPath); v != maxV-1 {
		t.Fatalf("after restore: version %d, want %d", v, maxV-1)
	}
	rec := &schemaRecorder{}
	if err := prepareSchema(context.Background(), dbPath, recordingDeps(rec, false, false)); err != nil {
		t.Fatalf("prepareSchema: %v", err)
	}
	if strings.Join(rec.calls, ",") != "take,migrate" {
		t.Fatalf("calls = %v, want [take migrate]", rec.calls)
	}
	if v, dirty := versionRow(t, dbPath); v != maxV || dirty {
		t.Fatalf("db = (%d, %v), want (%d, false)", v, dirty, maxV)
	}
	var autoTaken, pre bool
	for _, n := range snapshotEntries(t, dbPath) {
		if strings.HasPrefix(n, "v"+strconv.FormatUint(uint64(maxV-1), 10)+"-") {
			autoTaken = true
		}
		if strings.HasPrefix(n, "pre-restore-v"+strconv.FormatUint(uint64(maxV), 10)+"-") {
			pre = true
		}
	}
	if !autoTaken || !pre {
		t.Fatalf("entries = %v, want an auto snapshot of v%d and pre-restore of v%d", snapshotEntries(t, dbPath), maxV-1, maxV)
	}
}
