package combo_test

import (
	"context"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
)

// M43-17: 12/17 の調整を入れた実データ(000019 ・000020 まで適用した DB)で FR702 が効くこと。
// ★印(moves.last_changed_game_version)は 000019 が、games.current_data_version は 000020 が入れる。
//
// ★M28-02a の判定行列はマーカーをテスト内で立てていた。ここでは migration 000019 が
// 立てた印をそのまま使う(setMarker を呼ばない)。⇒ ryu 立ち強P に印が無ければ、
// または立ち弱P ・弱波動拳に印が付いていれば赤になる。
// ★見ているのはこの 3 技だけである。印の付いた行の集合の全体は seedgen の
// TestM4317_CSVHoldsNewValuesAndMarks(CSV)と migration の TestRun_M4317_SF61217Balance(DB)が見る。
// ★基準 2026.08.03.01 は 12/17 より前に登録したコンボを模す。
func TestM4317_AffectedByGameUpdate_RealMarks(t *testing.T) {
	db, svc := newSvc(t)
	ctx := context.Background()

	if got := currentDataVersion(t, db); got != "2026.12.17.01" {
		t.Fatalf("games.current_data_version = %q, want 2026.12.17.01", got)
	}

	// 影響あり: 印の付いた ryu の立ち強P を含む。
	marked := lookupMoveID(t, db, 1, "standing_heavy_punch")
	inAffected := validRyuInput(t, db)
	inAffected.StarterMoveID = &marked
	inAffected.Steps = []model.ComboStep{
		{StepOrder: 1, MoveID: &marked},
		{StepOrder: 2, MoveID: inAffected.Steps[1].MoveID},
	}
	affected, res, err := svc.Create(ctx, inAffected)
	if err != nil || affected == nil {
		t.Fatalf("create affected: err=%v issues=%v", err, res.Issues)
	}

	// 影響なし: 立ち弱P → 波動拳(弱) は 12/17 で変わっていない。
	unaffected, res, err := svc.Create(ctx, validRyuInput(t, db))
	if err != nil || unaffected == nil {
		t.Fatalf("create unaffected: err=%v issues=%v", err, res.Issues)
	}

	setBaseline(t, db, affected.ID, "2026.08.03.01")
	setBaseline(t, db, unaffected.ID, "2026.08.03.01")

	if !affectedOf(t, db, affected.ID) {
		t.Errorf("立ち強P を含むコンボ(基準 2026.08.03.01)が影響ありに出ない——000019 の印が効いていない")
	}
	if affectedOf(t, db, unaffected.ID) {
		t.Errorf("変わっていない技だけのコンボ(基準 2026.08.03.01)が影響ありに出た——印が余計な技へ立っている")
	}

	// 12/17 以降に登録したコンボ(基準 = 現行版)は、印の付いた技を含んでも影響なし。
	setBaseline(t, db, affected.ID, "2026.12.17.01")
	if affectedOf(t, db, affected.ID) {
		t.Errorf("基準 2026.12.17.01 のコンボが影響ありに出た(同値は新しくない)")
	}
}
