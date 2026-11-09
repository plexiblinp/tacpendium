package combo_test

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/labstack/echo/v5"

	combohandler "github.com/plexiblinp/tacpendium/internal/api/combo"
	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	"github.com/plexiblinp/tacpendium/internal/model"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	"github.com/plexiblinp/tacpendium/internal/testutil/usertest"
)

// コンボ一覧の API が返すもの全体(状態 ・本文 ・サービスを呼んだ順 ・渡した絞り込み ・ログ)を凍結する golden。
// 初版の期待値は、分割の前の実装で作った(作り直したら、その時点の実装が期待値になる)。
// クエリの検査が複数同時に落ちる入力と、後段の警告が 2 つ重なる入力を含めてあり、
// 検査や後段を呼ぶ順を入れ替えると、最初に返る文言 ・呼んだ順 ・ログの順が変わって赤になる。
//
// 期待値を作り直すとき(振る舞いを意図して変えたときだけ):
//
//	TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/api/combo/ -run TestListGolden

const listGoldenFile = "testdata/list_golden.json"

// listGoldenCase は golden の 1 行の入力。
type listGoldenCase struct {
	name      string
	query     string // ? の後ろ。空なら付けない
	noUser    bool   // 利用者が決まらない(既定の利用者を 0 にする)
	combos    []*model.Combo
	listErr   error
	countN    int  // Count の返す数(countSet のときだけ使う)
	countSet  bool // false なら Count は一覧の件数を返す
	countErr  error
	withSetup bool // セットプレイのサービスを差す
	setups    map[int64][]*setupsvc.SetupResponse
	setupsErr error
}

// listGoldenRecord は golden の 1 行の出力。
type listGoldenRecord struct {
	Name           string               `json:"name"`
	Request        string               `json:"request"`
	Status         int                  `json:"status"`
	Body           string               `json:"body"`
	Calls          []string             `json:"calls"`
	ListFilter     *combosvc.ListFilter `json:"listFilter,omitempty"`
	CountFilter    *combosvc.ListFilter `json:"countFilter,omitempty"`
	SetupsComboIDs []int64              `json:"setupsComboIds,omitempty"`
	Logs           []string             `json:"logs"`
}

// goldenListSetupService はセットプレイの一括取得だけを差し替え、呼ばれた順と引数を記録する。
type goldenListSetupService struct {
	*mockSetupService
	res   map[int64][]*setupsvc.SetupResponse
	err   error
	calls *[]string
	ids   *[]int64
}

func (s *goldenListSetupService) ListSetupsByComboIDs(_ context.Context, ids []int64) (map[int64][]*setupsvc.SetupResponse, error) {
	*s.calls = append(*s.calls, "ListSetupsByComboIDs")
	*s.ids = append([]int64(nil), ids...)
	return s.res, s.err
}

func goldenListCombos() []*model.Combo {
	code := "standing_light_punch"
	return []*model.Combo{
		{ID: 11, CharacterID: 3, Version: 2, DefaultRecipe: "a > b", StarterMoveCode: &code},
		{ID: 12, CharacterID: 3, Version: 1},
		{ID: 13, CharacterID: 4, Version: 5, DefaultRecipe: "c"},
	}
}

func goldenListSetups() map[int64][]*setupsvc.SetupResponse {
	name := "起き攻め A"
	desc := "説明"
	return map[int64][]*setupsvc.SetupResponse{
		11: {
			{Setup: &model.Setup{ID: 101, CharacterID: 3, Name: &name, Description: &desc, StepCount: 2, Version: 3}, DefaultRecipe: "x > y", ParentComboIDs: []int64{11, 12}},
			{Setup: &model.Setup{ID: 102, CharacterID: 3, StepCount: 1, Version: 1}},
		},
		12: {},                                           // 空(非 nil)の割り当て
		99: {{Setup: &model.Setup{ID: 109, Version: 1}}}, // 一覧に無いコンボの分
	}
}

