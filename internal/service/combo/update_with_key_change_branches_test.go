package combo_test

// M52-02(分割の前の安全網): UpdateWithKeyChange(識別キー変更の PUT)のうち、着手前に
// テストが通っていなかった分岐の「今の振る舞い」を固定する。
//
// ★本関数は「旧行の論理削除 → 新行の作成 → 紐付けの付け替え → キャッシュ」を 1 つの
// トランザクションで行う。⇒ 途中で失敗したときに 2 つを確かめる(指示書 §4.1)。
//   (1) コミットされた状態が変わっていない(旧行が無傷で、新行が増えていない)。
//   (2) トランザクションが実際に Rollback された(接続がプールへ返っている＝db.Stats().InUse == 0)。
// ★(1) だけでは足りない(M52-02 レビュー 高-1)。テスト DB は WAL で接続数に上限が無く、
// 確かめる読み取りは別の接続から行う。⇒ Rollback が消えても、コミットされていない書き込みは
// 見えないため (1) は緑のままになる。Rollback の消失は「接続 ・書き込みロックの漏れ」として
// 本番で次の書き込みを busy にする退行であり、分割で err を := でシャドーすると起きやすい。
// ★失敗はリポジトリ ・表記サービスを包んだ故障注入で起こす(precheckSpyRepo と同じ埋め込みの形)。
// tx へ直接書く SQL(旧行の論理削除 ・後継 id)はリポジトリを経ないため、テスト DB に
// RAISE(ABORT) のトリガを置いて失敗させる(推測で選んだ手段)。
// ★期待値は「あるべき振る舞い」ではなく「今の振る舞い」である。名前は推測で付けた(指示書 §9.2)。
// ★例外＝コミットの後の読み直しの失敗は M52-04 で直した後の振る舞いを固定している(D-1134)。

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

var errUWKInjected = errors.New("m52 injected failure")

// uwkFaultRepo は本物のリポジトリを包み、failOn に名指したメソッドだけを失敗させる。
// "FindByIDNew" は「旧行以外の FindByID」(＝コミット後の新行の読み直し)だけを失敗させる。
type uwkFaultRepo struct {
	comborepo.Repository
	failOn string
	oldID  int64
}

func (r *uwkFaultRepo) fail(name string) bool { return r.failOn == name }

func (r *uwkFaultRepo) FindByID(ctx context.Context, id int64) (*model.Combo, error) {
	if r.fail("FindByIDNew") && id != r.oldID {
		return nil, errUWKInjected
	}
	return r.Repository.FindByID(ctx, id)
}

func (r *uwkFaultRepo) CountComboSetupsByComboID(ctx context.Context, comboID int64) (int, error) {
	if r.fail("CountComboSetupsByComboID") {
		return 0, errUWKInjected
	}
	return r.Repository.CountComboSetupsByComboID(ctx, comboID)
}

func (r *uwkFaultRepo) FindByIDAllowDeletedTx(ctx context.Context, tx *sql.Tx, id int64) (*model.Combo, error) {
	if r.fail("FindByIDAllowDeletedTx") {
		return nil, errUWKInjected
	}
	return r.Repository.FindByIDAllowDeletedTx(ctx, tx, id)
}

func (r *uwkFaultRepo) InsertCombo(ctx context.Context, tx *sql.Tx, c *model.Combo) (int64, error) {
	if r.fail("InsertCombo") {
		return 0, errUWKInjected
	}
	return r.Repository.InsertCombo(ctx, tx, c)
}

func (r *uwkFaultRepo) InsertSteps(ctx context.Context, tx *sql.Tx, comboID int64, steps []model.ComboStep) error {
	if r.fail("InsertSteps") {
		return errUWKInjected
	}
	return r.Repository.InsertSteps(ctx, tx, comboID, steps)
}

