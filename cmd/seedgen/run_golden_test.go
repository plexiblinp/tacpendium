package main

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"flag"
	"io/fs"
	"os"
	"path/filepath"
	"runtime"
	"sort"
	"strings"
	"testing"
)

// run の通しのテスト(CLI の外形を凍結する golden)。
//
// ケースごとに一時ディレクトリへ移り(t.Chdir)、そこへ testdata/character_data の写しを置いてから
// os.Args と flag.CommandLine を差し替えて run を呼ぶ。読む ・書く場所はすべて作業ディレクトリからの
// 相対なので、リポジトリの character_data/ ・migrations/ には触れない。
//
// 凍結するもの:
//   - 手順ごとの返した誤りの文言 ・標準出力 ・標準エラー
//   - 最後に一時ディレクトリに在るファイル(入力の写しを除く)の相対パス ・サイズ ・sha256
//     (SQL は先頭 3 行も持つ。SQL 以外は全文を持つ)
//
// 期待値の更新: TACPENDIUM_UPDATE_GOLDEN=1 go test ./cmd/seedgen/ -run TestRunGolden
// ★意図して振る舞いを変えるサブでは赤になるのが正しい。更新したら差分を読み、変えたい所だけが変わったことを確かめる。

const (
	runGoldenPath = "testdata/run_golden.json"
	updateEnv     = "TACPENDIUM_UPDATE_GOLDEN"
	inputDirRel   = "character_data" // run の -data の既定値と同じ置き場
	pinnedStem    = "000012_data_preset_aliases_derived_priority"
	wipStem       = "000099_data_seed_moves_wip"
)

type runStep struct {
	Args []string
}

type runCase struct {
	Name  string
	Setup func(t *testing.T) // 作業ディレクトリ(一時ディレクトリ)へ移った後に呼ぶ
	Steps []runStep
}

type stepResult struct {
	Args   []string `json:"args"`
	Err    *string  `json:"err"`
	Stdout string   `json:"stdout"`
	Stderr string   `json:"stderr"`
}

type fileResult struct {
	Path    string `json:"path"`
	Size    int64  `json:"size"`
	SHA256  string `json:"sha256"`
	Head    string `json:"head,omitempty"`
	Content string `json:"content,omitempty"`
}

type caseResult struct {
	Name  string       `json:"name"`
	Steps []stepResult `json:"steps"`
	Files []fileResult `json:"files"`
}

func steps(args ...[]string) []runStep {
	out := make([]runStep, len(args))
	for i, a := range args {
		out[i] = runStep{Args: a}
	}
	return out
}

func argv(args ...string) []string { return args }

func mkdirs(dirs ...string) func(t *testing.T) {
	return func(t *testing.T) {
		t.Helper()
		for _, d := range dirs {
			if err := os.MkdirAll(d, 0o755); err != nil {
				t.Fatal(err)
			}
		}
	}
}

func writeFiles(files map[string]string, dirs ...string) func(t *testing.T) {
	return func(t *testing.T) {
		t.Helper()
		mkdirs(dirs...)(t)
		for p, body := range files {
			if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
				t.Fatal(err)
			}
			if err := os.WriteFile(p, []byte(body), 0o644); err != nil {
				t.Fatal(err)
			}
		}
	}
}

const goldenDir = "internal/seedgen/testdata" // run の凍結 golden の置き場(相対)と同じ形

