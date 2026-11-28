package comboio_test

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"reflect"
	"sort"
	"strconv"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	comboio "github.com/plexiblinp/tacpendium/internal/service/comboio"
	"github.com/plexiblinp/tacpendium/internal/service/comboio/csvcore"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// M52-02(分割の前の安全網): import.go(ParsePreview / Commit / commitOneCombo / commitOneSetup /
// checkDuplicate / toCreateInput / okiOptionsFromFlatFlags / tagResolver.resolve)のうち、
// 着手前にテストが通っていなかった分岐の「今の振る舞い」を固定する。
//
// ★期待値は「あるべき振る舞い」ではなく「今の振る舞い」である(指示書 §4.1)。
// ★データを書き込む経路は、書き込んだ後の行(DB)まで確かめる。失敗で抜けたときは
// 行が増えていないことを確かめる(指示書 §4.1)。
// ★名前は推測で付けた(指示書 §9.2)。

var errInjected = errors.New("injected failure")

// ── 継ぎ目に差す stub(埋め込んだ本物へ委ね、指定したメソッドだけ失敗させる)──────────

type failingCharRepo struct{ comboio.CharRepo }

func (failingCharRepo) GameIDByCode(context.Context, string) (int64, error) {
	return 0, errInjected
}

type comboSvcStub struct {
	comboio.ComboService
	checkDupErr error
	createErr   error
	createVR    *validation.ValidationResult
}

func (s comboSvcStub) CheckDuplicate(ctx context.Context, in combosvc.CheckDuplicateInput) (*combosvc.CheckDuplicateResult, error) {
	if s.checkDupErr != nil {
		return nil, s.checkDupErr
	}
	return s.ComboService.CheckDuplicate(ctx, in)
}

func (s comboSvcStub) Create(ctx context.Context, in combosvc.CreateInput) (*model.Combo, validation.ValidationResult, error) {
	if s.createErr != nil {
		return nil, validation.ValidationResult{}, s.createErr
	}
	if s.createVR != nil {
		return nil, *s.createVR, nil
	}
	return s.ComboService.Create(ctx, in)
}

type tagSvcStub struct {
	comboio.TagService
	listErr   error
	createErr error
}

func (s tagSvcStub) ListTags(ctx context.Context, userID int64, category string, includeUsage bool, characterID *int64) ([]model.Tag, error) {
	if s.listErr != nil {
		return nil, s.listErr
	}
	return s.TagService.ListTags(ctx, userID, category, includeUsage, characterID)
}

func (s tagSvcStub) CreateTag(ctx context.Context, userID int64, in model.CreateTagInput) (*model.Tag, error) {
	if s.createErr != nil {
		return nil, s.createErr
	}
	return s.TagService.CreateTag(ctx, userID, in)
}

type setupSvcStub struct {
	comboio.SetupService
	createErr error
	createVR  *validation.ValidationResult
}

func (s setupSvcStub) CreateSetup(ctx context.Context, parentID int64, in setupsvc.CreateSetupInput) (*setupsvc.SetupResponse, validation.ValidationResult, error) {
	if s.createErr != nil {
		return nil, validation.ValidationResult{}, s.createErr
	}
	if s.createVR != nil {
		return nil, *s.createVR, nil
	}
	return s.SetupService.CreateSetup(ctx, parentID, in)
}

// ioWith は harness の依存を差し替えた io サービスを組み直す(nil は harness の本物)。
func (h *harness) ioWith(charRepo comboio.CharRepo, comboSvc comboio.ComboService, setupSvc comboio.SetupService, tagSvc comboio.TagService) comboio.Service {
	if charRepo == nil {
		charRepo = h.charRepo
	}
	if comboSvc == nil {
		comboSvc = h.comboSvc
	}
	if setupSvc == nil {
		setupSvc = h.setupSvc
	}
	if tagSvc == nil {
		tagSvc = h.tagSvc
	}
	return comboio.New(h.db, h.comboRepo, charRepo, h.moveRepo, comboSvc, setupSvc, tagSvc)
}

// ── CSV と DB の道具 ──────────────────────────────────────────────────

// publishedRow は本登録として成立する ryu の 2 ステップ行(必須欄 damage / knockdown_advantage を埋める)。
func (h *harness) publishedRow(local string) csvcore.Combo {
	dmg, kd := 1500, 30
	return csvcore.Combo{
		LocalID:            local,
		CharacterCode:      "ryu",
		Damage:             &dmg,
		KnockdownAdvantage: &kd,
		Steps:              []csvcore.Step{{MoveCode: h.moveCodes[0]}, {MoveCode: h.moveCodes[1]}},
	}
}

