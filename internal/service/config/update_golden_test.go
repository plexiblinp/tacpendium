package config

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net"
	"os"
	"path/filepath"
	"strings"
	"testing"

	appconfig "github.com/plexiblinp/tacpendium/internal/config"
)

// updateGoldenPath は TestConfigUpdateGolden の凍結先である(M52-13 段 0)。
//
// ★期待値は分割する前の実装で作った。分割(振る舞いを変えない)の後に書き直してはならない。
// 意図して振る舞いを変えるサブでは赤になるのが正しい。そのときだけ
// TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/service/config/ -run TestConfigUpdateGolden
// で書き直し、差分を読んで変えたい所だけが変わったことを完了報告に書く。
const updateGoldenPath = "testdata/update_golden.json"

// 着手前の config.toml の状態。
const (
	fileAbsent   = "absent"   // ファイルが無い(初回起動)
	fileValid    = "valid"    // diskMod を当てた Default() を Save で書いたもの
	fileBroken   = "broken"   // TOML として読めない中身
	fileIsDir    = "dir"      // configPath がディレクトリ
	fileNoParent = "noparent" // configPath の親ディレクトリが無い
)

// presetExists / onDefaultPresetChanged のスタブの振る舞い。
const (
	stubNil     = "nil"
	stubOK      = "ok"
	stubMissing = "missing" // presetExists だけ: 存在しない
	stubError   = "error"
)

// envUnset は環境変数を「未設定」にする印である(空文字の設定とは別)。
const envUnset = "<unset>"

type updateGoldenCase struct {
	name       string
	initial    func(*appconfig.Config) // 実行時の cfg(Default() へ当てる)。nil なら Default() のまま
	file       string
	diskMod    func(*appconfig.Config) // file == fileValid のときのディスク上の値
	env        map[string]string       // EnvPort / EnvDBPath / EnvLogLevel。書かない名前は envUnset
	exists     string
	onChanged  string
	resolverIP string // 空なら失敗する resolver
	req        UpdateRequest
}

type updateGoldenReturn struct {
	Config          *appconfig.Config
	Network         NetworkInfo
	Issues          []ValidationIssue
	RestartRequired bool
	Err             string
}

type updateGoldenOutput struct {
	Name           string
	Request        UpdateRequest
	Calls          []string
	Return         updateGoldenReturn
	FileAfter      string
	TmpExists      bool
	MemoryAfter    appconfig.Config
	SecurityAfter  appconfig.SecurityConfig
	PresetIDAfter  int64
	Logs           string
	FileAtCallback string `json:",omitempty"`
}

func gStr(v string) *string { return &v }
func gInt(v int) *int       { return &v }
func gI64(v int64) *int64   { return &v }
func gBool(v bool) *bool    { return &v }

const goldenHash = "pbkdf2-sha256$600000$c2FsdA$ZGVyaXZlZA"

func withHash(c *appconfig.Config) { c.Security.PasswordHash = goldenHash }

func allEnv(port, dbPath, level string) map[string]string {
	return map[string]string{
		appconfig.EnvPort:     port,
		appconfig.EnvDBPath:   dbPath,
		appconfig.EnvLogLevel: level,
	}
}

