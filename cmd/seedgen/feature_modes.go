package main

// M55-02: 技の特徴のモード 3 つ(features ・feature-merge ・feature-todo)。
//
//	features       … move_features の投入マイグレを書く(層 B。固定済み stem で止まる ・-check は既存と同じ)
//	feature-merge  … 差分 CSV を character_data/<キャラ>.csv の 26 列目へ合わせ込む(マイグレを書かない)
//	feature-todo   … 訳の要る行(訳が無い ・古い)を CSV で出す(マイグレを書かない)
//
// ★継承 ・訳 ・合わせ込みの中身は internal/seedgen(feature.go ・feature_merge.go ・feature_sql.go)にある。

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/plexiblinp/tacpendium/internal/migrationpin"
	"github.com/plexiblinp/tacpendium/internal/seedgen"
)

const (
	modeFeatures     = "features"
	modeFeatureMerge = "feature-merge"
	modeFeatureTodo  = "feature-todo"
)

// validateFeatureModes は特徴のモードの引数を検査する(単独指定の黙殺を防ぐ。既存の validate と同じ流儀)。
// ★既存のモードには -diff / -todo を渡したときだけ当たる。⇒ 既存のモードの誤りの文言 ・順は変わらない。
// done＝検査を終えた(マイグレを書かない 2 モード。-chars/-out の対の検査を通さない)。
func (f runFlags) validateFeatureModes() (done bool, err error) {
	if f.diff != "" && f.mode != modeFeatureMerge {
		return false, fmt.Errorf("-diff は -mode %s 専用", modeFeatureMerge)
	}
	if f.todo != "" && f.mode != modeFeatureTodo {
		return false, fmt.Errorf("-todo は -mode %s 専用", modeFeatureTodo)
	}
	switch f.mode {
	case modeFeatureMerge:
		if f.chars == "" || f.diff == "" {
			return false, fmt.Errorf("-mode %s は -chars(1 キャラ)と -diff の指定が必須", modeFeatureMerge)
		}
		if strings.Contains(f.chars, ",") {
			return false, fmt.Errorf("-mode %s の -chars は 1 キャラだけ(差分 CSV はキャラごとに 1 本): %q", modeFeatureMerge, f.chars)
		}
	case modeFeatureTodo:
		if f.chars == "" || f.todo == "" {
			return false, fmt.Errorf("-mode %s は -chars と -todo の指定が必須", modeFeatureTodo)
		}
		if f.check {
			return false, fmt.Errorf("-mode %s は -check を受けない(マイグレを書かない。書くのは -todo の一覧だけ)", modeFeatureTodo)
		}
	default:
		return false, nil
	}
	// マイグレを書かない 2 モードは、マイグレの引数を受けない。
	if f.outStem != "" || f.note != "" || f.indexReport != "" || f.migDir != "migrations" {
		return false, fmt.Errorf("-mode %s はマイグレを書かないため -out / -note / -index-report / -migrations を受けない", f.mode)
	}
	return true, nil
}

// runFeatures は -mode features を実行する。訳のファイルを読み、マイグレを書く(または -check で比べる)。
func runFeatures(dataDir, outDir, stem, note string, check bool, charOrder []string,
	rowsByChar map[string][]seedgen.MoveRow, pins migrationpin.Manifest,
) error {
	translations, err := loadTranslations(dataDir, charOrder)
	if err != nil {
		return err
	}
	res, all, err := seedgen.GenerateFeatures(charOrder, rowsByChar, translations, seedgen.FeaturesHeader(stem, note))
	if err != nil {
		return err
	}
	upPath := filepath.Join(outDir, stem+".up.sql")
	downPath := filepath.Join(outDir, stem+".down.sql")
	if err := writeOrCheck(res, upPath, downPath, check, stem, pins); err != nil {
		return err
	}
	total := 0
	for _, code := range charOrder {
		total += res.Stats[code]
	}
	fmt.Printf("特徴の行 合計 = %d / 対象キャラ数 = %d\n", total, len(charOrder))
	// ★特徴が 0 行のキャラは、up がそのキャラの move_features を消すだけになる(レビュー 低-3)。止めはしない
	//   (特徴を全部消したいときもある)が、取り違えた -chars に気づけるように出す。
	for _, code := range charOrder {
		if res.Stats[code] == 0 {
			fmt.Printf("★警告: %s は特徴が 0 行。up はそのキャラの move_features を消すだけになる(-chars の取り違えでないか確かめること)\n", code)
		}
	}
	fmt.Print(seedgen.FeatureReport(all))
	return nil
}

