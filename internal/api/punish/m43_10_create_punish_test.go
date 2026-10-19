package punish_test

import (
	"encoding/json"
	"net/http"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	punishfinder "github.com/plexiblinp/tacpendium/internal/service/punishfinder"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// M43-10: パニッシュカウンター版でないコンボの採用は 400 validation_failed(issues に VAL-C17)。
func TestM4310_CreatePunish_400_NotPunishCounter(t *testing.T) {
	var result validation.ValidationResult
	result.AddError(validation.CodeC17PunishAdoptRequiresPC, "hitType", validation.MessageC17PunishAdoptRequiresPC)
	svc := &fakeService{punishErr: &punishfinder.AdoptRejectedError{Result: result}}
	e := newServer(svc)

	rec := do(e, http.MethodPost, "/api/combo-punishes", `{"comboId":500,"opponentMoveId":10}`)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400; body=%s", rec.Code, rec.Body.String())
	}
	var body struct {
		Error struct {
			Code    string `json:"code"`
			Details struct {
				Validations validation.ValidationResult `json:"validations"`
			} `json:"details"`
		} `json:"error"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("decode: %v; body=%s", err, rec.Body.String())
	}
	if body.Error.Code != model.ErrorCodeValidationFailed {
		t.Fatalf("code = %q, want %q", body.Error.Code, model.ErrorCodeValidationFailed)
	}
	issues := body.Error.Details.Validations.Issues
	if len(issues) != 1 || issues[0].Code != validation.CodeC17PunishAdoptRequiresPC || issues[0].Field != "hitType" {
		t.Fatalf("issues = %+v, want VAL-C17 / hitType", issues)
	}
	if svc.punishAdded {
		t.Fatal("拒否したのに採用された")
	}
}

// 無いコンボは 404 not_found(以前は FK 違反の 500 だった)。
func TestM4310_CreatePunish_404_ComboNotFound(t *testing.T) {
	e := newServer(&fakeService{punishErr: punishfinder.ErrComboNotFound})
	rec := do(e, http.MethodPost, "/api/combo-punishes", `{"comboId":999,"opponentMoveId":10}`)
	if rec.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404; body=%s", rec.Code, rec.Body.String())
	}
}
