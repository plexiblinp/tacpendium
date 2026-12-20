package user_test

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"strconv"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	comborepo "github.com/plexiblinp/tacpendium/internal/repository/combo"
	pcrepo "github.com/plexiblinp/tacpendium/internal/repository/playercompare"
	presetrepo "github.com/plexiblinp/tacpendium/internal/repository/preset"
	setuprepo "github.com/plexiblinp/tacpendium/internal/repository/setup"
	tagrepo "github.com/plexiblinp/tacpendium/internal/repository/tag"
	userrepo "github.com/plexiblinp/tacpendium/internal/repository/user"
	"github.com/plexiblinp/tacpendium/internal/service/notation"
	usersvc "github.com/plexiblinp/tacpendium/internal/service/user"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// M61-01: 利用者の完全削除(§4.1〜§4.3 ・§5 の Go サービスの行)。
//
// ★最重要の主張は「消すのはその人のタグ ・登録 ・カスタムプリセット ・利用者だけで、
// コンボ ・セットプレイ ・ほかの利用者のデータは 1 件も変わらない」である(チェックリスト §0.2 (1))。
// ⇒ 消す前と後の全表の写し(snapshotOthers)を比べる。

// failingTagRepo は利用者のタグを消す段で失敗を起こす(途中で失敗したら何も消えない、の確かめ)。
type failingTagRepo struct {
	tagrepo.Repository
}

func (failingTagRepo) DeleteByUserTx(context.Context, *sql.Tx, int64) (int64, error) {
	return 0, errors.New("injected failure before deleting tags")
}

type deleteFixture struct {
	db          *sql.DB
	svc         usersvc.Service
	defaultID   int64 // DefaultPresetID が返す値(テストが書き換える)
	snapshotErr error
	snapshots   int
	// onSnapshot はスナップショットを取る段(tx の外の判定の後 ・tx の前)で呼ばれる。
	// ★その間に状態が変わったことを模す(tx の中の再判定を確かめるため)。
	onSnapshot func()

	userA    int64 // 残る利用者(既定の 1 人＝migrations の default)
	userB    int64 // 消す利用者
	presetB  int64 // userB のカスタムプリセット
	presetA  int64 // userA のカスタムプリセット(残る)
	builtin  int64 // 組み込みプリセット
	comboX   int64 // B と A の両方のタグが貼られた有効なコンボ
	comboY   int64 // B のタグだけが貼られたゴミ箱のコンボ
	comboZ   int64 // 誰のタグも無いコンボ
	setupS   int64 // セットプレイ(recipe_cache に B のプリセットのキー)
	tagsOfB  int   // B のタグの件数(既定 3 ＋ 足した 1)
	tagsOfA0 int   // A のタグの件数(消す前)
	// M67-01 §4.4: 他プレイヤー比較の記録(子を含む)。B の記録は消え、A の記録は残る。
	compareB int64
	compareA int64
}

type fixtureOpt func(*usersvc.Deps, *deleteFixture)

func withTagRepo(r tagrepo.Repository) fixtureOpt {
	return func(d *usersvc.Deps, _ *deleteFixture) { d.TagRepo = r }
}

