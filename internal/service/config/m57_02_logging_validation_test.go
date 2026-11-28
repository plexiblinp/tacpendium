package config

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	appconfig "github.com/plexiblinp/tacpendium/internal/config"
)

// M57-02(監査 F-04): PUT /api/config のログの項目の検証 VAL-G01〜G04。
// ★着手前は、次の起動を止める値と、ログを DB ファイル ・config.toml へ書かせる値を受理していた。
// ★失敗時は config.toml を書かない(既存の検証と同じ)。

func issueFor(issues []ValidationIssue, field string) *ValidationIssue {
	for i := range issues {
		if issues[i].Field == field {
			return &issues[i]
		}
	}
	return nil
}

func newG(t *testing.T) (Service, string) {
	t.Helper()
	t.Setenv(appconfig.EnvDBPath, "") // 環境の上書きを外す(下の G03 が DB の実効パスを決めるため)
	configPath := filepath.Join(t.TempDir(), "config.toml")
	return NewService(defaultCfg(), configPath, noopResolver, nil, nil), configPath
}

func assertNotPersisted(t *testing.T, configPath string) {
	t.Helper()
	if _, err := os.Stat(configPath); !os.IsNotExist(err) {
		t.Error("config.toml should NOT have been written on validation failure")
	}
}

// VAL-G01: logging.level はログの初期化(parseLevel)の受ける値だけ。大小 ・前後の空白は問わない(正本と同じ)。
func TestM5702_G01_LoggingLevel(t *testing.T) {
	for _, tc := range []struct {
		level string
		ok    bool
	}{
		{"debug", true}, {"info", true}, {"warn", true}, {"warning", true}, {"error", true},
		{"INFO", true}, {" warn ", true}, {"", true},
		{"verbose", false}, {"trace", false}, {"fatal", false},
	} {
		t.Run(tc.level, func(t *testing.T) {
			svc, configPath := newG(t)
			level := tc.level
			_, _, issues, _, err := svc.Update(UpdateRequest{Logging: &LoggingUpdate{Level: &level}})
			if err != nil {
				t.Fatalf("Update: %v", err)
			}
			if got := issueFor(issues, "logging.level") == nil; got != tc.ok {
				t.Fatalf("accepted = %v, want %v(issues=%+v)", got, tc.ok, issues)
			}
			if !tc.ok {
				assertNotPersisted(t, configPath)
			}
		})
	}
}

// VAL-G02: logging.file が空(空白だけ)は ERROR。
func TestM5702_G02_LoggingFileEmpty(t *testing.T) {
	for _, file := range []string{"", "   "} {
		svc, configPath := newG(t)
		f := file
		_, _, issues, _, err := svc.Update(UpdateRequest{Logging: &LoggingUpdate{File: &f}})
		if err != nil {
			t.Fatalf("Update: %v", err)
		}
		is := issueFor(issues, "logging.file")
		if is == nil || !strings.Contains(is.Message, "empty") {
			t.Fatalf("file=%q: issues = %+v, want logging.file empty", file, issues)
		}
		assertNotPersisted(t, configPath)
	}
}

// VAL-G03: logging.file が DB ファイル(と付随ファイル)・config.toml と同じパスなら ERROR。
// ★正規化した絶対パスで比べる(. や .. を含む書き方でも同じファイルなら止まる)。
// ★パスは相対で書く——テスト用の一時ディレクトリの絶対パスは既存の管轄の検証
// (appconfig.ValidateDataPath)が別の理由で止めるため、G03 の判定を観測できない。
// go test の下では AppBaseDir(ログの基準)と作業ディレクトリ(DB の基準)が同じである。
func TestM5702_G03_LoggingFileCollision(t *testing.T) {
	const dbPath = "m5702-data/tacpendium.db"
	const relConfig = "m5702-data/config.toml"
	cases := []struct {
		name       string
		configPath string // 空なら一時ディレクトリ(重ならない)
		logFile    string
		want       string // "" = 通る
	}{
		{"db", "", dbPath, "database file"},
		{"db-not-clean", "", "m5702-data/./sub/../tacpendium.db", "database file"},
		{"db-wal", "", dbPath + "-wal", "database file"},
		{"db-shm", "", dbPath + "-shm", "database file"},
		{"db-journal", "", dbPath + "-journal", "database file"},
		{"config", relConfig, relConfig, "config file"},
		{"other", "", "logs/m5702-other.log", ""},
		{"sibling-name", "", dbPath + ".log", ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Setenv(appconfig.EnvDBPath, "")
			configPath := tc.configPath
			if configPath == "" {
				configPath = filepath.Join(t.TempDir(), "config.toml")
			}
			svc := NewService(defaultCfg(), configPath, noopResolver, nil, nil)
			db, lf := dbPath, tc.logFile
			_, _, issues, _, err := svc.Update(UpdateRequest{
				Database: &DatabaseUpdate{Path: &db},
				Logging:  &LoggingUpdate{File: &lf},
			})
			if err != nil {
				t.Fatalf("Update: %v", err)
			}
			if tc.want == "" {
				if len(issues) != 0 {
					t.Fatalf("重ならないのに止まった: %+v", issues)
				}
				return
			}
			if len(issues) != 1 || issues[0].Field != "logging.file" || !strings.Contains(issues[0].Message, tc.want) {
				t.Fatalf("issues = %+v, want only logging.file → %s", issues, tc.want)
			}
			assertNotPersisted(t, configPath)
		})
	}
}

// VAL-G03: 環境変数 TACPENDIUM_DB_PATH の DB(次の起動で実際に開くもの)とも比べる。
func TestM5702_G03_ComparesEnvDBPath(t *testing.T) {
	svc, _ := newG(t)
	t.Setenv(appconfig.EnvDBPath, "m5702-env/env.db")
	lf := "m5702-env/env.db"
	_, _, issues, _, err := svc.Update(UpdateRequest{Logging: &LoggingUpdate{File: &lf}})
	if err != nil {
		t.Fatalf("Update: %v", err)
	}
	if len(issues) != 1 || issues[0].Field != "logging.file" || !strings.Contains(issues[0].Message, "database file") {
		t.Fatalf("環境変数の DB と同じパスなのに通った(または別の理由で止まった): %+v", issues)
	}
}

// VAL-G04: サイズ類は 0 以上(0 は lumberjack の既定に倒れるだけで起動は止まらない)。
func TestM5702_G04_LoggingSizesNonNegative(t *testing.T) {
	neg, zero := -1, 0
	for _, tc := range []struct {
		field string
		req   func(v *int) *LoggingUpdate
	}{
		{"logging.maxSizeMb", func(v *int) *LoggingUpdate { return &LoggingUpdate{MaxSizeMB: v} }},
		{"logging.maxBackups", func(v *int) *LoggingUpdate { return &LoggingUpdate{MaxBackups: v} }},
		{"logging.maxAgeDays", func(v *int) *LoggingUpdate { return &LoggingUpdate{MaxAgeDays: v} }},
	} {
		t.Run(tc.field, func(t *testing.T) {
			svc, configPath := newG(t)
			_, _, issues, _, err := svc.Update(UpdateRequest{Logging: tc.req(&neg)})
			if err != nil {
				t.Fatalf("Update: %v", err)
			}
			if issueFor(issues, tc.field) == nil {
				t.Fatalf("負の値が通った: %+v", issues)
			}
			assertNotPersisted(t, configPath)

			_, _, issues, _, err = svc.Update(UpdateRequest{Logging: tc.req(&zero)})
			if err != nil || len(issues) != 0 {
				t.Fatalf("0 が通らない: err=%v issues=%+v", err, issues)
			}
		})
	}
}
