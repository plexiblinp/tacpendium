package user

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"log/slog"

	"github.com/plexiblinp/tacpendium/internal/model"
)

// M61-01: 利用者の完全削除。
//
// ★消すのはその人のタグ(combo_tags＝マイコンボの登録を含む)・カスタムプリセット
// (preset_aliases を含む)・他プレイヤー比較の記録(子の 4 表を含む＝M67-01 §4.4)・利用者の行だけである。コンボ ・セットプレイは利用者を持たない
// (FR013)ので 1 件も消えない。
// ★拒む 3 条件(自分自身 ・最後の 1 人 ・既定のプリセット)は blockReason の 1 か所で判定し、
// 件数の口(DeletionPreview)と削除(Delete)の両方から呼ぶ。削除ではトランザクションの中で
// もう一度判定する(件数の口を見た後に状態が変わっても、拒むべきものを消さないため)。

// 削除を拒むセンチネル。拒む理由(model.UserDeleteBlock*)と 1 対 1 に対応する。
var (
	// ErrDeleteSelf は今選んでいる利用者(要求のセッションの利用者)を消そうとした場合。
	ErrDeleteSelf = errors.New("user: cannot delete the current user")
	// ErrDeleteLastUser は利用者が 1 人しか居ない場合(0 人を作らない)。
	ErrDeleteLastUser = errors.New("user: cannot delete the last user")
	// ErrDeleteDefaultPreset は config.toml の既定のプリセットがその人のカスタムプリセットを指す場合
	// (消すと起動時に実在しないプリセットを引く＝D-313)。
	ErrDeleteDefaultPreset = errors.New("user: default preset belongs to the user")
	// ErrSnapshotFailed は消す直前のスナップショットを取れなかった場合(取れなければ消さない)。
	ErrSnapshotFailed = errors.New("user: snapshot before delete failed")
	// errNoPresetRepo ・errNoDefaultPresetID ・errNoNotation は削除の依存が注入されていない場合(配線の誤り)。
	// ★黙って判定やキャッシュの掃除を飛ばさず、誤りにする(Snapshot が nil なら消さない、と揃える)。
	errNoPresetRepo      = errors.New("user: preset repository is not wired")
	errNoDefaultPresetID = errors.New("user: default preset id reader is not wired")
	errNoNotation        = errors.New("user: notation service is not wired")
	// errNoPlayerCompare は他プレイヤー比較の記録の口が注入されていない場合(M67-01。配線の誤り)。
	// ★数えられないまま件数の口を返さない ・記録を残したまま利用者の行だけを消さない(CASCADE に頼らない)。
	errNoPlayerCompare = errors.New("user: player compare repository is not wired")
)

// blockErrors は拒む理由 → センチネルの対応。
var blockErrors = map[string]error{
	model.UserDeleteBlockSelf:          ErrDeleteSelf,
	model.UserDeleteBlockLastUser:      ErrDeleteLastUser,
	model.UserDeleteBlockDefaultPreset: ErrDeleteDefaultPreset,
}

// blockReason は id の利用者を actorID の利用者が消せない理由を返す(消せるなら空文字)。
// tx が非 nil ならトランザクション上で数える。
// ★判定の順は 最後の 1 人 → 自分自身 → 既定のプリセット(画面に出す理由は 1 つだけ)。
// ★最後の 1 人を先に見る。利用者が 1 人のときは、要求のセッションの利用者は必ずその人になる
// (usersession の Resolve＝FR502)。自分自身を先に見ると「ほかの人を選んでから」と、選びようの無い
// 案内を出してしまう。
func (s *service) blockReason(ctx context.Context, tx *sql.Tx, actorID, id int64) (string, error) {
	if s.presetRepo == nil {
		return "", errNoPresetRepo
	}
	n, err := s.repo.Count(ctx, tx)
	if err != nil {
		return "", err
	}
	if n <= 1 {
		return model.UserDeleteBlockLastUser, nil
	}
	if actorID == id {
		return model.UserDeleteBlockSelf, nil
	}
	// ★既定のプリセットの読み口が無ければ判定できない。黙って飛ばさず誤りにする(消す経路は止まる側へ倒す)。
	if s.defaultPresetID == nil {
		return "", errNoDefaultPresetID
	}
	ids, err := s.presetRepo.ListCustomPresetIDsByUser(ctx, tx, id)
	if err != nil {
		return "", err
	}
	def := s.defaultPresetID()
	for _, pid := range ids {
		if pid == def {
			return model.UserDeleteBlockDefaultPreset, nil
		}
	}
	return "", nil
}

