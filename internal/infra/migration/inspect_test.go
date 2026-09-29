package migration_test

import (
	"context"
	"database/sql"
	"os"
	"path/filepath"
	"testing"

	tacpendium "github.com/plexiblinp/tacpendium"
	"github.com/plexiblinp/tacpendium/internal/infra/migration"

	"github.com/golang-migrate/migrate/v4"
	sqlitemig "github.com/golang-migrate/migrate/v4/database/sqlite"
	"github.com/golang-migrate/migrate/v4/source/iofs"
)

// inspectSourceMax は同梱マイグレの最大版(新規 DB へ Run した後の版)を返す。
func inspectSourceMax(t *testing.T) uint {
	t.Helper()
	path := filepath.Join(t.TempDir(), "max.db")
	if err := migration.Run(context.Background(), path, tacpendium.MigrationsFS); err != nil {
		t.Fatalf("Run: %v", err)
	}
	st, err := migration.Inspect(context.Background(), path, tacpendium.MigrationsFS)
	if err != nil {
		t.Fatalf("Inspect: %v", err)
	}
	return st.DBVersion
}

// migrateTo は新しい DB を path に作り、版 v まで当てる(未適用ありの状態を作る)。
func migrateTo(t *testing.T, path string, v uint) {
	t.Helper()
	src, err := iofs.New(tacpendium.MigrationsFS, "migrations")
	if err != nil {
		t.Fatalf("iofs.New: %v", err)
	}
	db, err := sql.Open("sqlite", path)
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
}

// setVersionRow は schema_migrations を書き換える(M42-01 報告 §0.2-3 / §2.1 と同じ足場)。
func setVersionRow(t *testing.T, path string, version uint, dirty bool) {
	t.Helper()
	db, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatalf("sql.Open: %v", err)
	}
	defer func() { _ = db.Close() }()
	if _, err := db.Exec(`UPDATE schema_migrations SET version = ?, dirty = ?`, version, dirty); err != nil {
		t.Fatalf("update schema_migrations: %v", err)
	}
}

func TestInspect_FiveStates(t *testing.T) {
	ctx := context.Background()
	maxV := inspectSourceMax(t)
	if maxV < 2 {
		t.Fatalf("source max = %d; this test needs at least 2 migrations", maxV)
	}

	upToDate := func(t *testing.T) string {
		p := filepath.Join(t.TempDir(), "db.db")
		if err := migration.Run(ctx, p, tacpendium.MigrationsFS); err != nil {
			t.Fatalf("Run: %v", err)
		}
		return p
	}

	tests := []struct {
		name        string
		prepare     func(t *testing.T) string
		wantKind    migration.StateKind
		wantVersion uint
	}{
		{
			name:     "fresh: file does not exist",
			prepare:  func(t *testing.T) string { return filepath.Join(t.TempDir(), "none.db") },
			wantKind: migration.StateFresh,
		},
		{
			name:        "up to date",
			prepare:     upToDate,
			wantKind:    migration.StateUpToDate,
			wantVersion: maxV,
		},
		{
			name: "pending",
			prepare: func(t *testing.T) string {
				p := filepath.Join(t.TempDir(), "db.db")
				migrateTo(t, p, maxV-1)
				return p
			},
			wantKind:    migration.StatePending,
			wantVersion: maxV - 1,
		},
		{
			name: "newer than binary",
			prepare: func(t *testing.T) string {
				p := upToDate(t)
				setVersionRow(t, p, maxV+1, false)
				return p
			},
			wantKind:    migration.StateNewer,
			wantVersion: maxV + 1,
		},
		{
			name: "dirty",
			prepare: func(t *testing.T) string {
				p := upToDate(t)
				setVersionRow(t, p, maxV, true)
				return p
			},
			wantKind:    migration.StateDirty,
			wantVersion: maxV,
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			p := tt.prepare(t)
			st, err := migration.Inspect(ctx, p, tacpendium.MigrationsFS)
			if err != nil {
				t.Fatalf("Inspect: %v", err)
			}
			if st.Kind != tt.wantKind {
				t.Errorf("Kind = %s, want %s", st.Kind, tt.wantKind)
			}
			if st.DBVersion != tt.wantVersion {
				t.Errorf("DBVersion = %d, want %d", st.DBVersion, tt.wantVersion)
			}
			if st.SourceMax != maxV {
				t.Errorf("SourceMax = %d, want %d", st.SourceMax, maxV)
			}
		})
	}
}

