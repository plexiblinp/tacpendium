package seedgen

// M55-02: 強度への継承 ・訳の読み込みのテスト。
//
// ★§F の 2 つの表(外部ツール担当から受け取った検証用の表)を testdata/m55-02/ へ原文のまま写し、
// そのまま入力 ・期待値にする(docs/handover/session-prompts/20261110-move-feature-tool-requests.md §F)。
// ★表を書き換えて緑にしない —— 表と結果が違えば、それは生成器の不具合である(指示書 §9.1)。

import (
	"encoding/csv"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

func readTestCSV(t *testing.T, name string) [][]string {
	t.Helper()
	f, err := os.Open(filepath.Join("testdata", "m55-02", name))
	if err != nil {
		t.Fatal(err)
	}
	defer f.Close()
	recs, err := csv.NewReader(f).ReadAll()
	if err != nil {
		t.Fatalf("%s: %v", name, err)
	}
	return recs
}

// TestFeatureGroupKey_SectionF1 は §F.1 group-key.csv(まとまりの作り方 10 例)を固定する。
func TestFeatureGroupKey_SectionF1(t *testing.T) {
	recs := readTestCSV(t, "group-key.csv")
	if got := strings.Join(recs[0], ","); got != "no,move_code,category,group_key,strength" {
		t.Fatalf("ヘッダ = %q", got)
	}
	if len(recs)-1 != 10 {
		t.Fatalf("例の数 = %d, want 10(§F.1)", len(recs)-1)
	}
	for _, r := range recs[1:] {
		key, strength := FeatureGroupKey(r[1], r[2])
		if key != r[3] || strength != r[4] {
			t.Errorf("例 %s %s(%s): got (%q, %q), want (%q, %q)", r[0], r[1], r[2], key, strength, r[3], r[4])
		}
	}
}

// TestResolveFeatures_SectionF2 は §F.2 resolve.csv(継承 8 場面 ・27 行)を固定する。
// value ・source ・from の 3 つを期待に入れる。場面ごとに 1 キャラとして解く。
func TestResolveFeatures_SectionF2(t *testing.T) {
	recs := readTestCSV(t, "resolve.csv")
	if got := strings.Join(recs[0], ","); got != "case,move_code,category,feature_ja_input,value,source,from" {
		t.Fatalf("ヘッダ = %q", got)
	}
	if len(recs)-1 != 27 {
		t.Fatalf("行の数 = %d, want 27(§F.2)", len(recs)-1)
	}
	var cases []string
	byCase := map[string][][]string{}
	for _, r := range recs[1:] {
		if _, ok := byCase[r[0]]; !ok {
			cases = append(cases, r[0])
		}
		byCase[r[0]] = append(byCase[r[0]], r)
	}
	if len(cases) != 8 {
		t.Fatalf("場面の数 = %d, want 8(§F.2)", len(cases))
	}
	checked := 0
	for _, c := range cases {
		var rows []MoveRow
		for _, r := range byCase[c] {
			// ★入力は前後の空白を落とさずに渡す(規則 6 ＝落とすのは ResolveFeatures の側)。
			rows = append(rows, MoveRow{MoveCode: r[1], Category: r[2], FeatureJA: r[3]})
		}
		got, err := ResolveFeatures("case", rows)
		if err != nil {
			t.Fatalf("場面 %s: %v", c, err)
		}
		for i, r := range byCase[c] {
			want := ResolvedFeature{MoveCode: r[1], Value: r[4], Source: r[5], From: r[6]}
			if got[i] != want {
				t.Errorf("場面 %s 行 %s: got %+v, want %+v", c, r[1], got[i], want)
			}
			checked++
		}
	}
	if checked != 27 {
		t.Fatalf("確かめた行 = %d, want 27", checked)
	}
}

// TestResolveFeatures_StopsOnSameStrengthTwice は同じまとまり ・同じ強度の 2 行で止まることを固定する
// (開発者の決定)。誤りの文にキャラ ・まとまりのキー ・強度 ・2 つの move_code が出る。
func TestResolveFeatures_StopsOnSameStrengthTwice(t *testing.T) {
	rows := []MoveRow{
		{MoveCode: "x_light_y", Category: "special", FeatureJA: "a"},
		{MoveCode: "x_medium_y", Category: "special"},
		{MoveCode: "x_y_light", Category: "special", FeatureJA: "b"},
	}
	_, err := ResolveFeatures("ryu", rows)
	if err == nil {
		t.Fatal("同じ強度の 2 行で止まらなかった")
	}
	for _, want := range []string{"ryu", `"x_y"`, "light", "x_light_y", "x_y_light"} {
		if !strings.Contains(err.Error(), want) {
			t.Errorf("誤りの文 %q に %q が無い", err, want)
		}
	}
	// まとまりの外(特殊技)なら同じ形でも止めない(まとまりは必殺技だけ)。
	for i := range rows {
		rows[i].Category = "unique"
	}
	if _, err := ResolveFeatures("ryu", rows); err != nil {
		t.Errorf("まとまりの外で止まった: %v", err)
	}
}

const trHeader = "move_code,source_ja,feature\n"

func TestReadFeatureTranslations(t *testing.T) {
	got, err := ReadFeatureTranslations(strings.NewReader(trHeader + "a, 日本語 ,  訳  \nb,\"x, y\",\"z\"\n"))
	if err != nil {
		t.Fatal(err)
	}
	want := map[string]FeatureTranslation{
		"a": {MoveCode: "a", SourceJA: "日本語", Feature: "訳"},
		"b": {MoveCode: "b", SourceJA: "x, y", Feature: "z"},
	}
	if !reflect.DeepEqual(got, want) {
		t.Errorf("got %+v, want %+v", got, want)
	}
	for _, c := range []struct{ name, in, want string }{
		{"ヘッダ違い", "move_code,feature_ja,feature\n", "header column 2"},
		{"列の数", "move_code,source_ja\n", "wrong number of fields"},
		{"同じ move_code", trHeader + "a,x,y\na,x,z\n", `"a" が 2 回`},
		{"空の move_code", trHeader + " ,x,y\n", "move_code が空"},
		{"BOM", "\ufeff" + trHeader + "a,x,y\n", "BOM が付いている"},
	} {
		_, err := ReadFeatureTranslations(strings.NewReader(c.in))
		if err == nil || !strings.Contains(err.Error(), c.want) {
			t.Errorf("%s: err = %v, want %q を含む", c.name, err, c.want)
		}
	}
}

// featureFixtureRows は継承 ・訳のテストに使う 1 キャラ分の行。
func featureFixtureRows() []MoveRow {
	return []MoveRow{
		{MoveCode: "hadoken_light", Category: "special", FeatureJA: "弾を撃つ"},
		{MoveCode: "hadoken_medium", Category: "special"},
		{MoveCode: "hadoken_od", Category: "special", FeatureJA: "二発の弾"},
		{MoveCode: "shoryuken_light", Category: "special", FeatureJA: "対空"},
		{MoveCode: "shoryuken_heavy", Category: "special", FeatureJA: "-"},
		{MoveCode: "collarbone_breaker", Category: "unique", FeatureJA: "二段技"},
		{MoveCode: "standing_light_punch", Category: "normal"},
	}
}

// TestBuildCharacterFeatures_Translations は訳の継承 ・古い訳 ・訳の無い行 ・使われない訳を固定する。
func TestBuildCharacterFeatures_Translations(t *testing.T) {
	tr := map[string]map[string]FeatureTranslation{
		"en": {
			"hadoken_light":      {MoveCode: "hadoken_light", SourceJA: "弾を撃つ", Feature: "Fires a projectile"},
			"hadoken_od":         {MoveCode: "hadoken_od", SourceJA: "一発の弾", Feature: "One projectile"}, // 古い
			"shoryuken_light":    {MoveCode: "shoryuken_light", SourceJA: "対空", Feature: "Anti-air"},
			"hadoken_medium":     {MoveCode: "hadoken_medium", SourceJA: "弾を撃つ", Feature: "unused"}, // 継承元でない
			"collarbone_breaker": {MoveCode: "collarbone_breaker", SourceJA: "二段技", Feature: ""},    // 訳文が空＝無い
		},
	}
	cf, err := BuildCharacterFeatures("ryu", featureFixtureRows(), tr)
	if err != nil {
		t.Fatal(err)
	}
	var langs []string
	for _, l := range cf.Languages {
		langs = append(langs, l.Language)
	}
	if want := []string{"ja", "en", "zh-Hans", "zh-Hant", "ko"}; !reflect.DeepEqual(langs, want) {
		t.Fatalf("言語 = %v, want %v", langs, want)
	}
	ja, en, ko := cf.Languages[0], cf.Languages[1], cf.Languages[4]
	wantJA := []FeatureValue{
		{"hadoken_light", "弾を撃つ"}, {"hadoken_medium", "弾を撃つ"}, {"hadoken_od", "二発の弾"},
		{"shoryuken_light", "対空"}, {"collarbone_breaker", "二段技"},
	}
	if !reflect.DeepEqual(ja.Rows, wantJA) || len(ja.Issues) != 0 {
		t.Errorf("ja = %+v / issues %+v, want %+v", ja.Rows, ja.Issues, wantJA)
	}
	// en: 継いだ行(hadoken_medium)は継承元(hadoken_light)の訳。古い訳 ・訳文が空の行は入れない。
	wantEN := []FeatureValue{
		{"hadoken_light", "Fires a projectile"}, {"hadoken_medium", "Fires a projectile"}, {"shoryuken_light", "Anti-air"},
	}
	if !reflect.DeepEqual(en.Rows, wantEN) {
		t.Errorf("en rows = %+v, want %+v", en.Rows, wantEN)
	}
	wantIssues := []FeatureTranslationIssue{
		{MoveCode: "hadoken_od", Status: FeatureTranslationStale, SourceJA: "二発の弾", OldSourceJA: "一発の弾", OldFeature: "One projectile"},
		{MoveCode: "collarbone_breaker", Status: FeatureTranslationMissing, SourceJA: "二段技"},
	}
	if !reflect.DeepEqual(en.Issues, wantIssues) {
		t.Errorf("en issues = %+v, want %+v", en.Issues, wantIssues)
	}
	if !reflect.DeepEqual(en.Unused, []string{"hadoken_medium"}) {
		t.Errorf("en unused = %v", en.Unused)
	}
	// ko: ファイルが無い＝全部の継承元が「訳が無い」。行は持たない。
	if len(ko.Rows) != 0 || len(ko.Issues) != 4 {
		t.Errorf("ko = %+v / %d issues, want 0 rows / 4 issues", ko.Rows, len(ko.Issues))
	}
}

func TestLoadFeatureTranslations_MissingFileIsEmpty(t *testing.T) {
	dir := t.TempDir()
	p := FeatureTranslationPath(dir, "en", "ryu")
	if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(p, []byte(trHeader+"a,x,y\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	got, err := LoadFeatureTranslations(dir, "ryu")
	if err != nil {
		t.Fatal(err)
	}
	if len(got) != 4 || len(got["en"]) != 1 || len(got["ko"]) != 0 {
		t.Errorf("got %+v", got)
	}
	if want := filepath.Join(dir, "features", "en", "ryu.csv"); p != want {
		t.Errorf("path = %s, want %s", p, want)
	}
	if err := os.WriteFile(p, []byte("bad\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if _, err := LoadFeatureTranslations(dir, "ryu"); err == nil || !strings.Contains(err.Error(), p) {
		t.Errorf("壊れた訳のファイルで止まらない ・パスが出ない: %v", err)
	}
}
