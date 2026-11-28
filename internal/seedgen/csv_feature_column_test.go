package seedgen

// M55-02a: 任意の 26 列目 feature_ja を読めることと、生成物の差 0 を固定する。
// ★M55-02 で「読んで捨てる」から「MoveRow.FeatureJA に持つ(前後の空白を落とす)」へ変えた。
//   ⇒ 行の比較は FeatureJA を除いて行い、FeatureJA は別に値を確かめる。生成物の差 0 の主張は変えていない。
//
// ★26 列の写しはテストの中で作る(testdata/ へファイルとして置かない)。⇒ 実 CSV が増えても
//   写しが古くならず、全キャラで「26 列目を足しただけの CSV から同じ生成物が出る」を見続ける。

import (
	"bytes"
	"encoding/csv"
	"os"
	"path/filepath"
	"reflect"
	"sort"
	"strings"
	"testing"
)

// featureSamples は 26 列目へ入れる値の見本。空 ・日本語 ・カンマと引用符 ・前後の空白 ・改行を混ぜる。
var featureSamples = []string{
	"",
	"対空",
	"無敵, 対空",
	`"突進" 系`,
	"  前後に空白  ",
	"改行\nを含む",
}

// withFeatureColumn は 25 列の CSV の末尾へ 26 列目を足した写しを返す。
// ヘッダには header26 を、データの行には featureSamples を順に入れる。
func withFeatureColumn(t *testing.T, src []byte, header26 string) []byte {
	t.Helper()
	cr := csv.NewReader(bytes.NewReader(src))
	cr.FieldsPerRecord = len(csvColumns)
	recs, err := cr.ReadAll()
	if err != nil {
		t.Fatalf("25 列の CSV を読めない: %v", err)
	}
	var buf bytes.Buffer
	cw := csv.NewWriter(&buf)
	for i, rec := range recs {
		v := header26
		if i > 0 {
			v = featureSamples[(i-1)%len(featureSamples)]
		}
		if err := cw.Write(append(append([]string{}, rec...), v)); err != nil {
			t.Fatal(err)
		}
	}
	cw.Flush()
	if err := cw.Error(); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

// testRow は 25 列のデータの行 1 本(ヘッダ抜き・改行なし)。
const testRow = "ryu,standing_light_punch,normal,立ち弱P,4,3,7,13,4,-1,300,false,false,false,,,,p_l,,,,,,,"

func TestRead_AcceptsTwentyFiveColumns(t *testing.T) {
	rows, err := Read(strings.NewReader(testHeader+testRow+"\n"), 0)
	if err != nil {
		t.Fatalf("25 列の CSV が読めない: %v", err)
	}
	if len(rows) != 1 || rows[0].MoveCode != "standing_light_punch" {
		t.Fatalf("rows = %+v", rows)
	}
}

func TestRead_AcceptsFeatureColumnAndKeepsIt(t *testing.T) {
	want, err := Read(strings.NewReader(testHeader+testRow+"\n"), 0)
	if err != nil {
		t.Fatal(err)
	}
	h26 := strings.TrimSuffix(testHeader, "\n") + "," + csvColumnFeatureJA + "\n"
	for _, c := range []struct{ raw, want string }{
		{"", ""}, {"対空", "対空"}, {`"無敵, 対空"`, "無敵, 対空"}, {"  空白  ", "空白"}, {" - ", "-"},
	} {
		got, err := Read(strings.NewReader(h26+testRow+","+c.raw+"\n"), 0)
		if err != nil {
			t.Fatalf("26 列(feature_ja=%q)の CSV が読めない: %v", c.raw, err)
		}
		if len(got) != 1 || got[0].FeatureJA != c.want {
			t.Fatalf("26 列(feature_ja=%q)の FeatureJA = %+v, want %q", c.raw, got, c.want)
		}
		got[0].FeatureJA = ""
		if !reflect.DeepEqual(got, want) {
			t.Errorf("26 列(feature_ja=%q)の行が FeatureJA の外で 25 列と違う:\n got  %+v\n want %+v", c.raw, got, want)
		}
	}
	// ヘッダ名の前後の空白は既存の 25 列と同じく許す。
	h26sp := strings.TrimSuffix(testHeader, "\n") + ", " + csvColumnFeatureJA + " \n"
	if _, err := Read(strings.NewReader(h26sp+testRow+",x\n"), 0); err != nil {
		t.Errorf("26 列目のヘッダの前後の空白で止まった: %v", err)
	}
}

func TestRead_RejectsWrongFeatureHeader(t *testing.T) {
	for _, name := range []string{"feature_en", "feature", "", "notes"} {
		h := strings.TrimSuffix(testHeader, "\n") + "," + name + "\n"
		_, err := Read(strings.NewReader(h+testRow+",x\n"), 0)
		if err == nil {
			t.Errorf("26 列目のヘッダ %q を黙って読んだ", name)
			continue
		}
		if !strings.Contains(err.Error(), `header column 26`) || !strings.Contains(err.Error(), csvColumnFeatureJA) {
			t.Errorf("26 列目のヘッダ %q の誤りの文言 = %q", name, err)
		}
	}
}

func TestRead_RejectsOtherHeaderColumnCounts(t *testing.T) {
	cols := strings.Split(strings.TrimSuffix(testHeader, "\n"), ",")
	for _, c := range []struct {
		name   string
		header []string
	}{
		{"24 列", cols[:len(cols)-1]},
		{"27 列", append(append([]string{}, cols...), csvColumnFeatureJA, "extra")},
		{"4 列", []string{"not", "a", "valid", "header"}},
	} {
		_, err := Read(strings.NewReader(strings.Join(c.header, ",")+"\n"), 0)
		if err == nil {
			t.Errorf("%s のヘッダを黙って読んだ", c.name)
			continue
		}
		// ★文言は従来と同じであること(cmd/seedgen の常設の golden が凍結している)。
		if want := "read header: record on line 1: wrong number of fields"; err.Error() != want {
			t.Errorf("%s のヘッダの誤り = %q, want %q", c.name, err, want)
		}
	}
}

func TestRead_RejectsDataRowColumnCountMismatch(t *testing.T) {
	h26 := strings.TrimSuffix(testHeader, "\n") + "," + csvColumnFeatureJA + "\n"
	for _, c := range []struct{ name, csv string }{
		{"26 列のヘッダ ＋ 25 列の行", h26 + testRow + "\n"},
		{"26 列のヘッダ ＋ 27 列の行", h26 + testRow + ",x,y\n"},
		{"25 列のヘッダ ＋ 26 列の行", testHeader + testRow + ",x\n"},
		{"25 列のヘッダ ＋ 24 列の行", testHeader + strings.TrimSuffix(testRow, ",") + "\n"},
	} {
		_, err := Read(strings.NewReader(c.csv), 0)
		if err == nil {
			t.Errorf("%s を黙って読んだ", c.name)
			continue
		}
		if !strings.Contains(err.Error(), "line 2") || !strings.Contains(err.Error(), "wrong number of fields") {
			t.Errorf("%s の誤りの文言 = %q", c.name, err)
		}
	}
}

// TestRead_FeatureColumnCopyYieldsSameOutput は、リポジトリの character_data/*.csv の全キャラについて、
// 26 列目を足した写しから読んだ行が FeatureJA の外で 25 列の元と同じであり(FeatureJA は前後の空白を落とした
// 26 列目の値)、既存の生成器(moves ・derived-backfill ・move-commands ・game-version)の生成物(up/down の SQL)が
// 25 列の元と 1 バイトも変わらないことを固定する。
func TestRead_FeatureColumnCopyYieldsSameOutput(t *testing.T) {
	files, err := filepath.Glob(filepath.Join(repoRoot(t), "character_data", "*.csv"))
	if err != nil || len(files) == 0 {
		t.Fatalf("character_data/*.csv が見つからない: %v", err)
	}
	sort.Strings(files)

	var order []string
	rows25 := map[string][]MoveRow{}
	rows26 := map[string][]MoveRow{}
	next25, next26 := 0, 0
	for _, f := range files {
		code := strings.TrimSuffix(filepath.Base(f), ".csv")
		src, err := os.ReadFile(f)
		if err != nil {
			t.Fatal(err)
		}
		a, err := Read(bytes.NewReader(src), next25)
		if err != nil {
			t.Fatalf("%s(25 列): %v", code, err)
		}
		b, err := Read(bytes.NewReader(withFeatureColumn(t, src, csvColumnFeatureJA)), next26)
		if err != nil {
			t.Fatalf("%s(26 列の写し): %v", code, err)
		}
		for i := range b {
			if want := strings.TrimSpace(featureSamples[i%len(featureSamples)]); b[i].FeatureJA != want {
				t.Errorf("%s 行 %d: FeatureJA = %q, want %q", code, i+1, b[i].FeatureJA, want)
			}
		}
		if !reflect.DeepEqual(a, withoutFeature(b)) {
			t.Errorf("%s: 26 列の写しから読んだ行が FeatureJA の外で 25 列の元と違う", code)
		}
		order = append(order, code)
		rows25[code], rows26[code] = a, b
		next25 += len(a)
		next26 += len(b)
	}
	if len(order) < 30 {
		t.Fatalf("読んだキャラが %d 件しかない(空回りの疑い)", len(order))
	}

	res25, err25 := Generate(order, rows25)
	res26, err26 := Generate(order, rows26)
	if (err25 == nil) != (err26 == nil) || (err25 != nil && err25.Error() != err26.Error()) {
		t.Fatalf("Generate の誤りが違う: 25 列 = %v ／ 26 列 = %v", err25, err26)
	}
	if err25 != nil {
		t.Fatalf("Generate(25 列): %v", err25)
	}
	if res25.UpSQL != res26.UpSQL || res25.DownSQL != res26.DownSQL {
		t.Errorf("26 列の写しから作った生成物が 25 列の元と違う(up %d/%d bytes ・down %d/%d bytes)",
			len(res25.UpSQL), len(res26.UpSQL), len(res25.DownSQL), len(res26.DownSQL))
	}
	if !reflect.DeepEqual(res25.Stats, res26.Stats) {
		t.Errorf("Stats が違う: %v ／ %v", res25.Stats, res26.Stats)
	}
	// ★M55-02: FeatureJA を持つようになったので、moves 以外の既存の生成器も差 0 であることを見る。
	for _, g := range []struct {
		name string
		fn   func(map[string][]MoveRow) (*Result, error)
	}{
		{"derived-backfill", func(r map[string][]MoveRow) (*Result, error) {
			return GenerateDerivedBackfill(order, r, BackfillHeader("x", ""))
		}},
		{"move-commands", func(r map[string][]MoveRow) (*Result, error) {
			return GenerateMoveCommands(order, r, MoveCommandsHeader("x", ""))
		}},
		{"game-version", func(r map[string][]MoveRow) (*Result, error) {
			return GenerateGameVersion(order, r, GameVersionHeader("x", ""))
		}},
	} {
		a, errA := g.fn(rows25)
		b, errB := g.fn(rows26)
		if errA != nil || errB != nil {
			t.Fatalf("%s: 25 列 = %v ／ 26 列 = %v", g.name, errA, errB)
		}
		if a.UpSQL != b.UpSQL || a.DownSQL != b.DownSQL {
			t.Errorf("%s: 26 列の写しから作った生成物が 25 列の元と違う", g.name)
		}
	}
	t.Logf("%d キャラ ・%d 行 ・up %d bytes で 25 列と 26 列の生成物が一致", len(order), next25, len(res25.UpSQL))
}

// TestCheckHeader_ColumnCount は checkHeader 単体の列の数の契約を固定する。
// ★Read からは届かない分岐である(列の数の誤りは encoding/csv が先に止める)。⇒ 直接呼ぶ。
func TestCheckHeader_ColumnCount(t *testing.T) {
	cols := append([]string{}, csvColumns...)
	for _, c := range []struct {
		name   string
		header []string
		ok     bool
	}{
		{"25 列", cols, true},
		{"26 列", append(append([]string{}, cols...), csvColumnFeatureJA), true},
		{"24 列", cols[:len(cols)-1], false},
		{"27 列", append(append([]string{}, cols...), csvColumnFeatureJA, "extra"), false},
	} {
		err := checkHeader(c.header)
		if c.ok && err != nil {
			t.Errorf("%s: %v", c.name, err)
		}
		if !c.ok {
			if err == nil {
				t.Errorf("%s を通した", c.name)
			} else if !strings.Contains(err.Error(), "want 25 or 26") {
				t.Errorf("%s の誤りの文言 = %q", c.name, err)
			}
		}
	}
}

// withoutFeature は FeatureJA を空にした写しを返す(FeatureJA の外の列を 25 列の行と比べるため)。
func withoutFeature(rows []MoveRow) []MoveRow {
	out := append([]MoveRow(nil), rows...)
	for i := range out {
		out[i].FeatureJA = ""
	}
	return out
}