func (r *uwkFaultRepo) UpdateSetupReferences(ctx context.Context, tx *sql.Tx, oldID, newID int64) error {
	if r.fail("UpdateSetupReferences") {
		return errUWKInjected
	}
	return r.Repository.UpdateSetupReferences(ctx, tx, oldID, newID)
}

func (r *uwkFaultRepo) DeleteComboSetupsByComboID(ctx context.Context, tx *sql.Tx, comboID int64) error {
	if r.fail("DeleteComboSetupsByComboID") {
		return errUWKInjected
	}
	return r.Repository.DeleteComboSetupsByComboID(ctx, tx, comboID)
}

func (r *uwkFaultRepo) DeleteComboSetupsByComboIDExcluding(ctx context.Context, tx *sql.Tx, comboID int64, keep []int64) error {
	if r.fail("DeleteComboSetupsByComboIDExcluding") {
		return errUWKInjected
	}
	return r.Repository.DeleteComboSetupsByComboIDExcluding(ctx, tx, comboID, keep)
}

func (r *uwkFaultRepo) MoveSetupResultReferences(ctx context.Context, tx *sql.Tx, oldID, newID int64) error {
	if r.fail("MoveSetupResultReferences") {
		return errUWKInjected
	}
	return r.Repository.MoveSetupResultReferences(ctx, tx, oldID, newID)
}

func (r *uwkFaultRepo) MovePunishReferences(ctx context.Context, tx *sql.Tx, oldID, newID int64) error {
	if r.fail("MovePunishReferences") {
		return errUWKInjected
	}
	return r.Repository.MovePunishReferences(ctx, tx, oldID, newID)
}

func (r *uwkFaultRepo) ReplaceTagAssociations(ctx context.Context, tx *sql.Tx, comboID, userID int64, tagIDs []int64) error {
	if r.fail("ReplaceTagAssociations") {
		return errUWKInjected
	}
	return r.Repository.ReplaceTagAssociations(ctx, tx, comboID, userID, tagIDs)
}

func (r *uwkFaultRepo) ReplaceOkiOptions(ctx context.Context, tx *sql.Tx, comboID int64, opts []model.OkiOption) error {
	if r.fail("ReplaceOkiOptions") {
		return errUWKInjected
	}
	return r.Repository.ReplaceOkiOptions(ctx, tx, comboID, opts)
}

// uwkFaultNotation は表記サービスを包み、キャッシュの削除 ・再計算だけを失敗させる。
type uwkFaultNotation struct {
	notation.Service
	failOn string
}

func (n *uwkFaultNotation) DeleteComboCache(ctx context.Context, tx *sql.Tx, comboID int64) error {
	if n.failOn == "DeleteComboCache" {
		return errUWKInjected
	}
	return n.Service.DeleteComboCache(ctx, tx, comboID)
}

func (n *uwkFaultNotation) RecomputeComboCache(ctx context.Context, tx *sql.Tx, comboID int64) error {
	if n.failOn == "RecomputeComboCache" {
		return errUWKInjected
	}
	return n.Service.RecomputeComboCache(ctx, tx, comboID)
}

// newUWKFaultSvc は newSvc と同じ配線のまま、リポジトリと表記サービスを故障注入で包む。
// ★表記サービスの内側(キャッシュの読み書き)は本物のリポジトリを使う。
func newUWKFaultSvc(t *testing.T) (*sql.DB, combosvc.Service, *uwkFaultRepo, *uwkFaultNotation) {
	t.Helper()
	db := dbtest.Setup(t)
	real := comborepo.New(db)
	repo := &uwkFaultRepo{Repository: real}
	deps := validation.Dependencies{
		CharacterRepo: &combosvc.CharacterAdapter{DB: db},
		MoveRepo:      &combosvc.MoveAdapter{DB: db},
		ComboRepo:     &combosvc.ComboDuplicateAdapter{Repo: repo},
	}
	nota := &uwkFaultNotation{Service: notation.New(db, presetrepo.New(db), real, setuprepo.New(db))}
	svc := combosvc.New(db, repo, deps, nota, nil, func() int64 { return 1 })
	return db, svc, repo, nota
}

