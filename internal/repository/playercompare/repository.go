// Package playercompare は他プレイヤー比較の記録(M67-01)に関する SQL クエリを集約する。
//
// ★どのクエリも user_id で絞る(タグと同じ型)。他の利用者の記録は「無い」と同じに見える
// (ErrNotFound)。⇒ API は 404 を返し、存在を漏らさない。
// ★子の表の ON DELETE CASCADE は二重の保険。丸ごと保存(Replace)・削除は子を明示的に消す。
package playercompare

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"sort"
	"strings"

	"github.com/plexiblinp/tacpendium/internal/model"
)

// ErrNotFound は記録が無い(他の利用者の記録を含む)ことを表す。
var ErrNotFound = errors.New("playercompare: not found")

// 一覧の件数の既定と上限(コンボの一覧と同じ値)。
const (
	DefaultListLimit = 100
	MaxListLimit     = 1000
)

// ListFilter は一覧の絞り込みとページ送り。
type ListFilter struct {
	// SelfCharacterID が非 nil なら、自キャラがそのキャラの記録だけを返す。
	SelfCharacterID *int64
	// Limit が 0 以下なら DefaultListLimit、MaxListLimit を超えたら MaxListLimit。
	Limit int
	// Offset が負なら 0。
	Offset int
}

// Repository は他プレイヤー比較の記録の永続化を担う。
type Repository interface {
	// List は利用者の記録を新しい順(created_at 降順 ・id 降順)で返す。各行に相手の数を付ける。
	List(ctx context.Context, userID int64, f ListFilter) ([]model.PlayerCompareSessionSummary, error)
	// Count は List と同じ絞り込みの全件数を返す(ページ送りは見ない)。
	Count(ctx context.Context, userID int64, f ListFilter) (int, error)
	// Get は記録 1 件の全部を返す。無い ・他の利用者の記録なら ErrNotFound。
	Get(ctx context.Context, userID, id int64) (*model.PlayerCompareSession, error)
	// Create は記録を作り、その id を返す(1 トランザクション)。in は検査 ・正規化の済んだもの。
	Create(ctx context.Context, userID int64, in model.PlayerCompareSessionInput) (int64, error)
	// Replace は記録の中身を丸ごと置き換える(1 トランザクション ・後の保存が勝つ)。
	// 無い ・他の利用者の記録なら ErrNotFound(何も書かない)。子の id は振り直しになる。
	Replace(ctx context.Context, userID, id int64, in model.PlayerCompareSessionInput) error
	// Delete は記録と子を物理削除する。無い ・他の利用者の記録なら ErrNotFound。
	Delete(ctx context.Context, userID, id int64) error

	// CountByUser は利用者の記録の数を返す(利用者の削除の件数の口)。tx が nil なら DB を直に使う。
	CountByUser(ctx context.Context, tx *sql.Tx, userID int64) (int, error)
	// DeleteByUserTx は利用者の記録と子をすべて消し、消した記録の数を返す(利用者の削除)。
	DeleteByUserTx(ctx context.Context, tx *sql.Tx, userID int64) (int64, error)
}

type repository struct {
	db *sql.DB
}

// New はリポジトリを構築する。
func New(db *sql.DB) Repository {
	return &repository{db: db}
}

// querier は *sql.DB と *sql.Tx の共通部分。
type querier interface {
	ExecContext(ctx context.Context, query string, args ...any) (sql.Result, error)
	QueryContext(ctx context.Context, query string, args ...any) (*sql.Rows, error)
	QueryRowContext(ctx context.Context, query string, args ...any) *sql.Row
}

func (r *repository) on(tx *sql.Tx) querier {
	if tx != nil {
		return tx
	}
	return r.db
}

// ---------------------------------------------------------------------------
// 一覧
// ---------------------------------------------------------------------------

func listWhere(userID int64, f ListFilter) (string, []any) {
	where := "s.user_id = ?"
	args := []any{userID}
	if f.SelfCharacterID != nil {
		where += " AND s.self_character_id = ?"
		args = append(args, *f.SelfCharacterID)
	}
	return where, args
}