func runCases() []runCase {
	ken := argv("-chars", "ken", "-out", wipStem, "-note", "M52-15 golden")
	return []runCase{
		// --- 既定(第一波) ---
		{Name: "default-first-wave-then-check", Setup: mkdirs(goldenDir), Steps: steps(argv(), argv("-check"))},
		{Name: "default-first-wave-no-out-dir", Steps: steps(argv())},
		{Name: "default-check-missing-files", Setup: mkdirs(goldenDir), Steps: steps(argv("-check"))},
		{Name: "default-check-with-index-report", Setup: mkdirs(goldenDir),
			Steps: steps(argv(), argv("-check", "-index-report", "idx.md"))},

		// --- moves(-chars/-out) ---
		{Name: "moves-chars-trim-and-check", Setup: mkdirs("migrations"),
			Steps: steps(
				argv("-chars", "ken, juri", "-out", wipStem, "-note", "M52-15 golden"),
				argv("-check", "-chars", "ken, juri", "-out", wipStem, "-note", "M52-15 golden"),
			)},
		{Name: "moves-chars-empty-note", Setup: mkdirs("migrations"),
			Steps: steps(argv("-chars", "mai", "-out", wipStem))},
		{Name: "moves-check-diff-unpinned",
			Setup: writeFiles(map[string]string{"migrations/" + wipStem + ".up.sql": "stale\n"}),
			Steps: steps(append(argv("-check"), ken...))},
		{Name: "moves-check-diff-down-only", Setup: mkdirs("migrations"),
			Steps: steps(ken, argv("-check", "-chars", "ken", "-out", wipStem, "-note", "other note"))},
		{Name: "moves-frozen-stem-goes-to-golden-dir", Setup: mkdirs(goldenDir),
			Steps: steps(argv("-chars", "ken", "-out", "000030_seed_moves_ryu", "-note", "x"))},
		{Name: "moves-frozen-stem-check-diff", Setup: mkdirs(goldenDir),
			Steps: steps(argv("-check", "-chars", "ken", "-out", "000030_seed_moves_ryu", "-note", "x"))},
		{Name: "moves-frozen-stem-explicit-migrations", Setup: mkdirs("custom"),
			Steps: steps(argv("-migrations", "custom", "-chars", "ken", "-out", "000030_seed_moves_ryu", "-note", "x"))},
		{Name: "moves-frozen-non-pre2003-stem", Setup: mkdirs(goldenDir),
			Steps: steps(argv("-chars", "ken", "-out", "000084_seed_moves_fourth_wave", "-note", "x"))},
		{Name: "moves-explicit-default-migrations-value", Setup: mkdirs("migrations"),
			Steps: steps(argv("-migrations", "migrations", "-chars", "ken", "-out", "000026_seed_moves_first_wave", "-note", "x"))},
		{Name: "moves-index-report", Setup: mkdirs("migrations"),
			Steps: steps(append(append(argv(), ken...), "-index-report", "idx.md"))},
		{Name: "moves-index-report-unwritable", Setup: mkdirs("migrations"),
			Steps: steps(append(append(argv(), ken...), "-index-report", "nodir/idx.md"))},
		{Name: "moves-up-unwritable", Steps: steps(ken)},
		{Name: "moves-down-unwritable", Setup: mkdirs("migrations", "migrations/"+wipStem+".down.sql"),
			Steps: steps(ken)},

		// --- 他のモード ---
		{Name: "derived-backfill", Setup: mkdirs("migrations"),
			Steps: steps(
				argv("-mode", "derived-backfill", "-chars", "ken,juri,kimberly", "-out", "000099_backfill_wip", "-note", "n"),
				argv("-check", "-mode", "derived-backfill", "-chars", "ken,juri,kimberly", "-out", "000099_backfill_wip", "-note", "n"),
			)},
		{Name: "move-commands", Setup: mkdirs("migrations"),
			Steps: steps(argv("-mode", "move-commands", "-chars", "ken,juri", "-out", "000099_move_commands_wip", "-note", "n"))},
		{Name: "game-version", Setup: mkdirs("migrations"),
			Steps: steps(argv("-mode", "game-version", "-chars", "ken,juri", "-out", "000099_mark_wip", "-note", "n", "-index-report", "idx.md"))},
		{Name: "aliases-numeric-movement-report-and-check", Setup: mkdirs("migrations"),
			Steps: steps(
				argv("-mode", "aliases", "-preset", "numeric", "-chars", "ken,juri,mai", "-movement-chars", "ken, mai",
					"-out", "000099_aliases_wip", "-note", "n", "-alias-report", "alias.md"),
				argv("-check", "-mode", "aliases", "-preset", "numeric", "-chars", "ken,juri,mai", "-movement-chars", "ken, mai",
					"-out", "000099_aliases_wip", "-note", "n"),
			)},
		{Name: "aliases-srk-noinput-only", Setup: mkdirs("migrations"),
			Steps: steps(argv("-mode", "aliases", "-preset", "srk", "-noinput-only", "-chars", "kimberly,juri", "-out", "000099_aliases_wip", "-note", "n"))},
		{Name: "aliases-frozen-pre4808-explicit-migrations", Setup: mkdirs("custom"),
			Steps: steps(argv("-mode", "aliases", "-preset", "numeric", "-chars", "ken", "-out", "000090_seed_aliases_numeric_fourth_wave",
				"-note", "n", "-migrations", "custom"))},
		{Name: "aliases-frozen-stem-goes-to-golden-dir", Setup: mkdirs(goldenDir),
			Steps: steps(argv("-mode", "aliases", "-preset", "srk", "-chars", "ken", "-out", "000073_m20_seed_aliases_srk", "-note", "n"))},
		{Name: "aliases-unknown-preset", Setup: mkdirs("migrations"),
			Steps: steps(argv("-mode", "aliases", "-preset", "bogus", "-chars", "ken", "-out", "000099_aliases_wip"))},
		{Name: "aliases-unknown-preset-and-missing-csv", Setup: mkdirs("migrations"),
			Steps: steps(argv("-mode", "aliases", "-preset", "bogus", "-chars", "nosuch", "-out", "000099_aliases_wip"))},
		{Name: "aliases-pinned-refused", Setup: mkdirs("migrations"),
			Steps: steps(argv("-mode", "aliases", "-preset", "numeric", "-chars", "ken", "-out", pinnedStem))},

		// --- 固定済みのマイグレ ---
		{Name: "pinned-refused", Setup: mkdirs("migrations"),
			Steps: steps(argv("-chars", "ken", "-out", pinnedStem, "-note", "n"))},
		{Name: "pinned-check-diff", Setup: mkdirs("migrations"),
			Steps: steps(argv("-check", "-chars", "ken", "-out", pinnedStem, "-note", "n"))},
		{Name: "pinned-refused-before-missing-csv", Setup: mkdirs("migrations"),
			Steps: steps(argv("-chars", "nosuch", "-out", pinnedStem))},
		{Name: "pinned-check-missing-csv", Setup: mkdirs("migrations"),
			Steps: steps(argv("-check", "-chars", "nosuch", "-out", pinnedStem))},

		// --- 入力 ---
		{Name: "missing-csv", Setup: mkdirs("migrations"),
			Steps: steps(argv("-chars", "ken,nosuch", "-out", wipStem))},
		{Name: "data-dir-empty", Setup: mkdirs("migrations", "empty"),
			Steps: steps(argv("-data", "empty", "-chars", "ken", "-out", wipStem))},
		{Name: "data-dir-explicit", Setup: func(t *testing.T) {
			mkdirs("migrations")(t)
			if err := os.Rename(inputDirRel, "in"); err != nil {
				t.Fatal(err)
			}
		}, Steps: steps(argv("-data", "in", "-chars", "ken", "-out", wipStem))},
		{Name: "broken-csv",
			Setup: writeFiles(map[string]string{inputDirRel + "/broken.csv": "not,a,valid,header\n1,2,3,4\n"}, "migrations"),
			Steps: steps(argv("-chars", "broken", "-out", wipStem))},
		{Name: "missing-csv-default-first-wave", Setup: func(t *testing.T) {
			mkdirs(goldenDir)(t)
			if err := os.Remove(filepath.Join(inputDirRel, "lily.csv")); err != nil {
				t.Fatal(err)
			}
		}, Steps: steps(argv())},

		// --- 生成関数の検証の誤り(テストの中で 1 行だけの CSV を作る。写しは直さない) ---
		{Name: "generate-invalid-moves", Setup: badCategoryCSV, Steps: steps(argv("-chars", "badcat", "-out", wipStem))},
		{Name: "generate-invalid-default-header-stem", Setup: badCategoryCSV,
			Steps: steps(argv("-chars", "badcat", "-out", "000026_seed_moves_first_wave", "-migrations", "migrations"))},
		{Name: "generate-invalid-derived-backfill", Setup: badCategoryCSV,
			Steps: steps(argv("-mode", "derived-backfill", "-chars", "badcat", "-out", wipStem))},
		{Name: "generate-invalid-move-commands", Setup: badCategoryCSV,
			Steps: steps(argv("-mode", "move-commands", "-chars", "badcat", "-out", wipStem))},
		{Name: "generate-invalid-game-version", Setup: badCategoryCSV,
			Steps: steps(argv("-mode", "game-version", "-chars", "badcat", "-out", wipStem))},
		{Name: "generate-invalid-aliases", Setup: badCategoryCSV,
			Steps: steps(argv("-mode", "aliases", "-preset", "numeric", "-chars", "badcat", "-out", wipStem))},

		// --- 引数の検査(重なりを含む) ---
		{Name: "bad-mode", Steps: steps(argv("-mode", "bogus"))},
		{Name: "bad-mode-and-preset", Steps: steps(argv("-mode", "bogus", "-preset", "numeric", "-note", "n"))},
		{Name: "aliases-without-preset", Steps: steps(argv("-mode", "aliases", "-chars", "ken", "-out", wipStem))},
		{Name: "aliases-without-preset-with-movement", Steps: steps(argv("-mode", "aliases", "-noinput-only", "-movement-chars", "ken"))},
		{Name: "preset-outside-aliases", Steps: steps(argv("-preset", "numeric", "-chars", "ken", "-out", wipStem))},
		{Name: "alias-report-outside-aliases", Steps: steps(argv("-alias-report", "x.md"))},
		{Name: "movement-chars-outside-aliases", Steps: steps(argv("-mode", "move-commands", "-movement-chars", "ken"))},
		{Name: "noinput-only-outside-aliases", Steps: steps(argv("-noinput-only", "-chars", "ken"))},
		{Name: "noinput-only-with-movement-chars", Steps: steps(argv("-mode", "aliases", "-preset", "srk", "-noinput-only", "-movement-chars", "ken"))},
		{Name: "noinput-movement-before-chars-required", Steps: steps(argv("-mode", "aliases", "-preset", "srk", "-noinput-only", "-movement-chars", "ken", "-out", wipStem))},
		{Name: "non-moves-without-chars", Steps: steps(argv("-mode", "derived-backfill"))},
		{Name: "non-moves-without-chars-with-out-and-note", Steps: steps(argv("-mode", "game-version", "-out", wipStem, "-note", "n"))},
		{Name: "aliases-preset-without-chars", Steps: steps(argv("-mode", "aliases", "-preset", "numeric"))},
		{Name: "chars-without-out", Steps: steps(argv("-chars", "ken"))},
		{Name: "out-without-chars", Steps: steps(argv("-out", wipStem))},
		{Name: "out-without-chars-with-note", Steps: steps(argv("-out", wipStem, "-note", "n"))},
		{Name: "note-without-chars", Steps: steps(argv("-note", "n"))},
		{Name: "note-without-chars-check", Steps: steps(argv("-check", "-note", "n"))},
		{Name: "trailing-positional-args-ignored", Setup: mkdirs(goldenDir), Steps: steps(argv("-check", "extra"))},
	}
}