// uwkFixture は「セットプレイ 1 本(成立条件 2 セル)を持つ本登録コンボ」を作る。
type uwkFixture struct {
	db      *sql.DB
	svc     combosvc.Service
	repo    *uwkFaultRepo
	nota    *uwkFaultNotation
	oldID   int64
	version int
	setupID int64
}

func newUWKFixture(t *testing.T) uwkFixture {
	t.Helper()
	db, svc, repo, nota := newUWKFaultSvc(t)
	created, vr, err := svc.Create(context.Background(), validRyuInput(t, db))
	if err != nil || vr.HasError() {
		t.Fatalf("create: err=%v vr=%+v", err, vr.Errors())
	}
	setupID := linkSetupWithResults(t, db, created.ID)
	repo.oldID = created.ID
	return uwkFixture{db: db, svc: svc, repo: repo, nota: nota, oldID: created.ID, version: created.Version, setupID: setupID}
}

// keyChangeInput は識別キー(position)を変えた入力。
func (f uwkFixture) keyChangeInput(t *testing.T) combosvc.CreateInput {
	t.Helper()
	in := validRyuInput(t, f.db)
	in.Position = ptr("corner_self")
	return in
}

// assertRolledBack は失敗の後に、旧行 ・その子行が手を付けられていないことを確かめる。
func (f uwkFixture) assertRolledBack(t *testing.T) {
	t.Helper()
	// (2) Rollback されたか。★先に見る(下の読み取りは接続を一時的に使うため)。
	if inUse := f.db.Stats().InUse; inUse != 0 {
		t.Errorf("接続が %d 本使われたまま(トランザクションが Rollback されず漏れている)", inUse)
	}
	// (1) コミットされた状態が変わっていないか。
	var alive, notSuperseded bool
	var version int
	if err := f.db.QueryRow(
		`SELECT deleted_at IS NULL, version, superseded_by_combo_id IS NULL FROM combos WHERE id = ?`, f.oldID,
	).Scan(&alive, &version, &notSuperseded); err != nil {
		t.Fatalf("read old row: %v", err)
	}
	if !alive || version != f.version || !notSuperseded {
		t.Errorf("old row: alive=%v version=%d(want %d) notSuperseded=%v", alive, version, f.version, notSuperseded)
	}
	if n := countCombos(t, f.db); n != 1 {
		t.Errorf("combos = %d, want 1(新行が残っていない)", n)
	}
	var links, steps int
	if err := f.db.QueryRow(`SELECT COUNT(*) FROM combo_setups WHERE combo_id = ? AND setup_id = ?`, f.oldID, f.setupID).Scan(&links); err != nil {
		t.Fatalf("count links: %v", err)
	}
	if links != 1 {
		t.Errorf("combo_setups on old = %d, want 1", links)
	}
	if n := countSetupResults(t, f.db, f.oldID); n != 2 {
		t.Errorf("combo_setup_results on old = %d, want 2", n)
	}
	if err := f.db.QueryRow(`SELECT COUNT(*) FROM combo_steps WHERE combo_id = ?`, f.oldID).Scan(&steps); err != nil {
		t.Fatalf("count steps: %v", err)
	}
	if steps != 2 {
		t.Errorf("combo_steps on old = %d, want 2", steps)
	}
	// 旧行の表記キャッシュが消えていない(DeleteOldCache より後で失敗したケースの確認)。
	var cache sql.NullString
	if err := f.db.QueryRow(`SELECT recipe_cache FROM combos WHERE id = ?`, f.oldID).Scan(&cache); err != nil {
		t.Fatalf("read old cache: %v", err)
	}
	if !cache.Valid {
		t.Errorf("旧行の recipe_cache が消えている")
	}
}

