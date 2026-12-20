package playercompare_test

import (
	"context"
	"errors"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	pcrepo "github.com/plexiblinp/tacpendium/internal/repository/playercompare"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	pcsvc "github.com/plexiblinp/tacpendium/internal/service/playercompare"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// M67-01 §4.3: VAL-PC01〜06 の境目 ・利用者スコープ ・往復(GET の中身をそのまま PUT できる)。

func ptr[T any](v T) *T { return &v }

func newService(t *testing.T) (pcsvc.Service, int64) {
	t.Helper()
	db := dbtest.Setup(t)
	userB := dbtest.Insert(t, db, "users", dbtest.Cols{"name": "M67-01 B"})
	return pcsvc.New(pcrepo.New(db), &combosvc.CharacterAdapter{DB: db}), userB
}

func issues(t *testing.T, err error) []validation.ValidationIssue {
	t.Helper()
	var vErr *pcsvc.ValidationFailedError
	if !errors.As(err, &vErr) {
		t.Fatalf("err = %v, want ValidationFailedError", err)
	}
	return vErr.Result.Issues
}

func hasIssue(list []validation.ValidationIssue, code, field string) bool {
	for _, is := range list {
		if is.Code == code && is.Field == field && is.Severity == validation.SeverityError {
			return true
		}
	}
	return false
}

func oneTarget() []model.PlayerCompareTargetInput {
	return []model.PlayerCompareTargetInput{{Tier: model.PlayerCompareTierEqual}}
}

func TestValidation_Boundaries(t *testing.T) {
	svc, userB := newService(t)
	ctx := context.Background()
	max := strings.Repeat("あ", model.MaxPlayerCompareTextLength)
	over := max + "い"

	items := func(kind string, n int) []model.PlayerCompareItemInput {
		out := make([]model.PlayerCompareItemInput, n)
		for i := range out {
			out[i] = model.PlayerCompareItemInput{GroupKind: kind, Text: "x"}
		}
		return out
	}
	targets := func(n int) []model.PlayerCompareTargetInput {
		out := make([]model.PlayerCompareTargetInput, n)
		for i := range out {
			out[i] = model.PlayerCompareTargetInput{Tier: model.PlayerCompareTierAbove}
		}
		return out
	}
	axes := func(n int) []model.PlayerCompareAxisInput {
		out := make([]model.PlayerCompareAxisInput, n)
		for i := range out {
			out[i] = model.PlayerCompareAxisInput{Name: "軸"}
		}
		return out
	}

	ok := []struct {
		name string
		in   model.PlayerCompareSessionInput
	}{
		{"空の記録", model.PlayerCompareSessionInput{}},
		{"字数ちょうど 2000", model.PlayerCompareSessionInput{
			Title: &max, OpponentCategory: &max, SelfState: &max,
			Targets: []model.PlayerCompareTargetInput{{Tier: model.PlayerCompareTierPro, Name: &max, ExternalID: &max, State: &max,
				Items: []model.PlayerCompareItemInput{{GroupKind: model.PlayerCompareGroupCan, Text: max}}}},
			Axes: []model.PlayerCompareAxisInput{{Name: max, Values: []model.PlayerCompareAxisValueInput{{TargetIndex: ptr(0), Text: &max}}}},
		}},
		{"相手 20 ・軸 20", model.PlayerCompareSessionInput{Targets: targets(20), Axes: axes(20)}},
		{"項目 50 ・50(グループごと)", model.PlayerCompareSessionInput{Targets: []model.PlayerCompareTargetInput{{
			Tier:  model.PlayerCompareTierBelow,
			Items: append(items(model.PlayerCompareGroupCan, 50), items(model.PlayerCompareGroupCannot, 50)...),
		}}}},
		{"在るキャラ", model.PlayerCompareSessionInput{SelfCharacterID: ptr(int64(1)), OpponentCharacterID: ptr(int64(1))}},
	}
	for _, tc := range ok {
		t.Run("ok/"+tc.name, func(t *testing.T) {
			if _, err := svc.Create(ctx, userB, tc.in); err != nil {
				t.Errorf("Create: %v", err)
			}
		})
	}

	ng := []struct {
		name  string
		in    model.PlayerCompareSessionInput
		code  string
		field string
	}{
		{"tier が空", model.PlayerCompareSessionInput{Targets: []model.PlayerCompareTargetInput{{Tier: ""}}}, pcsvc.CodePC01Enum, "targets[0].tier"},
		{"tier が知らない値", model.PlayerCompareSessionInput{Targets: []model.PlayerCompareTargetInput{{Tier: model.PlayerCompareTierPro}, {Tier: "two_above"}}}, pcsvc.CodePC01Enum, "targets[1].tier"},
		{"groupKind が知らない値", model.PlayerCompareSessionInput{Targets: []model.PlayerCompareTargetInput{{Tier: model.PlayerCompareTierPro,
			Items: []model.PlayerCompareItemInput{{GroupKind: "maybe", Text: "x"}}}}}, pcsvc.CodePC01Enum, "targets[0].items[0].groupKind"},
		{"題 2001", model.PlayerCompareSessionInput{Title: &over}, pcsvc.CodePC02TextLength, "title"},
		{"カテゴリ 2001", model.PlayerCompareSessionInput{OpponentCategory: &over}, pcsvc.CodePC02TextLength, "opponentCategory"},
		{"状態 2001", model.PlayerCompareSessionInput{SelfState: &over}, pcsvc.CodePC02TextLength, "selfState"},
		{"相手の名前 2001", model.PlayerCompareSessionInput{Targets: []model.PlayerCompareTargetInput{{Tier: model.PlayerCompareTierPro, Name: &over}}}, pcsvc.CodePC02TextLength, "targets[0].name"},
		{"相手の ID 2001", model.PlayerCompareSessionInput{Targets: []model.PlayerCompareTargetInput{{Tier: model.PlayerCompareTierPro, ExternalID: &over}}}, pcsvc.CodePC02TextLength, "targets[0].externalId"},
		{"相手の状態 2001", model.PlayerCompareSessionInput{Targets: []model.PlayerCompareTargetInput{{Tier: model.PlayerCompareTierPro, State: &over}}}, pcsvc.CodePC02TextLength, "targets[0].state"},
		{"項目の文 2001", model.PlayerCompareSessionInput{Targets: []model.PlayerCompareTargetInput{{Tier: model.PlayerCompareTierPro,
			Items: []model.PlayerCompareItemInput{{GroupKind: model.PlayerCompareGroupCan, Text: over}}}}}, pcsvc.CodePC02TextLength, "targets[0].items[0].text"},
		{"軸の名前 2001", model.PlayerCompareSessionInput{Axes: []model.PlayerCompareAxisInput{{Name: over}}}, pcsvc.CodePC02TextLength, "axes[0].name"},
		{"評価の文 2001", model.PlayerCompareSessionInput{Targets: oneTarget(),
			Axes: []model.PlayerCompareAxisInput{{Name: "軸", Values: []model.PlayerCompareAxisValueInput{{TargetIndex: ptr(0), Text: &over}}}}}, pcsvc.CodePC02TextLength, "axes[0].values[0].text"},
		{"自キャラが無い", model.PlayerCompareSessionInput{SelfCharacterID: ptr(int64(999999))}, pcsvc.CodePC03Character, "selfCharacterId"},
		{"相手キャラが無い", model.PlayerCompareSessionInput{OpponentCharacterID: ptr(int64(999999))}, pcsvc.CodePC03Character, "opponentCharacterId"},
		{"キャラ id 0", model.PlayerCompareSessionInput{SelfCharacterID: ptr(int64(0))}, pcsvc.CodePC03Character, "selfCharacterId"},
		{"項目の文が空白だけ", model.PlayerCompareSessionInput{Targets: []model.PlayerCompareTargetInput{{Tier: model.PlayerCompareTierPro,
			Items: []model.PlayerCompareItemInput{{GroupKind: model.PlayerCompareGroupCan, Text: " 　"}}}}}, pcsvc.CodePC04Empty, "targets[0].items[0].text"},
		{"軸の名前が空", model.PlayerCompareSessionInput{Axes: []model.PlayerCompareAxisInput{{Name: ""}}}, pcsvc.CodePC04Empty, "axes[0].name"},
		{"相手 21", model.PlayerCompareSessionInput{Targets: targets(21)}, pcsvc.CodePC05Count, "targets"},
		{"軸 21", model.PlayerCompareSessionInput{Axes: axes(21)}, pcsvc.CodePC05Count, "axes"},
		{"項目 51(can)", model.PlayerCompareSessionInput{Targets: []model.PlayerCompareTargetInput{{Tier: model.PlayerCompareTierPro,
			Items: items(model.PlayerCompareGroupCan, 51)}}}, pcsvc.CodePC05Count, "targets[0].items"},
		{"項目 51(cannot)", model.PlayerCompareSessionInput{Targets: []model.PlayerCompareTargetInput{oneTarget()[0], {Tier: model.PlayerCompareTierPro,
			Items: items(model.PlayerCompareGroupCannot, 51)}}}, pcsvc.CodePC05Count, "targets[1].items"},
		{"評価の targetIndex が無い", model.PlayerCompareSessionInput{Targets: oneTarget(),
			Axes: []model.PlayerCompareAxisInput{{Name: "軸", Values: []model.PlayerCompareAxisValueInput{{Text: ptr("x")}}}}}, pcsvc.CodePC06AxisValueTarget, "axes[0].values[0].targetIndex"},
		{"評価の targetIndex が範囲の外", model.PlayerCompareSessionInput{Targets: oneTarget(),
			Axes: []model.PlayerCompareAxisInput{{Name: "軸", Values: []model.PlayerCompareAxisValueInput{{TargetIndex: ptr(1), Text: ptr("x")}}}}}, pcsvc.CodePC06AxisValueTarget, "axes[0].values[0].targetIndex"},
		{"評価の targetIndex が負", model.PlayerCompareSessionInput{Targets: oneTarget(),
			Axes: []model.PlayerCompareAxisInput{{Name: "軸", Values: []model.PlayerCompareAxisValueInput{{TargetIndex: ptr(-1), Text: ptr("x")}}}}}, pcsvc.CodePC06AxisValueTarget, "axes[0].values[0].targetIndex"},
		{"同じ軸で同じ相手が 2 回", model.PlayerCompareSessionInput{Targets: oneTarget(),
			Axes: []model.PlayerCompareAxisInput{{Name: "軸", Values: []model.PlayerCompareAxisValueInput{
				{TargetIndex: ptr(0), Text: ptr("x")}, {TargetIndex: ptr(0), Text: ptr("y")}}}}}, pcsvc.CodePC06AxisValueTarget, "axes[0].values[1].targetIndex"},
	}
	for _, tc := range ng {
		t.Run("ng/"+tc.name, func(t *testing.T) {
			_, err := svc.Create(ctx, userB, tc.in)
			list := issues(t, err)
			if !hasIssue(list, tc.code, tc.field) {
				t.Errorf("issues = %+v, want %s at %s", list, tc.code, tc.field)
			}
		})
	}

	// 検査で落ちたものは 1 件も作られていない(ok の 5 件だけ)。
	list, err := svc.List(ctx, userB, pcrepo.ListFilter{})
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	if list.Total != len(ok) {
		t.Errorf("作られた記録 = %d, want %d", list.Total, len(ok))
	}
}

// 件数(VAL-PC05)で落ちたら、ほかの検査は走らせない(大きな本文を走査しない)。
func TestValidation_CountStopsEarly(t *testing.T) {
	svc, userB := newService(t)
	in := model.PlayerCompareSessionInput{Title: ptr(strings.Repeat("x", model.MaxPlayerCompareTextLength+1))}
	for i := 0; i < model.MaxPlayerCompareTargets+1; i++ {
		in.Targets = append(in.Targets, model.PlayerCompareTargetInput{Tier: "bad"})
	}
	list := issues(t, func() error { _, err := svc.Create(context.Background(), userB, in); return err }())
	if len(list) != 1 || list[0].Code != pcsvc.CodePC05Count {
		t.Errorf("issues = %+v, want VAL-PC05 だけ", list)
	}
}

func TestCreateReplace_NormalizeAndRoundTrip(t *testing.T) {
	svc, userB := newService(t)
	ctx := context.Background()
	empty := ""
	created, err := svc.Create(ctx, userB, model.PlayerCompareSessionInput{
		Title: &empty, OpponentCategory: &empty, SelfState: ptr("当時"),
		Targets: []model.PlayerCompareTargetInput{
			{Tier: model.PlayerCompareTierEqual, Name: &empty, ExternalID: ptr("ID-1"),
				Items: []model.PlayerCompareItemInput{{GroupKind: model.PlayerCompareGroupCan, Text: "  前後の空白は残す  "}}},
			{Tier: model.PlayerCompareTierPro},
		},
		Axes: []model.PlayerCompareAxisInput{{Name: "軸", Values: []model.PlayerCompareAxisValueInput{
			{TargetIndex: ptr(0), Text: ptr("評価")},
			{TargetIndex: ptr(1), Text: &empty}, // 空のセル＝行を持たない
		}}},
	})
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	if created.Title != nil || created.OpponentCategory != nil || *created.SelfState != "当時" {
		t.Errorf("空文字は NULL: %+v", created)
	}
	// 応答は Tier の並び(pro が先)。評価の targetIndex は応答の並びでの添字。
	if created.Targets[0].Tier != model.PlayerCompareTierPro || created.Targets[1].Name != nil || *created.Targets[1].ExternalID != "ID-1" {
		t.Errorf("相手 = %+v", created.Targets)
	}
	if created.Targets[1].Items[0].Text != "  前後の空白は残す  " {
		t.Errorf("項目の文は生のまま: %q", created.Targets[1].Items[0].Text)
	}
	vals := created.Axes[0].Values
	if len(vals) != 1 || vals[0].TargetIndex != 1 || *vals[0].Text != "評価" {
		t.Errorf("評価 = %+v", vals)
	}

	// GET の中身を本文へ写してそのまま PUT すると、中身は変わらない(id は振り直し)。
	got, err := svc.Get(ctx, userB, created.ID)
	if err != nil {
		t.Fatalf("Get: %v", err)
	}
	in := model.PlayerCompareSessionInput{Title: got.Title, SelfCharacterID: got.SelfCharacterID, OpponentCharacterID: got.OpponentCharacterID,
		OpponentCategory: got.OpponentCategory, SelfState: got.SelfState}
	for _, tg := range got.Targets {
		ti := model.PlayerCompareTargetInput{Tier: tg.Tier, Name: tg.Name, ExternalID: tg.ExternalID, State: tg.State}
		for _, it := range tg.Items {
			ti.Items = append(ti.Items, model.PlayerCompareItemInput{GroupKind: it.GroupKind, Text: it.Text})
		}
		in.Targets = append(in.Targets, ti)
	}
	for _, a := range got.Axes {
		ai := model.PlayerCompareAxisInput{Name: a.Name}
		for _, v := range a.Values {
			ai.Values = append(ai.Values, model.PlayerCompareAxisValueInput{TargetIndex: ptr(v.TargetIndex), Text: v.Text})
		}
		in.Axes = append(in.Axes, ai)
	}
	replaced, err := svc.Replace(ctx, userB, created.ID, in)
	if err != nil {
		t.Fatalf("Replace: %v", err)
	}
	if len(replaced.Targets) != 2 || replaced.Targets[0].Tier != model.PlayerCompareTierPro ||
		replaced.Targets[1].Items[0].Text != got.Targets[1].Items[0].Text ||
		len(replaced.Axes[0].Values) != 1 || replaced.Axes[0].Values[0].TargetIndex != 1 {
		t.Errorf("往復で中身が変わった: got=%+v replaced=%+v", got, replaced)
	}
}

func TestUserScope_NotFound(t *testing.T) {
	svc, userB := newService(t)
	ctx := context.Background()
	created, err := svc.Create(ctx, userB, model.PlayerCompareSessionInput{Title: ptr("B の")})
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	const userA = 1
	if _, err := svc.Get(ctx, userA, created.ID); !errors.Is(err, pcsvc.ErrNotFound) {
		t.Errorf("Get err = %v, want ErrNotFound", err)
	}
	if _, err := svc.Replace(ctx, userA, created.ID, model.PlayerCompareSessionInput{}); !errors.Is(err, pcsvc.ErrNotFound) {
		t.Errorf("Replace err = %v, want ErrNotFound", err)
	}
	if err := svc.Delete(ctx, userA, created.ID); !errors.Is(err, pcsvc.ErrNotFound) {
		t.Errorf("Delete err = %v, want ErrNotFound", err)
	}
	// ★検査で落ちる本文でも、先に検査が走る(400)。存在の有無は検査の後に分かる。
	if _, err := svc.Replace(ctx, userA, created.ID, model.PlayerCompareSessionInput{Axes: []model.PlayerCompareAxisInput{{}}}); err == nil {
		t.Errorf("検査で落ちるはずの本文が通った")
	}
	if err := svc.Delete(ctx, userB, created.ID); err != nil {
		t.Errorf("Delete(持ち主): %v", err)
	}
}

// 値域の外のグループが 2 つ以上あって、どれも上限を超えるとき、VAL-PC05 の issues[] の順は
// 決まっている(辞書順。map の走査順で揺れない＝レビュー 中-2)。
func TestValidation_CountIssueOrderIsDeterministic(t *testing.T) {
	svc, userB := newService(t)
	var items []model.PlayerCompareItemInput
	for _, g := range []string{"zz", "aa", "mm"} {
		for i := 0; i <= model.MaxPlayerCompareItemsPerGroup; i++ {
			items = append(items, model.PlayerCompareItemInput{GroupKind: g, Text: "x"})
		}
	}
	in := model.PlayerCompareSessionInput{Targets: []model.PlayerCompareTargetInput{{Tier: model.PlayerCompareTierPro, Items: items}}}
	for run := 0; run < 20; run++ {
		_, err := svc.Create(context.Background(), userB, in)
		list := issues(t, err)
		if len(list) != 3 {
			t.Fatalf("issues = %+v, want 3 件", list)
		}
		for i, g := range []string{`"aa"`, `"mm"`, `"zz"`} {
			if list[i].Code != pcsvc.CodePC05Count || !strings.Contains(list[i].Message, g) {
				t.Fatalf("run %d: issues[%d] = %+v, want グループ %s", run, i, list[i], g)
			}
		}
	}
}
