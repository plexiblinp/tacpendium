package combo_test

import (
	"context"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// M43-10 §1.2-3 / §9.4-2: 確定反撃に採用済みのコンボの hit_type を PUT で変えるときの判定。
//
//   - 採用あり × PC 系でない値へ変える      → VAL-C18。旧行 ・採用はそのまま残る(採用を黙って外さない)
//   - 採用あり × PC 系どうしで変える        → 通る。採用は新行へ付け替わる(§9.4-2 (a))
//   - 採用なし × PC 系でない値へ変える      → 通る
//   - 既存の通常版の採用 × 区分を変えない編集 → 通る(§9.4-1 (a)。新しい区分の分からない採用は生まれない)
//   - 既存の通常版の採用 × 別の非 PC 値へ変える → VAL-C18
func TestM4310_UpdateWithKeyChange_AdoptedHitType(t *testing.T) {
	cases := []struct {
		name      string
		fromHit   string
		adopted   bool
		toHit     string
		recipeChg bool // 区分を変えずにキーを変える(レシピの修正)
		wantC18   bool
	}{
		{"採用あり PC→normal は拒否", model.HitTypePunishCounter, true, model.HitTypeNormal, false, true},
		{"採用あり JP-PC→counter は拒否", model.HitTypeJustParryPunishCounter, true, model.HitTypeCounter, false, true},
		// ★M43-12 で反転: DI-PC はガードのタブの区分になった(PC 版どうしの変更＝通る)。
		{"採用あり PC→DI-PC は通る(M43-12 でガードのタブの区分)", model.HitTypePunishCounter, true, model.HitTypeDriveImpactPunishCounter, false, false},
		{"採用あり JP-PC→DI-JP-PC は通る(M43-12)", model.HitTypeJustParryPunishCounter, true, model.HitTypeDriveImpactJustParryPunishCounter, false, false},
		{"採用あり DI-JP-PC→normal は拒否(M43-12)", model.HitTypeDriveImpactJustParryPunishCounter, true, model.HitTypeNormal, false, true},
		{"採用あり PC⇄JP-PC は通る", model.HitTypePunishCounter, true, model.HitTypeJustParryPunishCounter, false, false},
		{"採用なし PC→normal は通る", model.HitTypePunishCounter, false, model.HitTypeNormal, false, false},
		{"既存の通常版の採用 区分を変えない編集は通る", model.HitTypeNormal, true, model.HitTypeNormal, true, false},
		{"既存の通常版の採用 normal→counter は拒否", model.HitTypeNormal, true, model.HitTypeCounter, false, true},
		{"既存の通常版の採用 normal→PC は通る", model.HitTypeNormal, true, model.HitTypePunishCounter, false, false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			db, svc := newSvc(t)
			ctx := context.Background()
			opp := oppMoveID(t, db)

			in := baseComboInput(t, db)
			in.HitType = ptr(tc.fromHit)
			saved := createBase(t, db, svc, in)
			if tc.adopted {
				// 既存の行を直接入れる(既存の通常版の採用は API では作れなくなったため)。
				if _, err := db.Exec(`INSERT INTO combo_punishes (combo_id, opponent_move_id, note) VALUES (?, ?, 'メモ')`, saved.ID, opp); err != nil {
					t.Fatalf("seed adoption: %v", err)
				}
			}

			changed := baseComboInput(t, db)
			changed.HitType = ptr(tc.toHit)
			if tc.recipeChg {
				changed.Damage = ptr(1200)
				changed.Steps = append(changed.Steps, model.ComboStep{StepOrder: len(changed.Steps) + 1, MoveID: changed.Steps[0].MoveID})
			}
			got, result, err := svc.UpdateWithKeyChange(ctx, saved.ID, saved.Version, changed)
			if err != nil {
				t.Fatalf("UpdateWithKeyChange: %v", err)
			}

			if tc.wantC18 {
				if got != nil || len(result.Issues) != 1 || result.Issues[0].Code != validation.CodeC18AdoptedHitTypeChange || result.Issues[0].Field != "hitType" {
					t.Fatalf("got=%v issues=%+v, want VAL-C18 / hitType のみ", got, result.Issues)
				}
				// 旧行は生きたまま ・採用も残る(黙って外さない)。
				old := getCombo(t, svc, saved.ID)
				if old.HitType == nil || *old.HitType != tc.fromHit {
					t.Fatalf("旧行の hit_type が変わった: %v", old.HitType)
				}
				if n := countPunishes(t, db, saved.ID); n != 1 {
					t.Fatalf("旧行の採用 = %d, want 1", n)
				}
				return
			}
			if result.HasError() || got == nil {
				t.Fatalf("通るはずが拒否: issues=%+v", result.Issues)
			}
			if got.HitType == nil || *got.HitType != tc.toHit {
				t.Fatalf("新行の hit_type = %v, want %s", got.HitType, tc.toHit)
			}
			if tc.adopted {
				if n := countPunishes(t, db, got.ID); n != 1 {
					t.Fatalf("採用が新行へ付け替わっていない: %d", n)
				}
				var note string
				if err := db.QueryRow(`SELECT note FROM combo_punishes WHERE combo_id = ?`, got.ID).Scan(&note); err != nil || note != "メモ" {
					t.Fatalf("採用の行の値が変わった: note=%q err=%v", note, err)
				}
			}
		})
	}
}
