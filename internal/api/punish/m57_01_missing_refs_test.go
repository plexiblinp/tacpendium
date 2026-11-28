package punish_test

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"testing"

	"github.com/labstack/echo/v5"

	punishhandler "github.com/plexiblinp/tacpendium/internal/api/punish"
	"github.com/plexiblinp/tacpendium/internal/model"
	punishrepo "github.com/plexiblinp/tacpendium/internal/repository/punish"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	punishfinder "github.com/plexiblinp/tacpendium/internal/service/punishfinder"
	punishlist "github.com/plexiblinp/tacpendium/internal/service/punishlist"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// ★M57-01 F-05(監査 2026-11-10 §3): 確定反撃の書き込みに存在しない id を渡すと、
// 着手前は FK 違反で 500 だった。⇒ 400 validation_failed(VAL-C21)にする。
// ★実 DB ・実サービスで回す(fake では FK が起きないため再現しない)。

type emptyLister struct{}

func (emptyLister) List(context.Context, combosvc.ListFilter) ([]*model.Combo, error) {
	return nil, nil
}

func (emptyLister) FindStepsForCombos(context.Context, []int64) (map[int64][]model.ComboStep, error) {
	return map[int64][]model.ComboStep{}, nil
}

func newRealServer(t *testing.T) (*echo.Echo, *sql.DB) {
	t.Helper()
	db := dbtest.Setup(t)
	repo := punishrepo.New(db)
	e := echo.New()
	g := e.Group("/api")
	punishhandler.RegisterRoutes(g, punishhandler.NewHandler(
		punishfinder.New(repo, emptyLister{}, func() int64 { return 1 }),
		punishlist.New(repo, func() int64 { return 1 }),
	))
	return e, db
}

const missingID = 987654321

func firstMoveOf(t *testing.T, db *sql.DB, characterID int64) int64 {
	t.Helper()
	var id int64
	if err := db.QueryRow(`SELECT id FROM moves WHERE character_id = ? ORDER BY id LIMIT 1`, characterID).Scan(&id); err != nil {
		t.Fatal(err)
	}
	return id
}

func otherCharacterMove(t *testing.T, db *sql.DB) int64 {
	t.Helper()
	var id int64
	if err := db.QueryRow(`SELECT id FROM moves WHERE character_id <> 1 ORDER BY id LIMIT 1`).Scan(&id); err != nil {
		t.Fatal(err)
	}
	return id
}

func assertRefMissing(t *testing.T, status int, body []byte, wantField string) {
	t.Helper()
	if status != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400; body=%s", status, body)
	}
	var b struct {
		Error struct {
			Code    string `json:"code"`
			Details struct {
				Validations validation.ValidationResult `json:"validations"`
			} `json:"details"`
		} `json:"error"`
	}
	if err := json.Unmarshal(body, &b); err != nil {
		t.Fatalf("decode: %v; body=%s", err, body)
	}
	if b.Error.Code != model.ErrorCodeValidationFailed {
		t.Fatalf("code = %q, want %q", b.Error.Code, model.ErrorCodeValidationFailed)
	}
	is := b.Error.Details.Validations.Issues
	if len(is) != 1 || is[0].Code != validation.CodeReferenceMissing || is[0].Field != wantField {
		t.Fatalf("issues = %+v, want %s on %s", is, validation.CodeReferenceMissing, wantField)
	}
}

func TestM5701_PunishWrites_MissingRefs_Are400(t *testing.T) {
	e, db := newRealServer(t)
	move := firstMoveOf(t, db, 1)
	opp := otherCharacterMove(t, db)

	cases := []struct {
		name, path, body, field string
	}{
		{"starter: self character", "/api/combo-punish-starters",
			fmt.Sprintf(`{"selfCharacterId":%d,"opponentMoveId":%d,"starterMoveId":%d,"verdict":"adopted"}`, missingID, opp, move), "selfCharacterId"},
		{"starter: opponent move", "/api/combo-punish-starters",
			fmt.Sprintf(`{"selfCharacterId":1,"opponentMoveId":%d,"starterMoveId":%d,"verdict":"adopted"}`, missingID, move), "opponentMoveId"},
		{"starter: starter move", "/api/combo-punish-starters",
			fmt.Sprintf(`{"selfCharacterId":1,"opponentMoveId":%d,"starterMoveId":%d,"verdict":"adopted"}`, opp, missingID), "starterMoveId"},
		{"pruning: self character", "/api/combo-punish-prunings",
			fmt.Sprintf(`{"selfCharacterId":%d,"opponentMoveId":%d}`, missingID, opp), "selfCharacterId"},
		{"pruning: opponent move", "/api/combo-punish-prunings",
			fmt.Sprintf(`{"selfCharacterId":1,"opponentMoveId":%d}`, missingID), "opponentMoveId"},
		{"curation: combo", "/api/combo-punish-curations",
			fmt.Sprintf(`{"comboId":%d,"opponentMoveId":%d}`, missingID, opp), "comboId"},
		{"punish: opponent move", "/api/combo-punishes",
			fmt.Sprintf(`{"comboId":1,"opponentMoveId":%d}`, missingID), "opponentMoveId"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			rec := do(e, http.MethodPost, tc.path, tc.body)
			assertRefMissing(t, rec.Code, rec.Body.Bytes(), tc.field)
		})
	}
}

// 対照: 在る id なら今までどおり書ける(検査が全部を弾いていないこと)。
func TestM5701_PunishWrites_ExistingRefs_StillWork(t *testing.T) {
	e, db := newRealServer(t)
	move := firstMoveOf(t, db, 1)
	opp := otherCharacterMove(t, db)
	rec := do(e, http.MethodPost, "/api/combo-punish-prunings", fmt.Sprintf(`{"selfCharacterId":1,"opponentMoveId":%d}`, opp))
	if rec.Code != http.StatusNoContent {
		t.Fatalf("pruning: status = %d, body=%s", rec.Code, rec.Body.String())
	}
	rec = do(e, http.MethodPost, "/api/combo-punish-starters",
		fmt.Sprintf(`{"selfCharacterId":1,"opponentMoveId":%d,"starterMoveId":%d,"verdict":"adopted"}`, opp, move))
	if rec.Code != http.StatusNoContent {
		t.Fatalf("starter: status = %d, body=%s", rec.Code, rec.Body.String())
	}
}
