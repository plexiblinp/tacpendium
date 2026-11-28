package user_test

import (
	"context"
	"errors"
	"testing"

	usersvc "github.com/plexiblinp/tacpendium/internal/service/user"
)

// ★M57-01 F-08(監査 2026-11-10): 今と同じ名前への改名は自分を重複と判定せず通す。
// 着手前は ExistsByName が自分の行に当たり 409 user_name_duplicate になっていた。
func TestRename_SameNameIsAccepted(t *testing.T) {
	_, svc := newSvc(t)
	ctx := context.Background()
	created, err := svc.Create(ctx, "同じまま")
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	got, err := svc.Rename(ctx, created.ID, "同じまま")
	if err != nil {
		t.Fatalf("rename to the same name: err = %v, want nil", err)
	}
	if got.Name != "同じまま" {
		t.Errorf("name = %q, want 同じまま", got.Name)
	}
	// 前後の空白を落とした結果が今と同じ名前のときも通す。
	if _, err := svc.Rename(ctx, created.ID, "  同じまま  "); err != nil {
		t.Errorf("rename with surrounding spaces: err = %v, want nil", err)
	}
}

// ★M57-01 F-08: 他の利用者の名前への改名は今までどおり重複(409)。
func TestRename_OtherUsersNameIsDuplicate(t *testing.T) {
	_, svc := newSvc(t)
	ctx := context.Background()
	if _, err := svc.Create(ctx, "先客"); err != nil {
		t.Fatalf("create: %v", err)
	}
	me, err := svc.Create(ctx, "わたし")
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	if _, err := svc.Rename(ctx, me.ID, "先客"); !errors.Is(err, usersvc.ErrNameDuplicate) {
		t.Errorf("err = %v, want ErrNameDuplicate", err)
	}
}

// ★M57-01 F-08: 名前の制御文字(U+0000〜U+001F ・U+007F)は作成 ・改名とも ERROR。
// 着手前は NUL 文字だけの名前を作成できた(TrimSpace は NUL を落とさない)。
func TestName_RejectsControlCharacters(t *testing.T) {
	_, svc := newSvc(t)
	ctx := context.Background()
	me, err := svc.Create(ctx, "ふつう")
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	for _, name := range []string{"\u0000", "a\u0000b", "tab\there", "改\u001f行", "del\u007f"} {
		if _, err := svc.Create(ctx, name); !errors.Is(err, usersvc.ErrNameInvalidChar) {
			t.Errorf("Create(%q): err = %v, want ErrNameInvalidChar", name, err)
		}
		if _, err := svc.Rename(ctx, me.ID, name); !errors.Is(err, usersvc.ErrNameInvalidChar) {
			t.Errorf("Rename(%q): err = %v, want ErrNameInvalidChar", name, err)
		}
	}
}