func newDeleteFixture(t *testing.T, opts ...fixtureOpt) *deleteFixture {
	t.Helper()
	db := dbtest.Setup(t)
	f := &deleteFixture{db: db}

	presetRepo := presetrepo.New(db)
	deps := usersvc.Deps{
		DB:              db,
		Repo:            userrepo.New(db),
		TagRepo:         tagrepo.New(db),
		PresetRepo:      presetRepo,
		Notation:        notation.New(db, presetRepo, comborepo.New(db), setuprepo.New(db)),
		DefaultPresetID: func() int64 { return f.defaultID },
		Snapshot: func(context.Context) error {
			f.snapshots++
			if f.onSnapshot != nil {
				f.onSnapshot()
			}
			return f.snapshotErr
		},
		PlayerCompareRepo: pcrepo.New(db),
	}
	for _, o := range opts {
		o(&deps, f)
	}
	// ★作る段は本物の部品で行う(failingTagRepo は削除だけを壊す)。
	setupSvc := usersvc.New(usersvc.Deps{DB: db, Repo: userrepo.New(db), TagRepo: tagrepo.New(db)})
	f.svc = usersvc.New(deps)

	ctx := context.Background()
	f.userA = 1
	b, err := setupSvc.Create(ctx, "M61-01 消す人")
	if err != nil {
		t.Fatalf("create user B: %v", err)
	}
	f.userB = b.ID

	if err := db.QueryRow(`SELECT id FROM presets WHERE is_builtin = 1 ORDER BY id LIMIT 1`).Scan(&f.builtin); err != nil {
		t.Fatalf("builtin preset: %v", err)
	}
	f.defaultID = f.builtin
	var moveID int64
	if err := db.QueryRow(`SELECT MIN(id) FROM moves`).Scan(&moveID); err != nil {
		t.Fatalf("move: %v", err)
	}
	f.presetB = dbtest.Insert(t, db, "presets", dbtest.Cols{
		"user_id": f.userB, "code": "custom_m61_b", "name": "B の記法", "base_preset_code": "numeric", "is_builtin": 0,
	})
	f.presetA = dbtest.Insert(t, db, "presets", dbtest.Cols{
		"user_id": f.userA, "code": "custom_m61_a", "name": "A の記法", "base_preset_code": "numeric", "is_builtin": 0,
	})
	dbtest.Insert(t, db, "preset_aliases", dbtest.Cols{"preset_id": f.presetB, "move_id": moveID, "alias_text": "B"})
	dbtest.Insert(t, db, "preset_aliases", dbtest.Cols{"preset_id": f.presetA, "move_id": moveID, "alias_text": "A"})

	cache := fmt.Sprintf(`{"%d":"builtin","%d":"b","%d":"a"}`, f.builtin, f.presetB, f.presetA)
	f.comboX = dbtest.Insert(t, db, "combos", dbtest.Cols{
		"character_id": 1, "is_draft": 0, "version": 1, "step_count": 1, "recipe_cache": cache,
	})
	f.comboY = dbtest.Insert(t, db, "combos", dbtest.Cols{
		"character_id": 1, "is_draft": 0, "version": 1, "step_count": 1,
		"deleted_at": dbtest.Raw("datetime('now')"),
	})
	f.comboZ = dbtest.Insert(t, db, "combos", dbtest.Cols{
		"character_id": 1, "is_draft": 0, "version": 1, "step_count": 1,
	})
	f.setupS = dbtest.Insert(t, db, "setups", dbtest.Cols{"character_id": 1, "recipe_cache": cache})

	tagB := dbtest.Insert(t, db, "tags", dbtest.Cols{"user_id": f.userB, "name": "B のタグ"})
	tagA := dbtest.Insert(t, db, "tags", dbtest.Cols{"user_id": f.userA, "name": "A のタグ"})
	var statusB int64
	if err := db.QueryRow(`SELECT MIN(id) FROM tags WHERE user_id = ? AND category = ?`,
		f.userB, model.TagCategoryMyComboStatus).Scan(&statusB); err != nil {
		t.Fatalf("status tag of B: %v", err)
	}
	dbtest.Insert(t, db, "combo_tags", dbtest.Cols{"combo_id": f.comboX, "tag_id": tagB})
	dbtest.Insert(t, db, "combo_tags", dbtest.Cols{"combo_id": f.comboX, "tag_id": statusB})
	dbtest.Insert(t, db, "combo_tags", dbtest.Cols{"combo_id": f.comboY, "tag_id": statusB})
	dbtest.Insert(t, db, "combo_tags", dbtest.Cols{"combo_id": f.comboX, "tag_id": tagA})

	// M67-01 §4.4: B と A の両方に他プレイヤー比較の記録(相手 ・項目 ・軸 ・評価つき)を 1 件ずつ。
	f.compareB = seedPlayerCompare(t, db, f.userB, "B の比較")
	f.compareA = seedPlayerCompare(t, db, f.userA, "A の比較")

	f.tagsOfB = countRows(t, db, `SELECT COUNT(*) FROM tags WHERE user_id = ?`, f.userB)
	f.tagsOfA0 = countRows(t, db, `SELECT COUNT(*) FROM tags WHERE user_id = ?`, f.userA)
	return f
}