func listGoldenCases() []listGoldenCase {
	boom := errors.New("disk I/O error")
	return []listGoldenCase{
		// --- 利用者 ---
		{name: "no_user", noUser: true},
		{name: "no_user_and_bad_query", noUser: true, query: "character_id=x&is_draft=x"},

		// --- 1 つだけ落ちる ---
		{name: "character_id_not_int", query: "character_id=abc"},
		{name: "is_draft_not_bool", query: "is_draft=maybe"},
		{name: "tag_ids_not_int", query: "tag_ids=1,x"},
		{name: "tag_ids_empty_element", query: "tag_ids=1,,2"},
		{name: "starter_move_id_not_int", query: "starter_move_id=x"},
		{name: "starter_move_id_zero", query: "starter_move_id=0"},
		{name: "starter_move_id_negative", query: "starter_move_id=-5"},
		{name: "starter_meaty_not_bool", query: "starter_meaty=yes"},
		{name: "affected_not_bool", query: "affected_by_game_update=yes"},
		{name: "setup_result_unknown", query: "setup_result=OK"},
		{name: "setup_tech_type_unknown", query: "setup_tech_type=forward"},
		{name: "setup_in_corner_not_bool", query: "setup_in_corner=yes"},

		// --- 検査が複数同時に落ちる(最初の 1 つだけが返る) ---
		{name: "overlap_character_is_draft", query: "is_draft=x&character_id=x"},
		{name: "overlap_is_draft_tag_ids", query: "tag_ids=x&is_draft=x"},
		{name: "overlap_tag_ids_starter_move", query: "starter_move_id=0&tag_ids=x"},
		{name: "overlap_starter_move_meaty", query: "starter_meaty=x&starter_move_id=x"},
		{name: "overlap_meaty_affected", query: "affected_by_game_update=x&starter_meaty=x"},
		{name: "overlap_affected_setup_result", query: "setup_result=x&affected_by_game_update=x"},
		{name: "overlap_setup_result_tech_type", query: "setup_tech_type=x&setup_result=x"},
		{name: "overlap_tech_type_in_corner", query: "setup_in_corner=x&setup_tech_type=x"},
		{name: "overlap_all", query: "setup_in_corner=x&setup_tech_type=x&setup_result=x&affected_by_game_update=x&starter_meaty=x&starter_move_id=x&tag_ids=x&is_draft=x&character_id=x"},
		{name: "overlap_character_in_corner", query: "setup_in_corner=x&character_id=x"},
		{name: "overlap_bad_query_and_limit", query: "setup_result=x&limit=x&offset=x"},

		// --- 正常系(サービスへ渡す絞り込み) ---
		{name: "defaults_only"},
		{name: "all_filters", query: "character_id=3&is_draft=false&tag_ids=1,%202,3&starter_move_id=42&position=corner&hit_type=counter&opponent_stance=crouch&starter_meaty=1&affected_by_game_update=T&setup_result=ok&setup_tech_type=back_tech&setup_in_corner=false&sort=damage&order=asc&limit=20&offset=40"},
		{name: "character_id_zero_and_negative_tag", query: "character_id=0&tag_ids=-1"},
		{name: "character_id_negative", query: "character_id=-7"},
		{name: "situation_raw_strings", query: "position=whatever&hit_type=&opponent_stance=x"},
		{name: "setup_result_unverified_with_axes", query: "setup_result=unverified&setup_tech_type=neutral_tech&setup_in_corner=true"},
		{name: "setup_axes_without_result", query: "setup_tech_type=back_tech&setup_in_corner=0"},
		{name: "starter_meaty_false", query: "starter_meaty=false&affected_by_game_update=0"},
		{name: "only_deleted", query: "only_deleted=true"},
		{name: "include_deleted", query: "include_deleted=true"},
		{name: "only_and_include_deleted", query: "include_deleted=true&only_deleted=true"},
		{name: "only_deleted_upper", query: "only_deleted=TRUE&include_deleted=1"},
		{name: "only_deleted_false_include_true", query: "only_deleted=false&include_deleted=true"},
		{name: "sort_order_raw", query: "sort=bogus&order=sideways"},
		{name: "sort_deleted_at_desc", query: "sort=deleted_at&order=desc"},
		{name: "limit_offset_valid", query: "limit=5&offset=10"},
		{name: "limit_offset_not_int", query: "limit=x&offset=1.5"},
		{name: "limit_offset_negative", query: "limit=-1&offset=-3"},
		{name: "limit_offset_empty", query: "limit=&offset="},

		// --- 後段(一覧 ・セットプレイ ・総数) ---
		{name: "list_error", listErr: boom, withSetup: true},
		{name: "items_no_setup_service", combos: goldenListCombos()},
		{name: "items_with_setups", combos: goldenListCombos(), withSetup: true, setups: goldenListSetups()},
		{name: "items_setups_nil_map", combos: goldenListCombos(), withSetup: true},
		{name: "items_setups_error", combos: goldenListCombos(), withSetup: true, setups: goldenListSetups(), setupsErr: boom},
		{name: "empty_with_setup_service", withSetup: true, setups: goldenListSetups()},
		{name: "count_error", combos: goldenListCombos(), countErr: boom},
		{name: "count_greater_than_items", query: "limit=3", combos: goldenListCombos(), countSet: true, countN: 250},
		{name: "count_zero_with_items", combos: goldenListCombos(), countSet: true, countN: 0},
		{name: "setups_and_count_errors", combos: goldenListCombos(), withSetup: true, setupsErr: boom, countErr: errors.New("count: database is locked")},
	}
}

