package setup_test

import (
	"context"
	"testing"

	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
)

// M65-01 §4.2: 名前だけの PATCH /api/setups/:id でも VAL-S06(名前の空 ・空白だけ)を通す。
// ★着手前は ValidateSetupUpdate(VAL-S06 を持つ)がレシピを送る更新でしか呼ばれず、
//
//	名前だけの更新は VAL-S11(長さ)しか通らなかった(followup setup-patch-name-only-skips-val-s06)。
func TestM6501_UpdateSetup_NameOnly_S06(t *testing.T) {
	empty, blank, named := "", " \t　", "新しい名前"
	for _, tc := range []struct {
		name    string
		input   func(base setupsvc.CreateSetupInput, v int) setupsvc.UpdateSetupInput
		wantS06 bool
	}{
		{"name-only-empty", func(_ setupsvc.CreateSetupInput, v int) setupsvc.UpdateSetupInput {
			return setupsvc.UpdateSetupInput{Name: &empty, Version: v}
		}, true},
		{"name-only-blank", func(_ setupsvc.CreateSetupInput, v int) setupsvc.UpdateSetupInput {
			return setupsvc.UpdateSetupInput{Name: &blank, Version: v}
		}, true},
		// ★今のまま(通る)の側。拒否側だけを固定すると「常に拒否する」実装でも緑になる。
		{"name-only-named", func(_ setupsvc.CreateSetupInput, v int) setupsvc.UpdateSetupInput {
			return setupsvc.UpdateSetupInput{Name: &named, Version: v}
		}, false},
		{"no-name(description-only)", func(_ setupsvc.CreateSetupInput, v int) setupsvc.UpdateSetupInput {
			d := "説明だけ"
			return setupsvc.UpdateSetupInput{Description: &d, Version: v}
		}, false},
		// ★ステップを送る更新は今のまま(着手前から VAL-S06 が効いていた)。
		{"with-steps-empty-name", func(base setupsvc.CreateSetupInput, v int) setupsvc.UpdateSetupInput {
			steps := base.Steps
			return setupsvc.UpdateSetupInput{Name: &empty, Steps: &steps, Version: v}
		}, true},
		{"with-steps-named", func(base setupsvc.CreateSetupInput, v int) setupsvc.UpdateSetupInput {
			steps := base.Steps
			return setupsvc.UpdateSetupInput{Name: &named, Steps: &steps, Version: v}
		}, false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			env := newTestEnv(t)
			ctx := context.Background()
			base := validSetupInput(t, env.db)
			created, res, err := env.svc.CreateSetup(ctx, env.comboID, base)
			if err != nil || res.HasError() {
				t.Fatalf("create: err=%v issues=%+v", err, res.Issues)
			}
			before := created.Setup
			got, result, err := env.svc.UpdateSetup(ctx, before.ID, tc.input(base, before.Version))
			if err != nil {
				t.Fatalf("UpdateSetup: %v", err)
			}
			hit := setupIssueAt(result, setupsvc.CodeS06NameRequired, "name")
			if hit != tc.wantS06 {
				t.Fatalf("VAL-S06 on name = %v, want %v(issues=%+v)", hit, tc.wantS06, result.Issues)
			}
			after, err := env.svc.GetSetup(ctx, before.ID)
			if err != nil {
				t.Fatalf("GetSetup: %v", err)
			}
			if tc.wantS06 {
				if got != nil {
					t.Errorf("空の名前なのに更新された")
				}
				if after.Setup.Version != before.Version {
					t.Errorf("version = %d, want %d(行が変わった)", after.Setup.Version, before.Version)
				}
				if after.Setup.Name == nil || before.Name == nil || *after.Setup.Name != *before.Name {
					t.Errorf("name = %v, want %v(行が変わった)", after.Setup.Name, before.Name)
				}
				if inUse := env.db.Stats().InUse; inUse != 0 {
					t.Errorf("接続が %d 本使われたまま(Rollback 漏れ)", inUse)
				}
				return
			}
			if got == nil || result.HasError() {
				t.Fatalf("今のまま通るはずの更新が止まった: %+v", result.Issues)
			}
			if after.Setup.Version == before.Version {
				t.Errorf("version が進んでいない(更新されていない)")
			}
		})
	}
}
