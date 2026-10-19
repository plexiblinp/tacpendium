package punishfinder

import (
	"context"
	"errors"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/repository/punish"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// M43-10 §1.2-2: 新しい採用は、どちらかのタブのパニッシュカウンター版のコンボだけに許す。
// それ以外は VAL-C17 で拒否し、repo.AddPunish を呼ばない(何も書かない)。
func TestM4310_AddPunish_OnlyPunishCounterVersions(t *testing.T) {
	cases := []struct {
		name    string
		hitType *string
		wantOK  bool
	}{
		{"punish_counter(ガードのタブ)", sptr(model.HitTypePunishCounter), true},
		{"just_parry_punish_counter(ジャストパリィのタブ)", sptr(model.HitTypeJustParryPunishCounter), true},
		{"normal", sptr(model.HitTypeNormal), false},
		{"counter", sptr(model.HitTypeCounter), false},
		// ★M43-12 で反転: インパクト始動の 2 値はそれぞれガード ・ジャストパリィのタブの区分である。
		{"drive_impact_punish_counter(ガードのタブ・M43-12)", sptr(model.HitTypeDriveImpactPunishCounter), true},
		{"drive_impact_just_parry_punish_counter(ジャストパリィのタブ・M43-12)", sptr(model.HitTypeDriveImpactJustParryPunishCounter), true},
		{"drive_impact_wall_splat_hit(PC 版ではない)", sptr(model.HitTypeDriveImpactWallSplatHit), false},
		{"未設定(NULL)", nil, false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			svc, repo := baseSvc(nil, punish.MovementTotals{})
			repo.hitTypes = map[int64]*string{500: tc.hitType}

			err := svc.AddPunish(context.Background(), 500, 10, nil)

			if tc.wantOK {
				if err != nil {
					t.Fatalf("PC 版の採用が拒否された: %v", err)
				}
				if len(repo.addPunished) != 1 || repo.addPunished[0] != 500 {
					t.Fatalf("repo.AddPunish に渡った combo = %v, want [500]", repo.addPunished)
				}
				return
			}
			var rejected *AdoptRejectedError
			if !errors.As(err, &rejected) {
				t.Fatalf("err = %v, want *AdoptRejectedError", err)
			}
			if len(rejected.Result.Issues) != 1 {
				t.Fatalf("issues = %+v, want 1 件", rejected.Result.Issues)
			}
			issue := rejected.Result.Issues[0]
			if issue.Code != validation.CodeC17PunishAdoptRequiresPC || issue.Field != "hitType" || issue.Severity != validation.SeverityError {
				t.Fatalf("issue = %+v, want VAL-C17 / hitType / error", issue)
			}
			if len(repo.addPunished) != 0 {
				t.Fatalf("拒否したのに repo.AddPunish が呼ばれた: %v", repo.addPunished)
			}
		})
	}
}

// 無いコンボ(論理削除済みを含む)は ErrComboNotFound(handler で 404)。何も書かない。
func TestM4310_AddPunish_ComboNotFound(t *testing.T) {
	svc, repo := baseSvc(nil, punish.MovementTotals{})
	repo.hitTypes = map[int64]*string{}

	err := svc.AddPunish(context.Background(), 999, 10, nil)
	if !errors.Is(err, ErrComboNotFound) {
		t.Fatalf("err = %v, want ErrComboNotFound", err)
	}
	if len(repo.addPunished) != 0 {
		t.Fatalf("不在なのに repo.AddPunish が呼ばれた: %v", repo.addPunished)
	}
}
