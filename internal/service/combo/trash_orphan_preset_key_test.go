package combo_test

// 改善レーン 束 13 #1(followup `trash-recipe-cache-orphan-keys`・D-1405)。
//
// 問い＝プリセット(または利用者)を消すと、部品 notation.DeletePresetCache は有効な行
// (deleted_at IS NULL)のキーだけを落とす。⇒ ゴミ箱のコンボ ・セットプレイの recipe_cache に
// 消えたプリセットのキーが残り、ゴミ箱から戻したときに害が出ないか。
//
// 答え(本ファイルが固定する振る舞い)＝害は無い。理由は 3 段である。
//   (1) 論理削除の時点で recipe_cache は NULL になる(combo.Delete → DeleteComboCache ／
//       setup.DeleteSetup → DeleteSetupCache)。⇒ アプリの経路では、ゴミ箱の行は
//       キーを 1 つも持たない。孤児のキーの源がそもそも無い。
//   (2) 復元は recipe_cache を「今あるプリセット」から作り直して丸ごと上書きする
//       (RecomputeComboCache ／ RecomputeSetupCache はマージしない)。⇒ 古い DB 等で
//       ゴミ箱の行が孤児のキーを持っていても、戻した時点で消える。
//   (3) 読み出しはキーで引くだけである(ExtractDefaultRecipe ＝既定のプリセットのキー ／
//       ResolveComboRecipe ＝先にプリセットの実在を確かめる)。recipe_cache は API に出ない
//       (`json:"-"`)。⇒ 生きた行に孤児のキーが在っても、一覧 ・詳細の表示に出ない。
//       ★セットプレイ側の ResolveSetupRecipe は ResolveComboRecipe と違い、先にプリセットの実在を
//       確かめない(実在しない id を渡すとキャッシュの文字列を返しうる)。本束の時点で prod の呼び出し元が
//       0 件のため本ファイルの対象外とした(レビュー 中-3。申し送りは完了報告 §7)。
//
// ★利用者の削除(M61-01)の本体は、本束の時点で main に無い。利用者の削除は
//   カスタムプリセットごとに「DeletePresetCache → DeleteAliasesByPresetTx → DeletePresetTx」
//   を同じ tx で回す(同じ部品)ので、ここではその並びを部品で組んで代える。

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"sort"
	"strconv"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	comborepo "github.com/plexiblinp/tacpendium/internal/repository/combo"
	presetrepo "github.com/plexiblinp/tacpendium/internal/repository/preset"
	setuprepo "github.com/plexiblinp/tacpendium/internal/repository/setup"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	"github.com/plexiblinp/tacpendium/internal/service/notation"
	presetsvc "github.com/plexiblinp/tacpendium/internal/service/preset"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// orphanKey は「消えたプリセット」に見立てた、実在しない preset_id のキー。
const orphanKey = "999999"

type orphanEnv struct {
	ctx    context.Context
	db     *sql.DB
	pRepo  presetrepo.Repository
	nSvc   notation.Service
	combo  combosvc.Service
	setup  setupsvc.Service
	preset presetsvc.Service
}

// newOrphanEnv は newSvcWithSetups と同じ配線で、combo ・setup ・preset のサービスを
// 1 つの使い捨て DB に組む(既定のプリセットは id 1)。
func newOrphanEnv(t *testing.T) *orphanEnv {
	t.Helper()
	db := dbtest.Setup(t)
	repo := comborepo.New(db)
	pRepo := presetrepo.New(db)
	sRepo := setuprepo.New(db)
	nSvc := notation.New(db, pRepo, repo, sRepo)
	deps := validation.Dependencies{
		CharacterRepo: &combosvc.CharacterAdapter{DB: db},
		MoveRepo:      &combosvc.MoveAdapter{DB: db},
		ComboRepo:     &combosvc.ComboDuplicateAdapter{Repo: repo},
	}
	setupValidDeps := setupsvc.ValidationDeps{
		CharacterRepo: &combosvc.CharacterAdapter{DB: db},
		MoveRepo:      &combosvc.MoveAdapter{DB: db},
		SetupRepo:     &setupsvc.SetupDuplicateAdapter{Repo: sRepo},
	}
	defaultPreset := func() int64 { return 1 }
	setupSvc := setupsvc.New(db, sRepo, setupValidDeps, nSvc, repo, defaultPreset)
	return &orphanEnv{
		ctx:    context.Background(),
		db:     db,
		pRepo:  pRepo,
		nSvc:   nSvc,
		combo:  combosvc.New(db, repo, deps, nSvc, setupSvc, defaultPreset),
		setup:  setupSvc,
		preset: presetsvc.New(db, pRepo, defaultPreset, nSvc),
	}
}

