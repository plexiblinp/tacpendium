package combo_test

// M52-03 段 1(分割の前の安全網): UpdateMetadata(PATCH /api/combos/:id)のうち、着手前に
// テストが通っていなかった分岐の「今の振る舞い」を固定する。
//
// ★本関数は「メタデータの UPDATE → タグ ・起き攻め ・セットプレイの紐付けの置き換え」を 1 つの
// トランザクションで行う。⇒ 途中で失敗したときに 2 つを確かめる(M52-overview §4-5)。
//   (1) コミットされた状態が変わっていない(版 ・memo ・タグ ・起き攻め ・紐付け ・成立条件)。
//   (2) トランザクションが実際に Rollback された(接続がプールへ返っている＝db.Stats().InUse == 0)。
// ★(1) だけでは足りない理由は update_with_key_change_branches_test.go の冒頭と同じである
// (テスト DB は WAL で、確かめる読み取りは別の接続になる)。
// ★失敗はリポジトリを包んだ故障注入で起こす(uwkFaultRepo と同じ埋め込みの形)。
// ★期待値は「あるべき振る舞い」ではなく「今の振る舞い」である。名前は推測で付けた(指示書 §9.2)。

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

var errUMInjected = errors.New("m52-03 injected failure (update metadata)")

// umFaultRepo は本物のリポジトリを包み、failOn に名指したメソッドだけを失敗させる。
// failFindByIDFrom が 1 以上なら、FindByID の n 回目以降(1 始まり)を失敗させる。
type umFaultRepo struct {
	comborepo.Repository
	failOn           string
	failFindByIDFrom int
	findByIDCalls    int
}

func (r *umFaultRepo) FindByID(ctx context.Context, id int64) (*model.Combo, error) {
	r.findByIDCalls++
	if r.failFindByIDFrom > 0 && r.findByIDCalls >= r.failFindByIDFrom {
		return nil, errUMInjected
	}
	return r.Repository.FindByID(ctx, id)
}

func (r *umFaultRepo) CountComboSetupsByComboID(ctx context.Context, comboID int64) (int, error) {
	if r.failOn == "CountComboSetupsByComboID" {
		return 0, errUMInjected
	}
	return r.Repository.CountComboSetupsByComboID(ctx, comboID)
}

func (r *umFaultRepo) ReplaceTagAssociations(ctx context.Context, tx *sql.Tx, comboID, userID int64, tagIDs []int64) error {
	if r.failOn == "ReplaceTagAssociations" {
		return errUMInjected
	}
	return r.Repository.ReplaceTagAssociations(ctx, tx, comboID, userID, tagIDs)
}

func (r *umFaultRepo) ReplaceOkiOptions(ctx context.Context, tx *sql.Tx, comboID int64, opts []model.OkiOption) error {
	if r.failOn == "ReplaceOkiOptions" {
		return errUMInjected
	}
	return r.Repository.ReplaceOkiOptions(ctx, tx, comboID, opts)
}

func (r *umFaultRepo) DeleteComboSetupsByComboID(ctx context.Context, tx *sql.Tx, comboID int64) error {
	if r.failOn == "DeleteComboSetupsByComboID" {
		return errUMInjected
	}
	return r.Repository.DeleteComboSetupsByComboID(ctx, tx, comboID)
}

func (r *umFaultRepo) DeleteComboSetupsByComboIDExcluding(ctx context.Context, tx *sql.Tx, comboID int64, keep []int64) error {
	if r.failOn == "DeleteComboSetupsByComboIDExcluding" {
		return errUMInjected
	}
	return r.Repository.DeleteComboSetupsByComboIDExcluding(ctx, tx, comboID, keep)
}

// umFixture は「タグ 1 ・起き攻め 1 ・セットプレイ 1 本(成立条件 2 セル)を持つ本登録コンボ」を作る。
type umFixture struct {
	db      *sql.DB
	svc     combosvc.Service
	repo    *umFaultRepo
	id      int64
	version int
	tagID   int64
	setupID int64
}