func exportCombos(t *testing.T, cs ...csvcore.Combo) string {
	t.Helper()
	text, err := csvcore.ExportCSV(cs)
	if err != nil {
		t.Fatalf("ExportCSV: %v", err)
	}
	return text
}

func countRows(t *testing.T, db *sql.DB, query string, args ...any) int {
	t.Helper()
	var n int
	if err := db.QueryRow(query, args...).Scan(&n); err != nil {
		t.Fatalf("count %q: %v", query, err)
	}
	return n
}

func liveCombos(t *testing.T, db *sql.DB) int {
	t.Helper()
	return countRows(t, db, "SELECT COUNT(*) FROM combos WHERE deleted_at IS NULL")
}

func onlyRow(t *testing.T, res *comboio.CommitResult, kind string) comboio.CommitRowResult {
	t.Helper()
	var got []comboio.CommitRowResult
	for _, r := range res.Rows {
		if r.Kind == kind {
			got = append(got, r)
		}
	}
	if len(got) != 1 {
		t.Fatalf("%s rows = %+v, want exactly 1 (all=%+v)", kind, got, res.Rows)
	}
	return got[0]
}

// ── ParsePreview / Commit の入口 ────────────────────────────────────────

// ParsePreview / Commit(import.go)の冒頭: キャラ表が読めなければ、プレビューも確定も全体エラーで返す(行は書かない)。
func TestImportBranches_ResolverLoadError_PreviewAndCommitFail(t *testing.T) {
	h := newHarness(t)
	ctx := context.Background()
	io := h.ioWith(failingCharRepo{h.charRepo}, nil, nil, nil)
	csvText := exportCombos(t, h.publishedRow("p1"))

	if _, err := io.ParsePreview(ctx, csvText, ""); err == nil || !strings.Contains(err.Error(), "resolve game id") {
		t.Errorf("preview err = %v, want resolve game id", err)
	}
	if _, err := io.Commit(ctx, csvText, "", []string{"p1"}, comboio.DupSkip, 1); err == nil || !strings.Contains(err.Error(), "resolve game id") {
		t.Errorf("commit err = %v, want resolve game id", err)
	}
	if n := liveCombos(t, h.db); n != 0 {
		t.Errorf("combos = %d, want 0", n)
	}
}

// ParsePreview → checkDuplicate: プレビューで重複判定が失敗すると、行の警告ではなく全体エラーで返す。
func TestImportBranches_CheckDuplicateError_PreviewFailsWhole(t *testing.T) {
	h := newHarness(t)
	io := h.ioWith(nil, comboSvcStub{ComboService: h.comboSvc, checkDupErr: errInjected}, nil, nil)

	_, err := io.ParsePreview(context.Background(), exportCombos(t, h.publishedRow("p1")), "")
	if err == nil || !strings.Contains(err.Error(), "check duplicate: injected failure") {
		t.Errorf("err = %v, want wrapped check duplicate error", err)
	}
}

// commitOneCombo → checkDuplicate: 確定で重複判定が失敗すると、その行だけ failed にして続ける(全体エラーにしない)。
func TestImportBranches_CheckDuplicateError_CommitRowFailed(t *testing.T) {
	h := newHarness(t)
	io := h.ioWith(nil, comboSvcStub{ComboService: h.comboSvc, checkDupErr: errInjected}, nil, nil)

	res, err := io.Commit(context.Background(), exportCombos(t, h.publishedRow("p1")), "", []string{"p1"}, comboio.DupSkip, 1)
	if err != nil {
		t.Fatalf("commit: %v", err)
	}
	row := onlyRow(t, res, "combo")
	if row.Status != "failed" || row.Reason != "重複判定に失敗: check duplicate: injected failure" || row.ComboID != nil {
		t.Errorf("row = %+v", row)
	}
	if res.Summary.Failed != 1 || res.Summary.Success != 0 {
		t.Errorf("summary = %+v", res.Summary)
	}
	if n := liveCombos(t, h.db); n != 0 {
		t.Errorf("combos = %d, want 0", n)
	}
}

