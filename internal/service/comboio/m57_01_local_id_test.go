package comboio_test

import (
	"context"
	"strconv"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/service/comboio"
	"github.com/plexiblinp/tacpendium/internal/service/comboio/csvcore"
)

// ★M57-01 F-01(監査 2026-11-10 §3): コンボの local_id が数値(1 ・2 ・3 …)の CSV で、
// 取り込まれなかった行(選ばなかった ・重複でスキップ ・作成に失敗 ・エラー行)を親に持つ
// セットプレイが、同じ番号の無関係な既存コンボへ付き「created」と報告されていた。
// ⇒ 同じ CSV のコンボ行に現れる値は、その行で作られた(または setups_only で既存へ解決された)
//   コンボにだけ付ける。作られていなければ作らず skipped(理由つき＝§9.4-1 (a))。
// ★同じ CSV に現れない数値は今までどおり既存コンボの id(DES-006 §6)。

func setupsCSV(t *testing.T, rows ...[2]string) string {
	t.Helper()
	var b strings.Builder
	b.WriteString("parent_combo_local_id,name,description,recipe\n")
	for _, r := range rows {
		recipe := `"[{""move_code"":""` + r[1] + `"",""modifiers"":{}}]"`
		b.WriteString(r[0] + "," + "親" + r[0] + "," + "説明," + recipe + "\n")
	}
	return b.String()
}

// seedWith は steps を指定して既存コンボを 1 件作り、その id を返す。
func (h *harness) seedWith(t *testing.T, local string, steps ...string) int64 {
	t.Helper()
	row := h.publishedRow(local)
	row.Steps = nil
	for _, s := range steps {
		row.Steps = append(row.Steps, csvcore.Step{MoveCode: s})
	}
	res, err := h.io.Commit(context.Background(), exportCombos(t, row), "", []string{local}, comboio.DupSkip, 1)
	if err != nil || res.Summary.Success != 1 {
		t.Fatalf("seed: err=%v res=%+v", err, res)
	}
	return *res.Rows[0].ComboID
}

func setupsOf(t *testing.T, h *harness, comboID int64) int {
	t.Helper()
	return countRows(t, h.db, "SELECT COUNT(*) FROM combo_setups WHERE combo_id = ?", comboID)
}

func setupRows(res *comboio.CommitResult) []comboio.CommitRowResult {
	var out []comboio.CommitRowResult
	for _, r := range res.Rows {
		if r.Kind == "setup" {
			out = append(out, r)
		}
	}
	return out
}

// 監査の手順そのもの: 選ばなかった行 ・重複でスキップした行の数値 local_id が既存コンボの id と同じ。
func TestF01_NumericLocalID_UnselectedAndDupSkipped_DoNotAttachToExisting(t *testing.T) {
	h := newHarness(t)
	ctx := context.Background()
	m0, m1 := h.moveCodes[0], h.moveCodes[1]
	idX := h.seedWith(t, "seedX", m0, m1) // 行 B と同じレシピ(重複でスキップされる)
	idY := h.seedWith(t, "seedY", m1, m0) // 行 A の local_id と同じ番号
	x, y := strconv.FormatInt(idX, 10), strconv.FormatInt(idY, 10)

	rowA := h.publishedRow(y) // 新しいコンボ(レシピ m0,m0)・選ばない
	rowA.Steps = []csvcore.Step{{MoveCode: m0}, {MoveCode: m0}}
	rowB := h.publishedRow(x) // 既存 X と同じ(m0,m1)・選ぶ → 重複でスキップ
	comboCSV := exportCombos(t, rowA, rowB)
	setupCSV := setupsCSV(t, [2]string{y, m0}, [2]string{x, m0})

	prev, err := h.io.ParsePreview(ctx, comboCSV, setupCSV)
	if err != nil {
		t.Fatalf("preview: %v", err)
	}
	// ★プレビューは選択を知らない。⇒ 同じ CSV に現れる値は「数値だから既存」とはみなさない
	//   (ParentResolvable は同じ CSV の行が取り込み可能かだけで決まる＝今までどおり true)。
	for _, s := range prev.Setups {
		if !s.ParentResolvable {
			t.Errorf("preview setup %+v: ParentResolvable=false, want true(同じ CSV の取り込み可能な行)", s)
		}
	}

	res, err := h.io.Commit(ctx, comboCSV, setupCSV, []string{x}, comboio.DupSkip, 1)
	if err != nil {
		t.Fatalf("commit: %v", err)
	}
	for _, r := range setupRows(res) {
		if r.Status != "skipped" || !strings.Contains(r.Reason, "取り込まれなかった") {
			t.Errorf("setup row %+v, want skipped(親の行が取り込まれなかった)", r)
		}
	}
	if n := setupsOf(t, h, idX); n != 0 {
		t.Errorf("既存 X(id=%d)にセットプレイが %d 件付いた(重複でスキップした行の子)", idX, n)
	}
	if n := setupsOf(t, h, idY); n != 0 {
		t.Errorf("既存 Y(id=%d)にセットプレイが %d 件付いた(選ばなかった行の子)", idY, n)
	}
	if res.Summary.Success != 0 {
		t.Errorf("summary = %+v, want success 0", res.Summary)
	}
}