func countRows(t *testing.T, db *sql.DB, q string, args ...any) int {
	t.Helper()
	var n int
	if err := db.QueryRow(q, args...).Scan(&n); err != nil {
		t.Fatalf("count %q: %v", q, err)
	}
	return n
}

// dumpRows は q の結果を 1 行 1 文字列へ畳む(消す前後の比較用)。
func dumpRows(t *testing.T, db *sql.DB, q string, args ...any) []string {
	t.Helper()
	rows, err := db.Query(q, args...)
	if err != nil {
		t.Fatalf("dump %q: %v", q, err)
	}
	defer rows.Close()
	cols, _ := rows.Columns()
	out := []string{}
	for rows.Next() {
		vals := make([]any, len(cols))
		ptrs := make([]any, len(cols))
		for i := range vals {
			ptrs[i] = &vals[i]
		}
		if err := rows.Scan(ptrs...); err != nil {
			t.Fatalf("scan: %v", err)
		}
		out = append(out, fmt.Sprint(vals...))
	}
	return out
}

// snapshotOthers は「消してはいけないもの」の全部を写す。
// ★combos ・setups は recipe_cache を除いた列で比べる(B のプリセットのキーは落ちるのが正しい)。
// ★combos.version ・updated_at も変わらないことをここで見る。
func (f *deleteFixture) snapshotOthers(t *testing.T) map[string][]string {
	t.Helper()
	return map[string][]string{
		"users(other)":   dumpRows(t, f.db, `SELECT * FROM users WHERE id <> ? ORDER BY id`, f.userB),
		"tags(other)":    dumpRows(t, f.db, `SELECT * FROM tags WHERE user_id <> ? ORDER BY id`, f.userB),
		"presets(other)": dumpRows(t, f.db, `SELECT * FROM presets WHERE user_id IS NULL OR user_id <> ? ORDER BY id`, f.userB),
		"preset_aliases(other)": dumpRows(t, f.db,
			`SELECT * FROM preset_aliases WHERE preset_id <> ? ORDER BY id`, f.presetB),
		"combo_tags(other)": dumpRows(t, f.db, `SELECT ct.* FROM combo_tags ct JOIN tags t ON t.id = ct.tag_id
			WHERE t.user_id <> ? ORDER BY ct.combo_id, ct.tag_id`, f.userB),
		"combos": dumpRows(t, f.db, `SELECT id, character_id, is_draft, version, step_count, created_at, updated_at,
			deleted_at FROM combos ORDER BY id`),
		"setups": dumpRows(t, f.db, `SELECT id, character_id, name, step_count, version, created_at, updated_at,
			deleted_at FROM setups ORDER BY id`),
		// M67-01 §4.4: ほかの利用者の他プレイヤー比較の記録と子(5 表)。
		"player_compare_sessions(other)": dumpRows(t, f.db,
			`SELECT * FROM player_compare_sessions WHERE user_id <> ? ORDER BY id`, f.userB),
		"player_compare_targets(other)": dumpRows(t, f.db, `SELECT t.* FROM player_compare_targets t
			JOIN player_compare_sessions s ON s.id = t.session_id WHERE s.user_id <> ? ORDER BY t.id`, f.userB),
		"player_compare_items(other)": dumpRows(t, f.db, `SELECT i.* FROM player_compare_items i
			JOIN player_compare_targets t ON t.id = i.target_id
			JOIN player_compare_sessions s ON s.id = t.session_id WHERE s.user_id <> ? ORDER BY i.id`, f.userB),
		"player_compare_axes(other)": dumpRows(t, f.db, `SELECT a.* FROM player_compare_axes a
			JOIN player_compare_sessions s ON s.id = a.session_id WHERE s.user_id <> ? ORDER BY a.id`, f.userB),
		"player_compare_axis_values(other)": dumpRows(t, f.db, `SELECT v.* FROM player_compare_axis_values v
			JOIN player_compare_axes a ON a.id = v.axis_id
			JOIN player_compare_sessions s ON s.id = a.session_id WHERE s.user_id <> ? ORDER BY v.axis_id, v.target_id`, f.userB),
	}
}