// counts は消える件数を数える。
func (s *service) counts(ctx context.Context, tx *sql.Tx, id int64) (model.UserDeletionPreview, error) {
	var p model.UserDeletionPreview
	if s.presetRepo == nil {
		return p, errNoPresetRepo
	}
	var err error
	if p.Tags, err = s.tagRepo.CountByUser(ctx, tx, id); err != nil {
		return p, err
	}
	if p.MyCombos, err = s.tagRepo.CountTaggedCombosByUser(ctx, tx, id); err != nil {
		return p, err
	}
	ids, err := s.presetRepo.ListCustomPresetIDsByUser(ctx, tx, id)
	if err != nil {
		return p, err
	}
	p.Presets = len(ids)
	if s.playerCompare == nil {
		return p, errNoPlayerCompare
	}
	if p.PlayerCompareSessions, err = s.playerCompare.CountByUser(ctx, tx, id); err != nil {
		return p, err
	}
	return p, nil
}

func (s *service) DeletionPreview(ctx context.Context, actorID, id int64) (*model.UserDeletionPreview, error) {
	if _, err := s.repo.GetByID(ctx, id); err != nil {
		return nil, err
	}
	p, err := s.counts(ctx, nil, id)
	if err != nil {
		return nil, err
	}
	reason, err := s.blockReason(ctx, nil, actorID, id)
	if err != nil {
		return nil, err
	}
	p.Deletable = reason == ""
	if reason != "" {
		p.Reason = &reason
	}
	return &p, nil
}

// Delete は利用者を完全に消す(M61-01 §4.2)。
//
// 流れ: (1) 居るかを確かめ、拒む条件を見る(早く拒む) → (2) スナップショットを取る(取れなければ
// 消さない) → (3) 1 つのトランザクションの中で拒む条件をもう一度見て、
// キャッシュのキー → カスタムプリセット(エイリアス → 本体) → タグ(combo_tags → 本体) →
// 他プレイヤー比較の記録(子 → 本体＝M67-01) → 利用者 の順に消す。
// ★CASCADE は二重の保険であり、子は明示的に消す(コンボの完全削除 ・プリセットの削除と同じ型)。
func (s *service) Delete(ctx context.Context, actorID, id int64) error {
	u, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}
	reason, err := s.blockReason(ctx, nil, actorID, id)
	if err != nil {
		return err
	}
	if reason != "" {
		return blockErrors[reason]
	}

	if s.notationSvc == nil {
		return errNoNotation
	}
	// ★配線の誤りはスナップショットを取る前に止める(M67-01 のレビュー 低-1。notationSvc と揃えた)。
	if s.playerCompare == nil {
		return errNoPlayerCompare
	}
	if s.snapshot == nil {
		return fmt.Errorf("%w: no snapshot dependency", ErrSnapshotFailed)
	}
	if err := s.snapshot(ctx); err != nil {
		return fmt.Errorf("%w: %w", ErrSnapshotFailed, err)
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("user delete begin tx: %w", err)
	}
	defer func() { _ = tx.Rollback() }()

	// ★削除の時点でもう一度判定する(§4.3)。
	reason, err = s.blockReason(ctx, tx, actorID, id)
	if err != nil {
		return err
	}
	if reason != "" {
		return blockErrors[reason]
	}

	c, err := s.counts(ctx, tx, id)
	if err != nil {
		return err
	}

	presetIDs, err := s.presetRepo.ListCustomPresetIDsByUser(ctx, tx, id)
	if err != nil {
		return err
	}
	for _, pid := range presetIDs {
		// ★プリセットの削除(service/preset Delete)と同じ部品で recipe_cache のキーを落とす。
		// ★落とすのは有効なコンボ ・セットプレイのキーだけ(DeletePresetCache の性質。ゴミ箱の行は触らない)。
		if err := s.notationSvc.DeletePresetCache(ctx, tx, pid); err != nil {
			return fmt.Errorf("delete recipe cache preset=%d: %w", pid, err)
		}
		if _, err := s.presetRepo.DeleteAliasesByPresetTx(ctx, tx, pid); err != nil {
			return err
		}
		if err := s.presetRepo.DeletePresetTx(ctx, tx, pid); err != nil {
			return err
		}
	}

	if _, err := s.tagRepo.DeleteByUserTx(ctx, tx, id); err != nil {
		return err
	}
	// M67-01 §4.4: 他プレイヤー比較の記録(子を含む)。★users からの CASCADE は二重の保険。
	// ★playerCompare が nil ならスナップショットの前で errNoPlayerCompare を返している(ここへ来ない)。
	if _, err := s.playerCompare.DeleteByUserTx(ctx, tx, id); err != nil {
		return err
	}
	if err := s.repo.DeleteTx(ctx, tx, id); err != nil {
		return err
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("user delete commit: %w", err)
	}

	slog.InfoContext(ctx, "user deleted",
		slog.Int64("user_id", u.ID),
		slog.String("name", u.Name),
		slog.Int("tags", c.Tags),
		slog.Int("my_combos", c.MyCombos),
		slog.Int("presets", c.Presets),
		slog.Int("player_compare_sessions", c.PlayerCompareSessions))
	return nil
}
