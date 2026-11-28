package csvcore

import (
	"fmt"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
)

// M57-02(監査 F-06): CSV の取込のプレビューにも入力の上限(VAL-C22〜C25 ・S10 ・S11)を当てる。
// ★確定側(サービス層)の鏡である。上限を超える行はその行だけ ERROR で取り込まない(VAL-I05 と同じ扱い)。
// ★新規ファイル(教訓 E-225)。

func ja(n int) string { return strings.Repeat("あ", n) }

func TestM5702_ComboRowLimits(t *testing.T) {
	cases := []struct {
		name   string
		col    string
		code   string
		mutate func(c *Combo, d int)
	}{
		{"memo", ColMemo, "VAL-C22", func(c *Combo, d int) { c.Memo = ja(model.MaxComboMemoLength + d) }},
		{"link", ColLink, "VAL-C24", func(c *Combo, d int) { c.Link = ja(model.MaxComboMediaLength + d) }},
		{"video_path", ColVideoPath, "VAL-C24", func(c *Combo, d int) { c.VideoPath = ja(model.MaxComboMediaLength + d) }},
		{"image_path", ColImagePath, "VAL-C24", func(c *Combo, d int) { c.ImagePath = ja(model.MaxComboMediaLength + d) }},
		{"steps", ColRecipe, "VAL-C23", func(c *Combo, d int) {
			c.Steps = make([]Step, model.MaxComboStepCount+d)
			for i := range c.Steps {
				c.Steps[i] = Step{MoveCode: "5lp"}
			}
		}},
		{"notes", ColRecipe, "VAL-C25", func(c *Combo, d int) {
			c.Steps[0].Modifiers.Notes = ja(model.MaxStepNotesLength + d)
		}},
	}
	for _, draft := range []bool{false, true} {
		for _, tc := range cases {
			for _, d := range []int{0, 1} {
				t.Run(fmt.Sprintf("draft=%v/%s/+%d", draft, tc.name, d), func(t *testing.T) {
					c := publishedMinimal()
					if draft {
						c = draftMinimal(Combo{CharacterCode: "ryu"})
					}
					tc.mutate(&c, d)
					csvText, err := ExportCSV([]Combo{c})
					if err != nil {
						t.Fatalf("ExportCSV: %v", err)
					}
					res, err := ParseAndValidate(csvText, Options{})
					if err != nil {
						t.Fatalf("ParseAndValidate: %v", err)
					}
					got := issuesOf(res.RowResults[0], tc.col, tc.code)
					if d == 0 {
						if len(got) != 0 || res.Summary.Error != 0 {
							t.Fatalf("上限ちょうどでエラー: summary=%+v issues=%+v", res.Summary, res.RowResults[0].Issues)
						}
						return
					}
					if len(got) != 1 || got[0].Severity != SeverityError {
						t.Fatalf("%s の ERROR が 1 件出ていない: %+v", tc.code, res.RowResults[0].Issues)
					}
					if res.Summary.Error != 1 {
						t.Errorf("上限を超えた行が取り込み対象に残っている: summary=%+v", res.Summary)
					}
				})
			}
		}
	}
}

// 書き出しの無害化(先頭が式の文字のときに付く ')は数えない。⇒ 上限ちょうどのメモが往復で 1 字増えて落ちない。
func TestM5702_MemoLimit_CountsAfterDesanitize(t *testing.T) {
	c := publishedMinimal()
	c.Memo = "=" + ja(model.MaxComboMemoLength-1)
	csvText, err := ExportCSV([]Combo{c})
	if err != nil {
		t.Fatalf("ExportCSV: %v", err)
	}
	if !strings.Contains(csvText, "'=") {
		t.Fatalf("前提が崩れた: 書き出しに ' が付いていない")
	}
	res, err := ParseAndValidate(csvText, Options{})
	if err != nil {
		t.Fatalf("ParseAndValidate: %v", err)
	}
	if got := issuesOf(res.RowResults[0], ColMemo, "VAL-C22"); len(got) != 0 {
		t.Errorf("無害化の ' を数えている: %+v", got)
	}
}

func TestM5702_SetupRowLimits(t *testing.T) {
	cases := []struct {
		name   string
		col    string
		code   string
		mutate func(s *Setup, d int)
	}{
		{"name", ColSetupName, "VAL-S11", func(s *Setup, d int) { s.Name = ja(model.MaxSetupTextLength + d) }},
		{"description", ColSetupDescription, "VAL-S11", func(s *Setup, d int) { s.Description = ja(model.MaxSetupTextLength + d) }},
		{"steps", ColSetupRecipe, "VAL-S10", func(s *Setup, d int) {
			s.Steps = make([]Step, model.MaxSetupStepCount+d)
			for i := range s.Steps {
				s.Steps[i] = Step{MoveCode: "5lp"}
			}
		}},
		{"notes", ColSetupRecipe, "VAL-S11", func(s *Setup, d int) {
			s.Steps[0].Modifiers.Notes = ja(model.MaxStepNotesLength + d)
		}},
	}
	for _, tc := range cases {
		for _, d := range []int{0, 1} {
			t.Run(fmt.Sprintf("%s/+%d", tc.name, d), func(t *testing.T) {
				s := Setup{ParentComboLocalID: "1", Name: "起き攻め", Steps: []Step{{MoveCode: "5lp"}}}
				tc.mutate(&s, d)
				csvText, err := ExportSetupsCSV([]Setup{s})
				if err != nil {
					t.Fatalf("ExportSetupsCSV: %v", err)
				}
				res, err := ParseSetupsCSV(csvText, Options{})
				if err != nil {
					t.Fatalf("ParseSetupsCSV: %v", err)
				}
				var got []Issue
				for _, is := range res.RowResults[0].Issues {
					if is.Column == tc.col && is.Code == tc.code {
						got = append(got, is)
					}
				}
				if d == 0 {
					if len(got) != 0 || res.Summary.Error != 0 {
						t.Fatalf("上限ちょうどでエラー: summary=%+v issues=%+v", res.Summary, res.RowResults[0].Issues)
					}
					return
				}
				if len(got) != 1 || got[0].Severity != SeverityError || res.Summary.Error != 1 {
					t.Fatalf("%s の ERROR が出ていない: summary=%+v issues=%+v", tc.code, res.Summary, res.RowResults[0].Issues)
				}
			})
		}
	}
}