func newUMFixture(t *testing.T) umFixture {
	t.Helper()
	db := dbtest.Setup(t)
	real := comborepo.New(db)
	repo := &umFaultRepo{Repository: real}
	deps := validation.Dependencies{
		CharacterRepo: &combosvc.CharacterAdapter{DB: db},
		MoveRepo:      &combosvc.MoveAdapter{DB: db},
		ComboRepo:     &combosvc.ComboDuplicateAdapter{Repo: repo},
	}
	nota := notation.New(db, presetrepo.New(db), real, setuprepo.New(db))
	svc := combosvc.New(db, repo, deps, nota, nil, func() int64 { return 1 })

	tagID := createTestTag(t, db, "m52-03-um")
	in := validRyuInput(t, db)
	in.TagIDs = []int64{tagID}
	in.OkiOptions = []model.OkiOption{{AttackType: model.OkiAttackTypeShimmy, TechType: model.OkiTechTypeBack}}
	created, vr, err := svc.Create(context.Background(), in)
	if err != nil || vr.HasError() {
		t.Fatalf("create: err=%v vr=%+v", err, vr.Errors())
	}
	setupID := linkSetupWithResults(t, db, created.ID)
	return umFixture{db: db, svc: svc, repo: repo, id: created.ID, version: created.Version, tagID: tagID, setupID: setupID}
}

// patchInput は memo を書き換える PATCH。失敗の後に memo が NULL のままであることで、
// repo.UpdateMetadata の書き込みが戻ったことを確かめる。
func (f umFixture) patchInput() combosvc.UpdateMetadataInput {
	memo := "m52-03 patched"
	return combosvc.UpdateMetadataInput{UserID: 1, Memo: comborepo.Optional[string]{Present: true, Value: &memo}}
}

func (f umFixture) count(t *testing.T, query string, args ...any) int {
	t.Helper()
	var n int
	if err := f.db.QueryRow(query, args...).Scan(&n); err != nil {
		t.Fatalf("count (%s): %v", query, err)
	}
	return n
}

// assertUnchanged は失敗の後に、行 ・子行が手を付けられていないことを確かめる。
func (f umFixture) assertUnchanged(t *testing.T) {
	t.Helper()
	// (2) Rollback されたか。★先に見る(下の読み取りは接続を一時的に使うため)。
	if inUse := f.db.Stats().InUse; inUse != 0 {
		t.Errorf("接続が %d 本使われたまま(トランザクションが Rollback されず漏れている)", inUse)
	}
	// (1) コミットされた状態が変わっていないか。
	var version int
	var memo sql.NullString
	if err := f.db.QueryRow(`SELECT version, memo FROM combos WHERE id = ?`, f.id).Scan(&version, &memo); err != nil {
		t.Fatalf("read row: %v", err)
	}
	if version != f.version || memo.Valid {
		t.Errorf("row: version=%d(want %d) memo=%v(want NULL)", version, f.version, memo)
	}
	if n := f.count(t, `SELECT COUNT(*) FROM combo_tags WHERE combo_id = ? AND tag_id = ?`, f.id, f.tagID); n != 1 {
		t.Errorf("combo_tags = %d, want 1", n)
	}
	if n := f.count(t, `SELECT COUNT(*) FROM combo_oki_options WHERE combo_id = ?`, f.id); n != 1 {
		t.Errorf("combo_oki_options = %d, want 1", n)
	}
	if n := f.count(t, `SELECT COUNT(*) FROM combo_setups WHERE combo_id = ? AND setup_id = ?`, f.id, f.setupID); n != 1 {
		t.Errorf("combo_setups = %d, want 1", n)
	}
	if n := countSetupResults(t, f.db, f.id); n != 2 {
		t.Errorf("combo_setup_results = %d, want 2", n)
	}
}

