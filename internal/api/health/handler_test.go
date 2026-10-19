package health

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/labstack/echo/v4"
)

// TestDefaultVersionIsNonEmptyDevVersion は版を渡さないビルドの既定値を固定する(M49-01 §9.4-1)。
// ★空だと二重起動の判定(cmd/tacpendium/instance.go)が既存のインスタンスを認識しなくなる。
func TestDefaultVersionIsNonEmptyDevVersion(t *testing.T) {
	if DefaultVersion != "0.0.0-dev" {
		t.Errorf("DefaultVersion = %q, want %q", DefaultVersion, "0.0.0-dev")
	}
	if Version != DefaultVersion {
		t.Errorf("-X を渡さないテストビルドの Version = %q, want %q", Version, DefaultVersion)
	}
}

// TestHandlerResponseShape は応答の形が status / version の 2 キーのままであることを見る。
func TestHandlerResponseShape(t *testing.T) {
	e := echo.New()
	rec := httptest.NewRecorder()
	c := e.NewContext(httptest.NewRequest(http.MethodGet, "/api/health", nil), rec)
	if err := Handler(c); err != nil {
		t.Fatalf("Handler: %v", err)
	}
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	var body map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("JSON を読めない: %v", err)
	}
	if len(body) != 2 || body["status"] != "ok" || body["version"] != Version {
		t.Errorf("body = %v, want {status:ok, version:%s}", body, Version)
	}
}
