package setup_test

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// M45-03 §4.4: 409 duplicate_setup の応答に、既存のセットプレイの id が
// details.existingSetupId として載ること(POST ・PATCH の両経路。通信の契約)。
//
// ★期待値は文字列リテラルで書く(SUPP-001 §5.5.4 規約 (13))。
func TestHandler_DuplicateSetup_409_CarriesExistingSetupID(t *testing.T) {
	dup := func() validation.ValidationResult {
		r := validation.ValidationResult{}
		r.AddErrorWithDetails(setupsvc.CodeS04Duplicate, "", "同一レシピのセットプレイが既にこのコンボに紐付いています",
			map[string]any{setupsvc.DetailsKeyExistingSetupID: int64(77)})
		return r
	}
	svc := &mockService{
		createSetupFn: func(_ context.Context, _ int64, _ setupsvc.CreateSetupInput) (*setupsvc.SetupResponse, validation.ValidationResult, error) {
			return nil, dup(), nil
		},
		updateSetupFn: func(_ context.Context, _ int64, _ setupsvc.UpdateSetupInput) (*setupsvc.SetupResponse, validation.ValidationResult, error) {
			return nil, dup(), nil
		},
	}
	e := newTestServer(t, svc)

	for _, tc := range []struct {
		name, method, path, body string
	}{
		{"POST", http.MethodPost, "/api/combos/10/setups", `{"characterId":1,"steps":[{"moveId":1}]}`},
		{"PATCH", http.MethodPatch, "/api/setups/5", `{"version":1,"steps":[{"moveId":1}]}`},
	} {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(tc.method, tc.path, strings.NewReader(tc.body))
			req.Header.Set("Content-Type", "application/json")
			rec := httptest.NewRecorder()
			e.ServeHTTP(rec, req)

			if rec.Code != http.StatusConflict {
				t.Fatalf("status = %d, want 409; body=%s", rec.Code, rec.Body.String())
			}
			var body struct {
				Error struct {
					Code    string         `json:"code"`
					Message string         `json:"message"`
					Details map[string]any `json:"details"`
				} `json:"error"`
			}
			if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
				t.Fatalf("unmarshal: %v", err)
			}
			if body.Error.Code != "duplicate_setup" {
				t.Errorf("code = %q, want duplicate_setup", body.Error.Code)
			}
			if got, ok := body.Error.Details["existingSetupId"].(float64); !ok || got != 77 {
				t.Errorf("details.existingSetupId = %v, want 77", body.Error.Details["existingSetupId"])
			}
			if body.Error.Message != "同一レシピのセットプレイが既にこのコンボに紐付いています" {
				t.Errorf("message = %q (文言は変えない)", body.Error.Message)
			}
		})
	}
}