// 途中の失敗はすべてエラーで返り、Rollback される(接続が返る ・旧行は無傷 ・新行は残らない)。
func TestUpdateWithKeyChange_MidTxFailure_RollsBack(t *testing.T) {
	carry := func(mode string) func(f uwkFixture) *comborepo.SetupCarryOptionsInput {
		return func(f uwkFixture) *comborepo.SetupCarryOptionsInput {
			o := &comborepo.SetupCarryOptionsInput{Mode: mode}
			if mode == "individual" {
				o.CarrySetupIDs = []int64{f.setupID}
			}
			return o
		}
	}
	none := func(uwkFixture) *comborepo.SetupCarryOptionsInput { return nil }

	cases := []struct {
		name string
		// repoFail / notaFail / trigger のどれか 1 つで失敗を起こす。
		repoFail string
		notaFail string
		trigger  string
		carry    func(f uwkFixture) *comborepo.SetupCarryOptionsInput
		tweak    func(in *combosvc.CreateInput)
		wantErr  string
	}{
		{
			// update_with_key_change.go:101-103 KA を変え、引き継ぎ指定なしのときの件数取得が失敗。
			name: "CountComboSetups", repoFail: "CountComboSetupsByComboID", carry: none,
			tweak:   func(in *combosvc.CreateInput) { in.KnockdownAdvantage = ptr(40) },
			wantErr: "count combo setups: ",
		},
		{
			// update_with_key_change.go:119-121 旧行の論理削除(tx へ直接書く UPDATE)が失敗。
			name:    "SoftDeleteOld",
			trigger: `CREATE TRIGGER m52_fail_soft_delete BEFORE UPDATE OF deleted_at ON combos WHEN NEW.deleted_at IS NOT NULL BEGIN SELECT RAISE(ABORT, 'm52 injected soft delete'); END`,
			carry:   carry("carry_all"), wantErr: "soft delete old: ",
		},
		// update_with_key_change.go:150-152 / 160-162 / 178-180
		{name: "FindOldForCarry", repoFail: "FindByIDAllowDeletedTx", carry: carry("carry_all"), wantErr: "find old combo for carry: "},
		{name: "InsertCombo", repoFail: "InsertCombo", carry: carry("carry_all"), wantErr: "insert new combo: "},
		{
			// update_with_key_change.go:172-175 旧行へ後継 id を書く UPDATE(tx へ直接)が失敗。
			name:    "MarkSuperseded",
			trigger: `CREATE TRIGGER m52_fail_superseded BEFORE UPDATE OF superseded_by_combo_id ON combos BEGIN SELECT RAISE(ABORT, 'm52 injected superseded'); END`,
			carry:   carry("carry_all"), wantErr: "mark superseded: ",
		},
		{name: "InsertSteps", repoFail: "InsertSteps", carry: carry("carry_all"), wantErr: "insert steps: "},
		// update_with_key_change.go:189-191 / 195-197 / 203-205 / 207-209 / 210-212 / 217-219(引き継ぎの各モード)
		{name: "CarryAll_UpdateRefs", repoFail: "UpdateSetupReferences", carry: carry("carry_all"), wantErr: "update setup refs: "},
		{name: "UnlinkAll_Delete", repoFail: "DeleteComboSetupsByComboID", carry: carry("unlink_all"), wantErr: "unlink all setups: "},
		{name: "UnlinkAll_UpdateRefs", repoFail: "UpdateSetupReferences", carry: carry("unlink_all"), wantErr: "update setup refs: "},
		{name: "Individual_DeleteExcluding", repoFail: "DeleteComboSetupsByComboIDExcluding", carry: carry("individual"), wantErr: "unlink excluded setups: "},
		{name: "Individual_UpdateRefs", repoFail: "UpdateSetupReferences", carry: carry("individual"), wantErr: "update setup refs: "},
		{name: "NoCarryOptions_UpdateRefs", repoFail: "UpdateSetupReferences", carry: none, wantErr: "update setup refs: "},
		// update_with_key_change.go:243-245 / 253-255
		{name: "MoveSetupResults", repoFail: "MoveSetupResultReferences", carry: carry("carry_all"), wantErr: "move setup result references: "},
		{name: "MovePunishes", repoFail: "MovePunishReferences", carry: carry("carry_all"), wantErr: "move punish references: "},
		// update_with_key_change.go:256-258 / 260-262
		{name: "DeleteOldCache", notaFail: "DeleteComboCache", carry: carry("carry_all"), wantErr: "delete old cache: "},
		{name: "RecomputeCache", notaFail: "RecomputeComboCache", carry: carry("carry_all"), wantErr: "recompute cache: "},
		{
			// update_with_key_change.go:268 タグの付け替えが FK 以外の理由で失敗(FK の失敗は ErrInvalidTagID の別分岐)。
			name: "ReplaceTags", repoFail: "ReplaceTagAssociations", carry: carry("carry_all"),
			tweak:   func(in *combosvc.CreateInput) { in.TagIDs = []int64{1} },
			wantErr: "replace tag associations: ",
		},
		{
			// update_with_key_change.go:272-275
			name: "ReplaceOkiOptions", repoFail: "ReplaceOkiOptions", carry: carry("carry_all"),
			tweak: func(in *combosvc.CreateInput) {
				in.OkiOptions = []model.OkiOption{{AttackType: model.OkiAttackTypeShimmy, TechType: model.OkiTechTypeBack}}
			},
			wantErr: "replace oki options: ",
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			f := newUWKFixture(t)
			in := f.keyChangeInput(t)
			in.SetupCarryOptions = tc.carry(f)
			if tc.tweak != nil {
				tc.tweak(&in)
			}
			if tc.trigger != "" {
				if _, err := f.db.Exec(tc.trigger); err != nil {
					t.Fatalf("create trigger: %v", err)
				}
			}
			f.repo.failOn = tc.repoFail
			f.nota.failOn = tc.notaFail

			got, result, err := f.svc.UpdateWithKeyChange(context.Background(), f.oldID, f.version, in)
			if err == nil || !strings.HasPrefix(err.Error(), tc.wantErr) {
				t.Fatalf("err = %v, want prefix %q", err, tc.wantErr)
			}
			if got != nil {
				t.Errorf("失敗のときは combo を返さない: got %+v", got)
			}
			if result.HasError() {
				t.Errorf("検証は通っている(検証エラーではない): %+v", result.Errors())
			}
			// 故障注入(failOn)を外してから旧行を読む。★トリガは UPDATE にだけ効くため、読み取りには残したままでよい。
			f.repo.failOn, f.nota.failOn = "", ""
			f.assertRolledBack(t)
		})
	}
}