func (r *repository) List(ctx context.Context, userID int64, f ListFilter) ([]model.PlayerCompareSessionSummary, error) {
	limit := f.Limit
	if limit <= 0 {
		limit = DefaultListLimit
	}
	if limit > MaxListLimit {
		limit = MaxListLimit
	}
	offset := f.Offset
	if offset < 0 {
		offset = 0
	}
	where, args := listWhere(userID, f)
	// ★datetime('now') は秒の精度なので、同じ秒に作った記録の順を id で決める(ページの境で重ならない)。
	q := `SELECT s.id, s.title, s.self_character_id, s.opponent_character_id, s.opponent_category, s.self_state,
		(SELECT count(*) FROM player_compare_targets t WHERE t.session_id = s.id), s.created_at, s.updated_at
		FROM player_compare_sessions s WHERE ` + where + `
		ORDER BY s.created_at DESC, s.id DESC LIMIT ? OFFSET ?`
	args = append(args, limit, offset)
	rows, err := r.db.QueryContext(ctx, q, args...)
	if err != nil {
		return nil, fmt.Errorf("list player compare sessions: %w", err)
	}
	defer rows.Close()
	items := []model.PlayerCompareSessionSummary{}
	for rows.Next() {
		var s model.PlayerCompareSessionSummary
		if err := rows.Scan(&s.ID, &s.Title, &s.SelfCharacterID, &s.OpponentCharacterID, &s.OpponentCategory,
			&s.SelfState, &s.TargetCount, &s.CreatedAt, &s.UpdatedAt); err != nil {
			return nil, fmt.Errorf("scan player compare session: %w", err)
		}
		items = append(items, s)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate player compare sessions: %w", err)
	}
	return items, nil
}

func (r *repository) Count(ctx context.Context, userID int64, f ListFilter) (int, error) {
	where, args := listWhere(userID, f)
	var n int
	if err := r.db.QueryRowContext(ctx, `SELECT count(*) FROM player_compare_sessions s WHERE `+where, args...).Scan(&n); err != nil {
		return 0, fmt.Errorf("count player compare sessions: %w", err)
	}
	return n, nil
}

// ---------------------------------------------------------------------------
// 1 件
// ---------------------------------------------------------------------------

func (r *repository) Get(ctx context.Context, userID, id int64) (*model.PlayerCompareSession, error) {
	var s model.PlayerCompareSession
	err := r.db.QueryRowContext(ctx, `SELECT id, title, self_character_id, opponent_character_id, opponent_category,
		self_state, created_at, updated_at FROM player_compare_sessions WHERE id = ? AND user_id = ?`, id, userID).
		Scan(&s.ID, &s.Title, &s.SelfCharacterID, &s.OpponentCharacterID, &s.OpponentCategory, &s.SelfState,
			&s.CreatedAt, &s.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("get player compare session: %w", err)
	}

	targets, err := r.loadTargets(ctx, id)
	if err != nil {
		return nil, err
	}
	indexByID := make(map[int64]int, len(targets))
	for i, t := range targets {
		indexByID[t.ID] = i
	}
	if err := r.loadItems(ctx, id, targets, indexByID); err != nil {
		return nil, err
	}
	axes, err := r.loadAxes(ctx, id, indexByID)
	if err != nil {
		return nil, err
	}
	s.Targets = targets
	s.Axes = axes
	return &s, nil
}

// loadTargets は相手を Tier の並び → position → id の順で返す。
func (r *repository) loadTargets(ctx context.Context, sessionID int64) ([]model.PlayerCompareTarget, error) {
	rows, err := r.db.QueryContext(ctx, `SELECT id, tier, name, external_id, state, position
		FROM player_compare_targets WHERE session_id = ?`, sessionID)
	if err != nil {
		return nil, fmt.Errorf("load player compare targets: %w", err)
	}
	defer rows.Close()
	targets := []model.PlayerCompareTarget{}
	for rows.Next() {
		t := model.PlayerCompareTarget{Items: []model.PlayerCompareItem{}}
		if err := rows.Scan(&t.ID, &t.Tier, &t.Name, &t.ExternalID, &t.State, &t.Position); err != nil {
			return nil, fmt.Errorf("scan player compare target: %w", err)
		}
		targets = append(targets, t)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate player compare targets: %w", err)
	}
	// ★並びの規則は Go に置く(Tier の並びの正典＝model.PlayerCompareTiers を SQL へ写さない)。
	sort.SliceStable(targets, func(i, j int) bool {
		ri, _ := model.PlayerCompareTierRank(targets[i].Tier)
		rj, _ := model.PlayerCompareTierRank(targets[j].Tier)
		if ri != rj {
			return ri < rj
		}
		if targets[i].Position != targets[j].Position {
			return targets[i].Position < targets[j].Position
		}
		return targets[i].ID < targets[j].ID
	})
	return targets, nil
}

