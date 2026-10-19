package combo

// M45-03 §4.3: 重複判定キーの述語を 1 か所(duplicateKeyPredicates)へ寄せたあとも、
// FindActiveByDuplicateKey が引く行が変わっていないことを確かめる。
//
// ★比べる相手は、M45-03 直前の FindActiveByDuplicateKey が自前で組んでいた述語の逐語の写し
// (legacyFindActiveByDuplicateKeyWhere)である。同じ DB ・同じキーの表に掛け、引いた id の
// 集合が一致することを見る。★写しを「直す」と比べる意味が消えるため、本ファイルの写しは触らないこと。
//
// ★内部パッケージのテストにしているのは、写しを comboSelectSQL ・deref ・derefStr と同じ
// 材料で組むためである(材料まで写すと、材料のずれを見逃す)。

import (
	"context"
	"fmt"
	"sort"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// legacyFindActiveByDuplicateKeyWhere は M45-03 直前(commit ffe92bd)の
// FindActiveByDuplicateKey の述語の組み立ての逐語の写し。
func legacyFindActiveByDuplicateKeyWhere(key DuplicateKey) (string, []any) {
	whereParts := []string{
		"character_id = ?",
		"is_draft = 0",
		"deleted_at IS NULL",
	}
	args := []any{key.CharacterID}

	addNullable := func(col string, val any, isNil bool) {
		if isNil {
			whereParts = append(whereParts, col+" IS NULL")
		} else {
			whereParts = append(whereParts, col+" = ?")
			args = append(args, val)
		}
	}
	addNullable("starter_move_id", deref(key.StarterMoveID), key.StarterMoveID == nil)
	addNullable("position", derefStr(key.Position), key.Position == nil)
	addNullable("opponent_stance", derefStr(key.OpponentStance), key.OpponentStance == nil)
	addNullable("hit_type", derefStr(key.HitType), key.HitType == nil)
	addNullable("opponent_size", derefStr(key.OpponentSize), key.OpponentSize == nil)
	whereParts = append(whereParts, "starter_meaty = ?")
	args = append(args, key.StarterMeaty)

	return fmt.Sprintf(comboSelectSQL+`
WHERE %s`, strings.Join(whereParts, " AND ")), args
}

// duplicateKeyGrid は 6 項(character_id を除く)の「値あり ／ NULL(starter_meaty は 0 ／ 1)」の
// 全組合せ 64 通りのキーを返す。
func duplicateKeyGrid(characterID, moveID int64) []DuplicateKey {
	pos, stance, hit, size := "mid_screen", "standing", "normal", "standard"
	keys := make([]DuplicateKey, 0, 64)
	for mask := 0; mask < 64; mask++ {
		k := DuplicateKey{CharacterID: characterID}
		if mask&1 != 0 {
			k.StarterMoveID = &moveID
		}
		if mask&2 != 0 {
			k.Position = &pos
		}
		if mask&4 != 0 {
			k.OpponentStance = &stance
		}
		if mask&8 != 0 {
			k.HitType = &hit
		}
		if mask&16 != 0 {
			k.OpponentSize = &size
		}
		k.StarterMeaty = mask&32 != 0
		keys = append(keys, k)
	}
	return keys
}

func idsOf(combos []model.Combo) []int64 {
	ids := make([]int64, 0, len(combos))
	for _, c := range combos {
		ids = append(ids, c.ID)
	}
	sort.Slice(ids, func(i, j int) bool { return ids[i] < ids[j] })
	return ids
}

func TestFindActiveByDuplicateKey_SameRowsAsLegacyPredicate(t *testing.T) {
	db := dbtest.Setup(t)
	r := New(db).(*repository)
	ctx := context.Background()

	var moveID int64
	if err := db.QueryRow(`SELECT id FROM moves WHERE character_id = 1 AND code = 'standing_light_punch'`).Scan(&moveID); err != nil {
		t.Fatal(err)
	}

	// 母集団: 64 通りのキーの行を、本登録 ・仮登録 ・論理削除済みの 3 状態で積む(192 行)。
	// ★仮登録と論理削除済みは「引かれない」側の対照である。
	grid := duplicateKeyGrid(1, moveID)
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		t.Fatal(err)
	}
	for _, k := range grid {
		for state := 0; state < 3; state++ {
			id, err := r.InsertCombo(ctx, tx, &model.Combo{
				CharacterID:    k.CharacterID,
				IsDraft:        state == 1,
				StarterMoveID:  k.StarterMoveID,
				Position:       k.Position,
				OpponentStance: k.OpponentStance,
				HitType:        k.HitType,
				OpponentSize:   k.OpponentSize,
				StarterMeaty:   k.StarterMeaty,
				Version:        1,
			})
			if err != nil {
				_ = tx.Rollback()
				t.Fatalf("insert: %v", err)
			}
			if state == 2 {
				if _, err := tx.ExecContext(ctx, `UPDATE combos SET deleted_at = datetime('now') WHERE id = ?`, id); err != nil {
					_ = tx.Rollback()
					t.Fatal(err)
				}
			}
		}
	}
	if err := tx.Commit(); err != nil {
		t.Fatal(err)
	}

	// 問い合わせのキー: 母集団と同じ 64 通り ＋ 別キャラ(どれにも当たらない)。
	queries := append(duplicateKeyGrid(1, moveID), duplicateKeyGrid(2, moveID)...)
	hits := 0
	for i, k := range queries {
		got, err := r.FindActiveByDuplicateKey(ctx, nil, k)
		if err != nil {
			t.Fatalf("query %d: FindActiveByDuplicateKey: %v", i, err)
		}

		legacySQL, legacyArgs := legacyFindActiveByDuplicateKeyWhere(k)
		rows, err := db.QueryContext(ctx, legacySQL, legacyArgs...)
		if err != nil {
			t.Fatalf("query %d: legacy: %v", i, err)
		}
		var want []model.Combo
		for rows.Next() {
			c, err := r.scanCombo(ctx, rows)
			if err != nil {
				_ = rows.Close()
				t.Fatal(err)
			}
			want = append(want, *c)
		}
		if err := rows.Err(); err != nil {
			t.Fatal(err)
		}
		_ = rows.Close()

		gotIDs, wantIDs := idsOf(got), idsOf(want)
		if fmt.Sprint(gotIDs) != fmt.Sprint(wantIDs) {
			t.Errorf("query %d (%+v): 新しい述語 = %v, 旧い述語 = %v", i, k, gotIDs, wantIDs)
		}
		hits += len(gotIDs)
	}

	// ★空振りの防止: 64 通りそれぞれがちょうど 1 行(本登録)に当たり、別キャラは 0 行。
	if hits != 64 {
		t.Errorf("当たった行の合計 = %d, want 64 (母集団のキー 1 つにつき本登録 1 行)", hits)
	}
}

