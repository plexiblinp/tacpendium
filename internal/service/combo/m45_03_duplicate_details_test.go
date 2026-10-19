package combo_test

import (
	"context"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// M45-03 §4.4: 重複(VAL-C02)の issue の details に、既存のコンボの id が載ること
// (POST ・PUT の両経路。画面の重複の警告はこの id でリンクを作る)。
func TestDuplicate_IssueDetailsCarryExistingComboID(t *testing.T) {
	db, svc := newSvc(t)
	ctx := context.Background()

	first, res, err := svc.Create(ctx, validRyuInput(t, db))
	if err != nil || res.HasError() {
		t.Fatalf("1 本目の登録に失敗: err=%v issues=%+v", err, res.Issues)
	}

	assertExisting := func(t *testing.T, path string, r validation.ValidationResult) {
		t.Helper()
		issue := issueByCode(r.Issues, validation.CodeC02Duplicate)
		if issue == nil {
			t.Fatalf("%s: VAL-C02 が出ていない: %+v", path, r.Issues)
		}
		got, ok := issue.Details[validation.DetailsKeyExistingComboID].(int64)
		if !ok || got != first.ID {
			t.Errorf("%s: details[%s] = %v, want %d", path, validation.DetailsKeyExistingComboID,
				issue.Details[validation.DetailsKeyExistingComboID], first.ID)
		}
	}

	// POST: 同じキー・同じレシピ。
	_, res, err = svc.Create(ctx, validRyuInput(t, db))
	if err != nil {
		t.Fatalf("2 本目の登録: %v", err)
	}
	assertExisting(t, "POST", res)

	// PUT: 別キーのコンボを作り、キーを 1 本目と同じへ変える。
	other := validRyuInput(t, db)
	other.Position = ptr("corner_self")
	second, res, err := svc.Create(ctx, other)
	if err != nil || res.HasError() {
		t.Fatalf("別キーの登録に失敗: err=%v issues=%+v", err, res.Issues)
	}
	_, res, err = svc.UpdateWithKeyChange(ctx, second.ID, second.Version, validRyuInput(t, db))
	if err != nil {
		t.Fatalf("PUT: %v", err)
	}
	assertExisting(t, "PUT", res)
}
