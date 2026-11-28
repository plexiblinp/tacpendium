package combo_test

import (
	"context"
	"fmt"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	comborepo "github.com/plexiblinp/tacpendium/internal/repository/combo"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// M57-02(監査 F-06): 入力の上限 VAL-C22〜C25 を、コンボの書き込みの入口ごとに確かめる。
// 上限ちょうどは通り、1 超えると ERROR(書かれない)。値の正本は internal/model/input_limits.go。

// stepsOf は技ステップを n 本並べたレシピを返す(stepOrder は 1 始まり)。
func stepsOf(moveID int64, n int) []model.ComboStep {
	steps := make([]model.ComboStep, n)
	for i := range steps {
		id := moveID
		steps[i] = model.ComboStep{StepOrder: i + 1, MoveID: &id}
	}
	return steps
}

// ★日本語(1 字＝3 バイト)で埋める。字数はバイトではなくコードポイントで数えることを確かめる。
func jaText(n int) string { return strings.Repeat("あ", n) }

type limitCase struct {
	name   string
	mutate func(in *combosvc.CreateInput)
	code   string
	field  string
}

func limitCases(boundary bool) []limitCase {
	d := 1
	if boundary {
		d = 0
	}
	return []limitCase{
		{"memo", func(in *combosvc.CreateInput) { in.Memo = ptr(jaText(model.MaxComboMemoLength + d)) }, validation.CodeC22MemoLength, "memo"},
		{"steps", func(in *combosvc.CreateInput) {
			in.Steps = stepsOf(*in.Steps[0].MoveID, model.MaxComboStepCount+d)
		}, validation.CodeC23StepCount, "steps"},
		{"link", func(in *combosvc.CreateInput) { in.Link = ptr(jaText(model.MaxComboMediaLength + d)) }, validation.CodeC24MediaLength, "link"},
		{"videoPath", func(in *combosvc.CreateInput) { in.VideoPath = ptr(jaText(model.MaxComboMediaLength + d)) }, validation.CodeC24MediaLength, "videoPath"},
		{"imagePath", func(in *combosvc.CreateInput) { in.ImagePath = ptr(jaText(model.MaxComboMediaLength + d)) }, validation.CodeC24MediaLength, "imagePath"},
		{"notes", func(in *combosvc.CreateInput) {
			in.Steps[1].Modifiers = &model.Modifiers{Notes: jaText(model.MaxStepNotesLength + d)}
		}, validation.CodeC25StepNotesLength, "steps[2].modifiers.notes"},
	}
}

func issueAt(r validation.ValidationResult, code, field string) *validation.ValidationIssue {
	for i := range r.Issues {
		if r.Issues[i].Code == code && r.Issues[i].Field == field {
			return &r.Issues[i]
		}
	}
	return nil
}

// POST /api/combos(本登録 ・仮登録とも)。
func TestM5702_Create_Limits(t *testing.T) {
	for _, draft := range []bool{false, true} {
		for _, boundary := range []bool{true, false} {
			for _, tc := range limitCases(boundary) {
				t.Run(fmt.Sprintf("draft=%v/%s/boundary=%v", draft, tc.name, boundary), func(t *testing.T) {
					db, svc := newSvc(t)
					in := validRyuInput(t, db)
					in.IsDraft = draft
					tc.mutate(&in)
					saved, vr, err := svc.Create(context.Background(), in)
					if err != nil {
						t.Fatalf("Create: %v", err)
					}
					is := issueAt(vr, tc.code, tc.field)
					if boundary {
						if is != nil || vr.HasError() {
							t.Fatalf("上限ちょうどで止まった: %+v", vr.Issues)
						}
						if saved == nil {
							t.Fatal("上限ちょうどが保存されていない")
						}
						return
					}
					if is == nil || is.Severity != validation.SeverityError {
						t.Fatalf("issues = %+v, want ERROR %s on %s", vr.Issues, tc.code, tc.field)
					}
					if n := countCombos(t, db); n != 0 {
						t.Errorf("combos = %d, want 0(書かれていない)", n)
					}
				})
			}
		}
	}
}

// PUT /api/combos/:id(識別キーを変える)。
func TestM5702_UpdateWithKeyChange_Limits(t *testing.T) {
	for _, tc := range limitCases(false) {
		t.Run(tc.name, func(t *testing.T) {
			db, svc := newSvc(t)
			saved := createBase(t, db, svc, validRyuInput(t, db))
			changed := validRyuInput(t, db)
			changed.HitType = ptr("counter")
			tc.mutate(&changed)
			got, vr, err := svc.UpdateWithKeyChange(context.Background(), saved.ID, saved.Version, changed)
			if err != nil {
				t.Fatalf("PUT: %v", err)
			}
			if issueAt(vr, tc.code, tc.field) == nil {
				t.Fatalf("issues = %+v, want ERROR %s on %s", vr.Issues, tc.code, tc.field)
			}
			if got != nil {
				t.Errorf("上限を超えたのに後継が作られた")
			}
			if old := getCombo(t, svc, saved.ID); old.Version != saved.Version {
				t.Errorf("上限を超えたのに旧コンボが変わった")
			}
		})
	}
}

// PATCH /api/combos/:id(非昇格。送られた欄だけ＝メモ ・メディア 3 列)。
func TestM5702_UpdateMetadata_Limits(t *testing.T) {
	for _, tc := range []struct {
		field string
		code  string
		in    func(s string) combosvc.UpdateMetadataInput
	}{
		{"memo", validation.CodeC22MemoLength, func(s string) combosvc.UpdateMetadataInput {
			return combosvc.UpdateMetadataInput{Memo: comborepo.Some(s)}
		}},
		{"link", validation.CodeC24MediaLength, func(s string) combosvc.UpdateMetadataInput {
			return combosvc.UpdateMetadataInput{Link: comborepo.Some(s)}
		}},
		{"videoPath", validation.CodeC24MediaLength, func(s string) combosvc.UpdateMetadataInput {
			return combosvc.UpdateMetadataInput{VideoPath: comborepo.Some(s)}
		}},
		{"imagePath", validation.CodeC24MediaLength, func(s string) combosvc.UpdateMetadataInput {
			return combosvc.UpdateMetadataInput{ImagePath: comborepo.Some(s)}
		}},
	} {
		for _, n := range []int{2000, 2001} {
			t.Run(fmt.Sprintf("%s/%d", tc.field, n), func(t *testing.T) {
				db, svc := newSvc(t)
				saved := createBase(t, db, svc, validRyuInput(t, db))
				got, vr, err := svc.UpdateMetadata(context.Background(), saved.ID, saved.Version, tc.in(jaText(n)))
				if err != nil {
					t.Fatalf("PATCH: %v", err)
				}
				hit := issueAt(vr, tc.code, tc.field) != nil
				if hit != (n > 2000) {
					t.Fatalf("%s = %v, want %v(issues=%+v)", tc.code, hit, n > 2000, vr.Issues)
				}
				if n > 2000 && got != nil {
					t.Errorf("上限を超えたのに更新された")
				}
			})
		}
	}
}

// PATCH の昇格(仮登録 → 本登録)。上限を超えた既存の行(CSV 等で入りうる)は、保存し直すときに止まる
// (M57-02 §9.4-2＝開発者の決定)。ステップ数 ・補足は昇格が ValidateComboForCreate へ渡すレシピで見る。
func TestM5702_Promote_RejectsExistingOverLimitRows(t *testing.T) {
	for _, tc := range []struct {
		name  string
		seed  string
		code  string
		field string
	}{
		{"memo", `UPDATE combos SET memo = ? WHERE id = ?`, validation.CodeC22MemoLength, "memo"},
		{"notes", `UPDATE combo_steps SET modifiers = json_object('notes', ?) WHERE combo_id = ? AND step_order = 2`,
			validation.CodeC25StepNotesLength, "steps[2].modifiers.notes"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			db, svc := newSvc(t)
			in := validRyuInput(t, db)
			in.IsDraft = true
			saved := createBase(t, db, svc, in)
			if _, err := db.Exec(tc.seed, jaText(2001), saved.ID); err != nil {
				t.Fatalf("seed over-limit row: %v", err)
			}
			isDraft := false
			_, vr, err := svc.UpdateMetadata(context.Background(), saved.ID, saved.Version,
				combosvc.UpdateMetadataInput{IsDraft: &isDraft})
			if err != nil {
				t.Fatalf("promote: %v", err)
			}
			if issueAt(vr, tc.code, tc.field) == nil {
				t.Fatalf("issues = %+v, want ERROR %s on %s", vr.Issues, tc.code, tc.field)
			}
			if after := getCombo(t, svc, saved.ID); !after.IsDraft {
				t.Errorf("上限を超えたまま本登録へ昇格した")
			}
		})
	}
}

