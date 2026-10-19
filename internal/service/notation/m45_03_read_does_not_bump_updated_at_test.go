package notation_test

import (
	"testing"
)

// M45-03 §4.1: 表記の読み出し(キャッシュの取りこぼしで recipe_cache を書く経路)では
// combos.updated_at が進まないこと。★GET /api/combos/:id/recipe の本番の呼び元である。
//
// ★M45-03 以前は進んでいた(followup recipe-get-bumps-updated-at)。利用者が何も変えて
// いないのに一覧の「更新日時順」(画面の既定・最近のコンボ)で上がってきた。
func TestResolveComboRecipe_CacheMiss_DoesNotBumpUpdatedAt(t *testing.T) {
	env := createTestCombo(t)
	presetID := lookupPresetIDByCode(t, env.db, "official_ja_move")

	// キャッシュを捨て、行を過去へ寄せる(datetime('now') は秒精度のため差を作る)。
	if _, err := env.db.Exec(
		`UPDATE combos SET recipe_cache = NULL, updated_at = datetime('now', '-1 hour') WHERE id = ?`,
		env.combo.ID); err != nil {
		t.Fatal(err)
	}
	var before string
	if err := env.db.QueryRow(`SELECT updated_at FROM combos WHERE id = ?`, env.combo.ID).Scan(&before); err != nil {
		t.Fatal(err)
	}

	if _, err := env.notationSvc.ResolveComboRecipe(env.ctx, env.combo.ID, presetID); err != nil {
		t.Fatalf("ResolveComboRecipe: %v", err)
	}

	// ★対照: キャッシュは書かれている(読み出しの経路が書き込みまで届いた)。
	cacheJSON, err := env.comboRepo.GetRecipeCache(env.ctx, env.combo.ID)
	if err != nil {
		t.Fatalf("GetRecipeCache: %v", err)
	}
	if cacheJSON == nil {
		t.Fatal("recipe_cache が書かれていない(取りこぼしの経路を通っていない)")
	}

	var after string
	if err := env.db.QueryRow(`SELECT updated_at FROM combos WHERE id = ?`, env.combo.ID).Scan(&after); err != nil {
		t.Fatal(err)
	}
	if after != before {
		t.Errorf("combos.updated_at = %q, want %q (読むだけで更新日時を進めない)", after, before)
	}
}