// update_with_key_change.go:28-30 トランザクションを開けなければ(キャンセル済み ctx)エラーで返り、何も書かない。
func TestUpdateWithKeyChange_BeginTxFails_ReturnsErrorWithoutWriting(t *testing.T) {
	f := newUWKFixture(t)
	ctx, cancel := context.WithCancel(context.Background())
	cancel()

	got, _, err := f.svc.UpdateWithKeyChange(ctx, f.oldID, f.version, f.keyChangeInput(t))
	if err == nil || !strings.HasPrefix(err.Error(), "begin tx: ") || !errors.Is(err, context.Canceled) {
		t.Fatalf("err = %v, want begin tx: context canceled", err)
	}
	if got != nil {
		t.Errorf("got %+v, want nil", got)
	}
	f.assertRolledBack(t)
}

// update_with_key_change.go:132-134 旧行が存在しなければ ErrNotFound(版の不一致の ErrConflict とは分ける)。
func TestUpdateWithKeyChange_OldRowMissing_ReturnsNotFound(t *testing.T) {
	f := newUWKFixture(t)
	in := f.keyChangeInput(t)
	in.SetupCarryOptions = &comborepo.SetupCarryOptionsInput{Mode: "carry_all"}

	_, _, err := f.svc.UpdateWithKeyChange(context.Background(), 999999, 1, in)
	if !errors.Is(err, combosvc.ErrNotFound) {
		t.Fatalf("err = %v, want ErrNotFound", err)
	}
	f.assertRolledBack(t)
}

