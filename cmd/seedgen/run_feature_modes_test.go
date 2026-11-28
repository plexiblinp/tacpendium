package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"runtime"
	"testing"
)

// M55-02: 特徴のモード 3 つ(features ・feature-merge ・feature-todo)の CLI の通しを凍結する golden。
//
// ★TestRunGolden(runCases)と同じ足場(runOneCase ・listFiles)を使い、golden だけを別のファイルに置く。
// ⇒ 理由は 2 つ。(1) TestRunFeatureColumnSameAsTwentyFive は runCases の全ケースを 25 列 ／ 26 列の入力で回し
// 「外形が同じ」を主張する。特徴のモードは 26 列目を読むのが仕事であり、その主張の外にある。
// (2) 既存の run_golden.json の差を「モードの一覧の文言」だけに抑える(開発者の決定 Q3)。
//
// ★入力の写し(testdata/character_data/*.csv)を書き換えたケースは、listFiles が写しと違う中身として
// 全文を出す。⇒ feature-merge が書いた ken.csv の中身(1〜25 列目が元のまま ・26 列目)も golden に載る。
// 止めたケースで ken.csv が出てこないこと＝元の CSV を書き換えていないことの証拠である。
//
// 期待値の更新: TACPENDIUM_UPDATE_GOLDEN=1 go test ./cmd/seedgen/ -run TestRunFeatureModesGolden

const runFeatureModesGoldenPath = "testdata/run_feature_modes_golden.json"

const kenDiff = "move_code,feature_ja\n" +
	"hadoken_light,前方へ弾を撃つ。\n" +
	"shoryuken_light,無敵の対空技。\n" +
	"shoryuken_heavy,-\n" +
	"tatsumaki_senpu_kyaku_medium,\"回転, 前進\"\n"

const kenEN = "move_code,source_ja,feature\n" +
	"hadoken_light,前方へ弾を撃つ。,Fires a projectile forward.\n" +
	"shoryuken_light,昔の文。,Old text.\n"

const featuresStem = "000099_data_seed_move_features_wip"

