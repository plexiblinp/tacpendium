package migration_test

import (
	"context"
	"path/filepath"
	"testing"

	tacpendium "github.com/plexiblinp/tacpendium"
	"github.com/plexiblinp/tacpendium/internal/infra/migration"
	"github.com/plexiblinp/tacpendium/internal/testutil/permtest"
)

// TestRun_NewDBIsOwnerOnly は、新規の置き場へマイグレを当てたとき、作ったディレクトリが 0700、
// DB が 0600 になることを固定する(M53-04 §4.1)。
// ★新規インストールで DB を最初に作るのは本関数である(main.go では db.Open より前に走る)。
func TestRun_NewDBIsOwnerOnly(t *testing.T) {
	permtest.Prepare(t)
	dir := filepath.Join(t.TempDir(), "data")
	dbPath := filepath.Join(dir, "tacpendium.db")
	if err := migration.Run(context.Background(), dbPath, tacpendium.MigrationsFS); err != nil {
		t.Fatalf("Run: %v", err)
	}
	permtest.AssertMode(t, dir, permtest.WantDir)
	permtest.AssertMode(t, dbPath, permtest.WantFile)
}
