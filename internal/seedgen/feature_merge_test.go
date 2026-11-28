package seedgen

// M55-02: 差分 CSV の合わせ込み(-mode feature-merge の中身)のテスト。
//
// ★最重要ゲート＝1〜25 列目がバイト単位で変わらないこと(チェックリスト §0.2 (2))。
//   ⇒ リポジトリの character_data/*.csv の全キャラの写し(メモリ上)で確かめる。
//   ★実ファイルは読むだけで、書き換えない。

import (
	"bytes"
	"encoding/csv"
	"io"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"testing"
)

const diffHeader = "move_code,feature_ja\n"

// row25 は testRow と同じ形の 25 列の行(move_code だけ替える)。
func row25(code, category string) string {
	return "ryu," + code + "," + category + ",名前,4,3,7,13,4,-1,300,false,false,false,,,,p_l,,,,,,,"
}

func TestMergeFeatureDiff_TwentyFiveToTwentySix(t *testing.T) {
	src := testHeader + row25("a_light", "special") + "\n" + row25("a_medium", "special") + "\n" + row25("b", "unique") + "\n"
	diff := diffHeader + "a_light,弾を撃つ\nb, - \n"
	out, changes, err := MergeFeatureDiff([]byte(src), []byte(diff))
	if err != nil {
		t.Fatal(err)
	}
	want := strings.TrimSuffix(testHeader, "\n") + ",feature_ja\n" +
		row25("a_light", "special") + ",弾を撃つ\n" +
		row25("a_medium", "special") + ",\n" + // 差分に無い行＝空の 26 列目
		row25("b", "unique") + ",-\n"
	if string(out) != want {
		t.Errorf("out =\n%s\nwant\n%s", out, want)
	}
	wantChanges := []FeatureChange{
		{Line: 2, MoveCode: "a_light", Old: "", New: "弾を撃つ"},
		{Line: 4, MoveCode: "b", Old: "", New: "-"},
	}
	if len(changes) != len(wantChanges) {
		t.Fatalf("changes = %+v", changes)
	}
	for i := range wantChanges {
		if changes[i] != wantChanges[i] {
			t.Errorf("change %d = %+v, want %+v", i, changes[i], wantChanges[i])
		}
	}
}

func TestMergeFeatureDiff_TwentySixOverwriteClearKeep(t *testing.T) {
	h26 := strings.TrimSuffix(testHeader, "\n") + ",feature_ja\n"
	src := h26 +
		row25("a", "special") + ",古い値\n" +
		row25("b", "special") + ",\"消す, 値\"\n" +
		row25("c", "special") + ",  そのまま  \n" + // 差分に無い＝前後の空白も含めてバイトを残す
		row25("d", "special") + ",同じ\n" +
		row25("e", "special") + ","
	// ★e の値は改行を含む(差分 CSV では引用する)。
	diff := diffHeader + "a,\"新しい, 値\"\nb,\nd,同じ\ne,\"改行\nを含む\"\n"
	out, changes, err := MergeFeatureDiff([]byte(src), []byte(diff))
	if err != nil {
		t.Fatal(err)
	}
	want := h26 +
		row25("a", "special") + ",\"新しい, 値\"\n" +
		row25("b", "special") + ",\n" +
		row25("c", "special") + ",  そのまま  \n" +
		row25("d", "special") + ",同じ\n" +
		row25("e", "special") + ",\"改行\nを含む\"" // 最後の行の改行の無さも保つ
	if string(out) != want {
		t.Errorf("out =\n%q\nwant\n%q", out, want)
	}
	var codes []string
	for _, c := range changes {
		codes = append(codes, c.MoveCode)
	}
	if strings.Join(codes, ",") != "a,b,e" {
		t.Errorf("changes = %+v(同じ値の d は変わらない)", changes)
	}
}

