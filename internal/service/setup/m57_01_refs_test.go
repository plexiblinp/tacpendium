package setup_test

import (
	"context"
	"database/sql"
	"errors"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	comborepo "github.com/plexiblinp/tacpendium/internal/repository/combo"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// missingMoveID は moves に無い id(F-05 の再現用)。
const missingMoveID int64 = 987654321

func hasIssue(r validation.ValidationResult, code string, sev validation.Severity) bool {
	for _, is := range r.Issues {
		if is.Code == code && is.Severity == sev {
			return true
		}
	}
	return false
}

// createComboForCharacter は指定キャラのコンボを 1 本作る(仮説 9 の再現用)。
func createComboForCharacter(t *testing.T, db *sql.DB, characterID int64) int64 {
	t.Helper()
	ctx := context.Background()
	var moveID int64
	if err := db.QueryRow(`SELECT id FROM moves WHERE character_id = ? ORDER BY id LIMIT 1`, characterID).Scan(&moveID); err != nil {
		t.Fatalf("lookup move for character %d: %v", characterID, err)
	}
	cRepo := comborepo.New(db)
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = tx.Rollback() }()
	id, err := cRepo.InsertCombo(ctx, tx, &model.Combo{CharacterID: characterID, IsDraft: true, StepCount: 1, Version: 1})
	if err != nil {
		t.Fatalf("insert combo: %v", err)
	}
	if err := cRepo.InsertSteps(ctx, tx, id, []model.ComboStep{{StepOrder: 1, MoveID: &moveID}}); err != nil {
		t.Fatalf("insert steps: %v", err)
	}
	if err := tx.Commit(); err != nil {
		t.Fatal(err)
	}
	return id
}

// ★M57-01 F-05: 存在しない技 id を含むセットプレイの作成は 400(検証の ERROR)。
// 着手前は VAL-S03 の WARNING で通し、INSERT の FK 違反で 500 だった(監査 2026-11-10)。
func TestCreateSetup_MissingMoveID_IsValidationError(t *testing.T) {
	env := newTestEnv(t)
	input := validSetupInput(t, env.db)
	missing := missingMoveID
	input.Steps = append(input.Steps, model.SetupStep{MoveID: &missing})

	_, result, err := env.svc.CreateSetup(context.Background(), env.comboID, input)
	if err != nil {
		t.Fatalf("CreateSetup: err = %v, want a validation result (not an internal error)", err)
	}
	if !hasIssue(result, setupsvc.CodeSMoveMissing, validation.SeverityError) {
		t.Errorf("issues = %+v, want ERROR %s", result.Issues, setupsvc.CodeSMoveMissing)
	}
	if hasIssue(result, setupsvc.CodeS03MoveExists, validation.SeverityWarning) {
		t.Errorf("存在しない技に VAL-S03(他キャラの技)の警告も重ねて出ている: %+v", result.Issues)
	}
}

// ★M57-01 F-05: レシピを変える更新も同じ。
func TestUpdateSetup_MissingMoveID_IsValidationError(t *testing.T) {
	env := newTestEnv(t)
	ctx := context.Background()
	resp, _, err := env.svc.CreateSetup(ctx, env.comboID, validSetupInput(t, env.db))
	if err != nil {
		t.Fatalf("CreateSetup: %v", err)
	}
	missing := missingMoveID
	steps := []model.SetupStep{{MoveID: &missing}}
	_, result, err := env.svc.UpdateSetup(ctx, resp.Setup.ID, setupsvc.UpdateSetupInput{Steps: &steps, Version: resp.Setup.Version})
	if err != nil {
		t.Fatalf("UpdateSetup: err = %v, want a validation result", err)
	}
	if !hasIssue(result, setupsvc.CodeSMoveMissing, validation.SeverityError) {
		t.Errorf("issues = %+v, want ERROR %s", result.Issues, setupsvc.CodeSMoveMissing)
	}
}

// ★M57-01: 他キャラの技は今までどおり VAL-S03 の WARNING で通る(意味を変えない)。
func TestCreateSetup_OtherCharactersMove_StaysWarning(t *testing.T) {
	env := newTestEnv(t)
	input := validSetupInput(t, env.db)
	var otherMove int64
	if err := env.db.QueryRow(`SELECT id FROM moves WHERE character_id <> 1 ORDER BY id LIMIT 1`).Scan(&otherMove); err != nil {
		t.Fatal(err)
	}
	input.Steps = append(input.Steps, model.SetupStep{MoveID: &otherMove})
	_, result, err := env.svc.CreateSetup(context.Background(), env.comboID, input)
	if err != nil {
		t.Fatalf("CreateSetup: %v", err)
	}
	if result.HasError() {
		t.Fatalf("他キャラの技で ERROR になった: %+v", result.Issues)
	}
	if !hasIssue(result, setupsvc.CodeS03MoveExists, validation.SeverityWarning) {
		t.Errorf("issues = %+v, want WARNING VAL-S03", result.Issues)
	}
}

// ★M57-01 仮説 9: 親コンボとキャラの違うセットプレイは作れない(ERROR)。
func TestCreateSetup_CharacterMismatchWithParent_IsValidationError(t *testing.T) {
	env := newTestEnv(t) // env.comboID はキャラ 1
	input := validSetupInput(t, env.db)
	var otherChar int64
	if err := env.db.QueryRow(`SELECT id FROM characters WHERE id <> 1 ORDER BY id LIMIT 1`).Scan(&otherChar); err != nil {
		t.Fatal(err)
	}
	input.CharacterID = otherChar
	_, result, err := env.svc.CreateSetup(context.Background(), env.comboID, input)
	if err != nil {
		t.Fatalf("CreateSetup: err = %v, want a validation result", err)
	}
	if !hasIssue(result, setupsvc.CodeSParentCharacter, validation.SeverityError) {
		t.Errorf("issues = %+v, want ERROR %s", result.Issues, setupsvc.CodeSParentCharacter)
	}
}

// ★M57-01 仮説 9: 既存のセットプレイを別キャラのコンボへ付けることもできない。
func TestCreateSetupLink_CharacterMismatch_IsRejected(t *testing.T) {
	env := newTestEnv(t)
	ctx := context.Background()
	resp, _, err := env.svc.CreateSetup(ctx, env.comboID, validSetupInput(t, env.db))
	if err != nil {
		t.Fatalf("CreateSetup: %v", err)
	}
	var otherChar int64
	if err := env.db.QueryRow(`SELECT id FROM characters WHERE id <> 1 ORDER BY id LIMIT 1`).Scan(&otherChar); err != nil {
		t.Fatal(err)
	}
	other := createComboForCharacter(t, env.db, otherChar)
	err = env.svc.CreateSetupLink(ctx, other, resp.Setup.ID)
	var vErr *setupsvc.ValidationFailedError
	if !errors.As(err, &vErr) || !hasIssue(vErr.Result, setupsvc.CodeSParentCharacter, validation.SeverityError) {
		t.Fatalf("CreateSetupLink across characters: err = %v, want ValidationFailedError with %s", err, setupsvc.CodeSParentCharacter)
	}
	// 同じキャラなら今までどおり付けられる(対照)。
	same := createComboForCharacter(t, env.db, 1)
	if err := env.svc.CreateSetupLink(ctx, same, resp.Setup.ID); err != nil {
		t.Errorf("CreateSetupLink same character: %v", err)
	}
}
