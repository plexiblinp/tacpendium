package punishlist

import (
	"context"
	"slices"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/repository/punish"
)

// ★M43-12: タブの区分は 2 値ずつ(ガード＝punish_counter ・drive_impact_punish_counter ／
// ジャストパリィ＝just_parry_punish_counter ・drive_impact_just_parry_punish_counter)。
// 4 値はそれぞれのタブへ出て、区分を判定できない反撃には出ない。
// ⇒ 既存の drive_impact_punish_counter の採用は、第 3 セクションからガードのタブへ移る(意図した変化)。
func TestM4312_List_FourPunishHitTypesGoToTheirTabs(t *testing.T) {
	repo := &fakeRepo{entries: []punish.PunishEntry{
		entry(1, 10, sp(model.HitTypePunishCounter)),
		entry(2, 10, sp(model.HitTypeDriveImpactPunishCounter)),
		entry(3, 10, sp(model.HitTypeJustParryPunishCounter)),
		entry(4, 10, sp(model.HitTypeDriveImpactJustParryPunishCounter)),
		entry(5, 10, sp(model.HitTypeNormal)),
	}}
	svc := New(repo, func() int64 { return 1 })
	ctx := context.Background()

	for _, tc := range []struct {
		guard string
		want  []int64
	}{
		{model.PunishGuardTypeBlock, []int64{1, 2}},
		{model.PunishGuardTypeJustParry, []int64{3, 4}},
	} {
		got, err := svc.List(ctx, ListParams{SelfCharacterID: 1, GuardType: tc.guard})
		if err != nil {
			t.Fatal(err)
		}
		ids := comboIDs(got.Nodes)
		slices.Sort(ids)
		if !slices.Equal(ids, tc.want) {
			t.Errorf("guard=%s: タブの combo = %v, want %v", tc.guard, ids, tc.want)
		}
		if un := comboIDs(got.UnclassifiedNodes); !slices.Equal(un, []int64{5}) {
			t.Errorf("guard=%s: unclassified = %v, want [5](normal だけ)", tc.guard, un)
		}
	}
}
