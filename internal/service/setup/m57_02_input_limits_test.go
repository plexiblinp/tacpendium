package setup_test

import (
	"context"
	"fmt"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// M57-02(監査 F-06): セットプレイの入力の上限 VAL-S10(ステップ数)・VAL-S11(名前 ・説明 ・補足の字数)。
// 上限ちょうどは通り、1 超えると ERROR。★字数は日本語(1 字＝3 バイト)で確かめる。

func setupStepsOf(moveID int64, n int) []model.SetupStep {
	steps := make([]model.SetupStep, n)
	for i := range steps {
		id := moveID
		steps[i] = model.SetupStep{MoveID: &id}
	}
	return steps
}

func setupIssueAt(r validation.ValidationResult, code, field string) bool {
	for _, is := range r.Issues {
		if is.Code == code && is.Field == field && is.Severity == validation.SeverityError {
			return true
		}
	}
	return false
}

type setupLimitCase struct {
	name   string
	mutate func(in *setupsvc.CreateSetupInput, d int)
	code   string
	field  string
}

var setupLimitCases = []setupLimitCase{
	{"steps", func(in *setupsvc.CreateSetupInput, d int) {
		in.Steps = setupStepsOf(*in.Steps[0].MoveID, model.MaxSetupStepCount+d)
	}, setupsvc.CodeS10StepCount, "steps"},
	{"name", func(in *setupsvc.CreateSetupInput, d int) {
		s := strings.Repeat("あ", model.MaxSetupTextLength+d)
		in.Name = &s
	}, setupsvc.CodeS11TextLength, "name"},
	{"description", func(in *setupsvc.CreateSetupInput, d int) {
		s := strings.Repeat("あ", model.MaxSetupTextLength+d)
		in.Description = &s
	}, setupsvc.CodeS11TextLength, "description"},
	{"notes", func(in *setupsvc.CreateSetupInput, d int) {
		in.Steps[1].Modifiers = &model.Modifiers{Notes: strings.Repeat("あ", model.MaxStepNotesLength+d)}
	}, setupsvc.CodeS11TextLength, "steps[1].modifiers.notes"},
}

// POST /api/combos/:id/setups(CSV の確定も同じ CreateSetup を通る)。
func TestM5702_CreateSetup_Limits(t *testing.T) {
	for _, tc := range setupLimitCases {
		for _, d := range []int{0, 1} {
			t.Run(fmt.Sprintf("%s/+%d", tc.name, d), func(t *testing.T) {
				env := newTestEnv(t)
				in := validSetupInput(t, env.db)
				tc.mutate(&in, d)
				resp, result, err := env.svc.CreateSetup(context.Background(), env.comboID, in)
				if err != nil {
					t.Fatalf("CreateSetup: %v", err)
				}
				hit := setupIssueAt(result, tc.code, tc.field)
				if hit != (d == 1) {
					t.Fatalf("%s on %s = %v, want %v(issues=%+v)", tc.code, tc.field, hit, d == 1, result.Issues)
				}
				if d == 0 && (resp == nil || result.HasError()) {
					t.Fatalf("上限ちょうどが保存されていない: %+v", result.Issues)
				}
			})
		}
	}
}

// PATCH /api/setups/:id。★レシピを送る更新と、名前 ・説明だけの更新(ValidateSetupUpdate を
// 通らない経路＝M57-02 で塞いだ穴)の両方。
func TestM5702_UpdateSetup_Limits(t *testing.T) {
	over := strings.Repeat("あ", model.MaxSetupTextLength+1)
	for _, tc := range []struct {
		name  string
		input func(base setupsvc.CreateSetupInput, version int) setupsvc.UpdateSetupInput
		code  string
		field string
	}{
		{"steps", func(base setupsvc.CreateSetupInput, v int) setupsvc.UpdateSetupInput {
			steps := setupStepsOf(*base.Steps[0].MoveID, model.MaxSetupStepCount+1)
			return setupsvc.UpdateSetupInput{Steps: &steps, Version: v}
		}, setupsvc.CodeS10StepCount, "steps"},
		{"name-only", func(_ setupsvc.CreateSetupInput, v int) setupsvc.UpdateSetupInput {
			return setupsvc.UpdateSetupInput{Name: &over, Version: v}
		}, setupsvc.CodeS11TextLength, "name"},
		{"description-only", func(_ setupsvc.CreateSetupInput, v int) setupsvc.UpdateSetupInput {
			return setupsvc.UpdateSetupInput{Description: &over, Version: v}
		}, setupsvc.CodeS11TextLength, "description"},
		{"description-with-steps", func(base setupsvc.CreateSetupInput, v int) setupsvc.UpdateSetupInput {
			steps := base.Steps
			return setupsvc.UpdateSetupInput{Description: &over, Steps: &steps, Version: v}
		}, setupsvc.CodeS11TextLength, "description"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			env := newTestEnv(t)
			ctx := context.Background()
			base := validSetupInput(t, env.db)
			created, res, err := env.svc.CreateSetup(ctx, env.comboID, base)
			if err != nil || res.HasError() {
				t.Fatalf("create: err=%v issues=%+v", err, res.Issues)
			}
			got, result, err := env.svc.UpdateSetup(ctx, created.Setup.ID, tc.input(base, created.Setup.Version))
			if err != nil {
				t.Fatalf("UpdateSetup: %v", err)
			}
			if !setupIssueAt(result, tc.code, tc.field) {
				t.Fatalf("issues = %+v, want ERROR %s on %s", result.Issues, tc.code, tc.field)
			}
			if got != nil {
				t.Errorf("上限を超えたのに更新された")
			}
			if inUse := env.db.Stats().InUse; inUse != 0 {
				t.Errorf("接続が %d 本使われたまま(Rollback 漏れ)", inUse)
			}
		})
	}
}