// ★新規 DB の判定で、ファイルを作ってはならない(sql.Open は無いファイルを作ってしまう)。
func TestInspect_FreshDoesNotCreateFile(t *testing.T) {
	p := filepath.Join(t.TempDir(), "none.db")
	if _, err := migration.Inspect(context.Background(), p, tacpendium.MigrationsFS); err != nil {
		t.Fatalf("Inspect: %v", err)
	}
	if _, err := os.Stat(p); !os.IsNotExist(err) {
		t.Fatalf("Inspect created %s (stat err = %v)", p, err)
	}
}

// ★版の行が無いのに利用者の表が在る DB は、新規として扱わない(スナップショット無しで
// マイグレしない＝失わない側に倒す)。
// ★M42-03 §3.3-8 で「未適用あり(版 0)」から専用の判定 StateUnversioned へ変えた ——
// 未適用ありとして当てると 000001 で必ず失敗し、起動のたびに繰り返していたため(D-986)。
func TestInspect_NoVersionButTablesIsUnversioned(t *testing.T) {
	p := filepath.Join(t.TempDir(), "db.db")
	db, err := sql.Open("sqlite", p)
	if err != nil {
		t.Fatalf("sql.Open: %v", err)
	}
	if _, err := db.Exec(`CREATE TABLE combos (id INTEGER PRIMARY KEY)`); err != nil {
		t.Fatalf("create: %v", err)
	}
	_ = db.Close()

	st, err := migration.Inspect(context.Background(), p, tacpendium.MigrationsFS)
	if err != nil {
		t.Fatalf("Inspect: %v", err)
	}
	if st.Kind != migration.StateUnversioned || st.DBVersion != 0 {
		t.Fatalf("got %s v%d, want unversioned v0", st.Kind, st.DBVersion)
	}
	// ★★スナップショットより前に書かない —— Inspect は schema_migrations を作らない
	// (golang-migrate の WithInstance は ensureVersionTable で作ってしまう＝レビュー高-1)。
	if n := countTable(t, p, "schema_migrations"); n != 0 {
		t.Fatalf("Inspect created schema_migrations (count = %d)", n)
	}
}

func countTable(t *testing.T, path, name string) int {
	t.Helper()
	db, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatalf("sql.Open: %v", err)
	}
	defer func() { _ = db.Close() }()
	var n int
	if err := db.QueryRow(`SELECT count(*) FROM sqlite_master WHERE type = 'table' AND name = ?`, name).Scan(&n); err != nil {
		t.Fatalf("count table: %v", err)
	}
	return n
}

// 残る「新規」の 2 経路：0 バイトのファイル ／ 版の表はあるが行も利用者の表も無い DB。
func TestInspect_FreshOtherPaths(t *testing.T) {
	ctx := context.Background()

	empty := filepath.Join(t.TempDir(), "empty.db")
	if err := os.WriteFile(empty, nil, 0o644); err != nil {
		t.Fatal(err)
	}
	if st, err := migration.Inspect(ctx, empty, tacpendium.MigrationsFS); err != nil || st.Kind != migration.StateFresh {
		t.Errorf("0-byte file: got %v, %v; want fresh", st.Kind, err)
	}

	noRow := filepath.Join(t.TempDir(), "norow.db")
	db, err := sql.Open("sqlite", noRow)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`CREATE TABLE schema_migrations (version uint64, dirty bool)`); err != nil {
		t.Fatal(err)
	}
	_ = db.Close()
	if st, err := migration.Inspect(ctx, noRow, tacpendium.MigrationsFS); err != nil || st.Kind != migration.StateFresh {
		t.Errorf("version table without rows: got %v, %v; want fresh", st.Kind, err)
	}
}

// ★Inspect は版の行を書き換えない(新しい DB の版の行が変わらない)。
func TestInspect_DoesNotModifyVersionRow(t *testing.T) {
	ctx := context.Background()
	maxV := inspectSourceMax(t)
	p := filepath.Join(t.TempDir(), "db.db")
	if err := migration.Run(ctx, p, tacpendium.MigrationsFS); err != nil {
		t.Fatalf("Run: %v", err)
	}
	setVersionRow(t, p, maxV+1, false)
	for range 2 {
		if _, err := migration.Inspect(ctx, p, tacpendium.MigrationsFS); err != nil {
			t.Fatalf("Inspect: %v", err)
		}
	}
	db, err := sql.Open("sqlite", p)
	if err != nil {
		t.Fatalf("sql.Open: %v", err)
	}
	defer func() { _ = db.Close() }()
	var v uint
	var dirty bool
	if err := db.QueryRow(`SELECT version, dirty FROM schema_migrations`).Scan(&v, &dirty); err != nil {
		t.Fatalf("select: %v", err)
	}
	if v != maxV+1 || dirty {
		t.Fatalf("schema_migrations = (%d, %v), want (%d, false)", v, dirty, maxV+1)
	}
}
