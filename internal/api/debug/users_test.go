//go:build debug

package debug_test

import (
	"net/http"
	"net/http/httptest"
	"strconv"
	"testing"

	"github.com/labstack/echo/v4"

	debughandler "github.com/plexiblinp/tacpendium/internal/api/debug"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// M48-05: E2E の後始末用の利用者の削除(debug ビルドのみ)。
func TestDeleteUser(t *testing.T) {
	db := dbtest.Setup(t)
	e := echo.New()
	debughandler.RegisterRoutes(e.Group("/api"), debughandler.NewHandler(db, t.TempDir()))
	res, err := db.Exec(`INSERT INTO users (name) VALUES ('e2e-user')`)
	if err != nil {
		t.Fatalf("insert: %v", err)
	}
	id, err := res.LastInsertId()
	if err != nil {
		t.Fatalf("id: %v", err)
	}

	del := func(path string) int {
		rec := httptest.NewRecorder()
		e.ServeHTTP(rec, httptest.NewRequest(http.MethodDelete, path, nil))
		return rec.Code
	}
	if got := del("/api/debug/users/" + strconv.FormatInt(id, 10)); got != http.StatusNoContent {
		t.Fatalf("delete: status = %d, want 204", got)
	}
	if got := del("/api/debug/users/" + strconv.FormatInt(id, 10)); got != http.StatusNotFound {
		t.Errorf("delete again: status = %d, want 404", got)
	}
	// ★既定の利用者(id=1)は消させない。
	if got := del("/api/debug/users/1"); got != http.StatusBadRequest {
		t.Errorf("delete default user: status = %d, want 400", got)
	}
	var n int
	if err := db.QueryRow(`SELECT COUNT(*) FROM users WHERE id = 1`).Scan(&n); err != nil || n != 1 {
		t.Errorf("既定の利用者が消えた: n=%d err=%v", n, err)
	}
}