func updateGoldenCases() []updateGoldenCase {
	diskDev := func(c *appconfig.Config) {
		c.Server.Port = 47590
		c.Database.Path = "data/dev.db"
		c.Logging.Level = "warn"
		c.Defaults.CharacterID = 2
	}
	envRuntime := func(c *appconfig.Config) {
		diskDev(c)
		c.Server.Port = 47390
		c.Database.Path = "web/e2e/.tmp/tacpendium-e2e.db"
		c.Logging.Level = "debug"
	}
	return []updateGoldenCase{
		// --- 何も変えない ・項目ごとの変更 ---
		{name: "empty-request", file: fileAbsent},
		{name: "sections-present-fields-nil", file: fileAbsent, req: UpdateRequest{
			Server: &ServerUpdate{}, Database: &DatabaseUpdate{}, Logging: &LoggingUpdate{},
			Security: &SecurityUpdate{}, Defaults: &DefaultsUpdate{},
		}},
		{name: "server-mode-lan-restart", file: fileAbsent, resolverIP: "192.168.1.100",
			req: UpdateRequest{Server: &ServerUpdate{Mode: gStr("lan")}}},
		{name: "server-mode-same-no-restart", file: fileAbsent,
			req: UpdateRequest{Server: &ServerUpdate{Mode: gStr("local")}}},
		{name: "server-port-lan-url-uses-new-port", file: fileAbsent, resolverIP: "10.0.0.5",
			initial: func(c *appconfig.Config) { c.Server.Mode = "lan" },
			req:     UpdateRequest{Server: &ServerUpdate{Port: gInt(49001)}}},
		{name: "lan-resolver-failure-logs-warn", file: fileAbsent,
			initial: func(c *appconfig.Config) { c.Server.Mode = "lan" },
			req:     UpdateRequest{Defaults: &DefaultsUpdate{CharacterID: gI64(4)}}},
		{name: "database-path-restart", file: fileAbsent,
			req: UpdateRequest{Database: &DatabaseUpdate{Path: gStr("data/relocated.db")}}},
		{name: "logging-all-fields", file: fileAbsent, req: UpdateRequest{Logging: &LoggingUpdate{
			Level: gStr("debug"), File: gStr("logs/other.log"), MaxSizeMB: gInt(5), MaxBackups: gInt(2), MaxAgeDays: gInt(7),
		}}},
		{name: "logging-file-only-restart", file: fileAbsent,
			req: UpdateRequest{Logging: &LoggingUpdate{File: gStr("logs/moved.log")}}},
		{name: "logging-rotation-only-no-restart", file: fileAbsent,
			req: UpdateRequest{Logging: &LoggingUpdate{MaxSizeMB: gInt(1), MaxBackups: gInt(0), MaxAgeDays: gInt(90)}}},
		{name: "defaults-character", file: fileAbsent,
			req: UpdateRequest{Defaults: &DefaultsUpdate{CharacterID: gI64(5)}}},
		{name: "all-sections-at-once", file: fileValid, diskMod: diskDev, resolverIP: "192.168.0.9",
			initial: func(c *appconfig.Config) { diskDev(c); withHash(c) },
			exists:  stubOK, onChanged: stubOK,
			req: UpdateRequest{
				Server:   &ServerUpdate{Mode: gStr("lan"), Port: gInt(48000)},
				Database: &DatabaseUpdate{Path: gStr("data/all.db")},
				Logging:  &LoggingUpdate{Level: gStr("error"), File: gStr("logs/all.log"), MaxSizeMB: gInt(3), MaxBackups: gInt(4), MaxAgeDays: gInt(5)},
				Security: &SecurityUpdate{PasswordEnabled: gBool(true)},
				Defaults: &DefaultsUpdate{CharacterID: gI64(8), PresetID: gI64(6)},
			}},

		// --- 入場ゲート(パスワード) ---
		{name: "security-enable-with-hash", file: fileAbsent, initial: withHash,
			req: UpdateRequest{Security: &SecurityUpdate{PasswordEnabled: gBool(true)}}},
		{name: "security-enable-without-hash", file: fileAbsent,
			req: UpdateRequest{Security: &SecurityUpdate{PasswordEnabled: gBool(true)}}},
		{name: "security-disable", file: fileAbsent,
			initial: func(c *appconfig.Config) { withHash(c); c.Security.PasswordEnabled = true },
			req:     UpdateRequest{Security: &SecurityUpdate{PasswordEnabled: gBool(false)}}},
		{name: "security-inconsistent-unrelated-change", file: fileAbsent,
			initial: func(c *appconfig.Config) { c.Security.PasswordEnabled = true },
			req:     UpdateRequest{Logging: &LoggingUpdate{Level: gStr("warn")}}},
		{name: "security-inconsistent-explicit-true", file: fileAbsent,
			initial: func(c *appconfig.Config) { c.Security.PasswordEnabled = true },
			req:     UpdateRequest{Security: &SecurityUpdate{PasswordEnabled: gBool(true)}}},

		// --- 既定プリセットの切り替え ---
		{name: "preset-switch-exists-callback-ok", file: fileAbsent, exists: stubOK, onChanged: stubOK,
			req: UpdateRequest{Defaults: &DefaultsUpdate{PresetID: gI64(3)}}},
		{name: "preset-switch-no-exists-func", file: fileAbsent, exists: stubNil, onChanged: stubOK,
			req: UpdateRequest{Defaults: &DefaultsUpdate{PresetID: gI64(3)}}},
		{name: "preset-switch-no-callback", file: fileAbsent, exists: stubOK, onChanged: stubNil,
			req: UpdateRequest{Defaults: &DefaultsUpdate{PresetID: gI64(3)}}},
		{name: "preset-switch-missing", file: fileAbsent, exists: stubMissing, onChanged: stubOK,
			req: UpdateRequest{Defaults: &DefaultsUpdate{PresetID: gI64(9)}}},
		{name: "preset-switch-exists-error", file: fileAbsent, exists: stubError, onChanged: stubOK,
			req: UpdateRequest{Defaults: &DefaultsUpdate{PresetID: gI64(9)}}},
		{name: "preset-same-not-checked", file: fileAbsent, exists: stubError, onChanged: stubError,
			initial: func(c *appconfig.Config) { c.Defaults.PresetID = 4 },
			req:     UpdateRequest{Defaults: &DefaultsUpdate{PresetID: gI64(4)}}},
		{name: "preset-switch-callback-error-after-persist", file: fileAbsent, exists: stubOK, onChanged: stubError,
			req: UpdateRequest{Defaults: &DefaultsUpdate{PresetID: gI64(3)}}},
		{name: "preset-switch-with-other-issue-no-callback", file: fileAbsent, exists: stubOK, onChanged: stubOK,
			req: UpdateRequest{
				Server:   &ServerUpdate{Mode: gStr("wan")},
				Defaults: &DefaultsUpdate{PresetID: gI64(3)},
			}},

		// --- 課題が同じ issues へ重なる(validateConfig ・実在 ・パスワード) ---
		{name: "overlap-every-stage", file: fileValid, diskMod: diskDev, exists: stubMissing, onChanged: stubOK,
			req: UpdateRequest{
				Server:   &ServerUpdate{Mode: gStr("bogus"), Port: gInt(0)},
				Database: &DatabaseUpdate{Path: gStr("../../victim.db")},
				Logging:  &LoggingUpdate{File: gStr("../escape.log")},
				Security: &SecurityUpdate{PasswordEnabled: gBool(true)},
				Defaults: &DefaultsUpdate{CharacterID: gI64(0), PresetID: gI64(0)},
			}},
		{name: "overlap-preset-missing-and-password", file: fileAbsent, exists: stubMissing, onChanged: stubOK,
			req: UpdateRequest{
				Security: &SecurityUpdate{PasswordEnabled: gBool(true)},
				Defaults: &DefaultsUpdate{PresetID: gI64(12)},
			}},
		{name: "overlap-range-and-password-no-exists-func", file: fileAbsent, exists: stubNil,
			req: UpdateRequest{
				Server:   &ServerUpdate{Port: gInt(70000)},
				Security: &SecurityUpdate{PasswordEnabled: gBool(true)},
				Defaults: &DefaultsUpdate{PresetID: gI64(-1)},
			}},

		// --- 環境変数の上書き中 ---
		{name: "env-all-set-existing-file", file: fileValid, diskMod: diskDev, initial: envRuntime,
			env: allEnv("47390", "web/e2e/.tmp/tacpendium-e2e.db", "debug"),
			req: UpdateRequest{
				Server:   &ServerUpdate{Port: gInt(47400)},
				Database: &DatabaseUpdate{Path: gStr("data/changed.db")},
				Logging:  &LoggingUpdate{Level: gStr("error")},
				Defaults: &DefaultsUpdate{CharacterID: gI64(5)},
			}},
		{name: "env-all-set-file-absent", file: fileAbsent, initial: envRuntime,
			env: allEnv("47390", "web/e2e/.tmp/tacpendium-e2e.db", "debug"),
			req: UpdateRequest{Defaults: &DefaultsUpdate{CharacterID: gI64(6)}}},
		{name: "env-port-only", file: fileValid, diskMod: diskDev, initial: envRuntime,
			env: map[string]string{appconfig.EnvPort: "47390"},
			req: UpdateRequest{Logging: &LoggingUpdate{Level: gStr("info")}}},
		{name: "env-empty-strings-not-override", file: fileValid, diskMod: diskDev, initial: envRuntime,
			env: allEnv("", "  ", ""),
			req: UpdateRequest{Defaults: &DefaultsUpdate{CharacterID: gI64(7)}}},
		{name: "env-invalid-port-not-override", file: fileValid, diskMod: diskDev, initial: envRuntime,
			env: map[string]string{appconfig.EnvPort: "not-a-port"},
			req: UpdateRequest{Defaults: &DefaultsUpdate{CharacterID: gI64(7)}}},
		{name: "env-set-broken-file-decode-error", file: fileBroken, initial: envRuntime,
			env: map[string]string{appconfig.EnvLogLevel: "debug"},
			req: UpdateRequest{Defaults: &DefaultsUpdate{CharacterID: gI64(3)}}},
		{name: "env-set-path-is-dir-read-error", file: fileIsDir, initial: envRuntime,
			env: map[string]string{appconfig.EnvDBPath: "x.db"},
			req: UpdateRequest{Defaults: &DefaultsUpdate{CharacterID: gI64(3)}}},
		{name: "env-set-preset-switch-callback-sees-file", file: fileValid, diskMod: diskDev, initial: envRuntime,
			env:    allEnv("47390", "web/e2e/.tmp/tacpendium-e2e.db", "debug"),
			exists: stubOK, onChanged: stubOK,
			req: UpdateRequest{Defaults: &DefaultsUpdate{PresetID: gI64(2)}}},

		// --- 書き戻しの失敗 ---
		{name: "save-fails-path-is-dir", file: fileIsDir, exists: stubOK, onChanged: stubOK,
			req: UpdateRequest{Defaults: &DefaultsUpdate{PresetID: gI64(5)}}},
		{name: "save-fails-no-parent", file: fileNoParent, exists: stubOK, onChanged: stubOK,
			req: UpdateRequest{Server: &ServerUpdate{Mode: gStr("lan")}, Defaults: &DefaultsUpdate{PresetID: gI64(5)}}},
		{name: "validation-failure-keeps-existing-file", file: fileValid, diskMod: diskDev,
			initial: diskDev,
			req:     UpdateRequest{Server: &ServerUpdate{Port: gInt(-5)}}},
	}
}