// コミットの後に新行の読み直しが失敗すると、**エラーを返す**(コミットは済んでいる)。
//
// ★M52-04 で直した振る舞い(D-1134): 着手前は警告ログだけを出し、入力から組んだ combo を nil エラーで
// 返していた(返る combo は recipe_cache ・タグを持たず、DB の行と違った)。⇒ PATCH(UpdateMetadata)と
// 同じく、読み直しのエラーを包まずに返す(TestUpdateMetadata_ReloadAfterCommitFails_ReturnsErrorButCommitted)。
// ★コミット済みのデータは戻さない(旧行は論理削除 ・新行は在る)。
func TestUpdateWithKeyChange_ReloadAfterCommitFails_ReturnsErrorButCommitted(t *testing.T) {
	f := newUWKFixture(t)
	in := f.keyChangeInput(t)
	in.SetupCarryOptions = &comborepo.SetupCarryOptionsInput{Mode: "carry_all"}
	f.repo.failOn = "FindByIDNew"

	got, result, err := f.svc.UpdateWithKeyChange(context.Background(), f.oldID, f.version, in)
	if err != errUWKInjected { // ★== で比べる＝包まずに返すことを固定する(PATCH と同じ)
		t.Fatalf("err = %v, want the injected error itself", err)
	}
	if got != nil || result.HasError() {
		t.Errorf("got=%+v vr=%+v, want nil / no validation error", got, result.Errors())
	}
	if inUse := f.db.Stats().InUse; inUse != 0 {
		t.Errorf("接続が %d 本使われたまま", inUse)
	}

	// DB 側はコミット済み(旧行は論理削除され後継を指す ・新行は生きていて表記キャッシュを持つ)。
	var oldDeleted bool
	var successor sql.NullInt64
	if err := f.db.QueryRow(`SELECT deleted_at IS NOT NULL, superseded_by_combo_id FROM combos WHERE id = ?`, f.oldID).Scan(&oldDeleted, &successor); err != nil {
		t.Fatalf("read old row: %v", err)
	}
	if !oldDeleted || !successor.Valid {
		t.Fatalf("旧行: deleted=%v superseded_by=%v, want 論理削除済み ・後継あり", oldDeleted, successor)
	}
	var dbCache sql.NullString
	if err := f.db.QueryRow(`SELECT recipe_cache FROM combos WHERE id = ? AND deleted_at IS NULL`, successor.Int64).Scan(&dbCache); err != nil {
		t.Fatalf("read new row: %v", err)
	}
	if !dbCache.Valid {
		t.Errorf("新行の recipe_cache は DB では入っている")
	}
}