func cacheKeys(t *testing.T, db *sql.DB, table string, id int64) map[string]string {
	t.Helper()
	var raw sql.NullString
	if err := db.QueryRow(`SELECT recipe_cache FROM `+table+` WHERE id = ?`, id).Scan(&raw); err != nil {
		t.Fatalf("recipe_cache %s %d: %v", table, id, err)
	}
	m := map[string]string{}
	if raw.Valid && raw.String != "" {
		if err := json.Unmarshal([]byte(raw.String), &m); err != nil {
			t.Fatalf("unmarshal: %v", err)
		}
	}
	return m
}

func (f *deleteFixture) assertNothingDeleted(t *testing.T, before map[string][]string) {
	t.Helper()
	if got := countRows(t, f.db, `SELECT COUNT(*) FROM users WHERE id = ?`, f.userB); got != 1 {
		t.Errorf("利用者 B が消えている(%d)", got)
	}
	if got := countRows(t, f.db, `SELECT COUNT(*) FROM tags WHERE user_id = ?`, f.userB); got != f.tagsOfB {
		t.Errorf("B のタグ = %d, want %d", got, f.tagsOfB)
	}
	if got := countRows(t, f.db, `SELECT COUNT(*) FROM presets WHERE id = ?`, f.presetB); got != 1 {
		t.Errorf("B のプリセットが消えている")
	}
	if got := countRows(t, f.db, `SELECT COUNT(*) FROM preset_aliases WHERE preset_id = ?`, f.presetB); got != 1 {
		t.Errorf("B のプリセットのエイリアスが消えている")
	}
	if got := countRows(t, f.db, `SELECT COUNT(*) FROM combo_tags ct JOIN tags t ON t.id = ct.tag_id WHERE t.user_id = ?`, f.userB); got != 3 {
		t.Errorf("B の登録 = %d, want 3", got)
	}
	if _, ok := cacheKeys(t, f.db, "combos", f.comboX)[strconv.FormatInt(f.presetB, 10)]; !ok {
		t.Errorf("拒んだ / 失敗したのに B のプリセットのキーが落ちている")
	}
	// M67-01 §4.4: B の他プレイヤー比較の記録と子も残っている。
	if got := countPlayerCompareRows(t, f.db, f.compareB); got != playerCompareRowsPerSeed {
		t.Errorf("拒んだ / 失敗したのに B の他プレイヤー比較の行 = %d, want %d", got, playerCompareRowsPerSeed)
	}
	f.assertOthersUnchanged(t, before)
}

func (f *deleteFixture) assertOthersUnchanged(t *testing.T, before map[string][]string) {
	t.Helper()
	after := f.snapshotOthers(t)
	for k, want := range before {
		got := after[k]
		if fmt.Sprint(got) != fmt.Sprint(want) {
			t.Errorf("%s が変わった:\n before=%v\n after =%v", k, want, got)
		}
	}
}

