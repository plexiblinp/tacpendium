package main

import (
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/migrationpin"
)

// TestRefusePinned は固定済み(適用済み)の stem へは書かずに止まり、未固定の stem は通すことを固定する(M43-07)。
func TestRefusePinned(t *testing.T) {
	pins, err := migrationpin.Load()
	if err != nil {
		t.Fatal(err)
	}
	for _, stem := range []string{
		"000012_data_preset_aliases_derived_priority",
		"000014_data_preset_aliases_tc_aerial_and_kimberly_derivations",
	} {
		err := refusePinned(stem, pins)
		if err == nil || !strings.Contains(err.Error(), "固定済み") || !strings.Contains(err.Error(), "新しい連番") {
			t.Errorf("%s: err = %v, want 固定済みで止まる", stem, err)
		}
	}
	// 対照: 未固定の新しい stem と、凍結 golden の stem は止めない。
	for _, stem := range []string{"000099_data_wip", "000030_seed_moves_ryu"} {
		if err := refusePinned(stem, pins); err != nil {
			t.Errorf("%s: 未固定なのに止まった: %v", stem, err)
		}
	}
}

// TestDiffHint は差分の案内が「固定済み ／ 凍結 golden ／ 未固定」で分かれることを固定する(M43-07)。
func TestDiffHint(t *testing.T) {
	pins, err := migrationpin.Load()
	if err != nil {
		t.Fatal(err)
	}
	for _, c := range []struct {
		stem    string
		want    []string
		notWant string
	}{
		{"000014_data_preset_aliases_tc_aerial_and_kimberly_derivations", []string{"固定済み", "出し直してはならない"}, "出し直してよい"},
		{"000030_seed_moves_ryu", []string{"凍結 golden", "-run TestGolden_"}, "出し直してよい"},
		{"000099_data_wip", []string{"未固定", "出し直してよい", migrationpin.ManifestPath}, "出し直してはならない"},
	} {
		got := diffHint(c.stem, pins)
		for _, w := range c.want {
			if !strings.Contains(got, w) {
				t.Errorf("%s: 案内に %q が無い: %s", c.stem, w, got)
			}
		}
		if strings.Contains(got, c.notWant) {
			t.Errorf("%s: 案内に %q がある: %s", c.stem, c.notWant, got)
		}
	}
}