// 読み直しの失敗(エラーが返った)の後に、利用者が同じ要求(同じ旧 id ・同じ版)を再送したときの今の振る舞い。
//
// ★M52-04 §3.3-3 で確かめて報告するもの(振る舞いは変えていない)。旧行は論理削除済みで、新行が同じキーで
// 生きている。⇒ 処理順(検証 → 旧行の論理削除)のとおり、本登録は VAL-C02 が新行に当たって検証エラー
// (ハンドラは 400 validation_failed)、重複判定を通らない仮登録は旧行が生きていないため ErrNotFound(404)。
// どちらも何も書かない(コンボは 2 行のまま)。
func TestUpdateWithKeyChange_RetryAfterReloadFailure_DuplicateOrNotFound(t *testing.T) {
	f := newUWKFixture(t)
	in := f.keyChangeInput(t)
	in.SetupCarryOptions = &comborepo.SetupCarryOptionsInput{Mode: "carry_all"}
	f.repo.failOn = "FindByIDNew"
	if _, _, err := f.svc.UpdateWithKeyChange(context.Background(), f.oldID, f.version, in); err != errUWKInjected {
		t.Fatalf("first: err = %v, want the injected error", err)
	}
	f.repo.failOn = ""

	t.Run("published", func(t *testing.T) {
		got, result, err := f.svc.UpdateWithKeyChange(context.Background(), f.oldID, f.version, in)
		if err != nil || got != nil {
			t.Fatalf("got=%+v err=%v, want nil / nil(検証エラーで返る)", got, err)
		}
		if issueByCode(result.Issues, validation.CodeC02Duplicate) == nil {
			t.Errorf("vr = %+v, want VAL-C02", result.Errors())
		}
	})
	t.Run("draft", func(t *testing.T) {
		draft := in
		draft.IsDraft = true
		got, result, err := f.svc.UpdateWithKeyChange(context.Background(), f.oldID, f.version, draft)
		if !errors.Is(err, combosvc.ErrNotFound) || got != nil || result.HasError() {
			t.Fatalf("got=%+v err=%v vr=%+v, want ErrNotFound", got, err, result.Errors())
		}
	})
	if n := countCombos(t, f.db); n != 2 {
		t.Errorf("combos = %d, want 2(再送は何も書かない)", n)
	}
	if inUse := f.db.Stats().InUse; inUse != 0 {
		t.Errorf("接続が %d 本使われたまま", inUse)
	}
}

// update_with_key_change.go:272-273 キー変更が成功したとき、起き攻めオプションは**新行へ**書かれる
// (旧行の行は残ったまま。新行の id で引く)。★M52-02 レビュー 中-1: 着手前は失敗の注入でしか
// 通っておらず、分割で書き先を旧行と取り違えても検出されなかった。
func TestUpdateWithKeyChange_Success_WritesOkiOptionsToNewRow(t *testing.T) {
	f := newUWKFixture(t)
	in := f.keyChangeInput(t)
	in.SetupCarryOptions = &comborepo.SetupCarryOptionsInput{Mode: "carry_all"}
	in.OkiOptions = []model.OkiOption{
		{AttackType: model.OkiAttackTypeShimmy, TechType: model.OkiTechTypeBack},
		{AttackType: model.OkiAttackTypeThrowMeaty, TechType: model.OkiTechTypeNeutral, UsesDR: true},
	}

	got, result, err := f.svc.UpdateWithKeyChange(context.Background(), f.oldID, f.version, in)
	if err != nil || result.HasError() {
		t.Fatalf("err=%v vr=%+v", err, result.Errors())
	}
	count := func(id int64) int {
		var n int
		if err := f.db.QueryRow(`SELECT COUNT(*) FROM combo_oki_options WHERE combo_id = ?`, id).Scan(&n); err != nil {
			t.Fatalf("count oki: %v", err)
		}
		return n
	}
	if n := count(got.ID); n != 2 {
		t.Errorf("新行の combo_oki_options = %d, want 2", n)
	}
	if n := count(f.oldID); n != 0 {
		t.Errorf("旧行の combo_oki_options = %d, want 0(fixture は起き攻めを持たない)", n)
	}
	var dr int
	if err := f.db.QueryRow(`SELECT uses_dr FROM combo_oki_options WHERE combo_id = ? AND attack_type = ?`,
		got.ID, model.OkiAttackTypeThrowMeaty).Scan(&dr); err != nil || dr != 1 {
		t.Errorf("throw_meaty の uses_dr = %d (err=%v), want 1", dr, err)
	}
	if inUse := f.db.Stats().InUse; inUse != 0 {
		t.Errorf("成功の後に接続が %d 本使われたまま", inUse)
	}
}
