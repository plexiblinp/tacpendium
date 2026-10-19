package combo_test

import (
	"context"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
)

// M45-03 §4.2: 識別キーを変える編集(PUT=UpdateWithKeyChange)でも、確定反撃から作った
// コンボの出所(materialized_from_combo_id)が新行へ引き継がれること。
//
// ★M45-03 以前は新行を要求の body だけから組み立てており、出所が NULL に落ちていた
// (followup materialize-origin-lost-on-put)。
func TestUpdateWithKeyChange_CarriesMaterializedOrigin(t *testing.T) {
	db, svc := newSvc(t)
	base := createBase(t, db, svc, baseComboInput(t, db))

	res, _, err := svc.Materialize(context.Background(), combosvc.MaterializeInput{
		UserID:         1,
		BaseComboID:    base.ID,
		OpponentMoveID: oppMoveID(t, db),
	})
	if err != nil {
		t.Fatalf("materialize: %v", err)
	}
	gen := getCombo(t, svc, res.ComboID)
	if gen.MaterializedFromComboID == nil || *gen.MaterializedFromComboID != base.ID {
		t.Fatalf("前提: 生成物の出所 = %v, want %d", gen.MaterializedFromComboID, base.ID)
	}

	// 生成物のキー(position)を変える編集。
	in := baseComboInput(t, db)
	in.HitType = ptr(model.HitTypePunishCounter)
	in.Position = ptr("corner_self")
	updated, result, err := svc.UpdateWithKeyChange(context.Background(), gen.ID, gen.Version, in)
	if err != nil {
		t.Fatalf("update with key change: %v", err)
	}
	if result.HasError() {
		t.Fatalf("unexpected validation: %+v", result.Issues)
	}
	if updated.ID == gen.ID {
		t.Fatalf("前提: PUT は新しい id で採番し直す (got same id %d)", updated.ID)
	}

	got := getCombo(t, svc, updated.ID)
	if got.MaterializedFromComboID == nil || *got.MaterializedFromComboID != base.ID {
		t.Errorf("新行の出所 = %v, want %d (キーを変えても出所は残る)", got.MaterializedFromComboID, base.ID)
	}
}

// 無い側: 通常のコンボ(出所 NULL)はキーを変えても NULL のまま(勝手に出所を作らない)。
func TestUpdateWithKeyChange_NormalComboOriginStaysNil(t *testing.T) {
	db, svc := newSvc(t)
	base := createBase(t, db, svc, baseComboInput(t, db))
	if base.MaterializedFromComboID != nil {
		t.Fatalf("前提: 通常のコンボの出所は NULL (got %v)", *base.MaterializedFromComboID)
	}

	in := baseComboInput(t, db)
	in.Position = ptr("corner_self")
	updated, result, err := svc.UpdateWithKeyChange(context.Background(), base.ID, base.Version, in)
	if err != nil {
		t.Fatalf("update with key change: %v", err)
	}
	if result.HasError() {
		t.Fatalf("unexpected validation: %+v", result.Issues)
	}
	got := getCombo(t, svc, updated.ID)
	if got.MaterializedFromComboID != nil {
		t.Errorf("新行の出所 = %d, want nil", *got.MaterializedFromComboID)
	}
}