// commitOneCombo → toCreateInput → tagResolver.resolve: タグの解決(一覧 ・作成)が失敗すると、その行は failed で書かない。
func TestImportBranches_TagResolveError_RowFailed(t *testing.T) {
	cases := []struct {
		name       string
		stub       func(base comboio.TagService) comboio.TagService
		wantReason string
	}{
		{
			name: "ListTags",
			stub: func(base comboio.TagService) comboio.TagService {
				return tagSvcStub{TagService: base, listErr: errInjected}
			},
			wantReason: "タグ解決に失敗: list tags: injected failure",
		},
		{
			name: "CreateTag",
			stub: func(base comboio.TagService) comboio.TagService {
				return tagSvcStub{TagService: base, createErr: errInjected}
			},
			wantReason: `タグ解決に失敗: create tag "新しいタグ": injected failure`,
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			h := newHarness(t)
			io := h.ioWith(nil, nil, nil, tc.stub(h.tagSvc))
			c := h.publishedRow("p1")
			c.Tags = []csvcore.Tag{{Name: "新しいタグ"}}

			res, err := io.Commit(context.Background(), exportCombos(t, c), "", []string{"p1"}, comboio.DupSkip, 1)
			if err != nil {
				t.Fatalf("commit: %v", err)
			}
			row := onlyRow(t, res, "combo")
			if row.Status != "failed" || row.Reason != tc.wantReason {
				t.Errorf("row = %+v, want failed %q", row, tc.wantReason)
			}
			if n := liveCombos(t, h.db); n != 0 {
				t.Errorf("combos = %d, want 0", n)
			}
			if n := countRows(t, h.db, "SELECT COUNT(*) FROM tags WHERE name = ?", "新しいタグ"); n != 0 {
				t.Errorf("tags = %d, want 0", n)
			}
		})
	}
}

// commitOneCombo: Create がエラーなら failed(作成に失敗)。
// commitOneCombo: Create が検証エラーを返せば failed(検証エラー: validationText)。
func TestImportBranches_CreateErrorAndValidationError_RowFailed(t *testing.T) {
	var vr validation.ValidationResult
	vr.AddError("VAL-R99", "f", "一つ目")
	vr.AddError("VAL-X99", "f", "二つ目")

	cases := []struct {
		name       string
		stub       comboSvcStub
		wantReason string
	}{
		{"CreateError", comboSvcStub{createErr: errInjected}, "作成に失敗: injected failure"},
		{"ValidationError", comboSvcStub{createVR: &vr}, "検証エラー: [VAL-R99] 一つ目; [VAL-X99] 二つ目"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			h := newHarness(t)
			stub := tc.stub
			stub.ComboService = h.comboSvc
			io := h.ioWith(nil, stub, nil, nil)

			res, err := io.Commit(context.Background(), exportCombos(t, h.publishedRow("p1")), "", []string{"p1"}, comboio.DupSkip, 1)
			if err != nil {
				t.Fatalf("commit: %v", err)
			}
			row := onlyRow(t, res, "combo")
			if row.Status != "failed" || row.Reason != tc.wantReason || row.ComboID != nil {
				t.Errorf("row = %+v, want failed %q", row, tc.wantReason)
			}
			if res.Summary.Failed != 1 {
				t.Errorf("summary = %+v", res.Summary)
			}
		})
	}
}

// Commit: 選ばれていない行は取り込まず、レポートにも出さない。
func TestImportBranches_UnselectedRowNotImportedNorReported(t *testing.T) {
	h := newHarness(t)
	p2 := h.publishedRow("p2")
	p2.Steps = []csvcore.Step{{MoveCode: h.moveCodes[1]}} // p1 と重複しないレシピ

	res, err := h.io.Commit(context.Background(), exportCombos(t, h.publishedRow("p1"), p2), "", []string{"p1"}, comboio.DupSkip, 1)
	if err != nil {
		t.Fatalf("commit: %v", err)
	}
	if len(res.Rows) != 1 || res.Rows[0].LocalID != "p1" || res.Rows[0].Status != "created" {
		t.Errorf("rows = %+v, want only p1 created", res.Rows)
	}
	if n := liveCombos(t, h.db); n != 1 {
		t.Errorf("combos = %d, want 1", n)
	}
}