// badCategoryCSV は写しの ken.csv の見出しと最初の行から、category だけを不正にした 1 行の CSV(badcat.csv)を作る。
func badCategoryCSV(t *testing.T) {
	t.Helper()
	mkdirs("migrations")(t)
	b, err := os.ReadFile(filepath.Join(inputDirRel, "ken.csv"))
	if err != nil {
		t.Fatal(err)
	}
	lines := strings.SplitN(string(b), "\n", 3)
	row := strings.Replace(strings.Replace(lines[1], "ken,", "badcat,", 1), ",normal,", ",bogus,", 1)
	if row == lines[1] {
		t.Fatal("ken.csv の最初の行の形が想定と違う")
	}
	if err := os.WriteFile(filepath.Join(inputDirRel, "badcat.csv"), []byte(lines[0]+"\n"+row+"\n"), 0o644); err != nil {
		t.Fatal(err)
	}
}

// swapStd は os.Stdout ・os.Stderr を一時ファイルへ差し替え、戻す関数と読み出す関数を返す。
func swapStd(t *testing.T) (restore func(), read func() (string, string)) {
	t.Helper()
	dir := t.TempDir() // 作業ディレクトリとは別の場所(ファイル一覧に混ぜない)
	out, err := os.Create(filepath.Join(dir, "stdout"))
	if err != nil {
		t.Fatal(err)
	}
	errf, err := os.Create(filepath.Join(dir, "stderr"))
	if err != nil {
		t.Fatal(err)
	}
	prevOut, prevErr := os.Stdout, os.Stderr
	os.Stdout, os.Stderr = out, errf
	restore = func() {
		os.Stdout, os.Stderr = prevOut, prevErr
		out.Close()
		errf.Close()
	}
	read = func() (string, string) {
		o, err := os.ReadFile(out.Name())
		if err != nil {
			t.Fatal(err)
		}
		e, err := os.ReadFile(errf.Name())
		if err != nil {
			t.Fatal(err)
		}
		return string(o), string(e)
	}
	return restore, read
}