// runFeatureTodo は -mode feature-todo を実行する。訳の要る行を CSV で書く。
func runFeatureTodo(dataDir string, charOrder []string, todoPath string) error {
	rowsByChar, err := loadRows(dataDir, charOrder)
	if err != nil {
		return err
	}
	translations, err := loadTranslations(dataDir, charOrder)
	if err != nil {
		return err
	}
	// ★GenerateFeatures を通す＝CSV の検証(validate)と継承の止める条件を features モードと同じにする。SQL は捨てる。
	_, all, err := seedgen.GenerateFeatures(charOrder, rowsByChar, translations, seedgen.FeaturesHeader(modeFeatureTodo, ""))
	if err != nil {
		return err
	}
	body, n, err := seedgen.RenderFeatureTodo(all)
	if err != nil {
		return err
	}
	if err := os.WriteFile(todoPath, []byte(body), 0o644); err != nil {
		return fmt.Errorf("write %s: %w", todoPath, err)
	}
	fmt.Print(seedgen.FeatureReport(all))
	fmt.Printf("wrote %s(訳の要る行 %d)\n", todoPath, n)
	return nil
}

func loadTranslations(dataDir string, charOrder []string) (map[string]map[string]map[string]seedgen.FeatureTranslation, error) {
	out := map[string]map[string]map[string]seedgen.FeatureTranslation{}
	for _, code := range charOrder {
		tr, err := seedgen.LoadFeatureTranslations(dataDir, code)
		if err != nil {
			return nil, err
		}
		out[code] = tr
	}
	return out, nil
}

// runFeatureMerge は -mode feature-merge を実行する。
//
// ★止めたとき(差分の誤り ・元の CSV の誤り)は元の CSV を書き換えない。書くときは同じフォルダの一時ファイルへ
// 書いてから置き換える(書きかけの CSV を残さない)。
func runFeatureMerge(dataDir, charCode, diffPath string, check bool) error {
	charCode = strings.TrimSpace(charCode)
	path := filepath.Join(dataDir, charCode+".csv")
	src, err := os.ReadFile(path)
	if err != nil {
		return fmt.Errorf("read %s: %w", path, err)
	}
	diff, err := os.ReadFile(diffPath)
	if err != nil {
		return fmt.Errorf("read %s: %w", diffPath, err)
	}
	out, changes, err := seedgen.MergeFeatureDiff(src, diff)
	if err != nil {
		return fmt.Errorf("%s ← %s: %w(元の CSV は書き換えていない)", path, diffPath, err)
	}
	for _, c := range changes {
		fmt.Printf("line %d %s: %q → %q\n", c.Line, c.MoveCode, c.Old, c.New)
	}
	if check {
		fmt.Printf("CHECK: %s の 26 列目で %d 行が変わる(書かない)\n", path, len(changes))
		return nil
	}
	if string(out) == string(src) {
		fmt.Printf("変更なし: %s\n", path)
		return nil
	}
	if err := replaceFile(path, out); err != nil {
		return err
	}
	fmt.Printf("wrote %s(26 列目で %d 行が変わった)\n", path, len(changes))
	return nil
}

// replaceFile は path を body で置き換える(同じフォルダの一時ファイル → rename。元のファイルの権限を保つ)。
func replaceFile(path string, body []byte) error {
	info, err := os.Stat(path)
	if err != nil {
		return fmt.Errorf("stat %s: %w", path, err)
	}
	tmp, err := os.CreateTemp(filepath.Dir(path), ".feature-merge-*")
	if err != nil {
		return fmt.Errorf("create temp for %s: %w", path, err)
	}
	tmpPath := tmp.Name()
	defer os.Remove(tmpPath) // rename の後は何もしない(無いファイルを消すだけ)
	if _, err := tmp.Write(body); err != nil {
		tmp.Close()
		return fmt.Errorf("write %s: %w", tmpPath, err)
	}
	if err := tmp.Close(); err != nil {
		return fmt.Errorf("close %s: %w", tmpPath, err)
	}
	if err := os.Chmod(tmpPath, info.Mode().Perm()); err != nil {
		return fmt.Errorf("chmod %s: %w", tmpPath, err)
	}
	if err := os.Rename(tmpPath, path); err != nil {
		return fmt.Errorf("rename %s → %s: %w", tmpPath, path, err)
	}
	return nil
}