// ParsePreview: プレビューは setup CSV のファイル拒否を [CODE] 付きの文字列で返す(全体エラーにしない)。
// Commit: 確定は setup CSV のファイル拒否を全体エラーで返し、何も書かない。
//
// ★M52-05 で順を変えた: ファイル単位の判定はコンボを 1 行でも作成する前に行う。
// ⇒ API を直接呼ぶ ・プレビューの後にファイルが変わる等でプレビューを経ない確定でも、
// 「エラーなのに書かれている」状態を作らない(取込全体はトランザクション 1 つではないが、
// ファイル単位の拒否だけは書く前に判定する)。
func TestImportBranches_SetupFileRejected_CommitWritesNothing(t *testing.T) {
	h := newHarness(t)
	ctx := context.Background()
	comboCSV := exportCombos(t, h.publishedRow("p1"))
	badSetupCSV := "parent_combo_local_id,name\np1,名前\n" // 必須列 recipe が無い

	prev, err := h.io.ParsePreview(ctx, comboCSV, badSetupCSV)
	if err != nil {
		t.Fatalf("preview: %v", err)
	}
	if !strings.HasPrefix(prev.SetupFileError, "[VAL-I04] ") {
		t.Errorf("SetupFileError = %q, want [VAL-I04] ...", prev.SetupFileError)
	}
	if len(prev.Setups) != 0 || len(prev.Combos) != 1 {
		t.Errorf("setups=%d combos=%d, want 0 / 1", len(prev.Setups), len(prev.Combos))
	}

	_, err = h.io.Commit(ctx, comboCSV, badSetupCSV, []string{"p1"}, comboio.DupSkip, 1)
	if err == nil || !strings.HasPrefix(err.Error(), "import: setup csv rejected: [VAL-I04] ") {
		t.Errorf("commit err = %v, want setup csv rejected", err)
	}
	if n := liveCombos(t, h.db); n != 0 {
		t.Errorf("combos = %d, want 0(setup CSV の拒否はコンボの作成より前に判定する)", n)
	}
	// setups 0 件は旧の順でも成り立つ(旧も setup の作成より前に拒否していた)。
	// ⇒ 回帰を守るのは上の combos 0 件であり、本確認は「何も書かない」の残り半分を明示するだけ。
	if n := countRows(t, h.db, "SELECT COUNT(*) FROM setups"); n != 0 {
		t.Errorf("setups = %d, want 0", n)
	}
}

// ParsePreview: プレビューは setup 行の ERROR を行の Errors へ載せ、取込不可にする。
// Commit: 確定は ERROR の setup 行を黙って読み飛ばす(レポートに出さない)。
func TestImportBranches_SetupErrorRow_PreviewListsCommitSkipsSilently(t *testing.T) {
	h := newHarness(t)
	ctx := context.Background()
	comboCSV := exportCombos(t, h.publishedRow("p1"))
	setupCSV := buildSetupCSV(t, "p1", "", h.moveCodes[0]) // 名前が空 → VAL-S06 ERROR

	prev, err := h.io.ParsePreview(ctx, comboCSV, setupCSV)
	if err != nil {
		t.Fatalf("preview: %v", err)
	}
	if len(prev.Setups) != 1 {
		t.Fatalf("setups = %+v", prev.Setups)
	}
	s := prev.Setups[0]
	if s.Importable || len(s.Errors) != 1 || !strings.HasPrefix(s.Errors[0], "[VAL-S06] name: ") || len(s.Warnings) != 0 {
		t.Errorf("setup preview row = %+v", s)
	}
	// ★ERROR 行は Setup を持たないため、親の local_id も空のまま返る。
	if s.ParentComboLocalID != "" || s.ParentResolvable {
		t.Errorf("ERROR 行は親を解決しない: %+v", s)
	}

	res, err := h.io.Commit(ctx, comboCSV, setupCSV, []string{"p1"}, comboio.DupSkip, 1)
	if err != nil {
		t.Fatalf("commit: %v", err)
	}
	if len(res.Rows) != 1 || res.Rows[0].Kind != "combo" || res.Summary.Success != 1 || res.Summary.Failed != 0 || res.Summary.Skipped != 0 {
		t.Errorf("ERROR の setup 行はレポートに出ない: rows=%+v summary=%+v", res.Rows, res.Summary)
	}
	if n := countRows(t, h.db, "SELECT COUNT(*) FROM setups"); n != 0 {
		t.Errorf("setups = %d, want 0", n)
	}
}

// ── commitOneSetup ─────────────────────────────────────────────────────

// seedCombo は既存コンボを 1 件取り込み、その ID を返す。
func (h *harness) seedCombo(t *testing.T) int64 {
	t.Helper()
	res, err := h.io.Commit(context.Background(), exportCombos(t, h.publishedRow("seed")), "", []string{"seed"}, comboio.DupSkip, 1)
	if err != nil || res.Summary.Success != 1 {
		t.Fatalf("seed: err=%v res=%+v", err, res)
	}
	return *res.Rows[0].ComboID
}

