package depcheck

import (
	"bytes"
	"log/slog"
	"strings"
	"testing"
)

// captureLog は fn の実行中に出た警告以上のログを返す。
func captureLog(t *testing.T, fn func()) string {
	t.Helper()
	var buf bytes.Buffer
	prev := slog.Default()
	slog.SetDefault(slog.New(slog.NewTextHandler(&buf, &slog.HandlerOptions{Level: slog.LevelWarn})))
	defer slog.SetDefault(prev)
	fn()
	return buf.String()
}

// M45-01 §5「nil の依存」: nil なら警告が出る ／ 揃っていれば出ない(在る条件と無い条件の両方)。
func TestWarnIfNil_WarnsOnlyWhenNil(t *testing.T) {
	logged := captureLog(t, func() { WarnIfNil("combo", "defaultPresetID", true) })
	if !strings.Contains(logged, NilDependencyMessage) {
		t.Fatalf("nil なのに警告が出ない: %q", logged)
	}
	for _, want := range []string{"service=combo", "dependency=defaultPresetID", "level=WARN"} {
		if !strings.Contains(logged, want) {
			t.Errorf("警告に %q が無い: %q", want, logged)
		}
	}

	logged = captureLog(t, func() { WarnIfNil("combo", "defaultPresetID", false) })
	if logged != "" {
		t.Errorf("揃っているのに警告が出た: %q", logged)
	}
}
