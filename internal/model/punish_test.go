package model

import (
	"slices"
	"testing"
)

// M43-12: タブ ⇄ hit_type の対応(punishTabs)を固定する。
// ★タブ × インパクト始動か の 4 通りと、タブの区分(2 値ずつ)・採用できる値(4 値)。

func TestPunishHitTypeForGuardType_TabTimesDriveImpact(t *testing.T) {
	for _, tc := range []struct {
		guard string
		di    bool
		want  string
	}{
		{PunishGuardTypeBlock, false, HitTypePunishCounter},
		{PunishGuardTypeBlock, true, HitTypeDriveImpactPunishCounter},
		{PunishGuardTypeJustParry, false, HitTypeJustParryPunishCounter},
		{PunishGuardTypeJustParry, true, HitTypeDriveImpactJustParryPunishCounter},
	} {
		got, ok := PunishHitTypeForGuardType(tc.guard, tc.di)
		if !ok || got != tc.want {
			t.Errorf("(%s, di=%v) = (%q, %v), want %q", tc.guard, tc.di, got, ok, tc.want)
		}
	}
	if _, ok := PunishHitTypeForGuardType("unknown", false); ok {
		t.Error("未知のガード種別で ok=true")
	}
}

func TestPunishHitTypesForGuardType_TwoValuesPerTab(t *testing.T) {
	if got := PunishHitTypesForGuardType(PunishGuardTypeBlock); !slices.Equal(got, []string{HitTypePunishCounter, HitTypeDriveImpactPunishCounter}) {
		t.Errorf("block = %v", got)
	}
	if got := PunishHitTypesForGuardType(PunishGuardTypeJustParry); !slices.Equal(got, []string{HitTypeJustParryPunishCounter, HitTypeDriveImpactJustParryPunishCounter}) {
		t.Errorf("just_parry = %v", got)
	}
	if got := PunishHitTypesForGuardType("unknown"); got != nil {
		t.Errorf("unknown = %v, want nil", got)
	}
}

func TestAdoptablePunishHitTypes_FourValues(t *testing.T) {
	got := AdoptablePunishHitTypes()
	want := []string{HitTypePunishCounter, HitTypeDriveImpactPunishCounter, HitTypeJustParryPunishCounter, HitTypeDriveImpactJustParryPunishCounter}
	if !slices.Equal(got, want) {
		t.Errorf("AdoptablePunishHitTypes = %v, want %v", got, want)
	}
	for _, h := range []string{HitTypeNormal, HitTypeCounter, HitTypeDriveImpactWallSplatHit, HitTypeDriveImpactWallSplatBlock, HitTypeStun} {
		if IsAdoptablePunishHitType(&h) {
			t.Errorf("%s は採用できないはず", h)
		}
	}
	if IsAdoptablePunishHitType(nil) {
		t.Error("nil は採用できないはず")
	}
}