// runListGoldenCase は 1 行を流し、出力をまとめる。slog は時刻を落としてバッファへ取る。
func runListGoldenCase(t *testing.T, tc listGoldenCase) listGoldenRecord {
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

	out := listGoldenRecord{Name: tc.name, Calls: []string{}, Logs: []string{}}
	var setupIDs []int64
	svc := &mockService{
		listFn: func(_ context.Context, f combosvc.ListFilter) ([]*model.Combo, error) {
			out.Calls = append(out.Calls, "List")
			got := f
			out.ListFilter = &got
			if tc.listErr != nil {
				return nil, tc.listErr
			}
			return tc.combos, nil
		},
		countFn: func(_ context.Context, f combosvc.ListFilter) (int, error) {
			out.Calls = append(out.Calls, "Count")
			got := f
			out.CountFilter = &got
			if tc.countErr != nil {
				return 0, tc.countErr
			}
			if tc.countSet {
				return tc.countN, nil
			}
			return len(tc.combos), nil
		},
	}
	var setupSvc setupsvc.Service
	if tc.withSetup {
		setupSvc = &goldenListSetupService{
			mockSetupService: &mockSetupService{},
			res:              tc.setups,
			err:              tc.setupsErr,
			calls:            &out.Calls,
			ids:              &setupIDs,
		}
	}

	userDefault := int64(7)
	if tc.noUser {
		userDefault = 0
	}
	e := echo.New()
	e.Use(mw.UserContext(usertest.Resolver{Default: userDefault}))
	combohandler.RegisterRoutes(e.Group("/api"), combohandler.NewHandler(svc, nil, setupSvc))

	// NewHandler の nil 警告は行の出力に含めない(本 golden の対象は List である)。
	buf.Reset()

	target := "/api/combos"
	if tc.query != "" {
		target += "?" + tc.query
	}
	req := httptest.NewRequest(http.MethodGet, target, nil)
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, req)

	out.Request = target
	out.Status = rec.Code
	out.Body = rec.Body.String()
	out.SetupsComboIDs = setupIDs
	for _, line := range strings.Split(strings.TrimRight(buf.String(), "\n"), "\n") {
		if line != "" {
			out.Logs = append(out.Logs, line)
		}
	}
	return out
}

func TestListGolden(t *testing.T) {
	cases := listGoldenCases()
	got := make([]listGoldenRecord, 0, len(cases))
	seen := map[string]bool{}
	for _, tc := range cases {
		if seen[tc.name] {
			t.Fatalf("golden の行名が重複: %s", tc.name)
		}
		seen[tc.name] = true
		got = append(got, runListGoldenCase(t, tc))
	}
	b, err := json.MarshalIndent(got, "", "  ")
	if err != nil {
		t.Fatal(err)
	}
	b = append(b, '\n')

	if os.Getenv("TACPENDIUM_UPDATE_GOLDEN") == "1" {
		if err := os.MkdirAll(filepath.Dir(listGoldenFile), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(listGoldenFile, b, 0o644); err != nil {
			t.Fatal(err)
		}
		t.Logf("golden を書いた: %s(%d 行)", listGoldenFile, len(got))
		return
	}

	want, err := os.ReadFile(listGoldenFile)
	if err != nil {
		t.Fatalf("golden を読めない(作り直しは TACPENDIUM_UPDATE_GOLDEN=1): %v", err)
	}
	if bytes.Equal(want, b) {
		return
	}
	var wantRecs []listGoldenRecord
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
	t.Errorf("出力が golden(%s)と一致しない", listGoldenFile)
}
