package datadir

import (
	"os"
	"path/filepath"
	"testing"
	"time"
)

// M49-02: 「小さく表示する」(畳む)の保存と読み出し。

func TestCollapseAppUpdate_RoundTrip(t *testing.T) {
	dir := t.TempDir()
	if _, ok, err := ReadAppUpdateNotice(dir); err != nil || ok {
		t.Fatalf("初期状態: ok=%v err=%v, want ok=false err=nil", ok, err)
	}
	now := time.Date(2026, 10, 2, 12, 0, 0, 0, time.UTC)
	if err := CollapseAppUpdate(dir, "0.3.0", now); err != nil {
		t.Fatalf("collapse: %v", err)
	}
	if _, err := os.Stat(filepath.Join(dir, ".app-update-notice.json")); err != nil {
		t.Errorf("告知ファイルが作られていない: %v", err)
	}
	n, ok, err := ReadAppUpdateNotice(dir)
	if err != nil || !ok || n.CollapsedVersion != "0.3.0" || !n.At.Equal(now) {
		t.Fatalf("read: n=%+v ok=%v err=%v", n, ok, err)
	}

	// 上書きされる(最後に畳んだ版だけを持つ)。
	if err := CollapseAppUpdate(dir, "0.4.0", now); err != nil {
		t.Fatalf("collapse 2: %v", err)
	}
	if n, _, _ := ReadAppUpdateNotice(dir); n.CollapsedVersion != "0.4.0" {
		t.Fatalf("上書き後 = %q, want 0.4.0", n.CollapsedVersion)
	}

	if err := RemoveAppUpdateNotice(dir); err != nil {
		t.Fatalf("remove: %v", err)
	}
	if _, ok, _ := ReadAppUpdateNotice(dir); ok {
		t.Fatal("remove の後も残っている")
	}
	// ★無いものを消してもエラーにしない。
	if err := RemoveAppUpdateNotice(dir); err != nil {
		t.Fatalf("remove 2 回目: %v", err)
	}
}

// ★壊れた JSON・空の版は「畳んでいない」として扱う(大きいバナーが出る安全側)。
func TestReadAppUpdateNotice_BrokenFileIsNotCollapsed(t *testing.T) {
	for name, body := range map[string]string{
		"壊れた JSON": "{not json",
		"空の版":      `{"collapsedVersion":""}`,
	} {
		t.Run(name, func(t *testing.T) {
			dir := t.TempDir()
			if err := os.WriteFile(filepath.Join(dir, ".app-update-notice.json"), []byte(body), 0o644); err != nil {
				t.Fatal(err)
			}
			if _, ok, err := ReadAppUpdateNotice(dir); err != nil || ok {
				t.Fatalf("ok=%v err=%v, want ok=false err=nil", ok, err)
			}
		})
	}
}
