package setplay

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/labstack/echo/v5"

	setplaysvc "github.com/plexiblinp/tacpendium/internal/service/setplay"
)

type fakeService struct {
	res *setplaysvc.SuggestResult
	err error

	gotParams setplaysvc.SuggestParams
	gotCombo  int64
}

func (f *fakeService) SuggestForCombo(ctx context.Context, comboID int64, params setplaysvc.SuggestParams) (*setplaysvc.SuggestResult, error) {
	f.gotCombo = comboID
	f.gotParams = params
	return f.res, f.err
}

func doReq(t *testing.T, h *Handler, target string) *httptest.ResponseRecorder {
	t.Helper()
	e := echo.New()
	req := httptest.NewRequest(http.MethodGet, target, nil)
	rec := httptest.NewRecorder()
	c := e.NewContext(req, rec)
	// :comboId を抽出(target は /api/combos/5/setplay-suggestions?... 形式)。
	// path から comboId を雑に取得。
	parts := strings.Split(strings.TrimPrefix(strings.SplitN(target, "?", 2)[0], "/api/combos/"), "/")
	c.SetPathValues(echo.PathValues{{Name: "comboId", Value: parts[0]}})
	if err := h.GetSuggestions(c); err != nil {
		t.Fatalf("handler error: %v", err)
	}
	return rec
}

func TestHandler_KnockdownNull_Returns400(t *testing.T) {
	h := NewHandler(&fakeService{err: setplaysvc.ErrKnockdownNotSet})
	rec := doReq(t, h, "/api/combos/5/setplay-suggestions")
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("want 400, got %d", rec.Code)
	}
	var body map[string]any
	_ = json.Unmarshal(rec.Body.Bytes(), &body)
	errObj, _ := body["error"].(map[string]any)
	if errObj["code"] != "knockdown_advantage_required" {
		t.Errorf("want code knockdown_advantage_required, got %v", errObj["code"])
	}
}

func TestHandler_ComboNotFound_Returns404(t *testing.T) {
	h := NewHandler(&fakeService{err: setplaysvc.ErrComboNotFound})
	rec := doReq(t, h, "/api/combos/5/setplay-suggestions")
	if rec.Code != http.StatusNotFound {
		t.Fatalf("want 404, got %d", rec.Code)
	}
}

func TestHandler_OK_ReturnsItems(t *testing.T) {
	res := &setplaysvc.SuggestResult{
		Proposals: []setplaysvc.Proposal{
			{
				Steps: []setplaysvc.ProposalStep{
					{MoveID: 10, Code: "f", Role: setplaysvc.RoleFiller, Counted: true},
					{MoveID: 11, Code: "t", Role: setplaysvc.RoleTarget, Counted: true},
				},
				S: 38, N: 4, Landing: 41, TargetActive: 4, AlreadyAdopted: false,
			},
		},
		Truncated: false,
	}
	h := NewHandler(&fakeService{res: res})
	rec := doReq(t, h, "/api/combos/5/setplay-suggestions?n_min=2&sort=target&target_move_id=11")
	if rec.Code != http.StatusOK {
		t.Fatalf("want 200, got %d: %s", rec.Code, rec.Body.String())
	}
	var out SuggestionsResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
		t.Fatal(err)
	}
	if len(out.Items) != 1 || out.Items[0].N != 4 || out.Items[0].Landing != 41 {
		t.Errorf("unexpected response: %+v", out)
	}
	if out.Items[0].Steps[1].Role != "target" {
		t.Errorf("role mapping wrong: %+v", out.Items[0].Steps)
	}
}