// callRun は引数 args で run を 1 回呼ぶ(flag.CommandLine は呼ぶたびに作り直す)。
func callRun(t *testing.T, args []string) stepResult {
	t.Helper()
	prevArgs, prevFlags := os.Args, flag.CommandLine
	os.Args = append([]string{"seedgen"}, args...)
	flag.CommandLine = flag.NewFlagSet("seedgen", flag.ExitOnError)
	restore, read := swapStd(t)
	err := run()
	restore()
	os.Args, flag.CommandLine = prevArgs, prevFlags

	stdout, stderr := read()
	res := stepResult{Args: append([]string{}, args...), Stdout: stdout, Stderr: stderr}
	if err != nil {
		s := err.Error()
		res.Err = &s
	}
	return res
}

// copyInputs は testdata/character_data の写しを dst/character_data へ置く。
func copyInputs(t *testing.T, srcRoot, dst string) {
	t.Helper()
	src := filepath.Join(srcRoot, "testdata", inputDirRel)
	entries, err := os.ReadDir(src)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(filepath.Join(dst, inputDirRel), 0o755); err != nil {
		t.Fatal(err)
	}
	for _, e := range entries {
		b, err := os.ReadFile(filepath.Join(src, e.Name()))
		if err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(filepath.Join(dst, inputDirRel, e.Name()), b, 0o644); err != nil {
			t.Fatal(err)
		}
	}
}

