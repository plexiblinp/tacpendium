package setplay

import (
	"context"
	"database/sql"
	"math/rand"
	"reflect"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	setplayrepo "github.com/plexiblinp/tacpendium/internal/repository/setplay"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// 本ファイルは M54-03(監査 F-02)の 2 つの変更を固定する。
//
//  1. searchDepth の上限側の枝刈り——**結果(行の集合と順)を変えない**こと。
//     upperPruneEnabled を切り替えて、枝刈りの有無で出力が同一であることを確かめる。
//  2. 探索の節数の上限(Options.MaxNodes ／ サービスの engineNodeCap)——到達したら止まり、
//     それまでに見つかった行を返し、サービスは truncated ＋ TruncatedReasonSearchLimit を返すこと。

// withUpperPrune は枝刈りの有無を切り替えて f を回し、元へ戻す。
func withUpperPrune(t *testing.T, on bool, f func()) {
	t.Helper()
	orig := upperPruneEnabled
	upperPruneEnabled = on
	defer func() { upperPruneEnabled = orig }()
	f()
}

// --- 1. 枝刈りの有無で結果が同一(合成の入力) ---

// 乱数(固定のシード)で作った候補 ・KA ・受理帯 ・設定の組で、エンジンの出力が枝刈りの有無で同一。
// 受理帯は meaty(NMin ・Active)と一般の帯(Band。負の Lo ・幅 0 を含む)の両方を作る。
func TestUpperPrune_SameResults_Synthetic(t *testing.T) {
	rng := rand.New(rand.NewSource(5403))
	const cases = 3000
	pruned := 0
	for c := 0; c < cases; c++ {
		n := rng.Intn(9) // 0 ＝空の候補も含める
		moves := make([]Move, n)
		for i := range moves {
			moves[i] = Move{Name: string(rune('a' + i)), TotalFrames: 2 + rng.Intn(29)}
		}
		target := Target{Name: "t", Startup: 1 + rng.Intn(20), Active: 1 + rng.Intn(8)}
		opt := Options{
			AllowRepeat: rng.Intn(2) == 0,
			MaxFillers:  1 + rng.Intn(6),
			NMin:        rng.Intn(4),
		}
		ka := rng.Intn(120)
		if rng.Intn(6) == 0 {
			// MaxFillers 0(上限なし)。手数が予算 ÷ 最短まで伸びるため、KA を小さく抑える。
			opt.MaxFillers = 0
			ka = rng.Intn(30)
		}
		if rng.Intn(3) == 0 {
			opt.MaxResults = 1 + rng.Intn(20) // MaxResults で止まる位置も変わらないこと
		}
		if rng.Intn(3) == 0 {
			lo := -3 + rng.Intn(10)
			opt.Band = &NBand{Lo: lo, Hi: lo + rng.Intn(6)}
		}

		var want, got []Suggestion
		var wantStats, gotStats SearchStats
		var wantErr, gotErr error
		withUpperPrune(t, false, func() {
			want, wantStats, wantErr = SuggestContextWithStats(context.Background(), ka, moves, target, opt)
		})
		withUpperPrune(t, true, func() {
			got, gotStats, gotErr = SuggestContextWithStats(context.Background(), ka, moves, target, opt)
		})
		if (wantErr == nil) != (gotErr == nil) {
			t.Fatalf("case %d: 誤りの有無が変わった: off=%v on=%v", c, wantErr, gotErr)
		}
		if !reflect.DeepEqual(got, want) {
			t.Fatalf("case %d: 枝刈りで結果が変わった: ka=%d moves=%v target=%+v opt=%+v band=%v\n off=%d 件 on=%d 件",
				c, ka, moves, target, opt, opt.Band, len(want), len(got))
		}
		if gotStats.Nodes > wantStats.Nodes {
			t.Fatalf("case %d: 枝刈りで節が増えた: off=%d on=%d", c, wantStats.Nodes, gotStats.Nodes)
		}
		if gotStats.Nodes < wantStats.Nodes {
			pruned++
		}
	}
	// 比べが空振りしていない(枝刈りが実際に効いた入力を含む)ことも主張する。
	if pruned == 0 {
		t.Fatal("枝刈りが効いた入力が 1 つも無い(比べになっていない)")
	}
	t.Logf("%d 件中 %d 件で枝刈りが節を減らした(結果はすべて同一)", cases, pruned)
}

// --- 1. 枝刈りの有無で結果が同一(実データ) ---

// suggestDB は seed を当てた DB と、キャラの code → id の対応を返す。
func suggestDB(t *testing.T) (*sql.DB, func(code string) int64) {
	t.Helper()
	db := dbtest.Setup(t)
	return db, func(code string) int64 {
		t.Helper()
		var id int64
		if err := db.QueryRow(`SELECT id FROM characters WHERE code = ?`, code).Scan(&id); err != nil {
			t.Fatalf("character %q: %v", code, err)
		}
		return id
	}
}

// realService は実データ(seed)のキャラ ・KA のコンボに対する Service を返す。
func realService(db *sql.DB, characterID int64, ka int) Service {
	combo := &model.Combo{ID: 1, CharacterID: characterID, KnockdownAdvantage: &ka}
	return NewService(&fakeComboReader{combo: combo}, setplayrepo.New(db), &fakeDup{adopted: map[string]bool{}})
}

// defaultTargetTypesForTest は API の既定(target_types 省略時)と同じ種別である。
func defaultTargetTypesForTest() []string {
	return []string{TargetTypeNormal, TargetTypeUnique, TargetTypeSpecialProjectile}
}

// engineRun は 1 回のエンジンの呼び出し(当てる技 1 つ。繋ぎだけモードは 1 回)の入力である。
type engineRun struct {
	target Target
	opt    Options
}

// realEngineRuns は実データのキャラ ・KA ・モードについて、サービスがエンジンへ渡すのと同じ入力を作る。
// ★入力の作り方は本番の関数(loadSuggestMaterial ・collectTargets ・targetOptions)をそのまま使う。
// 繋ぎだけモードの入力は suggestFillerOnly と同じ形(発生 Remain+1 ・持続 1 のダミー ・NMin 1)を、Remain 0 で作る
// (Remain 0 は API の値域内。画面の既定 FILLER_REMAIN_DEFAULT = 4 ではない)。
func realEngineRuns(t *testing.T, db *sql.DB, characterID int64, ka int, mode string) ([]Move, []engineRun) {
	t.Helper()
	s := &service{moveReader: setplayrepo.New(db)}
	mat, err := s.loadSuggestMaterial(context.Background(), characterID, ka)
	if err != nil {
		t.Fatal(err)
	}
	opt := DefaultOptions()
	opt.MaxResults = engineSafetyCap
	opt.MaxNodes = engineNodeCap
	if mode == ModeFiller {
		opt.NMin = 1
		return mat.fillers, []engineRun{{target: Target{Name: fillerOnlyTargetCode, Startup: 1, Active: 1}, opt: opt}}
	}
	params := SuggestParams{TargetTypes: defaultTargetTypesForTest(), Mode: mode}
	var runs []engineRun
	for _, tc := range collectTargets(mat.cands, mat.parentsByChild, params) {
		target := Target{Name: tc.Code, Startup: *tc.Startup, Active: *tc.Active}
		runs = append(runs, engineRun{target: target, opt: targetOptions(opt, mode, params, target.Active)})
	}
	return mat.fillers, runs
}

// 実データで、エンジンの出力(当てる技ごとの行の集合と順)が枝刈りの有無で同一。
//
// ★エンジンの段で比べる——枝刈りが変えうるのはエンジンの出力だけであり、後段(行の組み立て ・仕上げ ・
// 並べ替え)は同じ入力に同じ出力を返す。後段まで含めた比べは下の _EndToEnd が 1 つの入力で見る
// (後段まで含めて全入力を比べると 40 秒を超え、Go の全数の時間を倍以上にするため)。
// ★代表のキャラに絞る(指示書 §4.3)——リュウ(監査で計測したキャラ)／キャミィ(KA ≤ 150 で
// 枝刈りなしの探索がいちばん重い)／キンバリー(次に重い群)。全キャラにしないのは、枝刈りなしの側が
// KA ≤ 150 でも 1 キャラ 0.2〜0.7 秒かかるため。全 32 キャラ × 3 モード × KA 0〜200 の比べ
// (エンジン 11,058 回すべて同一)は docs/progress/M54-03-completion-report.md に貼ってある。
// ★KA は 150 まで。枝刈りなしの KA 200 は 1 キャラで数十秒かかる。
func TestUpperPrune_SameResults_RealData(t *testing.T) {
	if testing.Short() {
		t.Skip("実データの比べは -short では回さない")
	}
	db, charID := suggestDB(t)
	compared := 0
	for _, code := range []string{"ryu", "cammy", "kimberly"} {
		for _, mode := range []string{ModeMeaty, ModeGap, ModeFiller} {
			for _, ka := range []int{0, 30, 60, 90, 120, 150} {
				fillers, runs := realEngineRuns(t, db, charID(code), ka, mode)
				for _, r := range runs {
					var want, got []Suggestion
					var wantSt, gotSt SearchStats
					var wantErr, gotErr error
					withUpperPrune(t, false, func() {
						want, wantSt, wantErr = SuggestContextWithStats(context.Background(), ka, fillers, r.target, r.opt)
					})
					withUpperPrune(t, true, func() {
						got, gotSt, gotErr = SuggestContextWithStats(context.Background(), ka, fillers, r.target, r.opt)
					})
					if (wantErr == nil) != (gotErr == nil) {
						t.Fatalf("%s %s KA %d %s: 誤り off=%v on=%v", code, mode, ka, r.target.Name, wantErr, gotErr)
					}
					// 比べた入力で節数の上限に当たっていない(当たる入力は比べの対象外＝§4.3)。
					if wantSt.NodeCapReached || gotSt.NodeCapReached {
						t.Fatalf("%s %s KA %d %s: 節数の上限に当たった(比べの対象にできない)", code, mode, ka, r.target.Name)
					}
					if !reflect.DeepEqual(got, want) {
						t.Errorf("%s %s KA %d %s: 枝刈りで結果が変わった(off=%d 件 on=%d 件)", code, mode, ka, r.target.Name, len(want), len(got))
					}
					compared++
				}
			}
		}
	}
	t.Logf("エンジン %d 回を比べた(すべて同一)", compared)
}

// 後段まで含めた SuggestForCombo の出力全体(行 ・順 ・印 ・件数 ・打ち切り)も、枝刈りの有無で同一。
// 1 つの入力(リュウ ・重ねる ・KA 90 ＝普段の大きさ)で見る。
func TestUpperPrune_SameResults_EndToEnd(t *testing.T) {
	if testing.Short() {
		t.Skip("実データの比べは -short では回さない")
	}
	db, charID := suggestDB(t)
	svc := realService(db, charID("ryu"), 90)
	params := SuggestParams{TargetTypes: defaultTargetTypesForTest(), Mode: ModeMeaty}
	var want, got *SuggestResult
	var wantErr, gotErr error
	withUpperPrune(t, false, func() { want, wantErr = svc.SuggestForCombo(context.Background(), 1, params) })
	withUpperPrune(t, true, func() { got, gotErr = svc.SuggestForCombo(context.Background(), 1, params) })
	if wantErr != nil || gotErr != nil {
		t.Fatalf("誤り off=%v on=%v", wantErr, gotErr)
	}
	if len(want.Proposals) == 0 || want.TruncatedReason != "" {
		t.Fatalf("比べにならない入力: 行 %d ・理由 %q", len(want.Proposals), want.TruncatedReason)
	}
	if !reflect.DeepEqual(got, want) {
		t.Errorf("枝刈りで SuggestForCombo の出力が変わった(off 総数 %d ・on 総数 %d)", want.TotalFound, got.TotalFound)
	}
}

// --- 2. 節数の上限(エンジン) ---

// 上限ちょうどなら止まらず結果は上限なしと同じ。1 つ少ないと止まり、返る行は上限なしの行の先頭部分である。
func TestMaxNodes_Boundary(t *testing.T) {
	moves, target, opt := engineHeavyInput()
	const ka = 80
	full, fullStats, err := SuggestContextWithStats(context.Background(), ka, moves, target, opt)
	if err != nil {
		t.Fatal(err)
	}
	if fullStats.NodeCapReached {
		t.Fatal("上限なしで NodeCapReached が立った")
	}
	if len(full) == 0 || fullStats.Nodes < 100 {
		t.Fatalf("入力が軽すぎて境界を見られない: 行 %d ・節 %d", len(full), fullStats.Nodes)
	}

	opt.MaxNodes = fullStats.Nodes
	exact, exactStats, err := SuggestContextWithStats(context.Background(), ka, moves, target, opt)
	if err != nil {
		t.Fatal(err)
	}
	if exactStats.NodeCapReached || !reflect.DeepEqual(exact, full) {
		t.Errorf("上限ちょうど(%d)で止まった ／ 結果が変わった: reached=%v 行 %d / %d", opt.MaxNodes, exactStats.NodeCapReached, len(exact), len(full))
	}

	opt.MaxNodes = fullStats.Nodes - 1
	cut, cutStats, err := SuggestContextWithStats(context.Background(), ka, moves, target, opt)
	if err != nil {
		t.Fatalf("上限に当たったときは誤りにしない: %v", err)
	}
	if !cutStats.NodeCapReached {
		t.Errorf("上限 %d(全体 %d 節)で NodeCapReached が立たない", opt.MaxNodes, fullStats.Nodes)
	}
	if cutStats.Nodes > opt.MaxNodes {
		t.Errorf("上限を超えて節を訪れた: %d > %d", cutStats.Nodes, opt.MaxNodes)
	}
	if len(cut) > len(full) || !reflect.DeepEqual(cut, full[:len(cut)]) {
		t.Errorf("上限で止めた行が、上限なしの行の先頭部分になっていない(%d 行 / %d 行)", len(cut), len(full))
	}

	// 途中で止めても、それまでに見つかった行は返す(半分の上限で行が残る)。
	opt.MaxNodes = fullStats.Nodes / 2
	half, halfStats, err := SuggestContextWithStats(context.Background(), ka, moves, target, opt)
	if err != nil || !halfStats.NodeCapReached {
		t.Fatalf("半分の上限: err=%v reached=%v", err, halfStats.NodeCapReached)
	}
	if len(half) == 0 || len(half) >= len(full) || !reflect.DeepEqual(half, full[:len(half)]) {
		t.Errorf("半分の上限で、見つかった行の先頭部分を返していない: %d 行 / %d 行", len(half), len(full))
	}
}

// MaxNodes 0 以下は上限なし(既存の呼び出し ・DefaultOptions の振る舞いを変えない)。
func TestMaxNodes_ZeroMeansUnlimited(t *testing.T) {
	if DefaultOptions().MaxNodes != 0 {
		t.Fatalf("DefaultOptions は節数の上限を持たない(SP ・既存の呼び出しへ効かせない): %d", DefaultOptions().MaxNodes)
	}
	moves, target, opt := engineHeavyInput()
	for _, n := range []int{0, -1} {
		opt.MaxNodes = n
		_, st, err := SuggestContextWithStats(context.Background(), 80, moves, target, opt)
		if err != nil || st.NodeCapReached {
			t.Errorf("MaxNodes=%d: err=%v reached=%v", n, err, st.NodeCapReached)
		}
	}
}

// 上限に当たっていても、取り消しは今までどおり誤りで返る(取り消しが優先する)。
func TestMaxNodes_CancelStillWins(t *testing.T) {
	moves, target, opt := engineHeavyInput()
	opt.MaxNodes = 1 << 30
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	res, _, err := SuggestContextWithStats(ctx, 80, moves, target, opt)
	if err != context.Canceled || res != nil {
		t.Fatalf("取り消しが効かない: err=%v 行=%d", err, len(res))
	}
}

// --- 2. 節数の上限(サービス) ---

// engineNodeCap に当たると truncated ＋ 理由が立つ ／ 当たらなければ理由は空。3 つのモードすべて。
func TestSuggestForCombo_NodeCap_SetsTruncatedReason(t *testing.T) {
	for _, params := range []SuggestParams{
		{Mode: ModeMeaty, TargetTypes: allTypes()},
		{Mode: ModeGap, TargetTypes: allTypes()},
		{Mode: ModeFiller, Remain: 4},
	} {
		t.Run(params.Mode, func(t *testing.T) {
			svc := newServiceWithDerivations(newCombo(ptr(heavyKA)), heavyMoves(), nil, nil)
			free, err := svc.SuggestForCombo(context.Background(), 1, params)
			if err != nil {
				t.Fatal(err)
			}
			if free.TruncatedReason != "" {
				t.Fatalf("既定の上限で理由が立った(この入力は上限に当たらないはず): %q", free.TruncatedReason)
			}

			orig := engineNodeCap
			t.Cleanup(func() { engineNodeCap = orig })
			engineNodeCap = 20
			capped, err := svc.SuggestForCombo(context.Background(), 1, params)
			if err != nil {
				t.Fatalf("上限に当たっても誤りにしない: %v", err)
			}
			if !capped.Truncated || capped.TruncatedReason != TruncatedReasonSearchLimit {
				t.Errorf("上限で truncated=%v reason=%q(want true ・%q)", capped.Truncated, capped.TruncatedReason, TruncatedReasonSearchLimit)
			}
			if capped.TotalFound > free.TotalFound {
				t.Errorf("上限で止めたのに行が増えた: %d > %d", capped.TotalFound, free.TotalFound)
			}
		})
	}
}

// サービスは engineNodeCap をエンジンへ渡している(3 つのモードすべて)。
func TestSuggestForCombo_PassesNodeCapToEngine(t *testing.T) {
	for _, params := range []SuggestParams{
		{Mode: ModeMeaty, TargetTypes: allTypes()},
		{Mode: ModeGap, TargetTypes: allTypes()},
		{Mode: ModeFiller, Remain: 4},
	} {
		t.Run(params.Mode, func(t *testing.T) {
			orig := runEngine
			t.Cleanup(func() { runEngine = orig })
			calls := 0
			runEngine = func(ctx context.Context, ka int, moves []Move, target Target, opt Options) ([]Suggestion, SearchStats, error) {
				calls++
				if opt.MaxNodes != engineNodeCap {
					t.Errorf("エンジンへ渡した MaxNodes=%d(want engineNodeCap=%d)", opt.MaxNodes, engineNodeCap)
				}
				return orig(ctx, ka, moves, target, opt)
			}
			svc := newServiceWithDerivations(newCombo(ptr(43)), heavyMoves(), nil, nil)
			if _, err := svc.SuggestForCombo(context.Background(), 1, params); err != nil {
				t.Fatal(err)
			}
			if calls == 0 {
				t.Fatal("エンジンが呼ばれていない")
			}
		})
	}
}

// --- 重い KA(実データ) ---

// 重い KA でも返る(サービスが渡すのと同じ入力で、当てる技のすべてを回す)。主張の中心は
// 「上限に当たるか否か」と「行が返る」である。「節 ≤ engineNodeCap」は searchDepth の構造上の不変条件で、
// ここでは数え方が壊れたときの歯止めとして残す(境界そのものは TestMaxNodes_Boundary が見る)。
// ★時間は主張しない(環境の速さに依るため。節の数で代える)。
// ジュリ KA 300 は枝刈りだけでは 1 技 26 億節(約 22 秒)かかる入力であり、節数の上限に当たって止まる。
// リュウ KA 300 ・600 は枝刈りで上限に当たらずに返る(監査の計測のキャラ。旧は 300 で 40 秒を超えて未完)。
// ★サービスが上限の到達を truncated ＋ 理由へ写すことは TestSuggestForCombo_NodeCap_SetsTruncatedReason が見る
// (後段まで実データで回すと 8 秒かかるため、ここではエンジンの段で見る)。
func TestHeavyKA_ReturnsWithinNodeCap(t *testing.T) {
	if testing.Short() {
		t.Skip("実データの重い KA は -short では回さない")
	}
	db, charID := suggestDB(t)
	for _, tc := range []struct {
		code      string
		ka        int
		wantReach bool
	}{
		{"ryu", 300, false},
		{"ryu", 600, false},
		{"juri", 300, true},
	} {
		fillers, runs := realEngineRuns(t, db, charID(tc.code), tc.ka, ModeMeaty)
		maxNodes, reached, rows := 0, 0, 0
		for _, r := range runs {
			res, st, err := SuggestContextWithStats(context.Background(), tc.ka, fillers, r.target, r.opt)
			if err != nil {
				t.Fatalf("%s KA %d %s: %v", tc.code, tc.ka, r.target.Name, err)
			}
			if st.Nodes > maxNodes {
				maxNodes = st.Nodes
			}
			if st.NodeCapReached {
				reached++
			}
			rows += len(res)
		}
		if maxNodes > engineNodeCap {
			t.Errorf("%s KA %d: エンジン 1 回の節 %d が上限 %d を超えた", tc.code, tc.ka, maxNodes, engineNodeCap)
		}
		if (reached > 0) != tc.wantReach {
			t.Errorf("%s KA %d: 節数の上限に当たった回数 %d(当たることを期待=%v)", tc.code, tc.ka, reached, tc.wantReach)
		}
		if rows == 0 {
			t.Errorf("%s KA %d: 行が 1 つも返らない", tc.code, tc.ka)
		}
		t.Logf("%s KA %d: 当てる技 %d ・1 回の最大の節 %d ・上限に当たった回数 %d ・行 %d", tc.code, tc.ka, len(runs), maxNodes, reached, rows)
	}
}