func featureRunCases() []runCase {
	merge := argv("-mode", "feature-merge", "-chars", "ken", "-diff", "ken.feature.csv")
	features := argv("-mode", "features", "-chars", "ken", "-out", featuresStem, "-note", "M55-02 golden")
	diffFile := func(body string) func(t *testing.T) {
		return writeFiles(map[string]string{"ken.feature.csv": body}, "migrations")
	}
	return []runCase{
		// --- 通し(合わせ込み → 生成 → 比べる → 訳の要る行) ---
		{Name: "feature-merge-check-then-write-then-features-then-todo",
			Setup: writeFiles(map[string]string{"ken.feature.csv": kenDiff, inputDirRel + "/features/en/ken.csv": kenEN}, "migrations"),
			Steps: steps(
				append(append(argv(), merge...), "-check"),
				merge,
				merge, // 2 回目＝変更なし(26 列の入力・同じ値)
				features,
				append(append(argv(), features...), "-check"),
				argv("-mode", "feature-todo", "-chars", "ken", "-todo", "todo.csv"),
			)},
		{Name: "features-without-feature-column", Setup: mkdirs("migrations"),
			Steps: steps(features)},

		// --- 合わせ込みで止める(元の CSV は書き換えない＝files に ken.csv が出ない) ---
		{Name: "feature-merge-bad-header", Setup: diffFile("code,feature_ja\nhadoken_light,x\n"), Steps: steps(merge)},
		{Name: "feature-merge-unknown-move-code", Setup: diffFile("move_code,feature_ja\nhadoken_light,x\nno_such_move,y\n"), Steps: steps(merge)},
		{Name: "feature-merge-duplicate-move-code", Setup: diffFile("move_code,feature_ja\nhadoken_light,x\nhadoken_light,y\n"), Steps: steps(merge)},
		{Name: "feature-merge-missing-diff", Steps: steps(merge)},
		{Name: "feature-merge-missing-csv", Setup: diffFile(kenDiff),
			Steps: steps(argv("-mode", "feature-merge", "-chars", "nosuch", "-diff", "ken.feature.csv"))},

		// --- 生成で止める ---
		{Name: "features-out-without-data", Setup: mkdirs("migrations"),
			Steps: steps(argv("-mode", "features", "-chars", "ken", "-out", "000099_seed_move_features_wip"))},
		{Name: "features-pinned-refused", Setup: mkdirs("migrations"),
			Steps: steps(argv("-mode", "features", "-chars", "ken", "-out", pinnedStem))},
		{Name: "features-broken-translation",
			Setup: writeFiles(map[string]string{inputDirRel + "/features/ko/ken.csv": "move_code,feature\n"}, "migrations"),
			Steps: steps(features)},
		{Name: "features-same-strength-twice", Setup: func(t *testing.T) {
			mkdirs("migrations")(t)
			b, err := os.ReadFile(filepath.Join(inputDirRel, "ken.csv"))
			if err != nil {
				t.Fatal(err)
			}
			// ken.csv のヘッダの下に、まとまり(x_y)・強度(light)が同じになる 2 行だけを置いた dupstr.csv を作る。
			if err := os.WriteFile(filepath.Join(inputDirRel, "dupstr.csv"), []byte(string(b[:indexAfterHeader(b)])+
				"dupstr,x_light_y,special,試し1,,,,,,,,false,false,false,,,,,,,,,,,\n"+
				"dupstr,x_y_light,special,試し2,,,,,,,,false,false,false,,,,,,,,,,,\n"), 0o644); err != nil {
				t.Fatal(err)
			}
		}, Steps: steps(argv("-mode", "features", "-chars", "dupstr", "-out", featuresStem))},

		// --- 引数の検査 ---
		{Name: "diff-outside-feature-merge", Steps: steps(argv("-diff", "x.csv", "-chars", "ken", "-out", wipStem))},
		{Name: "todo-outside-feature-todo", Steps: steps(argv("-mode", "features", "-todo", "x.csv", "-chars", "ken", "-out", featuresStem))},
		{Name: "feature-merge-without-diff", Steps: steps(argv("-mode", "feature-merge", "-chars", "ken"))},
		{Name: "feature-merge-two-chars", Steps: steps(argv("-mode", "feature-merge", "-chars", "ken,juri", "-diff", "x.csv"))},
		{Name: "feature-merge-with-out", Steps: steps(argv("-mode", "feature-merge", "-chars", "ken", "-diff", "x.csv", "-out", wipStem))},
		{Name: "feature-todo-without-todo", Steps: steps(argv("-mode", "feature-todo", "-chars", "ken"))},
		{Name: "feature-todo-with-check", Steps: steps(argv("-mode", "feature-todo", "-chars", "ken", "-todo", "x.csv", "-check"))},
		{Name: "features-without-chars", Steps: steps(argv("-mode", "features"))},
	}
}

// indexAfterHeader は CSV の 1 行目(ヘッダ)の改行の直後の位置を返す。
func indexAfterHeader(b []byte) int {
	for i, c := range b {
		if c == '\n' {
			return i + 1
		}
	}
	return len(b)
}

func TestRunFeatureModesGolden(t *testing.T) {
	if runtime.GOOS == "windows" {
		t.Skip("TestRunGolden と同じ理由")
	}
	srcRoot, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	inputs := inputSet(t, srcRoot)
	var got []caseResult
	names := map[string]bool{}
	for _, c := range runCases() {
		names[c.Name] = true
	}
	for _, c := range featureRunCases() {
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
	path := filepath.Join(srcRoot, runFeatureModesGoldenPath)
	if os.Getenv(updateEnv) == "1" {
		if err := os.WriteFile(path, gotJSON, 0o644); err != nil {
			t.Fatal(err)
		}
		return
	}
	want, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("golden を読めない(%s=1 で作る): %v", updateEnv, err)
	}
	if string(want) != string(gotJSON) {
		t.Errorf("%s と食い違う。差分を読み、変えたい所だけが変わったことを確かめてから更新すること", runFeatureModesGoldenPath)
	}
}