// runUpdateGoldenCase は 1 ケースを新しい service で回し、観測できる結果をすべて記録する。
func runUpdateGoldenCase(t *testing.T, gc updateGoldenCase) updateGoldenOutput {
	t.Helper()
	out := updateGoldenOutput{Name: gc.name, Request: gc.req, Calls: []string{}}

	t.Run(gc.name, func(t *testing.T) {
		dir := t.TempDir()
		norm := func(s string) string { return strings.ReplaceAll(s, dir, "<dir>") }

		for _, name := range []string{appconfig.EnvPort, appconfig.EnvDBPath, appconfig.EnvLogLevel} {
			v, ok := gc.env[name]
			if !ok {
				v = envUnset
			}
			t.Setenv(name, "")
			if v == envUnset {
				if err := os.Unsetenv(name); err != nil { // t.Setenv の後に外す＝「未設定」(E-859)
					t.Fatalf("unset %s: %v", name, err)
				}
			} else if err := os.Setenv(name, v); err != nil {
				t.Fatalf("set %s: %v", name, err)
			}
		}

		configPath := filepath.Join(dir, "config.toml")
		switch gc.file {
		case fileAbsent:
		case fileValid:
			disk := appconfig.Default()
			if gc.diskMod != nil {
				gc.diskMod(disk)
			}
			if err := appconfig.Save(configPath, disk); err != nil {
				t.Fatal(err)
			}
		case fileBroken:
			if err := os.WriteFile(configPath, []byte("[server\nmode = = \n"), 0o600); err != nil {
				t.Fatal(err)
			}
		case fileIsDir:
			if err := os.Mkdir(configPath, 0o755); err != nil {
				t.Fatal(err)
			}
		case fileNoParent:
			configPath = filepath.Join(dir, "missing", "config.toml")
		default:
			t.Fatalf("unknown file state %q", gc.file)
		}
		readFile := func() string {
			data, err := os.ReadFile(configPath)
			if err != nil {
				return "<unreadable>"
			}
			return string(data)
		}

		cfg := appconfig.Default()
		if gc.initial != nil {
			gc.initial(cfg)
		}

		var presetExists PresetExistsFunc
		switch gc.exists {
		case "", stubNil:
		case stubOK, stubMissing, stubError:
			mode := gc.exists
			presetExists = func(id int64) (bool, error) {
				out.Calls = append(out.Calls, fmt.Sprintf("presetExists(%d)", id))
				switch mode {
				case stubError:
					return false, errors.New("db down")
				case stubMissing:
					return false, nil
				}
				return true, nil
			}
		}
		var onChanged DefaultPresetChangedFunc
		switch gc.onChanged {
		case "", stubNil:
		case stubOK, stubError:
			mode := gc.onChanged
			onChanged = func(id int64) error {
				out.Calls = append(out.Calls, fmt.Sprintf("onDefaultPresetChanged(%d)", id))
				out.FileAtCallback = readFile()
				if mode == stubError {
					return errors.New("recompute failed")
				}
				return nil
			}
		}
		resolver := LanIpResolver(func() (net.IP, error) { return nil, errors.New("no LAN IP") })
		if gc.resolverIP != "" {
			ip := gc.resolverIP
			resolver = func() (net.IP, error) { return net.ParseIP(ip), nil }
		}

		var logBuf bytes.Buffer
		prev := slog.Default()
		slog.SetDefault(slog.New(slog.NewTextHandler(&logBuf, &slog.HandlerOptions{
			ReplaceAttr: func(_ []string, a slog.Attr) slog.Attr {
				if a.Key == slog.TimeKey {
					return slog.Attr{}
				}
				return a
			},
		})))
		svc := NewService(cfg, configPath, resolver, presetExists, onChanged)
		logBuf.Reset() // NewService の nil 警告は本 golden の対象外(Update の出力だけを見る)

		updated, network, issues, restart, err := svc.Update(gc.req)
		slog.SetDefault(prev)

		out.Return = updateGoldenReturn{Config: updated, Network: network, Issues: issues, RestartRequired: restart}
		if err != nil {
			out.Return.Err = norm(err.Error())
		}
		if fi, statErr := os.Stat(configPath); statErr != nil {
			out.FileAfter = "<absent>"
		} else if fi.IsDir() {
			out.FileAfter = "<directory>"
		} else {
			out.FileAfter = readFile()
		}
		if _, statErr := os.Stat(configPath + ".tmp"); statErr == nil {
			out.TmpExists = true
		}
		mem, _, _, _ := svc.Get()
		out.MemoryAfter = *mem
		out.SecurityAfter = svc.Security()
		out.PresetIDAfter = svc.DefaultPresetID()
		out.Logs = norm(logBuf.String())
	})
	return out
}