func TestHandler_ParsesQueryParams(t *testing.T) {
	fs := &fakeService{res: &setplaysvc.SuggestResult{Proposals: []setplaysvc.Proposal{}}}
	h := NewHandler(fs)
	doReq(t, h, "/api/combos/9/setplay-suggestions?n_min=3&sort=target&target_move_id=42&target_types=normal,throw&include_zero_damage=true")
	if fs.gotCombo != 9 {
		t.Errorf("comboID want 9, got %d", fs.gotCombo)
	}
	if fs.gotParams.NMin != 3 {
		t.Errorf("NMin want 3, got %d", fs.gotParams.NMin)
	}
	if fs.gotParams.Sort != setplaysvc.SortByTarget {
		t.Errorf("Sort want target, got %q", fs.gotParams.Sort)
	}
	if fs.gotParams.TargetMoveID == nil || *fs.gotParams.TargetMoveID != 42 {
		t.Errorf("TargetMoveID want 42, got %v", fs.gotParams.TargetMoveID)
	}
	if len(fs.gotParams.TargetTypes) != 2 || fs.gotParams.TargetTypes[0] != "normal" || fs.gotParams.TargetTypes[1] != "throw" {
		t.Errorf("TargetTypes want [normal throw], got %v", fs.gotParams.TargetTypes)
	}
	if !fs.gotParams.IncludeZeroDamage {
		t.Errorf("IncludeZeroDamage want true")
	}
}

func TestHandler_DefaultTargetTypes(t *testing.T) {
	// target_types 省略時は既定(normal, unique, special_projectile)。
	fs := &fakeService{res: &setplaysvc.SuggestResult{Proposals: []setplaysvc.Proposal{}}}
	h := NewHandler(fs)
	doReq(t, h, "/api/combos/9/setplay-suggestions")
	want := []string{"normal", "unique", "special_projectile"}
	if len(fs.gotParams.TargetTypes) != len(want) {
		t.Fatalf("default types len want %d, got %v", len(want), fs.gotParams.TargetTypes)
	}
	for i, w := range want {
		if fs.gotParams.TargetTypes[i] != w {
			t.Errorf("default type[%d] want %s, got %s", i, w, fs.gotParams.TargetTypes[i])
		}
	}
}

func TestHandler_InvalidSort_Returns400(t *testing.T) {
	h := NewHandler(&fakeService{res: &setplaysvc.SuggestResult{}})
	// sort=steps は廃止 → 400。sort=bogus も 400。
	for _, s := range []string{"steps", "bogus"} {
		rec := doReq(t, h, "/api/combos/5/setplay-suggestions?sort="+s)
		if rec.Code != http.StatusBadRequest {
			t.Errorf("want 400 for sort=%s, got %d", s, rec.Code)
		}
	}
}

func TestHandler_ParsesGapParams(t *testing.T) {
	fs := &fakeService{res: &setplaysvc.SuggestResult{Proposals: []setplaysvc.Proposal{}}}
	h := NewHandler(fs)
	doReq(t, h, "/api/combos/9/setplay-suggestions?mode=gap&g_min=2&g_max=9&limit=50")
	if fs.gotParams.Mode != setplaysvc.ModeGap {
		t.Errorf("Mode want gap, got %q", fs.gotParams.Mode)
	}
	if fs.gotParams.GMin != 2 || fs.gotParams.GMax != 9 {
		t.Errorf("GMin/GMax want 2/9, got %d/%d", fs.gotParams.GMin, fs.gotParams.GMax)
	}
	if fs.gotParams.Limit != 50 {
		t.Errorf("Limit want 50, got %d", fs.gotParams.Limit)
	}
}

func TestHandler_ModeOmittedIsMeaty(t *testing.T) {
	fs := &fakeService{res: &setplaysvc.SuggestResult{Proposals: []setplaysvc.Proposal{}}}
	h := NewHandler(fs)
	doReq(t, h, "/api/combos/9/setplay-suggestions")
	if fs.gotParams.Mode != setplaysvc.ModeMeaty {
		t.Errorf("omitted mode must be meaty, got %q", fs.gotParams.Mode)
	}
}

func TestHandler_InvalidMode_Returns400(t *testing.T) {
	h := NewHandler(&fakeService{res: &setplaysvc.SuggestResult{}})
	rec := doReq(t, h, "/api/combos/5/setplay-suggestions?mode=bogus")
	if rec.Code != http.StatusBadRequest {
		t.Errorf("want 400 for mode=bogus, got %d", rec.Code)
	}
}

