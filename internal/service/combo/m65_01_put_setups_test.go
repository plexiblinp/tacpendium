package combo_test

import (
	"context"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// M65-01 §4.3(VAL-C26): PUT /api/combos/:id(UpdateWithKeyChange)に空でない setups が付いたら断る。
// ★着手前は黙って捨てていた(followup combo-put-ignores-setups)。
// ★未設定 ・空の配列は今のまま通す(画面の上書きは setups を送らない)。JSON の null は decode で nil になる。
func TestM6501_UpdateWithKeyChange_Setups(t *testing.T) {
	name := "同梱"
	for _, tc := range []struct {
		name    string
		setups  func(moveID int64) []setupsvc.CreateSetupInput
		wantC26 bool
	}{
		{"non-empty", func(moveID int64) []setupsvc.CreateSetupInput {
			return []setupsvc.CreateSetupInput{{CharacterID: 1, Name: &name, Steps: []model.SetupStep{{MoveID: &moveID}}}}
		}, true},
		{"nil", func(int64) []setupsvc.CreateSetupInput { return nil }, false},
		{"empty", func(int64) []setupsvc.CreateSetupInput { return []setupsvc.CreateSetupInput{} }, false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			db, svc := newSvc(t)
			saved := createBase(t, db, svc, validRyuInput(t, db))
			changed := validRyuInput(t, db)
			changed.HitType = ptr("counter")
			changed.Setups = tc.setups(*changed.Steps[0].MoveID)
			got, vr, err := svc.UpdateWithKeyChange(context.Background(), saved.ID, saved.Version, changed)
			if err != nil {
				t.Fatalf("PUT: %v", err)
			}
			is := issueAt(vr, validation.CodeC26PutSetupsNotAccepted, "setups")
			if !tc.wantC26 {
				if is != nil || vr.HasError() {
					t.Fatalf("今のまま通るはずの PUT が止まった: %+v", vr.Issues)
				}
				if got == nil {
					t.Fatal("後継が作られていない")
				}
				return
			}
			if is == nil || is.Severity != validation.SeverityError {
				t.Fatalf("issues = %+v, want ERROR VAL-C26 on setups", vr.Issues)
			}
			if got != nil {
				t.Errorf("setups 付きなのに後継が作られた")
			}
			old := getCombo(t, svc, saved.ID)
			if old.Version != saved.Version || old.DeletedAt != nil {
				t.Errorf("旧コンボが変わった(version=%d want %d, deletedAt=%v)", old.Version, saved.Version, old.DeletedAt)
			}
			if n := countCombos(t, db); n != 1 {
				t.Errorf("combos = %d, want 1(書かれていない)", n)
			}
		})
	}
}