// createComboWithSetup はコンボ 1 本と、それに紐付くセットプレイ 1 本を作る。
func (e *orphanEnv) createComboWithSetup(t *testing.T) (comboID, setupID int64) {
	t.Helper()
	input := validRyuInput(t, e.db)
	input.Setups = []setupsvc.CreateSetupInput{validSetupInput(t, e.db, 1)}
	saved, result, err := e.combo.Create(e.ctx, input)
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	if result.HasError() {
		t.Fatalf("Create validation: %+v", result.Issues)
	}
	ids := setupIDsOfCombo(t, e.db, saved.ID)
	if len(ids) != 1 {
		t.Fatalf("前提が崩れている: 紐付きセットプレイ = %d 件, want 1", len(ids))
	}
	return saved.ID, ids[0]
}

// trashBoth はセットプレイ ・コンボの順にサービス経由でゴミ箱へ入れる。
func (e *orphanEnv) trashBoth(t *testing.T, comboID, setupID int64) {
	t.Helper()
	if err := e.setup.DeleteSetup(e.ctx, setupID, nil); err != nil {
		t.Fatalf("DeleteSetup: %v", err)
	}
	if err := e.combo.Delete(e.ctx, comboID); err != nil {
		t.Fatalf("Delete combo: %v", err)
	}
}

// restoreBoth はセットプレイ ・コンボの順にゴミ箱から戻す(警告は見ない＝復元の成否だけ)。
func (e *orphanEnv) restoreBoth(t *testing.T, comboID, setupID int64) {
	t.Helper()
	if _, err := e.setup.Restore(e.ctx, setupID); err != nil {
		t.Fatalf("Restore setup: %v", err)
	}
	if _, err := e.combo.Restore(e.ctx, comboID); err != nil {
		t.Fatalf("Restore combo: %v", err)
	}
}

// rawCache は table(combos / setups)の recipe_cache を生で読む。NULL は nil。
func rawCache(t *testing.T, db *sql.DB, table string, id int64) *string {
	t.Helper()
	var v sql.NullString
	// table はテストの中の定数(combos / setups)だけを渡す。
	if err := db.QueryRow(`SELECT recipe_cache FROM `+table+` WHERE id = ?`, id).Scan(&v); err != nil {
		t.Fatalf("select %s.recipe_cache (id=%d): %v", table, id, err)
	}
	if !v.Valid {
		return nil
	}
	return &v.String
}

func cacheMap(t *testing.T, db *sql.DB, table string, id int64) map[string]string {
	t.Helper()
	raw := rawCache(t, db, table, id)
	m := map[string]string{}
	if raw == nil || *raw == "" {
		return m
	}
	if err := json.Unmarshal([]byte(*raw), &m); err != nil {
		t.Fatalf("unmarshal %s.recipe_cache (id=%d): %v", table, id, err)
	}
	return m
}

func setCache(t *testing.T, db *sql.DB, table string, id int64, m map[string]string) {
	t.Helper()
	b, err := json.Marshal(m)
	if err != nil {
		t.Fatalf("marshal: %v", err)
	}
	if _, err := db.Exec(`UPDATE `+table+` SET recipe_cache = ? WHERE id = ?`, string(b), id); err != nil {
		t.Fatalf("update %s.recipe_cache (id=%d): %v", table, id, err)
	}
}

