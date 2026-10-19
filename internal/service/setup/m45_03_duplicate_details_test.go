package setup_test

import (
	"context"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// m4503ExistingSetupID は VAL-S04 の issue の details に載った既存のセットプレイの id を返す。
func m4503ExistingSetupID(t *testing.T, path string, r validation.ValidationResult) int64 {
	t.Helper()
	for _, issue := range r.Issues {
		if issue.Code != setupsvc.CodeS04Duplicate {
			continue
		}
		id, ok := issue.Details[setupsvc.DetailsKeyExistingSetupID].(int64)
		if !ok {
			t.Fatalf("%s: VAL-S04 の details に %s が無い: %+v", path, setupsvc.DetailsKeyExistingSetupID, issue.Details)
		}
		return id
	}
	t.Fatalf("%s: VAL-S04 が出ていない: %+v", path, r.Issues)
	return 0
}

// M45-03 §4.4: VAL-S04(同一レシピ重複)の issue の details に、既存のセットプレイの id が
// 載ること(登録 ・更新の両経路。画面の重複の表示はこの id でリンクを作る)。
func TestDuplicateSetup_IssueDetailsCarryExistingSetupID(t *testing.T) {
	env := newTestEnv(t)
	ctx := context.Background()

	move1 := lookupMoveID(t, env.db, 1, "standing_light_punch")
	move2 := lookupMoveID(t, env.db, 1, "hadoken_light")
	move3 := lookupMoveID(t, env.db, 1, "crouching_light_kick")
	nameA, nameB := "既存A", "編集対象B"
	stepsA := []model.SetupStep{{MoveID: &move1}, {MoveID: &move2}}
	stepsB := []model.SetupStep{{MoveID: &move3}, {MoveID: &move2}}

	respA, res, err := env.svc.CreateSetup(ctx, env.comboID, setupsvc.CreateSetupInput{CharacterID: 1, Name: &nameA, Steps: stepsA})
	if err != nil || res.HasError() {
		t.Fatalf("CreateSetup(A): err=%v issues=%+v", err, res.Issues)
	}

	// 登録: A と同じレシピ。
	_, res, err = env.svc.CreateSetup(ctx, env.comboID, setupsvc.CreateSetupInput{CharacterID: 1, Name: &nameB, Steps: stepsA})
	if err != nil {
		t.Fatalf("CreateSetup(dup): %v", err)
	}
	if got := m4503ExistingSetupID(t, "create", res); got != respA.Setup.ID {
		t.Errorf("create: existingSetupId = %d, want %d", got, respA.Setup.ID)
	}

	// 更新: 別レシピの B を A と同じレシピへ変える。
	respB, res, err := env.svc.CreateSetup(ctx, env.comboID, setupsvc.CreateSetupInput{CharacterID: 1, Name: &nameB, Steps: stepsB})
	if err != nil || res.HasError() {
		t.Fatalf("CreateSetup(B): err=%v issues=%+v", err, res.Issues)
	}
	dup := stepsA
	_, res, err = env.svc.UpdateSetup(ctx, respB.Setup.ID, setupsvc.UpdateSetupInput{Steps: &dup, Version: respB.Setup.Version})
	if err != nil {
		t.Fatalf("UpdateSetup: %v", err)
	}
	if got := m4503ExistingSetupID(t, "update", res); got != respA.Setup.ID {
		t.Errorf("update: existingSetupId = %d, want %d", got, respA.Setup.ID)
	}
}
