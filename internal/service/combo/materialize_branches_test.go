package combo_test

// M52-03 段 1(分割の前の安全網): Materialize(POST /api/combos/:id/materialize)のうち、着手前に
// テストが通っていなかった分岐の「今の振る舞い」を固定する。
//
// ★本関数は「重複探索 → combos INSERT → 子テーブル複製 → combo_punishes INSERT → 基底の採用の解除」を
// 1 つのトランザクションで行う。⇒ 途中で失敗したときに 2 つを確かめる(M52-overview §4-5)。
//   (1) コミットされた状態が変わっていない(コンボが増えていない ・基底の採用が残っている)。
//   (2) トランザクションが実際に Rollback された(接続がプールへ返っている＝db.Stats().InUse == 0)。
// ★(1) だけでは足りない理由は update_with_key_change_branches_test.go の冒頭と同じである。
// ★失敗はリポジトリ ・表記サービスを包んだ故障注入で起こす。表記サービスの包みは uwkFaultNotation を使う。
// ★期待値は「あるべき振る舞い」ではなく「今の振る舞い」である。名前は推測で付けた(指示書 §9.2)。
// ★例外＝始動技の読み取りの失敗は M52-04 で直した後の振る舞いを固定している(D-1139)。

import (
	"context"
	"database/sql"
	"errors"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	comborepo "github.com/plexiblinp/tacpendium/internal/repository/combo"
	presetrepo "github.com/plexiblinp/tacpendium/internal/repository/preset"
	setuprepo "github.com/plexiblinp/tacpendium/internal/repository/setup"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	"github.com/plexiblinp/tacpendium/internal/service/notation"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

var errMatInjected = errors.New("m52-03 injected failure (materialize)")

// matFaultRepo は本物のリポジトリを包み、failOn に名指したメソッドだけを失敗させる。
// afterFindByID は FindByID が成功した直後に呼ばれる(ctx を取り消してトランザクションの開始を失敗させるため)。
type matFaultRepo struct {
	comborepo.Repository
	failOn        string
	afterFindByID func()
}

func (r *matFaultRepo) FindByID(ctx context.Context, id int64) (*model.Combo, error) {
	c, err := r.Repository.FindByID(ctx, id)
	if err == nil && r.afterFindByID != nil {
		r.afterFindByID()
	}
	return c, err
}

func (r *matFaultRepo) FindActiveByDuplicateKey(ctx context.Context, tx *sql.Tx, key comborepo.DuplicateKey) ([]model.Combo, error) {
	if r.failOn == "FindActiveByDuplicateKey" {
		return nil, errMatInjected
	}
	return r.Repository.FindActiveByDuplicateKey(ctx, tx, key)
}

func (r *matFaultRepo) InsertCombo(ctx context.Context, tx *sql.Tx, c *model.Combo) (int64, error) {
	if r.failOn == "InsertCombo" {
		return 0, errMatInjected
	}
	return r.Repository.InsertCombo(ctx, tx, c)
}

func (r *matFaultRepo) InsertSteps(ctx context.Context, tx *sql.Tx, comboID int64, steps []model.ComboStep) error {
	if r.failOn == "InsertSteps" {
		return errMatInjected
	}
	return r.Repository.InsertSteps(ctx, tx, comboID, steps)
}

func (r *matFaultRepo) ReplaceOkiOptions(ctx context.Context, tx *sql.Tx, comboID int64, opts []model.OkiOption) error {
	if r.failOn == "ReplaceOkiOptions" {
		return errMatInjected
	}
	return r.Repository.ReplaceOkiOptions(ctx, tx, comboID, opts)
}

func (r *matFaultRepo) ReplaceTagAssociations(ctx context.Context, tx *sql.Tx, comboID, userID int64, tagIDs []int64) error {
	if r.failOn == "ReplaceTagAssociations" {
		return errMatInjected
	}
	return r.Repository.ReplaceTagAssociations(ctx, tx, comboID, userID, tagIDs)
}

func (r *matFaultRepo) RemovePunishLink(ctx context.Context, tx *sql.Tx, comboID, opponentMoveID int64) error {
	if r.failOn == "RemovePunishLink" {
		return errMatInjected
	}
	return r.Repository.RemovePunishLink(ctx, tx, comboID, opponentMoveID)
}

// matFixture は「タグ 1 ・起き攻め 1 を持ち、相手技 opp に採用済みの本登録の基底コンボ」を作る。
type matFixture struct {
	db     *sql.DB
	svc    combosvc.Service
	repo   *matFaultRepo
	nota   *uwkFaultNotation
	baseID int64
	opp    int64
}

func newMatFixture(t *testing.T) matFixture {
	t.Helper()
	db := dbtest.Setup(t)
	real := comborepo.New(db)
	repo := &matFaultRepo{Repository: real}
	deps := validation.Dependencies{
		CharacterRepo: &combosvc.CharacterAdapter{DB: db},
		MoveRepo:      &combosvc.MoveAdapter{DB: db},
		ComboRepo:     &combosvc.ComboDuplicateAdapter{Repo: repo},
	}
	nota := &uwkFaultNotation{Service: notation.New(db, presetrepo.New(db), real, setuprepo.New(db))}
	svc := combosvc.New(db, repo, deps, nota, nil, func() int64 { return 1 })

	in := baseComboInput(t, db)
	in.TagIDs = []int64{createTestTag(t, db, "m52-03-mat")}
	in.OkiOptions = []model.OkiOption{{AttackType: model.OkiAttackTypeShimmy, TechType: model.OkiTechTypeBack}}
	base := createBase(t, db, svc, in)
	opp := oppMoveID(t, db)
	if _, err := db.Exec(`INSERT INTO combo_punishes (combo_id, opponent_move_id, note) VALUES (?, ?, NULL)`, base.ID, opp); err != nil {
		t.Fatalf("adopt base: %v", err)
	}
	return matFixture{db: db, svc: svc, repo: repo, nota: nota, baseID: base.ID, opp: opp}
}

func (f matFixture) input() combosvc.MaterializeInput {
	return combosvc.MaterializeInput{UserID: 1, BaseComboID: f.baseID, OpponentMoveID: f.opp}
}

func (f matFixture) countRows(t *testing.T, query string, args ...any) int {
	t.Helper()
	var n int
	if err := f.db.QueryRow(query, args...).Scan(&n); err != nil {
		t.Fatalf("count (%s): %v", query, err)
	}
	return n
}

// assertRolledBack は失敗の後に、コンボの数 ・採用 ・子行が変わっていないことを確かめる。
// wantCombos ・wantPunishes は失敗の前のコミット済みの件数。
func (f matFixture) assertRolledBack(t *testing.T, wantCombos, wantPunishes int) {
	t.Helper()
	// (2) Rollback されたか。★先に見る(下の読み取りは接続を一時的に使うため)。
	if inUse := f.db.Stats().InUse; inUse != 0 {
		t.Errorf("接続が %d 本使われたまま(トランザクションが Rollback されず漏れている)", inUse)
	}
	// (1) コミットされた状態が変わっていないか。
	if n := countCombos(t, f.db); n != wantCombos {
		t.Errorf("combos = %d, want %d(生成物が残っていない)", n, wantCombos)
	}
	if n := f.countRows(t, `SELECT COUNT(*) FROM combo_punishes`); n != wantPunishes {
		t.Errorf("combo_punishes = %d, want %d", n, wantPunishes)
	}
	if n := countPunishLink(t, f.db, f.baseID, f.opp); n != 1 {
		t.Errorf("基底の採用 = %d, want 1(解除が戻っている)", n)
	}
	if n := f.countRows(t, `SELECT COUNT(*) FROM combo_steps WHERE combo_id NOT IN (SELECT id FROM combos)`); n != 0 {
		t.Errorf("親の無い combo_steps = %d, want 0", n)
	}
	if n := f.countRows(t, `SELECT COUNT(*) FROM combo_tags`); n != wantCombos {
		t.Errorf("combo_tags = %d, want %d(コンボごとに 1)", n, wantCombos)
	}
	if n := f.countRows(t, `SELECT COUNT(*) FROM combo_oki_options`); n != wantCombos {
		t.Errorf("combo_oki_options = %d, want %d(コンボごとに 1)", n, wantCombos)
	}
}

// 生成の経路(トランザクションの中)の途中の失敗はすべてエラーで返り、Rollback される。
func TestMaterialize_MidTxFailure_RollsBack(t *testing.T) {
	cases := []struct {
		name     string
		repoFail string
		notaFail string
		wantErr  string
	}{
		{name: "FindDuplicates", repoFail: "FindActiveByDuplicateKey", wantErr: "materialize find duplicates: "},
		{name: "InsertCombo", repoFail: "InsertCombo", wantErr: "materialize insert combo: "},
		{name: "InsertSteps", repoFail: "InsertSteps", wantErr: "materialize insert steps: "},
		{name: "ReplaceOkiOptions", repoFail: "ReplaceOkiOptions", wantErr: "materialize replace oki options: "},
		{name: "RecomputeCache", notaFail: "RecomputeComboCache", wantErr: "materialize recompute cache: "},
		{name: "ReplaceTags", repoFail: "ReplaceTagAssociations", wantErr: "materialize replace tags: "},
		{name: "RemovePunishLink", repoFail: "RemovePunishLink", wantErr: "materialize drain base punish: "},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			f := newMatFixture(t)
			f.repo.failOn = tc.repoFail
			f.nota.failOn = tc.notaFail

			got, vres, err := f.svc.Materialize(context.Background(), f.input())
			if err == nil || !strings.HasPrefix(err.Error(), tc.wantErr) || !errors.Is(err, errMatInjected) && !errors.Is(err, errUWKInjected) {
				t.Fatalf("err = %v, want prefix %q wrapping the injected error", err, tc.wantErr)
			}
			if got != nil || vres.HasError() {
				t.Errorf("got=%+v vr=%+v, want nil / no validation error", got, vres.Errors())
			}
			f.repo.failOn, f.nota.failOn = "", ""
			f.assertRolledBack(t, 1, 1)
		})
	}
}