func sortedKeys(m map[string]string) []string {
	keys := make([]string, 0, len(m))
	for k := range m {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	return keys
}

// presetKeys は今ある presets の id を recipe_cache のキーの形(昇順)で返す。
func presetKeys(t *testing.T, db *sql.DB) []string {
	t.Helper()
	rows, err := db.Query(`SELECT id FROM presets`)
	if err != nil {
		t.Fatalf("select presets: %v", err)
	}
	defer rows.Close()
	var keys []string
	for rows.Next() {
		var id int64
		if err := rows.Scan(&id); err != nil {
			t.Fatalf("scan preset id: %v", err)
		}
		keys = append(keys, strconv.FormatInt(id, 10))
	}
	sort.Strings(keys)
	return keys
}

func equalStrings(a, b []string) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if a[i] != b[i] {
			return false
		}
	}
	return true
}

// assertKeysAreLivePresets は、行の recipe_cache のキー集合が今あるプリセットの id 集合と
// 一致すること(消えたプリセット ・孤児のキーが無いこと)を確かめる。
func assertKeysAreLivePresets(t *testing.T, db *sql.DB, table string, id int64, gone ...string) {
	t.Helper()
	m := cacheMap(t, db, table, id)
	got, want := sortedKeys(m), presetKeys(t, db)
	if !equalStrings(got, want) {
		t.Errorf("%s(id=%d) の recipe_cache のキー = %v, want 今あるプリセット %v", table, id, got, want)
	}
	for _, k := range gone {
		if _, ok := m[k]; ok {
			t.Errorf("%s(id=%d) の recipe_cache に消えたキー %s が残っている", table, id, k)
		}
	}
}

// setupDefaultRecipe はセットプレイ一覧(生きた行)から setupID の DefaultRecipe を引く。
func (e *orphanEnv) setupDefaultRecipe(t *testing.T, setupID int64) string {
	t.Helper()
	list, err := e.setup.ListSetups(e.ctx, nil)
	if err != nil {
		t.Fatalf("ListSetups: %v", err)
	}
	for _, r := range list {
		if r.Setup.ID == setupID {
			return r.DefaultRecipe
		}
	}
	t.Fatalf("セットプレイ一覧に id=%d が無い", setupID)
	return ""
}

// comboListDefaultRecipe はコンボ一覧から comboID の DefaultRecipe を引く。
func (e *orphanEnv) comboListDefaultRecipe(t *testing.T, comboID int64) string {
	t.Helper()
	list, err := e.combo.List(e.ctx, combosvc.ListFilter{UserID: 1})
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	for _, c := range list {
		if c.ID == comboID {
			return c.DefaultRecipe
		}
	}
	t.Fatalf("コンボ一覧に id=%d が無い", comboID)
	return ""
}

// assertDisplayIntact は、一覧 ・詳細 ・表記の解決が「ステップから作った正しい文字列」を
// 返すことを確かめる(孤児のキーに引きずられないこと)。
func (e *orphanEnv) assertDisplayIntact(t *testing.T, comboID, setupID int64) {
	t.Helper()
	wantCombo, err := e.nSvc.ComputeSingleCache(e.ctx, comboID, 1)
	if err != nil || wantCombo == "" {
		t.Fatalf("ComputeSingleCache(combo=%d, preset=1) = %q, %v", comboID, wantCombo, err)
	}
	got, err := e.combo.Get(e.ctx, comboID, 1)
	if err != nil {
		t.Fatalf("Get: %v", err)
	}
	if got.DefaultRecipe != wantCombo {
		t.Errorf("詳細の DefaultRecipe = %q, want %q", got.DefaultRecipe, wantCombo)
	}
	if s := e.comboListDefaultRecipe(t, comboID); s != wantCombo {
		t.Errorf("一覧の DefaultRecipe = %q, want %q", s, wantCombo)
	}
	if s, err := e.nSvc.ResolveComboRecipe(e.ctx, comboID, 1); err != nil || s != wantCombo {
		t.Errorf("ResolveComboRecipe(preset=1) = %q, %v; want %q", s, err, wantCombo)
	}

	wantSetup, err := e.nSvc.ComputeSingleSetupCache(e.ctx, setupID, 1)
	if err != nil || wantSetup == "" {
		t.Fatalf("ComputeSingleSetupCache(setup=%d, preset=1) = %q, %v", setupID, wantSetup, err)
	}
	if s := e.setupDefaultRecipe(t, setupID); s != wantSetup {
		t.Errorf("セットプレイ一覧の DefaultRecipe = %q, want %q", s, wantSetup)
	}
}

