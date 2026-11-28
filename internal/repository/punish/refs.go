package punish

import (
	"context"
	"fmt"
)

// RefKind は存在を確かめる参照先の表(M57-01 F-05)。
type RefKind string

// 参照先の表。★値は SQL の表名そのもの(許可リスト。外からの文字列を表名に使わない)。
const (
	RefCharacter RefKind = "characters"
	RefMove      RefKind = "moves"
	RefCombo     RefKind = "combos"
)

// Ref は存在を確かめる 1 件の参照(Field は要求の欄の名前＝誤りの issue の field に使う)。
type Ref struct {
	Field string
	Kind  RefKind
	ID    int64
}

// FirstMissingRef は refs を順に見て、表に行の無い最初の参照を返す(全部在れば nil)。
//
// ★M57-01 F-05: 確定反撃の書き込みは、存在しない id を FK 違反(500)で落としていた。
// 書く前に確かめて 400 にするための読み取りである。★combos は論理削除済みの行も「在る」
// とみなす(FK と同じ意味。論理削除済みへの書き込みの扱いは本サブで変えない)。
func (r *repository) FirstMissingRef(ctx context.Context, refs ...Ref) (*Ref, error) {
	for i := range refs {
		ref := refs[i]
		var table string
		switch ref.Kind {
		case RefCharacter, RefMove, RefCombo:
			table = string(ref.Kind)
		default:
			return nil, fmt.Errorf("first missing ref: unknown kind %q", ref.Kind)
		}
		var n int
		if err := r.db.QueryRowContext(ctx, `SELECT COUNT(*) FROM `+table+` WHERE id = ?`, ref.ID).Scan(&n); err != nil {
			return nil, fmt.Errorf("first missing ref (%s): %w", table, err)
		}
		if n == 0 {
			return &ref, nil
		}
	}
	return nil, nil
}

// RefMissingError は、参照の 1 件が存在しないことを表す(M57-01 F-05)。
// ★API(internal/api/punish)が validation.CodeReferenceMissing の issue へ写し、
//
//	400 validation_failed で返す(リポジトリ層は validation を import しない)。
type RefMissingError struct {
	Ref Ref
}

func (e *RefMissingError) Error() string {
	return fmt.Sprintf("punish: %s (%s id=%d) does not exist", e.Ref.Field, e.Ref.Kind, e.Ref.ID)
}

// CheckRefs は find(FirstMissingRef)で refs を確かめ、欠けがあれば *RefMissingError を返す。
func CheckRefs(ctx context.Context, find func(context.Context, ...Ref) (*Ref, error), refs ...Ref) error {
	missing, err := find(ctx, refs...)
	if err != nil {
		return err
	}
	if missing != nil {
		return &RefMissingError{Ref: *missing}
	}
	return nil
}