// listFiles は dir の下のファイルを相対パスの昇順で返す。入力の写し(名前と中身が写しと同じファイル)は除く。
func listFiles(t *testing.T, dir string, inputs map[string]string) []fileResult {
	t.Helper()
	var out []fileResult
	err := filepath.WalkDir(dir, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if d.IsDir() {
			return nil
		}
		rel, err := filepath.Rel(dir, p)
		if err != nil {
			return err
		}
		rel = filepath.ToSlash(rel)
		b, err := os.ReadFile(p)
		if err != nil {
			return err
		}
		sum := sha256.Sum256(b)
		if inputs[d.Name()] == hex.EncodeToString(sum[:]) {
			return nil
		}
		fr := fileResult{Path: rel, Size: int64(len(b)), SHA256: hex.EncodeToString(sum[:])}
		if strings.HasSuffix(rel, ".sql") {
			lines := strings.SplitAfter(string(b), "\n")
			if len(lines) > 3 {
				lines = lines[:3]
			}
			fr.Head = strings.Join(lines, "")
		} else {
			fr.Content = string(b)
		}
		out = append(out, fr)
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Path < out[j].Path })
	return out
}

// inputSet は入力の写しのファイル名 → sha256 を返す。
func inputSet(t *testing.T, srcRoot string) map[string]string {
	t.Helper()
	src := filepath.Join(srcRoot, "testdata", inputDirRel)
	entries, err := os.ReadDir(src)
	if err != nil {
		t.Fatal(err)
	}
	set := map[string]string{}
	for _, e := range entries {
		b, err := os.ReadFile(filepath.Join(src, e.Name()))
		if err != nil {
			t.Fatal(err)
		}
		sum := sha256.Sum256(b)
		set[e.Name()] = hex.EncodeToString(sum[:])
	}
	return set
}

