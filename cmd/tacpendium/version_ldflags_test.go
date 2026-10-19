package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
	"time"

	healthapi "github.com/plexiblinp/tacpendium/internal/api/health"
)

// versionSymbol は -X で上書きする変数の完全修飾名(M49-01)。
const versionSymbol = "github.com/plexiblinp/tacpendium/internal/api/health.Version"

// versionRefInLdflags は Makefile のレシピ行で、-ldflags="…" の引用の中に
// $(VERSION_LDFLAGS) が在ることを見る(引用の外に書いても go build へは渡らない)。
var versionRefInLdflags = regexp.MustCompile(`-ldflags="[^"]*\$\(VERSION_LDFLAGS\)[^"]*"`)

// versionLdflagsLine は VERSION_LDFLAGS の定義行を掴む。
var versionLdflagsLine = regexp.MustCompile(`(?m)^VERSION_LDFLAGS[ \t]*:?=[ \t]*(.*)$`)

// buildAllPrereqs は build-all の前提の並び(＝配布物を作るレシピ)を掴む。
var buildAllPrereqs = regexp.MustCompile(`(?m)^build-all:[ \t]*([^\n]*)$`)

// localRecipesPassingVersion は配布物ではないが、同じ版の出所を通す形に揃えてある手元用のレシピ(M49-01)。
// ★配布物を作るレシピはここに書かない —— build-all の前提から導く(レビュー 低-3)。
//
//	⇒ 配布レシピが増えても(例: linux arm64)、build-all に足した時点で本テストの対象に入る。
var localRecipesPassingVersion = []string{"build", "build-debug"}

// TestMakefileRecipesPassVersion は版を埋め込む指定が配布レシピから外れていないことを見る(M49-01)。
//
// ★★門の型は windows_gui_link_test.go と同じ —— 正本は Makefile であり、本テストはそこから読む。
// ★赤くなるのは次の 3 つ:
//
//	(1) VERSION_LDFLAGS の行が無い / health.Version を -X していない
//	(2) 配布レシピ(build-all の前提)か手元用レシピのどれかが -ldflags="…" の中で
//	    $(VERSION_LDFLAGS) を渡さなくなった
//	    ⇒ そのレシピで作った配布物は既定値(0.0.0-dev)を名乗り、リリースの照合の段は
//	      linux しか起動できないため、windows / darwin の取りこぼしはここでしか捕まらない。
//	(3) 1 つの go build に -ldflags が 2 回以上ある(後の指定が前を上書きする＝レビュー 中-1)
func TestMakefileRecipesPassVersion(t *testing.T) {
	body, err := os.ReadFile(filepath.Join(repoRootDir(t), "Makefile"))
	if err != nil {
		t.Fatalf("Makefile を読めない: %v", err)
	}

	m := versionLdflagsLine.FindSubmatch(body)
	if m == nil {
		t.Fatal("Makefile に VERSION_LDFLAGS の行が無い")
	}
	if def := string(m[1]); !strings.Contains(def, "-X "+versionSymbol+"=$(") {
		t.Errorf("VERSION_LDFLAGS が %s を -X していない: %q", versionSymbol, def)
	}

	pm := buildAllPrereqs.FindSubmatch(body)
	if pm == nil {
		t.Fatal("Makefile に build-all の行が無い")
	}
	dist := strings.Fields(string(pm[1]))
	if len(dist) == 0 {
		t.Fatal("build-all に前提(配布レシピ)が無い")
	}

	for _, target := range append(dist, localRecipesPassingVersion...) {
		recipe := recipeBody(t, body, target)
		for _, line := range strings.Split(recipe, "\n") {
			if !strings.Contains(line, "go build") {
				continue
			}
			if !versionRefInLdflags.MatchString(line) {
				t.Errorf("%s の go build が -ldflags=\"…\" の中で $(VERSION_LDFLAGS) を渡していない:\n%s", target, line)
			}
			// ★★-ldflags は 1 つの go build に 1 回だけ(レビュー 中-1)。go build は後の -ldflags で
			//   前を丸ごと上書きする。⇒ `-ldflags="$(WINDOWS_GUI_LDFLAGS)" -ldflags="$(VERSION_LDFLAGS)"`
			//   と分けて書くと、配布 exe は CUI(黒窓)へ戻るのに、windows_gui_link_test.go の
			//   strings.Contains も上の照合も緑のまま通る(実測＝subsystem 3)。順を逆にすると
			//   今度は版が落ちて Windows 版だけが既定値を名乗る。
			if n := strings.Count(line, "-ldflags"); n != 1 {
				t.Errorf("%s の go build に -ldflags が %d 回ある(1 回にまとめること。後の指定が前を上書きする):\n%s", target, n, line)
			}
		}
	}
}

