package seedgen

// M55-02: 特徴の投入マイグレの生成(-mode features)と訳の要る行の一覧(-mode feature-todo)のテスト。
//
// ★本サブでは実物の投入マイグレを作らない(指示書 §1.3)。⇒ 写しの CSV から生成し、生成物を
// golden として凍結する(testdata/m55-02/)。
//
// 写し(testdata/m55-02/):
//   - character_data/ryu.csv            … 着手時点の character_data/ryu.csv の写し(25 列)
//   - ryu.feature.csv                   … 差分 CSV(既存キャラ向けの外部ツールの出力の形)
//   - character_data/features/{en,ko}/  … 訳(zh-Hans ・zh-Hant は置かない＝訳が無い言語)
//
// 生成の道筋は新規キャラと同じ＝差分を 26 列目へ合わせ込み(MergeFeatureDiff)→ 読み直し → 生成。
// ★golden の更新: TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestM5502_
// ★internal/infra/migration の migrate_m5502_seed_test.go が、この golden を実際の DB へ流す。

import (
	"bytes"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// M5502FeaturesGoldenStem は特徴の投入マイグレの golden の stem(testdata/m55-02/ の中。migrations/ には置かない)。
const M5502FeaturesGoldenStem = "000099_data_seed_move_features_m5502_fixture"

const m5502Dir = "testdata/m55-02"

// m5502FixtureRows は写しの ryu.csv へ差分を合わせ込み、26 列の行を返す。
func m5502FixtureRows(t *testing.T) []MoveRow {
	t.Helper()
	src, err := os.ReadFile(filepath.Join(m5502Dir, "character_data", "ryu.csv"))
	if err != nil {
		t.Fatal(err)
	}
	diff, err := os.ReadFile(filepath.Join(m5502Dir, "ryu.feature.csv"))
	if err != nil {
		t.Fatal(err)
	}
	merged, _, err := MergeFeatureDiff(src, diff)
	if err != nil {
		t.Fatal(err)
	}
	rows, err := Read(bytes.NewReader(merged), 0)
	if err != nil {
		t.Fatal(err)
	}
	return rows
}

func m5502Generate(t *testing.T) (*Result, []*CharacterFeatures) {
	t.Helper()
	tr, err := LoadFeatureTranslations(filepath.Join(m5502Dir, "character_data"), "ryu")
	if err != nil {
		t.Fatal(err)
	}
	res, all, err := GenerateFeatures([]string{"ryu"}, map[string][]MoveRow{"ryu": m5502FixtureRows(t)},
		map[string]map[string]map[string]FeatureTranslation{"ryu": tr},
		FeaturesHeader(M5502FeaturesGoldenStem, "M55-02: 生成器のテスト用の写し(実物の投入マイグレではない)"))
	if err != nil {
		t.Fatal(err)
	}
	return res, all
}

// TestM5502_FeaturesMigrationGolden は生成物を golden で凍結する。
func TestM5502_FeaturesMigrationGolden(t *testing.T) {
	res, _ := m5502Generate(t)
	for _, c := range []struct{ dir, got string }{{"up", res.UpSQL}, {"down", res.DownSQL}} {
		path := filepath.Join(m5502Dir, M5502FeaturesGoldenStem+"."+c.dir+".sql")
		if os.Getenv(goldenUpdateEnv) != "" {
			if err := os.WriteFile(path, []byte(c.got), 0o644); err != nil {
				t.Fatal(err)
			}
			continue
		}
		want, err := os.ReadFile(path)
		if err != nil {
			t.Fatalf("%s が無い(%s=1 で作る): %v", path, goldenUpdateEnv, err)
		}
		if string(want) != c.got {
			t.Errorf("%s が生成物と違う。CSV ・訳 ・規則のどれが変わったかを特定してから更新すること", path)
		}
	}
	// 件数(ja 13 = own 6 ＋ 継承 7 ／ en 11 ／ ko 3 ／ zh 0)。★golden の中身の取り違えを件数でも見る。
	if got := res.Stats["ryu"]; got != 13+11+3 {
		t.Errorf("Stats[ryu] = %d, want %d", got, 13+11+3)
	}
}

// TestM5502_FeaturesContent は継承の後の値と訳の扱いを生成物の中身で確かめる。
func TestM5502_FeaturesContent(t *testing.T) {
	res, all := m5502Generate(t)
	if len(all) != 1 {
		t.Fatalf("all = %d", len(all))
	}
	byLang := map[string]map[string]string{}
	for _, l := range all[0].Languages {
		m := map[string]string{}
		for _, r := range l.Rows {
			m[r.MoveCode] = r.Feature
		}
		byLang[l.Language] = m
	}
	ja := byLang["ja"]
	for code, want := range map[string]string{
		"hadoken_light": "前方へ弾を撃つ。", "hadoken_medium": "前方へ弾を撃つ。", "hadoken_heavy": "前方へ弾を撃つ。",
		"hadoken_od":      "弾が二発になる。",
		"shoryuken_light": "無敵の対空技。", "shoryuken_medium": "無敵の対空技。",
		"tatsumaki_senpu_kyaku_od": "その場で回転する。", "tatsumaki_senpu_kyaku_light": "その場で回転する。",
		"collarbone_breaker":       "前進する二段技。",
		"denjin_charge_od_hadoken": `'引用符'と"二重引用符", カンマ`,
	} {
		if ja[code] != want {
			t.Errorf("ja %s = %q, want %q", code, ja[code], want)
		}
	}
	if _, ok := ja["shoryuken_heavy"]; ok {
		t.Errorf("'-' の行(shoryuken_heavy)が入った")
	}
	if ja["shoryuken_od"] != "無敵の対空技。" {
		t.Errorf("shoryuken_od は弱から継ぐ(強の '-' は継承元にならない): %q", ja["shoryuken_od"])
	}
	if _, ok := ja["denjin_charge_hadoken"]; ok {
		t.Errorf("denjin_charge_hadoken(強度の語が無い＝まとまりの外)が継いだ")
	}
	if len(ja) != 13 {
		t.Errorf("ja の行 = %d, want 13: %v", len(ja), ja)
	}
	// en: 古い訳(hadoken_od)は入れない ・継いだ行は継承元の訳 ・使われない訳(hadoken_medium の行)は投入しない。
	en := byLang["en"]
	if _, ok := en["hadoken_od"]; ok {
		t.Errorf("古い訳 hadoken_od が入った")
	}
	if en["hadoken_medium"] != "Fires a projectile forward." {
		t.Errorf("en hadoken_medium = %q(継承元 hadoken_light の訳を継ぐ)", en["hadoken_medium"])
	}
	if len(en) != 11 || len(byLang["ko"]) != 3 {
		t.Errorf("en の行 = %d(want 11)・ko の行 = %d(want 3)", len(en), len(byLang["ko"]))
	}
	if len(byLang["zh-Hans"]) != 0 || len(byLang["zh-Hant"]) != 0 {
		t.Errorf("訳の無い言語に行がある")
	}
	if !strings.Contains(res.UpSQL, "'''引用符''と\"二重引用符\", カンマ'") {
		t.Errorf("単一引用符が二重化されていない")
	}
	if strings.Contains(res.UpSQL, "INSERT INTO move_features (move_id, language, feature)\nSELECT m.id, 'zh-Hans'") {
		t.Errorf("行の無い言語の INSERT が出た")
	}

	todo, n, err := RenderFeatureTodo(all)
	if err != nil {
		t.Fatal(err)
	}
	lines := strings.Split(strings.TrimSuffix(todo, "\n"), "\n")
	if lines[0] != "character_code,language,move_code,status,source_ja,old_source_ja,old_feature" {
		t.Errorf("todo のヘッダ = %q", lines[0])
	}
	// own は 6 行。en: 古い 1 ＋ 無い 1(denjin_charge_od_hadoken)／ zh-Hans ・zh-Hant: 無い 6 ずつ ／ ko: 無い 5。
	if n != 2+6+6+5 || len(lines)-1 != n {
		t.Errorf("todo の行 = %d(%d lines), want %d:\n%s", n, len(lines)-1, 2+6+6+5, todo)
	}
	if !strings.Contains(todo, "ryu,en,hadoken_od,stale,弾が二発になる。,弾が一発。,Fires one projectile.\n") {
		t.Errorf("todo に古い訳の行が無い:\n%s", todo)
	}
	report := FeatureReport(all)
	for _, want := range []string{"ryu ja: 行 13\n", "ryu en: 行 11 / 訳が無い 1 / 古い訳 1 / 使われない訳 1\n", "  使われない訳: hadoken_medium\n"} {
		if !strings.Contains(report, want) {
			t.Errorf("report に %q が無い:\n%s", want, report)
		}
	}
}
