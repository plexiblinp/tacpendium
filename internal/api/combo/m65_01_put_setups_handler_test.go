package combo_test

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// M65-01 §4.3(VAL-C26): PUT の本文の setups はサービスまで届き、空でない配列なら 400 validation_failed。
// ★断る判定はサービス(UpdateWithKeyChange)が持つ。ここでは decode がサービスへ渡す形と、
//
//	VAL-C26 の結果が 400 になる配線を見る(判定そのものは internal/service/combo の M6501 のテスト)。
func TestM6501_Handler_PutSetups(t *testing.T) {
	for _, tc := range []struct {
		name      string
		setupsRaw string
		wantLen   int
		wantCode  int
	}{
		{"non-empty", `[{"characterId":1,"name":"x","steps":[{"moveId":1}]}]`, 1, http.StatusBadRequest},
		{"null", `null`, 0, http.StatusCreated},
		{"empty", `[]`, 0, http.StatusCreated},
		{"absent", ``, 0, http.StatusCreated},
	} {
		t.Run(tc.name, func(t *testing.T) {
			gotLen := -1
			svc := &mockService{
				updateKFn: func(_ context.Context, _ int64, _ int, input combosvc.CreateInput) (*model.Combo, validation.ValidationResult, error) {
					gotLen = len(input.Setups)
					var r validation.ValidationResult
					if len(input.Setups) > 0 {
						r.AddError(validation.CodeC26PutSetupsNotAccepted, "setups", validation.MessageC26PutSetupsNotAccepted)
						return nil, r, nil
					}
					return &model.Combo{ID: 100, CharacterID: 1, Version: 1}, r, nil
				},
			}
			e := newTestServer(t, svc)
			body := `{"version":1,"characterId":1`
			if tc.setupsRaw != "" {
				body += `,"setups":` + tc.setupsRaw
			}
			body += `}`
			req := httptest.NewRequest(http.MethodPut, "/api/combos/5", strings.NewReader(body))
			req.Header.Set("Content-Type", "application/json")
			rec := httptest.NewRecorder()
			e.ServeHTTP(rec, req)

			if rec.Code != tc.wantCode {
				t.Fatalf("status = %d, want %d; body=%s", rec.Code, tc.wantCode, rec.Body.String())
			}
			if gotLen != tc.wantLen {
				t.Errorf("len(setups) passed to service = %d, want %d", gotLen, tc.wantLen)
			}
			if tc.wantCode != http.StatusBadRequest {
				return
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
			if resp.Error.Code != "validation_failed" {
				t.Errorf("Error.Code = %q, want validation_failed", resp.Error.Code)
			}
			is := resp.Error.Details.Validations.Issues
			if len(is) != 1 || is[0].Code != "VAL-C26" || is[0].Field != "setups" {
				t.Errorf("issues = %+v, want 1 件の VAL-C26 on setups", is)
			}
		})
	}
}