// TestMergeFeatureDiff_KeepsTrailingBytes は最後のレコードの後ろのバイト(末尾の空行)を残すことを固定する(レビュー 中-1)。
func TestMergeFeatureDiff_KeepsTrailingBytes(t *testing.T) {
	src := testHeader + row25("a", "special") + "\n\n"
	out, _, err := MergeFeatureDiff([]byte(src), []byte(diffHeader+"a,x\n"))
	if err != nil {
		t.Fatal(err)
	}
	want := strings.TrimSuffix(testHeader, "\n") + ",feature_ja\n" + row25("a", "special") + ",x\n\n"
	if string(out) != want {
		t.Errorf("out = %q, want %q", out, want)
	}
}

func TestMergeFeatureDiff_KeepsCRLF(t *testing.T) {
	src := strings.ReplaceAll(testHeader, "\n", "\r\n") + row25("a", "special") + "\r\n"
	out, _, err := MergeFeatureDiff([]byte(src), []byte(diffHeader+"a,x\n"))
	if err != nil {
		t.Fatal(err)
	}
	want := strings.TrimSuffix(testHeader, "\n") + ",feature_ja\r\n" + row25("a", "special") + ",x\r\n"
	if string(out) != want {
		t.Errorf("out = %q, want %q", out, want)
	}
}

func TestMergeFeatureDiff_Stops(t *testing.T) {
	src := []byte(testHeader + row25("a", "special") + "\n")
	for _, c := range []struct{ name, diff, want string }{
		{"ヘッダ(旧名 code)", "code,feature_ja\na,x\n", `"code", want "move_code"`},
		{"ヘッダ(列の数)", "move_code\na\n", "差分 CSV のヘッダを読めない"},
		{"元に無い move_code", diffHeader + "a,x\nzzz,y\n", "元の CSV に無い(1 件): zzz"},
		{"同じ move_code 2 回", diffHeader + "a,x\na,y\n", `"a" が 2 回`},
		{"BOM", "\ufeff" + diffHeader + "a,x\n", "BOM が付いている"},
	} {
		out, changes, err := MergeFeatureDiff(src, []byte(c.diff))
		if err == nil || !strings.Contains(err.Error(), c.want) {
			t.Errorf("%s: err = %v, want %q を含む", c.name, err, c.want)
		}
		if out != nil || changes != nil {
			t.Errorf("%s: 止めたのに結果を返した", c.name)
		}
	}
	if _, _, err := MergeFeatureDiff([]byte("broken\n"), []byte(diffHeader)); err == nil || !strings.Contains(err.Error(), "元の CSV") {
		t.Errorf("元の CSV が壊れているのに止まらない: %v", err)
	}
}

// mergeSamples は全キャラの合わせ込みで入れる値。引用の要る値 ・改行 ・"-" を混ぜる。
var mergeSamples = []string{"弾を撃つ", "無敵, 対空", `"突進" 系`, "改行\nを含む", "-", ""}