// loadItems は項目を相手ごとにグループの並び → position → id の順で詰める。
func (r *repository) loadItems(ctx context.Context, sessionID int64, targets []model.PlayerCompareTarget, indexByID map[int64]int) error {
	rows, err := r.db.QueryContext(ctx, `SELECT i.id, i.target_id, i.group_kind, i.text, i.position
		FROM player_compare_items i JOIN player_compare_targets t ON t.id = i.target_id
		WHERE t.session_id = ?`, sessionID)
	if err != nil {
		return fmt.Errorf("load player compare items: %w", err)
	}
	defer rows.Close()
	for rows.Next() {
		var it model.PlayerCompareItem
		var targetID int64
		if err := rows.Scan(&it.ID, &targetID, &it.GroupKind, &it.Text, &it.Position); err != nil {
			return fmt.Errorf("scan player compare item: %w", err)
		}
		idx, ok := indexByID[targetID]
		if !ok {
			continue
		}
		targets[idx].Items = append(targets[idx].Items, it)
	}
	if err := rows.Err(); err != nil {
		return fmt.Errorf("iterate player compare items: %w", err)
	}
	for i := range targets {
		items := targets[i].Items
		sort.SliceStable(items, func(a, b int) bool {
			ga, _ := model.PlayerCompareGroupRank(items[a].GroupKind)
			gb, _ := model.PlayerCompareGroupRank(items[b].GroupKind)
			if ga != gb {
				return ga < gb
			}
			if items[a].Position != items[b].Position {
				return items[a].Position < items[b].Position
			}
			return items[a].ID < items[b].ID
		})
	}
	return nil
}

// loadAxes は軸を position → id の順で返し、評価を相手の並びの添字で付ける。
func (r *repository) loadAxes(ctx context.Context, sessionID int64, indexByID map[int64]int) ([]model.PlayerCompareAxis, error) {
	rows, err := r.db.QueryContext(ctx, `SELECT id, axis_name, position FROM player_compare_axes
		WHERE session_id = ? ORDER BY position, id`, sessionID)
	if err != nil {
		return nil, fmt.Errorf("load player compare axes: %w", err)
	}
	axes := []model.PlayerCompareAxis{}
	axisIndex := map[int64]int{}
	for rows.Next() {
		a := model.PlayerCompareAxis{Values: []model.PlayerCompareAxisValue{}}
		if err := rows.Scan(&a.ID, &a.Name, &a.Position); err != nil {
			rows.Close()
			return nil, fmt.Errorf("scan player compare axis: %w", err)
		}
		axisIndex[a.ID] = len(axes)
		axes = append(axes, a)
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return nil, fmt.Errorf("iterate player compare axes: %w", err)
	}
	rows.Close()

	vrows, err := r.db.QueryContext(ctx, `SELECT v.axis_id, v.target_id, v.text
		FROM player_compare_axis_values v JOIN player_compare_axes a ON a.id = v.axis_id
		WHERE a.session_id = ?`, sessionID)
	if err != nil {
		return nil, fmt.Errorf("load player compare axis values: %w", err)
	}
	defer vrows.Close()
	for vrows.Next() {
		var axisID int64
		var v model.PlayerCompareAxisValue
		if err := vrows.Scan(&axisID, &v.TargetID, &v.Text); err != nil {
			return nil, fmt.Errorf("scan player compare axis value: %w", err)
		}
		ai, ok := axisIndex[axisID]
		ti, ok2 := indexByID[v.TargetID]
		if !ok || !ok2 {
			continue
		}
		v.TargetIndex = ti
		axes[ai].Values = append(axes[ai].Values, v)
	}
	if err := vrows.Err(); err != nil {
		return nil, fmt.Errorf("iterate player compare axis values: %w", err)
	}
	for i := range axes {
		vals := axes[i].Values
		sort.Slice(vals, func(a, b int) bool { return vals[a].TargetIndex < vals[b].TargetIndex })
	}
	return axes, nil
}