// resolveSetupParent: 同じ CSV のコンボ行に現れない数値の親 local_id は既存コンボ ID として解決し、
// その配下に作る(★M57-01 F-01: 同じ CSV に現れる数値は、その行で作られたコンボにだけ付く)。
// commitOneSetup: 数値でも存在しない ID なら、親の取得に失敗して failed。
func TestImportBranches_NumericParent_ResolvesExistingOrFails(t *testing.T) {
	h := newHarness(t)
	ctx := context.Background()
	parentID := h.seedCombo(t)

	t.Run("既存の ID", func(t *testing.T) {
		setupCSV := buildSetupCSV(t, strconv.FormatInt(parentID, 10), "既存へ", h.moveCodes[0])
		res, err := h.io.Commit(ctx, "", setupCSV, nil, comboio.DupSkip, 1)
		if err != nil {
			t.Fatalf("commit: %v", err)
		}
		row := onlyRow(t, res, "setup")
		if row.Status != "created" || row.LocalID != strconv.FormatInt(parentID, 10) {
			t.Errorf("row = %+v", row)
		}
		if n := countRows(t, h.db, "SELECT COUNT(*) FROM combo_setups WHERE combo_id = ?", parentID); n != 1 {
			t.Errorf("combo_setups for parent = %d, want 1", n)
		}
	})
	t.Run("存在しない ID", func(t *testing.T) {
		before := countRows(t, h.db, "SELECT COUNT(*) FROM setups")
		setupCSV := buildSetupCSV(t, "999999", "宙に浮く", h.moveCodes[0])
		res, err := h.io.Commit(ctx, "", setupCSV, nil, comboio.DupSkip, 1)
		if err != nil {
			t.Fatalf("commit: %v", err)
		}
		row := onlyRow(t, res, "setup")
		if row.Status != "failed" || !strings.HasPrefix(row.Reason, "親コンボ取得に失敗: ") || res.Summary.Failed != 1 {
			t.Errorf("row = %+v summary=%+v", row, res.Summary)
		}
		if after := countRows(t, h.db, "SELECT COUNT(*) FROM setups"); after != before {
			t.Errorf("setups %d → %d, want unchanged", before, after)
		}
	})
}

// commitOneSetup: CreateSetup がエラーなら failed(作成に失敗)。
// commitOneSetup: VAL-S04 以外の検証エラーなら failed(検証エラー: validationText)。
func TestImportBranches_CreateSetupErrorAndValidationError_RowFailed(t *testing.T) {
	var vr validation.ValidationResult
	vr.AddError(setupsvc.CodeS04Duplicate, "steps", "重複")
	vr.AddError("VAL-S06", "name", "名前が空")

	cases := []struct {
		name       string
		stub       setupSvcStub
		wantReason string
	}{
		{"CreateError", setupSvcStub{createErr: errInjected}, "作成に失敗: injected failure"},
		// ★S04 と他の ERROR の併発は graceful skip にせず failed(真の失敗理由を隠さない)。
		{"ValidationErrorWithS04", setupSvcStub{createVR: &vr}, "検証エラー: [" + setupsvc.CodeS04Duplicate + "] 重複; [VAL-S06] 名前が空"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			h := newHarness(t)
			parentID := h.seedCombo(t)
			stub := tc.stub
			stub.SetupService = h.setupSvc
			io := h.ioWith(nil, nil, stub, nil)

			setupCSV := buildSetupCSV(t, strconv.FormatInt(parentID, 10), "名前", h.moveCodes[0])
			res, err := io.Commit(context.Background(), "", setupCSV, nil, comboio.DupSkip, 1)
			if err != nil {
				t.Fatalf("commit: %v", err)
			}
			row := onlyRow(t, res, "setup")
			if row.Status != "failed" || row.Reason != tc.wantReason {
				t.Errorf("row = %+v, want failed %q", row, tc.wantReason)
			}
			if n := countRows(t, h.db, "SELECT COUNT(*) FROM setups"); n != 0 {
				t.Errorf("setups = %d, want 0", n)
			}
		})
	}
}

// ── 書き込んだ後の行(toCreateInput の写し)─────────────────────────────

