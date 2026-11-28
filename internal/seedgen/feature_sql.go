package seedgen

// M55-02: 技の特徴の投入マイグレの生成(-mode features)と、訳の要る行の一覧(-mode feature-todo)。

import (
	"bytes"
	"encoding/csv"
	"fmt"
	"strings"

	"github.com/plexiblinp/tacpendium/internal/moveindex"
)

// FeaturesHeader は -mode features の生成ヘッダ。
func FeaturesHeader(stem, note string) func(dir string) string {
	return func(dir string) string {
		h := "-- " + stem + "." + dir + ".sql\n"
		if note != "" {
			h += "-- " + note + "\n"
		}
		h += "-- 本ファイルは cmd/seedgen -mode features が character_data/<キャラ>.csv の 26 列目(feature_ja)と\n" +
			"-- character_data/features/<言語>/<キャラ>.csv(訳)から生成した成果物(手編集しない)。M55-02。\n" +
			"-- ★層 B(CC-BY-SA-4.0)。技の特徴を GAME_TABLES(move_features)へ書くため `_data_` を持つ。\n" +
			"-- 値は強度の継承(internal/seedgen/feature.go)を当てた後のもの。古い訳 ・訳の無い行は入れない。\n"
		if dir == "up" {
			h += "-- up は対象キャラの特徴を入れ直す(そのキャラの move_features を消してから入れる)。\n\n"
		} else {
			h += "-- down は対象キャラの move_features を消す。\n" +
				"-- ★up の前の行へは戻せない(前の値を記録していない)。前の投入マイグレの行も消える。\n\n"
		}
		return h
	}
}

// FeatureLanguages は move_features の言語の並び(ja → 訳の言語)。生成物の並びに出る。
func FeatureLanguages() []string {
	return append([]string{FeatureLanguageJA}, FeatureTranslationLanguages...)
}

// GenerateFeatures は対象キャラの特徴(日本語 ・訳。継承の後)を入れ直すマイグレを生成する。
//
// translations はキャラ code → 言語 → 訳(LoadFeatureTranslations の結果)。キャラが無ければ訳は 0 件。
// ★Stats はキャラごとの全言語の行の数。CharacterFeatures は訳の要る行 ・使われない訳の報告に使う。
//
// ★投入は (キャラ code, move_code) で moves を引く(move_commands と同じ形)。⇒ CSV の行にだけ付き、
// 利用者が作るラッシュ版の行には付かない。DB に無い move_code の行は黙って入らない
// (生成したマイグレを DB へ流すテストが行の数で確かめる)。
// ★言語ごとに INSERT を分ける(1 文の UNION ALL の数を技の数で抑える。SQLite の複合 SELECT の上限)。
func GenerateFeatures(charOrder []string, rowsByChar map[string][]MoveRow,
	translations map[string]map[string]map[string]FeatureTranslation, header func(dir string) string,
) (*Result, []*CharacterFeatures, error) {
	if err := validate(charOrder, rowsByChar); err != nil {
		return nil, nil, err
	}
	res := &Result{Index: moveindex.New(), Stats: map[string]int{}}
	var all []*CharacterFeatures
	var up strings.Builder
	up.WriteString(header("up"))
	var downBlocks []string
	for _, code := range charOrder {
		cf, err := BuildCharacterFeatures(code, rowsByChar[code], translations[code])
		if err != nil {
			return nil, nil, err
		}
		all = append(all, cf)
		n := 0
		var counts []string
		for _, l := range cf.Languages {
			n += len(l.Rows)
			counts = append(counts, fmt.Sprintf("%s %d", l.Language, len(l.Rows)))
		}
		res.Stats[code] = n
		fmt.Fprintf(&up, "-- ===== %s (%s) =====\n", code, strings.Join(counts, " / "))
		up.WriteString(featuresDelete(code))
		for _, l := range cf.Languages {
			if len(l.Rows) > 0 {
				writeFeaturesInsert(&up, code, l)
			}
		}
		downBlocks = append(downBlocks, fmt.Sprintf("-- ===== %s =====\n", code)+featuresDelete(code))
	}
	var down strings.Builder
	down.WriteString(header("down"))
	for i := len(downBlocks) - 1; i >= 0; i-- {
		down.WriteString(downBlocks[i])
	}
	res.UpSQL, res.DownSQL = up.String(), down.String()
	return res, all, nil
}