// ---------------------------------------------------------------------------
// 書き込み
// ---------------------------------------------------------------------------

func (r *repository) Create(ctx context.Context, userID int64, in model.PlayerCompareSessionInput) (int64, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return 0, fmt.Errorf("create player compare session: begin tx: %w", err)
	}
	defer func() { _ = tx.Rollback() }()

	res, err := tx.ExecContext(ctx, `INSERT INTO player_compare_sessions
		(user_id, title, self_character_id, opponent_character_id, opponent_category, self_state)
		VALUES (?, ?, ?, ?, ?, ?)`,
		userID, in.Title, in.SelfCharacterID, in.OpponentCharacterID, in.OpponentCategory, in.SelfState)
	if err != nil {
		return 0, fmt.Errorf("insert player compare session: %w", err)
	}
	id, err := res.LastInsertId()
	if err != nil {
		return 0, fmt.Errorf("player compare session last insert id: %w", err)
	}
	if err := insertChildren(ctx, tx, id, in); err != nil {
		return 0, err
	}
	if err := tx.Commit(); err != nil {
		return 0, fmt.Errorf("create player compare session: commit: %w", err)
	}
	return id, nil
}

func (r *repository) Replace(ctx context.Context, userID, id int64, in model.PlayerCompareSessionInput) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("replace player compare session: begin tx: %w", err)
	}
	defer func() { _ = tx.Rollback() }()

	res, err := tx.ExecContext(ctx, `UPDATE player_compare_sessions SET title = ?, self_character_id = ?,
		opponent_character_id = ?, opponent_category = ?, self_state = ?, updated_at = datetime('now')
		WHERE id = ? AND user_id = ?`,
		in.Title, in.SelfCharacterID, in.OpponentCharacterID, in.OpponentCategory, in.SelfState, id, userID)
	if err != nil {
		return fmt.Errorf("update player compare session: %w", err)
	}
	n, err := res.RowsAffected()
	if err != nil {
		return fmt.Errorf("update player compare session rows affected: %w", err)
	}
	if n == 0 {
		return ErrNotFound
	}
	if err := deleteChildren(ctx, tx, "session_id = ?", id); err != nil {
		return err
	}
	if err := insertChildren(ctx, tx, id, in); err != nil {
		return err
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("replace player compare session: commit: %w", err)
	}
	return nil
}