func TestHandler_NegativeKA_Returns200WithReason(t *testing.T) {
	// 負 KA はサービスが Reason 付き空結果を返す(エラーではない) → ハンドラは 200。
	res := &setplaysvc.SuggestResult{Proposals: []setplaysvc.Proposal{}, Reason: setplaysvc.ReasonKnockdownNegative}
	h := NewHandler(&fakeService{res: res})
	rec := doReq(t, h, "/api/combos/5/setplay-suggestions")
	if rec.Code != http.StatusOK {
		t.Fatalf("want 200 for negative KA, got %d", rec.Code)
	}
	var out SuggestionsResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
		t.Fatal(err)
	}
	if out.Reason != setplaysvc.ReasonKnockdownNegative {
		t.Errorf("want reason %q, got %q", setplaysvc.ReasonKnockdownNegative, out.Reason)
	}
	if len(out.Items) != 0 {
		t.Errorf("negative KA must yield 0 items, got %d", len(out.Items))
	}
}

func TestHandler_ResponseCarriesTotalFoundAndGapFields(t *testing.T) {
	res := &setplaysvc.SuggestResult{
		Proposals: []setplaysvc.Proposal{
			{Steps: []setplaysvc.ProposalStep{{MoveID: 11, Code: "t", Role: setplaysvc.RoleTarget, Counted: true}}, N: -3, Mode: setplaysvc.ModeGap, G: 4},
		},
		Truncated: false, TotalFound: 42,
	}
	h := NewHandler(&fakeService{res: res})
	rec := doReq(t, h, "/api/combos/5/setplay-suggestions?mode=gap")
	var out SuggestionsResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
		t.Fatal(err)
	}
	if out.TotalFound != 42 {
		t.Errorf("totalFound want 42, got %d", out.TotalFound)
	}
	if out.Items[0].Mode != "gap" || out.Items[0].G != 4 {
		t.Errorf("gap fields wrong: mode=%q g=%d", out.Items[0].Mode, out.Items[0].G)
	}
}

// M47-04: mode=filler と remain を解析して渡す。
func TestHandler_ParsesFillerParams(t *testing.T) {
	fs := &fakeService{res: &setplaysvc.SuggestResult{Proposals: []setplaysvc.Proposal{}}}
	h := NewHandler(fs)
	rec := doReq(t, h, "/api/combos/9/setplay-suggestions?mode=filler&remain=4")
	if rec.Code != http.StatusOK {
		t.Fatalf("want 200, got %d", rec.Code)
	}
	if fs.gotParams.Mode != setplaysvc.ModeFiller {
		t.Errorf("Mode want filler, got %q", fs.gotParams.Mode)
	}
	if fs.gotParams.Remain != 4 {
		t.Errorf("Remain want 4, got %d", fs.gotParams.Remain)
	}
}

// M47-04: remain=0 は正当値(繋ぎで KA をちょうど使い切る)。
func TestHandler_FillerRemainZeroAccepted(t *testing.T) {
	fs := &fakeService{res: &setplaysvc.SuggestResult{Proposals: []setplaysvc.Proposal{}}}
	h := NewHandler(fs)
	rec := doReq(t, h, "/api/combos/9/setplay-suggestions?mode=filler&remain=0")
	if rec.Code != http.StatusOK {
		t.Fatalf("want 200 for remain=0, got %d", rec.Code)
	}
	if fs.gotParams.Remain != 0 {
		t.Errorf("Remain want 0, got %d", fs.gotParams.Remain)
	}
}

// M47-04: filler で remain が無い・整数でない・負は 400。サービスは呼ばない。
func TestHandler_FillerInvalidRemain_Returns400(t *testing.T) {
	for _, q := range []string{"mode=filler", "mode=filler&remain=", "mode=filler&remain=x", "mode=filler&remain=-1"} {
		fs := &fakeService{res: &setplaysvc.SuggestResult{}}
		h := NewHandler(fs)
		rec := doReq(t, h, "/api/combos/5/setplay-suggestions?"+q)
		if rec.Code != http.StatusBadRequest {
			t.Errorf("%s: want 400, got %d", q, rec.Code)
		}
		if fs.gotCombo != 0 {
			t.Errorf("%s: service must not be called", q)
		}
	}
}

