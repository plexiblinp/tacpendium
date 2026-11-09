package combo_test

import (
	"context"
	"database/sql"
	"fmt"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	comborepo "github.com/plexiblinp/tacpendium/internal/repository/combo"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// ---------------------------------------------------------------------------
// M43-16: VAL-C19(damage は 0〜99999 の整数)を、damage を書く全経路で固定する。
//
// 経路(指示書 §3.3-5 の表):
//   - 作成(POST)と CSV の取り込みの確定(Create を呼ぶ)
//   - 識別キーを変える PUT(UpdateWithKeyChange)
//   - PATCH(本登録のまま ／ 仮登録のまま)
//   - PATCH の昇格(仮登録 → 本登録)
//   - 確定反撃のパニッシュカウンター版の生成(Materialize)＝サーバが damage を計算して書く
//
// ★境界は -1 ・0 ・99999 ・100000 ・空。仮登録にも当てる(Plan §9.4-1 (a))。
// ★新規ファイル(教訓 E-225。既存のテストファイルへ相乗りしない)。
// ---------------------------------------------------------------------------

// damageBoundaryCases は境界の表。wantErr は VAL-C19 が ERROR で出るべきか。
var damageBoundaryCases = []struct {
	value   int
	wantErr bool
}{
	{-1, true},
	{model.MinComboDamage, false},
	{model.MaxComboDamage, false},
	{model.MaxComboDamage + 1, true},
}

func hasC19(r validation.ValidationResult) bool {
	for _, is := range r.Issues {
		if is.Code == validation.CodeC19DamageRange && is.Severity == validation.SeverityError && is.Field == "damage" {
			return true
		}
	}
	return false
}

func comboCount(t *testing.T, db *sql.DB) int {
	t.Helper()
	var n int
	if err := db.QueryRow(`SELECT COUNT(*) FROM combos`).Scan(&n); err != nil {
		t.Fatalf("count combos: %v", err)
	}
	return n
}

// 作成(POST ・CSV の取り込みの確定)。本登録 ・仮登録の両方。
func TestM4316_Create_DamageBoundary(t *testing.T) {
	for _, draft := range []bool{false, true} {
		for _, tc := range damageBoundaryCases {
			t.Run(fmt.Sprintf("draft=%v/damage=%d", draft, tc.value), func(t *testing.T) {
				db, svc := newSvc(t)
				in := validRyuInput(t, db)
				in.IsDraft = draft
				in.Damage = ptr(tc.value)
				before := comboCount(t, db)

				saved, result, err := svc.Create(context.Background(), in)
				if err != nil {
					t.Fatalf("create: %v", err)
				}
				if got := hasC19(result); got != tc.wantErr {
					t.Fatalf("VAL-C19 = %v, want %v(issues=%+v)", got, tc.wantErr, result.Issues)
				}
				if tc.wantErr {
					if saved != nil || comboCount(t, db) != before {
						t.Errorf("範囲外なのに保存された: %+v", saved)
					}
					return
				}
				if result.HasError() || saved == nil || saved.Damage == nil || *saved.Damage != tc.value {
					t.Errorf("範囲内なのに保存されない: saved=%+v issues=%+v", saved, result.Issues)
				}
			})
		}
	}
}

// 空(NULL)は VAL-C19 が見ない。本登録の必須は VAL-C15 の持ち場であり、仮登録は保存できる。
func TestM4316_Create_EmptyDamage_IsNotC19(t *testing.T) {
	for _, draft := range []bool{false, true} {
		t.Run(fmt.Sprintf("draft=%v", draft), func(t *testing.T) {
			db, svc := newSvc(t)
			in := validRyuInput(t, db)
			in.IsDraft = draft
			in.Damage = nil
			_, result, err := svc.Create(context.Background(), in)
			if err != nil {
				t.Fatalf("create: %v", err)
			}
			if hasC19(result) {
				t.Errorf("空に VAL-C19 が出た: %+v", result.Issues)
			}
			c15 := false
			for _, is := range result.Issues {
				if is.Code == validation.CodeC15RequiredField && is.Field == "damage" {
					c15 = true
				}
			}
			if c15 != !draft {
				t.Errorf("VAL-C15(damage) = %v, want %v(本登録だけ必須)", c15, !draft)
			}
		})
	}
}

// サーバの文面(画面の ja はこれをそのまま出し、en は末尾の値を差し込む＝CHANGE-284 の形)。
func TestM4316_Create_C19Message(t *testing.T) {
	db, svc := newSvc(t)
	in := validRyuInput(t, db)
	in.Damage = ptr(-1)
	_, result, err := svc.Create(context.Background(), in)
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	want := "ダメージは 0〜99999 の範囲である必要があります(現在: -1)"
	for _, is := range result.Issues {
		if is.Code == validation.CodeC19DamageRange {
			if is.Message != want {
				t.Errorf("message = %q, want %q", is.Message, want)
			}
			return
		}
	}
	t.Fatalf("VAL-C19 が出ていない: %+v", result.Issues)
}

// PATCH(本登録のまま ／ 仮登録のまま)。
func TestM4316_UpdateMetadata_DamageBoundary(t *testing.T) {
	for _, draft := range []bool{false, true} {
		for _, tc := range damageBoundaryCases {
			t.Run(fmt.Sprintf("draft=%v/damage=%d", draft, tc.value), func(t *testing.T) {
				db, svc := newSvc(t)
				in := validRyuInput(t, db)
				in.IsDraft = draft
				saved := createBase(t, db, svc, in)

				got, result, err := svc.UpdateMetadata(context.Background(), saved.ID, saved.Version,
					combosvc.UpdateMetadataInput{Damage: comborepo.Some(tc.value)})
				if err != nil {
					t.Fatalf("UpdateMetadata: %v", err)
				}
				if h := hasC19(result); h != tc.wantErr {
					t.Fatalf("VAL-C19 = %v, want %v(issues=%+v)", h, tc.wantErr, result.Issues)
				}
				after := getCombo(t, svc, saved.ID)
				if tc.wantErr {
					if after.Version != saved.Version || *after.Damage != *saved.Damage {
						t.Errorf("範囲外なのに更新された: damage %v → %v", *saved.Damage, *after.Damage)
					}
					return
				}
				if result.HasError() || got == nil || after.Damage == nil || *after.Damage != tc.value {
					t.Errorf("範囲内なのに更新されない: issues=%+v", result.Issues)
				}
			})
		}
	}
}

// PATCH で damage を空(NULL)にするとき、VAL-C19 は見ない(レビュー 低-1)。
// 本登録は VAL-C15 が止め、仮登録は空にできる。
func TestM4316_UpdateMetadata_NullDamage_IsNotC19(t *testing.T) {
	for _, draft := range []bool{false, true} {
		t.Run(fmt.Sprintf("draft=%v", draft), func(t *testing.T) {
			db, svc := newSvc(t)
			in := validRyuInput(t, db)
			in.IsDraft = draft
			saved := createBase(t, db, svc, in)

			_, result, err := svc.UpdateMetadata(context.Background(), saved.ID, saved.Version,
				combosvc.UpdateMetadataInput{Damage: comborepo.Null[int]()})
			if err != nil {
				t.Fatalf("UpdateMetadata: %v", err)
			}
			if hasC19(result) {
				t.Errorf("空に VAL-C19 が出た: %+v", result.Issues)
			}
			c15 := false
			for _, is := range result.Issues {
				if is.Code == validation.CodeC15RequiredField && is.Field == "damage" {
					c15 = true
				}
			}
			if c15 != !draft {
				t.Errorf("VAL-C15(damage) = %v, want %v(本登録だけ必須)", c15, !draft)
			}
			if after := getCombo(t, svc, saved.ID); draft && after.Damage != nil {
				t.Errorf("仮登録なのに空にできない: damage=%v", *after.Damage)
			}
		})
	}
}

// PATCH の昇格(仮登録 → 本登録)。仮登録に入っている範囲外の値は、昇格のときにも止まる。
// ★仮登録の範囲外は API からは作れない(作成で止まる)。既存のデータ(CSV で入った負の値など)を
// SQL で再現する。
func TestM4316_Promote_RejectsOutOfRangeDamage(t *testing.T) {
	for _, v := range []int{-1, model.MaxComboDamage + 1} {
		t.Run(fmt.Sprintf("damage=%d", v), func(t *testing.T) {
			db, svc := newSvc(t)
			in := validRyuInput(t, db)
			in.IsDraft = true
			saved := createBase(t, db, svc, in)
			if _, err := db.Exec(`UPDATE combos SET damage = ? WHERE id = ?`, v, saved.ID); err != nil {
				t.Fatalf("seed out-of-range damage: %v", err)
			}

			isDraft := false
			_, result, err := svc.UpdateMetadata(context.Background(), saved.ID, saved.Version,
				combosvc.UpdateMetadataInput{IsDraft: &isDraft})
			if err != nil {
				t.Fatalf("promote: %v", err)
			}
			if !hasC19(result) {
				t.Fatalf("昇格で VAL-C19 が出ない: %+v", result.Issues)
			}
			if after := getCombo(t, svc, saved.ID); !after.IsDraft {
				t.Errorf("範囲外のまま本登録へ昇格した")
			}
		})
	}
}

// 識別キーを変える PUT。
func TestM4316_UpdateWithKeyChange_DamageBoundary(t *testing.T) {
	for _, tc := range damageBoundaryCases {
		t.Run(fmt.Sprintf("damage=%d", tc.value), func(t *testing.T) {
			db, svc := newSvc(t)
			saved := createBase(t, db, svc, validRyuInput(t, db))

			changed := validRyuInput(t, db)
			changed.HitType = ptr("counter")
			changed.Damage = ptr(tc.value)
			got, result, err := svc.UpdateWithKeyChange(context.Background(), saved.ID, saved.Version, changed)
			if err != nil {
				t.Fatalf("UpdateWithKeyChange: %v", err)
			}
			if h := hasC19(result); h != tc.wantErr {
				t.Fatalf("VAL-C19 = %v, want %v(issues=%+v)", h, tc.wantErr, result.Issues)
			}
			if tc.wantErr {
				if got != nil {
					t.Errorf("範囲外なのに後継が作られた: %+v", got)
				}
				if old := getCombo(t, svc, saved.ID); old.Version != saved.Version {
					t.Errorf("範囲外なのに旧コンボが変わった")
				}
				return
			}
			if got == nil || got.Damage == nil || *got.Damage != tc.value {
				t.Errorf("範囲内なのに保存されない: got=%+v issues=%+v", got, result.Issues)
			}
		})
	}
}

// 確定反撃のパニッシュカウンター版の生成。サーバが「基底 ＋ 始動技 ÷ 5」を計算して書く。
// ★着手前は値域の検証を通らず、上限を超えた生成物が作れた(Plan §9.3-2。開発者が案 A を選んだ)。
func TestM4316_Materialize_RejectsComputedDamageOverMax(t *testing.T) {
	for _, draft := range []bool{false, true} {
		t.Run(fmt.Sprintf("draft=%v", draft), func(t *testing.T) {
			db, svc := newSvc(t)
			in := baseComboInput(t, db)
			in.IsDraft = draft
			in.Damage = ptr(model.MaxComboDamage) // 基底は範囲内。加算で上限を超える
			base := createBase(t, db, svc, in)

			res, result, err := svc.Materialize(context.Background(), combosvc.MaterializeInput{
				UserID: 1, BaseComboID: base.ID, OpponentMoveID: oppMoveID(t, db),
			})
			if err != nil {
				t.Fatalf("materialize は検証エラーを err で返さない(400 は ValidationResult 経由): %v", err)
			}
			if res != nil || !hasC19(result) {
				t.Fatalf("上限超えの生成物を止めていない: res=%+v issues=%+v", res, result.Issues)
			}
			var n int
			if err := db.QueryRow(`SELECT COUNT(*) FROM combos WHERE materialized_from_combo_id = ?`, base.ID).Scan(&n); err != nil {
				t.Fatalf("count generated: %v", err)
			}
			if n != 0 {
				t.Errorf("生成物が %d 件残っている(ロールバックできていない)", n)
			}
		})
	}
}

// 基底がすでに範囲外(負の値)のとき、生成物も範囲外なら止める。
func TestM4316_Materialize_RejectsNegativeBase(t *testing.T) {
	db, svc := newSvc(t)
	base := createBase(t, db, svc, baseComboInput(t, db))
	if _, err := db.Exec(`UPDATE combos SET damage = -500 WHERE id = ?`, base.ID); err != nil {
		t.Fatalf("seed negative damage: %v", err)
	}
	res, result, err := svc.Materialize(context.Background(), combosvc.MaterializeInput{
		UserID: 1, BaseComboID: base.ID, OpponentMoveID: oppMoveID(t, db),
	})
	if err != nil {
		t.Fatalf("materialize: %v", err)
	}
	if res != nil || !hasC19(result) {
		t.Fatalf("負の値の生成物を止めていない: res=%+v issues=%+v", res, result.Issues)
	}
}

// 範囲内に収まる生成は従来どおり通る(退行の確認)。
func TestM4316_Materialize_AllowsInRange(t *testing.T) {
	db, svc := newSvc(t)
	base := createBase(t, db, svc, baseComboInput(t, db))
	res, result, err := svc.Materialize(context.Background(), combosvc.MaterializeInput{
		UserID: 1, BaseComboID: base.ID, OpponentMoveID: oppMoveID(t, db),
	})
	if err != nil {
		t.Fatalf("materialize: %v", err)
	}
	if result.HasError() || res == nil || res.ComboID == 0 {
		t.Fatalf("範囲内なのに生成されない: res=%+v issues=%+v", res, result.Issues)
	}
	gen := getCombo(t, svc, res.ComboID)
	if gen.Damage == nil || *gen.Damage < model.MinComboDamage || *gen.Damage > model.MaxComboDamage {
		t.Errorf("生成物の damage = %v", gen.Damage)
	}
}
