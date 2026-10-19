package config

import (
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
)

// ===========================================================================
// M53-02: [server] allowed_hosts(Host の許可リストへ名前を足す口)
// ===========================================================================

func TestParseAllowedHost_Accepts(t *testing.T) {
	cases := []struct {
		raw      string
		name     string
		wildcard bool
	}{
		{"mypc.local", "mypc.local", false},
		{"MyPC.Local", "mypc.local", false},
		{"localhost", "localhost", false},
		{"192.168.1.50", "192.168.1.50", false},
		{"::1", "::1", false},
		{"[::1]", "::1", false},
		{"[0:0:0:0:0:0:0:2]", "::2", false},
		{"*.app.github.dev", "app.github.dev", true},
		{"*.Example.COM", "example.com", true},
		{"xn--eckwd4c7c.xn--zckzah", "xn--eckwd4c7c.xn--zckzah", false},
	}
	for _, tc := range cases {
		name, wildcard, err := ParseAllowedHost(tc.raw)
		if err != nil {
			t.Errorf("%q: unexpected error %v", tc.raw, err)
			continue
		}
		if name != tc.name || wildcard != tc.wildcard {
			t.Errorf("%q: got (%q, %v), want (%q, %v)", tc.raw, name, wildcard, tc.name, tc.wildcard)
		}
	}
}

func TestParseAllowedHost_Rejects(t *testing.T) {
	for _, raw := range []string{
		"",
		"*",
		"*.",
		"*.com",             // 2 ラベル未満のワイルドカード(TLD まるごと)
		"*.*.example.com",   // 途中の *
		"foo.*.example.com", // 途中の *
		"*example.com",      // "*." でない
		"*.1.1.1",
		"*.192.168.1.1",                    // IP へのワイルドカード
		"http://mypc.local",                // スキーム
		"mypc.local:47318",                 // ポート
		"mypc.local/",                      // パス
		" mypc.local",                      // 空白
		"mypc.local.",                      // 末尾のドット
		"my_pc.local",                      // アンダースコア
		"-mypc.local",                      // 先頭のハイフン
		"[127.0.0.1]",                      // 角括弧の IPv4
		"[mypc.local]",                     // 角括弧の名前
		strings.Repeat("a", 64) + ".local", // 63 文字を超えるラベル
	} {
		if _, _, err := ParseAllowedHost(raw); err == nil {
			t.Errorf("%q: want error", raw)
		}
	}
}

func TestLoad_AllowedHosts(t *testing.T) {
	t.Setenv(EnvLogLevel, "")
	t.Setenv(EnvDBPath, "")
	t.Setenv(EnvPort, "")
	path := filepath.Join(t.TempDir(), "config.toml")
	body := "[server]\nmode = \"local\"\nport = 47318\nallowed_hosts = [\"*.app.github.dev\", \"mypc.local\"]\n"
	if err := os.WriteFile(path, []byte(body), 0o600); err != nil {
		t.Fatal(err)
	}
	cfg, err := Load(path)
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	if want := []string{"*.app.github.dev", "mypc.local"}; !slices.Equal(cfg.Server.AllowedHosts, want) {
		t.Errorf("AllowedHosts = %v, want %v", cfg.Server.AllowedHosts, want)
	}
}

func TestLoad_AllowedHosts_DefaultIsEmpty(t *testing.T) {
	if got := Default().Server.AllowedHosts; len(got) != 0 {
		t.Errorf("Default AllowedHosts = %v, want empty (D-1129: default must stay narrow)", got)
	}
}

func TestLoad_AllowedHosts_Invalid(t *testing.T) {
	t.Setenv(EnvLogLevel, "")
	t.Setenv(EnvDBPath, "")
	t.Setenv(EnvPort, "")
	path := filepath.Join(t.TempDir(), "config.toml")
	body := "[server]\nmode = \"local\"\nport = 47318\nallowed_hosts = [\"*\"]\n"
	if err := os.WriteFile(path, []byte(body), 0o600); err != nil {
		t.Fatal(err)
	}
	_, err := Load(path)
	if err == nil {
		t.Fatal("want error for allowed_hosts = [\"*\"]")
	}
	if !strings.Contains(err.Error(), "server.allowed_hosts") {
		t.Errorf("error should name the key: %v", err)
	}
}

// TestSave_OmitsEmptyAllowedHosts は、書いていない利用者の config.toml へ
// Save(PUT /api/config ・ポートの記録)が allowed_hosts の空行を書き足さないことを固定する。
func TestSave_OmitsEmptyAllowedHosts(t *testing.T) {
	path := filepath.Join(t.TempDir(), "config.toml")
	if err := Save(path, Default()); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(data), "allowed_hosts") {
		t.Errorf("empty allowed_hosts should not be written:\n%s", data)
	}

	cfg := Default()
	cfg.Server.AllowedHosts = []string{"mypc.local"}
	if err := Save(path, cfg); err != nil {
		t.Fatal(err)
	}
	data, err = os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(data), `allowed_hosts = ["mypc.local"]`) {
		t.Errorf("non-empty allowed_hosts should round-trip:\n%s", data)
	}
}