// POST /api/combos/:id/materialize。基底のメモが上限を超えていれば(既存の行)、生成を止める。
func TestM5702_Materialize_RejectsOverLimitBase(t *testing.T) {
	f := newMatFixture(t)
	if _, err := f.db.Exec(`UPDATE combos SET memo = ? WHERE id = ?`, jaText(2001), f.baseID); err != nil {
		t.Fatalf("seed: %v", err)
	}
	got, vr, err := f.svc.Materialize(context.Background(), f.input())
	if err != nil {
		t.Fatalf("Materialize: %v", err)
	}
	if got != nil {
		t.Errorf("got %+v, want nil", got)
	}
	if issueAt(vr, validation.CodeC22MemoLength, "memo") == nil {
		t.Fatalf("issues = %+v, want ERROR %s", vr.Issues, validation.CodeC22MemoLength)
	}
	f.assertRolledBack(t, 1, 1)
}

// POST /api/combos の同梱 setups[]。VAL-S10 ・S11 は setups[k]. を前置きして返る。
func TestM5702_Create_BundledSetupLimits(t *testing.T) {
	for _, tc := range []struct {
		name  string
		setup func(move int64) setupsvc.CreateSetupInput
		code  string
		field string
	}{
		{"steps", func(move int64) setupsvc.CreateSetupInput {
			steps := make([]model.SetupStep, model.MaxSetupStepCount+1)
			for i := range steps {
				id := move
				steps[i] = model.SetupStep{StepOrder: i + 1, MoveID: &id}
			}
			return setupsvc.CreateSetupInput{CharacterID: 1, Name: ptr("同梱"), Steps: steps}
		}, setupsvc.CodeS10StepCount, "setups[0].steps"},
		{"name", func(move int64) setupsvc.CreateSetupInput {
			return setupsvc.CreateSetupInput{CharacterID: 1, Name: ptr(jaText(model.MaxSetupTextLength + 1)),
				Steps: []model.SetupStep{{StepOrder: 1, MoveID: &move}}}
		}, setupsvc.CodeS11TextLength, "setups[0].name"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			db, svc := newSvcWithSetups(t)
			in := validRyuInput(t, db)
			in.Setups = []setupsvc.CreateSetupInput{tc.setup(*in.Steps[0].MoveID)}
			_, vr, err := svc.Create(context.Background(), in)
			if err != nil {
				t.Fatalf("Create: %v", err)
			}
			if issueAt(vr, tc.code, tc.field) == nil {
				t.Fatalf("issues = %+v, want ERROR %s on %s", vr.Issues, tc.code, tc.field)
			}
			if n := countCombos(t, db); n != 0 {
				t.Errorf("combos = %d, want 0(ロールバック)", n)
			}
		})
	}
}
