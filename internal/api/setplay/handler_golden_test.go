package setplay

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/labstack/echo/v5"

	setplaysvc "github.com/plexiblinp/tacpendium/internal/service/setplay"
)

// 提案の API のハンドラが返すもの全体(状態 ・本文 ・サービスへ渡した引数 ・ログ)を凍結する golden。
// 初版の期待値は、分割の前の実装で作った(作り直したら、その時点の実装が期待値になる)。
// クエリの検査が複数同時に落ちる入力を含めてあり、検査を呼ぶ順を入れ替えると最初に返る文言が変わって赤になる。
//
// 期待値を作り直すとき(振る舞いを意図して変えたときだけ):
//
//	TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/api/setplay/ -run TestGetSuggestionsGolden

const getSuggestionsGoldenFile = "testdata/get_suggestions_golden.json"

// getSuggestionsGoldenCase は golden の 1 行の入力。
type getSuggestionsGoldenCase struct {
	name     string
	comboID  string // パスの :comboId(空も試す)
	query    string // ? の後ろ。空なら付けない
	res      *setplaysvc.SuggestResult
	err      error
	canceled bool // 要求自身の ctx を取り消し済みにする
}

// getSuggestionsGoldenRecord は golden の 1 行の出力。
type getSuggestionsGoldenRecord struct {
	Name          string                    `json:"name"`
	Request       string                    `json:"request"`
	Status        int                       `json:"status"`
	Body          string                    `json:"body"`
	ServiceCalled bool                      `json:"serviceCalled"`
	ComboID       int64                     `json:"comboId,omitempty"`
	Params        *setplaysvc.SuggestParams `json:"params,omitempty"`
	Logs          []string                  `json:"logs"`
}

// goldenRichResult は応答の本文に全項目が出る結果(繋ぎ ・表記用親 ・当てる技 ・各モード)。
func goldenRichResult() *setplaysvc.SuggestResult {
	return &setplaysvc.SuggestResult{
		Proposals: []setplaysvc.Proposal{
			{
				Steps: []setplaysvc.ProposalStep{
					{MoveID: 7, Code: "p", Role: setplaysvc.RoleParent, Counted: false},
					{MoveID: 10, Code: "f", Role: setplaysvc.RoleFiller, Counted: true},
					{MoveID: 11, Code: "t", Role: setplaysvc.RoleTarget, Counted: true},
				},
				S: 38, N: 4, Landing: 41, TargetActive: 4, AlreadyAdopted: true, Mode: setplaysvc.ModeMeaty,
			},
			{
				Steps: []setplaysvc.ProposalStep{{MoveID: 12, Code: "g", Role: setplaysvc.RoleTarget, Counted: true}},
				S:     30, N: -3, Landing: 41, TargetActive: 2, Mode: setplaysvc.ModeGap, G: 5,
			},
			{
				Steps:   []setplaysvc.ProposalStep{{MoveID: 13, Code: "w", Role: setplaysvc.RoleFiller, Counted: true}},
				Landing: 41, Mode: setplaysvc.ModeFiller, Remain: 4,
			},
		},
		Truncated:  true,
		TotalFound: 99,
	}
}

