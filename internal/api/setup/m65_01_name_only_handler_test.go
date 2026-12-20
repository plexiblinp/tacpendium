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

// M65-01 §4.2: 名前だけの PATCH の VAL-S06 が 400 validation_failed ・field name で返ること。
// ★判定はサービス(UpdateSetup)が持つ(internal/service/setup の M6501 のテスト)。ここは配線だけを見る。
func TestM6501_Handler_UpdateSetup_NameOnly_400(t *testing.T) {
	var gotName *string
	svc := &mockService{
		updateSetupFn: func(_ context.Context, _ int64, in setupsvc.UpdateSetupInput) (*setupsvc.SetupResponse, validation.ValidationResult, error) {
			gotName = in.Name
			var r validation.ValidationResult
			setupsvc.ValidateSetupUpdateName(&r, in.Name)
			if r.HasError() {
				return nil, r, nil
			}
			return sampleResponse(), r, nil
		},
	}
	e := newTestServer(t, svc)

	req := httptest.NewRequest(http.MethodPatch, "/api/setups/1", strings.NewReader(`{"name":"  ","version":1}`))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400; body=%s", rec.Code, rec.Body.String())
	}
	if gotName == nil || *gotName != "  " {
		t.Errorf("name passed to service = %v, want %q", gotName, "  ")
	}
	var resp struct {
		Error struct {
			Code    string `json:"code"`
			Details struct {
				Validations struct {
					Issues []validation.ValidationIssue `json:"issues"`
				} `json:"validations"`
			} `json:"details"`
		} `json:"error"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("unmarshal: %v", err)
	}
	is := resp.Error.Details.Validations.Issues
	if resp.Error.Code != "validation_failed" || len(is) != 1 || is[0].Code != "VAL-S06" || is[0].Field != "name" {
		t.Errorf("error = %+v, want validation_failed ・VAL-S06 on name", resp.Error)
	}
}
