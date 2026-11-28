package combo_test

import (
	"context"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	comborepo "github.com/plexiblinp/tacpendium/internal/repository/combo"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// missingMoveID は moves に無い id(M57-01 F-05 の再現用)。
const missingMoveID int64 = 987654321

func issueOf(r validation.ValidationResult, code string) *validation.ValidationIssue {
	for i := range r.Issues {
		if r.Issues[i].Code == code {
			return &r.Issues[i]
		}
	}
	return nil
}

// ★M57-01 F-05(監査 2026-11-10 §3): 存在しない技 id を含むコンボの保存は 400(検証の ERROR)。
// 着手前は VAL-C08 の WARNING で通し、INSERT の FK 違反で 500 だった。
func TestCreate_MissingStepMoveID_IsValidationError(t *testing.T) {
	db, svc := newSvc(t)
	input := validRyuInput(t, db)
	missing := missingMoveID
	input.Steps = append(input.Steps, model.ComboStep{StepOrder: 3, MoveID: &missing})

	_, vr, err := svc.Create(context.Background(), input)
	if err != nil {
		t.Fatalf("Create: err = %v, want a validation result (not an internal error)", err)
	}
	is := issueOf(vr, validation.CodeMoveMissing)
	if is == nil || is.Severity != validation.SeverityError || is.Field != "steps[3].moveId" {
		t.Fatalf("issues = %+v, want ERROR %s on steps[3].moveId", vr.Issues, validation.CodeMoveMissing)
	}
	for _, x := range vr.Issues {
		if x.Code == validation.CodeC08MoveExists && x.Field == "steps[3].moveId" {
			t.Errorf("存在しない技に VAL-C08 の警告も重ねて出ている: %+v", x)
		}
	}
	if n := countCombos(t, db); n != 0 {
		t.Errorf("combos = %d, want 0(書かれていない)", n)
	}
}

func TestCreate_MissingStarterMoveID_IsValidationError(t *testing.T) {
	db, svc := newSvc(t)
	input := validRyuInput(t, db)
	missing := missingMoveID
	input.StarterMoveID = &missing

	_, vr, err := svc.Create(context.Background(), input)
	if err != nil {
		t.Fatalf("Create: err = %v, want a validation result", err)
	}
	is := issueOf(vr, validation.CodeMoveMissing)
	if is == nil || is.Field != "starterMoveId" {
		t.Fatalf("issues = %+v, want ERROR %s on starterMoveId", vr.Issues, validation.CodeMoveMissing)
	}
}

func TestUpdateWithKeyChange_MissingMoveID_IsValidationError(t *testing.T) {
	db, svc := newSvc(t)
	ctx := context.Background()
	saved, _, err := svc.Create(ctx, validRyuInput(t, db))
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	newInput := validRyuInput(t, db)
	missing := missingMoveID
	newInput.Steps = append(newInput.Steps, model.ComboStep{StepOrder: 3, MoveID: &missing})
	_, vr, err := svc.UpdateWithKeyChange(ctx, saved.ID, saved.Version, newInput)
	if err != nil {
		t.Fatalf("PUT: err = %v, want a validation result", err)
	}
	if issueOf(vr, validation.CodeMoveMissing) == nil {
		t.Fatalf("issues = %+v, want ERROR %s", vr.Issues, validation.CodeMoveMissing)
	}
}

// ★M57-01: 他キャラの技は今までどおり VAL-C08 の WARNING で保存できる(意味を変えない)。
func TestCreate_OtherCharactersMove_StaysWarning(t *testing.T) {
	db, svc := newSvc(t)
	input := validRyuInput(t, db)
	var other int64
	if err := db.QueryRow(`SELECT id FROM moves WHERE character_id <> 1 ORDER BY id LIMIT 1`).Scan(&other); err != nil {
		t.Fatal(err)
	}
	input.Steps = append(input.Steps, model.ComboStep{StepOrder: 3, MoveID: &other})
	saved, vr, err := svc.Create(context.Background(), input)
	if err != nil || vr.HasError() {
		t.Fatalf("Create: err = %v, issues = %+v", err, vr.Issues)
	}
	if saved == nil {
		t.Fatal("保存されていない")
	}
	is := issueOf(vr, validation.CodeC08MoveExists)
	if is == nil || is.Severity != validation.SeverityWarning {
		t.Errorf("issues = %+v, want WARNING VAL-C08", vr.Issues)
	}
}

// ★M57-01 F-05: 同梱のセットプレイに存在しない技 id があっても 500 にしない。
func TestCreate_BundledSetupMissingMoveID_IsValidationError(t *testing.T) {
	db, svc := newSvcWithSetups(t)
	input := validRyuInput(t, db)
	missing := missingMoveID
	name := "同梱"
	input.Setups = []setupsvc.CreateSetupInput{{CharacterID: 1, Name: &name, Steps: []model.SetupStep{{MoveID: &missing}}}}
	_, vr, err := svc.Create(context.Background(), input)
	if err != nil {
		t.Fatalf("Create: err = %v, want a validation result", err)
	}
	is := issueOf(vr, setupsvc.CodeSMoveMissing)
	if is == nil || is.Field != "setups[0].steps[0].moveId" {
		t.Fatalf("issues = %+v, want %s on setups[0].steps[0].moveId", vr.Issues, setupsvc.CodeSMoveMissing)
	}
	if n := countCombos(t, db); n != 0 {
		t.Errorf("combos = %d, want 0(ロールバック)", n)
	}
}

// ★M57-01 仮説 9: 同梱のセットプレイのキャラが親と違えば ERROR。
func TestCreate_BundledSetupCharacterMismatch_IsValidationError(t *testing.T) {
	db, svc := newSvcWithSetups(t)
	input := validRyuInput(t, db)
	var otherChar int64
	if err := db.QueryRow(`SELECT id FROM characters WHERE id <> 1 ORDER BY id LIMIT 1`).Scan(&otherChar); err != nil {
		t.Fatal(err)
	}
	var otherMove int64
	if err := db.QueryRow(`SELECT id FROM moves WHERE character_id = ? ORDER BY id LIMIT 1`, otherChar).Scan(&otherMove); err != nil {
		t.Fatal(err)
	}
	name := "別キャラ"
	input.Setups = []setupsvc.CreateSetupInput{{CharacterID: otherChar, Name: &name, Steps: []model.SetupStep{{MoveID: &otherMove}}}}
	_, vr, err := svc.Create(context.Background(), input)
	if err != nil {
		t.Fatalf("Create: err = %v, want a validation result", err)
	}
	is := issueOf(vr, setupsvc.CodeSParentCharacter)
	if is == nil || is.Field != "setups[0].characterId" {
		t.Fatalf("issues = %+v, want %s on setups[0].characterId", vr.Issues, setupsvc.CodeSParentCharacter)
	}
	if n := countSetups(t, db); n != 0 {
		t.Errorf("setups = %d, want 0", n)
	}
}

// ★M57-01 F-05: materialize の相手の技が存在しなければ 400(検証の ERROR)。
// 着手前は InsertPunish の FK 違反で 500 だった(監査はコード読み)。
func TestMaterialize_MissingOpponentMove_IsValidationError(t *testing.T) {
	f := newMatFixture(t)
	in := f.input()
	in.OpponentMoveID = missingMoveID
	got, vr, err := f.svc.Materialize(context.Background(), in)
	if err != nil {
		t.Fatalf("Materialize: err = %v, want a validation result", err)
	}
	if got != nil {
		t.Errorf("got %+v, want nil", got)
	}
	is := issueOf(vr, validation.CodeMoveMissing)
	if is == nil || is.Field != "opponentMoveId" {
		t.Fatalf("issues = %+v, want %s on opponentMoveId", vr.Issues, validation.CodeMoveMissing)
	}
	f.assertRolledBack(t, 1, 1)
}

// ★M57-01 仮説 9(レビュー 中-2): キャラを変える PUT が紐付いたセットプレイを引き継ぐなら ERROR。
// 引き継がない指定(unlink_all)なら通す(対照)。
func TestUpdateWithKeyChange_CharacterChangeCarryingSetups_IsValidationError(t *testing.T) {
	db, svc := newSvcWithSetups(t)
	ctx := context.Background()
	input := validRyuInput(t, db)
	name := "引き継がれる"
	move := *input.Steps[0].MoveID
	input.Setups = []setupsvc.CreateSetupInput{{CharacterID: 1, Name: &name, Steps: []model.SetupStep{{MoveID: &move}}}}
	saved, vr, err := svc.Create(ctx, input)
	if err != nil || vr.HasError() {
		t.Fatalf("create: err=%v issues=%+v", err, vr.Issues)
	}

	var otherChar, otherMove int64
	if err := db.QueryRow(`SELECT character_id, id FROM moves WHERE character_id <> 1 ORDER BY id LIMIT 1`).Scan(&otherChar, &otherMove); err != nil {
		t.Fatal(err)
	}
	newInput := validRyuInput(t, db)
	newInput.CharacterID = otherChar
	newInput.StarterMoveID = &otherMove
	newInput.Steps = []model.ComboStep{{StepOrder: 1, MoveID: &otherMove}}

	_, vr, err = svc.UpdateWithKeyChange(ctx, saved.ID, saved.Version, newInput)
	if err != nil {
		t.Fatalf("PUT: err = %v, want a validation result", err)
	}
	is := issueOf(vr, setupsvc.CodeSParentCharacter)
	if is == nil || is.Field != "characterId" {
		t.Fatalf("issues = %+v, want %s on characterId", vr.Issues, setupsvc.CodeSParentCharacter)
	}

	newInput.SetupCarryOptions = &comborepo.SetupCarryOptionsInput{Mode: "unlink_all"}
	_, vr, err = svc.UpdateWithKeyChange(ctx, saved.ID, saved.Version, newInput)
	if err != nil || issueOf(vr, setupsvc.CodeSParentCharacter) != nil {
		t.Fatalf("PUT unlink_all: err = %v, issues = %+v, want no %s", err, vr.Issues, setupsvc.CodeSParentCharacter)
	}
}