func getSuggestionsGoldenCases() []getSuggestionsGoldenCase {
	empty := func() *setplaysvc.SuggestResult { return &setplaysvc.SuggestResult{Proposals: []setplaysvc.Proposal{}} }
	return []getSuggestionsGoldenCase{
		// --- パスの comboId ---
		{name: "combo_id_empty", comboID: "", res: empty()},
		{name: "combo_id_not_int", comboID: "abc", res: empty()},
		{name: "combo_id_zero", comboID: "0", res: empty()},
		{name: "combo_id_negative", comboID: "-1", res: empty()},
		{name: "combo_id_bad_and_query_bad", comboID: "x", query: "n_min=x&sort=bogus", res: empty()},

		// --- 検査が複数同時に落ちる(最初の 1 つだけが返る) ---
		{name: "overlap_nmin_sort_mode_limit", comboID: "5", query: "n_min=x&sort=bogus&mode=bogus&limit=x", res: empty()},
		{name: "overlap_sort_zero_damage", comboID: "5", query: "sort=bogus&include_zero_damage=x", res: empty()},
		{name: "overlap_zero_damage_approach", comboID: "5", query: "include_zero_damage=x&approach_only=x", res: empty()},
		{name: "overlap_approach_block_chain", comboID: "5", query: "approach_only=x&block_safe_only=x&chain_cancel_only=x", res: empty()},
		{name: "overlap_chain_target_move", comboID: "5", query: "chain_cancel_only=x&target_move_id=0", res: empty()},
		{name: "overlap_target_move_mode", comboID: "5", query: "target_move_id=x&mode=bogus", res: empty()},
		{name: "overlap_filler_no_remain_limit", comboID: "5", query: "mode=filler&limit=x", res: empty()},
		{name: "overlap_mode_nmax", comboID: "5", query: "mode=bogus&n_max=x", res: empty()},
		{name: "overlap_nmax_limit", comboID: "5", query: "n_max=x&limit=x", res: empty()},
		{name: "overlap_gmin_gmax", comboID: "5", query: "g_max=x&g_min=x", res: empty()},
		{name: "overlap_target_types_then_zero_damage", comboID: "5", query: "target_types=throw&include_zero_damage=x", res: empty()},

		// --- 1 つだけ落ちる ---
		{name: "nmin_not_int", comboID: "5", query: "n_min=1.5", res: empty()},
		{name: "sort_steps", comboID: "5", query: "sort=steps", res: empty()},
		{name: "zero_damage_not_bool", comboID: "5", query: "include_zero_damage=yes", res: empty()},
		{name: "block_safe_not_bool", comboID: "5", query: "block_safe_only=maybe", res: empty()},
		{name: "target_move_not_int", comboID: "5", query: "target_move_id=abc", res: empty()},
		{name: "target_move_zero", comboID: "5", query: "target_move_id=0", res: empty()},
		{name: "target_move_negative", comboID: "5", query: "target_move_id=-3", res: empty()},
		{name: "mode_unknown", comboID: "5", query: "mode=MEATY", res: empty()},
		{name: "filler_remain_missing", comboID: "5", query: "mode=filler", res: empty()},
		{name: "filler_remain_empty", comboID: "5", query: "mode=filler&remain=", res: empty()},
		{name: "filler_remain_not_int", comboID: "5", query: "mode=filler&remain=x", res: empty()},
		{name: "filler_remain_negative", comboID: "5", query: "mode=filler&remain=-1", res: empty()},
		{name: "nmax_not_int", comboID: "5", query: "n_max=x", res: empty()},
		{name: "gmin_not_int", comboID: "5", query: "g_min=x", res: empty()},
		{name: "gmax_not_int", comboID: "5", query: "g_max=x", res: empty()},
		{name: "limit_not_int", comboID: "5", query: "limit=x", res: empty()},

		// --- 正常系(サービスへ渡す引数) ---
		{name: "defaults_only", comboID: "9", res: empty()},
		{name: "nil_proposals", comboID: "9", res: &setplaysvc.SuggestResult{}},
		{name: "meaty_all_params", comboID: "9", query: "n_min=-2&n_max=5&sort=target&target_types=normal,%20throw,,&include_zero_damage=1&approach_only=true&block_safe_only=T&chain_cancel_only=false&target_move_id=42&mode=meaty&g_min=2&g_max=9&limit=50", res: empty()},
		{name: "sort_n_explicit", comboID: "9", query: "sort=n", res: empty()},
		{name: "target_types_only_separators", comboID: "9", query: "target_types=,%20,", res: empty()},
		{name: "gap_params", comboID: "9", query: "mode=gap&g_min=0&g_max=99&limit=0", res: empty()},
		{name: "filler_remain_zero", comboID: "9", query: "mode=filler&remain=0", res: empty()},
		{name: "filler_remain_and_limits", comboID: "9", query: "mode=filler&remain=4&n_max=3&limit=7", res: empty()},
		{name: "meaty_remain_ignored", comboID: "9", query: "mode=meaty&remain=-1", res: empty()},
		{name: "gap_remain_ignored", comboID: "9", query: "mode=gap&remain=x", res: empty()},
		{name: "rich_body", comboID: "5", query: "mode=gap", res: goldenRichResult()},
		{name: "negative_ka_reason", comboID: "5", res: &setplaysvc.SuggestResult{Proposals: []setplaysvc.Proposal{}, Reason: setplaysvc.ReasonKnockdownNegative}},
		{name: "remain_not_below_reason", comboID: "5", query: "mode=filler&remain=40", res: &setplaysvc.SuggestResult{Proposals: []setplaysvc.Proposal{}, Reason: setplaysvc.ReasonRemainNotBelowKnockdown}},

		// --- サービスのエラーの写し ---
		{name: "err_combo_not_found", comboID: "5", err: setplaysvc.ErrComboNotFound},
		{name: "err_invalid_remain", comboID: "5", query: "mode=filler&remain=1", err: setplaysvc.ErrInvalidRemain},
		{name: "err_knockdown_not_set", comboID: "5", err: setplaysvc.ErrKnockdownNotSet},
		{name: "err_wrapped_not_found", comboID: "5", err: fmt.Errorf("load: %w", setplaysvc.ErrComboNotFound)},
		{name: "err_canceled_request_canceled", comboID: "5", err: fmt.Errorf("suggest: %w", context.Canceled), canceled: true},
		{name: "err_canceled_request_alive", comboID: "5", err: fmt.Errorf("suggest: %w", context.Canceled)},
		{name: "err_other_request_canceled", comboID: "5", err: errors.New("disk I/O error"), canceled: true},
		{name: "err_other", comboID: "5", err: errors.New("list move candidates: disk I/O error")},
	}
}

