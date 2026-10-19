package combo_test

import (
	"sort"
	"strings"
	"testing"

	comborepo "github.com/plexiblinp/tacpendium/internal/repository/combo"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
)

// M45-03 §4.3: 重複判定キーの定数 DuplicateCheckFields と、実際に比べている項目
// (SQL の述語の列 ＋ 候補を引いた後に比べる recipe_hash)が全数一致すること。
//
// ★M45-03 以前、本定数はどこからも参照されておらず、書き換えても挙動もテストも
// 1 バイトも変わらなかった(followup duplicate-key-constant-is-not-wired)。
// ⇒ 定数と述語の項目が食い違えば本テストが赤になる。
func TestDuplicateCheckFields_MatchesPredicateColumns(t *testing.T) {
	// recipe_hash は SQL では比べず、候補を引いた後に VAL-C02 が比べる
	// (ComboDuplicateAdapter.FindActivePublishedDuplicates が算出)。
	const recipeHashField = "recipe_hash"

	want := append(comborepo.DuplicateKeyColumns(), recipeHashField)
	got := append([]string(nil), combosvc.DuplicateCheckFields...)

	sort.Strings(want)
	sort.Strings(got)
	if strings.Join(got, ",") != strings.Join(want, ",") {
		t.Errorf("DuplicateCheckFields = %v\n 述語の列 ＋ recipe_hash = %v\n(定数と重複判定の項目が食い違っている)", got, want)
	}
}