// §4.2: 消えるのは B のタグ ・登録 ・カスタムプリセット ・利用者だけ。ほかは 1 件も変わらない。
func TestDelete_RemovesOnlyTheUsersData(t *testing.T) {
	f := newDeleteFixture(t)
	before := f.snapshotOthers(t)

	if err := f.svc.Delete(context.Background(), f.userA, f.userB); err != nil {
		t.Fatalf("Delete: %v", err)
	}

	for q, want := range map[string]int{
		`SELECT COUNT(*) FROM users WHERE id = ?`:        0,
		`SELECT COUNT(*) FROM tags WHERE user_id = ?`:    0,
		`SELECT COUNT(*) FROM presets WHERE user_id = ?`: 0,
	} {
		if got := countRows(t, f.db, q, f.userB); got != want {
			t.Errorf("%s = %d, want %d", q, got, want)
		}
	}
	if got := countRows(t, f.db, `SELECT COUNT(*) FROM preset_aliases WHERE preset_id = ?`, f.presetB); got != 0 {
		t.Errorf("B のプリセットのエイリアスが残っている(%d)", got)
	}
	// ★B のタグの combo_tags は B のタグごと消える。孤児(tags に無い tag_id)も残らない。
	if got := countRows(t, f.db, `SELECT COUNT(*) FROM combo_tags WHERE tag_id NOT IN (SELECT id FROM tags)`); got != 0 {
		t.Errorf("combo_tags に孤児が残っている(%d)", got)
	}
	f.assertOthersUnchanged(t, before)
	if got := countRows(t, f.db, `SELECT COUNT(*) FROM tags WHERE user_id = ?`, f.userA); got != f.tagsOfA0 {
		t.Errorf("A のタグ = %d, want %d", got, f.tagsOfA0)
	}
	if f.snapshots != 1 {
		t.Errorf("スナップショットを %d 回取った, want 1", f.snapshots)
	}
}

// §4.2-(1): 消した人のプリセットのキーが recipe_cache に残らない。ほかのキーは残る。
func TestDelete_DropsRecipeCacheKeysOfTheUsersPresets(t *testing.T) {
	f := newDeleteFixture(t)
	if err := f.svc.Delete(context.Background(), f.userA, f.userB); err != nil {
		t.Fatalf("Delete: %v", err)
	}
	for _, tc := range []struct {
		table string
		id    int64
	}{{"combos", f.comboX}, {"setups", f.setupS}} {
		keys := cacheKeys(t, f.db, tc.table, tc.id)
		if _, ok := keys[strconv.FormatInt(f.presetB, 10)]; ok {
			t.Errorf("%s %d: 消した人のプリセットのキーが残っている: %v", tc.table, tc.id, keys)
		}
		for _, keep := range []int64{f.builtin, f.presetA} {
			if _, ok := keys[strconv.FormatInt(keep, 10)]; !ok {
				t.Errorf("%s %d: 残すべきキー %d が落ちた: %v", tc.table, tc.id, keep, keys)
			}
		}
	}
}

// §4.2: 1 つのトランザクション。途中(タグを消す段)で失敗したら何も消えない。
func TestDelete_FailureMidwayDeletesNothing(t *testing.T) {
	var f *deleteFixture
	f = newDeleteFixture(t, func(d *usersvc.Deps, _ *deleteFixture) {
		d.TagRepo = failingTagRepo{Repository: d.TagRepo}
	})
	before := f.snapshotOthers(t)

	err := f.svc.Delete(context.Background(), f.userA, f.userB)
	if err == nil {
		t.Fatal("途中で失敗させたのに成功した")
	}
	f.assertNothingDeleted(t, before)
}

// §4.3-1: 自分自身(要求のセッションの利用者)は消せない。
func TestDelete_RefusesSelf(t *testing.T) {
	f := newDeleteFixture(t)
	before := f.snapshotOthers(t)
	err := f.svc.Delete(context.Background(), f.userB, f.userB)
	if !errors.Is(err, usersvc.ErrDeleteSelf) {
		t.Fatalf("err = %v, want ErrDeleteSelf", err)
	}
	f.assertNothingDeleted(t, before)
	if f.snapshots != 0 {
		t.Errorf("拒んだのにスナップショットを取った")
	}
}