// 始動技の読み取り(tx の外の *sql.DB 直読み)が失敗すると、エラーで返り、開いている tx を Rollback する。
//
// ★M52-04 で直した振る舞い(D-1139): 着手前はこの分岐が dmgErr を関数の err へ入れずに返していた。
// ⇒ defer の Rollback(err != nil のとき)が走らず、tx(と書き込みロック)は ctx が取り消されるまで
// 開いたままだった(InUse == 1)。⇒ ctx を取り消さずに、戻った直後に 2 段で確かめる。
// ★まだ 1 行も書いていないため、コミット済みの状態は変わらない。
// ★推測で選んだ手段: moves.damage を整数へ読めない文字列へ書き換え、Scan を失敗させる。
func TestMaterialize_GetStarterFails_ReturnsErrorAndRollsBack(t *testing.T) {
	f := newMatFixture(t)
	if _, err := f.db.Exec(`UPDATE moves SET damage = 'not-a-number' WHERE id = (SELECT starter_move_id FROM combos WHERE id = ?)`, f.baseID); err != nil {
		t.Fatalf("corrupt starter damage: %v", err)
	}

	got, vres, err := f.svc.Materialize(context.Background(), f.input())
	if err == nil || !strings.HasPrefix(err.Error(), "materialize get starter: get materialize starter: ") {
		t.Fatalf("err = %v, want materialize get starter: get materialize starter: …", err)
	}
	if got != nil || vres.HasError() {
		t.Errorf("got=%+v vr=%+v, want nil / no validation error", got, vres.Errors())
	}
	// (2) InUse == 0 ・(1) 状態の不変。★ctx の取り消しも待ちも挟まない。
	f.assertRolledBack(t, 1, 1)
}

