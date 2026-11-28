package seedgen

// M55-02: 技の特徴(特徴検索の文)——強度への継承 ・各言語の訳の読み込み。
//
// 入力は 2 つ:
//
//	(1) character_data/<キャラ>.csv の任意の 26 列目 feature_ja(MoveRow.FeatureJA)。開発者が日本語で書く。
//	(2) character_data/features/<言語>/<キャラ>.csv(訳。列 move_code,source_ja,feature)。AI の段が作る。
//
// 出力は「継承の後の値」であり、move_features の行(技 ・言語 ・文)になる(-mode features)。
//
// ★継承の規則の正本は本ファイルである(外部の入力ツールの表示は同じ規則の写し)。規則は
// docs/handover/session-prompts/20261110-move-feature-tool-requests.md の §C ・§D ・§E、
// 検証用の表は同 §F(testdata/m55-02/ に原文のまま写した)。

import (
	"encoding/csv"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

// 継承の結果の出どころ(§F の resolve.csv の source 列と同じ値)。
const (
	FeatureSourceOwn       = "own"       // その行の値
	FeatureSourceInherited = "inherited" // まとまりの中の別の行から継いだ
	FeatureSourceStopped   = "stopped"   // "-" で継承を止めた(特徴なし)
	FeatureSourceNone      = "none"      // 値も継承元も無い(特徴なし)
)

// featureStopMark は「この行は特徴なし。継承もしない ・継承元にもならない」の印(前後の空白を落とした後)。
const featureStopMark = "-"

// featureGroupCategory はまとまり(強度の違い)を作る category。必殺技だけ(§D の 2)。
const featureGroupCategory = "special"

// featureStrengthOrder は継承元を探す順(弱 → 中 → 強 → OD)。move_code の語として現れる綴り。
var featureStrengthOrder = []string{"light", "medium", "heavy", "od"}

// FeatureLanguageJA は日本語(特徴の正本)の言語コード。
const FeatureLanguageJA = "ja"

// FeatureTranslationLanguages は訳を持つ言語のコード(アプリの言語コード＝web/src/lib/language.ts の
// SUPPORTED_LANGUAGES から ja を除いたもの)。★M55-02 の Plan で開発者が 4 つに決めた(zh-Hant を含む)。
// ★並びは生成物の並び(golden)に出る。言語を足すときは末尾へ。
var FeatureTranslationLanguages = []string{"en", "zh-Hans", "zh-Hant", "ko"}

// featureTranslationColumns は訳のファイルのヘッダ。
var featureTranslationColumns = []string{"move_code", "source_ja", "feature"}

// featureTranslationDir は訳のファイルの置き場(-data からの相対)。<dir>/<言語>/<キャラ>.csv。
const featureTranslationDir = "features"

func isFeatureStrength(s string) bool {
	for _, w := range featureStrengthOrder {
		if s == w {
			return true
		}
	}
	return false
}

// FeatureGroupKey は技のまとまりのキーと強度を返す。まとまりの外の技は (moveCode, "") を返す。
//
// 規則(§C ・§D ・§E):
//   - まとまりは必殺技(category=special)だけ。
//   - move_code の末尾の語が強度(light ・medium ・heavy ・od)なら、それを外した残りがキー。
//   - 末尾に無ければ、2 番目以降で最初の強度の語を外す(例 flame_light_kachousen → flame_kachousen)。
//   - 先頭の語は強度と見なさない(例 light はまとまりの外)。
func FeatureGroupKey(moveCode, category string) (key, strength string) {
	if category != featureGroupCategory {
		return moveCode, ""
	}
	words := strings.Split(moveCode, "_")
	n := len(words)
	if n >= 2 && isFeatureStrength(words[n-1]) {
		return strings.Join(words[:n-1], "_"), words[n-1]
	}
	for i := 1; i < n; i++ {
		if isFeatureStrength(words[i]) {
			rest := append(append([]string{}, words[:i]...), words[i+1:]...)
			return strings.Join(rest, "_"), words[i]
		}
	}
	return moveCode, ""
}

// ResolvedFeature は 1 行の継承の結果である。
type ResolvedFeature struct {
	MoveCode string
	Value    string // 継承の後の日本語(特徴なしは空)
	Source   string // FeatureSource*
	From     string // 継承元の move_code(Source=inherited のときだけ)
}

// ResolveFeatures は 1 キャラの行に強度の継承を当て、行の順に結果を返す。
//
// 規則(§C ・§D ・§E。§F の resolve.csv が検証用の表):
//  1. まとまりは FeatureGroupKey のとおり。
//  2. 空の行は、弱 → 中 → 強 → OD の順で最初に値のある行の値を継ぐ(自分の行は除く)。
//  3. 値のある行は、その行の値を使う。
//  4. "-" の行は特徴なし。継承もしない。継承元にもならない。
//  5. まとまりの外の技は、その行の値だけを使う。
//  6. 前後の空白は落としてから判定 ・保存する。
//
// ★同じまとまりに同じ強度の行が 2 つ以上あるときは止める(開発者の決定 2026-11-11)。
// 黙って片方を選ぶと、CSV の行の順で結果が変わるためである。
func ResolveFeatures(charCode string, rows []MoveRow) ([]ResolvedFeature, error) {
	groups := map[string]map[string]int{} // key → 強度 → 行の添字
	keys := make([]string, len(rows))
	strengths := make([]string, len(rows))
	for i, r := range rows {
		key, strength := FeatureGroupKey(r.MoveCode, r.Category)
		keys[i], strengths[i] = key, strength
		if strength == "" {
			continue
		}
		g := groups[key]
		if g == nil {
			g = map[string]int{}
			groups[key] = g
		}
		if j, dup := g[strength]; dup {
			return nil, fmt.Errorf("%s: 特徴のまとまり %q に強度 %s の行が 2 つある(%s ・%s)。"+
				"どちらを継承元にするかが行の順で変わるため止める。move_code を見直すこと",
				charCode, key, strength, rows[j].MoveCode, r.MoveCode)
		}
		g[strength] = i
	}

	value := func(i int) string { return strings.TrimSpace(rows[i].FeatureJA) }
	out := make([]ResolvedFeature, len(rows))
	for i, r := range rows {
		v := value(i)
		res := ResolvedFeature{MoveCode: r.MoveCode}
		switch {
		case v == featureStopMark:
			res.Source = FeatureSourceStopped
		case v != "":
			res.Source, res.Value = FeatureSourceOwn, v
		case strengths[i] != "":
			res.Source = FeatureSourceNone
			for _, s := range featureStrengthOrder {
				j, ok := groups[keys[i]][s]
				if !ok || j == i {
					continue
				}
				if src := value(j); src != "" && src != featureStopMark {
					res.Source, res.Value, res.From = FeatureSourceInherited, src, rows[j].MoveCode
					break
				}
			}
		default:
			res.Source = FeatureSourceNone
		}
		out[i] = res
	}
	return out, nil
}

// FeatureTranslation は訳のファイルの 1 行である。
type FeatureTranslation struct {
	MoveCode string
	SourceJA string // 訳したときの日本語(前後の空白を落とした後)。今の日本語と違えば古い訳
	Feature  string // 訳文(前後の空白を落とした後)
}

// ReadFeatureTranslations は訳のファイル(列 move_code,source_ja,feature)を読む。
// ヘッダの誤り ・空の move_code ・同じ move_code の 2 回目は止める。
func ReadFeatureTranslations(r io.Reader) (map[string]FeatureTranslation, error) {
	cr := csv.NewReader(r)
	cr.FieldsPerRecord = len(featureTranslationColumns)
	header, err := cr.Read()
	if err != nil {
		return nil, fmt.Errorf("read header: %w", err)
	}
	if strings.HasPrefix(header[0], utf8BOM) {
		return nil, fmt.Errorf("訳のファイルに BOM が付いている(BOM を外して UTF-8 で保存し直すこと)")
	}
	for i, want := range featureTranslationColumns {
		if strings.TrimSpace(header[i]) != want {
			return nil, fmt.Errorf("header column %d = %q, want %q(ヘッダは %s)",
				i+1, header[i], want, strings.Join(featureTranslationColumns, ","))
		}
	}
	out := map[string]FeatureTranslation{}
	line := 1
	for {
		rec, err := cr.Read()
		if err == io.EOF {
			break
		}
		line++
		if err != nil {
			return nil, fmt.Errorf("line %d: %w", line, err)
		}
		t := FeatureTranslation{
			MoveCode: strings.TrimSpace(rec[0]),
			SourceJA: strings.TrimSpace(rec[1]),
			Feature:  strings.TrimSpace(rec[2]),
		}
		if t.MoveCode == "" {
			return nil, fmt.Errorf("line %d: move_code が空", line)
		}
		if _, dup := out[t.MoveCode]; dup {
			return nil, fmt.Errorf("line %d: move_code %q が 2 回ある", line, t.MoveCode)
		}
		out[t.MoveCode] = t
	}
	return out, nil
}

// FeatureTranslationPath は訳のファイルのパス(<dataDir>/features/<言語>/<キャラ>.csv)。
func FeatureTranslationPath(dataDir, language, charCode string) string {
	return filepath.Join(dataDir, featureTranslationDir, language, charCode+".csv")
}

// LoadFeatureTranslations は 1 キャラの訳のファイルを FeatureTranslationLanguages の全言語について読む。
// ★ファイルが無い言語は空(訳が 1 つも無い)として扱い、止めない(訳は日本語より後から来るため)。
func LoadFeatureTranslations(dataDir, charCode string) (map[string]map[string]FeatureTranslation, error) {
	out := map[string]map[string]FeatureTranslation{}
	for _, lang := range FeatureTranslationLanguages {
		path := FeatureTranslationPath(dataDir, lang, charCode)
		f, err := os.Open(path)
		if errors.Is(err, os.ErrNotExist) {
			out[lang] = map[string]FeatureTranslation{}
			continue
		}
		if err != nil {
			return nil, fmt.Errorf("open %s: %w", path, err)
		}
		tr, err := ReadFeatureTranslations(f)
		f.Close()
		if err != nil {
			return nil, fmt.Errorf("%s: %w", path, err)
		}
		out[lang] = tr
	}
	return out, nil
}

// FeatureValue は move_features の 1 行の元(技 ・文)。言語は FeatureLanguageRows が持つ。
type FeatureValue struct {
	MoveCode string
	Feature  string
}

// FeatureTranslationIssue は訳の要る行(訳が無い ・古い)1 つ。単位は継承元の行(自分の日本語を持つ行)である。
type FeatureTranslationIssue struct {
	MoveCode    string
	Status      string // FeatureTranslationMissing / FeatureTranslationStale
	SourceJA    string // 今の日本語(これを訳す)
	OldSourceJA string // 古い訳のときの、訳したときの日本語
	OldFeature  string // 古い訳のときの、その訳文
}

// 訳の要る行の状態(feature-todo の status 列)。
const (
	FeatureTranslationMissing = "missing" // 訳が無い(行が無い ・訳文が空)
	FeatureTranslationStale   = "stale"   // 訳したときの日本語が今の日本語と違う
)

// FeatureLanguageRows は 1 言語の継承の後の行と、訳の要る行 ・使われない訳の行。
type FeatureLanguageRows struct {
	Language string
	Rows     []FeatureValue            // 継承の後の値(行の順)。特徴なし ・訳の無い行は持たない
	Issues   []FeatureTranslationIssue // 訳の要る行(日本語は常に空)
	Unused   []string                  // 継承元でない(または CSV に無い)move_code の訳の行。投入しない
}

// CharacterFeatures は 1 キャラの特徴の全言語分である。Languages は ja → FeatureTranslationLanguages の順。
type CharacterFeatures struct {
	CharacterCode string
	Resolved      []ResolvedFeature
	Languages     []FeatureLanguageRows
}

// BuildCharacterFeatures は 1 キャラの行と訳から、継承の後の全言語の行を作る。
//
// 訳にも日本語と同じ継承を当てる——日本語で継いだ行は、訳でも同じ継承元の訳を使う。
// ★古い訳 ・訳の無い行は入れない(その言語の行を持たない)。止めはせず Issues に出す。
func BuildCharacterFeatures(charCode string, rows []MoveRow, translations map[string]map[string]FeatureTranslation) (*CharacterFeatures, error) {
	resolved, err := ResolveFeatures(charCode, rows)
	if err != nil {
		return nil, err
	}
	cf := &CharacterFeatures{CharacterCode: charCode, Resolved: resolved}

	own := map[string]string{} // 継承元(自分の日本語を持つ行)の move_code → 日本語
	ja := FeatureLanguageRows{Language: FeatureLanguageJA}
	for _, r := range resolved {
		if r.Source == FeatureSourceOwn {
			own[r.MoveCode] = r.Value
		}
		if r.Value != "" {
			ja.Rows = append(ja.Rows, FeatureValue{MoveCode: r.MoveCode, Feature: r.Value})
		}
	}
	cf.Languages = append(cf.Languages, ja)

	for _, lang := range FeatureTranslationLanguages {
		tr := translations[lang]
		lr := FeatureLanguageRows{Language: lang}
		good := map[string]string{}
		for _, r := range resolved {
			if r.Source != FeatureSourceOwn {
				continue
			}
			t, ok := tr[r.MoveCode]
			switch {
			case !ok || t.Feature == "":
				lr.Issues = append(lr.Issues, FeatureTranslationIssue{
					MoveCode: r.MoveCode, Status: FeatureTranslationMissing, SourceJA: r.Value})
			case t.SourceJA != r.Value:
				lr.Issues = append(lr.Issues, FeatureTranslationIssue{
					MoveCode: r.MoveCode, Status: FeatureTranslationStale, SourceJA: r.Value,
					OldSourceJA: t.SourceJA, OldFeature: t.Feature})
			default:
				good[r.MoveCode] = t.Feature
			}
		}
		for _, r := range resolved {
			src := r.MoveCode
			switch r.Source {
			case FeatureSourceOwn:
			case FeatureSourceInherited:
				src = r.From
			default:
				continue
			}
			if v, ok := good[src]; ok {
				lr.Rows = append(lr.Rows, FeatureValue{MoveCode: r.MoveCode, Feature: v})
			}
		}
		for code := range tr {
			if _, ok := own[code]; !ok {
				lr.Unused = append(lr.Unused, code)
			}
		}
		sort.Strings(lr.Unused)
		cf.Languages = append(cf.Languages, lr)
	}
	return cf, nil
}
