package main

import (
	"encoding/json"
	"errors"
	"flag"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
)

// main の終了の仕方(終了コード ・標準出力 ・標準エラー)を凍結する。
//
// main は os.Exit を呼ぶため、テストのプロセスの中では呼べない。⇒ テストのバイナリ自身を子プロセスとして
// 起動し直し、子の中で main を呼ぶ(子では TestMainHelperProcess だけを走らせる)。
// ★子は親の環境変数を引き継ぐため、-coverprofile を付けて回すと子で通した行も親のカバレッジに合算される
// (実測。main が 100% になる)。
//
// 期待値の更新: TACPENDIUM_UPDATE_GOLDEN=1 go test ./cmd/seedgen/ -run TestMainExitGolden

const (
	mainExitGoldenPath = "testdata/main_exit_golden.json"
	helperArgsEnv      = "SEEDGEN_HELPER_ARGS" // 子へ渡す引数(JSON の配列)
)

type exitResult struct {
	Name   string   `json:"name"`
	Args   []string `json:"args"`
	Code   int      `json:"code"`
	Stdout string   `json:"stdout"`
	Stderr string   `json:"stderr"`
}

// TestMainHelperProcess は子プロセスの入口である。親が環境変数を付けて起動したときだけ動く。
func TestMainHelperProcess(t *testing.T) {
	raw := os.Getenv(helperArgsEnv)
	if raw == "" {
		return
	}
	var args []string
	if err := json.Unmarshal([]byte(raw), &args); err != nil {
		os.Exit(99)
	}
	os.Args = append([]string{"seedgen"}, args...)
	flag.CommandLine = flag.NewFlagSet("seedgen", flag.ExitOnError)
	main()
	os.Exit(0) // main が返った＝成功
}

func TestMainExitGolden(t *testing.T) {
	if runtime.GOOS == "windows" {
		t.Skip("パスの区切りと OS の誤りの文言を Linux の形で凍結しているため")
	}
	srcRoot, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	exe, err := os.Executable()
	if err != nil {
		t.Fatal(err)
	}

	cases := []struct {
		name string
		args []string
	}{
		{"unknown-flag", []string{"-bogus"}},
		{"flag-value-missing", []string{"-mode"}},
		{"bad-bool-value", []string{"-check=maybe"}},
		{"help", []string{"-h"}},
		{"run-error", []string{"-mode", "bogus"}},
		{"success", []string{"-mode", "game-version", "-chars", "ken", "-out", "000099_mark_wip", "-note", "n"}},
	}

	var got []exitResult
	for _, c := range cases {
		dir := t.TempDir()
		copyInputs(t, srcRoot, dir)
		if err := os.MkdirAll(filepath.Join(dir, "migrations"), 0o755); err != nil {
			t.Fatal(err)
		}
		argsJSON, err := json.Marshal(c.args)
		if err != nil {
			t.Fatal(err)
		}
		cmd := exec.Command(exe, "-test.run=^TestMainHelperProcess$")
		cmd.Dir = dir
		cmd.Env = append(os.Environ(), helperArgsEnv+"="+string(argsJSON))
		var stdout, stderr strings.Builder
		cmd.Stdout, cmd.Stderr = &stdout, &stderr
		code := 0
		if err := cmd.Run(); err != nil {
			var ee *exec.ExitError
			if !errors.As(err, &ee) {
				t.Fatalf("%s: 子プロセスを起動できない: %v", c.name, err)
			}
			code = ee.ExitCode()
		}
		got = append(got, exitResult{Name: c.name, Args: c.args, Code: code,
			Stdout: stdout.String(), Stderr: stderr.String()})
	}

	gotJSON, err := json.MarshalIndent(got, "", "  ")
	if err != nil {
		t.Fatal(err)
	}
	gotJSON = append(gotJSON, '\n')
	goldenPath := filepath.Join(srcRoot, mainExitGoldenPath)
	if os.Getenv(updateEnv) == "1" {
		if err := os.WriteFile(goldenPath, gotJSON, 0o644); err != nil {
			t.Fatal(err)
		}
		t.Logf("updated %s", mainExitGoldenPath)
		return
	}
	want, err := os.ReadFile(goldenPath)
	if err != nil {
		t.Fatalf("golden を読めない(%s=1 で作る): %v", updateEnv, err)
	}
	if string(want) != string(gotJSON) {
		t.Errorf("main の終了の仕方が golden と食い違う\n--- want\n%s\n--- got\n%s", want, gotJSON)
	}
}
