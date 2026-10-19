package csvcore

import (
	"encoding/csv"
	"strings"
	"testing"
)

// M52-02(分割の前の安全網): decodeRow のうち、着手前にテストが 1 本も通っていなかった
// 分岐の「今の振る舞い」を固定する。入口 ParseAndValidate 経由で叩く(指示書 §1.2-3)。
//
// ★期待値は「あるべき振る舞い」ではなく「今の振る舞い」である(指示書 §4.1)。
// ★名前は推測で付けた(指示書 §9.2)。

// csvWithCell は c を ExportCSV で書き出し、データ行 1 行目の列 col を val に差し替えた CSV を返す。
// ★export が出さない形(不正 JSON ・空の character_code 等)を作るための道具である。
func csvWithCell(t *testing.T, c Combo, col, val string) string {
	t.Helper()
	text, err := ExportCSV([]Combo{c})
	if err != nil {
		t.Fatalf("ExportCSV: %v", err)
	}
	r := csv.NewReader(strings.NewReader(text))
	r.Comma = CSVComma
	recs, err := r.ReadAll()
	if err != nil {
		t.Fatalf("read back: %v", err)
	}
	idx := -1
	for i, h := range recs[0] {
		if h == col {
			idx = i
		}
	}
	if idx < 0 {
		t.Fatalf("column %q not in header", col)
	}
	recs[1][idx] = val
	var b strings.Builder
	w := csv.NewWriter(&b)
	w.Comma = CSVComma
	if err := w.WriteAll(recs); err != nil {
		t.Fatalf("write: %v", err)
	}
	return b.String()
}

// publishedMinimal は「必須 2 欄(damage / knockdown_advantage)だけを埋めた、本登録として成立する最小の行」。
func publishedMinimal() Combo {
	return Combo{
		LocalID:            "p",
		CharacterCode:      "ryu",
		Damage:             ip(0),
		KnockdownAdvantage: ip(0),
		Steps:              []Step{{MoveCode: "5lp"}},
	}
}

func issuesOf(rr RowResult, col, code string) []Issue {
	var out []Issue
	for _, is := range rr.Issues {
		if is.Column == col && is.Code == code {
			out = append(out, is)
		}
	}
	return out
}

