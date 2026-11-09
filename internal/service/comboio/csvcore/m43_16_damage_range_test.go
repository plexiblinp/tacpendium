package csvcore

import (
	"fmt"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
)

// M43-16: CSV の damage 列に 0〜99999 の値域(VAL-C19・ERROR)を入れた。
//
// ★着手前は型だけを見ており(range=nil)、負の値も 100000 も通っていた。
// ★範囲外の行は、ほかの値域の列(VAL-C04 / C13)と同じ形で報告し、取り込まない(Summary.Error)。
// ★本登録 ・仮登録の両方の行に当てる(サービス層と同じ＝Plan §9.4-1 (a))。
// ★新規ファイル(教訓 E-225)。
func TestM4316_DamageRange(t *testing.T) {
	cases := []struct {
		value   int
		wantErr bool
	}{
		{-1, true},
		{model.MinComboDamage, false},
		{model.MaxComboDamage, false},
		{model.MaxComboDamage + 1, true},
	}
	for _, draft := range []bool{false, true} {
		for _, tc := range cases {
			t.Run(fmt.Sprintf("draft=%v/damage=%d", draft, tc.value), func(t *testing.T) {
				c := publishedMinimal()
				if draft {
					c = draftMinimal(Combo{CharacterCode: "ryu"})
				}
				c.Damage = ip(tc.value)
				csvText, err := ExportCSV([]Combo{c})
				if err != nil {
					t.Fatalf("ExportCSV: %v", err)
				}
				res, err := ParseAndValidate(csvText, Options{})
				if err != nil {
					t.Fatalf("ParseAndValidate: %v", err)
				}
				got := issuesOf(res.RowResults[0], ColDamage, "VAL-C19")
				if tc.wantErr {
					if len(got) != 1 || got[0].Severity != SeverityError {
						t.Fatalf("VAL-C19 の ERROR が 1 件出ていない: %+v", res.RowResults[0].Issues)
					}
					want := fmt.Sprintf("value %d out of range [0, 99999]", tc.value)
					if got[0].Message != want {
						t.Errorf("message = %q, want %q(VAL-C04 / C13 と同じ形)", got[0].Message, want)
					}
					if res.Summary.Error != 1 {
						t.Errorf("範囲外の行が取り込み対象に残っている: summary=%+v", res.Summary)
					}
					return
				}
				if len(got) != 0 || res.Summary.Error != 0 {
					t.Errorf("範囲内なのにエラー: summary=%+v issues=%+v", res.Summary, res.RowResults[0].Issues)
				}
				if d := res.Combos[0].Damage; d == nil || *d != tc.value {
					t.Errorf("往復した damage = %v, want %d", d, tc.value)
				}
			})
		}
	}
}

// 空のセルは値域を見ない(本登録の必須は VAL-C15 の持ち場)。
func TestM4316_DamageEmpty_IsNotC19(t *testing.T) {
	c := draftMinimal(Combo{CharacterCode: "ryu"})
	csvText, err := ExportCSV([]Combo{c})
	if err != nil {
		t.Fatalf("ExportCSV: %v", err)
	}
	res, err := ParseAndValidate(csvText, Options{})
	if err != nil {
		t.Fatalf("ParseAndValidate: %v", err)
	}
	if got := issuesOf(res.RowResults[0], ColDamage, "VAL-C19"); len(got) != 0 {
		t.Errorf("空に VAL-C19 が出た: %+v", got)
	}
}

// 範囲の値はサービス層と同じ定数(model.MinComboDamage / MaxComboDamage)を使っている。
func TestM4316_DamageRangeUsesModelConstants(t *testing.T) {
	if DamageRange.Min != model.MinComboDamage || DamageRange.Max != model.MaxComboDamage {
		t.Errorf("DamageRange = %+v, want [%d, %d]", DamageRange, model.MinComboDamage, model.MaxComboDamage)
	}
}