// featuresDelete は 1 キャラの move_features を消す文。
func featuresDelete(code string) string {
	return "DELETE FROM move_features WHERE move_id IN (\n" +
		"    SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id WHERE " + charFilter("c", code) + ");\n\n"
}

// writeFeaturesInsert は 1 キャラ ・1 言語の move_features の INSERT 文を書く(writeMoveCommandsInsert と同型)。
func writeFeaturesInsert(b *strings.Builder, code string, l FeatureLanguageRows) {
	b.WriteString("INSERT INTO move_features (move_id, language, feature)\n")
	fmt.Fprintf(b, "SELECT m.id, %s, v.feature\n", sqlStr(l.Language))
	b.WriteString("FROM moves m\nJOIN characters c ON c.id = m.character_id\n")
	b.WriteString("CROSS JOIN (\n")
	for i, r := range l.Rows {
		if i == 0 {
			fmt.Fprintf(b, "        SELECT %s AS code, %s AS feature\n", sqlStr(r.MoveCode), sqlStr(r.Feature))
			continue
		}
		fmt.Fprintf(b, "  UNION ALL SELECT %s, %s\n", sqlStr(r.MoveCode), sqlStr(r.Feature))
	}
	fmt.Fprintf(b, ") AS v\nWHERE %s AND m.code = v.code;\n\n", charFilter("c", code))
}

// featureTodoColumns は訳の要る行の一覧(-mode feature-todo の出力)のヘッダ。
//
// ★訳を作る段(AI)はこれを読み、言語ごとに character_data/features/<language>/<character_code>.csv
// (列 move_code,source_ja,feature)を返す。source_ja はこの一覧の source_ja をそのまま写す
// (訳したときの日本語＝古い訳を見つける鍵)。
var featureTodoColumns = []string{"character_code", "language", "move_code", "status", "source_ja", "old_source_ja", "old_feature"}

// RenderFeatureTodo は訳の要る行(訳が無い ・古い)を CSV で返す。行の順はキャラ → 言語 → 行。
func RenderFeatureTodo(all []*CharacterFeatures) (string, int, error) {
	var b bytes.Buffer
	w := csv.NewWriter(&b)
	if err := w.Write(featureTodoColumns); err != nil {
		return "", 0, err
	}
	n := 0
	for _, cf := range all {
		for _, l := range cf.Languages {
			for _, is := range l.Issues {
				if err := w.Write([]string{cf.CharacterCode, l.Language, is.MoveCode, is.Status, is.SourceJA, is.OldSourceJA, is.OldFeature}); err != nil {
					return "", 0, err
				}
				n++
			}
		}
	}
	w.Flush()
	if err := w.Error(); err != nil {
		return "", 0, err
	}
	return b.String(), n, nil
}

// FeatureReport は特徴の生成の要約(件数 ・訳の要る行 ・使われない訳)を人が読む形で返す。止めはしない。
func FeatureReport(all []*CharacterFeatures) string {
	var b strings.Builder
	for _, cf := range all {
		for _, l := range cf.Languages {
			missing, stale := []string{}, []string{}
			for _, is := range l.Issues {
				if is.Status == FeatureTranslationStale {
					stale = append(stale, is.MoveCode)
				} else {
					missing = append(missing, is.MoveCode)
				}
			}
			fmt.Fprintf(&b, "%s %s: 行 %d", cf.CharacterCode, l.Language, len(l.Rows))
			if l.Language != FeatureLanguageJA {
				fmt.Fprintf(&b, " / 訳が無い %d / 古い訳 %d / 使われない訳 %d", len(missing), len(stale), len(l.Unused))
			}
			b.WriteString("\n")
			for _, x := range []struct {
				label string
				codes []string
			}{{"訳が無い", missing}, {"古い訳", stale}, {"使われない訳", l.Unused}} {
				if len(x.codes) > 0 {
					fmt.Fprintf(&b, "  %s: %s\n", x.label, strings.Join(x.codes, ", "))
				}
			}
		}
	}
	return b.String()
}