func TestDecodeRow_UncoveredBranches(t *testing.T) {
	cases := []struct {
		name       string
		csv        func(t *testing.T) string
		opts       Options
		wantStatus Status
		wantCol    string
		wantCode   string
		wantSev    Severity
		// wantComboNil は Status=Error のとき Combo が落ちることの確認。
		wantComboNil bool
		// absentCode は同じ行に出てはならないコード(列 wantCol の上で見る)。
		absentCode string
	}{
		{
			// validate.go:59-62(checkCellSizes) セルがバイト上限を超えると VAL-I01 の ERROR(行レベル)。
			name: "VAL-I01_CellOverMaxCellBytes_RowError",
			csv: func(t *testing.T) string {
				return csvWithCell(t, draftMinimal(Combo{CharacterCode: "ryu"}), ColMemo, strings.Repeat("a", 11))
			},
			opts:         Options{MaxCellBytes: 10},
			wantStatus:   StatusError,
			wantCol:      ColMemo,
			wantCode:     "VAL-I01",
			wantSev:      SeverityError,
			wantComboNil: true,
		},
		{
			// validate.go:73-75(decodeCharacter) character_code が空なら VAL-I05 の ERROR。
			name: "VAL-I05_EmptyCharacterCode_RowError",
			csv: func(t *testing.T) string {
				return csvWithCell(t, draftMinimal(Combo{CharacterCode: "ryu"}), ColCharacterCode, "")
			},
			wantStatus:   StatusError,
			wantCol:      ColCharacterCode,
			wantCode:     "VAL-I05",
			wantSev:      SeverityError,
			wantComboNil: true,
		},
		{
			// validate.go:127-130(checkOkiDRConsistency) 本登録で DR 版だけ true(非 DR 版は空)なら VAL-C11 の WARNING。行は取り込める。
			name: "VAL-C11_DRWithoutBase_PublishedWarning",
			csv: func(t *testing.T) string {
				c := publishedMinimal()
				c.OkiShimmyNeutralTechDR = bp(true)
				text, err := ExportCSV([]Combo{c})
				if err != nil {
					t.Fatalf("ExportCSV: %v", err)
				}
				return text
			},
			wantStatus: StatusWarning,
			wantCol:    ColOkiShimmyNeutralTechDR,
			wantCode:   "VAL-C11",
			wantSev:    SeverityWarning,
		},
		{
			// validate.go:191-193(decodeSituation) situation が JSON として不正なら VAL-I05 の ERROR。
			name: "VAL-I05_InvalidSituationJSON_RowError",
			csv: func(t *testing.T) string {
				return csvWithCell(t, draftMinimal(Combo{CharacterCode: "ryu"}), ColSituation, "{bad")
			},
			wantStatus:   StatusError,
			wantCol:      ColSituation,
			wantCode:     "VAL-I05",
			wantSev:      SeverityError,
			wantComboNil: true,
		},
		{
			// validate.go:206-209(decodeTags) tags が JSON 配列として読めなければ VAL-I05 の ERROR。
			name: "VAL-I05_InvalidTagsJSON_RowError",
			csv: func(t *testing.T) string {
				return csvWithCell(t, draftMinimal(Combo{CharacterCode: "ryu"}), ColTags, `[{"name":`)
			},
			wantStatus:   StatusError,
			wantCol:      ColTags,
			wantCode:     "VAL-I05",
			wantSev:      SeverityError,
			wantComboNil: true,
		},
		{
			// validate.go:234-238(decodeRecipe) recipe が JSON として読めなければ VAL-I05 の ERROR。
			// ★読めなかったときは VAL-C09(空レシピ)を重ねて出さない(decodeRecipe がその場で戻る)。
			name: "VAL-I05_InvalidRecipeJSON_RowErrorWithoutC09",
			csv: func(t *testing.T) string {
				return csvWithCell(t, draftMinimal(Combo{CharacterCode: "ryu"}), ColRecipe, `[{"move_code":`)
			},
			wantStatus:   StatusError,
			wantCol:      ColRecipe,
			wantCode:     "VAL-I05",
			wantSev:      SeverityError,
			wantComboNil: true,
			absentCode:   "VAL-C09",
		},
		{
			// validate.go:258-261(decodeRecipe) move_code も modifiers.type も空のステップは VAL-I05 の WARNING。行は取り込める。
			name: "VAL-I05_StepWithoutMoveCodeOrType_Warning",
			csv: func(t *testing.T) string {
				c := draftMinimal(Combo{CharacterCode: "ryu", Steps: []Step{{MoveCode: "5lp"}, {}}})
				text, err := ExportCSV([]Combo{c})
				if err != nil {
					t.Fatalf("ExportCSV: %v", err)
				}
				return text
			},
			wantStatus: StatusWarning,
			wantCol:    ColRecipe,
			wantCode:   "VAL-I05",
			wantSev:    SeverityWarning,
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			res, err := ParseAndValidate(tc.csv(t), tc.opts)
			if err != nil {
				t.Fatalf("ParseAndValidate: %v (行レベルの問題でファイルは拒否されない)", err)
			}
			if len(res.RowResults) != 1 {
				t.Fatalf("rows = %d, want 1", len(res.RowResults))
			}
			rr := res.RowResults[0]
			if rr.Status != tc.wantStatus {
				t.Errorf("status = %v, want %v (issues=%+v)", rr.Status, tc.wantStatus, rr.Issues)
			}
			got := issuesOf(rr, tc.wantCol, tc.wantCode)
			if len(got) != 1 {
				t.Fatalf("issues %s/%s = %+v, want exactly 1 (all=%+v)", tc.wantCol, tc.wantCode, got, rr.Issues)
			}
			if got[0].Severity != tc.wantSev {
				t.Errorf("severity = %v, want %v", got[0].Severity, tc.wantSev)
			}
			if tc.wantComboNil && rr.Combo != nil {
				t.Errorf("Status=Error の行は Combo を持たない: got %+v", rr.Combo)
			}
			if !tc.wantComboNil && rr.Combo == nil {
				t.Errorf("WARNING の行は Combo を持つ(取込候補のまま)")
			}
			if tc.absentCode != "" {
				if extra := issuesOf(rr, tc.wantCol, tc.absentCode); len(extra) != 0 {
					t.Errorf("%s は出ない(今の振る舞い): got %+v", tc.absentCode, extra)
				}
			}
		})
	}
}

// TestDecodeRow_C11_NotAppliedToDraft は VAL-C11 の対照: 同じフラグでも仮登録には C11 を出さない
// (DES-006 §2.2。上の VAL-C11 のケースが「本登録だから」鳴ったことの確認)。
func TestDecodeRow_C11_NotAppliedToDraft(t *testing.T) {
	c := draftMinimal(Combo{CharacterCode: "ryu", OkiShimmyNeutralTechDR: bp(true)})
	text, err := ExportCSV([]Combo{c})
	if err != nil {
		t.Fatalf("ExportCSV: %v", err)
	}
	res, err := ParseAndValidate(text, Options{})
	if err != nil {
		t.Fatalf("ParseAndValidate: %v", err)
	}
	if got := issuesOf(res.RowResults[0], ColOkiShimmyNeutralTechDR, "VAL-C11"); len(got) != 0 {
		t.Errorf("仮登録に C11 は出ない: got %+v", got)
	}
}
