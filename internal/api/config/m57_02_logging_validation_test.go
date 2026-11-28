package config_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/labstack/echo/v5"

	confighandler "github.com/plexiblinp/tacpendium/internal/api/config"
	appconfig "github.com/plexiblinp/tacpendium/internal/config"
	"github.com/plexiblinp/tacpendium/internal/model"
	configsvc "github.com/plexiblinp/tacpendium/internal/service/config"
)

// M57-02(VAL-G01〜G04): 本物のサービスを通した PUT /api/config の応答の形。
// ★VAL-P08 と同じ 422 validation_failed ＋ details.validations.issues[]{field, message}
// (code を持たない＝開発者の決定)。
func TestM5702_PutConfig_LoggingValidation_Shape(t *testing.T) {
	t.Setenv(appconfig.EnvDBPath, "")
	svc := configsvc.NewService(appconfig.Default(), filepath.Join(t.TempDir(), "config.toml"),
		nil, nil, nil)
	e := echo.New()
	confighandler.RegisterRoutes(e.Group("/api"), confighandler.NewHandler(svc))

	body := `{"logging":{"level":"verbose","file":"","maxSizeMb":-1,"maxBackups":-1,"maxAgeDays":-1}}`
	req := httptest.NewRequest(http.MethodPut, "/api/config", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, req)

	if rec.Code != http.StatusUnprocessableEntity {
		t.Fatalf("status = %d, want 422; body=%s", rec.Code, rec.Body.String())
	}
	var resp model.APIErrorResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("unmarshal: %v", err)
	}
	if resp.Error.Code != "validation_failed" {
		t.Errorf("error.code = %q, want validation_failed", resp.Error.Code)
	}
	issues := resp.Error.Details["validations"].(map[string]any)["issues"].([]any)
	got := map[string]bool{}
	for _, raw := range issues {
		is := raw.(map[string]any)
		if _, has := is["code"]; has {
			t.Errorf("issue に code が載っている(VAL-P08 と同じ形のはず): %v", is)
		}
		if m, _ := is["message"].(string); m == "" {
			t.Errorf("message が空: %v", is)
		}
		got[is["field"].(string)] = true
	}
	for _, f := range []string{"logging.level", "logging.file", "logging.maxSizeMb", "logging.maxBackups", "logging.maxAgeDays"} {
		if !got[f] {
			t.Errorf("field %s の issue が無い: %s", f, rec.Body.String())
		}
	}
}