// トランザクションの中の途中の失敗はすべてエラーで返り、Rollback される。
func TestUpdateMetadata_MidTxFailure_RollsBack(t *testing.T) {
	cases := []struct {
		name     string
		repoFail string
		tweak    func(f umFixture, in *combosvc.UpdateMetadataInput)
		wantErr  string
	}{
		{
			// KA を変え、引き継ぎ指定なしのときの件数取得が失敗。
			name: "CountComboSetups", repoFail: "CountComboSetupsByComboID",
			tweak: func(_ umFixture, in *combosvc.UpdateMetadataInput) {
				in.KnockdownAdvantage = comborepo.Optional[int]{Present: true, Value: ptr(40)}
			},
			wantErr: "count combo setups: ",
		},
		{
			// タグの置き換えが FK 以外の理由で失敗。
			name: "ReplaceTags", repoFail: "ReplaceTagAssociations",
			tweak:   func(f umFixture, in *combosvc.UpdateMetadataInput) { in.TagIDs = &[]int64{f.tagID} },
			wantErr: "replace tag associations: ",
		},
		{
			name: "ReplaceOkiOptions", repoFail: "ReplaceOkiOptions",
			tweak: func(_ umFixture, in *combosvc.UpdateMetadataInput) {
				in.OkiOptions = &[]model.OkiOption{{AttackType: model.OkiAttackTypeThrowMeaty, TechType: model.OkiTechTypeNeutral}}
			},
			wantErr: "replace oki options: ",
		},
		{
			name: "UnlinkAll", repoFail: "DeleteComboSetupsByComboID",
			tweak: func(_ umFixture, in *combosvc.UpdateMetadataInput) {
				in.SetupCarryOptions = &comborepo.SetupCarryOptionsInput{Mode: "unlink_all"}
			},
			wantErr: "unlink all setups: ",
		},
		{
			name: "Individual", repoFail: "DeleteComboSetupsByComboIDExcluding",
			tweak: func(_ umFixture, in *combosvc.UpdateMetadataInput) {
				in.SetupCarryOptions = &comborepo.SetupCarryOptionsInput{Mode: "individual"}
			},
			wantErr: "unlink excluded setups: ",
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			f := newUMFixture(t)
			in := f.patchInput()
			tc.tweak(f, &in)
			f.repo.failOn = tc.repoFail

			got, result, err := f.svc.UpdateMetadata(context.Background(), f.id, f.version, in)
			if err == nil || !strings.HasPrefix(err.Error(), tc.wantErr) || !errors.Is(err, errUMInjected) {
				t.Fatalf("err = %v, want prefix %q wrapping the injected error", err, tc.wantErr)
			}
			if got != nil {
				t.Errorf("失敗のときは combo を返さない: got %+v", got)
			}
			if result.HasError() {
				t.Errorf("検証は通っている(検証エラーではない): %+v", result.Errors())
			}
			f.repo.failOn = ""
			f.assertUnchanged(t)
		})
	}
}

// 存在しないタグ ID(FK 違反)は ErrInvalidTagID のセンチネルで返り、Rollback される。
func TestUpdateMetadata_InvalidTagID_ReturnsSentinelAndRollsBack(t *testing.T) {
	f := newUMFixture(t)
	in := f.patchInput()
	in.TagIDs = &[]int64{999999}

	got, _, err := f.svc.UpdateMetadata(context.Background(), f.id, f.version, in)
	if !errors.Is(err, combosvc.ErrInvalidTagID) {
		t.Fatalf("err = %v, want ErrInvalidTagID", err)
	}
	if got != nil {
		t.Errorf("got %+v, want nil", got)
	}
	f.assertUnchanged(t)
}

