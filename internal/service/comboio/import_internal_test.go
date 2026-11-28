package comboio

import (
	"encoding/json"
	"reflect"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/service/comboio/csvcore"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// M52-02(分割の前の安全網): import.go の小ヘルパの「今の振る舞い」を直接固定する。
// ★取込の入口(ParsePreview / Commit)経由で通らない分岐があるため、内部テストにした
// (例＝isOnlySetupDuplicateError の空の vr は、呼び手が HasError() の後でしか呼ばない)。
// ★名前は推測で付けた(指示書 §9.2)。

func TestValidationText_EmptyAndJoined(t *testing.T) {
	if got := validationText(validation.ValidationResult{}); got != "(詳細なし)" {
		t.Errorf("empty = %q, want (詳細なし)", got)
	}

	var warnOnly validation.ValidationResult
	warnOnly.AddWarning("VAL-W", "f", "警告だけ")
	if got := validationText(warnOnly); got != "(詳細なし)" {
		t.Errorf("WARNING だけなら ERROR 0 件として扱う: got %q", got)
	}

	var vr validation.ValidationResult
	vr.AddError("VAL-A", "f1", "一つ目")
	vr.AddWarning("VAL-W", "f2", "警告は載らない")
	vr.AddError("VAL-B", "f3", "二つ目")
	// ★field は載らない。コードと文言を "; " で連結する(追加順)。
	if got, want := validationText(vr), "[VAL-A] 一つ目; [VAL-B] 二つ目"; got != want {
		t.Errorf("joined = %q, want %q", got, want)
	}
}

func TestIsOnlySetupDuplicateError(t *testing.T) {
	onlyS04 := validation.ValidationResult{}
	onlyS04.AddError(setupsvc.CodeS04Duplicate, "steps", "dup")

	mixed := validation.ValidationResult{}
	mixed.AddError(setupsvc.CodeS04Duplicate, "steps", "dup")
	mixed.AddError("VAL-S06", "name", "name empty")

	warnOnly := validation.ValidationResult{}
	warnOnly.AddWarning(setupsvc.CodeS04Duplicate, "steps", "dup as warning")

	cases := []struct {
		name string
		vr   validation.ValidationResult
		want bool
	}{
		{"ERROR 0 件は false(呼び手経由では到達しない)", validation.ValidationResult{}, false},
		{"S04 の WARNING だけは ERROR 0 件なので false", warnOnly, false},
		{"S04 だけなら true(graceful skip)", onlyS04, true},
		{"S04 と他の ERROR の併発は false(failed 優先)", mixed, false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := isOnlySetupDuplicateError(tc.vr); got != tc.want {
				t.Errorf("got %v, want %v", got, tc.want)
			}
		})
	}
}

func TestResolveSetupParent(t *testing.T) {
	created := map[string]int64{"p1": 10, "7": 99}
	// ★M57-01 F-01: 同じ CSV のコンボ行に現れる local_id(エラー行 ・未選択行を含む)。
	csvLocals := map[string]bool{"p1": true, "7": true, "63": true, "draft": true}

	cases := []struct {
		name   string
		local  string
		wantID int64
		want   parentResolution
	}{
		{"同一バッチの local_id", "p1", 10, parentResolved},
		// ★数値でも同一バッチの local_id が優先される(先に map を引く)。
		{"数値の local_id は同一バッチを優先", "7", 99, parentResolved},
		{"同じ CSV に現れない数値は既存コンボ ID とみなす", "42", 42, parentResolved},
		// ★M57-01 F-01: 同じ CSV に現れるのに作られていない値は、数値でも既存コンボとみなさない。
		//   (着手前は 63 を既存コンボ id=63 とみなしていた＝本テストの旧期待)。
		{"同じ CSV に現れて作られていない数値は解決しない", "63", 0, parentNotImported},
		{"同じ CSV に現れて作られていない非数値も同じ", "draft", 0, parentNotImported},
		{"非数値で未作成は解決不能", "ghost", 0, parentUnresolved},
		{"空は解決不能", "", 0, parentUnresolved},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			id, got := resolveSetupParent(tc.local, created, csvLocals)
			if id != tc.wantID || got != tc.want {
				t.Errorf("got (%d,%v), want (%d,%v)", id, got, tc.wantID, tc.want)
			}
		})
	}
}

func TestToModelModifiers(t *testing.T) {
	if got := toModelModifiers(csvcore.Modifiers{}); got != nil {
		t.Errorf("全て空なら nil: got %+v", got)
	}
	cases := []struct {
		name string
		in   csvcore.Modifiers
		want *model.Modifiers
	}{
		{"flags だけ", csvcore.Modifiers{Flags: []string{"just"}}, &model.Modifiers{Flags: []string{"just"}}},
		{"notes だけ", csvcore.Modifiers{Notes: "目押し"}, &model.Modifiers{Notes: "目押し"}},
		{"type だけ", csvcore.Modifiers{Type: "parry_drive_rush"}, &model.Modifiers{Type: "parry_drive_rush"}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := toModelModifiers(tc.in); !reflect.DeepEqual(got, tc.want) {
				t.Errorf("got %+v, want %+v", got, tc.want)
			}
		})
	}
}

func TestRawToPtr(t *testing.T) {
	if got := rawToPtr(nil); got != nil {
		t.Errorf("nil → nil: got %q", *got)
	}
	if got := rawToPtr(json.RawMessage{}); got != nil {
		t.Errorf("空 → nil: got %q", *got)
	}
	// ★"null" は JSON の null として文字列のまま保持する(DB NULL にはしない)。
	for _, in := range []string{`{"a":1}`, `null`} {
		got := rawToPtr(json.RawMessage(in))
		if got == nil || *got != in {
			t.Errorf("rawToPtr(%s) = %v, want %q", in, got, in)
		}
	}
}