// M47-04: filler 以外のモードでは remain を読まない(既存の呼び出しは変わらない)。
func TestHandler_RemainIgnoredOutsideFiller(t *testing.T) {
	fs := &fakeService{res: &setplaysvc.SuggestResult{Proposals: []setplaysvc.Proposal{}}}
	h := NewHandler(fs)
	rec := doReq(t, h, "/api/combos/9/setplay-suggestions?mode=meaty&remain=-1")
	if rec.Code != http.StatusOK {
		t.Fatalf("want 200, got %d", rec.Code)
	}
	if fs.gotParams.Remain != 0 {
		t.Errorf("Remain must stay 0 outside filler, got %d", fs.gotParams.Remain)
	}
}

// M47-04: filler の行は remain を返し、当てる技の値(n / targetActive / g)は 0。
func TestHandler_FillerResponseCarriesRemain(t *testing.T) {
	res := &setplaysvc.SuggestResult{
		Proposals: []setplaysvc.Proposal{{
			Steps:   []setplaysvc.ProposalStep{{MoveID: 10, Code: "f", Role: setplaysvc.RoleFiller, Counted: true}},
			Landing: 41, Mode: setplaysvc.ModeFiller, Remain: 4,
		}},
		TotalFound: 1,
	}
	h := NewHandler(&fakeService{res: res})
	rec := doReq(t, h, "/api/combos/5/setplay-suggestions?mode=filler&remain=4")
	var body SuggestionsResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("unmarshal: %v", err)
	}
	if len(body.Items) != 1 || body.Items[0].Mode != "filler" || body.Items[0].Remain != 4 {
		t.Fatalf("unexpected body: %s", rec.Body.String())
	}
	if !strings.Contains(rec.Body.String(), `"remain":4`) {
		t.Errorf("remain must be serialized as camelCase key: %s", rec.Body.String())
	}
}

// M47-04: サービスの ErrInvalidRemain(防御)も 400 へ写す。
func TestHandler_ServiceInvalidRemain_Returns400(t *testing.T) {
	h := NewHandler(&fakeService{err: setplaysvc.ErrInvalidRemain})
	rec := doReq(t, h, "/api/combos/5/setplay-suggestions?mode=filler&remain=1")
	if rec.Code != http.StatusBadRequest {
		t.Errorf("want 400, got %d", rec.Code)
	}
}

// TestHandler_ParsesRefineFilters は M47-05 の絞り込み 3 つのクエリが SuggestParams へ届くことを固定する。
func TestHandler_ParsesRefineFilters(t *testing.T) {
	f := &fakeService{res: &setplaysvc.SuggestResult{}}
	h := NewHandler(f)
	rec := doReq(t, h, "/api/combos/9/setplay-suggestions?approach_only=true&block_safe_only=true&chain_cancel_only=true")
	if rec.Code != http.StatusOK {
		t.Fatalf("want 200, got %d", rec.Code)
	}
	if !f.gotParams.ApproachOnly || !f.gotParams.BlockSafeOnly || !f.gotParams.ChainCancelOnly {
		t.Errorf("絞り込みが届いていない: %+v", f.gotParams)
	}
}

// TestHandler_RefineFiltersDefaultFalse は、省略時は 3 つとも false(＝絞らない＝今と同じ)であることを固定する。
func TestHandler_RefineFiltersDefaultFalse(t *testing.T) {
	f := &fakeService{res: &setplaysvc.SuggestResult{}}
	h := NewHandler(f)
	doReq(t, h, "/api/combos/9/setplay-suggestions?chain_cancel_only=false")
	if f.gotParams.ApproachOnly || f.gotParams.BlockSafeOnly || f.gotParams.ChainCancelOnly {
		t.Errorf("省略・false のときは絞らないこと: %+v", f.gotParams)
	}
}

// TestHandler_InvalidRefineFilter_Returns400 は、真偽値でない値を 400 にすることを固定する。
func TestHandler_InvalidRefineFilter_Returns400(t *testing.T) {
	for _, key := range []string{"approach_only", "block_safe_only", "chain_cancel_only"} {
		h := NewHandler(&fakeService{res: &setplaysvc.SuggestResult{}})
		rec := doReq(t, h, "/api/combos/9/setplay-suggestions?"+key+"=maybe")
		if rec.Code != http.StatusBadRequest {
			t.Errorf("%s=maybe: want 400, got %d", key, rec.Code)
		}
	}
}