// 基底が無ければ ErrNotFound を包まずに返す(トランザクションは開かない)。
func TestMaterialize_BaseMissing_ReturnsNotFound(t *testing.T) {
	f := newMatFixture(t)
	in := f.input()
	in.BaseComboID = 999999

	got, _, err := f.svc.Materialize(context.Background(), in)
	if err != combosvc.ErrNotFound { // ★== で比べる＝包まずに返すことを固定する
		t.Fatalf("err = %v, want ErrNotFound itself", err)
	}
	if got != nil {
		t.Errorf("got %+v, want nil", got)
	}
	f.assertRolledBack(t, 1, 1)
}

// 基底を読んだ後にトランザクションを開けなければ(ctx の取り消し)エラーで返り、何も書かない。
func TestMaterialize_BeginTxFails_ReturnsErrorWithoutWriting(t *testing.T) {
	f := newMatFixture(t)
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	f.repo.afterFindByID = cancel

	got, _, err := f.svc.Materialize(ctx, f.input())
	if err == nil || !strings.HasPrefix(err.Error(), "materialize begin tx: ") || !errors.Is(err, context.Canceled) {
		t.Fatalf("err = %v, want materialize begin tx: context canceled", err)
	}
	if got != nil {
		t.Errorf("got %+v, want nil", got)
	}
	f.repo.afterFindByID = nil
	f.assertRolledBack(t, 1, 1)
}

// FR301(既存の PC 版が在る)の経路で、基底の採用の解除(drainBasePunish の短い tx)が失敗すると、
// その drain のエラーを包まずに返す。2 つの tx(探索の tx ・drain の tx)はどちらも戻っている。
func TestMaterialize_FR301_DrainFails_ReturnsErrorAndRollsBack(t *testing.T) {
	f := newMatFixture(t)
	first, _, err := f.svc.Materialize(context.Background(), f.input())
	if err != nil || first.AlreadyExisted {
		t.Fatalf("first materialize: res=%+v err=%v", first, err)
	}
	// 基底をもう一度その相手技へ採用する(1 回目の生成で解除されているため)。
	if _, err := f.db.Exec(`INSERT INTO combo_punishes (combo_id, opponent_move_id, note) VALUES (?, ?, NULL)`, f.baseID, f.opp); err != nil {
		t.Fatalf("re-adopt base: %v", err)
	}
	f.repo.failOn = "RemovePunishLink"

	got, _, err := f.svc.Materialize(context.Background(), f.input())
	if err == nil || !strings.HasPrefix(err.Error(), "materialize drain base punish: ") || !errors.Is(err, errMatInjected) {
		t.Fatalf("err = %v, want materialize drain base punish: …", err)
	}
	if got != nil {
		t.Errorf("got %+v, want nil(AlreadyExisted の結果も返さない)", got)
	}
	f.repo.failOn = ""
	// 基底 ＋ 1 回目の生成物 ＝ 2 件。採用は 基底 ＋ 生成物 ＝ 2 件のまま。
	f.assertRolledBack(t, 2, 2)
	if n := countPunishLink(t, f.db, first.ComboID, f.opp); n != 1 {
		t.Errorf("生成物の採用 = %d, want 1", n)
	}
}
