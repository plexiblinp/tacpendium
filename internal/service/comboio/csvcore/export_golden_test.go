package csvcore

import (
	"os"
	"path/filepath"
	"testing"
)

// M52-02 §9.4-2(開発者選択 (a)): 書き出しの出力のバイトそのものを固定する。
//
// ★既存の往復テスト(TestRoundTrip ほか)は「書き出し → 取込 → DeepEqual」であり、
// 書き出しの列順 ・引用 ・数値の書式が変わっても、取込が同じ値へ戻せれば緑のままである。
// ⇒ M52 の分割の各波の完了条件「出力のバイトが同じ」(M52-overview §4-1)の基準として、
// 固定の入力(goldenCombos / goldenSetups)の出力を testdata/ に凍結して比べる。
//
// 更新(出力を意図して変えたときだけ。差分は git diff で必ず読むこと):
//
//	TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/service/comboio/csvcore/ -run TestExportGolden
//
// ★環境変数の名前は internal/seedgen の凍結 golden(assertGolden)と同じにした(推測で揃えた)。
const exportGoldenUpdateEnv = "TACPENDIUM_UPDATE_GOLDEN"

// goldenSetups は TestSetupRoundTrip と同じ 2 行(同一バッチの local_id 紐付け ／ 既存コンボ実 ID 紐付け)。
func goldenSetups() []Setup {
	return []Setup{
		{ParentComboLocalID: "c1", Name: "詐欺飛び", Description: "+46 から", Steps: []Step{{MoveCode: "j.hk"}}},
		{ParentComboLocalID: "42", Name: "重ね", Steps: []Step{{MoveCode: "5mp"}}},
	}
}

func assertExportGolden(t *testing.T, name, got string) {
	t.Helper()
	path := filepath.Join("testdata", name)
	if os.Getenv(exportGoldenUpdateEnv) != "" {
		if err := os.MkdirAll("testdata", 0o755); err != nil {
			t.Fatalf("mkdir testdata: %v", err)
		}
		if err := os.WriteFile(path, []byte(got), 0o644); err != nil {
			t.Fatalf("write %s: %v", path, err)
		}
		t.Logf("golden 更新: %s", path)
		return
	}
	want, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("read %s: %v(初回は %s=1 で作る)", path, err, exportGoldenUpdateEnv)
	}
	if got != string(want) {
		t.Errorf("%s とバイトが一致しない(書き出しの出力が変わった)\n--- got ---\n%s\n--- want ---\n%s", path, got, want)
	}
}

func TestExportGolden_CombosCSVBytes(t *testing.T) {
	got, err := ExportCSV(goldenCombos())
	if err != nil {
		t.Fatalf("ExportCSV: %v", err)
	}
	assertExportGolden(t, "export_golden_combos.csv", got)
}

func TestExportGolden_SetupsCSVBytes(t *testing.T) {
	got, err := ExportSetupsCSV(goldenSetups())
	if err != nil {
		t.Fatalf("ExportSetupsCSV: %v", err)
	}
	assertExportGolden(t, "export_golden_setups.csv", got)
}