func runOneCase(t *testing.T, srcRoot string, inputs map[string]string, c runCase) caseResult {
	t.Helper()
	dir := t.TempDir()
	copyInputs(t, srcRoot, dir)
	t.Chdir(dir)
	if c.Setup != nil {
		c.Setup(t)
	}
	res := caseResult{Name: c.Name}
	for _, s := range c.Steps {
		res.Steps = append(res.Steps, callRun(t, s.Args))
	}
	res.Files = listFiles(t, dir, inputs)
	if res.Files == nil {
		res.Files = []fileResult{}
	}
	return res
}

// TestRunGolden は run の外形(返す誤り ・標準出力 ・標準エラー ・書き出したファイル)を凍結する。
func TestRunGolden(t *testing.T) {
	if runtime.GOOS == "windows" {
		t.Skip("パスの区切りと OS の誤りの文言を Linux の形で凍結しているため")
	}
	srcRoot, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	inputs := inputSet(t, srcRoot)

	cases := runCases()
	got := make([]caseResult, 0, len(cases))
	names := map[string]bool{}
	for _, c := range cases {
		if names[c.Name] {
			t.Fatalf("ケース名が重複: %s", c.Name)
		}
		names[c.Name] = true
		var r caseResult
		t.Run(c.Name, func(t *testing.T) { r = runOneCase(t, srcRoot, inputs, c) })
		got = append(got, r)
	}

	gotJSON, err := json.MarshalIndent(got, "", "  ")
	if err != nil {
		t.Fatal(err)
	}
	gotJSON = append(gotJSON, '\n')
	goldenPath := filepath.Join(srcRoot, runGoldenPath)
	if os.Getenv(updateEnv) == "1" {
		if err := os.WriteFile(goldenPath, gotJSON, 0o644); err != nil {
			t.Fatal(err)
		}
		t.Logf("updated %s", runGoldenPath)
		return
	}
	want, err := os.ReadFile(goldenPath)
	if err != nil {
		t.Fatalf("golden を読めない(%s=1 で作る): %v", updateEnv, err)
	}
	if string(want) == string(gotJSON) {
		return
	}
	var wantCases []caseResult
	if err := json.Unmarshal(want, &wantCases); err != nil {
		t.Fatalf("golden を解釈できない: %v", err)
	}
	wantByName := map[string]caseResult{}
	for _, w := range wantCases {
		wantByName[w.Name] = w
	}
	for _, g := range got {
		w, ok := wantByName[g.Name]
		if !ok {
			t.Errorf("%s: golden に無いケース", g.Name)
			continue
		}
		wb, _ := json.MarshalIndent(w, "", "  ")
		gb, _ := json.MarshalIndent(g, "", "  ")
		if string(wb) != string(gb) {
			t.Errorf("%s: golden と食い違う\n--- want\n%s\n--- got\n%s", g.Name, wb, gb)
		}
		delete(wantByName, g.Name)
	}
	for name := range wantByName {
		t.Errorf("%s: golden に在るがケースが無い", name)
	}
	if !t.Failed() {
		t.Errorf("golden とバイトが食い違う(ケースの並びか整形)")
	}
}
