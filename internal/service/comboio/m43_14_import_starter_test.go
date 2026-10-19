package comboio_test

import (
	"context"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	comboio "github.com/plexiblinp/tacpendium/internal/service/comboio"
)

// ★M43-14: CSV の取込で、書き出したときの始動技を保つ(starter_move_code 列)。
//
//	[移動, 始動技] のコンボ(CHANGE-274)は始動技が 1 手目ではない。旧来の取込は
//	1 手目から決め直したため、往復で始動技が移動(dash_forward 等)へ化け、
//	確定反撃サーチのツリーから消えた。

// ★始動技は攻撃技を名指しする。harness の moveIDs[0] は dash_forward そのものであり
//
//	(技の一覧の先頭が移動)、[移動, 始動技] の形を作れない ⇒ 主張が空振りする。
const (
	starterCode = "standing_light_punch"
	otherCode   = "crouching_medium_kick" // レシピに無い技(壊れた CSV の値)
)

// ryuMoveID は ryu の技 code から id を引く(無ければテストを落とす)。
func ryuMoveID(t *testing.T, h *harness, code string) int64 {
	t.Helper()
	moves, err := h.moveRepo.ListByCharacter(context.Background(), h.ryuID)
	if err != nil {
		t.Fatalf("list moves: %v", err)
	}
	for _, m := range moves {
		if m.Code == code {
			return m.ID
		}
	}
	t.Fatalf("ryu has no move %q", code)
	return 0
}

// ryuStarters は ryu の生きているコンボの starter_move_id を、id の昇順で返す(NULL は 0)。
// ★DB を直に読む(一覧の API は絞り込み ・件数の既定値に左右され、0 件でも黙って通るため)。
func ryuStarters(t *testing.T, h *harness) []int64 {
	t.Helper()
	rows, err := h.db.QueryContext(context.Background(),
		`SELECT COALESCE(starter_move_id, 0) FROM combos
		  WHERE character_id = ? AND deleted_at IS NULL ORDER BY id`, h.ryuID)
	if err != nil {
		t.Fatalf("query combos: %v", err)
	}
	defer rows.Close()
	var out []int64
	for rows.Next() {
		var id int64
		if err := rows.Scan(&id); err != nil {
			t.Fatalf("scan: %v", err)
		}
		out = append(out, id)
	}
	if err := rows.Err(); err != nil {
		t.Fatalf("rows: %v", err)
	}
	return out
}

// buildStarterCSV は [head, second] のレシピの仮登録コンボ 1 行を、starter_move_code 列つきで組む。
// starterCode が nil なら列そのものを持たない(旧 CSV)。
func buildStarterCSV(head, second string, starterCode *string) string {
	header := comboCSVHeader()
	recipe := `"[{""move_code"":""` + head + `"",""modifiers"":{}},{""move_code"":""` + second + `"",""modifiers"":{}}]"`
	cells := []string{
		"s1", "ryu", "true", "", "", "", "",
		"", "", "", "", "",
		"", "", "", "", "", "",
		"", "",
		"", "", "", recipe,
	}
	if starterCode != nil {
		header += ",starter_move_code"
		cells = append(cells, *starterCode)
	}
	return header + "\n" + strings.Join(cells, ",") + "\n"
}

func commitOne(t *testing.T, h *harness, csv string) comboio.PreviewResult {
	t.Helper()
	ctx := context.Background()
	prev, err := h.io.ParsePreview(ctx, csv, "")
	if err != nil {
		t.Fatalf("preview: %v", err)
	}
	if len(prev.Combos) != 1 || !prev.Combos[0].Importable {
		t.Fatalf("expected 1 importable combo, got %+v", prev.Combos)
	}
	res, err := h.io.Commit(ctx, csv, "", []string{prev.Combos[0].LocalID}, comboio.DupSkip, 1)
	if err != nil || res.Summary.Success != 1 {
		t.Fatalf("commit: err=%v summary=%+v rows=%+v", err, res.Summary, res.Rows)
	}
	return *prev
}

