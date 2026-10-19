package csvcore

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

// 取込の 1 行の検証の「結果そのもの」を固定する golden。
//
// ★既存のテストは行ごとに「狙ったコードが出るか」の 1 点を見るものが多く、
// 課題の積む順 ・狙っていない列の文言 ・復元したコンボの他の欄が変わっても緑のままになる。
// ⇒ 固定の入力を複数の設定で ParseAndValidate に通し、行ごとの状態 ・課題(列 ・コード ・
// 重大度 ・文言を順どおり)・復元したコンボ ・ファイル単位の結果をまとめて凍結して比べる。
//
// 入力:
//   - testdata/decode_row_golden_input.csv … 検証の各分岐を 1 行ずつ通す行の集まり
//   - testdata/export_golden_combos.csv    … 書き出しの golden(往復の入口)
//
// 更新(検証の規則 ・文言を意図して変えたときだけ。差分は git diff で必ず読むこと):
//
//	TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/service/comboio/csvcore/ -run TestDecodeRowGolden
//
// ★環境変数は書き出しの golden と同じものを使う。

const decodeRowGoldenFile = "decode_row_golden.json"

// decodeRowGoldenInputs は golden に通す入力ファイル(testdata/ からの名前)。
var decodeRowGoldenInputs = []string{
	"decode_row_golden_input.csv",
	"export_golden_combos.csv",
}

// decodeRowGoldenOptions は入力ごとに通す設定。名前は golden の見出しになる。
func decodeRowGoldenOptions() []struct {
	name string
	opts Options
} {
	lookup := fakeLookup{
		chars: map[string]bool{"ryu": true, "ken": true, "manon": true},
		moves: map[string]bool{"ryu|5lp": true, "ryu|236hp": true, "ken|5mp": true, "ken|5lp": true, "manon|2mk": true},
	}
	return []struct {
		name string
		opts Options
	}{
		{"default", Options{}},
		{"lookup_enum_strict", Options{Lookup: lookup, EnumStrict: true}},
		{"small_cell_limit", Options{MaxCellBytes: 64}},
	}
}

// decodeRowGoldenCase は golden の 1 件(入力 × 設定)。
type decodeRowGoldenCase struct {
	Input   string  `json:"input"`
	Options string  `json:"options"`
	Error   string  `json:"error,omitempty"`
	Result  *Result `json:"result"`
}

func TestDecodeRowGolden(t *testing.T) {
	var cases []decodeRowGoldenCase
	for _, in := range decodeRowGoldenInputs {
		text, err := os.ReadFile(filepath.Join("testdata", in))
		if err != nil {
			t.Fatalf("read %s: %v", in, err)
		}
		for _, o := range decodeRowGoldenOptions() {
			res, err := ParseAndValidate(string(text), o.opts)
			c := decodeRowGoldenCase{Input: in, Options: o.name, Result: res}
			if err != nil {
				c.Error = err.Error()
			}
			cases = append(cases, c)
		}
	}
	got, err := json.MarshalIndent(cases, "", "  ")
	if err != nil {
		t.Fatalf("marshal: %v", err)
	}
	path := filepath.Join("testdata", decodeRowGoldenFile)
	if os.Getenv(exportGoldenUpdateEnv) != "" {
		if err := os.WriteFile(path, append(got, '\n'), 0o644); err != nil {
			t.Fatalf("write %s: %v", path, err)
		}
		t.Logf("golden 更新: %s", path)
		return
	}
	want, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("read %s: %v(初回は %s=1 で作る)", path, err, exportGoldenUpdateEnv)
	}
	if string(append(got, '\n')) != string(want) {
		t.Errorf("%s と一致しない(取込の検証の結果が変わった)。%s=1 で出力して git diff で差を読むこと", path, exportGoldenUpdateEnv)
	}
}
