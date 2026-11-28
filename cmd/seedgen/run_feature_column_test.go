package main

// M55-02a: 入力の CSV に 26 列目 feature_ja を足しても、run の外形(誤り ・標準出力 ・標準エラー ・
// 書き出したファイル)が 25 列のときと 1 バイトも変わらないことを、TestRunGolden の全ケースで固定する。
//
// ★run_golden.json は更新しない・読まない。比べる相手は同じテストの中で回した 25 列の結果である
//   (golden が守るのは 25 列の外形であり、本テストは「26 列でも同じ」を足すだけ)。

import (
	"bytes"
	"encoding/csv"
	"os"
	"path/filepath"
	"reflect"
	"runtime"
	"strings"
	"testing"
)

// addFeatureColumn は dir/character_data/*.csv の各ファイルの末尾へ 26 列目を足して書き直す。
func addFeatureColumn(t *testing.T, dir string) {
	t.Helper()
	files, err := filepath.Glob(filepath.Join(dir, inputDirRel, "*.csv"))
	if err != nil || len(files) == 0 {
		t.Fatalf("入力の写しが無い: %v", err)
	}
	samples := []string{"", "対空", "無敵, 対空", `"突進" 系`, "  空白  ", "改行\nを含む"}
	for _, f := range files {
		src, err := os.ReadFile(f)
		if err != nil {
			t.Fatal(err)
		}
		recs, err := csv.NewReader(bytes.NewReader(src)).ReadAll()
		if err != nil {
			t.Fatalf("%s: %v", f, err)
		}
		var buf bytes.Buffer
		cw := csv.NewWriter(&buf)
		for i, rec := range recs {
			v := "feature_ja"
			if i > 0 {
				v = samples[(i-1)%len(samples)]
			}
			if err := cw.Write(append(append([]string{}, rec...), v)); err != nil {
				t.Fatal(err)
			}
		}
		cw.Flush()
		if err := os.WriteFile(f, buf.Bytes(), 0o644); err != nil {
			t.Fatal(err)
		}
	}
}

// runOneCaseWith は runOneCase と同じ手順で 1 ケースを回す。feature が真なら、入力を写した直後
// (ケースの Setup より前)に 26 列へ書き直す。書き出したファイルは入力の CSV を除いて返す。
func runOneCaseWith(t *testing.T, srcRoot string, c runCase, feature bool) caseResult {
	t.Helper()
	dir := t.TempDir()
	copyInputs(t, srcRoot, dir)
	if feature {
		addFeatureColumn(t, dir)
	}
	t.Chdir(dir)
	if c.Setup != nil {
		c.Setup(t)
	}
	res := caseResult{Name: c.Name}
	for _, s := range c.Steps {
		res.Steps = append(res.Steps, callRun(t, s.Args))
	}
	// 入力の CSV(25 列 ／ 26 列で中身が違う)は比べない。★パスではなく拡張子で除く ——
	// ケースが置き場を動かす(data-dir-explicit は in/ へ移す)・写しから派生の CSV を作る
	// (badCategoryCSV は ken.csv の見出しから badcat.csv を作る)ため。生成器は CSV を書かない
	// (書き出すのは .sql と索引の .md)ので、比べる対象を取りこぼさない。
	for _, f := range listFiles(t, dir, nil) {
		if !strings.HasSuffix(f.Path, ".csv") {
			res.Files = append(res.Files, f)
		}
	}
	return res
}

func TestRunFeatureColumnSameAsTwentyFive(t *testing.T) {
	if runtime.GOOS == "windows" {
		t.Skip("TestRunGolden と同じ理由")
	}
	srcRoot, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	// ★61 ケースすべてが 26 列の入力を読むわけではない —— 引数の検査で止まるケース ・Setup が
	//   自前の CSV を書くケース(broken-csv 等)は 26 列を通らない。⇒ 主張は「どのケースでも外形が
	//   同じ」であり、26 列を実際に通ったことは「SQL を書き出したケースの数」で別に数える。
	wrote, sqlFiles := 0, 0
	for _, c := range runCases() {
		t.Run(c.Name, func(t *testing.T) {
			var r25, r26 caseResult
			t.Run("25", func(t *testing.T) { r25 = runOneCaseWith(t, srcRoot, c, false) })
			t.Run("26", func(t *testing.T) { r26 = runOneCaseWith(t, srcRoot, c, true) })
			if !reflect.DeepEqual(r25, r26) {
				t.Errorf("26 列の入力で run の外形が変わった:\n 25 列 = %+v\n 26 列 = %+v", r25, r26)
			}
			n := 0
			for _, f := range r25.Files {
				if strings.HasSuffix(f.Path, ".sql") {
					n++
				}
			}
			if n > 0 {
				wrote++
				sqlFiles += n
			}
		})
	}
	// 空回りの検出: 少なくとも 1 ケースは SQL を書き出していること。
	if wrote == 0 {
		t.Fatal("どのケースも SQL を書き出していない(比べる対象が空)")
	}
	t.Logf("%d ケースで外形が一致。うち SQL を書き出した(＝26 列の入力を読んで生成まで進んだ)ケース %d ・SQL %d 本",
		len(runCases()), wrote, sqlFiles)
}