// duplicateKeyPredicates が DuplicateKeyColumns と同じ列を同じ順で使うこと
// (表から列名を取り出す口と、述語の組み立てが別々にずれないこと)。
func TestDuplicateKeyPredicates_UsesDuplicateKeyColumns(t *testing.T) {
	parts, _ := duplicateKeyPredicates(DuplicateKey{CharacterID: 1})
	cols := DuplicateKeyColumns()
	if len(parts) != len(cols) {
		t.Fatalf("述語 %d 項, 列 %d 項", len(parts), len(cols))
	}
	for i, p := range parts {
		if !strings.HasPrefix(p, cols[i]+" ") {
			t.Errorf("述語[%d] = %q, 列 = %q", i, p, cols[i])
		}
	}
}

// legacyDuplicateKeyPredicates は M45-03 直前(commit ffe92bd)の duplicateKeyPredicates の
// 逐語の写し(FindDeletedByDuplicateKey ／ FindActiveByDuplicateKeyExcludingTx が使っていた)。
func legacyDuplicateKeyPredicates(key DuplicateKey) ([]string, []any) {
	parts := []string{"character_id = ?"}
	args := []any{key.CharacterID}

	addNullable := func(col string, val any, isNil bool) {
		if isNil {
			parts = append(parts, col+" IS NULL")
		} else {
			parts = append(parts, col+" = ?")
			args = append(args, val)
		}
	}
	addNullable("starter_move_id", deref(key.StarterMoveID), key.StarterMoveID == nil)
	addNullable("position", derefStr(key.Position), key.Position == nil)
	addNullable("opponent_stance", derefStr(key.OpponentStance), key.OpponentStance == nil)
	addNullable("hit_type", derefStr(key.HitType), key.HitType == nil)
	addNullable("opponent_size", derefStr(key.OpponentSize), key.OpponentSize == nil)
	parts = append(parts, "starter_meaty = ?")
	args = append(args, key.StarterMeaty)

	return parts, args
}

// 残り 2 本(FindDeletedByDuplicateKey ／ FindActiveByDuplicateKeyExcludingTx)が通る
// duplicateKeyPredicates も、表から組むようにした前後で WHERE 句と引数が逐語で一致すること
// (レビュー 低-1。上の行集合の比較は FindActiveByDuplicateKey しか見ていない)。
func TestDuplicateKeyPredicates_SameAsLegacy(t *testing.T) {
	for i, k := range duplicateKeyGrid(1, 42) {
		gotParts, gotArgs := duplicateKeyPredicates(k)
		wantParts, wantArgs := legacyDuplicateKeyPredicates(k)
		if fmt.Sprintf("%q %#v", gotParts, gotArgs) != fmt.Sprintf("%q %#v", wantParts, wantArgs) {
			t.Errorf("key %d (%+v):\n new = %q %#v\n old = %q %#v", i, k, gotParts, gotArgs, wantParts, wantArgs)
		}
	}
}