// recipeBody は Makefile から target のレシピ(タブで始まる行の連なり)を返す。
func recipeBody(t *testing.T, makefile []byte, target string) string {
	t.Helper()
	re := regexp.MustCompile(`(?m)^` + regexp.QuoteMeta(target) + `:[^\n]*\n((?:\t[^\n]*\n)+)`)
	m := re.FindSubmatch(makefile)
	if m == nil {
		t.Fatalf("Makefile に %s のレシピが無い", target)
	}
	if !strings.Contains(string(m[1]), "go build") {
		t.Fatalf("%s のレシピに go build が無い:\n%s", target, m[1])
	}
	return string(m[1])
}

// TestBuiltBinaryReportsVersion は実際にリンクしたバイナリが /api/health で名乗る版を見る
// (M49-01 §5。在る条件と無い条件の両方)。
//
// ★-X は対象の名前を打ち間違えてもリンカが何も言わない(黙って無視される)。⇒ 名前の正しさは
// 文字列の照合では確かめられず、実際にリンクして起動する以外に確かめる経路が無い。
func TestBuiltBinaryReportsVersion(t *testing.T) {
	if testing.Short() {
		t.Skip("-short: バイナリをリンクして起動するため省く")
	}
	root := repoRootDir(t)

	cases := []struct {
		name    string
		ldflags string
		want    string
	}{
		{"版を渡したビルド", "-X " + versionSymbol + "=9.9.9-test", "9.9.9-test"},
		{"版を渡さないビルド", "", healthapi.DefaultVersion},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			dir := t.TempDir()
			bin := filepath.Join(dir, "tacpendium-version-probe")
			args := []string{"build", "-o", bin}
			if tc.ldflags != "" {
				args = append(args, "-ldflags="+tc.ldflags)
			}
			args = append(args, "./cmd/tacpendium")
			build := exec.Command("go", args...)
			build.Dir = root
			if out, err := build.CombinedOutput(); err != nil {
				t.Fatalf("go %s: %v\n%s", strings.Join(args, " "), err, out)
			}

			if got := healthVersionOf(t, bin, dir); got != tc.want {
				t.Errorf("/api/health の version = %q, want %q", got, tc.want)
			}
		})
	}
}

// healthVersionOf は bin を一時の設定・DB・空きポートで起動し、/api/health の version を返す。
func healthVersionOf(t *testing.T, bin, dir string) string {
	t.Helper()
	port := freeTCPPort(t)

	// ★[update_check] だけを書いた設定(他は既定値)。起動時の更新の確認(M49-02)を切り、
	// 本物の GitHub へ通信しない(本番ビルドには問い合わせ先を差し替える口が無い)。
	configPath := filepath.Join(dir, "config.toml")
	if err := os.WriteFile(configPath, []byte("[update_check]\nenabled = false\n"), 0o600); err != nil {
		t.Fatal(err)
	}

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	cmd := exec.CommandContext(ctx, bin)
	cmd.Dir = dir
	cmd.Env = append(os.Environ(),
		"TACPENDIUM_CONFIG_PATH="+configPath,
		"TACPENDIUM_DB_PATH="+filepath.Join(dir, "probe.db"),
		fmt.Sprintf("TACPENDIUM_PORT=%d", port),
	)
	var logs strings.Builder
	cmd.Stdout = &logs
	cmd.Stderr = &logs
	if err := cmd.Start(); err != nil {
		t.Fatalf("起動できない: %v", err)
	}
	defer func() {
		cancel()
		_ = cmd.Wait()
	}()

	url := fmt.Sprintf("http://127.0.0.1:%d/api/health", port)
	client := &http.Client{Timeout: 2 * time.Second}
	deadline := time.Now().Add(60 * time.Second)
	for time.Now().Before(deadline) {
		resp, err := client.Get(url)
		if err == nil {
			var body healthapi.Response
			decodeErr := json.NewDecoder(resp.Body).Decode(&body)
			_ = resp.Body.Close()
			if decodeErr != nil {
				t.Fatalf("/api/health を JSON として読めない: %v", decodeErr)
			}
			return body.Version
		}
		time.Sleep(200 * time.Millisecond)
	}
	t.Fatalf("/api/health が 60 秒以内に応答しなかった。出力:\n%s", logs.String())
	return ""
}

// freeTCPPort は 127.0.0.1 の空きポートを 1 つ返す。
func freeTCPPort(t *testing.T) int {
	t.Helper()
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("空きポートを取れない: %v", err)
	}
	defer l.Close()
	return l.Addr().(*net.TCPAddr).Port
}