// TestImportStarter_MovementLeadRoundTrip は [dash_forward, 始動技] のコンボを
// 書き出して取り込むと、始動技が保たれる(移動へ化けない)ことを見る。
func TestImportStarter_MovementLeadRoundTrip(t *testing.T) {
	h := newHarness(t)
	ctx := context.Background()
	dash := ryuMoveID(t, h, model.MoveCodeDashForward)
	starter := ryuMoveID(t, h, starterCode)

	// 仮登録: 再取込が VAL-C02 で弾かれないようにする(draft は C02 対象外)。
	_, vr, err := h.comboSvc.Create(ctx, combosvc.CreateInput{
		CharacterID:   h.ryuID,
		IsDraft:       true,
		StarterMoveID: &starter,
		Steps: []model.ComboStep{
			{StepOrder: 1, MoveID: &dash},
			{StepOrder: 2, MoveID: &starter},
		},
	})
	if err != nil || vr.HasError() {
		t.Fatalf("create combo: err=%v vr=%+v", err, vr.Errors())
	}

	data, err := h.io.ExportCSV(ctx, comboio.ExportQuery{Range: comboio.RangeAll})
	if err != nil {
		t.Fatalf("export: %v", err)
	}
	comboCSV := unzip(t, data.Data)["combos.csv"]
	lines := strings.Split(strings.TrimSpace(comboCSV), "\n")
	if !strings.HasSuffix(lines[0], ",starter_move_code") {
		t.Fatalf("header should end with starter_move_code: %s", lines[0])
	}
	if !strings.HasSuffix(lines[len(lines)-1], ","+starterCode) {
		t.Fatalf("row should end with the starter code %q: %s", starterCode, lines[len(lines)-1])
	}

	prev := commitOne(t, h, comboCSV)
	if got := prev.Combos[0].StarterMoveCode; got != starterCode {
		t.Errorf("preview starter = %q, want %q (not %q)", got, starterCode, model.MoveCodeDashForward)
	}
	// 元のコンボ ＋ 取り込んだコンボの 2 件。★件数を見ないと 0 件で黙って通る。
	starters := ryuStarters(t, h)
	if len(starters) != 2 {
		t.Fatalf("expected 2 combos (original + imported), got %v", starters)
	}
	for i, got := range starters {
		if got != starter {
			t.Errorf("combo[%d] starter_move_id = %d, want %d (dash_forward = %d)", i, got, starter, dash)
		}
	}
}

// TestImportStarter_OldCSVUsesRecipeHead は starter_move_code 列を持たない旧 CSV が、
// 今までどおりレシピの 1 手目を始動技にすることを見る。
func TestImportStarter_OldCSVUsesRecipeHead(t *testing.T) {
	h := newHarness(t)
	dash := ryuMoveID(t, h, model.MoveCodeDashForward)

	prev := commitOne(t, h, buildStarterCSV(model.MoveCodeDashForward, starterCode, nil))
	if got := prev.Combos[0].StarterMoveCode; got != model.MoveCodeDashForward {
		t.Errorf("preview starter = %q, want recipe head %q", got, model.MoveCodeDashForward)
	}
	if got := ryuStarters(t, h); len(got) != 1 || got[0] != dash {
		t.Errorf("starter_move_id = %v, want [%d] (recipe head)", got, dash)
	}
}

// TestImportStarter_CodeNotInRecipeFallsBack は starter_move_code がレシピに無い技を指す
// (壊れた CSV)とき、その技を始動技にせず 1 手目へ戻すことを見る。空セルも同じ。
func TestImportStarter_CodeNotInRecipeFallsBack(t *testing.T) {
	for name, code := range map[string]string{
		"not_in_recipe": otherCode,
		"empty":         "",
		"unknown_code":  "no_such_move_code",
	} {
		t.Run(name, func(t *testing.T) {
			h := newHarness(t)
			dash := ryuMoveID(t, h, model.MoveCodeDashForward)
			prev := commitOne(t, h, buildStarterCSV(model.MoveCodeDashForward, starterCode, &code))
			if got := prev.Combos[0].StarterMoveCode; got != model.MoveCodeDashForward {
				t.Errorf("preview starter = %q, want recipe head %q", got, model.MoveCodeDashForward)
			}
			if got := ryuStarters(t, h); len(got) != 1 || got[0] != dash {
				t.Errorf("starter_move_id = %v, want [%d] (recipe head)", got, dash)
			}
		})
	}
}

// TestImportStarter_UnresolvedCodeFallsBack は starter_move_code がレシピの中の「解決できない技」
// (VAL-I07 は WARNING で取り込める)を指すとき、プレビューも保存も 1 手目になる(食い違わない)ことを見る。
// ★M43-14 レビュー 中-1。
func TestImportStarter_UnresolvedCodeFallsBack(t *testing.T) {
	h := newHarness(t)
	dash := ryuMoveID(t, h, model.MoveCodeDashForward)
	code := "no_such_move_code"
	prev := commitOne(t, h, buildStarterCSV(model.MoveCodeDashForward, code, &code))
	if got := prev.Combos[0].StarterMoveCode; got != model.MoveCodeDashForward {
		t.Errorf("preview starter = %q, want recipe head %q", got, model.MoveCodeDashForward)
	}
	if got := ryuStarters(t, h); len(got) != 1 || got[0] != dash {
		t.Errorf("starter_move_id = %v, want [%d] (recipe head)", got, dash)
	}
}