// §4.3-2: 最後の 1 人は消せない。★自分自身と区別するため、actor は別の id(居ない利用者)にする。
// ★actor がその人自身(1 人のときの実際の形＝Resolve は必ずその人を返す)でも「最後の 1 人」を返す
// (判定の順＝最後の 1 人が先。末尾で見る)。
func TestDelete_RefusesLastUser(t *testing.T) {
	db := dbtest.Setup(t)
	presetRepo := presetrepo.New(db)
	svc := usersvc.New(usersvc.Deps{
		DB: db, Repo: userrepo.New(db), TagRepo: tagrepo.New(db), PresetRepo: presetRepo,
		Notation:          notation.New(db, presetRepo, comborepo.New(db), setuprepo.New(db)),
		DefaultPresetID:   func() int64 { return 0 },
		Snapshot:          func(context.Context) error { return nil },
		PlayerCompareRepo: pcrepo.New(db),
	})
	if n := countRows(t, db, `SELECT COUNT(*) FROM users`); n != 1 {
		t.Fatalf("前提: 利用者は 1 人(%d)", n)
	}
	err := svc.Delete(context.Background(), 999, 1)
	if !errors.Is(err, usersvc.ErrDeleteLastUser) {
		t.Fatalf("err = %v, want ErrDeleteLastUser", err)
	}
	if n := countRows(t, db, `SELECT COUNT(*) FROM users`); n != 1 {
		t.Errorf("最後の 1 人が消えた")
	}
	p, err := svc.DeletionPreview(context.Background(), 999, 1)
	if err != nil {
		t.Fatalf("preview: %v", err)
	}
	if p.Deletable || p.Reason == nil || *p.Reason != model.UserDeleteBlockLastUser {
		t.Errorf("preview = %+v, want last_user", p)
	}
	if err := svc.Delete(context.Background(), 1, 1); !errors.Is(err, usersvc.ErrDeleteLastUser) {
		t.Errorf("自分 1 人のとき err = %v, want ErrDeleteLastUser(自分自身より先)", err)
	}
	self, err := svc.DeletionPreview(context.Background(), 1, 1)
	if err != nil || self.Reason == nil || *self.Reason != model.UserDeleteBlockLastUser {
		t.Errorf("自分 1 人のとき preview = %+v (%v), want last_user", self, err)
	}
}

// §4.3-3: 既定のプリセットがその人のカスタムを指すなら消せない。
func TestDelete_RefusesWhenDefaultPresetIsTheUsers(t *testing.T) {
	f := newDeleteFixture(t)
	f.defaultID = f.presetB
	before := f.snapshotOthers(t)
	err := f.svc.Delete(context.Background(), f.userA, f.userB)
	if !errors.Is(err, usersvc.ErrDeleteDefaultPreset) {
		t.Fatalf("err = %v, want ErrDeleteDefaultPreset", err)
	}
	f.assertNothingDeleted(t, before)

	// ★ほかの利用者(A)のカスタムが既定でも、B は消せる(判定はその人のプリセットだけを見る)。
	f.defaultID = f.presetA
	if err := f.svc.Delete(context.Background(), 999, f.userB); err != nil {
		t.Fatalf("A のプリセットが既定のとき B を消せない: %v", err)
	}
}

// §4.3: 削除の時点でもう一度判定する。件数の口を見た後に既定のプリセットが変わったら拒む。
func TestDelete_RechecksAtDeleteTime(t *testing.T) {
	f := newDeleteFixture(t)
	p, err := f.svc.DeletionPreview(context.Background(), f.userA, f.userB)
	if err != nil || !p.Deletable {
		t.Fatalf("前提: preview は消せる(%+v, %v)", p, err)
	}
	f.defaultID = f.presetB // 件数の口を見た後で状態が変わった
	if err := f.svc.Delete(context.Background(), f.userA, f.userB); !errors.Is(err, usersvc.ErrDeleteDefaultPreset) {
		t.Fatalf("err = %v, want ErrDeleteDefaultPreset", err)
	}
}

