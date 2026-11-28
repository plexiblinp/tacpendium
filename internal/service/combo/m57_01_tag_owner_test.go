package combo_test

import (
	"context"
	"errors"
	"testing"

	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
)

// ★M57-01 F-03(監査 2026-11-10 §3): コンボの保存(POST ・PATCH ・PUT)は、渡されたタグの id が
// すべて操作する利用者のタグであることを確かめる。違えば ErrInvalidTagID(400 invalid_tag_id)。
// 着手前は他の利用者のタグも黙って紐づき(200)、その状態で同じ PATCH を送ると 500 だった。

func TestCreate_RejectsOtherUsersTag(t *testing.T) {
	db, svc := newSvc(t)
	ctx := context.Background()
	userB := createUser(t, db, "B")
	tagB := ensureTagFor(t, db, userB, "B の私物")

	input := validRyuInput(t, db)
	input.UserID = 1
	input.TagIDs = []int64{tagB}
	if _, _, err := svc.Create(ctx, input); !errors.Is(err, combosvc.ErrInvalidTagID) {
		t.Fatalf("Create with other user's tag: err = %v, want ErrInvalidTagID", err)
	}
	var n int
	if err := db.QueryRow(`SELECT COUNT(*) FROM combo_tags WHERE tag_id = ?`, tagB).Scan(&n); err != nil {
		t.Fatal(err)
	}
	if n != 0 {
		t.Errorf("他の利用者のタグが紐づいた: %d 行", n)
	}
}

func TestUpdateMetadata_RejectsOtherUsersTag_AndResendIsNot500(t *testing.T) {
	db, svc := newSvc(t)
	ctx := context.Background()
	userB := createUser(t, db, "B")
	tagB := ensureTagFor(t, db, userB, "B の私物")

	saved, _, err := svc.Create(ctx, validRyuInput(t, db))
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	tags := []int64{tagB}
	if _, _, err := svc.UpdateMetadata(ctx, saved.ID, saved.Version, combosvc.UpdateMetadataInput{
		UserID: 1, TagIDs: &tags,
	}); !errors.Is(err, combosvc.ErrInvalidTagID) {
		t.Fatalf("PATCH with other user's tag: err = %v, want ErrInvalidTagID", err)
	}

	// 監査の手順の 4 段目: 他の利用者のタグの紐づけが(過去の経路で)既に在る状態で、
	// 同じ PATCH を送り直す。★着手前は UNIQUE 違反で 500 だった。
	if _, err := db.Exec(`INSERT INTO combo_tags (combo_id, tag_id) VALUES (?, ?)`, saved.ID, tagB); err != nil {
		t.Fatalf("seed legacy association: %v", err)
	}
	if _, _, err := svc.UpdateMetadata(ctx, saved.ID, saved.Version, combosvc.UpdateMetadataInput{
		UserID: 1, TagIDs: &tags,
	}); !errors.Is(err, combosvc.ErrInvalidTagID) {
		t.Fatalf("resend PATCH: err = %v, want ErrInvalidTagID (not an internal error)", err)
	}
}

func TestUpdateWithKeyChange_RejectsOtherUsersTag(t *testing.T) {
	db, svc := newSvc(t)
	ctx := context.Background()
	userB := createUser(t, db, "B")
	tagB := ensureTagFor(t, db, userB, "B の私物")

	saved, _, err := svc.Create(ctx, validRyuInput(t, db))
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	newInput := validRyuInput(t, db)
	newInput.Position = ptr("corner_self")
	newInput.TagIDs = []int64{tagB}
	if _, _, err := svc.UpdateWithKeyChange(ctx, saved.ID, saved.Version, newInput); !errors.Is(err, combosvc.ErrInvalidTagID) {
		t.Fatalf("PUT with other user's tag: err = %v, want ErrInvalidTagID", err)
	}
}

// ★M57-01 F-03: 同じ id を 2 回送っても 500 にしない(重複を除いて 1 行だけ紐づける)。
func TestSave_DuplicateTagIDsAreDeduplicated(t *testing.T) {
	db, svc := newSvc(t)
	ctx := context.Background()
	tagA := ensureTagFor(t, db, 1, "使用中")

	input := validRyuInput(t, db)
	input.TagIDs = []int64{tagA, tagA}
	saved, vr, err := svc.Create(ctx, input)
	if err != nil || vr.HasError() {
		t.Fatalf("POST with duplicated tag ids: err = %v, issues = %+v", err, vr.Issues)
	}
	if got := comboTagCount(t, db, saved.ID); got != 1 {
		t.Errorf("POST: combo_tags = %d 行, want 1", got)
	}

	dup := []int64{tagA, tagA}
	updated, vr, err := svc.UpdateMetadata(ctx, saved.ID, saved.Version, combosvc.UpdateMetadataInput{
		UserID: 1, TagIDs: &dup,
	})
	if err != nil || vr.HasError() {
		t.Fatalf("PATCH with duplicated tag ids: err = %v, issues = %+v", err, vr.Issues)
	}
	if got := comboTagCount(t, db, saved.ID); got != 1 {
		t.Errorf("PATCH: combo_tags = %d 行, want 1", got)
	}

	newInput := validRyuInput(t, db)
	newInput.Position = ptr("corner_self")
	newInput.TagIDs = []int64{tagA, tagA}
	put, vr, err := svc.UpdateWithKeyChange(ctx, updated.ID, updated.Version, newInput)
	if err != nil || vr.HasError() {
		t.Fatalf("PUT with duplicated tag ids: err = %v, issues = %+v", err, vr.Issues)
	}
	if got := comboTagCount(t, db, put.ID); got != 1 {
		t.Errorf("PUT: combo_tags = %d 行, want 1", got)
	}
}