// ---------------------------------------------------------------------------
// 本線: ゴミ箱へ → プリセットを消す → 戻す
// ---------------------------------------------------------------------------

func TestTrashOrphanPresetKey_DeleteThenRestore_NoOrphanAndDisplayIntact(t *testing.T) {
	cases := []struct {
		name   string
		delete func(t *testing.T, e *orphanEnv, presetID int64)
	}{
		{
			name: "プリセットの削除",
			delete: func(t *testing.T, e *orphanEnv, presetID int64) {
				if err := e.preset.Delete(e.ctx, 1, presetID); err != nil {
					t.Fatalf("preset Delete: %v", err)
				}
			},
		},
		{
			// ★利用者の削除(M61-01・main に未着)と同じ部品の並びで代える。
			name: "利用者の削除と同じ部品の並び",
			delete: func(t *testing.T, e *orphanEnv, presetID int64) {
				tx, err := e.db.BeginTx(e.ctx, nil)
				if err != nil {
					t.Fatalf("begin tx: %v", err)
				}
				defer func() { _ = tx.Rollback() }()
				if err := e.nSvc.DeletePresetCache(e.ctx, tx, presetID); err != nil {
					t.Fatalf("DeletePresetCache: %v", err)
				}
				if _, err := e.pRepo.DeleteAliasesByPresetTx(e.ctx, tx, presetID); err != nil {
					t.Fatalf("DeleteAliasesByPresetTx: %v", err)
				}
				if err := e.pRepo.DeletePresetTx(e.ctx, tx, presetID); err != nil {
					t.Fatalf("DeletePresetTx: %v", err)
				}
				if err := tx.Commit(); err != nil {
					t.Fatalf("commit: %v", err)
				}
			},
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			e := newOrphanEnv(t)
			custom, err := e.preset.Create(e.ctx, 1, model.PresetCodeSRK, "束13 消すプリセット")
			if err != nil {
				t.Fatalf("preset Create: %v", err)
			}
			key := strconv.FormatInt(custom.ID, 10)
			comboID, setupID := e.createComboWithSetup(t)

			// 前提: 両方の recipe_cache にカスタムプリセットのキーが在る。
			if _, ok := cacheMap(t, e.db, "combos", comboID)[key]; !ok {
				t.Fatalf("前提が崩れている: combos の recipe_cache に %s が無い", key)
			}
			if _, ok := cacheMap(t, e.db, "setups", setupID)[key]; !ok {
				t.Fatalf("前提が崩れている: setups の recipe_cache に %s が無い", key)
			}

			e.trashBoth(t, comboID, setupID)

			// (1) ゴミ箱の行はキーを持たない(孤児の源が無い)。
			if raw := rawCache(t, e.db, "combos", comboID); raw != nil {
				t.Errorf("ゴミ箱のコンボの recipe_cache = %q, want NULL", *raw)
			}
			if raw := rawCache(t, e.db, "setups", setupID); raw != nil {
				t.Errorf("ゴミ箱のセットプレイの recipe_cache = %q, want NULL", *raw)
			}

			tc.delete(t, e, custom.ID)
			e.restoreBoth(t, comboID, setupID)

			// (2) 戻した行のキーは今あるプリセットだけ。
			assertKeysAreLivePresets(t, e.db, "combos", comboID, key)
			assertKeysAreLivePresets(t, e.db, "setups", setupID, key)
			// (3) 表示は正しく、消えたプリセットで引くと「見つからない」になる(古い文字列を返さない)。
			e.assertDisplayIntact(t, comboID, setupID)
			if _, err := e.nSvc.ResolveComboRecipe(e.ctx, comboID, custom.ID); !errors.Is(err, notation.ErrPresetNotFound) {
				t.Errorf("消えたプリセットの ResolveComboRecipe の誤り = %v, want ErrPresetNotFound", err)
			}
		})
	}
}