// §4.3: tx の中でもう一度判定する。tx の外の判定を通った後(スナップショットを取る間)に
// 状態が変わったら、tx の中の判定で拒む。★件数の口の後に変える上のテストは tx の外の判定でも赤になる
// ので、tx の中の判定だけを見るにはこの位置で変える必要がある(レビュー 中-1)。
func TestDelete_RechecksInsideTransaction(t *testing.T) {
	t.Run("既定のプリセットが変わった", func(t *testing.T) {
		f := newDeleteFixture(t)
		f.onSnapshot = func() { f.defaultID = f.presetB }
		before := f.snapshotOthers(t)
		if err := f.svc.Delete(context.Background(), f.userA, f.userB); !errors.Is(err, usersvc.ErrDeleteDefaultPreset) {
			t.Fatalf("err = %v, want ErrDeleteDefaultPreset", err)
		}
		f.assertNothingDeleted(t, before)
	})
	t.Run("ほかの利用者が消えて最後の 1 人になった", func(t *testing.T) {
		f := newDeleteFixture(t)
		// ★A を直に消して B だけを残す(別の要求が先に消した、を模す)。actor は居ない id にする。
		f.onSnapshot = func() {
			if _, err := f.db.Exec(`DELETE FROM users WHERE id = ?`, f.userA); err != nil {
				t.Errorf("delete A: %v", err)
			}
		}
		if err := f.svc.Delete(context.Background(), 999, f.userB); !errors.Is(err, usersvc.ErrDeleteLastUser) {
			t.Fatalf("err = %v, want ErrDeleteLastUser", err)
		}
		if got := countRows(t, f.db, `SELECT COUNT(*) FROM users WHERE id = ?`, f.userB); got != 1 {
			t.Errorf("最後の 1 人(B)が消えた")
		}
	})
}

// §9.4-2: スナップショットを取れなければ消さない。
func TestDelete_RefusesWhenSnapshotFails(t *testing.T) {
	f := newDeleteFixture(t)
	f.snapshotErr = errors.New("disk full")
	before := f.snapshotOthers(t)
	err := f.svc.Delete(context.Background(), f.userA, f.userB)
	if !errors.Is(err, usersvc.ErrSnapshotFailed) {
		t.Fatalf("err = %v, want ErrSnapshotFailed", err)
	}
	f.assertNothingDeleted(t, before)
}

// §4.1: 件数(タグ ・マイコンボの登録 ・プリセット)と消せるか。
func TestDeletionPreview_Counts(t *testing.T) {
	f := newDeleteFixture(t)
	p, err := f.svc.DeletionPreview(context.Background(), f.userA, f.userB)
	if err != nil {
		t.Fatalf("preview: %v", err)
	}
	// タグ＝既定 3 ＋ 足した 1。登録＝X(B のタグ 2 つでも 1 件)＋ Y(ゴミ箱)。プリセット＝1。
	// 他プレイヤー比較の記録＝1(M67-01 §4.4。子の行は数えない)。
	if p.Tags != 4 || p.MyCombos != 2 || p.Presets != 1 || p.PlayerCompareSessions != 1 || !p.Deletable || p.Reason != nil {
		t.Errorf("preview = %+v, want tags=4 myCombos=2 presets=1 playerCompareSessions=1 deletable", p)
	}

	self, err := f.svc.DeletionPreview(context.Background(), f.userB, f.userB)
	if err != nil {
		t.Fatalf("preview self: %v", err)
	}
	if self.Deletable || self.Reason == nil || *self.Reason != model.UserDeleteBlockSelf {
		t.Errorf("preview self = %+v, want self", self)
	}
	f.defaultID = f.presetB
	def, err := f.svc.DeletionPreview(context.Background(), f.userA, f.userB)
	if err != nil {
		t.Fatalf("preview default: %v", err)
	}
	if def.Deletable || def.Reason == nil || *def.Reason != model.UserDeleteBlockDefaultPreset {
		t.Errorf("preview default = %+v, want default_preset", def)
	}
}

// §4.1 ・§4.2: 居ない利用者は ErrNotFound(ハンドラで 404)。
func TestDeleteAndPreview_NotFound(t *testing.T) {
	f := newDeleteFixture(t)
	if _, err := f.svc.DeletionPreview(context.Background(), f.userA, 99999); !errors.Is(err, usersvc.ErrNotFound) {
		t.Errorf("preview err = %v, want ErrNotFound", err)
	}
	if err := f.svc.Delete(context.Background(), f.userA, 99999); !errors.Is(err, usersvc.ErrNotFound) {
		t.Errorf("delete err = %v, want ErrNotFound", err)
	}
}