// 作成に失敗した行の数値 local_id。
func TestF01_NumericLocalID_FailedRow_DoesNotAttachToExisting(t *testing.T) {
	h := newHarness(t)
	ctx := context.Background()
	idX := h.seedWith(t, "seedX", h.moveCodes[0], h.moveCodes[1])
	x := strconv.FormatInt(idX, 10)

	row := h.publishedRow(x)
	row.Steps = []csvcore.Step{{MoveCode: h.moveCodes[1]}, {MoveCode: h.moveCodes[1]}}
	io := h.ioWith(nil, comboSvcStub{ComboService: h.comboSvc, createErr: errInjected}, nil, nil)
	res, err := io.Commit(ctx, exportCombos(t, row), setupsCSV(t, [2]string{x, h.moveCodes[0]}), []string{x}, comboio.DupSkip, 1)
	if err != nil {
		t.Fatalf("commit: %v", err)
	}
	s := setupRows(res)
	if len(s) != 1 || s[0].Status != "skipped" || !strings.Contains(s[0].Reason, "取り込まれなかった") {
		t.Fatalf("setup rows = %+v, want 1 skipped", s)
	}
	if n := setupsOf(t, h, idX); n != 0 {
		t.Errorf("既存 X にセットプレイが %d 件付いた(作成に失敗した行の子)", n)
	}
}

// エラー行(CSV の段で落ちた行)の数値 local_id。プレビューも ×(ParentResolvable=false)。
func TestF01_NumericLocalID_ErrorRow_DoesNotAttachToExisting(t *testing.T) {
	h := newHarness(t)
	ctx := context.Background()
	idX := h.seedWith(t, "seedX", h.moveCodes[0], h.moveCodes[1])
	x := strconv.FormatInt(idX, 10)

	row := h.publishedRow(x)
	row.CharacterCode = "no_such_character" // VAL-I06 ⇒ エラー行
	comboCSV := exportCombos(t, row)
	setupCSV := setupsCSV(t, [2]string{x, h.moveCodes[0]})

	prev, err := h.io.ParsePreview(ctx, comboCSV, setupCSV)
	if err != nil {
		t.Fatalf("preview: %v", err)
	}
	if len(prev.Combos) != 1 || prev.Combos[0].Importable {
		t.Fatalf("combos = %+v, want 1 error row", prev.Combos)
	}
	if prev.Combos[0].LocalID != x {
		t.Errorf("error row localId = %q, want %q(エラー行でも CSV の local_id を出す)", prev.Combos[0].LocalID, x)
	}
	if len(prev.Setups) != 1 || prev.Setups[0].ParentResolvable {
		t.Errorf("setups = %+v, want ParentResolvable=false", prev.Setups)
	}

	res, err := h.io.Commit(ctx, comboCSV, setupCSV, nil, comboio.DupSkip, 1)
	if err != nil {
		t.Fatalf("commit: %v", err)
	}
	s := setupRows(res)
	if len(s) != 1 || s[0].Status != "skipped" {
		t.Fatalf("setup rows = %+v, want 1 skipped", s)
	}
	if n := setupsOf(t, h, idX); n != 0 {
		t.Errorf("既存 X にセットプレイが %d 件付いた(エラー行の子)", n)
	}
}

