//go:build debug

package debug_test

import (
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"

	"github.com/labstack/echo/v4"

	debughandler "github.com/plexiblinp/tacpendium/internal/api/debug"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// M43-10: 「既存の通常版の採用」を入れる口(debug ビルドのみ)。hit_type を見ずに 1 行入れる。
func TestSeedLegacyPunish(t *testing.T) {
	db := dbtest.Setup(t)
	e := echo.New()
	debughandler.RegisterRoutes(e.Group("/api"), debughandler.NewHandler(db, t.TempDir()))

	var self, starter, opp int64
	if err := db.QueryRow(`SELECT id FROM characters WHERE code='ryu'`).Scan(&self); err != nil {
		t.Fatalf("self: %v", err)
	}
	if err := db.QueryRow(`SELECT m.id FROM moves m WHERE m.character_id = ? AND m.code='standing_light_punch'`, self).Scan(&starter); err != nil {
		t.Fatalf("starter: %v", err)
	}
	if err := db.QueryRow(`SELECT m.id FROM moves m WHERE m.character_id = ? AND m.code='hadoken_light'`, self).Scan(&opp); err != nil {
		t.Fatalf("opp: %v", err)
	}
	res, err := db.Exec(`INSERT INTO combos(character_id, starter_move_id, damage, step_count, hit_type) VALUES(?,?,?,?, 'normal')`, self, starter, 1000, 2)
	if err != nil {
		t.Fatalf("insert combo: %v", err)
	}
	comboID, _ := res.LastInsertId()

	post := func(body string) int {
		rec := httptest.NewRecorder()
		req := httptest.NewRequest(http.MethodPost, "/api/debug/combo-punishes/legacy", strings.NewReader(body))
		req.Header.Set(echo.HeaderContentType, echo.MIMEApplicationJSON)
		e.ServeHTTP(rec, req)
		return rec.Code
	}
	body := `{"comboId":` + strconv.FormatInt(comboID, 10) + `,"opponentMoveId":` + strconv.FormatInt(opp, 10) + `}`
	if got := post(body); got != http.StatusNoContent {
		t.Fatalf("seed: status = %d, want 204", got)
	}
	var n int
	if err := db.QueryRow(`SELECT COUNT(*) FROM combo_punishes WHERE combo_id = ? AND opponent_move_id = ?`, comboID, opp).Scan(&n); err != nil || n != 1 {
		t.Fatalf("通常版の採用が入っていない: n=%d err=%v", n, err)
	}
	if got := post(`{"comboId":0,"opponentMoveId":1}`); got != http.StatusBadRequest {
		t.Errorf("invalid id: status = %d, want 400", got)
	}
}
