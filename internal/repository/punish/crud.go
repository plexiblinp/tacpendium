package punish

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
)

func (r *repository) UpsertStarter(ctx context.Context, selfCharacterID, opponentMoveID, starterMoveID int64, verdict string, note *string) error {
	if _, err := r.db.ExecContext(ctx, upsertStarterSQL, selfCharacterID, opponentMoveID, starterMoveID, verdict, noteArg(note)); err != nil {
		return fmt.Errorf("upsert starter: %w", err)
	}
	return nil
}

func (r *repository) DeleteStarter(ctx context.Context, selfCharacterID, opponentMoveID, starterMoveID int64) error {
	if _, err := r.db.ExecContext(ctx, deleteStarterSQL, selfCharacterID, opponentMoveID, starterMoveID); err != nil {
		return fmt.Errorf("delete starter: %w", err)
	}
	return nil
}

func (r *repository) AddPunish(ctx context.Context, comboID, opponentMoveID int64, note *string) error {
	if _, err := r.db.ExecContext(ctx, addPunishSQL, comboID, opponentMoveID, noteArg(note)); err != nil {
		return fmt.Errorf("add punish: %w", err)
	}
	return nil
}

// AddPunishIfHitTypeIn は、生存コンボの hit_type が hitTypes(1 つ以上)のどれかのときだけ採用を登録/更新し、
// 書いたかを返す(M43-10。M43-12 で値の数を可変にした)。判定と書き込みは 1 文である(addPunishIfHitTypeInSQL)。
func (r *repository) AddPunishIfHitTypeIn(ctx context.Context, comboID, opponentMoveID int64, note *string, hitTypes []string) (bool, error) {
	if len(hitTypes) == 0 {
		return false, fmt.Errorf("add punish if hit_type in: no hit types")
	}
	args := []any{opponentMoveID, noteArg(note), comboID}
	for _, h := range hitTypes {
		args = append(args, h)
	}
	query := fmt.Sprintf(addPunishIfHitTypeInSQL, inPlaceholders(len(hitTypes)))
	res, err := r.db.ExecContext(ctx, query, args...)
	if err != nil {
		return false, fmt.Errorf("add punish if hit_type in: %w", err)
	}
	n, err := res.RowsAffected()
	if err != nil {
		return false, fmt.Errorf("add punish if hit_type in: rows affected: %w", err)
	}
	return n > 0, nil
}

// GetLiveComboHitType は生存コンボの hit_type を返す(M43-10)。
// 行が無い・論理削除済みなら ErrComboNotFound。hit_type が NULL なら (nil, nil)。
func (r *repository) GetLiveComboHitType(ctx context.Context, comboID int64) (*string, error) {
	var hitType sql.NullString
	if err := r.db.QueryRowContext(ctx, getLiveComboHitTypeSQL, comboID).Scan(&hitType); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrComboNotFound
		}
		return nil, fmt.Errorf("get combo hit_type: %w", err)
	}
	if !hitType.Valid {
		return nil, nil
	}
	v := hitType.String
	return &v, nil
}

// RemovePunish はコンボ採用を解除し、同一キーの curation も同一トランザクションで削除する。
//
// curation は「combo_punishes にある組を隠す」指定なので、採用が消えた組に curation だけが
// 残る状態は意味を持たない(孤児・指示書 §4.1)。片方だけ消えるのを防ぐため 2 文を 1 トランザクション
// にまとめ、途中失敗時は両方とも残す。
func (r *repository) RemovePunish(ctx context.Context, comboID, opponentMoveID int64) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("begin remove punish: %w", err)
	}
	// Commit 済みなら Rollback は no-op(sql.ErrTxDone)。
	defer func() { _ = tx.Rollback() }()

	if _, err := tx.ExecContext(ctx, removePunishSQL, comboID, opponentMoveID); err != nil {
		return fmt.Errorf("remove punish: %w", err)
	}
	if _, err := tx.ExecContext(ctx, removeCurationSQL, comboID, opponentMoveID); err != nil {
		return fmt.Errorf("remove curation with punish: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("commit remove punish: %w", err)
	}
	return nil
}

func (r *repository) AddPruning(ctx context.Context, selfCharacterID, opponentMoveID int64, note *string) error {
	if _, err := r.db.ExecContext(ctx, addPruningSQL, selfCharacterID, opponentMoveID, noteArg(note)); err != nil {
		return fmt.Errorf("add pruning: %w", err)
	}
	return nil
}

func (r *repository) RemovePruning(ctx context.Context, selfCharacterID, opponentMoveID int64) error {
	if _, err := r.db.ExecContext(ctx, removePruningSQL, selfCharacterID, opponentMoveID); err != nil {
		return fmt.Errorf("remove pruning: %w", err)
	}
	return nil
}

func (r *repository) AddCuration(ctx context.Context, comboID, opponentMoveID int64, note *string) error {
	if _, err := r.db.ExecContext(ctx, addCurationSQL, comboID, opponentMoveID, noteArg(note)); err != nil {
		return fmt.Errorf("add curation: %w", err)
	}
	return nil
}

func (r *repository) RemoveCuration(ctx context.Context, comboID, opponentMoveID int64) error {
	if _, err := r.db.ExecContext(ctx, removeCurationSQL, comboID, opponentMoveID); err != nil {
		return fmt.Errorf("remove curation: %w", err)
	}
	return nil
}

// inPlaceholders は IN 句のプレースホルダ("?, ?, …")を n 個組む(M43-12)。
func inPlaceholders(n int) string {
	placeholders := make([]string, n)
	for i := range placeholders {
		placeholders[i] = "?"
	}
	return strings.Join(placeholders, ", ")
}