// ---------------------------------------------------------------------------
// 対照: ゴミ箱の行に孤児のキーが在った(古い DB 等)としても、戻した時点で消える
// ---------------------------------------------------------------------------

func TestTrashOrphanPresetKey_PlantedInTrashRow_DroppedOnRestore(t *testing.T) {
	e := newOrphanEnv(t)
	comboID, setupID := e.createComboWithSetup(t)
	e.trashBoth(t, comboID, setupID)

	setCache(t, e.db, "combos", comboID, map[string]string{orphanKey: "古い表記", "1": "古い表記"})
	setCache(t, e.db, "setups", setupID, map[string]string{orphanKey: "古い表記", "1": "古い表記"})

	e.restoreBoth(t, comboID, setupID)

	assertKeysAreLivePresets(t, e.db, "combos", comboID, orphanKey)
	assertKeysAreLivePresets(t, e.db, "setups", setupID, orphanKey)
	e.assertDisplayIntact(t, comboID, setupID)
}

// ---------------------------------------------------------------------------
// 対照: 生きた行に孤児のキーが在っても、読み出しは無視する。保存の作り直しで消える
// ---------------------------------------------------------------------------

func TestTrashOrphanPresetKey_PlantedInLiveRow_IgnoredOnRead(t *testing.T) {
	e := newOrphanEnv(t)
	comboID, setupID := e.createComboWithSetup(t)

	for _, table := range []string{"combos", "setups"} {
		id := comboID
		if table == "setups" {
			id = setupID
		}
		m := cacheMap(t, e.db, table, id)
		m[orphanKey] = "消えたプリセットの表記"
		setCache(t, e.db, table, id, m)
	}

	// 読み出しは孤児のキーを見ない。
	e.assertDisplayIntact(t, comboID, setupID)
	if _, err := e.nSvc.ResolveComboRecipe(e.ctx, comboID, 999999); !errors.Is(err, notation.ErrPresetNotFound) {
		t.Errorf("実在しないプリセットの ResolveComboRecipe の誤り = %v, want ErrPresetNotFound(孤児の文字列を返さない)", err)
	}
	// ★1 本のプリセットの作り直し(POST /api/presets/:id/recipe-cache/rebuild ＝RecomputePresetCache)は
	//   そのキーだけを書き、他のキーは残す(マージ)。⇒ 孤児のキーはここでは消えない(観測。読み出しで
	//   無視されるので害は無い。作り直しが全キーを掃除するように変わったら、この 2 行を直してよい)。
	if err := e.nSvc.RecomputePresetCache(e.ctx, 1); err != nil {
		t.Fatalf("RecomputePresetCache: %v", err)
	}
	if _, ok := cacheMap(t, e.db, "combos", comboID)[orphanKey]; !ok {
		t.Errorf("観測が変わった: RecomputePresetCache の後に孤児のキーが消えた(コメントを見て直すこと)")
	}

	// 保存の作り直し(RecomputeComboCache ／ RecomputeSetupCache ＝作成 ・キー変更 ・復元が呼ぶ)は丸ごと上書きで消す。
	tx, err := e.db.BeginTx(e.ctx, nil)
	if err != nil {
		t.Fatalf("begin tx: %v", err)
	}
	defer func() { _ = tx.Rollback() }()
	if err := e.nSvc.RecomputeComboCache(e.ctx, tx, comboID); err != nil {
		t.Fatalf("RecomputeComboCache: %v", err)
	}
	if err := e.nSvc.RecomputeSetupCache(e.ctx, tx, setupID); err != nil {
		t.Fatalf("RecomputeSetupCache: %v", err)
	}
	if err := tx.Commit(); err != nil {
		t.Fatalf("commit: %v", err)
	}
	assertKeysAreLivePresets(t, e.db, "combos", comboID, orphanKey)
	assertKeysAreLivePresets(t, e.db, "setups", setupID, orphanKey)
}