// toCreateInput → okiOptionsFromFlatFlags: 起き攻めフラグが true の組だけ combo_oki_options に行を作る。
// toComboSteps → toModelModifiers: modifiers を持つステップは combo_steps.modifiers に JSON で載る。
// tagResolver.resolve: 名前が空のタグは紐付けない(行は取り込む)。
// toCreateInput: situation はセルの JSON をそのまま combos.situation へ載せる。
func TestImportBranches_CommitWritesOkiModifiersSituationAndSkipsEmptyTag(t *testing.T) {
	h := newHarness(t)
	tru, fls := true, false
	c := h.publishedRow("p1")
	c.OkiMeatyNeutralTechThrow = &tru
	c.OkiMeatyNeutralTechThrowDR = &tru
	c.OkiMeatyBackTechThrow = &fls // 明示 false は行を作らない
	c.OkiStrikeMeatyBackTech = &tru
	c.Situation = json.RawMessage(`{"custom_states":{"burnout":true}}`)
	c.Tags = []csvcore.Tag{{Name: ""}, {Name: "取込タグ"}}
	c.Steps[0].Modifiers = csvcore.Modifiers{Flags: []string{"just"}, Notes: "目押し"}

	res, err := h.io.Commit(context.Background(), exportCombos(t, c), "", []string{"p1"}, comboio.DupSkip, 1)
	if err != nil {
		t.Fatalf("commit: %v", err)
	}
	row := onlyRow(t, res, "combo")
	if row.Status != "created" || row.ComboID == nil {
		t.Fatalf("row = %+v", row)
	}
	id := *row.ComboID

	// 起き攻め: true の 3 組だけ(sparse)。
	rows, err := h.db.Query("SELECT attack_type, tech_type, uses_dr FROM combo_oki_options WHERE combo_id = ?", id)
	if err != nil {
		t.Fatalf("query oki: %v", err)
	}
	defer rows.Close()
	var got []string
	for rows.Next() {
		var a, tt string
		var dr int
		if err := rows.Scan(&a, &tt, &dr); err != nil {
			t.Fatalf("scan oki: %v", err)
		}
		got = append(got, a+"/"+tt+"/"+strconv.Itoa(dr))
	}
	sort.Strings(got)
	want := []string{
		model.OkiAttackTypeStrikeMeaty + "/" + model.OkiTechTypeBack + "/0",
		model.OkiAttackTypeThrowMeaty + "/" + model.OkiTechTypeNeutral + "/0",
		model.OkiAttackTypeThrowMeaty + "/" + model.OkiTechTypeNeutral + "/1",
	}
	sort.Strings(want)
	if !reflect.DeepEqual(got, want) {
		t.Errorf("oki options = %v, want %v", got, want)
	}

	// modifiers: 1 ステップ目だけ JSON を持ち、2 ステップ目は NULL。
	var m1, m2 sql.NullString
	if err := h.db.QueryRow("SELECT modifiers FROM combo_steps WHERE combo_id = ? AND step_order = 1", id).Scan(&m1); err != nil {
		t.Fatalf("step1: %v", err)
	}
	if err := h.db.QueryRow("SELECT modifiers FROM combo_steps WHERE combo_id = ? AND step_order = 2", id).Scan(&m2); err != nil {
		t.Fatalf("step2: %v", err)
	}
	var mod model.Modifiers
	if !m1.Valid || json.Unmarshal([]byte(m1.String), &mod) != nil ||
		!reflect.DeepEqual(mod.Flags, []string{"just"}) || mod.Notes != "目押し" || mod.Type != "" {
		t.Errorf("step1 modifiers = %+v (%v)", m1, mod)
	}
	if m2.Valid {
		t.Errorf("step2 modifiers = %q, want NULL", m2.String)
	}

	// situation: セルの JSON がそのまま入る。
	var sit sql.NullString
	if err := h.db.QueryRow("SELECT situation FROM combos WHERE id = ?", id).Scan(&sit); err != nil {
		t.Fatalf("situation: %v", err)
	}
	if !sit.Valid || sit.String != `{"custom_states":{"burnout":true}}` {
		t.Errorf("situation = %+v", sit)
	}

	// タグ: 名前の空いた 1 件は紐付けず、作りもしない。
	if n := countRows(t, h.db, "SELECT COUNT(*) FROM combo_tags WHERE combo_id = ?", id); n != 1 {
		t.Errorf("combo_tags = %d, want 1", n)
	}
	if n := countRows(t, h.db, "SELECT COUNT(*) FROM tags WHERE name = ''"); n != 0 {
		t.Errorf("empty-name tags = %d, want 0", n)
	}
}