// runGetSuggestionsGoldenCase は 1 行を流し、出力をまとめる。slog は時刻を落としてバッファへ取る。
func runGetSuggestionsGoldenCase(t *testing.T, tc getSuggestionsGoldenCase) getSuggestionsGoldenRecord {
	t.Helper()
	var buf bytes.Buffer
	prev := slog.Default()
	slog.SetDefault(slog.New(slog.NewTextHandler(&buf, &slog.HandlerOptions{
		Level: slog.LevelDebug,
		ReplaceAttr: func(groups []string, a slog.Attr) slog.Attr {
			if len(groups) == 0 && a.Key == slog.TimeKey {
				return slog.Attr{}
			}
			return a
		},
	})))
	defer slog.SetDefault(prev)

	target := "/api/combos/" + tc.comboID + "/setplay-suggestions"
	if tc.query != "" {
		target += "?" + tc.query
	}
	ctx := context.Background()
	if tc.canceled {
		c, cancel := context.WithCancel(ctx)
		cancel()
		ctx = c
	}
	fs := &goldenFakeService{res: tc.res, err: tc.err}
	h := NewHandler(fs)
	e := echo.New()
	req := httptest.NewRequest(http.MethodGet, target, nil).WithContext(ctx)
	rec := httptest.NewRecorder()
	c := e.NewContext(req, rec)
	c.SetPathValues(echo.PathValues{{Name: "comboId", Value: tc.comboID}})
	if err := h.GetSuggestions(c); err != nil {
		t.Fatalf("%s: handler error: %v", tc.name, err)
	}

	out := getSuggestionsGoldenRecord{
		Name:          tc.name,
		Request:       target,
		Status:        rec.Code,
		Body:          rec.Body.String(),
		ServiceCalled: fs.called,
		Logs:          []string{},
	}
	if fs.called {
		out.ComboID = fs.gotCombo
		p := fs.gotParams
		out.Params = &p
	}
	for _, line := range strings.Split(strings.TrimRight(buf.String(), "\n"), "\n") {
		if line != "" {
			out.Logs = append(out.Logs, line)
		}
	}
	return out
}

// goldenFakeService は呼ばれたかどうかも記録する偽のサービス。
type goldenFakeService struct {
	res *setplaysvc.SuggestResult
	err error

	called    bool
	gotCombo  int64
	gotParams setplaysvc.SuggestParams
}

func (f *goldenFakeService) SuggestForCombo(_ context.Context, comboID int64, params setplaysvc.SuggestParams) (*setplaysvc.SuggestResult, error) {
	f.called = true
	f.gotCombo = comboID
	f.gotParams = params
	return f.res, f.err
}

func TestGetSuggestionsGolden(t *testing.T) {
	cases := getSuggestionsGoldenCases()
	got := make([]getSuggestionsGoldenRecord, 0, len(cases))
	seen := map[string]bool{}
	for _, tc := range cases {
		if seen[tc.name] {
			t.Fatalf("golden の行名が重複: %s", tc.name)
		}
		seen[tc.name] = true
		got = append(got, runGetSuggestionsGoldenCase(t, tc))
	}
	b, err := json.MarshalIndent(got, "", "  ")
	if err != nil {
		t.Fatal(err)
	}
	b = append(b, '\n')

	if os.Getenv("TACPENDIUM_UPDATE_GOLDEN") == "1" {
		if err := os.MkdirAll(filepath.Dir(getSuggestionsGoldenFile), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(getSuggestionsGoldenFile, b, 0o644); err != nil {
			t.Fatal(err)
		}
		t.Logf("golden を書いた: %s(%d 行)", getSuggestionsGoldenFile, len(got))
		return
	}

	want, err := os.ReadFile(getSuggestionsGoldenFile)
	if err != nil {
		t.Fatalf("golden を読めない(作り直しは TACPENDIUM_UPDATE_GOLDEN=1): %v", err)
	}
	if bytes.Equal(want, b) {
		return
	}
	var wantRecs []getSuggestionsGoldenRecord
	if err := json.Unmarshal(want, &wantRecs); err != nil {
		t.Fatalf("golden の JSON が壊れている: %v", err)
	}
	if len(wantRecs) != len(got) {
		t.Errorf("行数が違う: want %d, got %d", len(wantRecs), len(got))
	}
	for i := 0; i < len(wantRecs) && i < len(got); i++ {
		w, _ := json.Marshal(wantRecs[i])
		g, _ := json.Marshal(got[i])
		if !bytes.Equal(w, g) {
			t.Errorf("golden と違う行 %q:\n want %s\n  got %s", wantRecs[i].Name, w, g)
		}
	}
	t.Errorf("出力が golden(%s)と一致しない", getSuggestionsGoldenFile)
}
