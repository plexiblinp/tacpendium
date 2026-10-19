package csvcore

import (
	"strings"
	"testing"
)

// TestStarterStepIndex は starter_move_code がレシピのどのステップを指すかの規則を見る(M43-14)。
// ★レシピに無い値 ・空(旧 CSV)は 0(＝1 手目。従来の規則)へ戻す。
func TestStarterStepIndex(t *testing.T) {
	steps := []Step{{MoveCode: "dash_forward"}, {MoveCode: "5lp"}, {MoveCode: "5lp"}}
	cases := []struct {
		name  string
		code  string
		steps []Step
		want  int
	}{
		{"movement lead", "5lp", steps, 1},
		{"first match wins", "5lp", steps, 1},
		{"recipe head", "dash_forward", steps, 0},
		{"empty (old CSV)", "", steps, 0},
		{"not in recipe", "2mk", steps, 0},
		{"no recipe", "5lp", nil, -1},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			c := Combo{StarterMoveCode: tc.code, Steps: tc.steps}
			if got := c.StarterStepIndex(); got != tc.want {
				t.Errorf("StarterStepIndex() = %d, want %d", got, tc.want)
			}
		})
	}
}

// TestStarterMoveCodeRoundTrip は列の書き出し → 読み込みで値が保たれ、
// 列の無い旧 CSV でも取込が成立する(空)ことを見る(M43-14)。
func TestStarterMoveCodeRoundTrip(t *testing.T) {
	in := []Combo{{
		LocalID: "c1", CharacterCode: "ryu", IsDraft: true,
		Steps:           []Step{{MoveCode: "dash_forward"}, {MoveCode: "5lp"}},
		StarterMoveCode: "5lp",
	}}
	csv, err := ExportCSV(in)
	if err != nil {
		t.Fatalf("export: %v", err)
	}
	res, err := ParseAndValidate(csv, Options{})
	if err != nil || len(res.RowResults) != 1 || res.RowResults[0].Combo == nil {
		t.Fatalf("parse: err=%v res=%+v", err, res)
	}
	if got := res.RowResults[0].Combo.StarterMoveCode; got != "5lp" {
		t.Errorf("round trip starter_move_code = %q, want 5lp", got)
	}

	// 旧 CSV: 列を落としても取込は成立し、値は空(＝1 手目の規則)。
	lines := strings.SplitN(csv, "\n", 2)
	header := strings.TrimSuffix(lines[0], ","+ColStarterMoveCode)
	body := lines[1]
	body = body[:strings.LastIndex(strings.TrimRight(body, "\n"), ",")] + "\n"
	old, err := ParseAndValidate(header+"\n"+body, Options{})
	if err != nil || len(old.RowResults) != 1 || old.RowResults[0].Combo == nil {
		t.Fatalf("parse old: err=%v res=%+v", err, old)
	}
	if got := old.RowResults[0].Combo.StarterMoveCode; got != "" {
		t.Errorf("old CSV starter_move_code = %q, want empty", got)
	}
	if got := old.RowResults[0].Combo.StarterStepIndex(); got != 0 {
		t.Errorf("old CSV StarterStepIndex() = %d, want 0", got)
	}
}
