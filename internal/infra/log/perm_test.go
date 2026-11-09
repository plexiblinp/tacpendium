package log

import (
	"log/slog"
	"os"
	"path/filepath"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/config"
	"github.com/plexiblinp/tacpendium/internal/testutil/permtest"
)

func logCfg(file string) *config.LoggingConfig {
	return &config.LoggingConfig{Level: "info", File: file, MaxSizeMB: 1, MaxBackups: 1, MaxAgeDays: 1}
}

// TestInit_NewLogIsOwnerOnly は、新しく作るログのディレクトリが 0700、ログが 0600 になることを固定する
// (M53-04 §9.4-2 (a))。★書く前から 0600 で在る(lumberjack はそれを開いて追記し、ローテーションでも mode を引き継ぐ)。
func TestInit_NewLogIsOwnerOnly(t *testing.T) {
	permtest.Prepare(t)
	dir := filepath.Join(t.TempDir(), "logs")
	file := filepath.Join(dir, "tacpendium.log")
	if err := Init(logCfg(file)); err != nil {
		t.Fatalf("Init: %v", err)
	}
	permtest.AssertMode(t, dir, permtest.WantDir)
	permtest.AssertMode(t, file, permtest.WantFile)
	slog.Info("m53-04")
	permtest.AssertMode(t, file, permtest.WantFile)
}

// TestInit_TightensExistingLogs は、既にある 0644 のログとローテーション済みのログを 0600 へ寄せ、
// 中身を変えないことを固定する(M53-04 §9.4-1 (b) ・§9.4-2 (a))。
// ★既にあるログのディレクトリそのものは寄せない(logging.file 次第で実行ファイルの置き場そのものになりうる)。
func TestInit_TightensExistingLogs(t *testing.T) {
	permtest.Prepare(t)
	dir := t.TempDir()
	if err := os.Chmod(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	file := filepath.Join(dir, "tacpendium.log")
	backup := filepath.Join(dir, "tacpendium-2026-10-20T09-00-00.000.log")
	other := filepath.Join(dir, "unrelated.txt")
	lookalike := filepath.Join(dir, "tacpendium-notes.log") // 名前の形は似ているが時刻ではない(レビュー 低-2)
	for _, p := range []string{file, backup, other, lookalike} {
		if err := os.WriteFile(p, []byte("keep\n"), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	if err := Init(logCfg(file)); err != nil {
		t.Fatalf("Init: %v", err)
	}
	permtest.AssertMode(t, file, permtest.WantFile)
	permtest.AssertMode(t, backup, permtest.WantFile)
	permtest.AssertMode(t, other, 0o644)
	permtest.AssertMode(t, lookalike, 0o644)
	permtest.AssertMode(t, dir, 0o755)
	if b, err := os.ReadFile(backup); err != nil || string(b) != "keep\n" {
		t.Fatalf("backup changed: %q %v", b, err)
	}
}

// TestInit_PermissionFailureDoesNotStop は、ログのファイルを用意 ・寄せできなくても Init が失敗を
// 返さないことを固定する(起動を止めない。M53-04 §4.3)。★ログの置き場にディレクトリが居座る形で作る
// (root でも失敗する)。
// ★Init の後の書き込みでは、lumberjack が居座ったディレクトリを脇へ移して新しいファイルを作る
// (lumberjack の元からの振る舞い)。⇒ 失敗の報告は Init を通さず prepareLogFiles で直に見る。
func TestInit_PermissionFailureDoesNotStop(t *testing.T) {
	permtest.Prepare(t)
	blocked := filepath.Join(t.TempDir(), "tacpendium.log")
	if err := os.Mkdir(blocked, 0o700); err != nil {
		t.Fatal(err)
	}
	if errs := prepareLogFiles(blocked); len(errs) == 0 {
		t.Fatal("prepareLogFiles should report the failure")
	}
	permtest.AssertMode(t, blocked, 0o700) // ★ディレクトリをファイルの権限へ寄せない

	file := filepath.Join(t.TempDir(), "tacpendium.log")
	if err := os.Mkdir(file, 0o700); err != nil {
		t.Fatal(err)
	}
	if err := Init(logCfg(file)); err != nil {
		t.Fatalf("Init must not fail on permission preparation: %v", err)
	}
}