// TestConfigUpdateGolden は Update の結果全体を凍結する(M52-13 段 0)。
//
// 凍結するもの: 返り値の全部(設定 ・LAN の情報 ・課題の列と順 ・再起動の要否 ・誤りの文言)／
// 書き戻した config.toml のバイト ／ 一時ファイルの残り ／ 更新後のメモリ上の設定 ／
// 実在検査と切り替え時の再計算の呼ぶ順と、再計算の時点のファイルの中身 ／ ログ。
func TestConfigUpdateGolden(t *testing.T) {
	cases := updateGoldenCases()
	outs := make([]updateGoldenOutput, 0, len(cases))
	for _, gc := range cases {
		outs = append(outs, runUpdateGoldenCase(t, gc))
	}
	got, err := json.MarshalIndent(outs, "", "  ")
	if err != nil {
		t.Fatal(err)
	}
	got = append(got, '\n')

	if os.Getenv("TACPENDIUM_UPDATE_GOLDEN") == "1" {
		if err := os.MkdirAll(filepath.Dir(updateGoldenPath), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(updateGoldenPath, got, 0o644); err != nil {
			t.Fatal(err)
		}
		t.Logf("golden を書き直した: %s", updateGoldenPath)
		return
	}

	want, err := os.ReadFile(updateGoldenPath)
	if err != nil {
		t.Fatalf("golden を読めない(TACPENDIUM_UPDATE_GOLDEN=1 で作る): %v", err)
	}
	if bytes.Equal(got, want) {
		return
	}
	var wantOuts []updateGoldenOutput
	if err := json.Unmarshal(want, &wantOuts); err != nil {
		t.Fatalf("golden を解釈できない: %v", err)
	}
	if len(wantOuts) != len(outs) {
		t.Fatalf("ケースの数が変わった: got %d, want %d", len(outs), len(wantOuts))
	}
	for i := range outs {
		g, _ := json.MarshalIndent(outs[i], "", "  ")
		w, _ := json.MarshalIndent(wantOuts[i], "", "  ")
		if !bytes.Equal(g, w) {
			t.Errorf("ケース %q が golden と違う:\n--- got\n%s\n--- want\n%s", outs[i].Name, g, w)
		}
	}
	if !t.Failed() {
		t.Errorf("golden とバイトが違う(ケースごとの差は無い。整形の差を疑う)")
	}
}