// TestGetSuggestions_InvalidQuery_Returns400 は、整数 ・真偽値 ・正の整数として読めないクエリと不正な comboId を
// 400 で返し、サービスを呼ばないことを固定する(分ける前に通っていなかった分岐)。
func TestGetSuggestions_InvalidQuery_Returns400(t *testing.T) {
	for _, tc := range []struct {
		target   string
		wantCode string
		wantMsg  string
	}{
		{"/api/combos/abc/setplay-suggestions", "invalid_combo_id", "コンボ ID が不正です"},
		{"/api/combos/0/setplay-suggestions", "invalid_combo_id", "コンボ ID が不正です"},
		{"/api/combos//setplay-suggestions", "invalid_combo_id", "コンボ ID が不正です"},
		{"/api/combos/5/setplay-suggestions?n_min=x", "invalid_query_parameter", "n_min は整数"},
		{"/api/combos/5/setplay-suggestions?include_zero_damage=x", "invalid_query_parameter", "include_zero_damage は真偽値"},
		{"/api/combos/5/setplay-suggestions?target_move_id=x", "invalid_query_parameter", "target_move_id は正の整数"},
		{"/api/combos/5/setplay-suggestions?target_move_id=0", "invalid_query_parameter", "target_move_id は正の整数"},
		{"/api/combos/5/setplay-suggestions?n_max=x", "invalid_query_parameter", "n_max は整数"},
		{"/api/combos/5/setplay-suggestions?g_min=x", "invalid_query_parameter", "g_min は整数"},
		{"/api/combos/5/setplay-suggestions?g_max=x", "invalid_query_parameter", "g_max は整数"},
		{"/api/combos/5/setplay-suggestions?limit=x", "invalid_query_parameter", "limit は整数"},
	} {
		fs := &fakeService{res: &setplaysvc.SuggestResult{}}
		rec := doReq(t, NewHandler(fs), tc.target)
		if rec.Code != http.StatusBadRequest {
			t.Errorf("%s: want 400, got %d", tc.target, rec.Code)
			continue
		}
		var body map[string]any
		_ = json.Unmarshal(rec.Body.Bytes(), &body)
		errObj, _ := body["error"].(map[string]any)
		if errObj["code"] != tc.wantCode || errObj["message"] != tc.wantMsg {
			t.Errorf("%s: want %s/%q, got %v/%v", tc.target, tc.wantCode, tc.wantMsg, errObj["code"], errObj["message"])
		}
		if fs.gotCombo != 0 {
			t.Errorf("%s: service must not be called", tc.target)
		}
	}
}

// M54-03: 探索の節数の上限で打ち切ったときは truncatedReason を載せる ／ 理由が無ければキーごと省く。
func TestHandler_TruncatedReason(t *testing.T) {
	res := &setplaysvc.SuggestResult{
		Proposals:       []setplaysvc.Proposal{},
		Truncated:       true,
		TruncatedReason: setplaysvc.TruncatedReasonSearchLimit,
	}
	rec := doReq(t, NewHandler(&fakeService{res: res}), "/api/combos/5/setplay-suggestions")
	var out SuggestionsResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
		t.Fatal(err)
	}
	if !out.Truncated || out.TruncatedReason != "search_limit" {
		t.Errorf("truncated=%v truncatedReason=%q, want true ・search_limit", out.Truncated, out.TruncatedReason)
	}

	// 他の上限だけ(理由なし)のときはキーを出さない(後方互換)。
	res2 := &setplaysvc.SuggestResult{Proposals: []setplaysvc.Proposal{}, Truncated: true}
	rec2 := doReq(t, NewHandler(&fakeService{res: res2}), "/api/combos/5/setplay-suggestions")
	var raw map[string]any
	if err := json.Unmarshal(rec2.Body.Bytes(), &raw); err != nil {
		t.Fatal(err)
	}
	if _, ok := raw["truncatedReason"]; ok {
		t.Errorf("理由が無いのに truncatedReason が出た: %s", rec2.Body.String())
	}
}