// TestMergeFeatureDiff_AllCharactersKeepColumnsByteForByte は、全キャラの実 CSV の写しで、
// 全行に値を入れて合わせ込んでも 1〜25 列目のバイトが変わらないことを固定する(§0.2 (2))。
//
// 確かめ方＝合わせ込んだ結果をレコードごとに生のバイトで切り出し、「元の行 ＋ "," ＋ 26 列目」に
// なっていること(前半が元の行とバイト一致)。続けて全行を空にする差分をもう一度当て、
// 「元の行 ＋ ","」に戻ること(26 列の入力でも 1〜25 列目が変わらない)。
func TestMergeFeatureDiff_AllCharactersKeepColumnsByteForByte(t *testing.T) {
	files, err := filepath.Glob(filepath.Join(repoRoot(t), "character_data", "*.csv"))
	if err != nil || len(files) == 0 {
		t.Fatalf("character_data/*.csv が見つからない: %v", err)
	}
	sort.Strings(files)
	if len(files) < 30 {
		t.Fatalf("キャラが %d 件しかない(空回りの疑い)", len(files))
	}
	total := 0
	for _, f := range files {
		src, err := os.ReadFile(f)
		if err != nil {
			t.Fatal(err)
		}
		name := filepath.Base(f)
		lines := strings.SplitAfter(string(src), "\n") // ★今の CSV は 1 レコード 1 行(改行を含む値が無い)
		if lines[len(lines)-1] == "" {
			lines = lines[:len(lines)-1]
		}
		rows, err := Read(bytes.NewReader(src), 0)
		if err != nil {
			t.Fatal(err)
		}
		if len(rows) != len(lines)-1 {
			t.Fatalf("%s: 行の数 %d ／ レコードの数 %d(1 レコード 1 行の前提が崩れた)", name, len(lines), len(rows))
		}

		var diff strings.Builder
		cw := csv.NewWriter(&diff)
		_ = cw.Write([]string{"move_code", "feature_ja"})
		want := map[string]string{}
		for i, r := range rows {
			v := mergeSamples[i%len(mergeSamples)]
			_ = cw.Write([]string{r.MoveCode, v})
			want[r.MoveCode] = v
		}
		cw.Flush()

		out, _, err := MergeFeatureDiff(src, []byte(diff.String()))
		if err != nil {
			t.Fatalf("%s: %v", name, err)
		}
		recs := rawRecords(t, out)
		if len(recs) != len(lines) {
			t.Fatalf("%s: 合わせ込んだ結果のレコードの数 %d, want %d", name, len(recs), len(lines))
		}
		if wantHead := strings.TrimSuffix(lines[0], "\n") + ",feature_ja\n"; recs[0].raw != wantHead {
			t.Errorf("%s: ヘッダ = %q, want %q", name, recs[0].raw, wantHead)
		}
		for i := 1; i < len(lines); i++ {
			prefix := strings.TrimSuffix(lines[i], "\n") + ","
			if !strings.HasPrefix(recs[i].raw, prefix) || !strings.HasSuffix(recs[i].raw, "\n") {
				t.Errorf("%s 行 %d: 1〜25 列目が元と違う\n got  %q\n want %q…", name, i+1, recs[i].raw, prefix)
				continue
			}
			if got := recs[i].fields[len(csvColumns)]; got != want[rows[i-1].MoveCode] {
				t.Errorf("%s 行 %d: 26 列目 = %q, want %q", name, i+1, got, want[rows[i-1].MoveCode])
			}
		}

		// 2 回目＝26 列の入力から全行を空にする。
		var clear strings.Builder
		clear.WriteString(diffHeader)
		for _, r := range rows {
			clear.WriteString(r.MoveCode + ",\n")
		}
		out2, _, err := MergeFeatureDiff(out, []byte(clear.String()))
		if err != nil {
			t.Fatalf("%s(2 回目): %v", name, err)
		}
		var want2 strings.Builder
		for i, l := range lines {
			if i == 0 {
				want2.WriteString(strings.TrimSuffix(l, "\n") + ",feature_ja\n")
				continue
			}
			want2.WriteString(strings.TrimSuffix(l, "\n") + ",\n")
		}
		if string(out2) != want2.String() {
			t.Errorf("%s: 全行を空にした結果が「元の行 ＋ ,」にならない(1〜25 列目が変わった)", name)
		}
		total += len(rows)
	}
	if !t.Failed() {
		t.Logf("%d キャラ ・%d 行で 1〜25 列目のバイトが変わらない", len(files), total)
	}
}

type rawRecord struct {
	raw    string
	fields []string
}

// rawRecords は CSV をレコードごとに生のバイト(行末を含む)と値へ分ける(テスト用の独立の切り出し)。
func rawRecords(t *testing.T, b []byte) []rawRecord {
	t.Helper()
	cr := csv.NewReader(bytes.NewReader(b))
	cr.FieldsPerRecord = -1
	var out []rawRecord
	prev := 0
	for {
		rec, err := cr.Read()
		if err == io.EOF {
			break
		}
		if err != nil {
			t.Fatal(err)
		}
		end := int(cr.InputOffset())
		out = append(out, rawRecord{raw: string(b[prev:end]), fields: rec})
		prev = end
	}
	return out
}