// setups_only で既存へ解決された行(重複相手)の子は、今までどおり既存コンボへ付く。
func TestF01_NumericLocalID_SetupsOnly_StillAttachesToDuplicateTarget(t *testing.T) {
	h := newHarness(t)
	ctx := context.Background()
	idX := h.seedWith(t, "seedX", h.moveCodes[0], h.moveCodes[1])
	x := strconv.FormatInt(idX, 10)
	res, err := h.io.Commit(ctx, exportCombos(t, h.publishedRow(x)), setupsCSV(t, [2]string{x, h.moveCodes[0]}), []string{x}, comboio.DupSetupsOnly, 1)
	if err != nil {
		t.Fatalf("commit: %v", err)
	}
	s := setupRows(res)
	if len(s) != 1 || s[0].Status != "created" {
		t.Fatalf("setup rows = %+v, want 1 created", s)
	}
	if n := setupsOf(t, h, idX); n != 1 {
		t.Errorf("既存 X のセットプレイ = %d, want 1", n)
	}
}

// ★M57-01 仮説 5: 同じ local_id が 2 行あると、プレビューで両方の行に警告を出す。取込は今のまま後勝ち(§9.4-1 (a))。
func TestH5_DuplicateLocalID_PreviewWarns_CommitLastWins(t *testing.T) {
	h := newHarness(t)
	ctx := context.Background()
	r1 := h.publishedRow("p1")
	r2 := h.publishedRow("p1")
	r2.Steps = []csvcore.Step{{MoveCode: h.moveCodes[1]}, {MoveCode: h.moveCodes[0]}}
	comboCSV := exportCombos(t, r1, r2)
	setupCSV := setupsCSV(t, [2]string{"p1", h.moveCodes[0]})

	prev, err := h.io.ParsePreview(ctx, comboCSV, setupCSV)
	if err != nil {
		t.Fatalf("preview: %v", err)
	}
	for _, c := range prev.Combos {
		found := false
		for _, w := range c.Warnings {
			if strings.HasPrefix(w, "[VAL-I11] local_id: ") {
				found = true
			}
		}
		if !found {
			t.Errorf("combo row %d: warnings = %v, want [VAL-I11]", c.RowNumber, c.Warnings)
		}
	}

	res, err := h.io.Commit(ctx, comboCSV, setupCSV, []string{"p1"}, comboio.DupSkip, 1)
	if err != nil {
		t.Fatalf("commit: %v", err)
	}
	var last int64
	for _, r := range res.Rows {
		if r.Kind == "combo" && r.Status == "created" {
			last = *r.ComboID
		}
	}
	if n := setupsOf(t, h, last); n != 1 {
		t.Errorf("後の行のコンボ(id=%d)のセットプレイ = %d, want 1(後勝ち)", last, n)
	}
}

// 対照: local_id が一意なら警告は出ない。
func TestH5_UniqueLocalIDs_NoWarning(t *testing.T) {
	h := newHarness(t)
	r2 := h.publishedRow("p2")
	r2.Steps = []csvcore.Step{{MoveCode: h.moveCodes[1]}, {MoveCode: h.moveCodes[0]}}
	prev, err := h.io.ParsePreview(context.Background(), exportCombos(t, h.publishedRow("p1"), r2), "")
	if err != nil {
		t.Fatalf("preview: %v", err)
	}
	for _, c := range prev.Combos {
		for _, w := range c.Warnings {
			if strings.Contains(w, "VAL-I11") {
				t.Errorf("row %d: unexpected %q", c.RowNumber, w)
			}
		}
	}
}