// 更新前の姿の読み取り(FindByID)が失敗すると、そのエラーを包まずに返す。
// 昇格する PATCH(isDraft=false を指定)と、昇格しない PATCH の 2 か所の読み取り口を通る。
func TestUpdateMetadata_LoadCurrentFails_ReturnsErrorUnwrapped(t *testing.T) {
	for _, tc := range []struct {
		name  string
		tweak func(in *combosvc.UpdateMetadataInput)
	}{
		{name: "Promoting", tweak: func(in *combosvc.UpdateMetadataInput) { in.IsDraft = ptr(false) }},
		{name: "NotPromoting", tweak: func(*combosvc.UpdateMetadataInput) {}},
	} {
		t.Run(tc.name, func(t *testing.T) {
			f := newUMFixture(t)
			in := f.patchInput()
			tc.tweak(&in)
			f.repo.failFindByIDFrom = 1
			f.repo.findByIDCalls = 0

			got, result, err := f.svc.UpdateMetadata(context.Background(), f.id, f.version, in)
			if err != errUMInjected { // ★== で比べる＝包まずに返すことを固定する
				t.Fatalf("err = %v, want the injected error itself (unwrapped)", err)
			}
			if got != nil || result.HasError() {
				t.Errorf("got=%+v vr=%+v, want nil / no validation error", got, result.Errors())
			}
			f.repo.failFindByIDFrom = 0
			f.assertUnchanged(t)
		})
	}
}

// トランザクションを開けなければ(キャンセル済み ctx)エラーで返り、何も書かない。
func TestUpdateMetadata_BeginTxFails_ReturnsErrorWithoutWriting(t *testing.T) {
	f := newUMFixture(t)
	ctx, cancel := context.WithCancel(context.Background())
	cancel()

	got, _, err := f.svc.UpdateMetadata(ctx, f.id, f.version, f.patchInput())
	if err == nil || !strings.HasPrefix(err.Error(), "begin tx: ") || !errors.Is(err, context.Canceled) {
		t.Fatalf("err = %v, want begin tx: context canceled", err)
	}
	if got != nil {
		t.Errorf("got %+v, want nil", got)
	}
	f.assertUnchanged(t)
}

// コミットの後に読み直しが失敗すると、**エラーを返す**(コミットは済んでいる)。
//
// ★今の振る舞い(報告対象・指示書 §4.2): 呼び手は失敗として扱うが、DB には書けている。
// ★PUT(UpdateWithKeyChange)も M52-04 で同じ扱いに揃えた
// (TestUpdateWithKeyChange_ReloadAfterCommitFails_ReturnsErrorButCommitted)。
func TestUpdateMetadata_ReloadAfterCommitFails_ReturnsErrorButCommitted(t *testing.T) {
	f := newUMFixture(t)
	f.repo.failFindByIDFrom = 2 // 1 回目＝更新前の姿 ・2 回目＝コミット後の読み直し
	f.repo.findByIDCalls = 0

	got, result, err := f.svc.UpdateMetadata(context.Background(), f.id, f.version, f.patchInput())
	if err != errUMInjected { // ★== で比べる＝包まずに返すことを固定する
		t.Fatalf("err = %v, want the injected error itself", err)
	}
	if got != nil || result.HasError() {
		t.Errorf("got=%+v vr=%+v, want nil / no validation error", got, result.Errors())
	}
	if f.repo.findByIDCalls != 2 {
		t.Errorf("FindByID calls = %d, want 2(更新前の姿は 1 回だけ引く)", f.repo.findByIDCalls)
	}
	if inUse := f.db.Stats().InUse; inUse != 0 {
		t.Errorf("接続が %d 本使われたまま", inUse)
	}
	// DB 側はコミット済み(版が 1 上がり、memo が書けている)。
	var version int
	var memo sql.NullString
	if err := f.db.QueryRow(`SELECT version, memo FROM combos WHERE id = ?`, f.id).Scan(&version, &memo); err != nil {
		t.Fatalf("read row: %v", err)
	}
	if version != f.version+1 || !memo.Valid || memo.String != "m52-03 patched" {
		t.Errorf("committed row: version=%d(want %d) memo=%v", version, f.version+1, memo)
	}
}