func (r *repository) Delete(ctx context.Context, userID, id int64) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("delete player compare session: begin tx: %w", err)
	}
	defer func() { _ = tx.Rollback() }()

	var owned int
	if err := tx.QueryRowContext(ctx, `SELECT count(*) FROM player_compare_sessions WHERE id = ? AND user_id = ?`,
		id, userID).Scan(&owned); err != nil {
		return fmt.Errorf("check player compare session owner: %w", err)
	}
	if owned == 0 {
		return ErrNotFound
	}
	if err := deleteChildren(ctx, tx, "session_id = ?", id); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM player_compare_sessions WHERE id = ? AND user_id = ?`, id, userID); err != nil {
		return fmt.Errorf("delete player compare session: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("delete player compare session: commit: %w", err)
	}
	return nil
}

func (r *repository) CountByUser(ctx context.Context, tx *sql.Tx, userID int64) (int, error) {
	var n int
	if err := r.on(tx).QueryRowContext(ctx, `SELECT count(*) FROM player_compare_sessions WHERE user_id = ?`, userID).Scan(&n); err != nil {
		return 0, fmt.Errorf("count player compare sessions by user: %w", err)
	}
	return n, nil
}

func (r *repository) DeleteByUserTx(ctx context.Context, tx *sql.Tx, userID int64) (int64, error) {
	q := r.on(tx)
	// ★子を明示的に消す(CASCADE は二重の保険)。
	if err := deleteChildren(ctx, q, "session_id IN (SELECT id FROM player_compare_sessions WHERE user_id = ?)", userID); err != nil {
		return 0, err
	}
	res, err := q.ExecContext(ctx, `DELETE FROM player_compare_sessions WHERE user_id = ?`, userID)
	if err != nil {
		return 0, fmt.Errorf("delete player compare sessions by user: %w", err)
	}
	n, err := res.RowsAffected()
	if err != nil {
		return 0, fmt.Errorf("delete player compare sessions by user rows affected: %w", err)
	}
	return n, nil
}

// deleteChildren は記録の子(評価 → 項目 → 相手 → 軸)を消す。sessionCond は
// player_compare_targets ・player_compare_axes の session_id を絞る条件(? を 1 つ持つ)。
func deleteChildren(ctx context.Context, q querier, sessionCond string, arg any) error {
	stmts := []string{
		`DELETE FROM player_compare_axis_values WHERE axis_id IN (SELECT id FROM player_compare_axes WHERE ` + sessionCond + `)`,
		`DELETE FROM player_compare_axis_values WHERE target_id IN (SELECT id FROM player_compare_targets WHERE ` + sessionCond + `)`,
		`DELETE FROM player_compare_items WHERE target_id IN (SELECT id FROM player_compare_targets WHERE ` + sessionCond + `)`,
		`DELETE FROM player_compare_targets WHERE ` + sessionCond,
		`DELETE FROM player_compare_axes WHERE ` + sessionCond,
	}
	for _, s := range stmts {
		if _, err := q.ExecContext(ctx, s, arg); err != nil {
			return fmt.Errorf("delete player compare children (%s): %w", strings.Fields(s)[2], err)
		}
	}
	return nil
}

// insertChildren は本文の子を配列の順で入れる。
//
//   - 相手の position ＝ 同じ Tier の中での出現の順(0 始まり)
//   - 項目の position ＝ 同じ相手 ・同じグループの中での順(0 始まり)
//   - 軸の position ＝ 配列の添字
//   - 評価の TargetIndex は本文の targets の添字(サービスが範囲 ・重複を検査済み＝VAL-PC06)
func insertChildren(ctx context.Context, tx *sql.Tx, sessionID int64, in model.PlayerCompareSessionInput) error {
	targetIDs := make([]int64, len(in.Targets))
	tierPos := map[string]int{}
	for i, t := range in.Targets {
		pos := tierPos[t.Tier]
		tierPos[t.Tier] = pos + 1
		res, err := tx.ExecContext(ctx, `INSERT INTO player_compare_targets
			(session_id, tier, name, external_id, state, position) VALUES (?, ?, ?, ?, ?, ?)`,
			sessionID, t.Tier, t.Name, t.ExternalID, t.State, pos)
		if err != nil {
			return fmt.Errorf("insert player compare target %d: %w", i, err)
		}
		tid, err := res.LastInsertId()
		if err != nil {
			return fmt.Errorf("player compare target last insert id: %w", err)
		}
		targetIDs[i] = tid
		groupPos := map[string]int{}
		for j, it := range t.Items {
			gp := groupPos[it.GroupKind]
			groupPos[it.GroupKind] = gp + 1
			if _, err := tx.ExecContext(ctx, `INSERT INTO player_compare_items (target_id, group_kind, text, position)
				VALUES (?, ?, ?, ?)`, tid, it.GroupKind, it.Text, gp); err != nil {
				return fmt.Errorf("insert player compare item %d/%d: %w", i, j, err)
			}
		}
	}
	for i, a := range in.Axes {
		res, err := tx.ExecContext(ctx, `INSERT INTO player_compare_axes (session_id, axis_name, position) VALUES (?, ?, ?)`,
			sessionID, a.Name, i)
		if err != nil {
			return fmt.Errorf("insert player compare axis %d: %w", i, err)
		}
		aid, err := res.LastInsertId()
		if err != nil {
			return fmt.Errorf("player compare axis last insert id: %w", err)
		}
		for j, v := range a.Values {
			if v.TargetIndex == nil || *v.TargetIndex < 0 || *v.TargetIndex >= len(targetIDs) {
				return fmt.Errorf("insert player compare axis value %d/%d: target index out of range", i, j)
			}
			if _, err := tx.ExecContext(ctx, `INSERT INTO player_compare_axis_values (axis_id, target_id, text) VALUES (?, ?, ?)`,
				aid, targetIDs[*v.TargetIndex], v.Text); err != nil {
				return fmt.Errorf("insert player compare axis value %d/%d: %w", i, j, err)
			}
		}
	}
	return nil
}
