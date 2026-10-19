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

// M45-03 §4.4: 重複(VAL-C02)の 400 応答に、既存のコンボの id が
// details.validations.issues[].details.existingComboId として載ること(通信の契約)。
//
// ★期待値は文字列リテラルで書く(SUPP-001 §5.5.4 規約 (13)＝通信の契約を固定するテストは
// 本番コードの定数を参照しない)。
func TestHandler_Create_400_DuplicateCarriesExistingComboID(t *testing.T) {
	svc := &mockService{
		createFn: func(ctx context.Context, input combosvc.CreateInput) (*model.Combo, validation.ValidationResult, error) {
			r := validation.ValidationResult{}
			r.AddErrorWithDetails(validation.CodeC02Duplicate, "",
				"同一キャラ・同一レシピ・同一状況のコンボが既に存在します(id=42)",
				map[string]any{validation.DetailsKeyExistingComboID: int64(42)})
			return nil, r, nil
		},
	}
	e := newTestServer(t, svc)

	req := httptest.NewRequest(http.MethodPost, "/api/combos", strings.NewReader(`{"characterId":1,"isDraft":false}`))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", rec.Code)
	}
	var body struct {
		Error struct {
			Code    string `json:"code"`
			Details struct {
				Validations struct {
					Issues []struct {
						Code    string         `json:"code"`
						Message string         `json:"message"`
						Details map[string]any `json:"details"`
					} `json:"issues"`
				} `json:"validations"`
			} `json:"details"`
		} `json:"error"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("unmarshal: %v", err)
	}
	if body.Error.Code != "validation_failed" {
		t.Errorf("code = %q, want validation_failed (★409 ではない)", body.Error.Code)
	}
	issues := body.Error.Details.Validations.Issues
	if len(issues) != 1 || issues[0].Code != "VAL-C02" {
		t.Fatalf("issues = %+v, want 1 件の VAL-C02", issues)
	}
	got, ok := issues[0].Details["existingComboId"].(float64)
	if !ok || got != 42 {
		t.Errorf("details.existingComboId = %v, want 42", issues[0].Details["existingComboId"])
	}
	// 文言は変えていない(従来の読み手を壊さない)。
	if !strings.Contains(issues[0].Message, "(id=42)") {
		t.Errorf("message = %q, 従来の文言のままであること", issues[0].Message)
	}
}
